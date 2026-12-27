/**
 * DreamSync Atomic AI Credit Ledger
 * Implements idempotent Reserve -> Execute -> Settle / Release accounting.
 * Failed or aborted AI calls NEVER permanently deduct credits.
 * Triggers structured alert flags when usage hits 80% / 90% / 100%.
 */

import crypto from 'crypto';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export type CreditAlertLevel = 'none' | '80%' | '90%' | 'exhausted';

export interface CreditReservation {
  idempotencyKey: string;
  userId: string;
  cost: number;
  tool: string;
  status: 'reserved' | 'settled' | 'released';
  createdAt: string;
  updatedAt: string;
}

export interface CreditAccount {
  userId: string;
  balance: number;
  monthlyQuota: number;
  usedThisMonth: number;
  alertLevel: CreditAlertLevel;
  updatedAt: string;
}

export interface CreditAlertEvent {
  userId: string;
  level: CreditAlertLevel;
  usedPercent: number;
  remaining: number;
  timestamp: string;
}

const DEFAULT_MONTHLY_QUOTA = 100;

// In-memory ledger fallback (bounded) when Redis/DB is unavailable
const memoryAccounts = new Map<string, CreditAccount>();
const memoryReservations = new Map<string, CreditReservation>();
const recentAlerts: CreditAlertEvent[] = [];

function computeAlertLevel(used: number, quota: number): CreditAlertLevel {
  if (quota <= 0) return 'exhausted';
  const pct = (used / quota) * 100;
  if (used >= quota) return 'exhausted';
  if (pct >= 90) return '90%';
  if (pct >= 80) return '80%';
  return 'none';
}

export async function getCreditAccount(userId: string): Promise<CreditAccount> {
  const key = `ds:credits:account:${userId}`;
  const cached = await safeRedisGet<CreditAccount>(key);
  if (cached) return cached;

  const mem = memoryAccounts.get(userId);
  if (mem) return mem;

  const fresh: CreditAccount = {
    userId,
    balance: DEFAULT_MONTHLY_QUOTA,
    monthlyQuota: DEFAULT_MONTHLY_QUOTA,
    usedThisMonth: 0,
    alertLevel: 'none',
    updatedAt: new Date().toISOString(),
  };
  memoryAccounts.set(userId, fresh);
  await safeRedisSet(key, fresh);
  return fresh;
}

async function saveCreditAccount(account: CreditAccount): Promise<void> {
  account.alertLevel = computeAlertLevel(account.usedThisMonth, account.monthlyQuota);
  account.updatedAt = new Date().toISOString();
  memoryAccounts.set(account.userId, account);
  await safeRedisSet(`ds:credits:account:${account.userId}`, account);

  if (account.alertLevel !== 'none') {
    const pct = Math.round((account.usedThisMonth / Math.max(1, account.monthlyQuota)) * 100);
    const alert: CreditAlertEvent = {
      userId: account.userId,
      level: account.alertLevel,
      usedPercent: pct,
      remaining: account.balance,
      timestamp: account.updatedAt,
    };
    recentAlerts.unshift(alert);
    if (recentAlerts.length > 50) recentAlerts.pop();
    console.warn(`[AI CREDITS ALERT] ${account.userId} reached ${account.alertLevel} (${pct}% used)`);
  }
}

export function getRecentCreditAlerts(): CreditAlertEvent[] {
  return [...recentAlerts];
}

export async function reserveCredits(
  userId: string,
  cost: number,
  tool: string,
  idempotencyKey?: string
): Promise<{ ok: boolean; reservation?: CreditReservation; error?: string; account: CreditAccount }> {
  const key = idempotencyKey || crypto.randomUUID();
  const resKey = `ds:credits:res:${key}`;

  // Idempotency check
  const existing = (await safeRedisGet<CreditReservation>(resKey)) || memoryReservations.get(key);
  const account = await getCreditAccount(userId);

  if (existing) {
    return { ok: existing.status !== 'released', reservation: existing, account };
  }

  if (cost <= 0) {
    return { ok: false, error: 'Credit cost must be positive.', account };
  }

  if (account.balance < cost) {
    account.alertLevel = 'exhausted';
    return {
      ok: false,
      error: `Insufficient AI credits. Required: ${cost}, available: ${account.balance}.`,
      account,
    };
  }

  account.balance -= cost;
  await saveCreditAccount(account);

  const reservation: CreditReservation = {
    idempotencyKey: key,
    userId,
    cost,
    tool,
    status: 'reserved',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  memoryReservations.set(key, reservation);
  await safeRedisSet(resKey, reservation, 60 * 60 * 24);

  return { ok: true, reservation, account };
}

export async function settleCredits(idempotencyKey: string): Promise<CreditReservation | null> {
  const resKey = `ds:credits:res:${idempotencyKey}`;
  const reservation = (await safeRedisGet<CreditReservation>(resKey)) || memoryReservations.get(idempotencyKey);
  if (!reservation) return null;
  if (reservation.status !== 'reserved') return reservation;

  reservation.status = 'settled';
  reservation.updatedAt = new Date().toISOString();
  memoryReservations.set(idempotencyKey, reservation);
  await safeRedisSet(resKey, reservation, 60 * 60 * 24);

  const account = await getCreditAccount(reservation.userId);
  account.usedThisMonth += reservation.cost;
  await saveCreditAccount(account);

  return reservation;
}

export async function releaseCredits(idempotencyKey: string): Promise<CreditReservation | null> {
  const resKey = `ds:credits:res:${idempotencyKey}`;
  const reservation = (await safeRedisGet<CreditReservation>(resKey)) || memoryReservations.get(idempotencyKey);
  if (!reservation) return null;
  if (reservation.status !== 'reserved') return reservation;

  reservation.status = 'released';
  reservation.updatedAt = new Date().toISOString();
  memoryReservations.set(idempotencyKey, reservation);
  await safeRedisSet(resKey, reservation, 60 * 60 * 24);

  const account = await getCreditAccount(reservation.userId);
  account.balance += reservation.cost;
  await saveCreditAccount(account);

  return reservation;
}

/**
 * Helper to execute an AI operation inside an atomic Reserve -> Execute -> Settle / Release boundary.
 */
export async function withAICredits<T>(
  userId: string,
  cost: number,
  tool: string,
  fn: () => Promise<T>,
  idempotencyKey?: string
): Promise<{ result: T; creditBalance: number; reservationId: string }> {
  const res = await reserveCredits(userId, cost, tool, idempotencyKey);
  if (!res.ok || !res.reservation) {
    throw new Error(res.error || 'Insufficient AI credits');
  }
  const key = res.reservation.idempotencyKey;
  try {
    const result = await fn();
    await settleCredits(key);
    const updated = await getCreditAccount(userId);
    return { result, creditBalance: updated.balance, reservationId: key };
  } catch (err) {
    await releaseCredits(key);
    throw err;
  }
}

export async function grantCredits(userId: string, amount: number): Promise<CreditAccount> {
  const account = await getCreditAccount(userId);
  account.balance = Math.max(0, account.balance + amount);
  account.monthlyQuota = Math.max(account.monthlyQuota, account.balance + account.usedThisMonth);
  await saveCreditAccount(account);
  return account;
}

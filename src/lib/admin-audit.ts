import crypto from 'crypto';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';
import { getSupabaseAdmin } from '@/lib/supabase';

export interface AdminAuditEntry {
  id: string;
  actorId: string;
  actorEmail: string | null;
  action: string;
  entity: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

const AUDIT_KEY = 'ds:admin:audit_logs';
const MAX_LOGS = 200;
const memoryLogs: AdminAuditEntry[] = [];

/**
 * Records an immutable admin audit log entry.
 * Attempts Supabase service-role insert first, then Redis, and always appends to bounded memory fallback.
 */
export async function logAdminAudit(input: Omit<AdminAuditEntry, 'id' | 'createdAt'>): Promise<AdminAuditEntry> {
  const entry: AdminAuditEntry = {
    id: crypto.randomUUID(),
    actorId: input.actorId,
    actorEmail: input.actorEmail,
    action: input.action,
    entity: input.entity,
    metadata: input.metadata,
    createdAt: new Date().toISOString(),
  };

  memoryLogs.unshift(entry);
  if (memoryLogs.length > MAX_LOGS) memoryLogs.pop();

  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      await supabaseAdmin.from('admin_audit_logs').insert({
        id: entry.id,
        actor_id: entry.actorId,
        actor_email: entry.actorEmail,
        action: entry.action,
        entity: entry.entity,
        metadata: entry.metadata ?? {},
        created_at: entry.createdAt,
      });
    }
  } catch {
    // Table may not be migrated yet; Redis fallback below
  }

  try {
    const existing = (await safeRedisGet<AdminAuditEntry[]>(AUDIT_KEY)) || [];
    const next = [entry, ...existing].slice(0, MAX_LOGS);
    await safeRedisSet(AUDIT_KEY, next);
  } catch {
    // Non-fatal
  }

  return entry;
}

export async function getAdminAuditLogs(limit: number = 50): Promise<AdminAuditEntry[]> {
  try {
    const existing = await safeRedisGet<AdminAuditEntry[]>(AUDIT_KEY);
    if (existing && existing.length > 0) {
      return existing.slice(0, limit);
    }
  } catch {
    // fallback to memory
  }
  return memoryLogs.slice(0, limit);
}

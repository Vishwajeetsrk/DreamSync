import crypto from 'crypto';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export interface FeedbackEntry {
  id: string;
  userId: string;
  userEmail: string | null;
  userName: string;
  userAvatar?: string | null;
  category: 'feedback' | 'bug' | 'credit_request';
  title: string;
  message: string;
  rating?: number | null;
  screenshotUrl?: string | null;
  status: 'open' | 'resolved' | 'published';
  createdAt: string;
  updatedAt: string;
}

const FEEDBACK_KEY = 'ds:feedback:entries';
let memoryFeedback: FeedbackEntry[] = [];

export async function listFeedback(includeAll: boolean = false): Promise<FeedbackEntry[]> {
  const stored = (await safeRedisGet<FeedbackEntry[]>(FEEDBACK_KEY)) || memoryFeedback;
  if (includeAll) return stored;
  return stored.filter((f) => f.status === 'published');
}

export async function createFeedback(input: Omit<FeedbackEntry, 'id' | 'status' | 'createdAt' | 'updatedAt'>): Promise<FeedbackEntry> {
  const now = new Date().toISOString();
  const entry: FeedbackEntry = {
    ...input,
    id: `fb-${crypto.randomUUID().slice(0, 8)}`,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };
  const existing = (await safeRedisGet<FeedbackEntry[]>(FEEDBACK_KEY)) || memoryFeedback;
  const next = [entry, ...existing].slice(0, 200);
  memoryFeedback = next;
  await safeRedisSet(FEEDBACK_KEY, next);
  return entry;
}

export async function updateFeedbackStatus(id: string, status: FeedbackEntry['status']): Promise<FeedbackEntry | null> {
  const existing = (await safeRedisGet<FeedbackEntry[]>(FEEDBACK_KEY)) || memoryFeedback;
  const idx = existing.findIndex((f) => f.id === id);
  if (idx === -1) return null;
  const next = [...existing];
  next[idx] = { ...next[idx], status, updatedAt: new Date().toISOString() };
  memoryFeedback = next;
  await safeRedisSet(FEEDBACK_KEY, next);
  return next[idx];
}

export async function deleteFeedback(id: string): Promise<void> {
  const existing = (await safeRedisGet<FeedbackEntry[]>(FEEDBACK_KEY)) || memoryFeedback;
  const next = existing.filter((f) => f.id !== id);
  memoryFeedback = next;
  await safeRedisSet(FEEDBACK_KEY, next);
}

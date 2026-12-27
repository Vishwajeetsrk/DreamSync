import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export const CHAT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours exact auto-expiry
export const CHAT_TTL_SECONDS = 24 * 60 * 60;
const CHAT_KEY = 'ds:community:chat:messages';
const MAX_MESSAGES = 150;

export const REACTION_OPTIONS = [
  { emoji: '❤️', label: 'Love', activeClass: 'bg-rose-50 border-rose-200 text-rose-600' },
  { emoji: '🔥', label: 'Fire', activeClass: 'bg-orange-50 border-orange-200 text-orange-600' },
  { emoji: '👏', label: 'Clap', activeClass: 'bg-amber-50 border-amber-200 text-amber-700' },
  { emoji: '😂', label: 'Laugh', activeClass: 'bg-sky-50 border-sky-200 text-sky-600' },
  { emoji: '🚀', label: 'Rocket', activeClass: 'bg-indigo-50 border-indigo-200 text-indigo-600' },
  { emoji: '💡', label: 'Idea', activeClass: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
] as const;

export const ALLOWED_EMOJIS = REACTION_OPTIONS.map((r) => r.emoji) as readonly string[];

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  isAdmin?: boolean;
  text: string;
  gifUrl?: string | null;
  replyToId?: string | null;
  replyPreview?: string | null;
  replyAuthor?: string | null;
  pinned?: boolean;
  reactions: Record<string, string[]>; // emoji -> array of userIds
  createdAt: number; // unix ms
  expiresAt: number; // createdAt + 24h
}

// Graceful in-memory fallback when Redis is unavailable locally
let memoryMessages: ChatMessage[] = [];

function pruneExpired(messages: ChatMessage[]): { active: ChatMessage[]; pruned: boolean } {
  const now = Date.now();
  const active = messages.filter((m) => m && typeof m.expiresAt === 'number' && m.expiresAt > now);
  return { active, pruned: active.length !== messages.length };
}

async function readRaw(): Promise<ChatMessage[]> {
  try {
    const stored = await safeRedisGet<ChatMessage[]>(CHAT_KEY);
    if (Array.isArray(stored)) return stored;
  } catch {
    // Fallback below
  }
  return memoryMessages;
}

async function writeRaw(messages: ChatMessage[]): Promise<void> {
  const capped = messages.slice(-MAX_MESSAGES);
  memoryMessages = capped;
  await safeRedisSet(CHAT_KEY, capped, CHAT_TTL_SECONDS).catch(() => {});
}

export async function listChatMessages(): Promise<ChatMessage[]> {
  const raw = await readRaw();
  const { active, pruned } = pruneExpired(raw);
  if (pruned) {
    await writeRaw(active);
  }
  // Pinned messages float to top, otherwise chronological ascending
  return [...active].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return a.createdAt - b.createdAt;
  });
}

export async function addChatMessage(input: {
  userId: string;
  userName: string;
  userAvatar?: string | null;
  isAdmin?: boolean;
  text: string;
  gifUrl?: string | null;
  replyToId?: string | null;
}): Promise<ChatMessage> {
  const raw = await readRaw();
  const { active } = pruneExpired(raw);
  const now = Date.now();

  let replyPreview: string | null = null;
  let replyAuthor: string | null = null;
  if (input.replyToId) {
    const target = active.find((m) => m.id === input.replyToId);
    if (target) {
      replyPreview = (target.text || (target.gifUrl ? 'GIF' : '')).slice(0, 90);
      replyAuthor = target.userName;
    }
  }

  const msg: ChatMessage = {
    id: `msg_${now}_${Math.random().toString(36).slice(2, 8)}`,
    userId: input.userId,
    userName: input.userName.slice(0, 60) || 'DreamSync Member',
    userAvatar: input.userAvatar || null,
    isAdmin: Boolean(input.isAdmin),
    text: input.text.trim(),
    gifUrl: input.gifUrl || null,
    replyToId: input.replyToId || null,
    replyPreview,
    replyAuthor,
    pinned: false,
    reactions: {},
    createdAt: now,
    expiresAt: now + CHAT_TTL_MS,
  };

  await writeRaw([...active, msg]);
  return msg;
}

export async function toggleChatReaction(
  messageId: string,
  emoji: string,
  userId: string
): Promise<ChatMessage | null> {
  const cleanEmoji = emoji.trim();
  if (!cleanEmoji || cleanEmoji.length > 16) return null;
  const raw = await readRaw();
  const { active } = pruneExpired(raw);

  let updated: ChatMessage | null = null;
  const next = active.map((m) => {
    if (m.id !== messageId) return m;
    const reactions: Record<string, string[]> = { ...(m.reactions || {}) };
    const current = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : [];
    const idx = current.indexOf(userId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(userId);
    }
    if (current.length === 0) {
      delete reactions[emoji];
    } else {
      reactions[emoji] = current;
    }
    updated = { ...m, reactions };
    return updated;
  });

  if (updated) await writeRaw(next);
  return updated;
}

export async function setChatMessagePinned(
  messageId: string,
  pinned: boolean
): Promise<ChatMessage | null> {
  const raw = await readRaw();
  const { active } = pruneExpired(raw);
  let updated: ChatMessage | null = null;
  const next = active.map((m) => {
    if (m.id !== messageId) return m;
    updated = { ...m, pinned };
    return updated;
  });
  if (updated) await writeRaw(next);
  return updated;
}

export async function deleteChatMessage(
  messageId: string,
  requesterUid: string,
  isAdmin: boolean
): Promise<{ ok: boolean; reason?: 'not_found' | 'forbidden' }> {
  const raw = await readRaw();
  const { active } = pruneExpired(raw);
  const target = active.find((m) => m.id === messageId);
  if (!target) return { ok: false, reason: 'not_found' };
  if (target.userId !== requesterUid && !isAdmin) {
    return { ok: false, reason: 'forbidden' };
  }
  await writeRaw(active.filter((m) => m.id !== messageId));
  return { ok: true };
}

export async function clearAllChatMessages(): Promise<void> {
  await writeRaw([]);
}

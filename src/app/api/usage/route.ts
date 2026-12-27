import { NextResponse, NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-utils';
import { getCreditAccount } from '@/lib/ai-credits';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

const UsageLogSchema = z.object({
  tool: z.string().min(1).max(60),
  tokens: z.number().int().min(0).max(500_000).default(0),
});

interface UsageEntry {
  userId: string;
  tool: string;
  tokens: number;
  timestamp: string;
}

const recentUsageMemory: UsageEntry[] = [];

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const account = await getCreditAccount(auth.caller.uid);
  return NextResponse.json({ credits: account });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  try {
    const raw = await req.json();
    const parsed = UsageLogSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }

    const entry: UsageEntry = {
      userId: auth.caller.uid,
      tool: parsed.data.tool,
      tokens: parsed.data.tokens,
      timestamp: new Date().toISOString(),
    };

    recentUsageMemory.unshift(entry);
    if (recentUsageMemory.length > 200) recentUsageMemory.pop();

    const key = `ds:usage:${auth.caller.uid}`;
    const existing = (await safeRedisGet<UsageEntry[]>(key)) || [];
    const updated = [entry, ...existing].slice(0, 50);
    await safeRedisSet(key, updated, 60 * 60 * 24 * 30);

    return NextResponse.json({ success: true, logged: true, entry });
  } catch {
    return NextResponse.json({ error: 'Failed to log usage' }, { status: 400 });
  }
}

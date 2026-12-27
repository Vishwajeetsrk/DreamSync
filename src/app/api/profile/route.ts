import { NextResponse, NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth-utils';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

const safeAvatarUrl = z
  .string()
  .max(600_000)
  .refine(
    (val) =>
      val === '' ||
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      val.startsWith('/') ||
      val.startsWith('data:image/'),
    { message: 'Avatar URL must be an http(s) URL, relative path, or image data URL' }
  );

const safeOptionalUrl = z
  .string()
  .max(500)
  .refine(
    (val) => val === '' || val.startsWith('https://') || val.startsWith('http://'),
    { message: 'Must be a valid http(s) URL' }
  );

const ProfileUpdateSchema = z.object({
  userId: z.string().min(1).max(128).optional(),
  profile: z.object({
    name: z.string().min(1).max(120).optional(),
    avatar_url: safeAvatarUrl.optional(),
    bio: z.string().max(1000).optional(),
    targetRole: z.string().max(150).optional(),
    skills: z.union([z.array(z.string().max(60)).max(50), z.string().max(1000)]).optional(),
    linkedin: safeOptionalUrl.optional(),
    github: safeOptionalUrl.optional(),
    resume_url: z.string().max(4_200_000).optional(),
    resume_name: z.string().max(200).optional(),
    language: z.enum(['en', 'hi']).optional(),
    timezone: z.string().max(64).optional(),
    consentAnalytics: z.boolean().optional(),
    updated_at: z.string().max(64).optional(),
  }),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const { searchParams } = new URL(req.url);
  const requestedUserId = searchParams.get('userId') || auth.caller.uid;

  // Ownership check: only self or admin/super_admin may read another user's profile
  const isAdmin = auth.caller.role === 'admin' || auth.caller.role === 'super_admin';
  if (requestedUserId !== auth.caller.uid && !isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const profile = await safeRedisGet<Record<string, unknown>>(`ds:profile:${requestedUserId}`);
    return NextResponse.json({ profile: profile ?? null });
  } catch (err: unknown) {
    console.error('[API Profile GET] Error:', err);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  try {
    const raw = await req.json();
    const parsed = ProfileUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }

    const targetUserId = parsed.data.userId || auth.caller.uid;
    const isAdmin = auth.caller.role === 'admin' || auth.caller.role === 'super_admin';
    if (targetUserId !== auth.caller.uid && !isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Never allow client to overwrite role or plan via profile endpoint
    const existing = (await safeRedisGet<Record<string, unknown>>(`ds:profile:${targetUserId}`)) || {};
    const updated = {
      ...existing,
      ...parsed.data.profile,
      updated_at: new Date().toISOString(),
    };

    const persisted = await safeRedisSet(`ds:profile:${targetUserId}`, updated);
    return NextResponse.json({ success: true, profile: updated, persisted });
  } catch (err: unknown) {
    console.error('[API Profile POST] Error:', err);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}

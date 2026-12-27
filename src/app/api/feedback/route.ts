import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { listFeedback, createFeedback, updateFeedbackStatus, deleteFeedback } from '@/lib/feedback-store';
import { requireAuth, requireAdmin, verifyRequestCaller } from '@/lib/auth-utils';
import { logAdminAudit } from '@/lib/admin-audit';

const CreateSchema = z.object({
  category: z.enum(['feedback', 'bug', 'credit_request']).default('feedback'),
  title: z.string().min(3, 'Subject is too short').max(120),
  message: z.string().min(5, 'Message is too short').max(1500),
  userAvatar: z.string().max(500).optional().nullable(),
  rating: z.number().int().min(1).max(5).optional().nullable(),
  screenshotUrl: z
    .string()
    .max(750_000)
    .refine(
      (v) => v === '' || v.startsWith('https://') || v.startsWith('http://') || v.startsWith('data:image/'),
      'Screenshot must be a valid image URL or compressed image data'
    )
    .optional()
    .nullable(),
});

const PatchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['open', 'resolved', 'published']),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const wantAll = searchParams.get('all') === '1';

  let includeAll = false;
  if (wantAll) {
    const caller = await verifyRequestCaller(req);
    includeAll = caller?.role === 'admin' || caller?.role === 'super_admin';
  }

  const items = await listFeedback(includeAll);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const raw = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid submission' }, { status: 400 });
  }

  const entry = await createFeedback({
    userId: auth.caller.uid,
    userEmail: auth.caller.email,
    userName: auth.caller.name || auth.caller.email?.split('@')[0] || 'DreamSync Member',
    userAvatar: parsed.data.userAvatar || null,
    category: parsed.data.category,
    title: parsed.data.title,
    message: parsed.data.message,
    rating: parsed.data.rating ?? null,
    screenshotUrl: parsed.data.screenshotUrl || null,
  });

  return NextResponse.json({ entry }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  const parsed = PatchSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status update' }, { status: 400 });
  }

  const updated = await updateFeedbackStatus(parsed.data.id, parsed.data.status);
  if (!updated) return NextResponse.json({ error: 'Entry not found' }, { status: 404 });

  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: `feedback.${parsed.data.status}`,
    entity: `feedback:${parsed.data.id}`,
  });

  return NextResponse.json({ entry: updated });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await deleteFeedback(id);
  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'feedback.deleted',
    entity: `feedback:${id}`,
  });

  return NextResponse.json({ success: true });
}

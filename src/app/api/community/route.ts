import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getCommunityData,
  upsertCommunityGroup,
  deleteCommunityGroup,
  upsertJobOpportunity,
  deleteJobOpportunity,
} from '@/lib/community-store';
import { requireAdmin } from '@/lib/auth-utils';
import { logAdminAudit } from '@/lib/admin-audit';

const GroupSchema = z.object({
  kind: z.literal('group'),
  id: z.string().max(80).optional(),
  title: z.string().min(2).max(120),
  category: z.enum(['Meetup', 'Study', 'Sports', 'Career', 'Wellness']),
  schedule: z.string().min(2).max(120),
  mode: z.enum(['Online', 'In-Person']),
  location: z.string().min(2).max(120),
  platform: z.enum(['WhatsApp', 'Telegram', 'Discord', 'Google Meet', 'Other']),
  joinUrl: z.string().url().max(500),
  description: z.string().max(400).default(''),
  isFree: z.boolean().default(true),
  isThisWeek: z.boolean().default(true),
});

const JobSchema = z.object({
  kind: z.literal('job'),
  id: z.string().max(80).optional(),
  title: z.string().min(2).max(120),
  company: z.string().min(2).max(120),
  stipend: z.string().min(1).max(80),
  location: z.string().min(2).max(120),
  mode: z.enum(['Remote', 'On-site', 'Hybrid']),
  type: z.enum(['Internship', 'Volunteer', 'Full-time', 'Part-time']),
  applyUrl: z.string().min(1).max(500),
});

export async function GET() {
  const data = await getCommunityData();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  if (!raw || (raw.kind !== 'group' && raw.kind !== 'job')) {
    return NextResponse.json({ error: 'Specify kind: "group" or "job"' }, { status: 400 });
  }

  if (raw.kind === 'group') {
    const parsed = GroupSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid group' }, { status: 400 });
    }
    const { kind: _k, ...payload } = parsed.data;
    const group = await upsertCommunityGroup(payload);
    await logAdminAudit({
      actorId: admin.caller.uid,
      actorEmail: admin.caller.email,
      action: 'community.group_saved',
      entity: `group:${group.id}`,
      metadata: { title: group.title, platform: group.platform },
    });
    return NextResponse.json({ group }, { status: 201 });
  }

  const parsed = JobSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid job' }, { status: 400 });
  }
  const { kind: _k, ...payload } = parsed.data;
  const job = await upsertJobOpportunity(payload);
  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'community.job_saved',
    entity: `job:${job.id}`,
    metadata: { title: job.title, company: job.company },
  });
  return NextResponse.json({ job }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get('kind');
  const id = searchParams.get('id');
  if (!id || (kind !== 'group' && kind !== 'job')) {
    return NextResponse.json({ error: 'Provide kind=(group|job) and id' }, { status: 400 });
  }

  if (kind === 'group') await deleteCommunityGroup(id);
  else await deleteJobOpportunity(id);

  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: `community.${kind}_deleted`,
    entity: `${kind}:${id}`,
  });

  return NextResponse.json({ success: true });
}

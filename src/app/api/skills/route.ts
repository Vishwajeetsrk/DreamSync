import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { listSkills, updateSkillOverride } from '@/lib/skills-registry';
import { requireAdmin } from '@/lib/auth-utils';
import { logAdminAudit } from '@/lib/admin-audit';

export async function GET() {
  const skills = await listSkills();
  return NextResponse.json({ skills });
}

const PatchSkillSchema = z.object({
  id: z.string().min(1),
  enabled: z.boolean().optional(),
  systemPrompt: z.string().min(10).max(4000).optional(),
  creditCost: z.number().int().min(1).max(50).optional(),
});

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  const parsed = PatchSkillSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input', details: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const updated = await updateSkillOverride(parsed.data.id, {
    enabled: parsed.data.enabled,
    systemPrompt: parsed.data.systemPrompt,
    creditCost: parsed.data.creditCost,
  });

  if (!updated) {
    return NextResponse.json({ error: 'Skill not found' }, { status: 404 });
  }

  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'skill.updated',
    entity: `skill:${parsed.data.id}`,
    metadata: { enabled: updated.enabled, creditCost: updated.creditCost },
  });

  return NextResponse.json({ skill: updated });
}

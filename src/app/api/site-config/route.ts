import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSiteConfig, saveSiteConfig } from '@/lib/site-config';
import { requireAdmin } from '@/lib/auth-utils';
import { logAdminAudit } from '@/lib/admin-audit';

const SiteConfigSchema = z.object({
  stats: z.object({
    supportLocations: z.string().max(30),
    happyStudents: z.string().max(30),
    resumesCreated: z.string().max(30),
    activeMembers: z.string().max(30),
    weeklyActivities: z.string().max(30),
    successfulPlacements: z.string().max(30),
    supportSessions: z.string().max(30),
  }),
  navVisibility: z.object({
    showSupport: z.boolean(),
    showBlog: z.boolean(),
    showAbout: z.boolean(),
    showCommunity: z.boolean(),
    showCommunityChat: z.boolean().optional(),
    showContact: z.boolean(),
    showTeam: z.boolean(),
    showLegal: z.boolean(),
  }),
  socialLinks: z.object({
    email: z.string().email().max(160),
    whatsappChannel: z.string().max(300),
    linkedin: z.string().max(300),
    instagram: z.string().max(300),
    facebook: z.string().max(300),
    twitter: z.string().max(300),
    github: z.string().max(300),
  }),
  team: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        name: z.string().min(1).max(100),
        role: z.string().min(1).max(100),
        image: z.string().max(650_000),
        bio: z.string().max(600).optional(),
        linkedin: z.string().max(300).optional(),
      })
    )
    .max(50),
  faqs: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        question: z.string().min(1).max(300),
        answer: z.string().min(1).max(2000),
      })
    )
    .max(50),
  features: z
    .array(
      z.object({
        href: z.string().min(1).max(100),
        label: z.string().min(1).max(100),
        enabled: z.boolean(),
        maintenance: z.boolean(),
        status: z
          .enum(['LIVE', 'BETA', 'EXPERIMENTAL', 'COMING_SOON', 'PLANNED', 'MAINTENANCE', 'DISABLED'])
          .optional(),
        creditCost: z.number().int().min(0).max(100).optional(),
        maintenanceMessage: z.string().max(240).optional(),
      })
    )
    .max(30),
  about: z.object({
    heroTitle: z.string().min(1).max(200),
    heroSubtitle: z.string().max(400),
    heroDescription: z.string().max(800),
    sectionLabel: z.string().max(80),
    sectionTitle: z.string().max(120),
    cards: z
      .array(
        z.object({
          id: z.string().min(1).max(60),
          title: z.string().min(1).max(100),
          description: z.string().min(1).max(500),
        })
      )
      .max(12),
  }),
  theme: z
    .object({
      preset: z.enum(['dreamsync-blue', 'growth-emerald', 'royal-violet', 'midnight-slate', 'custom']),
      primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid 6-digit hex color'),
      accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid 6-digit hex color'),
      radius: z.enum(['sharp', 'rounded', 'soft']).optional(),
      density: z.enum(['compact', 'comfortable']).optional(),
    })
    .optional(),
});

export async function GET() {
  const config = await getSiteConfig();
  return NextResponse.json({ config });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  const parsed = SiteConfigSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid site configuration', details: parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const saved = await saveSiteConfig(parsed.data);
  await logAdminAudit({
    actorId: admin.caller.uid,
    actorEmail: admin.caller.email,
    action: 'site_config.updated',
    entity: 'site:config',
    metadata: { navVisibility: saved.navVisibility, teamCount: saved.team.length, theme: saved.theme?.preset },
  });

  return NextResponse.json({ config: saved });
}

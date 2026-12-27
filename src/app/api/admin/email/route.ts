import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Resend } from 'resend';
import { requireAdmin } from '@/lib/auth-utils';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';
import { logAdminAudit } from '@/lib/admin-audit';
import { escapeHtml, sanitizeUrl } from '@/lib/security';

const TemplateSchema = z.object({
  id: z.enum(['welcome', 'quota-alert', 'support', 'broadcast']),
  subject: z.string().min(1).max(200),
  heading: z.string().min(1).max(160),
  body: z.string().min(1).max(5000),
  ctaLabel: z.string().max(80).optional(),
  ctaUrl: z.string().url().max(500).optional().or(z.literal('')),
  footerText: z.string().max(300).optional(),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#2563EB'),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#10B981'),
  fromName: z.string().max(80).default('DreamSync'),
  fromEmail: z.string().email().default('onboarding@resend.dev'),
  logoUrl: z.string().url().max(500).optional().or(z.literal('')),
});

const SendSchema = z.object({
  action: z.enum(['save', 'send_test']),
  to: z.string().email().optional(),
  template: TemplateSchema,
});

const TEMPLATES_KEY = 'ds:email:templates';

function buildHtmlEmail(t: z.infer<typeof TemplateSchema>): string {
  const safeLogo = sanitizeUrl(t.logoUrl || 'https://dreamssync.vercel.app/DreamSynclogo.png', ['https:', 'http:']);
  const safeCta = sanitizeUrl(t.ctaUrl || 'https://dreamssync.vercel.app/dashboard', ['https:', 'http:']);
  const bodyHtml = escapeHtml(t.body).replace(/\n/g, '<br/>');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#F5F5F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background:#FFFFFF;border-radius:24px;overflow:hidden;border:1px solid #E7E5E4;box-shadow:0 8px 24px rgba(0,0,0,0.04);">
          <tr>
            <td style="background:${t.brandColor};padding:28px 32px;text-align:center;">
              ${safeLogo ? `<img src="${safeLogo}" alt="${escapeHtml(t.fromName)}" style="height:36px;background:#FFFFFF;padding:6px 12px;border-radius:10px;display:inline-block;"/>` : `<span style="color:#FFFFFF;font-size:20px;font-weight:800;">${escapeHtml(t.fromName)}</span>`}
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 24px;">
              <div style="display:inline-block;height:4px;width:48px;background:${t.accentColor};border-radius:999px;margin-bottom:16px;"></div>
              <h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;font-weight:800;color:#1C1917;">${escapeHtml(t.heading)}</h1>
              <p style="margin:0 0 28px;font-size:15px;line-height:1.7;color:#57534E;">${bodyHtml}</p>
              ${t.ctaLabel && safeCta ? `<table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="border-radius:999px;background:${t.brandColor};"><a href="${safeCta}" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;">${escapeHtml(t.ctaLabel)}</a></td></tr></table>` : ''}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 28px;border-top:1px solid #F5F5F4;font-size:12px;line-height:1.6;color:#A8A29E;">
              ${escapeHtml(t.footerText || 'Sent with care by DreamSync · Empowering Indian students and youth.')}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const saved = (await safeRedisGet<Record<string, z.infer<typeof TemplateSchema>>>(TEMPLATES_KEY)) || {};
  return NextResponse.json({
    configured: Boolean(process.env.RESEND_API_KEY),
    templates: saved,
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;

  const raw = await req.json().catch(() => null);
  const parsed = SendSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid email template', details: parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const { action, to, template } = parsed.data;
  const saved = (await safeRedisGet<Record<string, z.infer<typeof TemplateSchema>>>(TEMPLATES_KEY)) || {};
  saved[template.id] = template;
  await safeRedisSet(TEMPLATES_KEY, saved);

  if (action === 'save') {
    await logAdminAudit({
      actorId: admin.caller.uid,
      actorEmail: admin.caller.email,
      action: 'email.template_saved',
      entity: `email:${template.id}`,
    });
    return NextResponse.json({ success: true, template });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'RESEND_API_KEY is not configured in environment variables.' }, { status: 503 });
  }
  const recipient = to || admin.caller.email;
  if (!recipient) {
    return NextResponse.json({ error: 'Recipient email is required.' }, { status: 400 });
  }

  try {
    const resend = new Resend(apiKey);
    const html = buildHtmlEmail(template);
    const result = await resend.emails.send({
      from: `${template.fromName} <${template.fromEmail}>`,
      to: recipient,
      subject: template.subject,
      html,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error.message || 'Resend rejected email.' }, { status: 502 });
    }

    await logAdminAudit({
      actorId: admin.caller.uid,
      actorEmail: admin.caller.email,
      action: 'email.test_sent',
      entity: `email:${template.id}`,
      metadata: { to: recipient, id: result.data?.id },
    });

    return NextResponse.json({ success: true, id: result.data?.id, to: recipient });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to send email' },
      { status: 500 }
    );
  }
}

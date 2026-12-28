import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { callAI, parseJSON } from '@/lib/ai';
import { searchWeb } from '@/lib/serper';
import { requireAdmin, getCanonicalOrigin } from '@/lib/auth-utils';
import { upsertJobOpportunity } from '@/lib/community-store';
import { saveBlogPost } from '@/lib/blog-store';
import { logAdminAudit } from '@/lib/admin-audit';

export const maxDuration = 60;

interface GeneratedJob {
  title: string;
  company: string;
  stipend: string;
  location: string;
  mode: 'Remote' | 'On-site' | 'Hybrid';
  type: 'Internship' | 'Volunteer' | 'Full-time' | 'Part-time';
  applyUrl: string;
  contactEmail?: string;
  skills?: string[];
  sourceUrl?: string;
  verified?: boolean;
}

interface GeneratedBlog {
  title: string;
  excerpt: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  contentHtml: string;
}

function getAdminEmails(): string[] {
  return String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
}

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const auth = req.headers.get('authorization') || '';
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(auth, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getEnvHealthSnapshot() {
  const checks = [
    { name: 'Firebase Admin', ok: Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) },
    { name: 'Supabase DB', ok: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) },
    { name: 'Upstash Redis', ok: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) },
    { name: 'Resend Email', ok: Boolean(process.env.RESEND_API_KEY) },
    { name: 'Serper Search', ok: Boolean(process.env.SERPER_API_KEY) },
    { name: 'AI Providers', ok: Boolean(process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY || process.env.GOOGLE_API_KEY || process.env.OPENAI_API_KEY) },
    { name: 'Cron Secret', ok: Boolean(process.env.CRON_SECRET && process.env.CRON_SECRET.length >= 16) },
  ];
  return checks;
}

async function runAutopilot(triggeredBy: string) {
  const origin = getCanonicalOrigin();

  // 1. Live 2026–2027 Web Research via Serper
  const [jobResults, blogResults] = await Promise.all([
    searchWeb('entry level internships freshers remote India tech design data 2026 2027 apply', 6),
    searchWeb('career trends AI skills resume ATS tips Indian students freshers 2026 2027', 5),
  ]);

  // 2. Ask AI to synthesize structured draft Jobs (pending Admin approval)
  let savedJobs: GeneratedJob[] = [];
  try {
    const jobRes = await callAI(
      [
        {
          role: 'system',
          content:
            'You are DreamSync Weekly Opportunities Researcher. Based ONLY on the real search snippets below, return valid JSON: { "jobs": [ { "title": "...", "company": "...", "stipend": "₹10,000/mo or Competitive", "location": "Remote / City", "mode": "Remote"|"On-site"|"Hybrid", "type": "Internship"|"Full-time"|"Part-time"|"Volunteer", "applyUrl": "https://...", "contactEmail": "", "skills": ["Skill 1", "Skill 2"], "sourceUrl": "https://...", "verified": true } ] }. Create exactly 3 realistic fresher/student opportunities with real https apply/search URLs from the research. Never fabricate fake email addresses.',
        },
        {
          role: 'user',
          content: `Live web research:\n${JSON.stringify(jobResults, null, 2)}`,
        },
      ],
      { jsonMode: true, maxTokens: 1800, temperature: 0.4 }
    );
    const parsed = parseJSON<{ jobs?: GeneratedJob[] }>(jobRes.content);
    const candidates = Array.isArray(parsed.jobs) ? parsed.jobs.slice(0, 3) : [];
    for (const j of candidates) {
      if (!j.title || !j.company) continue;
      const safeUrl =
        j.applyUrl && /^https?:\/\//i.test(j.applyUrl)
          ? j.applyUrl
          : `https://www.naukri.com/${encodeURIComponent(j.title.toLowerCase().replace(/\s+/g, '-'))}-jobs`;
      await upsertJobOpportunity({
        title: String(j.title).slice(0, 120),
        company: String(j.company).slice(0, 100),
        stipend: String(j.stipend || 'Not disclosed').slice(0, 60),
        location: String(j.location || 'India / Remote').slice(0, 80),
        mode: ['Remote', 'On-site', 'Hybrid'].includes(j.mode) ? j.mode : 'Remote',
        type: ['Internship', 'Volunteer', 'Full-time', 'Part-time'].includes(j.type) ? j.type : 'Internship',
        applyUrl: safeUrl,
        contactEmail: j.contactEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(j.contactEmail) ? j.contactEmail : '',
        skills: Array.isArray(j.skills) ? j.skills.slice(0, 6).map(String) : [],
        sourceUrl: j.sourceUrl && /^https?:\/\//i.test(j.sourceUrl) ? j.sourceUrl : safeUrl,
        verified: Boolean(j.verified),
        status: 'draft', // Admin must verify & publish before going live
      });
      savedJobs.push({ ...j, applyUrl: safeUrl });
    }
  } catch (err) {
    console.error('[weekly-autopilot] Jobs research error:', err);
  }

  // 3. Ask AI to research & draft 1 high-quality SEO Blog Post (saved as draft)
  let savedBlogTitle = '';
  let savedBlogSlug = '';
  try {
    const blogRes = await callAI(
      [
        {
          role: 'system',
          content:
            'You are DreamSync Senior Editorial Writer. Using the live web research below, write 1 practical, encouraging, SEO-friendly career guide for Indian students and youth (2026–2027). Return valid JSON ONLY: { "title": "...", "excerpt": "...", "tags": ["Career Guide", "2027"], "seoTitle": "...", "seoDescription": "...", "contentHtml": "<h2>...</h2><p>...</p><ul><li>...</li></ul>" }. Use clean semantic HTML (h2, h3, p, ul, ol, strong, a). Link to DreamSync tools (/roadmap, /resume-builder, /ats-check, /ikigai, /portfolio, /linkedin).',
        },
        {
          role: 'user',
          content: `Live 2026–2027 research:\n${JSON.stringify(blogResults, null, 2)}`,
        },
      ],
      { jsonMode: true, maxTokens: 2800, temperature: 0.65 }
    );
    const blog = parseJSON<GeneratedBlog>(blogRes.content);
    if (blog?.title && blog?.contentHtml) {
      const saved = await saveBlogPost({
        title: String(blog.title).slice(0, 140),
        excerpt: String(blog.excerpt || '').slice(0, 320),
        contentHtml: String(blog.contentHtml),
        coverImage: `${origin}/DreamSynclogo.png`,
        videoUrl: '',
        authorName: 'DreamSync AI Research',
        tags: Array.isArray(blog.tags) ? blog.tags.slice(0, 5).map(String) : ['Career Guide', '2026–2027'],
        seoTitle: String(blog.seoTitle || blog.title).slice(0, 70),
        seoDescription: String(blog.seoDescription || blog.excerpt || '').slice(0, 165),
        status: 'draft', // Admin reviews & edits inside Blog Studio before publishing
      });
      savedBlogTitle = saved.title;
      savedBlogSlug = saved.slug;
    }
  } catch (err) {
    console.error('[weekly-autopilot] Blog draft error:', err);
  }

  // 4. Send Admin Email Digest via Resend (if configured)
  const adminEmails = getAdminEmails();
  const healthSnapshot = getEnvHealthSnapshot();
  let emailSent = false;
  if (process.env.RESEND_API_KEY && adminEmails.length > 0) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const jobsHtml = savedJobs.length
        ? savedJobs
            .map(
              (j) =>
                `<li style="margin-bottom:8px;"><strong>${j.title}</strong> @ ${j.company} (${j.stipend} · ${j.location}) — <a href="${j.applyUrl}" target="_blank">Verify Link</a></li>`
            )
            .join('')
        : '<li>No new job drafts were generated this run.</li>';
      const blogHtml = savedBlogTitle
        ? `<p><strong>Draft Blog Ready:</strong> ${savedBlogTitle} (slug: <code>${savedBlogSlug}</code>)</p>`
        : '<p>No new blog draft was generated this run.</p>';
      const healthHtml = healthSnapshot
        .map(
          (c) =>
            `<li style="margin-bottom:4px;font-size:13px;">${c.ok ? '✅' : '⚠️'} <strong>${c.name}:</strong> ${c.ok ? 'Configured' : 'Missing env key'}</li>`
        )
        .join('');

      await resend.emails.send({
        from: 'DreamSync Autopilot <onboarding@resend.dev>',
        to: adminEmails,
        subject: `DreamSync Weekly AI Digest: ${savedJobs.length} Job Drafts + ${savedBlogTitle ? '1 Blog Draft' : '0 Blogs'}`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
            <div style="background:#2563EB;padding:20px;text-align:center;">
              <img src="${origin}/logo/DreamSync-logo-original.png" alt="DreamSync" style="height:36px;background:#fff;padding:6px 12px;border-radius:8px;" />
            </div>
            <div style="padding:24px;color:#111827;">
              <h2 style="margin-top:0;">Weekly AI Research Digest Ready for Review</h2>
              <p style="color:#4b5563;font-size:14px;">All generated items are saved as <strong>drafts</strong> so you stay in full control before publishing.</p>
              <h3>New Opportunity Drafts (${savedJobs.length})</h3>
              <ul>${jobsHtml}</ul>
              <h3>Weekly Blog Post Draft</h3>
              ${blogHtml}
              <h3>System Health Snapshot</h3>
              <ul>${healthHtml}</ul>
              <p style="margin-top:24px;">
                <a href="${origin}/admin" style="display:inline-block;background:#2563EB;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700;font-size:13px;">Review &amp; Publish in Admin</a>
              </p>
            </div>
          </div>
        `,
      });
      emailSent = true;
    } catch (err) {
      console.error('[weekly-autopilot] Resend email error:', err);
    }
  }

  await logAdminAudit({
    actorId: triggeredBy,
    actorEmail: triggeredBy === 'vercel-cron' ? 'cron@vercel.app' : triggeredBy,
    action: 'autopilot.weekly_digest',
    entity: 'community_jobs_blog',
    metadata: { jobsDrafted: savedJobs.length, blogDrafted: Boolean(savedBlogTitle), emailSent },
  });

  return {
    ok: true,
    jobsDrafted: savedJobs.length,
    jobs: savedJobs,
    blogDraftTitle: savedBlogTitle || null,
    blogDraftSlug: savedBlogSlug || null,
    emailSent,
    adminNotifiedCount: emailSent ? adminEmails.length : 0,
  };
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: 'Unauthorized cron trigger' }, { status: 401 });
  }
  const result = await runAutopilot('vercel-cron');
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  if (isAuthorizedCron(req)) {
    const result = await runAutopilot('vercel-cron');
    return NextResponse.json(result);
  }
  const admin = await requireAdmin(req);
  if ('response' in admin) return admin.response;
  const result = await runAutopilot(admin.caller.email || admin.caller.uid);
  return NextResponse.json(result);
}

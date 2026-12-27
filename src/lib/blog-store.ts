import crypto from 'crypto';
import { getSupabaseAdmin } from '@/lib/supabase';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentHtml: string;
  coverImage: string;
  videoUrl: string;
  authorName: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  status: 'draft' | 'published';
  readMinutes: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const BLOG_REDIS_KEY = 'ds:blog:posts';

const DEFAULT_STARTER_POST: BlogPost = {
  id: 'ds-starter-guide-2026',
  slug: 'how-to-build-your-career-step-by-step-with-dreamsync',
  title: 'How to Build Your Career Step by Step with DreamSync',
  excerpt:
    'A practical starter guide for students and job seekers on choosing a clear direction, building an ATS-friendly resume, creating a portfolio, and protecting your wellbeing.',
  coverImage: 'https://dreamssync.vercel.app/DreamSynclogo.png',
  videoUrl: '',
  authorName: 'DreamSync Team',
  tags: ['Career Guide', 'Resume', 'ATS', 'Students'],
  seoTitle: 'How to Build Your Career Step by Step | DreamSync Guide',
  seoDescription:
    'Learn how to choose your career direction with Ikigai, generate a 90-day roadmap, pass ATS resume checks, and build a portfolio with DreamSync.',
  status: 'published',
  readMinutes: 4,
  publishedAt: '2026-12-27T00:00:00.000Z',
  createdAt: '2026-12-27T00:00:00.000Z',
  updatedAt: '2026-12-27T00:00:00.000Z',
  contentHtml: `
<p>Building a career can feel overwhelming when you do not know where to start. <strong>DreamSync</strong> brings your essential career tools into one calm, free, privacy-first workspace designed for Indian students and youth.</p>

<div style="background:linear-gradient(135deg,#eff6ff,#eef2ff);border:1px solid #dbeafe;border-radius:18px;padding:22px;margin:24px 0;">
  <p style="font-weight:800;font-size:16px;color:#1e3a8a;margin:0 0 14px;">DreamSync 5-Step Career Blueprint (Infographic)</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;">
    <div style="background:#ffffff;padding:12px;border-radius:12px;border:1px solid #e7e5e4;"><strong style="color:#e11d48;">Step 1</strong><br/><span style="font-size:13px;font-weight:700;">Ikigai Direction</span><br/><span style="font-size:11px;color:#57534e;">Clarify strengths</span></div>
    <div style="background:#ffffff;padding:12px;border-radius:12px;border:1px solid #e7e5e4;"><strong style="color:#d97706;">Step 2</strong><br/><span style="font-size:13px;font-weight:700;">90-Day Roadmap</span><br/><span style="font-size:11px;color:#57534e;">Weekly milestones</span></div>
    <div style="background:#ffffff;padding:12px;border-radius:12px;border:1px solid #e7e5e4;"><strong style="color:#059669;">Step 3</strong><br/><span style="font-size:13px;font-weight:700;">ATS Resume</span><br/><span style="font-size:11px;color:#57534e;">Score &amp; optimize</span></div>
    <div style="background:#ffffff;padding:12px;border-radius:12px;border:1px solid #e7e5e4;"><strong style="color:#4f46e5;">Step 4</strong><br/><span style="font-size:13px;font-weight:700;">Portfolio &amp; Brand</span><br/><span style="font-size:11px;color:#57534e;">LinkedIn + site</span></div>
    <div style="background:#ffffff;padding:12px;border-radius:12px;border:1px solid #e7e5e4;"><strong style="color:#db2777;">Step 5</strong><br/><span style="font-size:13px;font-weight:700;">Wellbeing AI</span><br/><span style="font-size:11px;color:#57534e;">Private support</span></div>
  </div>
</div>

<h2>Step 1: Find Clear Direction with Ikigai</h2>
<p>Before applying to dozens of random jobs, spend 10 minutes mapping four areas inside the <a href="/ikigai"><strong>Best Career Finder (Ikigai)</strong></a>:</p>
<ol>
  <li><strong>What you love:</strong> Topics and activities that keep you energized.</li>
  <li><strong>What you are good at:</strong> Existing strengths, coursework, and habits.</li>
  <li><strong>What the market needs:</strong> Real skills companies are hiring for today.</li>
  <li><strong>Your income goals:</strong> Practical financial targets for your next role.</li>
</ol>

<h2>Step 2: Turn Your Goal into a 90-Day Roadmap</h2>
<p>Once you pick a target role, open the <a href="/roadmap"><strong>AI Career Roadmap</strong></a> tool to break your journey into clear phases:</p>
<ul>
  <li><strong>Foundation (Weeks 1–3):</strong> Core concepts and free beginner tutorials.</li>
  <li><strong>Hands-on Skills (Weeks 4–7):</strong> Practical tools used by hiring teams.</li>
  <li><strong>Portfolio Projects (Weeks 8–10):</strong> Real work you can link and explain in interviews.</li>
  <li><strong>Job Readiness (Weeks 11–12):</strong> Interview prep, networking, and targeted applications.</li>
</ul>

<h2>Step 3: Build an ATS-Friendly Resume</h2>
<p>Many applications are filtered by automated Applicant Tracking Systems (ATS) before a recruiter ever reads them. Use the <a href="/resume-builder"><strong>Resume Builder</strong></a> and <a href="/ats-check"><strong>Resume Score Check</strong></a> together:</p>
<ol>
  <li>Keep layout clean with clear section headings and readable fonts.</li>
  <li>Start every bullet point with a strong action verb (<em>Built, Designed, Automated, Improved</em>).</li>
  <li>Include measurable outcomes wherever you honestly can.</li>
  <li>Mirror relevant keywords from the target job description without stuffing.</li>
</ol>

<h2>Step 4: Stand Out with LinkedIn &amp; a Portfolio</h2>
<p>Use the <a href="/linkedin"><strong>LinkedIn Helper</strong></a> to sharpen your headline and About section, then generate a clean mobile-friendly website using <a href="/portfolio"><strong>Auto Portfolio</strong></a> to showcase your projects in one link.</p>

<div style="overflow-x:auto;margin:20px 0;">
  <table style="width:100%;border-collapse:collapse;border:1px solid #e7e5e4;font-size:14px;">
    <thead>
      <tr style="background:#f5f5f4;">
        <th style="border:1px solid #e7e5e4;padding:10px;text-align:left;">DreamSync Tool</th>
        <th style="border:1px solid #e7e5e4;padding:10px;text-align:left;">Best For</th>
        <th style="border:1px solid #e7e5e4;padding:10px;text-align:left;">What You Get</th>
      </tr>
    </thead>
    <tbody>
      <tr><td style="border:1px solid #e7e5e4;padding:10px;"><strong>Ikigai Finder</strong></td><td style="border:1px solid #e7e5e4;padding:10px;">Career clarity</td><td style="border:1px solid #e7e5e4;padding:10px;">Role matches &amp; skill gaps</td></tr>
      <tr><td style="border:1px solid #e7e5e4;padding:10px;"><strong>AI Roadmap</strong></td><td style="border:1px solid #e7e5e4;padding:10px;">Structured learning</td><td style="border:1px solid #e7e5e4;padding:10px;">Phased study &amp; project plan</td></tr>
      <tr><td style="border:1px solid #e7e5e4;padding:10px;"><strong>Resume &amp; ATS</strong></td><td style="border:1px solid #e7e5e4;padding:10px;">Applications</td><td style="border:1px solid #e7e5e4;padding:10px;">ATS score &amp; improved bullets</td></tr>
      <tr><td style="border:1px solid #e7e5e4;padding:10px;"><strong>Serenity AI</strong></td><td style="border:1px solid #e7e5e4;padding:10px;">Stress &amp; burnout</td><td style="border:1px solid #e7e5e4;padding:10px;">Private, uncached support</td></tr>
    </tbody>
  </table>
</div>

<h2>Step 5: Protect Your Mental Wellbeing</h2>
<p>Job hunting takes patience. Whenever stress or self-doubt builds up, talk privately with <a href="/mental-health"><strong>Serenity (Mental Health AI)</strong></a>. Your private conversations are never cached in shared AI storage.</p>

<div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:10px;padding:16px;margin:20px 0;">
  <strong>Quick Tip:</strong> Progress beats perfection. Pick one small step today — update one resume bullet, finish one lesson, or ask the <a href="/career-agent"><strong>AI Career Agent</strong></a> a single question.
</div>
`.trim(),
};

let memoryPosts: BlogPost[] = [DEFAULT_STARTER_POST];

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
}

export function estimateReadMinutes(html: string): number {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = text ? text.split(' ').length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

/**
 * Strips script tags, event handler attributes, and javascript: URLs from rich HTML.
 */
export function sanitizeBlogHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
}

/**
 * Converts safe YouTube / Vimeo URLs to embed URLs; returns null for unsupported origins.
 */
export function getSafeVideoEmbedUrl(raw: string): { type: 'iframe' | 'video'; src: string } | null {
  if (!raw?.trim()) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;

    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v');
      if (id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
        return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
      }
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace('/', '');
      if (id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
        return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
      }
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }
    if (u.pathname.endsWith('.mp4') || u.pathname.endsWith('.webm')) {
      return { type: 'video', src: u.toString() };
    }
    return null;
  } catch {
    return null;
  }
}

function rowToPost(row: Record<string, unknown>): BlogPost {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    excerpt: String(row.excerpt ?? ''),
    contentHtml: String(row.content_html ?? ''),
    coverImage: String(row.cover_image ?? ''),
    videoUrl: String(row.video_url ?? ''),
    authorName: String(row.author_name ?? 'DreamSync Team'),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    seoTitle: String(row.seo_title ?? ''),
    seoDescription: String(row.seo_description ?? ''),
    status: row.status === 'published' ? 'published' : 'draft',
    readMinutes: typeof row.read_minutes === 'number' ? row.read_minutes : 1,
    publishedAt: row.published_at ? String(row.published_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function listBlogPosts(includeDrafts: boolean = false): Promise<BlogPost[]> {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      let query = supabaseAdmin.from('blog_posts').select('*').order('updated_at', { ascending: false });
      if (!includeDrafts) query = query.eq('status', 'published');
      const { data, error } = await query;
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((r) => rowToPost(r as Record<string, unknown>));
      }
    }
  } catch {
    // Table not created yet; fallback below
  }

  const stored = await safeRedisGet<BlogPost[]>(BLOG_REDIS_KEY);
  const source = stored && stored.length > 0 ? stored : memoryPosts;
  return includeDrafts ? source : source.filter((p) => p.status === 'published');
}

export async function getBlogPostBySlug(slug: string, includeDrafts: boolean = false): Promise<BlogPost | null> {
  const posts = await listBlogPosts(includeDrafts);
  return posts.find((p) => p.slug === slug) || null;
}

export async function saveBlogPost(input: {
  id?: string;
  slug?: string;
  title: string;
  excerpt?: string;
  contentHtml: string;
  coverImage?: string;
  videoUrl?: string;
  authorName?: string;
  tags?: string[];
  seoTitle?: string;
  seoDescription?: string;
  status: 'draft' | 'published';
}): Promise<BlogPost> {
  const now = new Date().toISOString();
  const safeHtml = sanitizeBlogHtml(input.contentHtml);
  const slug = slugify(input.slug || input.title) || `post-${Date.now()}`;
  const id = input.id || crypto.randomUUID();
  const readMinutes = estimateReadMinutes(safeHtml);

  const post: BlogPost = {
    id,
    slug,
    title: input.title.trim(),
    excerpt: (input.excerpt || '').trim(),
    contentHtml: safeHtml,
    coverImage: (input.coverImage || '').trim(),
    videoUrl: (input.videoUrl || '').trim(),
    authorName: (input.authorName || 'DreamSync Team').trim(),
    tags: (input.tags || []).map((t) => t.trim()).filter(Boolean).slice(0, 10),
    seoTitle: (input.seoTitle || input.title).trim(),
    seoDescription: (input.seoDescription || input.excerpt || '').trim(),
    status: input.status,
    readMinutes,
    publishedAt: input.status === 'published' ? now : null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      await supabaseAdmin.from('blog_posts').upsert({
        id: post.id,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        content_html: post.contentHtml,
        cover_image: post.coverImage,
        video_url: post.videoUrl,
        author_name: post.authorName,
        tags: post.tags,
        seo_title: post.seoTitle,
        seo_description: post.seoDescription,
        status: post.status,
        read_minutes: post.readMinutes,
        published_at: post.publishedAt,
        updated_at: post.updatedAt,
      });
    }
  } catch {
    // fallback below
  }

  const existing = (await safeRedisGet<BlogPost[]>(BLOG_REDIS_KEY)) || memoryPosts;
  const idx = existing.findIndex((p) => p.id === post.id || p.slug === post.slug);
  const next = [...existing];
  if (idx >= 0) {
    post.createdAt = existing[idx].createdAt;
    next[idx] = post;
  } else {
    next.unshift(post);
  }
  memoryPosts = next;
  await safeRedisSet(BLOG_REDIS_KEY, next);

  return post;
}

export async function deleteBlogPost(id: string): Promise<boolean> {
  try {
    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      await supabaseAdmin.from('blog_posts').delete().eq('id', id);
    }
  } catch {
    // ignore
  }
  const existing = (await safeRedisGet<BlogPost[]>(BLOG_REDIS_KEY)) || memoryPosts;
  const next = existing.filter((p) => p.id !== id);
  memoryPosts = next;
  await safeRedisSet(BLOG_REDIS_KEY, next);
  return next.length < existing.length;
}

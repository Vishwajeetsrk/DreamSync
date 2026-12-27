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
let memoryPosts: BlogPost[] = [];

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
      if (!error && Array.isArray(data)) {
        return data.map((r) => rowToPost(r as Record<string, unknown>));
      }
    }
  } catch {
    // Table not created yet; fallback below
  }

  const stored = (await safeRedisGet<BlogPost[]>(BLOG_REDIS_KEY)) || memoryPosts;
  return includeDrafts ? stored : stored.filter((p) => p.status === 'published');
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

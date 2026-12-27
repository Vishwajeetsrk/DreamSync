import type { MetadataRoute } from 'next';
import { getCanonicalOrigin } from '@/lib/auth-utils';
import { listBlogPosts } from '@/lib/blog-store';
import { getSiteConfig } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalOrigin();
  const lastModified = new Date();
  const siteConfig = await getSiteConfig().catch(() => null);
  const showSupport = siteConfig?.navVisibility?.showSupport !== false;

  const staticRoutes: Array<{ path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }> = [
    { path: '', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/blog', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/ikigai', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/career-agent', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/resume-builder', changeFrequency: 'weekly', priority: 0.95 },
    { path: '/ats-check', changeFrequency: 'weekly', priority: 0.95 },
    { path: '/roadmap', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/linkedin', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/portfolio', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/documents', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/mental-health', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/community', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/team', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.6 },
    ...(showSupport ? [{ path: '/donate', changeFrequency: 'monthly' as const, priority: 0.6 }] : []),
    { path: '/legal', changeFrequency: 'monthly', priority: 0.4 },
    { path: '/privacy', changeFrequency: 'monthly', priority: 0.4 },
    { path: '/terms', changeFrequency: 'monthly', priority: 0.4 },
    { path: '/refund-policy', changeFrequency: 'monthly', priority: 0.4 },
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((r) => ({
    url: `${baseUrl}${r.path}`,
    lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  try {
    const posts = await listBlogPosts(false);
    for (const post of posts) {
      entries.push({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: new Date(post.updatedAt),
        changeFrequency: 'weekly',
        priority: 0.85,
      });
    }
  } catch {
    // Non-fatal during static build
  }

  return entries;
}

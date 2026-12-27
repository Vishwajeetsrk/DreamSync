import type { MetadataRoute } from 'next';
import { getCanonicalOrigin } from '@/lib/auth-utils';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getCanonicalOrigin();
  const lastModified = new Date();

  const routes: Array<{ path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }> = [
    { path: '', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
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
    { path: '/donate', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/legal', changeFrequency: 'monthly', priority: 0.4 },
    { path: '/privacy', changeFrequency: 'monthly', priority: 0.4 },
    { path: '/terms', changeFrequency: 'monthly', priority: 0.4 },
    { path: '/refund-policy', changeFrequency: 'monthly', priority: 0.4 },
  ];

  return routes.map((r) => ({
    url: `${baseUrl}${r.path}`,
    lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}

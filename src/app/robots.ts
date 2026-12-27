import type { MetadataRoute } from 'next';
import { getCanonicalOrigin } from '@/lib/auth-utils';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalOrigin();
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/profile/', '/update-password/', '/reset-password/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}

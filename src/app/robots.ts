import type { MetadataRoute } from 'next';
import { GATEWAY_SITEMAPS, ROBOTS_DISALLOW_PATHS } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [...ROBOTS_DISALLOW_PATHS],
    },
    sitemap: [...GATEWAY_SITEMAPS],
  };
}

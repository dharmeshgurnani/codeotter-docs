import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';
import { getPageUrl } from '@/lib/shared';
import { getLastModified } from '@/lib/last-modified';

export const dynamic = 'force-static';

// No changeFrequency or priority: Google ignores both. lastModified is the page's last commit in the product repo.
export default function sitemap(): MetadataRoute.Sitemap {
  return source.getPages().map((page) => ({
    url: getPageUrl(page),
    lastModified: getLastModified(page),
  }));
}

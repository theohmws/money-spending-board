import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/utils/siteUrl';

export const dynamic = 'force-static';

const sitemap = (): MetadataRoute.Sitemap =>
  ['/', '/tax/'].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
  }));

export default sitemap;

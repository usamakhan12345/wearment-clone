import type { MetadataRoute } from 'next'

import { buildSitemap } from '@/lib/seo/sitemap'
import { getSitemapSource } from '@/services/seo'
import { getSiteOrigin } from '@/services/site-origin'

// Built from the database on every request, so a new product shows up without a redeploy.
export const dynamic = 'force-dynamic'

/** `/sitemap.xml`: home, collections, every published product (with photos) and the text pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [origin, source] = await Promise.all([getSiteOrigin(), getSitemapSource()])

  return buildSitemap(origin, source)
}

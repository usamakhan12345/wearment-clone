import type { MetadataRoute } from 'next'

import { buildRobots } from '@/lib/seo/robots'
import { getSiteOrigin, isIndexableOrigin } from '@/services/site-origin'

export const dynamic = 'force-dynamic'

/** `/robots.txt`. On localhost everything is blocked so a dev server can never end up in Google. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const [origin, indexable] = await Promise.all([getSiteOrigin(), isIndexableOrigin()])

  return buildRobots({ origin, indexable })
}

import type { MetadataRoute } from 'next'

type RobotsInput = {
  origin: string
  /** False on localhost / unconfigured hosts: tell every crawler to stay away. */
  indexable: boolean
}

/**
 * robots.txt. Product photos are served from `/api/media/`, which sits under the otherwise blocked
 * `/api/`: the longer rule wins, so Google Images can still fetch them. `/_next/` is deliberately
 * not blocked either, because optimised images are requested through `/_next/image`.
 */
export function buildRobots({ origin, indexable }: RobotsInput): MetadataRoute.Robots {
  if (!indexable) return { rules: [{ userAgent: '*', disallow: '/' }] }

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/media/'],
        // Admin panel, the API, internal search results and the per-visitor wishlist.
        disallow: ['/admin', '/api/', '/search', '/wishlist'],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  }
}

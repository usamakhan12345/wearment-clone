import { headers } from 'next/headers'
import { cache } from 'react'

import { parseEnv } from '@/config/env'
import { resolveOrigin } from '@/lib/catalog/origin'
import { isLocalOrigin, pickSiteOrigin } from '@/lib/seo/origin'

/**
 * Public origin (`https://host`, no trailing slash) for canonical links, the sitemap and
 * structured data: `SITE_URL` when set, otherwise the host this request came in on.
 */
export const getSiteOrigin = cache(async (): Promise<string> => {
  const env = parseEnv(process.env)

  let requestOrigin: string | null = null
  if (!env.siteUrlConfigured) {
    const requestHeaders = await headers()
    requestOrigin = resolveOrigin(
      requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host'),
      requestHeaders.get('x-forwarded-proto'),
    )
  }

  return pickSiteOrigin({
    siteUrl: env.siteUrl,
    configured: env.siteUrlConfigured,
    requestOrigin,
  })
})

/** False on localhost: nothing there should be indexed. */
export async function isIndexableOrigin(): Promise<boolean> {
  return !isLocalOrigin(await getSiteOrigin())
}

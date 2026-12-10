import { getPayloadClient } from '@/lib/payload'

import { cachedRead } from './cached'

/**
 * Data-access layer for the site-wide globals (settings, header, footer). `depth: 1` populates the
 * logo / payment images. `overrideAccess: false` keeps the Local API honouring each global's read
 * rule. Cached (see `cached.ts`) so the same settings are not re-read from the database on every
 * page view, and shared within a request by React `cache`.
 *
 * Fields on a global that was never saved can be missing at runtime even when the generated type
 * marks them required (e.g. `siteName`), so callers must treat every value as optional.
 */

export const getSiteSettings = cachedRead('site-settings', async () => {
  const payload = await getPayloadClient()

  return payload.findGlobal({ slug: 'site-settings', depth: 1, overrideAccess: false })
})

export const getHeader = cachedRead('header', async () => {
  const payload = await getPayloadClient()

  return payload.findGlobal({ slug: 'header', depth: 1, overrideAccess: false })
})

export const getFooter = cachedRead('footer', async () => {
  const payload = await getPayloadClient()

  return payload.findGlobal({ slug: 'footer', depth: 1, overrideAccess: false })
})

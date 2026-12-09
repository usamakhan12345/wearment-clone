import { cache } from 'react'

import { SEO_ALTERNATE_NAMES } from '@/lib/seo/defaults'
import { getPayloadClient } from '@/lib/payload'
import type { ShareImage } from '@/lib/seo/metadata'
import { jsonLdGraph, buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo/schema'
import type { SitemapSource } from '@/lib/seo/sitemap'
import type { Media, SiteSetting } from '@/payload-types'
import { siteConfig } from '@/config/site'

import { toImageData } from './products'

/**
 * Data for SEO output that is not tied to one page: the sitemap and the site-wide structured data.
 * Like every service, queries pass `overrideAccess: false`, so drafts never appear in the sitemap.
 */

const BATCH = 500

type MediaRef = Media | string | null | undefined

export const getSitemapSource = cache(async (): Promise<SitemapSource> => {
  const payload = await getPayloadClient()

  const [collections, pages] = await Promise.all([
    payload.find({
      collection: 'categories',
      depth: 0,
      limit: 0,
      pagination: false,
      select: { handle: true, updatedAt: true },
      overrideAccess: false,
    }),
    payload.find({
      collection: 'pages',
      depth: 0,
      limit: 0,
      pagination: false,
      select: { slug: true, updatedAt: true },
      overrideAccess: false,
    }),
  ])

  const products: SitemapSource['products'] = []
  for (let page = 1; ; page++) {
    const batch = await payload.find({
      collection: 'products',
      depth: 1,
      limit: BATCH,
      page,
      sort: '-updatedAt',
      select: { handle: true, updatedAt: true, images: true },
      // Only the file address of each photo is needed, not the whole media document. The address
      // is computed from the file name, so the name has to be selected too or `url` comes back null.
      populate: { media: { url: true, filename: true } },
      overrideAccess: false,
    })

    for (const product of batch.docs) {
      products.push({
        handle: product.handle,
        updatedAt: product.updatedAt,
        images: (product.images ?? []).flatMap((image: MediaRef) =>
          typeof image === 'object' && image?.url ? [image.url] : [],
        ),
      })
    }

    if (!batch.hasNextPage) break
  }

  return {
    homeUpdatedAt: pages.docs.find((doc) => doc.slug === 'home')?.updatedAt ?? null,
    collections: collections.docs.map((doc) => ({ handle: doc.handle, updatedAt: doc.updatedAt })),
    products,
    pages: pages.docs.map((doc) => ({ slug: doc.slug, updatedAt: doc.updatedAt })),
  }
})

/** The brand name shown everywhere, from the CMS with the built-in fallback. */
export function siteNameOf(settings: Pick<SiteSetting, 'siteName'>): string {
  return settings.siteName?.trim() || siteConfig.name
}

/** Organization + WebSite structured data, shown on the home page. */
export function buildSiteSchema(origin: string, settings: SiteSetting) {
  const name = siteNameOf(settings)
  const alternateNames = [...(settings.seo?.alternateNames ?? []), ...SEO_ALTERNATE_NAMES]
  const logo = toImageData(settings.logo, 'original')
  const business = settings.business

  return jsonLdGraph(
    buildOrganizationJsonLd({
      origin,
      name,
      alternateNames,
      logoUrl: logo ? new URL(logo.url, origin).toString() : null,
      sameAs: [settings.social?.instagram, settings.social?.facebook, settings.social?.tiktok],
      telephone: settings.whatsapp?.number,
      email: business?.email,
      address: business,
    }),
    buildWebSiteJsonLd({ origin, name, alternateNames }),
  )
}

/** Size of the generated share card (`app/(frontend)/og/route.tsx`). */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const

/**
 * Picture shown when a page is shared or listed without a better one: the image chosen in Site
 * settings, otherwise the generated brand card.
 */
export function defaultShareImage(origin: string, settings: SiteSetting): ShareImage {
  const name = siteNameOf(settings)
  const chosen = toImageData(settings.seo?.defaultOgImage, 'original')

  if (chosen) {
    return {
      url: new URL(chosen.url, origin).toString(),
      width: chosen.width,
      height: chosen.height,
      alt: chosen.alt || name,
    }
  }

  return { url: '/og', ...SHARE_IMAGE_SIZE, alt: name }
}

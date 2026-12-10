import type { MetadataRoute } from 'next'

import { toAbsoluteUrl } from '../catalog/origin'

import { publicPageSlug } from './page-slugs'

export type SitemapSource = {
  /** `updatedAt` of the home page document. */
  homeUpdatedAt?: string | null
  /** `noIndex` marks documents the editor hid from search engines; they are left out of the sitemap. */
  collections: Array<{ handle: string; updatedAt?: string | null; noIndex?: boolean }>
  products: Array<{
    handle: string
    updatedAt?: string | null
    images?: string[]
    noIndex?: boolean
  }>
  pages: Array<{ slug: string; updatedAt?: string | null; noIndex?: boolean }>
}

/** Slug of the CMS page that is the home page (served at `/`, so not listed twice). */
const HOME_SLUG = 'home'
const ALL_HANDLE = 'all'
/** Photos listed per product in the sitemap; the gallery's first shots are the ones worth indexing. */
const MAX_IMAGES = 4

function toDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined
  const date = new Date(value)

  return Number.isNaN(date.getTime()) ? undefined : date
}

function newest(values: Array<string | null | undefined>): Date | undefined {
  const dates = values.map(toDate).filter((date): date is Date => Boolean(date))

  return dates.length > 0 ? new Date(Math.max(...dates.map((date) => date.getTime()))) : undefined
}

/** Every indexable URL on the site. Search, wishlist, admin and filtered listings are left out. */
export function buildSitemap(origin: string, source: SitemapSource): MetadataRoute.Sitemap {
  const seen = new Set<string>()
  const entries: MetadataRoute.Sitemap = []

  const add = (path: string, lastModified?: Date, images?: string[]) => {
    const url = toAbsoluteUrl(origin, path)
    if (seen.has(url)) return
    seen.add(url)

    entries.push({
      url,
      ...(lastModified ? { lastModified } : {}),
      ...(images && images.length > 0
        ? { images: images.map((src) => toAbsoluteUrl(origin, src)) }
        : {}),
    })
  }

  const latestProduct = newest(source.products.map((product) => product.updatedAt))

  add('/', newest([source.homeUpdatedAt, latestProduct?.toISOString()]))
  add(`/collections/${ALL_HANDLE}`, latestProduct)

  for (const collection of source.collections) {
    if (collection.handle === ALL_HANDLE || collection.noIndex) continue
    add(`/collections/${encodeURIComponent(collection.handle)}`, toDate(collection.updatedAt))
  }

  for (const product of source.products) {
    if (product.noIndex) continue
    add(
      `/products/${encodeURIComponent(product.handle)}`,
      toDate(product.updatedAt),
      product.images?.slice(0, MAX_IMAGES),
    )
  }

  for (const page of source.pages) {
    if (page.slug === HOME_SLUG || page.noIndex) continue
    add(`/pages/${encodeURIComponent(publicPageSlug(page.slug))}`, toDate(page.updatedAt))
  }

  return entries
}

import { getPayloadClient } from '@/lib/payload'
import type { Category } from '@/payload-types'

import { cachedHit, cachedRead } from './cached'
import { toImageData, type ImageData } from './products'

/**
 * Data-access layer for collections (the `categories` collection; Shopify calls them
 * "collections"). Queries pass `overrideAccess: false` so the Local API enforces access rules.
 */

/** Handle of the virtual collection that lists every product. */
export const ALL_COLLECTION_HANDLE = 'all'

export type CollectionData = {
  /** `null` for the virtual "all" collection, which has no category filter. */
  id: string | null
  handle: string
  title: string
  description: string | null
  image: ImageData | null
  /** Editor overrides from the SEO group in the admin panel. */
  seo: Category['seo'] | null
}

const ALL_COLLECTION: CollectionData = {
  id: null,
  handle: ALL_COLLECTION_HANDLE,
  title: 'Products',
  description: null,
  image: null,
  seo: null,
}

const findCategoryByHandle = cachedHit(
  'category-by-handle',
  async (handle: string): Promise<CollectionData | null> => {
    const payload = await getPayloadClient()

    const { docs } = await payload.find({
      collection: 'categories',
      depth: 1,
      limit: 1,
      pagination: false,
      where: { handle: { equals: handle } },
      overrideAccess: false,
    })

    const category = docs[0]
    if (!category) return null

    return {
      id: category.id,
      handle: category.handle,
      title: category.title,
      description: category.description?.trim() || null,
      image: toImageData(category.image, 'original'),
      seo: category.seo ?? null,
    }
  },
)

/** Resolves a collection by URL handle, or `null` when it does not exist. */
export async function getCollectionByHandle(handle: string): Promise<CollectionData | null> {
  if (handle === ALL_COLLECTION_HANDLE) return ALL_COLLECTION

  return findCategoryByHandle(handle)
}

export type CollectionLink = { handle: string; title: string }

/** Every collection's name and handle, for link lists (home page text, sitemap-style footers). */
export const getCollectionLinks = cachedRead(
  'collection-links',
  async (): Promise<CollectionLink[]> => {
    const payload = await getPayloadClient()

    const { docs } = await payload.find({
      collection: 'categories',
      depth: 0,
      limit: 0,
      pagination: false,
      sort: 'title',
      select: { handle: true, title: true },
      overrideAccess: false,
    })

    return docs.map((doc) => ({ handle: doc.handle, title: doc.title }))
  },
)

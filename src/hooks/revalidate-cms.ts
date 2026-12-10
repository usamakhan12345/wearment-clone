import { revalidateTag } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

/** Cache tag shared by every cached CMS read (see `services/cached.ts`). */
export const CMS_CACHE_TAG = 'cms-content'

/** How long a read is served from the cache when nothing invalidates it sooner. */
export const CMS_CACHE_SECONDS = 60

/**
 * Drops the cached reads so a save in the admin panel shows on the site at once. It only works
 * inside a Next.js request (the admin panel); scripts that write through the Local API have no
 * request, and there the cache simply expires after `CMS_CACHE_SECONDS`.
 */
function expireCmsCache() {
  try {
    revalidateTag(CMS_CACHE_TAG, { expire: 0 })
  } catch {
    // Outside a request: the time-based expiry takes over.
  }
}

export const expireCmsCacheAfterGlobalChange: GlobalAfterChangeHook = ({ doc }) => {
  expireCmsCache()

  return doc
}

export const expireCmsCacheAfterChange: CollectionAfterChangeHook = ({ doc }) => {
  expireCmsCache()

  return doc
}

export const expireCmsCacheAfterDelete: CollectionAfterDeleteHook = ({ doc }) => {
  expireCmsCache()

  return doc
}

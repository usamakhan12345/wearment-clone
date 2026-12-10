import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import { CMS_CACHE_SECONDS, CMS_CACHE_TAG } from '@/hooks/revalidate-cms'

/**
 * Short-lived data cache for CMS reads. The storefront renders on every request, and each page
 * needs several database round trips (settings, header, footer, page content, product lists), which
 * is most of the time before the first byte. These helpers keep a read for `CMS_CACHE_SECONDS`, and
 * the `afterChange`/`afterDelete` hooks on the CMS collections drop everything the moment an editor
 * saves, so edits still appear immediately. A script that writes outside the admin panel shows up
 * after at most `CMS_CACHE_SECONDS`.
 *
 * Both helpers also wrap React's per-request `cache`, so one request never repeats a read.
 */

/** Caches every result. Only for reads whose arguments come from the CMS, never from visitors. */
export function cachedRead<Args extends unknown[], Result>(
  key: string,
  read: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return cache(
    unstable_cache(read, [key], { revalidate: CMS_CACHE_SECONDS, tags: [CMS_CACHE_TAG] }),
  )
}

class Miss extends Error {}

/**
 * Caches only results that exist. Arguments typed by visitors (a handle in the URL, a page
 * number) can name things that do not exist; those are never stored, so a crawler or attacker
 * cannot fill the cache with made-up addresses, and a missing item is looked up fresh every time.
 */
export function cachedHit<Args extends unknown[], Result>(
  key: string,
  read: (...args: Args) => Promise<Result | null | undefined>,
): (...args: Args) => Promise<Result | null> {
  const cached = unstable_cache(
    async (...args: Args): Promise<Result> => {
      const result = await read(...args)
      if (result === null || result === undefined) throw new Miss()

      return result
    },
    [key],
    { revalidate: CMS_CACHE_SECONDS, tags: [CMS_CACHE_TAG] },
  )

  return cache(async (...args: Args): Promise<Result | null> => {
    try {
      return await cached(...args)
    } catch (error) {
      if (error instanceof Miss) return null

      throw error
    }
  })
}

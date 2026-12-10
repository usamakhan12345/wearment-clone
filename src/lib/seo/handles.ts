import { slugify } from '../slugify'

import { cleanText } from './text'

/**
 * Plans clean product addresses. Most imported products kept a handle that ends in `-copy` and no
 * longer matches the (renamed) title, so `/products/sunset-rose-3pcs-set-copy` shows "Olive Mist".
 * A good address says what the page is: `/products/olive-mist-3pcs-set`.
 */

export type HandleInput = { id: string; title: string; handle: string; legacyHandles?: string[] }
export type HandleChange = { id: string; title: string; from: string; to: string }

/** Imported handles that were duplicated from another product: `...-copy`, `...-copy-1`. */
const COPY_SUFFIX = /-copy(?:-\d+)?$/

const MAX_LENGTH = 80

export const looksLikeCopyHandle = (handle: string) => COPY_SUFFIX.test(handle)

/** URL slug for a title: ASCII only, no emoji, cut at a word boundary. */
export function slugForTitle(title: string): string {
  const slug = slugify(cleanText(title)).replace(COPY_SUFFIX, '')
  if (slug.length <= MAX_LENGTH) return slug

  const cut = slug.slice(0, MAX_LENGTH)
  const lastHyphen = cut.lastIndexOf('-')

  return (lastHyphen > MAX_LENGTH * 0.6 ? cut.slice(0, lastHyphen) : cut).replace(/-+$/, '')
}

/**
 * The renames to make. By default only `-copy` handles change (a handle an editor chose by hand is
 * left alone); `onlyCopies: false` renames every handle that differs from its title. A new handle
 * never reuses any address that exists or ever existed (current or legacy handle of any product),
 * because the old address must keep redirecting to the right page. Two products with the same
 * title get `-2`, `-3`, ... in the order given.
 */
export function proposeHandles(
  products: readonly HandleInput[],
  { onlyCopies = true }: { onlyCopies?: boolean } = {},
): HandleChange[] {
  const taken = new Set(
    products.flatMap((product) => [product.handle, ...(product.legacyHandles ?? [])]),
  )
  const changes: HandleChange[] = []

  for (const product of products) {
    if (onlyCopies && !looksLikeCopyHandle(product.handle)) continue

    const base = slugForTitle(product.title)
    if (!base || base === product.handle) continue

    let candidate = base
    for (let n = 2; taken.has(candidate) && n < 100; n++) candidate = `${base}-${n}`
    if (taken.has(candidate)) continue

    taken.add(candidate)
    changes.push({ id: product.id, title: product.title, from: product.handle, to: candidate })
  }

  return changes
}

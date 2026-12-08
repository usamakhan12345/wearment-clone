import type { ImageData, ProductCardData } from '@/services/products'

/**
 * Wishlist data helpers. The wishlist lives in the visitor's browser (localStorage) and stores the
 * small card shape of each product, so the wishlist page can render without a database round trip.
 * Everything read back from storage is validated: it is user-editable data.
 */

export const WISHLIST_STORAGE_KEY = 'wishlist:v1'
export const WISHLIST_LIMIT = 60

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const toNumberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

function toImage(value: unknown): ImageData | null {
  if (!isRecord(value) || typeof value.url !== 'string') return null
  // Same-origin paths only: `//host/...` would point `next/image` at another site.
  if (!value.url.startsWith('/') || value.url.startsWith('//')) return null

  return {
    url: value.url,
    alt: typeof value.alt === 'string' ? value.alt : '',
    width: toNumberOrNull(value.width),
    height: toNumberOrNull(value.height),
  }
}

function toItem(value: unknown): ProductCardData | null {
  if (!isRecord(value)) return null

  const { id, handle, title } = value
  const price = toNumberOrNull(value.price)

  if (typeof id !== 'string' || typeof handle !== 'string' || typeof title !== 'string') return null
  if (!id || !handle || price === null) return null

  return {
    id,
    handle,
    title,
    price,
    compareAtPrice: toNumberOrNull(value.compareAtPrice),
    available: value.available !== false,
    image: toImage(value.image),
    hoverImage: toImage(value.hoverImage),
  }
}

/** Parses the stored JSON; anything malformed yields an empty list instead of throwing. */
export function parseWishlist(raw: string | null | undefined): ProductCardData[] {
  if (!raw) return []

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const seen = new Set<string>()

    return parsed
      .flatMap((entry) => {
        const item = toItem(entry)
        return item ? [item] : []
      })
      .filter((item) => (seen.has(item.id) ? false : Boolean(seen.add(item.id))))
      .slice(0, WISHLIST_LIMIT)
  } catch {
    return []
  }
}

/** Adds the product at the front when absent, removes it when present. */
export function toggleWishlistItem(
  items: ProductCardData[],
  product: ProductCardData,
): { items: ProductCardData[]; saved: boolean } {
  if (items.some((item) => item.id === product.id)) {
    return { items: items.filter((item) => item.id !== product.id), saved: false }
  }

  return { items: [product, ...items].slice(0, WISHLIST_LIMIT), saved: true }
}

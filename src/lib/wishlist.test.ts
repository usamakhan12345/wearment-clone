import { describe, expect, it } from 'vitest'

import type { ProductCardData } from '@/services/products'

import { WISHLIST_LIMIT, parseWishlist, toggleWishlistItem } from './wishlist'

const product = (id: string, overrides: Partial<ProductCardData> = {}): ProductCardData => ({
  id,
  title: `Product ${id}`,
  handle: `product-${id}`,
  price: 1000,
  compareAtPrice: null,
  available: true,
  image: null,
  hoverImage: null,
  ...overrides,
})

describe('parseWishlist', () => {
  it('returns an empty list for missing or malformed input', () => {
    expect(parseWishlist(null)).toEqual([])
    expect(parseWishlist('')).toEqual([])
    expect(parseWishlist('{not json')).toEqual([])
    expect(parseWishlist('{"id":"a"}')).toEqual([])
  })

  it('round-trips valid items', () => {
    const items = [
      product('a', { image: { url: '/api/media/file/a.webp', alt: 'A', width: 640, height: 800 } }),
    ]

    expect(parseWishlist(JSON.stringify(items))).toEqual(items)
  })

  it('drops entries that are not valid products', () => {
    const raw = JSON.stringify([
      product('ok'),
      { id: 'x' },
      null,
      'string',
      { ...product('nan'), price: 'free' },
    ])

    expect(parseWishlist(raw).map((item) => item.id)).toEqual(['ok'])
  })

  it('only keeps images that are same-origin paths', () => {
    const raw = JSON.stringify([
      { ...product('a'), image: { url: 'https://evil.example/x.png', alt: '' } },
      { ...product('b'), image: { url: 'javascript:alert(1)', alt: '' } },
    ])

    expect(parseWishlist(raw).map((item) => item.image)).toEqual([null, null])
  })

  it('removes duplicates and caps the length', () => {
    expect(parseWishlist(JSON.stringify([product('a'), product('a')]))).toHaveLength(1)

    const many = Array.from({ length: WISHLIST_LIMIT + 10 }, (_, index) => product(String(index)))
    expect(parseWishlist(JSON.stringify(many))).toHaveLength(WISHLIST_LIMIT)
  })
})

describe('toggleWishlistItem', () => {
  it('adds a new product at the front', () => {
    const result = toggleWishlistItem([product('a')], product('b'))

    expect(result.saved).toBe(true)
    expect(result.items.map((item) => item.id)).toEqual(['b', 'a'])
  })

  it('removes a product that is already saved', () => {
    const result = toggleWishlistItem([product('a'), product('b')], product('a'))

    expect(result.saved).toBe(false)
    expect(result.items.map((item) => item.id)).toEqual(['b'])
  })

  it('never grows past the limit', () => {
    const full = Array.from({ length: WISHLIST_LIMIT }, (_, index) => product(String(index)))
    const result = toggleWishlistItem(full, product('new'))

    expect(result.items).toHaveLength(WISHLIST_LIMIT)
    expect(result.items[0]?.id).toBe('new')
  })
})

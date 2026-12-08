import { describe, expect, it } from 'vitest'

import {
  CART_LINE_LIMIT,
  CART_MAX_QUANTITY,
  addCartItem,
  buildCartMessage,
  buildCartWhatsappUrl,
  cartKey,
  clampQuantity,
  getCartTotals,
  parseCart,
  removeCartItem,
  setCartItemQuantity,
  type CartItem,
  type CartLine,
} from './cart'

const line = (id: string, overrides: Partial<CartLine> = {}): CartLine => ({
  productId: `p${id}`,
  variantId: `v${id}`,
  handle: `product-${id}`,
  title: `Product ${id}`,
  options: [],
  unitPrice: 1000,
  compareAtPrice: null,
  image: null,
  ...overrides,
})

const item = (id: string, quantity = 1, overrides: Partial<CartLine> = {}): CartItem => ({
  ...line(id, overrides),
  key: cartKey(`p${id}`, `v${id}`),
  quantity,
})

describe('clampQuantity', () => {
  it('keeps whole numbers within 1..max', () => {
    expect(clampQuantity(3)).toBe(3)
    expect(clampQuantity(2.9)).toBe(2)
    expect(clampQuantity(0)).toBe(1)
    expect(clampQuantity(-4)).toBe(1)
    expect(clampQuantity(Number.NaN)).toBe(1)
    expect(clampQuantity(500)).toBe(CART_MAX_QUANTITY)
  })
})

describe('parseCart', () => {
  it('returns an empty cart for missing or malformed input', () => {
    expect(parseCart(null)).toEqual([])
    expect(parseCart('')).toEqual([])
    expect(parseCart('{not json')).toEqual([])
    expect(parseCart('{"productId":"a"}')).toEqual([])
  })

  it('round-trips valid items', () => {
    const items = [
      item('1', 2, {
        options: [{ name: 'Size', value: 'M' }],
        compareAtPrice: 1500,
        image: { url: '/api/media/file/a.webp', alt: 'A' },
      }),
    ]

    expect(parseCart(JSON.stringify(items))).toEqual(items)
  })

  it('drops invalid entries and duplicates, and repairs quantities', () => {
    const raw = JSON.stringify([
      item('1'),
      { productId: 'x' },
      null,
      'string',
      { ...item('2'), unitPrice: -5 },
      { ...item('3'), unitPrice: 'free' },
      { ...item('4'), quantity: 'two' },
      { ...item('5'), quantity: 999 },
      { ...item('6'), quantity: 0 },
      item('1', 5),
    ])

    const parsed = parseCart(raw)

    expect(parsed.map((entry) => entry.productId)).toEqual(['p1', 'p5', 'p6'])
    expect(parsed.find((entry) => entry.productId === 'p5')?.quantity).toBe(CART_MAX_QUANTITY)
    expect(parsed.find((entry) => entry.productId === 'p6')?.quantity).toBe(1)
  })

  it('only accepts same-origin image paths and sane compare-at prices', () => {
    const [remote, protocolRelative, local, cheaper] = parseCart(
      JSON.stringify([
        { ...item('1'), image: { url: 'https://evil.example/a.png', alt: '' } },
        { ...item('2'), image: { url: '//evil.example/a.png', alt: '' } },
        { ...item('3'), image: { url: '/api/media/file/a.webp', alt: 'ok' } },
        { ...item('4'), compareAtPrice: 10 },
      ]),
    )

    expect(remote?.image).toBeNull()
    expect(protocolRelative?.image).toBeNull()
    expect(local?.image).toEqual({ url: '/api/media/file/a.webp', alt: 'ok' })
    expect(cheaper?.compareAtPrice).toBeNull()
  })

  it('caps the number of lines', () => {
    const many = Array.from({ length: CART_LINE_LIMIT + 10 }, (_, index) => item(String(index)))

    expect(parseCart(JSON.stringify(many))).toHaveLength(CART_LINE_LIMIT)
  })
})

describe('addCartItem', () => {
  it('appends a new variant', () => {
    const { items, added } = addCartItem([item('1')], line('2'), 2)

    expect(added).toBe(true)
    expect(items.map((entry) => [entry.productId, entry.quantity])).toEqual([
      ['p1', 1],
      ['p2', 2],
    ])
  })

  it('raises the quantity of an existing variant and refreshes its price', () => {
    const { items } = addCartItem([item('1', 2)], line('1', { unitPrice: 900 }), 3)

    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ quantity: 5, unitPrice: 900 })
  })

  it('treats different variants of one product as separate lines', () => {
    const first = line('1', { variantId: 'small' })
    const second = line('1', { variantId: 'large' })
    const { items } = addCartItem(addCartItem([], first).items, second)

    expect(items.map((entry) => entry.key)).toEqual(['p1:small', 'p1:large'])
  })

  it('caps the quantity per line', () => {
    const { items } = addCartItem([item('1', CART_MAX_QUANTITY - 1)], line('1'), 5)

    expect(items[0]?.quantity).toBe(CART_MAX_QUANTITY)
  })

  it('refuses a new line once the cart is full but still updates existing ones', () => {
    const full = Array.from({ length: CART_LINE_LIMIT }, (_, index) => item(String(index)))

    expect(addCartItem(full, line('new')).added).toBe(false)
    expect(addCartItem(full, line('0')).added).toBe(true)
  })

  it('does not mutate its input', () => {
    const original = [item('1')]
    addCartItem(original, line('1'), 2)

    expect(original[0]?.quantity).toBe(1)
  })
})

describe('setCartItemQuantity / removeCartItem', () => {
  const items = [item('1', 2), item('2', 1)]

  it('sets and clamps the quantity', () => {
    expect(setCartItemQuantity(items, 'p1:v1', 4)[0]?.quantity).toBe(4)
    expect(setCartItemQuantity(items, 'p1:v1', 999)[0]?.quantity).toBe(CART_MAX_QUANTITY)
  })

  it('removes a line when the quantity drops below one', () => {
    expect(setCartItemQuantity(items, 'p1:v1', 0).map((entry) => entry.productId)).toEqual(['p2'])
  })

  it('removes by key and ignores unknown keys', () => {
    expect(removeCartItem(items, 'p2:v2').map((entry) => entry.productId)).toEqual(['p1'])
    expect(removeCartItem(items, 'nope')).toHaveLength(2)
  })
})

describe('getCartTotals', () => {
  it('sums units, subtotal and savings', () => {
    const totals = getCartTotals([
      item('1', 2, { unitPrice: 2990, compareAtPrice: 4000 }),
      item('2', 1, { unitPrice: 1500 }),
    ])

    expect(totals).toEqual({ count: 3, lines: 2, subtotal: 7480, savings: 2020 })
  })

  it('is zero for an empty cart', () => {
    expect(getCartTotals([])).toEqual({ count: 0, lines: 0, subtotal: 0, savings: 0 })
  })
})

describe('buildCartMessage', () => {
  const items = [
    item('1', 2, {
      title: 'Mustard Kurta Set',
      options: [
        { name: 'Size', value: 'M' },
        { name: 'Colour', value: 'Mustard' },
      ],
      unitPrice: 2990,
      compareAtPrice: 4000,
    }),
    item('2', 1, { title: 'Lawn Dupatta', unitPrice: 1500 }),
  ]

  it('lists every item with options, quantity, line total and a product link', () => {
    const message = buildCartMessage(items, {
      storeName: 'Zier Collections',
      origin: 'https://shop.example/',
    })

    expect(message).toContain("Hi Zier Collections! I'd like to place this order:")
    expect(message).toContain('*1. Mustard Kurta Set*')
    expect(message).toContain('Size: M, Colour: Mustard')
    expect(message).toContain('Rs.2,990.00 x 2 = Rs.5,980.00')
    expect(message).toContain('https://shop.example/products/product-1')
    expect(message).toContain('*2. Lawn Dupatta*')
    expect(message).toContain('Rs.1,500.00 x 1 = Rs.1,500.00')
    expect(message).toContain('https://shop.example/products/product-2')
  })

  it('ends with the item count, savings and the total', () => {
    const message = buildCartMessage(items, { origin: 'https://shop.example' })

    expect(message).toContain('Items: 3')
    expect(message).toContain('You save: Rs.2,020.00')
    expect(message).toContain('*Total: Rs.7,480.00*')
  })

  it('leaves out the savings line when nothing is discounted', () => {
    expect(buildCartMessage([item('2')])).not.toContain('You save')
  })

  it('omits links unless an origin is given or the detail level has them', () => {
    expect(buildCartMessage(items)).not.toContain('https://')
    expect(
      buildCartMessage(items, { origin: 'https://shop.example', detail: 'plain' }),
    ).not.toContain('https://')
  })

  it('writes one line per item in compact mode', () => {
    const message = buildCartMessage(items, { detail: 'compact' })

    expect(message).toContain(
      '1. Mustard Kurta Set (Size: M, Colour: Mustard) - 2 x Rs.2,990.00 = Rs.5,980.00',
    )
    expect(message).toContain('2. Lawn Dupatta - 1 x Rs.1,500.00 = Rs.1,500.00')
  })

  it('strips WhatsApp formatting characters from product text', () => {
    const message = buildCartMessage([item('1', 1, { title: '*Sale* _kurta_ ~set~' })])

    expect(message).toContain('*1. Sale kurta set*')
  })
})

describe('buildCartWhatsappUrl', () => {
  it('returns null for an empty cart or an unusable number', () => {
    expect(buildCartWhatsappUrl('923001234567', [])).toBeNull()
    expect(buildCartWhatsappUrl(null, [item('1')])).toBeNull()
    expect(buildCartWhatsappUrl('abc', [item('1')])).toBeNull()
  })

  it('builds a wa.me link carrying the encoded message', () => {
    const url = buildCartWhatsappUrl('+92 300 1234567', [item('1', 2)], {
      storeName: 'Zier',
      origin: 'https://shop.example',
    })

    expect(url?.startsWith('https://wa.me/923001234567?text=')).toBe(true)

    const text = decodeURIComponent(url!.split('?text=')[1]!)
    expect(text).toContain('*1. Product 1*')
    expect(text).toContain('https://shop.example/products/product-1')
    expect(text).toContain('*Total: Rs.2,000.00*')
  })

  it('drops product links, then switches to compact lines, when the message gets too long', () => {
    const long = Array.from({ length: CART_LINE_LIMIT }, (_, index) =>
      item(String(index), 3, {
        title: `A rather long product title for number ${index} in a big order`,
        options: [
          { name: 'Size', value: 'Extra Large' },
          { name: 'Colour', value: 'Midnight Blue' },
        ],
      }),
    )

    const url = buildCartWhatsappUrl('923001234567', long, { origin: 'https://shop.example' })
    const text = decodeURIComponent(url!.split('?text=')[1]!)

    expect(text).not.toContain('https://shop.example')
    expect(text).toContain('Items: 75')
    expect(text).toContain('*Total: Rs.75,000.00*')
  })
})

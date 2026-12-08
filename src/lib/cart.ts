import { buildWhatsappUrl } from './catalog/whatsapp'
import { formatPrice } from './format'

/**
 * Cart data helpers. There is no checkout: the cart lives in the visitor's browser (localStorage)
 * and is "checked out" by sending its contents to the store's WhatsApp chat as one message. Prices
 * are the ones shown when the item was added. Everything read back from storage is validated: it
 * is user-editable data.
 */

export const CART_STORAGE_KEY = 'cart:v1'
/** Distinct product variants in the cart. Keeps the WhatsApp message a sensible length. */
export const CART_LINE_LIMIT = 25
export const CART_MAX_QUANTITY = 20

const MAX_TEXT_LENGTH = 200
const MAX_OPTIONS = 3
/** Longest URL-encoded message that is still safe to put in a `wa.me` link. */
const MAX_ENCODED_MESSAGE = 3500

export type CartOption = { name: string; value: string }
export type CartImage = { url: string; alt: string }

export type CartItem = {
  /** `productId:variantId`: one line per product variant. */
  key: string
  productId: string
  variantId: string
  handle: string
  title: string
  /** Chosen option values, e.g. Size: M. Empty for single-variant products. */
  options: CartOption[]
  unitPrice: number
  compareAtPrice: number | null
  quantity: number
  image: CartImage | null
}

/** What the product page hands over when adding to the cart. */
export type CartLine = Omit<CartItem, 'key' | 'quantity'>

export type CartTotals = {
  /** Units across all lines. */
  count: number
  lines: number
  subtotal: number
  /** How much less than the regular (compare-at) prices the cart costs. */
  savings: number
}

export const cartKey = (productId: string, variantId: string) => `${productId}:${variantId}`

/** A whole number from 1 to `CART_MAX_QUANTITY`; anything else becomes 1. */
export function clampQuantity(value: number): number {
  const whole = Math.trunc(value)
  if (!Number.isFinite(whole) || whole < 1) return 1

  return Math.min(whole, CART_MAX_QUANTITY)
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const toText = (value: unknown): string =>
  typeof value === 'string' ? value.trim().slice(0, MAX_TEXT_LENGTH) : ''

const toPrice = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null

/** Same-origin paths only: stored data must not be able to point `next/image` at another host. */
function toImage(value: unknown): CartImage | null {
  if (!isRecord(value) || typeof value.url !== 'string') return null
  if (!value.url.startsWith('/') || value.url.startsWith('//')) return null

  return { url: value.url, alt: toText(value.alt) }
}

function toOptions(value: unknown): CartOption[] {
  if (!Array.isArray(value)) return []

  return value
    .flatMap((entry) => {
      if (!isRecord(entry)) return []

      const name = toText(entry.name)
      const optionValue = toText(entry.value)

      return name && optionValue ? [{ name, value: optionValue }] : []
    })
    .slice(0, MAX_OPTIONS)
}

function toItem(value: unknown): CartItem | null {
  if (!isRecord(value)) return null

  const productId = toText(value.productId)
  const variantId = toText(value.variantId)
  const handle = toText(value.handle)
  const title = toText(value.title)
  const unitPrice = toPrice(value.unitPrice)
  const quantity = typeof value.quantity === 'number' ? value.quantity : Number.NaN

  if (!productId || !variantId || !handle || !title || unitPrice === null) return null
  if (!Number.isFinite(quantity)) return null

  const compareAtPrice = toPrice(value.compareAtPrice)

  return {
    key: cartKey(productId, variantId),
    productId,
    variantId,
    handle,
    title,
    options: toOptions(value.options),
    unitPrice,
    compareAtPrice: compareAtPrice !== null && compareAtPrice > unitPrice ? compareAtPrice : null,
    quantity: clampQuantity(quantity),
    image: toImage(value.image),
  }
}

/** Parses the stored JSON; anything malformed yields an empty cart instead of throwing. */
export function parseCart(raw: string | null | undefined): CartItem[] {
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
      .filter((item) => (seen.has(item.key) ? false : Boolean(seen.add(item.key))))
      .slice(0, CART_LINE_LIMIT)
  } catch {
    return []
  }
}

/**
 * Adds `quantity` units of a variant. A variant already in the cart gets its quantity raised and its
 * details refreshed (latest price); a new one goes to the end. `added` is false only when the cart
 * already holds `CART_LINE_LIMIT` other lines.
 */
export function addCartItem(
  items: CartItem[],
  line: CartLine,
  quantity = 1,
): { items: CartItem[]; added: boolean } {
  const key = cartKey(line.productId, line.variantId)
  const index = items.findIndex((item) => item.key === key)

  if (index >= 0) {
    const next = [...items]
    next[index] = { ...line, key, quantity: clampQuantity(items[index]!.quantity + quantity) }

    return { items: next, added: true }
  }

  if (items.length >= CART_LINE_LIMIT) return { items, added: false }

  return { items: [...items, { ...line, key, quantity: clampQuantity(quantity) }], added: true }
}

/** Sets a line's quantity; zero or less removes the line. */
export function setCartItemQuantity(items: CartItem[], key: string, quantity: number): CartItem[] {
  if (quantity < 1) return removeCartItem(items, key)

  return items.map((item) =>
    item.key === key ? { ...item, quantity: clampQuantity(quantity) } : item,
  )
}

export function removeCartItem(items: CartItem[], key: string): CartItem[] {
  return items.filter((item) => item.key !== key)
}

export function getCartTotals(items: readonly CartItem[]): CartTotals {
  let count = 0
  let subtotal = 0
  let savings = 0

  for (const item of items) {
    count += item.quantity
    subtotal += item.unitPrice * item.quantity
    if (item.compareAtPrice) savings += (item.compareAtPrice - item.unitPrice) * item.quantity
  }

  return { count, lines: items.length, subtotal, savings }
}

// ---- WhatsApp order message ----------------------------------------------------------------

/**
 * How much of each item goes into the message. The link tries them in order until the message fits.
 *  - `full`: title, options, price maths and a link to the product page
 *  - `plain`: the same without links
 *  - `compact`: one line per item
 */
export type CartMessageDetail = 'full' | 'plain' | 'compact'

type CartMessageOptions = {
  storeName?: string
  /** Site origin used for product links, e.g. `https://example.com`. Omit to leave links out. */
  origin?: string
  detail?: CartMessageDetail
}

/** WhatsApp turns `*`, `_`, `~` and backticks into formatting; keep product text from doing that. */
const stripFormatting = (text: string) =>
  text
    .replace(/[*_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const describeOptions = (item: CartItem) =>
  item.options
    .map((option) => `${stripFormatting(option.name)}: ${stripFormatting(option.value)}`)
    .join(', ')

const productLink = (origin: string, item: CartItem) =>
  `${origin.replace(/\/+$/, '')}/products/${encodeURIComponent(item.handle)}`

function describeItem(
  item: CartItem,
  index: number,
  detail: CartMessageDetail,
  origin: string,
): string {
  const number = index + 1
  const lineTotal = formatPrice(item.unitPrice * item.quantity)
  const options = describeOptions(item)

  if (detail === 'compact') {
    return `${number}. ${stripFormatting(item.title)}${options ? ` (${options})` : ''} - ${item.quantity} x ${formatPrice(item.unitPrice)} = ${lineTotal}`
  }

  return [
    `*${number}. ${stripFormatting(item.title)}*`,
    options,
    `${formatPrice(item.unitPrice)} x ${item.quantity} = ${lineTotal}`,
    detail === 'full' && origin ? productLink(origin, item) : '',
  ]
    .filter(Boolean)
    .join('\n')
}

/** The order message: one entry per cart line, then the item count, savings and the total. */
export function buildCartMessage(
  items: readonly CartItem[],
  { storeName, origin = '', detail = 'full' }: CartMessageOptions = {},
): string {
  const totals = getCartTotals(items)
  const name = storeName ? stripFormatting(storeName) : ''

  const summary = [
    `Items: ${totals.count}`,
    totals.savings > 0 ? `You save: ${formatPrice(totals.savings)}` : '',
    `*Total: ${formatPrice(totals.subtotal)}*`,
  ].filter(Boolean)

  const entries = items.map((item, index) => describeItem(item, index, detail, origin))
  const separator = detail === 'compact' ? '\n' : '\n\n'

  return [
    `Hi${name ? ` ${name}` : ''}! I'd like to place this order:`,
    '',
    entries.join(separator),
    '',
    summary.join('\n'),
    '',
    'Please confirm availability and delivery details. Thank you!',
  ].join('\n')
}

/**
 * `wa.me` link that opens a chat with the whole cart as the message, or `null` when the cart is
 * empty or the number is unusable. Long carts fall back to a shorter message format so the link
 * stays within what browsers and WhatsApp accept.
 */
export function buildCartWhatsappUrl(
  number: string | null | undefined,
  items: readonly CartItem[],
  options: Omit<CartMessageOptions, 'detail'> = {},
): string | null {
  if (items.length === 0) return null

  const levels: CartMessageDetail[] = options.origin
    ? ['full', 'plain', 'compact']
    : ['plain', 'compact']

  let message = ''

  for (const detail of levels) {
    message = buildCartMessage(items, { ...options, detail })
    if (encodeURIComponent(message).length <= MAX_ENCODED_MESSAGE) break
  }

  return buildWhatsappUrl(number, message)
}

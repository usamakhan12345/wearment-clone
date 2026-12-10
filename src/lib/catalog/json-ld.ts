/** schema.org Product structured data for the product page. */

export type ProductVariantInput = {
  /** Variant label as shown in the shop, e.g. "M". */
  title?: string | null
  sku?: string | null
  price?: number | null
  available: boolean
  /** Value of the option the variants differ by (e.g. the size), when it is a size or a colour. */
  size?: string | null
  color?: string | null
}

export type ReturnPolicyInput = {
  /** Length of the return window in days. */
  days: number
  /** ISO 3166-1 country the policy applies to. */
  country: string
  /** Page that explains the policy. */
  url?: string
}

export type ProductJsonLdInput = {
  name: string
  description?: string | null
  /** Absolute URLs when possible. */
  images?: string[]
  url?: string | null
  sku?: string | null
  brand?: string | null
  /** Collection the product belongs to (e.g. "Linen"). */
  category?: string | null
  /** Shown as the seller of the offer. */
  sellerName?: string | null
  price?: number | null
  currency?: string
  available: boolean
  /**
   * The sellable options (sizes). With two or more the product is described as a `ProductGroup`
   * whose variants carry their own price and stock, which is what Google expects for sizes.
   */
  variants?: ProductVariantInput[]
  /** Stable id of the group, e.g. the product handle. */
  groupId?: string | null
  returnPolicy?: ReturnPolicyInput | null
}

export type ProductJsonLd = Record<string, unknown>

const isPrice = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

function buildOffer(
  input: ProductJsonLdInput,
  price: number,
  available: boolean,
): Record<string, unknown> {
  return {
    '@type': 'Offer',
    ...(input.url ? { url: input.url } : {}),
    price: price.toFixed(2),
    priceCurrency: input.currency ?? 'PKR',
    itemCondition: 'https://schema.org/NewCondition',
    availability: available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    ...(input.sellerName ? { seller: { '@type': 'Organization', name: input.sellerName } } : {}),
    ...(input.returnPolicy
      ? {
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: input.returnPolicy.country,
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: input.returnPolicy.days,
            returnFees: 'https://schema.org/ReturnShippingFees',
            ...(input.returnPolicy.url ? { merchantReturnLink: input.returnPolicy.url } : {}),
          },
        }
      : {}),
  }
}

export function buildProductJsonLd(input: ProductJsonLdInput): ProductJsonLd {
  const variants = (input.variants ?? []).filter((variant) => isPrice(variant.price))
  const isGroup = variants.length > 1

  const data: ProductJsonLd = {
    '@context': 'https://schema.org',
    '@type': isGroup ? 'ProductGroup' : 'Product',
    ...(input.url ? { '@id': `${input.url}#product`, url: input.url } : {}),
    name: input.name,
  }

  if (input.description) data.description = input.description
  if (input.category) data.category = input.category
  if (input.images && input.images.length > 0) data.image = input.images
  if (input.sku) data.sku = input.sku
  if (input.brand) data.brand = { '@type': 'Brand', name: input.brand }

  if (isGroup) {
    if (input.groupId) data.productGroupID = input.groupId

    const varies = [
      variants.some((variant) => variant.size) ? 'https://schema.org/size' : null,
      variants.some((variant) => variant.color) ? 'https://schema.org/color' : null,
    ].filter((value): value is string => value !== null)
    if (varies.length > 0) data.variesBy = varies

    data.hasVariant = variants.map((variant) => ({
      '@type': 'Product',
      name: variant.title ? `${input.name} - ${variant.title}` : input.name,
      ...(variant.sku ? { sku: variant.sku } : {}),
      ...(variant.size ? { size: variant.size } : {}),
      ...(variant.color ? { color: variant.color } : {}),
      ...(input.images && input.images.length > 0 ? { image: input.images[0] } : {}),
      offers: buildOffer(input, variant.price as number, variant.available),
    }))
  } else if (isPrice(input.price)) {
    data.offers = buildOffer(input, input.price, input.available)
  }

  return data
}

// Characters that could terminate the inline script element or the JS string, as JSON escapes.
const ESCAPES: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  [String.fromCharCode(0x2028)]: '\\u2028',
  [String.fromCharCode(0x2029)]: '\\u2029',
}

/** JSON for an inline `<script type="application/ld+json">`; escapes characters that could close it. */
export function serializeJsonLd(data: ProductJsonLd): string {
  return JSON.stringify(data).replace(
    new RegExp(`[${Object.keys(ESCAPES).join('')}]`, 'g'),
    (character) => ESCAPES[character] ?? character,
  )
}

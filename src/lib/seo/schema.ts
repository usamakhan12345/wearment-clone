import { toAbsoluteUrl } from '../catalog/origin'

import { SEO_COUNTRY } from './defaults'

/** schema.org structured data builders. Pure: callers pass in everything, including the origin. */

export type JsonLdNode = Record<string, unknown>

const CONTEXT = 'https://schema.org'

/** Several nodes in one `<script>`: `@context` once, each node linkable by `@id`. */
export function jsonLdGraph(...nodes: Array<JsonLdNode | null | undefined>): JsonLdNode {
  return {
    '@context': CONTEXT,
    '@graph': nodes.flatMap((node) => {
      if (!node) return []
      const { '@context': _context, ...rest } = node

      return [rest]
    }),
  }
}

const isHttpUrl = (value: unknown): value is string =>
  typeof value === 'string' && /^https?:\/\//i.test(value.trim())

/** `923712482450` or `+92 371 2482450` -> `+923712482450`; null when it cannot be a phone number. */
export function toE164(value: string | null | undefined): string | null {
  const digits = (value ?? '').replace(/\D/g, '')

  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null
}

type Address = {
  streetAddress?: string | null
  city?: string | null
  region?: string | null
  postalCode?: string | null
  country?: string | null
}

type OrganizationInput = {
  origin: string
  name: string
  alternateNames?: readonly string[]
  logoUrl?: string | null
  sameAs?: Array<string | null | undefined>
  telephone?: string | null
  email?: string | null
  address?: Address | null
}

export function buildOrganizationJsonLd(input: OrganizationInput): JsonLdNode {
  const node: JsonLdNode = {
    '@context': CONTEXT,
    '@type': 'Organization',
    '@id': `${input.origin}/#organization`,
    name: input.name,
    url: input.origin,
  }

  const alternates = [...new Set(input.alternateNames ?? [])].filter(
    (name) => name.trim() && name.trim().toLowerCase() !== input.name.trim().toLowerCase(),
  )
  if (alternates.length > 0) node.alternateName = alternates

  if (input.logoUrl) node.logo = { '@type': 'ImageObject', url: input.logoUrl }

  const sameAs = (input.sameAs ?? []).filter(isHttpUrl)
  if (sameAs.length > 0) node.sameAs = sameAs

  const phone = toE164(input.telephone)
  const email = input.email?.trim()
  if (phone || email) {
    node.contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      ...(phone ? { telephone: phone } : {}),
      ...(email ? { email } : {}),
      areaServed: SEO_COUNTRY,
      availableLanguage: ['English', 'Urdu'],
    }
  }

  const address = input.address
  if (address && (address.streetAddress || address.city || address.region || address.postalCode)) {
    node.address = {
      '@type': 'PostalAddress',
      ...(address.streetAddress ? { streetAddress: address.streetAddress } : {}),
      ...(address.city ? { addressLocality: address.city } : {}),
      ...(address.region ? { addressRegion: address.region } : {}),
      ...(address.postalCode ? { postalCode: address.postalCode } : {}),
      addressCountry: address.country || SEO_COUNTRY,
    }
  }

  return node
}

type WebSiteInput = {
  origin: string
  name: string
  alternateNames?: readonly string[]
  inLanguage?: string
}

/** The WebSite node also declares the site search so Google can offer a sitelinks search box. */
export function buildWebSiteJsonLd(input: WebSiteInput): JsonLdNode {
  const alternates = [...new Set(input.alternateNames ?? [])].filter(
    (name) => name.trim() && name.trim().toLowerCase() !== input.name.trim().toLowerCase(),
  )

  return {
    '@context': CONTEXT,
    '@type': 'WebSite',
    '@id': `${input.origin}/#website`,
    url: input.origin,
    name: input.name,
    ...(alternates.length > 0 ? { alternateName: alternates } : {}),
    inLanguage: input.inLanguage ?? 'en-PK',
    publisher: { '@id': `${input.origin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${input.origin}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  }
}

type Crumb = { name: string; path?: string }

export function buildBreadcrumbJsonLd(origin: string, crumbs: Crumb[]): JsonLdNode {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      ...(crumb.path ? { item: toAbsoluteUrl(origin, crumb.path) } : {}),
    })),
  }
}

type ListItemInput = { name: string; path: string; image?: string | null }

export function buildItemListJsonLd(
  origin: string,
  name: string,
  items: ListItemInput[],
  /** Position of the first item; later pages of a listing continue the count. */
  startPosition = 1,
): JsonLdNode {
  return {
    '@context': CONTEXT,
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: startPosition + index,
      url: toAbsoluteUrl(origin, item.path),
      name: item.name,
      ...(item.image ? { image: toAbsoluteUrl(origin, item.image) } : {}),
    })),
  }
}

type CollectionPageInput = {
  origin: string
  name: string
  description?: string | null
  path: string
  items: ListItemInput[]
  startPosition?: number
}

export function buildCollectionPageJsonLd(input: CollectionPageInput): JsonLdNode {
  const url = toAbsoluteUrl(input.origin, input.path)
  const { '@context': _context, ...list } = buildItemListJsonLd(
    input.origin,
    input.name,
    input.items,
    input.startPosition,
  )

  return {
    '@context': CONTEXT,
    '@type': 'CollectionPage',
    '@id': `${url}#webpage`,
    url,
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    isPartOf: { '@id': `${input.origin}/#website` },
    mainEntity: list,
  }
}

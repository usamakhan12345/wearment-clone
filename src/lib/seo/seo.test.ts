import { describe, expect, it } from 'vitest'

import {
  ALL_PRODUCTS_DESCRIPTION,
  BRAND_SOCIAL_DEFAULTS,
  DEFAULT_FAQ,
  DESCRIPTION_MAX,
  HOME_DESCRIPTION,
  HOME_TITLE_TAIL,
} from './defaults'
import { buildPageMetadata } from './metadata'
import { collectionMeta, homeMeta, pageMeta, productMeta } from './meta'
import { isLocalOrigin, pickSiteOrigin } from './origin'
import { proposeHandles, slugForTitle } from './handles'
import { publicPagePath, publicPageSlug, storedPageSlug } from './page-slugs'
import { buildRobots } from './robots'
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildItemListJsonLd,
  buildOrganizationJsonLd,
  buildWebPageJsonLd,
  buildWebSiteJsonLd,
  jsonLdGraph,
  pageTypeFor,
  toE164,
} from './schema'
import { buildSitemap } from './sitemap'
import { mergeSocialLinks } from './social'
import { cleanAlt, cleanText, joinWithin, leadParagraph } from './text'
import { variantsForSchema } from './variants'
import { buildIco } from '../brand/ico'

const paragraph = (text: string) => ({ type: 'paragraph', children: [{ type: 'text', text }] })
const heading = (text: string) => ({
  type: 'heading',
  tag: 'h3',
  children: [{ type: 'text', text }],
})
const doc = (...children: unknown[]) => ({ root: { type: 'root', children } })

describe('pickSiteOrigin / isLocalOrigin', () => {
  it('prefers an explicit SITE_URL over the request host', () => {
    expect(
      pickSiteOrigin({
        siteUrl: 'https://ziercollections.com/',
        configured: true,
        requestOrigin: 'https://other.vercel.app',
      }),
    ).toBe('https://ziercollections.com')
  })

  it('falls back to the request host when SITE_URL is not set', () => {
    expect(
      pickSiteOrigin({
        siteUrl: 'http://localhost:3000',
        configured: false,
        requestOrigin: 'https://shop.example.com',
      }),
    ).toBe('https://shop.example.com')
  })

  it('uses the default when there is neither', () => {
    expect(
      pickSiteOrigin({ siteUrl: 'http://localhost:3000', configured: false, requestOrigin: null }),
    ).toBe('http://localhost:3000')
  })

  it('recognises localhost-style origins', () => {
    expect(isLocalOrigin('http://localhost:3000')).toBe(true)
    expect(isLocalOrigin('http://127.0.0.1:3001')).toBe(true)
    expect(isLocalOrigin('not a url')).toBe(true)
    expect(isLocalOrigin('https://ziercollections.com')).toBe(false)
  })
})

describe('text helpers', () => {
  it('strips decorative emoji and extra whitespace', () => {
    expect(cleanText('🩵 Soft   Sky Blue ✨ Color')).toBe('Soft Sky Blue Color')
  })

  it('picks the first real paragraph, skipping headings and short lines', () => {
    const data = doc(
      heading('Key Features'),
      paragraph('Short'),
      paragraph('A charming sky blue floral outfit paired with a coral lawn dupatta.'),
      paragraph('Another long paragraph that should not be picked because the first one wins.'),
    )

    expect(leadParagraph(data)).toBe(
      'A charming sky blue floral outfit paired with a coral lawn dupatta.',
    )
    expect(leadParagraph(doc(paragraph('tiny')))).toBe('')
    expect(leadParagraph(null)).toBe('')
  })

  it('keeps the tail whole and fits the limit', () => {
    const out = joinWithin(60, 'word '.repeat(40), 'Order on WhatsApp.')

    expect(out.length).toBeLessThanOrEqual(60)
    expect(out.endsWith('Order on WhatsApp.')).toBe(true)
  })
})

describe('built-in copy', () => {
  it('fits search result limits', () => {
    expect(HOME_DESCRIPTION.length).toBeLessThanOrEqual(DESCRIPTION_MAX)
    expect(ALL_PRODUCTS_DESCRIPTION.length).toBeLessThanOrEqual(DESCRIPTION_MAX)
    expect(`ZIER Collections | ${HOME_TITLE_TAIL}`.length).toBeLessThanOrEqual(60)
  })

  it('mentions the terms the store wants to rank for', () => {
    expect(HOME_DESCRIPTION).toMatch(/Zier/)
    expect(HOME_DESCRIPTION).toMatch(/ladies suits/i)
    expect(HOME_TITLE_TAIL).toMatch(/Ladies Suits/)
  })
})

describe('productMeta', () => {
  const base = { title: 'Olive Mist 3PCS SET', brand: 'Zier Collections', available: true }

  it('builds a snippet from the lead paragraph, price and a call to action', () => {
    const meta = productMeta({
      ...base,
      lead: 'A fresh olive lawn 3-piece set with a printed dupatta for everyday summer wear.',
      price: 3490,
    })

    expect(meta.title).toBe('Olive Mist 3PCS SET')
    expect(meta.description).toContain('Rs 3,490.')
    expect(meta.description).toContain('Order online or on WhatsApp.')
    expect(meta.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX)
  })

  it('falls back to a generated sentence when there is no description', () => {
    const meta = productMeta({ ...base, lead: '', price: 2990 })

    expect(meta.description).toMatch(/^Olive Mist 3PCS SET from Zier Collections\./)
  })

  it('never exceeds the limit, even for a very long lead', () => {
    const meta = productMeta({ ...base, lead: 'x '.repeat(400), price: 1000 })

    expect(meta.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX)
    expect(meta.description.endsWith('Order online or on WhatsApp.')).toBe(true)
  })

  it('says so when the product is sold out', () => {
    expect(productMeta({ ...base, lead: '', available: false }).description).toContain(
      'Currently sold out.',
    )
  })

  it('lets the editor override title and description', () => {
    const meta = productMeta({
      ...base,
      lead: 'ignored',
      seo: { metaTitle: ' Custom title ', metaDescription: 'Custom snippet.' },
    })

    expect(meta).toEqual({ title: 'Custom title', description: 'Custom snippet.' })
  })
})

describe('collectionMeta', () => {
  const base = { isAll: false, title: 'Linen', siteName: 'ZIER Collections', page: 1 }

  it('uses the CMS description, then a generated one', () => {
    expect(collectionMeta({ ...base, description: 'Soft linen suits.' }).description).toBe(
      'Soft linen suits.',
    )
    expect(collectionMeta(base).description).toContain('Shop Linen from ZIER Collections')
  })

  it('gives the all-products listing its own title', () => {
    const meta = collectionMeta({ ...base, isAll: true, title: 'Products' })

    expect(meta.title).toBe('Shop All Ladies Suits & Clothing')
    expect(meta.description).toBe(ALL_PRODUCTS_DESCRIPTION)
  })

  it('numbers later pages so titles stay unique', () => {
    const meta = collectionMeta({ ...base, page: 3 })

    expect(meta.title).toBe('Linen – Page 3')
    expect(meta.description.startsWith('Page 3:')).toBe(true)
  })

  it('prefers the editor override', () => {
    expect(
      collectionMeta({
        ...base,
        seo: { metaTitle: 'Ladies Linen Suits', metaDescription: 'Buy now.' },
      }),
    ).toEqual({ title: 'Ladies Linen Suits', description: 'Buy now.' })
  })
})

describe('homeMeta / pageMeta', () => {
  it('builds the default home title from the site name', () => {
    expect(homeMeta({ siteName: 'ZIER Collections' }).title).toBe(
      `ZIER Collections | ${HOME_TITLE_TAIL}`,
    )
  })

  it('uses the CMS home title and description when set', () => {
    expect(
      homeMeta({ siteName: 'x', seo: { homeTitle: 'Zier | Suits', homeDescription: 'Desc.' } }),
    ).toEqual({ title: 'Zier | Suits', description: 'Desc.' })
  })

  it('falls back to a generic snippet for text pages', () => {
    expect(pageMeta({ title: 'FAQs', lead: '', siteName: 'ZIER Collections' }).description).toBe(
      'FAQs at ZIER Collections.',
    )
    expect(
      pageMeta({ title: 'FAQs', lead: 'Answers to common questions.', siteName: 'x' }).description,
    ).toBe('Answers to common questions.')
  })
})

describe('structured data', () => {
  const origin = 'https://ziercollections.com'

  it('describes the organisation with socials and a contact point', () => {
    const node = buildOrganizationJsonLd({
      origin,
      name: 'ZIER Collections',
      alternateNames: ['Zier', 'zier collections', 'Zier Clothing'],
      logoUrl: `${origin}/api/media/file/logo.webp`,
      sameAs: ['https://www.instagram.com/ziercollection/', '', null, 'javascript:alert(1)'],
      telephone: '923712482450',
    })

    expect(node).toMatchObject({
      '@type': ['Organization', 'OnlineStore'],
      '@id': `${origin}/#organization`,
      alternateName: ['Zier', 'Zier Clothing'],
      sameAs: ['https://www.instagram.com/ziercollection/'],
      contactPoint: { telephone: '+923712482450', areaServed: 'PK' },
    })
  })

  it('omits empty optional parts', () => {
    const node = buildOrganizationJsonLd({ origin, name: 'Zier' })

    expect(node).not.toHaveProperty('logo')
    expect(node).not.toHaveProperty('sameAs')
    expect(node).not.toHaveProperty('contactPoint')
    expect(node).not.toHaveProperty('address')
  })

  it('declares the site search on the WebSite node', () => {
    const node = buildWebSiteJsonLd({ origin, name: 'ZIER Collections' })

    expect(node).toMatchObject({
      '@type': 'WebSite',
      potentialAction: { target: { urlTemplate: `${origin}/search?q={search_term_string}` } },
    })
  })

  it('numbers breadcrumb items and only links crumbs that have a path', () => {
    const node = buildBreadcrumbJsonLd(origin, [
      { name: 'Home', path: '/' },
      { name: 'Linen', path: '/collections/linen' },
      { name: 'Rose Set' },
    ])
    const items = node.itemListElement as Array<Record<string, unknown>>

    expect(items.map((item) => item.position)).toEqual([1, 2, 3])
    expect(items[1]?.item).toBe(`${origin}/collections/linen`)
    expect(items[2]).not.toHaveProperty('item')
  })

  it('lists collection products with absolute urls', () => {
    const node = buildCollectionPageJsonLd({
      origin,
      name: 'Linen',
      path: '/collections/linen',
      items: [{ name: 'Rose Set', path: '/products/rose-set', image: '/api/media/file/a.webp' }],
    })

    expect(node).toMatchObject({
      '@type': 'CollectionPage',
      url: `${origin}/collections/linen`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: 1,
        itemListElement: [
          {
            position: 1,
            url: `${origin}/products/rose-set`,
            image: `${origin}/api/media/file/a.webp`,
          },
        ],
      },
    })
    expect(node.mainEntity).not.toHaveProperty('@context')
  })

  it('wraps nodes in one graph without repeating the context', () => {
    const graph = jsonLdGraph(
      buildWebSiteJsonLd({ origin, name: 'Zier' }),
      null,
      buildItemListJsonLd(origin, 'x', []),
    )

    expect(graph['@context']).toBe('https://schema.org')
    const nodes = graph['@graph'] as Array<Record<string, unknown>>
    expect(nodes).toHaveLength(2)
    expect(nodes.every((node) => !('@context' in node))).toBe(true)
  })

  it('normalises phone numbers', () => {
    expect(toE164('+92 371-2482450')).toBe('+923712482450')
    expect(toE164('12')).toBeNull()
    expect(toE164(null)).toBeNull()
  })
})

describe('buildRobots', () => {
  it('blocks private areas, keeps media crawlable and points at the sitemap', () => {
    const robots = buildRobots({ origin: 'https://ziercollections.com', indexable: true })
    const rule = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules

    expect(rule?.disallow).toEqual(['/admin', '/api/', '/search', '/wishlist'])
    expect(rule?.allow).toContain('/api/media/')
    expect(robots.sitemap).toBe('https://ziercollections.com/sitemap.xml')
  })

  it('blocks everything when the site is not publicly hosted', () => {
    const robots = buildRobots({ origin: 'http://localhost:3000', indexable: false })

    expect(robots.rules).toEqual([{ userAgent: '*', disallow: '/' }])
    expect(robots.sitemap).toBeUndefined()
  })
})

describe('buildSitemap', () => {
  const origin = 'https://ziercollections.com'

  const sitemap = buildSitemap(origin, {
    homeUpdatedAt: '2026-01-01T00:00:00.000Z',
    collections: [{ handle: 'linen', updatedAt: '2026-02-01T00:00:00.000Z' }, { handle: 'all' }],
    products: [
      {
        handle: 'rose-set',
        updatedAt: '2026-03-01T00:00:00.000Z',
        images: ['/a.webp', '/b.webp', '/c.webp', '/d.webp', '/e.webp'],
      },
      { handle: 'rose-set' },
      { handle: 'with space', updatedAt: 'not a date' },
    ],
    pages: [{ slug: 'home' }, { slug: 'faqs' }],
  })

  it('lists home, the catalogue, collections, products and text pages once each', () => {
    expect(sitemap.map((entry) => entry.url)).toEqual([
      `${origin}/`,
      `${origin}/collections/all`,
      `${origin}/collections/linen`,
      `${origin}/products/rose-set`,
      `${origin}/products/with%20space`,
      `${origin}/pages/faqs`,
    ])
  })

  it('uses the newest product update for the home page and catalogue', () => {
    expect(sitemap[0]?.lastModified).toEqual(new Date('2026-03-01T00:00:00.000Z'))
    expect(sitemap[1]?.lastModified).toEqual(new Date('2026-03-01T00:00:00.000Z'))
  })

  it('caps product images at four absolute urls and ignores invalid dates', () => {
    const product = sitemap.find((entry) => entry.url.endsWith('/rose-set'))
    const bad = sitemap.find((entry) => entry.url.endsWith('with%20space'))

    expect(product?.images).toEqual([
      `${origin}/a.webp`,
      `${origin}/b.webp`,
      `${origin}/c.webp`,
      `${origin}/d.webp`,
    ])
    expect(bad).not.toHaveProperty('lastModified')
  })
})

describe('buildPageMetadata', () => {
  const base = {
    title: 'Linen',
    description: 'Soft linen suits.',
    path: '/collections/linen',
    siteName: 'ZIER Collections',
    image: { url: '/og', width: 1200, height: 630 },
  }

  it('adds the site name to the title and sets canonical, Open Graph and Twitter data', () => {
    const meta = buildPageMetadata(base)

    expect(meta.title).toBe('Linen')
    expect(meta.alternates?.canonical).toBe('/collections/linen')
    expect(meta.openGraph).toMatchObject({
      siteName: 'ZIER Collections',
      locale: 'en_PK',
      title: 'Linen | ZIER Collections',
      images: [{ url: '/og', width: 1200, height: 630, alt: 'ZIER Collections' }],
    })
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image', images: ['/og'] })
    expect(meta).not.toHaveProperty('robots')
  })

  it('keeps an absolute title as-is (home page)', () => {
    const meta = buildPageMetadata({ ...base, title: 'Zier | Suits', titleIsAbsolute: true })

    expect(meta.title).toEqual({ absolute: 'Zier | Suits' })
    expect(meta.openGraph).toMatchObject({ title: 'Zier | Suits' })
  })

  it('can hide a page while still following its links', () => {
    expect(buildPageMetadata({ ...base, noIndex: true }).robots).toEqual({
      index: false,
      follow: true,
    })
    expect(buildPageMetadata({ ...base, noIndex: true, follow: false }).robots).toEqual({
      index: false,
      follow: false,
    })
  })
})

describe('item list positions', () => {
  it('continues the count on later pages', () => {
    const node = buildItemListJsonLd(
      'https://zier.test',
      'Linen',
      [
        { name: 'A', path: '/products/a' },
        { name: 'B', path: '/products/b' },
      ],
      51,
    )

    expect(
      (node.itemListElement as Array<{ position: number }>).map((item) => item.position),
    ).toEqual([51, 52])
  })
})

describe('cleanAlt', () => {
  it('drops hashtags, emoji and extra spaces from stored alt text', () => {
    expect(cleanAlt('🌸 Rose lawn suit #ziercollection #ladiessuits  ')).toBe('Rose lawn suit')
    expect(cleanAlt('#onlyhashtags #here')).toBe('')
    expect(cleanAlt(null)).toBe('')
  })

  it('keeps alt text short enough to read aloud', () => {
    expect(cleanAlt('word '.repeat(80)).length).toBeLessThanOrEqual(125)
  })
})

describe('description labels and uniqueness', () => {
  it('ignores a "Short Description:" label at the start of a paragraph', () => {
    const data = doc(
      paragraph('Short Description: A soft lawn suit with a printed dupatta for summer.'),
    )

    expect(leadParagraph(data)).toBe('A soft lawn suit with a printed dupatta for summer.')
  })

  it('leads with the product name when the description does not say it, so snippets stay unique', () => {
    const generic = 'Elevate your wardrobe with this soft lawn suit and printed dupatta.'
    const first = productMeta({
      title: 'Olive Mist',
      lead: generic,
      brand: 'Zier',
      available: true,
      price: 3000,
    })
    const second = productMeta({
      title: 'Sky Blossom',
      lead: generic,
      brand: 'Zier',
      available: true,
      price: 3000,
    })

    expect(first.description.startsWith('Olive Mist: ')).toBe(true)
    expect(first.description).not.toBe(second.description)
    expect(first.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX)
  })

  it('does not repeat the name when the description already contains it', () => {
    const meta = productMeta({
      title: 'Olive Mist',
      lead: 'Olive Mist is a soft lawn suit with a printed dupatta.',
      brand: 'Zier',
      available: true,
    })

    expect(meta.description.startsWith('Olive Mist is')).toBe(true)
  })
})

describe('social links', () => {
  it('fills blanks with the official profiles and lets the CMS override them', () => {
    expect(mergeSocialLinks(null)).toEqual(BRAND_SOCIAL_DEFAULTS)
    expect(mergeSocialLinks({ instagram: ' https://instagram.com/other ', tiktok: '' })).toEqual({
      ...BRAND_SOCIAL_DEFAULTS,
      instagram: 'https://instagram.com/other',
    })
  })

  it('only lists real http(s) profiles', () => {
    for (const url of Object.values(BRAND_SOCIAL_DEFAULTS)) expect(url).toMatch(/^https:\/\//)
  })
})

describe('page slug aliases', () => {
  it('maps stored import-style slugs to clean ones and back', () => {
    expect(publicPageSlug('faqs-page-mar-19-11-21-25')).toBe('faqs')
    expect(storedPageSlug('faqs')).toBe('faqs-page-mar-19-11-21-25')
    expect(publicPageSlug('contact')).toBe('contact')
    expect(storedPageSlug('contact')).toBe('contact')
  })

  it('rewrites CMS links to the clean address and leaves other paths alone', () => {
    expect(publicPagePath('/pages/about-page-mar-19-10-58-07')).toBe('/pages/about-us')
    expect(publicPagePath('/pages/contact')).toBe('/pages/contact')
    expect(publicPagePath('/collections/linen')).toBe('/collections/linen')
  })
})

describe('variantsForSchema', () => {
  it('reads the size and colour from the option names', () => {
    const variants = variantsForSchema(
      [{ name: 'Size' }, { name: 'Colors' }],
      [
        { title: 'S / Red', option1: 'S', option2: 'Red', price: 100, available: true },
        { title: 'M / Red', option1: 'M', option2: 'Red', price: 100, available: false },
      ],
    )

    expect(variants[0]).toMatchObject({ size: 'S', color: 'Red', available: true })
    expect(variants[1]).toMatchObject({ size: 'M', available: false })
  })

  it('does not guess options with other names', () => {
    const [variant] = variantsForSchema([{ name: 'Material' }], [{ option1: 'Silk', price: 1 }])

    expect(variant?.size).toBeNull()
    expect(variant?.color).toBeNull()
  })
})

describe('more structured data', () => {
  it('describes the shop as an online store with its profiles', () => {
    const node = buildOrganizationJsonLd({
      origin: 'https://zier.test',
      name: 'ZIER Collections',
      slogan: 'Be rare. Be Zier.',
      sameAs: Object.values(BRAND_SOCIAL_DEFAULTS),
    })

    expect(node['@type']).toEqual(['Organization', 'OnlineStore'])
    expect(node.slogan).toBe('Be rare. Be Zier.')
    expect(node.sameAs).toHaveLength(3)
  })

  it('ties a page to the site, the brand and its breadcrumb', () => {
    const page = buildWebPageJsonLd({
      origin: 'https://zier.test',
      path: '/pages/contact',
      name: 'Contact Us',
      type: 'ContactPage',
      hasBreadcrumb: true,
    })
    const crumbs = buildBreadcrumbJsonLd(
      'https://zier.test',
      [{ name: 'Home', path: '/' }],
      '/pages/contact',
    )

    expect(page['@type']).toBe('ContactPage')
    expect(page.breadcrumb).toEqual({ '@id': crumbs['@id'] })
    expect(page.isPartOf).toEqual({ '@id': 'https://zier.test/#website' })
    expect(page.about).toEqual({ '@id': 'https://zier.test/#organization' })
  })

  it('picks the page type from the title or address', () => {
    expect(pageTypeFor('contact', 'Contact Us')).toBe('ContactPage')
    expect(pageTypeFor('about-us', 'About Us')).toBe('AboutPage')
    expect(pageTypeFor('shipping-policy', 'Shipping Policy')).toBe('WebPage')
  })
})

describe('sitemap: hidden documents and clean page addresses', () => {
  it('leaves out noindex documents and lists pages by their clean slug', () => {
    const entries = buildSitemap('https://zier.test', {
      collections: [{ handle: 'linen' }, { handle: 'secret', noIndex: true }],
      products: [{ handle: 'a' }, { handle: 'b', noIndex: true }],
      pages: [{ slug: 'faqs-page-mar-19-11-21-25' }, { slug: 'draft', noIndex: true }],
    }).map((entry) => entry.url)

    expect(entries).toContain('https://zier.test/pages/faqs')
    expect(entries).not.toContain('https://zier.test/pages/faqs-page-mar-19-11-21-25')
    expect(entries).not.toContain('https://zier.test/collections/secret')
    expect(entries).not.toContain('https://zier.test/products/b')
    expect(entries).not.toContain('https://zier.test/pages/draft')
  })
})

describe('default FAQ', () => {
  it('has real answers, links that point at site pages, and no hidden claims', () => {
    expect(DEFAULT_FAQ.length).toBeGreaterThanOrEqual(5)

    for (const item of DEFAULT_FAQ) {
      expect(item.question.endsWith('?')).toBe(true)
      expect(item.answer.length).toBeGreaterThan(40)
      if (item.href) expect(item.href.startsWith('/')).toBe(true)
    }
  })
})

describe('buildIco', () => {
  it('packs PNG images behind a valid icon header', () => {
    const ico = buildIco([
      { size: 16, png: new Uint8Array([1, 2, 3]) },
      { size: 48, png: new Uint8Array([4, 5]) },
    ])
    const view = new DataView(ico.buffer)

    expect(view.getUint16(2, true)).toBe(1)
    expect(view.getUint16(4, true)).toBe(2)
    expect(view.getUint8(6)).toBe(16)
    expect(view.getUint32(6 + 12, true)).toBe(6 + 2 * 16)
    expect(ico.length).toBe(6 + 2 * 16 + 3 + 2)
  })
})

describe('proposeHandles', () => {
  const product = (id: string, title: string, handle: string, legacyHandles?: string[]) => ({
    id,
    title,
    handle,
    legacyHandles,
  })

  it('replaces stale -copy handles with the title', () => {
    expect(
      proposeHandles([product('1', 'Olive Mist 3PCS SET', 'sunset-rose-3pcs-set-copy')]),
    ).toEqual([
      {
        id: '1',
        title: 'Olive Mist 3PCS SET',
        from: 'sunset-rose-3pcs-set-copy',
        to: 'olive-mist-3pcs-set',
      },
    ])
  })

  it('drops emoji and non-ASCII from titles and strips the dash-separated tail cleanly', () => {
    expect(slugForTitle('🌸 Wine Berry – Premium Solid 2PC Co-Ord Set ✨')).toBe(
      'wine-berry-premium-solid-2pc-co-ord-set',
    )
  })

  it('numbers products that share a title and never reuses an existing or old address', () => {
    const changes = proposeHandles([
      product('1', 'Sky Blossom', 'a-copy'),
      product('2', 'Sky Blossom', 'b-copy'),
      product('3', 'Rose', 'c-copy'),
      product('4', 'Other', 'rose'),
      product('5', 'Old', 'd-copy', ['olive']),
      product('6', 'Olive', 'e-copy'),
    ])

    expect(changes.map((change) => change.to)).toEqual([
      'sky-blossom',
      'sky-blossom-2',
      'rose-2',
      'old',
      'olive-2',
    ])
  })

  it('leaves hand-written handles alone unless asked', () => {
    const items = [product('1', 'Title Changed', 'my-own-handle')]

    expect(proposeHandles(items)).toEqual([])
    expect(proposeHandles(items, { onlyCopies: false })[0]?.to).toBe('title-changed')
  })

  it('keeps long titles to a readable length', () => {
    expect(slugForTitle('word '.repeat(60)).length).toBeLessThanOrEqual(80)
  })
})

describe('productMeta: similar products stay distinguishable', () => {
  const lead = 'Effortless elegance meets everyday comfort. This 2-piece set features a long shirt.'

  it('keeps the colour in front when products share the same wording', () => {
    const olive = productMeta({
      title: 'Olive — Long Shirt with Palazzo',
      lead,
      brand: 'Zier',
      available: true,
      price: 2990,
    })
    const grey = productMeta({
      title: 'Charcoal Grey — Long Shirt with Palazzo',
      lead,
      brand: 'Zier',
      available: true,
      price: 2990,
    })

    expect(olive.description.startsWith('Olive — Long Shirt with Palazzo: ')).toBe(true)
    expect(olive.description).not.toBe(grey.description)
  })

  it('does not repeat a name the description already opens with', () => {
    const meta = productMeta({
      title: 'Midnight Black Co-Ord Set',
      lead: 'Midnight Black Summer Linen Co-Ord Set with Palazzo',
      brand: 'Zier',
      available: true,
      price: 2990,
    })

    expect(
      meta.description.startsWith('Midnight Black Summer Linen Co-Ord Set with Palazzo. Rs 2,990.'),
    ).toBe(true)
  })
})

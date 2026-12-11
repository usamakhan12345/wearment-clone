/**
 * Crawl audit: fetches robots.txt, the sitemap and every page in it from a running copy of the
 * site and checks the things that decide how Google sees each page (title, description, canonical,
 * robots, headings, structured data, image alt text, internal links, duplicates).
 *
 *   npm run build && SITE_URL=https://www.example.com npx next start -p 3200
 *   BASE_URL=http://localhost:3200 SITE_URL=https://www.example.com node scripts/seo/audit.ts
 *
 * `BASE_URL` is where the site is reachable now; `SITE_URL` is the public origin the pages should
 * name in their canonical links. Read-only: it only sends GET requests. `OUT=report.json`
 * also writes the full result as JSON. Exits with code 1 when any error (not warning) was found.
 *
 * It also requests a spread-out sample of the image files the pages point at (`IMAGE_CHECK_LIMIT`,
 * default 300) and fails on any that do not come back as an image. A page can have perfect markup
 * and still show broken photos (a hosting image quota that ran out answered 402 for every one).
 */

import { writeFileSync } from 'node:fs'

const BASE_URL = (process.env.BASE_URL ?? 'http://localhost:3200').replace(/\/+$/, '')
const SITE_URL = (process.env.SITE_URL ?? '').replace(/\/+$/, '')
const OUT = process.env.OUT
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 6)
const LINK_CHECK_LIMIT = Number(process.env.LINK_CHECK_LIMIT ?? 400)
const IMAGE_CHECK_LIMIT = Number(process.env.IMAGE_CHECK_LIMIT ?? 300)

type Issue = { level: 'error' | 'warn'; url: string; message: string }
type Page = {
  url: string
  status: number
  title: string
  description: string
  canonical: string
  robots: string
  lang: string
  h1: string[]
  h2Count: number
  ogImage: string
  ogTitle: string
  twitterCard: string
  jsonLdTypes: string[]
  images: number
  imagesWithoutAlt: number
  imagesEmptyAlt: number
  /** Distinct file addresses the page's `<img>` tags point at (`src` and the first `srcset` entry). */
  imageSources: string[]
  links: string[]
  words: number
}

const issues: Issue[] = []
const report = (level: Issue['level'], url: string, message: string) =>
  issues.push({ level, url, message })

const decode = (value: string) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

const attr = (tag: string, name: string) =>
  decode(new RegExp(`\\s${name}=("([^"]*)"|'([^']*)')`, 'i').exec(tag)?.[2] ?? '')

function metaContent(head: string, key: 'name' | 'property', value: string): string {
  for (const match of head.matchAll(/<meta\s[^>]*>/gi)) {
    if (attr(match[0], key).toLowerCase() === value) return attr(match[0], 'content')
  }

  return ''
}

/** Absolute URL on the public origin -> the same page on the server being audited. */
const toLocal = (url: string) =>
  SITE_URL && url.startsWith(SITE_URL) ? BASE_URL + url.slice(SITE_URL.length) : url

async function fetchText(url: string, init: RequestInit = {}) {
  const response = await fetch(url, { redirect: 'manual', ...init })

  return { response, text: await response.text() }
}

function parsePage(url: string, status: number, html: string): Page {
  const head = html.slice(0, Math.max(html.indexOf('</head>'), 0)) || html
  const body = html.slice(html.indexOf('</head>'))
  const title = decode(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? '')

  let canonical = ''
  for (const match of head.matchAll(/<link\s[^>]*>/gi)) {
    if (attr(match[0], 'rel').toLowerCase() === 'canonical') canonical = attr(match[0], 'href')
  }

  const h1 = [...body.matchAll(/<h1[\s>][\s\S]*?<\/h1>/gi)].map((match) =>
    decode(match[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')),
  )

  const jsonLdTypes: string[] = []
  for (const match of html.matchAll(
    /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const data = JSON.parse(match[1] ?? '')
      const nodes: unknown[] = Array.isArray(data['@graph']) ? data['@graph'] : [data]
      const ids = new Set<string>()

      for (const node of nodes as Array<Record<string, unknown>>) {
        const type = node['@type']
        jsonLdTypes.push(Array.isArray(type) ? type.join('+') : String(type))

        const id = node['@id']
        if (typeof id === 'string') {
          if (ids.has(id)) report('error', url, `duplicate JSON-LD @id ${id}`)
          ids.add(id)
        }
      }
    } catch {
      report('error', url, 'JSON-LD block is not valid JSON')
    }
  }

  const images = [...body.matchAll(/<img\s[^>]*>/gi)].map((match) => match[0])
  const imagesWithoutAlt = images.filter((tag) => !/\salt=/i.test(tag)).length
  const imagesEmptyAlt = images.filter((tag) => /\salt=(""|'')/i.test(tag)).length
  const imageSources = [
    ...new Set(
      images
        .flatMap((tag) => [
          attr(tag, 'src'),
          attr(tag, 'srcset').split(',')[0]?.trim().split(/\s+/)[0],
        ])
        .filter((source): source is string => Boolean(source) && !source?.startsWith('data:')),
    ),
  ]

  const links = [...body.matchAll(/<a\s[^>]*>/gi)]
    .map((match) => attr(match[0], 'href'))
    .filter(Boolean)

  const text = body
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')

  return {
    url,
    status,
    title,
    description: metaContent(head, 'name', 'description'),
    canonical,
    robots: metaContent(head, 'name', 'robots'),
    lang: /<html[^>]*\slang="([^"]*)"/i.exec(html)?.[1] ?? '',
    h1,
    h2Count: (body.match(/<h2[\s>]/gi) ?? []).length,
    ogImage: metaContent(head, 'property', 'og:image'),
    ogTitle: metaContent(head, 'property', 'og:title'),
    twitterCard: metaContent(head, 'name', 'twitter:card'),
    jsonLdTypes,
    images: images.length,
    imagesWithoutAlt,
    imagesEmptyAlt,
    imageSources,
    links,
    words: text.split(/\s+/).filter((word) => /\w/.test(word)).length,
  }
}

function checkPage(page: Page, expectedUrl: string, kind: string) {
  const { url } = page
  const noindex = /noindex/i.test(page.robots)

  if (page.status !== 200) return report('error', url, `status ${page.status}, expected 200`)
  if (!page.title) report('error', url, 'missing <title>')
  else if (page.title.length > 70) report('warn', url, `title is ${page.title.length} characters`)
  if (!page.description) report('error', url, 'missing meta description')
  else if (page.description.length > 165)
    report('warn', url, `description is ${page.description.length} characters`)
  else if (page.description.length < 50)
    report('warn', url, `description is only ${page.description.length} characters`)
  if (!page.canonical) report('error', url, 'missing canonical')
  else if (page.canonical.replace(/\/$/, '') !== expectedUrl.replace(/\/$/, ''))
    report('error', url, `canonical ${page.canonical} differs from sitemap URL ${expectedUrl}`)
  if (noindex) report('error', url, `indexable sitemap URL has robots "${page.robots}"`)
  if (page.lang !== 'en-PK') report('warn', url, `html lang is "${page.lang}"`)
  if (page.h1.length !== 1) report('error', url, `${page.h1.length} <h1> elements (expected 1)`)
  if (!page.ogImage) report('error', url, 'missing og:image')
  if (!page.ogTitle) report('error', url, 'missing og:title')
  if (page.twitterCard !== 'summary_large_image') report('warn', url, 'missing twitter:card')
  if (page.imagesWithoutAlt > 0)
    report('error', url, `${page.imagesWithoutAlt} <img> without an alt attribute`)
  if (page.jsonLdTypes.length === 0) report('error', url, 'no structured data')
  if (kind === 'product' && !page.jsonLdTypes.some((type) => /Product/.test(type)))
    report('error', url, 'product page without Product structured data')
  if (!page.jsonLdTypes.includes('BreadcrumbList') && kind !== 'home')
    report('warn', url, 'no BreadcrumbList structured data')
  if (page.words < 150 && kind !== 'product')
    report('warn', url, `thin page: ${page.words} words of text`)
}

function kindOf(url: string): string {
  const path = new URL(url).pathname

  if (path === '/') return 'home'
  if (path.startsWith('/products/')) return 'product'
  if (path.startsWith('/collections/')) return 'collection'

  return 'page'
}

async function mapLimit<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>) {
  const results: R[] = new Array(items.length)
  let next = 0

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++
        results[index] = await work(items[index] as T)
      }
    }),
  )

  return results
}

function duplicates(pages: Page[], field: 'title' | 'description') {
  const groups = new Map<string, string[]>()
  for (const page of pages) {
    const value = page[field].trim().toLowerCase()
    if (value) groups.set(value, [...(groups.get(value) ?? []), page.url])
  }

  return [...groups.entries()].filter(([, urls]) => urls.length > 1)
}

async function main() {
  console.log(`Auditing ${BASE_URL} (public origin: ${SITE_URL || 'not set'})\n`)

  // robots.txt and the sitemap.
  const robots = await fetchText(`${BASE_URL}/robots.txt`)
  const robotsText = robots.text
  if (!/^Sitemap:\s*\S+/im.test(robotsText)) report('error', '/robots.txt', 'no Sitemap line')
  if (/^Disallow:\s*\/\s*$/im.test(robotsText))
    report('error', '/robots.txt', 'disallows the whole site (is SITE_URL set?)')

  const sitemap = await fetchText(`${BASE_URL}/sitemap.xml`)
  const locs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
    decode(match[1] ?? ''),
  )
  if (locs.length === 0) report('error', '/sitemap.xml', 'no URLs')
  if (new Set(locs).size !== locs.length) report('error', '/sitemap.xml', 'duplicate URLs')
  const sitemapImages = (sitemap.text.match(/<image:loc>/g) ?? []).length
  console.log(
    `sitemap: ${locs.length} URLs, ${sitemapImages} images; robots.txt ${robots.response.status}`,
  )

  // Every page.
  const started = Date.now()
  const pages = await mapLimit(locs, CONCURRENCY, async (loc) => {
    const local = toLocal(loc)
    const { response, text } = await fetchText(local)
    const page = parsePage(loc, response.status, text)
    checkPage(page, loc, kindOf(loc))

    return page
  })
  console.log(`crawled ${pages.length} pages in ${((Date.now() - started) / 1000).toFixed(1)}s`)

  for (const [field, label] of [
    ['title', 'title'],
    ['description', 'meta description'],
  ] as const) {
    for (const [value, urls] of duplicates(pages, field)) {
      report(
        'error',
        urls[0] ?? '',
        `duplicate ${label} on ${urls.length} pages: "${value.slice(0, 70)}"`,
      )
    }
  }

  // Internal links: every distinct path the pages link to must resolve to a 200.
  const crawled = new Set(locs.map((loc) => new URL(loc).pathname + new URL(loc).search))
  const linkTargets = new Map<string, string>()
  for (const page of pages) {
    for (const href of page.links) {
      let target: URL
      try {
        target = new URL(href, page.url)
      } catch {
        continue
      }
      const sameSite = SITE_URL
        ? target.origin === new URL(SITE_URL).origin
        : target.origin === BASE_URL
      if (!sameSite || target.pathname.startsWith('/admin') || target.pathname.startsWith('/api/'))
        continue
      const key = target.pathname + target.search
      if (!crawled.has(key) && !linkTargets.has(key)) linkTargets.set(key, page.url)
    }
  }

  const toCheck = [...linkTargets.entries()].slice(0, LINK_CHECK_LIMIT)
  const linkResults = await mapLimit(toCheck, CONCURRENCY, async ([key, from]) => {
    const response = await fetch(`${BASE_URL}${key}`, { redirect: 'manual' })
    await response.arrayBuffer()

    return { key, from, status: response.status, location: response.headers.get('location') }
  })
  for (const result of linkResults) {
    if (result.status >= 400)
      report('error', result.from, `broken link ${result.key} -> ${result.status}`)
    else if (result.status >= 300)
      report(
        'warn',
        result.from,
        `link ${result.key} redirects (${result.status}) to ${result.location}`,
      )
  }
  console.log(
    `internal links: ${linkTargets.size} distinct targets outside the sitemap, ${toCheck.length} checked`,
  )

  // Image files: the first page that uses each one, then an evenly spread sample of them.
  const imageOwners = new Map<string, string>()
  for (const page of pages) {
    for (const source of page.imageSources) {
      let target: URL
      try {
        target = new URL(source, page.url)
      } catch {
        continue
      }
      if (!imageOwners.has(target.href)) imageOwners.set(target.href, page.url)
    }
  }

  const imageUrls = [...imageOwners.keys()]
  const stride = Math.max(1, Math.ceil(imageUrls.length / IMAGE_CHECK_LIMIT))
  const imageSample = imageUrls.filter((_, index) => index % stride === 0)
  let brokenImages = 0
  await mapLimit(imageSample, CONCURRENCY, async (imageUrl) => {
    const local = toLocal(imageUrl)
    // GET, not HEAD: Payload's media route does not answer HEAD. Only the headers are needed, so
    // the body is dropped unread.
    const response = await fetch(local, { redirect: 'follow' })
    await response.body?.cancel()

    const type = response.headers.get('content-type') ?? ''
    if (response.status !== 200 || !type.startsWith('image/')) {
      brokenImages++
      const path = new URL(imageUrl).pathname + new URL(imageUrl).search
      report(
        'error',
        imageOwners.get(imageUrl) ?? imageUrl,
        `image does not load (${response.status} ${type.split(';')[0] || 'no content type'}) @ ${path.slice(0, 90)}`,
      )
    }
  })
  console.log(
    `image files: ${imageUrls.length} distinct, ${imageSample.length} checked, ${brokenImages} failing`,
  )

  // Fixed checks: icons, manifest, share card, 404 behaviour, old-address redirects.
  const fixed: Array<
    [string, (status: number, type: string, location: string, text: string) => string | null]
  > = [
    ['/favicon.ico', (s, t) => (s === 200 && /icon/.test(t) ? null : `status ${s}, type ${t}`)],
    ['/icon.svg', (s, t) => (s === 200 && /svg/.test(t) ? null : `status ${s}, type ${t}`)],
    ['/icons/192', (s, t) => (s === 200 && /png/.test(t) ? null : `status ${s}, type ${t}`)],
    ['/icons/180', (s, t) => (s === 200 && /png/.test(t) ? null : `status ${s}, type ${t}`)],
    ['/icons/512', (s, t) => (s === 200 && /png/.test(t) ? null : `status ${s}, type ${t}`)],
    [
      '/manifest.webmanifest',
      (s, t) => (s === 200 && /json/.test(t) ? null : `status ${s}, type ${t}`),
    ],
    ['/og', (s, t) => (s === 200 && /png/.test(t) ? null : `status ${s}, type ${t}`)],
    [
      '/this-page-does-not-exist',
      (s, _t, _l, text) =>
        s === 404 && /noindex/i.test(text) ? null : `expected 404 + noindex, got ${s}`,
    ],
    ['/products/this-product-does-not-exist', (s) => (s === 404 ? null : `expected 404, got ${s}`)],
    ['/collections/this-does-not-exist', (s) => (s === 404 ? null : `expected 404, got ${s}`)],
    [
      '/pages/home',
      (s, _t, l) =>
        (s === 308 || s === 301) && l === '/' ? null : `expected redirect to /, got ${s} ${l}`,
    ],
    [
      '/pages/faqs-page-mar-19-11-21-25',
      (s, _t, l) =>
        (s === 308 || s === 301) && l === '/pages/faqs'
          ? null
          : `expected redirect to /pages/faqs, got ${s} ${l}`,
    ],
    [
      '/collections/all?sort_by=price-ascending',
      (s, _t, _l, text) =>
        s === 200 && /noindex, follow/i.test(text)
          ? null
          : 'sorted listing should be noindex, follow',
    ],
    [
      '/collections/all?page=2',
      (s, _t, _l, text) =>
        s === 200 && !/noindex/i.test(text) && /rel="canonical" href="[^"]*page=2"/.test(text)
          ? null
          : 'page 2 should be indexable with a self canonical',
    ],
    [
      '/search?q=lawn',
      (s, _t, _l, text) =>
        s === 200 && /noindex/i.test(text) ? null : 'search results should be noindex',
    ],
  ]
  for (const [path, verify] of fixed) {
    const { response, text } = await fetchText(`${BASE_URL}${path}`)
    const problem = verify(
      response.status,
      response.headers.get('content-type') ?? '',
      response.headers.get('location') ?? '',
      text,
    )
    if (problem) report('error', path, problem)
  }

  // Summary.
  const errors = issues.filter((issue) => issue.level === 'error')
  const warnings = issues.filter((issue) => issue.level === 'warn')
  const byKind = new Map<string, number>()
  for (const page of pages) byKind.set(kindOf(page.url), (byKind.get(kindOf(page.url)) ?? 0) + 1)

  console.log(`\npages by type: ${[...byKind.entries()].map(([k, n]) => `${k} ${n}`).join(', ')}`)
  console.log(
    `titles: ${new Set(pages.map((p) => p.title)).size} unique of ${pages.length}; ` +
      `descriptions: ${new Set(pages.map((p) => p.description)).size} unique of ${pages.length}`,
  )
  console.log(
    `images: ${pages.reduce((n, p) => n + p.images, 0)} <img>, ` +
      `${pages.reduce((n, p) => n + p.imagesWithoutAlt, 0)} without alt, ` +
      `${pages.reduce((n, p) => n + p.imagesEmptyAlt, 0)} with empty alt`,
  )
  const types = new Map<string, number>()
  for (const page of pages)
    for (const type of page.jsonLdTypes) types.set(type, (types.get(type) ?? 0) + 1)
  console.log(`JSON-LD types: ${[...types.entries()].map(([k, n]) => `${k} x${n}`).join(', ')}`)

  const group = (list: Issue[]) => {
    const counts = new Map<string, { n: number; example: string }>()
    for (const issue of list) {
      const key = issue.message
        .replace(/ @ .*$/, '') // the file path after " @ " is the example, not part of the kind
        .replace(/\d+/g, '#')
        .replace(/"[^"]*"/g, '"…"')
        .replace(/https?:\/\/\S+/g, '<url>')
      const entry = counts.get(key)
      counts.set(key, {
        n: (entry?.n ?? 0) + 1,
        example: entry?.example ?? `${issue.url}: ${issue.message}`,
      })
    }

    return [...counts.values()].sort((a, b) => b.n - a.n)
  }

  console.log(`\nERRORS: ${errors.length}`)
  for (const entry of group(errors)) console.log(`  x${entry.n}  ${entry.example}`)
  console.log(`\nWARNINGS: ${warnings.length}`)
  for (const entry of group(warnings)) console.log(`  x${entry.n}  ${entry.example}`)

  if (OUT) writeFileSync(OUT, JSON.stringify({ pages, issues }, null, 2))

  process.exitCode = errors.length > 0 ? 1 : 0
}

await main()

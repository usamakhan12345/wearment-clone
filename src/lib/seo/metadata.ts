import type { Metadata } from 'next'

import { SEO_LOCALE } from './defaults'

export type ShareImage = {
  url: string
  width?: number | null
  height?: number | null
  alt?: string
}

/** The Open Graph form of a share image (no `null` sizes, always an alt text). */
export function toOgImage(image: ShareImage, fallbackAlt: string) {
  return {
    url: image.url,
    ...(image.width ? { width: image.width } : {}),
    ...(image.height ? { height: image.height } : {}),
    alt: image.alt || fallbackAlt,
  }
}

type PageMetadataInput = {
  title: string
  /** True for the home page, whose title already carries the brand and skips the site-name suffix. */
  titleIsAbsolute?: boolean
  description: string
  /** Canonical path (and any `?page=` query), resolved against `metadataBase` by Next. */
  path: string
  siteName: string
  image: ShareImage
  /** Keep the page out of search results. */
  noIndex?: boolean
  /** With `noIndex`: still let crawlers follow the links on the page (default true). */
  follow?: boolean
  ogType?: 'website' | 'article'
}

/**
 * Metadata for one page. A page's `openGraph` / `twitter` objects replace the layout's entirely
 * rather than merging, so every page has to restate the site name, locale and image.
 */
export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const shareTitle = input.titleIsAbsolute ? input.title : `${input.title} | ${input.siteName}`

  return {
    title: input.titleIsAbsolute ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      type: input.ogType ?? 'website',
      siteName: input.siteName,
      locale: SEO_LOCALE,
      url: input.path,
      title: shareTitle,
      description: input.description,
      images: [toOgImage(input.image, input.siteName)],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: input.description,
      images: [input.image.url],
    },
    ...(input.noIndex ? { robots: { index: false, follow: input.follow ?? true } } : {}),
  }
}

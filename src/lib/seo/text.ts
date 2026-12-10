import { lexicalBlocks, truncateText } from '../catalog/rich-text'

import { DESCRIPTION_MAX } from './defaults'

/** Decorative emoji and joiners: fine in a product description, noise in a search snippet. */
const DECORATION = /[\p{Extended_Pictographic}️‍]/gu

/** Single-spaced text without decorative emoji. */
export function cleanText(text: string): string {
  return text.replace(DECORATION, '').replace(/\s+/g, ' ').trim()
}

/** `cleanText`, shortened to fit a search snippet. */
export function clampDescription(text: string, max = DESCRIPTION_MAX): string {
  return truncateText(cleanText(text), max)
}

/** `#hashtag` words, left over from social-media captions that were reused as image text. */
const HASHTAG = /(^|\s)#[\p{L}\p{N}_]+/gu

/** Longest alt text screen readers and image search handle well. */
const ALT_MAX = 125

/**
 * Alternative text for an image: the stored text without hashtags, emoji and extra spaces, short
 * enough to read aloud. Returns an empty string when nothing readable is left, so callers can fall
 * back to the product or page title.
 */
export function cleanAlt(text: string | null | undefined): string {
  const readable = cleanText((text ?? '').replace(HASHTAG, ' ')).replace(/^[\s,;:–—-]+/, '')

  return truncateText(readable, ALT_MAX)
}

/** Field labels some descriptions start with ("Short Description: ..."), which are not content. */
const LABEL_PREFIX = /^(?:short\s+|product\s+)?description\s*[:\-–—]\s*/i

/**
 * First real paragraph of a rich-text document (at least `minLength` characters once cleaned):
 * product descriptions open with a good sentence and then a "Key Features" list, so the first
 * paragraph reads better in search results than the first 160 characters of everything.
 */
export function leadParagraph(data: unknown, minLength = 40): string {
  for (const block of lexicalBlocks(data)) {
    if (block.type !== 'paragraph') continue

    const text = cleanText(block.text).replace(LABEL_PREFIX, '')
    if (text.length >= minLength) return text
  }

  return ''
}

/** `head` shortened so that `head + ' ' + tail` fits in `max`; the tail is always kept whole. */
export function joinWithin(max: number, head: string, tail: string): string {
  const cleanTail = cleanText(tail)
  const budget = max - cleanTail.length - (cleanTail ? 1 : 0)

  if (budget < 20) return clampDescription(`${head} ${cleanTail}`, max)

  const shortHead = truncateText(cleanText(head), budget)

  return cleanTail ? `${shortHead} ${cleanTail}` : shortHead
}

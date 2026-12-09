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

/**
 * First real paragraph of a rich-text document (at least `minLength` characters once cleaned):
 * product descriptions open with a good sentence and then a "Key Features" list, so the first
 * paragraph reads better in search results than the first 160 characters of everything.
 */
export function leadParagraph(data: unknown, minLength = 40): string {
  for (const block of lexicalBlocks(data)) {
    if (block.type !== 'paragraph') continue

    const text = cleanText(block.text)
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

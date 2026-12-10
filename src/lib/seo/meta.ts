import {
  ALL_PRODUCTS_DESCRIPTION,
  ALL_PRODUCTS_TITLE,
  DESCRIPTION_MAX,
  HOME_DESCRIPTION,
  HOME_TITLE_TAIL,
} from './defaults'
import { clampDescription, cleanText, joinWithin } from './text'

/** The per-document SEO group editors can fill in the admin panel. All parts are optional. */
export type SeoOverride =
  | { metaTitle?: string | null; metaDescription?: string | null; noIndex?: boolean | null }
  | null
  | undefined

export type Meta = { title: string; description: string }

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

/**
 * True when the text already names the product: it contains the whole name, or it opens with the
 * name's first words (a rewording such as "Midnight Black Summer Linen Co-Ord Set" for the title
 * "Midnight Black Co-Ord Set"). Sharing only generic words ("Long Shirt with Palazzo") is not enough,
 * because the colour or design word is what tells two similar products apart.
 */
function mentionsName(text: string, name: string): boolean {
  const nameWords = wordsOf(name)
  if (nameWords.length === 0) return true

  const textWords = wordsOf(text)
  const opening = Math.min(2, nameWords.length)
  const opensWithName =
    textWords.slice(0, opening).join(' ') === nameWords.slice(0, opening).join(' ')

  return opensWithName || ` ${textWords.join(' ')} `.includes(` ${nameWords.join(' ')} `)
}

/** Adds a full stop when a sentence has no closing punctuation, so what follows reads cleanly. */
const endSentence = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`)

const shortPrice = (amount: number) => `Rs ${Math.round(amount).toLocaleString('en-PK')}`

type ProductMetaInput = {
  title: string
  /** First real paragraph of the description (see `leadParagraph`). */
  lead: string
  brand: string
  price?: number | null
  available: boolean
  seo?: SeoOverride
}

/** Title and snippet for a product page. The site name is appended to the title by the layout. */
export function productMeta(input: ProductMetaInput): Meta {
  const title = cleanText(input.seo?.metaTitle ?? '') || cleanText(input.title)
  const custom = cleanText(input.seo?.metaDescription ?? '')

  if (custom) return { title, description: clampDescription(custom) }

  // Many products share a generic opening line, so the name leads the snippet unless the line
  // already says it. That keeps every product's description unique.
  const name = cleanText(input.title)
  const head = input.lead
    ? mentionsName(input.lead, name)
      ? endSentence(input.lead)
      : `${name}: ${endSentence(input.lead)}`
    : `${name} from ${input.brand}.`
  const tail = [
    typeof input.price === 'number' && input.price > 0 ? `${shortPrice(input.price)}.` : '',
    input.available ? 'Order online or on WhatsApp.' : 'Currently sold out.',
  ]
    .filter(Boolean)
    .join(' ')

  return { title, description: joinWithin(DESCRIPTION_MAX, head, tail) }
}

type CollectionMetaInput = {
  /** The virtual "all products" collection. */
  isAll: boolean
  title: string
  description?: string | null
  seo?: SeoOverride
  siteName: string
  page: number
}

/** Title and snippet for a collection listing; later pages say which page they are. */
export function collectionMeta(input: CollectionMetaInput): Meta {
  const baseTitle =
    cleanText(input.seo?.metaTitle ?? '') ||
    (input.isAll ? ALL_PRODUCTS_TITLE : cleanText(input.title))

  const baseDescription = clampDescription(
    cleanText(input.seo?.metaDescription ?? '') ||
      cleanText(input.description ?? '') ||
      (input.isAll
        ? ALL_PRODUCTS_DESCRIPTION
        : `Shop ${cleanText(input.title)} from ${input.siteName}: ladies suits, co-ord sets and more. Order online or on WhatsApp.`),
  )

  if (input.page <= 1) return { title: baseTitle, description: baseDescription }

  return {
    title: `${baseTitle} – Page ${input.page}`,
    description: clampDescription(`Page ${input.page}: ${baseDescription}`),
  }
}

type HomeMetaInput = {
  siteName: string
  seo?: { homeTitle?: string | null; homeDescription?: string | null } | null
}

/** The home page title is used as-is (no site-name suffix): it already leads with the brand. */
export function homeMeta({ siteName, seo }: HomeMetaInput): Meta {
  return {
    title: cleanText(seo?.homeTitle ?? '') || `${siteName} | ${HOME_TITLE_TAIL}`,
    description: clampDescription(cleanText(seo?.homeDescription ?? '') || HOME_DESCRIPTION),
  }
}

type PageMetaInput = {
  title: string
  /** First real paragraph of the page body. */
  lead: string
  siteName: string
  seo?: SeoOverride
}

/** Title and snippet for a CMS text page (policies, FAQ, contact). */
export function pageMeta({ title, lead, siteName, seo }: PageMetaInput): Meta {
  return {
    title: cleanText(seo?.metaTitle ?? '') || cleanText(title),
    description: clampDescription(
      cleanText(seo?.metaDescription ?? '') || lead || `${cleanText(title)} at ${siteName}.`,
    ),
  }
}

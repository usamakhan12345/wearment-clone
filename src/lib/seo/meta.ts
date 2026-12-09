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

  const head = input.lead || `${cleanText(input.title)} from ${input.brand}.`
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

/**
 * Built-in SEO copy, used until an editor fills the SEO fields in the admin panel. Pure constants
 * (no imports) so every SEO helper and test can share them.
 */

/** Locale / market the store targets: prices are in PKR and orders come in by WhatsApp from Pakistan. */
export const SEO_LOCALE = 'en_PK'
export const SEO_COUNTRY = 'PK'
export const SEO_CURRENCY = 'PKR'

/** Search terms the store wants to be found for; shown as `<meta name="keywords">` for engines that read it. */
export const SEO_KEYWORDS = [
  'Zier',
  'Zier Collections',
  'Zier clothing',
  'Zier collection',
  'ladies suits',
  'ladies 3 piece suits',
  'lawn suits',
  'linen suits',
  'co-ord sets',
  'night wear',
  'women clothing Pakistan',
] as const

/** Other names shoppers type for the brand; reported to search engines as alternate names. */
export const SEO_ALTERNATE_NAMES = ['Zier', 'Zier Clothing', 'Zier Collection'] as const

/** Tail of the home page title: "<Site name> | <tail>". */
export const HOME_TITLE_TAIL = 'Ladies Suits, Lawn & Linen Clothing'

export const HOME_DESCRIPTION =
  'Shop Zier clothing online: ladies suits, 3-piece lawn and linen sets, co-ord sets, night wear and dupattas. Order easily on WhatsApp. Be rare. Be Zier.'

/** Collection used for "all products". */
export const ALL_PRODUCTS_TITLE = 'Shop All Ladies Suits & Clothing'

export const ALL_PRODUCTS_DESCRIPTION =
  'Browse every Zier piece in one place: ladies suits, 3-piece lawn and linen sets, co-ord sets, night wear and dupattas. Order online or on WhatsApp.'

/** Meta descriptions longer than this are cut off in search results. */
export const DESCRIPTION_MAX = 160

/** Written section at the bottom of the home page, used until the editor writes their own. */
export const HOME_INTRO_HEADING = 'Ladies suits and clothing online at Zier Collections'

export const HOME_INTRO_BODY = [
  'Zier Collections is an online clothing store for women. Browse ladies suits, 3-piece lawn and linen sets, solid-colour outfits, casual wear, western wear and co-ord sets, night wear, the winter collection and dupattas, all in one place.',
  'Every design comes with clear photos and its price in rupees. Pick what you like, add it to your cart and send your order on WhatsApp. Our team confirms the details with you directly.',
  'New styles are added regularly, so check back often or explore the full range of Zier clothing.',
].join('\n\n')

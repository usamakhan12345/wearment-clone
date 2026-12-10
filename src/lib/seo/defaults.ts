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

/**
 * Official profiles, used until the editor fills the social links in Site settings (a link set in
 * the admin panel always wins). They feed the footer icons and the `sameAs` list of the Organization
 * schema, which is how search engines tie the profiles to the brand.
 */
export const BRAND_SOCIAL_DEFAULTS = {
  instagram: 'https://www.instagram.com/ziercollection/',
  facebook: 'https://www.facebook.com/profile.php?id=61597336770538',
  tiktok: 'https://www.tiktok.com/@zier.collection3',
} as const

/**
 * Questions shoppers ask before buying, answered from the store's own published policies (the FAQ,
 * Shipping and Returns pages) and how ordering works. Shown as a visible accordion on the home
 * page until the editor writes their own in Site settings > SEO. `href` links to the page with the
 * full details.
 */
export type FaqItem = { question: string; answer: string; href?: string; hrefLabel?: string }

export const DEFAULT_FAQ: readonly FaqItem[] = [
  {
    question: 'What does Zier Collections sell?',
    answer:
      'Zier Collections is an online clothing store for women. We offer ladies suits, 3-piece lawn and linen sets, solid-colour outfits, casual wear, western wear and co-ord sets, night wear, a winter collection and dupattas.',
    href: '/collections/all',
    hrefLabel: 'Shop all products',
  },
  {
    question: 'How do I place an order?',
    answer:
      'Choose your design and size, add it to your cart and send your order to us on WhatsApp. Our team confirms the details with you directly. You can also order a single item with the “Buy now on WhatsApp” button on its page.',
  },
  {
    question: 'Do you deliver across Pakistan?',
    answer:
      'Yes. Orders are delivered across Pakistan through our courier partners. Delivery time depends on your city, and the details are in our Shipping Policy.',
    href: '/pages/shipping-policy',
    hrefLabel: 'Read the Shipping Policy',
  },
  {
    question: 'What is your return and exchange policy?',
    answer:
      'We offer a 7-day return, refund and exchange policy for unused items in their original condition with all tags attached. Some items, such as sale items, are not returnable, so please read the full policy.',
    href: '/pages/returns-refunds-policy',
    hrefLabel: 'Read the Returns & Refunds Policy',
  },
  {
    question: 'Which payment methods do you accept?',
    answer: 'We accept Cash on Delivery (COD), bank transfers and secure online payments.',
  },
  {
    question: 'How do I choose the right size?',
    answer:
      'Each product page lists the available sizes. If you are unsure, message us on WhatsApp and we will suggest the right size for you.',
  },
  {
    question: 'How can I contact Zier Collections?',
    answer:
      'Message us on WhatsApp using the WhatsApp button on every page, or visit our Contact page. We reply as soon as we can.',
    href: '/pages/contact',
    hrefLabel: 'Go to the Contact page',
  },
]

/** The return window stated on the Returns & Refunds and FAQ pages, and the page that explains it. */
export const RETURN_WINDOW_DAYS = 7
export const RETURNS_PAGE_PATH = '/pages/returns-refunds-policy'

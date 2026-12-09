/**
 * Fills the SEO text that makes the shop findable, without touching anything an editor already
 * wrote. Writes to the database configured in `.env`.
 *
 *   npm run seo:seed              # dry run: prints what would be written
 *   APPLY=1 npm run seo:seed      # writes it
 *   APPLY=1 FORCE=1 npm run seo:seed   # also replaces text that is already there
 *
 * What it fills (each only when empty, unless FORCE=1):
 *   - every collection's description (shown under its title, and used as the Google snippet)
 *     and its Google title (SEO group), written from the collection's name;
 *   - Site settings > SEO: home title, home description, the written section at the bottom of
 *     the home page, and the "other names" shoppers search for.
 *
 * Collections it has no copy for are left alone and reported, so nothing generic is invented.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import {
  HOME_DESCRIPTION,
  HOME_INTRO_BODY,
  HOME_INTRO_HEADING,
  HOME_TITLE_TAIL,
  SEO_ALTERNATE_NAMES,
} from '../../src/lib/seo/defaults'

const APPLY = process.env.APPLY === '1'
const FORCE = process.env.FORCE === '1'

type CollectionCopy = { metaTitle: string; description: string }

/**
 * Copy per collection handle. The site name is added after the title (" | ZIER Collections"), so
 * titles stay around 30 characters to keep the whole line under ~60; descriptions under ~160.
 */
const COLLECTION_COPY: Record<string, CollectionCopy> = {
  linen: {
    metaTitle: 'Ladies Linen 3 Piece Suits',
    description:
      'Shop Zier linen suits for ladies: premium summer linen 3-piece sets in soft floral prints and refined colours. Order online or on WhatsApp.',
  },
  solid: {
    metaTitle: 'Solid Co-ord Sets & Ladies Suits',
    description:
      'Shop plain, solid-colour 2-piece co-ord sets and linen suits from Zier: clean looks in classic colours that are easy to style. Order online or on WhatsApp.',
  },
  'night-wear': {
    metaTitle: 'Ladies Night Wear & Night Suits',
    description:
      'Shop ladies night wear from Zier: comfortable linen night suits in pretty prints and soft colours. Order online or on WhatsApp.',
  },
  'western-wear': {
    metaTitle: 'Western Co-ord Sets for Women',
    description:
      'Shop Zier western wear for women: stylish co-ord sets and modern 2-piece outfits for casual days and outings. Order online or on WhatsApp.',
  },
  khaddar: {
    metaTitle: 'Winter Collection Khaddar Suits',
    description:
      'Shop the Zier winter collection: slub khaddar 2-piece sets and warm co-ord sets for ladies in rich colours. Order online or on WhatsApp.',
  },
  dupatta: {
    metaTitle: 'Dupattas for Ladies',
    description:
      'Shop Zier dupattas to finish your outfit: easy-to-style dupattas that go with suits and everyday wear. Order online or on WhatsApp.',
  },
  'casual-wear': {
    metaTitle: 'Casual Lawn Suits for Ladies',
    description:
      'Shop Zier casual wear for ladies: premium summer lawn 3-piece suits and everyday sets in fresh prints. Order online or on WhatsApp.',
  },
}

const show = (label: string, value: string) => console.log(`  ${label.padEnd(13)} ${value}`)

async function main() {
  console.log(APPLY ? 'WRITING to the database.\n' : 'DRY RUN (add APPLY=1 to write).\n')

  const payload = await getPayload({ config })

  const { docs: collections } = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 0,
    pagination: false,
  })

  console.log('Collections')
  for (const collection of collections) {
    const copy = COLLECTION_COPY[collection.handle]

    if (!copy) {
      console.log(
        `- ${collection.handle}: no built-in copy, left unchanged (write it in the admin panel)`,
      )
      continue
    }

    const data: { description?: string; seo?: { metaTitle?: string } } = {}
    if (FORCE || !collection.description?.trim()) data.description = copy.description
    if (FORCE || !collection.seo?.metaTitle?.trim()) {
      data.seo = { ...collection.seo, metaTitle: copy.metaTitle }
    }

    if (Object.keys(data).length === 0) {
      console.log(`- ${collection.handle}: already has SEO text, kept`)
      continue
    }

    console.log(`- ${collection.handle}`)
    if (data.seo?.metaTitle) show('Google title', data.seo.metaTitle)
    if (data.description) show('description', data.description)

    if (APPLY) {
      await payload.update({ collection: 'categories', id: collection.id, data, depth: 0 })
    }
  }

  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const seo = settings.seo ?? {}
  const siteName = settings.siteName?.trim() || 'Zier Collections'

  const next = {
    ...seo,
    homeTitle: FORCE || !seo.homeTitle?.trim() ? `${siteName} | ${HOME_TITLE_TAIL}` : seo.homeTitle,
    homeDescription: FORCE || !seo.homeDescription?.trim() ? HOME_DESCRIPTION : seo.homeDescription,
    homeIntroHeading:
      FORCE || !seo.homeIntroHeading?.trim() ? HOME_INTRO_HEADING : seo.homeIntroHeading,
    homeIntro: FORCE || !seo.homeIntro?.trim() ? HOME_INTRO_BODY : seo.homeIntro,
    alternateNames:
      FORCE || !seo.alternateNames?.length ? [...SEO_ALTERNATE_NAMES] : seo.alternateNames,
  }

  const changed = (Object.keys(next) as Array<keyof typeof next>).filter(
    (key) => JSON.stringify(next[key]) !== JSON.stringify(seo[key as keyof typeof seo]),
  )

  console.log('\nSite settings > SEO')
  if (changed.length === 0) {
    console.log('- already filled in, kept')
  } else {
    for (const key of changed) show(key, JSON.stringify(next[key]).slice(0, 110))

    if (APPLY) {
      await payload.updateGlobal({ slug: 'site-settings', data: { seo: next }, depth: 0 })
    }
  }

  console.log(APPLY ? '\nDone.' : '\nNothing written. Re-run with APPLY=1 to apply.')
}

try {
  await main()
  process.exit(0)
} catch (error) {
  console.error(error)
  process.exit(1)
}

import type { Metadata } from 'next'
import Link from 'next/link'

import { HOME_PAGE_SLUG } from '@/collections/Pages'
import { RenderBlocks } from '@/components/blocks/RenderBlocks'
import { JsonLd } from '@/components/catalog/JsonLd/JsonLd'
import { FaqSection } from '@/components/content/FaqSection/FaqSection'
import { SeoIntro } from '@/components/content/SeoIntro/SeoIntro'
import {
  DEFAULT_FAQ,
  HOME_INTRO_BODY,
  HOME_INTRO_HEADING,
  HOME_TITLE_TAIL,
} from '@/lib/seo/defaults'
import { homeMeta } from '@/lib/seo/meta'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { getCollectionLinks } from '@/services/categories'
import { getSiteSettings } from '@/services/globals'
import { getPageBySlug } from '@/services/pages'
import { buildSiteSchema, defaultShareImage, siteNameOf } from '@/services/seo'
import { getSiteOrigin } from '@/services/site-origin'

import styles from './page.module.scss'

export async function generateMetadata(): Promise<Metadata> {
  const [settings, origin] = await Promise.all([getSiteSettings(), getSiteOrigin()])
  const siteName = siteNameOf(settings)
  const { title, description } = homeMeta({ siteName, seo: settings.seo })

  return buildPageMetadata({
    title,
    titleIsAbsolute: true,
    description,
    path: '/',
    siteName,
    image: defaultShareImage(origin, settings),
  })
}

export default async function HomePage() {
  const [page, settings, origin, collections] = await Promise.all([
    getPageBySlug(HOME_PAGE_SLUG),
    getSiteSettings(),
    getSiteOrigin(),
    getCollectionLinks(),
  ])

  if (!page?.layout || page.layout.length === 0) {
    return (
      <main className={styles.state}>
        <h1 className={styles.title}>Nothing to show yet</h1>
        <p className={styles.text}>
          {page
            ? 'The home page has no sections. Add some in the admin panel.'
            : 'The home page has not been published. Create a page with the slug “home” in the admin panel.'}
        </p>
        <Link href="/admin" className={styles.button}>
          Open admin panel
        </Link>
      </main>
    )
  }

  const siteName = siteNameOf(settings)
  const meta = homeMeta({ siteName, seo: settings.seo })
  const editorFaq = (settings.seo?.faq ?? []).flatMap((item) =>
    item.question?.trim() && item.answer?.trim()
      ? [{ question: item.question.trim(), answer: item.answer.trim() }]
      : [],
  )

  return (
    <main>
      <JsonLd data={buildSiteSchema(origin, settings, meta)} />
      {/* The design has no title block, but the page still needs a level-one heading for assistive tech and search. */}
      <h1 className={styles.srOnly}>{`${siteName}: ${HOME_TITLE_TAIL}`}</h1>
      <RenderBlocks blocks={page.layout} />
      <SeoIntro
        heading={settings.seo?.homeIntroHeading?.trim() || HOME_INTRO_HEADING}
        body={settings.seo?.homeIntro?.trim() || HOME_INTRO_BODY}
        collections={collections}
      />
      <FaqSection items={editorFaq.length > 0 ? editorFaq : DEFAULT_FAQ} />
    </main>
  )
}

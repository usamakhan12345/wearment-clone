import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'

import { HOME_PAGE_SLUG } from '@/collections/Pages'
import { JsonLd } from '@/components/catalog/JsonLd/JsonLd'
import { RichText } from '@/components/content/RichText/RichText'
import { Container } from '@/components/ui/Container/Container'
import { PageHeader } from '@/components/ui/PageHeader/PageHeader'
import { hasLexicalContent } from '@/lib/catalog/rich-text'
import { pageMeta } from '@/lib/seo/meta'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { publicPageSlug, storedPageSlug } from '@/lib/seo/page-slugs'
import {
  buildBreadcrumbJsonLd,
  buildWebPageJsonLd,
  jsonLdGraph,
  pageTypeFor,
} from '@/lib/seo/schema'
import { cleanText, leadParagraph } from '@/lib/seo/text'
import { getSiteSettings } from '@/services/globals'
import { getPageBySlug } from '@/services/pages'
import { defaultShareImage, siteNameOf } from '@/services/seo'
import { getSiteOrigin } from '@/services/site-origin'

import styles from './page.module.scss'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const [page, settings, origin] = await Promise.all([
    getPageBySlug(storedPageSlug(slug)),
    getSiteSettings(),
    getSiteOrigin(),
  ])

  if (!page) return { title: 'Page not found', robots: { index: false, follow: false } }

  const siteName = siteNameOf(settings)
  const { title, description } = pageMeta({
    title: page.title,
    lead: leadParagraph(page.content),
    siteName,
    seo: page.seo,
  })

  return buildPageMetadata({
    title,
    description,
    // The clean address is the canonical one; the stored (import-style) slug redirects to it.
    path: `/pages/${encodeURIComponent(publicPageSlug(page.slug))}`,
    siteName,
    image: defaultShareImage(origin, settings),
    noIndex: page.seo?.noIndex === true,
  })
}

/** Text page (policies, FAQ, ...): a narrow reading column with the title and rich-text body. */
export default async function CmsPage({ params }: PageProps) {
  const { slug } = await params

  // The home page lives at `/`; its slug must not become a second, empty copy of it.
  if (slug === HOME_PAGE_SLUG) permanentRedirect('/')

  const page = await getPageBySlug(storedPageSlug(slug))

  if (!page) notFound()

  // Old import-style addresses (`faqs-page-mar-19-...`) permanently move to the clean one.
  const cleanSlug = publicPageSlug(page.slug)
  if (slug !== cleanSlug) permanentRedirect(`/pages/${encodeURIComponent(cleanSlug)}`)

  const [settings, origin] = await Promise.all([getSiteSettings(), getSiteOrigin()])
  const path = `/pages/${encodeURIComponent(cleanSlug)}`
  const title = cleanText(page.title)
  const { description } = pageMeta({
    title: page.title,
    lead: leadParagraph(page.content),
    siteName: siteNameOf(settings),
    seo: page.seo,
  })

  const schema = jsonLdGraph(
    buildWebPageJsonLd({
      origin,
      path,
      name: title,
      description,
      type: pageTypeFor(cleanSlug, title),
      hasBreadcrumb: true,
      modifiedAt: page.updatedAt,
    }),
    buildBreadcrumbJsonLd(origin, [{ name: 'Home', path: '/' }, { name: title }], path),
  )

  return (
    <main>
      <JsonLd data={schema} />
      <PageHeader
        title={page.title}
        breadcrumb={[{ label: 'Home', href: '/' }, { label: page.title }]}
      />
      <Container className={styles.main}>
        {hasLexicalContent(page.content) ? (
          <RichText data={page.content} />
        ) : (
          <p className={styles.empty}>This page has no content yet.</p>
        )}
      </Container>
    </main>
  )
}

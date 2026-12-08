import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { RichText } from '@/components/content/RichText/RichText'
import { Container } from '@/components/ui/Container/Container'
import { PageHeader } from '@/components/ui/PageHeader/PageHeader'
import { hasLexicalContent, lexicalToPlainText, truncateText } from '@/lib/catalog/rich-text'
import { getPageBySlug } from '@/services/pages'

import styles from './page.module.scss'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)

  if (!page) return { title: 'Page not found' }

  const description = truncateText(lexicalToPlainText(page.content), 160)

  return {
    title: page.title,
    ...(description ? { description } : {}),
  }
}

/** Text page (policies, FAQ, ...): a narrow reading column with the title and rich-text body. */
export default async function CmsPage({ params }: PageProps) {
  const { slug } = await params
  const page = await getPageBySlug(slug)

  if (!page) notFound()

  return (
    <main>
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

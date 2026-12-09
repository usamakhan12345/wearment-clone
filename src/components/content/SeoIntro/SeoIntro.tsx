import Link from 'next/link'

import { Container } from '@/components/ui/Container/Container'

import styles from './SeoIntro.module.scss'

type SeoIntroProps = {
  heading: string
  /** Paragraphs separated by a blank line. */
  body: string
  collections: Array<{ handle: string; title: string }>
}

/**
 * A short piece of real written text at the bottom of the home page, with links to every
 * collection. The rest of the home page is images, so this is what tells search engines (and
 * readers) what the shop sells; the links pass that relevance on to the collection pages.
 */
export function SeoIntro({ heading, body, collections }: SeoIntroProps) {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  if (!heading.trim() && paragraphs.length === 0) return null

  return (
    <section className={styles.section} aria-labelledby="seo-intro-heading">
      <Container>
        <div className={styles.inner}>
          <h2 id="seo-intro-heading" className={styles.heading}>
            {heading}
          </h2>

          {paragraphs.map((paragraph, index) => (
            <p key={index} className={styles.text}>
              {paragraph}
            </p>
          ))}

          {collections.length > 0 ? (
            <nav aria-label="Shop by collection">
              <ul className={styles.links}>
                {collections.map((collection) => (
                  <li key={collection.handle}>
                    <Link href={`/collections/${collection.handle}`} className={styles.link}>
                      {collection.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/collections/all" className={styles.link}>
                    All products
                  </Link>
                </li>
              </ul>
            </nav>
          ) : null}
        </div>
      </Container>
    </section>
  )
}

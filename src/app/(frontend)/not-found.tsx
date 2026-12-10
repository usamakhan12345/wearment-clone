import type { Metadata } from 'next'
import Link from 'next/link'

import { getCollectionLinks, type CollectionLink } from '@/services/categories'

import styles from './page.module.scss'

// A missing page must never be indexed, and the layout's title template adds the brand.
export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
}

/** Collection links to help a lost visitor; the 404 page must still render if the database is down. */
async function loadCollections(): Promise<CollectionLink[]> {
  try {
    return await getCollectionLinks()
  } catch {
    return []
  }
}

export default async function NotFound() {
  const collections = await loadCollections()

  return (
    <main className={styles.state}>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.text}>
        The page you are looking for does not exist or is not available any more. Try one of our
        collections or go back to the home page.
      </p>
      <Link href="/" className={styles.button}>
        Back to home
      </Link>

      {collections.length > 0 ? (
        <nav aria-label="Shop by collection">
          <ul className={styles.suggestions}>
            {collections.map((collection) => (
              <li key={collection.handle}>
                <Link href={`/collections/${collection.handle}`} className={styles.suggestion}>
                  {collection.title}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/collections/all" className={styles.suggestion}>
                All products
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </main>
  )
}

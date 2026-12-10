import Link from 'next/link'

import { Container } from '@/components/ui/Container/Container'

import styles from './CollectionLinks.module.scss'

type CollectionLinksProps = {
  collections: Array<{ handle: string; title: string }>
  /** Handle of the collection being viewed; it is left out of the list. */
  currentHandle: string
}

/** "Explore more collections": plain links that lead shoppers and crawlers to the other categories. */
export function CollectionLinks({ collections, currentHandle }: CollectionLinksProps) {
  const others = collections.filter((collection) => collection.handle !== currentHandle)

  if (others.length === 0) return null

  return (
    <Container>
      <nav className={styles.nav} aria-labelledby="more-collections-heading">
        <h2 id="more-collections-heading" className={styles.heading}>
          Explore more collections
        </h2>
        <ul className={styles.list}>
          {others.map((collection) => (
            <li key={collection.handle}>
              <Link href={`/collections/${collection.handle}`} className={styles.link}>
                {collection.title}
              </Link>
            </li>
          ))}
          {currentHandle !== 'all' ? (
            <li>
              <Link href="/collections/all" className={styles.link}>
                All products
              </Link>
            </li>
          ) : null}
        </ul>
      </nav>
    </Container>
  )
}

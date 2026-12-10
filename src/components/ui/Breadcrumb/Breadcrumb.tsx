import Link from 'next/link'

import styles from './Breadcrumb.module.scss'

type Crumb = { label: string; href?: string }

/**
 * "Home / Collection / Product" trail. The last crumb is the current page and has no link. It
 * mirrors the BreadcrumbList structured data the page emits, so shoppers and search engines see the
 * same path.
 */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  if (items.length === 0) return null

  return (
    <nav aria-label="Breadcrumb" className={styles.nav}>
      <ol className={styles.list}>
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className={styles.item}>
            {item.href ? (
              <Link href={item.href} className={styles.link}>
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={styles.current}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

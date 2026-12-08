import Link from 'next/link'
import type { ReactNode } from 'react'

import styles from './PageHeader.module.scss'

type Crumb = { label: string; href?: string }

type PageHeaderProps = {
  title: string
  /** Small label above the title. */
  eyebrow?: string
  description?: string | null
  /** Trail shown above the title; the last crumb is the current page and has no link. */
  breadcrumb?: Crumb[]
  /** Extra content under the description, e.g. a search form. */
  children?: ReactNode
}

/** Themed banner at the top of listing and text pages: breadcrumb, eyebrow, title and intro. */
export function PageHeader({ title, eyebrow, description, breadcrumb, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        {breadcrumb && breadcrumb.length > 0 ? (
          <nav aria-label="Breadcrumb">
            <ol className={styles.crumbs}>
              {breadcrumb.map((crumb, index) => (
                <li key={`${crumb.label}-${index}`} className={styles.crumb}>
                  {crumb.href ? (
                    <Link href={crumb.href} className={styles.crumbLink}>
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current="page">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        <h1 className={styles.title}>{title}</h1>
        {description ? <p className={styles.description}>{description}</p> : null}
        {children}
      </div>
    </header>
  )
}

'use client'

import { usePathname } from 'next/navigation'

import { resolveHref } from '../shared/links'
import { SmartLink } from '../shared/SmartLink'
import styles from './SiteHeader.module.scss'

export type HeaderNavItem = {
  id: string
  label: string
  /** Raw CMS link value. */
  href: string
}

/** Whether `href` (a site path) is the page being viewed or one of its parents. */
function isCurrent(pathname: string, href: string): boolean {
  const resolved = resolveHref(href)
  if (!resolved || resolved.external) return false

  const target = resolved.href.split(/[?#]/)[0] || '/'

  return target === '/'
    ? pathname === '/'
    : pathname === target || pathname.startsWith(`${target}/`)
}

/** Inline menu shown on wide screens; the current section is underlined. */
export function HeaderNav({ items }: { items: HeaderNavItem[] }) {
  const pathname = usePathname()

  if (items.length === 0) return null

  return (
    <nav className={styles.nav} aria-label="Primary">
      <ul className={styles.navList}>
        {items.map((item) => {
          const current = isCurrent(pathname, item.href)

          return (
            <li key={item.id}>
              <SmartLink
                href={item.href}
                className={styles.navLink}
                aria-current={current ? 'page' : undefined}
              >
                {item.label}
              </SmartLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

import Link from 'next/link'

import { getHeader, getSiteSettings } from '@/services/globals'
import { toImageData } from '@/services/products'

import { CartButton } from '@/components/cart/CartButton'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { WishlistNavLink } from '@/components/wishlist/WishlistNavLink'
import { UserIcon } from '../shared/icons'
import { Logo } from '../shared/Logo'
import { HeaderNav, type HeaderNavItem } from './HeaderNav'
import { HeaderShell } from './HeaderShell'
import { NavDrawer, type NavItem } from './NavDrawer'
import { SearchOverlay } from './SearchOverlay'
import styles from './SiteHeader.module.scss'

type RawNavItem = { id?: string | null; label?: string | null; link?: string | null }

function toNavItems(items: RawNavItem[] | null | undefined): NavItem[] {
  return (items ?? []).flatMap<NavItem>((item, index) =>
    item.label && item.link
      ? [{ id: item.id ?? String(index), label: item.label, href: item.link }]
      : [],
  )
}

/**
 * Sticky header: menu on the left (inline links on wide screens), the logo, then search, wishlist,
 * the (not yet available) account and the cart on the right.
 */
export async function SiteHeader() {
  const [header, settings] = await Promise.all([getHeader(), getSiteSettings()])

  const siteName = settings.siteName?.trim() || 'Home'
  const logo = toImageData(settings.logo, 'original')

  const primary = toNavItems(header.primaryNav)
  const secondary = toNavItems(header.secondaryNav)
  // Search suggestions: the menu minus the home link.
  const quickLinks: HeaderNavItem[] = primary.filter((item) => item.href !== '/').slice(0, 6)

  return (
    <HeaderShell>
      <div className={styles.inner}>
        <div className={styles.start}>
          <NavDrawer primary={primary} secondary={secondary} siteName={siteName} />
        </div>

        <Link href="/" className={styles.brand} aria-label={`${siteName} home`}>
          <Logo
            image={logo}
            name={siteName}
            height={60}
            className={styles.logo}
            wordmarkClassName={styles.wordmark}
            preload
          />
        </Link>

        <HeaderNav items={primary} />

        <div className={styles.end}>
          <SearchOverlay quickLinks={quickLinks} />
          <WishlistNavLink className={styles.iconControl} iconClassName={styles.icon} />

          {/* Accounts arrive in a later phase: inert, but visible and explained. */}
          <button
            type="button"
            className={`${styles.iconControl} ${styles.unavailable} ${styles.hideOnMobile}`}
            aria-disabled="true"
            aria-label="Account"
            title="Coming soon"
          >
            <UserIcon className={styles.icon} />
          </button>

          <CartButton className={styles.iconControl} iconClassName={styles.icon} />
          <CartDrawer whatsappNumber={settings.whatsapp?.number ?? null} siteName={siteName} />
        </div>
      </div>

      {/* Reading progress, driven by the page scroll in CSS (no JavaScript). */}
      <div className={styles.progress} aria-hidden="true" />
    </HeaderShell>
  )
}

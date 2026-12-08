'use client'

import Link from 'next/link'

import { CountBadge } from '@/components/ui/CountBadge/CountBadge'

import { HeartIcon } from '../layout/shared/icons'
import { useWishlist } from './wishlistStore'

type WishlistNavLinkProps = {
  className?: string
  iconClassName?: string
}

/** Header heart that links to the wishlist and shows how many products are saved. */
export function WishlistNavLink({ className, iconClassName }: WishlistNavLinkProps) {
  const count = useWishlist().length

  return (
    <Link
      href="/wishlist"
      className={className}
      aria-label={count > 0 ? `Wishlist, ${count} saved` : 'Wishlist'}
    >
      <HeartIcon className={iconClassName} filled={count > 0} />
      <CountBadge count={count} />
    </Link>
  )
}

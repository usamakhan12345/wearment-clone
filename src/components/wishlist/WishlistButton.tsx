'use client'

import { useState } from 'react'

import { cx } from '@/lib/cx'
import type { ProductCardData } from '@/services/products'

import { HeartIcon } from '../layout/shared/icons'
import styles from './WishlistButton.module.scss'
import { toggleWishlist, useIsSaved } from './wishlistStore'

type WishlistButtonProps = {
  product: ProductCardData
  className?: string
}

/** Heart toggle that saves a product to the visitor's wishlist (stored in the browser). */
export function WishlistButton({ product, className }: WishlistButtonProps) {
  const saved = useIsSaved(product.id)
  // Replays the pop animation each time the heart is switched on.
  const [popKey, setPopKey] = useState(0)

  return (
    <button
      type="button"
      className={cx(styles.button, className)}
      aria-pressed={saved}
      aria-label={
        saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`
      }
      onClick={() => {
        if (toggleWishlist(product)) setPopKey((key) => key + 1)
      }}
    >
      <HeartIcon key={popKey} filled={saved} className={cx(styles.icon, saved && styles.saved)} />
    </button>
  )
}

'use client'

import { useSyncExternalStore } from 'react'

import { EmptyState } from '@/components/catalog/EmptyState/EmptyState'
import { ProductGrid } from '@/components/catalog/ProductGrid/ProductGrid'

import styles from './WishlistView.module.scss'
import { clearWishlist, useWishlist } from './wishlistStore'

const subscribeNothing = () => () => {}

/** `false` while rendering on the server and during hydration, `true` afterwards. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
}

/** The visitor's saved products. Everything here comes from the browser, so it renders client-side. */
export function WishlistView() {
  const items = useWishlist()
  const hydrated = useHydrated()

  if (!hydrated) {
    // Avoids flashing the empty state before the saved list has been read.
    return (
      <div className={styles.skeleton} aria-busy="true">
        {[0, 1, 2, 3].map((item) => (
          <span key={item} className={styles.skeletonCard} />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Your wishlist is empty"
        action={{ href: '/collections/all', label: 'Discover products' }}
      >
        Tap the heart on any product to save it here. Your list stays on this device.
      </EmptyState>
    )
  }

  return (
    <>
      <div className={styles.bar}>
        <p className={styles.count} aria-live="polite">
          {items.length} saved {items.length === 1 ? 'item' : 'items'}
        </p>
        <button type="button" className={styles.clear} onClick={clearWishlist}>
          Clear all
        </button>
      </div>

      <ProductGrid products={items} />
    </>
  )
}

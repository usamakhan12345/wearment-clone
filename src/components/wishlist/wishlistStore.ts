import { useSyncExternalStore } from 'react'

import { WISHLIST_STORAGE_KEY, parseWishlist, toggleWishlistItem } from '@/lib/wishlist'
import type { ProductCardData } from '@/services/products'

/**
 * Client-side wishlist store backed by localStorage. React subscribes through
 * `useSyncExternalStore`, so every heart button, the header badge and the wishlist page stay in
 * sync, including across browser tabs (the `storage` event). Import from client components only.
 */

const EMPTY: ProductCardData[] = []
const listeners = new Set<() => void>()
let cache: ProductCardData[] | null = null

function read(): ProductCardData[] {
  if (cache) return cache

  try {
    cache = parseWishlist(window.localStorage.getItem(WISHLIST_STORAGE_KEY))
  } catch {
    // Storage can be blocked (private mode, strict settings); fall back to an in-memory list.
    cache = []
  }

  return cache
}

function emit() {
  listeners.forEach((listener) => listener())
}

function write(items: ProductCardData[]) {
  cache = items

  try {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Keep the in-memory copy; the list simply will not survive a reload.
  }

  emit()
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== WISHLIST_STORAGE_KEY) return

  cache = null
  emit()
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', onStorage)
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

/** Saved products, newest first. Empty on the server and during hydration. */
export function useWishlist(): ProductCardData[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}

export function useIsSaved(productId: string): boolean {
  return useWishlist().some((item) => item.id === productId)
}

/** Saves or un-saves a product; returns whether it is saved afterwards. */
export function toggleWishlist(product: ProductCardData): boolean {
  const { items, saved } = toggleWishlistItem(read(), product)
  write(items)

  return saved
}

export function removeFromWishlist(productId: string) {
  write(read().filter((item) => item.id !== productId))
}

export function clearWishlist() {
  write([])
}

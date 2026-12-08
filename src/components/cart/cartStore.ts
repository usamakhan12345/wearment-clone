import { useSyncExternalStore } from 'react'

import {
  CART_STORAGE_KEY,
  addCartItem,
  getCartTotals,
  parseCart,
  removeCartItem,
  setCartItemQuantity,
  type CartItem,
  type CartLine,
  type CartTotals,
} from '@/lib/cart'

/**
 * Client-side cart backed by localStorage. React subscribes through `useSyncExternalStore`, so the
 * header badge, the cart drawer and the product page stay in sync, including across browser tabs
 * (the `storage` event). It also holds whether the cart drawer is open, so any component can open
 * it. Import from client components only.
 */

const EMPTY: CartItem[] = []
const listeners = new Set<() => void>()
let cache: CartItem[] | null = null

function read(): CartItem[] {
  if (cache) return cache

  try {
    cache = parseCart(window.localStorage.getItem(CART_STORAGE_KEY))
  } catch {
    // Storage can be blocked (private mode, strict settings); fall back to an in-memory cart.
    cache = []
  }

  return cache
}

function emit() {
  listeners.forEach((listener) => listener())
}

function write(items: CartItem[]) {
  cache = items

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Keep the in-memory copy; the cart simply will not survive a reload.
  }

  emit()
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== CART_STORAGE_KEY) return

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

/** Items in the cart, in the order they were added. Empty on the server and during hydration. */
export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}

export function useCartTotals(): CartTotals {
  const items = useCart()

  return getCartTotals(items)
}

/** Adds a product variant; returns `false` when the cart is full and the variant is new. */
export function addToCart(line: CartLine, quantity = 1): boolean {
  const { items, added } = addCartItem(read(), line, quantity)
  if (added) write(items)

  return added
}

export function setCartQuantity(key: string, quantity: number) {
  write(setCartItemQuantity(read(), key, quantity))
}

export function removeFromCart(key: string) {
  write(removeCartItem(read(), key))
}

export function clearCart() {
  write([])
}

// ---- Drawer open state ---------------------------------------------------------------------

let drawerOpen = false
const drawerListeners = new Set<() => void>()

function setDrawerOpen(next: boolean) {
  if (drawerOpen === next) return

  drawerOpen = next
  drawerListeners.forEach((listener) => listener())
}

function subscribeDrawer(listener: () => void) {
  drawerListeners.add(listener)

  return () => {
    drawerListeners.delete(listener)
  }
}

export function useCartOpen(): boolean {
  return useSyncExternalStore(
    subscribeDrawer,
    () => drawerOpen,
    () => false,
  )
}

export const openCart = () => setDrawerOpen(true)
export const closeCart = () => setDrawerOpen(false)

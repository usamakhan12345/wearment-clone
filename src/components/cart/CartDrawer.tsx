'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useId, useRef, type CSSProperties, type MouseEvent } from 'react'

import { CART_MAX_QUANTITY, buildCartWhatsappUrl, type CartItem } from '@/lib/cart'
import { formatPrice } from '@/lib/format'

import { BagIcon, CloseIcon, WhatsAppIcon } from '../layout/shared/icons'
import styles from './CartDrawer.module.scss'
import {
  clearCart,
  closeCart,
  removeFromCart,
  setCartQuantity,
  useCart,
  useCartOpen,
  useCartTotals,
} from './cartStore'

type CartDrawerProps = {
  /** WhatsApp number from the site settings; without one the order button is replaced by a note. */
  whatsappNumber: string | null
  siteName: string
}

function CartLineItem({ item, index }: { item: CartItem; index: number }) {
  const href = `/products/${encodeURIComponent(item.handle)}`
  const options = item.options.map((option) => `${option.name}: ${option.value}`).join(' · ')

  return (
    // `--i` staggers the entrance of each line while the drawer slides in.
    <li className={styles.item} style={{ '--i': index } as CSSProperties}>
      <Link href={href} className={styles.thumb} tabIndex={-1} aria-hidden="true">
        {item.image ? (
          <Image src={item.image.url} alt="" fill sizes="88px" className={styles.thumbImage} />
        ) : null}
      </Link>

      <div className={styles.details}>
        <Link href={href} className={styles.itemTitle}>
          {item.title}
        </Link>
        {options ? <p className={styles.options}>{options}</p> : null}

        <p className={styles.unit}>
          {formatPrice(item.unitPrice)}
          {item.compareAtPrice ? (
            <s className={styles.compare}>
              <span className={styles.srOnly}>Regular price </span>
              {formatPrice(item.compareAtPrice)}
            </s>
          ) : null}
        </p>

        <div className={styles.controls}>
          <div className={styles.stepper} role="group" aria-label={`Quantity of ${item.title}`}>
            <button
              type="button"
              className={styles.stepButton}
              onClick={() => setCartQuantity(item.key, item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label="Decrease quantity"
            >
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M1 6h10" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
            <span className={styles.quantity} aria-live="polite">
              {item.quantity}
            </span>
            <button
              type="button"
              className={styles.stepButton}
              onClick={() => setCartQuantity(item.key, item.quantity + 1)}
              disabled={item.quantity >= CART_MAX_QUANTITY}
              aria-label="Increase quantity"
            >
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M1 6h10M6 1v10" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>

          <strong className={styles.lineTotal}>
            {formatPrice(item.unitPrice * item.quantity)}
          </strong>
        </div>

        <button
          type="button"
          className={styles.remove}
          onClick={() => removeFromCart(item.key)}
          aria-label={`Remove ${item.title} from the cart`}
        >
          Remove
        </button>
      </div>
    </li>
  )
}

/**
 * Slide-in cart. A native modal `<dialog>` (focus trap, Escape to close, backdrop), opened from the
 * header bag or after "Add To Cart" through the cart store. "Buy on WhatsApp" opens a chat with
 * the whole cart written out as one message: every item with its options and quantity, the line
 * totals and the grand total.
 */
export function CartDrawer({ whatsappNumber, siteName }: CartDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  const open = useCartOpen()
  const items = useCart()
  const totals = useCartTotals()

  // The store owns the open state; mirror it onto the native dialog.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  // The page behind a modal dialog can still scroll; lock it while the cart is open.
  useEffect(() => {
    if (!open) return

    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  // The dialog has no padding, so a click whose target is the dialog itself landed on the backdrop.
  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) closeCart()
  }

  // Following an internal link keeps the layout mounted, so close the drawer ourselves.
  const handleLinkClick = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest('a[href^="/"]')) closeCart()
  }

  // Items only exist after hydration, so `window` is available whenever there is something to send.
  const orderHref =
    items.length > 0 && typeof window !== 'undefined'
      ? buildCartWhatsappUrl(whatsappNumber, items, {
          storeName: siteName,
          origin: window.location.origin,
        })
      : null

  return (
    <dialog
      ref={dialogRef}
      className={styles.drawer}
      aria-labelledby={titleId}
      onClose={closeCart}
      onClick={handleDialogClick}
    >
      <div className={styles.panel}>
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            Your cart
            {totals.count > 0 ? <span className={styles.count}>{totals.count}</span> : null}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={closeCart}
            aria-label="Close cart"
          >
            <CloseIcon className={styles.closeIcon} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className={styles.empty} onClick={handleLinkClick}>
            <BagIcon className={styles.emptyIcon} />
            <p className={styles.emptyTitle}>Your cart is empty</p>
            <p className={styles.emptyText}>Add something you love and it will show up here.</p>
            <Link href="/collections/all" className={styles.shop}>
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className={styles.list} onClick={handleLinkClick}>
              {items.map((item, index) => (
                <CartLineItem key={item.key} item={item} index={index} />
              ))}
            </ul>

            <div className={styles.footer}>
              <dl className={styles.summary}>
                <div className={styles.summaryRow}>
                  <dt>Items</dt>
                  <dd>{totals.count}</dd>
                </div>
                {totals.savings > 0 ? (
                  <div className={`${styles.summaryRow} ${styles.saving}`}>
                    <dt>You save</dt>
                    <dd>{formatPrice(totals.savings)}</dd>
                  </div>
                ) : null}
                <div className={`${styles.summaryRow} ${styles.total}`}>
                  <dt>Total</dt>
                  <dd>{formatPrice(totals.subtotal)}</dd>
                </div>
              </dl>

              {orderHref ? (
                <a
                  className={styles.order}
                  href={orderHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon className={styles.orderIcon} />
                  Buy on WhatsApp
                  <span className={styles.srOnly}> (opens WhatsApp in a new tab)</span>
                </a>
              ) : (
                <p className={styles.unavailable}>
                  Ordering by WhatsApp is not set up yet. Please contact the store directly.
                </p>
              )}

              <p className={styles.note}>
                Your cart is sent to {siteName} as one WhatsApp message. We confirm availability and
                delivery there.
              </p>

              <div className={styles.footerActions}>
                <button type="button" className={styles.textButton} onClick={closeCart}>
                  Continue shopping
                </button>
                <button type="button" className={styles.textButton} onClick={clearCart}>
                  Clear cart
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}

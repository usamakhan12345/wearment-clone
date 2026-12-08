'use client'

import { BagIcon } from '@/components/layout/shared/icons'
import { CountBadge } from '@/components/ui/CountBadge/CountBadge'

import { openCart, useCartOpen, useCartTotals } from './cartStore'

type CartButtonProps = {
  className?: string
  iconClassName?: string
}

/** Header shopping bag. Shows how many units are in the cart and opens the cart drawer. */
export function CartButton({ className, iconClassName }: CartButtonProps) {
  const { count } = useCartTotals()
  const open = useCartOpen()

  return (
    <button
      type="button"
      className={className}
      onClick={openCart}
      aria-label={count > 0 ? `Cart, ${count} ${count === 1 ? 'item' : 'items'}` : 'Cart'}
      aria-haspopup="dialog"
      aria-expanded={open}
    >
      <BagIcon className={iconClassName} />
      <CountBadge count={count} />
    </button>
  )
}

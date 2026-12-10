'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { addToCart, openCart } from '@/components/cart/cartStore'
import { BagIcon, CheckIcon, WhatsAppIcon } from '@/components/layout/shared/icons'
import { OptionSelector } from '@/components/product/OptionSelector/OptionSelector'
import { QuantityStepper } from '@/components/product/QuantityStepper/QuantityStepper'
import {
  findVariant,
  getDefaultSelection,
  getOptionValueStates,
  isDefaultOption,
  pickDefaultVariant,
  selectOption,
  type OptionData,
  type VariantData,
} from '@/lib/catalog/variants'
import { trackEvent } from '@/lib/analytics'
import { buildWhatsappUrl } from '@/lib/catalog/whatsapp'
import { CART_MAX_QUANTITY, type CartImage } from '@/lib/cart'
import { formatPrice } from '@/lib/format'

import styles from './ProductPurchase.module.scss'

export type SizeHelp = {
  heading: string | null
  text: string | null
  /** Click-to-chat link; `null` renders the help text without a link. */
  href: string | null
}

/** What the cart and WhatsApp buttons need to know about the product. */
export type OrderContext = {
  productId: string
  handle: string
  productTitle: string
  /** Absolute URL of the product page, included in the WhatsApp message. */
  productUrl: string
  /** Small product photo shown in the cart. */
  image: CartImage | null
  whatsappNumber: string | null
}

type ProductPurchaseProps = {
  options: OptionData[]
  variants: VariantData[]
  sizeHelp: SizeHelp | null
  order: OrderContext
}

/**
 * Price, option selection, quantity and the purchase actions. Selecting options resolves the
 * matching variant and updates price and availability. "Add To Cart" puts the chosen variant in the
 * browser-side cart and opens the cart drawer (which checks out through WhatsApp); "Buy now on
 * WhatsApp" skips the cart and sends just this product to the store's chat.
 */
export function ProductPurchase({ options, variants, sizeHelp, order }: ProductPurchaseProps) {
  const groupId = useId()
  const actionsRef = useRef<HTMLDivElement>(null)

  const [selection, setSelection] = useState(() => getDefaultSelection(options, variants))
  const [quantity, setQuantity] = useState(1)
  const [actionsVisible, setActionsVisible] = useState(true)
  const [cartStatus, setCartStatus] = useState<'idle' | 'added' | 'full'>('idle')

  // The exact variant for the chosen options; `null` when that combination does not exist. The
  // price shown falls back to the default variant, but only an exact, available one can be bought.
  const exactVariant = findVariant(options, variants, selection)
  const variant = exactVariant ?? pickDefaultVariant(variants)
  const canBuy = exactVariant !== null && exactVariant.available
  const hasSizeHelp = Boolean(sizeHelp && (sizeHelp.heading || sizeHelp.text))

  // Pre-filled chat message with the chosen options, quantity and price.
  const chosen = options.flatMap((option, index) =>
    isDefaultOption(option) ? [] : [`${option.name}: ${selection[index] ?? ''}`],
  )
  const message = [
    "Hi! I'd like to order:",
    order.productTitle,
    ...chosen,
    `Quantity: ${quantity}`,
    variant ? `Price: ${formatPrice(variant.price)}` : '',
    order.productUrl,
  ]
    .filter(Boolean)
    .join('\n')
  const orderHref = canBuy ? buildWhatsappUrl(order.whatsappNumber, message) : null

  function handleAddToCart() {
    if (!exactVariant || !exactVariant.available) return

    const added = addToCart(
      {
        productId: order.productId,
        variantId: exactVariant.id,
        handle: order.handle,
        title: order.productTitle,
        options: options.flatMap((option, index) =>
          isDefaultOption(option) || !selection[index]
            ? []
            : [{ name: option.name, value: selection[index] }],
        ),
        unitPrice: exactVariant.price,
        compareAtPrice: exactVariant.compareAtPrice,
        image: order.image,
      },
      quantity,
    )

    setCartStatus(added ? 'added' : 'full')
    if (added) {
      trackEvent('add_to_cart', {
        currency: 'PKR',
        value: exactVariant.price * quantity,
        items: [
          {
            item_id: order.productId,
            item_name: order.productTitle,
            price: exactVariant.price,
            quantity,
          },
        ],
      })
      openCart()
    }
  }

  // The "Added" confirmation on the button fades back to the normal label.
  useEffect(() => {
    if (cartStatus !== 'added') return

    const timer = window.setTimeout(() => setCartStatus('idle'), 2200)

    return () => window.clearTimeout(timer)
  }, [cartStatus])

  // The sticky bar (phones) only shows while the real action buttons are scrolled out of view.
  useEffect(() => {
    const node = actionsRef.current
    if (!node || !canBuy) return

    const observer = new IntersectionObserver(([entry]) => setActionsVisible(entry.isIntersecting))
    observer.observe(node)

    return () => observer.disconnect()
  }, [canBuy])

  const barVisible = canBuy && !actionsVisible

  // Lets the floating WhatsApp / back-to-top buttons step out of the sticky bar's way.
  useEffect(() => {
    if (!barVisible) return

    document.body.dataset.stickyBar = 'true'

    return () => {
      delete document.body.dataset.stickyBar
    }
  }, [barVisible])

  return (
    <div className={styles.purchase}>
      {variant ? (
        <div className={styles.priceBlock} aria-live="polite">
          <p className={styles.price}>
            <span className={variant.compareAtPrice ? styles.currentSale : styles.current}>
              {formatPrice(variant.price)}
            </span>
            {variant.compareAtPrice ? (
              <s className={styles.compare}>
                <span className={styles.srOnly}>Regular price </span>
                {formatPrice(variant.compareAtPrice)}
              </s>
            ) : null}
          </p>
          {!variant.available ? <p className={styles.soldOut}>Sold out</p> : null}
        </div>
      ) : null}

      <div className={styles.choices}>
        <div className={styles.options}>
          {options.map((option, index) =>
            isDefaultOption(option) ? null : (
              <OptionSelector
                key={`${option.name}-${index}`}
                name={option.name}
                groupName={`${groupId}-${index}`}
                selectedValue={selection[index] ?? ''}
                states={getOptionValueStates(options, variants, selection, index)}
                onSelect={(value) => setSelection(selectOption(selection, index, value))}
              />
            ),
          )}
        </div>

        {sizeHelp && hasSizeHelp ? <SizeHelpBlock help={sizeHelp} /> : null}
      </div>

      <QuantityStepper value={quantity} onChange={setQuantity} max={CART_MAX_QUANTITY} />

      <div ref={actionsRef} className={styles.actions}>
        <button
          type="button"
          className={styles.addToCart}
          onClick={handleAddToCart}
          disabled={!canBuy}
          data-added={cartStatus === 'added'}
        >
          {cartStatus === 'added' ? (
            <>
              <CheckIcon className={styles.buttonIcon} />
              Added to cart
            </>
          ) : exactVariant === null ? (
            'Unavailable'
          ) : !exactVariant.available ? (
            'Sold out'
          ) : (
            <>
              <BagIcon className={styles.buttonIcon} />
              Add To Cart
            </>
          )}
        </button>

        {orderHref ? (
          <a className={styles.order} href={orderHref} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon className={styles.buttonIcon} />
            Buy now on WhatsApp
            <span className={styles.srOnly}> (opens WhatsApp in a new tab)</span>
          </a>
        ) : null}

        {/* The status line stays in the page so screen readers announce what is put into it. */}
        <p className={styles.srOnly} role="status">
          {cartStatus === 'added' ? 'Added to your cart.' : ''}
        </p>
        {cartStatus === 'full' ? (
          <p className={styles.cartFull} role="alert">
            Your cart is full. Remove an item or place your order first.
          </p>
        ) : null}
      </div>

      {/* Phones: price and the cart button follow the visitor once the main buttons scroll away. */}
      {canBuy ? (
        <div className={styles.sticky} data-visible={barVisible} aria-hidden={!barVisible}>
          <div className={styles.stickyPrice}>
            <span className={styles.stickyTitle}>{order.productTitle}</span>
            {variant ? <strong>{formatPrice(variant.price)}</strong> : null}
          </div>
          <button
            type="button"
            className={styles.stickyButton}
            onClick={handleAddToCart}
            tabIndex={barVisible ? 0 : -1}
          >
            <BagIcon className={styles.buttonIcon} />
            Add To Cart
          </button>
        </div>
      ) : null}
    </div>
  )
}

function SizeHelpBlock({ help }: { help: SizeHelp }) {
  const content = (
    <>
      {help.heading ? <strong className={styles.helpHeading}>{help.heading}</strong> : null}
      {help.text ? <span className={styles.helpText}>{help.text}</span> : null}
    </>
  )

  return help.href ? (
    <a className={styles.help} href={help.href} target="_blank" rel="noopener noreferrer">
      {content}
      <span className={styles.srOnly}> (opens WhatsApp in a new tab)</span>
    </a>
  ) : (
    <p className={styles.help}>{content}</p>
  )
}

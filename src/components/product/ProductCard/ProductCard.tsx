import Image from 'next/image'
import Link from 'next/link'

import { ArrowUpRightIcon } from '@/components/layout/shared/icons'
import { WishlistButton } from '@/components/wishlist/WishlistButton'
import { cx } from '@/lib/cx'
import { formatPrice } from '@/lib/format'
import { discountPercent } from '@/lib/product-pricing'
import type { ProductCardData } from '@/services/products'

import styles from './ProductCard.module.scss'

type ProductCardProps = {
  product: ProductCardData
  /**
   * `home`: roomier card for homepage sections (serif title).
   * `catalog`: tighter card for collection and search listings.
   */
  variant?: 'home' | 'catalog'
  /** Set for above-the-fold cards so the image is preloaded. */
  priority?: boolean
}

const IMAGE_SIZES = '(min-width: 1100px) 25vw, (min-width: 640px) 33vw, 50vw'

export function ProductCard({ product, variant = 'home', priority = false }: ProductCardProps) {
  const { title, handle, price, compareAtPrice, available, image, hoverImage } = product
  const discount = discountPercent(price, compareAtPrice)
  const onSale = Boolean(discount && compareAtPrice)

  return (
    <article className={cx(styles.card, styles[variant], !available && styles.soldOut)}>
      <Link href={`/products/${handle}`} className={styles.link}>
        <div className={styles.media}>
          {image ? (
            <Image
              src={image.url}
              alt={image.alt || title}
              fill
              sizes={IMAGE_SIZES}
              priority={priority}
              className={styles.image}
            />
          ) : null}

          {/* Decorative second photo that fades in on hover; the first photo carries the alt text. */}
          {hoverImage ? (
            <Image
              src={hoverImage.url}
              alt=""
              fill
              sizes={IMAGE_SIZES}
              className={styles.hoverImage}
            />
          ) : null}

          <div className={styles.badges}>
            {discount ? <span className={styles.badge}>-{discount}%</span> : null}
            {!available ? (
              <span className={cx(styles.badge, styles.badgeMuted)}>Sold out</span>
            ) : null}
          </div>

          <span className={styles.cta} aria-hidden="true">
            View product
            <ArrowUpRightIcon className={styles.ctaIcon} />
          </span>
        </div>

        <h3 className={styles.title}>{title}</h3>

        <p className={styles.prices}>
          <span className={cx(styles.price, onSale && styles.priceSale)}>{formatPrice(price)}</span>
          {onSale && compareAtPrice ? (
            <s className={styles.compare}>
              <span className={styles.srOnly}>Regular price </span>
              {formatPrice(compareAtPrice)}
            </s>
          ) : null}
        </p>
      </Link>

      {/* A sibling of the link, not a child: interactive controls cannot nest inside an anchor. */}
      <WishlistButton product={product} className={styles.wishlist} />
    </article>
  )
}

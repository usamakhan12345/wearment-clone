'use client'

import Image from 'next/image'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ZoomIcon,
} from '@/components/layout/shared/icons'
import { cx } from '@/lib/cx'
import type { ImageData } from '@/services/products'

import styles from './ProductGallery.module.scss'

export type GalleryImage = {
  /** Large rendition shown in the main frame. */
  main: ImageData
  /** Small rendition for the thumbnail strip. */
  thumb: ImageData
}

type ProductGalleryProps = {
  images: GalleryImage[]
  /** Fallback alt text for images without one. */
  title: string
}

/** Horizontal movement (px) that counts as a swipe rather than a tap. */
const SWIPE_DISTANCE = 45

/**
 * Product photos: a main frame that magnifies under the mouse, arrows and swipe to change photo,
 * a thumbnail strip, and a full-screen lightbox (native `<dialog>`, so focus trap and Escape come
 * for free). Thumbnails and controls are real buttons, so the keyboard works everywhere.
 */
export function ProductGallery({ images, title }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const swipeStart = useRef<number | null>(null)
  const swiped = useRef(false)

  const count = images.length
  const index = Math.min(activeIndex, Math.max(count - 1, 0))
  const active = images[index]

  if (!active) {
    return <div className={styles.frame} role="img" aria-label={`${title} (no image available)`} />
  }

  const go = (delta: number) => setActiveIndex((current) => (current + delta + count) % count)

  const openLightbox = () => {
    if (swiped.current) {
      swiped.current = false
      return
    }

    dialogRef.current?.showModal()
    setLightboxOpen(true)
  }

  // Magnifier: the pointer position becomes the zoom origin (CSS does the scaling on hover).
  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return

    const frame = frameRef.current
    if (!frame) return

    const rect = frame.getBoundingClientRect()
    frame.style.setProperty('--zoom-x', `${((event.clientX - rect.left) / rect.width) * 100}%`)
    frame.style.setProperty('--zoom-y', `${((event.clientY - rect.top) / rect.height) * 100}%`)
  }

  const handleDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return
    swipeStart.current = event.clientX
    swiped.current = false
  }

  const handleUp = (event: PointerEvent<HTMLDivElement>) => {
    if (swipeStart.current === null) return

    const distance = event.clientX - swipeStart.current
    swipeStart.current = null

    if (count > 1 && Math.abs(distance) > SWIPE_DISTANCE) {
      swiped.current = true
      go(distance < 0 ? 1 : -1)
    }
  }

  const handleLightboxKey = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (count < 2) return

    if (event.key === 'ArrowRight') go(1)
    else if (event.key === 'ArrowLeft') go(-1)
  }

  const label = (value: ImageData) => value.alt || title

  return (
    <div className={styles.gallery}>
      <div className={styles.stage}>
        <div
          ref={frameRef}
          className={styles.frame}
          onPointerMove={handleMove}
          onPointerDown={handleDown}
          onPointerUp={handleUp}
          onPointerCancel={() => (swipeStart.current = null)}
        >
          <Image
            key={active.main.url}
            src={active.main.url}
            alt={label(active.main)}
            fill
            sizes="(min-width: 768px) 45vw, 100vw"
            priority
            className={styles.image}
          />

          <button
            type="button"
            className={styles.expand}
            onClick={openLightbox}
            aria-haspopup="dialog"
            aria-label="View larger image"
          >
            <span className={styles.expandIcon}>
              <ZoomIcon className={styles.expandSvg} />
            </span>
          </button>

          {count > 1 ? (
            <>
              <button
                type="button"
                className={cx(styles.arrow, styles.arrowPrev)}
                onClick={() => go(-1)}
                aria-label="Previous image"
              >
                <ChevronLeftIcon className={styles.arrowIcon} />
              </button>
              <button
                type="button"
                className={cx(styles.arrow, styles.arrowNext)}
                onClick={() => go(1)}
                aria-label="Next image"
              >
                <ChevronRightIcon className={styles.arrowIcon} />
              </button>
              <p className={styles.counter} aria-live="polite">
                {index + 1} / {count}
              </p>
            </>
          ) : null}
        </div>
      </div>

      {count > 1 ? (
        <ul className={styles.thumbs} aria-label="Product images">
          {images.map((image, thumbIndex) => {
            const isActive = thumbIndex === index

            return (
              <li key={image.thumb.url}>
                <button
                  type="button"
                  className={cx(styles.thumb, isActive && styles.active)}
                  aria-label={`Show image ${thumbIndex + 1} of ${count}`}
                  aria-pressed={isActive}
                  onClick={() => setActiveIndex(thumbIndex)}
                >
                  <Image
                    src={image.thumb.url}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 6rem, 20vw"
                    className={styles.thumbImage}
                  />
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}

      <dialog
        ref={dialogRef}
        className={styles.lightbox}
        aria-label={`${title} photos`}
        onClose={() => setLightboxOpen(false)}
        onKeyDown={handleLightboxKey}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close()
        }}
      >
        <button
          type="button"
          className={styles.lightboxClose}
          onClick={() => dialogRef.current?.close()}
          aria-label="Close"
        >
          <CloseIcon className={styles.arrowIcon} />
        </button>

        {/* Only mounted while open so the large image is not fetched until it is wanted. */}
        {lightboxOpen ? (
          <div className={styles.lightboxStage}>
            <Image
              key={active.main.url}
              src={active.main.url}
              alt={label(active.main)}
              fill
              sizes="100vw"
              className={styles.lightboxImage}
            />
          </div>
        ) : null}

        {count > 1 ? (
          <>
            <button
              type="button"
              className={cx(styles.arrow, styles.arrowPrev, styles.lightboxArrow)}
              onClick={() => go(-1)}
              aria-label="Previous image"
            >
              <ChevronLeftIcon className={styles.arrowIcon} />
            </button>
            <button
              type="button"
              className={cx(styles.arrow, styles.arrowNext, styles.lightboxArrow)}
              onClick={() => go(1)}
              aria-label="Next image"
            >
              <ChevronRightIcon className={styles.arrowIcon} />
            </button>
            <p className={styles.lightboxCounter}>
              {index + 1} / {count}
            </p>
          </>
        ) : null}
      </dialog>
    </div>
  )
}

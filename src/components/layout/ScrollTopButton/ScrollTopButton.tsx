'use client'

import { useEffect, useState } from 'react'

import { ArrowUpIcon } from '../shared/icons'
import { usePrefersReducedMotion } from '../shared/usePrefersReducedMotion'
import styles from './ScrollTopButton.module.scss'

/** Page height scrolled before the button appears. */
const SHOW_AFTER_PX = 700
const RING_RADIUS = 20
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

/** Floating back-to-top button whose ring fills as the visitor reads down the page. */
export function ScrollTopButton() {
  const reducedMotion = usePrefersReducedMotion()
  const [progress, setProgress] = useState(0)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0

      setProgress(ratio)
      setVisible(window.scrollY > SHOW_AFTER_PX)
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <button
      type="button"
      className={styles.button}
      data-visible={visible}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })}
    >
      <svg className={styles.ring} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <circle className={styles.track} cx="24" cy="24" r={RING_RADIUS} />
        <circle
          className={styles.bar}
          cx="24"
          cy="24"
          r={RING_RADIUS}
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - progress)}
        />
      </svg>
      <ArrowUpIcon className={styles.icon} />
    </button>
  )
}

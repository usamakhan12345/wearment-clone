'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import styles from './SiteHeader.module.scss'

type HeaderState = 'top' | 'scrolled' | 'hidden'

/** Scroll distance (px) before the header starts hiding on the way down. */
const HIDE_AFTER_PX = 320
/** Small movements are ignored so a trackpad twitch does not make the header flicker. */
const DELTA_THRESHOLD_PX = 6

/**
 * Sticky header wrapper. It is transparent-ish at the top of the page, picks up a frosted
 * background and shadow once the page scrolls, slides away while reading down and returns as soon
 * as the visitor scrolls up (or focuses something inside it, so keyboard users never lose it).
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HeaderState>('top')
  const lastY = useRef(0)

  useEffect(() => {
    let frame = 0
    lastY.current = window.scrollY

    const update = () => {
      frame = 0
      const y = window.scrollY
      const delta = y - lastY.current

      if (y < 16) {
        setState('top')
      } else if (delta > DELTA_THRESHOLD_PX && y > HIDE_AFTER_PX) {
        setState('hidden')
      } else if (delta < -DELTA_THRESHOLD_PX) {
        setState('scrolled')
      } else {
        // Between thresholds: keep whatever state we are in, but leave "top" once the page moved.
        setState((current) => (current === 'top' ? 'scrolled' : current))
      }

      if (Math.abs(delta) > DELTA_THRESHOLD_PX) lastY.current = y
    }

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <header
      className={styles.header}
      data-state={state}
      onFocusCapture={() => setState((current) => (current === 'hidden' ? 'scrolled' : current))}
    >
      {children}
    </header>
  )
}

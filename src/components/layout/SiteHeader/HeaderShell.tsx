'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

import styles from './SiteHeader.module.scss'

type HeaderState = 'top' | 'scrolled' | 'hidden'

/** Scroll distance (px) before the header starts hiding on the way down. */
const HIDE_AFTER_PX = 320
/** Small movements are ignored so a trackpad twitch does not make the header flicker. */
const DELTA_THRESHOLD_PX = 6

/** CSS variable on <html>: how far down the header's bottom edge currently is (0 while it is hidden). */
const OFFSET_VAR = '--header-offset'

/**
 * Sticky header wrapper. It is transparent-ish at the top of the page, picks up a frosted
 * background and shadow once the page scrolls, slides away while reading down and returns as soon
 * as the visitor scrolls up (or focuses something inside it, so keyboard users never lose it).
 *
 * It also publishes `--header-offset` on <html> so other sticky bars (the catalog filters) can stick
 * to the top of the screen while the header is hidden and sit right under it while it is showing.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HeaderState>('top')
  const lastY = useRef(0)
  const headerRef = useRef<HTMLElement>(null)
  const heightRef = useRef(0)
  const stateRef = useRef<HeaderState>('top')

  // Measured, not hard-coded: the header changes height between the top of the page and scrolled.
  useEffect(() => {
    const header = headerRef.current
    if (!header) return

    const root = document.documentElement
    const publish = () => {
      const offset = stateRef.current === 'hidden' ? 0 : heightRef.current
      root.style.setProperty(OFFSET_VAR, `${offset}px`)
    }

    const observer = new ResizeObserver(() => {
      heightRef.current = header.offsetHeight
      publish()
    })
    observer.observe(header)

    heightRef.current = header.offsetHeight
    stateRef.current = state
    publish()

    return () => {
      observer.disconnect()
      root.style.removeProperty(OFFSET_VAR)
    }
    // Only (re)subscribe once; `state` changes are handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    stateRef.current = state
    const offset = state === 'hidden' ? 0 : heightRef.current
    document.documentElement.style.setProperty(OFFSET_VAR, `${offset}px`)
  }, [state])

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
      ref={headerRef}
      className={styles.header}
      data-state={state}
      onFocusCapture={() => setState((current) => (current === 'hidden' ? 'scrolled' : current))}
    >
      {children}
    </header>
  )
}

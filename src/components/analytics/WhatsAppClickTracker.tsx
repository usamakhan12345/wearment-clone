'use client'

import { useEffect } from 'react'

import { trackEvent } from '@/lib/analytics'

/**
 * Reports a `generate_lead` event whenever a visitor opens a WhatsApp link (the chat button, "Buy
 * now on WhatsApp", the cart's order button). One delegated listener covers all of them, so the
 * links themselves stay plain server-rendered anchors.
 */
export function WhatsAppClickTracker() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null
      const link = target?.closest<HTMLAnchorElement>('a[href^="https://wa.me/"]')
      if (!link) return

      trackEvent('generate_lead', {
        method: 'whatsapp',
        page_path: window.location.pathname,
      })
    }

    document.addEventListener('click', onClick)

    return () => document.removeEventListener('click', onClick)
  }, [])

  return null
}

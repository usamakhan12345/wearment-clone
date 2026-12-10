/**
 * Google Analytics 4 helpers. Everything here is a no-op until the GA4 script has loaded, which
 * only happens on the live site once a measurement ID is set in Site settings > SEO.
 */

type EventParams = Record<
  string,
  string | number | boolean | undefined | Array<Record<string, unknown>>
>

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, params?: EventParams) => void
  }
}

/** GA4 measurement IDs look like `G-ABC123XYZ9`. Anything else is ignored, never put in a script. */
export function parseMeasurementId(value: string | null | undefined): string | null {
  const id = value?.trim().toUpperCase() ?? ''

  return /^G-[A-Z0-9]{6,14}$/.test(id) ? id : null
}

export function trackEvent(name: string, params: EventParams = {}): void {
  if (typeof window === 'undefined') return

  window.gtag?.('event', name, params)
}

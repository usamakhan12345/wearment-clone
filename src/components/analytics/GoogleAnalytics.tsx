import Script from 'next/script'

import { parseMeasurementId } from '@/lib/analytics'
import { getSiteSettings } from '@/services/globals'
import { isIndexableOrigin } from '@/services/site-origin'

/**
 * Google Analytics 4. Loads only when a valid measurement ID is saved in Site settings > SEO and
 * the site runs on its public address, so local and preview copies never pollute the numbers.
 */
export async function GoogleAnalytics() {
  const [settings, live] = await Promise.all([getSiteSettings(), isIndexableOrigin()])
  const id = parseMeasurementId(settings.seo?.googleAnalyticsId)

  if (!id || !live) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${id}');`}
      </Script>
    </>
  )
}

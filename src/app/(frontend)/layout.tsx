import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import type { CSSProperties, ReactNode } from 'react'

import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import { WhatsAppClickTracker } from '@/components/analytics/WhatsAppClickTracker'
import { AnnouncementBar } from '@/components/layout/AnnouncementBar/AnnouncementBar'
import { ScrollTopButton } from '@/components/layout/ScrollTopButton/ScrollTopButton'
import { SiteFooter } from '@/components/layout/SiteFooter/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader/SiteHeader'
import { CONTENT_ID, SkipLink } from '@/components/layout/SkipLink/SkipLink'
import { WhatsAppButton } from '@/components/layout/WhatsAppButton/WhatsAppButton'
import { siteConfig } from '@/config/site'
import { SEO_KEYWORDS, SEO_LOCALE } from '@/lib/seo/defaults'
import { toOgImage } from '@/lib/seo/metadata'
import { themeBrowserColor, themeToCssVars } from '@/lib/theme'
import { getSiteSettings } from '@/services/globals'
import { defaultShareImage, siteNameOf } from '@/services/seo'
import { getSiteOrigin, isIndexableOrigin } from '@/services/site-origin'
import { getActiveTheme } from '@/services/theme'
import { fontVariables } from '@/styles/fonts'
import '@/styles/global.scss'

import styles from './layout.module.scss'

export async function generateMetadata(): Promise<Metadata> {
  const [settings, origin, indexable] = await Promise.all([
    getSiteSettings(),
    getSiteOrigin(),
    isIndexableOrigin(),
  ])
  const siteName = siteNameOf(settings)
  const description =
    settings.seo?.homeDescription?.trim() || settings.tagline?.trim() || siteConfig.description
  const image = defaultShareImage(origin, settings)
  const googleVerification = settings.seo?.googleVerification?.trim()
  const bingVerification = settings.seo?.bingVerification?.trim()

  return {
    // Resolves relative Open Graph / canonical URLs: SITE_URL, else the host of the request.
    metadataBase: new URL(origin),
    applicationName: siteName,
    title: { default: siteName, template: `%s | ${siteName}` },
    description,
    keywords: [...SEO_KEYWORDS],
    creator: siteName,
    publisher: siteName,
    formatDetection: { telephone: false, email: false, address: false },
    // The SVG icon comes from app/icon.svg; these add the PNG and ICO forms that Google, Safari and
    // phones use (drawn from the same mark by the /icons and /favicon.ico routes).
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/icons/192', sizes: '192x192', type: 'image/png' },
      ],
      apple: [{ url: '/icons/180', sizes: '180x180', type: 'image/png' }],
    },
    // Never let a development or preview host into search results (robots.txt blocks it too).
    robots: indexable
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        }
      : { index: false, follow: false },
    verification: {
      ...(googleVerification ? { google: googleVerification } : {}),
      ...(bingVerification ? { other: { 'msvalidate.01': bingVerification } } : {}),
    },
    // Pages that set their own openGraph / twitter replace these entirely (see buildPageMetadata).
    openGraph: {
      type: 'website',
      siteName,
      locale: SEO_LOCALE,
      title: siteName,
      description,
      images: [toOgImage(image, siteName)],
    },
    twitter: { card: 'summary_large_image', title: siteName, description, images: [image.url] },
  }
}

/** Tints the browser UI (mobile address bar) with the active theme. */
export async function generateViewport(): Promise<Viewport> {
  const theme = await getActiveTheme()

  return { themeColor: themeBrowserColor(theme) }
}

// Pages read CMS content from MongoDB on each request, so don't prerender them at build time
// (the build must not require a live database).
export const dynamic = 'force-dynamic'

export default async function FrontendLayout({ children }: { children: ReactNode }) {
  const theme = await getActiveTheme()

  return (
    <html
      lang="en-PK"
      className={fontVariables}
      data-theme={theme.key}
      // The CMS theme becomes CSS variables on the root; see src/lib/theme.ts and base/_root.scss.
      style={themeToCssVars(theme) as CSSProperties}
    >
      <body className={styles.body}>
        <SkipLink />
        <AnnouncementBar />
        <SiteHeader />
        {/* Focus target for the skip link; pages render their own <main> inside. */}
        <div id={CONTENT_ID} tabIndex={-1} className={styles.content}>
          {children}
        </div>
        <SiteFooter />
        <WhatsAppButton />
        <ScrollTopButton />
        {/* Vercel Web Analytics: page views and visitors. Only the public site, not the admin panel; it reports nothing outside a Vercel deployment. */}
        <Analytics />
        {/* Google Analytics 4: off until a measurement ID is saved in Site settings > SEO. */}
        <GoogleAnalytics />
        <WhatsAppClickTracker />
      </body>
    </html>
  )
}

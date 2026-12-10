import type { MetadataRoute } from 'next'

import { siteConfig } from '@/config/site'
import { SEO_LOCALE } from '@/lib/seo/defaults'
import { themeBrowserColor } from '@/lib/theme'
import { getSiteSettings } from '@/services/globals'
import { getActiveTheme } from '@/services/theme'

export const dynamic = 'force-dynamic'

/** `/manifest.webmanifest`: lets phones add the shop to the home screen with the brand colours. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [settings, theme] = await Promise.all([getSiteSettings(), getActiveTheme()])
  const name = settings.siteName?.trim() || siteConfig.name

  return {
    name,
    short_name: name.split(/\s+/)[0] ?? name,
    description: settings.tagline?.trim() || siteConfig.description,
    start_url: '/',
    display: 'standalone',
    lang: SEO_LOCALE.replace('_', '-'),
    background_color: theme.colors.background,
    theme_color: themeBrowserColor(theme),
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  }
}

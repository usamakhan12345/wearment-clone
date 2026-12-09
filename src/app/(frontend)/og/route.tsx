import { ImageResponse } from 'next/og'

import { SEO_KEYWORDS } from '@/lib/seo/defaults'
import { getSiteSettings } from '@/services/globals'
import { SHARE_IMAGE_SIZE, siteNameOf } from '@/services/seo'
import { getActiveTheme } from '@/services/theme'

export const dynamic = 'force-dynamic'

/**
 * `/og`: the brand card shown when a link is shared (WhatsApp, Facebook, X) and the fallback for
 * pages with no photo of their own. Drawn in the active theme's colours, so it always matches the
 * shop. Upload a custom image in Site settings > SEO to replace it.
 *
 * A plain route rather than the `opengraph-image` file convention: inside a route group Next adds
 * a hash to that URL, and the page metadata needs a stable address to point at.
 */
export async function GET() {
  const [settings, theme] = await Promise.all([getSiteSettings(), getActiveTheme()])
  // "ZIER COLLECTIONS" becomes a big "ZIER" over a smaller "COLLECTIONS"; each stays on one line.
  const [lead = '', ...rest] = siteNameOf(settings).toUpperCase().split(/\s+/)
  const sub = rest.join(' ')
  const tagline = settings.tagline?.trim() || 'Be rare. Be Zier.'
  const { background, text, primary, textMuted, border } = theme.colors

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background,
        color: text,
        border: `18px solid ${primary}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          fontSize: 190,
          letterSpacing: 40,
          // Letter-spacing also trails the last letter; pad the other side so the word is centred.
          paddingLeft: 40,
          fontWeight: 700,
          color: primary,
        }}
      >
        {lead}
      </div>
      {sub ? (
        <div
          style={{
            display: 'flex',
            fontSize: 54,
            letterSpacing: 26,
            paddingLeft: 26,
            marginTop: 8,
            color: primary,
          }}
        >
          {sub}
        </div>
      ) : null}
      <div
        style={{
          display: 'flex',
          width: 160,
          height: 3,
          background: border,
          margin: '40px 0 32px',
        }}
      />
      <div style={{ display: 'flex', fontSize: 40, color: text }}>{tagline}</div>
      <div style={{ display: 'flex', fontSize: 28, color: textMuted, marginTop: 28 }}>
        {SEO_KEYWORDS.slice(4, 8).join('  ·  ')}
      </div>
    </div>,
    {
      ...SHARE_IMAGE_SIZE,
      // The card follows the active theme, so it must not be cached "forever".
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
      },
    },
  )
}

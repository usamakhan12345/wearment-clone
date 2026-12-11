/**
 * Renders the share image (Open Graph, 1200x630) in the colours of the live storefront theme.
 * Reads the active theme, the logo and two product photos from the database in `.env`, and writes
 * one PNG to the project root. Nothing is written to the database.
 *
 *   node --env-file=.env scripts/brand/og-image.ts
 *   OUT=some/other.png node --env-file=.env scripts/brand/og-image.ts
 *
 * To use it: upload the PNG in the admin panel (Site settings > SEO > Default share image). Until
 * then the site draws a simpler card itself at `/og`. Switch the active theme in Site settings and
 * re-run to get the matching image.
 *
 * Same look as the launch banner (`launch-banner.ts`): the theme's `inverse` colour as the
 * background, metallic gold from its `accent`, the ZR mark from the Site settings logo and arch-framed
 * product photos. Text comes from the fonts in `brand-assets/fonts` (all SIL OFL). The file is kept
 * small (palette PNG) because WhatsApp skips link previews whose image is much over 300 KB. The PNG
 * is git-ignored on purpose (images are never committed, see CLAUDE.md).
 *
 * Runs on Node's native TypeScript support, so keep it to erasable syntax (no enums/namespaces).
 */
import fs from 'node:fs/promises'
import path from 'node:path'

import sharp from 'sharp'

import {
  FONT_SANS,
  FONT_SCRIPT,
  FONT_SERIF,
  archPhoto,
  gradientDefs,
  loadFromDatabase,
  metallic,
  mix,
  sparkle,
  sprig,
  textMask,
  tint,
  type Gold,
  type Layer,
} from './shared.ts'

const W = 1200
const H = 630
const OUT = process.env.OUT ?? path.resolve('zier-og-image.png')

/** Centre of the text column; the photos fill the right-hand side. */
const COLUMN_X = 372

// Copy. Change here to reword.
const COPY = {
  mark: 'ZIER',
  sub: 'COLLECTION',
  script: 'Be Rare. Be Zier.',
  line: 'PREMIUM LADIES SUITS',
  line2: 'LAWN  ·  LINEN  ·  CO-ORD SETS',
}

/** Product photos, matched by the start of the stored file name (first photo of each product). */
const PHOTO_PICKS = ['burgundy-rose-premium', 'beige-bloom-3pcs-set']

async function main() {
  const { theme, logo, photos } = await loadFromDatabase(PHOTO_PICKS)
  const gold: Gold = {
    light: mix(theme.accent, '#ffffff', 0.55),
    mid: theme.accent,
    deep: mix(theme.accent, '#000000', 0.34),
  }
  const soft = mix(theme.accent, '#ffffff', 0.35)
  const ink = theme.inverseText
  const centre = mix(theme.inverse, theme.primary, 0.36)
  const edge = mix(theme.inverse, '#000000', 0.72)

  // ---- background, double frame, foliage ----------------------------------------------
  const background =
    Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${gradientDefs('gl', gold, false)}
      <radialGradient id="bg" cx="32%" cy="40%" r="85%">
        <stop offset="0" stop-color="${centre}"/>
        <stop offset="0.5" stop-color="${theme.inverse}"/>
        <stop offset="1" stop-color="${edge}"/>
      </radialGradient>
      <radialGradient id="halo" cx="32%" cy="30%" r="40%">
        <stop offset="0" stop-color="${theme.accent}" stop-opacity="0.18"/>
        <stop offset="1" stop-color="${theme.accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <rect width="${W}" height="${H}" fill="url(#halo)"/>
    <rect x="18" y="18" width="${W - 36}" height="${H - 36}" fill="none" stroke="url(#gl)" stroke-width="1.4" stroke-opacity="0.6"/>
    <rect x="28" y="28" width="${W - 56}" height="${H - 56}" fill="none" stroke="url(#gl)" stroke-width="0.7" stroke-opacity="0.3"/>
    ${sprig(70, 596, 120, 14, 5, 1)}
    ${sparkle(676, 572, 13)}
  </svg>`)

  const layers: Layer[] = []

  // ---- two photos in arch frames on the right -----------------------------------------------
  layers.push(
    ...(await archPhoto(photos[0]!, { x: 726, y: 76, w: 218, h: 346 }, gold, theme.inverse)),
    ...(await archPhoto(photos[1]!, { x: 924, y: 190, w: 218, h: 346 }, gold, theme.inverse)),
  )

  // ---- monogram: the real logo, cropped to the ZR mark and recoloured gold -----------------------
  // Two steps: sharp trims before it extracts, which would shift the crop.
  const logoTop = await sharp(logo)
    .extract({ left: 0, top: 0, width: 1024, height: 730 })
    .png()
    .toBuffer()
  const logoMark = await sharp(logoTop).trim().png().toBuffer()
  const markH = 86
  const markSized = await sharp(logoMark).resize({ height: markH }).png().toBuffer()
  const markMeta = await sharp(markSized).metadata()
  const markW = markMeta.width ?? 0
  const markGold = await sharp(
    Buffer.from(
      `<svg width="${markW}" height="${markH}"><defs>${gradientDefs('m', gold)}</defs><rect width="100%" height="100%" fill="url(#m)"/></svg>`,
    ),
  )
    .composite([{ input: markSized, blend: 'dest-in' }])
    .png()
    .toBuffer()

  // ---- text blocks (measured first so the whole column can be centred vertically) --------------
  const zier = await textMask({
    text: COPY.mark,
    fontfile: FONT_SERIF,
    font: 'Playfair Display 200',
    tracking: 8,
    width: 380,
  })
  const zierGold = await metallic(zier, gold)
  const sub = await textMask({
    text: COPY.sub,
    fontfile: FONT_SANS,
    font: 'Jost 90',
    tracking: 18,
    width: 200,
  })
  const script = await textMask({
    text: COPY.script,
    fontfile: FONT_SCRIPT,
    font: 'Great Vibes 200',
    width: 330,
  })
  const scriptGold = await metallic(script, gold)
  const line = await textMask({
    text: COPY.line,
    fontfile: FONT_SANS,
    font: 'Jost 90',
    tracking: 8,
    width: 300,
  })
  const line2 = await textMask({
    text: COPY.line2,
    fontfile: FONT_SANS,
    font: 'Jost 90',
    tracking: 5,
    width: 318,
  })

  const gaps = { afterMark: 24, afterZier: 28, afterSub: 22, afterScript: 36, afterLine: 14 }
  const total =
    markH +
    gaps.afterMark +
    zier.h +
    gaps.afterZier +
    sub.h +
    gaps.afterSub +
    script.h +
    gaps.afterScript +
    line.h +
    gaps.afterLine +
    line2.h

  const at = (buf: Buffer, w: number, top: number): Layer => ({
    input: buf,
    left: Math.round(COLUMN_X - w / 2),
    top: Math.round(top),
  })

  let y = Math.round((H - total) / 2)
  layers.push(at(markGold, markW, y))
  y += markH + gaps.afterMark

  layers.push(at(zierGold.buf, zierGold.w, y - zierGold.pad))
  y += zier.h + gaps.afterZier

  const subTop = y
  layers.push(at(await tint(sub, soft), sub.w, subTop))
  y += sub.h + gaps.afterSub

  const scriptTop = y
  layers.push(at(scriptGold.buf, scriptGold.w, scriptTop - scriptGold.pad))
  y += script.h + gaps.afterScript

  const lineTop = y
  layers.push(at(await tint(line, ink, 0.92), line.w, lineTop))
  y += line.h + gaps.afterLine

  layers.push(at(await tint(line2, soft, 0.85), line2.w, y))

  // ---- hairlines and flourish: one vector overlay ------------------------------------------------
  const subMid = subTop + sub.h / 2
  const dividerY = scriptTop + script.h + gaps.afterScript / 2 - 2
  const overlay = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>${gradientDefs('gl', gold, false)}</defs>
    <line x1="${COLUMN_X - 250}" y1="${subMid}" x2="${COLUMN_X - sub.w / 2 - 18}" y2="${subMid}" stroke="${gold.mid}" stroke-width="1.2"/>
    <line x1="${COLUMN_X + sub.w / 2 + 18}" y1="${subMid}" x2="${COLUMN_X + 250}" y2="${subMid}" stroke="${gold.mid}" stroke-width="1.2"/>
    <path d="M${COLUMN_X - 110},${dividerY + 6} Q ${COLUMN_X},${dividerY - 6} ${COLUMN_X + 110},${dividerY + 6}" fill="none" stroke="url(#gl)" stroke-width="1.4" stroke-opacity="0.85"/>
  </svg>`)

  const png = await sharp(background)
    .composite([...layers, { input: overlay, left: 0, top: 0 }])
    // A palette PNG keeps the file well under WhatsApp's ~300 KB preview limit; the dithering hides
    // banding in the soft gradients.
    .png({ palette: true, quality: 80, colours: 96, effort: 10, dither: 0.6, compressionLevel: 9 })
    .toBuffer()

  await fs.writeFile(OUT, png)
  console.log(
    `wrote ${path.relative(process.cwd(), OUT)} (${W}x${H}, ${Math.round(png.length / 1024)} KB)`,
  )
  console.log(`theme: primary ${theme.primary}, accent ${theme.accent}, inverse ${theme.inverse}`)
}

await main()

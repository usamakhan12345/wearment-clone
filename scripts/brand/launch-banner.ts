/**
 * Renders the "Launching Soon" banner (1920x1080) in the colours of the live storefront theme.
 * Reads the active theme, the logo and a few product photos from the database in `.env`, and
 * writes one PNG to the project root. Nothing is written to the database.
 *
 *   node --env-file=.env scripts/brand/launch-banner.ts
 *   OUT=some/other.png node --env-file=.env scripts/brand/launch-banner.ts
 *
 * Colours: the dark background is the theme's `inverse`, glows and the arch frames use `primary`,
 * and every metallic element is a gradient built from the theme's `accent`. Switch the active theme
 * in Site settings and re-run to get the matching banner.
 *
 * Text is drawn with Pango (through sharp) from the fonts in `brand-assets/fonts` (all SIL OFL):
 * Playfair Display (the site's heading font), Great Vibes (script) and Jost (small labels).
 * The PNG is git-ignored on purpose (images are never committed, see CLAUDE.md).
 *
 * Runs on Node's native TypeScript support, so keep it to erasable syntax (no enums/namespaces).
 */
import fs from 'node:fs/promises'
import path from 'node:path'

import { GridFSBucket, MongoClient } from 'mongodb'
import sharp from 'sharp'

const W = 1920
const H = 1080
const OUT = process.env.OUT ?? path.resolve('zier-launching-soon-banner.png')
const FONTS = path.resolve('brand-assets/fonts')
const FONT_SERIF = path.join(FONTS, 'PlayfairDisplay.ttf')
const FONT_SERIF_ITALIC = path.join(FONTS, 'PlayfairDisplay-Italic.ttf')
const FONT_SCRIPT = path.join(FONTS, 'GreatVibes-Regular.ttf')
const FONT_SANS = path.join(FONTS, 'Jost.ttf')

// Copy follows the reference banner. Change here to reword.
const COPY = {
  mark: 'ZIER',
  sub: 'COLLECTION',
  tagline: 'Be Rare. Be Zier.',
  script: 'Launching Soon',
  line: 'PREMIUM CASUAL LADIES SUITS',
  corner: ['WEAR', 'THE', 'ELEGANCE'],
  features: [
    ['MODERN', 'DESIGNS'],
    ['PREMIUM', 'FABRICS'],
    ['EVERYDAY', 'ELEGANCE'],
  ],
}

/** Product photos, matched by the start of the stored file name (first photo of each product). */
const PHOTO_PICKS = ['burgundy-rose-premium', 'beige-bloom-3pcs-set', 'maroon-rose-premium']

type Theme = { primary: string; accent: string; inverse: string; inverseText: string }
type Layer = { input: Buffer; left: number; top: number }

// ---------------------------------------------------------------------------------------------
// colour helpers

const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
const toRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}
const toHex = ([r, g, b]: number[]) =>
  '#' + [r, g, b].map((n) => clamp(n).toString(16).padStart(2, '0')).join('')
/** `amount` of `b` mixed into `a` (0 = a, 1 = b). */
function mix(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = toRgb(a)
  const [br, bg, bb] = toRgb(b)
  return toHex([ar + (br - ar) * amount, ag + (bg - ag) * amount, ab + (bb - ab) * amount])
}

// ---------------------------------------------------------------------------------------------
// data

async function loadFromDatabase(): Promise<{ theme: Theme; logo: Buffer; photos: Buffer[] }> {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is not set (run with --env-file=.env)')

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 })
  await client.connect()

  try {
    const db = client.db()
    const bucket = new GridFSBucket(db, { bucketName: 'media_files' })
    const download = async (filename: string) => {
      const chunks: Buffer[] = []
      for await (const chunk of bucket.openDownloadStreamByName(filename)) {
        chunks.push(chunk as Buffer)
      }
      return Buffer.concat(chunks)
    }

    const settings = await db.collection('globals').findOne({ globalType: 'site-settings' })
    const theme = settings?.activeTheme
      ? await db.collection('themes').findOne({ _id: settings.activeTheme })
      : null
    const colors = theme?.colors ?? {}

    const logoDoc = settings?.logo
      ? await db.collection('media').findOne({ _id: settings.logo })
      : null
    if (!logoDoc?.filename) throw new Error('No logo is set in Site settings')

    const photos: Buffer[] = []
    for (const prefix of PHOTO_PICKS) {
      const doc = await db.collection('media').findOne({
        filename: { $regex: `^${prefix}(?!.*-view-)`, $options: 'i' },
        mimeType: /^image\//,
      })
      if (!doc?.filename) throw new Error(`No product photo found starting with "${prefix}"`)
      photos.push(await download(doc.filename))
    }

    return {
      theme: {
        primary: colors.primary ?? '#7b1e3a',
        accent: colors.accent ?? '#d4a85f',
        inverse: colors.inverse ?? '#3a0f1c',
        inverseText: colors.inverseText ?? '#f8ece6',
      },
      logo: await download(logoDoc.filename),
      photos,
    }
  } finally {
    await client.close()
  }
}

// ---------------------------------------------------------------------------------------------
// drawing helpers

type Gold = { light: string; mid: string; deep: string }

const gradientDefs = (id: string, gold: Gold, vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">
     <stop offset="0" stop-color="${gold.light}"/>
     <stop offset="0.42" stop-color="${gold.mid}"/>
     <stop offset="0.7" stop-color="${gold.deep}"/>
     <stop offset="1" stop-color="${gold.mid}"/>
   </linearGradient>`

type TextOptions = {
  text: string
  fontfile: string
  /** Pango font description, e.g. "Playfair Display 120". */
  font: string
  /** Letter spacing in CSS pixels at the rendered size (Pango converts it to its own units). */
  tracking?: number
  /** Rendered width in the banner, in pixels. Height follows. */
  width: number
}

/** White text on transparent, trimmed tight and scaled to `width`. */
async function textMask(o: TextOptions): Promise<{ buf: Buffer; w: number; h: number }> {
  const spacing = Math.round((o.tracking ?? 0) * 1024)
  const markup = `<span foreground="#ffffff" letter_spacing="${spacing}">${o.text}</span>`
  const raw = await sharp({
    text: { text: markup, font: o.font, fontfile: o.fontfile, rgba: true, dpi: 288 },
  })
    .png()
    .toBuffer()
  const trimmed = await sharp(raw).trim().png().toBuffer()
  const buf = await sharp(trimmed).resize({ width: o.width }).png().toBuffer()
  const meta = await sharp(buf).metadata()

  return { buf, w: meta.width ?? o.width, h: meta.height ?? 0 }
}

/** Fills a text mask with a flat colour. */
async function tint(mask: { buf: Buffer; w: number; h: number }, color: string, opacity = 1) {
  const fill = Buffer.from(
    `<svg width="${mask.w}" height="${mask.h}"><rect width="100%" height="100%" fill="${color}" fill-opacity="${opacity}"/></svg>`,
  )
  return sharp(fill)
    .composite([{ input: mask.buf, blend: 'dest-in' }])
    .png()
    .toBuffer()
}

/** Fills a mask with the metallic gold gradient and adds a soft drop shadow. */
async function metallic(
  mask: { buf: Buffer; w: number; h: number },
  gold: Gold,
  shadow = true,
): Promise<{ buf: Buffer; w: number; h: number; pad: number }> {
  const pad = shadow ? 24 : 0
  const fill = Buffer.from(
    `<svg width="${mask.w}" height="${mask.h}"><defs>${gradientDefs('g', gold)}</defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  )
  const gold_ = await sharp(fill)
    .composite([{ input: mask.buf, blend: 'dest-in' }])
    .png()
    .toBuffer()

  if (!shadow) return { buf: gold_, w: mask.w, h: mask.h, pad }

  const dark = await tint(mask, '#000000', 0.55)
  const shade = await sharp({
    create: {
      width: mask.w + pad * 2,
      height: mask.h + pad * 2,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: dark, left: pad + 3, top: pad + 6 }])
    .blur(5)
    .png()
    .toBuffer()
  const buf = await sharp(shade)
    .composite([{ input: gold_, left: pad, top: pad }])
    .png()
    .toBuffer()

  return { buf, w: mask.w + pad * 2, h: mask.h + pad * 2, pad }
}

const centred = (buf: Buffer, w: number, top: number): Layer => ({
  input: buf,
  left: Math.round(W / 2 - w / 2),
  top: Math.round(top),
})

const archPath = (x: number, y: number, w: number, h: number) =>
  `M${x},${y + h} L${x},${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${y + w / 2} L${x + w},${y + h} Z`

/** A framed arch-shaped photo with a gold outline and a soft shadow. */
async function archPhoto(
  photo: Buffer,
  box: { x: number; y: number; w: number; h: number },
  gold: Gold,
  tintColor: string,
): Promise<Layer[]> {
  const { x, y, w, h } = box
  const m = 40 // room around the arch for the shadow and frame
  const maskSvg = Buffer.from(
    `<svg width="${w}" height="${h}"><path d="${archPath(0, 0, w, h)}" fill="#fff"/></svg>`,
  )
  const graded = await sharp(photo)
    .resize(w, h, { fit: 'cover', position: 'centre' })
    .modulate({ brightness: 0.9, saturation: 1.05 })
    .composite([
      {
        // Warms the bright satin towards the theme and darkens the foot so the frame sits in the scene.
        input: Buffer.from(
          `<svg width="${w}" height="${h}"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
             <stop offset="0.55" stop-color="${tintColor}" stop-opacity="0"/>
             <stop offset="1" stop-color="${tintColor}" stop-opacity="0.62"/></linearGradient></defs>
             <rect width="100%" height="100%" fill="url(#f)"/>
             <rect width="100%" height="100%" fill="${tintColor}" fill-opacity="0.16"/></svg>`,
        ),
      },
    ])
    .composite([{ input: maskSvg, blend: 'dest-in' }])
    .png()
    .toBuffer()

  const frame = Buffer.from(
    `<svg width="${w + m * 2}" height="${h + m * 2}" xmlns="http://www.w3.org/2000/svg">
       <defs>${gradientDefs('fr', gold)}
         <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
       </defs>
       <path d="${archPath(m + 8, m + 14, w, h)}" fill="#000" fill-opacity="0.55" filter="url(#sh)"/>
       <path d="${archPath(m - 9, m - 9, w + 18, h + 18)}" fill="none" stroke="url(#fr)" stroke-width="2.5"/>
       <path d="${archPath(m - 17, m - 17, w + 34, h + 34)}" fill="none" stroke="url(#fr)" stroke-width="1" stroke-opacity="0.55"/>
     </svg>`,
  )

  return [
    { input: frame, left: x - m, top: y - m },
    { input: graded, left: x, top: y },
  ]
}

/** A sprig of leaves along a curved stem, in gold line-art. */
function sprig(
  x: number,
  y: number,
  length: number,
  angle: number,
  leaves: number,
  flip = 1,
): string {
  const stem = `M0,0 Q ${length * 0.22 * flip},${-length * 0.5} ${length * 0.1 * flip},${-length}`
  const leaf = (t: number, side: number) => {
    const px = length * 0.1 * flip * t * t + length * 0.22 * flip * 2 * t * (1 - t)
    const py = -length * t * 0.98
    const size = 26 + (1 - t) * 22
    const rot = side * 52 * flip - (flip > 0 ? 6 : -6)
    return `<g transform="translate(${px.toFixed(1)},${py.toFixed(1)}) rotate(${rot})">
      <path d="M0,0 Q ${size * 0.42},${-size * 0.5} 0,${-size} Q ${-size * 0.42},${-size * 0.5} 0,0Z" fill="url(#gl)" fill-opacity="0.16" stroke="url(#gl)" stroke-width="1.4"/>
      <path d="M0,0 L0,${-size * 0.85}" stroke="url(#gl)" stroke-width="0.9" stroke-opacity="0.8"/></g>`
  }
  const items = Array.from({ length: leaves }, (_, i) => {
    const t = 0.18 + (i / Math.max(leaves - 1, 1)) * 0.74
    return leaf(t, i % 2 === 0 ? 1 : -1)
  }).join('')
  const tip = `<g transform="translate(${(length * 0.1 * flip).toFixed(1)},${-length}) rotate(${-4 * flip})">
      <path d="M0,0 Q 9,-14 0,-30 Q -9,-14 0,0Z" fill="url(#gl)" fill-opacity="0.2" stroke="url(#gl)" stroke-width="1.4"/></g>`
  return `<g transform="translate(${x},${y}) rotate(${angle})" opacity="0.9">
    <path d="${stem}" fill="none" stroke="url(#gl)" stroke-width="1.8"/>${items}${tip}</g>`
}

const sparkle = (cx: number, cy: number, r: number) =>
  `<path d="M${cx},${cy - r} Q ${cx + r * 0.12},${cy - r * 0.12} ${cx + r},${cy} Q ${cx + r * 0.12},${cy + r * 0.12} ${cx},${cy + r} Q ${cx - r * 0.12},${cy + r * 0.12} ${cx - r},${cy} Q ${cx - r * 0.12},${cy - r * 0.12} ${cx},${cy - r}Z" fill="url(#gl)"/>`

// Line icons drawn in a 44x44 box.
const ICONS = {
  // A dress form on its stand: neck pole, shoulders, waist, then pole and base.
  dress: `<path d="M22 2v6M16 8h12M13 12c-2 8 1 13 4 18l-2 5h14l-2-5c3-5 6-10 4-18M17 30h10M22 35v8M16 43h12" />`,
  gem: `<path d="M9 15 15 6h14l6 9-13 24Z M9 15h26 M15 6l7 9 7-9 M22 15v24" />`,
  leaf: `<path d="M7 38C7 18 21 7 39 7c0 19-11 31-32 31Z M7 38 27 18" />`,
}

// ---------------------------------------------------------------------------------------------

async function main() {
  const { theme, logo, photos } = await loadFromDatabase()
  const gold: Gold = {
    light: mix(theme.accent, '#ffffff', 0.55),
    mid: theme.accent,
    deep: mix(theme.accent, '#000000', 0.34),
  }
  const soft = mix(theme.accent, '#ffffff', 0.35)
  const ink = theme.inverseText
  const centre = mix(theme.inverse, theme.primary, 0.36)
  const edge = mix(theme.inverse, '#000000', 0.72)

  // ---- background, light beam, grain, frame, foliage -------------------------------------
  const background =
    Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${gradientDefs('gl', gold, false)}
      <radialGradient id="bg" cx="50%" cy="38%" r="78%">
        <stop offset="0" stop-color="${centre}"/>
        <stop offset="0.5" stop-color="${theme.inverse}"/>
        <stop offset="1" stop-color="${edge}"/>
      </radialGradient>
      <radialGradient id="halo" cx="50%" cy="24%" r="36%">
        <stop offset="0" stop-color="${theme.accent}" stop-opacity="0.20"/>
        <stop offset="1" stop-color="${theme.accent}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.10"/>
        <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="34"/></filter>
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 0.93  0 0 0 0 0.88  0.7 0 0 0 -0.28"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <rect width="${W}" height="${H}" fill="url(#halo)"/>
    <polygon points="760,-20 1130,-20 1560,${H + 20} 880,${H + 20}" fill="url(#beam)" filter="url(#soft)"/>
    <rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.5"/>
    <rect x="26" y="26" width="${W - 52}" height="${H - 52}" fill="none" stroke="url(#gl)" stroke-width="1.6" stroke-opacity="0.55"/>
    <rect x="38" y="38" width="${W - 76}" height="${H - 76}" fill="none" stroke="url(#gl)" stroke-width="0.8" stroke-opacity="0.28"/>
    ${sprig(300, 150, 112, 26, 4, 1)}
    ${sprig(90, 1000, 210, 14, 7, 1)}
    ${sprig(1830, 1010, 200, -18, 6, -1)}
    ${sparkle(W / 2, 62, 20)}
  </svg>`)

  const layers: Layer[] = []

  // ---- photos in arch frames --------------------------------------------------------------
  const tintColor = theme.inverse
  layers.push(
    ...(await archPhoto(photos[0]!, { x: 74, y: 150, w: 380, h: 600 }, gold, tintColor)),
    ...(await archPhoto(photos[1]!, { x: 296, y: 520, w: 286, h: 440 }, gold, tintColor)),
    ...(await archPhoto(photos[2]!, { x: 1450, y: 300, w: 370, h: 590 }, gold, tintColor)),
  )

  // ---- monogram: the real logo, cropped to the ZR mark and recoloured gold -----------------
  // Two steps: sharp trims before it extracts, which would shift the crop.
  const logoTop = await sharp(logo)
    .extract({ left: 0, top: 0, width: 1024, height: 730 })
    .png()
    .toBuffer()
  const logoMark = await sharp(logoTop).trim().png().toBuffer()
  const logoH = 150
  const markSized = await sharp(logoMark).resize({ height: logoH }).png().toBuffer()
  const markMeta = await sharp(markSized).metadata()
  const markGold = await (async () => {
    const w = markMeta.width ?? 0
    const fill = Buffer.from(
      `<svg width="${w}" height="${logoH}"><defs>${gradientDefs('m', gold)}</defs><rect width="100%" height="100%" fill="url(#m)"/></svg>`,
    )
    return sharp(fill)
      .composite([{ input: markSized, blend: 'dest-in' }])
      .png()
      .toBuffer()
  })()
  layers.push(centred(markGold, markMeta.width ?? 0, 92))

  // ---- ZIER ---------------------------------------------------------------------------------
  const zier = await textMask({
    text: COPY.mark,
    fontfile: FONT_SERIF,
    font: 'Playfair Display 200',
    tracking: 10,
    width: 600,
  })
  const zierGold = await metallic(zier, gold)
  const zierTop = 262
  layers.push(centred(zierGold.buf, zierGold.w, zierTop - zierGold.pad))

  // ---- COLLECTION, flanked by hairlines ---------------------------------------------------
  const sub = await textMask({
    text: COPY.sub,
    fontfile: FONT_SANS,
    font: 'Jost 90',
    tracking: 22,
    width: 330,
  })
  const subTop = zierTop + zier.h + 44
  layers.push(centred(await tint(sub, soft), sub.w, subTop))

  // ---- tagline + flourish -------------------------------------------------------------------
  const tagline = await textMask({
    text: COPY.tagline,
    fontfile: FONT_SERIF_ITALIC,
    font: 'Playfair Display Italic 120',
    tracking: 2,
    width: 330,
  })
  const tagTop = subTop + sub.h + 34
  layers.push(centred(await tint(tagline, theme.accent), tagline.w, tagTop))

  // ---- Launching Soon (script) ---------------------------------------------------------------
  const script = await textMask({
    text: COPY.script,
    fontfile: FONT_SCRIPT,
    font: 'Great Vibes 200',
    width: 560,
  })
  const scriptGold = await metallic(script, gold)
  const scriptTop = tagTop + tagline.h + 46
  layers.push(centred(scriptGold.buf, scriptGold.w, scriptTop - scriptGold.pad))

  // ---- tagline for the range ------------------------------------------------------------------
  const line = await textMask({
    text: COPY.line,
    fontfile: FONT_SANS,
    font: 'Jost 90',
    tracking: 9,
    width: 480,
  })
  const lineTop = scriptTop + script.h + 52
  layers.push(centred(await tint(line, ink, 0.92), line.w, lineTop))

  // ---- three promises with icons ------------------------------------------------------------
  const featureTop = lineTop + line.h + 46
  const colW = 250
  const featureSvg: string[] = []
  const icons = [ICONS.dress, ICONS.gem, ICONS.leaf]
  for (let i = 0; i < 3; i++) {
    const cx = W / 2 + (i - 1) * colW
    featureSvg.push(
      `<g transform="translate(${cx - 29},${featureTop}) scale(1.32)" fill="none" stroke="url(#gl)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</g>`,
    )
    if (i > 0) {
      featureSvg.push(
        `<line x1="${cx - colW / 2}" y1="${featureTop + 6}" x2="${cx - colW / 2}" y2="${featureTop + 124}" stroke="${gold.mid}" stroke-width="1.2" stroke-opacity="0.7"/>`,
      )
    }
    const [a, b] = COPY.features[i]!
    for (const [j, label] of [a, b].entries()) {
      const t = await textMask({
        text: label!,
        fontfile: FONT_SANS,
        font: 'Jost 90',
        tracking: 5,
        width: Math.round(label!.length * 15.5),
      })
      layers.push({
        input: await tint(t, soft),
        left: Math.round(cx - t.w / 2),
        top: Math.round(featureTop + 70 + j * 26),
      })
    }
  }

  // ---- "WEAR THE ELEGANCE" top right ---------------------------------------------------------
  for (const [i, word] of COPY.corner.entries()) {
    const t = await textMask({
      text: word,
      fontfile: FONT_SERIF,
      font: 'Playfair Display 90',
      tracking: 7,
      width: Math.round(word.length * 22),
    })
    layers.push({ input: await tint(t, ink, 0.9), left: 1640, top: 96 + i * 36 })
  }
  featureSvg.push(
    `<line x1="1612" y1="92" x2="1612" y2="206" stroke="${gold.mid}" stroke-width="1.6"/>`,
    `<line x1="1640" y1="226" x2="1690" y2="226" stroke="${gold.mid}" stroke-width="1.6"/>`,
  )

  // ---- hairlines, flourish, heart: one vector overlay --------------------------------------------
  const heartX = Math.round(W / 2 + script.w / 2 + 14)
  const heartY = Math.round(scriptTop + 6)
  const overlay = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>${gradientDefs('gl', gold, false)}</defs>
    <line x1="${W / 2 - 330}" y1="${subTop + sub.h / 2}" x2="${W / 2 - sub.w / 2 - 26}" y2="${subTop + sub.h / 2}" stroke="${gold.mid}" stroke-width="1.3"/>
    <line x1="${W / 2 + sub.w / 2 + 26}" y1="${subTop + sub.h / 2}" x2="${W / 2 + 330}" y2="${subTop + sub.h / 2}" stroke="${gold.mid}" stroke-width="1.3"/>
    <path d="M${W / 2 - 120},${tagTop + tagline.h + 16} Q ${W / 2},${tagTop + tagline.h + 2} ${W / 2 + 120},${tagTop + tagline.h + 16}" fill="none" stroke="url(#gl)" stroke-width="1.5"/>
    <path d="M${W / 2 - 250},${scriptTop + script.h + 10} Q ${W / 2 + 60},${scriptTop + script.h - 16} ${W / 2 + 300},${scriptTop + script.h + 6}" fill="none" stroke="url(#gl)" stroke-width="1.4" stroke-opacity="0.85"/>
    <g transform="translate(${heartX},${heartY})" fill="none" stroke="url(#gl)" stroke-width="2.2" stroke-linejoin="round">
      <path d="M26,46 C-6,22 8,-2 26,12 C44,-2 58,22 26,46Z"/></g>
    <line x1="${W / 2 - 250}" y1="${lineTop + line.h / 2}" x2="${W / 2 - line.w / 2 - 24}" y2="${lineTop + line.h / 2}" stroke="${gold.mid}" stroke-width="1.2" stroke-opacity="0.8"/>
    <line x1="${W / 2 + line.w / 2 + 24}" y1="${lineTop + line.h / 2}" x2="${W / 2 + 250}" y2="${lineTop + line.h / 2}" stroke="${gold.mid}" stroke-width="1.2" stroke-opacity="0.8"/>
    ${featureSvg.join('\n')}
  </svg>`)

  const png = await sharp(background)
    .composite([...layers, { input: overlay, left: 0, top: 0 }])
    .png({ compressionLevel: 9 })
    .toBuffer()

  await fs.writeFile(OUT, png)
  console.log(
    `wrote ${path.relative(process.cwd(), OUT)} (${W}x${H}, ${Math.round(png.length / 1024)} KB)`,
  )
  console.log(`theme: primary ${theme.primary}, accent ${theme.accent}, inverse ${theme.inverse}`)
}

await main()

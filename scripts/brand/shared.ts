/**
 * Drawing helpers shared by the brand image scripts (`launch-banner.ts`, `og-image.ts`): colour
 * mixing, text rendered with Pango through sharp, metallic gold fills, arch-framed photos, foliage
 * line-art, and the database read for the theme, logo and product photos. Read-only: nothing here
 * writes to the database.
 *
 * Runs on Node's native TypeScript support, so keep it to erasable syntax (no enums/namespaces).
 */
import path from 'node:path'

import { GridFSBucket, MongoClient } from 'mongodb'
import sharp from 'sharp'

const FONTS = path.resolve('brand-assets/fonts')
export const FONT_SERIF = path.join(FONTS, 'PlayfairDisplay.ttf')
export const FONT_SERIF_ITALIC = path.join(FONTS, 'PlayfairDisplay-Italic.ttf')
export const FONT_SCRIPT = path.join(FONTS, 'GreatVibes-Regular.ttf')
export const FONT_SANS = path.join(FONTS, 'Jost.ttf')

export type Theme = { primary: string; accent: string; inverse: string; inverseText: string }
export type Layer = { input: Buffer; left: number; top: number }

// ---------------------------------------------------------------------------------------------
// colour helpers

export const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))
export const toRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}
export const toHex = ([r, g, b]: number[]) =>
  '#' + [r, g, b].map((n) => clamp(n).toString(16).padStart(2, '0')).join('')
/** `amount` of `b` mixed into `a` (0 = a, 1 = b). */
export function mix(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = toRgb(a)
  const [br, bg, bb] = toRgb(b)
  return toHex([ar + (br - ar) * amount, ag + (bg - ag) * amount, ab + (bb - ab) * amount])
}

// ---------------------------------------------------------------------------------------------
// data

/** Active theme colours, the logo and one product photo per name prefix, read from the database in `.env`. */
export async function loadFromDatabase(
  photoPrefixes: string[],
): Promise<{ theme: Theme; logo: Buffer; photos: Buffer[] }> {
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
    for (const prefix of photoPrefixes) {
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

export type Gold = { light: string; mid: string; deep: string }

export const gradientDefs = (id: string, gold: Gold, vertical = true) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">
     <stop offset="0" stop-color="${gold.light}"/>
     <stop offset="0.42" stop-color="${gold.mid}"/>
     <stop offset="0.7" stop-color="${gold.deep}"/>
     <stop offset="1" stop-color="${gold.mid}"/>
   </linearGradient>`

export type TextOptions = {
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
export async function textMask(o: TextOptions): Promise<{ buf: Buffer; w: number; h: number }> {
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
export async function tint(
  mask: { buf: Buffer; w: number; h: number },
  color: string,
  opacity = 1,
) {
  const fill = Buffer.from(
    `<svg width="${mask.w}" height="${mask.h}"><rect width="100%" height="100%" fill="${color}" fill-opacity="${opacity}"/></svg>`,
  )
  return sharp(fill)
    .composite([{ input: mask.buf, blend: 'dest-in' }])
    .png()
    .toBuffer()
}

/** Fills a mask with the metallic gold gradient and adds a soft drop shadow. */
export async function metallic(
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

export const archPath = (x: number, y: number, w: number, h: number) =>
  `M${x},${y + h} L${x},${y + w / 2} A${w / 2},${w / 2} 0 0 1 ${x + w},${y + w / 2} L${x + w},${y + h} Z`

/** A framed arch-shaped photo with a gold outline and a soft shadow. */
export async function archPhoto(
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
export function sprig(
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

export const sparkle = (cx: number, cy: number, r: number) =>
  `<path d="M${cx},${cy - r} Q ${cx + r * 0.12},${cy - r * 0.12} ${cx + r},${cy} Q ${cx + r * 0.12},${cy + r * 0.12} ${cx},${cy + r} Q ${cx - r * 0.12},${cy + r * 0.12} ${cx - r},${cy} Q ${cx - r * 0.12},${cy - r * 0.12} ${cx},${cy - r}Z" fill="url(#gl)"/>`

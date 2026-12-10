import sharp from 'sharp'

/**
 * The Z mark of `app/icon.svg`, kept here as a string so the icon routes can draw it at any size
 * without reading a file at run time (and without committing any raster image: every PNG is drawn
 * from this vector on request and then cached).
 */
const MARK =
  '<rect width="64" height="64" rx="14" fill="#0b0b0b"/><path d="M18 19h28v5.2L25.6 40H46v5H18v-5.2L38.4 24H18z" fill="#c8a24b"/>'

export const ICON_SIZES = [16, 32, 48, 96, 180, 192, 512] as const

export type IconSize = (typeof ICON_SIZES)[number]

export function isIconSize(value: number): value is IconSize {
  return (ICON_SIZES as readonly number[]).includes(value)
}

/** The brand mark as a square PNG of `size` pixels. */
export async function renderIconPng(size: IconSize): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">${MARK}</svg>`

  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer()
}

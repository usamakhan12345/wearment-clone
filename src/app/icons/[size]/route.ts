import { ICON_SIZES, isIconSize, renderIconPng } from '@/lib/brand/icon'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return ICON_SIZES.map((size) => ({ size: String(size) }))
}

/** `/icons/192`, `/icons/512`, ...: the brand mark as a PNG (app icons, apple-touch-icon, search results). */
export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size)

  if (!isIconSize(size)) return new Response('Not found', { status: 404 })

  const png = await renderIconPng(size)

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}

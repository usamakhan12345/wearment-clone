import { renderIconPng } from '@/lib/brand/icon'
import { buildIco } from '@/lib/brand/ico'

export const dynamic = 'force-static'

/** `/favicon.ico`: crawlers and older browsers still ask for it. 16, 32 and 48 px; 48 is the size Google prefers. */
export async function GET() {
  const sizes = [16, 32, 48] as const
  const images = await Promise.all(
    sizes.map(async (size) => ({ size, png: new Uint8Array(await renderIconPng(size)) })),
  )

  return new Response(buildIco(images), {
    headers: {
      'Content-Type': 'image/x-icon',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}

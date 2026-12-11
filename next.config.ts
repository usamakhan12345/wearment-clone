import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  // The framework name is not something visitors or crawlers need to be told.
  poweredByHeader: false,
  images: {
    // Photos are served as stored, straight from /api/media/file/<name>, not through Vercel's
    // `/_next/image` optimiser. That optimiser has a monthly quota on the free plan; once it was
    // used up every request answered `402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED` and the whole
    // storefront (hero, logo, product photos) showed broken images to visitors and to Google.
    // Nothing is lost by skipping it: uploads are already converted to WebP and capped at 2000px,
    // grids use the 640px `card` rendition (see collections/Media.ts), and the media route sends
    // `immutable` cache headers so Vercel's CDN and browsers keep every file.
    unoptimized: true,
  },
  sassOptions: {
    // Lets any .scss file do `@use 'abstracts' as *;` regardless of its depth.
    loadPaths: [path.join(dirname, 'src/styles')],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
  turbopack: {
    root: dirname,
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })

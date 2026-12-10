import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  // The framework name is not something visitors or crawlers need to be told.
  poweredByHeader: false,
  images: {
    // Payload serves uploaded media through its REST API.
    localPatterns: [{ pathname: '/api/media/file/**' }],
    // AVIF is the smallest format browsers can show, WebP the fallback; smaller photos help LCP.
    formats: ['image/avif', 'image/webp'],
    // Uploaded photos get a new file name when replaced, so optimised copies can be kept for a month.
    minimumCacheTTL: 60 * 60 * 24 * 31,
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

import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Categories } from './collections/Categories'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Products } from './collections/Products'
import { Subscribers } from './collections/Subscribers'
import { Themes } from './collections/Themes'
import { Users } from './collections/Users'
import { parseEnv } from './config/env'
import { Footer } from './globals/Footer'
import { Header } from './globals/Header'
import { ProductPageSettings } from './globals/ProductPageSettings'
import { SiteSettings } from './globals/SiteSettings'
import { gridfsAdapter } from './storage/gridfs'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const env = parseEnv(process.env)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Pages, Products, Categories, Media, Subscribers, Themes],
  globals: [SiteSettings, Header, Footer, ProductPageSettings],
  editor: lexicalEditor(),
  secret: env.payloadSecret,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: env.databaseUrl,
  }),
  plugins: [
    // Store uploaded files in MongoDB (GridFS) instead of on disk, so they exist on serverless
    // hosts like Vercel. URLs stay /api/media/file/<filename>.
    cloudStoragePlugin({ collections: { media: { adapter: gridfsAdapter } } }),
  ],
  sharp,
})

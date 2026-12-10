/**
 * Replaces stale product addresses (`/products/sunset-rose-3pcs-set-copy` for a product called
 * "Olive Mist 3PCS SET") with clean ones built from the title (`/products/olive-mist-3pcs-set`).
 * The old address is stored in the product's `legacyHandles`, and the product page redirects it
 * (301) to the new one, so existing links, bookmarks and anything Google already knows keep working.
 *
 *   npm run seo:handles                # dry run: prints every change, writes nothing
 *   APPLY=1 npm run seo:handles        # renames the products in the database configured in .env
 *   ALL=1 npm run seo:handles          # also plan products whose hand-written handle differs from the title
 *
 * Take a backup first (`npm run rebrand:backup` exports the products) and, after applying, run
 * `npm run seo:audit` and re-submit the sitemap in Google Search Console. Cart links saved in
 * visitors' browsers still work through the redirect.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config'
import { proposeHandles, type HandleInput } from '../../src/lib/seo/handles'

const APPLY = process.env.APPLY === '1'
const ALL = process.env.ALL === '1'

async function main() {
  const payload = await getPayload({ config })

  const products: Array<HandleInput & { createdAt: string }> = []
  for (let page = 1; ; page++) {
    const batch = await payload.find({
      collection: 'products',
      depth: 0,
      limit: 200,
      page,
      sort: 'createdAt',
      select: { title: true, handle: true, legacyHandles: true, createdAt: true },
      overrideAccess: true,
    })

    for (const doc of batch.docs) {
      products.push({
        id: String(doc.id),
        title: doc.title,
        handle: doc.handle,
        legacyHandles: doc.legacyHandles ?? [],
        createdAt: doc.createdAt,
      })
    }

    if (!batch.hasNextPage) break
  }

  const changes = proposeHandles(products, { onlyCopies: !ALL })
  const unchanged = products.length - changes.length

  console.log(
    `${products.length} products, ${changes.length} to rename, ${unchanged} left as they are.\n`,
  )
  for (const change of changes) {
    console.log(`/products/${change.from}\n  -> /products/${change.to}    (${change.title})`)
  }

  if (!APPLY) {
    console.log('\nNothing written. Re-run with APPLY=1 to rename these products.')

    return
  }

  const byId = new Map(products.map((product) => [product.id, product]))
  let done = 0

  for (const change of changes) {
    const current = byId.get(change.id)

    await payload.update({
      collection: 'products',
      id: change.id,
      data: { handle: change.to, legacyHandles: [...(current?.legacyHandles ?? []), change.from] },
      depth: 0,
      overrideAccess: true,
    })
    done++
  }

  console.log(`\nRenamed ${done} products.`)
}

try {
  await main()
  process.exit(0)
} catch (error) {
  console.error(error)
  process.exit(1)
}

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { CollectionLinks } from '@/components/catalog/CollectionLinks/CollectionLinks'
import { CatalogControls } from '@/components/catalog/CatalogControls/CatalogControls'
import { EmptyState } from '@/components/catalog/EmptyState/EmptyState'
import { Pagination } from '@/components/catalog/Pagination/Pagination'
import { ProductGrid } from '@/components/catalog/ProductGrid/ProductGrid'
import { JsonLd } from '@/components/catalog/JsonLd/JsonLd'
import { Container } from '@/components/ui/Container/Container'
import { PageHeader } from '@/components/ui/PageHeader/PageHeader'
import {
  buildCatalogHref,
  hasActiveFilters,
  isListingVariant,
  PAGE_SIZE,
  parseCatalogSearchParams,
  type RawSearchParams,
} from '@/lib/catalog/query'
import { ALL_PRODUCTS_DESCRIPTION, ALL_PRODUCTS_TITLE } from '@/lib/seo/defaults'
import { collectionMeta } from '@/lib/seo/meta'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, jsonLdGraph } from '@/lib/seo/schema'
import { cleanText } from '@/lib/seo/text'
import { getCollectionByHandle, getCollectionLinks } from '@/services/categories'
import { getSiteSettings } from '@/services/globals'
import { getCollectionProducts } from '@/services/products'
import { defaultShareImage, siteNameOf } from '@/services/seo'
import { getSiteOrigin } from '@/services/site-origin'

import styles from './page.module.scss'

type PageProps = {
  params: Promise<{ handle: string }>
  searchParams: Promise<RawSearchParams>
}

/** Number of leading cards whose images are preloaded: the first desktop row. */
const PRIORITY_COUNT = 4

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { handle } = await params
  const [collection, settings, origin, rawQuery] = await Promise.all([
    getCollectionByHandle(handle),
    getSiteSettings(),
    getSiteOrigin(),
    searchParams,
  ])

  if (!collection) {
    return { title: 'Collection not found', robots: { index: false, follow: false } }
  }

  const query = parseCatalogSearchParams(rawQuery)
  const siteName = siteNameOf(settings)
  const { title, description } = collectionMeta({
    isAll: collection.id === null,
    title: collection.title,
    description: collection.description,
    seo: collection.seo,
    siteName,
    page: query.page,
  })

  return buildPageMetadata({
    title,
    description,
    // Each page of a listing is its own address. Filtered and re-sorted copies point at themselves
    // and stay out of search results (noindex), but their links are still followed.
    path: buildCatalogHref(`/collections/${collection.handle}`, query),
    siteName,
    image: collection.image
      ? {
          url: new URL(collection.image.url, origin).toString(),
          width: collection.image.width,
          height: collection.image.height,
          alt: collection.image.alt || collection.title,
        }
      : defaultShareImage(origin, settings),
    noIndex: isListingVariant(query) || collection.seo?.noIndex === true,
  })
}

export default async function CollectionPage({ params, searchParams }: PageProps) {
  const { handle } = await params
  const collection = await getCollectionByHandle(handle)

  if (!collection) notFound()

  const query = parseCatalogSearchParams(await searchParams)
  const result = await getCollectionProducts({ collectionId: collection.id, ...query })

  // A page number past the end (stale link, hand-edited URL) is a 404, not an empty listing.
  if (query.page > Math.max(result.totalPages, 1)) notFound()

  const basePath = `/collections/${collection.handle}`
  const filtersActive = hasActiveFilters(query)

  // The virtual "all" collection has no title or text of its own in the CMS.
  const isAll = collection.id === null
  const heading = isAll ? ALL_PRODUCTS_TITLE : collection.title
  const intro = isAll ? ALL_PRODUCTS_DESCRIPTION : collection.description
  const [origin, collectionLinks] = await Promise.all([getSiteOrigin(), getCollectionLinks()])
  const pagePath = buildCatalogHref(basePath, { page: query.page })

  const schema = jsonLdGraph(
    buildBreadcrumbJsonLd(
      origin,
      [{ name: 'Home', path: '/' }, { name: cleanText(heading) }],
      pagePath,
    ),
    isListingVariant(query) || result.products.length === 0
      ? null
      : buildCollectionPageJsonLd({
          origin,
          name: cleanText(heading),
          description: cleanText(intro ?? ''),
          path: pagePath,
          hasBreadcrumb: true,
          startPosition: (query.page - 1) * PAGE_SIZE + 1,
          items: result.products.map((product) => ({
            name: cleanText(product.title),
            path: `/products/${encodeURIComponent(product.handle)}`,
            image: product.image?.url,
          })),
        }),
  )

  return (
    <main>
      <JsonLd data={schema} />
      <PageHeader
        eyebrow={isAll ? undefined : 'Collection'}
        title={heading}
        description={intro}
        breadcrumb={[{ label: 'Home', href: '/' }, { label: heading }]}
      />

      <Container className={styles.main}>
        <CatalogControls basePath={basePath} query={query} total={result.totalDocs} />

        {result.products.length > 0 ? (
          <ProductGrid products={result.products} priorityCount={PRIORITY_COUNT} />
        ) : filtersActive ? (
          <EmptyState
            title="No products found"
            action={{
              href: buildCatalogHref(basePath, { sort: query.sort }),
              label: 'Clear filters',
            }}
          >
            Try removing a filter or widening the price range.
          </EmptyState>
        ) : (
          <EmptyState
            title="No products yet"
            action={
              collection.id ? { href: '/collections/all', label: 'Shop all products' } : undefined
            }
          >
            There are no products in this collection right now. Please check back soon.
          </EmptyState>
        )}

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          buildHref={(page) => buildCatalogHref(basePath, { ...query, page })}
        />
      </Container>

      <CollectionLinks collections={collectionLinks} currentHandle={collection.handle} />
    </main>
  )
}

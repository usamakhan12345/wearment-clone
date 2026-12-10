import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'

import { JsonLd } from '@/components/catalog/JsonLd/JsonLd'
import { Testimonials } from '@/components/content/Testimonials/Testimonials'
import {
  ProductGallery,
  type GalleryImage,
} from '@/components/product/ProductGallery/ProductGallery'
import { ProductInfo } from '@/components/product/ProductInfo/ProductInfo'
import { RelatedProducts } from '@/components/product/RelatedProducts/RelatedProducts'
import { Breadcrumb } from '@/components/ui/Breadcrumb/Breadcrumb'
import { Container } from '@/components/ui/Container/Container'
import { buildProductJsonLd } from '@/lib/catalog/json-ld'
import { toAbsoluteUrl } from '@/lib/catalog/origin'
import { RETURN_WINDOW_DAYS, RETURNS_PAGE_PATH, SEO_COUNTRY } from '@/lib/seo/defaults'
import { productMeta } from '@/lib/seo/meta'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { jsonLdGraph, buildBreadcrumbJsonLd, buildWebPageJsonLd } from '@/lib/seo/schema'
import { cleanText, leadParagraph } from '@/lib/seo/text'
import { variantsForSchema } from '@/lib/seo/variants'
import type { Product } from '@/payload-types'
import { getSiteSettings } from '@/services/globals'
import { getProductPageSettings } from '@/services/product-page'
import {
  getCurrentHandleForLegacy,
  getProductByHandle,
  getRelatedProducts,
  toImageData,
} from '@/services/products'
import { defaultShareImage, siteNameOf } from '@/services/seo'
import { getSiteOrigin } from '@/services/site-origin'

import styles from './page.module.scss'

type PageProps = {
  params: Promise<{ handle: string }>
}

/** Photos listed in the structured data; some products have dozens, the first few are what shows. */
const MAX_SCHEMA_IMAGES = 8

/** Title and snippet for a product: editor overrides first, then the description, then the price. */
function getProductMeta(product: Product, siteName: string) {
  return productMeta({
    title: product.title,
    lead: leadParagraph(product.description),
    brand: product.vendor?.trim() || siteName,
    price: product.price,
    available: product.available ?? true,
    seo: product.seo,
  })
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { handle } = await params
  const [product, settings, origin] = await Promise.all([
    getProductByHandle(handle),
    getSiteSettings(),
    getSiteOrigin(),
  ])

  if (!product) return { title: 'Product not found', robots: { index: false, follow: false } }

  const siteName = siteNameOf(settings)
  const { title, description } = getProductMeta(product, siteName)
  const photo = toImageData(product.images?.[0], 'original')

  return buildPageMetadata({
    title,
    description,
    // The stored handle is the one canonical address; `/collections/x/products/y` redirects here.
    path: `/products/${encodeURIComponent(product.handle)}`,
    siteName,
    image: photo
      ? {
          url: toAbsoluteUrl(origin, photo.url),
          width: photo.width,
          height: photo.height,
          alt: photo.alt || product.title,
        }
      : defaultShareImage(origin, settings),
    ogType: 'website',
    noIndex: product.seo?.noIndex === true,
  })
}

export default async function ProductPage({ params }: PageProps) {
  const { handle } = await params
  const product = await getProductByHandle(handle)

  if (!product) {
    // A renamed product keeps working at its old address: send it, permanently, to the new one.
    const current = await getCurrentHandleForLegacy(handle)
    if (current && current !== handle) permanentRedirect(`/products/${encodeURIComponent(current)}`)

    notFound()
  }

  const [settings, siteSettings, related, origin] = await Promise.all([
    getProductPageSettings(),
    getSiteSettings(),
    getRelatedProducts(product),
    getSiteOrigin(),
  ])

  const galleryImages = (product.images ?? []).flatMap((media): GalleryImage[] => {
    const main = toImageData(media, 'original')
    const thumb = toImageData(media, 'card')

    return main && thumb ? [{ main, thumb }] : []
  })

  const siteName = siteNameOf(siteSettings)
  const productPath = `/products/${encodeURIComponent(product.handle)}`
  const firstVariant = product.variants?.[0]
  const firstCategory = product.categories?.[0]

  const categoryRef = firstCategory && typeof firstCategory !== 'string' ? firstCategory : null

  const name = cleanText(product.title)
  const description = getProductMeta(product, siteName).description
  const productUrl = toAbsoluteUrl(origin, productPath)
  const parentCrumb = categoryRef
    ? { name: categoryRef.title, path: `/collections/${categoryRef.handle}` }
    : { name: 'All products', path: '/collections/all' }

  const jsonLd = jsonLdGraph(
    buildWebPageJsonLd({
      origin,
      path: productPath,
      name,
      description,
      imageUrl: galleryImages[0] ? toAbsoluteUrl(origin, galleryImages[0].main.url) : null,
      hasBreadcrumb: true,
      mainEntityId: `${productUrl}#product`,
      modifiedAt: product.updatedAt,
    }),
    buildProductJsonLd({
      name,
      description,
      images: galleryImages
        .slice(0, MAX_SCHEMA_IMAGES)
        .map((image) => toAbsoluteUrl(origin, image.main.url)),
      url: productUrl,
      sku: firstVariant?.sku,
      brand: product.vendor?.trim() || siteName,
      category: categoryRef?.title,
      sellerName: siteName,
      price: product.price ?? firstVariant?.price,
      available: product.available ?? true,
      groupId: product.handle,
      variants: variantsForSchema(product.options, product.variants),
      returnPolicy: {
        days: RETURN_WINDOW_DAYS,
        country: SEO_COUNTRY,
        url: toAbsoluteUrl(origin, RETURNS_PAGE_PATH),
      },
    }),
    buildBreadcrumbJsonLd(
      origin,
      [{ name: 'Home', path: '/' }, parentCrumb, { name }],
      productPath,
    ),
  )

  const viewAllHref =
    firstCategory && typeof firstCategory !== 'string'
      ? `/collections/${firstCategory.handle}`
      : '/collections/all'

  return (
    <main className={styles.page}>
      <JsonLd data={jsonLd} />

      <Container className={styles.crumbs}>
        <Breadcrumb
          items={[
            { label: 'Home', href: '/' },
            { label: parentCrumb.name, href: parentCrumb.path },
            { label: name },
          ]}
        />
      </Container>

      <Container className={styles.top}>
        <ProductGallery images={galleryImages} title={product.title} />
        <ProductInfo
          product={product}
          settings={settings}
          whatsappNumber={siteSettings.whatsapp?.number ?? null}
          productUrl={productUrl}
        />
      </Container>

      <Testimonials
        heading={settings.testimonials?.heading}
        items={settings.testimonials?.items ?? []}
      />

      <RelatedProducts
        heading={settings.relatedHeading}
        products={related}
        viewAllHref={viewAllHref}
      />
    </main>
  )
}

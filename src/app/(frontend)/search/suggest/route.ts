import { NextResponse, type NextRequest } from 'next/server'

import { parseSearchTerm } from '@/lib/catalog/query'
import { searchProducts } from '@/services/products'

/** Suggestions shown in the header's search overlay. */
const MAX_SUGGESTIONS = 6
const MIN_TERM_LENGTH = 2

/** JSON for the search box is not a page: keep it out of search results. */
const NO_INDEX = { 'X-Robots-Tag': 'noindex' }

/**
 * Live search suggestions: `/search/suggest?q=lawn` returns up to six matching products. It uses
 * the same service (and access rules) as the search page, so drafts never leak. The term is
 * validated by the shared parser; nothing from the query string reaches Payload unchecked.
 */
export async function GET(request: NextRequest) {
  const term = parseSearchTerm(request.nextUrl.searchParams.get('q') ?? undefined, 60)

  if (!term || term.length < MIN_TERM_LENGTH) {
    return NextResponse.json({ products: [] }, { headers: NO_INDEX })
  }

  try {
    const { products, totalDocs } = await searchProducts(term)

    return NextResponse.json(
      {
        total: totalDocs,
        products: products.slice(0, MAX_SUGGESTIONS).map((product) => ({
          id: product.id,
          title: product.title,
          handle: product.handle,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          available: product.available,
          image: product.image ? { url: product.image.url, alt: product.image.alt } : null,
        })),
      },
      // Short shared cache: typing the same word twice should not hit the database twice.
      {
        headers: {
          ...NO_INDEX,
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120',
        },
      },
    )
  } catch {
    return NextResponse.json(
      { products: [], error: 'Search is unavailable right now.' },
      { status: 503, headers: NO_INDEX },
    )
  }
}

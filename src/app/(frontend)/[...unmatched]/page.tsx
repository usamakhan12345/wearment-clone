import { notFound } from 'next/navigation'

/**
 * Catches every address no other route handles and shows the site's own 404 page (with header,
 * footer and links to the collections) instead of the framework's bare default. More specific
 * routes (`/admin`, `/api`, `/products/...`, `sitemap.xml`, ...) always win over this one.
 */
export default function UnmatchedPage(): never {
  notFound()
}

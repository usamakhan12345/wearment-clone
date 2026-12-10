/**
 * Clean public addresses for CMS pages whose stored slug is an import artefact
 * (`faqs-page-mar-19-11-21-25`). The CMS keeps the stored slug; the site shows and links the clean
 * one, and the old address redirects (301) to it. Once an editor renames a page in the admin panel
 * its old slug no longer exists and the entry here simply stops matching.
 */
export const PAGE_SLUG_ALIASES: Readonly<Record<string, string>> = {
  'faqs-page-mar-19-11-21-25': 'faqs',
  'about-page-mar-19-10-58-07': 'about-us',
  'legal-page-mar-19-11-09-02': 'privacy-policy',
}

const REVERSE = new Map(
  Object.entries(PAGE_SLUG_ALIASES).map(([stored, pretty]) => [pretty, stored]),
)

/** The slug shown in URLs: the clean alias when there is one, otherwise the stored slug. */
export function publicPageSlug(storedSlug: string): string {
  return PAGE_SLUG_ALIASES[storedSlug] ?? storedSlug
}

/** The slug to look up in the CMS for a requested one (`faqs` -> `faqs-page-mar-19-11-21-25`). */
export function storedPageSlug(requestedSlug: string): string {
  return REVERSE.get(requestedSlug) ?? requestedSlug
}

const PAGE_PATH = /^\/pages\/([^/?#]+)/

/** Rewrites a `/pages/<stored-slug>` path (as authored in the CMS) to its clean address. */
export function publicPagePath(path: string): string {
  const match = PAGE_PATH.exec(path)
  const slug = match?.[1]
  if (!slug) return path

  const pretty = PAGE_SLUG_ALIASES[decodeURIComponent(slug)]

  return pretty ? path.replace(PAGE_PATH, `/pages/${pretty}`) : path
}

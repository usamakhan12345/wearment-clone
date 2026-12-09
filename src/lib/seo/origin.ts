const LOCAL_HOST = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i

/** True for localhost-style origins, which must never be indexed or put in a sitemap. */
export function isLocalOrigin(origin: string): boolean {
  try {
    return LOCAL_HOST.test(new URL(origin).host)
  } catch {
    return true
  }
}

type PickOriginInput = {
  /** `SITE_URL` or the localhost default. */
  siteUrl: string
  /** Whether `SITE_URL` was actually set. */
  configured: boolean
  /** Origin built from the incoming request headers, when available. */
  requestOrigin: string | null
}

/**
 * The origin used for canonical links, the sitemap and structured data. An explicit `SITE_URL`
 * always wins; without one the request's own host is used, so a deployment that forgot the
 * variable still emits correct absolute URLs instead of `http://localhost:3000`.
 */
export function pickSiteOrigin({ siteUrl, configured, requestOrigin }: PickOriginInput): string {
  const origin = configured ? siteUrl : (requestOrigin ?? siteUrl)

  return origin.replace(/\/+$/, '')
}

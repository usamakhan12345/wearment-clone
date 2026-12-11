# ZIER Collections: SEO audit and implementation report

Scope: the whole storefront (Next.js 16 + Payload CMS + MongoDB), audited from the code, the database
(read-only) and a crawl of a production build. Everything below was implemented unless it is listed
under "Needs you". No rankings are promised: Google decides those. The work removes technical
obstacles, makes every page say clearly what it is, and gives search engines consistent evidence that
Zier Collections is a real brand with real products.

**Nothing was written to the database.** No migration was run. The new CMS fields are optional and a
MongoDB-backed Payload needs no migration for them. The only database access was reads (audit, dry run).
The first round of changes is committed and deployed; the follow-up audit of the live site (image
outage, build fix, audit tool) is local until you commit and push it.

Companion document: [`docs/seo-playbook.md`](docs/seo-playbook.md) (go-live checklist, Search Console,
GA4, keyword map, brand/entity work, backlink plan).

## 1. What was inspected

255 indexable URLs, all of them crawled: 1 home page, 8 collection pages (including `all`), 239 product
pages, 7 CMS pages (FAQ, About, Contact, Shipping, Returns, Privacy, Terms). Also checked: `robots.txt`,
`sitemap.xml`, `manifest.webmanifest`, icons, the share image, 404 and redirect behaviour, filtered /
sorted / paginated / search listings, the live site at `ziercollections.vercel.app` (as the "before"
state), every image component, fonts, the CMS content of the text pages, the media library's alt text
and the catalog's titles and descriptions.

## 2. Findings and what was done

### Already good (kept)
Canonical links, Open Graph and Twitter tags on every page, `robots.txt` and sitemap with product photos,
noindex on localhost / search / wishlist / filtered and sorted listings, Organization + WebSite +
Product + BreadcrumbList data, Google verification (file and meta tag), one `<h1>` per page, the `/og`
share card, hero image preloading, `next/image` with `sizes` (the optimiser itself turned out to be
broken on the live site; see the Images row below).

### Fixed or added

| Area | Problem found | Fix | Where |
|------|---------------|-----|-------|
| Favicon / icons | `/favicon.ico` returned 404; only an SVG icon; no Apple touch icon; no PNGs for Google or the web manifest | `/favicon.ico` (16/32/48 px), `/icons/{16,32,48,96,180,192,512}` PNGs, `apple-touch-icon`, manifest icons. Drawn from the existing Z mark on request, so no image file is committed. Branding unchanged | `src/lib/brand/`, `src/app/icons/`, `src/app/favicon.ico/`, `manifest.ts`, layout metadata |
| Language | `<html lang="en">` | `en-PK` (matches `og:locale` en_PK, PKR, Pakistan market) | `(frontend)/layout.tsx` |
| Organization schema | Plain Organization, no TikTok, no slogan | `Organization` + `OnlineStore`, `sameAs` Instagram / Facebook / TikTok, slogan, area served (Pakistan), ContactPoint. The three profiles are built-in defaults that any link saved in Site settings overrides | `lib/seo/schema.ts`, `lib/seo/social.ts`, `services/seo.ts` |
| Footer social | TikTok icon missing (not set in the CMS) | Shows the official TikTok link too | `SiteFooter.tsx` |
| Page schema | No `WebPage` nodes; breadcrumbs not tied to pages | `WebPage` (and `AboutPage`, `ContactPage`) on every page, linked to `#website`, `#organization` and its breadcrumb by `@id`. No duplicate `@id`s | `lib/seo/schema.ts`, page routes |
| Product schema | One `Product` with a single price, ignoring that 238 of 239 products come in sizes with separate stock | `ProductGroup` + `hasVariant` (size, price, in/out of stock per size), `productGroupID`, 7-day `MerchantReturnPolicy` linking the Returns page. No fake SKUs, ratings or shipping data | `lib/catalog/json-ld.ts`, `lib/seo/variants.ts` |
| Breadcrumbs | Product pages had breadcrumb data but no visible breadcrumb | Visible Home / Collection / Product trail that matches the structured data | `components/ui/Breadcrumb/` |
| Product snippets | Many products open with the same generic sentence; some descriptions start with the literal label "Short Description:" | The label is dropped; the product name leads the snippet unless the description already opens with it; sentences end cleanly. 255 of 255 descriptions unique (avg 148 chars, max 160) | `lib/seo/text.ts`, `lib/seo/meta.ts` |
| Image alt text | 33 stored alts contain hashtags or emoji | Cleaned at render (no hashtags/emoji, max 125 characters), falling back to the product or page title. 0 `<img>` without `alt` across 255 pages. Empty alts remain only on purely decorative images (hover photos, gallery thumbnails inside labelled buttons) | `cleanAlt`, `services/products.ts` |
| Clean URLs (pages) | `/pages/faqs-page-mar-19-11-21-25`, `/pages/about-page-mar-19-10-58-07`, `/pages/legal-page-mar-19-11-09-02` | Served at `/pages/faqs`, `/pages/about-us`, `/pages/privacy-policy`; the old address redirects (301); sitemap, canonical and footer links use the clean one. No database change | `lib/seo/page-slugs.ts`, page route, `links.ts` |
| Clean URLs (products) | 236 of 239 product handles end in `-copy` and no longer match the title (`/products/sunset-rose-3pcs-set-copy` is "Olive Mist 3PCS SET") | Tooling built and dry-run tested, **not applied**: see "Needs you" | `scripts/seo/handles.ts`, `lib/seo/handles.ts`, `legacyHandles` field |
| 404 | Unknown URLs showed the framework's bare black 404; the branded page only appeared for missing products and collections | One branded 404 for every unknown URL (real 404 status, `noindex`, header and footer, links to all collections). Admin, API, sitemap and static files are unaffected | `not-found.tsx`, `[...unmatched]/page.tsx` |
| Internal linking | Collection pages did not link to each other | "Explore more collections" block on every collection page; the home page already links every collection; product pages have breadcrumbs and related products | `components/catalog/CollectionLinks/` |
| FAQ | No FAQ on the site's main page | Visible, accessible accordion (native `<details>`, works without JavaScript) on the home page. Answers use only what the store's own Shipping, Returns and FAQ pages say. Editable in Site settings > SEO > Home page FAQ. **No FAQPage markup on purpose**: Google only shows FAQ rich results for well-known government and health sites, so it would add nothing | `components/content/FaqSection/`, `DEFAULT_FAQ` |
| Sitemap | Would list a document an editor marked noindex | Excludes noindex documents; uses clean page slugs | `lib/seo/sitemap.ts` |
| Analytics | No Google Analytics | GA4 loads only for a valid `G-…` ID saved in Site settings > SEO and only on the public live address. Events: `add_to_cart`, `generate_lead` (every WhatsApp link). Vercel Analytics stays | `components/analytics/`, `lib/analytics.ts` |
| Performance (TTFB) | Every page needed 3-7 database round trips; first byte took 0.75-1.8 s on the local build | CMS reads are cached for 60 s and cleared the moment an editor saves (see section 4) | `services/cached.ts`, `hooks/revalidate-cms.ts` |
| **Images (critical, found in the follow-up audit of the live site)** | Every photo on the live site answered `402 Payment Required` (`OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED`): Vercel's image optimiser has a monthly quota on the free plan and it was used up. The hero banner was blank, the logo was a broken icon and no product photo showed, for visitors and for Google. The page markup was fine, so the first audit did not notice | Photos are now served as stored from `/api/media/file/<name>` (already WebP, capped at 2000 px, 640 px `card` rendition for grids, `immutable` cache headers, cached by Vercel's CDN), so no quota can break them again. Verified on a production build: 0 failing image files out of 275 sampled, screenshots show hero, logo and products | `next.config.ts` (`images.unoptimized`) |
| Tooling | No way to re-check SEO after changes | `npm run seo:audit` crawls a running site and checks 20+ rules (below). It now also requests a spread-out sample of the image files (`IMAGE_CHECK_LIMIT`, default 300) and fails on any that is not served as an image, so this kind of outage is caught | `scripts/seo/audit.ts` |
| Build | The two brand image scripts import `./shared.ts`, which `tsc` rejects; the next `next build` (and a Vercel deploy) would have failed once they were committed | `allowImportingTsExtensions` in `tsconfig.json` (safe: the project is `noEmit`) | `tsconfig.json` |

### Decided against
- **hreflang**: one language, one market. Add only if localized pages ever exist.
- **FAQPage, Review and AggregateRating markup**: not allowed or not eligible (no real reviews exist).
- **LocalBusiness / address / map pages**: no public address is on file and none was invented. The
  business is described as an online store serving Pakistan.
- **Targeting kurti, luxury pret, formal wear, bridal**: the catalog has no such products (2 "kurta set"
  titles, no "kurti", "pret" or "formal"). Pages for things the shop does not sell hurt rankings.
- **Shipping markup (`shippingDetails`)**: the CMS states two different shipping charges (Rs 99 and 70/-).
- **Replacing branding, logo or the Z icon**: untouched.

## 3. Before and after

| Measure | Before | After |
|---------|--------|-------|
| `/favicon.ico` | 404 | 200 (16/32/48 px) |
| Icon forms | SVG only | SVG, ICO, PNG 16-512, Apple touch icon, manifest PNGs |
| Social profiles in schema and footer | Instagram, Facebook (TikTok missing) | Instagram, Facebook, TikTok |
| Home structured data | Organization, WebSite | Organization + OnlineStore, WebSite, WebPage |
| Product structured data | `Product`, one offer, 239 pages | `ProductGroup` with per-size price and stock on 238 pages (the 239th has one size: `Product`); return policy |
| JSON-LD node types in the crawl | 4 kinds | 9 kinds: Organization+OnlineStore, WebSite, WebPage x245, AboutPage, ContactPage, BreadcrumbList x254, CollectionPage x8, ProductGroup x238, Product |
| Unique meta descriptions | 255 / 255, some opening with "Short Description:" | 255 / 255, none |
| Unique titles | 253 / 255 | 253 / 255 (2 real duplicates, see "Needs you") |
| Visible breadcrumbs | collection and text pages | + product pages |
| `<img>` without `alt` | 0 | 0; stored alts cleaned of hashtags/emoji |
| 404 for unknown URL | bare framework page | branded page with collection links |
| `html lang` | `en` | `en-PK` |
| First byte, home, warm cache (local) | 1.5-1.8 s | 0.04-0.06 s |
| First byte, product page | 1.04 s | 0.03 s |
| First byte, collection page | 1.05 s | 0.04 s |
| First byte, text page | 0.75 s | 0.02 s |
| Crawl audit (255 pages) | First run: 2 genuine findings (duplicate product titles) plus 2 mistakes in the audit script itself (fixed) | 2 findings, both genuine duplicate product titles |

The speed figures are from this development machine talking to the Atlas database, with the cache warm;
the first request after a deploy, a save in the admin, or 60 seconds of quiet is slower (it fills the
cache). Real numbers on Vercel will differ. Measure them after deploying (PageSpeed Insights, and the
Core Web Vitals report in Search Console after about 28 days).

## 4. How the cache works (and its limits)

Pages are still rendered on every request (so stock, price and content stay current), but the database
reads they depend on are kept for up to 60 seconds. Every save or delete in the admin panel on products,
collections, pages, media, themes and the site-wide settings clears the cache at once, so edits appear
immediately. Only results that exist are stored for URLs a visitor can type (a product handle, a page
number), so made-up addresses cannot fill the cache. Searches and filtered or sorted listings are not
cached.

Limits to know: (1) the invalidation on save was written and type-checked but not exercised against the
real admin panel in this session, so confirm it once after deploying: change a product price and reload;
if it does not update immediately it will still update within 60 seconds. (2) Changes made by scripts
(`npm run import:wearnments`, `rebrand:apply`, `seo:apply`) show after at most 60 seconds. (3) The Vercel
data cache is assumed to behave like the local one; check on the first deploy.

## 5. Verification run

| Check | Result |
|-------|--------|
| `npm run build` (production, Next 16 / Turbopack) | Passes, no warnings |
| `npm run typecheck` | Passes |
| `npm run lint` | 0 errors (5 old warnings in `scripts/rebrand`) |
| `npm run lint:styles` | Passes |
| `npm test` | 263 tests pass (27 new: alt cleaning, snippets, social links, page slugs, variants, schema nodes, sitemap, FAQ, ICO, handle planning, product groups) |
| `npm run seo:audit` on the production build | 255 pages crawled; robots + sitemap valid (255 URLs, 652 images); every page has title, description, canonical equal to its sitemap URL, `index`, one `<h1>`, og:title / og:image / twitter:card, valid JSON-LD with no duplicate `@id`; no broken internal links; 404 / redirects / noindex rules behave |
| Accidental noindex | None on any sitemap URL; search, sorted and filtered listings are `noindex, follow`; page 2 of a listing is indexable with a self canonical |
| Browser check (Chrome, desktop and phone width) | FAQ opens and closes, breadcrumb and 404 render in the brand theme, no console errors other than the Vercel Analytics script, which only exists on Vercel |
| Mobile | Product page, FAQ and 404 checked at 390 px |

What `seo:audit` checks: status, title and description presence and length, canonical equals sitemap URL,
robots meta, `lang`, exactly one `<h1>`, Open Graph and Twitter tags, JSON-LD validity and duplicate ids,
Product data on product pages, breadcrumb data, `<img>` without `alt`, thin pages, duplicate titles and
descriptions across the site, every internal link, icons, manifest, share image, 404 behaviour,
redirects, and noindex on search and sorted listings. Re-run it after any change:
`BASE_URL=... SITE_URL=... npm run seo:audit`.

Not run, because they need the live domain or accounts: Google's Rich Results Test, PageSpeed Insights
and Search Console. Paste a product URL into the Rich Results Test once the real domain is live.

## 6. Files

**New**: `SEO-REPORT.md`, `docs/seo-playbook.md`, `scripts/seo/audit.ts`, `scripts/seo/handles.ts`,
`src/lib/seo/{social,page-slugs,variants,handles}.ts`, `src/lib/brand/{icon,ico}.ts`,
`src/lib/analytics.ts`, `src/hooks/revalidate-cms.ts`, `src/services/cached.ts`,
`src/components/{analytics,content/FaqSection,catalog/CollectionLinks,ui/Breadcrumb}/`,
`src/app/{icons/[size],favicon.ico}/route.ts`, `src/app/(frontend)/[...unmatched]/page.tsx`.

**Changed**: `CLAUDE.md`, `README.md`, `next.config.ts`, `package.json` (scripts `seo:audit`,
`seo:handles`, `seo:handles:apply`), `src/payload-types.ts` (regenerated), the layout, home, product,
collection, text-page and 404 routes, `manifest.ts`, `SiteFooter.tsx`, `ProductPurchase.tsx`,
`lib/seo/{defaults,meta,schema,sitemap,text,seo.test}.ts`, `lib/catalog/json-ld.ts` and its test,
`links.ts`, all services (`globals`, `pages`, `categories`, `products`, `product-page`, `seo`), and the
CMS configs (`SiteSettings`, `Header`, `Footer`, `ProductPageSettings`, `Products`, `Categories`,
`Pages`, `Media`, `Themes`: cache hooks, plus the new fields below).

**New CMS fields (all optional)**: Site settings > SEO > "Home page FAQ", Site settings > SEO > "Google
Analytics 4 measurement ID", and a read-only `legacyHandles` list on products.

**Images**: none created or committed. Icons are drawn on request from the vector mark.

## 7. Needs you

### A. Decisions and approvals (nothing below was done)
1. **Clean product URLs (biggest URL fix).** `npm run seo:handles` shows the plan for 236 products
   (dry run, writes nothing). Old addresses keep working through permanent redirects.
   `npm run seo:handles:apply` performs it. **Run `npm run rebrand:backup` first, review the list, and
   give the go-ahead.** After applying: `npm run seo:audit`, then re-submit the sitemap in Search Console.
2. **Two pairs of products share a title**: "Midnight Black Co-Ord Set" (`crimson-loop-co-ord-set-copy`,
   `royal-purple-co-ord-set-copy`) and "Sky Blossom – Premium Summer Lawn 3PC Suit"
   (`mustard-grace-3pcs-set-copy-1`, `rose-blush-premium-summer-lawn-3pc-suit-copy`). Rename one of each
   pair in the admin (the colour is usually the difference).
3. **Contact details disagree and some are the old brand's**: the Contact page shows
   `customercare@wearments.com`, a Karachi mall address and the number (+92) 324-4490917, the FAQ page
   shows `support@wearments.com`, and the WhatsApp number in Site settings is +92 371 2482450. The
   Returns page still contains the placeholders `[customer email]` and `[customer support number]`.
   Decide the real email, phone and (if public) address and correct those pages, then fill Site settings >
   Business details. This matters for trust and for the Organization data.
4. **Shipping and delivery times are inconsistent**: Rs. 99 on the Shipping page and in the product
   banner, "70/-" elsewhere in the CMS; "3-5 days" on the FAQ page, "2-5 / 3-7 days" on the Shipping page.
   Pick one set of facts and update the pages.
5. **Original content**: the About, policy and many product texts were copied from the original
   Wearments store (copy authorised by you). Search engines rank original text; the About page also
   tells a founder story and a 2022 founding date that came from that store. Rewrite the About page and
   the descriptions of your top products in your own words, and only state facts that are true for Zier.
6. **TikTok link**: the short link you gave opens a post of the profile `@zier.collection3`, so the
   profile `https://www.tiktok.com/@zier.collection3` is used. Confirm it is the right account.
7. **Weak product titles** such as "DUPATTAS" produce weak pages and URLs; give them descriptive names.
8. **Thin collection**: Dupatta has 2 products. Add products or merge it.
9. **Titles over 60 characters** (57 product pages) may be cut in results. Shorten long product names
   when convenient.
10. **Logo file name** is `Gemini_Generated_Image_...webp`; re-upload the logo with a descriptive name
    (for example `zier-collections-logo.webp`) when you next touch it. Nothing breaks if you do not.
11. **Stale announcement bar.** Every page opens with "11.11 SALE IS LIVE! RS 300 OFF ON NIGHT WEAR",
    a sale that ended on 11 November. Visitors see an expired offer and it is the first text Google
    reads on each page. Change or remove it in the admin under Globals > Header > Announcement > Messages.
12. **Upload the share image.** `zier-og-image.png` (project root, 1200x630) is not used until it is
    uploaded in Site settings > SEO > Default share image; until then links shared on WhatsApp and
    Facebook show the generated `/og` card.

### B. Outside the code (details in `docs/seo-playbook.md`)
Domain and `SITE_URL`; one address (`www` or not) with a 301 from the other; DNS TXT record for Search
Console (`google-site-verification=WPxm3VtjoFhIaAO5dhepeNwD6tR_wPvUrNqMlVqoAn8`); submit the sitemap;
Google Analytics 4 ID; Google Business Profile; Merchant Center for free product listings; real
reviews; backlinks and brand mentions; a Facebook username so the profile address is clean.

### C. Housekeeping
- `.env.example` contains a real-looking Atlas user and cluster address from earlier work. Replace them
  with placeholders and **rotate that database password**.
- The product, Instagram and logo photos already pushed to GitHub in earlier commits are still in the
  repository history (about 237 MB). A history rewrite plus force push was offered earlier and not done.
- 15 lower-case `wearments` mentions (emails, domain) remain in CMS pages until the real ones are known.

## 8. Roadmap

### Critical (before or at launch)
0. Commit, push and deploy the image fix, then open the live site and check the hero, logo and product
   photos (`npm run seo:audit` against the live address must report `0 failing` image files).
1. Real domain with HTTPS, `SITE_URL` set on Vercel, one canonical host, redeploy.
2. Verify in Google Search Console (DNS TXT), submit `/sitemap.xml`, request indexing of the home page
   and collections.
3. Fix the contact details and the `[customer email]` placeholders (A3), and the shipping facts (A4).
4. Approve and run the product URL clean-up (A1), then re-submit the sitemap.
5. Confirm the cache refresh after an admin save on the first deploy (section 4).

### High (first month)
1. Rewrite the About page and the descriptions of the best-selling products in original words (A5).
2. Google Business Profile, Merchant Center, Google Analytics 4 ID, mark `generate_lead` as a key event.
3. Fix the duplicate and weak product titles (A2, A7).
4. Check Search Console weekly: indexing, queries for "zier" and "ladies suits", mobile usability.
5. Start earning links: Instagram and TikTok bios, Facebook username, fashion creators, local press.
6. Add real customer reviews on product pages, then (only then) rating markup.

### Medium (months 2-3)
1. Shorter, descriptive product titles; useful guides (lawn vs linen, size guide, styling) as CMS pages
   linked from collections.
2. Rename the "Winter Collection" collection to include "Khaddar Suits" in its title if that matches how
   customers search; grow or merge the Dupatta collection.
3. Add collections only for products you really sell (kurta sets, formal wear, ...).
4. Review Core Web Vitals field data; if first-byte time is still high on Vercel, move the home and
   collection pages to incremental static rendering (the cache and hooks in this change are the first
   step), and check the image sizes of the largest product photos.
5. Consider real LocalBusiness data only if you open a public shop address.

### Ongoing
Monthly `npm run seo:audit` on the live site; weekly Search Console; add and share new products
regularly; refresh seasonal collection text; after any re-import run `npm run rebrand:apply` then the
audit; keep the keyword map in the playbook up to date with what Search Console shows.

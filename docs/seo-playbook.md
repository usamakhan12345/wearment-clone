# ZIER Collections: SEO playbook

What the owner has to do outside the code, and the keyword and off-page plan. The code side is
described in `SEO-REPORT.md` and in the "SEO" section of `CLAUDE.md`. Nothing here promises a ranking:
Google decides that. What it does is remove every technical obstacle and give search engines and
shoppers clear, honest signals that Zier Collections is a real brand with real products.

## 1. Go-live checklist (do these first)

| # | Action | Where | Why |
|---|--------|-------|-----|
| 1 | Buy and connect a real domain (e.g. `ziercollections.com` or `.pk`) | Domain registrar + Vercel > Settings > Domains | `*.vercel.app` addresses rank poorly for brand searches and cannot use DNS verification. A short `.com`/`.pk` is a brand asset. |
| 2 | Set `SITE_URL=https://www.<your-domain>` | Vercel > Settings > Environment Variables (Production), then redeploy | Canonical links, sitemap, robots and structured data all use it. Without it they use whatever host the request came from. |
| 3 | Choose one address (`www` or not) and redirect the other to it with a 301 | Vercel > Domains | Two live addresses = duplicate content. |
| 4 | Confirm HTTPS works and `http://` redirects to `https://` | Vercel does this automatically | Ranking signal and trust. |
| 5 | Verify the site in Google Search Console (see section 2) | search.google.com/search-console | You cannot see indexing, queries or errors without it. |
| 6 | Submit `https://www.<your-domain>/sitemap.xml` | Search Console > Sitemaps | Fastest way to get all ~250 pages discovered. |
| 7 | Set up Google Analytics 4 (see section 3) | analytics.google.com, then Site settings > SEO | Measures what brings customers. |
| 8 | Create a Google Business Profile | business.google.com | Strongest local/brand signal; shows the shop in Google Maps and the brand panel. Needs a real, verifiable address or a service-area business. Do not invent an address. |

## 2. Google Search Console

Two verification methods are already built in. Use whichever the dashboard offers:

- **HTML file**: `public/google6ade4aa7dd31b541.html`, served at `/google6ade4aa7dd31b541.html`. Keep it
  after verifying; removing it un-verifies the site.
- **HTML tag**: the code is stored in Site settings > SEO > Google Search Console verification code and
  rendered in `<head>` by the layout.
- **DNS TXT** (the best choice for a real domain, because it verifies every address of the domain at
  once): add the record at the domain's DNS host. The value Google gave is
  `google-site-verification=WPxm3VtjoFhIaAO5dhepeNwD6tR_wPvUrNqMlVqoAn8`. This is not code and cannot
  be done on a `*.vercel.app` address (use a URL-prefix property there).

After verifying:

1. **Sitemaps** > add `sitemap.xml`. Expect "Success" and about 250 discovered URLs.
2. **URL Inspection** > paste the home page > "Request indexing". Repeat for each collection page.
3. **Settings > Users and permissions**: add the people who need access.
4. Check **Pages** (indexing) weekly for the first month. Expected and fine: `/search`, filtered and
   sorted listing URLs and `/wishlist` show as "Excluded by noindex" / "Blocked by robots.txt".
5. Check **Performance** weekly: queries, clicks, impressions, average position. The queries to watch:
   `zier`, `zier collections`, `zier clothing`, `ladies suits`, `lawn suits`, `linen suits`.
6. **Core Web Vitals** and **Experience** fill in after about 28 days of real traffic.
7. Optional: **Bing Webmaster Tools** (bing.com/webmasters) > import from Search Console, then paste the
   Bing code into Site settings > SEO > Bing Webmaster verification code.

## 3. Google Analytics 4

1. analytics.google.com > Admin > Create property (time zone Pakistan, currency PKR) > Web data stream
   for the live address.
2. Copy the measurement ID (`G-XXXXXXXXXX`).
3. Paste it in **Site settings > SEO > Google Analytics 4 measurement ID**. No redeploy is needed. The
   script loads only on the public site (never on localhost or previews) and only for a valid ID.
4. Events already sent: `page_view` (automatic), `add_to_cart` (product page) and `generate_lead`
   (every WhatsApp link: chat button, "Buy now on WhatsApp", the cart's order button).
5. In GA4 > Admin > Events, mark `generate_lead` as a **key event**. Orders happen in WhatsApp, so this is
   the closest thing to a conversion the site can measure.
6. In GA4 > Admin > Product links, link **Search Console** so queries and landing pages appear together.
7. If you advertise to people in the EU/UK, add a consent banner first. Pakistan does not require one.

Vercel Web Analytics (already on) shows visitors and pages without cookies; GA4 adds sources and
events. They do not conflict.

## 4. Keyword research (from the actual catalog)

Search-volume numbers are deliberately not quoted: no tool here can measure them. Get them from
Search Console (real queries, free) and Google Keyword Planner (ads.google.com > Tools).

The catalog today: 239 products. Collections and product counts: Night wear 70, Solid 53, Casual wear 51,
Western wear 45, Winter Collection (khaddar) 40, Linen 27, Dupatta 2. Product names use "3PC Suit",
"3PCS Set", "2PC Co-Ord Set", "Premium Summer Lawn", "Premium Summer Linen".

| Intent | Keyword family | Page that should rank | Status |
|--------|----------------|-----------------------|--------|
| Brand | zier, zier collections, zier collection, zier clothing, zier pakistan | Home | Covered: title, H1, schema (Organization, alternate names), social profiles, footer. |
| Category | ladies suits, ladies suits online, ladies 3 piece suits, lawn suits for women, linen suits for women | `/collections/all`, `/collections/linen` | Covered in titles, descriptions, headings and the home text. |
| Category | co-ord sets for women, matching sets | `/collections/solid`, `/collections/all` | Covered. |
| Category | night wear for women, pajama sets for women | `/collections/night-wear` | Covered. |
| Category | western wear for women Pakistan | `/collections/western-wear` | Covered. |
| Category | winter suits for women, khaddar suits | `/collections/khaddar` ("Winter Collection") | Covered. Consider renaming the collection title to "Winter Collection - Khaddar Suits" in the admin. |
| Category | casual wear for women, casual ladies suits | `/collections/casual-wear` | Covered. |
| Category | dupatta, lawn dupatta | `/collections/dupatta` | Only 2 products: thin. Add products or merge into another collection. |
| Purchase intent | buy ladies suits online Pakistan, order ladies suits on WhatsApp, cash on delivery ladies suits | Home, `/collections/all`, FAQ | Covered in copy and FAQ (COD and WhatsApp ordering are real). |
| Product | "<design name> 3 piece suit", "premium summer lawn 3 piece suit" | Product pages | Titles are the design names; descriptions now start with the name. |

**Almost no catalog support.** "Kurta set" appears in only 2 product titles and "kurti", "pret" and "formal"
in none (counts from the product titles: 3PC 41, 2PC 48, co-ord 53, lawn 33, linen 74, night 58, winter or
khaddar 27, "long shirt with palazzo" 6, premium 69). Kurtis, luxury pret, formal wear, bridal and similar
terms are therefore not targeted on purpose: the catalog has no such products, and a page or heading for something the shop does not sell is thin and misleading,
which Google penalises and shoppers punish. If you add those products, add a collection for each and the
site will pick it up (sitemap, links, schema and breadcrumbs are all automatic). "Premium" and
"ready-to-wear" are already in the product titles and the About page, so they can be used in copy.

**Writing rules.** One main topic per page, the keyword used naturally once or twice in the title,
first paragraph and a heading; synonyms elsewhere. Never repeat a phrase to rank, never hide text.

## 5. Brand and entity SEO

Search engines decide "Zier" means this shop by finding the same name, logo and links in many places.

- **Same name everywhere**: "Zier Collections" (short form "Zier"). Use the same logo (the ZR/Z mark) and
  the same one-line description on every profile.
- **Link the profiles both ways**: the footer already links Instagram, Facebook and TikTok, and the
  structured data lists them as `sameAs`. Put the website address in each profile's bio.
  - Instagram: https://www.instagram.com/ziercollection/
  - Facebook: https://www.facebook.com/profile.php?id=61597336770538
  - TikTok: https://www.tiktok.com/@zier.collection3 (profile of the link you supplied)
- **Claim a Facebook username** (Page settings > Page info) so the address is `facebook.com/ziercollection`
  instead of `profile.php?id=...`. Then update the link in Site settings > Social.
- **Consistent contact details**: today the WhatsApp number, the Contact page and the FAQ page disagree
  (see "Owner decisions" in `SEO-REPORT.md`). Search engines and customers both notice.
- **Be careful with the name**: "Zier" is also a surname and a name used by other businesses. Always say
  "Zier Collections" in titles and bios so searches for "zier collections" and "zier clothing" land here.

## 6. Off-page and backlink strategy (white-hat only)

Links from other real websites are the biggest ranking factor the code cannot supply. Rules: no bought
links, no link exchanges at scale, no comment spam, no private blog networks, no fake reviews. They get
sites penalised.

1. **Profiles you control** (nofollow mostly, but they build the entity): Instagram, Facebook, TikTok,
   Pinterest (pin product photos with links), YouTube channel, Google Business Profile, LinkedIn page.
2. **Pakistani business directories** with a real listing: Google Maps, Yellow Pages Pakistan, Bing
   Places, Apple Business Connect.
3. **Fashion creators and micro-influencers** in Pakistan: send a piece for an honest review and ask them
   to link the site in their bio and post. Disclose paid partnerships.
4. **PR and press**: a launch story to Pakistani fashion and lifestyle outlets (Instagram-first brands
   often get covered by local fashion blogs). Give them a one-paragraph brand story and high-quality photos.
5. **Content worth linking to** (needs real expertise, not filler): a lawn vs linen fabric guide, a size
   guide with real measurements, "how to style a co-ord set", Eid/summer/winter look books. Publish as CMS
   pages and link them from the relevant collections.
6. **Customer content**: ask real customers for photos and honest reviews, then show them. Only add review
   markup (`aggregateRating`) once the reviews are real and visible on the page.
7. **Local relationships**: tailors, fabric suppliers, wedding planners, university societies and
   marketplaces can link to a partner brand.

Measure in Search Console > Links. A handful of relevant links beats hundreds of weak ones.

## 7. Ongoing routine

- **Weekly**: Search Console (errors, new queries); add new products with descriptive titles, real
  descriptions and clear photos; share them on the profiles.
- **Monthly**: `npm run seo:audit` against the live site (see below); fix anything it reports; check
  Core Web Vitals; look at which queries bring visitors and improve those pages.
- **Quarterly**: refresh collection descriptions, remove dead products (or leave them as sold out with a
  link to alternatives), review competitors' titles for the same queries.
- After any re-import of the original store: `npm run rebrand:apply`, then `npm run seo:audit`.

Run the audit against the live site:

```bash
BASE_URL=https://www.<your-domain> SITE_URL=https://www.<your-domain> npm run seo:audit
```

The audit also requests a sample of the product photos. If it reports `image does not load (402 …)`,
the hosting plan's image quota is the cause: the site is configured to serve photos directly
(`images.unoptimized` in `next.config.ts`) precisely so that cannot happen, so check that setting
first. Open the home page in a private window and look at the hero, logo and a product page as well.

## 8. Rich results and what is deliberately not marked up

- **Product** structured data (price in PKR, availability, brand, images, sizes as variants, 7-day
  return policy) can qualify for product rich results and Google Shopping free listings. For free
  listings also create a Google Merchant Center account and connect the site.
- **Review stars** need real reviews on the page; none are emitted.
- **FAQPage** markup: Google shows FAQ rich results only for well-known government and health sites
  (since 2023), so it is not emitted. The FAQ is real, visible, accessible text instead.
- **LocalBusiness** markup needs a real public address; the shop is online, so the site is described as
  an `OnlineStore`. Add the address in Site settings > Business details only if it should be public.
- **hreflang** is not needed: there is one language and one market (English, Pakistan). Add it only if
  separate localized pages ever exist.

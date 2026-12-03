# Nexus Logistics — Showcase Audit (2026-12-03)

Read-only audit of the two live sites. Nothing on Blogger, GitHub, or in project files was changed (this report is the only file written).

Sources: live HTML fetched with curl at ~16:13 CST; Blogger feeds (`/feeds/posts/default`, `/feeds/pages/default`); robots/sitemap; jsDelivr/CDN asset sizes; theme source `out/life/nexuslogistics-life-v2.xml`, `out/nexus-sp4-blogger-v11.xml`, `out/nexus-modules-v11.js`, `out/modules/nxshop.js`; PageSpeed Insights run in a browser on pagespeed.web.dev (Lighthouse 13.6.0, 16:15 CST). The keyless PSI API returned "API has not been used in project … or it is disabled" from the sandbox, so scores came from the PSI web UI instead. Full PSI notes:
- `/workspace/web/notes/ec860e69-73bf-4979-968c-ed17b036858b/psi-life-tu_xbpbs4qhyig4gn45zarcl3nil2/psi-nexuslogistics-life.md`
- `/workspace/web/notes/ec860e69-73bf-4979-968c-ed17b036858b/psi-space-tu_4p23cyod7oxe3nx4ehmfc3gjrs/psi-nexuslogistics-space.md`

Note: PSI's Mobile tab tested the Blogger mobile variant (`/?m=1`) for both sites.

## Real scores (PageSpeed Insights / Lighthouse 13.6.0)

| Site | Form | Perf | A11y | Best Pr. | SEO | FCP | LCP | TBT | CLS | SI |
|---|---|---|---|---|---|---|---|---|---|---|
| nexuslogistics.life | Mobile | **79** | 90 | 96 | 92 | 1.1 s | 2.4 s | 70 ms | **0.373** | 1.9 s |
| nexuslogistics.life | Desktop | **82** | 90 | 100 | 92 | 0.3 s | 0.8 s | 0 ms | **0.37** | 0.6 s |
| nexuslogistics.space | Mobile | **53** | 89 | 73 | 100 | **5.6 s** | **5.6 s** | 60 ms | 0.194 | **7.7 s** |
| nexuslogistics.space | Desktop | **68** | 92 | 73 | 100 | 0.8 s | 0.8 s | 30 ms | **1.193** | 2.4 s |

Field data (CrUX / Core Web Vitals assessment): **none for either site** (not enough real traffic). Both also score 0/2 on Lighthouse's new "Agentic Browsing" category (CLS + "accessibility tree is not well-formed").

Showcase bar to aim for: 90+ in all four categories on mobile, CLS < 0.1, LCP < 2.5 s.

## Raw measurements

| | .life | .space |
|---|---|---|
| HTML (uncompressed) | 173 KB (62 KB is `<head>`; 73 KB inline CSS, 56 KB inline JS) | 297 KB (238 KB inline JS, 26 KB inline CSS) |
| External JS (gzipped on wire) | Blogger widgets.js 150 KB, indie_compiled.js 146 KB, owakas-inpage.js 26 KB, AdSense (loaded **twice**), gtag, clipboard.js | nexus-modules.js **308 KB gz / 1.05 MB raw**, transformers.js 153 KB gz, Tailwind Play CDN 126 KB gz, sql-wasm.js 15 KB (+ .wasm), Blogger widgets.js 150 KB |
| Render-blocking in `<head>` | none (all async) | **3 sync scripts**: sql-wasm.js, @xenova/transformers, cdn.tailwindcss.com (PSI: est. 3,660 ms saving on mobile) |
| Images | 1 (header logo, 1600×1600 JPEG, 129 KB at s1600, srcset but **no `sizes`, no width/height**) | 0 `<img>` in HTML; PSI says image delivery could save 355 KB desktop |
| `<h1>` | **0 on homepage** | 1 |
| Title | "Nexus Logistics: The A-Positive Protocol" | "NEXUS-LOGISTICS!!" |
| Meta description | present but starts with a zero-width space (U+200B); author named "Jon Kent" | keyword-stuffed ("100% Utilities & Accessibility, TDD…, Material Design 3 SEO…") |
| OG / Twitter | og:url/title/description only; **no og:image, no twitter:card** | 9 OG + 3 Twitter tags, but **og:description empty** and **og:image points at `https://nexus-logistics.space/og-image.png` (hyphenated domain did not resolve from here — likely a dead image)** |
| Canonical | 1, correct | **2 duplicate** canonical tags |
| JSON-LD | BlogPosting ×2 (Blogger default; headline has HTML entities) | WebApplication, but `url` is `https://nexus-logistics.space` (wrong, hyphenated domain) and overclaims (PSX/PSP/Dreamcast emulation, .EXE/.ISO) |
| robots.txt / sitemap | OK; sitemap populated | robots OK; **sitemap.xml is empty** (0 URLs) |
| Posts | 13 (Nov 20 – Dec 3 2026), 278–1,416 words, **0 images in every post** | **0 posts** |
| Pages | About (**422 chars, thin**), Contact, Privacy Policy, **Portfolio (empty, 0 chars)**, O'WAKA'S (30 chars, shop shell), Nexus Time Machine | About Us (`/p/about-us.html`), Contact (908 chars), Privacy Policy |
| HTTPS | http→https 301 and apex→www 301 OK | same, OK |
| Security headers | only `x-content-type-options: nosniff` (Blogger-controlled; no HSTS/CSP/XFO/COOP) | same |
| Viewport | ok | `maximum-scale=2` (limits zoom; a11y) |
| No-JS content | real posts render | BIOS boot screen text ("PHOENIX BIOS… Auto-booting in 3 s") — what crawlers and previews see first |
| Other | — | Requests **geolocation on page load** (weather widget `refresh()` → `getPos()` in nexus-modules), deprecated API warning, console errors |

### Shop trust (O'WAKA'S on .life, shop panel on .space)
Good: real Shopify Storefront API (`ry04y8-1a.myshopify.com`), hosted Shopify checkout in a popup, copy says "Shipping and taxes are worked out at checkout". Missing: on-site links to Shopify refund/shipping/terms policies (no `policies`/`refundPolicy` query in owakas-inpage.js or nxshop.js), no business identity/contact next to the cart, and the O'WAKA'S page body is essentially empty for crawlers (30 chars). Popup checkout can be blocked; there is a `checkout-blocked` fallback, which is good.

## Why KONAMI GAMES! doesn't render on .life v2

**It is turned off in the theme, not broken.** In `out/life/nexuslogistics-life-v2.xml` line 4958 the widget is declared
`<b:widget id='HTML4' … title='KONAMI GAMES!' type='HTML' visible='false'>`. Blogger does not output widgets with `visible='false'`, so `#HTML4` is absent from the live HTML (live page contains HTML1, 2, 5, 6, 7, 9, 12 only). `LIFE-V2-UPGRADE.md` line 101 records it as "false → false", i.e. it was already hidden before v2 and v2 kept that state. The dock code (`GADGETS` list, line ~6087) only builds launchers for gadgets that exist, so no KONAMI launcher appears either. Same cause for GO! (HTML11, line 5050) and KONAMI RSS!? (HTML3).

Fix: Blogger → Layout → KONAMI GAMES! gadget → show it (eye icon / un-hide), or set `visible='true'` on HTML4 in the theme and re-upload (S). Watch-out once shown: its root `#nx-emu` is `position:fixed; bottom:12px; right:12px; z-index:99998; width:310px`, so it will float over the bottom-right of every page and can overlap the v2 dock / cards on mobile and add to CLS. Recommend making it a normal in-flow card (drop `position:fixed`) or collapsed by default (M).

## Top 10 fixes — nexuslogistics.life (ranked by impact)

1. **CLS 0.37 (Perf + Agentic fail)** — add explicit `width`/`height` (or `aspect-ratio`) to the header image and reserve space for AdSense slots, dock/top bar and JS-injected gadgets (O'WAKA'S mini host) — **M**
2. **Portfolio page is empty, About is 422 chars** — for a big-tech showcase this is the #1 content gap: real portfolio (projects, repos, screenshots, role, results) and a substantive About with real name, Regent CS degree, photo, links (GitHub/LinkedIn) — **M**
3. **Author identity inconsistent ("Jon Kent" in meta, ONION KNIGHT/Jonathan Kelly elsewhere)** — pick one public name, use it in meta description, Profile gadget, JSON-LD `author`, About — **S**
4. **No `<h1>` on homepage** — make the blog title (or a hero line) the single `<h1>` in the header include — **S**
5. **No og:image / twitter:card** — add a 1200×630 share image + `twitter:card=summary_large_image` (and per-post `data:post.featuredImage`) so links look professional when shared — **S**
6. **Posts have zero images and wide topic drift** (chipped beef, Texas, 90s soundtrack next to engineering) — add a cover image with alt text to each post and label/categorize; lead the homepage with the engineering posts — **M**
7. **Accessibility: buttons/links without accessible names, links distinguished only by color, 4 non-descriptive links** — add `aria-label` to icon buttons in the dock/top bar/command menu, underline links in body text, replace "here/more" link text — **S**
8. **AdSense script loaded twice + 331 KB unused JS** — remove the duplicate `adsbygoogle.js` include; drop clipboard.js if unused; lazy-load the gadget JS (owakas-inpage.js, grapher) on open — **M**
9. **Shop trust** — on the O'WAKA'S page and mini cart, link Shopify Refund/Shipping/Terms policies (Storefront API `shop{refundPolicy shippingPolicy termsOfService}`), show seller name + contact, and add crawlable product text to `/p/owakas.html` — **M**
10. **Hidden/broken gadgets (KONAMI GAMES!, GO!, KONAMI RSS!?)** — either show and fix (see above; GO! needs its script repaired) or delete them so dead code and launchers don't ship; also strip the U+200B from the meta description — **S**

(Security headers HSTS/CSP/XFO can't be set on Blogger; only possible by fronting the domain with Cloudflare — **L**, low priority.)

## Top 10 fixes — nexuslogistics.space (ranked by impact)

1. **3 render-blocking scripts (mobile FCP/LCP 5.6 s)** — remove `cdn.tailwindcss.com` (Play CDN is not for production; precompile the needed CSS), and load sql-wasm.js and transformers.js only when the app that uses them opens (dynamic `import()`) — **M**
2. **CLS 1.193 desktop / 0.194 mobile** — give the desktop, taskbar, BIOS overlay and icon grid fixed dimensions from first paint; don't swap layout after boot — **M**
3. **1.05 MB (308 KB gz) single module bundle** — split per app and lazy-load on launch; minify (PSI: 60 KB minify, ~265 KB unused) — **L**
4. **BIOS boot screen with 3 s auto-boot is the first thing users and crawlers see** — boot straight to the desktop (or skip on repeat/`prefers-reduced-motion`), and put a real `<h1>` + one-paragraph description in crawlable HTML — **S**
5. **Geolocation prompt on page load (Best Practices 73)** — only call `getPos()` when the user clicks the weather widget; default to a fixed city — **S**
6. **Broken/overclaimed metadata** — fix og:image and JSON-LD `url` (hyphenated `nexus-logistics.space` → `www.nexuslogistics.space`), fill og:description, remove duplicate canonical, rewrite title ("Nexus XP — a Windows XP-style web desktop by …") and a plain, honest meta description; drop claims like PSX/PSP/.ISO emulation and "100% Accessibility" unless true — **S**
7. **Zero posts, empty sitemap** — publish at least a few write-ups (how it was built, architecture, app list with screenshots) so there's indexable content and a non-empty sitemap; link the About Us page in the UI — **M**
8. **Accessibility: low contrast, ARIA roles missing required children (menus/listboxes), small touch targets, heading order, zoom capped at 2×** — fix role/child structure on start menu & taskbar, raise contrast to 4.5:1, 44 px targets on mobile, remove `maximum-scale` — **M**
9. **Console errors + deprecated API** — clear JS errors in the bundle (PSI flags both); a showcase demo should be error-free in DevTools — **S**
10. **Shop panel trust** — same as .life: policy links, seller identity, prices with currency visible before checkout, and a non-popup checkout fallback link — **S**

## What would make them "editor's choice" grade (summary)
.life is close technically (79/82 perf, good LCP) — the gap is layout stability and *content credibility* (empty Portfolio, thin About, pen-name confusion, imageless posts). .space is the more impressive engineering demo but loses on load cost (render-blocking CDN libs, 1 MB bundle), CLS, the geolocation prompt, and metadata that overclaims or points at a non-resolving domain. Fixing items 1–6 on each site is the highest-leverage path; together they should move mobile perf into the 85–95 range and remove the trust flags a reviewer would notice first.

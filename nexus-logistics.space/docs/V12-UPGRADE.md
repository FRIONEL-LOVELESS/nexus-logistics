# Nexus Logistics Space: theme v12 (Dec 3 2026)

v12 turns the .space home page into an XP Explorer window that sits on a Bliss-style desktop. The window has a Luna title bar, a menu bar, a toolbar and an address bar. A blue XP task pane on the left holds the O'WAKA'S shop and the gadgets. The content pane on the right has a real `<h1>`, a short description and large program icons. The green Start button, the Luna taskbar and Mastery XP are kept.

It also applies the .space fixes from `SITES-AUDIT-2026-12-03.md`, plus the owner's captions and alt-text request.

**The theme is not installed on Blogger.** `out/nexus-sp4-blogger-v12.xml` is ready to paste in when the owner approves it.

## Files

| What | Where |
|---|---|
| Theme | `out/nexus-sp4-blogger-v12.xml` (324 KB). Built by `work/v12/build_theme.py <sha>` from the v11 XML, which it does not modify. |
| Bundle (ships) | `out/nexus-modules-v12.js` (875 KB, minified), built by `work/merge_v12.py` |
| Bundle (readable) | `work/v12/nexus-modules-v12.src.js` (1.07 MB) |
| Prebuilt CSS | `out/nexus-xp.css` (48.5 KB, 8.5 KB gzip). This is Tailwind 3 output covering only the classes the theme and bundle use. Config: `work/v12/tailwind.config.js` |
| New module | `work/v12/modules/a11ymedia.js` (captions and alt text) |
| v12 chrome CSS and kernel helpers | `work/v12/xp-chrome.css`, `work/v12/kernel-v12.js`, `work/v12/body_top.xml` |
| Build, preview and checks | `work/v12/build_all.sh`, `preview.sh`, `render.py`, `shot.py`, `check.py`, `og.py` |
| Screenshots | `out/screens/space-v12.png` (1366×768), `space-v12-mobile.png` (390×844), `space-v12-og-image.png` (1200×630 share image) |
| Smoke output | `work/jt/smoke-v12.json` |

Not modified: `out/merge.py`, `out/nexus-modules.js`, `out/nexus-sp4-blogger-v11.xml`, `out/modules/*.js`, and every .life file, including `owakas-inpage.js`. All module changes are applied in memory by `merge_v12.py`, and each one is asserted.

## GitHub and CDN

| Commit | What |
|---|---|
| `2967769` | Assets: `nexus-logistics.space/nexus-xp.css`, `nexus-logistics.space/og-image.png` |
| `bbb9b168510247b3dac1c9637c8cdb4320578d7c` | Bundle: `nexus-logistics.space/nexus-modules.js`, `modules/a11ymedia.js`. The theme is pinned to this commit. |
| `ba3c67b` | Theme: `nexus-logistics.space/theme/nexus-sp4-blogger-v12.xml` |
| (this commit) | Docs |

All three CDN URLs at `@bbb9b168…` returned 200. The jsDelivr bundle is byte-identical to `out/nexus-modules-v12.js`.

## Audit items (.space)

| # | Item | Status |
|---|---|---|
| 1 | Render-blocking scripts | **Done.** The Tailwind Play CDN is replaced by the prebuilt `nexus-xp.css`. The global `@xenova/transformers` script tag is removed: it also threw "Unexpected token 'export'", and nothing used it. Transformers.js is now imported only by the AI app (`nxTransformers()`). `sql-wasm.js` is replaced by a lazy `initSqlJs` stand-in that loads the engine the first time a program calls it, and the kernel's own database waits for that. The Google Fonts stylesheet is removed: there is no webfont, and the font stack is Tahoma, Verdana and Lucida Console. The bundle `<script>` is `defer`. `<head>` has no synchronous scripts left. |
| 2 | CLS | **Done.** The first paint already has the final sizes: the window is fixed to the viewport, the title bar is 30 px, menu 22, toolbar 38, address 26, status 22 and taskbar 30 (44 on touch). Icons are 90×86 in a grid, the shop host is a 470 px box, and the boot screen is hidden. `nx-luna`, `nx-mobile` and `nx-wide` are set by a tiny inline script before paint, so the enhance module no longer restyles the page after load. Measured in headless Chromium: CLS **0.013 on desktop (v11: 0.84)** and **0.000 on mobile (v11: 0.23)**. |
| 3 | Minify, split | **Partly.** Whitespace and comments are minified: 1.05 MB to 0.87 MB. Names are not mangled and nothing is compressed, so inline `onclick` globals are safe. Per-app lazy loading was **not done**. The smoke harness and the modules' shared globals make it unsafe without a larger refactor. |
| 4 | BIOS, h1, description | **Done.** The page boots straight to the desktop. The BIOS screen appears only with `?bios=1`, `localStorage nx_bios=1`, Start > "Boot menu (BIOS)" or Desktop Tasks > "Show the boot menu". The `<h1>` is "Nexus Logistics Space", with a crawlable description, an About section and a program list. On post pages, the post title is the `<h1>`. |
| 5 | Weather location | **Done.** The weather gadget loads Nashville with no prompt. Location is requested only by "Use my location" (`GPS_WEATHER.refresh(true)`), or silently if the browser already granted it. |
| 6 | Metadata | **Done.** All URLs use `https://www.nexuslogistics.space/`, with one canonical. The title is "Nexus Logistics Space". `og:description` and `twitter:description` are filled. `og:image` and `twitter:image` point to the real 1200×630 screenshot. The JSON-LD WebApplication is honest. Removed: "100% Accessibility", PSX/PSP/.ISO/.EXE emulation claims, keyword stuffing, the fake verification and AdSense placeholder meta tags, and the fake ad boxes. `all-head-content` is replaced by explicit tags, so Blogger's empty `og:description` no longer appears. |
| 7 | Posts and sitemap | **Not done.** This is content work for the owner, not a theme change. |
| 8 | Accessibility | **Done.** The Start menu is `role=dialog` with labelled `role=button` items (no orphan `menuitem` roles), and Enter or Space opens items. The panel chevrons have `aria-expanded`. On touch devices, targets are 44 px or more on the taskbar, task pane, Start menu and toolbar. Headings go h1, then h2, then h3. `maximum-scale` is removed, including in the Viewport toggle. Low-contrast `text-slate-400` text in the chrome is now slate-600. Growth mode no longer makes the XP chrome 44 px when a mouse is used. |
| 9 | Console errors and deprecation | **Done.** Fixed: the worker regex SyntaxError (`String.raw` source), the transformers `export` error, AudioContext autoplay warnings (sound starts only after a user gesture), the Chrome `FencedFrame` deprecation (the stub sweep no longer reads window getters), and the "allow vs allowfullscreen" warnings. Left: third-party YouTube and Drive iframe notices, "No available adapters" from headless Chromium (no GPU), and the preview-only 404/429/CORS messages. |
| 10 | Shop trust | **Done.** Under the shop: "Prices are in US dollars (USD)". Every price now reads like "$75.99 USD". There is "Sold by Nexus Logistics" with a contact link. Policy links come live from the Storefront API: today only the **Privacy policy** exists. Refund, shipping and terms policies are not published in Shopify, so they will appear on their own once the owner adds them in Shopify admin (Settings > Policies). There is also an "open checkout in this tab" fallback, in addition to the existing blocked-popup dialog. |

## Owner additions: captions and alt text (a11ymedia module, plus source patches)

1. **Captions**
   - Every YouTube embed gets `cc_load_policy=1&cc_lang_pref=en`. This is patched at the source in the IE YouTube player and also applied at runtime to any YouTube iframe, such as embeds in posts.
   - `<video>` and `<audio>` elements get `<track kind="captions" srclang="en" label="English">` when a caption file is known (`data-captions` or `data-nx-captions`). Otherwise they get a visible **Transcript** toggle with a text description.
   - Media iframes (the Media Deck Drive player, YouTube, Vimeo, archive.org and Blogger video) get the same toggle.
   - The Media Deck now labels each track ("Music: …", catalogue number) through `data-nx-desc`.
2. **Alt text and descriptions**
   - An `<img>` that has alt text but no visible description gets a caption: visible under images in post and reader views, `aria-describedby` with screen-reader text elsewhere.
   - An image with empty or missing alt text takes its alt from its title, `data-desc`, its figcaption, or the card or button it sits in (cut to about 125 characters).
   - Images with no description at all stay `alt=""` and get `aria-hidden="true"`.
   - Shop product images: alt is the product title plus a short description, on the cards, the product dialog photos and the cart lines.
   - App and desktop icons are emoji with `aria-hidden`, not images, and their buttons already have text labels.
3. **Browser check** (`work/v12/check.py`): all cases passed.
   - YouTube `src` ends in `cc_load_policy=1&cc_lang_pref=en`.
   - The video and Drive transcripts appeared.
   - The track was added when a `.vtt` file was given.
   - Alt text was filled from the card text.
   - A captioned image got `aria-describedby`.
   - An undescribed image got `aria-hidden`.
   - No `<img>` was left without alt.
   - The Drive player showed "Music: One Who Bares Fangs at God.mp3" with a transcript.

## Validation

- **XML:** `xml.dom.minidom` parses it. Both `//<![CDATA[` scripts pass `node --check` (477 B and 176,777 B). No `]]>`, `<textarea/>` or `<p/>`. One canonical, no `maximum-scale`.
- **Bundle:** `node --check` OK on both the readable and minified files. No `]]>`. `rename.py` was run. The name scan gives the same counts as v11: only rebrand tables and identifiers, with no visible Microsoft, Google, Yandex, Firefox or Chrome names.
- **jsdom smoke** (`work/jt/smoke2.js`, final XML and bundle): **70 apps, 0 boot errors, 0 apps with errors, 0 offline, 0 dead handlers, 0 empty.**
  - `MOBILE=1`: same result.
  - `CLICK=1`: the same 7 jsdom "navigation not implemented" notices as v10 and v11, and nothing new.
- **Headless Chromium** (local preview at `localhost:8765`, the same bundle and CSS):
  - Desktop 1366×768: CLS 0.013.
  - Mobile 390×844: CLS 0.000, and the shop peek bar sits above the taskbar.
  - No page errors.

## Still open

- Install on Blogger, after the owner approves. Paste `out/nexus-sp4-blogger-v12.xml` into Theme > Edit HTML. Because the head is written by hand (no `all-head-content`), check after saving that Blogger accepts `<data:blog.feedLinks/>` and `data:blog.blogspotFaviconUrl`. If it rejects them, put back `<b:include data='blog' name='all-head-content'/>`.
- Run PageSpeed Insights again after the install. Scores were not measured here.
- Splitting the bundle per app (audit item 3, L).
- Posts and sitemap (audit item 7), and the Shopify refund, shipping and terms policies, which are the owner's to publish.

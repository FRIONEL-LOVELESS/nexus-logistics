# nexuslogistics.life: Theme v3 (Ubuntu desktop edition)

**Output:** `out/life/nexuslogistics-life-v3.xml` (297,759 bytes, sha256 `ac48c55f0a9e338f…`)
**Base:** `out/life/nexuslogistics-life-v2.xml` (the theme live on blog 4824898812612269692)
**Status:** built and validated. **Not installed on Blogger.** The owner approves the install.
**Screenshot:** `out/screens/life-v3.png` (1440×900, rendered with headless Chromium from an approximate Blogger page with sample posts)
**Rebuild:** `python3 work/life-v3/build.py`, then `python3 work/life-v3/validate.py`. Preview: `preview.py` builds the page and `shot.py` takes the screenshots.

The owner asked for four things: make .life look like Ubuntu, showcase the sidebar, pass an "Editor's Choice" review, and no XP or levels. "Image is everything."

## 1. Ubuntu (GNOME / Yaru dark) look
- **Top bar:** fixed, 40px, black like GNOME.
  - Activities button with the GNOME pill dots.
  - Centred date and clock, updated every 15 s.
  - Gadgets button, Online/Offline chip, and a Reduce-motion toggle (saved in localStorage).
- **Dock:**
  - Wide screens (840px and up): pinned to the left edge, 72px wide, with Yaru-style gradient icon tiles, tooltips, and an orange running-app dot. "Show all gadgets" sits at the bottom, like Show Applications.
  - Phones and narrow screens: a single horizontal strip under the top bar.
  - All 15 launchers are in the HTML from the start, so nothing shifts when the page loads.
- **Palette:** Yaru orange `#E95420`, aubergine `#77216F` / `#5E2750` / `#2C001E`, and warm grey. The Contempo photo background is replaced by a CSS wallpaper (orange and aubergine glow). It downloads nothing.
- **Font:** Ubuntu and Ubuntu Mono from the Google Fonts CSS with `display=optional`, loaded without blocking rendering. Fallbacks: Ubuntu Sans, Cantarell, Noto Sans, DejaVu Sans, Arial.
- **Strong visuals:**
  - The header is now a hero card: the shield logo in a 168px tile, a big title, the blog description, and author chips.
  - Every post card gets a 96px "> _" cover band in orange and aubergine gradients. The colour rotates across posts, because the posts themselves have no images yet.
  - The page tabs are GNOME pills.
- The v2 FFVIII "COMMAND" frame is now a GNOME-style **Overview** card. It has a view switcher with Highlights, Takeaways, and XML Bridge. It keeps the keyboard behaviour (roving tabindex, and arrow keys only while the tabs have focus).

## 2. Sidebar showcased
- **Gadget panel:** the Contempo slide-in drawer is replaced by a visible panel in the style of the GNOME Settings sidebar.
  - 1100px and up: a fixed 360px column between the dock and the content, with its own scroll and a sticky header.
  - Below 1100px: an in-flow panel after the posts. The dock, the top-bar Gadgets button, and Activities all jump to it.
- **Panel header:** the title "Gadgets", a count, and a **type-to-search** field. Search filters the cards and the index. Enter opens the first match. Esc clears.
- **Static index (no layout shift):**
  - "In this panel" lists all 10 sidebar gadgets.
  - "On this page" lists Overview, Featured post (homepage only, using `b:if`), Posts, POSTER SECTION, and Pages (only off post pages).
  - A row scrolls to the gadget, flashes it, and focuses it.
- **Cards:** every gadget is a rounded Yaru card with an orange status dot in its title.
- **Unhidden, as normal in-flow cards** (no `position:fixed`), each **collapsed by default** in a `<details>` fold:
  - **KONAMI GAMES!** (HTML4). Its root lost `position:fixed; bottom; right; z-index:99998; width:310px` and now fits the card. Other fixes:
    - The `<option ... />` self-closing options are now real `<option>…</option>`.
    - The selects have aria-labels.
    - The emulator iframe has `data-nx-allow="1"` and a title.
  - **KONAMI RSS!?** (HTML3). It was moved from the header section to the sidebar, right after KONAMI GAMES!.
  - **GO!** (HTML11). **Its truncated script was repaired:**
    - `const stars =;` was fixed; the five 9×9 star points are now drawn.
    - The board click handler was finished (legal-move check, ko, captures, then the CPU reply).
    - PASS (two passes in a row ends and scores the game) and RESET were wired up, and `init()` is now called.
    - **Tested in Chromium:** a click placed a black stone and the CPU answered ("YOUR TURN (BLACK).").
- **O'WAKA'S** shop:
  - Space is reserved before the script runs: 600px expanded, 72px when the visitor last collapsed it. A tiny head script reads the saved state first.
  - The sticky positioning was replaced, so the shop stays in its card. A width bug that pushed the shop past the card was fixed.
  - On phones the shop starts collapsed on a first visit instead of covering 88% of the screen.

## 3. No XP / levels / Mastery on .life
- **Engine flag (commit `7cc5a85`):** `owakas-inpage.js` 1.2 adds `window.OWAKAS_CONFIG = { mastery: false }`. With the flag off, the engine removes:
  - the "Gear for your track" strip and its markup
  - the track filter (`setTrack` does nothing, and `tracks` is empty)
  - the Mastery focus lookup
  - the `nx-mastery` listener
- **The default stays on**, so anything pinned to an older SHA behaves exactly as before. This file is used only by .life (.space uses `nxshop.js` in the bundle, which was not touched).
- **The v3 theme** sets the flag in `<head>` and pins `cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@7cc5a85/nexuslogistics.life/owakas-inpage.js` (checked live: HTTP 200, 93,923 bytes), now with `defer`.
- **Checked:**
  - jsdom: with the flag off there were 0 `.nxs-gear` elements and `tracks` was empty; with the default there were 5 tracks.
  - Chromium preview: 0 gear or track elements on desktop, tablet, and phone.
- The theme's visible text has no XP, level, or mastery words. The only matches are two code comments that say "no XP".

## 4. Audit fixes (from `SITES-AUDIT-2026-12-03.md`)
| Audit item | Status |
|---|---|
| CLS 0.37: header image, ads, dock, gadgets | **Done.** The logo has `width`/`height`, a fixed CSS size, `srcset` and `sizes`, and `fetchpriority=high`. The top bar and dock are fixed-size and in the HTML from the start. The Contempo sticky header and placeholder are pinned so they no longer jump. The in-article ad has 280px reserved. The shop box is reserved. The Overview panels have a fixed 232px height, so injected highlights don't push the posts down. The big gadgets are folded. **Preview CLS:** 0.006 at 1440px, 0.014 at 1000px, 0.000 at 390px (Chromium PerformanceObserver; the only shift is the clock text). Real Lighthouse numbers need a run after install. |
| No homepage `<h1>` | **Done.** The hero title is the only `<h1>` on the homepage (`b:if data:view.isHomepage`). On other pages it is a `<p>` link. |
| og:image / twitter:card | **Done.** og:site_name, og:type, og:url, og:title, og:description, og:image (with width, height, and alt), and twitter:card/title/description/image. A post with a featured image uses it (1200×630, `summary_large_image`). Otherwise the share image is the logo URL already on the blog (`…/s1600/1000299194.jpg`, 1600×1600) with `twitter:card=summary`, because a square logo would be cropped by the large card. No new URLs were made up. |
| One author name, "Jonathan Kelly" | **Done in the theme.** Meta author. Byline (`postAuthor` override). Author box under posts. JSON-LD `author` (new `postMetadataJSON`, which also includes publisher and image and uses `jsonEscaped` headlines). Hero chip. Footer copyright, changed from "JONATHAN M. KELLY". **"Jon Kent" was never in the theme.** It comes from Blogger **Settings → Meta tags → Search description**. v3 no longer prints that setting (see the next row). The owner should still fix the setting itself. |
| Invisible U+200B in the description | **Done (theme side).** `all-head-content` is replaced by the same tags written out (charset, generator, favicon, canonical, feeds), plus our own clean meta description. Posts with their own search description use it. Everything else uses fixed clean text. The theme has 0 invisible characters. |
| Duplicate AdSense script | **Done.** The generic head `adsbygoogle.js` loader is removed. The visible in-article unit (HTML7) loads it once, with `ca-pub-3924225541112336`. ca-pub is kept wherever it was. |
| aria-labels on unnamed buttons and links | **Done.** Every new control has a label. Jump links read "Read more: <post title>". The TV tab, KONAMI header, GO! canvas, and selects are labelled. A runtime pass names any leftover Blogger or gadget control without a name, and gives untitled iframes a title. **Preview: 0 unnamed controls** (one image link is named by its alt text). |
| Underline content links | **Done.** Post body, widget paragraphs, footer, hero, overview, and sidebar list links are underlined. Byline link colour was raised for contrast. |
| Defer gadget scripts | **Partly done.** The shop engine is `defer`. Unused `clipboard.js` was removed (the RSS gadget uses `navigator.clipboard`). The inline gadget scripts can't be deferred as they are. The three heaviest gadgets now sit closed in folds. |
| GA4 | **Kept.** Still `<b:include data='blog' name='google-analytics'/>` (G-WL6VTQB1CD comes from Blogger settings). |
| Visible brand names | The TV gadget's "Use Chrome on Android/PC…" alert was reworded. No Microsoft, Google, Yandex, Firefox, or Chrome names appear in the added UI. |

**Not done (outside the theme, or content):**
- Portfolio page is empty and About is thin.
- Posts have no images.
- Shop policy links.
- Search-description setting still says "Jon Kent".
- Security headers.
- Real PSI rerun after install.

## 5. Accessibility added by the owner: captions and alt text
**Captions (CC) for all music and video**
- **YouTube:** every YouTube embed URL (`youtube.com` / `youtube-nocookie.com` `/embed/` and `/v/`, in `iframe src`, `data-src`, `embed`, `object`) gets `cc_load_policy=1&cc_lang_pref=en`. Existing params are kept.
  - This runs in a small `<head>` script while the page is parsed, so post embeds are fixed before they load. A MutationObserver keeps doing it for embeds built later by JS.
  - Tested: `…/embed/ID?rel=0` became `…?rel=0&cc_load_policy=1&cc_lang_pref=en`.
- **`<video>` / `<audio>`:** if a caption file exists, the element gets `<track kind="captions" srclang="en" label="English" default>`. A caption file counts as existing when it is in `data-captions`, `data-vtt`, or `data-track`, or when a same-origin `.vtt` beside the media file answers a HEAD request. Otherwise a visible **CC Transcript** toggle (`<details>`) appears under the player with a text description: title, type, and a note on how to ask for a full transcript.
- **Embeds built by JS:** PEPSI MUSIC! builds a Drive preview player for each track. Its frame title now carries the track name. A single Transcript toggle under the player updates on each pick and includes the DDC line.
  - Tested: picking a track showed "Audio: One Who Bares Fangs at God. CLASSIFICATION: 781.64.1129.15. …".
  - Image items (GRAPHICS tab) get no transcript.
  - YouTube frames say that English CC is switched on.
- **Not media elements:** ULTRA GODZILLA! and TEXAS SCIENTIFICALLY play synthesized tones through WebAudio. They have no media element and no speech, so there was nothing to caption.
- **Honest limit:** no caption (.vtt) files exist for the Drive-hosted songs and videos, so these get transcript descriptions, not true captions. Uploading .vtt files and adding `data-captions` would turn on real tracks.

**Alt text ⇄ visible description**
- **Server side:**
  - The comment avatar alt is the commenter's name.
  - The delete icon alt is "Delete comment".
  - The author photo alt is "Jonathan Kelly".
  - The hero logo alt is the blog title, tied by `aria-describedby` to the visible `<h1>`.
- **Runtime, for all images, including post images and ones gadgets draw later:**
  - **An image with alt but no visible description nearby** gets a caption showing the alt text: a `<figcaption>` inside a `<figure>`, or otherwise a caption under the image or link. It is linked with `aria-describedby`. If the alt text is already visible nearby (for example a title next to it), the image is only linked to that text, with no duplicate caption.
  - **An image with empty or missing alt inside a card that has description text** (figcaption, Blogger `tr-caption`, caption/name/title/description element, or the card's aria-label) gets alt set to that text, trimmed to about 125 characters at a word break. Example: the shop thumbnails get the product name.
  - **Decorative images** (`aria-hidden="true"`, `role="presentation"`, `data-decorative`, 1×1 pixels) keep `alt=""` and get `aria-hidden="true"`. An image that nothing describes is treated as decorative the same way.
- **Tested:** the alt-only post image got a visible caption and `aria-describedby`. The caption-only image got alt "Workstation build log, December 2026" and a link to its caption. 0 images were left without alt.

## Validation
| Check | Result |
|---|---|
| `xml.dom.minidom` parse | PASS |
| Widgets | 26 = 26, same IDs. Meta changes: only HTML3 (header → sidebar_bottom, shown), HTML4 (shown), HTML11 (shown). |
| Sections `showaddelement='yes'` / widgets `locked='false'` | PASS / PASS |
| `//<![CDATA[` template scripts, `node --check` | 2/2 PASS. No `&amp;`/`&lt;`/`&gt;` entities, no `]]>` inside. |
| All inline template scripts | 4/5. The one failure is Blogger's `initThreadedComments(<data:…/>)`, which fails only outside Blogger (same as v2). |
| Gadget inline scripts (including the repaired GO! and the split-CDATA TEXAS SCIENTIFICALLY) | 11/11 PASS |
| Self-closing `<p/>` / `<textarea/>` | 0 |
| Iframes with `data-nx-allow='1'` | 6/6 (Blogger comment frames, KONAMI emulator, PEPSI player) |
| GA4 include / AdSense ca-pub | kept / kept (the head loader removed on purpose) |
| Chromium preview (1440, 1000, 390) | 1 `<h1>`, 0 gear/track elements, 0 page errors. CLS 0.006 / 0.014 / 0.000. |

Network calls in the preview (Shopify, fonts, YouTube) were blocked by the sandbox proxy, so the shop shows its offline state and the fonts are fallbacks in the screenshots.

## Notes and risks for review
- **Copyright exposure (AdSense or reviewer risk):** KONAMI RSS!? lists commercial ROM titles hosted on Drive, including Square Enix and Bandai titles such as Chrono Trigger, Dragon Quest V, FF IV Advance, and Dragon Ball Z. PEPSI MUSIC! streams game soundtrack files. Both were unhidden or kept as asked. No art or logos are shown, only text titles. AdSense policy and an "Editor's Choice" review may flag hosted copyrighted ROMs and music.
- **Blogger tags with the most risk if Blogger rejects the save:** `<data:blog.feedLinks/>`, `data:view.featuredImage`, `data:post.snippets.short.jsonEscaped`, and `sourceSet(…, "1:1")`. If Edit HTML refuses to save, put `<b:include data='blog' name='all-head-content'/>` back in place of the explicit head block, or drop the `postMetadataJSON` override.
- **Install:**
  1. Back up the live theme first (Theme → ⋮ → Backup).
  2. Paste the theme with Edit HTML.
  3. Check mobile, the shop, the AdSense in-article unit, and the comments.
  4. Rerun PSI.

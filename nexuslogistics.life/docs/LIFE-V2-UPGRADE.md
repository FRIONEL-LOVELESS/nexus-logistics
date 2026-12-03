# nexuslogistics.life — Theme v2 (FFX/FFX-II cards + FFVIII command menu + Ubuntu LTS shell)

**Output:** `out/life/nexuslogistics-life-v2.xml` (250,787 bytes, sha256 `a9141b00…4757c`)
**Base:** `out/backups/life-before-upgrade-2026-12-03.xml` (live Contempo Dark theme, blog 4824898812612269692, unchanged)
**Upgrade source:** `files/uploads/final_two_upgrades_BLOGS_2-0084fba4f2de.zip` → `blog_1_nexuslogistics_life/nexuslogistics_life_ffx_ff8_upgrade.xml`
**Status:** built and validated. **Not installed on Blogger.**

## What was done (merge, not replace)
The live theme was kept whole. The upgrade's look and behavior were added on top of it. His sample file had its own placeholder sections (`life-main-section` and `life-sidebar-section`) and a stub `HTML1`. Those were **not** copied, because they would have clashed with the live `Blog1` and `HTML1` (UBI-HARD TECHNOLOGIES).

1. **Every `b:section` has `showaddelement='yes'`.** The sections are search_top, header, page_list_top, ads, page_body, footer, sidebar_top, and sidebar_bottom. The two sidebar sections had no attribute, so it was added.
2. **Every `b:widget` has `locked='false'`.** 11 widgets were changed: BlogSearch1, Header1, PageList1, AdSense1, AdSense2, FeaturedPost1, Blog1, PopularPosts1, Attribution1, Profile1, and ReportAbuse1. Nothing else changed in any widget.
3. **Ubuntu LTS top bar** (`#nxu-topbar`), the first child of `div.centered`, in the page flow. It is not fixed, so it can't overlap Contempo's sticky header or the ads. It holds:
   - an **Activities** button that jumps to the command menu
   - a live date and clock
   - an Online/Offline chip
   - a **Motion** toggle that turns reduced motion on and off and is saved in localStorage
4. **Dock launchers** (`#nxu-dock`), at the top of `<main>`:
   - Posts, Highlights, Takeaways, and XML Bridge.
   - Launchers built at runtime for each gadget that actually renders: O'WAKA'S (HTML12), ULTRA GODZILLA! (HTML6), PEPSI MUSIC! (HTML2), UBI-HARD (HTML1), TEXAS SCIENTIFICALLY (HTML9), GO! (HTML11), KONAMI GAMES! (HTML4), THE TERMINAL (PageList2), and ARCHIVED POSTS (BlogArchive1). Hidden gadgets get no launcher.
   - A gadget launcher opens Contempo's own sidebar drawer on narrow screens, scrolls to the gadget, flashes it, and focuses its title.
   - A running-app dot marks the last launcher used.
5. **FFVIII-style beveled command menu** (`#nxu-cmd`) with three views: **Blog Post Highlights**, **Main Page Takeaways**, and **Bridge to XML Enhancement**.
   - It uses ARIA tabs with a roving tabindex. A ▸ cursor nudges next to the active command and stops when motion is reduced.
   - **Keyboard:** Arrow keys, Home, and End switch views **only while the menu has focus**. His sample file listened to arrow keys on the whole document, which would have broken page scrolling and the GO!/GODZILLA games.
   - Highlights adds the first 5 post titles on the current page above his two static highlights. Clicking one scrolls to that post card **in the page** and does not open the post.
   - The last view is remembered for the session.
6. **FFX/FFX-II luminous Material Design 1 (2014) cards** for posts (`.post-outer-container`), main-column HTML, Label, and FeaturedPost gadgets, and every sidebar gadget:
   - 2dp radius and z-depth 1 at rest. On hover, posts go to z-depth 3 and sidebar gadgets to z-depth 2, plus an aqua (posts) or rose (gadgets) glow.
   - A gradient edge light.
   - Spacing on the 8dp grid.
   - Material ink ripple on the menu, dock, and buttons, and on post cards.
   - **No `transform` or `backdrop-filter` on gadget cards**, so gadgets with `position:fixed` children (such as the KONAMI emulator) keep working.
7. **Touch and mobile:** every control is at least 48×48 CSS px (dock tiles are 64px). The CSS is mobile-first, with breakpoints at 600px (dock wraps) and 840px (menu and panel side by side).
8. **Reduced motion:** `@media (prefers-reduced-motion: reduce)` turns off v2 animations, transitions, and ripple. The JS checks `matchMedia` and the user toggle before smooth scrolling or ripple.
9. **Layout editor:** `b:template-skin` hides the shell in Layout mode (`body#layout .nxu-topbar, body#layout .nxu-shell {display:none}`).
10. **Placement:**
    - CSS is appended to the end of `b:skin` and uses no `$(…)` skin variables.
    - The JS is one `<script>//<![CDATA[ … //]]></script>` block just before `<b:template-script name='indie'>`.
    - The markup uses no self-closing `<p/>` or `<textarea/>`.
    - No Square Enix art, logos, or franchise names appear in visible UI text. The menu heading reads "COMMAND".

## Kept exactly (verified)
- All 26 widgets have the same IDs, sections, types, titles, visibility, and content. The SHA-256 of each widget's XML, with `locked` ignored, matches the live theme.
- O'WAKA'S `div#owk-mini-host` and its jsDelivr script (`FRIONEL-LOVELESS/nexus-logistics@372061b/nexuslogistics.life/owakas-inpage.js`), plus KONAMI GAMES!, GO!, ULTRA GODZILLA!, PEPSI MUSIC!, UBI-HARD TECHNOLOGIES, TEXAS SCIENTIFICALLY, Profile, both PageLists, Archive, Attribution, and AdSense1/2.
- **AdSense:** the adsbygoogle loader (4×) and ca-pub-3924225541112336 (6×), the same counts as live.
- **GA4 G-WL6VTQB1CD:** the live theme does not hard-code the ID. It renders it through `<b:include data='blog' name='google-analytics'/>` from Blogger Settings, where G-WL6VTQB1CD was set on Dec 2. That include is kept unchanged. A hard-coded gtag was **not** added, because it would double-count page views.

## Validation results
| Check | Result |
|---|---|
| `xml.dom.minidom` parse (old and new) | PASS |
| Widget ID sets, before and after | **Identical** (26 = 26) |
| Widget content, ignoring `locked` | Identical |
| All sections `showaddelement='yes'` | PASS (8/8) |
| All widgets `locked='false'` | PASS (26/26) |
| `node --check`, template `<script>` blocks | New theme 3/4 pass; live 2/3. The one failure is the same in both (see below) |
| New v2 script `node --check` | PASS |
| `node --check`, inline scripts inside gadgets | 10/11 pass in both old and new. All 11 are byte-identical to live |
| `]]>` inside the new JS | none |
| Self-closing `<p/>` or `<textarea/>` | 0 |
| Brand names (Microsoft/Google/Yandex/Firefox/Chrome) in added parts | 0 |
| WCAG contrast of new color pairs | all ≥ 4.5:1 (lowest: 5.68 for the gold "COMMAND" heading; theme body text on the card is 6.68) |
| jsdom smoke test (375px, 1280px, 375px with reduced motion) | PASS, 0 errors (details below) |

**Failures already in the live theme, not caused by v2:**
- `blogger.widgets.blog.initThreadedComments(<data:…/>)` fails only because Blogger data tags are removed when the script is pulled out of the XML for checking. Blogger fills them when it renders the page.
- The **GO!** gadget (HTML11, `visible='false'`) has a script that is cut off in the live theme. It ends at `if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return;</script>`. It is left as is, because widget content had to stay identical. Fix it separately before showing GO! again.

**jsdom smoke test** (`work/life-v2/smoke.js`, with `NODE_PATH=/tmp/jt/node_modules`):
- Starts on the Highlights view. Click, ArrowDown, and Home all switch views correctly.
- ArrowDown on `<body>` does **not** switch views.
- Live highlights list Post 1–3 with no duplicates.
- The dock built 10 launchers.
- The Takeaways launcher switches the view.
- A gadget launcher opens the drawer once and flashes the gadget.
- The Motion toggle adds `html.nxu-reduced`.
- Ripple ink appears with normal motion. With reduced motion, no ink appears.

## Widget IDs, before → after
| Section | Widget ID | Type | Title | visible | locked before → after |
|---|---|---|---|---|---|
| search_top | BlogSearch1 | BlogSearch | Search This Blog | false | true → false |
| header | HTML3 | HTML | KONAMI RSS!? | false | false → false |
| header | Header1 | Header | Nexus Logistics: The A-Positive Protocol (Header) | true | true → false |
| page_list_top | PageList1 | PageList | — | true | true → false |
| ads | AdSense1 | AdSense | — | false | true → false |
| ads | AdSense2 | AdSense | — | false | true → false |
| page_body | Label1 | Label | POSTER SECTION | true | false → false |
| page_body | HTML8 | HTML | — | false | false → false |
| page_body | HTML10 | HTML | — | false | false → false |
| page_body | FeaturedPost1 | FeaturedPost | — | true | true → false |
| page_body | HTML5 | HTML | — | true | false → false |
| page_body | Blog1 | Blog | Blog Posts | true | true → false |
| page_body | HTML7 | HTML | — | true | false → false |
| page_body | PopularPosts1 | PopularPosts | — | false | true → false |
| footer | Attribution1 | Attribution | — | true | true → false |
| sidebar_top | HTML12 | HTML | O'WAKA'S | true | false → false |
| sidebar_top | Profile1 | Profile | About Me | false | true → false |
| sidebar_bottom | PageList2 | PageList | THE TERMINAL | true | false → false |
| sidebar_bottom | HTML4 | HTML | KONAMI GAMES! | false | false → false |
| sidebar_bottom | HTML11 | HTML | GO! | false | false → false |
| sidebar_bottom | HTML6 | HTML | ULTRA GODZILLA! | true | false → false |
| sidebar_bottom | HTML2 | HTML | PEPSI MUSIC! | true | false → false |
| sidebar_bottom | HTML1 | HTML | UBI-HARD TECHNOLOGIES | true | false → false |
| sidebar_bottom | HTML9 | HTML | TEXAS SCIENTIFICALLY | true | false → false |
| sidebar_bottom | BlogArchive1 | BlogArchive | ARCHIVED POSTS | true | false → false |
| sidebar_bottom | ReportAbuse1 | ReportAbuse | — | false | true → false |

## Source files (rebuild with `python3 work/life-v2/build.py`)
- `work/life-v2/nxu.css`: CSS added to b:skin
- `work/life-v2/nxu.js`: the CDATA script
- `work/life-v2/topbar.xml` and `work/life-v2/shell.xml`: markup
- `work/life-v2/validate.py`: validation; report in `work/life-v2/validate-report.json`
- `work/life-v2/smoke.js`: jsdom smoke test

Not touched: `out/merge.py`, `out/nexus-modules.js`, `out/modules/nxshop.js`, `out/pages/owakas-inpage.js`, the `.space` v*.xml files, and the backup file.

## Before installing (when he approves)
1. Back up the live theme in Blogger first (Theme → ⋮ → Backup).
2. Paste the theme with Edit HTML (Restore upload has failed before), then preview it on mobile.
3. Check that the O'WAKA'S mini host loads and that the AdSense slots still render.

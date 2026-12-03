# Nexus SP4 v11 upgrade (Dec 3 2026)

This update adds the Mastery XP tracker from `nexuslogistics_space_mastery_v2.xml` to the desktop as an app, and restyles the O'WAKA'S shop to Material Design 1. The theme XML is **not installed on Blogger**. `out/nexus-sp4-blogger-v11.xml` is ready to paste in when the user chooses to.

## What shipped

| Piece | File | Notes |
|---|---|---|
| Mastery XP app | `out/modules/mastery.js` (new) | `APPS.mastery` ("Mastery XP", Start menu label `[Learn]`) |
| Taskbar badge | inside `mastery.js` | `#nx-mastery-badge` sits in the status tray just before the clock (`#ck`). It shows "🎓 LV n · grade", and clicking it opens Mastery XP |
| .space shop | `out/modules/nxshop.js` (rebuilt) | 1.1.0, MD1 style, variant `md1-ffx-xp`, Gear for your track strip |
| .life shop engine | `out/pages/owakas-inpage.js` (rebuilt) | 1.1.0, MD1 style, variant **FFX/FFVIII-dark**, same strip |
| Bundle | `out/nexus-modules-v11.js` (new) | built by `work/merge_v11.py`, renamed by `out/rename.py` |
| Theme | `out/nexus-sp4-blogger-v11.xml` (new) | v10 with the bundle `<script src>` pinned to commit `5a0c819` |

Not modified: `out/merge.py`, `out/nexus-modules.js` (still v10), and every earlier `out/*.xml`.

## Mastery XP (mastery.js)

- **From the user's tracker:** the 7 grades (Pre-K, Kindergarten, 1st to 4th Grade, Advanced / Uni-Track), the 4 rings (Foundational Diagnostic, then Core Concept Mastery, Accelerated Checkpoint, Grade-Skip Verification), 50 XP per level, "+25 XP Mastery" and "Pass Mastery Check (+50 XP Skip)".
- **Changes from the original:**
  - XP is kept **per track**: Language Arts / History, Maths / Science, Civics I & II, Divinity I, II & III. Each track has its own grade, level, ring, grade-skip count, and current unit (Civics I to II, Divinity I to III, and so on, as the grade rises).
  - The top bar shows the overall level and XP, a grade tier (the average of the four tracks), the % of the way to Advanced / Uni-Track, and the route ring for the current track.
  - Progress is saved in `localStorage` under `nx_mastery_v1` and kept in sync across tabs. There is a log of the last 20 gains, plus Undo last, Copy progress, and Reset. Reset asks for confirmation inline, with no pop-up.
  - "Gear for your track" opens the shop filtered to the current track.
- **Gundams.js hook (guarded):** each gain calls `A11Y.gundam.addXP()` when it exists: +5 for a mastery gain, +15 for a grade-skip. If not, it calls `window.Gundam.xp.add()` when that exists. It never throws.
- **API and event:**
  - `window.NXMastery` provides `{ version, tracks, grades, state(), focus(), add(id,n), skip(id), info(id), overall() }`.
  - On every change it fires the window event `nx-mastery`, which the shop listens for.
  - Inline handlers are `mxAdd`, `mxSkip`, `mxFocusId`, `mxUndo`, `mxReset`, `mxExport`, and `mxGear`. All are defined as `window.name = function`.
- **Look:**
  - The desktop's XP SP4 window frame, an XP Luna status bar, and a green segmented progress meter.
  - Inside, MD1 paper cards with 2dp corners, z-depth 1 shadows (z-depth 3 on hover or on the focused track), and ink ripple.
  - Layout on the 8dp grid, using the Roboto, Helvetica Neue, system-ui font stack. Buttons are uppercase, 48dp tall, and have a focus ring.
  - Each track has its own MD1 accent, and all text contrast is at least 4.5:1: Indigo 500 `#3f51b5` (6.87:1), Teal 700 `#00796b` (5.32:1), Deep Orange 900 `#bf360c` (5.60:1), Purple 800 `#6a1b9a` (9.39:1). The snackbar is white on `#323232` (12.8:1).

## O'WAKA'S shop: Material Design 1 (nxshop.js and owakas-inpage.js)

Both files are still generated from one engine: `work/nxshop/engine.src.js` plus `boot-space.js` / `boot-life.js`, built by `work/nxshop/build.py`. The v10 copies are kept in `work/nxshop/` as `nxshop.v10.js`, `owakas-inpage.v10.js`, `engine.v10.src.js`, `build.v10.py`, and `test.v10.js`. The restyle itself is in `work/nxshop/patch_md1.py`.

- **MD1 tokens:**
  - The 2014 z-depth shadow set (z1 to z5) is used everywhere, with 2dp paper corners. Chips are 16dp pills, and the FAB and icon buttons are circles.
  - Type follows the MD1 scale: Title 20/500, Subhead 16, Body 14, Caption 12, Button 14/500 uppercase.
  - Shape and elevation are now literal values, so `Gundam.Material.apply()` (MD3) still themes the colors but can't turn the shop back into MD3.
  - The FFX dark palette and the FFVIII silver bevel frame are kept.
- **Unchanged behavior:**
  - Desktop: a pinned right-side sheet.
  - Under 600px: a bottom sheet with a drag handle and peek bar.
  - The panel can't be closed. There is no close control, and it re-attaches itself if removed or hidden.
  - All touch targets are 48dp, and text contrast is at least 4.5:1 (checked by `NXShop.audit()`).
  - Browsing and the cart stay in the page. Checkout opens Shopify's hosted checkout in a centered popup because Shopify blocks iframes. If the popup is blocked, an in-page dialog offers an "Open checkout" link.
  - Storefront token `7ffe6a4ba2ff9925137cfebed6ea2c86` on `ry04y8-1a.myshopify.com`, no other keys, and every fetch inside try/catch.
- **Gear for your track:** a strip under the collection chips. Each tile is FFX blue paper inside an FFVIII silver bevel, with the FFVIII `▸` cursor on the chosen or focused tile. Tiles show only when they have products, and the user's current Mastery track moves first with a "Your track" badge. Choosing a chip clears the tile.

| Tile | Mastery track | Collections |
|---|---|---|
| Dash cams & road logs | Language Arts / History | Car Tech |
| Volts, amps & charging | Maths / Science | Car Batteries + Alternators |
| Road-ready seating | Civics I & II | Car Seating |
| Quiet-cabin comfort | Divinity I, II & III | Car Seating + Car Tech |
| FFX / FFVIII game gear | Steam lounge | Game Gear |

- **API additions:** `NXShop.version` `1.1.0`, `NXShop.style` `'md1'`, `NXShop.variant`, `NXShop.tracks`, and `NXShop.setTrack(id|null)`. The root carries `data-nxs-style='md1'` and `data-nxs-variant`.
- **Contrast for the new parts** (checked by the audit):
  - White on the lightest tile stop `#2b46c0`: 7.66:1.
  - Track label `#c4d0f7` on `#2b46c0`: 5.00:1.
  - "Your track" badge `#0e1c60` on `#ffe98a`: 12.76:1.
- **Branding:** no Square Enix or Bandai art or logos. The FFX and FFVIII look comes from color and bevel styling only.

## Build and validation

1. **Shop tests:** `python3 work/nxshop/build.py` rebuilds both shop files. `work/nxshop/test.js` now has 9 more v11 checks (MD1 markers, strip tiles, track filters 26/3/52, Mastery focus ordering, chip clears track, MD1 CSS). Result: **101 passed, 0 failed** (`work/nxshop/test-results-v11.txt`).
2. **Bundle:** `python3 work/merge_v11.py` uses ORDER ... `nxshop, mastery, pibench`. `rename.py` runs, and `node --check` reports OK. Size: 1,054,303 bytes.
3. **jsdom smoke** (`work/jt/smoke2.js`, jsdom reinstalled in `/tmp/jt`):

   | Run | Apps | Boot errors | Apps with errors | Offline | Dead handlers | Empty |
   |---|---|---|---|---|---|---|
   | v10 XML + v11 bundle | 70 | 0 | 0 | 0 | 0 | 0 |
   | `MOBILE=1` | 70 | 0 | 0 | 0 | 0 | 0 |
   | v11 XML | 70 | 0 | 0 | 0 | 0 | 0 |

   - With `CLICK=1`, Mastery has 0 click errors and its buttons work (300 XP after the click pass).
   - The 7 other apps that report click errors are jsdom "navigation not implemented" messages. The v10 bundle shows the same 7 apps, so they are not new.
   - Output: `work/jt/smoke-v11.json`.
4. **Theme XML:** `out/nexus-sp4-blogger-v11.xml` parses with `xml.dom.minidom`, and both `<script>` CDATA blocks pass `node --check`.
5. **Rules check:** no `]]>`, no `&amp;`, and none of the banned brand names in `mastery.js`, `nxshop.js`, or `owakas-inpage.js`. No new iframes.

## GitHub and CDN

- Commit: `5a0c8191b575926c85c01e4dcfba1a5872bcd5a4` (`5a0c819`) on `FRIONEL-LOVELESS/nexus-logistics` main.
- Bundle: https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@5a0c819/nexus-logistics.space/nexus-modules.js
- .life shop engine: https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@5a0c819/nexuslogistics.life/owakas-inpage.js
- Both URLs returned 200 with the v11 content on Dec 3 2026.

## Not done or open

- The theme is not installed on Blogger, as instructed.
- The .life blog still loads `owakas-inpage.js` from the older commit `@372061b` wherever that `<script src>` lives. To use v11 there, point it at the `@5a0c819` URL above.
- No visual screenshot review: there was no headless browser in the sandbox. Layout was checked through jsdom structure, the shop test suite, and computed contrast only.

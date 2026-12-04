# Nexus Logistics libraries (`libs/`)

Design libraries for both Blogger sites. Material Design 3 foundations (tokens, elevation, state layers, type scale, motion) with original styling that evokes classic RPG menus. No game logos, art, fonts or copied assets.

| File | For | What it is |
|---|---|---|
| `gfs.css`, `gfs.min.css` | both | FFX-inspired CSS library: blue gradient menu windows, gold/white text, sphere-grid accents. `.gfs-window .gfs-card .gfs-button .gfs-list .gfs-tabs .gfs-dialog .gfs-chip .gfs-progress .gfs-input` (+ toast, sphere, badge). Light/dark, reduced motion, focus-visible, 44 px targets, WCAG AA. |
| `gundam.js` | .space (menus usable anywhere) | Gundam.js 2.1: every 1.x API plus `Gundam.StartMenu` (touch-safe Start toggle), `Gundam.Sound` (soft gesture-only UI sounds, opt-in speech, master mute), `Gundam.Menu` (FFVIII Garden-style command menu, cursor hand, keyboard/gamepad, submenus, junction slot lists), `Gundam.Dialog`, `Gundam.Toast`. Uses gfs.css tokens when present. |
| `navi-plus.js` | .space | Upgrade layer for `navi.js`: welcome account picker (Jonathan = Rock Man NT, Joel = Proto Man NT, Patrick = Guts Man NT, Alethea = Zero NT) with per-person `nxu_<name>_` saves, Zero.EXE and Roll.EXE, chat personalities, Navi GIF cinema, Firewall Patrol minigame. |
| `ash2k.js` | .life sidebar | ASH2K & MY & WORK Matrix widget for `div#ash2k-host`: training drills + risk notes, single-view client/personal board, checklists with progress. localStorage, Ubuntu Yaru colors, no XP. |
| `eidolons.html` | docs | FFXIV-style dark documentation hub with live demos, the index of every theme XML for both blogs, and the redirect map. |
| `redirects.xml`, `redirects.json` | both | Every post/page URL with its old addresses mapped to the canonical https URL, plus custom redirects to enter in Blogger (not applied). |
| `tools/build-eidolons-data.py` | maintainers | Rebuilds the redirect files and the data embedded in `eidolons.html`. |

## Use from jsDelivr

Pin to a commit SHA so a live theme never changes under you:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@SHA/libs/gfs.min.css">
<script src="https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@SHA/libs/gundam.js"></script>
<script src="https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@SHA/libs/navi-plus.js"></script>  <!-- after navi.js -->
<div id="ash2k-host"></div><script src="https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@SHA/libs/ash2k.js"></script>
```

Inside a Blogger XML theme, keep scripts in CDATA and never write `]]>`.

## Rebuild the docs data

```sh
python3 out/libs/tools/build-eidolons-data.py --repo /path/to/nexus-logistics-clone
```

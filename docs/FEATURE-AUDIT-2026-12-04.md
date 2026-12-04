# Feature audit, Dec 4 2026: fixed vs still open

**Scope.** www.nexuslogistics.space (live v11, built v12.1) and www.nexuslogistics.life (live v3, built v3.1).

**How it was tested.** Real headless Chromium (Playwright) clicked every program, menu, toolbar button, desktop icon, Start item, task-pane panel, gadget and shop control, on desktop (1366×800) and on a phone (390×800, touch).

- **Before:** the live pages, about 300 checks, recorded in `work/audit/*-live-*.json`.
- **After:** the saved live HTML with the v12.1 / v3.1 theme edits applied and the jsDelivr-pinned bundle loaded (`work/audit/v121-final/*.json`).
- Live Blogger was not hammered, and nothing was installed in Blogger.

**Pinned builds tested:**

- .space bundle and theme: `9943971d7d30a8236d9ce0fe2d50be5dfda1ee14`
- .life O'WAKA'S 1.3: `5e1e19c8534fca67be483a216682a08d68db85bc`

## Summary

| | Live before (v11 / v3) | Built after (v12.1 / v3.1) |
|---|---|---|
| .space page errors at load | 0 | 0 |
| .space third-party requests at load | Shopify GraphQL (OPTIONS + POST), 4+ Shopify CDN images, Open-Meteo (429 error) | **0** |
| .space programs that open cleanly | 70 / 70 | 71 / 71 (with Work & Tax Tracker) |
| .space Start menu (Garden, default) | 22 of 24 items could not be clicked (unstyled menu under the window) | 24 / 24 styled and clickable on desktop; 25 / 25 on desktop and phone with the tracker pin |
| Start button on touch | Did not open (Jonathan's recording) | Opens and closes on every tap; outside tap and Escape close it |
| Sound at load / automatic speech | Square-wave beeps; Growth coach spoke by itself on level-up | No sound at load; no automatic speech |
| .life third-party requests at load | Google Fonts, Shopify GraphQL, Shopify CDN images | Google Fonts only |
| O'WAKA'S | Product grid | Item vault: 52 items, 5 compartments, loaded only when opened |

## Fixed

### .space

- **Start menu (Garden).** The shop and the Start menu both used `style#nxs-css`, so the menu CSS never loaded. Items sat unstyled under the Explorer window and timed out on click. Now the menu is styled, sits at z-index 80 above windows, the taskbar and the O'WAKA'S bar, and every item hit-tests and opens its program.
- **Start button.** It is bound through `Gundam.StartMenu.bind`:
  - one toggle per tap, click or Enter
  - outside tap closes it, and so does Escape (focus returns to the button)
  - `aria-expanded` stays in sync
  - it still works with a program window open
  - tip balloons clear when it opens, so they no longer cover Log Off and Turn Off on phones
- **"MIDI tone voice".** This was the Growth coach (`A11Y.gundam.coach`): `speechSynthesis` speaking "Congratulations! You reached Level N…" by itself whenever Mastery XP or Growth XP crossed a level. On top of that, every module beeped with raw square waves through `M_.t`. The recording's audio at 6.5 to 12 s shows speech-like pitch glides of 180 to 360 Hz right after the Mastery XP window. Fixed as follows:
  - no sound at load
  - sounds only right after a tap or key press, as soft sine/triangle tones
  - level-up shows a balloon instead of speaking
  - speech only with the spoken guide on (default off), or when Hear guide or Speak is pressed
  - master mute in the tray (remembered, visible on phones) and in the Tools menu
  - test results: AudioContext created at load 0, oscillators at load 0, automatic speech after a level-up 0, oscillators while muted 0, oscillator types used: sine only
- **Window menu bar.** File no longer opens the Start menu. File, Programs, Shop, Mastery XP, Tools and Help are real drop-down menus (3 to 9 items each) with keyboard and touch support. File > New Notepad document opens Notepad.
- **Help and Support** opens with its topic list instead of an empty window.
- **Toolbar.**
  - Back closes the open program first; the program window covers Back for a mouse, so this was tested through the button.
  - Folders shows and hides the task pane.
  - Home closes programs in place.
- **Address bar.** It is now a real field: typing `calc` and pressing Enter opens Calculator. Go no longer just reloads the home page.
- **Start menu (classic).** E-mail goes to `/p/contact.html` instead of an `alert()`. Wayback opens the Wayback Machine crawler instead of Moarzilla.
- **Page load.**
  - Store policies load only when the shop opens, and are cached for the session.
  - No weather fetch at load. The panel says "not loaded yet" until Use my location or Full radar is pressed.
  - No Storefront call at load. Opening the shop makes 3 Storefront requests.
- **Shop.** The O'WAKA'S item vault shows 52 items in 5 compartments (Key Items 5, Tech & Gaming 8, Batteries 14, Alternators 13, Seating 17), with KPI tiles and a cart.
- **Work & Tax Tracker (new).** `APPS.tracker` opens Jonathan M. Kelly's tracker from GitHub Pages in an XP window, with Open full page, a desktop icon, a Garden pin and an All Programs row. Nothing loads until it is opened.
- **Media deck CAST** on a computer explains that it needs Web Video Caster on a phone and copies the link.
- **Cross-domain redirects.** `/p/portfolio`, `/p/owakas` and `/p/nexus-time-machine` go to nexuslogistics.life.

### .life

- **Activities** now shows the Overview, the Ubuntu behavior; before, it duplicated Gadgets.
- **Dock and gadget index.** TEXAS SCIENTIFICALLY and ARCHIVED POSTS now scroll into view (they failed before).
- **O'WAKA'S 1.3.** Item vault with 52 items, and no Storefront call at load.
- **UBI-HARD weather.** Correct `api.open-meteo.com/v1/forecast` URL. It fetches only when opened, is cached for 30 minutes, and says when live data is unavailable.
- **TV app button** on a computer explains and copies the link. A blocked clipboard no longer raises a page error (re-tested: no errors).
- `/p/nexus-logistics-space.html` redirects to .space.

## Still open

### .space

- **Desktop icons** (My Computer, My Documents, Internet Explorer, Recycle Bin) open their window as designed. The old audit's expectations for keyboard Enter and the Recycle Bin explanation were not re-scored against v12.1 rules.
  - Daily Post lists 0 posts on the test copy. The blog feed isn't reachable from the saved page, so this is not a code fault, but there are still no posts when the blog is empty.
  - The Recycle Bin shows "empty" with no explanation.
- **Garden Help and Support** opens the Nexus Shell `Get-Help` page, not the Help and Support program. The classic menu and the Help menu open the real one.
- **Weather.** "Use my location" showed OFFLINE on live v11 (Open-Meteo 429 from the shared proxy). Not re-verified against the live API.
- **Media dock** (live v11): CAST SAMSUNG TV, TV FULL, collapse and the archive toggle showed no visible effect. Only CAST changed in v12.1; the rest are unchanged.
- **Game sounds in the media gadget** (Godzilla, music notes) now go through `Gundam.Sound` (soft, gesture-only, mute). They no longer use sawtooth or square waves, so they sound gentler than the original.

### .life

- **Google Fonts (Ubuntu)** is still a third-party request at load; it could be self-hosted.
- **POSTER SECTION** in the gadget index points at `#Label1`, which isn't on the page.
- **KONAMI GAMES!** (system buttons, FULL, key legend), **KONAMI RSS!? ALL GAMES** and **ULTRA GODZILLA ULTRA (0/3)** showed no visible effect in the click test. TV mode toggle also showed no effect.
- **Report Abuse** gadget has no content (12 characters).
- **.life gadget games** (Godzilla `sfx`, music player `pNt`) still use raw square/triangle oscillators at gain 0.08 to 0.18. They play only on the visitor's own clicks, but are not yet on `Gundam.Sound` or the master mute.
- **O'WAKA'S in the click test** shows 0 products until it is opened. That is by design in 1.3; the old test expected products at load.

### Both sites

- **v12.1 and v3.1 are not installed on Blogger.** They need Jonathan's go-ahead.
- **Tracker data** lives in `localStorage` for `frionel-loveless.github.io`. It is separate from any copy he opened from another address or browser. The tracker's Export CSV button is the backup.
- **`work/v121/validate.py`** flags escaped entities and `]]>` in a few .life blocks. These are false positives: entity text inside HTML strings, an HTML-escape helper, and Blogger's split-CDATA `]]]]><![CDATA[>` trick. A DOM-based parse plus `node --check` of every inline script passes. The only failure is Blogger's own `<data:post.commentJso/>` template tags.

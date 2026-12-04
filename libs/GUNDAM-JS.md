# Gundam.js 1.1

One classic script (`out/modules/gundam.js`, about 177 KB unminified) that powers the Nexus Logistics desktop: Moarzilla Firafox, the Navis, the Media Deck, and the four-part stack (on-device AI, Workers, the SQLite session database, KimbaLion VirtualBox). It also includes the KimbaLion server, the Nexus Security Lab, and **Gundam.Material**, a Material Design 3 layer.

- Global: `window.Gundam` (the same object is also `window.GUNDAM`, which older modules use).
- Load order in the theme: after `kimbacat.js` and `moarzilla.js`. It also runs on its own in any page.
- Heavy libraries load lazily, only on first use, from keyless CDNs (jsDelivr, unpkg, cdn.emulatorjs.org). Every network call is wrapped in try/catch and returns a friendly message when offline. No keys and no login.
- It never throws on load. Running it twice is a no-op.

| Part | Object | What it does |
|---|---|---|
| AI | `Gundam.ai` | Transformers.js 3 in a module Worker (falls back to the main thread): sentiment, summarize, embeddings, similarity, chat |
| Workers | `Gundam.workers` | Blob-URL worker pool with power plans: Balanced (2), High Performance (1 per core), Over Budget (2x cores + live meter) |
| SQL | `Gundam.sql` | sql.js 1.8 session database. **Hard cap 13,000 rows (tuples) across all tables**, enforced by triggers. Save/open `.sqlite`, autosave to IndexedDB |
| VM | `Gundam.vm` | KimbaLion VirtualBox (v86): Buildroot Linux, FreeDOS, KolibriOS, or your own ISO/IMG |
| Emulator | `Gundam.emu` | EmulatorJS loader for game files you own (no games are included) |
| Server | `Gundam.server` | KimbaLion: a Catalina-style router in a Worker with Python 3 handlers (Pyodide), plus `GET /openapi.json` |
| Security | `Gundam.sec` | Defensive tools: recipes (Base64/hex/URL/HTML/ROT13...), MD5/SHA hashes, password strength, k-anonymity breach check, JWT decode, DNS-over-HTTPS, RDAP, Certificate Transparency, security headers, CVE lookup |
| Material | `Gundam.Material` | Material Design 3 tokens, FFX + dynamic color schemes, and components |
| Navis | `Gundam.navis` | Tomcat.EXE, KimbaCat.EXE, and Zero.EXE personalities (Zero answers the keyword **ONE**) |
| Moarzilla | `Gundam.moarzilla` | about:gundam pages, assistant routing, Material opt-in |
| Media Deck | `Gundam.mediaDeck` | Material opt-in for the sidebar gadget |

## Desktop windows

When the theme's `APPS` and `openApp` exist, Gundam.js adds:

| Key | Window |
|---|---|
| `gundam` | Gundam Center (all tabs) |
| `kimbalion` | KimbaLion VirtualBox tab |
| `sqlcon` | SQL Console tab |
| `apiexplorer` | KimbaLion API Explorer tab |
| `seclab` | Security Lab tab |
| `gmaterial` | Gundam.Material Studio tab |
| `gundamxp` | The older Growth Kernel window, kept if `newapps.js` defined `APPS.gundam` first |

Gundam Center tabs: Overview, AI, Workers, SQL, KimbaLion, API, Security, Navis, Material. The Center is built with Gundam.Material in the FFX scheme.

- `Gundam.mount(elOrId, tab)` mounts the Center anywhere. It returns `{ go(tab), close() }`.
- `Gundam.open(tab)` opens it as a desktop window.
- `window.gundamOpen(tab)` is an inline-onclick-friendly alias.

## Gundam.ai

```js
await Gundam.ai.sentiment('Shipping was fast')   // { label: 'POSITIVE', score, model }
await Gundam.ai.summarize(longText)               // string
await Gundam.ai.embed(['a', 'b'])                 // [[...384 floats], [...]]
await Gundam.ai.similarity('truck', 'lorry')      // cosine, -1..1
await Gundam.ai.chat(systemPrompt, history, msg, { wait: true })  // string or null
Gundam.ai.status(); Gundam.ai.ready(); Gundam.ai.preload(); Gundam.ai.onChange(fn)
```

Models are about 23 to 95 MB each and download on first use. `chat()` resolves to `null` quickly when its model cannot be used, so callers can fall back.

## Gundam.workers

```js
Gundam.workers.setPlan('balanced' | 'high' | 'over')
await Gundam.workers.run(fn, data, { timeout })  // fn runs in a worker (pass a self-contained function)
await Gundam.workers.map(fn, list)
await Gundam.workers.bench()                      // prime-count benchmark
Gundam.workers.stats(); Gundam.workers.meter(); Gundam.workers.shutdown()
```

A runaway job is killed when it times out, and its worker is replaced. Without Worker support, jobs run on the main thread.

## Gundam.sql (13,000-row cap)

```js
await Gundam.sql.exec('CREATE TABLE t (n INT); INSERT INTO t VALUES (1);')  // { results, changes, total, cap, ms, error? }
await Gundam.sql.query('SELECT * FROM t WHERE n > ?', [0])                   // { columns, rows, rowCount, total, cap }
Gundam.sql.usage()        // { total, cap: 13000, pct, savedAt }
Gundam.sql.save()         // downloads gundam-session-<time>.sqlite
await Gundam.sql.load(file); await Gundam.sql.restore(); await Gundam.sql.reset(); await Gundam.sql.sample()
```

- The cap counts rows across all user tables and is enforced by `_nx_cap` triggers.
- An insert that would cross the cap is rolled back whole, with the message "Row cap reached".
- Files over the cap are refused on load.
- The `_nx_cap` table cannot be changed from SQL.

## Gundam.vm / Gundam.emu

```js
Gundam.vm.list; Gundam.vm.select('freedos'); await Gundam.vm.start(screenDiv, memMB)
Gundam.vm.pause(); Gundam.vm.cad(); Gundam.vm.type('ls\n'); await Gundam.vm.saveState(); Gundam.vm.stop()
await Gundam.vm.boot({ onOutput })  // shared machine for other modules: returns the running v86 instance, or null
Gundam.emu.start(containerId, file, core?); Gundam.emu.stop(containerId)
```

`screenDiv` must contain `<div></div><canvas></canvas>`, as v86 expects.

## Gundam.server (KimbaLion)

| Route | What it does |
|---|---|
| `GET /kimbalion/api/health` | Server health |
| `POST /kimbalion/api/py/run` | Runs `{ "code": "..." }` (Python 3) |
| `POST /kimbalion/api/sql/query` | Runs `{ "sql": "...", "params": [] }` |
| `GET\|POST /kimbalion/api/ai/sentiment` | Sentiment of the given text |
| `GET /kimbalion/api/workers/bench?tasks=8` | Worker benchmark |
| `GET /openapi.json` | OpenAPI 3.1 spec, including the KimbaCat `/kimbacat/api/*` routes |

```js
await Gundam.server.request('GET', '/kimbalion/api/health')   // { status, data, ms }
await fetch('/openapi.json')                                    // intercepted in-page (same origin only)
```

The first call downloads Pyodide (about 10 MB).

## Gundam.sec

Every method returns an object. Failures come back as `{ error }`; nothing throws to the caller.

- `recipe(input, ['b64enc', 'hexenc'])`
- `hash(text, 'SHA-256')` and `hashAll(text)`
- `md5(text)`
- `password(pw)`
- `breach(pw)`: only 5 SHA-1 hex characters leave the page
- `jwt(token)`
- `dns(name, type)`
- `rdap(domainOrIp)`
- `certs(domain)`
- `headers(url)`
- `cve('CVE-2021-44228' | 'vendor product' | 'latest')`

## Gundam.navis

```js
Gundam.navis.list()                      // tomcat, kimbacat, zero
await Gundam.navis.talk('zero', 'ONE')   // in-character reply (on-device chat model when loaded, scripted otherwise)
Gundam.navis.state()                     // window.NAVI battle data, when navi.js is loaded
```

## Moarzilla Firafox hooks

`Gundam.moarzilla.hook()` runs automatically once Moarzilla is open.

- **about: pages.** `about:gundam`, `about:sql`, `about:kimbalion`, `about:material`, `about:navis`, `about:gundam-ai`, `about:gundam-security`, and `about:openapi` render the matching Gundam Center tab inside the browser tab.
- **Assistant.** When the Gundam chat model is loaded, `mzfAsk` adds an "On-device Gundam AI" answer. A Copilot command that starts with `gundam` opens about:gundam.
- **Material opt-in.** `Gundam.moarzilla.material(true, 'ffx')` applies Material tokens to `#mzf` and maps Moarzilla's own variables (`--bg`, `--card`, `--ink`, `--mut`, `--line`, `--acc`, `--tab`, `--chip`) to Material roles. `material(false)` removes them. The choice is remembered.

## Media Deck

`Gundam.mediaDeck.material(true, 'ffx')` applies Material tokens to `#ndk-deck` (or `#ndk-c`). `material(false)` removes them. The choice is remembered and restored when the page loads.

---

# Gundam.Material (Material Design 3)

## Principles

- **Scoped.** Every CSS selector starts with a `.gm-` class, so the XP desktop and its windows never change unless you opt in. The stylesheet (`<style id="gm-material-css">`, about 36 KB) is injected once, on first use.
- **No assets.** Icons are inline SVG paths. Fonts use the system stack. `Gundam.Material.loadFont()` optionally adds Roboto Flex from jsDelivr, lazily, and resolves `false` when offline.
- **Reduced motion.** `prefers-reduced-motion: reduce` sets every duration token to 1ms, hides ripple waves, and stops indeterminate animations. `Gundam.Material.setReducedMotion(true | false | null)` overrides it; `null` follows the OS setting.
- **Accessible.** Components use the right roles (switch, progressbar, dialog with `aria-modal` and a focus trap, menu with arrow keys and Escape, navigation with `aria-current`), show visible focus rings, and announce snackbars through a polite live region and `A11Y.say`.

## Apply a theme

```js
Gundam.Material.apply(rootEl, { seed: '#ff6600', mode: 'light' })
Gundam.Material.apply('#panel', { theme: 'ffx' })          // named: ffx, ffx-dark, ffx-light, light, dark, baseline
Gundam.Material.apply(el, { seed, mode: 'auto' })          // follows prefers-color-scheme, live
// options: secondary, tertiary, neutral (hex sources), neutralChroma, surface (paint background),
//          reducedMotion, observe (auto-upgrade added markup), upgrade:false
// returns { root, seed, mode, resolved, scheme, tokens }
Gundam.Material.remove(rootEl)
```

`apply()` writes the color tokens as inline custom properties on the root, adds `gm-root gm-dark|gm-light`, upgrades any `data-gm` markup inside, and fires a `gm-theme` event.

Opt-in helper for other modules:

```js
Gundam.Material.theme('ffx')                     // whole page (html element; tokens only, no visual change)
Gundam.Material.theme('ffx', 'moarzilla')        // #mzf
Gundam.Material.theme('#e91e63', 'mediadeck')    // seed color on the Media Deck
Gundam.Material.untheme('moarzilla')
window.gundamMaterialTheme(name, target)         // inline-onclick alias
```

## Color

### Dynamic schemes

Dynamic schemes use an HCT-like approximation:

- Hue and chroma come from CIELAB LCh, and tone is L*.
- Chroma is shrunk until the color fits sRGB.
- Palettes: primary (seed hue, chroma 48 or more), secondary (chroma 16), tertiary (hue + 60, chroma 24), neutral (4), neutral-variant (8), error.
- Roles use the M3 tones: light primary is P40 and dark is P80, surfaces run N98/N6, the containers N94 to N90 in light and N12 to N22 in dark, and so on.

### FFX scheme

The default FFX scheme is built from deep blue `#3a5bd0` / `#0e1c60`, silver `#c9d6ff`, and gold `#ffe98a`:

- **Dark (default):** surface `#0b1650`, primary silver `#c9d6ff` on `#0e1c60`, primary container `#3a5bd0`, tertiary gold `#ffe98a`.
- **Light:** primary `#3a5bd0`, gold tertiary container.

### Helpers

```js
Gundam.Material.scheme(seed, 'dark')   // { primary, 'on-primary', ..., 'surface-container-highest', outline, ... }
Gundam.Material.palettes(seed); Gundam.Material.tones(seed)
Gundam.Material.color.contrast(a, b)   // WCAG ratio
```

### Color roles

Each role is set as `--gm-sys-color-<role>` and as `--gm-sys-color-<role>-rgb` (r,g,b), so `rgba(var(--gm-sys-color-on-surface-rgb), .38)` works.

| Group | Roles |
|---|---|
| Primary | primary, on-primary, primary-container, on-primary-container |
| Secondary | secondary, on-secondary, secondary-container, on-secondary-container |
| Tertiary | tertiary, on-tertiary, tertiary-container, on-tertiary-container |
| Error | error, on-error, error-container, on-error-container |
| Surfaces | surface, surface-dim, surface-bright, surface-container-lowest, surface-container-low, surface-container, surface-container-high, surface-container-highest, on-surface, surface-variant, on-surface-variant |
| Background | background, on-background |
| Outlines | outline, outline-variant |
| Inverse | inverse-surface, inverse-on-surface, inverse-primary |
| Other | shadow, scrim, surface-tint |

## Other tokens

| Group | Custom properties |
|---|---|
| Shape | `--gm-sys-shape-corner-{none, extra-small 4, small 8, medium 12, large 16, extra-large 28, full}` |
| Type | `--gm-sys-typescale-{display,headline,title,body,label}-{large,medium,small}-{size,line-height,weight,tracking}`, plus utility classes `.gm-type-body-large` and so on |
| Elevation | `--gm-sys-elevation-level0..5`, layered key + ambient shadows; classes `.gm-elevation-0..5` |
| Motion easing | `--gm-sys-motion-easing-{standard, standard-accelerate, standard-decelerate, emphasized, emphasized-decelerate, emphasized-accelerate, linear}` |
| Motion durations | `--gm-sys-motion-duration-{short1..4, medium1..4, long1..4, extra-long1..4}` (50 to 1000 ms) |
| State layers | `--gm-sys-state-{hover .08, focus .10, pressed .10, dragged .16}-opacity` |

`Gundam.Material.tokenNames()` lists all 176. `Gundam.Material.tokens({ seed, mode })` returns names and values.

## Components (JS API)

All component functions return a DOM element (`dialog` and `snackbar` return Promises). Put them inside an applied root. If none exists, FFX tokens are added to `<html>` as variables only.

| Call | Notes |
|---|---|
| `ripple(el)` | Adds a ripple + state layer to any element. Idempotent. `unripple(el)` removes it |
| `button({ label, variant, icon, onClick, disabled, href })` | Variants: `filled`, `tonal`, `elevated`, `outlined`, `text` |
| `iconButton({ icon, label, onClick, selected })` | 40px round |
| `fab({ icon, label, size, variant, onClick })` | Sizes: `small`, `large`. A label makes it extended. Variants: `secondary`, `tertiary`, `surface` |
| `card({ variant, title, subtitle, body, actions, onClick })` | Variants: `elevated`, `filled`, `outlined`. `onClick` makes it focusable with a ripple |
| `chip({ label, type, icon, selected, onClick, onRemove })` | Types: `assist`, `filter` (check icon, `.select(bool)`), `input` (remove button), `suggestion` |
| `switch({ label, checked, onChange })` | `.checked` getter and setter, `role="switch"` |
| `progress({ type, value })` | Types: `linear`, `circular`. `value` 0..1 (or 0..100); `null` means indeterminate. Update with `.set(v)` |
| `textField({ label, variant, value, type, supporting, error, leadingIcon, multiline, onInput, onEnter })` | Variants: `filled`, `outlined`. Floating label. `.value`, `.setError(msg)` |
| `topAppBar({ title, variant, navIcon, onNav, actions, scrollTarget })` | Variants: `small`, `center`, `medium`, `large`. Elevates when `scrollTarget` scrolls |
| `navRail({ items, selected, onSelect, fab })` | 80px rail with pill indicators and arrow-key navigation |
| `navBar({ items, selected, onSelect })` | Items look like `{ id, label, icon }`. `.select(id)` |
| `menu(anchor, items, { onSelect })` | Items look like `{ label, icon, onClick, disabled }` or `'-'`. Closes on outside click, Escape, or Tab |
| `dialog({ headline, body, icon, actions })` | Resolves to the chosen action's value, or `null` on Escape or scrim click. Promise has `.close(v)` |
| `snackbar(text, { action, onAction, close, duration })` | Queued. Resolves to `'action'`, `'dismissed'`, or `'timeout'` |
| `alert(text, headline)`, `confirm(text, headline)` | Dialog shortcuts |
| `icon(name)` | Icon names: `add`, `close`, `check`, `menu`, `search`, `home`, `settings`, `more`, `back`, `star`, `play`, `pause`, `info`, `favorite`, `memory`, `storage`, `shield`, `palette`, `terminal`, `bolt`, `api`. Any other text (such as an emoji) shows as-is |

Overlays (menus, dialogs, snackbars) render in a body-level host that copies the last applied theme, so XP windows with `overflow: hidden` never clip them.

## Components (data attributes)

`Gundam.Material.upgrade(root)` turns markup into components. `apply()` runs it automatically, and `observe(root)` keeps upgrading markup added later. At page load, Gundam.js upgrades any `[data-gm]` it finds.

```html
<div data-gm="theme" data-gm-theme="ffx">               <!-- or data-gm-seed="#ff6600" data-gm-mode="light|dark|auto" -->
  <button data-gm="button" data-gm-variant="tonal">Save</button>
  <button data-gm="fab" data-gm-size="small">+</button>
  <button data-gm="icon-button">⋮</button>
  <div data-gm="card" data-gm-variant="outlined" data-gm-clickable>...</div>
  <span data-gm="chip" data-gm-type="filter" data-gm-selected data-gm-icon="star">Filter</span>
  <span data-gm="switch" data-gm-label="Wi-Fi" data-gm-checked></span>
  <div data-gm="progress" data-gm-type="circular" data-gm-value="0.4"></div>  <!-- omit value for indeterminate -->
  <div data-gm="textfield" data-gm-label="Name" data-gm-variant="outlined" data-gm-supporting="Required"></div>
  <header data-gm="topbar" data-gm-variant="center"><button>≡</button><h2>Title</h2></header>
  <nav data-gm="navbar" data-gm-selected="a"><a data-gm-item="a" data-gm-icon="home">Home</a>...</nav>  <!-- or data-gm="rail"; fires gm-select -->
  <div data-gm="ripple">Any element</div>

  <!-- triggers -->
  <button data-gm-open="#dlg">Open dialog</button>
  <div id="dlg" data-gm="dialog" data-gm-headline="Title" data-gm-actions="Cancel|OK">Body</div>  <!-- fires gm-close {value} -->
  <button data-gm-menu="#mnu">Menu</button>
  <ul id="mnu" data-gm="menu"><li data-gm-icon="search">Track</li><hr><li>Settings</li></ul>  <!-- fires gm-select {value} -->
  <button data-gm-snackbar="Saved" data-gm-action="Undo">Snack</button>
</div>
```

## Demo

`out/pages/gundam-material-demo.html` is standalone, with Gundam.js inlined. It shows:

- the FFX scheme, a seed-color picker, and dark/light and reduced-motion switches
- live role swatches
- every component, through both data attributes and the JS API
- the type scale and elevation levels 0 to 5
- an XP-styled window that stays untouched, plus one button that opts in to a ripple

## Gundam.js 2.1 (Dec 4 2026): `Gundam.StartMenu` and `Gundam.Sound`

PART 10 of `libs/gundam.js` 2.1 (`Gundam.version` is `2.1.0`). The same code ships inside the .space bundle v12.1 as the `gundam-ux` module, where it attaches to the 1.1 `window.Gundam`. It is self-contained: it creates `window.Gundam` if no other part loaded.

Why: Jonathan's screen recording of the live .space site showed a Start button that did not open, and a robotic "voice" made of beeps. The voice was the Growth coach (`A11Y.gundam.coach`): it spoke through `speechSynthesis` by itself whenever a Mastery XP or Growth XP award crossed a level, on top of square-wave beeps from `M_.t` in every module.

The approach was checked with Gemini (`gemini-3.5-flash-lite`, Dec 4 2026). Taken from it: the 10 px drag filter, the capture-phase outside close, Escape returning focus, the click and chime envelopes and gains, the 50 to 100 ms throttle, mute cancelling speech, speech off by default with a local voice in the page language. Changed from it: the toggle listens to `click` only (one event per tap everywhere, and Enter or Space on a `<button>` is a click), never `pointerup` plus `click`, which fire twice. Presses on the button are stopped at window capture so other outside-close handlers can't close and then reopen the menu. Sounds also need a real tap or key press in the last 1.5 seconds, so timers can never make noise.

### `Gundam.StartMenu.bind(button, menu, opts)` returns `unbind()`

| Option | Default | Meaning |
|---|---|---|
| `open()`, `close()` | none | Your own open and close |
| `isOpen()` | menu is visible | Current state |
| `menu` (2nd argument) | | Element, selector, or a function returning the element (for menus that switch, such as Garden or classic) |
| `above` | `[]` | Elements or selectors the menu must sit over (windows, taskbar, shop bar). The menu's z-index is raised above the highest. |
| `zIndex` | `80` | Minimum z-index |
| `keepOpen(target)` | none | Return true for outside presses that must not close it (submenus, dialogs) |
| `sound` | `true` | `Gundam.Sound.click()` on open |
| `onToggle(open)` | none | Called after each change |

Behaviour: one toggle per tap, click, pen press or Enter/Space. A press that moves more than 10 px (a scroll or drag) is ignored, and a second toggle within 120 ms is dropped. A tap outside closes the menu. Escape closes it and returns focus to the button. `aria-expanded` follows the menu, including changes made by other code.

```js
Gundam.StartMenu.bind(document.querySelector('#start'), '#start-menu', {
  open: () => menu.hidden = false, close: () => menu.hidden = true, isOpen: () => !menu.hidden,
  above: ['#app-window', '.shop-bar', 'footer']
});
```

### `Gundam.Sound`

| Call | What it does |
|---|---|
| `click({freq, gain})` | Soft click: sine 400 to 200 Hz, attack 2 ms, decay 28 ms, release 10 ms, peak 0.05, low-pass 800 Hz, 50 ms throttle |
| `chime({freq, gain, third})` | Gentle chime: triangle C5 plus a softer E5, attack 10 ms, decay 100 ms to 0.01, release 150 ms, peak 0.08, low-pass 1200 Hz, 100 ms throttle |
| `tone(freqs, dur, {type, gain})` | Drop-in for old `beep(freqs, dur, type, gain)`: sine or triangle only, up to 3 notes, 110 to 1400 Hz, 30 to 350 ms, peak 0.01 to 0.05, low-pass 1500 Hz |
| `speak(text, {explicit, rate, pitch, lang})` | `speechSynthesis`, only when the spoken guide is on, or with `explicit: true` right after the visitor pressed a speak button. Picks a local voice in the page language. Cancels what was speaking. |
| `speech(on?)`, `speechOn` | Spoken guide on or off (toggle with no argument). Off by default, remembered as `gd_speech`. |
| `mute(on?)`, `muted` | Master mute (toggle with no argument), remembered as `gd_sound_muted`. Muting cancels speech and suspends audio. |
| `bindMuteButton(btn)` | Turns a tray button into the master mute with 🔊/🔇, `aria-pressed` and a label |
| `onChange(fn)` | `fn({muted, speech})` after each change; returns an unsubscribe |
| `stopSpeech()` | Cancels speech |

Rules it keeps: no sound at page load, ever. The `AudioContext` is created or resumed only right after a real tap or key press. Every sound goes through one master gain. Nothing throws.

### How the .space bundle v12.1 uses them (`v121ux` module)

- The taskbar Start button (`tgM()` markup) is bound with `Gundam.StartMenu.bind`. It drives the Garden menu (`nxsOpen`/`nxsClose`) or the classic or era menu (`nxEraStart`), and sits above `#xw`, the O'WAKA'S bar and the taskbar.
- `M_.t` (every module's beep) is replaced with `Gundam.Sound.tone`. The theme's boot chord is removed, and its media-gadget `tone()` goes through `Gundam.Sound` too.
- `A11Y.gundam.coach` speaks only when the spoken guide is on, or when the visitor presses Hear guide. Otherwise a level-up shows a balloon. `A11Y.read` (the Speak button) respects the master mute.
- The tray speaker `#nx-tr-vol` is the master mute. Tools menu: "Turn the spoken guide on/off" and "Mute all sound".

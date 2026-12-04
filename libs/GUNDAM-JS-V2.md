# Gundam.js 2.0 changelog

File: `libs/gundam.js` (repo) / `out/libs/gundam.js` (project). The 1.x source in `out/modules/gundam.js` is unchanged.

## Compatibility

- Every 1.x API is kept with the same names and behavior: `Gundam.ai`, `workers`, `sql`, `vm`, `emu`, `server`, `sec`, `Material` (alias `material`), `navis`, `mediaDeck`, `moarzilla`, `center`, `open(tab)`, `mount(el, tab)`, `cdn`, `status()`, plus the globals `window.GUNDAM`, `window.gundamOpen`, `window.gundamMaterialTheme` and the desktop windows `gundam`, `kimbalion`, `sqlcon`, `apiexplorer`, `seclab`, `gmaterial` (`gundamxp` kept when `newapps.js` defined it first).
- `Gundam.version` / `__v` is now `2.0.0`. `status()` also reports `menu: true`.
- Load guard: 1.x skipped itself when any Gundam with `Material` was present. 2.0 skips only when a 2.x copy is already loaded, so 2.0 can replace a 1.1 that loaded first (both then run their boot; harmless, but load only one copy in a theme). A 1.1 file loaded *after* 2.0 skips itself.
- Still one classic script: no modules, no `]]>`, raw `&&` / `<` / `>`, every fetch inside try/catch, never throws on load. Passes `node --check`.

## Added: PART 9, Garden menu system (FFVIII-style)

### `Gundam.Menu.create(target, options)` (alias `Gundam.Garden.create`)

Command menu in a blue gradient window with an animated cursor hand (original SVG).

- Keys: arrows or W/S move, Right / Enter / Space open or select, Left / Esc / Backspace go back, Home / End.
- Gamepad: d-pad and left stick move, A = Enter, B = Esc (shared `requestAnimationFrame` poller, only while a menu exists; only acts when the menu has focus unless `globalPad: true`).
- Mouse and touch: hover moves the cursor, click selects. Rows are 44 px tall.
- Submenus: an item with `items: [...]` opens a second pane beside the first (the earlier pane stays visible, dimmed cursor).
- Junction-style slot lists: an item with `junction: { slots: [{ name, value }], options: [...], unique?: true, onChange(slots, slot) }` opens a slot list; Enter on a slot opens the options with a "(remove)" entry. With `unique` (default) an option already used in another slot is shown unavailable.
- Options: `title`, `items`, `onSelect(item, menu, path)`, `onBack(menu)`, `onClose(menu)`, `closeOnBack`, `help` (key hints, default on), `gamepad` (default on), `sound` (uses the desktop `M_.t` beeper when present), `autofocus`, `label`.
- Returns `{ el, open(items?), close(), focus(), move(d), select(i), back(), key(name), setItems(items), path(), state(), destroy() }`.
- Accessibility: `role="application"` container with `aria-activedescendant`, `role="menu"` lists, `menuitem` / `menuitemradio` rows, `aria-disabled`, `aria-haspopup`, and a polite live region that reads the current row; desktop `A11Y.say` is not spammed.

### `Gundam.Dialog(options)` -> Promise

`{ title, body | html, input?: { value, placeholder, type, label }, actions: [{ label, value, primary }], dismissible, cancelValue, role }`. Focus is trapped while open and returned afterwards; Esc and scrim click cancel.
Shortcuts: `Gundam.Dialog.alert(body, title)` -> `true`, `.confirm(body, title)` -> `true | false`, `.prompt(body, value, title)` -> `string | null`.

### `Gundam.Toast(message, options)`

Snackbar at the bottom center: `{ action, onAction, timeout (4000), dismiss (true), max (3) }`. Returns `{ close(), el }`. Container is a polite live region.

### Styling

Injects one `<style id="gd-v2-css">` (prefix `.gd-`). Every color, radius, shadow and focus ring reads a `--gfs-*` token from `libs/gfs.css` with a built-in fallback, so the menus match gfs.css when it is loaded and still look right when it is not. Honors `prefers-reduced-motion`.

`Gundam.menuCss` exposes the CSS string; `Gundam.Menu.hand` is the cursor SVG; `Gundam.Menu.gamepad.subscribe(fn)` lets other code receive the same gamepad key events.

## 2.1.0 (Dec 4 2026): PART 10, `Gundam.StartMenu` and `Gundam.Sound`

- `Gundam.StartMenu.bind(button, menu, opts)`: a touch-safe Start or menu toggle. One toggle per tap, click or Enter/Space, drags ignored, outside tap and Escape close it, `aria-expanded` kept in sync, z-index raised above the given elements. Returns `unbind()`.
- `Gundam.Sound`: `click`, `chime`, `tone`, `speak`, `speech`, `mute`, `bindMuteButton`, `onChange`, `stopSpeech`. Soft enveloped sine and triangle sounds that play only right after a user gesture. Speech is opt-in, and the master mute is remembered.
- `Gundam.version` is `2.1.0`. Every 1.x and 2.0 API is unchanged. Full reference: `libs/GUNDAM-JS.md`.

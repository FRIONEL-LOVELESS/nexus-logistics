import os, re, sys, subprocess, json
# merge_v12_1 (Dec 4 2026): copy of merge_v12.py plus the v12.1 patches (PATCHES121) and modules owkvault + v121,
# gundam-ux (Gundam.js 2.1 PART 10: Gundam.StartMenu + Gundam.Sound) and v121ux (Start button + sound fixes).
# merge_v12 (Dec 3 2026): bundle-only build for the .space theme v12.
# Reads out/modules/*.js (never edits them), applies the v12 patches below in memory (each asserted),
# renames with out/rename.py, checks, then minifies (whitespace and comments only: no mangling, no
# compression, so inline onclick globals and Annex-B block functions keep their names).
# Writes: work/v12/nexus-modules-v12.src.js (readable) and out/nexus-modules-v12.js (minified, ships).
# Never touches out/merge.py, out/nexus-modules.js, out/*.xml or any .life file.
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
D = os.path.join(ROOT, 'out')
ORDER = ['games', 'web', 'dev', 'newapps', 'tdd', 'blogspot', 'moarzilla', 'navi', 'kimbacat', 'distros', 'eras', 'enhance', 'nxshell', 'gundam', 'gundam-ux', 'owkvault', 'nxshop', 'mastery', 'pibench', 'a11ymedia', 'v121', 'v121ux', 'tracker']
EXTRA = os.path.join(HERE, 'v12', 'modules')
EXTRA121 = os.path.join(HERE, 'v121', 'modules')   # v12.1 modules: owkvault (shop vault view), v121 (audit fixes)   # v12-only modules (a11ymedia: captions + alt text)
TERSER = os.environ.get('TERSER', '/tmp/v12tools/node_modules/.bin/terser')

PATCHES = {
  'web': [
    # weather asks for the location only when the user clicks (or when permission was already granted)
    ("    async refresh() {", "    async refresh(geo) {"),
    ("      setT('sb-w-status', 'LOCATING'); ", "      setT('sb-w-status', geo === true ? 'LOCATING' : 'LOADING');"),
    ("        const pos = await getPos();",
     "        let useGeo = geo === true;\n        if (!useGeo) { try { if (navigator.permissions && navigator.permissions.query) { const st = await navigator.permissions.query({ name: 'geolocation' }); useGeo = !!st && st.state === 'granted'; } } catch (_) {} }\n        const pos = useGeo ? await getPos() : null;"),
    ("    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');\n    f.setAttribute('allowfullscreen', '');", "    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');"),
    # YouTube player: English captions on, and a description for the Transcript toggle
    ("'?enablejsapi=1&rel=0&modestbranding=1&playsinline=1' + (silent ? '' : '&autoplay=1') + origin;",
     "'?enablejsapi=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=1&cc_lang_pref=en' + (silent ? '' : '&autoplay=1') + origin;\n    f.title = 'Video: ' + YT_TRACKS[i].title; f.setAttribute('data-nx-desc', 'Video: ' + YT_TRACKS[i].title);"),
  ],
  'blogspot': [
    # allow="... fullscreen" already grants fullscreen; the legacy attribute only adds a console warning
    ("      f.setAttribute('allowfullscreen', '');\n      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');", "      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');"),
  ],
  'enhance': [
    # Start menu is a labelled dialog of buttons (no menu role without menuitem children)
    ("st.setAttribute('aria-haspopup', 'menu');", "st.setAttribute('aria-haspopup', 'dialog');"),
    ("it.setAttribute('data-nx-dp', '1'); it.setAttribute('role', 'menuitem');", "it.setAttribute('data-nx-dp', '1'); it.setAttribute('role', 'button');"),
    ("ex.setAttribute('role', 'menuitem');", "ex.setAttribute('role', 'button');"),
    ("if (!m.getAttribute('role')) m.setAttribute('role', 'menuitem');", "if (!m.getAttribute('role')) m.setAttribute('role', 'button');"),
    # stub sweep reads only plain data properties of window (reading getters such as window.fence logs a Chrome deprecation)
    ("Object.keys(W).forEach((k) => { try { if (k !== 'initSql' && isStub(W[k])) {", "Object.keys(W).forEach((k) => { try { const pd = Object.getOwnPropertyDescriptor(W, k); if (!pd || !('value' in pd)) return; if (k !== 'initSql' && isStub(W[k])) {"),
  ],
  'nxshell': [
    ("it.className = 'menu-item font-bold text-indigo-900'; it.setAttribute('role', 'menuitem');", "it.className = 'menu-item font-bold text-indigo-900'; it.setAttribute('role', 'button');"),
  ],
  'nxshop': [
    # product photos: alt = product title + short description (about 125 characters)
    ("  function img(url, w) {", "  function altOf(p, extra) { var d = String((p && p.description) || '').replace(/\\s+/g, ' ').trim(), t = String((p && p.title) || 'Product'); var s = t + (d ? '. ' + d : '') ; if (s.length > 125) { s = s.slice(0, 124); var k = s.lastIndexOf(' '); s = (k > 80 ? s.slice(0, k) : s) + '\u2026'; } return s + (extra || ''); }\n  function img(url, w) {"),
    ("'<img class=\"nxs-thumb\" src=\"' + esc(img(im.url, 400)) + '\" alt=\"\" loading=\"lazy\">'", "'<img class=\"nxs-thumb\" src=\"' + esc(img(im.url, 400)) + '\" alt=\"' + esc(altOf(p)) + '\" loading=\"lazy\">'"),
    ("alt=\"' + esc(im.altText || (p.title + ', photo ' + (i + 1) + ' of ' + images.length)) + '\"", "alt=\"' + esc(im.altText || altOf(p, ' (photo ' + (i + 1) + ' of ' + images.length + ')')) + '\""),
    ("(im ? '<img src=\"' + esc(img(im.url, 160)) + '\" alt=\"\">' : '<span></span>')", "(im ? '<img src=\"' + esc(img(im.url, 160)) + '\" alt=\"' + esc(altOf(pr)) + '\">' : '<span></span>')"),
    # prices always carry the currency code (USD) next to the symbol
    ("    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: m.currencyCode || 'USD' }).format(n); } catch (e) { return '$' + n.toFixed(2); }",
     "    var cc = m.currencyCode || 'USD';\n    try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cc }).format(n) + ' ' + cc; } catch (e) { return '$' + n.toFixed(2) + ' ' + cc; }"),
    # v12: the shop lives in the XP task pane (#nx-shop-host) as an in-flow gadget; phones get the bottom sheet, folded to its peek bar
    ("""      var tb = document.querySelector('footer.fixed') || document.querySelector('[data-nx-taskbar]');
      API.setInset(tb ? (tb.offsetHeight || 32) : 32); /* XP taskbar is 32px (h-8); the gadget stops above it */
      API.mount(document.body, 'pinned');""",
     """      var tb = document.querySelector('[data-nx-taskbar]') || document.querySelector('footer.fixed');
      var coarse = false; try { coarse = window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
      API.setInset(coarse ? 44 : (tb ? (tb.offsetHeight || 30) : 30)); /* XP taskbar: 30px, 44px on touch; the sheet stops above it */
      var host = document.getElementById('nx-shop-host');
      var shell = document.body.classList.contains('nx-mobile');
      if (host && (!shell || isPhone())) {
        var fresh = lsGet(LS_STATE + '_gadget') == null;
        var v = API.mount(host, 'gadget');
        if (v && fresh && isPhone()) v.setState('collapsed', true);
      } else API.mount(document.body, 'pinned');"""),
    ("lives in the pinned panel on the right edge of the desktop (the bottom sheet on phones). It never closes; it only folds down to a slim rail.",
     "lives in the task pane on the left of the Nexus Logistics Space window (the bottom sheet on phones). It never closes; it only folds down."),
    ("onclick='nxshopExpand()'>Show the shop</button>", "onclick='nxshopExpand(); cls(); if (window.nxV12) nxV12.focusShop()'>Show the shop</button>"),
  ],
}

PATCHES121 = {
  'nxshell': [
    # Work & Tax Tracker pinned in the Garden Start menu (APPS.tracker comes from the tracker module, loaded later)
    ("    l.push({ t: 'Nexus PowerShell', d: 'NX:\\\\ drive explorer and console', i: '⌨', bold: true, big: true, run: () => W.nxsExplore(null) });",
     "    l.push({ t: 'Nexus PowerShell', d: 'NX:\\\\ drive explorer and console', i: '⌨', bold: true, big: true, run: () => W.nxsExplore(null) });\n    if (A.tracker) l.push({ t: 'Work & Tax Tracker', d: 'Jobs, taxes and SAM.gov', i: '📋', bold: true, big: true, run: () => W.openApp('tracker') });"),
    ("  const PIN = ['moarzilla', 'ie'];", "  const PIN = ['moarzilla', 'ie', 'tracker'];"),
    # the shop also used style#nxs-css, so the Start menu CSS never loaded (menu rendered unstyled, under the window)
    ("const ensureCss = () => { if (!g$('nxs-css')) { const st = D.createElement('style'); st.id = 'nxs-css';", "const ensureCss = () => { if (!g$('nxsh-css')) { const st = D.createElement('style'); st.id = 'nxsh-css';"),
  ],
  'enhance': [
    # desktop icons: Enter opened the window and the key's own click hid it again
    ("onkeydown=\\\"if(event.key==='Enter'){\" + x[2] + \"}\\\"", "onkeydown=\\\"if(event.key==='Enter'||event.key===' '){event.preventDefault();\" + x[2] + \"}\\\""),
    ("(f === 'recycle' ? 'The Recycle Bin is empty.' : 'This folder is empty.')", "(f === 'recycle' ? 'The Recycle Bin is empty.<br><span style=\"font-size:11px\">Programs here save to this browser only. When you delete a file in Notepad, WordPad or Paint it is removed for good, so nothing waits in the Recycle Bin.</span>' : 'This folder is empty.')"),
    # own feed: load when the Daily Post is opened, not 3 s after every page load
    ("    try { if (/^https?:$/.test(location.protocol)) setTimeout(() => { DP.load().then(() => { if (E.exp && E.exp.path[E.exp.path.length - 1] === 'dailypost') E.exp.go(E.exp.path, true, true); }); }, 3000); } catch (e) {}\n", "    /* v12.1: the post feed loads when the Daily Post is opened (no fetch at page load) */\n"),
    ("rd.innerHTML = DP.loading ? '<p>⏳ Fetching the latest post…</p>' : \"<h2>Daily Post</h2><div class='meta'>Nexus Logistics</div><p>The daily post appears here when this theme runs on the blog itself. Each new post published to the blog shows up at the top, and older ones move to the Archive.</p>",
     "rd.innerHTML = DP.loading ? '<p>⏳ Fetching the latest post…</p>' : \"<h2>Daily Post</h2><div class='meta'>Nexus Logistics</div>\" + (DP.err ? \"<p>The post list could not be loaded right now. Press Refresh to try again.</p>\" : \"<p>No posts have been published on Nexus Logistics Space yet. New posts show up here as soon as they go live, newest first.</p><p><a href='https://www.nexuslogistics.life/' target='_blank' rel='noopener'>Read the latest posts on Nexus Logistics Life ↗</a></p>\") + \""),
  ],
  'web': [
    ("  window.GPS_WEATHER = {", "  /* v12.1: one forecast per place per 30 minutes per visit (sessionStorage) */\n  const wxKey = (a, b) => 'nx_wx_' + (+a).toFixed(2) + '_' + (+b).toFixed(2);\n  const wxGet = (a, b) => { try { const c = JSON.parse(sessionStorage.getItem(wxKey(a, b)) || 'null'); return c && c.t > Date.now() - 1800000 ? c.d : null; } catch (_) { return null; } };\n  const wxPut = (a, b, d) => { try { sessionStorage.setItem(wxKey(a, b), JSON.stringify({ t: Date.now(), d: d })); } catch (_) {} };\n  window.GPS_WEATHER = {"),
    ("        const d = await getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + this.lat.toFixed(4)", "        const d = wxGet(this.lat, this.lon) || await getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + this.lat.toFixed(4)"),
    ("        const c = d.current || {};\n        const w = WMO[c.weather_code]", "        wxPut(this.lat, this.lon, d);\n        const c = d.current || {};\n        const w = WMO[c.weather_code]"),
    ("        setT('sb-w-status', 'OFFLINE');\n        setT('sb-w-cond', 'Condition: weather service unreachable');",
     "        const busy = /HTTP 429/.test(String(e && e.message));\n        setT('sb-w-status', busy ? 'BUSY' : 'OFFLINE');\n        setT('sb-w-cond', busy ? 'Condition: the free weather service is busy. Try again in a minute.' : 'Condition: weather service unreachable');"),
  ],
  'nxshop': [
    # API on need: no Storefront call when a view mounts; OWKVault.ensure() loads on the visitor's action
    ("      if (Store.status === 'idle') { Store.load(); Store.loadCart(); }\n      return v;", "      /* v12.1: products load on the visitor's action (OWKVault.ensure), never at mount */\n      return v;"),
    ("    expand: function () { Views.list.forEach(function (v) { v.setState('expanded'); }); },", "    expand: function () { if (window.OWKVault) window.OWKVault.open(); Views.list.forEach(function (v) { v.setState('expanded'); }); },"),
    ("    reload: function () { return Promise.all([Store.load(), Store.loadCart()]); },", "    reload: function () { return Promise.all([Store.load(), Store.loadCart()]); },\n    ensure: function () { return window.OWKVault ? window.OWKVault.ensure(true) : Promise.all([Store.load(), Store.loadCart()]); },"),
    # .space boot: the item vault lives in the task pane host; nothing is fetched until it is opened
    ("""      if (host && (!shell || isPhone())) {
        var fresh = lsGet(LS_STATE + '_gadget') == null;
        var v = API.mount(host, 'gadget');
        if (v && fresh && isPhone()) v.setState('collapsed', true);
      } else API.mount(document.body, 'pinned');""", """      if (host && window.OWKVault) { injectCss(); window.OWKVault.mount(host, { site: 'space' }); }
      else if (host) API.mount(host, 'gadget');
      else API.mount(document.body, 'pinned');"""),
  ],
}

def patch(name, js):
    for old, new in PATCHES.get(name, []) + PATCHES121.get(name, []):
        n = js.count(old)
        assert n == 1, '%s: patch target found %d times: %s' % (name, n, old[:90])
        js = js.replace(old, new)
    return js

mods = ''
for m in ORDER:
    p = os.path.join(D, 'modules', m + '.js')
    if not os.path.exists(p): p = os.path.join(EXTRA, m + '.js')
    if not os.path.exists(p): p = os.path.join(EXTRA121, m + '.js')
    js = patch(m, open(p, encoding='utf-8').read())
    assert ']]>' not in js, m
    mods += '\n    /* ===== MODULE: %s ===== */\n    try {\n%s\n    } catch (e) { console.warn("module %s failed", e); }\n' % (m, js, m)
    print('included', m, '(patched)' if m in PATCHES else '')
refresh = '''
    /* ===== refresh Start menu with module apps ===== */
    try { const NX_ML = document.getElementById('ml') || document.getElementById('all-progs-menu');
      if (NX_ML) Object.entries(APPS).forEach(([k, a]) => { if (NX_ML.innerHTML.indexOf('openApp("' + k + '")') >= 0 || NX_ML.innerHTML.indexOf("openApp('" + k + "')") >= 0) return;
        NX_ML.insertAdjacentHTML('beforeend', "<button class='w-full text-left p-1.5 hover:bg-[#316ac5] hover:text-white rounded text-slate-900 font-bold flex items-center justify-between' onclick='openApp(\\"" + k + "\\")'><span>" + a.t + "</span><span class='text-[10px] text-slate-600 font-mono font-normal'>[" + a.l + "]</span></button>"); });
    } catch (e) { console.warn('menu refresh', e); }
'''
SRC = os.path.join(HERE, 'v121', 'nexus-modules-v12.1.src.js')
BUNDLE = os.path.join(D, 'nexus-modules-v12.1.js')
head = '/* Nexus Logistics Space module bundle v12.1 (Dec 4 2026). Readable source: work/v121/nexus-modules-v12.1.src.js, built by work/merge_v12_1.py */\n'
open(SRC, 'w', encoding='utf-8').write(mods + refresh)
subprocess.run([sys.executable, os.path.join(D, 'rename.py'), SRC], check=True)
s = open(SRC, encoding='utf-8').read()
assert ']]>' not in s
r = subprocess.run(['node', '--check', SRC], capture_output=True, text=True)
assert r.returncode == 0, r.stderr[:800]
# minify: whitespace + comments only
r = subprocess.run([TERSER, SRC, '--format', 'comments=false', '-o', BUNDLE + '.tmp'], capture_output=True, text=True)
assert r.returncode == 0, r.stderr[:800]
b = head + open(BUNDLE + '.tmp', encoding='utf-8').read(); os.remove(BUNDLE + '.tmp')
assert ']]>' not in b
open(BUNDLE, 'w', encoding='utf-8').write(b)
r = subprocess.run(['node', '--check', BUNDLE], capture_output=True, text=True)
assert r.returncode == 0, r.stderr[:800]
low = b.lower()
for w in ['microsoft', 'google', 'yandex', 'firefox', 'chrome']:
    hits = [mm.start() for mm in re.finditer(w, low)]
    print('name check', w, len(hits))
print('src bytes', len(s.encode('utf-8')), 'min bytes', len(b.encode('utf-8')))

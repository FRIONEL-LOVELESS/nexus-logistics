/* =====================================================================
   NXSHELL MODULE v2: Nexus XP SP4 Start menu (Garden look) + Nexus
   PowerShell + NX:\ drive explorer
   - Replaces the classic Start menu at runtime. Behaves like the Nexus XP
     SP4 Start menu (pinned + recent programs on the left, places on the
     right, All Programs cascade, Log Off / Turn Off Computer, XP keyboard
     and mouse model). Only the look changes: slate gray-blue beveled outer
     frame, deep-blue translucent inner panels with silver borders and gold
     labels, MD3 elevation/state layers/ripple/easing, gloss + shimmer.
   - Classic menu toggle: localStorage nx_startmenu = 'garden' | 'classic'
     (default garden); Start Menu Style cascade; Set-StartMenu cmdlet.
   - One virtual drive NX:\ with Apps\, Server\, Linux\, Python\.
   - Nexus PowerShell console + explorer in the window app APPS.nxshell.
   Public: window.NXS, nxsOpen, nxsClose, nxsToggle, nxsSetMenu, nxsRun,
   nxsExplore, nxsRunDialog, nxsTurnOff.
   Keyless network only (raw.githubusercontent.com, api.github.com,
   cdn.jsdelivr.net for Pyodide); every fetch in try/catch.
   ===================================================================== */
(function () {
  if (window.NXS && window.NXS.__v) return;
  const D = document, W = window;
  const g$ = (id) => D.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&' + 'amp;', '<': '&' + 'lt;', '>': '&' + 'gt;', '"': '&' + 'quot;', "'": '&' + '#39;' }[c]));
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const AP = () => { try { return typeof APPS === 'undefined' ? {} : APPS; } catch (_) { return {}; } };
  const openA = (k) => { try { if (typeof W.openApp === 'function') W.openApp(k); else openApp(k); } catch (e) { console.warn('nxshell: openApp ' + k, e); } };
  const ST = {
    mode: (function () { try { return localStorage.getItem('nx_startmenu') === 'classic' ? 'classic' : 'garden'; } catch (_) { return 'garden'; } })(),
    sound: lsGet('nx_nxs_sound', true) !== false
  };
  const beep = (f) => { if (!ST.sound) return; try { M_.t([f || 880], 0.035, 'square', 0.012); } catch (_) {} };
  const PY_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/';
  const GH_API = 'https://api.github.com/repos/FRIONEL-LOVELESS/nexus-logistics/contents/';
  const KC_RAW = 'https://raw.githubusercontent.com/FRIONEL-LOVELESS/nexus-logistics/main/nexus-logistics.space/kimbacat-server/';
  const START_RE = /^\s*tgM\(\)\s*;?\s*$/;

  /* ------------------------------------------------------------------
     Icons
  ------------------------------------------------------------------ */
  const ICO = [[/kimba|tomcat|servlet|server/i, '🐈'], [/sql|\bdb\b|database|access/i, '🗄'], [/ubuntu|dragora|linux|bash|distro/i, '🐧'], [/python|pyodide/i, '🐍'],
    [/shell|\bcmd\b|\bps\b|terminal|console/i, '⌨'], [/steam|godot|pinball|mines|solitaire|pac|game|navi|\bpet\b|gundam/i, '🎮'], [/moarzilla|\bie\b|explorer|web|internet|wayback/i, '🌐'],
    [/paint|sprite|draw/i, '🎨'], [/note|word|pad|office|sheet|excel|slides/i, '📝'], [/calc/i, '🧮'], [/weather/i, '⛅'], [/blog|post/i, '📰'], [/setting|personal|panel|a11y|variant/i, '⚙']];
  const appIcon = (k, a) => { const s = k + ' ' + ((a && a.t) || '') + ' ' + ((a && a.l) || ''); for (let i = 0; i < ICO.length; i++) if (ICO[i][0].test(s)) return ICO[i][1]; return '🪟'; };
  const fileIcon = (n) => /\.java$/i.test(n) ? '☕' : /\.json$/i.test(n) ? '🧾' : /\.md$/i.test(n) ? '📘' : /\.xml$/i.test(n) ? '📑' : /\.html?$/i.test(n) ? '🌐' : /\.sh$/i.test(n) ? '⌨' : /^Dockerfile$/i.test(n) ? '🐳' : /\.py$/i.test(n) ? '🐍' : /\.js$/i.test(n) ? '📜' : '📄';

  /* ------------------------------------------------------------------
     NX:\ virtual drive
     node = { n: name, k: dir|app|file|api|py|cmd|set|up, i: icon, t: title,
              d: description, kids: array|fn, get: async fn -> text, app: key }
  ------------------------------------------------------------------ */
  const appNode = (k) => { const a = AP()[k] || {}; return { n: k, k: 'app', i: appIcon(k, a), t: a.t || k, d: (a.l ? a.l + ' · ' : '') + 'App [' + k + '] · Enter launches', app: k }; };
  const allApps = () => Object.keys(AP()).sort((x, y) => String((AP()[x] || {}).t || x).localeCompare(String((AP()[y] || {}).t || y))).map(appNode);
  const appsWhere = (re, not) => allApps().filter(n => re.test(n.n + ' ' + n.t + ' ' + n.d) && !(not && not.indexOf(n.n) >= 0));
  const offNode = (msg) => ({ n: 'module-offline.txt', k: 'file', i: '⚠', d: msg, get: () => 'module offline: ' + msg });

  // kimbacat-server source tree (Tomcat/KimbaCat 10.1 Maven project, out/kimbacat-server)
  const KC_FILES = [[".gitignore", 29], ["Dockerfile", 500], ["README.md", 3684], ["pom.xml", 1784], ["src/main/java/com/nexuslogistics/kimbacat/Api.java", 4006], ["src/main/java/com/nexuslogistics/kimbacat/AppsServlet.java", 1354], ["src/main/java/com/nexuslogistics/kimbacat/ChipsServlet.java", 1865], ["src/main/java/com/nexuslogistics/kimbacat/CorsFilter.java", 1262], ["src/main/java/com/nexuslogistics/kimbacat/EchoServlet.java", 1423], ["src/main/java/com/nexuslogistics/kimbacat/HealthServlet.java", 1104], ["src/main/java/com/nexuslogistics/kimbacat/IndexServlet.java", 3896], ["src/main/java/com/nexuslogistics/kimbacat/NaviServlet.java", 2752], ["src/main/java/com/nexuslogistics/kimbacat/PostsServlet.java", 4827], ["src/main/java/com/nexuslogistics/kimbacat/WeatherServlet.java", 4173], ["src/main/resources/apps.json", 5238], ["src/main/resources/chips.json", 3617], ["src/main/webapp/WEB-INF/web.xml", 570], ["src/main/webapp/index.html", 1414], ["start.sh", 222]];
  const KC_EMBED = {"Dockerfile": "# Build:  docker build -t kimbacat .\n# Run:    docker run -p 8080:8080 kimbacat   ->  http://localhost:8080/kimbacat/api/health\nFROM maven:3.9-eclipse-temurin-17 AS build\nWORKDIR /src\nCOPY pom.xml .\nCOPY src ./src\nRUN mvn -q -B package\n\nFROM tomcat:10.1-jre17\nRUN rm -rf /usr/local/tomcat/webapps/*\nCOPY --from=build /src/target/kimbacat.war /usr/local/tomcat/webapps/kimbacat.war\nCOPY start.sh /usr/local/bin/start.sh\nRUN chmod +x /usr/local/bin/start.sh\nEXPOSE 8080\nCMD [\"/usr/local/bin/start.sh\"]\n", "start.sh": "#!/bin/sh\n# Free hosts often pass the port in $PORT. Point Tomcat's HTTP connector at it (default 8080).\nPORT=\"${PORT:-8080}\"\nsed -i \"s/port=\\\"8080\\\"/port=\\\"$PORT\\\"/\" /usr/local/tomcat/conf/server.xml\nexec catalina.sh run\n", ".gitignore": "target/\n*.class\n.idea/\n*.iml\n", "src/main/webapp/WEB-INF/web.xml": "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<web-app xmlns=\"https://jakarta.ee/xml/ns/jakartaee\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"https://jakarta.ee/xml/ns/jakartaee https://jakarta.ee/xml/ns/jakartaee/web-app_6_0.xsd\"\n         version=\"6.0\" metadata-complete=\"false\">\n  <display-name>KimbaCat Open-API</display-name>\n  <!-- Servlets and the CORS filter are registered with @WebServlet / @WebFilter annotations. -->\n  <welcome-file-list>\n    <welcome-file>index.html</welcome-file>\n  </welcome-file-list>\n</web-app>\n"};
  const kcGet = async (p) => {
    if (KC_EMBED[p] != null) return KC_EMBED[p];
    try {
      const r = await fetch(KC_RAW + p.split('/').map(encodeURIComponent).join('/'));
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const t = await r.text();
      return t || '(empty reply from GitHub for ' + p + ')';
    } catch (e) { return 'module offline: could not fetch kimbacat-server/' + p + ' from GitHub (' + (e && e.message || e) + ').\nThe same project is in the repo under nexus-logistics.space/kimbacat-server.'; }
  };
  const kcTree = () => {
    const root = { n: 'kimbacat-server', k: 'dir', i: '🐈', d: 'Tomcat/KimbaCat 10.1 Maven project (Java servlets, Dockerfile)', kids: [] };
    const dirs = { '': root };
    KC_FILES.forEach(([p, size]) => {
      const parts = p.split('/'); let cur = root, acc = '';
      parts.forEach((nm, i) => {
        if (i === parts.length - 1) { cur.kids.push({ n: nm, k: 'file', i: fileIcon(nm), d: 'kimbacat-server/' + p + ' · ' + size + ' bytes', size: size, get: () => kcGet(p) }); return; }
        acc += '/' + nm;
        if (!dirs[acc]) { dirs[acc] = { n: nm, k: 'dir', i: '📁', d: 'kimbacat-server' + acc, kids: [] }; cur.kids.push(dirs[acc]); }
        cur = dirs[acc];
      });
    });
    return root;
  };
  const kcApiKids = () => {
    const K = W.KIMBACAT;
    if (!K || !K.routes) return [offNode('KimbaCat Open-API is not loaded on this page.')];
    return Object.keys(K.routes).map(p => {
      const r = K.routes[p] || {};
      return { n: (p === '/api' ? 'index' : p.slice(5).replace(/\//g, '-')) + '.api', k: 'api', i: '🔌', t: (r.method || 'GET') + ' ' + K.prefix + p.slice(5), d: (r.desc || 'endpoint') + ' · Enter calls it', api: p,
        get: async () => { try { const res = await K.request('GET', p); return 'HTTP ' + res.status + '  ' + K.prefix + p.slice(5) + '\n' + JSON.stringify(res.data, null, 2); } catch (e) { return 'module offline: ' + (e && e.message || e); } } };
    });
  };

  // GitHub repo FRIONEL-LOVELESS/nexus-logistics (keyless contents API)
  const ghList = async (path) => {
    let r;
    try { r = await fetch(GH_API + String(path || '').split('/').filter(Boolean).map(encodeURIComponent).join('/')); }
    catch (e) { return { err: 'GitHub API unreachable (' + (e && e.message || e) + ')' }; }
    let data = null;
    try { data = await r.json(); } catch (_) { data = null; }
    if (!r.ok) return { err: 'GitHub API HTTP ' + r.status + (data && data.message ? ': ' + data.message : '') + (r.status === 403 ? ' (keyless limit is 60 requests per hour)' : '') };
    return { data: data };
  };
  const ghText = async (item) => {
    if (item.size > 300000) return 'File is ' + item.size + ' bytes, too big to print here. Open: ' + (item.html_url || '');
    try { const r = await fetch(item.download_url); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); }
    catch (e) { return 'module offline: could not download ' + item.path + ' (' + (e && e.message || e) + ')'; }
  };
  const ghKids = async (path) => {
    const res = await ghList(path);
    if (res.err) return [offNode(res.err)];
    if (!Array.isArray(res.data)) return [offNode('GitHub returned no folder listing for "' + (path || '/') + '".')];
    return res.data.map(it => it.type === 'dir'
      ? { n: it.name, k: 'dir', i: '📁', d: 'repo/' + it.path, remote: true, cache: true, kids: () => ghKids(it.path) }
      : { n: it.name, k: /\.py$/i.test(it.name) ? 'py' : 'file', i: fileIcon(it.name), d: 'repo/' + it.path + ' · ' + it.size + ' bytes', size: it.size, get: () => ghText(it) });
  };

  // Linux: Ubuntu home (from the Ubuntu app's saved files) and package lists
  const ubHome = () => {
    const fs = lsGet('nx_ubuntu_fs', null);
    if (!fs || typeof fs !== 'object') return [{ n: 'README.txt', k: 'file', i: '📄', d: 'Your Ubuntu home appears here after Ubuntu is opened once', get: () => 'Open Ubuntu once (Start-Process ubuntu). Its /home/nexus files then show up here.' }];
    const base = '/home/nexus', root = { kids: [] }, dirs = { '': root };
    Object.keys(fs).filter(p => p.indexOf(base + '/') === 0).sort().forEach(p => {
      const parts = p.slice(base.length + 1).split('/'); let cur = root, acc = '';
      parts.forEach((nm, i) => {
        acc += '/' + nm;
        if (i === parts.length - 1 && fs[p] !== 'dir') { cur.kids.push({ n: nm, k: /\.py$/i.test(nm) ? 'py' : 'file', i: fileIcon(nm), d: p, get: () => { const f = lsGet('nx_ubuntu_fs', {}) || {}; return String(f[p] == null ? '' : f[p]); } }); return; }
        if (!dirs[acc]) { dirs[acc] = { n: nm, k: 'dir', i: '📁', d: base + acc, kids: [] }; cur.kids.push(dirs[acc]); }
        cur = dirs[acc];
      });
    });
    return root.kids.length ? root.kids : [{ n: 'README.txt', k: 'file', i: '📄', d: 'Empty home folder', get: () => 'Your Ubuntu home folder is empty.' }];
  };
  const DISTROS = [['ubuntu', 'Ubuntu', 'nx_ubuntu_pkgs', ['bash', 'coreutils', 'python3', 'nano', 'curl'], 'ub-in'], ['dragora', 'Dragora GNU/Linux-Libre', 'nx_dragora_pkgs', ['linux-libre', 'musl', 'mksh', 'coreutils', 'sysvinit', 'perp', 'qi', 'graft', 'lzip'], 'dg-in']];
  const distroKeys = () => { const ks = DISTROS.map(d => d[0]).filter(k => AP()[k]); appsWhere(/linux|ubuntu|dragora|debian|fedora|distro|gnu/i).forEach(n => { if (ks.indexOf(n.n) < 0) ks.push(n.n); }); return ks; };
  const pkgs = (d) => { const l = lsGet(d[2], d[3]); return Array.isArray(l) ? l : d[3]; };
  const pkgFile = (d) => ({ n: d[0] + '-packages.txt', k: 'file', i: '📦', d: d[1] + ' installed packages (saved in this browser)', get: () => { const l = pkgs(d); return d[1] + ' installed packages (' + l.length + '):\n' + l.join('\n'); } });

  // Python sample scripts
  const PY_SAMPLES = {
    'hello.py': "import sys, platform\nprint('Hello from Python inside Nexus PowerShell!')\nprint('Python', sys.version.split()[0], '|', platform.platform())\n",
    'fibonacci.py': "def fib(n):\n    a, b = 0, 1\n    for _ in range(n):\n        yield a\n        a, b = b, a + b\n\nprint('First 20 Fibonacci numbers:')\nprint(', '.join(str(x) for x in fib(20)))\n",
    'primes.py': "N = 200\nsieve = [True] * (N + 1)\nsieve[0] = sieve[1] = False\nfor i in range(2, int(N ** 0.5) + 1):\n    if sieve[i]:\n        sieve[i*i::i] = [False] * len(sieve[i*i::i])\nprimes = [i for i, ok in enumerate(sieve) if ok]\nprint(len(primes), 'primes up to', N)\nprint(primes)\n",
    'desktop_info.py': "import js\nprint('Page title :', js.document.title)\nprint('Screen     :', js.window.innerWidth, 'x', js.window.innerHeight)\nprint('Start menu :', js.localStorage.getItem('nx_startmenu') or 'garden')\nprint('Desktop era:', js.localStorage.getItem('nx_era') or 'xp')\n",
    'kimbacat_health.py': "import js, json\n# Calls the in-page Tomcat/KimbaCat Open-API (no keys)\nres = await js.KIMBACAT.get('/api/health')\nprint(json.dumps(res.to_py(), indent=2))\n",
    'word_count.py': "text = '''Nexus Logistics Space runs Python in the browser with Pyodide.\nEverything stays on this page: no keys, no login.'''\nfrom collections import Counter\nwords = [w.strip('.,:').lower() for w in text.split()]\nfor w, c in Counter(words).most_common(5):\n    print(f'{w:12} {c}')\n"
  };

  const ROOT = { n: 'NX:', k: 'dir', i: '💽', t: 'NX:\\', d: 'Nexus drive', kids: () => [
    { n: 'Apps', k: 'dir', i: '🎒', d: 'Every registered app, launchable', kids: allApps },
    { n: 'Server', k: 'dir', i: '🐈', d: 'Tomcat/KimbaCat Open-API, server source, server tools, GitHub repo', kids: () => [
      { n: 'KimbaCat', k: 'dir', i: '🔌', d: 'Live in-page Open-API endpoints (/kimbacat/api/*)', kids: kcApiKids },
      kcTree(),
      { n: 'GitHub', k: 'dir', i: '🃏', d: 'Repo FRIONEL-LOVELESS/nexus-logistics (keyless, read-only)', remote: true, cache: true, kids: () => ghKids('') },
      { n: 'Tools', k: 'dir', i: '🧰', d: 'Server, database and API apps', kids: () => appsWhere(/kimba|tomcat|servlet|server|sql|\bdb\b|database|access|\bapi\b|wayback|dewey|crawler/i) }
    ] },
    { n: 'Linux', k: 'dir', i: '🐧', d: 'Distros, Linux tools, Ubuntu home, package lists', kids: () => [
      { n: 'Distros', k: 'dir', i: '🐧', d: 'Ubuntu, Dragora and other Linux apps', kids: () => distroKeys().map(appNode) },
      { n: 'home', k: 'dir', i: '🏠', d: 'Ubuntu /home/nexus (saved in this browser)', kids: ubHome },
      { n: 'Packages', k: 'dir', i: '📦', d: 'Installed package lists', kids: () => DISTROS.map(pkgFile) },
      { n: 'Tools', k: 'dir', i: '🧰', d: 'Terminals, engines and VM apps', kids: () => appsWhere(/\bcmd\b|bash|terminal|shell|\bps\b|godot|steam|vbox|virtual|exe|installer/i, distroKeys()) }
    ] },
    { n: 'Python', k: 'dir', i: '🐍', d: 'Python REPL (Pyodide), sample scripts, Python apps', kids: () => {
      const l = [{ n: 'python-repl', k: 'cmd', i: '🐍', t: 'Python REPL', d: 'Interactive Python 3 in the browser (Pyodide, loads on first use)', cmd: 'python' },
        { n: 'Scripts', k: 'dir', i: '📜', d: 'Sample .py scripts: Enter runs one', kids: () => Object.keys(PY_SAMPLES).map(f => ({ n: f, k: 'py', i: '🐍', d: 'Sample script · Enter runs it, Get-Content shows it', get: () => PY_SAMPLES[f] })) }];
      return l.concat(appsWhere(/python|pyodide|jupyter|notebook/i));
    } }
  ] };

  const isDir = (n) => !!n && n.k === 'dir';
  const kidsOf = async (n) => {
    if (!isDir(n)) return [];
    if (n._c) return n._c;
    let r;
    try { r = typeof n.kids === 'function' ? n.kids() : n.kids; if (r && typeof r.then === 'function') r = await r; }
    catch (e) { r = [offNode(String(e && e.message || e))]; }
    r = Array.isArray(r) ? r : [];
    if (n.cache && !(r.length === 1 && r[0].n === 'module-offline.txt')) n._c = r;
    return r;
  };
  let CWD = [];
  const pathStr = (names) => 'NX:\\' + names.join('\\');
  const splitPath = (s) => {
    s = String(s == null ? '' : s).trim();
    if (s === '~') return { abs: true, parts: [] };
    let abs = false;
    if (/^nx:/i.test(s)) { abs = true; s = s.slice(3); }
    if (/^[\\\/]/.test(s)) abs = true;
    return { abs: abs, parts: s.split(/[\\\/]+/).filter(Boolean) };
  };
  const walkNames = async (names) => {
    let cur = ROOT; const real = [];
    for (let i = 0; i < names.length; i++) {
      if (!isDir(cur)) return null;
      const want = String(names[i]).toLowerCase();
      const ks = await kidsOf(cur);
      const hit = ks.find(x => x.n.toLowerCase() === want) || ks.find(x => x.t && String(x.t).toLowerCase() === want);
      if (!hit) return null;
      cur = hit; real.push(hit.n);
    }
    return { node: cur, names: real };
  };
  const resolve = async (str) => {
    const sp = splitPath(str); const names = sp.abs ? [] : CWD.slice();
    sp.parts.forEach(p => { if (p === '.') return; if (p === '..') names.pop(); else names.push(p); });
    return walkNames(names);
  };
  const findApp = (q) => {
    q = String(q || '').trim().replace(/\.lnk$|\.exe$/i, ''); if (!q) return null;
    const A = AP(), ql = q.toLowerCase(), ks = Object.keys(A);
    return ks.find(k => k.toLowerCase() === ql) || ks.find(k => String(A[k].t || '').toLowerCase() === ql) || ks.find(k => String(A[k].l || '').toLowerCase() === ql)
      || ks.find(k => String(A[k].t || '').toLowerCase().indexOf(ql) === 0) || ks.find(k => String(A[k].l || '').toLowerCase().indexOf(ql) === 0)
      || ks.find(k => (k + ' ' + (A[k].t || '') + ' ' + (A[k].l || '')).toLowerCase().indexOf(ql) >= 0) || null;
  };

  /* ------------------------------------------------------------------
     Python (Pyodide, shared with the Ubuntu module through NX_PYODIDE)
  ------------------------------------------------------------------ */
  const loadScript = (src) => new Promise((res, rej) => {
    try {
      const s = D.createElement('script'); s.src = src; s.async = true;
      const to = setTimeout(() => rej(new Error('timed out')), 60000);
      s.onload = () => { clearTimeout(to); res(); };
      s.onerror = () => { clearTimeout(to); rej(new Error('could not download pyodide.js')); };
      D.head.appendChild(s);
    } catch (e) { rej(e); }
  });
  const loadPy = () => W.NX_PYODIDE || (W.NX_PYODIDE = (async () => {
    if (typeof W.loadPyodide !== 'function') await loadScript(PY_URL + 'pyodide.js');
    return await W.loadPyodide({ indexURL: PY_URL });
  })().catch(e => { W.NX_PYODIDE = null; throw e; }));
  let pyReady = false;
  const pyRun = async (src, single) => {
    let py;
    if (!pyReady) pr('Loading Python 3 (Pyodide from cdn.jsdelivr.net, about 10 MB the first time)…', 'dim');
    try { py = await loadPy(); pyReady = true; }
    catch (e) { pr('module offline: the Python runtime could not load (' + (e && e.message || e) + ').', 'err'); return false; }
    try {
      py.setStdout({ batched: s => pr(s) }); py.setStderr({ batched: s => pr(s, 'err') });
      if (single) { py.globals.set('__nx_src', src); await py.runPythonAsync("exec(compile(__nx_src, '<stdin>', 'single'))"); }
      else await py.runPythonAsync(src);
    } catch (e) { const m = String(e && e.message || e).trim().split('\n'); pr(m[m.length - 1], 'err'); }
    return true;
  };

  /* ------------------------------------------------------------------
     Console (one instance, moved between the menu and the window app)
  ------------------------------------------------------------------ */
  const CON = { el: null, out: null, inp: null, ps: null, hist: lsGet('nx_nxs_hist', []), hi: 0, py: false, pyBuf: [] };
  if (!Array.isArray(CON.hist)) CON.hist = [];
  CON.hi = CON.hist.length;
  const promptText = () => CON.py ? (CON.pyBuf.length ? '... ' : '>>> ') : 'PS ' + pathStr(CWD) + '> ';
  const setPrompt = () => { if (CON.ps) CON.ps.textContent = promptText(); };
  const pr = function (text, cls) {
    if (!CON.out) buildConsole();
    const d = D.createElement('div'); d.className = 'nxs-l' + (cls ? ' nxs-' + cls : ''); d.textContent = String(text == null ? '' : text);
    CON.out.appendChild(d);
    while (CON.out.childNodes.length > 1500) CON.out.removeChild(CON.out.firstChild);
    CON.out.scrollTop = CON.out.scrollHeight;
  };
  const buildConsole = () => {
    if (CON.el) return CON.el;
    const el = D.createElement('div'); el.className = 'nxs-con'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Nexus PowerShell console');
    el.innerHTML = "<div class='nxs-con-out' aria-live='polite'></div><div class='nxs-con-line'><span class='nxs-con-ps'></span><input class='nxs-con-in' spellcheck='false' autocomplete='off' autocapitalize='off' aria-label='Nexus PowerShell command line'/></div>";
    CON.el = el; CON.out = el.querySelector('.nxs-con-out'); CON.inp = el.querySelector('.nxs-con-in'); CON.ps = el.querySelector('.nxs-con-ps');
    el.addEventListener('mouseup', () => { try { if (String(W.getSelection ? W.getSelection() : '').length === 0) CON.inp.focus(); } catch (_) {} });
    CON.inp.addEventListener('keydown', conKey);
    pr('Nexus PowerShell 5.1 · NX:\\ drive (Apps, Server, Linux, Python)', 'hd');
    pr('Copyright (C) Nexus Logistics. All rights reserved.', 'dim');
    pr('Type Get-Help for commands. Tab completes, Up/Down recalls history.', 'dim');
    pr('');
    setPrompt();
    return el;
  };
  const conKey = (e) => {
    const inp = CON.inp;
    if (e.key === 'Enter') { e.preventDefault(); const v = inp.value; inp.value = ''; run(v); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); if (CON.hi > 0) { CON.hi--; inp.value = CON.hist[CON.hi] || ''; } return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); if (CON.hi < CON.hist.length) { CON.hi++; inp.value = CON.hist[CON.hi] || ''; } return; }
    if (e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); complete(); return; }
    if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); CON.out.innerHTML = ''; return; }
    if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && inp.selectionStart === inp.selectionEnd) { e.preventDefault(); pr(promptText() + inp.value + '^C', 'echo'); inp.value = ''; CON.pyBuf = []; setPrompt(); }
  };

  const tok = (s) => {
    const out = []; let cur = '', q = null, has = false;
    for (const ch of String(s)) {
      if (q) { if (ch === q) q = null; else cur += ch; }
      else if (ch === '"' || ch === "'") { q = ch; has = true; }
      else if (/\s/.test(ch)) { if (cur || has) { out.push(cur); cur = ''; has = false; } }
      else cur += ch;
    }
    if (cur || has) out.push(cur);
    return out;
  };
  const SWITCHES = ['recurse', 'force', 'full', 'detailed', 'examples', 'raw', 'r'];
  const parseArgs = (a) => {
    const pos = [], named = {};
    for (let i = 0; i < a.length; i++) {
      const t = a[i];
      if (/^-[A-Za-z][\w-]*$/.test(t)) {
        const k = t.slice(1).toLowerCase();
        if (SWITCHES.indexOf(k) < 0 && i + 1 < a.length && !/^-[A-Za-z]/.test(a[i + 1])) { named[k] = a[i + 1]; i++; } else named[k] = true;
      } else pos.push(t);
    }
    return { pos: pos, named: named };
  };
  const pad = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s + ' '.repeat(n - s.length); };
  const MODE = { dir: 'd----', app: '-a--l', file: '-a---', api: '-a-s-', py: '-a-x-', cmd: '---x-' };
  const TYPE = { dir: 'Folder', app: 'App', file: 'File', api: 'API', py: 'Script', cmd: 'Command' };
  const wild = (p) => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
  const listTable = (names, ks) => {
    pr(''); pr('    Directory: ' + pathStr(names), 'hd'); pr('');
    if (!ks.length) { pr('    (empty)', 'dim'); return; }
    const w = Math.min(30, Math.max(6, ks.reduce((m, k) => Math.max(m, k.n.length), 0) + 2));
    pr(pad('Mode', 8) + pad('Type', 9) + pad('Name', w) + 'Description', 'dim');
    pr(pad('----', 8) + pad('----', 9) + pad('----', w) + '-----------', 'dim');
    ks.forEach(k => pr(pad(MODE[k.k] || '-----', 8) + pad(TYPE[k.k] || k.k, 9) + pad(k.n, w) + String(k.k === 'app' ? k.t : (k.t ? k.t + ' · ' : '') + (k.d || '')).slice(0, 90), k.k === 'dir' ? 'dir' : ''));
    pr('');
  };
  const treePrint = async (node, prefix, depth, max) => {
    if (depth > max) return;
    const ks = node.remote && depth > 0 ? [] : await kidsOf(node);
    for (let i = 0; i < ks.length; i++) {
      const last = i === ks.length - 1;
      pr(prefix + (last ? '└── ' : '├── ') + ks[i].i + ' ' + ks[i].n, ks[i].k === 'dir' ? 'dir' : '');
      if (isDir(ks[i]) && !ks[i].remote) await treePrint(ks[i], prefix + (last ? '    ' : '│   '), depth + 1, max);
    }
  };
  const contentOf = async (node) => {
    if (node.get) { try { return String(await node.get()); } catch (e) { return 'module offline: ' + (e && e.message || e); } }
    if (node.k === 'app') { const a = AP()[node.app] || {}; return 'Name   : ' + (a.t || node.app) + '\nKey    : ' + node.app + '\nLabel  : ' + (a.l || '') + '\nLaunch : Start-Process ' + node.app; }
    if (node.k === 'cmd') return 'Command shortcut: ' + node.cmd;
    return '';
  };
  const linuxSend = (key, line) => {
    const d = DISTROS.find(x => x[0] === key);
    launchApp(key);
    if (!line || !d) return;
    let n = 0;
    const tick = () => {
      const inp = g$(d[4]);
      if (inp && typeof inp.onkeydown === 'function') { inp.value = line; try { inp.onkeydown({ key: 'Enter', ctrlKey: false, preventDefault() {}, stopPropagation() {} }); } catch (e) { console.warn('nxshell linux', e); } return; }
      if (++n < 20) setTimeout(tick, 100);
    };
    setTimeout(tick, 60);
  };
  const kcRequest = async (method, path, body) => {
    const K = W.KIMBACAT;
    if (!K || typeof K.request !== 'function') { pr('module offline: the Tomcat/KimbaCat Open-API is not loaded on this page.', 'err'); return null; }
    try { return await K.request(method, path, body); } catch (e) { pr('module offline: ' + (e && e.message || e), 'err'); return null; }
  };

  /* ---------------- cmdlets ---------------- */
  const CMDS = [
    { n: 'Get-ChildItem', a: ['ls', 'dir', 'gci'], s: 'List a folder of the NX:\\ drive.', u: 'Get-ChildItem [path] [-Recurse]', ex: ['ls', 'dir NX:\\Linux\\Distros', 'gci \\Server\\kimbacat-server -Recurse', 'ls Apps\\*steam*'],
      fn: async (o) => {
        let p = o.named.path || o.pos[0] || '.', filt = null;
        const sp = splitPath(p);
        if (sp.parts.length && /[*?]/.test(sp.parts[sp.parts.length - 1])) { filt = wild(sp.parts.pop()); p = (sp.abs ? 'NX:\\' : '') + sp.parts.join('\\'); if (!p) p = '.'; }
        const r = await resolve(p);
        if (!r) return pr("Get-ChildItem : Cannot find path '" + (o.named.path || o.pos[0]) + "' because it does not exist.", 'err');
        if (!isDir(r.node)) return listTable(r.names.slice(0, -1), [r.node]);
        if (o.named.recurse || o.named.r) { pr(pathStr(r.names), 'hd'); await treePrint(r.node, '', 0, 3); return; }
        let ks = await kidsOf(r.node); if (filt) ks = ks.filter(k => filt.test(k.n));
        listTable(r.names, ks);
      } },
    { n: 'Set-Location', a: ['cd', 'sl', 'chdir'], s: 'Change the current folder.', u: 'Set-Location <path>', ex: ['cd Linux', 'cd ..', 'cd \\', 'cd NX:\\Server\\kimbacat-server'],
      fn: async (o) => {
        const p = o.named.path || o.pos[0];
        if (!p) return pr(pathStr(CWD));
        const r = await resolve(p);
        if (!r) return pr("Set-Location : Cannot find path '" + p + "' because it does not exist.", 'err');
        if (!isDir(r.node)) return pr("Set-Location : '" + p + "' is not a folder. Use Start-Process to open it.", 'err');
        CWD = r.names; setPrompt();
      } },
    { n: 'Get-Location', a: ['pwd', 'gl'], s: 'Show the current folder.', u: 'Get-Location', ex: ['pwd'], fn: async () => { pr(''); pr('Path', 'dim'); pr('----', 'dim'); pr(pathStr(CWD)); pr(''); } },
    { n: 'Get-Content', a: ['cat', 'type', 'gc'], s: 'Print a file, API reply, script or app details.', u: 'Get-Content <path> [-TotalCount n]', ex: ['cat \\Server\\kimbacat-server\\Dockerfile', 'gc \\Server\\KimbaCat\\health.api', 'type \\Python\\Scripts\\primes.py'],
      fn: async (o) => {
        const p = o.named.path || o.pos[0];
        if (!p) return pr('Get-Content : supply a path. Example: cat \\Python\\Scripts\\hello.py', 'err');
        const r = await resolve(p);
        if (!r) return pr("Get-Content : Cannot find path '" + p + "' because it does not exist.", 'err');
        if (isDir(r.node)) return pr("Get-Content : '" + p + "' is a folder. Use Get-ChildItem.", 'err');
        let t = await contentOf(r.node);
        const n = parseInt(o.named.totalcount || o.named.head || o.named.first, 10);
        if (n > 0) t = t.split('\n').slice(0, n).join('\n');
        if (t.length > 60000) t = t.slice(0, 60000) + '\n… (truncated)';
        pr(t);
      } },
    { n: 'Start-Process', a: ['start', 'saps', 'Invoke-Item', 'ii', 'open'], s: 'Launch an app (key, title or NX:\\ path), open a folder or run a script.', u: 'Start-Process <app|path>', ex: ['start pet', 'Start-Process ubuntu', 'start "Moarzilla Firafox"', 'ii \\Python\\Scripts\\fibonacci.py'],
      fn: async (o, raw) => {
        const target = o.named.filepath || o.named.name || o.pos.join(' ');
        if (!target) return pr('Start-Process : supply an app or path. Example: start ubuntu', 'err');
        const r = await resolve(target);
        if (r && r.node !== ROOT) {
          const nd = r.node;
          if (nd.k === 'app') { pr('Starting ' + nd.t + ' …', 'ok'); setTimeout(() => launchApp(nd.app), 80); return; }
          if (nd.k === 'dir') { pr('Opening ' + pathStr(r.names) + ' in the NX:\\ Explorer.', 'ok'); W.nxsExplore(r.names); return; }
          if (nd.k === 'py') { await pyRun(await contentOf(nd), false); return; }
          if (nd.k === 'cmd') { await exec(nd.cmd); return; }
          pr(await contentOf(nd)); return;
        }
        const k = findApp(target);
        if (!k) return pr("Start-Process : This command cannot be run because '" + target + "' was not found. Try: ls \\Apps", 'err');
        pr('Starting ' + (AP()[k].t || k) + ' …', 'ok'); xp(5, 'Nexus PowerShell: start ' + k);
        setTimeout(() => launchApp(k), 80);
      } },
    { n: 'Get-Help', a: ['help', 'man', '?'], s: 'List commands, or show help for one.', u: 'Get-Help [command]', ex: ['Get-Help', 'Get-Help Invoke-Python', 'help ls'],
      fn: async (o) => {
        const q = o.pos[0];
        if (q) {
          const c = CMD_BY[q.toLowerCase()];
          if (!c) return pr("Get-Help : No help found for '" + q + "'. Type Get-Help for the list.", 'err');
          pr(''); pr('NAME', 'hd'); pr('    ' + c.n); pr(''); pr('SYNOPSIS', 'hd'); pr('    ' + c.s); pr(''); pr('SYNTAX', 'hd'); pr('    ' + c.u);
          if (c.a.length) { pr(''); pr('ALIASES', 'hd'); pr('    ' + c.a.join(', ')); }
          if (c.ex && c.ex.length) { pr(''); pr('EXAMPLES', 'hd'); c.ex.forEach(x => pr('    PS NX:\\> ' + x)); }
          pr(''); return;
        }
        pr(''); pr('Nexus PowerShell commands', 'hd'); pr('');
        pr(pad('Name', 18) + pad('Aliases', 34) + 'Synopsis', 'dim'); pr(pad('----', 18) + pad('-------', 34) + '--------', 'dim');
        CMDS.forEach(c => pr(pad(c.n, 18) + pad(c.a.join(', '), 34) + c.s));
        pr('');
        pr('Drive: NX:\\Apps  NX:\\Server  NX:\\Linux  NX:\\Python   (cd, ls, cat work on all of them)', 'dim');
        pr('Tips: Tab completes commands and paths · Up/Down history · Ctrl+L clears · Get-Help <command> for examples', 'dim');
        pr('');
      } },
    { n: 'Clear-Host', a: ['cls', 'clear'], s: 'Clear the console.', u: 'Clear-Host', ex: ['cls'], fn: async () => { if (CON.out) CON.out.innerHTML = ''; } },
    { n: 'Get-Distro', a: ['distros', 'Get-Linux'], s: 'List Linux distros (Ubuntu, Dragora) and their packages.', u: 'Get-Distro [name]', ex: ['Get-Distro', 'Get-Distro dragora'],
      fn: async (o) => {
        const q = (o.pos[0] || '').toLowerCase();
        if (q) {
          const d = DISTROS.find(x => x[0] === q || x[1].toLowerCase().indexOf(q) === 0);
          if (!d) { const k = findApp(q); return k ? pr((AP()[k].t || k) + ' [' + k + '] · Start-Process ' + k) : pr("Get-Distro : no distro named '" + q + "'.", 'err'); }
          const l = pkgs(d);
          pr(''); pr(d[1] + ' [' + d[0] + ']  ' + (AP()[d[0]] ? 'Ready' : 'module offline'), 'hd'); pr('Installed packages (' + l.length + '): ' + l.join(', ')); pr('Run a command in it: Invoke-Linux -Distro ' + d[0] + ' <command>', 'dim'); pr(''); return;
        }
        pr(''); pr(pad('Name', 28) + pad('Key', 10) + pad('Status', 16) + 'Packages', 'dim'); pr(pad('----', 28) + pad('---', 10) + pad('------', 16) + '--------', 'dim');
        distroKeys().forEach(k => { const d = DISTROS.find(x => x[0] === k); pr(pad(d ? d[1] : (AP()[k].t || k), 28) + pad(k, 10) + pad(AP()[k] ? 'Ready' : 'module offline', 16) + (d ? pkgs(d).length : '-')); });
        DISTROS.filter(d => !AP()[d[0]]).forEach(d => pr(pad(d[1], 28) + pad(d[0], 10) + pad('module offline', 16) + '-', 'err'));
        pr(''); pr('Invoke-Linux <command> runs a command in Ubuntu; -Distro dragora for Dragora.', 'dim'); pr('');
      } },
    { n: 'Invoke-Linux', a: ['linux', 'bash'], s: 'Open a Linux terminal and run a command in it.', u: 'Invoke-Linux [-Distro ubuntu|dragora] [command]', ex: ['Invoke-Linux neofetch', 'linux apt search htop', 'Invoke-Linux -Distro dragora qi list'],
      fn: async (o) => {
        const key = String(o.named.distro || 'ubuntu').toLowerCase();
        const d = DISTROS.find(x => x[0] === key || x[1].toLowerCase().indexOf(key) === 0);
        const k = d ? d[0] : findApp(key);
        if (!k || !AP()[k]) return pr('module offline: no Linux app "' + key + '" is installed on this desktop.', 'err');
        const line = (o.named.command || o.pos.join(' ')).trim();
        pr((line ? 'Sending "' + line + '" to ' : 'Opening ') + (AP()[k].t || k) + ' …', 'ok');
        setTimeout(() => linuxSend(k, line), 80);
      } },
    { n: 'Invoke-Python', a: ['python', 'py', 'python3'], s: 'Run Python in the browser (Pyodide): a line, a .py file, or the REPL.', u: 'Invoke-Python [code | -c code | path.py]', ex: ['python', 'python print(2 ** 100)', 'python -c "import math; print(math.pi)"', 'python \\Python\\Scripts\\primes.py'],
      fn: async (o, raw) => {
        const rest = raw.replace(/^\s*\S+\s*/, '');
        const code = o.named.c || o.named.command;
        if (typeof code === 'string') { await pyRun(code, false); return; }
        if (!rest.trim()) {
          const ok = await pyRun("import sys\nprint('Python ' + sys.version.split()[0] + ' (Pyodide) on Nexus PowerShell. Type exit() to return to PS.')", false);
          if (ok) { CON.py = true; CON.pyBuf = []; setPrompt(); }
          return;
        }
        const one = o.pos.length === 1 ? o.pos[0] : null;
        if (one && /\.py$/i.test(one)) {
          const r = await resolve(one);
          if (!r || isDir(r.node)) return pr("Invoke-Python : Cannot find script '" + one + "'.", 'err');
          await pyRun(await contentOf(r.node), false); return;
        }
        await pyRun(rest, true);
      } },
    { n: 'Get-Server', a: ['server', 'Get-KimbaCat'], s: 'Tomcat/KimbaCat status, endpoints and server source files.', u: 'Get-Server', ex: ['Get-Server'],
      fn: async () => {
        pr(''); pr('Tomcat/KimbaCat Open-API (Tomcat 10.1 compatible)', 'hd');
        const K = W.KIMBACAT;
        if (!K) pr('In-page server: module offline (KimbaCat is not loaded).', 'err');
        else {
          const h = await kcRequest('GET', '/api/health');
          if (h) pr('Health: HTTP ' + h.status + ' · ' + (h.data && h.data.status ? h.data.status : '?') + ' · mode ' + (h.data && h.data.mode ? h.data.mode : 'in-page'), h.status === 200 ? 'ok' : 'err');
          pr(''); pr(pad('Method', 10) + pad('Endpoint', 34) + 'Description', 'dim'); pr(pad('------', 10) + pad('--------', 34) + '-----------', 'dim');
          Object.keys(K.routes || {}).forEach(p => pr(pad(K.routes[p].method, 10) + pad(K.prefix + p.slice(5), 34) + (K.routes[p].desc || '')));
        }
        pr(''); pr('kimbacat-server source (' + KC_FILES.length + ' files, NX:\\Server\\kimbacat-server):', 'hd');
        KC_FILES.forEach(f => pr('  ' + pad(f[1] + ' B', 9) + f[0]));
        pr(''); pr('Call an endpoint: Invoke-KimbaCat /api/apps   ·   Open the console: start kimba', 'dim'); pr('');
      } },
    { n: 'Invoke-KimbaCat', a: ['kimbacat', 'kc'], s: 'Call a Tomcat/KimbaCat Open-API endpoint.', u: 'Invoke-KimbaCat [path] [-Method GET|POST] [-Body json]', ex: ['Invoke-KimbaCat', 'kc /api/health', 'kc /api/apps?key=pet', 'kc /api/apps -Method POST -Body \'{"open":"calc"}\''],
      fn: async (o) => {
        const path = o.named.uri || o.named.path || o.pos[0] || '/api';
        const m = String(o.named.method || 'GET').toUpperCase();
        const r = await kcRequest(m, path, o.named.body);
        if (!r) return;
        let t = JSON.stringify(r.data, null, 2) || '';
        if (t.length > 20000) t = t.slice(0, 20000) + '\n… (truncated)';
        pr('HTTP ' + r.status + '  ' + m + ' ' + path, r.status < 400 ? 'ok' : 'err'); pr(t);
      } },
    { n: 'Get-Repo', a: ['repo', 'gh'], s: 'List or read files in GitHub repo FRIONEL-LOVELESS/nexus-logistics.', u: 'Get-Repo [path]', ex: ['Get-Repo', 'Get-Repo nexus-logistics.space', 'Get-Repo nexus-logistics.space/README.md'],
      fn: async (o) => {
        const p = String(o.named.path || o.pos[0] || '').replace(/^\/+/, '');
        pr('GET api.github.com/repos/FRIONEL-LOVELESS/nexus-logistics/contents/' + p, 'dim');
        const res = await ghList(p);
        if (res.err) return pr('module offline: ' + res.err, 'err');
        const d = res.data;
        if (Array.isArray(d)) {
          pr(''); pr('    Repo: FRIONEL-LOVELESS/nexus-logistics/' + p, 'hd'); pr('');
          pr(pad('Type', 7) + pad('Size', 10) + 'Name', 'dim'); pr(pad('----', 7) + pad('----', 10) + '----', 'dim');
          d.forEach(it => pr(pad(it.type, 7) + pad(it.type === 'dir' ? '' : it.size, 10) + it.name, it.type === 'dir' ? 'dir' : ''));
          pr(''); pr('Browse it as a folder too: cd \\Server\\GitHub', 'dim'); pr(''); return;
        }
        if (d && d.type === 'file') {
          let t = '';
          try { t = new TextDecoder('utf-8').decode(Uint8Array.from(atob(String(d.content || '').replace(/\s/g, '')), c => c.charCodeAt(0))); } catch (_) { t = ''; }
          if (!t && d.download_url) t = await ghText(d);
          if (t.length > 60000) t = t.slice(0, 60000) + '\n… (truncated)';
          pr(t || '(empty file)'); return;
        }
        pr('module offline: GitHub returned nothing usable for "' + p + '".', 'err');
      } },
    { n: 'Find-Item', a: ['search', 'find'], s: 'Search apps, files and commands across NX:\\.', u: 'Find-Item <text>', ex: ['search python', 'find servlet'],
      fn: async (o) => {
        const q = o.pos.join(' ');
        if (!q) return pr('Find-Item : supply text to search for.', 'err');
        const hits = await searchAll(q);
        if (!hits.length) return pr('No matches for "' + q + '".', 'dim');
        pr('');
        hits.forEach(h => pr(pad(TYPE[h.k] || h.k, 9) + (h.k === 'cmd' && !h._path ? h.n : pathStr(h._path || [])) + (h.k === 'app' ? '  (' + h.t + ')' : ''), h.k === 'dir' ? 'dir' : ''));
        pr('');
      } },
    { n: 'Show-Tree', a: ['tree'], s: 'Draw the folder tree (3 levels).', u: 'Show-Tree [path]', ex: ['tree', 'tree \\Linux'],
      fn: async (o) => { const r = await resolve(o.pos[0] || '.'); if (!r || !isDir(r.node)) return pr('Show-Tree : not a folder.', 'err'); pr(pathStr(r.names), 'hd'); await treePrint(r.node, '', 0, 2); } },
    { n: 'Get-Command', a: ['gcm'], s: 'List command names and aliases.', u: 'Get-Command [filter]', ex: ['gcm', 'gcm *-Item'],
      fn: async (o) => { const f = o.pos[0] ? wild(o.pos[0]) : null; CMDS.filter(c => !f || f.test(c.n) || c.a.some(x => f.test(x))).forEach(c => pr(pad('Cmdlet', 9) + pad(c.n, 18) + c.a.join(', '))); } },
    { n: 'Get-History', a: ['history', 'h'], s: 'Show command history.', u: 'Get-History', ex: ['history'],
      fn: async () => { CON.hist.slice(-50).forEach((c, i, arr) => pr(pad(String(CON.hist.length - arr.length + i + 1), 6) + c)); } },
    { n: 'Set-StartMenu', a: ['startmenu'], s: 'Choose the Start menu: Garden (this one) or Classic.', u: 'Set-StartMenu Garden|Classic', ex: ['Set-StartMenu Classic', 'Set-StartMenu Garden'],
      fn: async (o) => {
        const m = String(o.pos[0] || '').toLowerCase();
        if (m !== 'classic' && m !== 'garden') return pr('Start menu is ' + (ST.mode === 'garden' ? 'Garden' : 'Classic') + '. Use: Set-StartMenu Garden|Classic', ST.mode === 'garden' ? 'ok' : 'warn');
        W.nxsSetMenu(m); pr('Start menu set to ' + (m === 'garden' ? 'Garden' : 'Classic Nexus XP') + '. Saved in this browser.', 'ok');
      } },
    { n: 'Write-Output', a: ['echo', 'write'], s: 'Print text.', u: 'Write-Output <text>', ex: ['echo hello'], fn: async (o, raw) => { pr(raw.replace(/^\s*\S+\s?/, '').replace(/^["']|["']$/g, '')); } },
    { n: 'Get-Date', a: ['date'], s: 'Show the date and time.', u: 'Get-Date', ex: ['Get-Date'], fn: async () => { pr(new Date().toString()); } },
    { n: 'Exit', a: ['quit'], s: 'Close the Start menu or the console window.', u: 'exit', ex: ['exit'], fn: async () => { if (UI.open) W.nxsClose(); else { try { cls(); } catch (_) {} } } }
  ];
  const CMD_BY = {};
  CMDS.forEach(c => { CMD_BY[c.n.toLowerCase()] = c; c.a.forEach(x => { CMD_BY[x.toLowerCase()] = c; }); });
  const ALLNAMES = CMDS.reduce((l, c) => l.concat([c.n], c.a), []);

  const exec = async (line) => {
    line = String(line || '').trim(); if (!line) return;
    const a = tok(line); if (!a.length) return;
    const c = CMD_BY[a[0].toLowerCase()];
    if (!c) {
      const r = await resolve(a[0]);
      if (r && r.node !== ROOT && a.length === 1) { if (isDir(r.node)) { CWD = r.names; setPrompt(); return; } return CMD_BY['start-process'].fn(parseArgs(a), 'start ' + line); }
      const k = findApp(a[0]);
      pr(a[0] + " : The term '" + a[0] + "' is not recognized as the name of a cmdlet, function, script file, or operable program." + (k ? '\nDid you mean: Start-Process ' + k : '\nType Get-Help for the command list.'), 'err');
      return;
    }
    try { await c.fn(parseArgs(a.slice(1)), line); } catch (e) { pr(c.n + ' : ' + (e && e.message || e), 'err'); }
  };
  const pyLine = async (line) => {
    pr(promptText() + line, 'echo');
    if (/^\s*(exit|quit)\(\)\s*$/.test(line)) { CON.py = false; CON.pyBuf = []; setPrompt(); return; }
    if (CON.pyBuf.length || /:\s*$/.test(line)) { if (line.trim()) { CON.pyBuf.push(line); setPrompt(); return; } }
    const src = CON.pyBuf.length ? CON.pyBuf.join('\n') + '\n' : line; CON.pyBuf = []; setPrompt();
    if (src.trim()) await pyRun(src, true);
  };
  const run = async function (line, quiet) {
    line = String(line == null ? '' : line);
    buildConsole();
    const t = line.trim();
    if (t && CON.hist[CON.hist.length - 1] !== t) { CON.hist.push(t); if (CON.hist.length > 200) CON.hist = CON.hist.slice(-200); lsSet('nx_nxs_hist', CON.hist); }
    CON.hi = CON.hist.length;
    if (CON.py) { await pyLine(line); return; }
    if (!quiet) pr(promptText() + line, 'echo');
    if (!t) return;
    let parts = t.split(/;(?=(?:[^"']|"[^"]*"|'[^']*')*$)/);
    for (let i = 0; i < parts.length; i++) {
      let p = parts[i].trim();
      if (/\|(?=(?:[^"']|"[^"]*"|'[^']*')*$)/.test(p)) { pr('Pipelines are not supported yet; running the first command only.', 'warn'); p = p.split('|')[0].trim(); }
      await exec(p);
    }
    setPrompt();
  };

  const commonPrefix = (l) => l.reduce((a, b) => { let i = 0; while (i < a.length && i < b.length && a[i].toLowerCase() === b[i].toLowerCase()) i++; return a.slice(0, i); });
  const complete = async () => {
    const inp = CON.inp, v = inp.value;
    const m = v.match(/^([\s\S]*?)(\S*)$/); const head = m[1], last = m[2];
    let cands = [];
    if (CON.py) return;
    if (!head.trim()) cands = ALLNAMES.filter(n => n.toLowerCase().indexOf(last.toLowerCase()) === 0);
    else if (last.charAt(0) !== '-') {
      const unq = last.replace(/^["']/, '');
      const i = Math.max(unq.lastIndexOf('\\'), unq.lastIndexOf('/'));
      const dirPart = i >= 0 ? unq.slice(0, i + 1) : '', pre = unq.slice(i + 1).toLowerCase();
      const r = await resolve(dirPart || '.');
      if (r && isDir(r.node)) cands = (await kidsOf(r.node)).filter(k => k.n.toLowerCase().indexOf(pre) === 0).map(k => dirPart + k.n + (isDir(k) ? '\\' : ''));
    }
    if (!cands.length) { beep(220); return; }
    const q = (s) => /\s/.test(s) ? '"' + s + '"' : s;
    if (cands.length === 1) { inp.value = head + q(cands[0]) + (/\\$/.test(cands[0]) ? '' : ' '); return; }
    const cp = commonPrefix(cands);
    if (cp.length > last.replace(/^["']/, '').length) inp.value = head + cp;
    else { pr(promptText() + v, 'echo'); pr(cands.map(c => c.replace(/^.*[\\\/](?=.)/, '')).join('   '), 'dim'); }
  };

  /* ------------------------------------------------------------------
     Search across the drive (skips GitHub, which loads on demand)
  ------------------------------------------------------------------ */
  const searchAll = async (q) => {
    q = String(q || '').trim().toLowerCase(); if (!q) return [];
    const res = [], seenApp = {};
    const walkT = async (node, path, depth) => {
      if (depth > 4) return;
      const ks = await kidsOf(node);
      for (let i = 0; i < ks.length; i++) {
        const k = ks[i], p = path.concat(k.n);
        const hay = (k.n + ' ' + (k.t || '') + ' ' + (k.d || '')).toLowerCase();
        if (hay.indexOf(q) >= 0 && !(k.k === 'app' && seenApp[k.app])) { if (k.k === 'app') seenApp[k.app] = 1; res.push(Object.assign({}, k, { _path: p, d: pathStr(p) + (k.k === 'app' ? '' : ' · ' + (k.d || '')) })); }
        if (isDir(k) && !k.remote) await walkT(k, p, depth + 1);
      }
    };
    await walkT(ROOT, [], 0);
    CMDS.forEach(c => { if ((c.n + ' ' + c.a.join(' ') + ' ' + c.s).toLowerCase().indexOf(q) >= 0) res.push({ n: c.n, k: 'cmd', i: '⌨', t: c.n, d: c.s + ' · Enter shows its help', cmd: 'Get-Help ' + c.n }); });
    const rank = (x) => ((x.t || x.n).toLowerCase().indexOf(q) === 0 ? 0 : 1) * 10 + ({ app: 0, dir: 1, py: 2, file: 3, api: 3, cmd: 4 }[x.k] || 5);
    return res.map((x, i) => [x, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]).slice(0, 80);
  };

  /* ------------------------------------------------------------------
     Start menu UI: Nexus XP SP4 behavior, Garden look
     Outer frame: slate gray-blue beveled chrome. Inner panels: deep-blue
     translucent gradient, silver borders, gold labels. MD3 elevation,
     state layers, ripple, emphasized easing. CSS only, transform/opacity
     animations, all off under prefers-reduced-motion.
  ------------------------------------------------------------------ */
  const EZ = 'cubic-bezier(.2,0,0,1)';
  const CSS = [
    ":root{--nxs-ez:" + EZ + ";--nxs-gold:#ffe98a;--nxs-silver:#d9dfeb;--nxs-e1:0 1px 2px rgba(0,0,0,.30),0 1px 3px 1px rgba(0,0,0,.15);--nxs-e2:0 1px 2px rgba(0,0,0,.30),0 2px 6px 2px rgba(0,0,0,.15);--nxs-e3:0 4px 8px 3px rgba(0,0,0,.15),0 1px 3px rgba(0,0,0,.30),0 10px 24px rgba(4,8,30,.45)}",
    /* outer frame: slate gray-blue beveled chrome */
    "#nxs-menu,.nxs-dlg{position:fixed;z-index:80;display:none;flex-direction:column;font:12px/1.25 Tahoma,Verdana,'Trebuchet MS',sans-serif;color:#fff;text-shadow:1px 1px 0 #10162a,0 0 2px rgba(0,0,0,.45);background:linear-gradient(160deg,#8b98b4 0%,#6a7794 20%,#4d5974 58%,#343e56 100%);border:2px solid;border-color:#f4f6fb #8d96ac #6b7489 #e6eaf2;border-radius:16px 16px 8px 8px;box-shadow:inset 0 0 0 1px #252d42,inset 1px 1px 0 2px rgba(255,255,255,.16),var(--nxs-e3);padding:5px;box-sizing:border-box;-webkit-user-select:none;user-select:none;outline:none}",
    "#nxs-menu{left:2px;bottom:34px;width:min(440px,calc(100vw - 4px));max-height:calc(100vh - 40px);transform-origin:0 100%}",
    "#nxs-menu *,.nxs-sub *,.nxs-dlg *,.nxs-x *{box-sizing:border-box}",
    "#nxs-menu.nxs-anim{opacity:0;transform:perspective(900px) rotateX(9deg) translateY(14px) scale(.97);transition:opacity 240ms var(--nxs-ez),transform 280ms var(--nxs-ez)}#nxs-menu.nxs-anim.on{opacity:1;transform:none}",
    ".nxs-head{display:flex;align-items:center;gap:8px;padding:6px 8px 8px;border-radius:12px 12px 4px 4px;position:relative;overflow:hidden}",
    ".nxs-head:before,.nxs-foot:before{content:'';position:absolute;left:0;right:0;top:0;height:50%;background:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,0));pointer-events:none}",
    ".nxs-av{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:24px;text-shadow:none;background:linear-gradient(180deg,#3a5bd0,#0e1c60);border:2px solid var(--nxs-silver);box-shadow:var(--nxs-e2),inset 0 8px 10px -6px rgba(255,255,255,.55)}",
    ".nxs-who{font-size:15px;font-weight:bold;flex:1}.nxs-badge{font:bold 9px/1 Verdana,sans-serif;color:var(--nxs-gold);border:1px solid rgba(255,233,138,.6);border-radius:8px;padding:3px 6px;background:rgba(14,28,96,.55)}",
    ".nxs-cols{display:flex;gap:5px;min-height:0;flex:1}",
    /* inner panels: deep-blue translucent, silver border, gloss band, shimmer */
    ".nxs-pan{position:relative;overflow:hidden;background:linear-gradient(180deg,rgba(58,91,208,.93) 0%,rgba(36,62,160,.93) 45%,rgba(14,28,96,.95) 100%);border:1px solid var(--nxs-silver);border-radius:12px;box-shadow:inset 0 0 0 1px rgba(10,18,60,.8),inset 0 1px 0 1px rgba(255,255,255,.22),var(--nxs-e1)}",
    ".nxs-pan:before{content:'';position:absolute;left:1px;right:1px;top:1px;height:42%;border-radius:11px 11px 40% 40%/11px 11px 18px 18px;background:linear-gradient(180deg,rgba(255,255,255,.20),rgba(255,255,255,.04) 70%,rgba(255,255,255,0));pointer-events:none;z-index:0}",
    ".nxs-pan:after{content:'';position:absolute;top:0;bottom:0;left:0;width:60%;background:linear-gradient(105deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.10) 50%,rgba(255,255,255,0) 70%);transform:translateX(-120%);animation:nxsShim 7s var(--nxs-ez) infinite;pointer-events:none;z-index:0;will-change:transform}",
    "@keyframes nxsShim{0%,62%{transform:translateX(-120%)}100%{transform:translateX(260%)}}",
    ".nxs-pan>*{position:relative;z-index:1}",
    ".nxs-left{flex:0 0 53%;display:flex;flex-direction:column;padding:4px}.nxs-right{flex:1;padding:4px;background:linear-gradient(180deg,rgba(46,74,184,.93),rgba(14,28,96,.95))}",
    ".nxs-grow{flex:1;min-height:8px}",
    ".nxs-sep{height:1px;margin:4px 6px;background:linear-gradient(90deg,rgba(217,223,235,0),rgba(217,223,235,.75),rgba(217,223,235,0))}",
    /* rows: MD3 state layers, bloom on selection, ripple host */
    ".nxs-row{position:relative;display:flex;align-items:center;gap:6px;min-height:34px;padding:3px 8px 3px 20px;border-radius:8px;cursor:pointer;overflow:hidden;transition:background-color 200ms var(--nxs-ez),box-shadow 250ms var(--nxs-ez)}",
    ".nxs-row:after{content:'';position:absolute;inset:0;border-radius:inherit;background:#fff;opacity:0;transition:opacity 200ms var(--nxs-ez);pointer-events:none}",
    ".nxs-row:hover:after{opacity:.08}.nxs-row:focus-visible:after{opacity:.12}.nxs-row:active:after{opacity:.12}",
    ".nxs-row.sel{background:linear-gradient(90deg,rgba(255,233,138,.24),rgba(120,170,255,.20) 70%,rgba(120,170,255,.06));box-shadow:inset 0 0 0 1px rgba(255,255,255,.38),0 0 14px 1px rgba(110,160,255,.55),0 0 3px rgba(255,233,138,.6)}",
    ".nxs-row.bold .nxs-tx b{font-size:12.5px}.nxs-row:not(.bold) .nxs-tx b{font-weight:normal}",
    ".nxs-hand{position:absolute;left:2px;top:50%;margin-top:-9px;font-size:15px;line-height:18px;opacity:0;color:#fff;text-shadow:0 0 6px rgba(160,200,255,.9),1px 1px 0 #000;transition:opacity 200ms var(--nxs-ez)}",
    ".nxs-row.sel .nxs-hand{opacity:1;animation:nxsBob .6s var(--nxs-ez) infinite alternate}@keyframes nxsBob{from{transform:translateX(-2px)}to{transform:translateX(2px)}}",
    ".nxs-ic{flex:0 0 26px;font-size:19px;text-align:center;text-shadow:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.5))}.nxs-row.big .nxs-ic{font-size:24px;flex-basis:32px}",
    ".nxs-tx{flex:1;min-width:0;display:flex;flex-direction:column}.nxs-tx b,.nxs-tx small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nxs-tx small{font-size:10px;color:var(--nxs-gold);opacity:.92}.nxs-tx u{text-decoration:underline}",
    ".nxs-ar{font-size:9px;color:var(--nxs-gold)}",
    ".nxs-all{justify-content:center;font-weight:bold}.nxs-all .nxs-tx{flex:0 1 auto}.nxs-all .nxs-ar{margin-left:6px;font-size:11px}",
    /* footer */
    ".nxs-foot{position:relative;overflow:hidden;display:flex;justify-content:flex-end;gap:6px;padding:6px 4px 2px}",
    ".nxs-btn{position:relative;overflow:hidden;all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:4px 12px;border-radius:16px;font-weight:bold;color:#fff;background:linear-gradient(180deg,rgba(58,91,208,.95),rgba(14,28,96,.95));border:1px solid var(--nxs-silver);box-shadow:var(--nxs-e1),inset 0 8px 8px -6px rgba(255,255,255,.5);transition:box-shadow 250ms var(--nxs-ez),transform 200ms var(--nxs-ez)}",
    ".nxs-btn{position:relative;overflow:hidden}.nxs-btn:hover,.nxs-btn:focus-visible{box-shadow:var(--nxs-e2),0 0 12px rgba(110,160,255,.6),inset 0 8px 8px -6px rgba(255,255,255,.6)}.nxs-btn:active{transform:scale(.97)}.nxs-btn .nxs-ic{flex:0 0 auto;font-size:16px}.nxs-btn.off .nxs-ic{color:#ff9a8a}",
    /* cascades */
    ".nxs-sub{position:fixed;z-index:81;min-width:220px;max-width:min(340px,96vw);max-height:calc(100vh - 44px);overflow:auto;padding:4px;font:12px/1.25 Tahoma,Verdana,sans-serif;color:#fff;text-shadow:1px 1px 0 #10162a;box-shadow:inset 0 0 0 1px rgba(10,18,60,.8),inset 0 1px 0 1px rgba(255,255,255,.22),var(--nxs-e2);opacity:0;transform:translateX(-6px) scale(.98);transform-origin:0 0;transition:opacity 200ms var(--nxs-ez),transform 250ms var(--nxs-ez)}",
    ".nxs-sub.on{opacity:1;transform:none}.nxs-sub:after{animation-duration:9s}.nxs-sub .nxs-row{min-height:30px}.nxs-empty{padding:8px 12px;color:var(--nxs-gold)}",
    /* ripple */
    ".nxs-ripple{position:absolute;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.45) 0%,rgba(255,233,138,.18) 55%,rgba(255,255,255,0) 70%);transform:scale(0);opacity:1;animation:nxsRip 450ms var(--nxs-ez) forwards;z-index:2}@keyframes nxsRip{to{transform:scale(1);opacity:0}}",
    /* dialogs */
    ".nxs-dlg{left:50%;top:30%;width:min(400px,96vw);transform:translateX(-50%);z-index:96;padding:6px}.nxs-dlg h3{margin:0;padding:4px 8px 8px;font-size:14px}.nxs-dlg .nxs-pan{padding:10px}.nxs-dlg p{margin:0 0 8px;color:#eef}.nxs-dlg label{color:var(--nxs-gold);font-weight:bold}",
    ".nxs-dlg input{width:100%;margin-top:4px;padding:7px 9px;border-radius:8px;border:1px solid var(--nxs-silver);background:rgba(4,10,40,.6);color:#fff;font:13px Consolas,'Lucida Console',monospace;outline:none;text-shadow:none;transition:box-shadow 200ms var(--nxs-ez)}.nxs-dlg input:focus{box-shadow:0 0 0 2px rgba(255,233,138,.6),0 0 12px rgba(110,160,255,.6)}",
    ".nxs-dlg .nxs-acts{display:flex;justify-content:flex-end;gap:6px;padding-top:8px;flex-wrap:wrap}",
    ".nxs-big3{display:flex;justify-content:space-around;gap:8px;padding:6px 0}.nxs-big3 .nxs-btn{flex-direction:column;border-radius:16px;padding:10px 14px;min-width:92px;justify-content:center}.nxs-big3 .nxs-btn .nxs-ic{font-size:26px}",
    /* explorer window + console */
    ".nxs-x{display:flex;flex-direction:column;gap:6px;height:66vh;min-height:340px;padding:6px;border-radius:16px;color:#fff;font:12px/1.3 Tahoma,Verdana,sans-serif;text-shadow:1px 1px 0 #10162a;background:linear-gradient(160deg,#8b98b4 0%,#6a7794 20%,#4d5974 58%,#343e56 100%);border:2px solid;border-color:#f4f6fb #8d96ac #6b7489 #e6eaf2;box-shadow:inset 0 0 0 1px #252d42,inset 1px 1px 0 2px rgba(255,255,255,.16)}",
    ".nxs-x-bar{display:flex;align-items:center;gap:6px;padding:5px}.nxs-x-bar .nxs-btn{min-height:30px;padding:3px 10px}.nxs-x-addr{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:2px}",
    ".nxs-crumb{all:unset;cursor:pointer;position:relative;overflow:hidden;padding:4px 8px;min-height:26px;display:inline-flex;align-items:center;border-radius:8px;font-weight:bold}.nxs-crumb:hover,.nxs-crumb:focus-visible{background:rgba(255,255,255,.12)}.nxs-x-addr i{font-style:normal;color:var(--nxs-gold)}",
    ".nxs-x-q{flex:0 0 200px;padding:6px 9px;border-radius:16px;border:1px solid var(--nxs-silver);background:rgba(4,10,40,.55);color:#fff;font:inherit;outline:none;text-shadow:none}.nxs-x-q:focus{box-shadow:0 0 0 2px rgba(255,233,138,.6)}",
    ".nxs-x-list{flex:1 1 55%;min-height:0;overflow:auto;padding:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;align-content:start}",
    ".nxs-tile{all:unset;box-sizing:border-box;position:relative;overflow:hidden;cursor:pointer;display:flex;align-items:center;gap:8px;min-height:48px;padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(217,223,235,.25);transition:box-shadow 250ms var(--nxs-ez),background-color 200ms var(--nxs-ez)}",
    ".nxs-tile:hover{background:rgba(255,255,255,.10)}.nxs-tile:focus-visible{background:linear-gradient(90deg,rgba(255,233,138,.22),rgba(120,170,255,.2));box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),0 0 14px rgba(110,160,255,.55)}.nxs-tile .nxs-ic{font-size:24px;flex-basis:30px}",
    ".nxs-x-conbox{flex:1 1 45%;min-height:150px;padding:0;display:flex}",
    ".nxs-con{flex:1;display:flex;flex-direction:column;min-height:0;height:100%;background:linear-gradient(180deg,rgba(18,44,130,.96),rgba(4,14,58,.98));border-radius:11px;font:12.5px/1.35 Consolas,'Lucida Console','Courier New',monospace;color:#eef1ff;text-shadow:0 0 4px rgba(120,170,255,.35);-webkit-user-select:text;user-select:text}",
    ".nxs-con-out{flex:1;overflow:auto;padding:6px 10px}.nxs-l{white-space:pre-wrap;word-break:break-word;min-height:1.2em}.nxs-echo{color:#fff}.nxs-err{color:#ff9a9a}.nxs-warn{color:#ffe98a}.nxs-ok{color:#9af5b4}.nxs-dim{color:#a9bce6}.nxs-hd{color:#ffe98a;font-weight:bold}.nxs-dir{color:#8fdcff}",
    ".nxs-con-line{display:flex;align-items:center;padding:5px 10px 7px;border-top:1px solid rgba(217,223,235,.25)}.nxs-con-ps{white-space:pre;color:#ffe98a}.nxs-con-in{flex:1;min-width:0;background:transparent;border:0;outline:none;color:#fff;font:inherit;caret-color:#ffe98a;padding:0;text-shadow:inherit}",
    "@media (max-width:640px){#nxs-menu{left:0;width:100vw;bottom:40px}.nxs-sub{max-width:92vw}.nxs-x-q{flex-basis:120px}.nxs-x{height:calc(100vh - 120px)}}",
    "body.nx-mobile #nxs-menu{bottom:40px}",
    "@media (prefers-reduced-motion:reduce){#nxs-menu,#nxs-menu *,.nxs-sub,.nxs-sub *,.nxs-dlg *,.nxs-x *{animation:none!important;transition:none!important}#nxs-menu.nxs-anim{opacity:1;transform:none}.nxs-sub{opacity:1;transform:none}.nxs-pan:after,.nxs-ripple{display:none!important}}"
  ].join('');

  const UI = { open: false, built: false, col: 'L', idx: -1, L: [], R: [], subs: [], hoverT: null, classicOnce: false };
  let M = null;
  const ensureCss = () => { if (!g$('nxs-css')) { const st = D.createElement('style'); st.id = 'nxs-css'; st.textContent = CSS; (D.head || D.body).appendChild(st); } };
  const ripple = (e) => {
    const host = e.target && e.target.closest ? e.target.closest('.nxs-row,.nxs-btn,.nxs-tile,.nxs-crumb') : null;
    if (!host) return;
    try {
      const r = host.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2 || 120;
      const x = (e.clientX || (r.left + r.width / 2)) - r.left - s / 2, y = (e.clientY || (r.top + r.height / 2)) - r.top - s / 2;
      const sp = D.createElement('span'); sp.className = 'nxs-ripple';
      sp.style.width = sp.style.height = s + 'px'; sp.style.left = x + 'px'; sp.style.top = y + 'px';
      host.appendChild(sp); setTimeout(() => { try { sp.remove(); } catch (_) {} }, 600);
    } catch (_) {}
  };
  D.addEventListener('pointerdown', ripple, true);

  /* ---------------- menu content ---------------- */
  const launchApp = (k) => { closeAll(); W.nxsClose(); const m = lsGet('nx_mru', []); lsSet('nx_mru', [k].concat((Array.isArray(m) ? m : []).filter(x => x !== k)).slice(0, 8)); openA(k); };
  const appItem = (k, bold, sub) => { const a = AP()[k] || {}; return { t: sub || a.t || k, d: bold ? (a.t || k) : '', i: appIcon(k, a), bold: !!bold, big: !!bold, run: () => launchApp(k) }; };
  const nodeItem = (node, path) => {
    const it = { t: node.k === 'app' ? (node.t || node.n) : (node.t || node.n), i: node.i || '📄' };
    if (isDir(node)) { it.sub = async () => (await kidsOf(node)).map(k => nodeItem(k, path.concat(k.n))); return it; }
    if (node.k === 'app') { it.run = () => launchApp(node.app); return it; }
    if (node.k === 'cmd') { it.run = () => W.nxsExplore(path.slice(0, -1), node.cmd); return it; }
    if (node.k === 'py') { it.run = () => W.nxsExplore(path.slice(0, -1), 'python ' + quoteP(path)); return it; }
    it.run = () => W.nxsExplore(path.slice(0, -1), 'Get-Content ' + quoteP(path));
    return it;
  };
  const dirItem = (names, label, icon) => ({ t: label, i: icon, sub: async () => { const r = await walkNames(names); return r ? (await kidsOf(r.node)).map(k => nodeItem(k, r.names.concat(k.n))) : [{ t: 'module offline', i: '⚠', run: () => {} }]; } });
  const PIN = ['moarzilla', 'ie'];
  const leftItems = () => {
    const A = AP(), l = [];
    if (A.moarzilla) l.push(appItem('moarzilla', true, 'Internet'));
    if (A.ie) l.push(Object.assign(appItem('ie', true, 'Recommended Sites'), { d: 'Internet Explorer 6.0' }));
    l.push({ t: 'Nexus PowerShell', d: 'NX:\\ drive explorer and console', i: '⌨', bold: true, big: true, run: () => W.nxsExplore(null) });
    l.push({ sep: true });
    let mru = lsGet('nx_mru', []); if (!Array.isArray(mru)) mru = [];
    const pick = mru.concat(['ubuntu', 'kimba', 'steam', 'notepad', 'calc', 'paint', 'pet']).filter((k, i, arr) => A[k] && PIN.indexOf(k) < 0 && arr.indexOf(k) === i).slice(0, 6);
    pick.forEach(k => l.push(appItem(k, false)));
    l.push({ grow: true, sep: true });
    l.push({ t: 'All Programs', i: '▶', all: true, sub: allPrograms });
    return l;
  };
  /* v12.3: All Programs shows Startup (Start Folder) and the typed folders from modules/apptypes.js
     (window.nxAppTypesGarden), asked fresh each time the cascade opens; the flat Apps folder is the fallback. */
  const nxTypedPrograms = () => {
    let ty = null;
    try { if (typeof W.nxAppTypesGarden === 'function') ty = W.nxAppTypesGarden({ launch: launchApp, icon: appIcon }); } catch (e) { console.warn('nxshell typed programs', e); }
    return Array.isArray(ty) && ty.length ? ty.concat([{ sep: true }]) : [dirItem(['Apps'], 'Apps (' + Object.keys(AP()).length + ')', '🎒')];
  };
  const allPrograms = async () => [
    ...nxTypedPrograms(),
    dirItem(['Server'], 'Server · Tomcat/KimbaCat', '🐈'),
    dirItem(['Linux'], 'Linux', '🐧'),
    dirItem(['Python'], 'Python', '🐍'),
    { sep: true },
    { t: 'Nexus PowerShell', i: '⌨', run: () => W.nxsExplore(null) },
    { t: 'Run...', i: '🏃', run: () => W.nxsRunDialog() }
  ];
  const rightItems = () => [
    { t: 'NX:\\Apps', i: '🎒', bold: true, run: () => W.nxsExplore(['Apps']) },
    { t: 'My Recent Commands', i: '🕘', bold: true, sub: async () => { const h = CON.hist.slice(-12).reverse(); return h.length ? h.map(c => ({ t: c, i: '⌨', run: () => W.nxsExplore(null, c) })) : [{ t: '(Empty)', i: '·', run: () => {} }]; } },
    { t: 'NX:\\Server', i: '🐈', bold: true, run: () => W.nxsExplore(['Server']) },
    { t: 'NX:\\Linux', i: '🐧', bold: true, run: () => W.nxsExplore(['Linux']) },
    { t: 'NX:\\Python', i: '🐍', bold: true, run: () => W.nxsExplore(['Python']) },
    { t: 'NX: Drive', i: '💽', bold: true, run: () => W.nxsExplore([]) },
    { sep: true },
    { t: 'Control Panel', i: '⚙', run: () => { if (AP().cpanel) launchApp('cpanel'); else W.nxsExplore(null, 'Get-Help Set-StartMenu'); } },
    { t: 'Start Menu Style', i: '🎛', sub: async () => [
      { t: (ST.mode === 'garden' ? '● ' : '○ ') + 'Nexus Garden (this menu)', i: '☞', run: () => { W.nxsSetMenu('garden'); } },
      { t: (ST.mode === 'classic' ? '● ' : '○ ') + 'Classic Nexus XP', i: '🪟', run: () => { W.nxsSetMenu('classic'); openClassic(); } },
      { sep: true },
      { t: 'Open the classic menu once', i: '↩', run: () => openClassic() },
      { t: 'Cursor sound: ' + (ST.sound ? 'On' : 'Off'), i: '🔔', run: () => { ST.sound = !ST.sound; lsSet('nx_nxs_sound', ST.sound); } }
    ] },
    { t: 'GitHub Repo', i: '🃏', run: () => W.nxsExplore(['Server', 'GitHub']) },
    { sep: true },
    { t: 'Help and Support', i: '❓', run: () => W.nxsExplore(null, 'Get-Help') },
    { t: 'Search', i: '🔍', run: () => W.nxsExplore(null, null, true) },
    { t: 'Run...', i: '🏃', run: () => W.nxsRunDialog() }
  ];

  const accel = (t) => { const s = String(t || ''), m = s.match(/[A-Za-z0-9]/); if (!m) return esc(s); const i = m.index; return esc(s.slice(0, i)) + '<u>' + esc(s[i]) + '</u>' + esc(s.slice(i + 1)); };
  const rowHtml = (it, col, i, sel) => it.sep ? (it.grow ? "<div class='nxs-grow'></div>" : '') + "<div class='nxs-sep' role='separator'></div>"
    : "<div class='nxs-row" + (it.bold ? ' bold' : '') + (it.big ? ' big' : '') + (it.all ? ' nxs-all' : '') + (sel ? ' sel' : '') + "' role='menuitem' tabindex='-1' data-col='" + col + "' data-i='" + i + "'" + (it.sub ? " aria-haspopup='true'" : '') + "><span class='nxs-hand' aria-hidden='true'>☞</span><span class='nxs-ic' aria-hidden='true'>" + esc(it.i || '') + "</span><span class='nxs-tx'><b>" + accel(it.t) + '</b>' + (it.d ? '<small>' + esc(it.d) + '</small>' : '') + "</span>" + (it.sub ? "<span class='nxs-ar' aria-hidden='true'>▶</span>" : '') + '</div>';

  const build = () => {
    ensureCss();
    if (UI.built && M && D.body.contains(M)) return;
    M = D.createElement('div'); M.id = 'nxs-menu'; M.className = 'nxs-anim'; M.setAttribute('role', 'menu'); M.setAttribute('aria-label', 'Start Menu'); M.tabIndex = -1;
    M.innerHTML = "<div class='nxs-head'><div class='nxs-av' aria-hidden='true'>🦆</div><span class='nxs-who'>Administrator</span><span class='nxs-badge'>NEXUS XP SP4 · NX:\\</span></div>" +
      "<div class='nxs-cols'><div class='nxs-pan nxs-left' id='nxs-L'></div><div class='nxs-pan nxs-right' id='nxs-R'></div></div>" +
      "<div class='nxs-foot'><button class='nxs-btn' id='nxs-logoff' type='button'><span class='nxs-ic'>🔑</span>Log Off</button><button class='nxs-btn off' id='nxs-turnoff' type='button'><span class='nxs-ic'>⏻</span>Turn Off Computer</button></div>";
    D.body.appendChild(M); UI.built = true;
    M.addEventListener('click', (e) => { const r = e.target.closest('.nxs-row'); if (!r) return; mainClick(r.getAttribute('data-col'), +r.getAttribute('data-i'), r); });
    M.addEventListener('mouseover', (e) => { const r = e.target.closest('.nxs-row'); if (!r) return; mainHover(r.getAttribute('data-col'), +r.getAttribute('data-i'), r); });
    g$('nxs-logoff').onclick = () => { closeAll(); W.nxsClose(); say('Logged off'); try { if (typeof W.nxEraLock === 'function') W.nxEraLock(); } catch (_) {} };
    g$('nxs-turnoff').onclick = () => { closeAll(); W.nxsClose(); W.nxsTurnOff(); };
  };
  const renderMain = () => {
    if (!M) return;
    UI.L = leftItems(); UI.R = rightItems();
    g$('nxs-L').innerHTML = UI.L.map((it, i) => rowHtml(it, 'L', i, UI.col === 'L' && UI.idx === i)).join('');
    g$('nxs-R').innerHTML = UI.R.map((it, i) => rowHtml(it, 'R', i, UI.col === 'R' && UI.idx === i)).join('');
  };
  const listOf = (col) => col === 'L' ? UI.L : UI.R;
  const rowEl = (col, i) => M ? M.querySelector(".nxs-row[data-col='" + col + "'][data-i='" + i + "']") : null;
  const markMain = () => {
    if (!M) return;
    [].forEach.call(M.querySelectorAll('.nxs-row'), (el) => el.classList.toggle('sel', el.getAttribute('data-col') === UI.col && +el.getAttribute('data-i') === UI.idx));
    const el = rowEl(UI.col, UI.idx); if (el && !UI.subs.length) { try { el.focus({ preventScroll: true }); } catch (_) {} }
  };
  const selectable = (l, i) => l[i] && !l[i].sep;
  const step = (l, from, d) => { if (!l.length) return -1; let i = from; for (let n = 0; n < l.length; n++) { i = (i + d + l.length) % l.length; if (selectable(l, i)) return i; } return -1; };

  /* ---------------- cascades ---------------- */
  const closeSubs = (level) => { while (UI.subs.length > level) { const s = UI.subs.pop(); try { s.el.remove(); } catch (_) {} } };
  const closeAll = () => { clearTimeout(UI.hoverT); closeSubs(0); };
  const placeSub = (el, anchor) => {
    try {
      const r = anchor.getBoundingClientRect(), w = el.offsetWidth || 240, h = el.offsetHeight || 0, vw = W.innerWidth, vh = W.innerHeight;
      let left = r.right - 3, top = r.top - 4;
      if (left + w > vw - 2) left = Math.max(2, r.left - w + 3);
      if (top + h > vh - 34) top = Math.max(2, vh - 34 - h);
      el.style.left = left + 'px'; el.style.top = top + 'px';
    } catch (_) {}
  };
  const renderSub = (s) => { s.el.innerHTML = s.items.length ? s.items.map((it, i) => rowHtml(it, 'S' + s.level, i, i === s.idx)).join('') : "<div class='nxs-empty'>(Empty)</div>"; };
  const markSub = (s) => {
    [].forEach.call(s.el.querySelectorAll('.nxs-row'), (el) => el.classList.toggle('sel', +el.getAttribute('data-i') === s.idx));
    const el = s.el.querySelector(".nxs-row[data-i='" + s.idx + "']"); if (el) { try { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' }); } catch (_) {} }
  };
  const openSub = async (level, item, anchor, selFirst) => {
    closeSubs(level);
    const el = D.createElement('div'); el.className = 'nxs-pan nxs-sub'; el.setAttribute('role', 'menu'); el.innerHTML = "<div class='nxs-empty'>Loading…</div>";
    D.body.appendChild(el);
    const s = { el: el, items: [], idx: -1, level: level, anchor: anchor, item: item };
    UI.subs.push(s);
    placeSub(el, anchor);
    requestAnimationFrame(() => el.classList.add('on'));
    el.addEventListener('mouseover', (e) => { const r = e.target.closest('.nxs-row'); if (!r) return; const i = +r.getAttribute('data-i'); subHover(s, i, r); });
    el.addEventListener('click', (e) => { const r = e.target.closest('.nxs-row'); if (!r) return; s.idx = +r.getAttribute('data-i'); activateSub(s, r, false); });
    let items = [];
    try { items = await item.sub(); } catch (e) { items = [{ t: 'module offline: ' + (e && e.message || e), i: '⚠', run: () => {} }]; }
    if (UI.subs.indexOf(s) < 0) return s;
    s.items = Array.isArray(items) ? items : [];
    if (selFirst) s.idx = step(s.items, -1, 1);
    renderSub(s); placeSub(el, anchor); if (selFirst) markSub(s);
    return s;
  };
  const subHover = (s, i, r) => {
    if (s.idx === i && UI.subs[UI.subs.length - 1] !== s) { clearTimeout(UI.hoverT); return; }
    s.idx = i; markSub(s); beep(880);
    clearTimeout(UI.hoverT);
    const it = s.items[i];
    UI.hoverT = setTimeout(() => { if (UI.subs.indexOf(s) < 0) return; if (it && it.sub) openSub(s.level + 1, it, r, false); else closeSubs(s.level + 1); }, 400);
  };
  const activateSub = (s, r, kb) => {
    const it = s.items[s.idx]; if (!it || it.sep) return;
    clearTimeout(UI.hoverT); beep(1320);
    if (it.sub) { openSub(s.level + 1, it, r || s.el.querySelector(".nxs-row[data-i='" + s.idx + "']") || s.el, kb); return; }
    closeAll(); W.nxsClose();
    try { it.run(); } catch (e) { console.warn('nxshell menu', e); }
  };
  const mainHover = (col, i, r) => {
    if (UI.col === col && UI.idx === i) return;
    UI.col = col; UI.idx = i; markMain(); beep(880);
    clearTimeout(UI.hoverT);
    const it = listOf(col)[i];
    UI.hoverT = setTimeout(() => { if (!UI.open) return; if (it && it.sub) openSub(0, it, r, false); else closeSubs(0); }, 400);
  };
  const mainClick = (col, i, r) => {
    UI.col = col; UI.idx = i; markMain();
    const it = listOf(col)[i]; if (!it || it.sep) return;
    clearTimeout(UI.hoverT); beep(1320);
    if (it.sub) { if (UI.subs.length && UI.subs[0].item === it) closeSubs(0); else openSub(0, it, r, false); return; }
    closeAll(); W.nxsClose();
    try { it.run(); } catch (e) { console.warn('nxshell menu', e); }
  };

  /* ---------------- keyboard (Nexus XP Start menu model) ---------------- */
  const letterJump = (items, from, ch) => {
    const hits = []; items.forEach((it, i) => { if (!it.sep && String(it.t || '').replace(/^[^A-Za-z0-9]+/, '').charAt(0).toLowerCase() === ch) hits.push(i); });
    if (!hits.length) return null;
    const next = hits.find(i => i > from); return { idx: next == null ? hits[0] : next, unique: hits.length === 1 };
  };
  const onKey = (e) => {
    if (!UI.open) return;
    const k = e.key, t = e.target;
    if (t && t.closest && t.closest('.nxs-dlg')) return;
    const stop = () => { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); };
    const top = UI.subs[UI.subs.length - 1];
    if (k === 'Escape') { stop(); if (top) { closeSubs(UI.subs.length - 1); if (UI.subs.length) markSub(UI.subs[UI.subs.length - 1]); else markMain(); } else W.nxsClose(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (top) {
      if (k === 'ArrowDown' || k === 'ArrowUp') { stop(); const n = step(top.items, top.idx, k === 'ArrowDown' ? 1 : -1); if (n >= 0) { top.idx = n; markSub(top); beep(880); closeSubs(top.level + 1); } return; }
      if (k === 'ArrowRight') { stop(); const it = top.items[top.idx]; if (it && it.sub) activateSub(top, null, true); return; }
      if (k === 'ArrowLeft') { stop(); closeSubs(UI.subs.length - 1); if (UI.subs.length) markSub(UI.subs[UI.subs.length - 1]); else markMain(); return; }
      if (k === 'Enter' || k === ' ') { stop(); if (top.idx >= 0) activateSub(top, null, true); return; }
      if (k === 'Home' || k === 'End') { stop(); top.idx = k === 'Home' ? step(top.items, -1, 1) : step(top.items, top.items.length, -1); markSub(top); return; }
      if (k && k.length === 1 && /[A-Za-z0-9]/.test(k)) { stop(); const j = letterJump(top.items, top.idx, k.toLowerCase()); if (j) { top.idx = j.idx; markSub(top); if (j.unique) activateSub(top, null, true); } return; }
      return;
    }
    const l = listOf(UI.col);
    if (k === 'ArrowDown' || k === 'ArrowUp') { stop(); const n = step(l, UI.idx < 0 ? (k === 'ArrowDown' ? -1 : l.length) : UI.idx, k === 'ArrowDown' ? 1 : -1); if (n >= 0) { UI.idx = n; markMain(); beep(880); } return; }
    if (k === 'ArrowRight') { stop(); const it = l[UI.idx]; if (it && it.sub) { openSub(0, it, rowEl(UI.col, UI.idx) || M, true); return; } if (UI.col === 'L') { UI.col = 'R'; UI.idx = step(UI.R, -1, 1); markMain(); } return; }
    if (k === 'ArrowLeft') { stop(); if (UI.col === 'R') { UI.col = 'L'; UI.idx = step(UI.L, -1, 1); markMain(); } return; }
    if (k === 'Tab') { stop(); UI.col = UI.col === 'L' ? 'R' : 'L'; UI.idx = step(listOf(UI.col), -1, 1); markMain(); return; }
    if (k === 'Home' || k === 'End') { stop(); UI.idx = k === 'Home' ? step(l, -1, 1) : step(l, l.length, -1); markMain(); return; }
    if (k === 'Enter' || k === ' ') { stop(); if (UI.idx >= 0) mainClick(UI.col, UI.idx, rowEl(UI.col, UI.idx) || M); return; }
    if (k && k.length === 1 && /[A-Za-z0-9]/.test(k)) {
      stop();
      let j = letterJump(l, UI.idx, k.toLowerCase()), col = UI.col;
      if (!j) { col = UI.col === 'L' ? 'R' : 'L'; j = letterJump(listOf(col), -1, k.toLowerCase()); }
      if (j) { UI.col = col; UI.idx = j.idx; markMain(); if (j.unique) mainClick(col, j.idx, rowEl(col, j.idx) || M); }
    }
  };
  const isStartBtn = (t) => { const b = t && t.closest ? t.closest('button,[onclick]') : null; return !!(b && START_RE.test(b.getAttribute('onclick') || '') && !b.closest('#xm') && !b.closest('#nxs-menu')); };
  const openClassic = () => { closeAll(); W.nxsClose(); UI.classicOnce = true; const xm = g$('xm'); if (xm) xm.style.display = 'block'; };

  /* ---------------- dialogs: Run, Turn Off ---------------- */
  const dialog = (id, html, onKeyFn) => {
    ensureCss();
    const old = g$(id); if (old) old.remove();
    const d = D.createElement('div'); d.id = id; d.className = 'nxs-dlg'; d.setAttribute('role', 'dialog'); d.style.display = 'flex'; d.innerHTML = html;
    D.body.appendChild(d);
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); d.remove(); return; } if (onKeyFn) onKeyFn(e, d); });
    return d;
  };
  W.nxsRunDialog = function () {
    const d = dialog('nxs-run', "<h3>🏃 Run</h3><div class='nxs-pan'><p>Type the name of an app, an NX:\\ folder or file, or a Nexus PowerShell command, and Nexus will open it for you.</p><label for='nxs-run-in'>Open:</label><input id='nxs-run-in' list='nxs-run-dl' autocomplete='off' spellcheck='false'/><datalist id='nxs-run-dl'>" +
      Object.keys(AP()).map(k => "<option value='" + esc(k) + "'>").join('') + CON.hist.slice(-10).map(c => "<option value='" + esc(c) + "'>").join('') +
      "</datalist><div class='nxs-acts'><button class='nxs-btn' type='button' id='nxs-run-ok'>OK</button><button class='nxs-btn' type='button' id='nxs-run-no'>Cancel</button><button class='nxs-btn' type='button' id='nxs-run-br'>Browse...</button></div></div>",
      (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    const inp = g$('nxs-run-in');
    const go = async () => {
      const v = String(inp.value || '').trim(); d.remove(); if (!v) return;
      const k = Object.keys(AP()).find(x => x.toLowerCase() === v.toLowerCase());
      if (k) { launchApp(k); return; }
      const r = /[\\\/]|^nx:/i.test(v) ? await resolve(v) : null;
      if (r && isDir(r.node)) { W.nxsExplore(r.names); return; }
      W.nxsExplore(null, r ? 'Start-Process ' + quoteP(r.names) : (CMD_BY[tok(v)[0] ? tok(v)[0].toLowerCase() : ''] ? v : 'Start-Process ' + (/\s/.test(v) ? '"' + v + '"' : v)));
    };
    g$('nxs-run-ok').onclick = go; g$('nxs-run-no').onclick = () => d.remove(); g$('nxs-run-br').onclick = () => { d.remove(); W.nxsExplore([]); };
    setTimeout(() => { try { inp.focus(); } catch (_) {} }, 30);
  };
  W.nxsTurnOff = function () {
    const d = dialog('nxs-off', "<h3>Turn off computer</h3><div class='nxs-pan'><div class='nxs-big3'><button class='nxs-btn' type='button' id='nxs-off-sb'><span class='nxs-ic'>🌙</span>Stand By</button><button class='nxs-btn off' type='button' id='nxs-off-to'><span class='nxs-ic'>⏻</span>Turn Off</button><button class='nxs-btn' type='button' id='nxs-off-rs'><span class='nxs-ic'>🔄</span>Restart</button></div><div class='nxs-acts'><button class='nxs-btn' type='button' id='nxs-off-no'>Cancel</button></div></div>");
    g$('nxs-off-sb').onclick = () => { d.remove(); say('Standing by'); };
    g$('nxs-off-to').onclick = () => { d.remove(); say('Shutting down'); };
    g$('nxs-off-rs').onclick = () => { d.remove(); say('Restarting'); setTimeout(() => { try { location.reload(); } catch (_) {} }, 400); };
    g$('nxs-off-no').onclick = () => d.remove();
    setTimeout(() => { try { g$('nxs-off-to').focus(); } catch (_) {} }, 30);
  };

  /* ---------------- NX Explorer window (folders + console) ---------------- */
  const X = { path: [], back: [], items: [], pending: null, q: '' };
  const quoteP = (names) => '"' + pathStr(names) + '"';
  const xRender = () => {
    const L = g$('nxs-x-list'), A = g$('nxs-x-addr'); if (!L || !A) return;
    A.innerHTML = X.q ? "<button class='nxs-crumb' data-p='0'>💽 NX:\\</button><i>›</i><b style='padding:4px 8px'>Search: " + esc(X.q) + '</b>'
      : ["<button class='nxs-crumb' data-p='0'>💽 NX:\\</button>"].concat(X.path.map((p, i) => "<i>›</i><button class='nxs-crumb' data-p='" + (i + 1) + "'>" + esc(p) + '</button>')).join('');
    L.innerHTML = X.items.length ? X.items.map((x, i) => "<button class='nxs-tile' type='button' data-i='" + i + "' title='" + esc(x.d || '') + "'><span class='nxs-ic' aria-hidden='true'>" + esc(x.i || '📄') + "</span><span class='nxs-tx'><b>" + esc(x.k === 'up' ? '..' : (x.t || x.n)) + '</b><small>' + esc(x.d || '') + '</small></span></button>').join('') : "<div class='nxs-empty'>" + (X.q ? 'Nothing matches.' : 'This folder is empty.') + '</div>';
  };
  const xLoad = async (path, noHist) => {
    const L = g$('nxs-x-list'); if (!L) return;
    if (!noHist && pathStr(path) !== pathStr(X.path)) X.back.push(X.path.slice());
    X.q = ''; const q = g$('nxs-x-q'); if (q) q.value = '';
    L.innerHTML = "<div class='nxs-empty'>Loading…</div>";
    const r = await walkNames(path) || { node: ROOT, names: [] };
    X.path = r.names;
    const ks = isDir(r.node) ? await kidsOf(r.node) : [];
    X.items = ks.map(k => Object.assign({}, k, { _path: r.names.concat(k.n) }));
    if (r.names.length) X.items.unshift({ n: '..', k: 'up', i: '⮌', d: 'Up one level' });
    xRender();
  };
  const xSearch = async (q) => { X.q = q; if (!q) return xLoad(X.path, true); X.items = await searchAll(q); xRender(); };
  const xOpen = (x) => {
    if (!x) return;
    if (x.k === 'up') return xLoad(X.path.slice(0, -1));
    if (isDir(x)) return xLoad(x._path || []);
    if (x.k === 'app') return launchApp(x.app);
    const inp = CON.inp;
    if (x.k === 'cmd') return run(x.cmd);
    if (x.k === 'py') return run('python ' + quoteP(x._path || []));
    run('Get-Content ' + quoteP(x._path || []));
    if (inp) { try { inp.focus(); } catch (_) {} }
  };
  const xMount = () => {
    ensureCss();
    const host = g$('nxs-winhost'); if (!host) return;
    host.appendChild(buildConsole()); setPrompt();
    g$('nxs-x-list').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) xOpen(X.items[+b.getAttribute('data-i')]); });
    g$('nxs-x-list').addEventListener('keydown', (e) => { if (e.key === 'Backspace') { e.preventDefault(); xLoad(X.path.slice(0, -1)); } });
    g$('nxs-x-addr').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) xLoad(X.path.slice(0, +b.getAttribute('data-p'))); });
    g$('nxs-x-back').onclick = () => { if (X.back.length) xLoad(X.back.pop(), true); };
    g$('nxs-x-up').onclick = () => xLoad(X.path.slice(0, -1));
    let qt = null; const q = g$('nxs-x-q');
    q.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => xSearch(q.value.trim()), 150); });
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (X.items[0]) xOpen(X.items[0]); } });
    const p = X.pending || {}; X.pending = null;
    xLoad(p.path || X.path || [], true).then(() => {
      if (p.search) { try { q.focus(); } catch (_) {} }
      else setTimeout(() => { try { CON.inp.focus(); } catch (_) {} }, 40);
    });
    if (p.cmd) run(p.cmd);
    xp(5, 'Opened Nexus PowerShell');
  };
  W.nxsExplore = function (path, cmd, search) {
    closeAll(); W.nxsClose();
    if (g$('nxs-x-list') && g$('nxs-winhost') && D.body.contains(g$('nxs-winhost'))) {
      if (path) xLoad(path); if (cmd) run(cmd);
      if (search) { try { g$('nxs-x-q').focus(); } catch (_) {} } else { try { CON.inp.focus(); } catch (_) {} }
      return;
    }
    X.pending = { path: path, cmd: cmd, search: search };
    openA('nxshell');
  };

  /* ---------------- public API ---------------- */
  W.nxsOpen = function () {
    build();
    const xm = g$('xm'); if (xm && xm.style.display === 'block') { UI.classicOnce = false; xm.style.display = 'none'; }
    closeAll(); UI.open = true; UI.col = 'L'; UI.idx = -1;
    renderMain();
    M.classList.remove('on'); M.style.display = 'flex';
    void M.offsetWidth; M.classList.add('on');
    try { M.focus({ preventScroll: true }); } catch (_) {}
    beep(990); say('Start menu');
    return true;
  };
  W.nxsClose = function () { closeAll(); if (!M) return; UI.open = false; M.style.display = 'none'; M.classList.remove('on'); };
  W.nxsToggle = function () { if (UI.open) W.nxsClose(); else W.nxsOpen(); };
  W.nxsSetMenu = function (mode) {
    ST.mode = String(mode).toLowerCase() === 'classic' ? 'classic' : 'garden';
    try { localStorage.setItem('nx_startmenu', ST.mode); } catch (_) {}
    if (ST.mode === 'classic' && UI.open) W.nxsClose();
    say('Start menu: ' + ST.mode);
    return ST.mode;
  };
  W.nxsRun = function (cmd) { buildConsole(); return run(cmd); };
  W.NXS = { __v: '2.0.0', run: W.nxsRun, open: W.nxsOpen, close: W.nxsClose, toggle: W.nxsToggle, setMenu: W.nxsSetMenu, explore: W.nxsExplore, resolve: resolve, root: ROOT, search: searchAll, commands: CMDS, get mode() { return ST.mode; }, get cwd() { return pathStr(CWD); }, get isOpen() { return UI.open; }, console: () => buildConsole() };

  /* ---------------- window app ---------------- */
  if (typeof APPS !== 'undefined') {
    APPS.nxshell = {
      l: 'NX Shell', t: 'Nexus PowerShell · NX:\\ Explorer',
      h: "<div class='nxs-x'><div class='nxs-pan nxs-x-bar'><button class='nxs-btn' type='button' id='nxs-x-back' aria-label='Back'>◀ Back</button><button class='nxs-btn' type='button' id='nxs-x-up' aria-label='Up one level'>▲ Up</button><div class='nxs-x-addr' id='nxs-x-addr' aria-label='Address'></div><input class='nxs-x-q' id='nxs-x-q' type='search' placeholder='Search apps, files, commands' aria-label='Search apps, files and commands' autocomplete='off'/></div>" +
        "<div class='nxs-pan nxs-x-list' id='nxs-x-list' aria-label='Folder contents'></div><div class='nxs-pan nxs-x-conbox' id='nxs-winhost'></div></div>",
      mount: xMount
    };
  }

  /* ---------------- hook the Start buttons ---------------- */
  const boot = () => {
    if (!D.body || W.__nxsBooted) return; W.__nxsBooted = true;
    W.addEventListener('click', (e) => {
      if (ST.mode !== 'garden' || !isStartBtn(e.target)) return;
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      W.nxsToggle();
    }, true);
    W.addEventListener('keydown', onKey, true);
    const outside = (e) => {
      if (!UI.open || !M) return;
      const t = e.target;
      if (M.contains(t) || isStartBtn(t) || UI.subs.some(s => s.el.contains(t))) return;
      W.nxsClose();
    };
    D.addEventListener('mousedown', outside, true);
    D.addEventListener('touchstart', outside, { capture: true, passive: true });
    const xm = g$('xm');
    if (xm && typeof MutationObserver === 'function') new MutationObserver(() => {
      if (xm.style.display !== 'block') { UI.classicOnce = false; return; }
      if (ST.mode === 'garden' && !UI.classicOnce) { xm.style.display = 'none'; W.nxsToggle(); }
    }).observe(xm, { attributes: true, attributeFilter: ['style'] });
    if (typeof W.nxEraStart === 'function' && !W.nxEraStart.__nxs) {
      const orig = W.nxEraStart;
      const wrapped = function () { if (ST.mode === 'garden') return W.nxsToggle(); return orig.apply(this, arguments); };
      wrapped.__nxs = 1; W.nxEraStart = wrapped;
    }
    setTimeout(() => {
      try {
        const x = g$('xm'); if (!x || g$('nxs-classic-hook')) return;
        const cols = x.children[1], tgt = (cols && cols.children[0] && cols.children[0].children[0]) || x;
        const it = D.createElement('div'); it.id = 'nxs-classic-hook'; it.className = 'menu-item font-bold text-indigo-900'; it.setAttribute('role', 'menuitem'); it.tabIndex = 0;
        it.innerHTML = "<span class='text-base'>☞</span> <div><div>Garden Start menu</div><div class='text-[9px] text-slate-500 font-normal'>Nexus PowerShell · NX:\\ drive</div></div>";
        it.onclick = () => { W.nxsSetMenu('garden'); const xx = g$('xm'); if (xx) xx.style.display = 'none'; W.nxsOpen(); };
        tgt.insertBefore(it, tgt.firstChild);
      } catch (e) { console.warn('nxshell classic hook', e); }
    }, 0);
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();

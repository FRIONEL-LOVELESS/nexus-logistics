/* =====================================================================
   KIMBACAT OPEN-API MODULE (Tomcat-compatible, in-page)
   window.KIMBACAT = { routes, get(path), post(path, body), register(path, fn), serve() }
   Open JSON endpoints, no keys, no login. window.fetch is intercepted ONLY
   for URLs whose path starts with /kimbacat/api/ (same origin). Every other
   request goes to the real network untouched.
   Optional: KIMBACAT.useRemote('https://your-tomcat-host') sends calls to the
   real KimbaCat server (out/kimbacat-server, context path /kimbacat).
   ===================================================================== */
(function () {
  if (window.KIMBACAT && window.KIMBACAT.__open) return;
  const g$ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&#38;' }[c]));
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const realFetch = window.fetch ? window.fetch.bind(window) : null;
  const PREFIX = '/kimbacat/api/';
  const BOOT = Date.now();
  const FEED_ABS = 'https://nexus-logistics.blogspot.com/feeds/posts/default?alt=json';
  const HDR = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Server': 'KimbaCat/10.1 Open-API (in-page)' };
  let remote = '';
  const hits = [];

  // normalize '/api/x', '/kimbacat/api/x', 'api/x', full same-origin URL -> { path: '/api/x', query: {} }
  const norm = (input) => {
    let u;
    try { u = new URL(String(input || '/api/health'), location.href); } catch (_) { u = { pathname: String(input), searchParams: new URLSearchParams() }; }
    let p = u.pathname || '/';
    if (p.indexOf('/kimbacat/') === 0) p = p.slice(9);
    if (p.indexOf('/api') !== 0) p = '/api/' + p.replace(/^\/+/, '');
    p = p.replace(/\/+$/, '') || '/api';
    const query = {}; try { u.searchParams.forEach((v, k) => { query[k] = v; }); } catch (_) {}
    return { path: p, query: query };
  };
  const stripHtml = (h) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const getJSON = async (url, ms) => {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const to = setTimeout(() => { try { ctl && ctl.abort(); } catch (_) {} }, ms || 10000);
    try { const r = await realFetch(url, ctl ? { signal: ctl.signal } : undefined); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(to); }
  };
  const mapFeed = (j) => {
    const f = (j && j.feed) || {};
    return {
      blog: f.title ? f.title.$t : 'Nexus Logistics',
      total: f.openSearch$totalResults ? +f.openSearch$totalResults.$t : (f.entry || []).length,
      posts: (f.entry || []).map(e => ({
        id: e.id ? String(e.id.$t).split('post-').pop() : '',
        title: e.title ? e.title.$t : '(untitled)',
        published: e.published ? e.published.$t : null,
        updated: e.updated ? e.updated.$t : null,
        url: ((e.link || []).find(l => l.rel === 'alternate') || {}).href || null,
        labels: (e.category || []).map(c => c.term),
        summary: stripHtml((e.content || e.summary || {}).$t).slice(0, 240)
      }))
    };
  };

  /* ---------------- route table ---------------- */
  const routes = {};
  const register = function (path, fn, meta) {
    const p = norm(path).path;
    routes[p] = { fn: fn, method: (meta && meta.method) || 'GET', desc: (meta && meta.desc) || '' };
    return p;
  };

  register('/api', () => ({ name: 'KimbaCat Open-API', base: PREFIX, auth: 'none (open)', endpoints: Object.keys(routes).map(p => ({ path: PREFIX + p.slice(5), method: routes[p].method, desc: routes[p].desc })) }), { desc: 'Index of every endpoint' });
  register('/api/health', () => ({ status: 'UP', server: 'KimbaCat/10.1 Open-API', mode: remote ? 'remote: ' + remote : 'in-page', uptimeSec: Math.round((Date.now() - BOOT) / 1000), time: new Date().toISOString(), online: navigator.onLine !== false, routes: Object.keys(routes).length, requests: hits.length }), { desc: 'Liveness + uptime' });
  register('/api/apps', (req) => {
    const list = typeof APPS === 'undefined' ? [] : Object.keys(APPS).map(k => ({ key: k, label: APPS[k].l || k, title: APPS[k].t || k, interactive: typeof APPS[k].mount === 'function' }));
    if (req.query.key) { const a = list.find(x => x.key === req.query.key); return a ? a : { __status: 404, error: 'No app with key ' + req.query.key }; }
    if (req.method === 'POST' && req.body && req.body.open) {
      if (typeof APPS !== 'undefined' && APPS[req.body.open]) { try { openApp(req.body.open); } catch (_) {} return { opened: req.body.open }; }
      return { __status: 404, error: 'No app with key ' + req.body.open };
    }
    return { count: list.length, apps: list };
  }, { method: 'GET,POST', desc: 'Desktop apps (?key=pet). POST {"open":"pet"} opens one' });
  register('/api/posts', async (req) => {
    const max = Math.max(1, Math.min(50, +req.query.max || 10)), q = (req.query.q || '').toLowerCase(), label = req.query.label || '';
    const qs = '&max-results=' + max;
    let data = null, source = '';
    const tries = [['/feeds/posts/default?alt=json' + qs, 'same-origin feed'], [FEED_ABS + qs, 'nexus-logistics.blogspot.com feed']];
    for (const t of tries) { try { data = mapFeed(await getJSON(t[0], 9000)); source = t[1]; break; } catch (_) {} }
    if (!data) return { __status: 503, error: 'Blog feed unreachable (offline or blocked).', posts: [], hint: 'Works on the live blog, or deploy kimbacat-server and call KIMBACAT.useRemote(url).' };
    let posts = data.posts;
    if (q) posts = posts.filter(p => (p.title + ' ' + p.summary).toLowerCase().indexOf(q) >= 0);
    if (label) posts = posts.filter(p => p.labels.indexOf(label) >= 0);
    return { blog: data.blog, source: source, total: data.total, count: posts.length, posts: posts };
  }, { desc: 'Blog posts from the Blogger feed (?max=10&q=word&label=x)' });
  register('/api/weather', async (req) => {
    const w = window.GPS_WEATHER || {};
    if (req.query.refresh && typeof w.refresh === 'function') { try { await w.refresh(); } catch (_) {} }
    const t = typeof w.temp === 'number' ? w.temp : null;
    return { lat: w.lat == null ? null : w.lat, lon: w.lon == null ? null : w.lon, tempC: t, tempF: t == null ? null : +(t * 9 / 5 + 32).toFixed(1), humidity: w.hum == null ? null : w.hum, pressureHpa: w.pres == null ? null : w.pres, windKmh: w.wind == null ? null : w.wind, windDir: w.windDir || null, condition: w.cond || 'Unknown', icon: w.icon || '', source: w.src || 'none', updated: w.updated ? new Date(w.updated).toISOString() : null, provider: 'Open-Meteo' };
  }, { desc: 'Desktop weather (GPS_WEATHER). ?refresh=1 re-reads it' });
  register('/api/navi', (req) => {
    if (req.method === 'POST') {
      if (!window.NAVI) return { __status: 503, error: 'NetNavi module not loaded' };
      return { saved: true, data: window.NAVI.set(req.body || {}) };
    }
    let data = null;
    try { data = window.NAVI ? window.NAVI.data() : JSON.parse(localStorage.getItem('nx_navi_v1') || 'null'); } catch (_) {}
    return { navi: data, battle: window.NAVI ? window.NAVI.state() : null, bugFrags: (() => { try { return +JSON.parse(localStorage.getItem('nx_pet_frags') || '0'); } catch (_) { return 0; } })() };
  }, { method: 'GET,POST', desc: 'NetNavi save data + live battle. POST {"navi":"kimbacat","hand":7}' });
  register('/api/chips', (req) => {
    const C = (window.NAVI && window.NAVI.chips) || {};
    let chips = Object.keys(C).map(n => ({ name: n, damage: C[n].d, kind: C[n].k, element: C[n].cat, codes: C[n].codes.split(''), icon: C[n].i, info: C[n].tip }));
    if (req.query.code) chips = chips.filter(c => c.codes.indexOf(req.query.code.toUpperCase()) >= 0 || c.codes.indexOf('*') >= 0);
    if (req.query.name) chips = chips.filter(c => c.name.toLowerCase() === req.query.name.toLowerCase());
    return { count: chips.length, chips: chips, souls: (window.NAVI && window.NAVI.souls) ? Object.keys(window.NAVI.souls).map(k => ({ element: k, name: window.NAVI.souls[k].n, effect: window.NAVI.souls[k].fx })) : [] };
  }, { desc: 'Battle chip catalog (?code=S, ?name=Sword)' });
  register('/api/echo', (req) => ({ method: req.method, path: req.path, query: req.query, body: req.body, time: new Date().toISOString() }), { method: 'GET,POST', desc: 'Echoes your request' });
  register('/api/openapi.json', () => ({
    openapi: '3.0.3', info: { title: 'KimbaCat Open-API', version: '1.0.0', description: 'Open JSON API for the Nexus desktop. No keys, no login.' },
    servers: [{ url: PREFIX.slice(0, -1) }],
    paths: Object.keys(routes).reduce((o, p) => { const ms = routes[p].method.split(','); o[p.slice(4) || '/'] = ms.reduce((m, x) => { m[x.toLowerCase()] = { summary: routes[p].desc, responses: { 200: { description: 'JSON' } } }; return m; }, {}); return o; }, {})
  }), { desc: 'OpenAPI 3 description of this API' });

  /* ---------------- dispatcher ---------------- */
  const request = async function (method, path, body) {
    method = String(method || 'GET').toUpperCase();
    const t0 = (window.performance && performance.now()) || Date.now();
    const r = norm(path);
    if (remote) {
      try {
        const u = remote.replace(/\/+$/, '') + PREFIX + r.path.slice(5) + (Object.keys(r.query).length ? '?' + new URLSearchParams(r.query) : '');
        const res = await realFetch(u, method === 'GET' ? undefined : { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
        let data; try { data = await res.json(); } catch (_) { data = { error: 'Non-JSON reply' }; }
        hits.push({ method: method, path: r.path, status: res.status, at: Date.now() });
        return { status: res.status, headers: HDR, data: data };
      } catch (e) { return { status: 502, headers: HDR, data: { error: 'Remote KimbaCat unreachable: ' + remote, detail: String(e && e.message || e) } }; }
    }
    const rt = routes[r.path];
    let status = 200, data;
    if (!rt) { status = 404; data = { error: 'No route ' + r.path, see: PREFIX.slice(0, -1) }; }
    else if (rt.method.split(',').indexOf(method) < 0 && method !== 'OPTIONS') { status = 405; data = { error: method + ' not allowed on ' + r.path, allow: rt.method }; }
    else if (method === 'OPTIONS') { status = 204; data = null; }
    else {
      try {
        if (typeof body === 'string') { try { body = JSON.parse(body); } catch (_) { body = { text: body }; } }
        data = await rt.fn({ method: method, path: r.path, query: r.query, body: body == null ? null : body });
        if (data && data.__status) { status = data.__status; delete data.__status; }
      } catch (e) { status = 500; data = { error: 'Servlet error', detail: String(e && e.message || e) }; }
    }
    const ms = ((window.performance && performance.now()) || Date.now()) - t0;
    hits.push({ method: method, path: r.path, status: status, ms: +ms.toFixed(2), at: Date.now() });
    if (hits.length > 200) hits.shift();
    try { if (typeof Gundams !== 'undefined' && Gundams.sqlDb) Gundams.sqlDb.run('INSERT INTO catalina_access_log (method, uri, status, duration) VALUES (?, ?, ?, ?)', [method, PREFIX + r.path.slice(5), status, ms]); } catch (_) {}
    return { status: status, headers: HDR, data: data, ms: ms };
  };

  /* ---------------- fetch interception (only /kimbacat/api/) ---------------- */
  const isOurs = (input) => {
    try {
      const raw = typeof input === 'string' ? input : (input && input.url) || String(input);
      if (raw.indexOf(PREFIX) === 0) return true;
      const u = new URL(raw, location.href);
      return u.origin === location.origin && u.pathname.indexOf(PREFIX) === 0;
    } catch (_) { return false; }
  };
  let served = false;
  const serve = function () {
    if (!served && realFetch) {
      served = true;
      window.fetch = function (input, init) {
        if (!isOurs(input)) return realFetch(input, init);
        const url = typeof input === 'string' ? input : input.url;
        const method = (init && init.method) || (input && input.method) || 'GET';
        return request(method, url, init && init.body).then(r => new Response(r.status === 204 ? null : JSON.stringify(r.data, null, 2), { status: r.status, headers: r.headers }));
      };
    }
    // Bridge the classic KimbaCat container so its console can reach the open routes too.
    try {
      if (typeof KimbaCat !== 'undefined' && !KimbaCat.__open) {
        const orig = KimbaCat.dispatch.bind(KimbaCat);
        KimbaCat.__open = true;
        KimbaCat.dispatch = async function (method, url) {
          const p = String(url || '').split('?')[0];
          if (KimbaCat.servlets[p]) return orig(method, url);
          const r = norm(url);
          if (p.indexOf(PREFIX) === 0 || routes[r.path]) { const x = await request(method, url); return { status: x.status, headers: x.headers, body: JSON.stringify(x.data, null, 2), duration: x.ms || 0 }; }
          return orig(method, url);
        };
      }
    } catch (_) {}
    return Object.keys(routes).map(p => PREFIX + p.slice(5));
  };

  window.KIMBACAT = {
    __open: true, version: '1.0.0', prefix: PREFIX, routes: routes,
    get: (path) => request('GET', path).then(r => r.data),
    post: (path, body) => request('POST', path, body).then(r => r.data),
    request: request, register: register, serve: serve, log: () => hits.slice(),
    useRemote: (base) => { remote = String(base || '').trim(); return remote ? 'Remote KimbaCat: ' + remote : 'In-page KimbaCat'; }
  };
  serve();

  /* ---------------- console app: APPS.kimba (enhanced) ---------------- */
  if (typeof APPS === 'undefined') return;
  const btn = "xo px-2 py-0.5 rounded text-[11px]";
  const panel = `<details open class='mt-2 border rounded bg-white p-1 text-xs text-slate-900'><summary class='cursor-pointer font-bold text-blue-900'>🐾 Open-API Explorer (no keys, no login)</summary>
    <div class='text-[10px] text-slate-600 my-1'>Any script on this page can call <code>fetch('/kimbacat/api/health')</code> or <code>KIMBACAT.get('/api/posts')</code>.</div>
    <div id='ko-routes' class='flex flex-wrap gap-1 text-[10px] font-mono'></div>
    <div class='flex gap-1 mt-1'><select id='ko-m' class='border text-xs' aria-label='Method'><option>GET</option><option>POST</option></select><input id='ko-u' class='flex-1 border px-1 font-mono' value='/kimbacat/api/health' aria-label='Endpoint'/><button class='${btn} font-bold' id='ko-go'>Try it</button><button class='${btn}' id='ko-cp'>Copy fetch</button></div>
    <textarea id='ko-b' class='w-full h-12 border p-1 font-mono text-[11px] mt-1' aria-label='JSON body for POST'>{"navi":"kimbacat","hand":7}</textarea>
    <div class='flex gap-1 items-center text-[10px]'><label>Remote server <input id='ko-r' class='border px-1 font-mono w-56' placeholder='https://your-tomcat-host (blank = in-page)' aria-label='Remote KimbaCat base URL'/></label><button class='${btn}' id='ko-rs'>Use</button></div>
    <pre id='ko-out' class='h-40 overflow-auto p-1 mt-1 bg-slate-900 text-emerald-200 text-[11px] font-mono whitespace-pre-wrap' aria-live='polite'>Pick an endpoint.</pre></details>`;
  const mountPanel = () => {
    const out = g$('ko-out'); if (!out) return;
    g$('ko-routes').innerHTML = Object.keys(routes).map(p => `<button class='underline text-blue-800' data-r='${esc(PREFIX + p.slice(5))}' title='${esc(routes[p].desc)}'>${esc(routes[p].method)} ${esc(PREFIX + p.slice(5))}</button>`).join(' ');
    g$('ko-routes').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { g$('ko-u').value = b.dataset.r; g$('ko-go').click(); });
    g$('ko-go').onclick = async () => {
      const m = g$('ko-m').value, u = g$('ko-u').value.trim();
      out.textContent = m + ' ' + u + ' ...';
      try {
        const res = await window.fetch(u.indexOf('/') === 0 ? u : PREFIX + u, m === 'POST' ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: g$('ko-b').value } : undefined);
        const txt = await res.text();
        out.textContent = 'HTTP ' + res.status + '\n' + txt;
        xp(3, 'Called the KimbaCat Open-API');
      } catch (e) { out.textContent = 'Request failed: ' + (e && e.message || e); }
    };
    g$('ko-cp').onclick = () => {
      const m = g$('ko-m').value, u = g$('ko-u').value.trim();
      const s = m === 'POST' ? `fetch('${u}', { method: 'POST', body: JSON.stringify(${g$('ko-b').value.trim() || '{}'}) }).then(r => r.json()).then(console.log);` : `fetch('${u}').then(r => r.json()).then(console.log);`;
      try { navigator.clipboard.writeText(s); out.textContent = 'Copied:\n' + s; } catch (_) { out.textContent = s; }
    };
    g$('ko-r').value = remote;
    g$('ko-rs').onclick = () => { out.textContent = window.KIMBACAT.useRemote(g$('ko-r').value); };
  };
  if (APPS.kimba) {
    const old = APPS.kimba, oldMount = old.mount;
    APPS.kimba = Object.assign({}, old, { h: old.h + panel, mount() { if (typeof oldMount === 'function') { try { oldMount.call(old); } catch (_) {} } mountPanel(); } });
  } else {
    APPS.kimba = { l: 'KimbaCat', t: 'KimbaCat Open-API Console', h: `<div class='text-xs text-slate-900'>${panel}</div>`, mount: mountPanel };
  }
})();

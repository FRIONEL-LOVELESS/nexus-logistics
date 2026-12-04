/* =====================================================================
   GUNDAM.JS 2.1  (loads AFTER kimbacat.js and moarzilla.js; works standalone too)
   v2 keeps every 1.x API and adds Gundam.Menu (FFVIII Garden-style command
   menus with junction slots), Gundam.Dialog and Gundam.Toast (PART 9).
   2.1 adds Gundam.StartMenu.bind (touch-safe Start/menu toggle) and Gundam.Sound
   (soft gesture-only UI sounds, opt-in speech, remembered master mute) (PART 10).
   Uses gfs.css tokens when present. Changelog: GUNDAM-JS-V2.md
   window.Gundam (alias window.GUNDAM) = {
     ai:        Transformers.js (sentiment, summarize, embeddings, chat) in a module Worker
     workers:   Blob-URL worker pool with a Power plan (Balanced / High Performance / Over Budget)
     sql:       sql.js session database, hard cap 13,000 rows across all tables,
                save/load .sqlite, autosave to IndexedDB
     vm / emu:  KimbaLion VirtualBox (v86) + EmulatorJS loader (your own ROM files)
     server:    KimbaLion server: Catalina-style router in a Worker with Python 3
                handlers (Pyodide) + GET /openapi.json (also lists /kimbacat/api/*)
     sec:       Nexus Security Lab helpers (defensive, keyless, browser-safe)
     Material:  Material Design 3 layer (tokens, FFX + dynamic schemes, components)
     navis:     Tomcat.EXE / KimbaCat.EXE / Zero.EXE personalities (+ window.NAVI game)
     moarzilla: about:gundam pages, assistant routing, Material opt-in
     mediaDeck: Material opt-in for the Media Deck sidebar gadget
   }
   Heavy libraries load lazily from jsDelivr / unpkg / cdn.emulatorjs.org on first
   use. No keys, no login. Full API: GUNDAM-JS.md
   Apps: gundam, kimbalion, sqlcon, apiexplorer, seclab, gmaterial (+ gundamxp =
   the older Growth Kernel window if newapps.js defined it).
   ===================================================================== */
(function () {
  if (window.GUNDAM && window.GUNDAM.__v && window.GUNDAM.Material && parseInt(window.GUNDAM.__v, 10) >= 2) return;
  const g$ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&#38;' }[c]));
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const setCl = (fn) => { try { cl = fn; } catch (_) {} };
  const now = () => (window.performance && performance.now) ? performance.now() : Date.now();
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  };
  const btn = 'xo px-2 py-0.5 rounded text-[11px]';
  const HC = Math.max(1, Math.min(64, +navigator.hardwareConcurrency || 4));
  const realFetch = window.fetch ? window.fetch.bind(window) : null;
  const fmtB = (n) => n == null ? 'n/a' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B';
  const pretty = (o) => { try { return typeof o === 'string' ? o : JSON.stringify(o, null, 2); } catch (_) { return String(o); } };
  const errMsg = (e) => String((e && e.message) || e || 'error');
  const dynImport = (u) => (new Function('u', 'return import(u)'))(u);
  const fetchJSON = async (url, ms, init) => {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimeout(() => { try { ctl && ctl.abort(); } catch (_) {} }, ms || 15000);
    try {
      const r = await (realFetch || window.fetch)(url, Object.assign({}, init || {}, ctl ? { signal: ctl.signal } : {}));
      const txt = await r.text();
      let data; try { data = JSON.parse(txt); } catch (_) { data = txt; }
      if (!r.ok) { const e = new Error('HTTP ' + r.status); e.data = data; throw e; }
      return data;
    } finally { clearTimeout(t); }
  };
  const scripts = {};
  const loadScript = (src, test) => {
    if (test && test()) return Promise.resolve(true);
    if (scripts[src]) return scripts[src];
    scripts[src] = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = () => res(true);
      s.onerror = () => { delete scripts[src]; rej(new Error('Could not download ' + src.split('/').slice(0, 5).join('/') + ' (offline or blocked)')); };
      document.head.appendChild(s);
    });
    return scripts[src];
  };
  const download = (name, data, type) => {
    try {
      const b = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { try { URL.revokeObjectURL(a.href); a.remove(); } catch (_) {} }, 1500);
      return true;
    } catch (_) { return false; }
  };
  const CDN = {
    tf: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6',
    sqljs: 'https://cdn.jsdelivr.net/npm/sql.js@1.8.0/dist/',
    pyodide: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/',
    v86: 'https://cdn.jsdelivr.net/npm/v86@0.5.494/build/',
    v86b: 'https://unpkg.com/v86@0.5.494/build/',
    bios: 'https://cdn.jsdelivr.net/gh/copy/v86@master/bios/',
    ejs: 'https://cdn.emulatorjs.org/stable/data/'
  };

  /* =================================================================
     PART 2: WORKERS (Blob-URL pool + Power plan)
     ================================================================= */
  const PLANS = {
    balanced: { label: 'Balanced', size: () => 2, note: '2 workers. Quiet and battery friendly.' },
    high: { label: 'High Performance', size: () => HC, note: HC + ' workers (one per logical core).' },
    over: { label: 'Over Budget', size: () => HC * 2, note: (HC * 2) + ' workers (2x your cores) with a live CPU/heap meter. Warning: this drains battery and can make the page sluggish. Use it plugged in.' }
  };
  const WSRC = "self.onmessage = async function (e) { var m = e.data, t0 = performance.now(); try { var f = (0, eval)('(' + m.fn + ')'); var r = await f(m.data); self.postMessage({ id: m.id, ok: true, result: r, ms: performance.now() - t0 }); } catch (err) { self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err), ms: performance.now() - t0 }); } };";
  const POOL = { slots: [], queue: [], plan: PLANS[LS.get('gundam_power_plan', 'balanced')] ? LS.get('gundam_power_plan', 'balanced') : 'balanced', url: null, seq: 0, done: 0, failed: 0, acc: 0, last: now(), noWorker: false, meter: { cpu: 0, lag: 0, heapUsed: null, heapLimit: null, battery: null }, meterT: null, lagT: null, lagLast: 0 };
  const canWorker = () => typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && !!(URL && URL.createObjectURL);
  function mkSlot() {
    if (!POOL.url) POOL.url = URL.createObjectURL(new Blob([WSRC], { type: 'text/javascript' }));
    const s = { w: new Worker(POOL.url), busy: false, job: null, started: 0, retire: false };
    s.w.onmessage = (e) => finishJob(s, e.data || {});
    s.w.onerror = (e) => { try { e.preventDefault(); } catch (_) {} if (s.job) finishJob(s, { id: s.job.id, ok: false, error: (e && e.message) || 'Worker error' }); };
    return s;
  }
  function finishJob(s, msg) {
    const j = s.job; if (!j || msg.id !== j.id) return;
    clearTimeout(j.to);
    const t = now(); POOL.acc += t - Math.max(s.started, POOL.last);
    s.busy = false; s.job = null;
    if (msg.ok) { POOL.done++; j.res(msg.result); } else { POOL.failed++; j.rej(new Error(msg.error)); }
    if (s.retire) { try { s.w.terminate(); } catch (_) {} POOL.slots.splice(POOL.slots.indexOf(s), 1); }
    pump();
  }
  function resizePool() {
    if (!canWorker() || POOL.noWorker) return;
    const n = PLANS[POOL.plan].size();
    while (POOL.slots.filter(s => !s.retire).length < n) { try { POOL.slots.push(mkSlot()); } catch (e) { POOL.noWorker = true; break; } }
    let extra = POOL.slots.filter(s => !s.retire).length - n;
    for (let i = POOL.slots.length - 1; i >= 0 && extra > 0; i--) {
      const s = POOL.slots[i]; if (s.retire) continue;
      if (!s.busy) { try { s.w.terminate(); } catch (_) {} POOL.slots.splice(i, 1); } else s.retire = true;
      extra--;
    }
    pump();
  }
  function pump() {
    while (POOL.queue.length) {
      const s = POOL.slots.find(x => !x.busy && !x.retire); if (!s) return;
      const j = POOL.queue.shift();
      s.busy = true; s.job = j; s.started = now();
      j.to = setTimeout(() => {
        // runaway job: kill this worker, replace it, reject the job
        try { s.w.terminate(); } catch (_) {}
        const i = POOL.slots.indexOf(s); if (i >= 0) POOL.slots.splice(i, 1);
        POOL.failed++; s.job = null; j.rej(new Error('Job timed out after ' + j.timeout + ' ms; its worker was restarted'));
        resizePool();
      }, j.timeout);
      try { s.w.postMessage({ id: j.id, fn: j.fn, data: j.data }); }
      catch (e) { clearTimeout(j.to); s.busy = false; s.job = null; j.rej(new Error('Data could not be sent to a worker: ' + errMsg(e))); }
    }
  }
  function sampleMeter() {
    const t = now(), dt = Math.max(1, t - POOL.last);
    let acc = POOL.acc; POOL.slots.forEach(s => { if (s.busy) acc += t - Math.max(s.started, POOL.last); });
    const size = Math.max(1, POOL.slots.length);
    POOL.meter.cpu = Math.max(0, Math.min(100, Math.round(acc / (size * dt) * 100)));
    POOL.acc = 0; POOL.last = t;
    try { const m = performance.memory; if (m) { POOL.meter.heapUsed = m.usedJSHeapSize; POOL.meter.heapLimit = m.jsHeapSizeLimit; } } catch (_) {}
  }
  function startMeter() {
    if (POOL.meterT) return;
    POOL.last = now(); POOL.acc = 0; POOL.lagLast = now();
    POOL.meterT = setInterval(sampleMeter, 1000);
    POOL.lagT = setInterval(() => { const t = now(); POOL.meter.lag = Math.max(0, Math.round(t - POOL.lagLast - 250)); POOL.lagLast = t; }, 250);
    try { if (navigator.getBattery) navigator.getBattery().then(b => { const up = () => { POOL.meter.battery = { level: Math.round(b.level * 100), charging: !!b.charging }; }; up(); b.addEventListener('levelchange', up); b.addEventListener('chargingchange', up); }).catch(() => {}); } catch (_) {}
  }
  function stopMeter() { clearInterval(POOL.meterT); clearInterval(POOL.lagT); POOL.meterT = POOL.lagT = null; }
  const WORKERS = {
    plans: PLANS,
    get plan() { return POOL.plan; },
    setPlan(p) {
      if (!PLANS[p]) return 'Unknown plan: ' + p;
      POOL.plan = p; LS.set('gundam_power_plan', p);
      if (POOL.slots.length) resizePool();
      if (p === 'over') startMeter();
      return PLANS[p].label + ': ' + PLANS[p].note;
    },
    size: () => PLANS[POOL.plan].size(),
    run(fn, data, opts) {
      const src = typeof fn === 'function' ? fn.toString() : String(fn || '');
      const timeout = Math.max(100, +(opts && opts.timeout) || 30000);
      if (!canWorker() || POOL.noWorker) {
        // no Worker support: run on the main thread so callers still get an answer
        return Promise.resolve().then(() => (0, eval)('(' + src + ')')(data));
      }
      if (!POOL.slots.length) resizePool();
      if (POOL.noWorker) return Promise.resolve().then(() => (0, eval)('(' + src + ')')(data));
      return new Promise((res, rej) => { POOL.queue.push({ id: ++POOL.seq, fn: src, data: data, res: res, rej: rej, timeout: timeout }); pump(); });
    },
    map(fn, list, opts) { return Promise.all((list || []).map(x => WORKERS.run(fn, x, opts))); },
    async bench(tasks) {
      const n = Math.max(1, Math.min(64, +tasks || WORKERS.size() * 2));
      const job = function (d) { let c = 0; for (let i = 2; i < d.limit; i++) { let p = true; for (let j = 2; j * j <= i; j++) { if (i % j === 0) { p = false; break; } } if (p) c++; } return c; };
      const t0 = now();
      const out = await WORKERS.map(job, Array.from({ length: n }, (_, i) => ({ limit: 120000 + i })), { timeout: 60000 });
      const ms = now() - t0;
      xp(5, 'Ran a worker benchmark');
      return { plan: PLANS[POOL.plan].label, threads: POOL.noWorker ? 0 : POOL.slots.length, logicalCores: HC, tasks: n, totalMs: +ms.toFixed(1), avgTaskMs: +(ms / n).toFixed(1), tasksPerSec: +(n / (ms / 1000)).toFixed(2), primesFound: out.reduce((a, b) => a + b, 0), mainThreadFallback: POOL.noWorker || !canWorker() };
    },
    stats: () => ({ plan: POOL.plan, label: PLANS[POOL.plan].label, target: PLANS[POOL.plan].size(), live: POOL.slots.length, busy: POOL.slots.filter(s => s.busy).length, queued: POOL.queue.length, done: POOL.done, failed: POOL.failed, workers: canWorker() && !POOL.noWorker }),
    meter: () => Object.assign({}, POOL.meter, { live: !!POOL.meterT }),
    startMeter: startMeter, stopMeter: stopMeter,
    shutdown() { POOL.slots.forEach(s => { try { s.w.terminate(); } catch (_) {} }); POOL.slots = []; POOL.queue.splice(0).forEach(j => j.rej(new Error('Pool shut down'))); stopMeter(); return 'Worker pool stopped'; }
  };
  if (POOL.plan === 'over') startMeter();

  /* =================================================================
     PART 1: TRANSFORMERS (module Worker, main-thread fallback)
     ================================================================= */
  const MODELS = {
    sentiment: { task: 'sentiment-analysis', model: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english', size: '~68 MB' },
    summarize: { task: 'summarization', model: 'Xenova/t5-small', size: '~78 MB', prefix: 'summarize: ' },
    embeddings: { task: 'feature-extraction', model: 'Xenova/all-MiniLM-L6-v2', size: '~23 MB' },
    chat: { task: 'text2text-generation', model: 'Xenova/LaMini-Flan-T5-77M', size: '~95 MB' }
  };
  // Shared core: runs inside the Worker (via toString) or on the main thread.
  function tfCore(L, P, m, post) {
    L.env.allowLocalModels = false;
    if (!P[m.key]) {
      P[m.key] = L.pipeline(m.task, m.model, { progress_callback: function (p) { post({ id: m.id, progress: { status: p.status, file: p.file || '', progress: p.progress == null ? null : Math.round(p.progress) } }); } });
      P[m.key].catch(function () { delete P[m.key]; });
    }
    return P[m.key].then(function (pipe) {
      if (m.op === 'load') return { loaded: m.key };
      if (m.key === 'embeddings') {
        return pipe(m.input, { pooling: 'mean', normalize: true }).then(function (t) {
          var dims = t.dims, n = dims.length > 1 ? dims[0] : 1, d = dims[dims.length - 1], data = Array.from(t.data), out = [];
          for (var i = 0; i < n; i++) out.push(data.slice(i * d, (i + 1) * d));
          return { dims: dims, vectors: out };
        });
      }
      return pipe(m.input, m.opts || {});
    });
  }
  const TF_WORKER = 'var L = null, P = {};\n' +
    'var tfCore = ' + tfCore.toString() + ';\n' +
    'self.onmessage = async function (e) { var m = e.data; try { if (!L) L = await import(' + JSON.stringify(CDN.tf) + '); var r = await tfCore(L, P, m, function (x) { self.postMessage(x); }); self.postMessage({ id: m.id, ok: true, result: r }); } catch (err) { self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err), importFail: !L }); } };';
  const AI = { mode: 'idle', worker: null, seq: 0, pend: {}, loaded: {}, failed: {}, loading: {}, progress: '', L: null, P: {}, listeners: [] };
  const aiEmit = () => AI.listeners.slice().forEach(f => { try { f(); } catch (_) {} });
  const aiProgress = (key, p) => {
    if (!p) return;
    AI.progress = key + ': ' + (p.status || '') + (p.file ? ' ' + p.file : '') + (p.progress != null ? ' ' + p.progress + '%' : '');
    aiEmit();
  };
  function aiWorker() {
    if (AI.worker || AI.mode === 'main') return AI.worker;
    if (!canWorker()) { AI.mode = 'main'; return null; }
    try {
      const url = URL.createObjectURL(new Blob([TF_WORKER], { type: 'text/javascript' }));
      AI.worker = new Worker(url, { type: 'module' });
      AI.mode = 'worker';
      AI.worker.onmessage = (e) => {
        const m = e.data || {}, p = AI.pend[m.id]; if (!p) return;
        if (m.progress) return aiProgress(p.key, m.progress);
        delete AI.pend[m.id];
        if (m.ok) p.res(m.result);
        else if (m.importFail) { p.fallback(); }
        else p.rej(new Error(m.error));
      };
      AI.worker.onerror = (e) => {
        try { e.preventDefault(); } catch (_) {}
        // module workers unsupported or blocked: move every pending job to the main thread
        try { AI.worker.terminate(); } catch (_) {}
        AI.worker = null; AI.mode = 'main';
        Object.keys(AI.pend).forEach(k => { const p = AI.pend[k]; delete AI.pend[k]; p.fallback(); });
      };
    } catch (_) { AI.worker = null; AI.mode = 'main'; }
    return AI.worker;
  }
  async function aiMain(m) {
    if (!AI.L) AI.L = await dynImport(CDN.tf);
    return tfCore(AI.L, AI.P, m, (x) => aiProgress(m.key, x.progress));
  }
  function aiCall(key, op, input, opts) {
    const M = MODELS[key];
    const m = { id: ++AI.seq, key: key, task: M.task, model: M.model, op: op, input: input, opts: opts || {} };
    AI.loading[key] = true; aiEmit();
    const done = (ok) => (v) => { delete AI.loading[key]; if (ok) { AI.loaded[key] = true; delete AI.failed[key]; } else AI.failed[key] = errMsg(v); aiEmit(); if (!ok) throw v; return v; };
    const runMain = () => aiMain(m);
    const w = aiWorker();
    const p = !w ? runMain() : new Promise((res, rej) => {
      AI.pend[m.id] = { key: key, res: res, rej: rej, fallback: () => { AI.mode = 'main'; runMain().then(res, rej); } };
      try { w.postMessage(m); } catch (e) { delete AI.pend[m.id]; runMain().then(res, rej); }
    });
    return p.then(done(true), done(false));
  }
  const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / (Math.sqrt(x * y) || 1); };
  const histText = (history) => (Array.isArray(history) ? history : []).slice(-6).map(h => {
    if (Array.isArray(h)) return 'User: ' + h[0] + (h[1] ? '\nAssistant: ' + h[1] : '');
    if (h && typeof h === 'object') return ((h.role === 'assistant' || h.role === 'bot') ? 'Assistant: ' : 'User: ') + (h.content || h.text || '');
    return 'User: ' + String(h);
  }).join('\n');
  const AIAPI = {
    models: MODELS,
    get mode() { return AI.mode; },
    progress: () => AI.progress,
    onChange(f) { AI.listeners.push(f); return () => { AI.listeners = AI.listeners.filter(x => x !== f); }; },
    status: () => Object.keys(MODELS).reduce((o, k) => { o[k] = AI.loaded[k] ? 'ready' : AI.loading[k] ? 'loading' : AI.failed[k] ? 'failed: ' + AI.failed[k] : 'not loaded'; return o; }, { mode: AI.mode }),
    isLoaded: (k) => !!AI.loaded[k],
    load: (k) => MODELS[k] ? aiCall(k, 'load').then(() => true) : Promise.reject(new Error('Unknown model ' + k)),
    async sentiment(text) {
      const r = await aiCall('sentiment', 'run', String(text || '').slice(0, 2000));
      const top = Array.isArray(r) ? r[0] : r;
      return { label: top && top.label, score: top && +(+top.score).toFixed(4), model: MODELS.sentiment.model };
    },
    async summarize(text, opts) {
      const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 4000);
      if (t.split(' ').length < 25) return t;
      const r = await aiCall('summarize', 'run', MODELS.summarize.prefix + t, Object.assign({ max_new_tokens: 90, min_length: 15 }, opts || {}));
      return (Array.isArray(r) ? r[0] : r).summary_text || '';
    },
    async embed(texts) {
      const arr = Array.isArray(texts) ? texts.map(String) : [String(texts || '')];
      const r = await aiCall('embeddings', 'run', arr);
      return r.vectors;
    },
    async similarity(a, b) { const v = await AIAPI.embed([a, b]); return +cosine(v[0], v[1]).toFixed(4); },
    cosine: cosine,
    // Stable API for other modules: resolves to a string, or null quickly when the chat model cannot be used.
    ready: () => !!AI.loaded.chat,
    preload: () => AIAPI.load('chat').catch(() => false),
    async chat(systemPrompt, history, userMsg, opts) {
      opts = opts || {};
      const msg = String(userMsg == null ? '' : userMsg).trim(); if (!msg) return null;
      if (AI.failed.chat && !opts.retry) return null;
      if (!AI.loaded.chat) {
        const loading = AIAPI.load('chat').catch(() => false);
        const waitMs = opts.wait === true ? 600000 : Math.max(0, +opts.waitMs || 1500);
        const ok = await Promise.race([loading, new Promise(r => setTimeout(() => r(false), waitMs))]);
        if (!ok) return null;
      }
      const sys = String(systemPrompt || 'You are a helpful assistant. Answer briefly and truthfully.').slice(0, 600);
      let ctx = histText(history); if (ctx.length > 1200) ctx = ctx.slice(-1200);
      const prompt = sys + '\n' + (ctx ? ctx + '\n' : '') + 'User: ' + msg.slice(0, 1200) + '\nAssistant:';
      try {
        const r = await Promise.race([
          aiCall('chat', 'run', prompt, { max_new_tokens: Math.min(256, +opts.maxTokens || 160), repetition_penalty: 1.3, no_repeat_ngram_size: 3 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), +opts.timeoutMs || 90000))
        ]);
        const out = String(((Array.isArray(r) ? r[0] : r) || {}).generated_text || '').trim();
        return out || null;
      } catch (_) { return null; }
    }
  };

  /* =================================================================
     PART 3: SQL (sql.js WASM, 13,000-row session cap, disk + IndexedDB)
     ================================================================= */
  const CAP = 13000;
  const CAP_MSG = 'Row cap reached: the Gundam session database holds at most 13,000 rows (tuples) across all tables. Delete rows or drop a table to insert more.';
  const SQ = { SQL: null, db: null, init: null, saveT: null, savedAt: null, lastTotal: 0, over: false, listeners: [] };
  const qi = (n) => '"' + String(n).replace(/"/g, '""') + '"';
  const sqEmit = () => SQ.listeners.slice().forEach(f => { try { f(); } catch (_) {} });
  function sqTables(db) {
    db = db || SQ.db; if (!db) return [];
    const r = db.exec("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND substr(name, 1, 4) <> '_nx_' ORDER BY name");
    return r[0] ? r[0].values.map(v => ({ name: v[0], virtual: /^\s*create\s+virtual/i.test(v[1] || '') })) : [];
  }
  function sqCounts(db) {
    db = db || SQ.db; const out = {}; let total = 0;
    sqTables(db).forEach(t => { try { const n = db.exec('SELECT count(*) FROM ' + qi(t.name))[0].values[0][0]; out[t.name] = n; total += n; } catch (_) { out[t.name] = null; } });
    return { tables: out, total: total };
  }
  function sqInstallCap() {
    const db = SQ.db; if (!db) return;
    db.run('CREATE TABLE IF NOT EXISTS _nx_cap (n INTEGER NOT NULL)');
    const c = sqCounts(db);
    if (!db.exec('SELECT count(*) FROM _nx_cap')[0].values[0][0]) db.run('INSERT INTO _nx_cap (n) VALUES (?)', [c.total]);
    else db.run('UPDATE _nx_cap SET n = ?', [c.total]);
    const old = db.exec("SELECT name FROM sqlite_master WHERE type = 'trigger' AND substr(name, 1, 7) = '_nxcap_'");
    (old[0] ? old[0].values : []).forEach(v => db.run('DROP TRIGGER IF EXISTS ' + qi(v[0])));
    sqTables(db).forEach(t => {
      if (t.virtual) return;
      const q = qi(t.name);
      db.run('CREATE TRIGGER ' + qi('_nxcap_i_' + t.name) + ' BEFORE INSERT ON ' + q + ' WHEN (SELECT n FROM _nx_cap) >= ' + CAP + " BEGIN SELECT RAISE(ABORT, '" + CAP_MSG.replace(/'/g, "''") + "'); END");
      db.run('CREATE TRIGGER ' + qi('_nxcap_a_' + t.name) + ' AFTER INSERT ON ' + q + ' BEGIN UPDATE _nx_cap SET n = n + 1; END');
      db.run('CREATE TRIGGER ' + qi('_nxcap_d_' + t.name) + ' AFTER DELETE ON ' + q + ' BEGIN UPDATE _nx_cap SET n = n - 1; END');
    });
    SQ.lastTotal = c.total; SQ.over = c.total > CAP;
  }
  function sqResync() {
    const c = sqCounts(); SQ.lastTotal = c.total; SQ.over = c.total > CAP;
    try { SQ.db.run('UPDATE _nx_cap SET n = ?', [c.total]); } catch (_) {}
    return c;
  }
  // IndexedDB autosave
  const idb = () => new Promise((res, rej) => {
    try {
      if (typeof indexedDB === 'undefined') return rej(new Error('IndexedDB is not available in this browser'));
      const r = indexedDB.open('gundam-sql', 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore('files'); } catch (_) {} };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || new Error('IndexedDB open failed'));
    } catch (e) { rej(e); }
  });
  const idbPut = async (key, val) => { const d = await idb(); return new Promise((res, rej) => { const tx = d.transaction('files', 'readwrite'); tx.objectStore('files').put(val, key); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); }); };
  const idbGet = async (key) => { const d = await idb(); return new Promise((res, rej) => { const tx = d.transaction('files', 'readonly'); const q = tx.objectStore('files').get(key); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); }); };
  function sqAutosave() {
    clearTimeout(SQ.saveT);
    SQ.saveT = setTimeout(async () => {
      try { if (!SQ.db) return; await idbPut('autosave', { bytes: SQ.db.export(), at: Date.now(), rows: SQ.lastTotal }); SQ.savedAt = Date.now(); sqEmit(); } catch (_) {}
    }, 1200);
  }
  function sqOpen(bytes) {
    const db = bytes ? new SQ.SQL.Database(bytes) : new SQ.SQL.Database();
    if (bytes) {
      const c = sqCounts(db);
      if (c.total > CAP) { try { db.close(); } catch (_) {} throw new Error('That database has ' + c.total.toLocaleString() + ' rows. The session cap is 13,000 rows across all tables, so it was not loaded.'); }
    }
    if (SQ.db) { try { SQ.db.close(); } catch (_) {} }
    SQ.db = db; sqInstallCap(); sqEmit();
    return sqCounts();
  }
  const SQL = {
    cap: CAP,
    ready: () => !!SQ.db,
    onChange(f) { SQ.listeners.push(f); return () => { SQ.listeners = SQ.listeners.filter(x => x !== f); }; },
    init() {
      if (SQ.init) return SQ.init;
      SQ.init = (async () => {
        if (typeof window.initSqlJs !== 'function') await loadScript(CDN.sqljs + 'sql-wasm.js', () => typeof window.initSqlJs === 'function');
        SQ.SQL = await window.initSqlJs({ locateFile: f => CDN.sqljs + f });
        sqOpen(null);
        return true;
      })().catch(e => { SQ.init = null; throw e; });
      return SQ.init;
    },
    // Runs one or more statements. Returns { results:[{columns, values, sql}], changes, total, cap } or { error }.
    async exec(sqlText, params) {
      try { await SQL.init(); } catch (e) { return { error: 'SQL engine could not load: ' + errMsg(e) }; }
      const text = String(sqlText || '').trim(); if (!text) return { error: 'Type a SQL statement first.' };
      if (/_nx_?cap/i.test(text)) return { error: 'The _nx_cap table and its triggers enforce the 13,000-row cap and cannot be changed.' };
      if (SQ.over && /\binsert\b|\breplace\b/i.test(text)) return { error: CAP_MSG };
      const results = []; let changes = 0, ddl = false, err = null; const t0 = now();
      try {
        if (params && params.length) {
          const st = SQ.db.prepare(text); st.bind(params);
          const cols = st.getColumnNames(), vals = [];
          while (st.step()) vals.push(st.get());
          st.free(); if (/^\s*(insert|update|delete|replace)\b/i.test(text)) changes += SQ.db.getRowsModified();
          if (cols.length) results.push({ sql: text, columns: cols, values: vals });
          ddl = /\b(create|drop|alter)\b/i.test(text);
        } else {
          for (const st of SQ.db.iterateStatements(text)) {
            const s = st.getSQL(); const cols = st.getColumnNames(), vals = [];
            try { while (st.step()) vals.push(st.get()); } finally { st.free(); }
            if (/^\s*(insert|update|delete|replace|with)\b/i.test(s) && !cols.length) changes += SQ.db.getRowsModified();
            if (cols.length) results.push({ sql: s, columns: cols, values: vals });
            if (/^\s*(create|drop|alter)\b/i.test(s)) { ddl = true; sqInstallCap(); }
          }
        }
      } catch (e) { err = errMsg(e); }
      try { if (ddl) sqInstallCap(); } catch (_) {}
      const c = sqResync();
      let warn = null;
      if (c.total > CAP) warn = 'This database now holds ' + c.total.toLocaleString() + ' rows, over the 13,000 cap (a virtual table bypassed the triggers). Further inserts are blocked until rows are deleted.';
      sqAutosave(); sqEmit();
      const out = { results: results, changes: changes, total: c.total, cap: CAP, ms: +(now() - t0).toFixed(2) };
      if (err) out.error = /Row cap reached/.test(err) ? CAP_MSG : err;
      if (warn) out.warning = warn;
      return out;
    },
    // Single result set for APIs: { columns, rows, rowCount, changes, total, cap } or { error }
    async query(sqlText, params) {
      const r = await SQL.exec(sqlText, params);
      const last = r.results && r.results[r.results.length - 1];
      const out = { columns: last ? last.columns : [], rows: last ? last.values.slice(0, 1000) : [], rowCount: last ? last.values.length : 0, statements: r.results ? r.results.length : 0, changes: r.changes || 0, total: r.total, cap: CAP };
      if (r.error) out.error = r.error;
      if (r.warning) out.warning = r.warning;
      return out;
    },
    counts: () => SQ.db ? sqCounts() : { tables: {}, total: 0 },
    usage: () => ({ total: SQ.lastTotal, cap: CAP, pct: Math.round(SQ.lastTotal / CAP * 100), savedAt: SQ.savedAt, ready: !!SQ.db }),
    save() {
      if (!SQ.db) return 'Nothing to save yet: run a statement first.';
      const name = 'gundam-session-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.sqlite';
      return download(name, new Blob([SQ.db.export()], { type: 'application/x-sqlite3' })) ? 'Saved ' + name : 'Download failed.';
    },
    async load(file) {
      if (!file) return 'Choose a .sqlite or .db file first.';
      try { await SQL.init(); const c = sqOpen(new Uint8Array(await file.arrayBuffer())); sqAutosave(); return 'Loaded ' + file.name + ': ' + Object.keys(c.tables).length + ' tables, ' + c.total.toLocaleString() + ' / 13,000 rows.'; }
      catch (e) { return 'Load failed: ' + errMsg(e); }
    },
    async restore() {
      try {
        await SQL.init(); const a = await idbGet('autosave');
        if (!a || !a.bytes) return 'No autosave found in this browser yet.';
        const c = sqOpen(a.bytes); return 'Restored the autosave from ' + new Date(a.at).toLocaleString() + ' (' + c.total.toLocaleString() + ' rows).';
      } catch (e) { return 'Restore failed: ' + errMsg(e); }
    },
    async reset() { try { await SQL.init(); sqOpen(null); sqAutosave(); return 'Started a new empty session database.'; } catch (e) { return 'Reset failed: ' + errMsg(e); } },
    async sample() {
      const rows = [];
      const cities = ['Nashville', 'Memphis', 'Knoxville', 'Atlanta', 'Louisville', 'Chattanooga', 'Birmingham', 'St. Louis'];
      for (let i = 1; i <= 40; i++) rows.push("(" + i + ", 'NX-" + (1000 + i) + "', '" + cities[i % 8] + "', '" + cities[(i * 3) % 8] + "', " + (5 + (i * 37) % 950) + ", '" + ['in transit', 'delivered', 'loading', 'delayed'][i % 4] + "')");
      return SQL.exec('CREATE TABLE IF NOT EXISTS shipments (id INTEGER PRIMARY KEY, tracking TEXT, origin TEXT, dest TEXT, weight_kg REAL, status TEXT);\nINSERT OR IGNORE INTO shipments VALUES ' + rows.join(',') + ';\nSELECT status, count(*) AS n, round(avg(weight_kg),1) AS avg_kg FROM shipments GROUP BY status;');
    }
  };

  /* =================================================================
     KIMBALION SERVER: Catalina-style router in a Worker, Python 3
     handlers via Pyodide, OpenAPI 3.1 spec at GET /openapi.json
     ================================================================= */
  const PYSRC = [
    'import json, sys, io, time, platform, traceback, contextlib, ast',
    'import js',
    'BOOT = time.time()',
    'STATS = {"requests": 0}',
    'ROUTES = {}',
    '',
    'def route(method, path):',
    '    def deco(fn):',
    '        ROUTES[(method, path)] = fn',
    '        return fn',
    '    return deco',
    '',
    'async def bridge(op, payload):',
    '    raw = await js.bridge(op, json.dumps(payload))',
    '    return json.loads(str(raw))',
    '',
    '@route("GET", "/kimbalion/api/health")',
    'async def health(req):',
    '    return 200, {"status": "UP", "server": "KimbaLion/1.0 (Catalina-style, Python worker)",',
    '                 "python": sys.version.split()[0], "implementation": platform.python_implementation(),',
    '                 "platform": sys.platform, "uptimeSec": round(time.time() - BOOT, 1),',
    '                 "requests": STATS["requests"], "routes": sorted(m + " " + p for (m, p) in ROUTES)}',
    '',
    '@route("POST", "/kimbalion/api/py/run")',
    'async def py_run(req):',
    '    body = req["body"] if isinstance(req["body"], dict) else {}',
    '    code = str(body.get("code", ""))',
    '    if not code.strip():',
    '        return 400, {"error": "Send JSON like {\\"code\\": \\"print(1 + 1)\\"}"}',
    '    if len(code) > 20000:',
    '        return 413, {"error": "Code is limited to 20,000 characters"}',
    '    out, err = io.StringIO(), io.StringIO()',
    '    ns = {"__name__": "__kimbalion__"}',
    '    value, error, t0 = None, None, time.time()',
    '    try:',
    '        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):',
    '            tree = ast.parse(code, mode="exec")',
    '            last = None',
    '            if tree.body and isinstance(tree.body[-1], ast.Expr):',
    '                last = ast.Expression(tree.body.pop().value)',
    '            exec(compile(tree, "<request>", "exec"), ns)',
    '            if last is not None:',
    '                value = eval(compile(last, "<request>", "eval"), ns)',
    '    except Exception:',
    '        error = traceback.format_exc(limit=3)',
    '    return (200 if error is None else 422), {"stdout": out.getvalue()[-20000:], "stderr": err.getvalue()[-5000:],',
    '        "result": None if value is None else repr(value)[:5000], "error": error,',
    '        "ms": round((time.time() - t0) * 1000, 2)}',
    '',
    '@route("POST", "/kimbalion/api/sql/query")',
    'async def sql_query(req):',
    '    body = req["body"] if isinstance(req["body"], dict) else {}',
    '    sql = str(body.get("sql", "")).strip()',
    '    if not sql:',
    '        return 400, {"error": "Send JSON like {\\"sql\\": \\"SELECT 1\\"}"}',
    '    params = body.get("params") or []',
    '    if not isinstance(params, list):',
    '        return 400, {"error": "params must be a JSON array"}',
    '    res = await bridge("sql", {"sql": sql, "params": params})',
    '    return (400 if res.get("error") else 200), res',
    '',
    '@route("GET", "/kimbalion/api/ai/sentiment")',
    '@route("POST", "/kimbalion/api/ai/sentiment")',
    'async def ai_sentiment(req):',
    '    body = req["body"] if isinstance(req["body"], dict) else {}',
    '    text = str(body.get("text") or req["query"].get("text") or "").strip()',
    '    if not text:',
    '        return 400, {"error": "Give text: ?text=... or JSON {\\"text\\": \\"...\\"}"}',
    '    res = await bridge("sentiment", {"text": text[:2000]})',
    '    if res.get("error"):',
    '        return 503, res',
    '    res["text"] = text[:200]',
    '    return 200, res',
    '',
    '@route("GET", "/kimbalion/api/workers/bench")',
    'async def workers_bench(req):',
    '    try:',
    '        tasks = int(req["query"].get("tasks") or 0)',
    '    except ValueError:',
    '        return 400, {"error": "tasks must be a whole number"}',
    '    tasks = max(0, min(64, tasks))',
    '    res = await bridge("bench", {"tasks": tasks})',
    '    return (503 if res.get("error") else 200), res',
    '',
    'async def handle(method, path, query_json, body_json):',
    '    STATS["requests"] += 1',
    '    method = str(method).upper()',
    '    req = {"method": method, "path": path, "query": json.loads(query_json or "{}"), "body": json.loads(body_json or "null")}',
    '    fn = ROUTES.get((method, path))',
    '    if fn is None:',
    '        allowed = sorted(m for (m, p) in ROUTES if p == path)',
    '        if allowed:',
    '            status, body = 405, {"error": method + " not allowed on " + path, "allow": allowed}',
    '        else:',
    '            status, body = 404, {"error": "No route " + path}',
    '    else:',
    '        try:',
    '            status, body = await fn(req)',
    '        except Exception as e:',
    '            status, body = 500, {"error": "Servlet error", "detail": str(e)}',
    '    return json.dumps({"status": status, "body": body})'
  ].join('\n');
  const SRV_WORKER = 'var PY = ' + JSON.stringify(CDN.pyodide) + ', PYSRC = ' + JSON.stringify(PYSRC) + ';\n' +
    'var py = null, booting = null, pend = {}, seq = 0;\n' +
    'self.bridge = function (op, payload) { return new Promise(function (res, rej) { var id = "b" + (++seq); pend[id] = { res: res, rej: rej }; self.postMessage({ bridge: id, op: op, payload: payload }); }); };\n' +
    'function boot() { return booting || (booting = (async function () { self.postMessage({ log: "Downloading Python runtime (~10 MB, first time only)" }); importScripts(PY + "pyodide.js"); py = await loadPyodide({ indexURL: PY }); await py.runPythonAsync(PYSRC); self.postMessage({ log: "Python " + py.runPython("import sys; sys.version.split()[0]") + " handlers deployed", booted: true }); return py; })().catch(function (e) { booting = null; throw e; })); }\n' +
    'self.onmessage = async function (e) { var m = e.data || {};\n' +
    '  if (m.bridgeReply) { var p = pend[m.bridgeReply]; if (p) { delete pend[m.bridgeReply]; if (m.ok) p.res(m.result); else p.rej(new Error(m.error)); } return; }\n' +
    '  if (m.boot) { try { await boot(); self.postMessage({ id: m.id, ok: true, result: "booted" }); } catch (err) { self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err) }); } return; }\n' +
    '  try { await boot(); var h = py.globals.get("handle"); var out = await h(m.method, m.path, JSON.stringify(m.query || {}), JSON.stringify(m.body == null ? null : m.body)); h.destroy(); self.postMessage({ id: m.id, ok: true, result: String(out) }); }\n' +
    '  catch (err) { self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err) }); } };';
  const SV = { w: null, seq: 0, pend: {}, booted: false, state: 'stopped', log: [], started: null, listeners: [] };
  const svEmit = () => SV.listeners.slice().forEach(f => { try { f(); } catch (_) {} });
  const svLog = (line) => { SV.log.push(new Date().toLocaleTimeString() + '  ' + line); if (SV.log.length > 120) SV.log.shift(); svEmit(); };
  const BRIDGE = {
    sql: (p) => SQL.query(p.sql, p.params),
    sentiment: async (p) => { try { return await AIAPI.sentiment(p.text); } catch (e) { return { error: 'Sentiment model unavailable: ' + errMsg(e) }; } },
    bench: async (p) => { try { return await WORKERS.bench(p.tasks); } catch (e) { return { error: 'Benchmark failed: ' + errMsg(e) }; } }
  };
  function svWorker() {
    if (SV.w) return SV.w;
    if (!canWorker()) throw new Error('This browser cannot start Web Workers, so the KimbaLion server cannot run.');
    SV.w = new Worker(URL.createObjectURL(new Blob([SRV_WORKER], { type: 'text/javascript' })));
    SV.state = 'starting'; SV.started = Date.now(); svLog('KimbaLion/1.0 starting in a Worker');
    SV.w.onmessage = async (e) => {
      const m = e.data || {};
      if (m.log) { if (m.booted) { SV.booted = true; SV.state = 'running'; } svLog(m.log); return; }
      if (m.bridge) {
        let reply;
        try { const f = BRIDGE[m.op]; const r = f ? await f(JSON.parse(m.payload)) : { error: 'No bridge op ' + m.op }; reply = { bridgeReply: m.bridge, ok: true, result: JSON.stringify(r == null ? null : r) }; }
        catch (err) { reply = { bridgeReply: m.bridge, ok: false, error: errMsg(err) }; }
        try { SV.w && SV.w.postMessage(reply); } catch (_) {}
        return;
      }
      const p = SV.pend[m.id]; if (!p) return;
      delete SV.pend[m.id]; clearTimeout(p.to);
      m.ok ? p.res(m.result) : p.rej(new Error(m.error));
    };
    SV.w.onerror = (e) => { try { e.preventDefault(); } catch (_) {} svLog('Worker error: ' + ((e && e.message) || 'unknown')); };
    return SV.w;
  }
  function svStop(why) {
    if (SV.w) { try { SV.w.terminate(); } catch (_) {} }
    SV.w = null; SV.booted = false; SV.state = 'stopped';
    Object.keys(SV.pend).forEach(k => { const p = SV.pend[k]; delete SV.pend[k]; clearTimeout(p.to); p.rej(new Error(why || 'Server stopped')); });
    svLog(why || 'KimbaLion stopped');
  }
  function svCall(msg, timeout) {
    let w; try { w = svWorker(); } catch (e) { return Promise.reject(e); }
    return new Promise((res, rej) => {
      const id = ++SV.seq;
      const to = setTimeout(() => { if (!SV.pend[id]) return; delete SV.pend[id]; svStop('Request timed out after ' + Math.round(timeout / 1000) + ' s; the server worker was restarted (a runaway Python handler cannot be interrupted any other way).'); rej(new Error('timeout')); }, timeout);
      SV.pend[id] = { res: res, rej: rej, to: to };
      w.postMessage(Object.assign({ id: id }, msg));
    });
  }
  const LION_ROUTES = [
    { m: 'get', p: '/kimbalion/api/health', s: 'Server health: Python version, uptime, deployed routes' },
    { m: 'post', p: '/kimbalion/api/py/run', s: 'Run Python 3 code in the server worker; returns stdout, stderr and the last expression', body: { code: 'import math\nprint("pi is", round(math.pi, 5))\nsum(range(10))' } },
    { m: 'post', p: '/kimbalion/api/sql/query', s: 'Run SQL on the Gundam session database (13,000-row cap across all tables)', body: { sql: "SELECT name FROM sqlite_master WHERE type = 'table'", params: [] } },
    { m: 'get', p: '/kimbalion/api/ai/sentiment', s: 'Sentiment of ?text= (on-device model, about 68 MB on first use)', q: [['text', 'I love this desktop', true]] },
    { m: 'post', p: '/kimbalion/api/ai/sentiment', s: 'Sentiment of a JSON body {"text": "..."}', body: { text: 'Shipping was late again.' } },
    { m: 'get', p: '/kimbalion/api/workers/bench', s: 'Prime-count benchmark across the Gundam worker pool', q: [['tasks', '8', false]] }
  ];
  function buildSpec() {
    const paths = {};
    const add = (p, m, op) => { paths[p] = paths[p] || {}; paths[p][m] = op; };
    add('/openapi.json', 'get', { tags: ['KimbaLion'], summary: 'This OpenAPI 3.1 document (KimbaLion + KimbaCat routes)', operationId: 'openapi', responses: { 200: { description: 'OpenAPI JSON' } } });
    LION_ROUTES.forEach(r => {
      const op = { tags: ['KimbaLion (Python 3 handlers)'], summary: r.s, operationId: r.m + r.p.replace(/[^a-z0-9]+/gi, '_'), responses: { 200: { description: 'JSON' }, 400: { description: 'Bad request' }, 500: { description: 'Handler error' } } };
      if (r.q) op.parameters = r.q.map(x => ({ name: x[0], in: 'query', required: !!x[2], schema: { type: /tasks/.test(x[0]) ? 'integer' : 'string' }, example: x[1] }));
      if (r.body) op.requestBody = { required: true, content: { 'application/json': { schema: { type: 'object' }, example: r.body } } };
      add(r.p, r.m, op);
    });
    try {
      const R = (window.KIMBACAT && window.KIMBACAT.routes) || {};
      Object.keys(R).forEach(k => {
        const full = '/kimbacat' + k; // '/api/x' -> '/kimbacat/api/x'
        String(R[k].method || 'GET').split(',').forEach(m => {
          m = m.trim().toLowerCase(); if (!m) return;
          const op = { tags: ['KimbaCat (in-page JS servlets)'], summary: R[k].desc || full, operationId: m + full.replace(/[^a-z0-9]+/gi, '_'), responses: { 200: { description: 'JSON' } } };
          const qs = (String(R[k].desc || '').match(/\?([a-z]+)=/gi) || []).concat(String(R[k].desc || '').match(/&([a-z]+)=/gi) || []).map(x => x.slice(1, -1));
          if (qs.length) op.parameters = qs.filter((x, i, a) => a.indexOf(x) === i).map(n => ({ name: n, in: 'query', required: false, schema: { type: 'string' } }));
          if (m === 'post') op.requestBody = { content: { 'application/json': { schema: { type: 'object' }, example: k === '/api/apps' ? { open: 'gundam' } : k === '/api/navi' ? { navi: 'kimbacat', hand: 7 } : { hello: 'world' } } } };
          add(full, m, op);
        });
      });
    } catch (_) {}
    return {
      openapi: '3.1.0',
      info: { title: 'KimbaLion + KimbaCat Open API', version: '1.0.0', description: 'Open JSON API for the Nexus desktop, served inside the page. KimbaLion routes run Python 3 handlers (Pyodide) in a Worker; KimbaCat routes are the in-page JS servlets. No keys, no login.', license: { name: 'Open use', identifier: 'MIT' } },
      servers: [{ url: (location && location.origin && /^http/.test(location.origin)) ? location.origin : '/', description: 'In-page (fetch is intercepted for these paths only)' }],
      tags: [{ name: 'KimbaLion' }, { name: 'KimbaLion (Python 3 handlers)' }, { name: 'KimbaCat (in-page JS servlets)' }],
      paths: paths
    };
  }
  const SERVER = {
    get state() { return SV.state; },
    log: () => SV.log.slice(),
    onChange(f) { SV.listeners.push(f); return () => { SV.listeners = SV.listeners.filter(x => x !== f); }; },
    spec: buildSpec,
    start() { try { svWorker(); } catch (e) { svLog(errMsg(e)); return Promise.resolve(false); } return svCall({ boot: true }, 180000).then(() => true, (e) => { svLog('Boot failed: ' + errMsg(e)); return false; }); },
    stop() { svStop('KimbaLion stopped by user'); return 'stopped'; },
    async request(method, url, body) {
      method = String(method || 'GET').toUpperCase();
      const t0 = now();
      let u; try { u = new URL(String(url || '/'), location.href); } catch (_) { return { status: 400, data: { error: 'Bad URL' }, ms: 0 }; }
      const path = u.pathname.replace(/\/+$/, '') || '/';
      const query = {}; u.searchParams.forEach((v, k) => { query[k] = v; });
      if (typeof body === 'string') { try { body = body.trim() ? JSON.parse(body) : null; } catch (_) { return { status: 400, data: { error: 'Body is not valid JSON' }, ms: 0 }; } }
      let status = 200, data;
      if (path === '/openapi.json' || path === '/kimbalion/openapi.json') {
        if (method !== 'GET') { status = 405; data = { error: 'GET only' }; } else data = buildSpec();
      } else if (path.indexOf('/kimbacat/') === 0) {
        if (!window.KIMBACAT) { status = 503; data = { error: 'KimbaCat module is not loaded' }; }
        else { const r = await window.KIMBACAT.request(method, u.pathname + u.search, body); status = r.status; data = r.data; }
      } else if (path.indexOf('/kimbalion/api') === 0) {
        const slow = /\/ai\//.test(path) ? 400000 : /bench/.test(path) ? 120000 : 30000;
        try {
          const raw = await svCall({ method: method, path: path, query: query, body: body }, SV.booted ? slow : Math.max(slow, 180000));
          const o = JSON.parse(raw); status = o.status; data = o.body;
        } catch (e) {
          status = /timeout/.test(errMsg(e)) ? 504 : 503;
          data = { error: status === 504 ? 'Handler timed out; KimbaLion restarted its worker.' : 'KimbaLion is unavailable: ' + errMsg(e), hint: 'The first call downloads the Python runtime (~10 MB) from jsDelivr.' };
        }
      } else { status = 404; data = { error: 'No route ' + path, see: '/openapi.json' }; }
      const ms = +(now() - t0).toFixed(2);
      svLog(method + ' ' + path + ' -> ' + status + ' (' + ms + ' ms)');
      return { status: status, data: data, ms: ms };
    },
    get: (p) => SERVER.request('GET', p).then(r => r.data),
    post: (p, b) => SERVER.request('POST', p, b).then(r => r.data)
  };
  // fetch interception: only same-origin /kimbalion/* and /openapi.json (KimbaCat keeps /kimbacat/api/*)
  (function () {
    const prev = window.fetch; if (!prev) return;
    window.fetch = function (input, init) {
      try {
        const raw = typeof input === 'string' ? input : (input && input.url) || String(input);
        const u = new URL(raw, location.href);
        if (u.origin === location.origin && (u.pathname.indexOf('/kimbalion/') === 0 || u.pathname === '/openapi.json')) {
          const m = (init && init.method) || (input && input.method) || 'GET';
          return SERVER.request(m, u.pathname + u.search, init && init.body).then(r => new Response(JSON.stringify(r.data, null, 2), { status: r.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Server': 'KimbaLion/1.0' } }));
        }
      } catch (_) {}
      return prev.apply(this, arguments);
    };
  })();

  /* =================================================================
     PART 4: EMULATOR (EmulatorJS loader) + KIMBALION VIRTUALBOX (v86)
     ================================================================= */
  const VMS = [
    { id: 'linux26', name: 'Buildroot Linux 2.6', os: 'Linux (BusyBox shell)', size: '5.7 MB ISO', mem: 64, cdrom: 'https://cdn.jsdelivr.net/gh/copy/images@master/linux.iso' },
    { id: 'linux4', name: 'Buildroot Linux 4.x', os: 'Linux (BusyBox shell)', size: '7.7 MB ISO', mem: 128, cdrom: 'https://huggingface.co/datasets/AndyZijianZhang/webdsh-images/resolve/main/linux4.iso' },
    { id: 'br56', name: 'Buildroot Linux 5.6 kernel', os: 'Linux (direct kernel boot)', size: '5.2 MB bzImage', mem: 128, bzimage: 'https://cdn.jsdelivr.net/gh/alizafarbati/WebLinux@main/images/buildroot-bzimage.bin', cmdline: 'tsc=reliable mitigations=off random.trust_cpu=on' },
    { id: 'freedos', name: 'FreeDOS 7.22', os: 'DOS', size: '720 KB floppy', mem: 32, fda: 'https://cdn.jsdelivr.net/gh/copy/images@master/freedos722.img' },
    { id: 'kolibri', name: 'KolibriOS', os: 'Hobby OS with a desktop', size: '1.4 MB floppy', mem: 128, fda: 'https://cdn.jsdelivr.net/gh/copy/images@master/kolibri.img' },
    { id: 'custom', name: 'Your own disk image', os: 'Any 32-bit x86 OS', size: 'ISO / IMG from your disk', mem: 128, custom: true }
  ];
  const VM = { emu: null, sel: LS.get('gundam_vm_sel', 'linux26'), state: 'off', file: null, mem: {}, msg: '', listeners: [] };
  const vmEmit = () => VM.listeners.slice().forEach(f => { try { f(); } catch (_) {} });
  const vmSay = (t) => { VM.msg = t; vmEmit(); };
  const loadV86 = () => loadScript(CDN.v86 + 'libv86.js', () => !!(window.V86 || window.V86Starter)).catch(() => loadScript(CDN.v86b + 'libv86.js', () => !!(window.V86 || window.V86Starter)));
  const VMAPI = {
    list: VMS,
    get selected() { return VM.sel; },
    get state() { return VM.state; },
    message: () => VM.msg,
    onChange(f) { VM.listeners.push(f); return () => { VM.listeners = VM.listeners.filter(x => x !== f); }; },
    select(id) { if (VMS.some(v => v.id === id)) { VM.sel = id; LS.set('gundam_vm_sel', id); vmEmit(); } },
    setFile(f) { VM.file = f || null; vmSay(f ? 'Disk image ready: ' + f.name + ' (' + fmtB(f.size) + '). Press Start.' : ''); },
    async start(screen, memMB) {
      const def = VMS.find(v => v.id === VM.sel) || VMS[0];
      if (!screen) return 'No screen to draw on.';
      if (VM.emu) VMAPI.stop();
      const mem = Math.max(16, Math.min(512, +memMB || def.mem));
      const cfg = { wasm_path: CDN.v86 + 'v86.wasm', memory_size: mem * 1048576, vga_memory_size: 8 * 1048576, screen_container: screen, bios: { url: CDN.bios + 'seabios.bin' }, vga_bios: { url: CDN.bios + 'vgabios.bin' }, autostart: true };
      if (def.custom) {
        if (!VM.file) return 'Choose an ISO or IMG file from your disk first.';
        const buf = await VM.file.arrayBuffer(); const n = VM.file.name.toLowerCase();
        if (/\.iso$/.test(n)) cfg.cdrom = { buffer: buf };
        else if (buf.byteLength <= 2949120) cfg.fda = { buffer: buf };
        else cfg.hda = { buffer: buf };
      } else {
        if (def.cdrom) cfg.cdrom = { url: def.cdrom };
        if (def.fda) cfg.fda = { url: def.fda };
        if (def.bzimage) { cfg.bzimage = { url: def.bzimage }; cfg.cmdline = def.cmdline; }
      }
      VM.state = 'loading'; vmSay('Downloading the v86 engine and ' + def.name + ' (' + def.size + ')...');
      try { await loadV86(); } catch (e) { VM.state = 'off'; vmSay('The v86 engine could not be downloaded (offline?). ' + errMsg(e)); return VM.msg; }
      try {
        const Ctor = window.V86 || window.V86Starter;
        VM.emu = new Ctor(cfg);
        VM.emu.add_listener('emulator-ready', () => { VM.state = 'running'; vmSay(def.name + ' is booting. Click the screen to type.'); xp(15, 'Booted a VM in KimbaLion VirtualBox'); });
        VM.emu.add_listener('download-progress', (e) => { if (e && e.total) vmSay('Downloading ' + String(e.file_name || '').split('/').pop() + ': ' + Math.round(e.loaded / e.total * 100) + '%'); });
        VM.emu.add_listener('download-error', (e) => { vmSay('A disk image failed to download: ' + ((e && e.file_name) || 'unknown') + '. The host may not allow cross-origin requests. Load an ISO from your disk instead.'); });
        return 'Starting ' + def.name;
      } catch (e) { VM.state = 'off'; VM.emu = null; vmSay('The VM could not start: ' + errMsg(e)); return VM.msg; }
    },
    stop() {
      const e = VM.emu; VM.emu = null; VM.state = 'off';
      if (e) { try { e.stop(); } catch (_) {} try { e.destroy && e.destroy(); } catch (_) {} }
      vmSay('Powered off.'); return 'Powered off';
    },
    pause() { if (!VM.emu) return 'No VM is running'; try { if (VM.state === 'paused') { VM.emu.run(); VM.state = 'running'; } else { VM.emu.stop(); VM.state = 'paused'; } } catch (_) {} vmEmit(); return VM.state; },
    cad() { if (!VM.emu) return 'No VM is running'; try { VM.emu.keyboard_send_scancodes([0x1D, 0x38, 0x53, 0xD3, 0xB8, 0x9D]); } catch (_) {} return 'Sent Ctrl+Alt+Del'; },
    type(text) { if (!VM.emu) return 'No VM is running'; try { VM.emu.keyboard_send_text(String(text || '')); } catch (_) {} return 'Typed ' + String(text || '').length + ' characters'; },
    async saveState() {
      if (!VM.emu) return 'No VM is running';
      try { const st = await VM.emu.save_state(); download('kimbalion-' + VM.sel + '-' + Date.now() + '.v86state', new Blob([st])); return 'Saved the machine state (' + fmtB(st.byteLength) + ')'; }
      catch (e) { return 'Save state failed: ' + errMsg(e); }
    },
    async restoreState(file) {
      if (!VM.emu) return 'Start the same machine first, then restore its saved state.';
      if (!file) return 'Choose a .v86state file';
      try { await VM.emu.restore_state(await file.arrayBuffer()); VM.state = 'running'; vmEmit(); return 'Restored ' + file.name; }
      catch (e) { return 'Restore failed: ' + errMsg(e); }
    }
  };
  const EJS_CORES = [['nes', 'NES / Famicom', /\.(nes|fds|unf)$/], ['snes', 'Super NES', /\.(sfc|smc)$/], ['gb', 'Game Boy / Color', /\.(gb|gbc)$/], ['gba', 'Game Boy Advance', /\.gba$/], ['n64', 'Nintendo 64', /\.(n64|z64|v64)$/], ['nds', 'Nintendo DS', /\.nds$/], ['segaMD', 'Mega Drive / Genesis', /\.(md|gen|smd|bin)$/], ['segaMS', 'Master System', /\.sms$/], ['segaGG', 'Game Gear', /\.gg$/], ['atari2600', 'Atari 2600', /\.a26$/], ['psx', '32-bit disc console (PSX core)', /\.(cue|chd|pbp)$/], ['arcade', 'Arcade (FBNeo, .zip sets)', /\.zip$/]];
  const EMU = {
    cores: EJS_CORES.map(c => ({ id: c[0], label: c[1] })),
    state: 'idle',
    guess(name) { const n = String(name || '').toLowerCase(); const c = EJS_CORES.find(x => x[2].test(n)); return c ? c[0] : ''; },
    start(containerId, file, core) {
      if (!file) return 'Choose a game file you own first. No games are included.';
      core = core || EMU.guess(file.name);
      if (!core) return 'Pick the system for ' + file.name + '.';
      const box = g$(containerId); if (!box) return 'Open the KimbaLion window first.';
      try {
        box.innerHTML = "<div id='gd-ejs-game' style='width:100%;height:100%'></div>";
        window.EJS_player = '#gd-ejs-game'; window.EJS_core = core; window.EJS_gameName = file.name.replace(/\.[^.]+$/, '');
        window.EJS_gameUrl = URL.createObjectURL(file); window.EJS_pathtodata = CDN.ejs; window.EJS_startOnLoaded = true;
        const s = document.createElement('script'); s.src = CDN.ejs + 'loader.js?r=' + Date.now(); s.async = true;
        s.onerror = () => { EMU.state = 'offline'; box.innerHTML = "<div class='p-2 text-white'>EmulatorJS could not be downloaded (offline or blocked).</div>"; };
        document.body.appendChild(s); EMU.state = 'running'; xp(10, 'Started a retro game');
        return 'Loading the ' + core + ' core for ' + file.name + ' (cores download on first use).';
      } catch (e) { return 'EmulatorJS failed: ' + errMsg(e); }
    },
    stop(containerId) { try { if (window.EJS_emulator && window.EJS_emulator.pause) window.EJS_emulator.pause(); } catch (_) {} const b = g$(containerId); if (b) b.innerHTML = ''; EMU.state = 'idle'; return 'Stopped'; }
  };

  /* =================================================================
     NEXUS SECURITY LAB (defensive, educational, keyless)
     ================================================================= */
  const md5 = (function () {
    const add = (x, y) => { const l = (x & 0xFFFF) + (y & 0xFFFF); return (((x >> 16) + (y >> 16) + (l >> 16)) << 16) | (l & 0xFFFF); };
    const rol = (n, c) => (n << c) | (n >>> (32 - c));
    const cmn = (q, a, b, x, s, t) => add(rol(add(add(a, q), add(x, t)), s), b);
    const ff = (a, b, c, d, x, s, t) => cmn((b & c) | ((~b) & d), a, b, x, s, t);
    const gg = (a, b, c, d, x, s, t) => cmn((b & d) | (c & (~d)), a, b, x, s, t);
    const hh = (a, b, c, d, x, s, t) => cmn(b ^ c ^ d, a, b, x, s, t);
    const ii = (a, b, c, d, x, s, t) => cmn(c ^ (b | (~d)), a, b, x, s, t);
    const R = [
      [ff, 0, 7, -680876936], [ff, 1, 12, -389564586], [ff, 2, 17, 606105819], [ff, 3, 22, -1044525330], [ff, 4, 7, -176418897], [ff, 5, 12, 1200080426], [ff, 6, 17, -1473231341], [ff, 7, 22, -45705983],
      [ff, 8, 7, 1770035416], [ff, 9, 12, -1958414417], [ff, 10, 17, -42063], [ff, 11, 22, -1990404162], [ff, 12, 7, 1804603682], [ff, 13, 12, -40341101], [ff, 14, 17, -1502002290], [ff, 15, 22, 1236535329],
      [gg, 1, 5, -165796510], [gg, 6, 9, -1069501632], [gg, 11, 14, 643717713], [gg, 0, 20, -373897302], [gg, 5, 5, -701558691], [gg, 10, 9, 38016083], [gg, 15, 14, -660478335], [gg, 4, 20, -405537848],
      [gg, 9, 5, 568446438], [gg, 14, 9, -1019803690], [gg, 3, 14, -187363961], [gg, 8, 20, 1163531501], [gg, 13, 5, -1444681467], [gg, 2, 9, -51403784], [gg, 7, 14, 1735328473], [gg, 12, 20, -1926607734],
      [hh, 5, 4, -378558], [hh, 8, 11, -2022574463], [hh, 11, 16, 1839030562], [hh, 14, 23, -35309556], [hh, 1, 4, -1530992060], [hh, 4, 11, 1272893353], [hh, 7, 16, -155497632], [hh, 10, 23, -1094730640],
      [hh, 13, 4, 681279174], [hh, 0, 11, -358537222], [hh, 3, 16, -722521979], [hh, 6, 23, 76029189], [hh, 9, 4, -640364487], [hh, 12, 11, -421815835], [hh, 15, 16, 530742520], [hh, 2, 23, -995338651],
      [ii, 0, 6, -198630844], [ii, 7, 10, 1126891415], [ii, 14, 15, -1416354905], [ii, 5, 21, -57434055], [ii, 12, 6, 1700485571], [ii, 3, 10, -1894986606], [ii, 10, 15, -1051523], [ii, 1, 21, -2054922799],
      [ii, 8, 6, 1873313359], [ii, 15, 10, -30611744], [ii, 6, 15, -1560198380], [ii, 13, 21, 1309151649], [ii, 4, 6, -145523070], [ii, 11, 10, -1120210379], [ii, 2, 15, 718787259], [ii, 9, 21, -343485551]
    ];
    return function (bytes) {
      const n = bytes.length, nb = ((n + 8) >> 6) + 1, x = new Int32Array(nb * 16);
      for (let i = 0; i < n; i++) x[i >> 2] |= bytes[i] << ((i % 4) * 8);
      x[n >> 2] |= 0x80 << ((n % 4) * 8);
      x[nb * 16 - 2] = (n * 8) | 0; x[nb * 16 - 1] = Math.floor(n / 0x20000000) | 0;
      let h = [1732584193, -271733879, -1732584194, 271733878];
      for (let i = 0; i < x.length; i += 16) {
        const v = h.slice();
        for (let k = 0; k < 64; k++) {
          const r = R[k], a = v[0], b = v[1], c = v[2], d = v[3];
          const res = r[0](a, b, c, d, x[i + r[1]], r[2], r[3]);
          v[0] = d; v[1] = res; v[2] = b; v[3] = c;
        }
        h = h.map((y, j) => add(y, v[j]));
      }
      return h.map(y => { let s = ''; for (let j = 0; j < 4; j++) s += ((y >>> (j * 8)) & 255).toString(16).padStart(2, '0'); return s; }).join('');
    };
  })();
  const enc8 = (s) => new TextEncoder().encode(String(s));
  const dec8 = (b) => new TextDecoder('utf-8', { fatal: false }).decode(b);
  const toHex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  const b64e = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const b64d = (s) => { const bin = atob(String(s).replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '') + '==='.slice((String(s).replace(/\s+/g, '').length + 3) % 4)); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; };
  const ENT = { '&': '&#38;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const OPS = {
    b64enc: { n: 'To Base64', f: s => b64e(enc8(s)) },
    b64dec: { n: 'From Base64', f: s => dec8(b64d(s)) },
    b64url: { n: 'To Base64url', f: s => b64e(enc8(s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') },
    hexenc: { n: 'To Hex', f: s => toHex(enc8(s)) },
    hexdec: { n: 'From Hex', f: s => { const h = String(s).replace(/[^0-9a-f]/gi, ''); const b = new Uint8Array(h.length >> 1); for (let i = 0; i < b.length; i++) b[i] = parseInt(h.substr(i * 2, 2), 16); return dec8(b); } },
    urlenc: { n: 'URL Encode', f: s => encodeURIComponent(s) },
    urldec: { n: 'URL Decode', f: s => decodeURIComponent(String(s).replace(/\+/g, ' ')) },
    htmlenc: { n: 'HTML Entity Encode', f: s => String(s).replace(/[&<>"']/g, c => ENT[c]) },
    htmldec: { n: 'HTML Entity Decode', f: s => String(s).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&(lt|gt|quot|apos|nbsp);/g, (m, k) => ({ lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[k])).replace(new RegExp('&' + 'amp;', 'g'), '&') },
    rot13: { n: 'ROT13', f: s => String(s).replace(/[a-z]/gi, c => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode((c.charCodeAt(0) - b + 13) % 26 + b); }) },
    reverse: { n: 'Reverse', f: s => Array.from(String(s)).reverse().join('') },
    upper: { n: 'Upper case', f: s => String(s).toUpperCase() },
    lower: { n: 'Lower case', f: s => String(s).toLowerCase() },
    binary: { n: 'To Binary', f: s => Array.from(enc8(s)).map(b => b.toString(2).padStart(8, '0')).join(' ') },
    frombin: { n: 'From Binary', f: s => dec8(new Uint8Array((String(s).match(/[01]{8}/g) || []).map(b => parseInt(b, 2)))) },
    json: { n: 'JSON Beautify', f: s => JSON.stringify(JSON.parse(s), null, 2) },
    defang: { n: 'Defang URL', f: s => String(s).replace(/\./g, '[.]').replace(/^http/i, 'hxxp') }
  };
  const DNS_T = { 1: 'A', 2: 'NS', 5: 'CNAME', 6: 'SOA', 12: 'PTR', 15: 'MX', 16: 'TXT', 28: 'AAAA', 33: 'SRV', 43: 'DS', 46: 'RRSIG', 48: 'DNSKEY', 65: 'HTTPS', 257: 'CAA' };
  const okHost = (h) => /^(?=.{1,253}$)([a-z0-9_]([a-z0-9-_]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}\.?$/i.test(String(h || '').trim());
  const cleanHost = (h) => { h = String(h || '').trim(); try { if (/^[a-z]+:\/\//i.test(h)) h = new URL(h).hostname; } catch (_) {} return h.replace(/\/.*$/, '').replace(/\.$/, '').toLowerCase(); };
  const COMMON_PW = ['password', '123456', '123456789', '12345678', '12345', 'qwerty', 'qwerty123', '111111', '1234567', 'letmein', 'iloveyou', 'admin', 'welcome', 'monkey', 'dragon', 'football', 'abc123', 'sunshine', 'princess', 'passw0rd', 'password1', 'master', 'shadow', 'superman', 'trustno1', 'baseball', 'login', 'starwars', '000000', 'qazwsx', 'michael', 'charlie', 'hello', 'freedom', 'whatever'];
  const dur = (sec) => { if (!isFinite(sec)) return 'forever'; if (sec < 1) return 'instantly'; const u = [[31536000 * 1000, 'millennia'], [31536000 * 100, 'centuries'], [31536000, 'years'], [2592000, 'months'], [86400, 'days'], [3600, 'hours'], [60, 'minutes'], [1, 'seconds']]; for (const x of u) if (sec >= x[0]) { const v = sec / x[0]; return (v > 1e6 ? v.toExponential(1) : Math.round(v).toLocaleString()) + ' ' + x[1]; } return 'instantly'; };
  const SEC = {
    ops: OPS,
    md5: (s) => md5(typeof s === 'string' ? enc8(s) : new Uint8Array(s)),
    async hash(input, alg) {
      alg = String(alg || 'SHA-256').toUpperCase().replace(/^SHA(\d)/, 'SHA-$1');
      const bytes = typeof input === 'string' ? enc8(input) : new Uint8Array(input);
      if (alg === 'MD5') return md5(bytes);
      if (!(window.crypto && crypto.subtle)) throw new Error('Secure hashing needs an https page (SubtleCrypto unavailable).');
      if (['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].indexOf(alg) < 0) throw new Error('Use MD5, SHA-1, SHA-256, SHA-384 or SHA-512');
      return toHex(await crypto.subtle.digest(alg, bytes));
    },
    async hashAll(input) { const o = {}; for (const a of ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) { try { o[a] = await SEC.hash(input, a); } catch (e) { o[a] = errMsg(e); } } return o; },
    recipe(input, ops) {
      let v = String(input == null ? '' : input); const steps = [];
      for (const k of ops || []) { const op = OPS[k]; if (!op) { steps.push(k + ': unknown step'); continue; } try { v = op.f(v); steps.push(op.n + ': ok'); } catch (e) { steps.push(op.n + ': failed (' + errMsg(e) + ')'); break; } }
      return { output: v, steps: steps };
    },
    jwt(token) {
      const parts = String(token || '').trim().split('.');
      if (parts.length < 2) return { error: 'A JWT has three dot-separated parts: header.payload.signature' };
      const dj = (p) => { try { return JSON.parse(dec8(b64d(p))); } catch (_) { return null; } };
      const header = dj(parts[0]), payload = dj(parts[1]);
      if (!header || !payload) return { error: 'The header or payload is not valid base64url JSON.' };
      const nowS = Date.now() / 1000, t = (s) => s ? new Date(s * 1000).toISOString() : null, notes = [];
      if (String(header.alg).toLowerCase() === 'none') notes.push('alg is "none": the token is unsigned. Never accept these.');
      if (/^HS/.test(header.alg)) notes.push('HMAC-signed: whoever verifies it must hold the same shared secret.');
      if (payload.exp && payload.exp < nowS) notes.push('Expired ' + dur(nowS - payload.exp) + ' ago.');
      if (payload.nbf && payload.nbf > nowS) notes.push('Not valid yet (nbf is in the future).');
      if (!payload.exp) notes.push('No exp claim: this token never expires.');
      notes.push('Decoded only. The signature was NOT verified (that needs the issuer key).');
      return { header: header, payload: payload, times: { iat: t(payload.iat), nbf: t(payload.nbf), exp: t(payload.exp) }, signatureBytes: parts[2] ? Math.floor(parts[2].length * 3 / 4) : 0, notes: notes };
    },
    password(pw) {
      pw = String(pw || ''); const L = Array.from(pw).length;
      let pool = 0; const has = { lower: /[a-z]/.test(pw), upper: /[A-Z]/.test(pw), digit: /\d/.test(pw), symbol: /[!-\/:-@\[-`{-~]/.test(pw), space: /\s/.test(pw), other: /[^\x00-\x7f]/.test(pw) };
      if (has.lower) pool += 26; if (has.upper) pool += 26; if (has.digit) pool += 10; if (has.symbol) pool += 33; if (has.space) pool += 1; if (has.other) pool += 100;
      let bits = L ? L * Math.log2(Math.max(pool, 2)) : 0; const issues = [];
      const low = pw.toLowerCase().replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!]/g, 'i').replace(/0/g, 'o').replace(/\$/g, 's');
      if (COMMON_PW.some(c => low === c || low.indexOf(c) >= 0 && c.length >= 5)) { bits = Math.min(bits, 12); issues.push('Contains a very common password'); }
      if (/(.)\1{2,}/.test(pw)) { bits *= 0.8; issues.push('Repeated characters (aaa)'); }
      if (/(abc|bcd|cde|123|234|345|456|567|678|789|qwe|wer|asd|sdf|zxc)/i.test(pw)) { bits *= 0.85; issues.push('Keyboard or alphabet sequence'); }
      if (/(19|20)\d\d/.test(pw)) { bits *= 0.9; issues.push('Looks like it contains a year'); }
      if (L < 12) issues.push('Shorter than 12 characters');
      if (Object.values(has).filter(Boolean).length < 2) issues.push('Uses only one kind of character');
      bits = Math.round(bits);
      const score = bits < 28 ? 0 : bits < 36 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
      const g = Math.pow(2, Math.max(0, bits - 1));
      return { length: L, entropyBits: bits, score: score, verdict: ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'][score], crackOffline: dur(g / 1e10) + ' (fast hash, 10 billion guesses/s)', crackOnline: dur(g / 10) + ' (throttled login, 10 guesses/s)', issues: issues, tip: score < 3 ? 'Use a passphrase of 4+ random words or a password manager.' : 'Good. Keep it unique to this one account.' };
    },
    async breach(pw) {
      // k-anonymity: only the first 5 hex characters of the SHA-1 leave this page
      const h = (await SEC.hash(String(pw || ''), 'SHA-1')).toUpperCase();
      const txt = await fetchJSON('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), 15000);
      const line = String(txt).split(/\r?\n/).find(l => l.split(':')[0] === h.slice(5));
      return { prefixSent: h.slice(0, 5), seenInBreaches: line ? +line.split(':')[1] : 0 };
    },
    async dns(name, type) {
      name = cleanHost(name); type = String(type || 'A').toUpperCase();
      if (!okHost(name)) return { error: 'Enter a domain name like example.com' };
      const q = '?name=' + encodeURIComponent(name) + '&type=' + encodeURIComponent(type);
      let d = null, via = '';
      try { d = await fetchJSON('https://cloudflare-dns.com/dns-query' + q, 10000, { headers: { Accept: 'application/dns-json' } }); via = 'public DNS-over-HTTPS resolver A'; }
      catch (_) { try { d = await fetchJSON('https://dns.adguard-dns.com/resolve' + q, 10000, { headers: { Accept: 'application/dns-json' } }); via = 'public DNS-over-HTTPS resolver B'; } catch (e) { return { error: 'DNS lookup failed (offline?): ' + errMsg(e) }; } }
      const rc = ['NOERROR', 'FORMERR', 'SERVFAIL', 'NXDOMAIN', 'NOTIMP', 'REFUSED'][d.Status] || String(d.Status);
      return { name: name, type: type, status: rc, dnssecValidated: !!d.AD, answers: (d.Answer || []).map(a => ({ name: a.name, type: DNS_T[a.type] || a.type, ttl: a.TTL, data: a.data })), via: via };
    },
    async rdap(q) {
      q = String(q || '').trim();
      let path;
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(q) || /^[0-9a-f:]+$/i.test(q) && q.indexOf(':') >= 0) path = 'ip/' + q;
      else if (/^as\d+$/i.test(q)) path = 'autnum/' + q.slice(2);
      else { q = cleanHost(q); if (!okHost(q)) return { error: 'Enter a domain, an IP address, or an AS number like AS15169' }; path = 'domain/' + q; }
      let d; try { d = await fetchJSON('https://rdap.org/' + path, 15000); } catch (e) { return { error: e.message === 'HTTP 404' ? 'No registration record found for ' + q : 'RDAP lookup failed (offline?): ' + errMsg(e) }; }
      const ev = {}; (d.events || []).forEach(e => { ev[e.eventAction] = e.eventDate; });
      const ent = (role) => { const e = (d.entities || []).find(x => (x.roles || []).indexOf(role) >= 0); if (!e) return null; const fn = ((e.vcardArray || [])[1] || []).find(v => v[0] === 'fn'); return fn ? fn[3] : e.handle || null; };
      return { query: q, kind: d.objectClassName, name: d.ldhName || d.name || d.handle, handle: d.handle, status: d.status || [], registrar: ent('registrar'), registrant: ent('registrant'), events: ev, nameservers: (d.nameservers || []).map(n => n.ldhName), range: d.startAddress ? d.startAddress + ' - ' + d.endAddress : undefined, country: d.country, port43: d.port43, source: 'rdap.org' };
    },
    async certs(domain) {
      domain = cleanHost(domain); if (!okHost(domain)) return { error: 'Enter a domain like example.com' };
      let d; try { d = await fetchJSON('https://crt.sh/?q=' + encodeURIComponent('%.' + domain) + '&output=json', 45000); } catch (e) { return { error: 'Certificate Transparency lookup failed or timed out (crt.sh is often busy; try again): ' + errMsg(e) }; }
      if (!Array.isArray(d)) return { error: 'crt.sh returned no JSON (busy?)' };
      const names = {}; d.forEach(c => String(c.name_value || '').split('\n').forEach(n => { n = n.trim().toLowerCase(); if (n) names[n] = (names[n] || 0) + 1; }));
      const recent = d.slice().sort((a, b) => String(b.not_before).localeCompare(String(a.not_before))).slice(0, 15).map(c => ({ id: c.id, issuer: String(c.issuer_name || '').replace(/^.*?O=([^,]+).*$/, '$1'), name: c.common_name, from: String(c.not_before || '').slice(0, 10), to: String(c.not_after || '').slice(0, 10) }));
      return { domain: domain, certificates: d.length, uniqueNames: Object.keys(names).length, names: Object.keys(names).sort().slice(0, 200), recent: recent, source: 'crt.sh Certificate Transparency logs' };
    },
    async headers(url) {
      url = String(url || '').trim(); if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      let host; try { host = new URL(url).hostname; } catch (_) { return { error: 'Enter a web address like https://example.com' }; }
      if (!okHost(host)) return { error: 'Enter a public web address like https://example.com' };
      const WANT = { 'strict-transport-security': 'Forces HTTPS (HSTS)', 'content-security-policy': 'Limits where scripts and content load from', 'x-frame-options': 'Blocks clickjacking in frames', 'x-content-type-options': 'Stops MIME sniffing (nosniff)', 'referrer-policy': 'Limits what the Referer header leaks', 'permissions-policy': 'Turns off camera, mic, geolocation etc. by default', 'cross-origin-opener-policy': 'Isolates the window from cross-origin popups' };
      let raw;
      try { raw = await fetchJSON('https://api.hackertarget.com/httpheaders/?q=' + encodeURIComponent(url), 20000); }
      catch (e) { return { error: 'Header check unavailable right now: ' + errMsg(e), why: 'A web page cannot read another site\'s security headers directly: browsers hide them unless that site opts in with CORS. This lab asks a free, keyless header-fetch service instead, which has a small daily quota.' }; }
      raw = String(raw);
      if (/error|API count exceeded|invalid/i.test(raw.slice(0, 80)) && !/^HTTP/i.test(raw)) return { error: 'Header service said: ' + raw.slice(0, 160) };
      const hd = {}; raw.split(/\r?\n/).forEach(l => { const i = l.indexOf(':'); if (i > 0 && !/^HTTP/i.test(l)) hd[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); });
      const present = [], missing = [];
      Object.keys(WANT).forEach(k => (hd[k] ? present : missing).push({ header: k, value: hd[k] || null, why: WANT[k] }));
      const grade = 'FEDCBAA'[present.length] || 'A';
      const leaks = ['server', 'x-powered-by', 'x-aspnet-version'].filter(k => hd[k]).map(k => k + ': ' + hd[k]);
      return { url: url, status: (raw.match(/^HTTP\S*\s+(\d+)/m) || [])[1] || null, grade: present.length >= 6 ? 'A' : grade, present: present, missing: missing, versionLeaks: leaks, note: 'Fetched by a third-party keyless service (one ordinary request, daily quota). Browsers cannot read these headers directly.' };
    },
    async cve(q) {
      q = String(q || '').trim();
      try {
        if (/^last$|^latest$/i.test(q) || !q) {
          const d = await fetchJSON('https://cve.circl.lu/api/last/10', 20000);
          return { query: 'latest', items: (Array.isArray(d) ? d : []).map(x => ({ id: (x.aliases || []).find(a => /^CVE-/.test(a)) || x.id, summary: String(x.details || x.summary || '').slice(0, 220), published: x.published })) };
        }
        const m = q.match(/CVE-\d{4}-\d{4,}/i);
        if (m) {
          const d = await fetchJSON('https://cve.circl.lu/api/cve/' + m[0].toUpperCase(), 20000);
          const c = ((d.containers || {}).cna) || {};
          let cvss = null; const scan = (arr) => (arr || []).forEach(x => { const k = Object.keys(x).find(y => /^cvssV/.test(y)); if (k && !cvss) cvss = { version: x[k].version, score: x[k].baseScore, severity: x[k].baseSeverity, vector: x[k].vectorString }; });
          scan(c.metrics); ((d.containers || {}).adp || []).forEach(a => scan(a.metrics));
          return { id: (d.cveMetadata || {}).cveId || m[0], state: (d.cveMetadata || {}).state, title: c.title || null, published: (d.cveMetadata || {}).datePublished, description: ((c.descriptions || [])[0] || {}).value || '', cvss: cvss, affected: (c.affected || []).slice(0, 8).map(a => (a.vendor || '') + ' ' + (a.product || '')), references: (c.references || []).slice(0, 8).map(r => r.url) };
        }
        const w = q.split(/\s+/);
        if (w.length < 2) return { error: 'Search by CVE id (CVE-2021-44228), by "vendor product" (apache log4j), or "latest".' };
        const d = await fetchJSON('https://cve.circl.lu/api/search/' + encodeURIComponent(w[0].toLowerCase()) + '/' + encodeURIComponent(w.slice(1).join('_').toLowerCase()), 25000);
        const items = []; Object.keys((d && d.results) || {}).forEach(src => (d.results[src] || []).forEach(pair => { const x = Array.isArray(pair) ? pair[1] : pair; if (!x || !x.id) return; const mt = x.metrics || {}; const v = (mt.cvssMetricV31 || mt.cvssMetricV30 || mt.cvssMetricV2 || [])[0]; items.push({ id: x.id, published: String(x.published || '').slice(0, 10), score: v ? v.cvssData.baseScore : null, summary: String(((x.descriptions || [])[0] || {}).value || '').slice(0, 220) }); }));
        return { query: q, total: d && d.total_count, items: items.slice(0, 20) };
      } catch (e) { return { error: 'CVE lookup failed (offline or rate-limited): ' + errMsg(e) }; }
    }
  };

  /* =================================================================
     PART 5: GUNDAM.MATERIAL  (Material Design 3 layer)
     Tokens as CSS custom properties, FFX default scheme, dynamic schemes
     from any seed (CIELAB LCh tone/chroma/hue: an HCT-like approximation),
     ripple + state layers, and components via JS API or data-gm="..."
     attributes. Every selector is scoped under a .gm- class, so the XP
     window frames are untouched. No external assets; one optional lazy font link.
     ================================================================= */
  const MAT = (function () {
    /* ---------- color science (sRGB <-> CIELAB LCh, D65) ---------- */
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const hexToRgb = (hex) => {
      let h = String(hex || '').trim().replace(/^#/, '');
      if (h.length === 3) h = h.split('').map(c => c + c).join('');
      if (!/^[0-9a-f]{6}$/i.test(h)) return null;
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    };
    const rgbToHex = (r) => '#' + r.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const delin = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
    const WX = 0.95047, WY = 1, WZ = 1.08883;
    const fLab = (t) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
    const fInv = (t) => { const t3 = t * t * t; return t3 > 216 / 24389 ? t3 : (116 * t - 16) / (24389 / 27); };
    function rgbToLch(rgb) {
      const r = lin(rgb[0]), g = lin(rgb[1]), b = lin(rgb[2]);
      const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / WX, y = (0.2126 * r + 0.7152 * g + 0.0722 * b) / WY, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / WZ;
      const fx = fLab(x), fy = fLab(y), fz = fLab(z);
      const L = 116 * fy - 16, A = 500 * (fx - fy), B = 200 * (fy - fz);
      let H = Math.atan2(B, A) * 180 / Math.PI; if (H < 0) H += 360;
      return { l: L, c: Math.sqrt(A * A + B * B), h: H };
    }
    function lchToRgbRaw(l, c, h) {
      const A = c * Math.cos(h * Math.PI / 180), B = c * Math.sin(h * Math.PI / 180);
      const fy = (l + 16) / 116, fx = fy + A / 500, fz = fy - B / 200;
      const x = fInv(fx) * WX, y = (l > 8 ? fy * fy * fy : l / (24389 / 27)) * WY, z = fInv(fz) * WZ;
      return [delin(3.2406 * x - 1.5372 * y - 0.4986 * z), delin(-0.9689 * x + 1.8758 * y + 0.0415 * z), delin(0.0557 * x - 0.2040 * y + 1.0570 * z)];
    }
    const inGamut = (rgb) => rgb.every(v => v >= -0.5 && v <= 255.5);
    // tone = L*, keep hue, shrink chroma until the color fits sRGB (the HCT idea, approximated)
    function toneColor(h, c, tone) {
      if (tone <= 0) return '#000000'; if (tone >= 100) return '#ffffff';
      let rgb = lchToRgbRaw(tone, c, h);
      if (inGamut(rgb)) return rgbToHex(rgb);
      let lo = 0, hi = c;
      for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (inGamut(lchToRgbRaw(tone, mid, h))) lo = mid; else hi = mid; }
      return rgbToHex(lchToRgbRaw(tone, lo, h));
    }
    const TONES = [0, 4, 6, 10, 12, 17, 20, 22, 24, 25, 30, 35, 40, 50, 60, 70, 80, 87, 90, 92, 94, 95, 96, 98, 99, 100];
    function tonal(h, c) {
      const cache = {};
      const f = (t) => { t = clamp(Math.round(t), 0, 100); return cache[t] || (cache[t] = toneColor(h, c, t)); };
      f.hue = h; f.chroma = c;
      f.tones = () => TONES.reduce((o, t) => { o[t] = f(t); return o; }, {});
      return f;
    }
    const lchOf = (hex) => { const rgb = hexToRgb(hex); return rgb ? rgbToLch(rgb) : null; };

    /* ---------- schemes ---------- */
    function palettes(seed, opts) {
      opts = opts || {};
      const s = lchOf(seed) || lchOf('#3a5bd0');
      const fromHex = (hex, minC, fixedC) => { const x = hex && lchOf(hex); return x ? tonal(x.h, fixedC != null ? fixedC : Math.max(minC, x.c)) : null; };
      return {
        primary: tonal(s.h, Math.max(48, s.c)),
        secondary: fromHex(opts.secondary, 16) || tonal(s.h, 16),
        tertiary: fromHex(opts.tertiary, 24) || tonal((s.h + 60) % 360, 24),
        neutral: fromHex(opts.neutral, 0, opts.neutralChroma) || tonal(s.h, opts.neutralChroma != null ? opts.neutralChroma : 4),
        neutralVariant: fromHex(opts.neutral, 0, opts.neutralChroma != null ? opts.neutralChroma + 4 : null) || tonal(s.h, opts.neutralChroma != null ? opts.neutralChroma + 4 : 8),
        error: tonal(40, 84)
      };
    }
    const ROLE_TONES = {
      //                      light dark
      'primary': ['primary', 40, 80], 'on-primary': ['primary', 100, 20], 'primary-container': ['primary', 90, 30], 'on-primary-container': ['primary', 10, 90],
      'secondary': ['secondary', 40, 80], 'on-secondary': ['secondary', 100, 20], 'secondary-container': ['secondary', 90, 30], 'on-secondary-container': ['secondary', 10, 90],
      'tertiary': ['tertiary', 40, 80], 'on-tertiary': ['tertiary', 100, 20], 'tertiary-container': ['tertiary', 90, 30], 'on-tertiary-container': ['tertiary', 10, 90],
      'error': ['error', 40, 80], 'on-error': ['error', 100, 20], 'error-container': ['error', 90, 30], 'on-error-container': ['error', 10, 90],
      'surface': ['neutral', 98, 6], 'surface-dim': ['neutral', 87, 6], 'surface-bright': ['neutral', 98, 24],
      'surface-container-lowest': ['neutral', 100, 4], 'surface-container-low': ['neutral', 96, 10], 'surface-container': ['neutral', 94, 12],
      'surface-container-high': ['neutral', 92, 17], 'surface-container-highest': ['neutral', 90, 22],
      'on-surface': ['neutral', 10, 90], 'surface-variant': ['neutralVariant', 90, 30], 'on-surface-variant': ['neutralVariant', 30, 80],
      'background': ['neutral', 98, 6], 'on-background': ['neutral', 10, 90],
      'outline': ['neutralVariant', 50, 60], 'outline-variant': ['neutralVariant', 80, 30],
      'inverse-surface': ['neutral', 20, 90], 'inverse-on-surface': ['neutral', 95, 20], 'inverse-primary': ['primary', 80, 40],
      'shadow': ['neutral', 0, 0], 'scrim': ['neutral', 0, 0], 'surface-tint': ['primary', 40, 80]
    };
    function scheme(seed, mode, opts) {
      opts = opts || {};
      const dark = mode === 'dark';
      const P = palettes(seed || '#3a5bd0', opts), out = {};
      Object.keys(ROLE_TONES).forEach(k => { const r = ROLE_TONES[k]; out[k] = P[r[0]](dark ? r[2] : r[1]); });
      if (opts.overrides) Object.assign(out, opts.overrides[dark ? 'dark' : 'light'] || {});
      return out;
    }
    // FFX: deep blue #3a5bd0/#0e1c60, silver #c9d6ff, gold #ffe98a
    const FFX = { seed: '#3a5bd0', secondary: '#c9d6ff', tertiary: '#ffe98a', neutral: '#0e1c60', neutralChroma: 10,
      overrides: {
        dark: { 'surface': '#0b1650', 'background': '#0b1650', 'surface-dim': '#0b1650', 'surface-container-lowest': '#060d3a', 'surface-container-low': '#0e1c60', 'surface-container': '#14247a', 'surface-container-high': '#18288a', 'surface-container-highest': '#22349a', 'surface-bright': '#2b46c0', 'primary': '#c9d6ff', 'on-primary': '#0e1c60', 'primary-container': '#3a5bd0', 'on-primary-container': '#ffffff', 'tertiary': '#ffe98a', 'on-tertiary': '#0e1c60', 'outline': '#8fa2e6', 'outline-variant': '#34479e', 'on-surface': '#ffffff', 'on-surface-variant': '#c4d0f7', 'inverse-primary': '#3a5bd0', 'surface-tint': '#6a8cff' },
        light: { 'primary': '#3a5bd0', 'on-primary': '#ffffff', 'primary-container': '#dbe2ff', 'on-primary-container': '#0e1c60', 'tertiary-container': '#ffe98a', 'on-tertiary-container': '#3a2f00', 'inverse-surface': '#0e1c60', 'inverse-primary': '#c9d6ff' }
      } };
    const NAMED = {
      ffx: { opts: FFX, mode: 'dark' }, 'ffx-dark': { opts: FFX, mode: 'dark' }, 'ffx-light': { opts: FFX, mode: 'light' },
      light: { opts: { seed: '#3a5bd0' }, mode: 'light' }, dark: { opts: { seed: '#3a5bd0' }, mode: 'dark' },
      baseline: { opts: { seed: '#6750a4' }, mode: 'light' }
    };

    /* ---------- tokens ---------- */
    const TYPE = {
      'display-large': [57, 64, 400, -0.25], 'display-medium': [45, 52, 400, 0], 'display-small': [36, 44, 400, 0],
      'headline-large': [32, 40, 400, 0], 'headline-medium': [28, 36, 400, 0], 'headline-small': [24, 32, 400, 0],
      'title-large': [22, 28, 400, 0], 'title-medium': [16, 24, 500, 0.15], 'title-small': [14, 20, 500, 0.1],
      'body-large': [16, 24, 400, 0.5], 'body-medium': [14, 20, 400, 0.25], 'body-small': [12, 16, 400, 0.4],
      'label-large': [14, 20, 500, 0.1], 'label-medium': [12, 16, 500, 0.5], 'label-small': [11, 16, 500, 0.5]
    };
    const SHAPE = { none: '0px', 'extra-small': '4px', small: '8px', medium: '12px', large: '16px', 'extra-large': '28px', full: '9999px' };
    const ELEV = [
      'none',
      '0 1px 2px 0 rgba(0,0,0,.3),0 1px 3px 1px rgba(0,0,0,.15)',
      '0 1px 2px 0 rgba(0,0,0,.3),0 2px 6px 2px rgba(0,0,0,.15)',
      '0 1px 3px 0 rgba(0,0,0,.3),0 4px 8px 3px rgba(0,0,0,.15)',
      '0 2px 3px 0 rgba(0,0,0,.3),0 6px 10px 4px rgba(0,0,0,.15)',
      '0 4px 4px 0 rgba(0,0,0,.3),0 8px 12px 6px rgba(0,0,0,.15)'
    ];
    const EASE = { standard: 'cubic-bezier(0.2,0,0,1)', 'standard-accelerate': 'cubic-bezier(0.3,0,1,1)', 'standard-decelerate': 'cubic-bezier(0,0,0,1)', emphasized: 'cubic-bezier(0.2,0,0,1)', 'emphasized-decelerate': 'cubic-bezier(0.05,0.7,0.1,1)', 'emphasized-accelerate': 'cubic-bezier(0.3,0,0.8,0.15)', linear: 'cubic-bezier(0,0,1,1)' };
    const DUR = { 'short1': 50, 'short2': 100, 'short3': 150, 'short4': 200, 'medium1': 250, 'medium2': 300, 'medium3': 350, 'medium4': 400, 'long1': 450, 'long2': 500, 'long3': 550, 'long4': 600, 'extra-long1': 700, 'extra-long2': 800, 'extra-long3': 900, 'extra-long4': 1000 };
    const STATE = { hover: 0.08, focus: 0.10, pressed: 0.10, dragged: 0.16 };
    const FONT = "'Roboto Flex','Roboto',system-ui,-apple-system,'Helvetica Neue',Arial,sans-serif";
    function staticTokens() {
      const v = {};
      v['--gm-ref-typeface-brand'] = FONT; v['--gm-ref-typeface-plain'] = FONT;
      Object.keys(TYPE).forEach(k => { const t = TYPE[k]; v['--gm-sys-typescale-' + k + '-size'] = t[0] + 'px'; v['--gm-sys-typescale-' + k + '-line-height'] = t[1] + 'px'; v['--gm-sys-typescale-' + k + '-weight'] = String(t[2]); v['--gm-sys-typescale-' + k + '-tracking'] = t[3] + 'px'; });
      Object.keys(SHAPE).forEach(k => { v['--gm-sys-shape-corner-' + k] = SHAPE[k]; });
      ELEV.forEach((s, i) => { v['--gm-sys-elevation-level' + i] = s; });
      Object.keys(EASE).forEach(k => { v['--gm-sys-motion-easing-' + k] = EASE[k]; });
      Object.keys(DUR).forEach(k => { v['--gm-sys-motion-duration-' + k] = DUR[k] + 'ms'; });
      Object.keys(STATE).forEach(k => { v['--gm-sys-state-' + k + '-opacity'] = String(STATE[k]); });
      return v;
    }
    function colorTokens(sch) {
      const v = {};
      Object.keys(sch).forEach(k => { v['--gm-sys-color-' + k] = sch[k]; const rgb = hexToRgb(sch[k]); if (rgb) v['--gm-sys-color-' + k + '-rgb'] = rgb.join(','); });
      return v;
    }
    const cssBlock = (vars) => Object.keys(vars).map(k => k + ':' + vars[k]).join(';');

    /* ---------- stylesheet (injected once) ---------- */
    const C = (r) => 'var(--gm-sys-color-' + r + ')';
    const RGBA = (r, a) => 'rgba(var(--gm-sys-color-' + r + '-rgb),' + a + ')';
    const TY = (k) => 'font-family:var(--gm-ref-typeface-plain);font-size:var(--gm-sys-typescale-' + k + '-size);line-height:var(--gm-sys-typescale-' + k + '-line-height);font-weight:var(--gm-sys-typescale-' + k + '-weight);letter-spacing:var(--gm-sys-typescale-' + k + '-tracking)';
    const D = (k) => 'var(--gm-sys-motion-duration-' + k + ')', E = (k) => 'var(--gm-sys-motion-easing-' + k + ')';
    function buildCss() {
      const def = colorTokens(scheme(FFX.seed, 'dark', FFX));
      const rm = {}; Object.keys(DUR).forEach(k => { rm['--gm-sys-motion-duration-' + k] = '1ms'; });
      const typeCls = Object.keys(TYPE).map(k => '.gm-type-' + k + '{' + TY(k) + '}').join('');
      const elevCls = ELEV.map((s, i) => '.gm-elevation-' + i + '{box-shadow:var(--gm-sys-elevation-level' + i + ')}').join('');
      return [
        '.gm-root{' + cssBlock(staticTokens()) + ';' + cssBlock(def) + '}',
        '.gm-root.gm-dark:not(html){color-scheme:dark}.gm-root.gm-light:not(html){color-scheme:light}',
        '@media (prefers-reduced-motion: reduce){.gm-root,.gm-root *{' + cssBlock(rm) + '}.gm-ripple-wave{display:none!important}}',
        '.gm-root.gm-reduced-motion,.gm-root.gm-reduced-motion *{' + cssBlock(rm) + '}.gm-reduced-motion .gm-ripple-wave{display:none!important}',
        '.gm-surface{background:' + C('surface') + ';color:' + C('on-surface') + ';' + TY('body-medium') + '}',
        '.gm-surface-container{background:' + C('surface-container') + ';color:' + C('on-surface') + '}',
        '.gm-surface-container-low{background:' + C('surface-container-low') + ';color:' + C('on-surface') + '}',
        '.gm-surface-container-high{background:' + C('surface-container-high') + ';color:' + C('on-surface') + '}',
        typeCls, elevCls,
        '.gm-stack{display:flex;flex-direction:column;gap:12px}.gm-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}',
        '.gm-divider{border:0;border-top:1px solid ' + C('outline-variant') + ';margin:8px 0}',
        '.gm-icon{display:inline-flex;width:24px;height:24px;align-items:center;justify-content:center;flex:none;font-size:20px;line-height:1}.gm-icon svg{width:100%;height:100%;fill:currentColor}',
        /* state layer + ripple */
        '.gm-state,.gm-ripple{position:relative;overflow:hidden;-webkit-tap-highlight-color:transparent;isolation:isolate}',
        '.gm-state::before{content:"";position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity ' + D('short4') + ' ' + E('standard') + ';z-index:0}',
        '.gm-state:hover::before{opacity:var(--gm-sys-state-hover-opacity)}.gm-state:focus-visible::before{opacity:var(--gm-sys-state-focus-opacity)}.gm-state:active::before{opacity:var(--gm-sys-state-pressed-opacity)}',
        '.gm-state:disabled::before,.gm-state[aria-disabled="true"]::before{opacity:0!important}',
        '.gm-state>:not(.gm-ripple-wave){position:relative;z-index:1}',
        '.gm-ripple-wave{position:absolute;border-radius:50%;background:currentColor;opacity:var(--gm-sys-state-pressed-opacity);transform:scale(0);pointer-events:none;z-index:0;animation:gm-ripple ' + D('medium4') + ' ' + E('emphasized-decelerate') + ' forwards;transition:opacity ' + D('short4') + ' linear}',
        '.gm-ripple-wave.gm-out{opacity:0}',
        '@keyframes gm-ripple{to{transform:scale(1)}}',
        '.gm-state:focus-visible,.gm-btn:focus-visible,.gm-fab:focus-visible,.gm-chip:focus-visible{outline:3px solid ' + C('secondary') + ';outline-offset:2px}',
        /* buttons */
        '.gm-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;min-width:48px;padding:0 24px;border:0;border-radius:var(--gm-sys-shape-corner-full);cursor:pointer;text-decoration:none;white-space:nowrap;text-shadow:none;user-select:none;vertical-align:middle;transition:box-shadow ' + D('short4') + ' ' + E('standard') + ';' + TY('label-large') + '}',
        '.gm-btn .gm-icon{width:18px;height:18px;font-size:18px}.gm-btn.gm-has-icon{padding-left:16px}',
        '.gm-btn--filled{background:' + C('primary') + ';color:' + C('on-primary') + '}.gm-btn--filled:hover{box-shadow:var(--gm-sys-elevation-level1)}',
        '.gm-btn--tonal{background:' + C('secondary-container') + ';color:' + C('on-secondary-container') + '}.gm-btn--tonal:hover{box-shadow:var(--gm-sys-elevation-level1)}',
        '.gm-btn--elevated{background:' + C('surface-container-low') + ';color:' + C('primary') + ';box-shadow:var(--gm-sys-elevation-level1)}.gm-btn--elevated:hover{box-shadow:var(--gm-sys-elevation-level2)}',
        '.gm-btn--outlined{background:transparent;color:' + C('primary') + ';border:1px solid ' + C('outline') + '}',
        '.gm-btn--text{background:transparent;color:' + C('primary') + ';padding:0 12px}.gm-btn--text.gm-has-icon{padding:0 16px 0 12px}',
        '.gm-btn:disabled,.gm-btn[aria-disabled="true"]{cursor:default;box-shadow:none;color:' + RGBA('on-surface', 0.38) + '}',
        '.gm-btn--filled:disabled,.gm-btn--tonal:disabled,.gm-btn--elevated:disabled{background:' + RGBA('on-surface', 0.12) + '}.gm-btn--outlined:disabled{border-color:' + RGBA('on-surface', 0.12) + '}',
        '.gm-icon-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;border:0;border-radius:var(--gm-sys-shape-corner-full);background:transparent;color:' + C('on-surface-variant') + ';cursor:pointer}',
        '.gm-icon-btn.gm-selected{color:' + C('primary') + '}',
        /* FAB */
        '.gm-fab{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:12px;width:56px;height:56px;padding:0;border:0;border-radius:var(--gm-sys-shape-corner-large);background:' + C('primary-container') + ';color:' + C('on-primary-container') + ';box-shadow:var(--gm-sys-elevation-level3);cursor:pointer;' + TY('label-large') + '}',
        '.gm-fab:hover{box-shadow:var(--gm-sys-elevation-level4)}',
        '.gm-fab--small{width:40px;height:40px;border-radius:var(--gm-sys-shape-corner-medium)}.gm-fab--large{width:96px;height:96px;border-radius:var(--gm-sys-shape-corner-extra-large)}.gm-fab--large .gm-icon{width:36px;height:36px;font-size:36px}',
        '.gm-fab--extended{width:auto;min-width:80px;padding:0 20px 0 16px}',
        '.gm-fab--secondary{background:' + C('secondary-container') + ';color:' + C('on-secondary-container') + '}.gm-fab--tertiary{background:' + C('tertiary-container') + ';color:' + C('on-tertiary-container') + '}.gm-fab--surface{background:' + C('surface-container-high') + ';color:' + C('primary') + '}',
        /* cards */
        '.gm-card{box-sizing:border-box;display:block;border-radius:var(--gm-sys-shape-corner-medium);padding:16px;color:' + C('on-surface') + ';text-shadow:none;' + TY('body-medium') + '}',
        '.gm-card--elevated{background:' + C('surface-container-low') + ';box-shadow:var(--gm-sys-elevation-level1)}',
        '.gm-card--filled{background:' + C('surface-container-highest') + '}',
        '.gm-card--outlined{background:' + C('surface') + ';border:1px solid ' + C('outline-variant') + '}',
        '.gm-card.gm-state{cursor:pointer}.gm-card--elevated.gm-state:hover{box-shadow:var(--gm-sys-elevation-level2)}',
        '.gm-card-title{margin:0 0 4px;' + TY('title-medium') + '}.gm-card-sub{margin:0 0 8px;color:' + C('on-surface-variant') + ';' + TY('body-small') + '}',
        '.gm-card-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:12px}',
        /* chips */
        '.gm-chip{box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 16px;border-radius:var(--gm-sys-shape-corner-small);border:1px solid ' + C('outline') + ';background:transparent;color:' + C('on-surface-variant') + ';cursor:pointer;text-shadow:none;' + TY('label-large') + '}',
        '.gm-chip .gm-icon{width:18px;height:18px;font-size:18px;color:' + C('primary') + '}.gm-chip.gm-has-icon{padding-left:8px}',
        '.gm-chip--assist{color:' + C('on-surface') + '}',
        '.gm-chip.gm-selected{background:' + C('secondary-container') + ';color:' + C('on-secondary-container') + ';border-color:transparent}.gm-chip.gm-selected .gm-icon{color:' + C('on-secondary-container') + '}',
        '.gm-chip-x{display:inline-flex;margin-right:-8px;padding:0;border:0;background:none;color:inherit;cursor:pointer;width:18px;height:18px;border-radius:50%}',
        '.gm-chip:disabled{opacity:.38;cursor:default}',
        /* switch */
        '.gm-switch{display:inline-flex;align-items:center;gap:12px;cursor:pointer;color:' + C('on-surface') + ';' + TY('body-medium') + '}',
        '.gm-switch input{position:absolute;opacity:0;width:1px;height:1px;margin:0}',
        '.gm-switch-track{position:relative;box-sizing:border-box;width:52px;height:32px;flex:none;border-radius:var(--gm-sys-shape-corner-full);background:' + C('surface-container-highest') + ';border:2px solid ' + C('outline') + ';transition:background ' + D('short4') + ' ' + E('standard') + '}',
        '.gm-switch-handle{position:absolute;top:50%;left:6px;width:16px;height:16px;border-radius:50%;background:' + C('outline') + ';transform:translateY(-50%);transition:all ' + D('short4') + ' ' + E('emphasized') + '}',
        '.gm-switch input:checked+.gm-switch-track{background:' + C('primary') + ';border-color:' + C('primary') + '}',
        '.gm-switch input:checked+.gm-switch-track .gm-switch-handle{left:22px;width:24px;height:24px;background:' + C('on-primary') + '}',
        '.gm-switch:active .gm-switch-handle{width:28px;height:28px;left:2px}.gm-switch input:checked:active+.gm-switch-track .gm-switch-handle{left:20px}',
        '.gm-switch input:focus-visible+.gm-switch-track{outline:3px solid ' + C('secondary') + ';outline-offset:2px}',
        '.gm-switch input:disabled+.gm-switch-track{opacity:.38}',
        /* progress */
        '.gm-linear{position:relative;height:4px;border-radius:2px;overflow:hidden;background:' + C('secondary-container') + ';min-width:80px}',
        '.gm-linear-bar{position:absolute;inset:0 auto 0 0;width:0;background:' + C('primary') + ';border-radius:2px;transition:width ' + D('medium2') + ' ' + E('standard') + '}',
        '.gm-linear.gm-indeterminate .gm-linear-bar{width:40%;animation:gm-lin 1.6s ' + E('standard') + ' infinite}',
        '@keyframes gm-lin{0%{left:-40%}100%{left:100%}}',
        '.gm-circular{display:inline-block;width:48px;height:48px;color:' + C('primary') + '}.gm-circular svg{width:100%;height:100%;transform:rotate(-90deg)}',
        '.gm-circular .gm-c-track{stroke:' + C('secondary-container') + '}.gm-circular .gm-c-bar{stroke:currentColor;transition:stroke-dashoffset ' + D('medium2') + ' ' + E('standard') + '}',
        '.gm-circular.gm-indeterminate svg{animation:gm-spin 1.4s linear infinite}@keyframes gm-spin{to{transform:rotate(270deg)}}',
        '@media (prefers-reduced-motion: reduce){.gm-linear.gm-indeterminate .gm-linear-bar{animation:none;width:100%;opacity:.5}.gm-circular.gm-indeterminate svg{animation-duration:6s}}',
        /* text field */
        '.gm-tf{position:relative;display:inline-flex;flex-direction:column;min-width:200px;color:' + C('on-surface') + ';text-shadow:none;' + TY('body-large') + '}',
        '.gm-tf-box{position:relative;display:flex;align-items:center}',
        '.gm-tf input,.gm-tf textarea{box-sizing:border-box;width:100%;min-height:56px;padding:24px 16px 8px;border:0;outline:0;background:transparent;color:inherit;font:inherit;caret-color:' + C('primary') + ';resize:vertical}',
        '.gm-tf label{position:absolute;left:16px;top:16px;color:' + C('on-surface-variant') + ';pointer-events:none;transform-origin:left top;transition:transform ' + D('short4') + ' ' + E('standard') + ',color ' + D('short4') + ' ' + E('standard') + '}',
        '.gm-tf :is(input,textarea):focus~label,.gm-tf :is(input,textarea):not(:placeholder-shown)~label{transform:translateY(-10px) scale(.75)}',
        '.gm-tf :is(input,textarea):focus~label{color:' + C('primary') + '}',
        '.gm-tf--filled .gm-tf-box{background:' + C('surface-container-highest') + ';border-radius:var(--gm-sys-shape-corner-extra-small) var(--gm-sys-shape-corner-extra-small) 0 0;box-shadow:inset 0 -1px 0 ' + C('on-surface-variant') + '}',
        '.gm-tf--filled .gm-tf-box:focus-within{box-shadow:inset 0 -2px 0 ' + C('primary') + '}',
        '.gm-tf--outlined .gm-tf-box{border-radius:var(--gm-sys-shape-corner-extra-small);box-shadow:inset 0 0 0 1px ' + C('outline') + '}',
        '.gm-tf--outlined .gm-tf-box:focus-within{box-shadow:inset 0 0 0 2px ' + C('primary') + '}',
        '.gm-tf--outlined input,.gm-tf--outlined textarea{padding:16px}',
        '.gm-tf--outlined label{background:var(--gm-tf-label-bg,' + C('surface') + ');padding:0 4px;left:12px}',
        '.gm-tf--outlined :is(input,textarea):focus~label,.gm-tf--outlined :is(input,textarea):not(:placeholder-shown)~label{transform:translateY(-24px) scale(.75)}',
        '.gm-tf-lead{padding-left:12px;color:' + C('on-surface-variant') + '}.gm-tf-lead~label{left:52px}.gm-tf-lead~:is(input,textarea){padding-left:4px}',
        '.gm-tf-support{padding:4px 16px 0;color:' + C('on-surface-variant') + ';' + TY('body-small') + '}',
        '.gm-tf.gm-error label,.gm-tf.gm-error .gm-tf-support{color:' + C('error') + '}.gm-tf.gm-error .gm-tf-box{box-shadow:inset 0 -2px 0 ' + C('error') + '}.gm-tf--outlined.gm-error .gm-tf-box{box-shadow:inset 0 0 0 2px ' + C('error') + '}',
        /* top app bar */
        '.gm-topbar{box-sizing:border-box;display:flex;align-items:center;gap:4px;height:64px;padding:0 4px;background:' + C('surface') + ';color:' + C('on-surface') + ';text-shadow:none;transition:background ' + D('medium1') + ' ' + E('standard') + '}',
        '.gm-topbar.gm-scrolled{background:' + C('surface-container') + '}',
        '.gm-topbar-title{flex:1;margin:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' + TY('title-large') + '}',
        '.gm-topbar--center .gm-topbar-title{text-align:center}',
        '.gm-topbar--medium,.gm-topbar--large{flex-wrap:wrap;height:112px;align-content:flex-start;padding-top:12px}.gm-topbar--large{height:152px}',
        '.gm-topbar--medium .gm-topbar-title,.gm-topbar--large .gm-topbar-title{order:9;flex-basis:100%;margin:auto 12px 20px;' + TY('headline-small') + '}.gm-topbar--large .gm-topbar-title{margin-bottom:28px;' + TY('headline-medium') + '}',
        '.gm-topbar-spacer{flex:1}',
        /* nav rail + bar */
        '.gm-rail{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:12px;width:80px;padding:12px 0;background:' + C('surface') + ';color:' + C('on-surface-variant') + ';text-shadow:none}',
        '.gm-rail-fab{margin-bottom:28px}',
        '.gm-navbar{box-sizing:border-box;display:flex;justify-content:space-around;align-items:stretch;height:80px;padding:12px 8px 16px;background:' + C('surface-container') + ';color:' + C('on-surface-variant') + ';text-shadow:none}',
        '.gm-nav-item{display:flex;flex-direction:column;align-items:center;gap:4px;padding:0;border:0;background:none;color:inherit;cursor:pointer;flex:1;min-width:48px;' + TY('label-medium') + '}',
        '.gm-rail .gm-nav-item{flex:none;width:80px}',
        '.gm-nav-ind{display:flex;align-items:center;justify-content:center;width:64px;height:32px;border-radius:var(--gm-sys-shape-corner-full);transition:background ' + D('short4') + ' ' + E('standard') + '}',
        '.gm-rail .gm-nav-ind{width:56px}',
        '.gm-nav-item[aria-current="page"]{color:' + C('on-surface') + '}.gm-nav-item[aria-current="page"] .gm-nav-ind{background:' + C('secondary-container') + ';color:' + C('on-secondary-container') + '}',
        '.gm-nav-item:focus-visible{outline:none}.gm-nav-item:focus-visible .gm-nav-ind{outline:3px solid ' + C('secondary') + '}',
        /* menu */
        '.gm-menu{position:fixed;z-index:2147483000;box-sizing:border-box;min-width:112px;max-width:280px;max-height:60vh;overflow:auto;padding:8px 0;border-radius:var(--gm-sys-shape-corner-extra-small);background:' + C('surface-container') + ';color:' + C('on-surface') + ';box-shadow:var(--gm-sys-elevation-level2);text-shadow:none;animation:gm-fade ' + D('short4') + ' ' + E('emphasized-decelerate') + '}',
        '.gm-menu-item{display:flex;align-items:center;gap:12px;width:100%;height:48px;padding:0 12px;border:0;background:none;color:inherit;text-align:left;cursor:pointer;' + TY('label-large') + '}',
        '.gm-menu-item .gm-icon{color:' + C('on-surface-variant') + '}.gm-menu-item:disabled{opacity:.38;cursor:default}',
        '.gm-menu-item:focus-visible{outline:none}.gm-menu-item:focus-visible::before{opacity:var(--gm-sys-state-focus-opacity)}',
        '@keyframes gm-fade{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}',
        /* dialog */
        '.gm-scrim{position:fixed;inset:0;z-index:2147482990;background:' + RGBA('scrim', 0.32) + ';display:flex;align-items:center;justify-content:center;animation:gm-fade ' + D('medium2') + ' ' + E('emphasized-decelerate') + '}',
        '.gm-dialog{box-sizing:border-box;min-width:280px;max-width:min(560px,92vw);max-height:86vh;overflow:auto;padding:24px;border-radius:var(--gm-sys-shape-corner-extra-large);background:' + C('surface-container-high') + ';color:' + C('on-surface-variant') + ';box-shadow:var(--gm-sys-elevation-level3);text-shadow:none;' + TY('body-medium') + '}',
        '.gm-dialog-icon{display:flex;justify-content:center;color:' + C('secondary') + ';margin-bottom:16px}',
        '.gm-dialog-headline{margin:0 0 16px;color:' + C('on-surface') + ';' + TY('headline-small') + '}.gm-dialog-icon+.gm-dialog-headline{text-align:center}',
        '.gm-dialog-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:24px}',
        /* snackbar */
        '.gm-snack-host{position:fixed;left:50%;bottom:24px;z-index:2147483001;transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;pointer-events:none}',
        '.gm-snackbar{box-sizing:border-box;display:flex;align-items:center;gap:8px;min-width:288px;max-width:min(560px,94vw);min-height:48px;padding:4px 8px 4px 16px;border-radius:var(--gm-sys-shape-corner-extra-small);background:' + C('inverse-surface') + ';color:' + C('inverse-on-surface') + ';box-shadow:var(--gm-sys-elevation-level3);pointer-events:auto;text-shadow:none;animation:gm-snack ' + D('medium2') + ' ' + E('emphasized-decelerate') + ';' + TY('body-medium') + '}',
        '.gm-snackbar-text{flex:1;padding:10px 0}.gm-snackbar .gm-btn--text{color:' + C('inverse-primary') + '}.gm-snackbar .gm-icon-btn{color:' + C('inverse-on-surface') + '}',
        '.gm-snackbar.gm-out{opacity:0;transition:opacity ' + D('short4') + ' linear}',
        '@keyframes gm-snack{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}',
        '.gm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
      ].join('\n');
    }
    let cssDone = false;
    function inject() {
      if (cssDone && document.getElementById('gm-material-css')) return true;
      try {
        if (!document.getElementById('gm-material-css')) {
          const st = document.createElement('style'); st.id = 'gm-material-css'; st.textContent = buildCss();
          (document.head || document.documentElement).appendChild(st);
        }
        cssDone = true;
      } catch (_) {}
      return cssDone;
    }

    /* ---------- apply / theme ---------- */
    const ROOTS = new Map();
    let lastVars = null, lastMode = 'dark', userReduced = null, overlayHost = null;
    const mql = (q) => { try { return window.matchMedia ? window.matchMedia(q) : null; } catch (_) { return null; } };
    const prefersDark = () => { const m = mql('(prefers-color-scheme: dark)'); return !!(m && m.matches); };
    const reduced = () => userReduced != null ? userReduced : !!((mql('(prefers-reduced-motion: reduce)') || {}).matches);
    const resolveEl = (t) => {
      if (!t) return document.documentElement;
      if (typeof t === 'string') {
        if (t === 'moarzilla') return document.getElementById('mzf');
        if (t === 'mediadeck' || t === 'media-deck') return document.getElementById('ndk-deck') || document.getElementById('ndk-c');
        try { return document.querySelector(t); } catch (_) { return null; }
      }
      return t.nodeType === 1 ? t : null;
    };
    function compute(opts) {
      opts = opts || {};
      let base = {}, mode = opts.mode || 'auto';
      if (opts.theme && NAMED[opts.theme]) { base = NAMED[opts.theme].opts; if (!opts.mode) mode = NAMED[opts.theme].mode; }
      let realMode = mode === 'auto' ? (prefersDark() ? 'dark' : 'light') : mode === 'dark' ? 'dark' : 'light';
      const o = Object.assign({}, base, opts.seed ? { seed: opts.seed, overrides: null } : {});
      ['secondary', 'tertiary', 'neutral', 'neutralChroma'].forEach(k => { if (opts[k] != null) o[k] = opts[k]; });
      if (opts.seed && !opts.theme) { delete o.secondary; delete o.tertiary; delete o.neutral; delete o.neutralChroma; ['secondary', 'tertiary', 'neutral', 'neutralChroma'].forEach(k => { if (opts[k] != null) o[k] = opts[k]; }); }
      if (!o.seed) Object.assign(o, FFX);
      if (!hexToRgb(o.seed)) o.seed = '#3a5bd0';
      const sch = scheme(o.seed, realMode, o);
      return { scheme: sch, mode: mode, resolved: realMode, seed: o.seed, vars: colorTokens(sch) };
    }
    function paintRoot(el, info, opts) {
      Object.keys(info.vars).forEach(k => el.style.setProperty(k, info.vars[k]));
      el.classList.add('gm-root'); el.classList.toggle('gm-dark', info.resolved === 'dark'); el.classList.toggle('gm-light', info.resolved !== 'dark');
      if (opts && opts.reducedMotion != null) el.classList.toggle('gm-reduced-motion', !!opts.reducedMotion);
      if (opts && opts.surface) el.classList.add('gm-surface');
      el.setAttribute('data-gm-mode', info.resolved);
    }
    function syncOverlay() {
      if (!overlayHost || !lastVars) return;
      Object.keys(lastVars).forEach(k => overlayHost.style.setProperty(k, lastVars[k]));
      overlayHost.classList.toggle('gm-dark', lastMode === 'dark'); overlayHost.classList.toggle('gm-light', lastMode !== 'dark');
    }
    function apply(rootEl, opts) {
      inject();
      opts = Object.assign({}, opts || {});
      const el = resolveEl(rootEl);
      if (!el) return null;
      const info = compute(opts);
      paintRoot(el, info, opts);
      const prev = ROOTS.get(el); if (prev && prev.off) prev.off();
      const rec = { opts: opts, info: info, off: null };
      if (info.mode === 'auto') {
        const m = mql('(prefers-color-scheme: dark)');
        if (m) { const h = () => { const i2 = compute(opts); paintRoot(el, i2, opts); rec.info = i2; if (lastRoot === el) { lastVars = i2.vars; lastMode = i2.resolved; syncOverlay(); } }; try { m.addEventListener('change', h); rec.off = () => m.removeEventListener('change', h); } catch (_) { try { m.addListener(h); rec.off = () => m.removeListener(h); } catch (__) {} } }
      }
      ROOTS.set(el, rec); lastRoot = el; lastVars = info.vars; lastMode = info.resolved; syncOverlay();
      if (opts.upgrade !== false) upgrade(el);
      if (opts.observe) observe(el);
      try { el.dispatchEvent(new CustomEvent('gm-theme', { bubbles: true, detail: { seed: info.seed, mode: info.resolved, scheme: info.scheme } })); } catch (_) {}
      return { root: el, seed: info.seed, mode: info.mode, resolved: info.resolved, scheme: info.scheme, tokens: Object.assign(staticTokens(), info.vars) };
    }
    let lastRoot = null;
    function remove(rootEl) {
      const el = resolveEl(rootEl); if (!el) return false;
      const rec = ROOTS.get(el); if (rec && rec.off) rec.off(); ROOTS.delete(el);
      Object.keys(colorTokens(scheme('#3a5bd0', 'light'))).forEach(k => el.style.removeProperty(k));
      el.classList.remove('gm-root', 'gm-dark', 'gm-light', 'gm-surface', 'gm-reduced-motion'); el.removeAttribute('data-gm-mode');
      return true;
    }
    const ensureRoot = () => { inject(); if (!document.querySelector('.gm-root')) apply(document.documentElement, { theme: 'ffx', upgrade: false }); };
    function host() {
      ensureRoot();
      if (!overlayHost || !overlayHost.isConnected) {
        overlayHost = document.createElement('div'); overlayHost.className = 'gm-root gm-overlay-host';
        (document.body || document.documentElement).appendChild(overlayHost);
        if (!lastVars) { const i = compute({ theme: 'ffx' }); lastVars = i.vars; lastMode = i.resolved; }
        syncOverlay();
      }
      return overlayHost;
    }
    // Opt-in for other Nexus parts: theme('ffx'), theme('#ff6600', 'moarzilla'), theme('light', '#my-box')
    const OPT_KEY = 'gundam_material_theme';
    const MZ_MAP = { '--bg': 'surface', '--card': 'surface-container', '--ink': 'on-surface', '--mut': 'on-surface-variant', '--line': 'outline-variant', '--acc': 'primary', '--acc2': 'on-surface', '--tab': 'surface-container-high', '--chip': 'secondary-container' };
    function theme(name, target, extra) {
      name = String(name || 'ffx');
      const opts = Object.assign({}, extra || {});
      if (NAMED[name]) opts.theme = name;
      else if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(name)) opts.seed = name[0] === '#' ? name : '#' + name;
      else if (/^seed:/i.test(name)) opts.seed = name.slice(5);
      else opts.theme = 'ffx';
      const el = resolveEl(target);
      if (!el) return { error: 'Theme target not found' + (typeof target === 'string' ? ': ' + target : '') + '. Open it first, then call again.' };
      const r = apply(el, opts);
      if (el.id === 'mzf') Object.keys(MZ_MAP).forEach(k => el.style.setProperty(k, 'var(--gm-sys-color-' + MZ_MAP[k] + ')'));
      try { const all = LS.get(OPT_KEY, {}); all[typeof target === 'string' ? target : (el.id ? '#' + el.id : 'root')] = { name: name, mode: opts.mode || null }; LS.set(OPT_KEY, all); } catch (_) {}
      return r;
    }
    function untheme(target) {
      const el = resolveEl(target); if (!el) return false;
      if (el.id === 'mzf') Object.keys(MZ_MAP).forEach(k => el.style.removeProperty(k));
      try { const all = LS.get(OPT_KEY, {}); delete all[typeof target === 'string' ? target : (el.id ? '#' + el.id : 'root')]; LS.set(OPT_KEY, all); } catch (_) {}
      return remove(el);
    }
    const saved = () => LS.get(OPT_KEY, {});

    /* ---------- icons (inline SVG paths, no font download) ---------- */
    const IC = {
      add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z', close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
      check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z', menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
      search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
      home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z', settings: 'M19.14 12.94a7.07 7.07 0 0 0 0-1.88l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.71 8.87a.48.48 0 0 0 .12.61l2.03 1.58a7.07 7.07 0 0 0 0 1.88l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z',
      more: 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
      back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z', star: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
      play: 'M8 5v14l11-7z', pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z', info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z',
      favorite: 'm12 21.35-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09A6 6 0 0 1 16.5 3C19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
      memory: 'M15 9H9v6h6V9zm-2 4h-2v-2h2v2zm8-2V9h-2V7a2 2 0 0 0-2-2h-2V3h-2v2h-2V3H9v2H7a2 2 0 0 0-2 2v2H3v2h2v2H3v2h2v2a2 2 0 0 0 2 2h2v2h2v-2h2v2h2v-2h2a2 2 0 0 0 2-2v-2h2v-2h-2v-2h2zm-4 6H7V7h10v10z',
      storage: 'M2 20h20v-4H2v4zm2-3h2v2H4v-2zM2 4v4h20V4H2zm4 3H4V5h2v2zm-4 7h20v-4H2v4zm2-3h2v2H4v-2z',
      shield: 'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z', palette: 'M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.42-4.03-8-9-8zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z',
      terminal: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 14H4V8h16v10zM6 10l1.4-1.4L11.8 13l-4.4 4.4L6 16l3-3-3-3zm6 6h6v-2h-6v2z',
      bolt: 'M11 21h-1l1-7H7.5c-.88 0-.33-.75-.31-.78C8.48 10.94 10.42 7.54 13.01 3h1l-1 7h3.51c.4 0 .62.19.4.66C12.97 17.55 11 21 11 21z',
      api: 'M7 7H5a2 2 0 0 0-2 2v8h2v-4h2v4h2V9a2 2 0 0 0-2-2zm0 4H5V9h2v2zm7-4h-4v10h2v-4h2a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zm0 4h-2V9h2v2zm6-4v10h2V7h-2z'
    };
    const NS = 'http://www.w3.org/2000/svg';
    function icon(name, label) {
      const s = document.createElement('span'); s.className = 'gm-icon'; s.setAttribute('aria-hidden', label ? 'false' : 'true');
      if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); }
      if (name && IC[name]) {
        const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 24 24');
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', IC[name]); svg.appendChild(p); s.appendChild(svg);
      } else s.textContent = name || '';
      return s;
    }
    const mkIcon = (x) => x == null || x === '' ? null : (x.nodeType ? x : icon(String(x)));

    /* ---------- ripple ---------- */
    function ripple(el, opts) {
      if (!el || el.nodeType !== 1) return el;
      inject();
      el.classList.add('gm-ripple'); if (!(opts && opts.stateLayer === false)) el.classList.add('gm-state');
      if (el.__gmRipple) return el;
      const down = (e) => {
        if (el.disabled || el.getAttribute('aria-disabled') === 'true' || reduced()) return;
        if (e.button != null && e.button !== 0) return;
        const r = el.getBoundingClientRect();
        const w = r.width || el.offsetWidth || 40, h = r.height || el.offsetHeight || 40;
        const x = (e.clientX != null && r.width ? e.clientX - r.left : w / 2), y = (e.clientY != null && r.height ? e.clientY - r.top : h / 2);
        const size = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y)) * 2;
        const wave = document.createElement('span'); wave.className = 'gm-ripple-wave';
        wave.style.width = wave.style.height = size + 'px'; wave.style.left = (x - size / 2) + 'px'; wave.style.top = (y - size / 2) + 'px';
        el.appendChild(wave);
        const t0 = Date.now();
        const up = () => {
          ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(n => el.removeEventListener(n, up));
          setTimeout(() => { wave.classList.add('gm-out'); setTimeout(() => { try { wave.remove(); } catch (_) {} }, 220); }, Math.max(0, 225 - (Date.now() - t0)));
        };
        ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(n => el.addEventListener(n, up));
      };
      const key = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) down({}); };
      el.addEventListener('pointerdown', down); el.addEventListener('keydown', key);
      el.__gmRipple = () => { el.removeEventListener('pointerdown', down); el.removeEventListener('keydown', key); };
      return el;
    }
    const unripple = (el) => { if (el && el.__gmRipple) { el.__gmRipple(); delete el.__gmRipple; el.classList.remove('gm-ripple', 'gm-state'); } return el; };

    /* ---------- components ---------- */
    const mk = (tag, cls, attrs) => { const e = document.createElement(tag); if (cls) e.className = cls; if (attrs) Object.keys(attrs).forEach(k => { if (attrs[k] != null) e.setAttribute(k, attrs[k]); }); return e; };
    const put = (el, content) => { if (content == null) return el; if (content.nodeType) el.appendChild(content); else if (Array.isArray(content)) content.forEach(c => put(el, c)); else el.innerHTML = String(content); return el; };
    const txt = (el, s) => { const sp = document.createElement('span'); sp.textContent = s == null ? '' : String(s); el.appendChild(sp); return sp; };
    const VARIANTS = ['filled', 'tonal', 'elevated', 'outlined', 'text'];
    function button(o) {
      o = typeof o === 'string' ? { label: o } : (o || {}); ensureRoot();
      const v = VARIANTS.indexOf(o.variant) >= 0 ? o.variant : 'filled';
      const b = o.el || mk(o.href ? 'a' : 'button', '', o.href ? { href: o.href } : { type: o.type || 'button' });
      b.classList.add('gm-btn', 'gm-btn--' + v);
      const ic = mkIcon(o.icon);
      if (!o.el) { if (ic) { b.classList.add('gm-has-icon'); b.appendChild(ic); } txt(b, o.label || ''); }
      if (o.disabled) b.disabled = true;
      if (o.title) b.title = o.title;
      if (o.id) b.id = o.id;
      if (typeof o.onClick === 'function') b.addEventListener('click', o.onClick);
      b.setAttribute('data-gm-ready', '1');
      return ripple(b);
    }
    function iconButton(o) {
      o = typeof o === 'string' ? { icon: o } : (o || {}); ensureRoot();
      const b = mk('button', 'gm-icon-btn' + (o.selected ? ' gm-selected' : ''), { type: 'button', 'aria-label': o.label || o.icon, title: o.label || null });
      b.appendChild(mkIcon(o.icon) || icon('more'));
      if (typeof o.onClick === 'function') b.addEventListener('click', o.onClick);
      return ripple(b);
    }
    function fab(o) {
      o = typeof o === 'string' ? { icon: o } : (o || {}); ensureRoot();
      const b = o.el || mk('button', '', { type: 'button' });
      b.classList.add('gm-fab');
      if (o.size === 'small' || o.size === 'large') b.classList.add('gm-fab--' + o.size);
      if (['secondary', 'tertiary', 'surface'].indexOf(o.variant) >= 0) b.classList.add('gm-fab--' + o.variant);
      if (!o.el) { b.appendChild(mkIcon(o.icon || 'add')); if (o.label && o.extended !== false) { b.classList.add('gm-fab--extended'); txt(b, o.label); } }
      b.setAttribute('aria-label', o.label || o.icon || 'Action');
      if (typeof o.onClick === 'function') b.addEventListener('click', o.onClick);
      return ripple(b);
    }
    function card(o) {
      o = o || {}; ensureRoot();
      const v = ['elevated', 'filled', 'outlined'].indexOf(o.variant) >= 0 ? o.variant : 'elevated';
      const c = o.el || mk('div');
      c.classList.add('gm-card', 'gm-card--' + v);
      if (!o.el) {
        if (o.title) { const h = mk('h3', 'gm-card-title'); h.textContent = o.title; c.appendChild(h); }
        if (o.subtitle) { const s = mk('p', 'gm-card-sub'); s.textContent = o.subtitle; c.appendChild(s); }
        if (o.body != null) put(c.appendChild(mk('div', 'gm-card-body')), o.body);
        if (o.actions && o.actions.length) { const a = mk('div', 'gm-card-actions'); o.actions.forEach(x => a.appendChild(x.nodeType ? x : button(Object.assign({ variant: 'text' }, x)))); c.appendChild(a); }
      }
      if (typeof o.onClick === 'function') { c.tabIndex = 0; c.setAttribute('role', 'button'); c.addEventListener('click', o.onClick); c.addEventListener('keydown', (e) => { if (e.key === 'Enter') o.onClick(e); }); ripple(c); }
      return c;
    }
    function chip(o) {
      o = typeof o === 'string' ? { label: o } : (o || {}); ensureRoot();
      const type = ['assist', 'filter', 'input', 'suggestion'].indexOf(o.type) >= 0 ? o.type : 'assist';
      const c = mk('button', 'gm-chip gm-chip--' + type, { type: 'button' });
      const setSel = (on) => {
        c.classList.toggle('gm-selected', !!on); c.setAttribute('aria-pressed', on ? 'true' : 'false');
        const old = c.querySelector('.gm-chip-check'); if (old) old.remove();
        if (on && type === 'filter') { const ic = icon('check'); ic.classList.add('gm-chip-check'); c.insertBefore(ic, c.firstChild); c.classList.add('gm-has-icon'); }
        else if (type === 'filter' && !o.icon) c.classList.remove('gm-has-icon');
      };
      const ic = mkIcon(o.icon); if (ic) { c.appendChild(ic); c.classList.add('gm-has-icon'); }
      txt(c, o.label || '');
      if (type === 'filter') setSel(!!o.selected);
      if (o.disabled) c.disabled = true;
      c.addEventListener('click', (e) => {
        if (type === 'filter' && o.toggle !== false) { setSel(!c.classList.contains('gm-selected')); }
        if (typeof o.onClick === 'function') o.onClick(e, c.classList.contains('gm-selected'));
      });
      if (type === 'input' || o.onRemove) {
        const x = mk('span', 'gm-chip-x', { role: 'button', tabindex: '0', 'aria-label': 'Remove ' + (o.label || '') });
        x.appendChild(icon('close'));
        const rm = (e) => { e.stopPropagation(); if (typeof o.onRemove === 'function') o.onRemove(c); c.remove(); };
        x.addEventListener('click', rm); x.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete') rm(e); });
        c.appendChild(x);
      }
      c.select = setSel; c.isSelected = () => c.classList.contains('gm-selected');
      return ripple(c);
    }
    let uid = 0;
    function switchEl(o) {
      o = o || {}; ensureRoot();
      const l = mk('label', 'gm-switch');
      const i = mk('input', '', { type: 'checkbox', role: 'switch' }); i.checked = !!o.checked; if (o.disabled) i.disabled = true; if (o.name) i.name = o.name;
      i.setAttribute('aria-checked', i.checked ? 'true' : 'false');
      const tr = mk('span', 'gm-switch-track'); tr.appendChild(mk('span', 'gm-switch-handle'));
      l.appendChild(i); l.appendChild(tr); if (o.label) txt(l, o.label);
      i.addEventListener('change', () => { i.setAttribute('aria-checked', i.checked ? 'true' : 'false'); if (typeof o.onChange === 'function') o.onChange(i.checked, i); });
      l.input = i; Object.defineProperty(l, 'checked', { get: () => i.checked, set: (v) => { i.checked = !!v; i.setAttribute('aria-checked', v ? 'true' : 'false'); } });
      return l;
    }
    function progress(o) {
      o = (typeof o === 'number' || o == null) ? { value: o } : o; ensureRoot();
      const circ = o.type === 'circular';
      const el = mk('div', circ ? 'gm-circular' : 'gm-linear', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': o.label || 'Progress' });
      let bar;
      if (circ) {
        const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 48 48');
        const tr = document.createElementNS(NS, 'circle'); [['cx', 24], ['cy', 24], ['r', 20], ['fill', 'none'], ['stroke-width', 4], ['class', 'gm-c-track']].forEach(a => tr.setAttribute(a[0], a[1]));
        bar = document.createElementNS(NS, 'circle'); [['cx', 24], ['cy', 24], ['r', 20], ['fill', 'none'], ['stroke-width', 4], ['stroke-linecap', 'round'], ['class', 'gm-c-bar'], ['stroke-dasharray', '125.66']].forEach(a => bar.setAttribute(a[0], a[1]));
        svg.appendChild(tr); svg.appendChild(bar); el.appendChild(svg);
      } else { bar = mk('div', 'gm-linear-bar'); el.appendChild(bar); }
      el.set = (v) => {
        const ind = v == null || isNaN(+v);
        el.classList.toggle('gm-indeterminate', ind);
        if (ind) { el.removeAttribute('aria-valuenow'); if (circ) bar.setAttribute('stroke-dashoffset', '90'); return el; }
        const p = clamp(+v > 1 ? +v / 100 : +v, 0, 1);
        el.setAttribute('aria-valuenow', String(Math.round(p * 100)));
        if (circ) bar.setAttribute('stroke-dashoffset', String(125.66 * (1 - p))); else bar.style.width = (p * 100) + '%';
        return el;
      };
      return el.set(o.value);
    }
    function textField(o) {
      o = o || {}; ensureRoot();
      const v = o.variant === 'outlined' ? 'outlined' : 'filled';
      const w = mk('div', 'gm-tf gm-tf--' + v), box = mk('div', 'gm-tf-box');
      const id = o.id || ('gm-tf-' + (++uid));
      const inp = o.multiline ? mk('textarea', '', { id: id, rows: o.rows || 3 }) : mk('input', '', { id: id, type: o.type || 'text' });
      inp.placeholder = ' '; if (o.value != null) inp.value = o.value; if (o.name) inp.name = o.name; if (o.required) inp.required = true;
      const ic = mkIcon(o.leadingIcon); if (ic) { const l = mk('span', 'gm-tf-lead'); l.appendChild(ic); box.appendChild(l); }
      box.appendChild(inp);
      const lab = mk('label', '', { for: id }); lab.textContent = o.label || ''; box.appendChild(lab);
      w.appendChild(box);
      const sup = mk('div', 'gm-tf-support', { id: id + '-sup' }); sup.textContent = o.supporting || ''; if (o.supporting || o.error) w.appendChild(sup);
      inp.setAttribute('aria-describedby', id + '-sup');
      w.setError = (msg) => { w.classList.toggle('gm-error', !!msg); inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg || o.supporting) { sup.textContent = msg || o.supporting || ''; if (!sup.parentNode) w.appendChild(sup); } else sup.remove(); return w; };
      if (o.error) w.setError(o.error);
      if (typeof o.onInput === 'function') inp.addEventListener('input', () => o.onInput(inp.value, inp));
      if (typeof o.onEnter === 'function' && !o.multiline) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') o.onEnter(inp.value, inp); });
      w.input = inp; Object.defineProperty(w, 'value', { get: () => inp.value, set: (x) => { inp.value = x; } });
      return w;
    }
    function topAppBar(o) {
      o = o || {}; ensureRoot();
      const v = ['center', 'medium', 'large'].indexOf(o.variant) >= 0 ? o.variant : 'small';
      const h = mk('header', 'gm-topbar gm-topbar--' + v);
      if (o.navIcon !== false && (o.navIcon || o.onNav)) h.appendChild(iconButton({ icon: o.navIcon || 'menu', label: o.navLabel || 'Navigation', onClick: o.onNav }));
      const t = mk('h2', 'gm-topbar-title'); t.textContent = o.title || ''; h.appendChild(t);
      (o.actions || []).forEach(a => h.appendChild(a.nodeType ? a : iconButton(a)));
      h.setTitle = (s) => { t.textContent = s; return h; };
      if (o.scrollTarget) {
        const st = resolveEl(o.scrollTarget);
        if (st) { const f = () => h.classList.toggle('gm-scrolled', st.scrollTop > 0); st.addEventListener('scroll', f, { passive: true }); f(); }
      }
      return h;
    }
    function nav(kind, o) {
      o = o || {}; ensureRoot();
      const el = mk('nav', kind === 'rail' ? 'gm-rail' : 'gm-navbar', { 'aria-label': o.label || 'Main' });
      if (kind === 'rail' && o.fab) { const f = fab(Object.assign({ extended: false }, o.fab)); f.classList.add('gm-rail-fab'); el.appendChild(f); }
      const btns = [];
      (o.items || []).forEach((it, i) => {
        const b = mk('button', 'gm-nav-item', { type: 'button', 'data-gm-id': it.id || String(i) });
        const ind = mk('span', 'gm-nav-ind gm-state gm-ripple'); ind.appendChild(mkIcon(it.icon || 'star')); b.appendChild(ind); ripple(ind);
        txt(b, it.label || '');
        b.addEventListener('click', () => { el.select(it.id || String(i)); if (typeof o.onSelect === 'function') o.onSelect(it.id || String(i), it); });
        btns.push(b); el.appendChild(b);
      });
      el.addEventListener('keydown', (e) => {
        const i = btns.indexOf(document.activeElement); if (i < 0) return;
        const nx = kind === 'rail' ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: 1, ArrowLeft: -1 };
        if (nx[e.key]) { e.preventDefault(); btns[(i + nx[e.key] + btns.length) % btns.length].focus(); }
      });
      el.select = (id) => { btns.forEach(b => { if (b.getAttribute('data-gm-id') === String(id)) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); return el; };
      el.select(o.selected != null ? o.selected : ((o.items || [])[0] || {}).id || '0');
      return el;
    }
    let openMenu = null;
    function menu(anchor, items, o) {
      o = o || {}; const a = resolveEl(anchor);
      if (openMenu) openMenu();
      const m = mk('div', 'gm-menu', { role: 'menu' });
      const btns = [];
      (items || []).forEach(it => {
        if (it === '-' || it.divider) { m.appendChild(mk('hr', 'gm-divider')); return; }
        const b = mk('button', 'gm-menu-item', { type: 'button', role: 'menuitem' });
        const ic = mkIcon(it.icon); if (ic) b.appendChild(ic);
        txt(b, it.label || ''); if (it.disabled) b.disabled = true;
        b.addEventListener('click', () => { close(); if (typeof it.onClick === 'function') it.onClick(it); if (typeof o.onSelect === 'function') o.onSelect(it); });
        ripple(b); btns.push(b); m.appendChild(b);
      });
      host().appendChild(m);
      const r = a && a.getBoundingClientRect ? a.getBoundingClientRect() : { left: 20, bottom: 20, top: 0 };
      const vw = window.innerWidth || 800, vh = window.innerHeight || 600;
      m.style.left = Math.max(8, Math.min(r.left, vw - 288)) + 'px';
      m.style.top = (r.bottom + 4 + 200 > vh && r.top > 220 ? Math.max(8, r.top - 4 - Math.min(m.offsetHeight || 200, vh * 0.6)) : r.bottom + 4) + 'px';
      const outside = (e) => { if (!m.contains(e.target) && e.target !== a && !(a && a.contains && a.contains(e.target))) close(); };
      const keys = (e) => {
        const i = btns.indexOf(document.activeElement);
        if (e.key === 'Escape') { e.preventDefault(); close(); try { a && a.focus(); } catch (_) {} }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = btns.length; if (n) btns[((i < 0 ? -1 : i) + (e.key === 'ArrowDown' ? 1 : -1) + n) % n].focus(); }
        else if (e.key === 'Tab') close();
      };
      function close() { if (!m.isConnected) return; m.remove(); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', keys, true); if (openMenu === close) openMenu = null; if (typeof o.onClose === 'function') o.onClose(); }
      setTimeout(() => { document.addEventListener('pointerdown', outside, true); }, 0);
      document.addEventListener('keydown', keys, true);
      if (a) a.setAttribute('aria-expanded', 'true');
      if (btns[0]) try { btns[0].focus(); } catch (_) {}
      openMenu = close; m.close = close;
      return m;
    }
    function dialog(o) {
      o = typeof o === 'string' ? { body: o } : (o || {});
      const prevFocus = document.activeElement;
      const scrim = mk('div', 'gm-scrim');
      const d = mk('div', 'gm-dialog', { role: o.alert ? 'alertdialog' : 'dialog', 'aria-modal': 'true' });
      const hid = 'gm-dlg-' + (++uid);
      if (o.icon) { const i = mk('div', 'gm-dialog-icon'); i.appendChild(mkIcon(o.icon)); d.appendChild(i); }
      if (o.headline) { const h = mk('h2', 'gm-dialog-headline', { id: hid }); h.textContent = o.headline; d.appendChild(h); d.setAttribute('aria-labelledby', hid); }
      const body = mk('div', 'gm-dialog-body'); put(body, o.body); d.appendChild(body);
      const acts = mk('div', 'gm-dialog-actions');
      const list = o.actions && o.actions.length ? o.actions : [{ label: 'OK', value: true }];
      let resolveP; const p = new Promise(r => { resolveP = r; });
      const close = (val) => { if (!scrim.isConnected) return; scrim.remove(); document.removeEventListener('keydown', keys, true); try { prevFocus && prevFocus.focus && prevFocus.focus(); } catch (_) {} resolveP(val); if (typeof o.onClose === 'function') o.onClose(val); };
      list.forEach(x => acts.appendChild(button({ label: x.label, variant: x.variant || 'text', icon: x.icon, onClick: () => close(x.value !== undefined ? x.value : x.label) })));
      d.appendChild(acts); scrim.appendChild(d);
      const keys = (e) => {
        if (e.key === 'Escape' && o.dismissible !== false) { e.preventDefault(); close(null); }
        if (e.key === 'Tab') { const f = Array.from(d.querySelectorAll('button,input,textarea,select,a[href],[tabindex]')).filter(x => !x.disabled); if (!f.length) return; const first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
      };
      scrim.addEventListener('click', (e) => { if (e.target === scrim && o.dismissible !== false) close(null); });
      document.addEventListener('keydown', keys, true);
      host().appendChild(scrim);
      try { const f = d.querySelector('input,textarea') || acts.lastChild; f && f.focus(); } catch (_) {}
      p.close = close; p.el = d;
      return p;
    }
    const SNACKQ = []; let snackBusy = false, snackHost = null;
    function snackbar(text, o) {
      o = o || {};
      return new Promise(res => { SNACKQ.push({ text: String(text == null ? '' : text), o: o, res: res }); nextSnack(); });
    }
    function nextSnack() {
      if (snackBusy || !SNACKQ.length) return;
      snackBusy = true; const job = SNACKQ.shift(), o = job.o;
      if (!snackHost || !snackHost.isConnected) { snackHost = mk('div', 'gm-snack-host', { 'aria-live': 'polite' }); host().appendChild(snackHost); }
      const s = mk('div', 'gm-snackbar', { role: 'status' });
      const t = mk('div', 'gm-snackbar-text'); t.textContent = job.text; s.appendChild(t);
      let result = 'timeout', timer;
      const done = () => { clearTimeout(timer); s.classList.add('gm-out'); setTimeout(() => { try { s.remove(); } catch (_) {} snackBusy = false; job.res(result); nextSnack(); }, reduced() ? 0 : 200); };
      if (o.action) s.appendChild(button({ label: o.action, variant: 'text', onClick: () => { result = 'action'; if (typeof o.onAction === 'function') o.onAction(); done(); } }));
      if (o.close) s.appendChild(iconButton({ icon: 'close', label: 'Dismiss', onClick: () => { result = 'dismissed'; done(); } }));
      snackHost.appendChild(s);
      say(job.text);
      timer = setTimeout(done, Math.max(1500, +o.duration || (o.action ? 6000 : 4000)));
    }

    /* ---------- data-attribute upgrade ---------- */
    const attr = (el, k, d) => { const v = el.getAttribute('data-gm-' + k); return v == null ? d : v; };
    function upgradeOne(el) {
      if (el.getAttribute('data-gm-ready')) return;
      const kind = el.getAttribute('data-gm');
      el.setAttribute('data-gm-ready', '1');
      try {
        switch (kind) {
          case 'button': button({ el: el, variant: attr(el, 'variant', 'filled') }); break;
          case 'fab': fab({ el: el, size: attr(el, 'size'), variant: attr(el, 'variant') }); el.classList.toggle('gm-fab--extended', !!el.textContent.trim()); break;
          case 'icon-button': el.classList.add('gm-icon-btn'); ripple(el); break;
          case 'ripple': ripple(el); break;
          case 'card': card({ el: el, variant: attr(el, 'variant') }); if (el.hasAttribute('data-gm-clickable')) { el.tabIndex = 0; ripple(el); } break;
          case 'chip': {
            const c = chip({ label: el.textContent.trim(), type: attr(el, 'type', 'assist'), selected: el.hasAttribute('data-gm-selected'), icon: attr(el, 'icon') });
            Array.from(el.attributes).forEach(a => { if (/^(id|title|onclick|name|value)$/.test(a.name) || /^data-(?!gm)/.test(a.name)) c.setAttribute(a.name, a.value); });
            c.setAttribute('data-gm', 'chip'); c.setAttribute('data-gm-ready', '1'); el.replaceWith(c); break;
          }
          case 'switch': {
            const s = switchEl({ label: attr(el, 'label', el.textContent.trim()), checked: el.hasAttribute('data-gm-checked'), name: el.getAttribute('name') });
            if (el.id) s.input.id = el.id; s.setAttribute('data-gm', 'switch'); s.setAttribute('data-gm-ready', '1'); el.replaceWith(s); break;
          }
          case 'progress': {
            const v = attr(el, 'value'); const p = progress({ type: attr(el, 'type', 'linear'), value: v == null ? null : +v });
            if (el.id) p.id = el.id; p.setAttribute('data-gm', 'progress'); p.setAttribute('data-gm-ready', '1'); el.replaceWith(p); break;
          }
          case 'textfield': case 'text-field': {
            const t = textField({ label: attr(el, 'label', ''), variant: attr(el, 'variant'), type: attr(el, 'type'), value: attr(el, 'value'), supporting: attr(el, 'supporting'), multiline: el.hasAttribute('data-gm-multiline'), leadingIcon: attr(el, 'icon'), name: el.getAttribute('name') });
            if (el.id) t.input.id = el.id, t.querySelector('label').setAttribute('for', el.id);
            t.setAttribute('data-gm', 'textfield'); t.setAttribute('data-gm-ready', '1'); el.replaceWith(t); break;
          }
          case 'topbar': case 'top-app-bar': { el.classList.add('gm-topbar', 'gm-topbar--' + attr(el, 'variant', 'small')); const h = el.querySelector('h1,h2,h3,[data-gm-title]'); if (h) h.classList.add('gm-topbar-title'); el.querySelectorAll('button').forEach(b => { b.classList.add('gm-icon-btn'); ripple(b); }); break; }
          case 'rail': case 'navbar': {
            const items = Array.from(el.querySelectorAll('[data-gm-item]')).map(x => ({ id: x.getAttribute('data-gm-item'), label: x.textContent.trim(), icon: x.getAttribute('data-gm-icon') }));
            const n = nav(kind === 'rail' ? 'rail' : 'bar', { items: items, selected: attr(el, 'selected'), onSelect: (id) => { try { el.dispatchEvent(new CustomEvent('gm-select', { bubbles: true, detail: { id: id } })); n.dispatchEvent(new CustomEvent('gm-select', { bubbles: true, detail: { id: id } })); } catch (_) {} } });
            if (el.id) n.id = el.id; n.setAttribute('data-gm', kind); n.setAttribute('data-gm-ready', '1'); el.replaceWith(n); break;
          }
          case 'dialog': el.hidden = true; break;
          case 'menu': el.hidden = true; break;
          case 'theme': apply(el, { theme: attr(el, 'theme') || (attr(el, 'seed') ? null : 'ffx'), seed: attr(el, 'seed'), mode: attr(el, 'mode') }); break;
        }
      } catch (e) { try { console.warn('Gundam.Material upgrade', kind, e); } catch (_) {} }
    }
    // triggers: data-gm-open="#dialogId" | data-gm-snackbar="text" | data-gm-menu="#menuId"
    let delegated = false;
    function delegate() {
      if (delegated) return; delegated = true;
      document.addEventListener('click', (e) => {
        const t = e.target && e.target.closest ? e.target.closest('[data-gm-open],[data-gm-snackbar],[data-gm-menu]') : null; if (!t) return;
        if (t.hasAttribute('data-gm-open')) {
          const src = resolveEl(t.getAttribute('data-gm-open')); if (!src) return;
          const acts = (src.getAttribute('data-gm-actions') || 'OK').split('|').map(s => ({ label: s.trim(), value: s.trim() }));
          const clone = src.cloneNode(true); clone.hidden = false; clone.removeAttribute('id'); clone.removeAttribute('data-gm');
          dialog({ headline: src.getAttribute('data-gm-headline') || src.getAttribute('title') || '', body: clone, actions: acts, icon: src.getAttribute('data-gm-icon') }).then(v => { try { src.dispatchEvent(new CustomEvent('gm-close', { detail: { value: v } })); } catch (_) {} });
        }
        if (t.hasAttribute('data-gm-snackbar')) snackbar(t.getAttribute('data-gm-snackbar'), { action: t.getAttribute('data-gm-action') || null });
        if (t.hasAttribute('data-gm-menu')) {
          const src = resolveEl(t.getAttribute('data-gm-menu')); if (!src) return;
          const items = Array.from(src.children).map(li => li.tagName === 'HR' ? '-' : { label: li.textContent.trim(), icon: li.getAttribute('data-gm-icon'), onClick: () => { try { src.dispatchEvent(new CustomEvent('gm-select', { detail: { value: li.getAttribute('data-value') || li.textContent.trim() } })); } catch (_) {} if (li.getAttribute('onclick') || li.onclick) li.click(); } });
          menu(t, items);
        }
      });
    }
    function upgrade(root) {
      inject(); delegate();
      const r = resolveEl(root) || document.documentElement;
      const list = [];
      if (r.getAttribute && r.getAttribute('data-gm') && !r.getAttribute('data-gm-ready') && r.getAttribute('data-gm') !== 'theme') list.push(r);
      r.querySelectorAll('[data-gm]:not([data-gm-ready])').forEach(e => list.push(e));
      list.forEach(upgradeOne);
      return list.length;
    }
    const OBS = new WeakMap();
    function observe(root) {
      const r = resolveEl(root); if (!r || OBS.get(r) || typeof MutationObserver === 'undefined') return false;
      let q = false;
      const mo = new MutationObserver(() => { if (q) return; q = true; Promise.resolve().then(() => { q = false; upgrade(r); }); });
      mo.observe(r, { childList: true, subtree: true }); OBS.set(r, mo); return true;
    }
    let fontP = null;
    function loadFont() {
      if (fontP) return fontP;
      fontP = new Promise((res) => {
        try {
          const l = document.createElement('link'); l.rel = 'stylesheet'; l.crossOrigin = 'anonymous';
          l.href = 'https://cdn.jsdelivr.net/npm/@fontsource-variable/roboto-flex@5/index.css';
          l.onload = () => res(true); l.onerror = () => { fontP = null; res(false); };
          document.head.appendChild(l);
        } catch (_) { fontP = null; res(false); }
      });
      return fontP;
    }

    return {
      version: '1.0.0',
      inject: inject, css: buildCss,
      apply: apply, remove: remove, theme: theme, untheme: untheme, savedThemes: saved,
      scheme: scheme, palettes: palettes,
      tones: (seed) => { const p = palettes(seed); return Object.keys(p).reduce((o, k) => { o[k] = p[k].tones(); return o; }, {}); },
      tokens: (opts) => Object.assign(staticTokens(), compute(opts || { theme: 'ffx' }).vars),
      ffx: FFX, named: Object.keys(NAMED),
      color: { hexToRgb: hexToRgb, rgbToHex: rgbToHex, toLch: lchOf, fromLch: (l, c, h) => toneColor(h, c, l),
        contrast: (a, b) => { const L = (hex) => { const r = hexToRgb(hex) || [0, 0, 0]; return 0.2126 * lin(r[0]) + 0.7152 * lin(r[1]) + 0.0722 * lin(r[2]); }; const x = L(a), y = L(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); } },
      ripple: ripple, unripple: unripple, icon: icon, icons: Object.keys(IC),
      button: button, iconButton: iconButton, fab: fab, card: card, chip: chip, switch: switchEl, progress: progress, textField: textField,
      topAppBar: topAppBar, navRail: (o) => nav('rail', o), navBar: (o) => nav('bar', o), menu: menu, dialog: dialog, snackbar: snackbar,
      alert: (text, headline) => dialog({ headline: headline || '', body: esc(text), actions: [{ label: 'OK', value: true, variant: 'text' }] }),
      confirm: (text, headline) => dialog({ headline: headline || 'Are you sure?', body: esc(text), actions: [{ label: 'Cancel', value: false }, { label: 'OK', value: true }] }),
      upgrade: upgrade, observe: observe, loadFont: loadFont,
      setReducedMotion: (v) => { userReduced = v == null ? null : !!v; document.querySelectorAll('.gm-root').forEach(r => r.classList.toggle('gm-reduced-motion', userReduced === true)); return reduced(); },
      get reducedMotion() { return reduced(); },
      tokenNames: () => Object.keys(Object.assign(staticTokens(), colorTokens(scheme('#3a5bd0', 'light'))))
    };
  })();

  /* shared VM for other modules (distros.js calls GUNDAM.vm.boot({ container, onOutput })):
     returns the running v86 machine so a terminal can attach to its serial port, or null when
     no machine is running (the caller then boots its own). */
  VMAPI.boot = async function (o) {
    if (!VM.emu || VM.state === 'off') return null;
    if (o && typeof o.onOutput === 'function') { try { VM.emu.add_listener('serial0-output-byte', (b) => o.onOutput(String.fromCharCode(b))); } catch (_) {} }
    return VM.emu;
  };

  /* =================================================================
     PART 6: NAVIS (personalities) + MEDIA DECK + MOARZILLA HOOKS
     ================================================================= */
  const NAVI_P = {
    tomcat: { name: 'Tomcat.EXE', style: 'a calm, precise network guardian who speaks in short, confident sentences', hello: 'Tomcat.EXE online. Routes are clean and the firewall is holding.',
      lines: { battle: 'Charge the buster and wait for the flash. Counter hits fill Full Synchro.', sql: 'The session database holds 13,000 rows. I keep watch on the cap.', vm: 'KimbaLion VirtualBox is ready when you are. Pick a machine and press Start.', help: 'Ask me about battles, the database, the VM, or security.' } },
    kimbacat: { name: 'KimbaCat.EXE', style: 'a playful, curious server cat who loves APIs and puns', hello: 'Mrrow! KimbaCat.EXE here. Every route is a ball of yarn.',
      lines: { battle: 'Pounce first, ask questions later. Stack your chips by code!', sql: 'SELECT * FROM fish WHERE tasty = 1. Purrfect.', vm: 'A whole computer inside a box? My favourite kind of box.', help: 'Try GET /openapi.json in the API Explorer. It lists every route.' } },
    zero: { name: 'Zero.EXE', style: 'a stoic, mysterious swordsman Navi who answers with quiet resolve; the keyword ONE wakes his full power', hello: 'Zero.EXE. Say the word ONE when you need me at full strength.',
      lines: { battle: 'One cut. One opening. Do not waste either.', sql: 'Order your data as you order your blade: cleanly.', vm: 'Another world inside the machine. I will guard its gate.', help: 'Speak plainly. I will answer.', one: 'ONE received. Full power. Z-Saber ready.' } }
  };
  const NAVIS = {
    personalities: NAVI_P,
    list: () => Object.keys(NAVI_P).map(k => ({ id: k, name: NAVI_P[k].name })),
    game: () => window.NAVI || null,
    state: () => { try { return window.NAVI ? { data: window.NAVI.data(), battle: window.NAVI.state() } : null; } catch (_) { return null; } },
    async talk(id, msg, history) {
      const p = NAVI_P[id] || NAVI_P.tomcat; const m = String(msg || '').trim();
      const canned = () => {
        if (!m) return p.hello;
        if (/\bONE\b/.test(m) && p.lines.one) return p.lines.one;
        if (/battle|virus|chip|fight|buster/i.test(m)) return p.lines.battle;
        if (/sql|data|row|table|tuple/i.test(m)) return p.lines.sql;
        if (/vm|virtual|box|linux|emulat/i.test(m)) return p.lines.vm;
        return p.lines.help;
      };
      if (m && AIAPI.ready()) {
        const r = await AIAPI.chat('You are ' + p.name + ', ' + p.style + ', a NetNavi in the Nexus desktop. Stay in character. Answer in one to three sentences.', history || [], m, { waitMs: 0 });
        if (r) return r;
      }
      return canned();
    }
  };
  const MEDIADECK = {
    el: () => g$('ndk-deck') || g$('ndk-c'),
    material(on, name) { if (on === false) return MAT.untheme('mediadeck'); return MAT.theme(name || 'ffx', 'mediadeck'); }
  };
  const MZ_ABOUT = { 'about:gundam': 'overview', 'about:sql': 'sql', 'about:kimbalion': 'vm', 'about:material': 'material', 'about:navis': 'navis', 'about:gundam-ai': 'ai', 'about:gundam-security': 'sec', 'about:openapi': 'server' };
  const MOARZILLA = {
    pages: Object.keys(MZ_ABOUT),
    material(on, name) { if (on === false) return MAT.untheme('moarzilla'); return MAT.theme(name || 'ffx', 'moarzilla'); },
    hooked: false,
    hook() {
      if (MOARZILLA.hooked || typeof window.mzfGo !== 'function') return MOARZILLA.hooked;
      MOARZILLA.hooked = true;
      // about:gundam & friends render the Gundam Center inside the current tab's view
      const scan = () => {
        const v = g$('mzf-view'); if (!v) return;
        if (!v.__gmObs && typeof MutationObserver !== 'undefined') {
          v.__gmObs = new MutationObserver(() => scan()); v.__gmObs.observe(v, { childList: true });
        }
        const h = v.querySelector(':scope > .pg > h2'); if (!h) return;
        const addr = String(h.textContent || '').replace(/\s+is not a known page$/, '').trim().toLowerCase();
        if (!MZ_ABOUT[addr]) return;
        const box = document.createElement('div'); box.style.padding = '8px';
        v.innerHTML = ''; v.appendChild(box);
        CENTER.mount(box, MZ_ABOUT[addr], { compact: true });
      };
      const prevGo = window.mzfGo;
      window.mzfGo = function () { const r = prevGo.apply(this, arguments); setTimeout(scan, 0); setTimeout(scan, 60); return r; };
      // assistant: add an on-device answer when the Gundam chat model is loaded
      const prevAsk = window.mzfAsk;
      if (typeof prevAsk === 'function') window.mzfAsk = async function (q) {
        const qq = String(q || ((g$('mzf-ask') || {}).value) || '').trim();
        const r = await prevAsk.apply(this, arguments);
        try {
          if (qq && AIAPI.ready()) {
            const a = await AIAPI.chat('You are the Moarzilla Firafox assistant. Answer briefly and truthfully.', [], qq, { waitMs: 0 });
            const t = g$('mz-copilot-text'); if (a && t) { const d = document.createElement('div'); d.style.marginTop = '8px'; d.innerHTML = '<b>On-device Gundam AI:</b> ' + esc(a); t.appendChild(d); }
          }
        } catch (_) {}
        return r;
      };
      const prevCmd = window.mzCopilotCmd;
      if (typeof prevCmd === 'function') window.mzCopilotCmd = async function (cmd) {
        if (/^gundam/i.test(String(cmd || ''))) { window.mzfGo('about:gundam', true); return; }
        return prevCmd.apply(this, arguments);
      };
      try { const s = MAT.savedThemes(); if (s.moarzilla && g$('mzf')) MAT.theme(s.moarzilla.name, 'moarzilla', s.moarzilla.mode ? { mode: s.moarzilla.mode } : null); } catch (_) {}
      return true;
    }
  };

  /* =================================================================
     PART 7: GUNDAM CENTER (one window, built with Gundam.Material)
     ================================================================= */
  const TABS = [
    ['overview', 'Overview', 'home'], ['ai', 'AI', 'memory'], ['workers', 'Workers', 'bolt'], ['sql', 'SQL', 'storage'],
    ['vm', 'KimbaLion', 'terminal'], ['server', 'API', 'api'], ['sec', 'Security', 'shield'], ['navis', 'Navis', 'star'], ['material', 'Material', 'palette']
  ];
  const CENTER = { tab: LS.get('gundam_center_tab', 'overview'), offs: [] };
  const M = MAT;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const outBox = () => { const p = el('pre', 'gm-card gm-card--filled'); p.style.cssText = 'margin:0;max-height:260px;overflow:auto;white-space:pre-wrap;font:12px/1.4 ui-monospace,monospace'; p.textContent = 'Ready.'; return p; };
  const show = (pre, v) => { pre.textContent = pretty(v); };
  const runTo = (pre, f) => async () => { pre.textContent = 'Working...'; try { show(pre, await f()); } catch (e) { pre.textContent = 'Error: ' + errMsg(e); } };
  const row = (...kids) => { const r = el('div', 'gm-row'); kids.forEach(k => k && r.appendChild(k)); return r; };
  const B = (label, onClick, variant, icon) => M.button({ label: label, onClick: onClick, variant: variant || 'tonal', icon: icon });
  const TF = (label, value, o) => M.textField(Object.assign({ label: label, value: value, variant: 'outlined' }, o || {}));
  const section = (title, sub, kids) => { const c = M.card({ variant: 'outlined', title: title, subtitle: sub }); const s = el('div', 'gm-stack'); kids.forEach(k => k && s.appendChild(k)); c.appendChild(s); return c; };
  const PANES = {
    overview(box) {
      const pre = outBox();
      const refresh = () => show(pre, { ai: AIAPI.status(), workers: WORKERS.stats(), sql: SQL.usage(), vm: { selected: VMAPI.selected, state: VMAPI.state }, emulator: EMU.state, server: SERVER.state, material: { reducedMotion: M.reducedMotion, saved: M.savedThemes() } });
      refresh();
      const prog = M.progress({ value: SQL.usage().pct / 100, label: 'Session rows used' });
      box.appendChild(section('Gundam.js ' + VERSION, 'AI, Workers, SQL, KimbaLion VirtualBox, the KimbaLion server, the Security Lab and Material Design in one library.', [
        row(B('Refresh', refresh, 'filled', 'search'), B('Benchmark workers', runTo(pre, () => WORKERS.bench()), 'tonal', 'bolt'), B('Load sample SQL', runTo(pre, () => SQL.sample()), 'outlined', 'storage')),
        el('div', 'gm-type-label-medium', 'Session rows used (cap 13,000)'), prog, pre
      ]));
      return SQL.onChange(() => prog.set(SQL.usage().pct / 100));
    },
    ai(box) {
      const pre = outBox(), t = TF('Text', 'Nexus Logistics delivered every package on time this week.', { multiline: true, rows: 3 });
      const prog = M.progress({ value: null }); prog.style.display = 'none';
      const off = AIAPI.onChange(() => { const busy = Object.keys(AIAPI.status()).some(k => /loading/.test(AIAPI.status()[k])); prog.style.display = busy ? '' : 'none'; if (busy) pre.textContent = AIAPI.progress() || 'Loading model...'; });
      box.appendChild(section('On-device AI (Transformers.js)', 'Models download from the CDN on first use and run in a Worker. Nothing leaves your browser.', [t, prog,
        row(B('Sentiment', runTo(pre, () => AIAPI.sentiment(t.value)), 'filled'), B('Summarize', runTo(pre, () => AIAPI.summarize(t.value))), B('Embed', runTo(pre, async () => { const v = await AIAPI.embed(t.value); return { dims: v[0].length, head: v[0].slice(0, 8) }; })), B('Chat', runTo(pre, async () => (await AIAPI.chat(null, [], t.value, { wait: true })) || 'The chat model is not available right now.'), 'outlined'), B('Status', () => show(pre, AIAPI.status()), 'text')),
        pre]));
      return off;
    },
    workers(box) {
      const pre = outBox();
      const chips = row(); Object.keys(PLANS).forEach(k => chips.appendChild(M.chip({ type: 'filter', label: PLANS[k].label, selected: WORKERS.plan === k, toggle: false, onClick: () => { pre.textContent = WORKERS.setPlan(k); chips.querySelectorAll('.gm-chip').forEach((c, i) => c.select(Object.keys(PLANS)[i] === k)); } })));
      let t = setInterval(() => { if (WORKERS.plan === 'over') show(pre, { meter: WORKERS.meter(), stats: WORKERS.stats() }); }, 1000);
      box.appendChild(section('Worker pool', 'Power plan: Balanced (2), High Performance (one per core), Over Budget (2x cores, with a live meter).', [chips, row(B('Benchmark', runTo(pre, () => WORKERS.bench()), 'filled', 'bolt'), B('Stats', () => show(pre, WORKERS.stats())), B('Shut down', () => { pre.textContent = WORKERS.shutdown(); }, 'outlined')), pre]));
      return () => clearInterval(t);
    },
    sql(box) {
      const pre = outBox(), q = TF('SQL', "SELECT name FROM sqlite_master WHERE type = 'table';", { multiline: true, rows: 4 });
      const prog = M.progress({ value: SQL.usage().pct / 100 }), lab = el('div', 'gm-type-label-medium');
      const upd = () => { const u = SQL.usage(); prog.set(u.pct / 100); lab.textContent = u.total.toLocaleString() + ' / 13,000 rows' + (u.savedAt ? ' - autosaved ' + new Date(u.savedAt).toLocaleTimeString() : ''); };
      const file = el('input'); file.type = 'file'; file.accept = '.sqlite,.db,.sqlite3'; file.style.display = 'none';
      file.onchange = async () => { pre.textContent = await SQL.load(file.files[0]); upd(); };
      const table = (r) => { if (r.error) return 'Error: ' + r.error; const last = r.results && r.results[r.results.length - 1]; let s = (r.changes ? r.changes + ' row(s) changed. ' : '') + 'Total ' + r.total + ' / 13,000 rows. ' + r.ms + ' ms'; if (last) s += '\n\n' + last.columns.join(' | ') + '\n' + last.values.slice(0, 200).map(v => v.join(' | ')).join('\n'); if (r.warning) s += '\n\n' + r.warning; return s; };
      upd();
      box.appendChild(section('Session database (sql.js)', 'SQLite in your browser, capped at 13,000 rows (tuples) per session. Autosaves to this browser; save a .sqlite file any time.', [q,
        row(B('Run', async () => { pre.textContent = 'Running...'; pre.textContent = table(await SQL.exec(q.value)); upd(); }, 'filled', 'play'), B('Sample data', async () => { pre.textContent = table(await SQL.sample()); upd(); }), B('Save .sqlite', () => { pre.textContent = SQL.save(); }, 'outlined'), B('Open file', () => file.click(), 'outlined'), B('Restore autosave', async () => { pre.textContent = await SQL.restore(); upd(); }, 'text'), B('New empty', async () => { if (await M.confirm('Start a new empty session database? Unsaved rows are lost.')) { pre.textContent = await SQL.reset(); upd(); } }, 'text')),
        lab, prog, file, pre]));
      return SQL.onChange(upd);
    },
    vm(box) {
      const msg = el('div', 'gm-type-body-medium'), screen = el('div'); screen.style.cssText = 'background:#000;min-height:240px;border-radius:12px;overflow:hidden;white-space:pre;font:14px monospace;line-height:14px;color:#fff';
      screen.innerHTML = '<div style="white-space:pre;font:14px monospace;line-height:14px"></div><canvas style="display:none"></canvas>';
      const chips = row(); VMS.forEach(v => chips.appendChild(M.chip({ type: 'filter', label: v.name, selected: VMAPI.selected === v.id, toggle: false, onClick: () => { VMAPI.select(v.id); chips.querySelectorAll('.gm-chip').forEach((c, i) => c.select(VMS[i].id === v.id)); } })));
      const f = el('input'); f.type = 'file'; f.accept = '.iso,.img,.ima,.dsk'; f.onchange = () => VMAPI.setFile(f.files[0]);
      const rom = el('input'); rom.type = 'file';
      const ejs = el('div'); ejs.id = 'gd-ejs-box'; ejs.style.cssText = 'min-height:0;background:#000;border-radius:12px';
      const off = VMAPI.onChange(() => { msg.textContent = VMAPI.message(); });
      box.appendChild(section('KimbaLion VirtualBox', 'Real x86 machines in v86. Disk images download on Start; or use your own ISO/IMG.', [chips, f,
        row(B('Start', async () => { msg.textContent = await VMAPI.start(screen); }, 'filled', 'play'), B('Pause / resume', () => { msg.textContent = VMAPI.pause(); }), B('Ctrl+Alt+Del', () => { msg.textContent = VMAPI.cad(); }, 'outlined'), B('Save state', async () => { msg.textContent = await VMAPI.saveState(); }, 'text'), B('Power off', () => { msg.textContent = VMAPI.stop(); }, 'text')),
        msg, screen]));
      box.appendChild(section('EmulatorJS', 'Play game files you own. No games are included; cores download on first use.', [rom,
        row(B('Play', () => { ejs.style.minHeight = '320px'; msg.textContent = EMU.start('gd-ejs-box', rom.files[0]); M.snackbar(msg.textContent); }, 'filled', 'play'), B('Stop', () => { EMU.stop('gd-ejs-box'); ejs.style.minHeight = '0'; }, 'outlined')), ejs]));
      return off;
    },
    server(box) {
      const pre = outBox(), log = outBox(), method = TF('Method', 'GET'), url = TF('Path', '/kimbalion/api/health'), body = TF('JSON body', '', { multiline: true, rows: 3 });
      const routes = row(); LION_ROUTES.concat([{ m: 'get', p: '/openapi.json' }]).forEach(r => routes.appendChild(M.chip({ label: r.m.toUpperCase() + ' ' + r.p, onClick: () => { method.value = r.m.toUpperCase(); url.value = r.p + (r.q ? '?' + r.q.map(x => x[0] + '=' + encodeURIComponent(x[1])).join('&') : ''); body.value = r.body ? JSON.stringify(r.body, null, 2) : ''; } })));
      const off = SERVER.onChange(() => { log.textContent = SERVER.log().slice(-40).join('\n') || 'No requests yet.'; });
      log.textContent = SERVER.log().join('\n') || 'No requests yet.';
      box.appendChild(section('KimbaLion server', 'Python 3 handlers (Pyodide) in a Worker, plus KimbaCat routes and GET /openapi.json. fetch() to these paths works from any module.', [routes, row(method, url), body,
        row(B('Send', runTo(pre, async () => { const r = await SERVER.request(method.value, url.value, body.value); return { status: r.status, ms: r.ms, data: r.data }; }), 'filled', 'play'), B('Start server', runTo(pre, async () => (await SERVER.start()) ? 'KimbaLion is running.' : 'Start failed; see the log.')), B('Stop', () => { pre.textContent = SERVER.stop(); }, 'outlined'), B('Download openapi.json', () => { download('openapi.json', JSON.stringify(SERVER.spec(), null, 2), 'application/json'); }, 'text')),
        pre, el('div', 'gm-type-label-medium', 'Server log'), log]));
      return off;
    },
    sec(box) {
      const pre = outBox(), inp = TF('Input', 'Hello Nexus', { multiline: true, rows: 3 }), q = TF('Domain, IP, URL, CVE or token', 'example.com');
      const ops = []; const opRow = row(); Object.keys(OPS).forEach(k => opRow.appendChild(M.chip({ type: 'filter', label: OPS[k].n, onClick: (e, on) => { const i = ops.indexOf(k); if (on && i < 0) ops.push(k); if (!on && i >= 0) ops.splice(i, 1); } })));
      box.appendChild(section('Recipe and hashing', 'Pick steps in order, then Bake. Everything runs locally.', [inp, opRow,
        row(B('Bake', () => show(pre, SEC.recipe(inp.value, ops)), 'filled'), B('All hashes', runTo(pre, () => SEC.hashAll(inp.value))), B('Password strength', () => show(pre, SEC.password(inp.value)), 'outlined'), B('Breach check', runTo(pre, () => SEC.breach(inp.value)), 'text'), B('Decode JWT', () => show(pre, SEC.jwt(inp.value)), 'text'))]));
      box.appendChild(section('Lookups', 'Keyless public sources: DNS-over-HTTPS, RDAP, Certificate Transparency, CVE.', [q,
        row(B('DNS A', runTo(pre, () => SEC.dns(q.value, 'A'))), B('DNS MX', runTo(pre, () => SEC.dns(q.value, 'MX'))), B('RDAP', runTo(pre, () => SEC.rdap(q.value))), B('Certificates', runTo(pre, () => SEC.certs(q.value)), 'outlined'), B('Security headers', runTo(pre, () => SEC.headers(q.value)), 'outlined'), B('CVE', runTo(pre, () => SEC.cve(q.value)), 'text')), pre]));
    },
    navis(box) {
      const log = el('div', 'gm-stack'), hist = [];
      let cur = 'tomcat';
      const add = (who, t) => { const c = M.card({ variant: who === 'you' ? 'filled' : 'elevated', subtitle: who === 'you' ? 'You' : NAVI_P[cur].name }); c.appendChild(document.createTextNode(t)); log.appendChild(c); c.scrollIntoView && c.scrollIntoView({ block: 'nearest' }); };
      const bar = M.navBar({ items: Object.keys(NAVI_P).map(k => ({ id: k, label: NAVI_P[k].name, icon: k === 'zero' ? 'bolt' : k === 'kimbacat' ? 'favorite' : 'shield' })), selected: cur, onSelect: (id) => { cur = id; hist.length = 0; log.innerHTML = ''; add(id, NAVI_P[id].hello); } });
      const t = TF('Message', '', { onEnter: () => send() });
      async function send() { const m = t.value.trim(); if (!m) return; t.value = ''; add('you', m); const r = await NAVIS.talk(cur, m, hist); hist.push([m, r]); add(cur, r); }
      add(cur, NAVI_P[cur].hello);
      box.appendChild(section('Navis', AIAPI.ready() ? 'Answers come from the on-device chat model.' : 'Scripted answers. Load the chat model in the AI tab for free-form replies.', [bar, log, row(t, B('Send', send, 'filled')), window.NAVI ? B('Open the PET battle terminal', () => { try { openApp('pet'); } catch (_) {} }, 'outlined') : null]));
    },
    material(box) {
      const seed = TF('Seed color', LS.get('gundam_mat_seed', '#3a5bd0')), prev = el('div', 'gm-stack');
      const target = el('div'); target.style.cssText = 'padding:16px;border-radius:16px';
      let mode = 'dark';
      const sw = M.switch({ label: 'Dark mode', checked: true, onChange: (on) => { mode = on ? 'dark' : 'light'; paint(); } });
      const swatches = el('div', 'gm-row');
      function paint(name) {
        const r = name ? M.apply(target, { theme: name, mode: mode, surface: true }) : M.apply(target, { seed: seed.value, mode: mode, surface: true });
        if (!r) return; LS.set('gundam_mat_seed', r.seed);
        swatches.innerHTML = ['primary', 'on-primary', 'primary-container', 'secondary-container', 'tertiary', 'tertiary-container', 'surface', 'surface-container', 'surface-container-highest', 'outline', 'error'].map(k => '<span title="' + k + ' ' + r.scheme[k] + '" style="display:inline-block;width:28px;height:28px;border-radius:8px;border:1px solid rgba(128,128,128,.5);background:' + r.scheme[k] + '"></span>').join('');
      }
      const demo = el('div', 'gm-stack');
      demo.appendChild(M.topAppBar({ title: 'Nexus Logistics', navIcon: 'menu', onNav: (e) => M.menu(e.currentTarget, [{ label: 'Track shipment', icon: 'search' }, { label: 'Settings', icon: 'settings' }, '-', { label: 'About', icon: 'info', onClick: () => M.alert('Gundam.Material ' + M.version + ': Material Design 3 for the Nexus desktop.', 'About') }]), actions: [{ icon: 'search', label: 'Search', onClick: () => M.snackbar('Search is ready', { action: 'Undo' }) }, { icon: 'more', label: 'More' }] }));
      demo.appendChild(row(B('Filled', () => M.snackbar('Filled button'), 'filled', 'add'), B('Tonal', null, 'tonal'), B('Outlined', null, 'outlined'), B('Text', null, 'text'), M.fab({ icon: 'add', size: 'small', onClick: () => M.dialog({ headline: 'Dispatch Gundam?', icon: 'bolt', body: 'Launch the next delivery run now?', actions: [{ label: 'Cancel', value: false }, { label: 'Launch', value: true }] }).then(v => M.snackbar(v ? 'Launched' : 'Cancelled')) }), M.fab({ icon: 'bolt', label: 'Extended', variant: 'tertiary' })));
      demo.appendChild(row(M.chip({ label: 'Assist', icon: 'star' }), M.chip({ type: 'filter', label: 'Filter', selected: true }), M.chip({ type: 'input', label: 'Input' }), M.chip({ type: 'suggestion', label: 'Suggestion' })));
      demo.appendChild(row(M.card({ variant: 'elevated', title: 'Elevated', subtitle: 'Level 1', body: 'Card body' }), M.card({ variant: 'filled', title: 'Filled', body: 'Card body' }), M.card({ variant: 'outlined', title: 'Outlined', body: 'Card body' })));
      demo.appendChild(row(M.textField({ label: 'Filled field', variant: 'filled' }), M.textField({ label: 'Outlined field', variant: 'outlined', supporting: 'Supporting text' }), M.switch({ label: 'Switch', checked: true })));
      demo.appendChild(row(M.progress({ value: 0.6 }), M.progress({ value: null }), M.progress({ type: 'circular', value: 0.7 }), M.progress({ type: 'circular', value: null })));
      demo.appendChild(M.navBar({ items: [{ id: 'home', label: 'Home', icon: 'home' }, { id: 'ship', label: 'Shipments', icon: 'storage' }, { id: 'set', label: 'Settings', icon: 'settings' }] }));
      target.appendChild(demo);
      paint('ffx');
      prev.appendChild(row(seed, B('Generate', () => paint(), 'filled', 'palette'), B('FFX', () => paint('ffx')), B('Baseline', () => paint('baseline'), 'outlined'), sw));
      prev.appendChild(swatches); prev.appendChild(target);
      prev.appendChild(row(B('Use FFX in Moarzilla', () => { const r = MOARZILLA.material(true, 'ffx'); M.snackbar(r && r.error ? r.error : 'Moarzilla now uses Material tokens'); }, 'outlined'), B('Use FFX in Media Deck', () => { const r = MEDIADECK.material(true, 'ffx'); M.snackbar(r && r.error ? r.error : 'Media Deck now uses Material tokens'); }, 'outlined'), B('Turn off', () => { MOARZILLA.material(false); MEDIADECK.material(false); M.snackbar('Material opt-in removed'); }, 'text')));
      box.appendChild(section('Gundam.Material', 'Material Design 3 tokens and components, scoped under .gm- classes.', [prev]));
    }
  };
  CENTER.mount = function (container, tab, o) {
    const root = typeof container === 'string' ? g$(container) : container;
    if (!root) return null;
    CENTER.offs.splice(0).forEach(f => { try { f && f(); } catch (_) {} });
    MAT.apply(root, { theme: 'ffx', surface: true });
    root.innerHTML = ''; root.style.borderRadius = root.style.borderRadius || '12px';
    const bar = MAT.topAppBar({ title: 'Gundam Center', actions: [{ icon: 'info', label: 'About Gundam.js', onClick: () => MAT.alert('Gundam.js ' + VERSION + ' powers Moarzilla Firafox, the Navis, the Media Deck, on-device AI, the worker pool, the 13,000-row session database, KimbaLion VirtualBox, the KimbaLion server and the Security Lab.', 'Gundam.js') }] });
    const tabs = el('div', 'gm-row'); tabs.style.padding = '0 12px 8px'; tabs.setAttribute('role', 'tablist');
    const pane = el('div', 'gm-stack'); pane.style.padding = '0 12px 12px'; pane.setAttribute('role', 'tabpanel');
    const go = (k) => {
      if (!PANES[k]) k = 'overview';
      CENTER.offs.splice(0).forEach(f => { try { f && f(); } catch (_) {} });
      CENTER.tab = k; LS.set('gundam_center_tab', k);
      tabs.querySelectorAll('.gm-chip').forEach((c, i) => { c.select(TABS[i][0] === k); c.setAttribute('aria-selected', TABS[i][0] === k ? 'true' : 'false'); });
      pane.innerHTML = '';
      try { const off = PANES[k](pane); if (typeof off === 'function') CENTER.offs.push(off); } catch (e) { pane.appendChild(el('div', 'gm-card gm-card--outlined', esc('This panel failed to open: ' + errMsg(e)))); }
    };
    TABS.forEach(t => { const c = MAT.chip({ type: 'filter', label: t[1], icon: t[2], toggle: false, onClick: () => go(t[0]) }); c.setAttribute('role', 'tab'); tabs.appendChild(c); });
    root.appendChild(bar); root.appendChild(tabs); root.appendChild(pane);
    go(tab || CENTER.tab);
    xp(5, 'Opened the Gundam Center');
    return { go: go, close: () => CENTER.offs.splice(0).forEach(f => { try { f && f(); } catch (_) {} }) };
  };

  /* =================================================================
     EXPORT + DESKTOP APPS + BOOT
     ================================================================= */
  const VERSION = '2.1.0';
  const GUNDAM = {
    __v: VERSION, version: VERSION,
    ai: AIAPI, workers: WORKERS, sql: SQL, vm: VMAPI, emu: EMU, server: SERVER, sec: SEC,
    Material: MAT, material: MAT, navis: NAVIS, mediaDeck: MEDIADECK, moarzilla: MOARZILLA,
    center: CENTER, open: (tab) => { try { if (typeof openApp === 'function') { CENTER.tab = tab || CENTER.tab; openApp('gundam'); return true; } } catch (_) {} return false; },
    mount: (container, tab) => CENTER.mount(container, tab),
    cdn: CDN,
    status: () => ({ version: VERSION, menu: !!(window.Gundam && window.Gundam.Menu), ai: AIAPI.status(), workers: WORKERS.stats(), sql: SQL.usage(), vm: VMAPI.state, emu: EMU.state, server: SERVER.state, moarzillaHooked: MOARZILLA.hooked })
  };
  window.Gundam = GUNDAM;
  window.GUNDAM = GUNDAM;
  window.gundamOpen = function (tab) { return GUNDAM.open(tab); };
  window.gundamMaterialTheme = function (name, target) { return MAT.theme(name, target); };

  // desktop windows (only inside the Nexus theme, where APPS/openApp exist)
  try {
    if (typeof APPS !== 'undefined') {
      if (APPS.gundam && !APPS.gundam.__gundamjs) APPS.gundamxp = APPS.gundam;
      const win = (tab, title) => ({ __gundamjs: true, l: 'Gundam', t: title, h: "<div id='gundam-center' style='min-height:420px;max-height:72vh;overflow:auto'></div>", mount() { const c = CENTER.mount('gundam-center', tab); setCl(() => { if (c) c.close(); }); } });
      APPS.gundam = win(null, 'Gundam Center (Gundam.js ' + VERSION + ')');
      APPS.kimbalion = win('vm', 'KimbaLion VirtualBox');
      APPS.sqlcon = win('sql', 'Gundam SQL Console');
      APPS.apiexplorer = win('server', 'KimbaLion API Explorer');
      APPS.seclab = win('sec', 'Nexus Security Lab');
      APPS.gmaterial = win('material', 'Gundam.Material Studio');
      // these windows choose their tab from the key that opened them
      ['kimbalion', 'sqlcon', 'apiexplorer', 'seclab', 'gmaterial'].forEach(k => { APPS[k].l = APPS[k].t; });
    }
  } catch (_) {}

  // boot: hook Moarzilla once it exists, restore saved opt-ins, upgrade data-gm markup
  const boot = () => {
    try { MOARZILLA.hook(); } catch (_) {}
    try { const s = MAT.savedThemes(); if (s.mediadeck && MEDIADECK.el()) MAT.theme(s.mediadeck.name, 'mediadeck', s.mediadeck.mode ? { mode: s.mediadeck.mode } : null); } catch (_) {}
    try { if (document.querySelector('[data-gm]')) { MAT.upgrade(document.body); MAT.observe(document.body); } } catch (_) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
  // Moarzilla is mounted later (when its window opens), so retry the hook a few times
  let tries = 0; const iv = setInterval(() => { tries++; if (MOARZILLA.hook() || tries > 40) clearInterval(iv); }, 1500);
})();

/* =====================================================================
   GUNDAM.JS 2.0  ::  PART 9: GARDEN MENU SYSTEM (FFVIII-style)
   Adds to window.Gundam (creates it when this part runs alone):
     Gundam.Menu    Garden-style command menu: animated cursor hand,
                    arrows / WASD / gamepad d-pad + Enter / Esc (A / B),
                    nested submenus, junction-style slot lists.
     Gundam.Dialog  promise-based dialog (alert / confirm / prompt).
     Gundam.Toast   snackbar-style notices with an optional action.
   Uses gfs.css tokens (--gfs-*) when gfs.css is on the page and falls
   back to built-in values when it is not. Original styling only.
   ===================================================================== */
(function () {
  const G = window.Gundam || window.GUNDAM || (window.Gundam = {});
  if (!window.GUNDAM) window.GUNDAM = G;
  if (G.Menu && G.Menu.__v2) return;
  const doc = document;
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&#38;' }[c]));
  const say = (t) => { try { if (window.A11Y && A11Y.say) A11Y.say(t); } catch (_) {} };
  const beep = (f) => { try { if (window.M_ && M_.t) M_.t(f, 0.04, 'square', 0.02); } catch (_) {} };
  const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const el = (tag, cls, html) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  let uid = 0;

  /* ---------- styles (tokens fall back when gfs.css is absent) ---------- */
  const V = (n, d) => 'var(--gfs-' + n + ',' + d + ')';
  const CSS = [
    '.gd-menu{position:relative;display:inline-flex;align-items:flex-start;gap:10px;font:' + V('body-lg', '400 1rem/1.5rem system-ui,sans-serif') + ';color:' + V('window-text', '#fff') + ';outline:none}',
    '.gd-menu-pane{position:relative;min-width:180px;max-width:min(92vw,360px);background:' + V('window-gradient', 'linear-gradient(180deg,#3a63c4,#20409a 48%,#0f2160)') + ';border:2px solid ' + V('window-border', '#fff') + ';border-radius:' + V('shape-sm', '8px') + ';box-shadow:inset 0 0 0 1px ' + V('window-inner', 'rgba(150,190,255,.35)') + ',' + V('elev-3', '0 4px 8px 3px rgba(0,0,0,.3)') + ';padding:6px 0;overflow:hidden}',
    '.gd-menu-pane:before{content:"";position:absolute;inset:0 0 55% 0;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,0));pointer-events:none}',
    '.gd-menu-title{position:relative;padding:4px 14px 6px 14px;font:600 .75rem/1rem system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:' + V('gold', '#f3d27a') + ';border-bottom:1px solid ' + V('window-inner', 'rgba(150,190,255,.35)') + ';margin-bottom:4px}',
    '.gd-menu ul{list-style:none;margin:0;padding:0;position:relative}',
    '.gd-mi{position:relative;display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 16px 4px 40px;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;color:' + V('window-text', '#fff') + ';text-shadow:0 1px 0 rgba(0,0,0,.6)}',
    '.gd-mi:hover{background:rgba(255,255,255,.08)}',
    '.gd-mi[aria-disabled=true]{opacity:.45;cursor:not-allowed}',
    '.gd-mi.gd-on{color:' + V('gold', '#f3d27a') + ';background:rgba(255,255,255,.12)}',
    '.gd-mi .gd-hint{margin-left:auto;font:600 .75rem/1rem system-ui,sans-serif;color:' + V('window-text-dim', '#d5e0ff') + ';font-variant-numeric:tabular-nums}',
    '.gd-mi .gd-sub{margin-left:auto;opacity:.8}',
    '.gd-mi .gd-ic{width:22px;text-align:center}',
    '.gd-hand{position:absolute;left:6px;top:50%;width:28px;height:18px;margin-top:-9px;pointer-events:none;filter:drop-shadow(0 1px 0 rgba(0,0,0,.7));animation:gd-bob .8s ease-in-out infinite alternate}',
    '.gd-menu:not(:focus-within) .gd-pane-idle .gd-hand{opacity:.55;animation:none}',
    '@keyframes gd-bob{from{transform:translateX(-2px)}to{transform:translateX(2px)}}',
    '.gd-slot .gd-sname{min-width:5.5em;color:' + V('window-text-dim', '#d5e0ff') + ';font:600 .8rem/1rem system-ui,sans-serif;letter-spacing:.04em}',
    '.gd-slot .gd-sval{flex:1}.gd-slot .gd-sval.gd-empty{opacity:.6;font-style:italic}',
    '.gd-menu-help{position:relative;margin:4px 10px 2px;padding:4px 6px;font:.75rem/1rem system-ui,sans-serif;color:' + V('window-text-dim', '#d5e0ff') + ';border-top:1px solid ' + V('window-inner', 'rgba(150,190,255,.35)') + '}',
    '.gd-scrim{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:' + V('scrim', 'rgba(2,6,18,.62)') + ';animation:gd-fade .2s ease-out}',
    '.gd-dialog{width:min(520px,100%);max-height:calc(100vh - 32px);overflow:auto;color:' + V('window-text', '#fff') + ';background:' + V('window-gradient', 'linear-gradient(180deg,#3a63c4,#20409a 48%,#0f2160)') + ';border:2px solid ' + V('window-border', '#fff') + ';border-radius:' + V('shape-lg', '16px') + ';box-shadow:inset 0 0 0 1px ' + V('window-inner', 'rgba(150,190,255,.35)') + ',' + V('elev-5', '0 8px 12px 6px rgba(0,0,0,.34)') + ';padding:20px 24px 16px;font:' + V('body-lg', '400 1rem/1.5rem system-ui,sans-serif') + ';animation:gd-in .25s cubic-bezier(.05,.7,.1,1)}',
    '.gd-dialog h2{margin:0 0 10px;font:400 1.4rem/1.9rem Georgia,serif;color:' + V('gold', '#f3d27a') + '}',
    '.gd-dialog input{box-sizing:border-box;width:100%;min-height:44px;margin-top:10px;padding:8px 12px;font:inherit;color:#fff;background:rgba(0,0,0,.3);border:1px solid ' + V('window-inner', 'rgba(150,190,255,.35)') + ';border-radius:4px}',
    '.gd-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:18px}',
    '.gd-btn{min-height:44px;min-width:64px;padding:0 18px;font:600 .875rem/1.25rem system-ui,sans-serif;border-radius:999px;cursor:pointer;color:' + V('gold', '#f3d27a') + ';background:transparent;border:1px solid ' + V('window-inner', 'rgba(150,190,255,.35)') + '}',
    '.gd-btn:hover{background:rgba(255,255,255,.1)}',
    '.gd-btn.gd-primary{color:#2b1f00;background:linear-gradient(180deg,#ffe7a3,#e9bd4d);border-color:#fff3c9}',
    '.gd-btn:focus-visible,.gd-mi:focus-visible,.gd-dialog input:focus-visible{outline:none;box-shadow:' + V('focus-ring', '0 0 0 3px #ffd659,0 0 0 5px rgba(0,0,0,.65)') + '}',
    '.gd-toasts{position:fixed;left:50%;bottom:16px;z-index:2147483001;display:grid;gap:8px;transform:translateX(-50%);width:min(560px,calc(100vw - 24px));pointer-events:none}',
    '.gd-toast{pointer-events:auto;display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 8px 6px 16px;color:' + V('window-text', '#fff') + ';background:' + V('window-gradient', 'linear-gradient(180deg,#3a63c4,#20409a 48%,#0f2160)') + ';border:1px solid ' + V('window-border', '#fff') + ';border-radius:4px;box-shadow:' + V('elev-3', '0 4px 8px 3px rgba(0,0,0,.3)') + ';font:.875rem/1.25rem system-ui,sans-serif;animation:gd-in .25s cubic-bezier(.05,.7,.1,1)}',
    '.gd-toast span{flex:1}.gd-toast .gd-btn{min-height:36px}',
    '.gd-toast.gd-out{opacity:0;transition:opacity .2s linear}',
    '@keyframes gd-fade{from{opacity:0}to{opacity:1}}@keyframes gd-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){.gd-hand,.gd-scrim,.gd-dialog,.gd-toast{animation:none!important;transition:none!important}}'
  ].join('\n');
  const inject = () => { if (doc.getElementById('gd-v2-css')) return; try { const s = el('style'); s.id = 'gd-v2-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); } catch (_) {} };

  /* original cursor hand: a simple white pointing glove drawn in SVG */
  const HAND = '<svg class="gd-hand" viewBox="0 0 28 18" aria-hidden="true"><path d="M1 7.5h13.5a2 2 0 0 1 0 4H11v.5h4.5a1.8 1.8 0 0 1 0 3.6H6.5C3.4 15.6 1 13.6 1 11.2z" fill="#fff" stroke="#24345e" stroke-width="1.2" stroke-linejoin="round"/><path d="M10 7.5V5.2a1.6 1.6 0 0 1 3.2 0v2.3M14.5 9.5h9.8a1.6 1.6 0 0 1 0 3.2h-9.3" fill="#fff" stroke="#24345e" stroke-width="1.2" stroke-linejoin="round"/></svg>';

  /* ---------- gamepad: shared poller that forwards d-pad / A / B as keys ---------- */
  const PAD = { subs: new Set(), raf: 0, prev: {} };
  const padLoop = () => {
    PAD.raf = 0;
    let pads = [];
    try { pads = navigator.getGamepads ? Array.prototype.slice.call(navigator.getGamepads()).filter(Boolean) : []; } catch (_) { pads = []; }
    pads.forEach((p) => {
      const map = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 0: 'Enter', 1: 'Escape' };
      Object.keys(map).forEach((b) => {
        const down = !!(p.buttons[b] && p.buttons[b].pressed), id = p.index + ':' + b;
        if (down && !PAD.prev[id]) PAD.subs.forEach(fn => { try { fn(map[b]); } catch (_) {} });
        PAD.prev[id] = down;
      });
      const ay = p.axes && p.axes[1], id2 = p.index + ':ay';
      const dir = ay > 0.6 ? 'ArrowDown' : ay < -0.6 ? 'ArrowUp' : '';
      if (dir && PAD.prev[id2] !== dir) PAD.subs.forEach(fn => { try { fn(dir); } catch (_) {} });
      PAD.prev[id2] = dir;
    });
    if (PAD.subs.size) PAD.raf = requestAnimationFrame(padLoop);
  };
  const padSub = (fn) => { PAD.subs.add(fn); if (!PAD.raf && typeof requestAnimationFrame === 'function') PAD.raf = requestAnimationFrame(padLoop); return () => PAD.subs.delete(fn); };

  /* ---------- Gundam.Menu ---------- */
  /*
    const m = Gundam.Menu.create('#host', {
      title: 'Menu',
      items: [
        { label: 'Junction', icon: '◆', items: [ ...submenu ] },
        { label: 'Magic', hint: '12', onSelect: (item, menu) => {} },
        { label: 'GF', junction: { slots: [{ name: 'HP-J', value: null }], options: ['Fire', 'Cure'], onChange: (slots) => {} } },
        { label: 'Save', disabled: true }
      ],
      onSelect, onBack, onClose, help: true, gamepad: true, sound: true, label: 'Main menu'
    });
    m.open(); m.close(); m.focus(); m.select(i); m.back(); m.setItems(items); m.path(); m.destroy();
  */
  function createMenu(target, opts) {
    inject();
    opts = opts || {};
    const host = typeof target === 'string' ? (doc.getElementById(target) || doc.querySelector(target)) : target;
    if (!host) return null;
    const id = 'gdm' + (++uid);
    const root = el('div', 'gd-menu');
    root.setAttribute('role', 'application');
    root.setAttribute('aria-label', opts.label || opts.title || 'Menu');
    root.tabIndex = -1;
    const live = el('div', 'gfs-sr-only'); live.setAttribute('aria-live', 'polite'); live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)';
    root.appendChild(live);
    host.appendChild(root);
    // stack of levels: { title, items, idx, kind: 'list' | 'slots' | 'options', ref }
    let stack = [];
    let unpad = null;
    const api = {};
    const tone = (f) => { if (opts.sound !== false) beep(f); };
    const announce = (t) => { live.textContent = t; };

    const levelItems = (lv) => {
      if (lv.kind === 'slots') return lv.ref.junction.slots.map(s => ({ label: s.name, value: s.value, slot: true }));
      if (lv.kind === 'options') return [{ label: '(remove)', clear: true }].concat(lv.ref.junction.options.map(o => typeof o === 'string' ? { label: o, value: o } : o));
      return lv.items || [];
    };
    const optionTaken = (lv, label) => { const slots = lv.ref.junction.slots; return lv.ref.junction.unique !== false && slots.some((s, i) => i !== lv.slotIdx && s.value === label); };

    function render() {
      Array.prototype.slice.call(root.querySelectorAll('.gd-menu-pane')).forEach(p => p.remove());
      stack.forEach((lv, depth) => {
        const pane = el('div', 'gd-menu-pane' + (depth < stack.length - 1 ? ' gd-pane-idle' : ''));
        if (lv.title) pane.appendChild(el('div', 'gd-menu-title', esc(lv.title)));
        const ul = el('ul'); ul.setAttribute('role', 'menu'); ul.id = id + '-l' + depth;
        const items = levelItems(lv);
        items.forEach((it, i) => {
          const li = el('li', 'gd-mi' + (lv.kind === 'slots' ? ' gd-slot' : ''));
          li.setAttribute('role', lv.kind === 'options' ? 'menuitemradio' : 'menuitem');
          li.id = id + '-' + depth + '-' + i;
          const dis = !!it.disabled || (lv.kind === 'options' && !it.clear && optionTaken(lv, it.value));
          if (dis) li.setAttribute('aria-disabled', 'true');
          if (it.items || it.junction) li.setAttribute('aria-haspopup', 'true');
          if (lv.kind === 'slots') {
            li.innerHTML = '<span class="gd-sname">' + esc(it.label) + '</span><span class="gd-sval' + (it.value ? '' : ' gd-empty') + '">' + esc(it.value || 'empty') + '</span>';
          } else {
            li.innerHTML = (it.icon ? '<span class="gd-ic" aria-hidden="true">' + esc(it.icon) + '</span>' : '') + '<span>' + esc(it.label) + '</span>' +
              (it.hint != null ? '<span class="gd-hint">' + esc(it.hint) + '</span>' : (it.items || it.junction) ? '<span class="gd-sub" aria-hidden="true">&#9656;</span>' : '');
          }
          if (i === lv.idx) { li.classList.add('gd-on'); li.insertAdjacentHTML('afterbegin', HAND); }
          li.addEventListener('mouseenter', () => { if (depth === stack.length - 1 && lv.idx !== i) { lv.idx = i; render(); } });
          li.addEventListener('click', (e) => { e.preventDefault(); while (stack.length - 1 > depth) stack.pop(); lv.idx = i; activate(); });
          ul.appendChild(li);
        });
        if (!items.length) ul.appendChild(el('li', 'gd-mi', '<span>(nothing here yet)</span>'));
        pane.appendChild(ul);
        if (opts.help !== false && depth === stack.length - 1) pane.appendChild(el('div', 'gd-menu-help', lv.kind === 'slots' ? 'Enter: choose for this slot &bull; Esc: back' : lv.kind === 'options' ? 'Enter: junction &bull; Esc: cancel' : '&#8593;&#8595; move &bull; Enter select &bull; Esc back'));
        root.appendChild(pane);
      });
      const top = stack[stack.length - 1];
      if (top) root.setAttribute('aria-activedescendant', id + '-' + (stack.length - 1) + '-' + top.idx);
    }

    function current() { const lv = stack[stack.length - 1]; return lv ? { lv: lv, it: levelItems(lv)[lv.idx] } : null; }
    function move(d) {
      const c = current(); if (!c) return;
      const n = levelItems(c.lv).length; if (!n) return;
      c.lv.idx = (c.lv.idx + d + n) % n;
      tone([660]); render();
      const it = levelItems(c.lv)[c.lv.idx];
      announce(it ? (it.label + (it.slot ? ': ' + (it.value || 'empty') : '') + (it.disabled ? ', unavailable' : '')) : '');
    }
    function activate() {
      const c = current(); if (!c || !c.it) return;
      const lv = c.lv, it = c.it;
      if (it.disabled || (lv.kind === 'options' && !it.clear && optionTaken(lv, it.value))) { tone([180]); announce((it.label || 'Item') + ' is unavailable'); return; }
      if (lv.kind === 'slots') { stack.push({ title: it.label, kind: 'options', ref: lv.ref, slotIdx: lv.idx, idx: 0 }); tone([880]); render(); announce('Choose for ' + it.label); return; }
      if (lv.kind === 'options') {
        const slot = lv.ref.junction.slots[lv.slotIdx];
        slot.value = it.clear ? null : (it.value || it.label);
        stack.pop(); tone([988, 1318]); render();
        announce(slot.name + ' set to ' + (slot.value || 'empty'));
        try { if (lv.ref.junction.onChange) lv.ref.junction.onChange(lv.ref.junction.slots.map(s => ({ name: s.name, value: s.value })), slot); } catch (_) {}
        return;
      }
      if (it.items) { stack.push({ title: it.title || it.label, items: it.items, idx: 0, kind: 'list' }); tone([880]); render(); announce(it.label + ' menu'); return; }
      if (it.junction) { stack.push({ title: it.title || it.label, kind: 'slots', ref: it, idx: 0 }); tone([880]); render(); announce(it.label + ' slots'); return; }
      tone([988]);
      try { if (it.onSelect) it.onSelect(it, api); } catch (e) { try { console.warn('Gundam.Menu onSelect', e); } catch (_) {} }
      try { if (opts.onSelect) opts.onSelect(it, api, api.path()); } catch (_) {}
    }
    function back() {
      if (stack.length > 1) { stack.pop(); tone([523]); render(); const c = current(); if (c && c.it) announce(c.it.label); return true; }
      tone([392]);
      try { if (opts.onBack) opts.onBack(api); } catch (_) {}
      if (opts.closeOnBack) api.close();
      return false;
    }
    function key(k, e) {
      if (!stack.length) return;
      const hit = { ArrowUp: () => move(-1), w: () => move(-1), W: () => move(-1), ArrowDown: () => move(1), s: () => move(1), S: () => move(1),
        ArrowRight: () => { const c = current(); if (c && c.it && (c.it.items || c.it.junction)) activate(); },
        ArrowLeft: () => { if (stack.length > 1) back(); },
        Enter: activate, ' ': activate, Escape: back, Backspace: back,
        Home: () => { const c = current(); if (c) { c.lv.idx = 0; render(); } },
        End: () => { const c = current(); if (c) { c.lv.idx = Math.max(0, levelItems(c.lv).length - 1); render(); } } }[k];
      if (hit) { if (e) { e.preventDefault(); e.stopPropagation(); } hit(); }
    }
    root.addEventListener('keydown', (e) => key(e.key, e));

    api.el = root;
    api.open = (items) => { if (items) opts.items = items; stack = [{ title: opts.title || '', items: opts.items || [], idx: 0, kind: 'list' }]; root.style.display = ''; render(); if (opts.gamepad !== false && !unpad) unpad = padSub((k) => { if (root.isConnected && (root.contains(doc.activeElement) || opts.globalPad)) key(k); }); if (opts.autofocus !== false) api.focus(); return api; };
    api.close = () => { root.style.display = 'none'; if (unpad) { unpad(); unpad = null; } try { if (opts.onClose) opts.onClose(api); } catch (_) {} return api; };
    api.focus = () => { try { root.focus({ preventScroll: true }); } catch (_) { try { root.focus(); } catch (__) {} } return api; };
    api.move = move; api.select = (i) => { const c = current(); if (c && i != null) c.lv.idx = i; activate(); return api; };
    api.back = back; api.key = (k) => key(k);
    api.setItems = (items) => { opts.items = items; if (stack[0]) { stack[0].items = items; stack[0].idx = Math.min(stack[0].idx, Math.max(0, items.length - 1)); stack.length = 1; render(); } return api; };
    api.path = () => stack.map(lv => { const it = levelItems(lv)[lv.idx]; return it ? it.label : null; });
    api.state = () => ({ depth: stack.length, path: api.path() });
    api.destroy = () => { if (unpad) unpad(); unpad = null; root.remove(); };
    api.open();
    return api;
  }

  /* ---------- Gundam.Dialog ---------- */
  function dialog(o) {
    inject();
    o = typeof o === 'string' ? { body: o } : (o || {});
    return new Promise((resolve) => {
      const prevFocus = doc.activeElement;
      const scrim = el('div', 'gd-scrim');
      const box = el('div', 'gd-dialog');
      box.setAttribute('role', o.role || 'dialog'); box.setAttribute('aria-modal', 'true');
      const hid = 'gdd' + (++uid);
      if (o.title) { box.appendChild(el('h2', '', esc(o.title))); box.firstChild.id = hid; box.setAttribute('aria-labelledby', hid); }
      const body = el('div', 'gd-body', o.html != null ? o.html : esc(o.body || ''));
      box.appendChild(body);
      let input = null;
      if (o.input) { input = el('input'); input.type = o.input.type || 'text'; input.value = o.input.value || ''; input.placeholder = o.input.placeholder || ''; input.setAttribute('aria-label', o.input.label || o.title || 'Value'); box.appendChild(input); }
      const acts = el('div', 'gd-actions');
      const actions = o.actions || [{ label: 'OK', value: true, primary: true }];
      let done = false;
      const finish = (v) => { if (done) return; done = true; doc.removeEventListener('keydown', onKey, true); scrim.remove(); try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (_) {} resolve(v); };
      actions.forEach((a) => { const b = el('button', 'gd-btn' + (a.primary ? ' gd-primary' : ''), esc(a.label)); b.type = 'button'; b.onclick = () => finish(input && a.value === true ? input.value : a.value); acts.appendChild(b); });
      box.appendChild(acts);
      scrim.appendChild(box);
      scrim.addEventListener('click', (e) => { if (e.target === scrim && o.dismissible !== false) finish(o.cancelValue != null ? o.cancelValue : null); });
      const onKey = (e) => {
        if (e.key === 'Escape' && o.dismissible !== false) { e.preventDefault(); finish(o.cancelValue != null ? o.cancelValue : null); }
        else if (e.key === 'Enter' && input && doc.activeElement === input) { e.preventDefault(); finish(input.value); }
        else if (e.key === 'Tab') { const f = Array.prototype.slice.call(box.querySelectorAll('button,input')); if (!f.length) return; const i = f.indexOf(doc.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
      };
      doc.addEventListener('keydown', onKey, true);
      (doc.body || doc.documentElement).appendChild(scrim);
      try { (input || acts.querySelector('.gd-primary') || acts.lastChild).focus(); } catch (_) {}
      say((o.title ? o.title + '. ' : '') + (o.body || ''));
    });
  }
  dialog.alert = (body, title) => dialog({ title: title || '', body: body, actions: [{ label: 'OK', value: true, primary: true }] });
  dialog.confirm = (body, title) => dialog({ title: title || 'Are you sure?', body: body, cancelValue: false, actions: [{ label: 'Cancel', value: false }, { label: 'OK', value: true, primary: true }] });
  dialog.prompt = (body, value, title) => dialog({ title: title || '', body: body, input: { value: value || '' }, actions: [{ label: 'Cancel', value: null }, { label: 'OK', value: true, primary: true }] });

  /* ---------- Gundam.Toast ---------- */
  function toast(msg, o) {
    inject();
    o = o || {};
    let host = doc.querySelector('.gd-toasts');
    if (!host) { host = el('div', 'gd-toasts'); host.setAttribute('role', 'status'); host.setAttribute('aria-live', 'polite'); (doc.body || doc.documentElement).appendChild(host); }
    const t = el('div', 'gd-toast'); t.appendChild(el('span', '', esc(msg)));
    let timer = 0;
    const close = () => { clearTimeout(timer); if (reduced()) { t.remove(); return; } t.classList.add('gd-out'); setTimeout(() => t.remove(), 220); };
    if (o.action) { const b = el('button', 'gd-btn', esc(o.action)); b.type = 'button'; b.onclick = () => { try { if (o.onAction) o.onAction(); } catch (_) {} close(); }; t.appendChild(b); }
    if (o.dismiss !== false) { const x = el('button', 'gd-btn', '&times;'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss'); x.onclick = close; t.appendChild(x); }
    host.appendChild(t);
    while (host.children.length > (o.max || 3)) host.firstChild.remove();
    timer = setTimeout(close, o.timeout || 4000);
    return { close: close, el: t };
  }

  const Menu = { __v2: true, create: createMenu, gamepad: { subscribe: padSub }, hand: HAND };
  G.Menu = Menu;
  G.Dialog = dialog;
  G.Toast = toast;
  G.menuCss = CSS;
  // FFVIII naming aliases
  G.Garden = Menu;
  G.v2 = true;
})();
/* =====================================================================
   GUNDAM.JS 2.1 PART 10: Gundam.StartMenu + Gundam.Sound (Dec 4 2026)
   Self-contained; attaches to window.Gundam (alias window.GUNDAM), creating it if absent.
   Ships inside libs/gundam.js 2.1 and inside the Nexus Logistics .space bundle v12.1.
   Algorithms reviewed with Gemini (gemini-3.5-flash-lite, Dec 4 2026): pointer-distance drag filter,
   capture-phase outside close, Escape returns focus; click ADSR 2 ms / 28 ms sine 400->200 Hz, peak 0.05,
   low-pass 800 Hz; chime triangle C5, A 10 ms, D 100 ms to 0.01, R 150 ms, peak 0.08, low-pass 1200 Hz;
   50-100 ms throttle; mute in localStorage cancels speech; speech opt-in, local voice in the page language.
   Changes from that advice: the toggle fires on 'click' only (one event per tap on every browser, and
   keyboard Enter/Space on a <button> is a click too), never pointerup + click; pointer/mouse/touch down on the
   button is stopped at window capture so other outside-close handlers cannot close-then-reopen.
   Sounds also need a real user gesture in the last 1.5 s, so timers can never make noise.
   ===================================================================== */
(function () {
  var W = window, D = document;
  var G = W.Gundam || W.GUNDAM || {};
  W.Gundam = G; if (!W.GUNDAM) W.GUNDAM = G;
  if (G.Sound && G.StartMenu && G.Sound.__v >= 1) return;
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var now = function () { return (W.performance && performance.now) ? performance.now() : Date.now(); };

  /* ------------------------------ Gundam.Sound ------------------------------ */
  var S = { ctx: null, master: null, last: -1e9, lastGesture: -1e9, listeners: [] };
  var KEY_MUTE = 'gd_sound_muted', KEY_SPEECH = 'gd_speech';
  var gesture = function (e) { if (e && e.isTrusted === false) return; S.lastGesture = now(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { try { D.addEventListener(t, gesture, { capture: true, passive: true }); } catch (e) {} });
  var recentGesture = function () {
    if (now() - S.lastGesture < 1500) return true;
    try { if (navigator.userActivation && navigator.userActivation.isActive) return true; } catch (e) {}
    return false;
  };
  var isMuted = function () { return lsGet(KEY_MUTE) === '1'; };
  var notify = function () { var st = { muted: isMuted(), speech: speechOn() }; S.listeners.forEach(function (f) { try { f(st); } catch (e) {} }); };
  /* the AudioContext is created or resumed only inside (or right after) a user gesture */
  var ctx = function () {
    if (isMuted() || !recentGesture()) return null;
    try {
      if (!S.ctx) {
        var C = W.AudioContext || W.webkitAudioContext; if (!C) return null;
        S.ctx = new C(); S.master = S.ctx.createGain(); S.master.gain.value = 0.9; S.master.connect(S.ctx.destination);
      }
      if (S.ctx.state === 'suspended' && S.ctx.resume) S.ctx.resume().catch(function () {});
      return S.ctx;
    } catch (e) { S.ctx = null; return null; }
  };
  var throttle = function (ms) { var t = now(); if (t - S.last < ms) return false; S.last = t; return true; };
  /* one enveloped voice: osc -> low-pass -> gain(ADSR) -> master */
  var voice = function (c, o) {
    var t = c.currentTime + 0.005, osc = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.a + o.d);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.lp || 1200, t); lp.Q.value = 0.5;
    var peak = Math.min(0.1, o.peak || 0.05), sus = Math.max(0.0001, o.s || 0.0001);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + o.a);
    g.gain.exponentialRampToValueAtTime(sus, t + o.a + o.d);
    g.gain.linearRampToValueAtTime(0.0001, t + o.a + o.d + (o.r || 0.01));
    osc.connect(lp); lp.connect(g); g.connect(S.master);
    osc.start(t); osc.stop(t + o.a + o.d + (o.r || 0.01) + 0.02);
  };
  var Sound = {
    __v: 1,
    /* soft UI click: sine 400 -> 200 Hz, A 2 ms, D 28 ms, R 10 ms, peak 0.05, low-pass 800 Hz */
    click: function (o) { o = o || {}; var c = ctx(); if (!c || !throttle(50)) return false; try { voice(c, { f: o.freq || 400, f2: (o.freq || 400) / 2, type: 'sine', a: 0.002, d: 0.028, r: 0.01, peak: o.gain || 0.05, lp: 800 }); } catch (e) { return false; } return true; },
    /* gentle chime: triangle C5 + E5 a third above at half level, A 10 ms, D 100 ms to 0.01, R 150 ms, peak 0.08, low-pass 1200 Hz */
    chime: function (o) {
      o = o || {}; var c = ctx(); if (!c || !throttle(100)) return false;
      var f = o.freq || 523.25;
      try { voice(c, { f: f, type: 'triangle', a: 0.01, d: 0.1, s: 0.01, r: 0.15, peak: o.gain || 0.08, lp: 1200 }); if (o.third !== false) voice(c, { f: f * 1.26, type: 'triangle', a: 0.01, d: 0.1, s: 0.005, r: 0.15, peak: (o.gain || 0.08) / 2, lp: 1200 }); } catch (e) { return false; }
      return true;
    },
    /* drop-in for old beep(freqs, dur, type, gain) callers: always sine/triangle, enveloped, quiet */
    tone: function (freqs, dur, o) {
      o = o || {}; var c = ctx(); if (!c || !throttle(40)) return false;
      var fs = [].concat(freqs || [440]).slice(0, 3), d = Math.max(0.03, Math.min(0.35, +dur || 0.08));
      var peak = Math.min(0.05, Math.max(0.01, (+o.gain || 0.03))) / Math.sqrt(fs.length);
      try { fs.forEach(function (f) { f = Math.max(110, Math.min(1400, +f || 440)); voice(c, { f: f, type: o.type === 'triangle' ? 'triangle' : 'sine', a: 0.006, d: d, s: 0.0001, r: 0.06, peak: peak, lp: 1500 }); }); } catch (e) { return false; }
      return true;
    },
    /* speech: only when the visitor turned it on (default off), or for a button they pressed (explicit) */
    speak: function (text, o) {
      o = o || {};
      if (!('speechSynthesis' in W) || isMuted()) return false;
      if (!speechOn() && !(o.explicit && recentGesture())) return false;
      try {
        var ss = W.speechSynthesis; ss.cancel();
        var u = new SpeechSynthesisUtterance(String(text || '').slice(0, o.max || 1500));
        var lang = o.lang || D.documentElement.lang || navigator.language || 'en-US'; u.lang = lang;
        var vs = ss.getVoices ? ss.getVoices() : [], base = lang.slice(0, 2).toLowerCase();
        var v = vs.filter(function (x) { return x.localService && String(x.lang).toLowerCase().indexOf(base) === 0; })[0] || vs.filter(function (x) { return String(x.lang).toLowerCase().indexOf(base) === 0; })[0];
        if (v) u.voice = v;
        u.rate = o.rate || 1; u.pitch = o.pitch || 1; u.volume = o.volume == null ? 0.9 : o.volume;
        ss.speak(u); return true;
      } catch (e) { return false; }
    },
    stopSpeech: function () { try { W.speechSynthesis && W.speechSynthesis.cancel(); } catch (e) {} },
    /* mute(): toggle; mute(true|false): set. Remembered in localStorage; muting cancels speech. Returns the new state. */
    mute: function (on) {
      var m = on === undefined ? !isMuted() : !!on; lsSet(KEY_MUTE, m ? '1' : '0');
      if (m) { Sound.stopSpeech(); try { if (S.ctx && S.ctx.suspend) S.ctx.suspend().catch(function () {}); } catch (e) {} }
      notify(); return m;
    },
    get muted() { return isMuted(); },
    speech: function (on) { var v = on === undefined ? !speechOn() : !!on; lsSet(KEY_SPEECH, v ? '1' : '0'); if (!v) Sound.stopSpeech(); notify(); return v; },
    get speechOn() { return speechOn(); },
    onChange: function (fn) { S.listeners.push(fn); return function () { S.listeners = S.listeners.filter(function (f) { return f !== fn; }); }; },
    /* bind a tray button: shows the state, toggles the master mute */
    bindMuteButton: function (btn) {
      if (!btn || btn.__gdMute) return; btn.__gdMute = true;
      var paint = function () { var m = isMuted(); btn.textContent = m ? '\uD83D\uDD07' : '\uD83D\uDD0A'; btn.setAttribute('aria-pressed', String(m)); btn.setAttribute('aria-label', m ? 'Sound is off. Turn sound on' : 'Sound is on. Turn sound off'); btn.title = m ? 'Sound off (click to turn on)' : 'Sound on (click to mute)'; };
      btn.onclick = null; btn.addEventListener('click', function (e) { e.preventDefault(); var m = Sound.mute(); if (!m) Sound.click(); paint(); });
      Sound.onChange(paint); paint();
    }
  };
  function speechOn() { return lsGet(KEY_SPEECH) === '1'; }

  /* ---------------------------- Gundam.StartMenu ---------------------------- */
  /* bind(button, menu, opts) -> unbind()
     opts: open(), close(), isOpen() (default: menu visible), above: [elements or selectors the menu must sit over],
           zIndex (minimum), onToggle(open), sound (default true: Gundam.Sound.click on open)
     One toggle per tap or click (mouse, touch, pen, keyboard), drags over 10 px ignored, outside tap closes,
     Escape closes and returns focus to the button, aria-expanded kept in sync. */
  var vis = function (e) { if (!e || !e.isConnected) return false; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  var StartMenu = {
    bind: function (button, menu, opts) {
      opts = opts || {};
      var getMenu = function () { return typeof menu === 'function' ? menu() : (typeof menu === 'string' ? D.querySelector(menu) : menu); };
      var isOpen = opts.isOpen || function () { return vis(getMenu()); };
      var down = null, moved = false, lastToggle = -1e9;
      var inBtn = function (t) { return !!(t && button.contains(t)); };
      var sync = function () { button.setAttribute('aria-expanded', String(!!isOpen())); };
      var raise = function () {
        var m = getMenu(); if (!m) return;
        var z = +opts.zIndex || 80;
        (opts.above || []).forEach(function (a) { [].concat(typeof a === 'string' ? [].slice.call(D.querySelectorAll(a)) : [a]).forEach(function (el) { if (!el) return; var zz = parseInt(getComputedStyle(el).zIndex, 10); if (zz >= z) z = zz + 1; }); });
        var cur = parseInt(getComputedStyle(m).zIndex, 10) || 0; if (cur < z) m.style.zIndex = String(z);
      };
      var doOpen = function () { try { opts.open && opts.open(); } catch (e) {} watch(); wasOpen = !!isOpen(); raise(); sync(); if (opts.sound !== false && G.Sound) G.Sound.click(); if (opts.onToggle) opts.onToggle(true); };
      var doClose = function (focus) { try { opts.close && opts.close(); } catch (e) {} sync(); if (focus) { try { button.focus({ preventScroll: true }); } catch (e) {} } if (opts.onToggle) opts.onToggle(false); };
      var stopDown = function (e) {
        if (!inBtn(e.target)) return;
        gesture(e); /* the document-level gesture listener will not see this press */
        e.stopPropagation(); /* outside-close handlers elsewhere never see a press on the Start button */
        if (e.type === 'pointerdown') { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = false; }
      };
      var onMove = function (e) { if (down && e.pointerId === down.id && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 10) moved = true; };
      var onClick = function (e) {
        if (!inBtn(e.target)) return;
        e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        var wasDrag = moved && down; down = null; moved = false;
        if (wasDrag) return;
        var t = now(); if (t - lastToggle < 120) return; lastToggle = t; /* belt and braces against any synthetic second click */
        if (isOpen()) doClose(false); else doOpen();
      };
      var onOutside = function (e) {
        if (!isOpen() || inBtn(e.target)) return;
        var m = getMenu(); if (m && m.contains(e.target)) return;
        if (opts.keepOpen && opts.keepOpen(e.target)) return;
        doClose(false);
      };
      var onKey = function (e) { if (e.key === 'Escape' && isOpen()) { e.stopPropagation(); doClose(true); } };
      W.addEventListener('pointerdown', stopDown, true); W.addEventListener('mousedown', stopDown, true);
      W.addEventListener('touchstart', stopDown, { capture: true, passive: true });
      W.addEventListener('pointermove', onMove, { capture: true, passive: true });
      W.addEventListener('click', onClick, true);
      D.addEventListener('pointerdown', onOutside, true);
      W.addEventListener('keydown', onKey, true);
      button.setAttribute('aria-haspopup', button.getAttribute('aria-haspopup') || 'dialog');
      /* follow the menu even when other code opens or closes it (Ctrl+Esc, its own Escape handler, an item click):
         keep aria-expanded right, and give focus back to the button when the menu closes with focus inside it */
      var mo = null, moEl = null, wasOpen = false;
      var watch = function () {
        var m = getMenu(); if (!m || m === moEl || !W.MutationObserver) return;
        if (mo) mo.disconnect(); moEl = m;
        mo = new MutationObserver(function () {
          var o = !!isOpen(); sync();
          if (wasOpen && !o) { var a = D.activeElement; if (!a || a === D.body || m.contains(a)) { try { button.focus({ preventScroll: true }); } catch (e) {} } }
          wasOpen = o;
        });
        mo.observe(m, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] }); wasOpen = !!isOpen();
      };
      watch(); sync();
      return function unbind() {
        W.removeEventListener('pointerdown', stopDown, true); W.removeEventListener('mousedown', stopDown, true);
        W.removeEventListener('touchstart', stopDown, { capture: true }); W.removeEventListener('pointermove', onMove, { capture: true });
        W.removeEventListener('click', onClick, true); D.removeEventListener('pointerdown', onOutside, true); W.removeEventListener('keydown', onKey, true);
        if (mo) mo.disconnect();
      };
    }
  };
  G.Sound = Sound;
  G.StartMenu = StartMenu;
  if (!G.__v || parseFloat(G.__v) < 2.1) { try { G.uxVersion = '2.1.0'; } catch (e) {} }
})();

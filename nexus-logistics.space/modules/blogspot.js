/* =====================================================
   BLOGSPOT MODULE (loads AFTER web.js)
   Adds a "Blogspot" space inside the IE window: lists and reads the
   blog's own posts (same-origin JSON feed) plus a switcher for the
   companion blog (JSONP feed). Soho-like reading theme.
   ===================================================== */
(function () {
  const g = (id) => document.getElementById(id);
  const AMP = '&' + 'amp;';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, AMP).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = () => { try { M_.t([660, 990], 0.05, 'sine', 0.03); } catch (_) {} };
  const PER = 10;
  const BLOGS = {
    main: { name: 'Nexus Logistics', host: 'nexus-logistics.blogspot.com', same: true },
    aplus: { name: 'Nexus Logistics A+', host: 'nexus-logistics-aplus.blogspot.com', same: false }
  };
  const BS = { blog: 'main', start: 1, label: '', entries: [], total: 0, feedTitle: '', feedSub: '', labels: [], loadId: 0, cbN: 0, scripts: [], view: 'list', post: -1, active: false };

  const ieStatus = (t) => { const s = g('ie-status'); if (s) s.textContent = t; };

  /* ---------- Data ---------- */
  function feedPath(label) { return '/feeds/posts/default' + (label ? '/-/' + encodeURIComponent(label) : ''); }
  async function fetchSameOrigin(label, start) {
    const url = feedPath(label) + '?alt=json' + '&max-results=' + PER + '&start-index=' + start;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 12000) : null;
    try {
      const r = await fetch(url, ctl ? { signal: ctl.signal, credentials: 'same-origin' } : { credentials: 'same-origin' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const d = await r.json();
      if (!d || !d.feed) throw new Error('Not a feed');
      return d;
    } finally { if (t) clearTimeout(t); }
  }
  function fetchJsonp(host, label, start) {
    return new Promise((resolve, reject) => {
      const cb = 'NX_BLOGSPOT_CB_' + (++BS.cbN) + '_' + Date.now().toString(36);
      const s = document.createElement('script');
      let done = false;
      const cleanup = () => {
        done = true;
        window[cb] = function () {}; /* late responses become no-ops */
        setTimeout(() => { try { delete window[cb]; } catch (_) { window[cb] = undefined; } }, 60000);
        try { s.remove(); } catch (_) {}
        BS.scripts = BS.scripts.filter(x => x !== s);
      };
      const timer = setTimeout(() => { if (!done) { cleanup(); reject(new Error('timeout')); } }, 12000);
      window[cb] = (d) => { clearTimeout(timer); cleanup(); if (d && d.feed) resolve(d); else reject(new Error('Not a feed')); };
      s.onerror = () => { clearTimeout(timer); if (!done) { cleanup(); reject(new Error('network')); } };
      s.src = 'https://' + host + feedPath(label) + '?alt=json-in-script' + '&max-results=' + PER + '&start-index=' + start + '&callback=' + cb;
      s.async = true;
      BS.scripts.push(s);
      document.head.appendChild(s);
    });
  }
  async function loadFeed(blog, label, start) {
    const b = BLOGS[blog] || BLOGS.main;
    if (b.same) {
      try { return await fetchSameOrigin(label, start); }
      catch (_) { return await fetchJsonp(b.host, label, start); } /* off-blog preview fallback */
    }
    return await fetchJsonp(b.host, label, start);
  }

  /* ---------- Content cleaning ---------- */
  const VIDEO_OK = /^(https?:)?\/\/(www\.)?(youtube(-nocookie)?\.com|youtu\.be|blogger\.com\/video|draft\.blogger\.com\/video)/i;
  function cleanHtml(html) {
    const t = document.createElement('template');
    t.innerHTML = String(html || '');
    const root = t.content;
    root.querySelectorAll('script,noscript,style,link,meta,base,object,embed,form,applet').forEach(n => n.remove());
    root.querySelectorAll('*').forEach(el => {
      [...el.attributes].forEach(a => {
        const n = a.name.toLowerCase();
        if (n.indexOf('on') === 0) el.removeAttribute(a.name);
        else if (/^(href|src|xlink:href|action|formaction|srcdoc)$/.test(n) && (n === 'srcdoc' || /^\s*(javascript|vbscript|data:text)/i.test(a.value))) el.removeAttribute(a.name);
      });
    });
    root.querySelectorAll('iframe').forEach(f => {
      const src = f.getAttribute('src') || '';
      if (!VIDEO_OK.test(src)) { f.remove(); return; }
      if (/^\/\//.test(src)) f.setAttribute('src', 'https:' + src);
      f.setAttribute('data-nx-allow', '1');
      f.setAttribute('loading', 'lazy');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
      f.removeAttribute('width'); f.removeAttribute('height');
      f.setAttribute('class', 'bs-video');
    });
    root.querySelectorAll('img').forEach(im => {
      const src = im.getAttribute('src') || '';
      if (/^http:\/\//i.test(src)) im.setAttribute('src', src.replace(/^http:/i, 'https:'));
      if (/^\/\//.test(src)) im.setAttribute('src', 'https:' + src);
      im.setAttribute('data-nx-allow', '1');
      im.setAttribute('loading', 'lazy');
      if (!im.getAttribute('alt')) im.setAttribute('alt', 'Post image');
    });
    root.querySelectorAll('a[href]').forEach(a => { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); });
    return t.innerHTML;
  }
  const textOf = (html) => { const t = document.createElement('template'); t.innerHTML = String(html || ''); t.content.querySelectorAll('script,style').forEach(n => n.remove()); return (t.content.textContent || '').replace(/\s+/g, ' ').trim(); };

  /* ---------- Entry helpers ---------- */
  function norm(e) {
    const alt = (e.link || []).find(l => l.rel === 'alternate');
    let thumb = e.media$thumbnail && e.media$thumbnail.url ? e.media$thumbnail.url : '';
    if (thumb) thumb = thumb.replace(/^http:/, 'https:').replace(/\/s72-c(-[a-z0-9]+)?\//i, '/s600/').replace(/=s72-c$/, '=s600');
    const html = (e.content && e.content.$t) || (e.summary && e.summary.$t) || '';
    return {
      title: (e.title && e.title.$t) || '(untitled)',
      date: (e.published && e.published.$t) || (e.updated && e.updated.$t) || '',
      author: e.author && e.author[0] && e.author[0].name ? e.author[0].name.$t : '',
      labels: (e.category || []).map(c => c.term).filter(Boolean),
      url: alt ? alt.href : '',
      html: html,
      thumb: thumb
    };
  }
  function fmtDate(s) {
    try { const d = new Date(s); if (isNaN(d)) return s || ''; return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); } catch (_) { return s || ''; }
  }
  const chip = (l) => "<button class='bs-chip' onclick='bsLabel(" + esc(JSON.stringify(l)) + ")'>" + esc(l) + '</button>';

  /* ---------- DOM ---------- */
  const CSS = '#ie-site-blogspot{background:#fbfaf7;color:#212121;font-family:Georgia,"Times New Roman",serif;max-height:420px;overflow-y:auto;padding:0}' +
    '#ie-site-blogspot .bs-wrap{max-width:680px;margin:0 auto;padding:22px 26px 30px}' +
    '#ie-site-blogspot .bs-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font:11px Tahoma,sans-serif;color:#757575;border-bottom:1px solid #e6e3dc;padding:6px 26px;background:#fff;position:sticky;top:0;z-index:1}' +
    '#ie-site-blogspot .bs-tab{padding:2px 10px;border:1px solid #d9d5cc;border-radius:14px;background:#fff;color:#424242;cursor:pointer}' +
    '#ie-site-blogspot .bs-tab.on{background:#212121;color:#fff;border-color:#212121}' +
    '#ie-site-blogspot .bs-head{text-align:center;padding:18px 0 22px;border-bottom:1px solid #e6e3dc;margin-bottom:26px}' +
    '#ie-site-blogspot .bs-head h1{font-size:30px;font-weight:400;letter-spacing:.5px;margin:0;cursor:pointer}' +
    '#ie-site-blogspot .bs-head p{font-size:13px;color:#757575;font-style:italic;margin:6px 0 0}' +
    '#ie-site-blogspot .bs-date{font:11px Tahoma,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#9e9e9e;margin-bottom:6px}' +
    '#ie-site-blogspot .bs-title{font-size:24px;line-height:1.25;font-weight:400;margin:0 0 10px;color:#212121}' +
    '#ie-site-blogspot .bs-title a{color:inherit;text-decoration:none;cursor:pointer}#ie-site-blogspot .bs-title a:hover{text-decoration:underline}' +
    '#ie-site-blogspot .bs-item{padding:0 0 26px;margin:0 0 26px;border-bottom:1px solid #e6e3dc}' +
    '#ie-site-blogspot .bs-snip{font-size:14px;line-height:1.75;color:#424242;margin:0 0 10px}' +
    '#ie-site-blogspot .bs-thumb{width:100%;max-height:260px;object-fit:cover;margin:6px 0 12px;cursor:pointer}' +
    '#ie-site-blogspot .bs-more{font:11px Tahoma,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#212121;border-bottom:1px solid #212121;cursor:pointer;background:none}' +
    '#ie-site-blogspot .bs-chip{display:inline-block;font:10px Tahoma,sans-serif;letter-spacing:1px;text-transform:uppercase;padding:3px 9px;margin:0 6px 6px 0;border:1px solid #d9d5cc;border-radius:12px;color:#616161;background:#fff;cursor:pointer}' +
    '#ie-site-blogspot .bs-chip:hover{border-color:#212121;color:#212121}' +
    '#ie-site-blogspot .bs-pager{display:flex;justify-content:space-between;align-items:center;font:11px Tahoma,sans-serif;letter-spacing:1.5px;text-transform:uppercase;padding:6px 0 18px}' +
    '#ie-site-blogspot .bs-pager button{background:none;color:#212121;cursor:pointer}#ie-site-blogspot .bs-pager button[disabled]{color:#c8c4bb;cursor:default}' +
    '#ie-site-blogspot .bs-meta{font:12px Tahoma,sans-serif;color:#9e9e9e;margin:0 0 18px}' +
    '#ie-site-blogspot .bs-body{font-size:15px;line-height:1.8;color:#2b2b2b;word-wrap:break-word}' +
    '#ie-site-blogspot .bs-body p{margin:0 0 1em}#ie-site-blogspot .bs-body h1,#ie-site-blogspot .bs-body h2{font-size:21px;font-weight:400;margin:1.4em 0 .5em}' +
    '#ie-site-blogspot .bs-body h3,#ie-site-blogspot .bs-body h4{font-size:17px;font-weight:700;margin:1.2em 0 .4em}' +
    '#ie-site-blogspot .bs-body ul{list-style:disc;padding-left:1.6em;margin:0 0 1em}#ie-site-blogspot .bs-body ol{list-style:decimal;padding-left:1.6em;margin:0 0 1em}' +
    '#ie-site-blogspot .bs-body a{color:#1a5fb4;text-decoration:underline}' +
    '#ie-site-blogspot .bs-body img{max-width:100%;height:auto;display:inline-block;margin:8px auto}' +
    '#ie-site-blogspot .bs-body blockquote{border-left:2px solid #212121;padding-left:14px;font-style:italic;color:#555;margin:1em 0}' +
    '#ie-site-blogspot .bs-body pre,#ie-site-blogspot .bs-body code{font-family:Consolas,monospace;font-size:12px;background:#f2f0ea;white-space:pre-wrap}' +
    '#ie-site-blogspot .bs-body table{border-collapse:collapse;max-width:100%}#ie-site-blogspot .bs-body td,#ie-site-blogspot .bs-body th{border:1px solid #e6e3dc;padding:4px 8px}' +
    '#ie-site-blogspot .bs-video{width:100%;aspect-ratio:16/9;border:0;margin:10px 0;background:#000}' +
    '#ie-site-blogspot .bs-note{text-align:center;color:#757575;font-style:italic;padding:40px 0}' +
    '#ie-site-blogspot .bs-foot{border-top:1px solid #e6e3dc;padding-top:16px;margin-top:8px}' +
    '#ie-site-blogspot .bs-foot h4{font:11px Tahoma,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#9e9e9e;margin:0 0 8px}';

  function ensureDom() {
    if (!g('bs-style')) { const st = document.createElement('style'); st.id = 'bs-style'; st.textContent = CSS; document.head.appendChild(st); }
    let box = g('ie-site-blogspot');
    if (!box) {
      const anchor = g('ie-reader') || g('ie-site-mozilla');
      if (!anchor) return null;
      box = document.createElement('div');
      box.id = 'ie-site-blogspot'; box.className = 'hidden';
      box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Blogspot');
      anchor.insertAdjacentElement('afterend', box);
    }
    if (!g('ie-btn-blogspot')) {
      const moz = document.querySelector("button[onclick=\"ieSwitchSite('mozilla')\"]");
      if (moz) {
        const b = document.createElement('button');
        b.id = 'ie-btn-blogspot'; b.className = 'xo px-2 py-0.5 font-bold text-[#f57d00]';
        b.setAttribute('onclick', "ieSwitchSite('blogspot')");
        b.innerHTML = '&#9998; Blogspot';
        moz.insertAdjacentElement('afterend', b);
      }
    }
    return box;
  }
  function showBlogspot(on) {
    const box = g('ie-site-blogspot');
    if (box) box.classList.toggle('hidden', !on);
    BS.active = !!on;
    if (on) ['ie-site-fandom', 'ie-site-youtube', 'ie-site-mozilla', 'ie-reader'].forEach(id => { const el = g(id); if (el) el.classList.add('hidden'); });
  }
  function setAddr() {
    const a = g('ie-address'); if (!a) return;
    a.value = 'blogspot' + (BS.blog === 'aplus' ? ':aplus' : '') + (BS.label ? '/label/' + BS.label : '') + (BS.view === 'post' ? '#post-' + (BS.post + 1) : '');
  }
  const scrollTop = () => { const box = g('ie-site-blogspot'); if (box) box.scrollTop = 0; };

  function topBar() {
    return "<div class='bs-top'><span>" + Object.keys(BLOGS).map(k => "<button class='bs-tab" + (k === BS.blog ? ' on' : '') + "' onclick=\"bsSwitchBlog('" + k + "')\">" + esc(BLOGS[k].name) + '</button>').join(' ') +
      "</span><span><button class='bs-tab' onclick='bsRefresh()' title='Reload posts'>&#8635; Refresh</button></span></div>";
  }
  function header() {
    return "<div class='bs-head'><h1 onclick='bsHome()'>" + esc(BS.feedTitle || BLOGS[BS.blog].name) + '</h1>' + (BS.feedSub ? '<p>' + esc(textOf(BS.feedSub)) + '</p>' : '') +
      (BS.label ? "<p>Showing posts labeled <b>" + esc(BS.label) + "</b> &middot; <a href='#' onclick='bsHome();return false;'>show all</a></p>" : '') + '</div>';
  }
  function pager() {
    const newer = BS.start > 1, older = BS.start + PER - 1 < BS.total;
    const page = Math.floor((BS.start - 1) / PER) + 1, pages = Math.max(1, Math.ceil(BS.total / PER));
    return "<div class='bs-pager'><button " + (newer ? "onclick=\"bsPage('newer')\"" : 'disabled') + ">&#8592; Newer Posts</button>" +
      "<button onclick='bsHome()'>Home &middot; " + page + ' / ' + pages + '</button>' +
      "<button " + (older ? "onclick=\"bsPage('older')\"" : 'disabled') + ">Older Posts &#8594;</button></div>";
  }
  function footer() {
    return BS.labels.length ? "<div class='bs-foot'><h4>Labels</h4>" + BS.labels.slice(0, 40).map(chip).join('') + '</div>' : '';
  }
  function renderList() {
    const box = ensureDom(); if (!box) return;
    BS.view = 'list'; BS.post = -1; setAddr();
    let body;
    if (!BS.entries.length) body = "<div class='bs-note'>No posts yet" + (BS.label ? ' with this label' : '') + '.</div>';
    else body = BS.entries.map((p, i) => {
      const snip = textOf(p.html).slice(0, 260);
      return "<article class='bs-item'><div class='bs-date'>" + esc(fmtDate(p.date)) + "</div><h2 class='bs-title'><a onclick='bsShowPost(" + i + ")'>" + esc(p.title) + '</a></h2>' +
        (p.thumb ? "<img class='bs-thumb' data-nx-allow='1' loading='lazy' src='" + esc(p.thumb) + "' alt='" + esc(p.title) + "' onclick='bsShowPost(" + i + ")'>" : '') +
        (snip ? "<p class='bs-snip'>" + esc(snip) + (snip.length >= 260 ? '&hellip;' : '') + '</p>' : '') +
        (p.labels.length ? '<div>' + p.labels.map(chip).join('') + '</div>' : '') +
        "<button class='bs-more' onclick='bsShowPost(" + i + ")'>Read more</button></article>";
    }).join('');
    box.innerHTML = topBar() + "<div class='bs-wrap'>" + header() + body + (BS.entries.length ? pager() : '') + footer() + '</div>';
    scrollTop();
  }
  function renderPost(i) {
    const box = ensureDom(); if (!box) return;
    const p = BS.entries[i]; if (!p) { renderList(); return; }
    BS.view = 'post'; BS.post = i; setAddr();
    const prev = i > 0, next = i < BS.entries.length - 1;
    box.innerHTML = topBar() + "<div class='bs-wrap'>" +
      "<div class='bs-pager' style='padding-top:0'><button onclick='bsBack()'>&#8592; All posts</button><span></span></div>" +
      "<div class='bs-date'>" + esc(fmtDate(p.date)) + "</div><h1 class='bs-title' style='font-size:28px'>" + esc(p.title) + '</h1>' +
      "<div class='bs-meta'>" + (p.author ? 'by ' + esc(p.author) : '') + (p.url ? (p.author ? ' &middot; ' : '') + "<a href='" + esc(p.url) + "' target='_blank' rel='noopener' style='color:#9e9e9e;text-decoration:underline'>permalink</a>" : '') + '</div>' +
      "<div class='bs-body' id='bs-body'></div>" +
      (p.labels.length ? "<div style='margin-top:18px'>" + p.labels.map(chip).join('') + '</div>' : '') +
      "<div class='bs-pager' style='border-top:1px solid #e6e3dc;margin-top:20px;padding-top:14px'><button " + (prev ? "onclick='bsShowPost(" + (i - 1) + ")'" : 'disabled') + ">&#8592; Newer Post</button>" +
      "<button onclick='bsBack()'>Home</button><button " + (next ? "onclick='bsShowPost(" + (i + 1) + ")'" : 'disabled') + ">Older Post &#8594;</button></div></div>";
    const bodyEl = g('bs-body');
    if (bodyEl) bodyEl.innerHTML = cleanHtml(p.html) || "<p class='bs-note'>This post has no text.</p>";
    scrollTop();
    ieStatus('Done: ' + p.title);
    say('Reading post ' + p.title);
    xp(5, 'Read a blog post');
  }
  function renderMsg(html) {
    const box = ensureDom(); if (!box) return;
    box.innerHTML = topBar() + "<div class='bs-wrap'>" + header() + "<div class='bs-note'>" + html + '</div></div>';
  }

  async function load(blog, start, label) {
    BS.blog = BLOGS[blog] ? blog : 'main';
    BS.start = Math.max(1, +start || 1);
    BS.label = label || '';
    const id = ++BS.loadId;
    ensureDom(); showBlogspot(true); BS.view = 'list'; setAddr();
    renderMsg('Loading posts&hellip;');
    ieStatus('Opening ' + BLOGS[BS.blog].host + '...');
    try {
      const d = await loadFeed(BS.blog, BS.label, BS.start);
      if (id !== BS.loadId) return;
      const f = d.feed;
      BS.feedTitle = f.title ? f.title.$t : '';
      BS.feedSub = f.subtitle ? f.subtitle.$t : '';
      BS.total = f.openSearch$totalResults ? +f.openSearch$totalResults.$t || 0 : 0;
      BS.entries = (f.entry || []).map(norm);
      if (!BS.total) BS.total = BS.start - 1 + BS.entries.length;
      if (!BS.label || !BS.labels.length) BS.labels = (f.category || []).map(c => c.term).filter(Boolean).sort((a, b) => a.localeCompare(b));
      renderList();
      ieStatus('Done: ' + BS.entries.length + ' post' + (BS.entries.length === 1 ? '' : 's') + ' (' + BS.total + ' total)');
      say('Blogspot: ' + (BS.feedTitle || BLOGS[BS.blog].name) + ', ' + BS.entries.length + ' posts');
    } catch (e) {
      if (id !== BS.loadId) return;
      BS.entries = []; BS.total = 0;
      renderMsg('Could not reach the blog right now (offline or blocked).<br><br><button class="bs-more" onclick="bsRefresh()">Try again</button>');
      ieStatus('Error loading blog feed');
      say('Blog feed unavailable');
    }
  }

  /* ---------- Public functions ---------- */
  window.bsOpen = function (blog, start, label) { beep(); xp(3, 'Opened Blogspot'); return load(blog || BS.blog, start || 1, label || ''); };
  window.bsSwitchBlog = function (k) { BS.labels = []; return window.bsOpen(k, 1, ''); };
  window.bsHome = function () { return load(BS.blog, 1, ''); };
  window.bsRefresh = function () { return load(BS.blog, BS.start, BS.label); };
  window.bsPage = function (dir) { return load(BS.blog, dir === 'newer' ? Math.max(1, BS.start - PER) : BS.start + PER, BS.label); };
  window.bsLabel = function (term) { return load(BS.blog, 1, String(term || '')); };
  window.bsShowPost = function (i) { renderPost(+i); };
  window.bsBack = function () { if (BS.entries.length) { renderList(); ieStatus('Done'); } else window.bsHome(); };

  /* ---------- Routing: address bar + site buttons ---------- */
  const ROUTE = /^\s*(about:)?blogspot(:(main|aplus))?(\/label\/([^#]+))?(#post-(\d+))?\s*$/i;
  function route(addr) {
    const m = String(addr || '').match(ROUTE);
    if (!m) return false;
    const blog = (m[3] || 'main').toLowerCase();
    const label = m[5] ? decodeURIComponent(m[5]) : '';
    window.bsOpen(blog, 1, label);
    return true;
  }
  function stopOthers() { try { if (origNav) origNav('stop'); } catch (_) {} }

  const origGo = window.ieGo, origNav = window.ieNav, origSwitch = window.ieSwitchSite;
  window.ieGo = function () {
    const a = g('ie-address');
    if (a && ROUTE.test(a.value)) { stopOthers(); route(a.value); return; }
    if (BS.active) { BS.loadId++; showBlogspot(false); }
    if (typeof origGo === 'function') return origGo.apply(this, arguments);
  };
  window.ieSwitchSite = function (site) {
    if (String(site).toLowerCase() === 'blogspot') { stopOthers(); window.bsOpen(BS.blog, 1, ''); return; }
    if (BS.active) { BS.loadId++; showBlogspot(false); }
    if (typeof origSwitch === 'function') return origSwitch.apply(this, arguments);
  };
  window.ieNav = function (dir) {
    if (BS.active) {
      if (dir === 'refresh') { window.bsRefresh(); return; }
      if (dir === 'stop') { BS.loadId++; ieStatus('Stopped'); return; }
      if (dir === 'back' && BS.view === 'post') { window.bsBack(); return; }
      BS.loadId++; showBlogspot(false);
      /* the page before Blogspot is the current history entry, so "back" re-opens it */
      if (dir === 'back' && typeof origNav === 'function') return origNav('refresh');
    }
    if (typeof origNav === 'function') return origNav.apply(this, arguments);
  };

  /* ---------- Mount wrapper ---------- */
  if (typeof APPS !== 'undefined' && APPS.ie) {
    const prevMount = APPS.ie.mount;
    APPS.ie.mount = function () {
      try { if (typeof prevMount === 'function') prevMount.apply(this, arguments); } catch (e) { console.warn('ie mount', e); }
      BS.active = false; BS.view = 'list'; BS.entries = []; BS.labels = []; BS.start = 1; BS.label = '';
      try { ensureDom(); } catch (e) { console.warn('blogspot dom', e); }
      try {
        const prevCl = cl;
        cl = () => {
          try { if (prevCl) prevCl(); } catch (_) {}
          BS.loadId++; BS.active = false;
          BS.scripts.slice().forEach(s => { try { s.remove(); } catch (_) {} });
          BS.scripts = [];
        };
      } catch (_) {}
    };
  }
})();

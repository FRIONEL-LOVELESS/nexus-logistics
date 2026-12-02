/* =====================================================
   WEB MODULE: Internet Explorer (reader view), Moarzilla (Nexus Search),
   Wayback crawler, Dewey cataloguer, GPS weather.
   Keyless CORS APIs only: Wikipedia REST + Action API, archive.org
   Wayback availability (+ CDX when the browser allows it), DuckDuckGo
   Instant Answer, Open Library search, Open-Meteo.
   ===================================================== */
(function () {
  const g = (id) => document.getElementById(id);
  const AMP = '&' + 'amp;';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, AMP).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = () => { try { M_.t([880], 0.06, 'square', 0.03); } catch (_) {} };
  const vfsPut = (p, c) => { try { if (typeof VFS !== 'undefined') VFS.touch('C:', p, c); } catch (_) {} };
  const getJSON = async (url, ms) => {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), ms || 12000) : null;
    try {
      const r = await fetch(url, ctl ? { signal: ctl.signal } : {});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { if (t) clearTimeout(t); }
  };
  const getText = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); };
  const download = (name, text, type) => {
    try {
      const url = URL.createObjectURL(new Blob([text], { type: type || 'application/octet-stream' }));
      const a = document.createElement('a'); a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 4000);
      return true;
    } catch (e) { console.warn('download failed', e); return false; }
  };
  const stamp = () => new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const looksLikeUrl = (s) => /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(s.trim());
  const wikiTitleFromUrl = (s) => { const m = s.match(/wikipedia\.org\/wiki\/([^?#]+)/i); return m ? decodeURIComponent(m[1]) : null; };
  const OFFLINE = 'Network unreachable (offline, blocked, or rate-limited). Cached desktop content is still available.';

  /* ---------- Shared: Wikipedia + Wayback helpers ---------- */
  async function wikiSummary(title) {
    const d = await getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')));
    return { title: d.title, extract: d.extract || '', thumb: d.thumbnail ? d.thumbnail.source : '', url: d.content_urls ? d.content_urls.desktop.page : '', desc: d.description || '' };
  }
  async function wikiSearch(q, n) {
    const d = await getJSON('https://en.wikipedia.org/w/api.php?action=query' + '&list=search' + '&format=json' + '&origin=*' + '&srlimit=' + (n || 5) + '&srsearch=' + encodeURIComponent(q));
    return ((d.query && d.query.search) || []).map(r => ({ title: r.title, snippet: String(r.snippet || '').replace(/<[^>]*>/g, '') }));
  }
  async function wikiSections(title) {
    const html = await getText('https://en.wikipedia.org/api/rest_v1/page/mobile-html/' + encodeURIComponent(title.replace(/ /g, '_')));
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const out = [];
    doc.querySelectorAll('section').forEach(sec => {
      const h = sec.querySelector('h2, h3');
      const ps = [...sec.querySelectorAll(':scope > p')].map(p => p.textContent.replace(/\[\d+\]/g, '').trim()).filter(Boolean);
      if (ps.length) out.push({ h: h ? h.textContent.trim() : '', ps: ps.slice(0, 4) });
    });
    return out.slice(0, 10);
  }
  async function waybackClosest(url, ts) {
    const d = await getJSON('https://archive.org/wayback/available?url=' + encodeURIComponent(url) + (ts ? '&timestamp=' + ts : ''));
    const c = d.archived_snapshots && d.archived_snapshots.closest;
    return c && c.available ? { url: c.url.replace(/^http:/, 'https:'), ts: c.timestamp, status: c.status } : null;
  }
  const fmtTs = (ts) => ts ? ts.slice(0, 4) + '-' + ts.slice(4, 6) + '-' + ts.slice(6, 8) + ' ' + ts.slice(8, 10) + ':' + ts.slice(10, 12) : '?';

  /* =====================================================
     INTERNET EXPLORER
     ===================================================== */
  const IE = { hist: [], idx: -1, loadId: 0, yt: { i: 0, playing: false, cur: 0, dur: 0 }, onMsg: null };
  const YT_TRACKS = [
    { id: 'GAv1EwoRnec', title: 'XP: 25 Years Later (LGR Retrospective)', ch: 'LGR' },
    { id: 'V2uEpQpPG1E', title: 'Septerra Core Walkthrough - Part 1', ch: 'iHeartGaming' },
    { id: 'D4rtqvm3-QY', title: 'Septerra Core - First 80 Minutes', ch: "Wolfbane's Gaming Den" },
    { id: 'dvMOil5BLQY', title: 'title.wma - Origins of the XP Welcome Music', ch: 'Michael MJD' }
  ];
  const ieStatus = (t) => { const s = g('ie-status'); if (s) s.textContent = t; };
  function ieReader() {
    let r = g('ie-reader');
    if (!r) {
      const anchor = g('ie-site-mozilla');
      if (!anchor) return null;
      r = document.createElement('div');
      r.id = 'ie-reader'; r.className = 'hidden space-y-2 text-[12px] leading-relaxed overflow-y-auto max-h-[420px]';
      anchor.insertAdjacentElement('afterend', r);
    }
    return r;
  }
  function ieShow(which) {
    ['fandom', 'youtube', 'mozilla'].forEach(k => { const el = g('ie-site-' + k); if (el) el.classList.toggle('hidden', k !== which); });
    const r = ieReader(); if (r) r.classList.toggle('hidden', which !== 'reader');
  }
  function iePush(addr) {
    if (IE.hist[IE.idx] === addr) return;
    IE.hist = IE.hist.slice(0, IE.idx + 1); IE.hist.push(addr); IE.idx = IE.hist.length - 1;
  }
  async function ieOpen(addr, push) {
    addr = String(addr || '').trim() || 'about:fandom';
    const a = g('ie-address'); if (a) a.value = addr;
    if (push !== false) iePush(addr);
    const m = addr.match(/^about:(fandom|youtube|mozilla)$/i);
    if (m) { ieShowSite(m[1].toLowerCase()); return; }
    const r = ieReader(); if (!r) return;
    ieShow('reader');
    const id = ++IE.loadId;
    ieStatus('Opening ' + addr + '...');
    r.innerHTML = "<div class='p-3 text-slate-500 font-mono'>Loading reader view...</div>";
    try {
      const wt = wikiTitleFromUrl(addr);
      if (wt || !looksLikeUrl(addr)) {
        let title = wt;
        if (!title) { const hits = await wikiSearch(addr, 1); if (!hits.length) throw new Error('No article found for "' + addr + '"'); title = hits[0].title; }
        const s = await wikiSummary(title);
        if (id !== IE.loadId) return;
        r.innerHTML = "<div class='bg-[#ece9d8] border p-1 text-[10px] font-mono text-slate-600'>Reader View &bull; Source: Wikipedia (CC BY-SA)</div>" +
          "<div class='flex gap-3 items-start'>" + (s.thumb ? "<img src='" + esc(s.thumb) + "' alt='" + esc(s.title) + "' class='w-28 border rounded'>" : '') +
          "<div><h2 class='text-base font-bold text-blue-900'>" + esc(s.title) + "</h2><div class='text-[11px] italic text-slate-500'>" + esc(s.desc) + "</div><p class='mt-1'>" + esc(s.extract) + "</p></div></div>" +
          "<div id='ie-sections' class='text-slate-500 font-mono text-[10px]'>Loading full article...</div>" +
          (s.url ? "<a class='text-blue-700 underline text-[11px]' target='_blank' rel='noopener' href='" + esc(s.url) + "'>Open original page</a>" : '');
        ieStatus('Done: ' + s.title);
        say('Loaded article ' + s.title);
        xp(5, 'Read an article in Internet Explorer');
        try {
          const secs = await wikiSections(title);
          if (id !== IE.loadId) return;
          const box = g('ie-sections');
          if (box) { box.className = 'space-y-2'; box.innerHTML = secs.map(x => (x.h ? "<h3 class='font-bold text-slate-800 border-b'>" + esc(x.h) + '</h3>' : '') + x.ps.map(p => "<p>" + esc(p) + '</p>').join('')).join('') || ''; }
        } catch (_) { const box = g('ie-sections'); if (box) box.textContent = 'Full text unavailable; summary shown.'; }
      } else {
        const url = addr.replace(/^https?:\/\//i, '');
        const snap = await waybackClosest(url);
        if (id !== IE.loadId) return;
        if (!snap) {
          r.innerHTML = "<div class='p-3'><b>No archived copy found</b> for " + esc(url) + ". Try a topic name instead and it will open in reader view.</div>";
          ieStatus('No archive for ' + url); return;
        }
        r.innerHTML = "<div class='bg-[#ece9d8] border p-1 text-[10px] font-mono text-slate-600'>Archived copy from the Wayback Machine &bull; captured " + esc(fmtTs(snap.ts)) + "</div>" +
          "<iframe src='" + esc(snap.url) + "' sandbox='allow-same-origin' referrerpolicy='no-referrer' title='Archived page' class='w-full h-[340px] border bg-white'></iframe>" +
          "<a class='text-blue-700 underline text-[11px]' target='_blank' rel='noopener' href='" + esc(snap.url) + "'>Open archived copy in a new window</a>";
        ieStatus('Done (archive ' + fmtTs(snap.ts) + ')');
        say('Loaded archived copy of ' + url);
      }
    } catch (e) {
      if (id !== IE.loadId) return;
      r.innerHTML = "<div class='p-3 bg-amber-50 border border-amber-300 rounded'><b>Internet Explorer cannot display the webpage.</b><br>" + esc(e && e.message && !/fetch|network|abort/i.test(e.message) ? e.message : OFFLINE) + '</div>';
      ieStatus('Error');
    }
  }
  function ieShowSite(site) {
    IE.loadId++;
    ieShow(site);
    const a = g('ie-address'); if (a) a.value = 'about:' + site;
    if (site === 'youtube') ytEnsure();
    ieStatus('Done');
  }
  function ytEnsure() {
    if (g('yt-frame')) return;
    const cv = g('yt-canvas'); if (!cv) return;
    const f = document.createElement('iframe');
    f.id = 'yt-frame'; f.title = 'Video player'; f.className = 'w-full border border-slate-800 bg-black';
    f.style.aspectRatio = '16 / 9';
    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    f.setAttribute('allowfullscreen', '');
    cv.style.display = 'none';
    cv.insertAdjacentElement('afterend', f);
    ytLoadTrack(IE.yt.i, true);
  }
  const ytCmd = (func, args) => {
    const f = g('yt-frame');
    try { if (f && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (_) {}
  };
  const mmss = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function ytUpdateUi() {
    const b = g('yt-play-btn'); if (b) b.innerHTML = IE.yt.playing ? '&#10074;&#10074; Pause' : '&#9654; Play';
    const t = g('yt-time'); if (t) t.textContent = mmss(IE.yt.cur) + ' / ' + (IE.yt.dur ? mmss(IE.yt.dur) : '--:--');
  }
  function ytUpNext() {
    const box = g('yt-play-btn') && g('yt-play-btn').closest('.grid');
    if (!box) return;
    const side = box.querySelector('.space-y-1\\.5');
    if (!side) return;
    const cur = YT_TRACKS[IE.yt.i];
    side.innerHTML = "<div class='font-bold text-slate-800'>" + esc(cur.title) + "</div><div class='text-[10px] text-slate-500 font-mono'>" + esc(cur.ch) + " &bull; privacy-enhanced embed</div>" +
      "<div class='border-t pt-1 font-bold text-slate-800 text-[10px]'>Up Next:</div>" +
      YT_TRACKS.map((t, i) => i === IE.yt.i ? '' : "<div class='p-1 bg-slate-100 rounded border hover:bg-blue-50 cursor-pointer' onclick='ytLoadTrack(" + i + ")'><div class='font-bold text-blue-900'>" + esc(t.title) + "</div><div class='text-[9px] text-slate-500'>" + esc(t.ch) + '</div></div>').join('');
  }

  window.initIESites = function () {
    IE.hist = []; IE.idx = -1; IE.yt.playing = false; IE.yt.cur = 0; IE.yt.dur = 0;
    ieReader();
    const a = g('ie-address');
    if (a) a.addEventListener('keydown', e => { if (e.key === 'Enter') ieGo(); });
    IE.onMsg = (ev) => {
      if (!/youtube(-nocookie)?\.com$/.test(String(ev.origin).replace(/^https?:\/\/(www\.)?/, ''))) return;
      let d; try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (_) { return; }
      if (!d) return;
      if (d.event === 'onReady') { ytCmd('addEventListener', ['onStateChange']); }
      const info = d.info || {};
      if (d.event === 'onStateChange' || typeof info.playerState === 'number') {
        const st = d.event === 'onStateChange' ? d.info : info.playerState;
        if (st === 1) IE.yt.playing = true; else if (st === 2 || st === 0) IE.yt.playing = false;
      }
      if (typeof info.currentTime === 'number') IE.yt.cur = info.currentTime;
      if (typeof info.duration === 'number' && info.duration > 0) IE.yt.dur = info.duration;
      ytUpdateUi();
    };
    window.addEventListener('message', IE.onMsg);
    const prev = cl;
    cl = () => { try { if (prev) prev(); } catch (_) {} window.removeEventListener('message', IE.onMsg); IE.loadId++; };
    iePush('about:fandom');
    ieShowSite('fandom');
    ieStatus('Done. Type a topic or web address and press Go.');
  };
  window.ieGo = function () { const a = g('ie-address'); beep(); ieOpen(a ? a.value : 'about:fandom', true); };
  window.ieNav = function (dir) {
    if (dir === 'back') { if (IE.idx > 0) { IE.idx--; ieOpen(IE.hist[IE.idx], false); } else ieStatus('No previous page'); }
    else if (dir === 'fwd') { if (IE.idx < IE.hist.length - 1) { IE.idx++; ieOpen(IE.hist[IE.idx], false); } else ieStatus('No next page'); }
    else if (dir === 'stop') { IE.loadId++; ytCmd('pauseVideo'); ieStatus('Stopped'); }
    else if (dir === 'refresh') { ieOpen(IE.hist[IE.idx] || 'about:fandom', false); }
    else if (dir === 'home') { ieOpen('about:fandom', true); }
  };
  window.ieSwitchSite = function (site) { iePush('about:' + site); ieShowSite(site); say('Internet Explorer: ' + site); };
  window.ytLoadTrack = function (i, silent) {
    i = Math.max(0, Math.min(YT_TRACKS.length - 1, +i || 0));
    IE.yt.i = i; IE.yt.playing = !silent; IE.yt.cur = 0; IE.yt.dur = 0;
    if (!g('yt-frame')) { ytEnsure(); if (!g('yt-frame')) return; }
    const f = g('yt-frame');
    let origin = ''; try { origin = '&origin=' + encodeURIComponent(location.origin); } catch (_) {}
    f.src = 'https://www.youtube-nocookie.com/embed/' + YT_TRACKS[i].id + '?enablejsapi=1&rel=0&modestbranding=1&playsinline=1' + (silent ? '' : '&autoplay=1') + origin;
    f.onload = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'yt-frame' }), '*'); } catch (_) {} ytCmd('addEventListener', ['onStateChange']); };
    ytUpNext(); ytUpdateUi();
    if (!silent) { say('Playing ' + YT_TRACKS[i].title); xp(3, 'Watched a video'); }
  };
  window.ytTogglePlay = function () {
    if (!g('yt-frame')) { ytEnsure(); }
    IE.yt.playing = !IE.yt.playing;
    ytCmd(IE.yt.playing ? 'playVideo' : 'pauseVideo');
    ytUpdateUi();
    say(IE.yt.playing ? 'Play' : 'Pause');
  };

  /* =====================================================
     MOARZILLA (Nexus Search)
     ===================================================== */
  const MZ = { hist: [], idx: -1, ext: { ublock: true, dark: false }, lastQ: '' };
  function mzResults() {
    let r = g('mz-results');
    if (!r) {
      const p = g('mz-panel-yandex'); if (!p) return null;
      r = document.createElement('div');
      r.id = 'mz-results'; r.className = 'border rounded bg-white p-2 space-y-1.5 text-[11px] max-h-72 overflow-y-auto';
      r.setAttribute('aria-live', 'polite');
      p.firstElementChild ? p.firstElementChild.insertAdjacentElement('afterend', r) : p.appendChild(r);
    }
    return r;
  }
  function mzPush(entry) { MZ.hist = MZ.hist.slice(0, MZ.idx + 1); MZ.hist.push(entry); MZ.idx = MZ.hist.length - 1; }
  async function mzRunSearch(q) {
    q = String(q || '').trim(); if (!q) return;
    MZ.lastQ = q;
    mzSwitchTab('yandex');
    const r = mzResults(); if (!r) return;
    const u = g('fox-url'); if (u) u.value = 'nexus-search:' + q;
    r.innerHTML = "<div class='text-slate-500 font-mono'>Nexus Search: looking up &quot;" + esc(q) + '&quot;...</div>';
    const [ddg, wk] = await Promise.allSettled([
      getJSON('https://api.duckduckgo.com/?q=' + encodeURIComponent(q) + '&format=json&no_html=1&skip_disambig=1&t=nexus'),
      (async () => {
        let hits = await wikiSearch(q, 6);
        if (!hits.length) {
          const parts = q.split(/\s*(?:&|\band\b|,|;|\+)\s*/i).filter(x => x.length > 2);
          for (const p of parts.slice(0, 3)) { (await wikiSearch(p, 3)).forEach(h => { if (!hits.some(x => x.title === h.title)) hits.push(h); }); }
        }
        return hits;
      })()
    ]);
    let html = "<div class='font-bold text-slate-800 border-b pb-0.5'>Nexus Search results for &quot;" + esc(q) + '&quot;</div>';
    let any = false;
    if (ddg.status === 'fulfilled' && ddg.value) {
      const d = ddg.value;
      if (d.AbstractText) {
        any = true;
        html += "<div class='p-1.5 bg-pink-50 border border-pink-200 rounded'><div class='font-bold text-pink-900'>" + esc(d.Heading || q) + '</div><p>' + esc(d.AbstractText) + '</p>' +
          (d.AbstractURL ? "<a class='text-blue-700 underline' target='_blank' rel='noopener' href='" + esc(d.AbstractURL) + "'>" + esc(d.AbstractSource || 'Source') + '</a>' : '') + '</div>';
      } else if (d.Answer) { any = true; html += "<div class='p-1.5 bg-pink-50 border rounded'><b>Answer:</b> " + esc(typeof d.Answer === 'string' ? d.Answer : JSON.stringify(d.Answer)) + '</div>'; }
      const rel = (d.RelatedTopics || []).filter(t => t.Text && t.FirstURL).slice(0, 3);
      if (rel.length) { any = true; html += '<div><b>Related:</b><ul class="list-disc pl-4">' + rel.map(t => "<li><a class='text-blue-700 underline' target='_blank' rel='noopener' href='" + esc(t.FirstURL) + "'>" + esc(t.Text) + '</a></li>').join('') + '</ul></div>'; }
    }
    if (wk.status === 'fulfilled' && wk.value.length) {
      any = true;
      html += wk.value.map(h => "<div class='p-1 border-b'><a class='font-bold text-blue-800 underline cursor-pointer' target='_blank' rel='noopener' href='https://en.wikipedia.org/wiki/" + esc(encodeURIComponent(h.title.replace(/ /g, '_'))) + "'>" + esc(h.title) + "</a><div class='text-slate-600'>" + esc(h.snippet) + '...</div></div>').join('');
    }
    if (!any) html += "<div class='p-2 bg-amber-50 border border-amber-300 rounded'>" + (ddg.status === 'rejected' && wk.status === 'rejected' ? esc(OFFLINE) : 'No results. Try fewer or different words.') + '</div>';
    html += "<div class='text-[9px] text-slate-400 font-mono'>Sources: DuckDuckGo Instant Answer + Wikipedia</div>";
    r.innerHTML = html;
    say('Nexus Search finished for ' + q);
    xp(4, 'Searched with Nexus Search');
  }
  async function mzOpenUrl(url) {
    mzSwitchTab('yandex');
    const r = mzResults(); if (!r) return;
    const clean = url.replace(/^https?:\/\//i, '');
    r.innerHTML = "<div class='text-slate-500 font-mono'>Resolving " + esc(clean) + ' via the Wayback Machine...</div>';
    try {
      const s = await waybackClosest(clean);
      r.innerHTML = s
        ? "<div class='font-bold'>" + esc(clean) + "</div><div>Latest archived capture: " + esc(fmtTs(s.ts)) + "</div><div class='flex gap-2'><a class='text-blue-700 underline' target='_blank' rel='noopener' href='https://" + esc(clean) + "'>Open live site</a><a class='text-blue-700 underline' target='_blank' rel='noopener' href='" + esc(s.url) + "'>Open archived copy</a></div>"
        : "<div>No archive found. <a class='text-blue-700 underline' target='_blank' rel='noopener' href='https://" + esc(clean) + "'>Open live site</a></div>";
    } catch (_) { r.innerHTML = "<div class='p-2 bg-amber-50 border border-amber-300 rounded'>" + esc(OFFLINE) + '</div>'; }
  }
  function mzRoute(v, push) {
    v = String(v || '').trim();
    if (push !== false) mzPush(v);
    if (!v || /^about:/i.test(v)) {
      const u = g('fox-url'); if (u) u.value = v || 'about:yandex-dashboard';
      const map = { 'about:addons': 'addons', 'about:wayback': 'wayback' };
      mzSwitchTab(map[v.toLowerCase()] || 'yandex');
      if (!map[v.toLowerCase()]) { const r = g('mz-results'); if (r) r.remove(); }
      return;
    }
    if (/^nexus-search:/i.test(v)) return mzRunSearch(v.replace(/^nexus-search:/i, ''));
    if (looksLikeUrl(v)) return mzOpenUrl(v);
    return mzRunSearch(v);
  }
  if (typeof APPS !== 'undefined' && APPS.moarzilla) {
    APPS.moarzilla.mount = () => {
      MZ.hist = []; MZ.idx = -1;
      const sel = g('mz-search-engine');
      if (sel) sel.innerHTML = "<option value='nexus'>Nexus Search</option>";
      const q = g('yandex-query');
      if (q) { q.placeholder = 'Search with Nexus Search...'; q.addEventListener('keydown', e => { if (e.key === 'Enter') yandexSearch(); }); }
      const u = g('fox-url'); if (u) u.addEventListener('keydown', e => { if (e.key === 'Enter') foxGo(); });
      const ban = document.querySelector('#mz-panel-yandex .font-serif'); if (ban) ban.textContent = 'Nexus Search';
      const prev = cl;
      cl = () => { try { if (prev) prev(); } catch (_) {} const w = g('wc'); if (w) w.style.filter = ''; };
    };
  }
  window.foxGo = function () { const u = g('fox-url'); beep(); mzRoute(u ? u.value : 'about:yandex-dashboard', true); };
  window.mzNav = function (dir) {
    if (dir === 'back') { if (MZ.idx > 0) { MZ.idx--; mzRoute(MZ.hist[MZ.idx], false); } }
    else if (dir === 'fwd') { if (MZ.idx < MZ.hist.length - 1) { MZ.idx++; mzRoute(MZ.hist[MZ.idx], false); } }
    else { mzRoute(MZ.hist[MZ.idx] || (g('fox-url') || {}).value || 'about:yandex-dashboard', false); }
  };
  window.mzSwitchTab = function (tab) {
    ['yandex', 'addons', 'wayback'].forEach(k => {
      const p = g('mz-panel-' + k), b = g('mz-tab-' + k), on = k === tab;
      if (p) { p.classList.toggle('hidden', !on); p.classList.toggle('flex', on); }
      if (b) { b.className = on ? 'px-3 py-1 bg-white text-slate-900 font-bold rounded-t shadow flex items-center gap-1.5' : 'px-3 py-1 hover:bg-slate-700 rounded-t flex items-center gap-1'; }
    });
    const u = g('fox-url');
    if (u && tab !== 'yandex') u.value = 'about:' + tab;
  };
  window.mzToggleCopilot = function () {
    const d = g('mz-copilot-drawer'); if (!d) return;
    mzSwitchTab('yandex');
    const hid = d.classList.toggle('hidden');
    say('Assistant panel ' + (hid ? 'hidden' : 'shown'));
  };
  window.mzCopilotCmd = async function (cmd) {
    const t = g('mz-copilot-text'); if (!t) return;
    const out = (s) => { t.innerHTML = s; say(t.textContent.slice(0, 160)); };
    try {
      if (cmd === 'seo') {
        const d = document;
        const desc = d.querySelector('meta[name="description"]');
        const imgs = [...d.images], noAlt = imgs.filter(i => !i.alt).length;
        const links = d.links.length, h1 = d.querySelectorAll('h1').length;
        const issues = [];
        if (!d.title) issues.push('missing page title');
        if (!desc || !desc.content) issues.push('missing meta description');
        if (h1 !== 1) issues.push(h1 + ' H1 headings (aim for 1)');
        if (noAlt) issues.push(noAlt + ' images without alt text');
        out('<b>SEO audit of this page:</b> title &quot;' + esc(d.title || '(none)') + '&quot; (' + (d.title || '').length + ' chars), ' + links + ' links, ' + imgs.length + ' images. ' +
          (issues.length ? '<b>Fix:</b> ' + esc(issues.join('; ')) + '.' : 'No basic issues found.'));
      } else if (cmd === 'winlator') {
        const files = (typeof VFS !== 'undefined') ? Object.keys(VFS.d['C:'] || {}) : [];
        const iso = files.filter(f => /\.(iso|img)$/i.test(f));
        out('<b>Virtual drive C:</b> ' + files.length + ' entries' + (iso.length ? '; disc images: ' + esc(iso.join(', ')) : '; no disc images mounted yet') + '.');
        if (typeof APPS !== 'undefined' && APPS.winlator) setTimeout(() => openApp('winlator'), 1200);
      } else if (cmd === 'apk') {
        const scripts = document.scripts.length, res = (performance.getEntriesByType ? performance.getEntriesByType('resource') : []);
        const kb = Math.round(res.reduce((a, r) => a + (r.transferSize || 0), 0) / 1024);
        out('<b>Package scan of this page:</b> ' + scripts + ' script blocks, ' + res.length + ' loaded resources (~' + kb + ' KB transferred). ' +
          (typeof APPS !== 'undefined' ? Object.keys(APPS).length + ' desktop apps registered.' : ''));
      } else {
        let st = '';
        try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); st = ', storage used ' + Math.round((e.usage || 0) / 1024) + ' KB of ' + Math.round((e.quota || 0) / 1048576) + ' MB'; } } catch (_) {}
        const mem = navigator.deviceMemory ? ', ~' + navigator.deviceMemory + ' GB RAM' : '';
        out('<b>System health:</b> ' + (navigator.onLine ? 'online' : 'OFFLINE') + ', ' + (navigator.hardwareConcurrency || '?') + ' CPU threads' + mem + st + ', uptime ' + Math.round(performance.now() / 1000) + ' s.');
      }
      xp(2, 'Used the assistant');
    } catch (e) { out('Assistant could not finish that check.'); }
  };
  window.mzToggleExt = function (ext) {
    MZ.ext[ext] = !MZ.ext[ext];
    const on = MZ.ext[ext];
    if (ext === 'ublock') {
      const c = g('ublock-count');
      if (c) c.textContent = on ? 'Blocked: ' + (document.querySelectorAll('iframe, script[src]').length) + ' third-party items' : 'Paused';
    } else if (ext === 'dark') {
      const w = g('wc'); if (w) w.style.filter = on ? 'invert(0.9) hue-rotate(180deg) sepia(0.15)' : '';
    }
    const btn = [...document.querySelectorAll('#mz-panel-addons button')].find(b => (b.getAttribute('onclick') || '').indexOf("'" + ext + "'") > -1);
    const lab = btn && btn.closest('.p-2\\.5') && btn.closest('.p-2\\.5').querySelector('.text-emerald-600, .text-slate-400');
    if (lab) { lab.textContent = on ? 'ENABLED' : 'DISABLED'; lab.className = (on ? 'text-emerald-600' : 'text-slate-400') + ' font-mono text-[10px] font-bold'; }
    say(ext + ' extension ' + (on ? 'enabled' : 'disabled'));
  };
  window.makeWaybackSnapshot = function () {
    try {
      const clone = document.documentElement.cloneNode(true);
      clone.querySelectorAll('script, iframe, noscript').forEach(n => n.remove());
      const ov = clone.querySelector('#boot-screen'); if (ov) ov.style.display = 'none';
      const head = clone.querySelector('head');
      if (head) { const m = document.createElement('meta'); m.setAttribute('name', 'generator'); m.setAttribute('content', 'Nexus Wayback Portfolio ' + new Date().toISOString()); head.prepend(m); }
      const name = 'WAYBACK_PORTFOLIO_' + stamp() + '.HTML';
      const html = '<!DOCTYPE html>\n' + clone.outerHTML;
      vfsPut('PORTFOLIO/' + name, '[' + html.length + ' bytes]');
      if (download(name, html, 'text/html')) { say('Snapshot saved as ' + name); xp(10, 'Created a Wayback snapshot'); }
      const t = g('mz-copilot-text'); if (t) t.textContent = 'Saved ' + name + ' (' + Math.round(html.length / 1024) + ' KB, scripts removed).';
    } catch (e) { alert('Snapshot failed: ' + (e && e.message)); }
  };
  window.yandexSearch = function () { const q = g('yandex-query'); const v = q ? q.value : ''; mzPush('nexus-search:' + v); mzRunSearch(v); };

  /* =====================================================
     WAYBACK CRAWLER
     ===================================================== */
  const WB = { last: null };
  const WB_PRESETS = { winxp: 'winhistory.de', retro: 'textfiles.com' };
  const wbOut = (s, append) => { const o = g('wb-output'); if (!o) return; o.textContent = append ? o.textContent + '\n' + s : s; o.scrollTop = o.scrollHeight; };
  window.loadWaybackPreset = function (k) {
    const u = g('wb-url'); if (u) u.value = WB_PRESETS[k] || WB_PRESETS.winxp;
    wbOut('Preset loaded: ' + (WB_PRESETS[k] || WB_PRESETS.winxp) + '. Press Crawl Snapshot.');
  };
  window.runWaybackCrawl = async function () {
    const u = g('wb-url');
    let target = (u ? u.value : '').trim().replace(/^https?:\/\//i, '');
    if (!target || /^about:/i.test(target)) { target = WB_PRESETS.winxp; if (u) u.value = target; }
    const limit = 25;
    wbOut('[CRAWL] ' + target + ' (limit ' + limit + ')\n[CDX] querying capture index...');
    let rows = [], method = 'cdx';
    try {
      const d = await getJSON('https://web.archive.org/cdx/search/cdx?url=' + encodeURIComponent(target) + '&output=json&limit=' + limit + '&fl=timestamp,original,statuscode,mimetype,length&collapse=timestamp:6', 15000);
      rows = (d || []).slice(1).map(r => ({ ts: r[0], url: r[1], status: r[2], mime: r[3], len: r[4] }));
    } catch (_) {
      method = 'availability';
      wbOut('[CDX] index blocked by the browser; sampling one capture per year instead...', true);
      const now = new Date().getFullYear(), years = [];
      for (let y = 1997; y <= now; y += 2) years.push(y);
      const res = await Promise.allSettled(years.map(y => waybackClosest(target, y + '0701')));
      const seen = {};
      res.forEach(p => { if (p.status === 'fulfilled' && p.value && !seen[p.value.ts]) { seen[p.value.ts] = 1; rows.push({ ts: p.value.ts, url: p.value.url, status: p.value.status, mime: 'text/html', len: '' }); } });
      rows.sort((a, b) => a.ts.localeCompare(b.ts));
      if (!rows.length && res.every(p => p.status === 'rejected')) { wbOut('[ERROR] ' + OFFLINE, true); return; }
    }
    if (!rows.length) { wbOut('[DONE] No captures found for ' + target + '.', true); WB.last = { target, rows: [], method }; return; }
    WB.last = { target, method, crawled: new Date().toISOString(), rows: rows.map(r => Object.assign({}, r, { replay: 'https://web.archive.org/web/' + r.ts + '/' + (r.url.indexOf('web.archive.org') > -1 ? r.url.replace(/^.*?\/web\/\d+\//, '') : r.url) })) };
    wbOut(rows.map(r => fmtTs(r.ts) + '  [' + (r.status || '-') + ']  ' + (r.mime || '') + '  ' + r.url.replace(/^https?:\/\/web\.archive\.org\/web\/\d+\//, '')).join('\n'), true);
    wbOut('[DONE] ' + rows.length + ' captures (' + method + '), first ' + fmtTs(rows[0].ts) + ', last ' + fmtTs(rows[rows.length - 1].ts) + '. Export Portfolio saves them as JSON.', true);
    vfsPut('WAYBACK/' + target.replace(/[^a-z0-9.]/gi, '_').toUpperCase() + '.JSON', JSON.stringify(WB.last));
    say('Crawl finished: ' + rows.length + ' captures');
    xp(6, 'Crawled the Wayback Machine');
  };
  window.exportWaybackPortfolio = function () {
    if (!WB.last) { wbOut('Nothing to export yet. Run Crawl Snapshot first.'); return; }
    const name = 'WAYBACK_PORTFOLIO_' + WB.last.target.replace(/[^a-z0-9]/gi, '_') + '_' + stamp() + '.json';
    if (download(name, JSON.stringify(Object.assign({ generator: 'Nexus Wayback Crawler' }, WB.last), null, 2), 'application/json')) {
      wbOut('[EXPORT] Saved ' + name, true); say('Portfolio exported');
    }
  };

  /* =====================================================
     DEWEY CATALOGUER (Open Library)
     ===================================================== */
  const DEWEY_KEY = 'nx_dewey_catalog';
  const deweyLoad = () => { try { return JSON.parse(localStorage.getItem(DEWEY_KEY) || '[]'); } catch (_) { return []; } };
  const deweySave = (c) => { try { localStorage.setItem(DEWEY_KEY, JSON.stringify(c)); } catch (_) {} };
  const deweyLog = (s) => { const l = g('dewey-log'); if (l) l.textContent = s; say(s); };
  function cutter(author, title) {
    const surname = String(author || title || 'X').trim().split(/[\s,]+/).filter(Boolean);
    const name = (author ? surname[surname.length - 1] : surname[0] || 'X').toUpperCase().replace(/[^A-Z]/g, '') || 'X';
    const tbl = { A: 2, B: 3, C: 3, D: 3, E: 4, F: 4, G: 4, H: 5, I: 5, J: 5, K: 5, L: 6, M: 6, N: 6, O: 6, P: 7, Q: 7, R: 7, S: 8, T: 8, U: 8, V: 9, W: 9, X: 9, Y: 9, Z: 9 };
    const digits = name.slice(1, 3).split('').map(c => tbl[c] || 1).join('');
    const work = String(title || '').toLowerCase().replace(/^(the|a|an)\s+/, '').replace(/[^a-z]/g, '').charAt(0);
    return name.charAt(0) + digits + work;
  }
  window.deweyCommit = async function () {
    const nameEl = g('dc-name'), clsEl = g('dc-class'), cutEl = g('dc-cutter');
    const q = (nameEl ? nameEl.value : '').trim();
    if (!q) { deweyLog('[DEWEY] Enter a title or subject first.'); return; }
    deweyLog('[DEWEY] Looking up "' + q + '" in Open Library...');
    let rec = { query: q, title: q, author: '', ddc: '', lcc: '', year: '', olid: '', source: 'manual' };
    try {
      const d = await getJSON('https://openlibrary.org/search.json?q=' + encodeURIComponent(q) + '&limit=10&fields=key,title,author_name,ddc,lcc,first_publish_year');
      const docs = d.docs || [];
      const hit = docs.find(x => x.ddc && x.ddc.length) || docs[0];
      if (hit) {
        rec = { query: q, title: hit.title || q, author: (hit.author_name || [])[0] || '', ddc: (hit.ddc || [])[0] || '', lcc: (hit.lcc || [])[0] || '', year: hit.first_publish_year || '', olid: hit.key || '', source: 'Open Library' };
      }
    } catch (_) { rec.source = 'offline (manual entry)'; }
    const ddc = rec.ddc || (clsEl ? clsEl.value.split('/')[0].trim() : '') || '000';
    const ct = cutter(rec.author, rec.title);
    rec.ddc = ddc; rec.cutter = ct; rec.callNumber = ddc + ' ' + ct + (rec.year ? ' ' + rec.year : ''); rec.committed = new Date().toISOString();
    if (clsEl) clsEl.value = ddc + ' / ' + ct;
    if (cutEl) cutEl.value = ct + (rec.year ? '-' + rec.year : '');
    if (nameEl && rec.source === 'Open Library') nameEl.value = rec.title;
    const cat = deweyLoad().filter(x => x.callNumber !== rec.callNumber); cat.push(rec); deweySave(cat);
    vfsPut('DEWEY/' + ddc.replace(/[^0-9.]/g, '_') + '_' + ct + '.JSON', JSON.stringify(rec));
    deweyLog('[DEWEY] Committed ' + rec.callNumber + ' : ' + rec.title + (rec.author ? ' / ' + rec.author : '') + (rec.lcc ? ' (LCC ' + rec.lcc + ')' : '') + ' [' + rec.source + (rec.ddc === ddc && rec.source === 'Open Library' ? '' : '') + ']. Catalog: ' + cat.length + ' item(s). C:\\DEWEY\\');
    xp(5, 'Catalogued a title');
  };
  window.deweyExportImg = function () {
    const cat = deweyLoad();
    if (!cat.length) { deweyLog('[DEWEY] Catalog is empty. Commit a title first.'); return; }
    cat.sort((a, b) => String(a.callNumber).localeCompare(String(b.callNumber), undefined, { numeric: true }));
    const body = ['NEXUS DEWEY ARCHIVE IMAGE v1', 'Created: ' + new Date().toISOString(), 'Items: ' + cat.length, ''].concat(cat.map(r => [r.callNumber, r.title, r.author, r.lcc, r.olid ? 'https://openlibrary.org' + r.olid : ''].join('\t'))).join('\r\n') + '\r\n\r\nJSON:\r\n' + JSON.stringify(cat);
    const name = 'DEWEY_' + stamp() + '.IMG';
    if (download(name, body, 'application/octet-stream')) deweyLog('[DEWEY] Exported ' + cat.length + ' record(s) to ' + name);
  };

  /* =====================================================
     GPS WEATHER (Open-Meteo, no key)
     ===================================================== */
  const WMO = {
    0: ['Clear sky', '☀️'], 1: ['Mainly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'],
    45: ['Fog', '🌫️'], 48: ['Rime fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'],
    56: ['Freezing drizzle', '🌧️'], 57: ['Freezing drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'],
    66: ['Freezing rain', '🌧️'], 67: ['Freezing rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'], 77: ['Snow grains', '🌨️'],
    80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'], 82: ['Violent showers', '⛈️'], 85: ['Snow showers', '🌨️'], 86: ['Snow showers', '❄️'],
    95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm, hail', '⛈️'], 99: ['Thunderstorm, hail', '⛈️']
  };
  const compass = (deg) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((deg || 0) % 360) / 45) % 8];
  const fmtLat = (v) => Math.abs(v).toFixed(2) + '° ' + (v >= 0 ? 'N' : 'S');
  const fmtLon = (v) => Math.abs(v).toFixed(2) + '° ' + (v >= 0 ? 'E' : 'W');
  const setT = (id, t) => { const el = g(id); if (el) el.textContent = t; };
  const setRow = (label, t, cls) => {
    const wc = g('wc'); if (!wc) return;
    wc.querySelectorAll('.flex.justify-between').forEach(row => {
      const s = row.querySelectorAll('span');
      if (s.length === 2 && s[0].textContent.trim().indexOf(label) === 0) { s[1].textContent = t; if (cls) s[1].className = cls; }
    });
  };
  const getPos = () => new Promise((res) => {
    try {
      if (!navigator.geolocation) return res(null);
      navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }), () => res(null), { timeout: 8000, maximumAge: 600000 });
    } catch (_) { res(null); }
  });
  window.GPS_WEATHER = {
    lat: 36.16, lon: -86.78, temp: 0, hum: 0, pres: 0, wind: 0, windDir: '', cond: 'Unknown', icon: '❔', src: 'fallback', busy: false, updated: null,
    async refresh() {
      if (this.busy) return; this.busy = true;
      setT('sb-w-status', 'LOCATING'); 
      try {
        const pos = await getPos();
        if (pos) { this.lat = pos.lat; this.lon = pos.lon; this.src = 'GPS'; } else { this.lat = 36.16; this.lon = -86.78; this.src = 'Nashville (default)'; }
        setT('sb-w-status', 'FETCHING');
        const d = await getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + this.lat.toFixed(4) + '&longitude=' + this.lon.toFixed(4) +
          '&current=temperature_2m,relative_humidity_2m,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,is_day', 12000);
        const c = d.current || {};
        const w = WMO[c.weather_code] || ['Unknown', '❔'];
        let icon = w[1]; if (c.is_day === 0 && c.weather_code <= 1) icon = '🌙';
        Object.assign(this, { temp: +(+c.temperature_2m).toFixed(1), hum: c.relative_humidity_2m, pres: c.surface_pressure, wind: c.wind_speed_10m, windDir: compass(c.wind_direction_10m), cond: w[0], icon: icon, updated: new Date() });
        this.paint();
        setT('sb-w-status', 'LIVE');
        say('Weather: ' + this.temp + ' degrees Celsius, ' + this.cond);
      } catch (e) {
        setT('sb-w-status', 'OFFLINE');
        setT('sb-w-cond', 'Condition: weather service unreachable');
        setRow('Logistics Shipping Route', 'No live data (offline)', 'font-bold text-amber-700');
      } finally { this.busy = false; }
    },
    paint() {
      const f = +(this.temp * 9 / 5 + 32).toFixed(1);
      const coords = fmtLat(this.lat) + ', ' + fmtLon(this.lon);
      setT('sb-w-temp', this.temp + '°C / ' + f + '°F');
      setT('sb-w-icon', this.icon);
      setT('sb-w-coords', (this.src === 'GPS' ? 'GPS: ' : 'Default: ') + coords + (this.src === 'GPS' ? '' : ' (Nashville)'));
      setT('sb-w-cond', 'Condition: ' + this.cond + ' | Wind ' + Math.round(this.wind) + ' km/h ' + this.windDir);
      setT('sb-w-hum', 'Humidity: ' + this.hum + '% | Baro: ' + Math.round(this.pres) + ' hPa');
      setT('w-big-temp', this.temp + '°C');
      setT('w-big-f', f + '°F');
      setT('w-big-icon', this.icon);
      setT('w-coord-text', coords);
      setRow('Atmospheric Pressure', (+this.pres).toFixed(1) + ' hPa');
      setRow('Relative Humidity', this.hum + '%');
      setRow('Wind Vector', Math.round(this.wind) + ' km/h ' + this.windDir);
      const bad = /storm|heavy|freezing|snow|fog/i.test(this.cond) || this.wind > 50;
      setRow('Logistics Shipping Route', this.cond + (bad ? ' // Expect delays' : ' // Optimal'), 'font-bold ' + (bad ? 'text-red-700' : 'text-emerald-700'));
    }
  };
})();

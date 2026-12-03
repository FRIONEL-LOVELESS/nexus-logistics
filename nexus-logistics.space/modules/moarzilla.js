/* =====================================================
   MOARZILLA FIRAFOX 1.0 (loads AFTER web.js and blogspot.js)
   A browser shell: real multi-tab state (each tab has its own
   history + content), smart omnibox, start page with tiles,
   weather and a card feed, bookmarks bar, history, downloads,
   assistant side panel, light/dark theme.
   Default skin: Crystal Menu (deep-blue translucent RPG-menu
   windows, silver borders, gold labels). Classic skin toggle in
   about:addons (mzfToggleSkin, localStorage mzf_skin).
   Rendering: reader mode (Wikipedia REST), search (DuckDuckGo
   Instant Answer + Wikipedia), other URLs via the Wayback
   closest snapshot in a sandboxed iframe. Keyless CORS APIs only.
   Keeps the legacy globals: foxGo, mzNav, mzSwitchTab,
   mzToggleCopilot, mzCopilotCmd, mzToggleExt,
   makeWaybackSnapshot, yandexSearch.
   ===================================================== */
(function () {
  const g = (id) => document.getElementById(id);
  const AMP = '&' + 'amp;';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, AMP).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = () => { try { M_.t([740, 988], 0.05, 'triangle', 0.03); } catch (_) {} };
  const OFFLINE = 'The network could not be reached (offline, blocked, or rate-limited). Your tiles, bookmarks, history and downloads are still here.';
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  };
  async function getJSON(url, ms) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), ms || 12000) : null;
    try {
      const r = await fetch(url, ctl ? { signal: ctl.signal } : {});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { if (t) clearTimeout(t); }
  }
  async function getText(url) {
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text();
  }
  const looksLikeUrl = (s) => /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(String(s).trim());
  const wikiTitle = (s) => { const m = String(s).match(/wikipedia\.org\/wiki\/([^?#]+)/i); return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : null; };
  const wikiUrl = (t) => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(t).replace(/ /g, '_'));
  const fmtTs = (ts) => ts ? ts.slice(0, 4) + '-' + ts.slice(4, 6) + '-' + ts.slice(6, 8) + ' ' + ts.slice(8, 10) + ':' + ts.slice(10, 12) + ' UTC' : '?';
  const stamp = () => new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const host = (u) => { try { return new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname; } catch (_) { return u; } };

  /* ---------- Persistent state (reader-owned, localStorage only) ---------- */
  const DEFAULT_TILES = [
    { n: 'Wikipedia', u: 'https://en.wikipedia.org/wiki/Main_Page', i: '📚' },
    { n: 'Nexus Blog', u: 'about:blogspot', i: '📰' },
    { n: 'Internet Archive', u: 'https://archive.org', i: '🏛' },
    { n: 'Open Library', u: 'https://openlibrary.org', i: '📖' },
    { n: 'OpenStreetMap', u: 'https://www.openstreetmap.org', i: '🗺' },
    { n: 'Foundation', u: 'about:foundation', i: '🦖' },
    { n: 'Hacker News', u: 'https://news.ycombinator.com', i: '🧮' },
    { n: 'Engine', u: 'about:engine', i: '⚙' }
  ];
  const DEFAULT_BM = [
    { n: 'Home', u: 'about:home' },
    { n: 'Foundation', u: 'about:foundation' },
    { n: 'Nexus Blog', u: 'about:blogspot' },
    { n: 'History', u: 'about:history' }
  ];
  const MZF = {
    tabs: [], cur: 0, nid: 1, editTiles: false, blockFrames: false,
    theme: LS.get('mzf_theme', 'light'),
    skin: LS.get('mzf_skin', 'ffx'),
    tiles: LS.get('mzf_tiles', null) || DEFAULT_TILES.slice(),
    bm: LS.get('mzf_bm', null) || DEFAULT_BM.slice(),
    hist: LS.get('mzf_hist', []),
    dl: LS.get('mzf_dl', []),
    dlData: {}, feed: null, feedDay: '', blog: null, weather: null, alive: false
  };
  const saveTiles = () => LS.set('mzf_tiles', MZF.tiles);
  const saveBm = () => LS.set('mzf_bm', MZF.bm);
  const saveHist = () => LS.set('mzf_hist', MZF.hist.slice(0, 300));
  const saveDl = () => LS.set('mzf_dl', MZF.dl.slice(0, 100));

  function recordDownload(name, text, type) {
    let ok = false;
    try {
      const url = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
      const a = document.createElement('a'); a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 4000);
      ok = true;
    } catch (e) { console.warn('download failed', e); }
    MZF.dl.unshift({ name: name, size: String(text).length, ts: Date.now(), ok: ok });
    if (String(text).length < 400000) MZF.dlData[name] = { text: text, type: type };
    saveDl();
    status(ok ? 'Downloaded ' + name : 'Download blocked by the browser: ' + name);
    return ok;
  }

  /* ---------- Markdown (manifesto) ---------- */
  const MANIFESTO = "# The Moarzilla Foundation Manifesto\n\n*Version 1.0, adopted December 2, 2026. Nexus Logistics, Nashville, Tennessee.*\n\n> There is no knowledge without power.\n\n## Preamble\n\nMoarzilla Firafox began as a small browser shell inside a desktop that lives on a blog. It reads encyclopedias, opens public archives, and keeps its notes on the reader's own machine. It asks for no account and holds no keys. This manifesto sets down why it is built that way, and what anyone who carries the project forward agrees to protect.\n\nWe write it plainly so that it can be read by anyone, kept by anyone, and held against us if we fail it.\n\n## Article I. The Founding Truth\n\nThe old maxim says that knowledge is power. We hold that the reverse comes first: **there is no knowledge without power.**\n\nKnowledge that cannot be reached is inert. A library behind a locked door, an article behind a paywall, a record that exists only on a server that has gone dark: each holds information, but for the person standing outside, it holds nothing. Knowledge becomes real only when someone has the power to reach it, to keep it, and to act on it.\n\nBy power we do not mean dominion over others. We mean the ordinary, material means of knowing:\n\n- **Access**: an open door, a page that loads without a login, a source that does not ask who you are first.\n- **Energy**: electricity, a charged battery, the hours in a day left over after work and survival.\n- **Tools**: a device that works, software that runs on it, a browser that does not demand the newest machine.\n- **Literacy**: the ability to read, to search, to judge a source, and to be read to when reading is hard.\n- **A connection**: a signal, a library terminal, a public network, or an archive that remembers what the live web forgot.\n\nWhere any of these is missing, knowledge stops at the edge of the person who needs it. The work of this Foundation is therefore not only to share knowledge, but to distribute the power that makes knowing possible. Every design decision in Moarzilla is measured against one question: does this give the reader more power to know, or less?\n\n## Article II. Open Access Without Login\n\nNo feature essential to reading, searching, or learning shall require an account. A person may open Moarzilla and use it fully without giving a name, an email address, or a password.\n\n## Article III. The Reader Owns Their Data\n\nBookmarks, history, tiles, downloads, and preferences live in the reader's own browser storage. They are not sent to us, because we have nowhere to send them. The reader may view, export, or erase them at any time, and erasing them is final.\n\n## Article IV. No Keys Required\n\nMoarzilla draws only on public, keyless services: open encyclopedias, open weather data, open archives, and instant-answer endpoints that ask for nothing in return. If a source begins to demand a key, a login, or payment, it leaves the default set.\n\n## Article V. Transparency of Sources\n\nEvery result names where it came from. A summary is labeled as a summary; an archived page is labeled with the date it was captured. The reader always has a path to the original, so that nothing we show stands between them and the source.\n\n## Article VI. Accessibility Is Power\n\nA page that cannot be read aloud, navigated by keyboard, or seen in high contrast withholds power from the people who most need it. Accessibility is not a feature added at the end. It is part of the definition of working software.\n\n## Article VII. Offline Resilience\n\nNetworks fail, plans run out, and power goes down. Moarzilla must fail gently: it explains what is unreachable, keeps what it already has, and never loses the reader's own data because a server did not answer.\n\n## Article VIII. Public Archives as Memory\n\nThe live web forgets. Public archives remember. Moarzilla opens addresses through archived snapshots by default, both as a practical engine and as a statement of respect for the institutions that keep the record of the web for everyone.\n\n## Article IX. Honest Engineering Limits\n\nWe say what the software cannot do. A web page cannot embed a real browser engine. Moarzilla is a shell: it renders through reader mode and archived snapshots, and it credits the open engines that inspired it, Gecko from Mozilla and the Chromium project, without claiming to be either. Where a limit exists, we name it, and we offer a link to the real thing.\n\n## Article X. Community Stewardship\n\nThis project belongs to the people who use it and improve it. Contributions are judged by whether they serve the founding truth, not by who offers them. Those who maintain the project are stewards, not owners.\n\n## Charter of User Powers\n\nEvery person who uses Moarzilla holds these powers, and no update may remove them:\n\n1. The power to read, search, and learn without creating an account.\n2. The power to see where every piece of information came from.\n3. The power to open the original source in their own browser, at any time.\n4. The power to keep their bookmarks, history, tiles, and downloads on their own device.\n5. The power to erase all of that data, completely, whenever they choose.\n6. The power to use the software by keyboard, by screen reader, and in light or dark themes.\n7. The power to keep working, as far as possible, when the network is gone.\n8. The power to reach archived copies of pages the live web has lost.\n9. The power to be told the truth about what the software can and cannot do.\n10. The power to propose changes, and to have them weighed against this Charter.\n\n## Governance\n\nThe Foundation is stewarded by Nexus Logistics of Nashville, Tennessee, which maintains Moarzilla Firafox as part of the Nexus desktop. Changes to this manifesto are made in the open, with a new version number and date, and no change may narrow the Charter of User Powers. Where a proposed feature conflicts with an Article, the Article prevails until the manifesto itself is amended.\n\nDisputes are settled by returning to Article I. If a choice gives readers more power to reach, keep, and act on knowledge, it is the right choice. If it takes that power away, it is not, however convenient it may be.\n\n---\n\n*The Moarzilla Foundation Manifesto, Version 1.0. Dated December 2, 2026. Nexus Logistics, Nashville, TN.*\n\n*Moarzilla Firafox is an independent parody project. Mozilla and Chromium are credited as inspirations only; no affiliation is claimed.*\n";
  function md(src) {
    const inl = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
    const out = []; let list = null; let para = [];
    const flushP = () => { if (para.length) { out.push('<p>' + inl(para.join(' ')) + '</p>'); para = []; } };
    const flushL = () => { if (list) { out.push('<' + list.t + '>' + list.items.map(i => '<li>' + inl(i) + '</li>').join('') + '</' + list.t + '>'); list = null; } };
    String(src).split('\n').forEach(line => {
      const l = line.trim();
      let m;
      if (!l) { flushP(); flushL(); return; }
      if ((m = l.match(/^(#{1,3})\s+(.*)$/))) { flushP(); flushL(); const n = m[1].length; out.push('<h' + (n + 1) + '>' + inl(m[2]) + '</h' + (n + 1) + '>'); return; }
      if (l === '---') { flushP(); flushL(); out.push('<hr>'); return; }
      if ((m = l.match(/^>\s?(.*)$/))) { flushP(); flushL(); out.push('<blockquote>' + inl(m[1]) + '</blockquote>'); return; }
      if ((m = l.match(/^\d+\.\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ol') { flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); return; }
      if ((m = l.match(/^-\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ul') { flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); return; }
      flushL(); para.push(l);
    });
    flushP(); flushL();
    return out.join('');
  }

  /* ---------- Styles ---------- */
  const CSS = '#mzf{--bg:#f3f4f7;--card:#fff;--ink:#1f2330;--mut:#6b7280;--line:#e3e5ea;--acc:#ff3d2e;--acc2:#ffb020;--tab:#e7e9ee;--chip:#eef0f4;font:12px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg);border-radius:10px;overflow:hidden;border:1px solid var(--line)}' +
    '#mzf.mzf-dark{--bg:#17181c;--card:#23252b;--ink:#e9eaee;--mut:#9aa0ab;--line:#33363e;--tab:#202227;--chip:#2c2f36}' +
    '#mzf button{font:inherit;color:inherit;cursor:pointer}#mzf a{color:#2f6fed}#mzf.mzf-dark a{color:#8fb3ff}' +
    '#mzf .mzf-strip{display:flex;align-items:flex-end;gap:2px;padding:6px 8px 0;background:var(--tab);overflow-x:auto}' +
    '#mzf .mzf-tab{display:flex;align-items:center;gap:6px;max-width:190px;min-width:90px;padding:6px 8px 6px 12px;border-radius:12px 12px 0 0;background:transparent;border:0;white-space:nowrap}' +
    '#mzf .mzf-tab:hover{background:rgba(127,127,127,.12)}#mzf .mzf-tab.on{background:var(--card);box-shadow:0 -1px 3px rgba(0,0,0,.08);font-weight:600}' +
    '#mzf .mzf-tab .t{overflow:hidden;text-overflow:ellipsis;flex:1;text-align:left}#mzf .mzf-tab .x{border:0;background:none;border-radius:50%;width:18px;height:18px;line-height:16px;padding:0;opacity:.6}#mzf .mzf-tab .x:hover{background:rgba(127,127,127,.25);opacity:1}' +
    '#mzf .mzf-plus{border:0;background:none;font-size:18px;width:28px;height:28px;border-radius:50%;margin-bottom:2px}#mzf .mzf-plus:hover{background:rgba(127,127,127,.18)}' +
    '#mzf .mzf-bar{display:flex;gap:4px;align-items:center;padding:6px 8px;background:var(--card);border-bottom:1px solid var(--line)}' +
    '#mzf .mzf-ib{border:0;background:none;width:28px;height:28px;border-radius:50%;font-size:14px}#mzf .mzf-ib:hover{background:var(--chip)}#mzf .mzf-ib.on{color:var(--acc)}' +
    '#mzf .mzf-omni{flex:1;display:flex;align-items:center;background:var(--chip);border-radius:18px;padding:0 12px;border:1px solid transparent}#mzf .mzf-omni:focus-within{border-color:var(--acc);background:var(--card)}' +
    '#mzf .mzf-omni input{flex:1;border:0;background:transparent;color:var(--ink);padding:7px 6px;font:12px ui-monospace,Menlo,Consolas,monospace;outline:none}' +
    '#mzf .mzf-bm{display:flex;gap:4px;padding:3px 8px;background:var(--card);border-bottom:1px solid var(--line);overflow-x:auto;white-space:nowrap}' +
    '#mzf .mzf-bm button{border:0;background:none;padding:2px 8px;border-radius:10px;font-size:11px}#mzf .mzf-bm button:hover{background:var(--chip)}' +
    '#mzf .mzf-body{display:flex;min-height:300px}#mzf .mzf-view{flex:1;height:58vh;overflow-y:auto;background:var(--bg)}' +
    '#mzf .mzf-side{width:250px;border-left:1px solid var(--line);background:var(--card);padding:10px;display:flex;flex-direction:column;gap:8px;height:58vh;overflow-y:auto}#mzf .mzf-side.hid{display:none}' +
    '#mzf .mzf-status{padding:3px 10px;font:10px ui-monospace,monospace;color:var(--mut);background:var(--card);border-top:1px solid var(--line)}' +
    '#mzf .pg{max-width:760px;margin:0 auto;padding:18px 20px 28px}#mzf .card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px}' +
    '#mzf .logo{font:800 38px/1 Georgia,serif;letter-spacing:-1px;text-align:center;background:linear-gradient(90deg,var(--acc),var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent;margin:10px 0 4px}' +
    '#mzf .big{display:flex;max-width:560px;margin:10px auto 18px;border:2px solid var(--acc);border-radius:14px;overflow:hidden;background:var(--card)}#mzf .big input{flex:1;border:0;padding:11px 14px;font-size:14px;background:transparent;color:var(--ink);outline:none}#mzf .big button{border:0;background:var(--acc);color:#fff;font-weight:700;padding:0 18px}' +
    '#mzf .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}#mzf .tile{position:relative;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 6px;text-align:center;min-height:70px}#mzf .tile:hover{border-color:var(--acc)}' +
    '#mzf .tile .ic{font-size:22px;display:block}#mzf .tile .nm{font-size:11px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mzf .tile .del{position:absolute;top:2px;right:4px;border:0;background:none;color:var(--acc);font-weight:700}' +
    '#mzf .feed{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}#mzf .zc{cursor:pointer;display:flex;flex-direction:column;gap:6px;overflow:hidden;padding:0}#mzf .zc img{width:100%;height:120px;object-fit:cover;background:var(--chip)}#mzf .zc .in{padding:0 12px 12px}#mzf .zc:hover{border-color:var(--acc)}' +
    '#mzf .kick{font:700 10px system-ui;text-transform:uppercase;letter-spacing:.06em;color:var(--acc)}#mzf .mut{color:var(--mut)}#mzf h2{font-size:20px;font-weight:700;margin:6px 0}#mzf h3{font-size:15px;font-weight:700;margin:14px 0 4px}#mzf h4{font-size:13px;font-weight:700;margin:10px 0 2px}' +
    '#mzf .rd p{margin:0 0 9px;font:14px/1.65 Georgia,serif}#mzf .rd ol,#mzf .rd ul{margin:0 0 10px 20px;font:14px/1.6 Georgia,serif}#mzf .rd ol{list-style:decimal}#mzf .rd ul{list-style:disc}#mzf .rd blockquote{border-left:4px solid var(--acc);padding:4px 12px;margin:8px 0;font:italic 16px Georgia,serif}#mzf .rd hr{border:0;border-top:1px solid var(--line);margin:14px 0}' +
    '#mzf .row{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)}#mzf .btn{border:1px solid var(--line);background:var(--card);border-radius:8px;padding:3px 10px}#mzf .btn:hover{border-color:var(--acc)}#mzf .btn.pri{background:var(--acc);color:#fff;border-color:var(--acc)}' +
    '#mzf .res{padding:8px 0;border-bottom:1px solid var(--line)}#mzf .res .tt{font-size:14px;font-weight:600;color:#2f6fed;cursor:pointer;background:none;border:0;padding:0;text-align:left}#mzf.mzf-dark .res .tt{color:#8fb3ff}' +
    '#mzf iframe.snap{width:100%;height:50vh;border:1px solid var(--line);border-radius:8px;background:#fff}#mzf .warn{background:#fff7e6;color:#7a4b00;border:1px solid #ffd48a;border-radius:8px;padding:8px}' +
    '#mzf .rd img{max-width:100%;height:auto;border-radius:8px}#mzf .rd iframe{width:100%;aspect-ratio:16/9;height:auto;border:0}';

  /* ---------- Crystal Menu skin (default). Coloring only: layout rules stay in CSS above. ---------- */
  const FFX_CSS = [
    /* palette + fallbacks first, color-mix upgrade below */
    '#mzf.mzf-ffx{--ffx-top:#3a5bd0;--ffx-bot:#0e1c60;--ffx-hi-top:#6a8cff;--ffx-hi-bot:#2b46c0;--ffx-edge:#c9d6ff;--ffx-bevel:#081344;--ffx-gold:#ffe98a;--ffx-glow:#8fb4ff;--ffx-link:#a9dcff;--ffx-fire:rgba(170,255,230,.85);--ffx-a:.94;' +
      '--ffx-win:linear-gradient(180deg,rgba(58,91,208,var(--ffx-a)) 0%,rgba(14,28,96,var(--ffx-a)) 100%);' +
      '--ffx-win-hi:linear-gradient(180deg,rgba(106,140,255,.95) 0%,rgba(43,70,192,.95) 100%);' +
      '--ffx-well:rgba(5,12,52,.72);--ffx-line:rgba(201,214,255,.5);' +
      '--ffx-shadow:inset 0 0 0 1px var(--ffx-bevel),inset 0 1px 0 rgba(255,255,255,.28),0 3px 9px rgba(0,0,0,.5);' +
      '--bg:#0b1650;--card:#18288a;--ink:#fff;--mut:#c4d0f7;--line:var(--ffx-line);--acc:var(--ffx-gold);--acc2:#fff;--tab:#0e1c60;--chip:var(--ffx-well);' +
      'color:#fff;text-shadow:1px 1px 0 #000;position:relative;isolation:isolate;border:1px solid var(--ffx-edge);border-radius:8px;' +
      'background:radial-gradient(120% 60% at 50% -10%,rgba(150,180,255,.35),transparent 60%),linear-gradient(180deg,#22379f 0%,#0e1c60 55%,#050b33 100%);' +
      'box-shadow:inset 0 0 0 2px var(--ffx-bevel),inset 0 0 24px rgba(0,0,30,.55),0 8px 22px rgba(0,0,0,.55);scrollbar-color:var(--ffx-edge) #0a1550}',
    '#mzf.mzf-ffx.mzf-dark{--ffx-top:#253c96;--ffx-bot:#060c36;--ffx-hi-top:#4f6fe0;--ffx-hi-bot:#1c3092;--ffx-a:.95;' +
      '--ffx-win:linear-gradient(180deg,rgba(37,60,150,var(--ffx-a)) 0%,rgba(6,12,54,var(--ffx-a)) 100%);' +
      '--ffx-win-hi:linear-gradient(180deg,rgba(79,111,224,.95) 0%,rgba(28,48,146,.95) 100%);--bg:#050b33;--card:#0f1b66;' +
      'background:radial-gradient(120% 60% at 50% -10%,rgba(110,140,240,.25),transparent 60%),linear-gradient(180deg,#14246e 0%,#070e40 55%,#02051f 100%)}',
    '@supports (color:color-mix(in srgb,red 50%,blue)){#mzf.mzf-ffx,#mzf.mzf-ffx.mzf-dark{' +
      '--ffx-win:linear-gradient(180deg,color-mix(in srgb,var(--ffx-top) calc(var(--ffx-a) * 100%),transparent) 0%,color-mix(in srgb,var(--ffx-bot) calc(var(--ffx-a) * 100%),transparent) 100%);' +
      '--ffx-win-hi:linear-gradient(180deg,color-mix(in srgb,var(--ffx-hi-top) 95%,transparent),color-mix(in srgb,var(--ffx-hi-bot) 95%,transparent));' +
      '--ffx-line:color-mix(in srgb,var(--ffx-edge) 55%,transparent);--ffx-well:color-mix(in srgb,var(--ffx-bot) 70%,black 20%)}}',
    /* glass blur where supported: windows can be a bit more see-through */
    '@supports ((-webkit-backdrop-filter:blur(4px)) or (backdrop-filter:blur(4px))){#mzf.mzf-ffx{--ffx-a:.86}#mzf.mzf-ffx.mzf-dark{--ffx-a:.9}' +
      '#mzf.mzf-ffx :is(.card,.tile,.mzf-side,.mzf-bar,.big){-webkit-backdrop-filter:blur(6px) saturate(1.25);backdrop-filter:blur(6px) saturate(1.25)}}',
    /* the windows */
    '#mzf.mzf-ffx :is(.card,.tile,.mzf-side,.big){background:var(--ffx-win);border:1px solid var(--ffx-edge);border-radius:7px;box-shadow:var(--ffx-shadow);color:#fff}',
    '#mzf.mzf-ffx .mzf-side{border-width:0 0 0 1px;border-radius:0}',
    '#mzf.mzf-ffx .mzf-view{background:transparent}',
    '#mzf.mzf-ffx .mzf-strip{background:linear-gradient(180deg,#2a42b0 0%,#0d1a5c 100%);border-bottom:1px solid var(--ffx-edge);box-shadow:inset 0 -1px 0 var(--ffx-bevel)}',
    '#mzf.mzf-ffx .mzf-bar{background:var(--ffx-win);border-bottom:1px solid var(--ffx-edge);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -1px 0 var(--ffx-bevel)}',
    '#mzf.mzf-ffx .mzf-bm{background:linear-gradient(180deg,#14247a,#0b1652);border-bottom:1px solid var(--ffx-line)}',
    '#mzf.mzf-ffx .mzf-status{background:linear-gradient(180deg,#0e1c60,#060d3a);border-top:1px solid var(--ffx-edge);color:var(--ffx-gold)}',
    /* tabs + the pointing-hand selection cursor */
    '#mzf.mzf-ffx .mzf-tab{color:#dfe6ff;position:relative}',
    '#mzf.mzf-ffx .mzf-tab:hover{background:rgba(143,180,255,.18)}',
    '#mzf.mzf-ffx .mzf-tab.on{background:var(--ffx-win-hi);color:#fff;box-shadow:inset 0 0 0 1px var(--ffx-edge),inset 0 1px 0 rgba(255,255,255,.4),0 0 10px rgba(143,180,255,.85)}',
    '#mzf.mzf-ffx :is(.mzf-tab.on,.tile:is(:hover,:focus-within),.zc:is(:hover,:focus-visible))::before{content:"\\261E";position:absolute;left:0;top:50%;font-size:13px;line-height:1;color:#fff;text-shadow:1px 1px 0 #000,0 0 6px rgba(143,180,255,.9);pointer-events:none;transform:translateY(-50%);animation:mzfHand 1.1s ease-in-out infinite;z-index:2}',
    '#mzf.mzf-ffx :is(.tile,.zc){position:relative}#mzf.mzf-ffx :is(.tile,.zc)::before{top:12px;left:4px}',
    '@keyframes mzfHand{0%,100%{translate:0 0}50%{translate:2px 0}}',
    '#mzf.mzf-ffx .mzf-tab .x:hover,#mzf.mzf-ffx .mzf-plus:hover,#mzf.mzf-ffx .mzf-ib:hover,#mzf.mzf-ffx .mzf-bm button:hover{background:rgba(143,180,255,.28);box-shadow:0 0 6px rgba(143,180,255,.6)}',
    '#mzf.mzf-ffx .mzf-ib.on{color:var(--ffx-gold)}',
    /* address bar + inputs */
    '#mzf.mzf-ffx .mzf-omni{background:var(--ffx-well);border:1px solid var(--ffx-line);box-shadow:inset 0 1px 3px rgba(0,0,0,.6)}',
    '#mzf.mzf-ffx .mzf-omni:focus-within{background:var(--ffx-well);border-color:var(--ffx-gold);box-shadow:inset 0 1px 3px rgba(0,0,0,.6),0 0 8px rgba(255,233,138,.45)}',
    '#mzf.mzf-ffx :is(input,textarea,select){color:#fff;text-shadow:1px 1px 0 #000;caret-color:var(--ffx-gold)}',
    '#mzf.mzf-ffx :is(input,textarea)::placeholder{color:rgba(201,214,255,.7)}',
    '#mzf.mzf-ffx .big input{background:transparent}',
    '#mzf.mzf-ffx .big button{background:linear-gradient(180deg,#fff3b8,#ffe98a 45%,#d9b94a);color:#0e1c60;text-shadow:none;border-left:1px solid var(--ffx-edge)}',
    /* buttons */
    '#mzf.mzf-ffx .btn{background:linear-gradient(180deg,#4a6ce0,#1a2c88);border:1px solid var(--ffx-edge);border-radius:6px;color:#fff;box-shadow:inset 0 0 0 1px var(--ffx-bevel),inset 0 1px 0 rgba(255,255,255,.3)}',
    '#mzf.mzf-ffx input.btn{background:var(--ffx-well)}',
    '#mzf.mzf-ffx .btn:hover{border-color:#fff;box-shadow:inset 0 0 0 1px var(--ffx-bevel),0 0 8px rgba(143,180,255,.85)}',
    '#mzf.mzf-ffx .btn.pri{background:var(--ffx-win-hi);color:var(--ffx-gold);border-color:var(--ffx-gold)}',
    '#mzf.mzf-ffx :is(.tile,.zc):is(:hover,:focus-within){border-color:#fff;box-shadow:var(--ffx-shadow),0 0 12px rgba(143,180,255,.9)}',
    '#mzf.mzf-ffx .tile .del{color:var(--ffx-gold)}',
    /* text accents: gold labels, sky links */
    '#mzf.mzf-ffx a,#mzf.mzf-ffx.mzf-dark a,#mzf.mzf-ffx .res .tt,#mzf.mzf-ffx.mzf-dark .res .tt{color:var(--ffx-link)}',
    '#mzf.mzf-ffx a:hover,#mzf.mzf-ffx .res .tt:hover{color:#fff}',
    '#mzf.mzf-ffx :where(.kick,h3,h4,b,strong,.price,[data-price]){color:var(--ffx-gold)}#mzf.mzf-ffx h2{color:#fff}',
    '#mzf.mzf-ffx .mut{color:var(--mut)}',
    '#mzf.mzf-ffx .logo{background:linear-gradient(180deg,#fffbe6 0%,#ffe98a 50%,#c9a43c 100%);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(1px 1px 0 #000) drop-shadow(0 0 6px rgba(255,233,138,.35))}',
    '#mzf.mzf-ffx .rd blockquote{border-left-color:var(--ffx-gold);background:rgba(8,19,68,.45)}#mzf.mzf-ffx .rd hr,#mzf.mzf-ffx .row,#mzf.mzf-ffx .res{border-color:var(--ffx-line)}',
    '#mzf.mzf-ffx .warn{background:rgba(70,52,0,.55);color:#fff3c4;border-color:var(--ffx-gold)}',
    '#mzf.mzf-ffx iframe.snap{border-color:var(--ffx-edge);box-shadow:var(--ffx-shadow)}',
    '#mzf.mzf-ffx .zc img{background:var(--ffx-well)}',
    '#mzf.mzf-ffx ::selection{background:var(--ffx-gold);color:#0e1c60;text-shadow:none}',
    /* keyboard focus */
    '#mzf.mzf-ffx :is(button,input,select,textarea,[tabindex]):focus-visible{outline:2px solid var(--ffx-gold);outline-offset:1px;box-shadow:0 0 0 4px rgba(255,233,138,.25),0 0 10px rgba(143,180,255,.8)}',
    '#mzf.mzf-ffx:focus-visible{outline:none}',
    /* smooth color changes only */
    '#mzf.mzf-ffx :where(.btn,.tile,.zc,.mzf-tab,.mzf-ib,.mzf-plus,.mzf-omni,.mzf-bm button,a,.res .tt){transition:background-color .15s ease,border-color .2s ease,box-shadow .2s ease,color .15s ease}',
    /* pyreflies: one GPU-friendly layer, transform-only animation, sits under clicks */
    '#mzf.mzf-ffx::after{content:"";position:absolute;left:0;right:0;top:-100%;height:200%;pointer-events:none;z-index:3;opacity:.32;mix-blend-mode:screen;will-change:transform;' +
      'background-image:radial-gradient(1.5px 1.5px at 12% 18%,var(--ffx-fire),transparent 60%),radial-gradient(1px 1px at 68% 34%,#fff,transparent 60%),radial-gradient(2px 2px at 40% 72%,var(--ffx-fire),transparent 60%),radial-gradient(1px 1px at 88% 86%,#cfe0ff,transparent 60%),radial-gradient(1.5px 1.5px at 24% 92%,#fff6c8,transparent 60%);' +
      'background-size:260px 300px;background-repeat:repeat;animation:mzfPyre 26s linear infinite}',
    '@keyframes mzfPyre{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,50%,0)}}',
    '@media (prefers-reduced-motion:reduce){#mzf.mzf-ffx::after{animation:none}#mzf.mzf-ffx *,#mzf.mzf-ffx *::before{animation:none!important;transition:none!important}}',
    '@media (forced-colors:active){#mzf.mzf-ffx::after{display:none}#mzf.mzf-ffx *{text-shadow:none}}'
  ].join('');

  /* ---------- Shell HTML ---------- */
  const SHELL = '<div id="mzf" tabindex="-1">' +
    '<div class="mzf-strip" role="tablist" aria-label="Tabs"><div id="mzf-tabs" style="display:flex;gap:2px;align-items:flex-end"></div>' +
    '<button class="mzf-plus" title="New tab (Ctrl+T)" aria-label="New tab" onclick="mzfNewTab()">+</button></div>' +
    '<div class="mzf-bar">' +
    '<button class="mzf-ib" title="Back" aria-label="Back" onclick="mzNav(\'back\')">&#8592;</button>' +
    '<button class="mzf-ib" title="Forward" aria-label="Forward" onclick="mzNav(\'fwd\')">&#8594;</button>' +
    '<button class="mzf-ib" title="Reload" aria-label="Reload" onclick="mzNav(\'reload\')">&#8635;</button>' +
    '<button class="mzf-ib" title="Home" aria-label="Home" onclick="mzfGo(\'about:home\')">&#8962;</button>' +
    '<div class="mzf-omni"><span aria-hidden="true">🔎</span><input id="fox-url" list="mzf-sugg" aria-label="Search or enter address" placeholder="Search or enter address" autocomplete="off" onkeydown="if(event.key===\'Enter\'){foxGo()}"><datalist id="mzf-sugg"></datalist>' +
    '<button class="mzf-ib" id="mzf-star" title="Bookmark this page" aria-label="Bookmark this page" onclick="mzfBookmark()">☆</button></div>' +
    '<button class="mzf-ib" title="Assistant panel" aria-label="Assistant panel" onclick="mzToggleCopilot()">✨</button>' +
    '<button class="mzf-ib" title="History" aria-label="History" onclick="mzfGo(\'about:history\',true)">🕘</button>' +
    '<button class="mzf-ib" title="Downloads" aria-label="Downloads" onclick="mzfGo(\'about:downloads\',true)">⬇</button>' +
    '<button class="mzf-ib" title="Save page" aria-label="Save page" onclick="mzfSavePage()">💾</button>' +
    '<button class="mzf-ib" title="Light / dark theme" aria-label="Toggle theme" onclick="mzfToggleTheme()">🌓</button>' +
    '<button class="mzf-ib" title="About this engine" aria-label="About this engine" onclick="mzfGo(\'about:engine\',true)">ⓘ</button>' +
    '</div>' +
    '<div class="mzf-bm" id="mzf-bm" aria-label="Bookmarks bar"></div>' +
    '<div class="mzf-body"><div class="mzf-view" id="mzf-view" aria-live="polite"></div>' +
    '<aside class="mzf-side hid" id="mz-copilot-drawer" aria-label="Assistant">' +
    '<div style="display:flex;justify-content:space-between;align-items:center"><b>✨ Assistant</b><button class="mzf-ib" aria-label="Close assistant" onclick="mzToggleCopilot()">×</button></div>' +
    '<div id="mz-copilot-text" class="card" style="font-size:11px">Ask a question, summarize this tab, or run a quick check on this page.</div>' +
    '<div style="display:flex;gap:4px"><input id="mzf-ask" class="btn" style="flex:1;min-width:0;text-align:left" placeholder="Ask anything..." onkeydown="if(event.key===\'Enter\'){mzfAsk()}"><button class="btn pri" onclick="mzfAsk()">Ask</button></div>' +
    '<button class="btn" onclick="mzfSummarize()">Summarize this tab</button>' +
    '<button class="btn" onclick="mzCopilotCmd(\'seo\')">SEO audit of this site</button>' +
    '<button class="btn" onclick="mzCopilotCmd(\'apk\')">Page resource scan</button>' +
    '<button class="btn" onclick="mzCopilotCmd(\'winlator\')">Virtual drive C:</button>' +
    '<button class="btn" onclick="mzCopilotCmd(\'status\')">System health</button>' +
    '<button class="btn" onclick="makeWaybackSnapshot()">Save desktop snapshot</button>' +
    '</aside></div>' +
    '<div class="mzf-status" id="mzf-status">Moarzilla Firafox 1.0 ready</div>' +
    '</div>';

  const status = (t) => { const s = g('mzf-status'); if (s) s.textContent = t; };
  const curTab = () => MZF.tabs[MZF.cur];

  /* ---------- Tabs ---------- */
  function newTab(addr) {
    const t = { id: MZF.nid++, title: 'New Tab', icon: '🦖', addr: '', hist: [], idx: -1, html: '', scroll: 0, seq: 0 };
    MZF.tabs.push(t);
    return t;
  }
  function paintTabs() {
    const box = g('mzf-tabs'); if (!box) return;
    box.innerHTML = MZF.tabs.map((t, i) =>
      '<div class="mzf-tab' + (i === MZF.cur ? ' on' : '') + '" role="tab" aria-selected="' + (i === MZF.cur) + '" title="' + esc(t.title) + '">' +
      '<button style="border:0;background:none;display:flex;gap:6px;align-items:center;flex:1;min-width:0;padding:0" onclick="mzfSelectTab(' + i + ')"><span>' + esc(t.icon) + '</span><span class="t">' + esc(t.title) + '</span></button>' +
      '<button class="x" aria-label="Close tab" onclick="mzfCloseTab(' + i + ')">×</button></div>').join('');
  }
  function paintBm() {
    const b = g('mzf-bm'); if (!b) return;
    b.innerHTML = MZF.bm.length ? MZF.bm.map((x, i) => '<button data-u="' + esc(x.u) + '" title="' + esc(x.u) + '" onclick="mzfGo(this.dataset.u)" oncontextmenu="event.preventDefault();mzfRemoveBm(' + i + ')">' + esc(x.n) + '</button>').join('') : '<span class="mut" style="font-size:11px;padding:2px 8px">Bookmarks appear here. Use ☆ to add one; right-click a bookmark to remove it.</span>';
    const t = curTab(), s = g('mzf-star');
    if (s && t) { const on = MZF.bm.some(x => x.u === t.addr); s.textContent = on ? '★' : '☆'; s.classList.toggle('on', on); }
  }
  function paintSugg() {
    const d = g('mzf-sugg'); if (!d) return;
    const seen = {}; const items = [];
    MZF.bm.concat(MZF.hist).forEach(x => { if (x && x.u && !seen[x.u] && items.length < 40) { seen[x.u] = 1; items.push(x); } });
    ['about:home', 'about:foundation', 'about:engine', 'about:blogspot', 'about:history', 'about:downloads', 'about:addons', 'about:wayback'].forEach(u => { if (!seen[u]) items.push({ u: u, t: u }); });
    d.innerHTML = items.map(x => '<option value="' + esc(x.u) + '">' + esc(x.t || x.n || '') + '</option>').join('');
  }
  function paint() {
    const t = curTab(), v = g('mzf-view'); if (!t || !v) return;
    v.innerHTML = t.html;
    v.scrollTop = t.scroll || 0;
    const u = g('fox-url'); if (u && document.activeElement !== u) u.value = t.addr === 'about:home' ? '' : t.addr;
    paintTabs(); paintBm();
  }
  function setTabContent(t, seq, title, icon, html) {
    if (!MZF.alive || t.seq !== seq || MZF.tabs.indexOf(t) < 0) return false;
    t.title = title || t.addr; t.icon = icon || '🌐'; t.html = html;
    if (t === curTab()) paint();
    else paintTabs();
    return true;
  }

  /* ---------- Navigation ---------- */
  function normalize(v) {
    v = String(v == null ? '' : v).trim();
    if (!v) return 'about:home';
    if (/^nexus-search:/i.test(v)) return 'search:' + v.replace(/^nexus-search:/i, '');
    if (/^(about|search):/i.test(v)) return v.replace(/^about:yandex-dashboard$/i, 'about:home');
    if (/^https?:\/\//i.test(v)) return v;
    if (looksLikeUrl(v) && !/\s/.test(v)) return 'https://' + v;
    return 'search:' + v;
  }
  function navigate(t, addr, push) {
    addr = normalize(addr);
    if (push !== false) { t.hist = t.hist.slice(0, t.idx + 1); if (t.hist[t.idx] !== addr) t.hist.push(addr); t.idx = t.hist.length - 1; }
    t.addr = addr; t.scroll = 0;
    const seq = ++t.seq;
    const loading = '<div class="pg mut">Loading ' + esc(addr) + '...</div>';
    setTabContent(t, seq, 'Loading...', '⏳', loading);
    status('Opening ' + addr);
    Promise.resolve().then(() => render(addr, t, seq)).then(res => {
      if (!res) return;
      if (setTabContent(t, seq, res.title, res.icon, res.html)) {
        status('Done: ' + addr);
        if (!/^about:(history|downloads)$/.test(addr)) {
          MZF.hist = MZF.hist.filter(h => h.u !== addr);
          MZF.hist.unshift({ u: addr, t: res.title, ts: Date.now() }); saveHist(); paintSugg();
        }
        say((res.title || addr) + ' loaded');
      }
    }).catch(e => { console.warn('mzf render', e); setTabContent(t, seq, 'Problem loading page', '⚠', '<div class="pg"><div class="warn">' + esc(OFFLINE) + '</div></div>'); status('Failed: ' + addr); });
  }

  /* ---------- Renderers ---------- */
  async function render(addr, t, seq) {
    const a = addr.toLowerCase();
    if (a.indexOf('search:') === 0) return renderSearch(addr.slice(7).trim());
    if (a === 'about:home' || a === 'about:newtab' || a === 'about:blank') return renderHome(t, seq);
    if (a === 'about:foundation') return { title: 'Moarzilla Foundation', icon: '🦖', html: '<div class="pg rd"><div class="card" style="padding:18px 22px">' + md(MANIFESTO) + '</div><p class="mut" style="font:11px system-ui;margin-top:8px">This document is also kept as MOARZILLA-FOUNDATION.md in the Nexus docs folder.</p></div>' };
    if (a === 'about:engine') return renderEngine();
    if (a === 'about:history') return renderHistory();
    if (a === 'about:downloads') return renderDownloads();
    if (a === 'about:addons') return renderAddons();
    if (a === 'about:wayback') return renderWaybackPage();
    if (a.indexOf('about:blogspot') === 0) return renderBlog(addr);
    if (a.indexOf('about:') === 0) return { title: 'Page not found', icon: '❔', html: '<div class="pg"><h2>' + esc(addr) + ' is not a known page</h2><p class="mut">Try one of these:</p>' + ['about:home', 'about:foundation', 'about:engine', 'about:blogspot', 'about:history', 'about:downloads', 'about:addons', 'about:wayback'].map(u => '<button class="btn" style="margin:3px" data-u="' + u + '" onclick="mzfGo(this.dataset.u)">' + u + '</button>').join('') + '</div>' };
    const wt = wikiTitle(addr);
    if (wt) return renderReader(wt, addr);
    return renderSnapshot(addr);
  }

  function renderHome(t, seq) {
    const tiles = MZF.tiles.map((x, i) =>
      '<div class="tile">' + (MZF.editTiles ? '<button class="del" aria-label="Remove ' + esc(x.n) + '" onclick="mzfTileDel(' + i + ')">×</button>' : '') +
      '<button style="border:0;background:none;width:100%" data-u="' + esc(x.u) + '" title="' + esc(x.u) + '" onclick="' + (MZF.editTiles ? 'mzfTileEdit(' + i + ')' : 'mzfGo(this.dataset.u)') + '"><span class="ic">' + esc(x.i || '🌐') + '</span><span class="nm">' + esc(x.n) + '</span></button></div>').join('') +
      (MZF.editTiles ? '<div class="tile"><button style="border:0;background:none;width:100%;height:100%" onclick="mzfTileAdd()"><span class="ic">＋</span><span class="nm">Add tile</span></button></div>' : '');
    const html = '<div class="pg">' +
      '<div class="logo">Moarzilla</div><div class="mut" style="text-align:center;font-size:11px">Firafox 1.0 · no login, no keys, your data stays here</div>' +
      '<div class="big"><input id="mzf-home-q" aria-label="Search the web" placeholder="Search or type an address" onkeydown="if(event.key===\'Enter\'){yandexSearch()}"><button onclick="yandexSearch()">Search</button></div>' +
      '<div style="display:grid;grid-template-columns:1fr 200px;gap:10px;align-items:start">' +
      '<div><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span class="kick">Tiles</span><span>' +
      (MZF.editTiles ? '<button class="btn" onclick="mzfTileReset()">Reset</button> ' : '') +
      '<button class="btn" onclick="mzfTileEditMode()">' + (MZF.editTiles ? 'Done' : 'Edit') + '</button></span></div><div class="tiles">' + tiles + '</div></div>' +
      '<div class="card" id="mzf-weather">' + weatherHtml() + '</div></div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin:18px 0 8px"><span class="kick">Feed · from Wikipedia today</span><button class="btn" onclick="mzfRefreshFeed()">Refresh</button></div>' +
      '<div id="mzf-feed">' + (MZF.feed ? feedHtml(MZF.feed) : '<div class="mut">Loading the feed...</div>') + '</div></div>';
    if (!MZF.weather) loadWeather();
    const day = new Date().toISOString().slice(0, 10);
    if (!MZF.feed || MZF.feedDay !== day) loadFeed(day);
    return { title: 'New Tab', icon: '🦖', html: html };
  }
  function patchHome(id, html) {
    MZF.tabs.forEach(t => {
      if (t.addr !== 'about:home' || !t.html) return;
      const d = document.createElement('div'); d.innerHTML = t.html;
      const el = d.querySelector('#' + id); if (el) { el.innerHTML = html; t.html = d.innerHTML; }
    });
    const cur = curTab();
    if (cur && cur.addr === 'about:home') { const el = g(id); if (el) el.innerHTML = html; }
  }

  /* Weather tile: GPS_WEATHER if it already has a reading, else Open-Meteo directly */
  const WMO = { 0: ['Clear', '☀'], 1: ['Mainly clear', '🌤'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁'], 45: ['Fog', '🌫'], 48: ['Rime fog', '🌫'], 51: ['Light drizzle', '🌦'], 53: ['Drizzle', '🌦'], 55: ['Heavy drizzle', '🌧'], 61: ['Light rain', '🌦'], 63: ['Rain', '🌧'], 65: ['Heavy rain', '🌧'], 66: ['Freezing rain', '🌧'], 67: ['Freezing rain', '🌧'], 71: ['Light snow', '🌨'], 73: ['Snow', '🌨'], 75: ['Heavy snow', '❄'], 77: ['Snow grains', '🌨'], 80: ['Showers', '🌦'], 81: ['Showers', '🌧'], 82: ['Violent showers', '⛈'], 85: ['Snow showers', '🌨'], 86: ['Snow showers', '❄'], 95: ['Thunderstorm', '⛈'], 96: ['Thunderstorm, hail', '⛈'], 99: ['Thunderstorm, hail', '⛈'] };
  function weatherHtml() {
    const w = MZF.weather;
    if (!w) return '<span class="kick">Weather</span><div class="mut" style="margin-top:6px">Checking the sky...</div>';
    if (w.err) return '<span class="kick">Weather</span><div class="mut" style="margin-top:6px">Weather service unreachable right now.</div><button class="btn" style="margin-top:6px" onclick="mzfWeather()">Retry</button>';
    const f = Math.round(w.temp * 9 / 5 + 32);
    return '<span class="kick">Weather · ' + esc(w.place) + '</span><div style="display:flex;align-items:center;gap:8px;margin:6px 0"><span style="font-size:30px">' + esc(w.icon) + '</span><div><div style="font-size:22px;font-weight:700">' + f + '°F</div><div class="mut">' + Math.round(w.temp) + '°C · ' + esc(w.cond) + '</div></div></div>' +
      '<div class="mut" style="font-size:10px">Wind ' + Math.round(w.wind) + ' km/h · Open-Meteo</div><button class="btn" style="margin-top:6px" onclick="mzfWeather()">Refresh</button>';
  }
  async function loadWeather() {
    const GW = window.GPS_WEATHER || {};
    try {
      if (GW.updated && typeof GW.temp === 'number') {
        MZF.weather = { temp: GW.temp, cond: GW.cond, icon: GW.icon, wind: GW.wind || 0, place: GW.src === 'GPS' ? 'your location' : 'Nashville' };
      } else {
        const lat = typeof GW.lat === 'number' ? GW.lat : 36.16, lon = typeof GW.lon === 'number' ? GW.lon : -86.78;
        const d = await getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3) + '&current=temperature_2m,weather_code,wind_speed_10m,is_day', 10000);
        const c = d.current || {}; const w = WMO[c.weather_code] || ['Unknown', '❔'];
        MZF.weather = { temp: +c.temperature_2m, cond: w[0], icon: (c.is_day === 0 && c.weather_code <= 1) ? '🌙' : w[1], wind: +c.wind_speed_10m || 0, place: (GW.src === 'GPS') ? 'your location' : 'Nashville' };
      }
    } catch (_) { MZF.weather = { err: true }; }
    patchHome('mzf-weather', weatherHtml());
  }

  /* Card feed: Wikipedia featured content for today */
  function feedHtml(f) {
    if (f.err) return '<div class="warn">' + esc(OFFLINE) + '</div>';
    if (!f.cards.length) return '<div class="mut">Nothing in the feed today.</div>';
    return '<div class="feed">' + f.cards.map(c =>
      '<div class="card zc" role="link" tabindex="0" data-u="' + esc(wikiUrl(c.title)) + '" onclick="mzfGo(this.dataset.u)" onkeydown="if(event.key===\'Enter\'){mzfGo(this.dataset.u)}">' +
      (c.img ? '<img data-nx-allow="1" loading="lazy" src="' + esc(c.img) + '" alt="">' : '<div style="height:6px"></div>') +
      '<div class="in"><div class="kick">' + esc(c.kick) + '</div><div style="font-weight:700;font-size:13px">' + esc(c.title) + '</div><div class="mut" style="font-size:11px">' + esc(String(c.text || '').slice(0, 180)) + (String(c.text || '').length > 180 ? '...' : '') + '</div></div></div>').join('') + '</div>' +
      '<div class="mut" style="font-size:10px;margin-top:8px">Source: Wikipedia featured feed (CC BY-SA). Cards open in reader mode.</div>';
  }
  async function loadFeed(day) {
    MZF.feedDay = day;
    let f;
    try {
      const d = await getJSON('https://en.wikipedia.org/api/rest_v1/feed/featured/' + day.replace(/-/g, '/'), 12000);
      const cards = [];
      const pg = (p, kick) => p && p.titles ? { kick: kick, title: p.titles.normalized || p.title, text: p.extract || p.description || '', img: p.thumbnail ? p.thumbnail.source : '' } : null;
      if (d.tfa) cards.push(pg(d.tfa, 'Featured article'));
      (d.news || []).slice(0, 2).forEach(n => { const l = n.links && n.links[0]; if (l) { const c = pg(l, 'In the news'); c.text = String(n.story || '').replace(/<[^>]*>/g, ''); cards.push(c); } });
      ((d.mostread && d.mostread.articles) || []).slice(0, 8).forEach(p => cards.push(pg(p, 'Most read · ' + (p.views || 0).toLocaleString() + ' views')));
      (d.onthisday || []).slice(0, 2).forEach(o => { const l = o.pages && o.pages[0]; if (l) { const c = pg(l, 'On this day · ' + o.year); c.text = o.text; cards.push(c); } });
      if (d.image && d.image.title) cards.push({ kick: 'Picture of the day', title: d.image.title.replace(/^File:/, ''), text: d.image.description ? String(d.image.description.text || '').replace(/<[^>]*>/g, '') : '', img: d.image.thumbnail ? d.image.thumbnail.source : '' });
      f = { cards: cards.filter(Boolean) };
    } catch (_) { f = { err: true, cards: [] }; MZF.feedDay = ''; }
    MZF.feed = f;
    patchHome('mzf-feed', feedHtml(f));
  }

  /* Search: DuckDuckGo Instant Answer + Wikipedia search */
  async function renderSearch(q) {
    if (!q) return renderHome();
    const [ddg, wk] = await Promise.allSettled([
      getJSON('https://api.duckduckgo.com/?q=' + encodeURIComponent(q) + '&format=json&no_html=1&skip_disambig=1&t=moarzilla', 10000),
      getJSON('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=8&srsearch=' + encodeURIComponent(q), 10000)
    ]);
    let html = '<div class="pg"><div class="mut" style="margin-bottom:6px">Results for</div><h2>' + esc(q) + '</h2>';
    let any = false;
    if (ddg.status === 'fulfilled' && ddg.value) {
      const d = ddg.value;
      if (d.AbstractText) {
        any = true;
        html += '<div class="card" style="margin:8px 0">' + (d.Image ? '<img data-nx-allow="1" src="' + esc(/^https?:/.test(d.Image) ? d.Image : 'https://duckduckgo.com' + d.Image) + '" alt="" style="float:right;max-width:90px;max-height:90px;margin-left:8px;border-radius:8px">' : '') +
          '<div class="kick">Instant answer</div><div style="font-weight:700;font-size:14px">' + esc(d.Heading || q) + '</div><p>' + esc(d.AbstractText) + '</p>' +
          (d.AbstractURL ? '<div style="clear:both;font-size:11px">Source: <a target="_blank" rel="noopener" href="' + esc(d.AbstractURL) + '">' + esc(d.AbstractSource || host(d.AbstractURL)) + '</a></div>' : '') + '</div>';
      } else if (d.Answer) { any = true; html += '<div class="card" style="margin:8px 0"><div class="kick">Answer</div>' + esc(typeof d.Answer === 'string' ? d.Answer : JSON.stringify(d.Answer)) + '</div>'; }
      const rel = (d.RelatedTopics || []).filter(x => x.Text).slice(0, 4);
      if (rel.length) { any = true; html += '<div style="margin:6px 0"><span class="kick">Related</span> ' + rel.map(x => '<button class="btn" style="margin:2px" data-u="' + esc('search:' + x.Text.split(' - ')[0].slice(0, 80)) + '" onclick="mzfGo(this.dataset.u)">' + esc(x.Text.split(' - ')[0].slice(0, 60)) + '</button>').join('') + '</div>'; }
    }
    const hits = wk.status === 'fulfilled' && wk.value && wk.value.query ? wk.value.query.search || [] : [];
    if (hits.length) {
      any = true;
      html += hits.map(h => '<div class="res"><button class="tt" data-u="' + esc(wikiUrl(h.title)) + '" onclick="mzfGo(this.dataset.u)">' + esc(h.title) + '</button>' +
        '<div class="mut" style="font-size:10px">en.wikipedia.org · opens in reader mode</div><div>' + esc(String(h.snippet || '').replace(/<[^>]*>/g, '')) + '...</div></div>').join('');
    }
    if (!any) html += '<div class="warn" style="margin-top:8px">' + (ddg.status === 'rejected' && wk.status === 'rejected' ? esc(OFFLINE) : 'No results. Try fewer or different words.') + '</div>';
    html += '<p class="mut" style="font-size:10px;margin-top:10px">Sources: DuckDuckGo Instant Answer and Wikipedia search. Open in your real browser: <a target="_blank" rel="noopener" href="https://duckduckgo.com/?q=' + esc(encodeURIComponent(q)) + '">DuckDuckGo</a> · <a target="_blank" rel="noopener" href="https://en.wikipedia.org/w/index.php?search=' + esc(encodeURIComponent(q)) + '">Wikipedia</a></p></div>';
    xp(3, 'Searched in Moarzilla');
    return { title: q + ' - Search', icon: '🔎', html: html };
  }

  /* Reader mode: Wikipedia summary + sections */
  async function renderReader(title, addr) {
    let sum = null, secs = [];
    try { sum = await getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')), 10000); } catch (_) {}
    try {
      const html = await getText('https://en.wikipedia.org/api/rest_v1/page/mobile-html/' + encodeURIComponent(title.replace(/ /g, '_')));
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('section').forEach(sec => {
        const h = sec.querySelector('h2, h3');
        const ps = [...sec.querySelectorAll(':scope > p')].map(p => p.textContent.replace(/\[\d+\]/g, '').trim()).filter(Boolean);
        if (ps.length) secs.push({ h: h ? h.textContent.trim() : '', ps: ps.slice(0, 5) });
      });
      secs = secs.slice(0, 12);
    } catch (_) {}
    if (!sum && !secs.length) return { title: title, icon: '⚠', html: '<div class="pg"><h2>' + esc(title) + '</h2><div class="warn">' + esc(OFFLINE) + '</div><p><a target="_blank" rel="noopener" href="' + esc(addr) + '">Open in real browser</a></p></div>' };
    const t = (sum && sum.title) || title;
    let html = '<div class="pg rd"><div class="card" style="padding:18px 22px"><div class="kick">Reader mode · Wikipedia</div><h2 style="font:700 24px Georgia,serif">' + esc(t) + '</h2>' +
      (sum && sum.description ? '<div class="mut" style="margin-bottom:8px">' + esc(sum.description) + '</div>' : '') +
      (sum && sum.thumbnail ? '<img data-nx-allow="1" src="' + esc(sum.thumbnail.source) + '" alt="' + esc(t) + '" style="float:right;max-width:160px;margin:0 0 8px 12px">' : '');
    if (secs.length) html += secs.map(s => (s.h ? '<h3>' + esc(s.h) + '</h3>' : '') + s.ps.map(p => '<p>' + esc(p) + '</p>').join('')).join('');
    else html += '<p>' + esc(sum.extract || '') + '</p>';
    html += '<div style="clear:both;border-top:1px solid var(--line);padding-top:8px;font:11px system-ui" class="mut">Text from Wikipedia, CC BY-SA. <a target="_blank" rel="noopener" href="' + esc(wikiUrl(t)) + '">Open in real browser</a> · <button class="btn" onclick="mzfSavePage()">Save article</button></div></div></div>';
    xp(2, 'Read an article in Moarzilla');
    return { title: t, icon: '📖', html: html };
  }

  /* Other URLs: Wayback closest snapshot in a sandboxed iframe */
  async function renderSnapshot(addr) {
    const clean = addr.replace(/^https?:\/\//i, '');
    const live = /^https?:/i.test(addr) ? addr : 'https://' + clean;
    const head = '<div class="pg" style="max-width:none;padding:10px 14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
      '<div><b>' + esc(host(live)) + '</b>';
    try {
      const d = await getJSON('https://archive.org/wayback/available?url=' + encodeURIComponent(clean), 12000);
      const c = d.archived_snapshots && d.archived_snapshots.closest;
      if (c && c.available) {
        const snap = c.url.replace(/^http:/, 'https:');
        const frame = MZF.blockFrames
          ? '<div class="warn">Snapshot frames are switched off in about:addons. Use the links above.</div>'
          : '<iframe class="snap" data-nx-allow="1" sandbox="allow-scripts allow-same-origin allow-popups allow-forms" referrerpolicy="no-referrer" loading="lazy" title="Archived snapshot of ' + esc(host(live)) + '" src="' + esc(snap) + '"></iframe>';
        return { title: host(live) + ' (archived)', icon: '🏛', html: head + ' <span class="mut">archived capture from ' + esc(fmtTs(c.timestamp)) + '</span></div><div style="display:flex;gap:6px"><a class="btn" target="_blank" rel="noopener" href="' + esc(live) + '">Open in real browser</a><a class="btn" target="_blank" rel="noopener" href="' + esc(snap) + '">Open archived copy</a></div></div>' +
          frame + '<div class="mut" style="font-size:10px;margin-top:4px">Rendered from the Internet Archive Wayback Machine, not the live site. See about:engine for why.</div></div>' };
      }
      return { title: host(live), icon: '🌐', html: head + '</div><a class="btn" target="_blank" rel="noopener" href="' + esc(live) + '">Open in real browser</a></div><div class="card">The Wayback Machine has no archived copy of this address yet, so Moarzilla cannot show it here. Open it in your real browser, or <a target="_blank" rel="noopener" href="https://web.archive.org/save/' + esc(live) + '">ask the archive to save it</a>.</div></div>' };
    } catch (_) {
      return { title: host(live), icon: '⚠', html: head + '</div><a class="btn" target="_blank" rel="noopener" href="' + esc(live) + '">Open in real browser</a></div><div class="warn">' + esc(OFFLINE) + '</div></div>' };
    }
  }

  function renderEngine() {
    const html = '<div class="pg rd"><div class="card" style="padding:18px 22px"><div class="kick">about:engine</div><h2 style="font:700 22px Georgia,serif">How Moarzilla Firafox actually works</h2>' +
      '<p>Moarzilla Firafox is a browser <b>shell</b>, not a browser engine. A web page cannot embed a real rendering engine such as Gecko or Blink, and browsers do not let one page load and control arbitrary other sites. So Moarzilla does three honest things instead:</p>' +
      '<ol><li><b>Search</b> calls the DuckDuckGo Instant Answer API and Wikipedia search, both free, keyless and open to pages like this one.</li>' +
      '<li><b>Articles</b> open in reader mode through the Wikipedia REST API: clean text, no trackers, sources credited.</li>' +
      '<li><b>Other addresses</b> open as the closest archived snapshot from the Internet Archive Wayback Machine, inside a sandboxed frame, with a link to open the live page in your real browser.</li></ol>' +
      '<p>Tabs, history, bookmarks, tiles, downloads and the theme are real and are stored only in this browser (localStorage). Nothing is sent to Nexus Logistics, and there is no account to create.</p>' +
      '<h3>Limits</h3><ul><li>Live pages, logins, forms and web apps do not run here; use "Open in real browser".</li><li>Snapshots can be old, and some sites refuse to be framed even from the archive.</li><li>Downloads are files Moarzilla makes itself (saved pages, articles, desktop snapshots).</li></ul>' +
      '<h3>Credits</h3><p>Moarzilla Firafox is an independent parody. Its look and ideas are inspired by Mozilla and its Gecko engine and by the open-source Chromium project. They are credited as inspirations only; no affiliation is claimed and none of their code runs here.</p>' +
      '<p class="mut" style="font:11px system-ui">User agent of the real browser hosting this page: ' + esc(navigator.userAgent || 'unknown') + '</p></div></div>';
    return { title: 'About the engine', icon: '⚙', html: html };
  }
  function renderHistory() {
    const rows = MZF.hist.slice(0, 200).map(h => '<div class="row"><button class="tt" style="border:0;background:none;text-align:left;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" data-u="' + esc(h.u) + '" onclick="mzfGo(this.dataset.u)"><b>' + esc(h.t || h.u) + '</b> <span class="mut">' + esc(h.u) + '</span></button><span class="mut" style="font-size:10px;white-space:nowrap">' + esc(new Date(h.ts).toLocaleString()) + '</span></div>').join('');
    return { title: 'History', icon: '🕘', html: '<div class="pg"><div style="display:flex;justify-content:space-between;align-items:center"><h2>History</h2><button class="btn" onclick="mzfHistClear()">Clear history</button></div><p class="mut">Kept only in this browser. Each tab also keeps its own back/forward list.</p>' + (rows || '<div class="card mut">No history yet.</div>') + '</div>' };
  }
  function renderDownloads() {
    const rows = MZF.dl.map(d => '<div class="row"><div style="min-width:0"><b>' + esc(d.name) + '</b><div class="mut" style="font-size:10px">' + Math.max(1, Math.round(d.size / 1024)) + ' KB · ' + esc(new Date(d.ts).toLocaleString()) + (d.ok ? '' : ' · blocked') + '</div></div>' +
      (MZF.dlData[d.name] ? '<button class="btn" data-n="' + esc(d.name) + '" onclick="mzfDlAgain(this.dataset.n)">Download again</button>' : '<span class="mut" style="font-size:10px">from an earlier session</span>') + '</div>').join('');
    return { title: 'Downloads', icon: '⬇', html: '<div class="pg"><div style="display:flex;justify-content:space-between;align-items:center"><h2>Downloads</h2><button class="btn" onclick="mzfDlClear()">Clear list</button></div><p class="mut">Files saved from Moarzilla: pages (💾), articles, and desktop snapshots. The list lives in this browser only.</p>' + (rows || '<div class="card mut">No downloads yet. Use 💾 on any page.</div>') + '</div>' };
  }
  function renderAddons() {
    const row = (k, name, desc, on) => '<div class="card" style="margin:8px 0;display:flex;justify-content:space-between;gap:10px;align-items:center"><div><b>' + name + '</b><div class="mut">' + desc + '</div></div><button class="btn' + (on ? ' pri' : '') + '" onclick="mzToggleExt(\'' + k + '\')">' + (on ? 'On' : 'Off') + '</button></div>';
    return { title: 'Add-ons', icon: '🧩', html: '<div class="pg"><h2>Add-ons</h2>' +
      row('ublock', 'Frame blocker', 'Show archived pages as links only, without loading the snapshot frame. Saves data on slow connections.', MZF.blockFrames) +
      row('dark', 'Night theme', 'Dark colors for the whole browser shell and reader mode.', MZF.theme === 'dark') +
      row('classic', 'Classic look', 'Use the original light and dark Moarzilla colors instead of the default Crystal Menu look (deep-blue windows, gold labels).', MZF.skin === 'classic') + '</div>' };
  }
  function renderWaybackPage() {
    return { title: 'Wayback tools', icon: '🏛', html: '<div class="pg"><h2>Wayback tools</h2><div class="card" style="margin:8px 0"><b>Open any address from the archive</b><p class="mut">Type an address in the omnibox and Moarzilla loads its closest archived snapshot.</p></div>' +
      '<div class="card"><b>Desktop snapshot</b><p class="mut">Save this whole Nexus desktop as a standalone HTML file (scripts removed). It is added to Downloads.</p><button class="btn pri" onclick="makeWaybackSnapshot()">Generate snapshot file</button></div></div>' };
  }

  /* about:blogspot: the blog's own feed rendered inline */
  function blogJsonp() {
    return new Promise((resolve, reject) => {
      const cb = 'MZF_BLOG_CB_' + Date.now().toString(36);
      const s = document.createElement('script'); let done = false;
      const fin = () => { done = true; window[cb] = function () {}; try { s.remove(); } catch (_) {} };
      const timer = setTimeout(() => { if (!done) { fin(); reject(new Error('timeout')); } }, 12000);
      window[cb] = (d) => { clearTimeout(timer); fin(); d && d.feed ? resolve(d) : reject(new Error('bad feed')); };
      s.onerror = () => { clearTimeout(timer); if (!done) { fin(); reject(new Error('network')); } };
      s.src = 'https://nexus-logistics.blogspot.com/feeds/posts/default?alt=json-in-script' + '&max-results=15' + '&callback=' + cb;
      document.head.appendChild(s);
    });
  }
  async function loadBlog() {
    let d;
    try {
      const r = await fetch('/feeds/posts/default?alt=json' + '&max-results=15', { credentials: 'same-origin' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      d = await r.json(); if (!d || !d.feed) throw new Error('not a feed');
    } catch (_) { d = await blogJsonp(); }
    return {
      title: (d.feed.title && d.feed.title.$t) || 'Nexus Logistics',
      posts: (d.feed.entry || []).map(e => {
        const alt = (e.link || []).find(l => l.rel === 'alternate');
        let th = e.media$thumbnail && e.media$thumbnail.url ? e.media$thumbnail.url.replace(/^http:/, 'https:').replace(/\/s72-c(-[a-z0-9]+)?\//i, '/s600/').replace(/=s72-c$/, '=s600') : '';
        return { title: (e.title && e.title.$t) || '(untitled)', date: (e.published && e.published.$t) || '', url: alt ? alt.href : '', html: (e.content && e.content.$t) || (e.summary && e.summary.$t) || '', labels: (e.category || []).map(c => c.term), thumb: th };
      })
    };
  }
  function cleanHtml(html) {
    const t = document.createElement('template'); t.innerHTML = String(html || '');
    const root = t.content;
    root.querySelectorAll('script,noscript,style,link,meta,base,object,embed,form').forEach(n => n.remove());
    root.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => {
      const n = a.name.toLowerCase();
      if (n.indexOf('on') === 0 || n === 'srcdoc' || (/^(href|src|action)$/.test(n) && /^\s*(javascript|vbscript|data:text)/i.test(a.value))) el.removeAttribute(a.name);
    }));
    root.querySelectorAll('iframe').forEach(f => {
      const src = f.getAttribute('src') || '';
      if (!/^(https?:)?\/\/(www\.)?(youtube(-nocookie)?\.com|youtu\.be|(draft\.)?blogger\.com\/video)/i.test(src)) { f.remove(); return; }
      if (/^\/\//.test(src)) f.setAttribute('src', 'https:' + src);
      f.setAttribute('data-nx-allow', '1'); f.removeAttribute('width'); f.removeAttribute('height'); f.setAttribute('allowfullscreen', '');
    });
    root.querySelectorAll('img').forEach(im => { const s = im.getAttribute('src') || ''; if (/^http:/i.test(s)) im.setAttribute('src', s.replace(/^http:/i, 'https:')); im.setAttribute('loading', 'lazy'); im.setAttribute('data-nx-allow', '1'); if (!im.getAttribute('alt')) im.setAttribute('alt', 'Post image'); });
    root.querySelectorAll('a[href]').forEach(a => { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); });
    return t.innerHTML;
  }
  const dateOf = (s) => { try { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (_) { return ''; } };
  async function renderBlog(addr) {
    const m = addr.match(/#(\d+)$/);
    if (!MZF.blog || !m) {
      try { MZF.blog = await loadBlog(); }
      catch (_) { return { title: 'Nexus Blog', icon: '📰', html: '<div class="pg"><h2>Nexus Logistics blog</h2><div class="warn">The blog feed could not be loaded from here. It loads when this desktop runs on the blog itself.</div><p><a target="_blank" rel="noopener" href="https://nexus-logistics.blogspot.com/">Open the blog in your real browser</a></p></div>' }; }
    }
    const B = MZF.blog;
    if (m) {
      const p = B.posts[+m[1]];
      if (!p) return { title: 'Post not found', icon: '📰', html: '<div class="pg"><div class="warn">That post is not in the loaded feed.</div><button class="btn" onclick="mzfGo(\'about:blogspot\')">Back to the blog</button></div>' };
      return { title: p.title, icon: '📰', html: '<div class="pg rd"><button class="btn" onclick="mzNav(\'back\')">&#8592; All posts</button><div class="card" style="padding:18px 22px;margin-top:8px"><div class="kick">' + esc(dateOf(p.date)) + '</div><h2 style="font:700 24px Georgia,serif">' + esc(p.title) + '</h2><div style="font:14px/1.65 Georgia,serif">' + cleanHtml(p.html) + '</div>' +
        '<div class="mut" style="border-top:1px solid var(--line);margin-top:10px;padding-top:8px;font:11px system-ui">' + (p.labels.length ? 'Labels: ' + esc(p.labels.join(', ')) + ' · ' : '') + (p.url ? '<a target="_blank" rel="noopener" href="' + esc(p.url) + '">Open in real browser</a>' : '') + '</div></div></div>' };
    }
    const txt = (h) => { const d = document.createElement('div'); d.innerHTML = String(h).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
    const cards = B.posts.map((p, i) => '<div class="card zc" role="link" tabindex="0" data-u="about:blogspot#' + i + '" onclick="mzfGo(this.dataset.u)" onkeydown="if(event.key===\'Enter\'){mzfGo(this.dataset.u)}">' +
      (p.thumb ? '<img data-nx-allow="1" loading="lazy" src="' + esc(p.thumb) + '" alt="">' : '<div style="height:6px"></div>') +
      '<div class="in"><div class="kick">' + esc(dateOf(p.date)) + '</div><div style="font-weight:700;font-size:13px">' + esc(p.title) + '</div><div class="mut" style="font-size:11px">' + esc(txt(p.html).slice(0, 160)) + '...</div></div></div>').join('');
    return { title: B.title, icon: '📰', html: '<div class="pg"><h2>' + esc(B.title) + '</h2><p class="mut">Latest posts from the blog feed.</p>' + (cards ? '<div class="feed">' + cards + '</div>' : '<div class="card mut">No posts yet.</div>') + '</div>' };
  }

  /* ---------- APP ---------- */
  function mount() {
    MZF.alive = true; MZF.tabs = []; MZF.cur = 0;
    const st = document.createElement('style'); st.id = 'mzf-css'; st.textContent = CSS + FFX_CSS;
    const root = g('mzf');
    if (root) { root.insertAdjacentElement('afterbegin', st); root.classList.toggle('mzf-dark', MZF.theme === 'dark'); root.classList.toggle('mzf-ffx', MZF.skin !== 'classic'); }
    const t = newTab(); paintBm(); paintSugg(); navigate(t, 'about:home');
    if (root) root.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 't') { e.preventDefault(); window.mzfNewTab(); }
      else if (k === 'w') { e.preventDefault(); window.mzfCloseTab(MZF.cur); }
      else if (k === 'l') { e.preventDefault(); const u = g('fox-url'); if (u) { u.focus(); u.select(); } }
    });
    const prev = cl;
    cl = () => { try { if (prev) prev(); } catch (_) {} MZF.alive = false; MZF.tabs.forEach(x => x.seq++); };
    say('Moarzilla Firafox ready. Type in the address bar to search or open a page.');
  }
  if (typeof APPS !== 'undefined') {
    APPS.moarzilla = { l: 'Moarzilla', t: 'Moarzilla Firafox 1.0', h: SHELL, mount: mount };
    try {
      document.querySelectorAll('button[onclick]').forEach(b => {
        const oc = b.getAttribute('onclick') || '';
        if (/openApp\(\s*["']moarzilla["']\s*\)/.test(oc) && b.closest('#ml, #all-progs-menu')) { const s = b.querySelector('span'); if (s) s.textContent = 'Moarzilla Firafox 1.0'; }
      });
    } catch (_) {}
  }

  /* ---------- Globals: tabs, tiles, bookmarks, data ---------- */
  window.mzfGo = function (addr, newTabToo) {
    if (!MZF.alive || !MZF.tabs.length) return;
    beep();
    if (newTabToo) { const t = newTab(); MZF.cur = MZF.tabs.length - 1; navigate(t, addr); return; }
    const c = curTab(); const v = g('mzf-view'); if (v) c.scroll = v.scrollTop;
    navigate(c, addr);
  };
  window.mzfNewTab = function (addr) {
    if (!MZF.alive) return;
    const v = g('mzf-view'), c = curTab(); if (v && c) c.scroll = v.scrollTop;
    const t = newTab(); MZF.cur = MZF.tabs.length - 1; navigate(t, addr || 'about:home');
    const u = g('fox-url'); if (u) u.focus();
    say('New tab');
  };
  window.mzfSelectTab = function (i) {
    if (!MZF.tabs[i]) return;
    const v = g('mzf-view'), c = curTab(); if (v && c) c.scroll = v.scrollTop;
    MZF.cur = i; paint(); say('Tab ' + (i + 1) + ': ' + MZF.tabs[i].title);
  };
  window.mzfCloseTab = function (i) {
    if (!MZF.tabs[i]) return;
    MZF.tabs[i].seq++;
    MZF.tabs.splice(i, 1);
    if (!MZF.tabs.length) { const t = newTab(); MZF.cur = 0; navigate(t, 'about:home'); return; }
    if (MZF.cur >= MZF.tabs.length) MZF.cur = MZF.tabs.length - 1;
    else if (i < MZF.cur) MZF.cur--;
    paint();
  };
  window.mzfBookmark = function () {
    const t = curTab(); if (!t) return;
    const i = MZF.bm.findIndex(x => x.u === t.addr);
    if (i >= 0) { MZF.bm.splice(i, 1); status('Bookmark removed'); }
    else { MZF.bm.push({ n: String(t.title || t.addr).slice(0, 28), u: t.addr }); status('Bookmarked ' + t.addr); }
    saveBm(); paintBm(); paintSugg();
  };
  window.mzfRemoveBm = function (i) {
    const b = MZF.bm[i]; if (!b) return;
    if (confirm('Remove bookmark "' + b.n + '"?')) { MZF.bm.splice(i, 1); saveBm(); paintBm(); paintSugg(); }
  };
  window.mzfToggleSkin = function () {
    MZF.skin = MZF.skin === 'classic' ? 'ffx' : 'classic'; LS.set('mzf_skin', MZF.skin);
    const r = g('mzf'); if (r) r.classList.toggle('mzf-ffx', MZF.skin !== 'classic');
    say(MZF.skin === 'classic' ? 'Classic look' : 'Crystal Menu look');
  };
  window.mzfToggleTheme = function () {
    MZF.theme = MZF.theme === 'dark' ? 'light' : 'dark'; LS.set('mzf_theme', MZF.theme);
    const r = g('mzf'); if (r) r.classList.toggle('mzf-dark', MZF.theme === 'dark');
    say(MZF.theme + ' theme');
    const c = curTab(); if (c && c.addr === 'about:addons') navigate(c, 'about:addons', false);
  };
  const rehome = () => { MZF.tabs.forEach(t => { if (t.addr === 'about:home') navigate(t, 'about:home', false); }); };
  window.mzfTileEditMode = function () { MZF.editTiles = !MZF.editTiles; rehome(); };
  window.mzfTileAdd = function () {
    const u = prompt('Tile address (a web address or about: page):', 'https://'); if (!u || !u.trim() || u.trim() === 'https://') return;
    const n = prompt('Tile name:', host(u.trim()).replace(/^www\./, '')) || host(u.trim());
    MZF.tiles.push({ n: n.slice(0, 24), u: normalize(u), i: '🌐' }); saveTiles(); rehome();
  };
  window.mzfTileEdit = function (i) {
    const x = MZF.tiles[i]; if (!x) return;
    const n = prompt('Tile name:', x.n); if (n == null) return;
    const u = prompt('Tile address:', x.u); if (u == null) return;
    const ic = prompt('Tile icon (one emoji):', x.i || '🌐');
    MZF.tiles[i] = { n: (n || x.n).slice(0, 24), u: normalize(u || x.u), i: (ic || x.i || '🌐').slice(0, 4) }; saveTiles(); rehome();
  };
  window.mzfTileDel = function (i) { MZF.tiles.splice(i, 1); saveTiles(); rehome(); };
  window.mzfTileReset = function () { if (confirm('Reset tiles to the defaults?')) { MZF.tiles = DEFAULT_TILES.slice(); saveTiles(); rehome(); } };
  window.mzfRefreshFeed = function () { MZF.feed = null; MZF.feedDay = ''; patchHome('mzf-feed', '<div class="mut">Loading the feed...</div>'); loadFeed(new Date().toISOString().slice(0, 10)); };
  window.mzfWeather = function () { MZF.weather = null; patchHome('mzf-weather', weatherHtml()); loadWeather(); };
  window.mzfHistClear = function () { if (!confirm('Clear all browsing history? Tab back/forward lists are kept.')) return; MZF.hist = []; saveHist(); paintSugg(); const c = curTab(); if (c) navigate(c, 'about:history', false); say('History cleared'); };
  window.mzfDlClear = function () { MZF.dl = []; MZF.dlData = {}; saveDl(); const c = curTab(); if (c) navigate(c, 'about:downloads', false); };
  window.mzfDlAgain = function (name) { const d = MZF.dlData[name]; if (!d) return; recordDownload(name, d.text, d.type); };
  window.mzfSavePage = function () {
    const t = curTab(), v = g('mzf-view'); if (!t || !v) return;
    const safe = String(t.title || 'page').replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').slice(0, 40) || 'page';
    const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(t.title) + '</title><style>body{font:15px/1.6 Georgia,serif;max-width:760px;margin:30px auto;padding:0 16px}img{max-width:100%}iframe,button{display:none}</style></head><body><p style="font:12px sans-serif;color:#666">Saved from Moarzilla Firafox: ' + esc(t.addr) + ' on ' + esc(new Date().toLocaleString()) + '</p>' + v.innerHTML + '</body></html>';
    recordDownload('MOARZILLA_' + safe + '_' + stamp() + '.html', html, 'text/html');
    xp(3, 'Saved a page');
  };

  /* ---------- Assistant ---------- */
  const panelOut = (h) => { const t = g('mz-copilot-text'); if (t) { t.innerHTML = h; say(t.textContent.slice(0, 160)); } };
  const openSide = () => { const d = g('mz-copilot-drawer'); if (d) d.classList.remove('hid'); };
  window.mzfAsk = async function (q) {
    const i = g('mzf-ask'); q = String(q || (i ? i.value : '')).trim(); if (!q) return;
    openSide(); panelOut('Looking up &quot;' + esc(q) + '&quot;...');
    try {
      const d = await getJSON('https://api.duckduckgo.com/?q=' + encodeURIComponent(q) + '&format=json&no_html=1&skip_disambig=1&t=moarzilla', 10000);
      if (d.AbstractText) return panelOut('<b>' + esc(d.Heading || q) + '</b><p>' + esc(d.AbstractText.slice(0, 600)) + '</p><span class="mut">Source: ' + esc(d.AbstractSource || 'DuckDuckGo') + '</span>');
      if (d.Answer) return panelOut('<b>Answer:</b> ' + esc(typeof d.Answer === 'string' ? d.Answer : JSON.stringify(d.Answer)));
    } catch (_) {}
    try {
      const s = await getJSON('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=1&srsearch=' + encodeURIComponent(q), 10000);
      const h = s.query && s.query.search && s.query.search[0];
      if (h) {
        const sum = await getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(h.title.replace(/ /g, '_')), 10000);
        return panelOut('<b>' + esc(sum.title) + '</b><p>' + esc(String(sum.extract || '').slice(0, 600)) + '</p><button class="btn" data-u="' + esc(wikiUrl(sum.title)) + '" onclick="mzfGo(this.dataset.u,true)">Open in a new tab</button> <span class="mut">Source: Wikipedia</span>');
      }
      panelOut('No direct answer found. <button class="btn" data-u="' + esc('search:' + q) + '" onclick="mzfGo(this.dataset.u,true)">Search in a new tab</button>');
    } catch (_) { panelOut(esc(OFFLINE)); }
  };
  window.mzfSummarize = function () {
    openSide();
    const v = g('mzf-view'); const text = v ? (v.innerText || v.textContent || '').replace(/\s+/g, ' ').trim() : '';
    if (!text) return panelOut('This tab has no text to summarize.');
    const sents = text.match(/[^.!?]{25,}[.!?]/g) || [text.slice(0, 300)];
    const words = text.split(' ').length;
    panelOut('<b>Summary of this tab</b> (' + words.toLocaleString() + ' words, about ' + Math.max(1, Math.round(words / 230)) + ' min read):<ul style="list-style:disc;margin-left:16px">' + sents.slice(0, 3).map(s => '<li>' + esc(s.trim()) + '</li>').join('') + '</ul><span class="mut">Extractive summary: the first key sentences on the page, nothing invented.</span>');
  };

  /* ---------- Legacy globals (kept working) ---------- */
  window.foxGo = function () { const u = g('fox-url'); window.mzfGo(u ? u.value : 'about:home'); };
  window.mzNav = function (dir) {
    const t = curTab(); if (!t) return;
    if (dir === 'back') { if (t.idx > 0) { t.idx--; navigate(t, t.hist[t.idx], false); } else status('No earlier page in this tab'); }
    else if (dir === 'fwd') { if (t.idx < t.hist.length - 1) { t.idx++; navigate(t, t.hist[t.idx], false); } else status('No later page in this tab'); }
    else navigate(t, t.addr || 'about:home', false);
  };
  window.mzSwitchTab = function (tab) {
    if (typeof tab === 'number') return window.mzfSelectTab(tab);
    const map = { yandex: 'about:home', home: 'about:home', addons: 'about:addons', wayback: 'about:wayback' };
    window.mzfGo(map[String(tab)] || String(tab || 'about:home'));
  };
  window.mzToggleCopilot = function () {
    const d = g('mz-copilot-drawer'); if (!d) return;
    const hid = d.classList.toggle('hid');
    if (!hid) { const i = g('mzf-ask'); if (i) i.focus(); }
    say('Assistant panel ' + (hid ? 'hidden' : 'shown'));
  };
  const prevCopilot = typeof window.mzCopilotCmd === 'function' ? window.mzCopilotCmd : null;
  window.mzCopilotCmd = async function (cmd) {
    openSide();
    if (cmd === 'winlator') {
      try {
        const files = (typeof VFS !== 'undefined' && VFS.d) ? Object.keys(VFS.d['C:'] || {}) : [];
        const iso = files.filter(f => /\.(iso|img)$/i.test(f));
        panelOut('<b>Virtual drive C:</b> ' + files.length + ' entries' + (iso.length ? '; disc images: ' + esc(iso.join(', ')) : '; no disc images mounted') + '.');
      } catch (_) { panelOut('The virtual drive is not available.'); }
      return;
    }
    if (prevCopilot) { try { return await prevCopilot(cmd); } catch (_) {} }
    panelOut('That check is not available in this build.');
  };
  window.mzToggleExt = function (ext) {
    if (ext === 'dark') window.mzfToggleTheme();
    else if (ext === 'classic') window.mzfToggleSkin();
    else { MZF.blockFrames = !MZF.blockFrames; say('Frame blocker ' + (MZF.blockFrames ? 'on' : 'off')); }
    const c = curTab(); if (c && c.addr === 'about:addons') navigate(c, 'about:addons', false);
  };
  window.makeWaybackSnapshot = function () {
    try {
      const clone = document.documentElement.cloneNode(true);
      clone.querySelectorAll('script, iframe, noscript').forEach(n => n.remove());
      const ov = clone.querySelector('#boot-screen'); if (ov) ov.style.display = 'none';
      const name = 'WAYBACK_PORTFOLIO_' + stamp() + '.HTML';
      const html = '<!DOCTYPE html>\n' + clone.outerHTML;
      try { if (typeof VFS !== 'undefined') VFS.touch('C:', 'PORTFOLIO/' + name, '[' + html.length + ' bytes]'); } catch (_) {}
      if (recordDownload(name, html, 'text/html')) { say('Snapshot saved as ' + name); xp(10, 'Created a Wayback snapshot'); }
      const t = g('mz-copilot-text'); if (t) t.textContent = 'Saved ' + name + ' (' + Math.round(html.length / 1024) + ' KB, scripts removed). It is listed in Downloads.';
    } catch (e) { status('Snapshot failed: ' + (e && e.message)); }
  };
  window.yandexSearch = function (q) {
    const h = g('mzf-home-q'), u = g('fox-url');
    const v = String(q || (h && h.value) || (u && u.value) || '').trim();
    if (v) window.mzfGo(v);
  };
})();

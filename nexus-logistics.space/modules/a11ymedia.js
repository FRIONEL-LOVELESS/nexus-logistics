/* =====================================================================
   A11Y MEDIA module (v12, Dec 3 2026): captions + alt text, both ways.
   1. Captions for music and video
      - Every YouTube embed gets cc_load_policy=1 and cc_lang_pref=en (captions on, English).
      - <video>/<audio>: a <track kind="captions" srclang="en" label="English"> when a caption
        file is known (data-captions or data-nx-captions on the element); otherwise a visible
        "Transcript" toggle with a text description of what is playing.
      - Media players in iframes (YouTube, archive/Drive previews, Vimeo, Blogger video) get the
        same Transcript toggle. data-nx-desc on the element supplies the description.
   2. Alt text and descriptions, both ways
      - <img> with alt but no visible description: a caption that carries the alt
        (visible in posts and reader views, aria-describedby + screen-reader text elsewhere).
      - <img> with empty or missing alt but a description nearby (title, data-desc,
        figcaption, the card or button it sits in): alt = that description (max ~125 chars).
      - Images with no description at all are decorative: alt="" and aria-hidden="true".
   Plain browser JS, no keys, no network. API: window.nxA11yMedia = { scan(root), stats }.
   ===================================================================== */
(function () {
  'use strict';
  const W = window, D = document;
  if (W.nxA11yMedia) return;
  const CC = 'cc_load_policy=1&cc_lang_pref=en';
  const YT = /^(https?:)?\/\/(www\.)?(youtube(-nocookie)?\.com)\/embed\//i;
  const MEDIA_IF = /^(https?:)?\/\/(www\.)?((youtube(-nocookie)?\.com\/embed\/)|(player\.vimeo\.com\/video\/)|(archive\.org\/embed\/)|((draft\.)?blogger\.com\/video)|([^/]+\/file\/d\/[\w-]+\/preview)|(w\.soundcloud\.com\/player))/i;
  const GENERIC = /^(embedded page|iframe|video|audio|player|archive player|untitled)$/i;
  const S = W.nxA11yMedia = { stats: { cc: 0, tracks: 0, transcripts: 0, altFromDesc: 0, captions: 0, decorative: 0 } };
  let uid = 0;
  const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); n = n || 125; if (s.length <= n) return s; const c = s.slice(0, n - 1); const sp = c.lastIndexOf(' '); return (sp > n * 0.6 ? c.slice(0, sp) : c) + '…'; };
  const textOf = (el, skip) => {
    if (!el) return '';
    let out = '';
    const walk = (n) => {
      if (n === skip) return;
      if (n.nodeType === 3) { out += n.nodeValue + ' '; return; }
      if (n.nodeType !== 1) return;
      const tg = n.tagName;
      if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'SVG' || tg === 'svg' || n.getAttribute('aria-hidden') === 'true' || n.hidden) return;
      if (n.classList && (n.classList.contains('nx-sr') || n.classList.contains('nx-cap'))) return;
      for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
    };
    walk(el);
    return out.replace(/\s+/g, ' ').trim();
  };
  const css = () => {
    if (D.getElementById('nx-a11ym-css')) return;
    const s = D.createElement('style'); s.id = 'nx-a11ym-css';
    s.textContent = '.nx-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}' +
      '.nx-cap{display:block;margin:3px 0 10px;font:italic 11px/1.4 Tahoma,Verdana,sans-serif;color:#3a3a3a}' +
      '.nx-tx{margin:6px 0;font:11px/1.4 Tahoma,Verdana,sans-serif;color:#000;text-align:left}' +
      '.nx-tx-b{display:inline-flex;align-items:center;gap:5px;min-height:24px;padding:2px 10px;border:1px solid #003c74;border-radius:3px;background:linear-gradient(180deg,#fff 0%,#ecebe6 86%,#d6d0c5 100%);color:#000;font:11px Tahoma,sans-serif;cursor:pointer}' +
      '.nx-tx-b:hover,.nx-tx-b:focus-visible{box-shadow:inset 0 0 0 2px #f8b636;outline:0}' +
      '.nx-tx-p{margin-top:4px;padding:6px 8px;background:#fff;color:#000;border:1px solid #7f9db9;border-radius:2px;white-space:pre-wrap}' +
      '@media (pointer:coarse){.nx-tx-b{min-height:44px}}';
    (D.head || D.documentElement).appendChild(s);
  };

  /* ---------------- captions ---------------- */
  const ccUrl = (src) => {
    if (!YT.test(src) || /[?&]cc_load_policy=/.test(src)) return src;
    const h = src.indexOf('#'), base = h >= 0 ? src.slice(0, h) : src, frag = h >= 0 ? src.slice(h) : '';
    return base + (base.indexOf('?') >= 0 ? '&' : '?') + CC + frag;
  };
  W.nxCcUrl = function (src) { return ccUrl(String(src || '')); };
  const describe = (el, kind) => {
    let d = el.getAttribute('data-nx-desc') || el.getAttribute('aria-description') || '';
    if (!d) { const t = el.getAttribute('title') || el.getAttribute('aria-label') || ''; if (t && !GENERIC.test(t.trim())) d = t; }
    const src = el.getAttribute('src') || (el.querySelector && el.querySelector('source') ? el.querySelector('source').getAttribute('src') : '') || '';
    const yt = YT.test(src);
    if (!d && src && !yt) { const f = src.split('?')[0].split('/').pop(); if (f && /\.\w{2,4}$/.test(f)) d = (kind === 'audio' ? 'Audio file: ' : 'Video file: ') + decodeURIComponent(f); }
    const tail = yt ? 'English captions (CC) are switched on in the player.' : 'No caption file is available for this ' + (kind === 'audio' ? 'recording' : kind === 'media' ? 'music or video' : 'video') + ', so this text describes it.';
    return (d ? d.replace(/[.\s]+$/, '') + '. ' : 'Untitled ' + (kind === 'audio' ? 'audio' : 'media') + '. ') + tail;
  };
  const ensureTranscript = (el, kind) => {
    const text = describe(el, kind);
    let box = el.__nxTx;
    if (box && box.isConnected) { const p = box.querySelector('.nx-tx-p'); if (p && p.textContent !== text) p.textContent = text; return; }
    css();
    const anchor = (el.closest && el.closest('.ndk-m-st,.bs-video-wrap')) || el;
    if (!anchor.parentNode) return;
    const id = 'nx-tx-' + (++uid);
    box = D.createElement('div'); box.className = 'nx-tx'; box.setAttribute('data-nx-tx', '1');
    box.innerHTML = "<button type='button' class='nx-tx-b' aria-expanded='false' aria-controls='" + id + "'><span aria-hidden='true'>CC</span> Transcript</button><div class='nx-tx-p' id='" + id + "' hidden></div>";
    box.querySelector('.nx-tx-p').textContent = text;
    box.__for = el; el.__nxTx = box;
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
    S.stats.transcripts++;
  };
  const fixIframe = (f) => {
    const src = f.getAttribute('src') || '';
    if (!src) return;
    const fixed = ccUrl(src);
    if (fixed !== src) { f.setAttribute('src', fixed); S.stats.cc++; }
    if (MEDIA_IF.test(fixed)) ensureTranscript(f, 'media');
  };
  const fixMedia = (m) => {
    const kind = m.tagName === 'AUDIO' ? 'audio' : 'video';
    const has = [].some.call(m.querySelectorAll('track'), (t) => /^(captions|subtitles)$/i.test(t.getAttribute('kind') || ''));
    const cap = m.getAttribute('data-captions') || m.getAttribute('data-nx-captions');
    if (!has && cap) {
      const t = D.createElement('track'); t.kind = 'captions'; t.srclang = 'en'; t.label = 'English'; t.src = cap; t.default = true;
      t.setAttribute('kind', 'captions'); t.setAttribute('srclang', 'en'); t.setAttribute('label', 'English'); t.setAttribute('src', cap); t.setAttribute('default', '');
      m.appendChild(t); S.stats.tracks++;
      return;
    }
    if (!has) ensureTranscript(m, kind);
  };

  /* ---------------- alt text <-> description ---------------- */
  const HOLDER = 'figure,button,a,label,li,[role=button],[role=listitem],[role=option],.nxs-card,[data-pid],.card,.xp-ico,.nx-dicon';
  const findDesc = (img) => {
    const own = img.getAttribute('title') || img.getAttribute('data-desc') || img.getAttribute('data-nx-desc') || '';
    if (own.trim()) return own;
    const by = img.getAttribute('aria-describedby');
    if (by) { const t = by.split(/\s+/).map((i) => textOf(D.getElementById(i))).join(' ').trim(); if (t) return t; }
    const fig = img.closest('figure'); if (fig) { const fc = fig.querySelector('figcaption'); if (fc && textOf(fc)) return textOf(fc); }
    const h = img.closest(HOLDER);
    if (h && h !== img) {
      const lab = h.getAttribute('aria-label'); if (lab && lab.trim()) return lab;
      const t = textOf(h, img); if (t && t.length >= 3) return t;
    }
    return '';
  };
  const visiblyDescribed = (img, alt) => {
    if (img.getAttribute('aria-describedby')) return true;
    const fig = img.closest('figure'); if (fig && fig.querySelector('figcaption')) return true;
    const nx = img.nextElementSibling; if (nx && nx.classList && nx.classList.contains('nx-cap')) return true;
    const h = img.closest(HOLDER); if (!h) return false;
    const t = textOf(h, img).toLowerCase(); if (!t) return false;
    const a = alt.toLowerCase().replace(/\s+/g, ' ').trim();
    return t.indexOf(a.slice(0, Math.min(24, a.length))) >= 0 || (t.length >= 6 && a.indexOf(t.slice(0, 24)) >= 0);
  };
  const READING = '.xp-post .body,.bs-body,.nx-dp .rd,.post-body,#ie-reader';
  const addCaption = (img, alt) => {
    css();
    const id = 'nx-cap-' + (++uid);
    const visible = !!img.closest(READING) && !img.closest('a,button');
    const cap = D.createElement('span'); cap.id = id; cap.className = visible ? 'nx-cap' : 'nx-sr'; cap.textContent = alt;
    const after = img.closest('picture') || img;
    if (!after.parentNode) return;
    after.parentNode.insertBefore(cap, after.nextSibling);
    img.setAttribute('aria-describedby', id); img.setAttribute('data-nx-cap', '1');
    S.stats.captions++;
  };
  const fixImg = (img) => {
    if (img.getAttribute('aria-hidden') === 'true' && !img.hasAttribute('data-nx-dec')) return; /* hidden by its owner (e.g. off-screen carousel photos) */
    const alt = img.getAttribute('alt');
    if (alt == null || !alt.trim()) {
      const d = clip(findDesc(img));
      if (d) {
        img.setAttribute('alt', d); S.stats.altFromDesc++;
        if (img.hasAttribute('data-nx-dec')) { img.removeAttribute('data-nx-dec'); img.removeAttribute('aria-hidden'); }
      } else if (alt == null || img.getAttribute('aria-hidden') !== 'true') {
        img.setAttribute('alt', ''); img.setAttribute('aria-hidden', 'true'); img.setAttribute('data-nx-dec', '1'); S.stats.decorative++;
      }
      return;
    }
    if (!img.hasAttribute('data-nx-cap') && !visiblyDescribed(img, alt)) addCaption(img, alt.trim());
  };

  /* ---------------- scanning ---------------- */
  S.scan = function (root) {
    root = root || D.body; if (!root || !root.querySelectorAll) return;
    try {
      const pick = (sel) => (root.matches && root.matches(sel) ? [root] : []).concat([].slice.call(root.querySelectorAll(sel)));
      pick('iframe').forEach((f) => { try { fixIframe(f); } catch (e) {} });
      pick('video,audio').forEach((m) => { try { fixMedia(m); } catch (e) {} });
      pick('img').forEach((i) => { try { fixImg(i); } catch (e) {} });
      D.querySelectorAll('[data-nx-tx]').forEach((b) => { if (b.__for && !b.__for.isConnected) b.remove(); });
    } catch (e) {}
  };
  D.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('.nx-tx-b') : null; if (!b) return;
    const p = D.getElementById(b.getAttribute('aria-controls')); if (!p) return;
    const open = p.hidden; p.hidden = !open; b.setAttribute('aria-expanded', String(open));
  });
  let queue = new Set(), timer = 0;
  const flush = () => { timer = 0; const q = queue; queue = new Set(); q.forEach((n) => { if (n.isConnected) S.scan(n); }); };
  const push = (n) => { if (n && n.nodeType === 1 && !(n.getAttribute && n.getAttribute('data-nx-tx'))) { queue.add(n); if (!timer) timer = setTimeout(flush, 120); } };
  const start = () => {
    S.scan(D.body);
    try {
      new MutationObserver((ms) => ms.forEach((m) => {
        if (m.type === 'attributes') { const t = m.target; if (t.tagName === 'IFRAME' || t.tagName === 'IMG' || t.tagName === 'VIDEO' || t.tagName === 'AUDIO') push(t); return; }
        m.addedNodes.forEach(push);
      })).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'alt', 'data-nx-desc', 'data-captions', 'data-nx-captions'] });
    } catch (e) {}
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();

// ===== Nexus mastery module: "Mastery XP" (v11, Dec 3 2026) =====
// Port of the user's nexuslogistics_space_mastery_v2.xml tracker (Mastery XP & Grade-Skip, Pre-K to Advanced / Uni-Track)
// into one desktop window. Upgrades over the original: XP is kept per track (Language Arts / History, Maths / Science,
// Civics I & II, Divinity I, II & III), each track has its own grade tier, ring and grade-skip count, progress is saved
// in localStorage (nx_mastery_v1), and every gain also feeds the Gundams.js Growth XP when it is present (guarded).
// Look: XP SP4 window frame (the desktop window) around Material Design 1 (2014) paper cards: z-depth shadows,
// ink ripple, 8dp grid, Roboto-style system font stack, one accent color per track. Single view: no pop-ups, no new pages.
// Adds a small Mastery badge to the taskbar status tray. API: window.NXMastery. Event: window 'nx-mastery'.
(function () {
  if (window.NXMastery && window.NXMastery.version) return;
  const LS = 'nx_mastery_v1';
  const STEP = 50; // XP per grade, as in the original (50 XP per level)
  const GRADES = ['Pre-K', 'Kindergarten', '1st Grade', '2nd Grade', '3rd Grade', '4th Grade', 'Advanced / Uni-Track'];
  const RINGS = ['Ring 1: Foundational Diagnostic', 'Ring 2: Core Concept Mastery', 'Ring 3: Accelerated Checkpoint', 'Ring 4: Grade-Skip Verification'];
  // accent colors are MD1 palette tones that keep white text at 4.5:1 or better
  const TRACKS = [
    { id: 'lah', name: 'Language Arts / History', blurb: 'Phonics to rhetoric, primary sources, timelines, and writing.', units: ['Language Arts', 'History'], color: '#3f51b5', tint: '#e8eaf6' },
    { id: 'msc', name: 'Maths / Science', blurb: 'Number sense to calculus foundations, physics, and life science.', units: ['Maths', 'Science'], color: '#00796b', tint: '#e0f2f1' },
    { id: 'civ', name: 'Civics I & II', blurb: 'Constitutional foundations, public policy, law, and civic debate.', units: ['Civics I', 'Civics II'], color: '#bf360c', tint: '#fbe9e7' },
    { id: 'div', name: 'Divinity I, II & III', blurb: 'Sacred texts, historical traditions, and comparative ethics.', units: ['Divinity I', 'Divinity II', 'Divinity III'], color: '#6a1b9a', tint: '#f3e5f5' }
  ];
  const MAXXP = STEP * (GRADES.length - 1); // Advanced / Uni-Track is reached at 300 XP per track
  const g$ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&#60;', '>': '&#62;', '"': '&#34;', "'": '&#39;', '&': '&#38;' }[c]));
  const say = (t) => { try { if (typeof A11Y !== 'undefined' && A11Y && A11Y.say) A11Y.say(t); } catch (_) {} };
  // Gundams.js Growth XP hook (A11Y.gundam on the desktop; window.Gundam/GUNDAM xp if a later build exposes one)
  const growth = (n, why) => {
    try { if (typeof A11Y !== 'undefined' && A11Y && A11Y.gundam && typeof A11Y.gundam.addXP === 'function') { A11Y.gundam.addXP(n, why); return; } } catch (_) {}
    try { const G = window.Gundam || window.GUNDAM; if (G && G.xp && typeof G.xp.add === 'function') G.xp.add(n, why); } catch (_) {}
  };
  const blank = () => ({ v: 1, focus: 'lah', tracks: { lah: { xp: 0, skips: 0 }, msc: { xp: 0, skips: 0 }, civ: { xp: 0, skips: 0 }, div: { xp: 0, skips: 0 } }, log: [] });
  function load() {
    try {
      const j = JSON.parse(localStorage.getItem(LS) || 'null');
      if (!j || !j.tracks) return blank();
      const b = blank();
      TRACKS.forEach(t => { const x = j.tracks[t.id] || {}; b.tracks[t.id] = { xp: Math.max(0, Math.min(MAXXP + 1000, x.xp | 0)), skips: Math.max(0, x.skips | 0) }; });
      if (TRACKS.some(t => t.id === j.focus)) b.focus = j.focus;
      b.log = Array.isArray(j.log) ? j.log.slice(0, 20) : [];
      return b;
    } catch (_) { return blank(); }
  }
  let S = load();
  let confirmReset = false;
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (_) {} }
  const info = (xp) => {
    const gi = Math.min(Math.floor(xp / STEP), GRADES.length - 1);
    return { xp, level: Math.floor(xp / STEP) + 1, gi, grade: GRADES[gi], pct: gi >= GRADES.length - 1 ? 100 : ((xp % STEP) / STEP) * 100, ring: RINGS[Math.floor(xp / 25) % RINGS.length], toNext: gi >= GRADES.length - 1 ? 0 : STEP - (xp % STEP) };
  };
  const unitOf = (t, gi) => t.units[Math.min(t.units.length - 1, Math.floor(gi * t.units.length / GRADES.length))];
  function overall() {
    const xs = TRACKS.map(t => S.tracks[t.id].xp), total = xs.reduce((a, b) => a + b, 0);
    const gis = xs.map(x => info(x).gi), avg = Math.floor(gis.reduce((a, b) => a + b, 0) / gis.length);
    return { total, level: Math.floor(total / STEP) + 1, grade: GRADES[avg], gi: avg, skips: TRACKS.reduce((a, t) => a + S.tracks[t.id].skips, 0), pct: Math.round(xs.reduce((a, x) => a + Math.min(x, MAXXP), 0) / (MAXXP * TRACKS.length) * 100) };
  }
  function emit() { try { window.dispatchEvent(new CustomEvent('nx-mastery', { detail: { focus: S.focus } })); } catch (_) { try { const e = document.createEvent('Event'); e.initEvent('nx-mastery', true, true); window.dispatchEvent(e); } catch (__) {} } }
  function gain(id, n, skip) {
    const t = TRACKS.find(x => x.id === id); if (!t) return;
    const tr = S.tracks[id], before = info(tr.xp);
    tr.xp += n; if (skip) tr.skips++;
    S.focus = id;
    const after = info(tr.xp);
    const msg = '+' + n + ' XP ' + t.name + (skip ? ' (grade-skip check passed)' : '') + (after.gi > before.gi ? '. Promoted to ' + after.grade : '');
    S.log.unshift({ when: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), id, n, skip: !!skip, grade: after.grade });
    S.log = S.log.slice(0, 20);
    save(); render(); badge(); emit();
    growth(skip ? 15 : 5, 'Mastery: ' + t.name);
    say(msg); flash(msg);
  }
  function flash(msg) { const el = g$('mx-snack'); if (!el) return; el.textContent = msg; el.classList.add('mx-on'); clearTimeout(flash.t); flash.t = setTimeout(() => { try { el.classList.remove('mx-on'); } catch (_) {} }, 3200); }

  /* ---------- MD1 styles, scoped to .mx-scope ---------- */
  const Z1 = '0 2px 2px 0 rgba(0,0,0,.14),0 3px 1px -2px rgba(0,0,0,.12),0 1px 5px 0 rgba(0,0,0,.2)';
  const Z2 = '0 4px 5px 0 rgba(0,0,0,.14),0 1px 10px 0 rgba(0,0,0,.12),0 2px 4px -1px rgba(0,0,0,.3)';
  const Z3 = '0 8px 17px 2px rgba(0,0,0,.14),0 3px 14px 2px rgba(0,0,0,.12),0 5px 5px -3px rgba(0,0,0,.2)';
  const CSS = `
.mx-scope{font-family:Roboto,'Helvetica Neue',system-ui,-apple-system,'Noto Sans',Arial,sans-serif;font-size:14px;line-height:20px;color:rgba(0,0,0,.87);background:#eeeeee;margin:-12px;padding:0 0 16px;min-height:440px}
.mx-scope *{box-sizing:border-box}
.mx-xpbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:8px 16px;color:#fff;background:linear-gradient(180deg,#0058e6 0%,#3a93ff 8%,#0050d8 60%,#0046be 100%);border-bottom:1px solid #003c74;font-family:Tahoma,Verdana,sans-serif;font-size:12px}
.mx-xpbar b{font-size:13px}
.mx-meter{flex:1 1 160px;height:16px;background:#fff;border:1px solid #003c74;border-radius:2px;overflow:hidden;min-width:120px}
.mx-meter > i{display:block;height:100%;background:repeating-linear-gradient(90deg,#2fb32f 0 8px,#fff 8px 10px);transition:width .3s cubic-bezier(.4,0,.2,1)}
.mx-wrap{padding:16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:16px}
.mx-card{position:relative;background:#fff;border-radius:2px;box-shadow:${Z1};overflow:hidden;transition:box-shadow .2s cubic-bezier(.4,0,.2,1)}
.mx-card:hover,.mx-card.mx-focus{box-shadow:${Z3}}
.mx-head{padding:16px 16px 8px;color:#fff}
.mx-head h3{margin:0;font-size:20px;line-height:28px;font-weight:500;letter-spacing:.25px}
.mx-head p{margin:4px 0 0;font-size:12px;line-height:16px;opacity:.92}
.mx-body{padding:8px 16px 8px}
.mx-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.mx-big{font-size:24px;line-height:32px;font-weight:400}
.mx-cap{font-size:12px;line-height:16px;color:rgba(0,0,0,.6)}
.mx-prog{height:4px;border-radius:2px;margin:8px 0;overflow:hidden}
.mx-prog > i{display:block;height:100%;transition:width .3s cubic-bezier(.4,0,.2,1)}
.mx-units{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}
.mx-unit{display:inline-flex;align-items:center;height:32px;padding:0 12px;border-radius:16px;background:#e0e0e0;color:rgba(0,0,0,.87);font-size:13px}
.mx-unit.mx-cur{color:#fff}
.mx-act{display:flex;flex-wrap:wrap;gap:8px;padding:8px}
.mx-btn{position:relative;overflow:hidden;min-height:48px;min-width:64px;padding:0 16px;border:0;border-radius:2px;background:transparent;font:500 14px/20px Roboto,'Helvetica Neue',system-ui,sans-serif;letter-spacing:.5px;text-transform:uppercase;cursor:pointer;-webkit-tap-highlight-color:transparent}
.mx-btn.mx-raised{color:#fff;box-shadow:${Z1}}
.mx-btn.mx-raised:hover,.mx-btn.mx-raised:focus-visible{box-shadow:${Z2}}
.mx-btn.mx-raised:active{box-shadow:${Z3}}
.mx-btn.mx-flat:hover{background:rgba(0,0,0,.06)}
.mx-btn:focus-visible{outline:3px solid #0b57d0;outline-offset:2px}
.mx-ink{position:absolute;border-radius:50%;background:currentColor;opacity:.25;transform:scale(0);pointer-events:none;animation:mx-ink .45s cubic-bezier(.4,0,.2,1) forwards}
@keyframes mx-ink{to{transform:scale(1);opacity:0}}
.mx-side{margin:0 16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(248px,1fr));gap:16px}
.mx-paper{background:#fff;border-radius:2px;box-shadow:${Z1};padding:16px}
.mx-paper h4{margin:0 0 8px;font-size:16px;line-height:24px;font-weight:500}
.mx-log{list-style:none;margin:0;padding:0;max-height:200px;overflow:auto}
.mx-log li{display:flex;justify-content:space-between;gap:8px;min-height:40px;align-items:center;border-bottom:1px solid #e0e0e0;font-size:13px}
.mx-snack{position:sticky;bottom:8px;margin:16px auto 0;max-width:568px;min-height:48px;padding:12px 24px;border-radius:2px;background:#323232;color:#fff;font-size:14px;box-shadow:${Z2};opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s;pointer-events:none}
.mx-snack.mx-on{opacity:1;transform:none}
.mx-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion: reduce){.mx-scope *{transition-duration:1ms!important;animation-duration:1ms!important}.mx-ink{display:none}}
#nx-mastery-badge{display:inline-flex;align-items:center;gap:4px;min-height:24px;padding:0 6px;border:0;border-radius:2px;background:#3f51b5;color:#fff;font:700 10px/1 Tahoma,Verdana,sans-serif;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.4)}
#nx-mastery-badge:focus-visible{outline:2px solid #ffe98a;outline-offset:1px}
`;
  function injectCss() { if (g$('mx-css')) return; const s = document.createElement('style'); s.id = 'mx-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }

  function render() {
    const root = g$('mx-root'); if (!root) return;
    const o = overall();
    const cards = TRACKS.map(t => {
      const tr = S.tracks[t.id], i = info(tr.xp), unit = unitOf(t, i.gi), top = i.gi >= GRADES.length - 1;
      return `<section class="mx-card${S.focus === t.id ? ' mx-focus' : ''}" aria-labelledby="mx-h-${t.id}">
  <div class="mx-head" style="background:${t.color}"><h3 id="mx-h-${t.id}">${esc(t.name)}</h3><p>${esc(t.blurb)}</p></div>
  <div class="mx-body">
    <div class="mx-row"><span class="mx-big">${esc(i.grade)}</span><span class="mx-cap">LVL ${i.level} &#183; ${i.xp} XP</span></div>
    <div class="mx-prog" style="background:${t.tint}" role="progressbar" aria-label="${esc(t.name)} progress to the next grade" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(i.pct)}"><i style="width:${i.pct}%;background:${t.color}"></i></div>
    <div class="mx-cap">${esc(i.ring)} &#183; ${top ? 'Top tier reached' : i.toNext + ' XP to ' + esc(GRADES[i.gi + 1])} &#183; ${tr.skips} grade-skip${tr.skips === 1 ? '' : 's'}</div>
    <div class="mx-units" aria-label="Course units">${t.units.map(u => `<span class="mx-unit${u === unit ? ' mx-cur' : ''}"${u === unit ? ` style="background:${t.color}"` : ''}>${esc(u)}</span>`).join('')}</div>
  </div>
  <div class="mx-act">
    <button type="button" class="mx-btn mx-raised" style="background:${t.color}" onclick="mxAdd('${t.id}',25)">+25 XP Mastery</button>
    <button type="button" class="mx-btn mx-flat" style="color:${t.color}" onclick="mxSkip('${t.id}')">Pass check (+50 skip)</button>
  </div>
</section>`;
    }).join('');
    const ft = TRACKS.find(t => t.id === S.focus) || TRACKS[0];
    const log = S.log.length ? S.log.map(e => { const t = TRACKS.find(x => x.id === e.id) || { name: e.id }; return `<li><span>${esc(e.when)} &#183; ${esc(t.name)}${e.skip ? ' &#183; skip' : ''}</span><b>+${e.n | 0}</b></li>`; }).join('') : '<li><span class="mx-cap">No mastery checks yet. Start with any track.</span></li>';
    root.innerHTML = `
<div class="mx-xpbar" role="status" aria-live="polite">
  <b>LVL ${o.level}</b><span>XP: <b>${o.total}</b></span><span>Grade Tier: <b>${esc(o.grade)}</b></span>
  <div class="mx-meter" role="progressbar" aria-label="Overall mastery to Advanced / Uni-Track" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${o.pct}"><i style="width:${o.pct}%"></i></div>
  <span>Route: <b>${esc(info(S.tracks[S.focus].xp).ring)}</b></span>
</div>
<div class="mx-wrap">${cards}</div>
<div class="mx-side">
  <div class="mx-paper"><h4>Current track: ${esc(ft.name)}</h4>
    <div class="mx-cap">Overall ${o.pct}% of the way to Advanced / Uni-Track on all four tracks. ${o.skips} grade-skip check${o.skips === 1 ? '' : 's'} passed. Every gain also adds Growth XP on the desktop.</div>
    <div class="mx-act" style="padding:8px 0 0">
      <button type="button" class="mx-btn mx-raised" style="background:#3f51b5" onclick="mxSkip(mxFocusId())">Pass Mastery Check (+50 XP Skip)</button>
      <button type="button" class="mx-btn mx-flat" style="color:#3f51b5" onclick="mxGear()">Gear for your track</button>
    </div>
  </div>
  <div class="mx-paper"><h4>Mastery log</h4><ul class="mx-log">${log}</ul>
    <div class="mx-act" style="padding:8px 0 0">
      <button type="button" class="mx-btn mx-flat" style="color:#3f51b5" onclick="mxUndo()">Undo last</button>
      <button type="button" class="mx-btn mx-flat" style="color:#3f51b5" onclick="mxExport()">Copy progress</button>
      ${confirmReset ? '<button type="button" class="mx-btn mx-raised" style="background:#b71c1c" onclick="mxReset(1)">Yes, reset all</button><button type="button" class="mx-btn mx-flat" style="color:#3f51b5" onclick="mxReset(0)">Keep progress</button>' : '<button type="button" class="mx-btn mx-flat" style="color:#b71c1c" onclick="mxReset()">Reset</button>'}
    </div>
  </div>
</div>
<div id="mx-snack" class="mx-snack" role="status" aria-live="polite"></div>`;
  }

  // ink ripple (MD1), delegated so re-rendered buttons keep it
  function bindInk(root) {
    if (!root || root.__mxInk) return; root.__mxInk = 1;
    root.addEventListener('pointerdown', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('.mx-btn') : null; if (!b) return;
      try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (_) {}
      const r = b.getBoundingClientRect(), s = Math.max(r.width || 64, r.height || 48) * 2;
      const ink = document.createElement('span'); ink.className = 'mx-ink';
      ink.style.width = ink.style.height = s + 'px';
      ink.style.left = ((r.width ? e.clientX - r.left : 32) - s / 2) + 'px'; ink.style.top = ((r.height ? e.clientY - r.top : 24) - s / 2) + 'px';
      b.appendChild(ink); setTimeout(() => { try { ink.remove(); } catch (_) {} }, 500);
    });
  }

  /* ---------- taskbar status badge ---------- */
  function badge() {
    try {
      let b = g$('nx-mastery-badge');
      if (!b) {
        const ck = g$('ck'); if (!ck || !ck.parentNode) return;
        injectCss();
        b = document.createElement('button'); b.type = 'button'; b.id = 'nx-mastery-badge';
        b.setAttribute('onclick', "openApp('mastery')");
        ck.parentNode.insertBefore(b, ck);
      }
      const o = overall();
      b.textContent = '\u{1F393} LV' + o.level + ' \u00b7 ' + (o.grade === 'Advanced / Uni-Track' ? 'Uni' : o.grade);
      b.title = 'Mastery XP: ' + o.total + ' XP, grade tier ' + o.grade;
      b.setAttribute('aria-label', 'Mastery XP, level ' + o.level + ', grade tier ' + o.grade + '. Open Mastery XP');
    } catch (_) {}
  }

  /* ---------- globals for inline handlers ---------- */
  window.mxAdd = function (id, n) { gain(id, Math.max(1, Math.min(100, n | 0 || 25)), false); };
  window.mxSkip = function (id) { gain(id || S.focus, STEP, true); };
  window.mxFocusId = function () { return S.focus; };
  window.mxUndo = function () {
    const e = S.log.shift(); if (!e) { flash('Nothing to undo.'); return; }
    const tr = S.tracks[e.id]; if (tr) { tr.xp = Math.max(0, tr.xp - (e.n | 0)); if (e.skip && tr.skips) tr.skips--; }
    save(); render(); badge(); emit(); flash('Undid +' + e.n + ' XP.'); say('Undid last mastery gain');
  };
  window.mxReset = function (yes) {
    if (yes === undefined) { confirmReset = true; render(); return; }
    confirmReset = false;
    if (yes) { S = blank(); save(); badge(); emit(); render(); flash('Mastery progress reset.'); say('Mastery progress reset'); return; }
    render();
  };
  window.mxExport = function () {
    const o = overall();
    const txt = 'Nexus Mastery XP: ' + o.total + ' XP, LVL ' + o.level + ', ' + o.grade + '\n' + TRACKS.map(t => { const i = info(S.tracks[t.id].xp); return t.name + ': ' + i.grade + ' (' + i.xp + ' XP, ' + S.tracks[t.id].skips + ' skips)'; }).join('\n');
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(() => flash('Progress copied.'), () => flash(txt)); return; } } catch (_) {}
    flash(txt);
  };
  window.mxGear = function () {
    try { if (window.NXShop && typeof window.NXShop.setTrack === 'function') { window.NXShop.expand(); window.NXShop.setTrack(S.focus); flash('O\'WAKA\'S shows gear for ' + (TRACKS.find(t => t.id === S.focus) || {}).name + '.'); return; } } catch (_) {}
    flash('The shop panel is still loading. Try again in a moment.');
  };

  window.NXMastery = {
    version: '1.0.0', tracks: TRACKS.map(t => ({ id: t.id, name: t.name, units: t.units.slice() })), grades: GRADES.slice(),
    state: () => JSON.parse(JSON.stringify(S)),
    focus: () => S.focus,
    add: (id, n) => window.mxAdd(id, n), skip: (id) => window.mxSkip(id),
    info: (id) => info((S.tracks[id] || { xp: 0 }).xp),
    overall: overall
  };

  if (typeof APPS !== 'undefined' && APPS) {
    APPS.mastery = {
      l: 'Learn', t: 'Mastery XP',
      h: "<div class='mx-scope' id='mx-root'><div style='padding:16px'>Loading Mastery XP...</div></div>",
      mount() {
        injectCss(); S = load(); confirmReset = false; render(); bindInk(g$('mx-root')); badge();
        try { const prev = cl; cl = () => { confirmReset = false; if (prev) { try { prev(); } catch (_) {} } }; } catch (_) {}
      }
    };
  }
  // keep the shop and other tabs in step when progress changes in another tab
  try { window.addEventListener('storage', (e) => { if (e.key === LS) { S = load(); badge(); render(); emit(); } }); } catch (_) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badge); else badge();
})();

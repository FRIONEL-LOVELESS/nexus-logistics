/* =====================================================================
   NAVI MODULE: Nexus PET :: NetNavi grid battles (Tomcat.EXE / KimbaCat.EXE)
   3x6 panel grid, Buster + charge shot, Custom Gauge, Custom screen
   (5-10 chip hand from a 30-chip Folder, same-code or same-name rule),
   Emotion Window, Soul Unison, viruses with simple AI, ranks + rewards.
   Loads after newapps.js and overrides the pet* functions + APPS.pet.
   Plain browser JS, no modules.
   ===================================================================== */
(function () {
  const g$ = (id) => document.getElementById(id);
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = (f, d, tp, v) => { try { M_.t(f, d || 0.08, tp || 'square', v || 0.03); } catch (_) {} };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const LS = 'nx_navi_v1';

  /* ---------------- data ---------------- */
  const CH = {
    Cannon:    { d: 40,  k: 'shot',   i: '💥', cat: 'blast', codes: 'ABC*', tip: 'Hits the first enemy in your row' },
    HiCannon:  { d: 80,  k: 'shot',   i: '🔥', cat: 'blast', codes: 'DEF',  tip: 'Stronger cannon down your row' },
    Sword:     { d: 80,  k: 'sword',  i: '🗡️', cat: 'blade', codes: 'SLY',  r: [[1, 0]], tip: 'Slashes the panel in front' },
    WideSword: { d: 80,  k: 'sword',  i: '⚔️', cat: 'blade', codes: 'SY*',  r: [[1, -1], [1, 0], [1, 1]], tip: 'Slashes the whole column in front' },
    LongSword: { d: 100, k: 'sword',  i: '🔪', cat: 'blade', codes: 'LE',   r: [[1, 0], [2, 0]], tip: 'Slashes 2 panels ahead' },
    MiniBomb:  { d: 50,  k: 'bomb',   i: '💣', cat: 'blast', codes: 'BLO*', tip: 'Lobbed 3 panels ahead' },
    ShockWave: { d: 60,  k: 'wave',   i: '〰️', cat: 'blast', codes: 'DJ',   tip: 'Ground wave that pierces the row' },
    Spreader:  { d: 30,  k: 'spread', i: '✴️', cat: 'blast', codes: 'NOP*', tip: 'Hits first enemy in row + all around it' },
    Recover:   { d: 80,  k: 'heal',   i: '💖', cat: 'guard', codes: 'ALF*', tip: 'Restores 80 HP' },
    Barrier:   { d: 0,   k: 'barrier',i: '🛡️', cat: 'guard', codes: 'ABR',  tip: 'Blocks the next hit' },
    AreaGrab:  { d: 10,  k: 'grab',   i: '🟥', cat: 'swift', codes: 'LS*',  tip: 'Steals the front enemy column' },
    Invis:     { d: 0,   k: 'invis',  i: '👻', cat: 'swift', codes: '*',    tip: 'Untouchable for 4 seconds' },
    DarkSword: { d: 250, k: 'sword',  i: '🌑', cat: 'dark',  codes: '*',    r: [[1, -1], [1, 0], [1, 1], [2, 0]], dark: 1, tip: 'Huge slash. Turns your Navi Dark' }
  };
  const SOULS = {
    blade: { n: 'BladeSoul', i: '🗡️', col: '#f43f5e', fx: 'Charge shot = WideSword x2; sword chips +30' },
    blast: { n: 'BlastSoul', i: '💥', col: '#f59e0b', fx: 'Charge shot explodes 3x3; Cannon/Bomb/Wave chips +40' },
    guard: { n: 'GuardSoul', i: '🛡️', col: '#22c55e', fx: 'Half damage taken; free Barrier each turn' },
    swift: { n: 'SwiftSoul', i: '💨', col: '#a855f7', fx: 'Custom Gauge 2x faster; Buster +2' }
  };
  const VIR = {
    hat: { n: 'HatBot',   i: '⛑️', hp: 40,  cd: 1.8 },
    tur: { n: 'Turret',   i: '🛰️', hp: 60,  cd: 1.4 },
    bom: { n: 'Bomblet',  i: '👾', hp: 80,  cd: 2.2 },
    fox: { n: 'FlameFox', i: '🦊', hp: 100, cd: 2.4 }
  };
  const NAVIS = {
    tomcat:   { n: 'Tomcat.EXE',   i: '🐱', hp: 500, bus: 1, charge: 1.3, cd: 50, col: '#38bdf8' },
    kimbacat: { n: 'KimbaCat.EXE', i: '🦁', hp: 600, bus: 2, charge: 1.8, cd: 70, col: '#f472b6' }
  };
  const EMO = {
    normal:  { f: '🙂', l: 'NORMAL',       c: '#334155' },
    full:    { f: '😤', l: 'FULL SYNCHRO', c: '#0ea5e9' },
    angry:   { f: '😠', l: 'ANGRY',        c: '#dc2626' },
    worried: { f: '😟', l: 'WORRIED',      c: '#ca8a04' },
    dark:    { f: '😈', l: 'DARK',         c: '#581c87' }
  };
  const DEF_FOLDER = () => {
    const f = [];
    [['Cannon', 'A', 2], ['Cannon', 'B', 2], ['Cannon', '*', 1], ['HiCannon', 'D', 1], ['Sword', 'S', 3], ['Sword', 'L', 1], ['WideSword', 'S', 2], ['WideSword', 'Y', 1],
     ['LongSword', 'L', 2], ['MiniBomb', 'B', 3], ['MiniBomb', 'L', 1], ['Recover', 'A', 2], ['Recover', 'L', 1], ['Barrier', 'A', 1], ['Barrier', 'B', 1],
     ['AreaGrab', 'S', 1], ['AreaGrab', '*', 1], ['ShockWave', 'D', 2], ['Spreader', '*', 1], ['Invis', '*', 1]].forEach(([n, c, k]) => { for (let i = 0; i < k; i++) f.push([n, c]); });
    return f;
  };
  const S = Object.assign({ folder: DEF_FOLDER(), lib: [], wins: 0, battles: 0, losses: 0, best: '', hand: 5, navi: 'tomcat' }, lsGet(LS, {}));
  if (!Array.isArray(S.folder) || S.folder.length !== 30 || !S.folder.every(c => CH[c[0]])) S.folder = DEF_FOLDER();
  if (!Array.isArray(S.lib)) S.lib = [];
  S.lib = S.lib.filter(c => c && CH[c[0]]);
  S.hand = Math.max(5, Math.min(10, +S.hand || 5));
  const save = () => lsSet(LS, S);
  const frags = (add) => { let f = +lsGet('nx_pet_frags', 342) || 0; if (add) { f += add; lsSet('nx_pet_frags', f); } const e = g$('pet-bugfrags'); if (e) e.textContent = f; return f; };
  const chipLabel = (n, c) => (CH[n] ? CH[n].i + ' ' : '') + n + (CH[n] && CH[n].d && CH[n].k !== 'grab' ? ' ' + CH[n].d : '') + ' [' + c + ']';

  /* ---------------- battle state ---------------- */
  const W = 480, H = 270, PW = 76, PH = 46, GX = 12, GY = 118;
  let G = null, ctx = null, raf = 0, last = 0, libSel = -1;
  const nv = () => NAVIS[S.navi] || NAVIS.tomcat;
  const talk = (t, speak) => { const e = g$('mm-speech'); if (e) e.textContent = '"' + t + '"'; if (speak) say(t); };
  const flash = (t, col) => { if (G) { G.msg = t; G.msgC = col || '#fde047'; G.msgT = 1.4; } };
  const fx = (x, y, txt, col, k) => { if (G) G.fx.push({ x: x, y: y, txt: txt, col: col || '#fff', t: 0.8, k: k || 'txt' }); };
  const enemyAt = (x, y) => G.en.find(e => e.hp > 0 && e.x === x && e.y === y);

  const newBattle = () => {
    const n = nv(), lv = 1 + Math.min(1.5, S.wins * 0.1);
    G = { t: 0, st: 'custom', turn: 0, gauge: 1, msg: '', msgT: 0, msgC: '#fff', counters: 0,
      own: [0, 1, 2].map(() => [0, 1, 2, 3, 4, 5].map(x => x < 3 ? 'p' : 'e')),
      p: { x: 1, y: 1, hp: n.hp, max: n.hp, ch: 0, charging: false, inv: 0, bar: 0, invis: 0, cd: 0, q: [], emo: 'normal', soul: null, soulT: 0, hits: 0, lastHit: -9, dark: false },
      en: [], pr: [], hz: [], fx: [], hand: [], sel: [], uni: null,
      deck: shuffle(S.folder.map((c, i) => i)) };
    const count = Math.min(3, 1 + Math.floor(Math.random() * (2 + Math.min(1, S.wins))));
    const spots = shuffle([3, 4, 5].flatMap(x => [0, 1, 2].map(y => [x, y])));
    for (let i = 0; i < count; i++) {
      const k = rnd(Object.keys(VIR)), v = VIR[k], hp = Math.round(v.hp * lv);
      G.en.push({ k: k, x: spots[i][0], y: spots[i][1], hp: hp, max: hp, lv: lv, st: 'idle', t: 1 + Math.random(), fl: 0 });
    }
    talk(n.n + ': ' + G.en.map(e => VIR[e.k].n).join(', ') + ' spotted! Pick your chips.', true);
    openCustom();
  };

  /* ---------------- custom screen ---------------- */
  const canPick = (i) => {
    const sel = G.sel, h = G.hand;
    if (sel.length >= 5 || sel.indexOf(i) >= 0 || (G.uni && G.uni.hi === i)) return false;
    const arr = sel.map(j => h[j]).concat([h[i]]);
    const codes = new Set(arr.map(c => c.c).filter(c => c !== '*')), names = new Set(arr.map(c => c.n));
    return codes.size <= 1 || names.size === 1;
  };
  const openCustom = () => {
    const p = G.p;
    G.st = 'custom'; G.turn++; p.charging = false; p.ch = 0;
    if (p.soul) { p.soulT--; if (p.soulT <= 0) { flash(SOULS[p.soul].n + ' wore off', '#e2e8f0'); p.soul = null; } }
    if (p.soul === 'guard') p.bar = 1;
    while (G.hand.length < S.hand && G.deck.length) { const fi = G.deck.pop(); G.hand.push({ fi: fi, n: S.folder[fi][0], c: S.folder[fi][1] }); }
    if (p.emo === 'worried' && !p.dark && !G.hand.some(c => c.n === 'DarkSword')) G.hand.push({ fi: -1, n: 'DarkSword', c: '*' });
    G.sel = []; G.uni = null;
    renderCustom();
    beep([392, 523, 659], 0.1, 'triangle');
    say('Custom screen. ' + G.hand.length + ' chips in hand. Select up to 5 with the same code or same name.');
  };
  const pickHand = (i) => {
    if (!G || G.st !== 'custom' || !G.hand[i]) return false;
    const k = G.sel.indexOf(i);
    if (k >= 0) G.sel.splice(k, 1);
    else if (canPick(i)) { G.sel.push(i); beep([660 + G.sel.length * 60], 0.05); }
    else { beep([160], 0.1, 'sawtooth'); flash('Code mismatch!', '#f87171'); renderCustom(); return false; }
    renderCustom(); return true;
  };
  const unisonOK = () => G && !G.p.soul && !G.p.dark && G.p.emo !== 'worried';
  const pickSoul = (cat) => {
    if (!G || G.st !== 'custom') return;
    if (G.uni && G.uni.cat === cat) { G.uni = null; renderCustom(); return; }
    if (!unisonOK()) { flash('Unison not possible now', '#f87171'); return; }
    const hi = G.hand.findIndex((c, i) => CH[c.n].cat === cat && G.sel.indexOf(i) < 0);
    if (hi < 0) return;
    G.uni = { cat: cat, hi: hi }; beep([523, 784, 1046], 0.12, 'triangle'); renderCustom();
  };
  const confirmCustom = () => {
    if (!G || G.st !== 'custom') return;
    const p = G.p, uni = G.uni;
    p.q = G.sel.map(i => G.hand[i]);
    const gone = new Set(G.sel); if (G.uni) gone.add(G.uni.hi);
    if (G.uni) { p.soul = G.uni.cat; p.soulT = 3; if (p.soul === 'guard') p.bar = 1; flash('SOUL UNISON: ' + SOULS[p.soul].n + '!', SOULS[p.soul].col); talk(nv().n + ' became ' + SOULS[p.soul].n + ': ' + SOULS[p.soul].fx, true); }
    G.hand = G.hand.filter((c, i) => !gone.has(i));
    G.sel = []; G.uni = null; G.gauge = 0; G.st = 'fight';
    const ov = g$('nv-ov'); if (ov) { ov.style.display = 'none'; ov.innerHTML = ''; }
    beep([523, 659, 784, 1046], 0.08, 'square');
    if (!uni) flash(G.turn === 1 ? 'BATTLE START!' : 'GO!', '#fde047');
    const cv = g$('nv-cv'); if (cv) cv.focus();
  };
  const renderCustom = () => {
    const ov = g$('nv-ov'); if (!ov || !G) return;
    const h = G.hand, ok = unisonOK();
    const cards = h.map((c, i) => {
      const s = G.sel.indexOf(i), u = G.uni && G.uni.hi === i, can = s >= 0 || canPick(i);
      const cls = s >= 0 ? 'bg-amber-300 text-black border-amber-500' : u ? 'bg-purple-700 border-purple-300 line-through' : can ? 'bg-slate-700 hover:bg-slate-600 border-slate-400' : 'bg-slate-800 opacity-40 border-slate-700';
      return `<button data-h='${i}' class='p-1 rounded border text-[10px] leading-tight ${cls}' title='${CH[c.n].tip}'><div class='text-lg'>${CH[c.n].i}</div><b>${c.n}</b><div class='font-mono'>${CH[c.n].d || ''} [${c.c}]</div>${s >= 0 ? `<div class='font-bold'>#${s + 1}</div>` : ''}</button>`;
    }).join('');
    const souls = Object.keys(SOULS).map(k => {
      const has = h.some((c, i) => CH[c.n].cat === k && G.sel.indexOf(i) < 0), on = G.uni && G.uni.cat === k;
      return `<button data-s='${k}' ${has && (ok || on) ? '' : 'disabled'} class='px-1 py-0.5 rounded border text-[10px] ${on ? 'bg-purple-500' : 'bg-slate-700'} disabled:opacity-30' title='${SOULS[k].fx}'>${SOULS[k].i} ${SOULS[k].n}</button>`;
    }).join(' ');
    ov.style.display = 'flex';
    ov.innerHTML = `<div class='m-auto w-full max-w-[470px] p-2 text-white'>
      <div class='flex justify-between items-center mb-1'><b class='text-cyan-300'>CUSTOM :: Turn ${G.turn}</b><span class='text-[10px] font-mono'>Folder left: ${G.deck.length} &bull; HP ${G.p.hp}/${G.p.max} &bull; ${EMO[G.p.emo].f} ${EMO[G.p.emo].l}</span></div>
      <div class='grid grid-cols-5 gap-1'>${cards || "<div class='col-span-5 text-slate-400'>Folder empty. Fight with your Buster!</div>"}</div>
      <div class='mt-1 text-[10px]'>Selected: ${G.sel.map(i => h[i].n + ' ' + h[i].c).join(' &rarr; ') || 'none'} (max 5, same code or same name; * fits any code)</div>
      <div class='mt-1 text-[10px]'>Soul Unison (sacrifice a matching chip, lasts 3 turns): ${souls}${ok ? '' : " <span class='text-amber-300'>" + (G.p.soul ? 'already in Unison' : 'blocked while ' + EMO[G.p.emo].l) + '</span>'}</div>
      <div class='flex gap-1 mt-1 justify-end'><button id='nv-clr' class='px-2 py-0.5 rounded bg-slate-600 text-[11px]'>Clear</button><button id='nv-ok' class='px-3 py-0.5 rounded bg-blue-600 font-bold text-[11px]'>OK (Enter)</button></div></div>`;
    ov.querySelectorAll('[data-h]').forEach(b => b.onclick = () => pickHand(+b.dataset.h));
    ov.querySelectorAll('[data-s]').forEach(b => b.onclick = () => pickSoul(b.dataset.s));
    g$('nv-clr').onclick = () => window.petClearChips();
    g$('nv-ok').onclick = () => confirmCustom();
  };

  /* ---------------- combat ---------------- */
  const atkMult = (isChip) => {
    const p = G.p;
    if (p.emo === 'full') { p.emo = 'normal'; return 2; }
    if (p.emo === 'angry' && isChip) { p.emo = 'normal'; return 2; }
    return 1;
  };
  const px = (x) => GX + x * PW + PW / 2, py = (y) => GY + y * PH + PH / 2;
  const dmgEnemy = (e, d, plain) => {
    if (!e || e.hp <= 0) return;
    d = Math.round(d);
    const counter = e.st === 'wind' && !plain; // plain Buster pellets never counter
    e.hp = Math.max(0, e.hp - d); e.fl = 0.15;
    fx(px(e.x), py(e.y) - 20, String(d), '#fff');
    if (counter) {
      G.counters++; e.st = 'stun'; e.t = 1;
      if (!G.p.dark && G.p.emo !== 'worried') { G.p.emo = 'full'; flash('COUNTER! FULL SYNCHRO', '#38bdf8'); beep([880, 1320], 0.1, 'triangle'); }
      else flash('COUNTER!', '#38bdf8');
    }
    if (e.hp <= 0) { fx(px(e.x), py(e.y), '💥', '#fff', 'boom'); beep([220, 110], 0.15, 'sawtooth'); }
  };
  const hitPanel = (x, y, d) => { if (x < 0 || x > 5 || y < 0 || y > 2) return; fx(px(x), py(y), '✦', '#fde047', 'hit'); dmgEnemy(enemyAt(x, y), d); };
  const firstInRow = () => G.en.filter(e => e.hp > 0 && e.y === G.p.y && e.x > G.p.x).sort((a, b) => a.x - b.x)[0];
  const hitRow = (d, plain) => { const e = firstInRow(); G.fx.push({ k: 'beam', y: G.p.y, x0: G.p.x, x1: e ? e.x : 6, t: 0.12, col: '#fde047' }); if (e) dmgEnemy(e, d, plain); return e; };
  const dmgPlayer = (d) => {
    const p = G.p;
    if (G.st !== 'fight' || p.inv > 0 || p.invis > 0) return;
    if (p.bar > 0) { p.bar = 0; p.inv = 0.3; fx(px(p.x), py(p.y) - 30, 'BLOCK', '#67e8f9'); beep([1200], 0.05, 'triangle'); return; }
    if (p.soul === 'guard') d = Math.ceil(d / 2);
    d = Math.round(d);
    p.hp = Math.max(0, p.hp - d); p.inv = 1; p.hits++;
    fx(px(p.x), py(p.y) - 30, '-' + d, '#f87171');
    beep([150, 90], 0.12, 'sawtooth');
    if (p.emo === 'full') p.emo = 'normal';
    if (G.t - p.lastHit < 3 && !p.dark && p.emo === 'normal' && p.hp > p.max * 0.25) { p.emo = 'angry'; flash('ANGRY! Next chip x2', '#f87171'); }
    p.lastHit = G.t;
    if (p.hp <= 0) lose();
  };
  const move = (dx, dy) => {
    if (!G || G.st !== 'fight') return;
    const p = G.p, x = p.x + dx, y = p.y + dy;
    if (x < 0 || x > 5 || y < 0 || y > 2 || G.own[y][x] !== 'p') return;
    p.x = x; p.y = y; beep([300], 0.02, 'square', 0.015);
  };
  const busterDown = () => { if (G && G.st === 'fight' && !G.p.charging) { G.p.charging = true; G.p.ch = 0; } };
  const busterUp = () => {
    if (!G || !G.p.charging) return;
    const p = G.p, n = nv(); p.charging = false;
    if (G.st !== 'fight') return;
    if (p.ch >= n.charge) {
      const m = atkMult(false);
      if (p.soul === 'blade') { [[1, -1], [1, 0], [1, 1]].forEach(r => hitPanel(p.x + r[0], p.y + r[1], n.cd * 2 * m)); G.fx.push({ k: 'slash', x: p.x + 1, y: p.y, t: 0.2 }); }
      else if (p.soul === 'blast') { const e = hitRow(n.cd * m); if (e) { const ex = e.x, ey = e.y; G.en.filter(o => o !== e && Math.abs(o.x - ex) <= 1 && Math.abs(o.y - ey) <= 1).forEach(o => dmgEnemy(o, n.cd * m)); fx(px(ex), py(ey), '💥', '#fff', 'boom'); } }
      else hitRow(n.cd * m);
      beep([880, 440], 0.12, 'square');
    } else if (p.cd <= 0) {
      p.cd = 0.12;
      hitRow((n.bus + (p.soul === 'swift' ? 2 : 0)) * (p.dark ? 2 : 1), true);
      beep([700], 0.03, 'square', 0.02);
    }
    p.ch = 0;
  };
  const grab = () => {
    let cmin = 6;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) if (G.own[y][x] === 'e') cmin = Math.min(cmin, x);
    if (cmin >= 5) { flash('Nothing to grab', '#e2e8f0'); return; }
    for (let y = 0; y < 3; y++) { const e = enemyAt(cmin, y); if (e) dmgEnemy(e, 10); else G.own[y][cmin] = 'p'; }
    flash('AREA GRAB!', '#f87171');
  };
  const useChip = () => {
    if (!G || G.st !== 'fight' || !G.p.q.length) { if (G && G.st === 'fight') beep([180], 0.06, 'sawtooth'); return; }
    const p = G.p, c = p.q.shift(), C = CH[c.n];
    let d = C.d;
    if (p.soul === 'blade' && C.k === 'sword') d += 30;
    if (p.soul === 'blast' && C.cat === 'blast') d += 40;
    const dmgKinds = ['shot', 'sword', 'bomb', 'wave', 'spread'];
    const m = dmgKinds.indexOf(C.k) >= 0 ? atkMult(true) : 1;
    d *= m;
    flash(c.n + (m > 1 ? ' x2!' : ''), '#e0f2fe');
    if (C.k === 'shot') hitRow(d);
    else if (C.k === 'sword') { C.r.forEach(r => hitPanel(p.x + r[0], p.y + r[1], d)); G.fx.push({ k: 'slash', x: p.x + 1, y: p.y, t: 0.2 }); if (C.dark) { p.dark = true; p.emo = 'dark'; talk('The dark power is surging... Buster doubled, but no Soul Unison or Full Synchro now.', true); } }
    else if (C.k === 'bomb') G.hz.push({ x: p.x + 3, y: p.y, t: 0.5, t0: 0.5, d: d, own: 'p', sx: p.x });
    else if (C.k === 'wave') G.pr.push({ x: p.x + 0.5, y: p.y, v: 5, d: d, own: 'p', hit: [] });
    else if (C.k === 'spread') { const e = hitRow(d); if (e) { const ex = e.x, ey = e.y; G.en.filter(o => o !== e && Math.abs(o.x - ex) <= 1 && Math.abs(o.y - ey) <= 1).forEach(o => dmgEnemy(o, d)); } }
    else if (C.k === 'heal') { p.hp = Math.min(p.max, p.hp + d); fx(px(p.x), py(p.y) - 30, '+' + d, '#4ade80'); beep([523, 784], 0.12, 'triangle'); }
    else if (C.k === 'barrier') { p.bar = 1; beep([1046], 0.08, 'triangle'); }
    else if (C.k === 'invis') { p.invis = 4; }
    else if (C.k === 'grab') grab();
    beep([500, 750], 0.06, 'square');
  };
  const tryMove = (e, x, y) => {
    if (x < 0 || x > 5 || y < 0 || y > 2 || G.own[y][x] !== 'e' || enemyAt(x, y)) return false;
    e.x = x; e.y = y; return true;
  };
  const enemyAI = (e, dt) => {
    const p = G.p;
    e.fl -= dt; e.t -= dt;
    if (G.own[e.y][e.x] !== 'e') { for (let x = 3; x < 6; x++) if (tryMove(e, x, e.y)) break; }
    if (e.t > 0) return;
    const v = VIR[e.k], spd = 1 / (0.9 + 0.1 * e.lv);
    if (e.st === 'wind') {
      if (e.k === 'hat') G.pr.push({ x: e.x - 0.5, y: e.y, v: -3.2, d: 10 * e.lv, own: 'e', hit: [] });
      else if (e.k === 'tur') { G.fx.push({ k: 'beam', y: e.y, x0: e.x, x1: -1, t: 0.12, col: '#f87171' }); if (p.y === e.y) dmgPlayer(20 * e.lv); }
      else if (e.k === 'bom') G.hz.push({ x: p.x, y: p.y, t: 1.1, t0: 1.1, d: 30 * e.lv, own: 'e', sx: e.x });
      else if (e.k === 'fox') for (let i = 1; i <= 2; i++) { const fxX = e.x - i; G.fx.push({ k: 'fire', x: fxX, y: e.y, t: 0.35 }); if (p.x === fxX && p.y === e.y) dmgPlayer(40 * e.lv); }
      beep([260], 0.05, 'sawtooth', 0.02);
      e.st = 'idle'; e.t = v.cd * spd * (0.8 + Math.random() * 0.4); return;
    }
    if (e.st === 'stun') { e.st = 'idle'; e.t = 0.5; return; }
    if (e.k === 'hat') { if (e.y !== p.y && Math.random() < 0.6 && tryMove(e, e.x, p.y)) { e.t = 0.6; return; } e.st = 'wind'; e.t = 0.55; }
    else if (e.k === 'tur') { if (e.y !== p.y) { tryMove(e, e.x, Math.random() < 0.6 ? p.y : Math.floor(Math.random() * 3)); e.t = 0.7; return; } e.st = 'wind'; e.t = 0.45; }
    else if (e.k === 'bom') { e.st = 'wind'; e.t = 0.6; }
    else if (e.k === 'fox') {
      let moved = false;
      for (let x = 3; x < 6 && !moved; x++) { if (G.own[p.y][x] === 'e') moved = (e.x === x && e.y === p.y) || tryMove(e, x, p.y); }
      if (!moved) tryMove(e, 3 + Math.floor(Math.random() * 3), Math.floor(Math.random() * 3));
      e.st = 'wind'; e.t = 0.7;
    }
  };
  const step = (dt) => {
    if (!G) return;
    G.msgT = Math.max(0, G.msgT - dt);
    G.fx.forEach(f => f.t -= dt); G.fx = G.fx.filter(f => f.t > 0);
    if (G.st !== 'fight') return;
    const p = G.p;
    G.t += dt;
    G.gauge = Math.min(1, G.gauge + dt / (p.soul === 'swift' ? 4 : 8));
    p.inv = Math.max(0, p.inv - dt); p.invis = Math.max(0, p.invis - dt); p.cd -= dt;
    if (p.charging) p.ch += dt;
    if (!p.dark) {
      if (p.hp <= p.max * 0.25 && (p.emo === 'normal' || p.emo === 'angry')) { p.emo = 'worried'; talk('HP is low... careful! (Worried: no Soul Unison)', false); }
      else if (p.hp > p.max * 0.25 && p.emo === 'worried') p.emo = 'normal';
    } else p.emo = 'dark';
    G.en.forEach(e => { if (e.hp > 0) enemyAI(e, dt); });
    G.pr.forEach(o => {
      o.x += o.v * dt; const c = Math.round(o.x);
      if (o.own === 'e') { if (c === p.x && o.y === p.y) { dmgPlayer(o.d); o.dead = 1; } if (o.x < -0.5) o.dead = 1; }
      else { const e = enemyAt(c, o.y); if (e && o.hit.indexOf(e) < 0) { o.hit.push(e); dmgEnemy(e, o.d); } if (o.x > 5.5) o.dead = 1; }
    });
    G.pr = G.pr.filter(o => !o.dead);
    G.hz.forEach(h => {
      h.t -= dt;
      if (h.t <= 0) { h.dead = 1; fx(px(h.x), py(h.y), '💥', '#fff', 'boom'); if (h.own === 'e') { if (p.x === h.x && p.y === h.y) dmgPlayer(h.d); } else hitPanel(h.x, h.y, h.d); }
    });
    G.hz = G.hz.filter(h => !h.dead);
    if (G.st === 'fight' && G.en.every(e => e.hp <= 0)) win();
  };

  /* ---------------- results ---------------- */
  const overlay = (html) => { const ov = g$('nv-ov'); if (ov) { ov.style.display = 'flex'; ov.innerHTML = html; } };
  const win = () => {
    const p = G.p, t = G.t;
    G.st = 'win';
    let s = 10;
    if (t >= 30) s -= 3; else if (t >= 15) s -= 2; else if (t >= 8) s -= 1;
    s -= Math.min(4, p.hits); s += Math.min(2, G.counters); if (p.dark) s -= 1;
    s = Math.max(1, Math.min(10, s));
    const rank = s >= 10 ? 'S' : String(s);
    let rn, rc;
    if (s >= 10) { rn = rnd(['HiCannon', 'LongSword', 'Spreader', 'AreaGrab', 'WideSword']); rc = '*'; }
    else if (s >= 7) { rn = rnd(Object.keys(CH).filter(k => !CH[k].dark)); rc = rnd(CH[rn].codes.split('')); }
    else { rn = rnd(['Cannon', 'Sword', 'MiniBomb', 'Recover', 'Barrier']); rc = rnd(CH[rn].codes.split('')); }
    S.lib.push([rn, rc]); S.wins++; S.battles++;
    if (!S.best || rank === 'S' || (S.best !== 'S' && s > +S.best)) S.best = rank;
    save();
    const fr = frags(s * 5);
    xp(20 + s * 5, 'NetNavi battle won (rank ' + rank + ')');
    beep([523, 659, 784, 1046, 1318], 0.15, 'triangle');
    talk(nv().n + ': Enemy deleted! Rank ' + rank + '. Got ' + rn + ' ' + rc + '!', true);
    overlay(`<div class='m-auto text-center text-white p-3'><div class='text-2xl font-black text-cyan-300'>ENEMY DELETED!</div>
      <div class='font-mono text-sm mt-1'>Time ${t.toFixed(1)}s &bull; Hits taken ${p.hits} &bull; Counters ${G.counters}</div>
      <div class='text-4xl font-black text-amber-300 my-1'>Busting Level ${rank}</div>
      <div class='text-sm'>Reward chip added to Library: <b>${chipLabel(rn, rc)}</b></div>
      <div class='text-[11px] text-slate-300'>+${s * 5} BugFrags (total ${fr}) &bull; Wins ${S.wins}</div>
      <div class='flex gap-1 justify-center mt-2'><button id='nv-next' class='px-3 py-1 rounded bg-blue-600 font-bold'>Next Battle</button><button id='nv-claim' class='px-3 py-1 rounded bg-amber-500 text-black font-bold'>Claim Daily Bonus</button></div></div>`);
    g$('nv-next').onclick = newBattle; g$('nv-claim').onclick = () => window.petClaimRewards();
    renderLib();
  };
  const lose = () => {
    G.st = 'lose'; S.battles++; S.losses++; save();
    beep([392, 330, 262, 196], 0.25, 'triangle');
    talk(nv().n + ' was deleted... Let us retry, Operator.', true);
    overlay(`<div class='m-auto text-center text-white p-3'><div class='text-2xl font-black text-red-400'>NETNAVI DELETED</div><div class='text-[11px] mt-1'>Tip: hit a virus with a chip or charge shot while it flashes "!" for a counter and Full Synchro.</div><button id='nv-retry' class='mt-2 px-3 py-1 rounded bg-blue-600 font-bold'>Retry</button></div>`);
    g$('nv-retry').onclick = newBattle;
  };

  /* ---------------- drawing ---------------- */
  const draw = () => {
    if (!G || !ctx) return;
    const c = ctx, p = G.p, n = nv(), T = performance.now() / 1000;
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#020617'); bg.addColorStop(1, '#0c4a6e');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(56,189,248,0.08)'; for (let i = 0; i < W; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); }
    for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) {
      const X = GX + x * PW, Y = GY + y * PH, mine = G.own[y][x] === 'p';
      c.fillStyle = mine ? '#b91c1c' : '#1d4ed8'; c.fillRect(X + 2, Y + 2, PW - 4, PH - 4);
      c.fillStyle = mine ? '#ef4444' : '#3b82f6'; c.fillRect(X + 2, Y + 2, PW - 4, 8);
      c.strokeStyle = '#e2e8f0'; c.lineWidth = 1; c.strokeRect(X + 2.5, Y + 2.5, PW - 5, PH - 5);
    }
    G.hz.forEach(h => { if (h.x < 0 || h.x > 5) return; if (Math.floor(T * 8) % 2) { c.fillStyle = 'rgba(250,204,21,0.55)'; c.fillRect(GX + h.x * PW + 4, GY + h.y * PH + 4, PW - 8, PH - 8); }
      const k = 1 - h.t / h.t0, sx = px(h.sx) + (px(h.x) - px(h.sx)) * k, sy = py(h.y) - 10 - Math.sin(k * Math.PI) * 50; c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('💣', sx, sy); });
    G.fx.filter(f => f.k === 'fire').forEach(f => { if (f.x >= 0) { c.fillStyle = 'rgba(249,115,22,0.75)'; c.fillRect(GX + f.x * PW + 4, GY + f.y * PH + 4, PW - 8, PH - 8); } });
    const ents = G.en.filter(e => e.hp > 0).map(e => ({ e: e, y: e.y })).concat([{ p: 1, y: p.y }]).sort((a, b) => a.y - b.y);
    c.textAlign = 'center'; c.textBaseline = 'bottom';
    ents.forEach(o => {
      if (o.p) {
        const X = px(p.x), Y = py(p.y) + 16;
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(X, Y - 2, 18, 5, 0, 0, 7); c.fill();
        if (p.soul) { c.fillStyle = SOULS[p.soul].col + '66'; c.beginPath(); c.arc(X, Y - 18, 22, 0, 7); c.fill(); }
        if (p.dark) { c.fillStyle = 'rgba(88,28,135,0.55)'; c.beginPath(); c.arc(X, Y - 18, 24, 0, 7); c.fill(); }
        c.globalAlpha = p.invis > 0 ? 0.35 : (p.inv > 0 && Math.floor(T * 20) % 2 ? 0.3 : 1);
        c.font = '32px sans-serif'; c.fillText(n.i, X, Y);
        c.globalAlpha = 1;
        if (p.bar) { c.strokeStyle = '#67e8f9'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y - 18, 24, 0, 7); c.stroke(); }
        if (p.charging && p.ch > 0.2) { const full = p.ch >= n.charge; c.strokeStyle = full ? (Math.floor(T * 10) % 2 ? '#f0abfc' : '#a855f7') : '#facc15'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y - 18, 20, -1.57, -1.57 + 6.283 * Math.min(1, p.ch / n.charge)); c.stroke(); }
        if (p.q.length) { c.font = 'bold 10px monospace'; c.fillStyle = '#fff'; c.fillText(CH[p.q[0].n].i + p.q[0].n, X, Y - 40); }
      } else {
        const e = o.e, v = VIR[e.k], sh = e.st === 'wind' ? Math.sin(T * 60) * 2 : 0, X = px(e.x) + sh, Y = py(e.y) + 16;
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(X, Y - 2, 16, 5, 0, 0, 7); c.fill();
        c.globalAlpha = e.fl > 0 ? 0.4 : 1; c.font = '28px sans-serif'; c.fillText(v.i, X, Y); c.globalAlpha = 1;
        c.font = 'bold 11px monospace'; c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeText(e.hp, X, Y + 13); c.fillText(e.hp, X, Y + 13);
        if (e.st === 'wind') { c.font = 'bold 16px sans-serif'; c.fillStyle = '#f87171'; c.fillText('!', X, Y - 30); }
        if (e.st === 'stun') { c.font = '12px sans-serif'; c.fillText('💫', X, Y - 30); }
      }
    });
    G.pr.forEach(o => { c.font = '18px sans-serif'; c.fillStyle = o.own === 'e' ? '#fca5a5' : '#fde047'; c.fillText('〰', GX + o.x * PW + PW / 2, py(o.y) + 14); });
    G.fx.forEach(f => {
      if (f.k === 'beam') { c.strokeStyle = f.col; c.lineWidth = 3; c.beginPath(); c.moveTo(px(f.x0), py(f.y) - 4); c.lineTo(Math.max(0, Math.min(W, px(f.x1))), py(f.y) - 4); c.stroke(); }
      else if (f.k === 'slash') { c.strokeStyle = '#e0f2fe'; c.lineWidth = 4; c.beginPath(); c.arc(px(f.x) - 20, py(f.y), 34, -1.1, 1.1); c.stroke(); }
      else if (f.k !== 'fire') { c.font = f.k === 'boom' ? '26px sans-serif' : 'bold 13px monospace'; c.fillStyle = f.col; c.globalAlpha = Math.min(1, f.t * 2); c.fillText(f.txt, f.x, f.y - (0.8 - f.t) * 30); c.globalAlpha = 1; }
    });
    // HUD
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.fillStyle = '#0f172a'; c.fillRect(6, 6, 96, 26); c.strokeStyle = '#94a3b8'; c.lineWidth = 1; c.strokeRect(6.5, 6.5, 95, 25);
    c.font = 'bold 18px monospace'; c.fillStyle = p.hp <= p.max * 0.25 ? '#f87171' : '#fff'; c.fillText(String(p.hp).padStart(4, ' '), 14, 26);
    c.font = '9px monospace'; c.fillStyle = '#94a3b8'; c.fillText('HP', 80, 26);
    const em = EMO[p.emo]; c.fillStyle = em.c; c.fillRect(6, 36, 96, 40); c.strokeStyle = p.emo === 'full' ? '#7dd3fc' : '#94a3b8'; c.strokeRect(6.5, 36.5, 95, 39);
    c.font = '22px sans-serif'; c.fillText(em.f, 10, 66); c.font = 'bold 9px sans-serif'; c.fillStyle = '#fff'; c.fillText(em.l, 40, 54); c.font = '8px sans-serif'; c.fillText(p.emo === 'full' ? 'next atk x2' : p.emo === 'angry' ? 'next chip x2' : p.emo === 'dark' ? 'buster x2' : p.emo === 'worried' ? 'no unison' : 'steady', 40, 66);
    const gx = 150, gw = 180; c.fillStyle = '#1e293b'; c.fillRect(gx, 8, gw, 14); c.fillStyle = G.gauge >= 1 ? (Math.floor(T * 4) % 2 ? '#f0abfc' : '#38bdf8') : '#38bdf8'; c.fillRect(gx + 1, 9, (gw - 2) * G.gauge, 12);
    c.strokeStyle = '#e2e8f0'; c.strokeRect(gx + 0.5, 8.5, gw, 14); c.font = 'bold 9px monospace'; c.fillStyle = '#0f172a'; c.textAlign = 'center'; c.fillText(G.gauge >= 1 ? 'CUSTOM READY: press C / L' : 'CUSTOM', gx + gw / 2, 19);
    c.textAlign = 'right'; c.font = 'bold 10px sans-serif'; c.fillStyle = n.col; c.fillText(n.n, W - 8, 18);
    if (p.soul) { c.fillStyle = SOULS[p.soul].col; c.fillText(SOULS[p.soul].i + ' ' + SOULS[p.soul].n + ' (' + p.soulT + ' turn' + (p.soulT > 1 ? 's' : '') + ')', W - 8, 32); }
    c.textAlign = 'left'; c.font = '10px monospace'; c.fillStyle = '#e2e8f0';
    c.fillText('CHIPS: ' + (p.q.length ? p.q.map(q => q.n + ' ' + q.c).join(', ') : '(none)  Buster only'), 110, 46);
    c.fillText('T ' + G.t.toFixed(1) + 's  Turn ' + G.turn + '  Virus ' + G.en.filter(e => e.hp > 0).length, 110, 60);
    if (G.msgT > 0) { c.textAlign = 'center'; c.font = 'bold 20px sans-serif'; c.globalAlpha = Math.min(1, G.msgT); c.strokeStyle = '#000'; c.lineWidth = 4; c.strokeText(G.msg, W / 2, 100); c.fillStyle = G.msgC; c.fillText(G.msg, W / 2, 100); c.globalAlpha = 1; }
  };
  const loop = (ts) => {
    const dt = Math.min(0.05, ((ts || 0) - last) / 1000 || 0); last = ts || 0;
    step(dt); draw();
    raf = requestAnimationFrame(loop);
  };

  /* ---------------- folder / library UI ---------------- */
  const renderLib = () => {
    const f = g$('nv-fold'), l = g$('nv-lib'), st = g$('nv-stat');
    if (st) st.textContent = `Wins ${S.wins} • Losses ${S.losses} • Best rank ${S.best || '-'} • Library ${S.lib.length} chips • Hand size ${S.hand}`;
    if (f) {
      f.innerHTML = S.folder.map((c, i) => `<button data-f='${i}' class='px-1 py-0.5 border rounded text-[10px] text-left ${libSel === i ? 'bg-amber-200 border-amber-500' : 'bg-white hover:bg-blue-50'}'>${chipLabel(c[0], c[1])}</button>`).join('');
      f.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { libSel = libSel === +b.dataset.f ? -1 : +b.dataset.f; renderLib(); });
    }
    if (l) {
      l.innerHTML = S.lib.length ? S.lib.map((c, i) => `<button data-l='${i}' class='px-1 py-0.5 border rounded text-[10px] ${libSel >= 0 ? 'bg-emerald-50 hover:bg-emerald-200' : 'bg-white'}'>${chipLabel(c[0], c[1])}</button>`).join('') : "<span class='text-slate-500'>Win battles to earn chips. They land here.</span>";
      l.querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
        if (libSel < 0) { talk('Pick a Folder slot first, then a Library chip to swap in.'); return; }
        const li = +b.dataset.l, t = S.folder[libSel]; S.folder[libSel] = S.lib[li]; S.lib[li] = t; save();
        talk('Swapped in ' + S.folder[libSel].join(' ') + '. Takes effect next battle.'); libSel = -1; renderLib();
      });
    }
  };

  /* ---------------- input ---------------- */
  const isField = (e) => { const t = e.target && e.target.tagName; return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT'; };
  const onKey = (e) => {
    if (!G || !g$('nv-cv') || isField(e)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (G.st === 'custom') {
      if (k === 'Enter' || k === 'c' || k === 'l') { e.preventDefault(); confirmCustom(); }
      else if (/^[0-9]$/.test(k)) { e.preventDefault(); pickHand(k === '0' ? 9 : +k - 1); }
      return;
    }
    if (G.st !== 'fight') { if (k === 'Enter') { e.preventDefault(); newBattle(); } return; }
    const mv = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] }[k];
    if (mv) { e.preventDefault(); move(mv[0], mv[1]); }
    else if (k === ' ' || k === 'j' || k === 'z') { e.preventDefault(); if (!e.repeat) busterDown(); }
    else if (k === 'k' || k === 'x') { e.preventDefault(); useChip(); }
    else if (k === 'c' || k === 'l' || k === 'Enter') { e.preventDefault(); if (G.gauge >= 1) openCustom(); else flash('Gauge not full', '#e2e8f0'); }
  };
  const onKeyUp = (e) => { if (!G || isField(e)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === ' ' || k === 'j' || k === 'z') { e.preventDefault(); busterUp(); } };

  /* ---------------- pet function overrides ---------------- */
  window.petInitAudio = function () {
    beep([660, 990], 0.08, 'square');
    frags(0);
    if (g$('nv-cv')) newBattle();
  };
  window.petQueueChip = function (name, code, dmg, icon) {
    if (!G) return false;
    const base = String(name || '').split(' ')[0];
    if (!CH[base]) { talk('Unknown chip: ' + name); return false; }
    if (G.st === 'custom') {
      const i = G.hand.findIndex((c, j) => c.n === base && (!code || c.c === code || c.c === '*') && G.sel.indexOf(j) < 0);
      if (i < 0) { talk(base + ' is not in this hand.'); return false; }
      return pickHand(i);
    }
    if (G.st === 'fight') {
      const q = G.p.q.concat([{ n: base, c: String(code || '*') }]);
      const codes = new Set(q.map(c => c.c).filter(c => c !== '*')), names = new Set(q.map(c => c.n));
      if (q.length > 5 || (codes.size > 1 && names.size > 1)) { talk('That chip does not fit the queue (5 max, same code or name).'); return false; }
      G.p.q = q; return true;
    }
    return false;
  };
  window.petClearChips = function () {
    if (!G) return;
    if (G.st === 'custom') { G.sel = []; G.uni = null; renderCustom(); }
    else G.p.q = [];
    beep([300, 200], 0.08, 'triangle'); say('Chip selection cleared');
  };
  window.petTransmitChips = function () {
    if (!G) return;
    if (G.st === 'custom') confirmCustom();
    else if (G.st === 'fight') useChip();
  };
  window.petClaimRewards = function () {
    const today = new Date().toISOString().slice(0, 10);
    if (lsGet('nx_navi_daily', '') === today) { talk('Daily bonus already claimed. Come back tomorrow!', true); return; }
    const n = rnd(['Cannon', 'Sword', 'MiniBomb', 'Recover', 'Barrier', 'WideSword']), c = rnd(CH[n].codes.split(''));
    S.lib.push([n, c]); save(); lsSet('nx_navi_daily', today);
    const f = frags(25);
    xp(15, 'Claimed Nexus PET daily bonus');
    beep([784, 988, 1175], 0.12, 'triangle');
    talk('Daily bonus: +25 BugFrags (now ' + f + ') and ' + n + ' ' + c + ' added to your Library.', true);
    renderLib();
  };

  /* ---------------- public hook (used by KimbaCat Open-API) ---------------- */
  window.NAVI = {
    chips: CH, souls: SOULS, viruses: VIR, navis: NAVIS,
    data: () => JSON.parse(JSON.stringify(S)),
    set: (o) => { if (o && NAVIS[o.navi]) S.navi = o.navi; if (o && o.hand) S.hand = Math.max(5, Math.min(10, +o.hand || 5)); save(); return JSON.parse(JSON.stringify(S)); },
    state: () => G ? { status: G.st, turn: G.turn, hp: G.p.hp, max: G.p.max, emotion: G.p.emo, soul: G.p.soul, gauge: +G.gauge.toFixed(2), viruses: G.en.map(e => ({ name: VIR[e.k].n, hp: e.hp, x: e.x, y: e.y })) } : null
  };

  /* ---------------- APPS.pet ---------------- */
  if (typeof APPS === 'undefined') return;
  const B = "xo px-2 py-1 rounded font-bold select-none";
  APPS.pet = {
    l: 'Nexus PET', t: 'Nexus PET :: NetNavi Battle Terminal',
    h: `<div class='flex flex-col gap-2 font-sans text-xs text-slate-900'>
      <div class='bg-gradient-to-r from-blue-900 via-indigo-900 to-pink-800 text-white p-2 rounded flex flex-wrap gap-2 justify-between items-center shadow'>
        <div><div class='font-bold tracking-wide'>⚡ NEXUS PET OS // NETNAVI BATTLE TERMINAL</div><div class='text-[9px] text-cyan-300 font-mono'>Folder 30 &bull; BugFrags: <span id='pet-bugfrags'>0</span></div></div>
        <div class='flex gap-1 items-center text-[10px]'>
          <label>Navi <select id='nv-navi' class='text-black text-[10px]' aria-label='NetNavi'><option value='tomcat'>Tomcat.EXE</option><option value='kimbacat'>KimbaCat.EXE</option></select></label>
          <label>Hand <select id='nv-hand' class='text-black text-[10px]' aria-label='Custom hand size'>${[5, 6, 7, 8, 9, 10].map(n => `<option>${n}</option>`).join('')}</select></label>
          <button class='xo px-2 py-0.5 rounded text-black' id='nv-new'>New Battle</button></div></div>
      <div class='bg-slate-900 text-cyan-100 border border-blue-400 rounded p-1 text-[10px]' id='mm-speech' role='status'>"Jacking in..."</div>
      <div class='relative mx-auto w-full' style='max-width:480px'>
        <canvas id='nv-cv' width='480' height='270' tabindex='0' class='w-full rounded border-2 border-blue-500 outline-none' aria-label='NetNavi battle grid. Arrows or WASD move, Space buster (hold to charge), X uses chip, C opens Custom.'></canvas>
        <div id='nv-ov' class='absolute inset-0 bg-slate-950/90 rounded overflow-auto' style='display:none'></div>
      </div>
      <div class='flex flex-wrap justify-center items-center gap-3'>
        <div class='grid grid-cols-3 gap-0.5 w-24' aria-label='D-pad'><span></span><button class='${B}' data-d='0,-1' aria-label='Up'>▲</button><span></span><button class='${B}' data-d='-1,0' aria-label='Left'>◀</button><span></span><button class='${B}' data-d='1,0' aria-label='Right'>▶</button><span></span><button class='${B}' data-d='0,1' aria-label='Down'>▼</button><span></span></div>
        <button class='${B} bg-amber-100 h-12 w-16' id='nv-b' title='Tap to shoot, hold to charge'>B<br><span class='text-[9px] font-normal'>Buster</span></button>
        <button class='${B} bg-blue-100 h-12 w-16' id='nv-a'>A<br><span class='text-[9px] font-normal'>Chip</span></button>
        <button class='${B} bg-pink-100 h-12 w-16' id='nv-c'>CUST<br><span class='text-[9px] font-normal'>Custom</span></button>
        <div class='text-[10px] text-slate-600 max-w-[200px]'>Keys: Arrows/WASD move &bull; Space/J/Z buster (hold = charge) &bull; X/K chip &bull; C/L/Enter Custom &bull; 1-9,0 pick chips. Hit a virus with a chip or charge shot while it shows "!" for a counter.</div>
      </div>
      <details class='border rounded bg-white p-1'><summary class='cursor-pointer font-bold text-blue-900'>📁 Folder (30) and Library &bull; <span id='nv-stat' class='font-normal text-slate-500'></span></summary>
        <div class='text-[10px] text-slate-500 my-1'>Click a Folder slot, then a Library chip to swap them. Changes apply next battle.</div>
        <div id='nv-fold' class='grid grid-cols-2 sm:grid-cols-5 gap-0.5'></div>
        <div class='font-bold mt-1'>Library</div><div id='nv-lib' class='flex flex-wrap gap-0.5'></div>
        <div class='text-[10px] text-slate-600 mt-1'><b>Emotions:</b> Full Synchro (counter-hit: next attack x2) &bull; Angry (hit twice fast: next chip x2) &bull; Worried (HP 25% or less: no Unison, a DarkSword may appear) &bull; Dark (used a dark chip: buster x2, no Synchro/Unison).<br><b>Souls:</b> ${Object.values(SOULS).map(s => s.i + ' ' + s.n + ': ' + s.fx).join(' &bull; ')}</div>
      </details>
      <div class='flex justify-end'><button class='xo px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]' onclick='petClaimRewards()'>Claim Daily Bonus</button></div>
    </div>`,
    mount() {
      const cv = g$('nv-cv'); if (!cv) return;
      ctx = cv.getContext('2d');
      const sn = g$('nv-navi'), sh = g$('nv-hand');
      sn.value = S.navi; sh.value = String(S.hand);
      sn.onchange = () => { S.navi = sn.value; save(); newBattle(); };
      sh.onchange = () => { S.hand = +sh.value; save(); talk('Custom hand size set to ' + S.hand + '.'); };
      g$('nv-new').onclick = () => newBattle();
      document.querySelectorAll('#wc [data-d]').forEach(b => b.onclick = () => { const d = b.dataset.d.split(','); move(+d[0], +d[1]); });
      const bb = g$('nv-b');
      bb.addEventListener('pointerdown', (e) => { e.preventDefault(); busterDown(); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => bb.addEventListener(ev, () => busterUp()));
      g$('nv-a').onclick = () => useChip();
      g$('nv-c').onclick = () => { if (!G) return; if (G.st === 'custom') confirmCustom(); else if (G.st === 'fight' && G.gauge >= 1) openCustom(); else flash('Gauge not full', '#e2e8f0'); };
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKeyUp);
      renderLib();
      window.petInitAudio();
      last = performance.now(); raf = requestAnimationFrame(loop);
      cv.focus();
      const prev = cl;
      cl = () => {
        cancelAnimationFrame(raf); raf = 0; G = null; ctx = null; libSel = -1;
        window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp);
        if (prev) try { prev(); } catch (_) {}
      };
    }
  };
  // Re-label the Start Menu entry built before this module loaded.
  const relabel = () => { try { document.querySelectorAll('#ml button').forEach(b => { if (/openApp\(["']pet["']\)/.test(b.getAttribute('onclick') || '')) b.innerHTML = `<span>${APPS.pet.t}</span><span class='text-[10px] text-slate-500 font-mono font-normal'>[${APPS.pet.l}]</span>`; }); } catch (_) {} };
  relabel(); window.addEventListener('DOMContentLoaded', relabel);
})();

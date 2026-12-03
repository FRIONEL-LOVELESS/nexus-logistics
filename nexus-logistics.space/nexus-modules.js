
    /* ===== MODULE: games ===== */
    try {
// ===== Nexus games module: Calculator, Paint, Solitaire, Pinball, Pacman =====
(function () {
  const say = (t) => { try { A11Y.say(t); } catch (e) {} };
  const beep = (f, d, ty, v) => { try { M_.t(f, d, ty || 'square', v || 0.03); } catch (e) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (e) {} };
  // Chain a cleanup into the global window cleanup slot `cl`
  const addCleanup = (fn) => { const prev = cl; cl = () => { try { fn(); } catch (e) {} if (prev) try { prev(); } catch (e) {} }; };

  // ---------------- CALCULATOR ----------------
  const C = { cur: '0', acc: null, op: null, fresh: true, mem: 0 };
  const fmt = (n) => {
    if (!isFinite(n)) return 'Error';
    let s = String(parseFloat(Number(n).toPrecision(12)));
    return s;
  };
  const show = () => { const d = $('calc-disp'); if (d) d.value = (C.mem !== 0 ? 'M  ' : '') + C.cur; };
  const apply = (a, op, b) => {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') return b === 0 ? NaN : a / b;
    return b;
  };
  window.calcOp = function (x) {
    if (C.cur === 'Error') { C.cur = '0'; C.fresh = true; }
    if (/^[0-9]$/.test(x)) {
      C.cur = (C.fresh || C.cur === '0') ? x : (C.cur.length < 16 ? C.cur + x : C.cur);
      C.fresh = false;
    } else if (x === '.') {
      if (C.fresh) { C.cur = '0.'; C.fresh = false; }
      else if (C.cur.indexOf('.') < 0) C.cur += '.';
    } else if (x === '+/-') {
      if (C.cur !== '0') C.cur = C.cur.charAt(0) === '-' ? C.cur.slice(1) : '-' + C.cur;
    } else if (x === 'sqrt') {
      const v = parseFloat(C.cur); C.cur = v < 0 ? 'Error' : fmt(Math.sqrt(v)); C.fresh = true;
    } else if (x === '%') {
      const v = parseFloat(C.cur); C.cur = fmt(C.acc !== null ? C.acc * v / 100 : v / 100); C.fresh = true;
    } else if ('+-*/'.indexOf(x) >= 0) {
      const v = parseFloat(C.cur);
      if (C.op && !C.fresh) { C.acc = apply(C.acc, C.op, v); C.cur = fmt(C.acc); }
      else if (C.acc === null || !C.op) C.acc = v;
      C.op = x; C.fresh = true;
    }
    beep([880], 0.03, 'square', 0.02);
    show();
  };
  window.calcEqual = function () {
    if (C.op === null || C.acc === null) { show(); return; }
    const r = apply(C.acc, C.op, parseFloat(C.cur));
    C.cur = fmt(r); C.acc = null; C.op = null; C.fresh = true;
    show(); say('Equals ' + C.cur);
  };
  window.calcC = function () { C.cur = '0'; C.acc = null; C.op = null; C.fresh = true; show(); };
  window.calcCE = function () { C.cur = '0'; C.fresh = true; show(); };
  window.calcMC = function () { C.mem = 0; show(); say('Memory cleared'); };
  window.calcMR = function () { C.cur = fmt(C.mem); C.fresh = true; show(); };
  window.calcMS = function () { const v = parseFloat(C.cur); C.mem = isFinite(v) ? v : 0; C.fresh = true; show(); say('Stored ' + C.cur); };
  window.calcMPlus = function () { const v = parseFloat(C.cur); if (isFinite(v)) C.mem += v; C.fresh = true; show(); say('Memory ' + fmt(C.mem)); };
  window.calcKey = function (e) {
    if (!$('calc-disp')) return;
    const k = e.key;
    if (/^[0-9.]$/.test(k)) calcOp(k);
    else if ('+-*/'.indexOf(k) >= 0 && k.length === 1) calcOp(k);
    else if (k === 'Enter' || k === '=') { e.preventDefault(); calcEqual(); }
    else if (k === 'Backspace') { C.cur = C.cur.length > 1 ? C.cur.slice(0, -1) : '0'; show(); }
    else if (k === 'Delete') calcCE();
  };
  window.addEventListener('keydown', (e) => { try { calcKey(e); } catch (er) {} });

  // ---------------- PAINT ----------------
  const P = { tool: 'brush', color: '#000000', size: 3, down: false, sx: 0, sy: 0, lx: 0, ly: 0, snap: null };
  window.initPaintCanvas = function () {
    const cv = $('paint-canvas'); if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    cv.style.touchAction = 'none';
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    const stroke = () => {
      ctx.strokeStyle = P.tool === 'eraser' ? '#ffffff' : P.color;
      ctx.lineWidth = P.tool === 'pencil' ? 1 : (P.tool === 'eraser' ? Math.max(8, P.size * 3) : P.size);
    };
    const shape = (x, y) => {
      ctx.putImageData(P.snap, 0, 0); stroke(); ctx.beginPath();
      if (P.tool === 'line') { ctx.moveTo(P.sx, P.sy); ctx.lineTo(x, y); }
      else if (P.tool === 'rect') ctx.rect(P.sx, P.sy, x - P.sx, y - P.sy);
      else if (P.tool === 'circle') { const rx = Math.abs(x - P.sx) / 2, ry = Math.abs(y - P.sy) / 2; ctx.ellipse((x + P.sx) / 2, (y + P.sy) / 2, rx, ry, 0, 0, Math.PI * 2); }
      ctx.stroke();
    };
    cv.onpointerdown = (e) => {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      const [x, y] = pos(e); P.down = true; P.sx = P.lx = x; P.sy = P.ly = y;
      P.snap = ctx.getImageData(0, 0, cv.width, cv.height);
      if (['brush', 'pencil', 'eraser'].indexOf(P.tool) >= 0) { stroke(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.1, y + 0.1); ctx.stroke(); }
    };
    cv.onpointermove = (e) => {
      if (!P.down) return; const [x, y] = pos(e);
      if (['brush', 'pencil', 'eraser'].indexOf(P.tool) >= 0) { stroke(); ctx.beginPath(); ctx.moveTo(P.lx, P.ly); ctx.lineTo(x, y); ctx.stroke(); P.lx = x; P.ly = y; }
      else shape(x, y);
    };
    const up = (e) => { if (!P.down) return; P.down = false; if (['line', 'rect', 'circle'].indexOf(P.tool) >= 0) { const [x, y] = pos(e); shape(x, y); } P.snap = null; };
    cv.onpointerup = up; cv.onpointercancel = up;
    const sel = $('paint-size'); if (sel) P.size = parseInt(sel.value, 10) || 3;
    const col = $('paint-color'); if (col) P.color = col.value;
    say('Nexus Paint ready. Tool: ' + P.tool);
  };
  window.setPaintTool = function (t) { P.tool = t; const cv = $('paint-canvas'); if (cv) cv.style.cursor = t === 'eraser' ? 'cell' : 'crosshair'; say('Tool ' + t); };
  window.setPaintColor = function (c) { P.color = c; };
  window.setPaintSize = function (s) { P.size = parseInt(s, 10) || 3; };
  window.clearPaint = function () { const cv = $('paint-canvas'); if (!cv) return; const ctx = cv.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height); say('Canvas cleared'); };
  window.savePaint = function () {
    const cv = $('paint-canvas'); if (!cv) return;
    try {
      const a = document.createElement('a');
      a.href = cv.toDataURL('image/png'); a.download = 'nexus-paint-' + Date.now() + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      say('Saved PNG'); xp(5, 'Saved a Nexus Paint drawing');
    } catch (e) { say('Could not save image'); }
  };

  // ---------------- SOLITAIRE (Klondike, draw 1) ----------------
  const SUITS = ['♠', '♥', '♦', '♣'];
  const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const S = { stock: [], waste: [], fnd: [[], [], [], []], tab: [], sel: null, score: 0, t0: 0, timer: null, done: false };
  const red = (c) => c.s === 1 || c.s === 2;
  const cardHtml = (c, extra) => `<div class='w-11 h-14 rounded border ${c.up ? 'bg-white border-slate-400 ' + (red(c) ? 'text-red-600' : 'text-black') : 'bg-blue-800 border-blue-300 text-blue-200'} text-[11px] font-bold leading-none p-0.5 shadow ${extra || ''}'>${c.up ? RANKS[c.r] + SUITS[c.s] : '🂠'}</div>`;
  const canFnd = (c, i) => { const f = S.fnd[i]; return c.s === i && c.r === (f.length ? f[f.length - 1].r + 1 : 1); };
  const canTab = (c, col) => { const t = S.tab[col]; if (!t.length) return c.r === 13; const top = t[t.length - 1]; return top.up && red(top) !== red(c) && top.r === c.r + 1; };
  const selCards = () => {
    const s = S.sel; if (!s) return [];
    if (s.src === 'w') return S.waste.length ? [S.waste[S.waste.length - 1]] : [];
    if (s.src === 'f') return S.fnd[s.i].length ? [S.fnd[s.i][S.fnd[s.i].length - 1]] : [];
    return S.tab[s.i].slice(s.idx);
  };
  const takeSel = () => {
    const s = S.sel;
    if (s.src === 'w') return [S.waste.pop()];
    if (s.src === 'f') return [S.fnd[s.i].pop()];
    return S.tab[s.i].splice(s.idx);
  };
  const flipTops = () => { S.tab.forEach((t) => { if (t.length && !t[t.length - 1].up) { t[t.length - 1].up = true; S.score += 5; } }); };
  const solRender = () => {
    if (!$('sol-tableau')) return;
    $('sol-score').innerText = S.score;
    const st = $('sol-stock'); st.innerHTML = S.stock.length ? '🂠<span class="text-[9px] ml-0.5">' + S.stock.length + '</span>' : '↺';
    const w = $('sol-waste'); const wt = S.waste[S.waste.length - 1];
    w.innerHTML = wt ? `<span class='${red(wt) ? 'text-red-600' : 'text-black'}'>${RANKS[wt.r]}${SUITS[wt.s]}</span>` : '';
    w.style.outline = S.sel && S.sel.src === 'w' ? '3px solid #facc15' : '';
    w.style.cursor = 'pointer';
    w.onclick = () => { if (S.waste.length) { S.sel = (S.sel && S.sel.src === 'w') ? null : { src: 'w' }; solRender(); } };
    w.ondblclick = () => { if (S.waste.length) { S.sel = { src: 'w' }; autoFnd(); } };
    for (let i = 0; i < 4; i++) {
      const el = $('sol-f' + (i + 1)), f = S.fnd[i], top = f[f.length - 1];
      el.innerHTML = top ? `<span class='bg-white rounded px-1 ${red(top) ? 'text-red-600' : 'text-black'}'>${RANKS[top.r]}${SUITS[top.s]}</span>` : SUITS[i];
      el.style.outline = S.sel && S.sel.src === 'f' && S.sel.i === i ? '3px solid #facc15' : '';
      el.style.cursor = 'pointer';
    }
    const tb = $('sol-tableau'); tb.innerHTML = '';
    S.tab.forEach((col, ci) => {
      const d = document.createElement('div');
      d.className = 'flex flex-col items-center min-h-[64px] rounded border border-dashed border-emerald-500/40 pb-1 cursor-pointer';
      d.onclick = (e) => { if (e.target === d) solClickCol(ci, -1); };
      col.forEach((c, k) => {
        const hi = S.sel && S.sel.src === 't' && S.sel.i === ci && k >= S.sel.idx;
        const wrap = document.createElement('div');
        wrap.innerHTML = cardHtml(c, (k ? '-mt-10 ' : '') + (hi ? 'ring-2 ring-yellow-400' : ''));
        const el = wrap.firstChild;
        el.onclick = (e) => { e.stopPropagation(); solClickCol(ci, k); };
        el.ondblclick = (e) => { e.stopPropagation(); if (k === col.length - 1 && c.up) { S.sel = { src: 't', i: ci, idx: k }; autoFnd(); } };
        d.appendChild(el);
      });
      tb.appendChild(d);
    });
    if (!S.done && S.fnd.every((f) => f.length === 13)) {
      S.done = true; clearInterval(S.timer);
      const secs = Math.floor((Date.now() - S.t0) / 1000);
      S.score += Math.max(0, 700 - secs); $('sol-score').innerText = S.score;
      say('You win! Score ' + S.score); beep([523, 659, 784, 1046], 0.2, 'sine', 0.05); xp(100, 'Won Nexus Solitaire');
    }
  };
  const autoFnd = () => {
    const c = selCards(); if (c.length !== 1) { S.sel = null; solRender(); return false; }
    if (canFnd(c[0], c[0].s)) { const fromF = S.sel.src === 'f'; takeSel(); S.fnd[c[0].s].push(c[0]); if (!fromF) S.score += 10; flipTops(); S.sel = null; beep([660], 0.05); solRender(); return true; }
    S.sel = null; solRender(); return false;
  };
  window.solClickCol = function (ci, k) {
    const col = S.tab[ci];
    if (S.sel) {
      const cards = selCards();
      if (S.sel.src === 't' && S.sel.i === ci) { S.sel = null; solRender(); return; }
      if (cards.length && canTab(cards[0], ci)) {
        const src = S.sel.src; takeSel(); S.tab[ci] = col.concat(cards);
        if (src === 'w') S.score += 5; if (src === 'f') S.score = Math.max(0, S.score - 15);
        flipTops(); S.sel = null; beep([520], 0.04); solRender(); return;
      }
      S.sel = null;
    }
    if (k >= 0) {
      const c = col[k];
      if (!c.up) { if (k === col.length - 1) { c.up = true; S.score += 5; } }
      else S.sel = { src: 't', i: ci, idx: k };
    }
    solRender();
  };
  window.initSolitaire = function () {
    const deck = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    S.tab = []; for (let c = 0; c < 7; c++) { const col = []; for (let k = 0; k <= c; k++) col.push(deck.pop()); col[col.length - 1].up = true; S.tab.push(col); }
    S.stock = deck; S.waste = []; S.fnd = [[], [], [], []]; S.sel = null; S.score = 0; S.done = false; S.t0 = Date.now();
    if (S.timer) clearInterval(S.timer);
    S.timer = setInterval(() => { const el = $('sol-time'); if (!el) { clearInterval(S.timer); return; } el.innerText = Math.floor((Date.now() - S.t0) / 1000); }, 1000);
    const tm = S.timer; addCleanup(() => clearInterval(tm));
    if ($('sol-time')) $('sol-time').innerText = '0';
    solRender(); say('New Nexus Solitaire game dealt. Click a card, then click where to move it. Double-click sends a card to its foundation.');
  };
  window.solDraw = function () {
    S.sel = null;
    if (S.stock.length) { const c = S.stock.pop(); c.up = true; S.waste.push(c); beep([400], 0.03); say(RANKS[c.r] + ' of ' + ['spades', 'hearts', 'diamonds', 'clubs'][c.s]); }
    else if (S.waste.length) { S.stock = S.waste.reverse().map((c) => { c.up = false; return c; }); S.waste = []; S.score = Math.max(0, S.score - 20); say('Stock recycled'); }
    solRender();
  };
  window.solFoundation = function (i) {
    if (S.sel) {
      const c = selCards();
      if (c.length === 1 && canFnd(c[0], i)) { const fromF = S.sel.src === 'f'; takeSel(); S.fnd[i].push(c[0]); if (!fromF) S.score += 10; flipTops(); beep([660], 0.05); }
      else say('That card cannot go on this foundation');
      S.sel = null;
    } else if (S.fnd[i].length) S.sel = { src: 'f', i };
    solRender();
  };
  window.solitaireHint = function () {
    const name = (c) => RANKS[c.r] + SUITS[c.s];
    const w = S.waste[S.waste.length - 1];
    let msg = null;
    if (w && canFnd(w, w.s)) msg = 'Move ' + name(w) + ' from the waste to its foundation';
    for (let ci = 0; !msg && ci < 7; ci++) { const t = S.tab[ci], c = t[t.length - 1]; if (c && c.up && canFnd(c, c.s)) msg = 'Move ' + name(c) + ' from column ' + (ci + 1) + ' to its foundation'; }
    for (let ci = 0; !msg && ci < 7; ci++) {
      const t = S.tab[ci], k = t.findIndex((c) => c.up); if (k < 0) continue;
      if (k === 0 && t[0].r === 13) continue;
      for (let d = 0; d < 7; d++) if (d !== ci && canTab(t[k], d)) { msg = 'Move ' + name(t[k]) + ' from column ' + (ci + 1) + ' to column ' + (d + 1); break; }
    }
    for (let d = 0; !msg && w && d < 7; d++) if (canTab(w, d)) msg = 'Move ' + name(w) + ' from the waste to column ' + (d + 1);
    if (!msg) msg = S.stock.length || S.waste.length ? 'Draw a card from the stock' : 'No moves left. Deal a new game.';
    S.score = Math.max(0, S.score - 2); solRender();
    say('Hint: ' + msg);
    const bar = $('sol-score'); if (bar) { bar.title = msg; }
    try { const box = document.createElement('div'); box.className = 'text-[11px] text-yellow-200 font-bold mt-1'; box.innerText = 'Hint: ' + msg; const tb = $('sol-tableau'); tb.parentNode.appendChild(box); setTimeout(() => box.remove(), 4000); } catch (e) {}
  };

  // ---------------- PINBALL ----------------
  const PB = { raf: 0 };
  const segHit = (b, x1, y1, x2, y2, rest, push) => {
    const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
    let t = ((b.x - x1) * dx + (b.y - y1) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const px = x1 + t * dx, py = y1 + t * dy, ox = b.x - px, oy = b.y - py, d = Math.hypot(ox, oy);
    if (d >= b.r || d === 0) return false;
    const nx = ox / d, ny = oy / d; b.x = px + nx * b.r; b.y = py + ny * b.r;
    const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; }
    if (push) { b.vx += nx * push * t; b.vy += ny * push * t; }
    return true;
  };
  window.flipperLeftDown = function () { PB.L = true; beep([200], 0.03); };
  window.flipperLeftUp = function () { PB.L = false; };
  window.flipperRightDown = function () { PB.R = true; beep([220], 0.03); };
  window.flipperRightUp = function () { PB.R = false; };
  window.launchPlunger = function () {
    const b = PB.ball; if (!b || PB.over) { if (PB.over) initPinball(); return; }
    if (b.x > 304 && b.y > 380 && Math.abs(b.vy) < 1) { b.vy = -(15 + Math.random() * 3); b.vx = 0; beep([150, 300], 0.15, 'sawtooth', 0.04); }
  };
  window.initPinball = function () {
    const cv = $('pb-canvas'); if (!cv) return;
    if (PB.raf) cancelAnimationFrame(PB.raf);
    if (PB.unbind) PB.unbind();
    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    PB.score = 0; PB.balls = 3; PB.over = false; PB.L = false; PB.R = false;
    PB.la = 0.5; PB.ra = Math.PI - 0.5;
    const newBall = () => { PB.ball = { x: 320, y: 440, vx: 0, vy: 0, r: 7 }; };
    newBall();
    const walls = [[8, 8, 332, 8], [8, 8, 8, 340], [332, 8, 332, 460], [8, 70, 70, 8], [260, 8, 332, 75], [304, 150, 304, 460], [8, 340, 92, 395], [304, 340, 248, 395], [120, 150, 150, 120], [220, 120, 250, 150]];
    const bumpers = [{ x: 120, y: 200, r: 18 }, { x: 220, y: 200, r: 18 }, { x: 170, y: 270, r: 18 }, { x: 170, y: 120, r: 12 }];
    const FL = 58, LP = [95, 395], RP = [245, 395];
    const hud = () => { const s = $('pb-score'), bl = $('pb-balls'); if (s) s.innerText = String(PB.score).padStart(6, '0'); if (bl) bl.innerText = PB.balls; };
    hud();
    const keyDn = (e) => {
      if (!$('pb-canvas')) return;
      const k = e.key.toLowerCase();
      if (k === 'z' || k === 'arrowleft') { flipperLeftDown(); e.preventDefault(); }
      else if (k === '/' || k === 'm' || k === 'arrowright') { flipperRightDown(); e.preventDefault(); }
      else if (k === ' ' || k === 'arrowdown' || k === 'enter') { launchPlunger(); e.preventDefault(); }
    };
    const keyUp = (e) => { const k = e.key.toLowerCase(); if (k === 'z' || k === 'arrowleft') flipperLeftUp(); if (k === '/' || k === 'm' || k === 'arrowright') flipperRightUp(); };
    const tStart = (e) => { const r = cv.getBoundingClientRect(); for (const t of e.changedTouches) { if (t.clientX - r.left < r.width / 2) flipperLeftDown(); else flipperRightDown(); } launchPlunger(); e.preventDefault(); };
    const tEnd = (e) => { flipperLeftUp(); flipperRightUp(); e.preventDefault(); };
    window.addEventListener('keydown', keyDn); window.addEventListener('keyup', keyUp);
    cv.addEventListener('touchstart', tStart, { passive: false }); cv.addEventListener('touchend', tEnd, { passive: false });
    const bl = $('pb-flip-l'), br = $('pb-flip-r');
    const bt = (el, dn, upf) => { if (!el) return; el.ontouchstart = (e) => { e.preventDefault(); dn(); }; el.ontouchend = (e) => { e.preventDefault(); upf(); }; el.onmouseleave = upf; };
    bt(bl, flipperLeftDown, flipperLeftUp); bt(br, flipperRightDown, flipperRightUp);
    PB.unbind = () => { window.removeEventListener('keydown', keyDn); window.removeEventListener('keyup', keyUp); cv.removeEventListener('touchstart', tStart); cv.removeEventListener('touchend', tEnd); };
    const flip = (P, ang) => [P[0], P[1], P[0] + Math.cos(ang) * FL, P[1] + Math.sin(ang) * FL];
    const step = () => {
      if (!$('pb-canvas')) { PB.unbind(); return; }
      const lt = PB.L ? -0.5 : 0.5, rt = PB.R ? Math.PI + 0.5 : Math.PI - 0.5;
      const lw = (lt - PB.la), rw = (rt - PB.ra);
      PB.la += lw * 0.5; PB.ra += rw * 0.5;
      const b = PB.ball;
      if (!PB.over) for (let s = 0; s < 4; s++) {
        b.vy += 0.09; b.x += b.vx / 4 * 1; b.y += b.vy / 4 * 1;
        walls.forEach((w) => segHit(b, w[0], w[1], w[2], w[3], 0.5, 0));
        bumpers.forEach((u) => {
          const dx = b.x - u.x, dy = b.y - u.y, d = Math.hypot(dx, dy);
          if (d < u.r + b.r && d > 0) {
            const nx = dx / d, ny = dy / d; b.x = u.x + nx * (u.r + b.r); b.y = u.y + ny * (u.r + b.r);
            const vn = b.vx * nx + b.vy * ny; b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; b.vx += nx * 3; b.vy += ny * 3;
            PB.score += 100; u.lit = 8; beep([700 + Math.random() * 300], 0.04); hud();
          }
        });
        const lf = flip(LP, PB.la), rf = flip(RP, PB.ra);
        segHit(b, lf[0], lf[1], lf[2], lf[3], 0.4, lw < -0.02 ? 14 : 0);
        segHit(b, rf[0], rf[1], rf[2], rf[3], 0.4, rw > 0.02 ? 14 : 0);
        const sp = Math.hypot(b.vx, b.vy); if (sp > 18) { b.vx *= 18 / sp; b.vy *= 18 / sp; }
        if (b.x > 304 && b.y > 440 - 0) { b.y = Math.min(b.y, 440); if (b.vy > 0 && b.y >= 440) { b.vy = 0; b.vx = 0; b.x = 320; } }
      }
      if (!PB.over && b.y > H + 10) {
        PB.balls--; hud(); beep([300, 200, 100], 0.2, 'sawtooth', 0.04);
        if (PB.balls <= 0) { PB.over = true; say('Game over. Score ' + PB.score); xp(Math.min(100, Math.floor(PB.score / 200)), 'Played Nexus Pinball'); }
        else { newBall(); say('Ball lost. ' + PB.balls + ' left. Press space to launch.'); }
      }
      // draw
      ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      walls.forEach((w) => { ctx.beginPath(); ctx.moveTo(w[0], w[1]); ctx.lineTo(w[2], w[3]); ctx.stroke(); });
      bumpers.forEach((u) => { ctx.beginPath(); ctx.arc(u.x, u.y, u.r, 0, Math.PI * 2); ctx.fillStyle = u.lit ? '#fde047' : '#be123c'; ctx.fill(); ctx.strokeStyle = '#fda4af'; ctx.stroke(); if (u.lit) u.lit--; });
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 8;
      [flip(LP, PB.la), flip(RP, PB.ra)].forEach((f) => { ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(f[2], f[3]); ctx.stroke(); });
      ctx.fillStyle = '#64748b'; ctx.fillRect(308, 448, 22, 12);
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fillStyle = '#e2e8f0'; ctx.fill();
      ctx.fillStyle = '#93c5fd'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
      ctx.fillText('NEXUS PINBALL', 156, 40);
      if (PB.over) { ctx.fillStyle = '#fde047'; ctx.font = 'bold 22px monospace'; ctx.fillText('GAME OVER', 156, 330); ctx.font = '12px monospace'; ctx.fillText('Press LAUNCH to play again', 156, 352); }
      else if (b.x > 304 && b.y >= 439) { ctx.fillStyle = '#fbbf24'; ctx.font = '11px monospace'; ctx.fillText('SPACE to launch', 156, 330); }
      PB.raf = requestAnimationFrame(step);
    };
    PB.raf = requestAnimationFrame(step);
    addCleanup(() => { cancelAnimationFrame(PB.raf); PB.raf = 0; if (PB.unbind) PB.unbind(); });
    say('Nexus Pinball. Z and slash flip, space launches.');
  };

  // ---------------- PACMAN (procedural stages) ----------------
  const PC = { raf: 0 };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const genMaze = (cols, rows) => {
    const g = []; for (let y = 0; y < rows; y++) { g.push([]); for (let x = 0; x < cols; x++) g[y].push(1); }
    const st = [[1, 1]]; g[1][1] = 0;
    while (st.length) {
      const [x, y] = st[st.length - 1];
      const n = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && g[ny][nx] === 1; });
      if (!n.length) { st.pop(); continue; }
      const [dx, dy] = n[Math.floor(Math.random() * n.length)];
      g[y + dy / 2][x + dx / 2] = 0; g[y + dy][x + dx] = 0; st.push([x + dx, y + dy]);
    }
    // braid: remove walls to make loops (more loops = friendlier)
    for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
      if (g[y][x] !== 1) continue;
      const h = g[y][x - 1] === 0 && g[y][x + 1] === 0, v = g[y - 1][x] === 0 && g[y + 1][x] === 0;
      if ((h || v) && Math.random() < 0.3) g[y][x] = 0;
    }
    return g;
  };
  window.setPacDir = function (d) { if (DIRS[d]) PC.want = d; };
  window.initPacman = function (keepStage) {
    const cv = $('pac-canvas'); if (!cv) return;
    if (PC.raf) cancelAnimationFrame(PC.raf);
    if (PC.unbind) PC.unbind();
    const ctx = cv.getContext('2d'), T = 20, COLS = 15, ROWS = 17, OX = 10;
    if (keepStage !== true) { PC.stage = 1; PC.score = 0; PC.lives = 3; }
    const hud = () => { if ($('pac-stage')) $('pac-stage').innerText = PC.stage; if ($('pac-score')) $('pac-score').innerText = PC.score; if ($('pac-lives')) $('pac-lives').innerText = PC.lives > 0 ? '❤️'.repeat(PC.lives) : '—'; };
    const open = (x, y) => y >= 0 && y < ROWS && x >= 0 && x < COLS && PC.g[y][x] === 0;
    const buildStage = () => {
      PC.g = genMaze(COLS, ROWS);
      PC.dots = {}; PC.left = 0;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (PC.g[y][x] === 0) { PC.dots[x + ',' + y] = 1; PC.left++; }
      [[1, 1], [COLS - 2, 1], [1, ROWS - 2], [COLS - 2, ROWS - 2]].forEach(([x, y]) => { if (PC.dots[x + ',' + y]) PC.dots[x + ',' + y] = 2; });
      resetActors();
    };
    const resetActors = () => {
      PC.pac = { x: 1, y: ROWS - 2, px: 1, py: ROWS - 2, d: 'right' }; PC.want = 'right';
      const n = Math.min(4, 1 + Math.floor((PC.stage - 1) / 2));
      const hx = COLS - 2, hy = 1;
      PC.home = [hx, hy];
      PC.ghosts = [];
      const colors = ['#ef4444', '#f9a8d4', '#22d3ee', '#fb923c'];
      for (let i = 0; i < n; i++) PC.ghosts.push({ x: hx, y: hy, px: hx, py: hy, d: 'left', c: colors[i], wait: i * 6 });
      PC.fright = 0; PC.acc = 0; PC.gacc = 0; PC.dead = 0;
    };
    const keyDn = (e) => {
      if (!$('pac-canvas')) return;
      const m = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }[e.key.toLowerCase()];
      if (m) { setPacDir(m); e.preventDefault(); }
    };
    let tx = 0, ty = 0;
    const ts = (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; e.preventDefault(); };
    const te = (e) => { const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) > 15) setPacDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); e.preventDefault(); };
    window.addEventListener('keydown', keyDn); cv.addEventListener('touchstart', ts, { passive: false }); cv.addEventListener('touchend', te, { passive: false });
    PC.unbind = () => { window.removeEventListener('keydown', keyDn); cv.removeEventListener('touchstart', ts); cv.removeEventListener('touchend', te); };
    buildStage(); hud();
    const eat = () => {
      const k = PC.pac.x + ',' + PC.pac.y, v = PC.dots[k];
      if (v) { delete PC.dots[k]; PC.left--; PC.score += v === 2 ? 50 : 10; if (v === 2) { PC.fright = 360; beep([300, 600], 0.1, 'sine', 0.04); } else if (PC.left % 3 === 0) beep([500], 0.02, 'square', 0.015); hud(); }
      if (PC.left <= 0) { PC.stage++; PC.score += 500; xp(25, 'Cleared a Nexus Pacman stage'); say('Stage ' + PC.stage); beep([523, 784, 1046], 0.15, 'sine', 0.05); buildStage(); hud(); }
    };
    const collide = () => {
      PC.ghosts.forEach((g) => {
        const same = g.x === PC.pac.x && g.y === PC.pac.y, swap = g.px === PC.pac.x && g.py === PC.pac.y && g.x === PC.pac.px && g.y === PC.pac.py;
        if (!(same || swap) || PC.dead) return;
        if (PC.fright > 0) { PC.score += 200; g.x = g.px = PC.home[0]; g.y = g.py = PC.home[1]; g.wait = 20; beep([900, 1200], 0.08); hud(); }
        else { PC.lives--; hud(); PC.dead = 60; beep([400, 300, 200, 100], 0.4, 'sawtooth', 0.05); say(PC.lives > 0 ? 'Caught! ' + PC.lives + ' lives left' : 'Game over. Score ' + PC.score); }
      });
    };
    const movePac = () => {
      const p = PC.pac; p.px = p.x; p.py = p.y;
      const w = DIRS[PC.want]; if (open(p.x + w[0], p.y + w[1])) p.d = PC.want;
      const d = DIRS[p.d]; if (open(p.x + d[0], p.y + d[1])) { p.x += d[0]; p.y += d[1]; }
      eat();
    };
    const opp = { up: 'down', down: 'up', left: 'right', right: 'left' };
    const moveGhost = (g) => {
      g.px = g.x; g.py = g.y; if (g.wait > 0) { g.wait--; return; }
      let opts = Object.keys(DIRS).filter((k) => k !== opp[g.d] && open(g.x + DIRS[k][0], g.y + DIRS[k][1]));
      if (!opts.length) opts = [opp[g.d]];
      let pick;
      if (Math.random() < 0.25) pick = opts[Math.floor(Math.random() * opts.length)];
      else {
        const sc = (k) => Math.hypot(g.x + DIRS[k][0] - PC.pac.x, g.y + DIRS[k][1] - PC.pac.y);
        opts.sort((a, b) => PC.fright > 0 ? sc(b) - sc(a) : sc(a) - sc(b)); pick = opts[0];
      }
      g.d = pick; g.x += DIRS[pick][0]; g.y += DIRS[pick][1];
    };
    let last = performance.now();
    const pacMs = 150, ghostMs = () => Math.max(150, 230 - PC.stage * 10) * (PC.fright > 0 ? 1.6 : 1);
    const frame = (now) => {
      if (!$('pac-canvas')) { PC.unbind(); return; }
      const dt = Math.min(100, now - last); last = now;
      if (PC.lives > 0) {
        if (PC.dead > 0) { PC.dead--; if (PC.dead === 0) resetActors(); }
        else {
          PC.acc += dt; PC.gacc += dt; if (PC.fright > 0) PC.fright--;
          if (PC.acc >= pacMs) { PC.acc -= pacMs; movePac(); collide(); }
          if (PC.gacc >= ghostMs()) { PC.gacc = 0; PC.ghosts.forEach(moveGhost); collide(); }
        }
      }
      // draw
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        if (PC.g[y][x] === 1) { ctx.fillStyle = '#1e3a8a'; ctx.fillRect(OX + x * T + 1, y * T + 1, T - 2, T - 2); ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 1; ctx.strokeRect(OX + x * T + 2.5, y * T + 2.5, T - 5, T - 5); }
        const v = PC.dots[x + ',' + y];
        if (v) { ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(OX + x * T + T / 2, y * T + T / 2, v === 2 ? 5 : 2, 0, Math.PI * 2); ctx.fill(); }
      }
      const pf = Math.min(1, PC.acc / pacMs), p = PC.pac;
      const ppx = OX + (p.px + (p.x - p.px) * pf) * T + T / 2, ppy = (p.py + (p.y - p.py) * pf) * T + T / 2;
      const ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.d], mouth = 0.25 + 0.2 * Math.sin(now / 60);
      ctx.fillStyle = PC.dead ? '#a16207' : '#facc15'; ctx.beginPath(); ctx.moveTo(ppx, ppy); ctx.arc(ppx, ppy, T / 2 - 2, ang + mouth, ang + Math.PI * 2 - mouth); ctx.closePath(); ctx.fill();
      const gf = Math.min(1, PC.gacc / ghostMs());
      PC.ghosts.forEach((g) => {
        const gx = OX + (g.px + (g.x - g.px) * gf) * T + T / 2, gy = (g.py + (g.y - g.py) * gf) * T + T / 2, r = T / 2 - 2;
        ctx.fillStyle = PC.fright > 0 ? (PC.fright < 90 && Math.floor(now / 150) % 2 ? '#fff' : '#2563eb') : g.c;
        ctx.beginPath(); ctx.arc(gx, gy - 1, r, Math.PI, 0); ctx.lineTo(gx + r, gy + r); ctx.lineTo(gx - r, gy + r); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(gx - 5, gy - 4, 4, 4); ctx.fillRect(gx + 1, gy - 4, 4, 4);
      });
      if (PC.lives <= 0) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 140, cv.width, 60); ctx.fillStyle = '#facc15'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.fillText('GAME OVER', cv.width / 2, 168); ctx.font = '11px monospace'; ctx.fillText('Press Restart', cv.width / 2, 186); }
      PC.raf = requestAnimationFrame(frame);
    };
    PC.raf = requestAnimationFrame(frame);
    addCleanup(() => { cancelAnimationFrame(PC.raf); PC.raf = 0; if (PC.unbind) PC.unbind(); });
    say('Nexus Pacman stage ' + PC.stage + '. Use arrow keys, swipe, or the arrow buttons.');
  };
})();

    } catch (e) { console.warn("module games failed", e); }

    /* ===== MODULE: web ===== */
    try {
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

    } catch (e) { console.warn("module web failed", e); }

    /* ===== MODULE: dev ===== */
    try {
/* =====================================================================
   NEXUS DEV MODULE (dev.js)
   Nexus Access + Nexus SQL Studio (shared sql.js DB: window.NX_DB),
   Nexus Shell, Nexus Studio, PE Inspector, Installer / ISO reader,
   Nexus Box, Control Panel theme toggle, CRYPTO_GUARD, POWER_ECO.
   ===================================================================== */
(function () {
  const esc = s => String(s == null ? 'NULL' : s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&#38;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = t => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = (f, d, ty, v) => { try { M_.t(f, d, ty, v); } catch (_) {} };
  const hex = (n, w) => '0x' + (n > 0xFFFFFFFF ? n : n >>> 0).toString(16).toUpperCase().padStart(w || 8, '0');
  const fmtBytes = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : n < 1073741824 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1073741824).toFixed(2) + ' GB';
  const download = (name, data, type) => {
    try {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' }));
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch (e) { console.warn('download failed', e); }
  };
  window.NX_DEV = { esc, download, fmtBytes };

  /* -------------------------------------------------------------------
     SHARED DATABASE (window.NX_DB) — sql.js, persisted as base64
  ------------------------------------------------------------------- */
  const DB_KEY = 'nx_db_b64_v1';
  let dbPromise = null;
  const SEED = `
CREATE TABLE tbl_customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, state TEXT, balance REAL, joined TEXT);
INSERT INTO tbl_customers VALUES
 (1,'Harbor Freight Partners','Nashville','TN',1250.00,'2019-03-14'),
 (2,'Cumberland Supply Co','Hermitage','TN',480.50,'2020-07-01'),
 (3,'Volunteer Parcel LLC','Franklin','TN',2210.75,'2018-11-22'),
 (4,'Old Hickory Outfitters','Old Hickory','TN',95.00,'2021-02-09'),
 (5,'Brentwood Medical Depot','Brentwood','TN',3400.00,'2017-05-30'),
 (6,'Music Row Merch','Nashville','TN',615.20,'2022-09-18'),
 (7,'Gallatin Grain & Feed','Gallatin','TN',720.00,'2016-04-04'),
 (8,'Smyrna Auto Parts','Smyrna','TN',0.00,'2023-01-12');
CREATE TABLE tbl_manifest (id INTEGER PRIMARY KEY, tracking TEXT, customer_id INTEGER, origin TEXT, destination TEXT, weight_kg REAL, status TEXT, ship_date TEXT);
INSERT INTO tbl_manifest VALUES
 (1,'NX-1Z-000184',1,'Nashville TN','Memphis TN',42.5,'Delivered','2026-11-20'),
 (2,'NX-1Z-000185',3,'Franklin TN','Atlanta GA',118.0,'In Transit','2026-11-28'),
 (3,'NX-1Z-000186',5,'Brentwood TN','Louisville KY',12.2,'Out for Delivery','2026-12-01'),
 (4,'NX-1Z-000187',2,'Hermitage TN','Knoxville TN',230.4,'Pending Pickup','2026-12-02'),
 (5,'NX-1Z-000188',6,'Nashville TN','Chicago IL',8.9,'In Transit','2026-11-30'),
 (6,'NX-1Z-000189',7,'Gallatin TN','St. Louis MO',540.0,'Delayed','2026-11-26');
CREATE TABLE tbl_duelists (id INTEGER PRIMARY KEY, card_name TEXT, card_type TEXT, attribute TEXT, level INTEGER, atk INTEGER, def INTEGER, owner TEXT);
INSERT INTO tbl_duelists VALUES
 (1,'Azure-Eyed Wyrm','Monster','LIGHT',8,3000,2500,'Kai'),
 (2,'Dark Arcanist','Monster','DARK',7,2500,2100,'Yuma'),
 (3,'Crimson Flame Drake','Monster','FIRE',7,2400,2000,'Jo'),
 (4,'Cyber Sentinel','Monster','EARTH',4,1800,1200,'Kai'),
 (5,'Mirror Barrier','Trap','—',0,0,0,'Yuma'),
 (6,'Lightning Sigil','Spell','—',0,0,0,'Jo'),
 (7,'Gear Golem','Monster','EARTH',4,800,2200,'Kai');
CREATE TABLE tbl_inventory (id INTEGER PRIMARY KEY, name TEXT, category TEXT, stock_level INTEGER, unit_price REAL);
INSERT INTO tbl_inventory VALUES
 (101,'CORE_CPU_I386','Processors',140,45.00),
 (102,'RAM_DDR_512MB','Memory',220,18.50),
 (103,'HDD_IDE_40GB','Storage',35,39.99),
 (104,'NIC_10_100_PCI','Networking',88,12.75),
 (105,'GPU_AGP_64MB','Graphics',12,59.00),
 (106,'PSU_350W_ATX','Power',64,27.40),
 (107,'CDRW_52X_IDE','Optical',51,22.10),
 (108,'FLOPPY_1_44MB','Storage',300,4.99);`;

  const b64enc = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const b64dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

  window.nxDbReady = function () {
    if (window.NX_DB) return Promise.resolve(window.NX_DB);
    if (dbPromise) return dbPromise;
    dbPromise = (async () => {
      if (typeof initSqlJs !== 'function') throw new Error('SQL engine script not loaded (offline?)');
      const SQL = await initSqlJs({ locateFile: f => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/' + f });
      let db = null;
      try { const s = localStorage.getItem(DB_KEY); if (s) db = new SQL.Database(b64dec(s)); } catch (_) { db = null; }
      if (!db) { db = new SQL.Database(); db.run(SEED); }
      window.NX_DB = db;
      window.NX_SQL = SQL;
      nxDbSave();
      return db;
    })().catch(e => { dbPromise = null; throw e; });
    return dbPromise;
  };
  window.nxDbSave = function () {
    try { if (window.NX_DB) localStorage.setItem(DB_KEY, b64enc(window.NX_DB.export())); } catch (e) { console.warn('NX_DB persist failed (quota?)', e); }
  };
  window.nxDbReset = function () {
    try { localStorage.removeItem(DB_KEY); } catch (_) {}
    if (window.NX_DB) { try { window.NX_DB.close(); } catch (_) {} }
    window.NX_DB = null; dbPromise = null;
    return nxDbReady();
  };
  // Run SQL; returns { sets:[{columns,values}], changes, ms }
  const runSql = (db, sql) => {
    const t0 = performance.now();
    const before = db.exec('SELECT total_changes()')[0].values[0][0];
    const sets = db.exec(sql);
    const changes = db.exec('SELECT total_changes()')[0].values[0][0] - before;
    if (changes > 0 || /\b(create|drop|alter|insert|update|delete|replace)\b/i.test(sql)) nxDbSave();
    return { sets, changes, ms: Math.max(1, Math.round(performance.now() - t0)) };
  };
  window.nxRunSql = async sql => runSql(await nxDbReady(), sql);
  const gridHtml = (set, cls) => {
    if (!set) return '';
    let h = `<table class="w-full text-left font-mono text-[10px] border-collapse ${cls || ''}"><thead><tr class="bg-slate-800 text-white">`;
    set.columns.forEach(c => { h += `<th class="p-1 border border-slate-600">${esc(c)}</th>`; });
    h += '</tr></thead><tbody>';
    set.values.forEach((r, i) => {
      h += `<tr class="${i % 2 ? 'bg-slate-50' : 'bg-white'} hover:bg-emerald-50">`;
      r.forEach(v => { h += `<td class="p-1 border border-slate-300">${v instanceof Uint8Array ? '[BLOB ' + v.length + ' B]' : esc(v)}</td>`; });
      h += '</tr>';
    });
    return h + '</tbody></table>';
  };
  const asciiTable = set => {
    const rows = [set.columns].concat(set.values.map(r => r.map(v => v == null ? 'NULL' : String(v))));
    const w = set.columns.map((_, i) => Math.min(28, Math.max.apply(null, rows.map(r => String(r[i]).length))));
    const line = r => r.map((v, i) => String(v).slice(0, 28).padEnd(w[i])).join('  ');
    return [line(rows[0]), w.map(n => '-'.repeat(n)).join('  ')].concat(rows.slice(1).map(line)).join('\n');
  };
  const sqlDump = db => {
    let out = '-- Nexus Access / Nexus SQL Studio export\n-- ' + new Date().toISOString() + '\nBEGIN TRANSACTION;\n';
    const t = db.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
    (t[0] ? t[0].values : []).forEach(([name, ddl]) => {
      out += `\nDROP TABLE IF EXISTS "${name}";\n${ddl};\n`;
      const r = db.exec(`SELECT * FROM "${name}"`);
      if (r[0]) r[0].values.forEach(row => {
        out += `INSERT INTO "${name}" VALUES (${row.map(v => v == null ? 'NULL' : typeof v === 'number' ? v : "'" + String(v).replace(/'/g, "''") + "'").join(',')});\n`;
      });
    });
    return out + 'COMMIT;\n';
  };
  window.nxSqlDump = async () => sqlDump(await nxDbReady());

  /* ---------------- Nexus Access ---------------- */
  const accMsg = (h) => { const g = $('acc-grid'); if (g) g.innerHTML = h; };
  window.accLoadTable = async function (t) {
    if (!/^\w+$/.test(t || '')) return;
    const inp = $('acc-sql-input');
    if (inp) inp.value = `SELECT * FROM ${t};`;
    accMsg('Opening database…');
    try {
      const r = await nxRunSql(`SELECT * FROM "${t}" LIMIT 500`);
      accMsg(r.sets[0] ? `<div class="text-slate-500 mb-1">${esc(t)}: ${r.sets[0].values.length} record(s)</div>` + gridHtml(r.sets[0]) : `<i>${esc(t)} is empty.</i>`);
      say('Loaded ' + t.replace(/_/g, ' '));
    } catch (e) { accMsg(`<span class="text-red-700">⚠ ${esc(e.message)}</span>`); }
  };
  window.accRunSQL = async function () {
    const inp = $('acc-sql-input'); const q = inp ? inp.value.trim() : '';
    if (!q) return;
    try {
      const r = await nxRunSql(q);
      const last = r.sets[r.sets.length - 1];
      accMsg(last ? `<div class="text-slate-500 mb-1">${last.values.length} row(s) · ${r.ms} ms</div>` + gridHtml(last) : `<div class="text-emerald-800">✔ Query OK — ${r.changes} row(s) affected (${r.ms} ms). Saved.</div>`);
      xp(5, 'Ran Nexus Access query');
      say(last ? last.values.length + ' rows' : r.changes + ' rows affected');
    } catch (e) { accMsg(`<span class="text-red-700">⚠ SQL error: ${esc(e.message)}</span>`); beep([220], 0.15, 'square', 0.04); }
  };
  window.accExportSQL = async function () {
    try {
      const db = await nxDbReady();
      download('nexus_access_dump.sql', sqlDump(db), 'application/sql');
      setTimeout(() => download('nexus_access.sqlite', new Blob([db.export()], { type: 'application/x-sqlite3' })), 600);
      accMsg('<div class="text-emerald-800">✔ Exported nexus_access_dump.sql (script) and nexus_access.sqlite (binary database file).</div>');
      say('Database exported');
    } catch (e) { accMsg(`<span class="text-red-700">⚠ ${esc(e.message)}</span>`); }
  };

  /* ---------------- Nexus SQL Studio ---------------- */
  const ENGINES = {
    mssql: { badge: 'T-SQL compatibility mode', sample: "SELECT TOP 5 [name], [city], ISNULL([balance],0) AS balance, GETDATE() AS run_at\nFROM [tbl_customers]\nORDER BY balance DESC;" },
    mysql: { badge: 'MySQL compatibility mode', sample: "SELECT `tracking`, `destination`, `status`, NOW() AS checked_at\nFROM `tbl_manifest`\nWHERE `status` <> 'Delivered'\nLIMIT 10;" },
    oracle: { badge: 'Oracle compatibility mode', sample: "SELECT card_name, atk, NVL(owner,'none') AS owner, SYSDATE AS ts\nFROM tbl_duelists\nWHERE card_type = 'Monster'\nORDER BY atk DESC\nFETCH FIRST 3 ROWS ONLY;" },
    sqlite: { badge: 'Native SQLite (WASM)', sample: "SELECT c.name, COUNT(m.id) AS shipments, ROUND(SUM(m.weight_kg),1) AS total_kg\nFROM tbl_customers c LEFT JOIN tbl_manifest m ON m.customer_id = c.id\nGROUP BY c.id ORDER BY shipments DESC;" }
  };
  let sqlEngine = 'mssql';
  const splitSql = sql => {
    const out = []; let cur = '', q = null;
    for (let i = 0; i < sql.length; i++) {
      const ch = sql[i];
      if (q) { if (ch === q) q = null; cur += ch; continue; }
      if (ch === "'" || ch === '"' || ch === '`') { q = ch; cur += ch; continue; }
      if (ch === '-' && sql[i + 1] === '-') { while (i < sql.length && sql[i] !== '\n') i++; cur += '\n'; continue; }
      if (ch === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  const translate = (st, eng) => {
    let s = st, limit = null;
    const ver = "('Nexus SQL Engine / SQLite ' || sqlite_version())";
    if (eng === 'mssql') {
      s = s.replace(/^\s*SELECT\s+TOP\s*\(?\s*(\d+)\s*\)?/i, (m, n) => { limit = n; return 'SELECT '; })
        .replace(/@@VERSION/gi, ver).replace(/\bDB_NAME\s*\(\s*\)/gi, "'NexusDB'")
        .replace(/\bGETDATE\s*\(\s*\)/gi, "datetime('now','localtime')").replace(/\bISNULL\s*\(/gi, 'IFNULL(')
        .replace(/\bLEN\s*\(/gi, 'LENGTH(').replace(/\bNEWID\s*\(\s*\)/gi, 'lower(hex(randomblob(16)))')
        .replace(/\[([^\]]+)\]/g, '"$1"');
    } else if (eng === 'mysql') {
      s = s.replace(/`([^`]+)`/g, '"$1"').replace(/\bNOW\s*\(\s*\)/gi, "datetime('now','localtime')")
        .replace(/\bCURDATE\s*\(\s*\)/gi, "date('now','localtime')").replace(/\bVERSION\s*\(\s*\)/gi, ver)
        .replace(/\bDATABASE\s*\(\s*\)/gi, "'NexusDB'").replace(/\bRAND\s*\(\s*\)/gi, '(abs(random())/9223372036854775807.0)');
    } else if (eng === 'oracle') {
      s = s.replace(/\s+FROM\s+DUAL\b/gi, '').replace(/\bSYSDATE\b/gi, "datetime('now','localtime')")
        .replace(/\bNVL\s*\(/gi, 'IFNULL(').replace(/\bSUBSTR\s*\(/gi, 'substr(')
        .replace(/\s+FETCH\s+FIRST\s+(\d+)\s+ROWS?\s+ONLY/gi, (m, n) => { limit = n; return ''; })
        .replace(/\bWHERE\s+ROWNUM\s*<=?\s*(\d+)\s+AND\b/gi, (m, n) => { limit = n; return 'WHERE'; })
        .replace(/\s+AND\s+ROWNUM\s*<=?\s*(\d+)/gi, (m, n) => { limit = n; return ''; })
        .replace(/\s+WHERE\s+ROWNUM\s*<=?\s*(\d+)/gi, (m, n) => { limit = n; return ''; })
        .replace(/\bv\$version\b/gi, '(SELECT 1)');
      if (/^\s*SELECT\s+BANNER\b/i.test(s)) s = 'SELECT ' + ver + ' AS BANNER';
    }
    if (limit && !/\bLIMIT\s+\d+\s*$/i.test(s)) s += ' LIMIT ' + limit;
    return s;
  };
  window.sqlSetEngine = function (v) {
    if (!ENGINES[v]) return;
    sqlEngine = v;
    const sel = $('sql-engine-select'); if (sel && sel.value !== v) sel.value = v;
    const b = $('sql-engine-badge'); if (b) b.textContent = ENGINES[v].badge;
    try { localStorage.setItem('nx_sql_engine', v); } catch (_) {}
    say('Dialect ' + ENGINES[v].badge);
  };
  window.sqlLoadSample = function () {
    const t = $('sql-query-text'); if (t) t.value = ENGINES[sqlEngine].sample;
    sqlExecute();
  };
  window.sqlExecute = async function () {
    const t = $('sql-query-text'), out = $('sql-results-table'), meta = $('sql-results-meta');
    if (!t || !out) return;
    const stmts = splitSql(t.value);
    if (!stmts.length) { out.innerHTML = '<i>Nothing to run.</i>'; return; }
    out.innerHTML = '<i>Executing…</i>';
    let db;
    try { db = await nxDbReady(); } catch (e) { out.innerHTML = `<span class="text-red-700">⚠ Engine unavailable: ${esc(e.message)}</span>`; return; }
    let html = '', rows = 0, changes = 0; const t0 = performance.now(); const notes = [];
    for (const st of stmts) {
      const tr = translate(st, sqlEngine);
      if (tr !== st) notes.push(tr);
      try {
        const r = runSql(db, tr);
        changes += r.changes;
        r.sets.forEach(s => { rows += s.values.length; html += gridHtml(s, 'mb-1'); });
        if (!r.sets.length) html += `<div class="text-emerald-800 font-mono text-[10px] mb-1">✔ ${esc(st.slice(0, 60))}… — ${r.changes} row(s) affected</div>`;
      } catch (e) {
        html += `<div class="text-red-700 font-mono text-[10px] mb-1">⚠ ${esc(e.message)}<br/><span class="text-slate-500">in: ${esc(tr)}</span></div>`;
        beep([220], 0.15, 'square', 0.04);
      }
    }
    if (notes.length) html += `<details class="text-[10px] text-slate-500 font-mono"><summary>Translated to SQLite (${notes.length})</summary>${notes.map(esc).join('<br/>')}</details>`;
    out.innerHTML = html || '<i>No result sets.</i>';
    if (meta) meta.textContent = `${rows} row(s) returned${changes ? ', ' + changes + ' affected' : ''} (${Math.max(1, Math.round(performance.now() - t0))} ms)`;
    xp(5, 'Executed SQL');
  };
  window.sqlExportScript = function () {
    const t = $('sql-query-text'); if (!t) return;
    download('nexus_query_' + sqlEngine + '.sql', `-- Nexus SQL Studio script (${ENGINES[sqlEngine].badge})\n-- Saved ${new Date().toISOString()}\n\n` + t.value, 'application/sql');
    say('Script exported');
  };
  window.initSQLStudio = function () {
    let v = 'mssql'; try { v = localStorage.getItem('nx_sql_engine') || 'mssql'; } catch (_) {}
    sqlSetEngine(v);
    const t = $('sql-query-text');
    if (t) t.onkeydown = e => { if (e.key === 'F5' || (e.ctrlKey && e.key === 'Enter')) { e.preventDefault(); sqlExecute(); } };
    sqlExecute();
  };

  /* -------------------------------------------------------------------
     NEXUS SHELL (ps / cmd / python via Pyodide)
  ------------------------------------------------------------------- */
  const SH = { mode: 'ps', cwd: 'C:\\Users\\Nexus', hist: [], hi: 0, py: null, pyLoading: null };
  const shOut = (txt, color) => {
    const c = $('ps-console'); if (!c) return;
    const s = document.createElement('span'); if (color) s.style.color = color;
    s.textContent = txt + '\n'; c.appendChild(s); c.scrollTop = c.scrollHeight;
  };
  const prompt = () => SH.mode === 'py' ? '>>> ' : SH.mode === 'cmd' ? SH.cwd + '>' : 'PS ' + SH.cwd + '> ';
  const setPrompt = () => {
    const l = $('ps-prompt-label'); if (l) l.textContent = prompt().trim();
    const b = $('ps-mode-badge'); if (b) b.textContent = SH.mode === 'py' ? 'PYTHON' : SH.mode === 'cmd' ? 'COMMAND' : 'NEXUS SHELL';
  };
  const banner = () => SH.mode === 'cmd'
    ? 'Nexus Command [Version 5.1.2600]\nType HELP for commands.\n'
    : 'Nexus Shell 5.1 — type "help" for commands, "python" for Python mode.\n';
  window.initPowerShellConsole = function () {
    const c = $('ps-console'); if (c) c.textContent = banner();
    setPrompt();
    const inp = $('ps-input');
    if (inp) {
      inp.placeholder = 'Type a command (help, Get-Date, Get-Process, Invoke-SqliteQuery -Sql "...", 2+2, python)';
      inp.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' && SH.hist.length) { SH.hi = Math.max(0, SH.hi - 1); inp.value = SH.hist[SH.hi] || ''; e.preventDefault(); }
        if (e.key === 'ArrowDown' && SH.hist.length) { SH.hi = Math.min(SH.hist.length, SH.hi + 1); inp.value = SH.hist[SH.hi] || ''; e.preventDefault(); }
      });
      inp.focus();
    }
    const row = c && c.previousElementSibling ? c.previousElementSibling.querySelector('.flex.gap-1') : null;
    if (row && !$('ps-py-btn')) row.insertAdjacentHTML('afterbegin', "<button id='ps-py-btn' class='xo px-1.5 py-0.2 text-black' onclick='psSetMode(\"py\")'>Python</button>");
    // rename existing mode buttons to Nexus names
    if (row) row.querySelectorAll('button').forEach(b => { if (/^Nexus Shell$/.test(b.textContent.trim())) b.textContent = 'Nexus Shell'; });
  };
  window.psClear = function () { const c = $('ps-console'); if (c) c.textContent = ''; };
  window.psSetMode = function (m) {
    if (!['ps', 'cmd', 'py'].includes(m)) return;
    SH.mode = m; setPrompt();
    if (m === 'py') { shOut('Python mode (Pyodide). Type exit() to return.', '#facc15'); loadPy(); }
    else shOut(banner(), '#94a3b8');
    say(m === 'py' ? 'Python mode' : m === 'cmd' ? 'Command mode' : 'Nexus Shell mode');
  };
  const loadPy = () => {
    if (SH.py) return Promise.resolve(SH.py);
    if (SH.pyLoading) return SH.pyLoading;
    shOut('Loading Python runtime (~10 MB, first time only)…', '#94a3b8');
    SH.pyLoading = new Promise((res, rej) => {
      const go = async () => {
        try {
          const py = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/' });
          py.setStdout({ batched: s => shOut(s, '#e2e8f0') });
          py.setStderr({ batched: s => shOut(s, '#f87171') });
          SH.py = py; shOut('Python ' + py.runPython('import sys; sys.version.split()[0]') + ' ready.', '#4ade80'); res(py);
        } catch (e) { SH.pyLoading = null; shOut('Python failed to load: ' + e.message, '#f87171'); rej(e); }
      };
      if (typeof loadPyodide === 'function') return go();
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js';
      s.onload = go;
      s.onerror = () => { SH.pyLoading = null; shOut('Could not reach the Python runtime CDN (offline?).', '#f87171'); rej(new Error('offline')); };
      document.head.appendChild(s);
    });
    return SH.pyLoading;
  };
  const argOf = (raw, name) => {
    const m = raw.match(new RegExp('-' + name + '\\s+("([^"]*)"|\'([^\']*)\'|(\\S+))', 'i'));
    return m ? (m[2] != null ? m[2] : m[3] != null ? m[3] : m[4]) : null;
  };
  const calc = s => {
    if (!/^[\d\s+\-*/%().^eE,]+$/.test(s) || !/\d/.test(s) || /[a-df-z]/i.test(s)) return null;
    try { const v = Function('"use strict";return (' + s.replace(/\^/g, '**').replace(/,/g, '') + ')')(); return typeof v === 'number' && isFinite(v) ? v : null; } catch (_) { return null; }
  };
  const HELP_PS = `Nexus Shell commands:
  help / Get-Help              this list
  Get-Date                     current date and time
  Get-Process (ps)             running Nexus apps
  Start-Process <app>          open an app (e.g. Start-Process paint)
  Invoke-SqliteQuery -Sql "…"  query the shared Nexus database
  Get-Table                    list database tables
  Invoke-RestMethod <url>      GET a CORS-enabled URL
  echo / Write-Output <text>   print text
  Get-Random [-Maximum n]      random number
  Get-Location / Set-Location  working folder
  whoami, hostname, $PSVersionTable, history
  cls / Clear-Host             clear the screen
  cmd / python                 switch mode
  <expression>                 calculator, e.g. (2+3)*4^2`;
  const HELP_CMD = `Nexus Command: DIR  CD  CLS  ECHO  VER  DATE /T  TIME /T  TASKLIST  START <app>  SET  WHOAMI  HOSTNAME  SQL <query>  NEXUS  PYTHON  EXIT`;
  window.psExecute = async function () {
    const inp = $('ps-input'); if (!inp) return;
    const raw = inp.value; inp.value = '';
    if (!raw.trim() && SH.mode !== 'py') return;
    SH.hist.push(raw); SH.hi = SH.hist.length;
    shOut(prompt() + raw, '#7dd3fc');
    const line = raw.trim(), lo = line.toLowerCase();
    if (SH.mode === 'py') {
      if (lo === 'exit()' || lo === 'exit' || lo === 'quit()') return psSetMode('ps');
      try {
        const py = await loadPy();
        const r = await py.runPythonAsync(raw);
        if (r !== undefined && r !== null) shOut(String(r), '#e2e8f0');
      } catch (e) { shOut(String(e.message || e).split('\n').slice(-4).join('\n'), '#f87171'); }
      return;
    }
    try { shOut(await shCmd(line, lo, raw)); } catch (e) { shOut('Error: ' + e.message, '#f87171'); }
  };
  const shCmd = async (line, lo, raw) => {
    const first = lo.split(/\s+/)[0], rest = line.slice(first.length).trim();
    const cmd = SH.mode === 'cmd';
    if (['cls', 'clear', 'clear-host'].includes(first)) { psClear(); return ''; }
    if (first === 'help' || first === 'get-help' || first === '?') return cmd ? HELP_CMD : HELP_PS;
    if (first === 'python' || first === 'python3' || first === 'py') { psSetMode('py'); return ''; }
    if (first === 'cmd') { psSetMode('cmd'); return ''; }
    if (first === 'nexus' || first === 'powershell' || first === 'pwsh' || (cmd && first === 'exit')) { psSetMode('ps'); return ''; }
    if (first === 'echo' || first === 'write-output' || first === 'write-host') return rest.replace(/^["']|["']$/g, '');
    if (first === 'get-date' || lo === 'date /t' || lo === 'date') return cmd ? new Date().toLocaleDateString() : new Date().toString();
    if (lo === 'time /t' || lo === 'time') return new Date().toLocaleTimeString();
    if (first === 'get-process' || first === 'ps' || first === 'tasklist' || first === 'gps') {
      const keys = Object.keys(APPS);
      return 'Id    Name\n----  ' + '-'.repeat(20) + '\n' + keys.map((k, i) => String(1000 + i * 4).padEnd(6) + k).join('\n') + '\n\n' + keys.length + ' app(s)';
    }
    if (first === 'start-process' || first === 'start' || first === 'saps') {
      const k = rest.replace(/["']/g, '').toLowerCase();
      if (APPS[k]) { setTimeout(() => openApp(k), 300); return 'Starting ' + k + '…'; }
      return 'No app named "' + k + '". Try Get-Process.';
    }
    if (first === 'invoke-sqlitequery' || (cmd && first === 'sql')) {
      const q = first === 'sql' ? rest : (argOf(raw, 'Sql') || argOf(raw, 'Query'));
      if (!q) return 'Usage: Invoke-SqliteQuery -Sql "SELECT * FROM tbl_inventory"';
      const r = await nxRunSql(q);
      if (!r.sets.length) return r.changes + ' row(s) affected (' + r.ms + ' ms)';
      return r.sets.map(asciiTable).join('\n\n') + '\n(' + r.sets.reduce((a, s) => a + s.values.length, 0) + ' rows, ' + r.ms + ' ms)';
    }
    if (first === 'get-table' || (cmd && first === 'dir' && SH.cwd.endsWith('DB'))) {
      const r = await nxRunSql("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
      return r.sets[0] ? r.sets[0].values.map(v => v[0]).join('\n') : '(no tables)';
    }
    if (first === 'invoke-restmethod' || first === 'irm' || first === 'invoke-webrequest' || first === 'curl') {
      const u = rest.replace(/^-uri\s+/i, '').replace(/["']/g, '');
      if (!/^https:\/\//i.test(u)) return 'Usage: Invoke-RestMethod https://api.example.com/... (CORS-enabled URLs only)';
      try { const r = await fetch(u); const t = await r.text(); return 'HTTP ' + r.status + '\n' + t.slice(0, 2000) + (t.length > 2000 ? '\n… (' + t.length + ' chars)' : ''); }
      catch (e) { return 'Request blocked or offline (the site must allow cross-origin requests).'; }
    }
    if (first === 'get-random') { const m = parseInt(argOf(raw, 'Maximum') || '2147483647', 10); return String(Math.floor(Math.random() * m)); }
    if (first === 'get-location' || first === 'pwd' || (cmd && first === 'cd' && !rest)) return SH.cwd;
    if (first === 'set-location' || first === 'cd' || first === 'chdir') {
      if (rest === '..') SH.cwd = SH.cwd.replace(/\\[^\\]+$/, '') || 'C:'; else if (/^[a-z]:/i.test(rest)) SH.cwd = rest.replace(/\\$/, ''); else SH.cwd += '\\' + rest;
      setPrompt(); return '';
    }
    if (first === 'dir' || first === 'ls' || first === 'get-childitem' || first === 'gci') {
      let files = [];
      try { files = Object.entries(VFS.d['C:'] || {}).map(([n, f]) => (f.type === 'dir' ? '<DIR>      ' : String(f.len || 0).padStart(10) + ' ') + n); } catch (_) {}
      return ' Directory of ' + SH.cwd + ' (Nexus virtual drive)\n\n' + (files.join('\n') || '(empty)') + '\n\nTip: Get-Table lists database tables.';
    }
    if (first === 'whoami') return 'nexus\\guest';
    if (first === 'hostname') return location.hostname || 'NEXUS-PC';
    if (first === 'ver' || lo === '$psversiontable' || first === 'get-host') return 'Nexus Shell 5.1 (browser JS)\nUser agent: ' + navigator.userAgent;
    if (first === 'set' || first === 'get-childitem env:') return ['COMPUTERNAME=NEXUS-PC', 'USERNAME=guest', 'LANG=' + navigator.language, 'CORES=' + (navigator.hardwareConcurrency || '?'), 'ONLINE=' + navigator.onLine].join('\n');
    if (first === 'history' || first === 'get-history' || first === 'h') return SH.hist.map((h, i) => String(i + 1).padStart(4) + '  ' + h).join('\n');
    const v = calc(line);
    if (v !== null) return String(+v.toPrecision(15));
    return (cmd ? "'" + first + "' is not recognized as a command." : "The term '" + first + "' is not recognized. Type help.");
  };

  /* -------------------------------------------------------------------
     NEXUS STUDIO (form designer + JS, sandboxed run)
  ------------------------------------------------------------------- */
  const VS = {
    tab: 'cs', built: null, frameMsg: null, n: { Button: 1, TextBox: 1, Label: 1, DataGrid: 1, NaviAvatar: 1 },
    controls: [{ type: 'Label', id: 'label1', text: 'Hello from Nexus Studio' }, { type: 'TextBox', id: 'textbox1', text: 'Type here' }, { type: 'Button', id: 'button1', text: 'Click me' }],
    buf: {
      cs: "// Form1.js — runs in a sandboxed frame when you press Start (F5).\n// Controls are real elements; use their ids from the designer.\nconst btn = document.getElementById('button1');\nconst lbl = document.getElementById('label1');\nconst box = document.getElementById('textbox1');\nlet clicks = 0;\nbtn.addEventListener('click', () => {\n  clicks++;\n  lbl.textContent = 'Hi ' + box.value + ' (' + clicks + ' clicks)';\n  console.log('button1 clicked', clicks);\n  if (clicks === 3) MessageBox.Show('Three clicks!');\n});\n",
      vb: "/* Form1.css — styles applied inside the running form */\nbody { font: 12px Tahoma, sans-serif; background: #ece9d8; margin: 8px; }\nbutton { padding: 3px 10px; }\ntable { border-collapse: collapse; } td, th { border: 1px solid #999; padding: 2px 4px; }\n",
      cpp: "<!-- Form1.extra.html — optional extra markup appended to the form -->\n"
    }
  };
  const VS_LABEL = { cs: 'Form1.js', vb: 'Form1.css', cpp: 'Form1.extra.html', designer: '[Design] Form1' };
  const vsLog = (t, c) => { const o = $('vs-output'); if (!o) return; const d = document.createElement('div'); if (c) d.style.color = c; d.textContent = t; o.appendChild(d); o.scrollTop = o.scrollHeight; };
  const ctlHtml = (c, design) => {
    const a = `id="${esc(c.id)}" data-ctl="${esc(c.id)}"`;
    const pe = design ? ' style="pointer-events:none"' : '';
    if (c.type === 'Button') return `<button ${a}${design ? '' : ''}>${esc(c.text)}</button>`;
    if (c.type === 'TextBox') return `<input ${a} value="${esc(c.text)}"${pe} />`;
    if (c.type === 'Label') return `<div ${a}>${esc(c.text)}</div>`;
    if (c.type === 'DataGrid') return `<table ${a}><tr><th>id</th><th>name</th><th>stock_level</th></tr><tr><td colspan="3">(fills from NX_DATA at run)</td></tr></table>`;
    if (c.type === 'NaviAvatar') return `<canvas ${a} width="120" height="60" style="background:#0b1530"></canvas>`;
    return '';
  };
  const vsRenderDesigner = () => {
    const cv = $('vs-designer-canvas'); if (!cv) return;
    cv.innerHTML = VS.controls.map(c => `<div class="relative border border-dashed border-transparent hover:border-blue-500 cursor-pointer p-0.5" title="${esc(c.type)} ${esc(c.id)} — click to edit text, right-click to delete" data-vs="${esc(c.id)}">${ctlHtml(c, true)}</div>`).join('') || '<i class="text-slate-400">Empty form — add controls from the Toolbox.</i>';
    cv.querySelectorAll('[data-vs]').forEach(el => {
      const c = VS.controls.find(x => x.id === el.dataset.vs);
      el.onclick = e => { e.preventDefault(); const t = window.prompt(c.id + ' text:', c.text); if (t != null) { c.text = t; vsRenderDesigner(); } };
      el.oncontextmenu = e => { e.preventDefault(); VS.controls = VS.controls.filter(x => x !== c); vsLog('Removed ' + c.id); vsRenderDesigner(); };
    });
    const t = cv.parentElement && cv.parentElement.querySelector('span'); if (t) t.textContent = 'Form1 — Designer (' + VS.controls.length + ' controls)';
  };
  const vsInit = () => {
    if (!$('vs-code') || $('vs-code').dataset.nx) return;
    $('vs-code').dataset.nx = '1';
    $('vs-code').value = VS.buf.cs; VS.tab = 'cs';
    Object.keys(VS_LABEL).forEach(k => { const b = $('vs-tab-' + k); if (b) b.textContent = VS_LABEL[k]; });
    vsRenderDesigner();
    const o = $('vs-output'); if (o) o.textContent = '';
    vsLog('Nexus Studio — JavaScript forms. Ready. Toolbox adds controls; Build checks syntax; Start (F5) runs in a sandbox.');
    $('vs-code').onkeydown = e => { if (e.key === 'F5') { e.preventDefault(); vsRun(); } if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '  '); } };
  };
  try { if (APPS.vs2005) APPS.vs2005.mount = () => { vsInit(); }; } catch (_) {}
  window.vsSwitchTab = function (t) {
    vsInit();
    if (!VS_LABEL[t]) return;
    const code = $('vs-code'), ed = $('vs-editor-panel'), ds = $('vs-designer-panel');
    if (code && VS.tab !== 'designer') VS.buf[VS.tab] = code.value;
    VS.tab = t;
    if (t === 'designer') { if (ed) ed.classList.add('hidden'); if (ds) ds.classList.remove('hidden'); vsRenderDesigner(); }
    else { if (ds) ds.classList.add('hidden'); if (ed) ed.classList.remove('hidden'); if (code) code.value = VS.buf[t]; }
    Object.keys(VS_LABEL).forEach(k => { const b = $('vs-tab-' + k); if (b) { b.style.background = k === t ? '#fff' : ''; b.style.borderTop = k === t ? '2px solid #f97316' : ''; } });
  };
  window.vsInsertControl = function (type) {
    vsInit();
    if (!VS.n[type]) return;
    let id; do { id = type.toLowerCase() + VS.n[type]++; } while (VS.controls.some(c => c.id === id));
    const text = { Button: 'Button', TextBox: '', Label: 'Label', DataGrid: '', NaviAvatar: '' }[type];
    VS.controls.push({ type, id, text: type === 'Button' || type === 'Label' ? text + ' ' + id.replace(/\D/g, '') : text });
    vsLog('Added ' + type + ' "' + id + '" — reference it in Form1.js with document.getElementById(\'' + id + '\')');
    vsSwitchTab('designer');
    beep([660], 0.05, 'sine', 0.03);
  };
  window.vsBuild = async function () {
    vsInit();
    const code = $('vs-code'); if (code && VS.tab !== 'designer') VS.buf[VS.tab] = code.value;
    const t0 = performance.now();
    vsLog('------ Build started: Project NexusApp, Configuration: Debug ------');
    try { Function(VS.buf.cs); } catch (e) {
      vsLog('Form1.js: error: ' + e.message, '#f87171'); vsLog('========== Build: 0 succeeded, 1 failed ==========', '#f87171');
      VS.built = null; beep([200], 0.2, 'square', 0.04); return null;
    }
    let data = '[]';
    if (VS.controls.some(c => c.type === 'DataGrid')) {
      try { const r = await nxRunSql('SELECT id, name, stock_level FROM tbl_inventory LIMIT 50'); data = JSON.stringify(r.sets[0] ? r.sets[0].values : []); vsLog('Bound NX_DATA ← tbl_inventory (' + JSON.parse(data).length + ' rows)'); }
      catch (_) { vsLog('Database offline; NX_DATA is empty.', '#facc15'); }
    }
    const boot = `(function(){var P=function(k,v){try{parent.postMessage({nxStudio:1,k:k,v:String(v)},'*')}catch(e){}};
console.log=function(){P('log',[].slice.call(arguments).join(' '))};console.error=function(){P('err',[].slice.call(arguments).join(' '))};
window.alert=function(m){P('alert',m)};window.MessageBox={Show:function(m){P('alert',m)}};
window.onerror=function(m,s,l){P('err',m+' (line '+l+')')};window.NX_DATA=${data.replace(/</g, '\\u003c')};
document.querySelectorAll('table[data-ctl]').forEach(function(t){if(!NX_DATA.length)return;t.innerHTML='<tr><th>id</th><th>name</th><th>stock_level</th></tr>'+NX_DATA.map(function(r){return '<tr><td>'+r.join('</td><td>')+'</td></tr>'}).join('')});
document.querySelectorAll('canvas[data-ctl]').forEach(function(c){var x=c.getContext('2d'),f=0;(function a(){f++;x.fillStyle='#0b1530';x.fillRect(0,0,c.width,c.height);x.fillStyle='#38bdf8';x.beginPath();x.arc(60+Math.sin(f/15)*40,30,10,0,7);x.fill();requestAnimationFrame(a)})()});})();`;
    const userJs = VS.buf.cs.replace(/<\/script/gi, '<\\/script');
    VS.built = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${VS.buf.vb.replace(/<\/style/gi, '')}</style></head><body>${VS.controls.map(c => ctlHtml(c, false)).map(h => '<div style="margin:3px 0">' + h + '</div>').join('')}${VS.buf.cpp}<script>${boot}<\/script><script>try{${userJs}\n}catch(e){console.error(e.message)}<\/script></body></html>`;
    vsLog('Form1.js → NexusApp.html (' + VS.built.length + ' bytes, ' + VS.controls.length + ' controls)');
    vsLog('========== Build: 1 succeeded, 0 failed (' + Math.round(performance.now() - t0) + ' ms) ==========', '#4ade80');
    xp(10, 'Built a Nexus Studio app');
    return VS.built;
  };
  window.vsRun = async function () {
    const html = await vsBuild(); if (!html) return;
    const wc = $('wc'); if (!wc) return;
    const old = $('vs-run-host'); if (old) old.remove();
    if (VS.frameMsg) window.removeEventListener('message', VS.frameMsg);
    const host = document.createElement('div');
    host.id = 'vs-run-host';
    host.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;width:min(420px,92vw);background:#ece9d8;border:2px solid #0a246a;border-radius:6px 6px 0 0;box-shadow:0 8px 24px rgba(0,0,0,.4)';
    host.innerHTML = '<div style="background:linear-gradient(#0058ee,#3a93ff);color:#fff;font:bold 11px Tahoma,sans-serif;padding:3px 6px;display:flex;justify-content:space-between"><span>Form1 — running (sandboxed)</span><span style="display:flex;gap:4px"><button id="vs-run-dl" style="background:#fff;color:#000;padding:0 4px;border-radius:2px">Save .html</button><button id="vs-run-x" style="background:#c33;color:#fff;padding:0 6px;border-radius:2px">✕</button></span></div>';
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts');
    f.setAttribute('data-nx-allow', '1');
    f.setAttribute('title', 'Nexus Studio running form');
    f.style.cssText = 'width:100%;height:260px;border:0;background:#fff;display:block';
    f.srcdoc = html;
    host.appendChild(f);
    document.body.appendChild(host);
    VS.frameMsg = e => {
      if (e.source !== f.contentWindow || !e.data || !e.data.nxStudio) return;
      const { k, v } = e.data;
      if (k === 'log') vsLog('[Form1] ' + v, '#e2e8f0');
      else if (k === 'err') vsLog('[Form1] error: ' + v, '#f87171');
      else if (k === 'alert') { vsLog('[MessageBox] ' + v, '#facc15'); say(v); beep([880, 660], 0.08, 'sine', 0.04); }
    };
    window.addEventListener('message', VS.frameMsg);
    const stop = () => { host.remove(); if (VS.frameMsg) window.removeEventListener('message', VS.frameMsg); VS.frameMsg = null; vsLog('The program has exited.'); };
    host.querySelector('#vs-run-x').onclick = stop;
    host.querySelector('#vs-run-dl').onclick = () => download('NexusApp.html', html, 'text/html');
    const prev = cl; cl = () => { try { stop(); } catch (_) {} if (prev) try { prev(); } catch (_) {} };
    vsLog('Started NexusApp (sandbox: allow-scripts; no access to this page, storage, or cookies).', '#4ade80');
    say('Form running');
  };

  /* -------------------------------------------------------------------
     PE / MZ INSPECTOR (exeloader) — parses headers, never executes
  ------------------------------------------------------------------- */
  const EXE = { buf: null, name: '', info: null };
  const MACH = { 0x14c: 'x86 (i386)', 0x8664: 'x64 (AMD64)', 0x1c0: 'ARM', 0x1c4: 'ARMv7 Thumb-2', 0xaa64: 'ARM64', 0x200: 'Itanium', 0x0: 'Unknown/any' };
  const SUBSYS = { 1: 'Native', 2: 'GUI', 3: 'Console', 5: 'OS/2 CUI', 7: 'POSIX CUI', 9: 'CE GUI', 10: 'EFI app', 11: 'EFI boot driver', 12: 'EFI runtime driver', 14: 'Game console', 16: 'Boot app' };
  const parsePE = (ab) => {
    const dv = new DataView(ab), u8 = new Uint8Array(ab), L = ab.byteLength;
    const r = { size: L, warnings: [] };
    if (L < 64 || dv.getUint16(0, true) !== 0x5A4D) { r.error = 'No MZ signature (first bytes ' + Array.from(u8.slice(0, 4)).map(b => b.toString(16).padStart(2, '0')).join(' ') + '). Not a DOS/PE executable.'; return r; }
    r.mz = true; r.lfanew = dv.getUint32(0x3C, true);
    if (r.lfanew + 24 > L || dv.getUint32(r.lfanew, true) !== 0x00004550) { r.dosOnly = true; return r; }
    const c = r.lfanew + 4;
    r.machine = dv.getUint16(c, true); r.nsec = dv.getUint16(c + 2, true); r.timestamp = dv.getUint32(c + 4, true);
    r.optSize = dv.getUint16(c + 16, true); r.chars = dv.getUint16(c + 18, true);
    const o = c + 20;
    if (r.optSize >= 2 && o + 2 <= L) {
      r.magic = dv.getUint16(o, true); r.pe64 = r.magic === 0x20b;
      if (o + 72 <= L) {
        r.entry = dv.getUint32(o + 16, true);
        r.imageBase = r.pe64 ? Number(dv.getBigUint64(o + 24, true)) : dv.getUint32(o + 28, true);
        r.subsystem = dv.getUint16(o + 68, true); r.dllChars = dv.getUint16(o + 70, true);
        r.osVer = dv.getUint16(o + 40, true) + '.' + dv.getUint16(o + 42, true);
        r.sizeOfImage = dv.getUint32(o + 56, true);
      }
      const ddOff = o + (r.pe64 ? 112 : 96), nDD = o + (r.pe64 ? 108 : 92) + 4 <= L ? dv.getUint32(o + (r.pe64 ? 108 : 92), true) : 0;
      r.dirs = [];
      for (let i = 0; i < Math.min(nDD, 16); i++) if (ddOff + i * 8 + 8 <= L) r.dirs.push([dv.getUint32(ddOff + i * 8, true), dv.getUint32(ddOff + i * 8 + 4, true)]);
    }
    r.sections = [];
    let s = o + r.optSize;
    for (let i = 0; i < Math.min(r.nsec, 96) && s + 40 <= L; i++, s += 40) {
      let name = ''; for (let j = 0; j < 8 && u8[s + j]; j++) name += String.fromCharCode(u8[s + j]);
      const ch = dv.getUint32(s + 36, true);
      r.sections.push({ name, vsize: dv.getUint32(s + 8, true), va: dv.getUint32(s + 12, true), rawSize: dv.getUint32(s + 16, true), raw: dv.getUint32(s + 20, true), flags: (ch & 0x20000000 ? 'X' : '-') + (ch & 0x40000000 ? 'R' : '-') + (ch & 0x80000000 ? 'W' : '-') });
    }
    const rva2off = rva => { for (const x of r.sections) if (rva >= x.va && rva < x.va + Math.max(x.vsize, x.rawSize)) return rva - x.va + x.raw; return rva < L ? rva : -1; };
    const cstr = off => { let t = ''; for (let i = off; i >= 0 && i < L && u8[i] && t.length < 120; i++) t += String.fromCharCode(u8[i]); return t; };
    r.imports = [];
    try {
      const imp = r.dirs && r.dirs[1];
      if (imp && imp[0]) {
        let d = rva2off(imp[0]);
        for (let n = 0; d > 0 && d + 20 <= L && n < 64; n++, d += 20) {
          const oft = dv.getUint32(d, true), nameRva = dv.getUint32(d + 12, true), ft = dv.getUint32(d + 16, true);
          if (!nameRva && !ft) break;
          const dll = cstr(rva2off(nameRva)); const fns = [];
          let t = rva2off(oft || ft); const step = r.pe64 ? 8 : 4;
          for (let k = 0; t > 0 && t + step <= L && k < 400; k++, t += step) {
            const lo = dv.getUint32(t, true), hi = r.pe64 ? dv.getUint32(t + 4, true) : 0;
            if (!lo && !hi) break;
            if (r.pe64 ? (hi & 0x80000000) : (lo & 0x80000000)) fns.push('#' + (lo & 0xffff)); else fns.push(cstr(rva2off(lo) + 2));
          }
          r.imports.push({ dll, fns });
        }
      }
    } catch (e) { r.warnings.push('Import table unreadable: ' + e.message); }
    r.dotnet = !!(r.dirs && r.dirs[14] && r.dirs[14][0]);
    const eo = r.entry ? rva2off(r.entry) : -1;
    r.entryBytes = eo > 0 ? Array.from(u8.slice(eo, eo + 32)).map(b => b.toString(16).padStart(2, '0')).join(' ') : '';
    r.isDll = !!(r.chars & 0x2000);
    return r;
  };
  const SAMPLES = {
    calc: { sub: 2, imp: { 'KERNEL32.dll': ['GetModuleHandleA', 'ExitProcess', 'GetCommandLineA'], 'USER32.dll': ['CreateWindowExA', 'GetMessageA', 'DispatchMessageA', 'SetWindowTextA'] } },
    notepad: { sub: 2, imp: { 'KERNEL32.dll': ['CreateFileA', 'ReadFile', 'WriteFile', 'CloseHandle'], 'USER32.dll': ['CreateWindowExA', 'SendMessageA'], 'COMDLG32.dll': ['GetOpenFileNameA', 'GetSaveFileNameA'] } },
    sysbench: { sub: 3, imp: { 'KERNEL32.dll': ['QueryPerformanceCounter', 'QueryPerformanceFrequency', 'VirtualAlloc', 'GetSystemInfo'], 'msvcrt.dll': ['printf', 'malloc', 'free'] } },
    matrix: { sub: 2, imp: { 'KERNEL32.dll': ['Sleep', 'GetTickCount'], 'USER32.dll': ['GetDC', 'ReleaseDC'], 'GDI32.dll': ['TextOutA', 'SetTextColor', 'SetBkColor', 'BitBlt'] } },
    gundam: { sub: 3, imp: { 'KERNEL32.dll': ['GetTickCount', 'ExitProcess'], 'msvcrt.dll': ['printf', 'sqrt', 'sin', 'cos'] } }
  };
  // Builds a tiny but structurally valid PE32 image in memory, so the parser runs on real bytes.
  const buildSamplePE = (key) => {
    const S = SAMPLES[key] || SAMPLES.calc, buf = new ArrayBuffer(0xA00), dv = new DataView(buf), u8 = new Uint8Array(buf);
    const w16 = (o, v) => dv.setUint16(o, v, true), w32 = (o, v) => dv.setUint32(o, v, true), str = (o, s) => { for (let i = 0; i < s.length; i++) u8[o + i] = s.charCodeAt(i); };
    w16(0, 0x5A4D); w32(0x3C, 0x80); str(0x40, 'This program cannot be run in DOS mode.');
    w32(0x80, 0x4550); const c = 0x84;
    w16(c, 0x14c); w16(c + 2, 3); w32(c + 4, 1136073600 + key.length * 86400); w16(c + 16, 0xE0); w16(c + 18, 0x0102);
    const o = c + 20;
    w16(o, 0x10b); u8[o + 2] = 8; w32(o + 4, 0x200); w32(o + 16, 0x1000); w32(o + 20, 0x1000); w32(o + 24, 0x2000);
    w32(o + 28, 0x400000); w32(o + 32, 0x1000); w32(o + 36, 0x200); w16(o + 40, 5); w16(o + 42, 1); w16(o + 48, 5); w16(o + 50, 1);
    w32(o + 56, 0x4000); w32(o + 60, 0x400); w16(o + 68, S.sub); w32(o + 92, 16);
    const secs = [['.text', 0x1000, 0x400, 0x60000020], ['.rdata', 0x2000, 0x600, 0x40000040], ['.data', 0x3000, 0x800, 0xC0000040]];
    secs.forEach((x, i) => { const s = o + 0xE0 + i * 40; str(s, x[0]); w32(s + 8, 0x200); w32(s + 12, x[1]); w32(s + 16, 0x200); w32(s + 20, x[2]); w32(s + 36, x[3]); });
    // entry stub: push ebp; mov ebp,esp; push 0; call [IAT]; xor eax,eax; pop ebp; ret
    [0x55, 0x8B, 0xEC, 0x6A, 0x00, 0xFF, 0x15, 0x00, 0x00, 0x00, 0x00, 0x33, 0xC0, 0x5D, 0xC3].forEach((b, i) => { u8[0x400 + i] = b; });
    const dlls = Object.keys(S.imp), base = 0x600, rva = off => off - 0x600 + 0x2000;
    let p = base + (dlls.length + 1) * 20;
    dlls.forEach((dll, di) => {
      const fns = S.imp[dll], ilt = p; p += (fns.length + 1) * 4; const iat = p; p += (fns.length + 1) * 4;
      fns.forEach((fn, fi) => { w32(ilt + fi * 4, rva(p)); w32(iat + fi * 4, rva(p)); w16(p, fi); str(p + 2, fn); p += 2 + fn.length + 1 + ((fn.length + 1) % 2); });
      const nm = p; str(p, dll); p += dll.length + 1;
      const d = base + di * 20; w32(d, rva(ilt)); w32(d + 12, rva(nm)); w32(d + 16, rva(iat));
      if (di === 0) w32(0x400 + 7, 0x400000 + rva(iat));
    });
    w32(o + 96 + 8, 0x2000); w32(o + 96 + 12, (dlls.length + 1) * 20);
    return buf;
  };
  const exeLog = (t, c) => { const e = $('exe-console'); if (!e) return; const d = document.createElement('div'); if (c) d.style.color = c; d.textContent = t; e.appendChild(d); e.scrollTop = e.scrollHeight; };
  const exeRender = () => {
    const r = EXE.info, g = $('exe-grid'); if (!g || !r) return;
    const box = (title, body) => `<div class="border p-2 rounded bg-white shadow-sm space-y-0.5 font-mono text-[10px] overflow-hidden"><div class="font-bold text-teal-900 font-sans text-xs border-b pb-0.5">${title}</div>${body}</div>`;
    if (r.error || r.dosOnly) { g.innerHTML = box('Header', `<div class="text-red-700">${esc(r.error || 'MZ (DOS) executable without a PE header — 16-bit DOS program.')}</div><div>Size: ${fmtBytes(r.size)}</div>`); return; }
    const ts = r.timestamp ? new Date(r.timestamp * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : '—';
    g.innerHTML =
      box('DOS & COFF Header', `<div>File: <b>${esc(EXE.name)}</b> (${fmtBytes(r.size)})</div><div>Magic: <span class="text-blue-700 font-bold">0x5A4D (MZ)</span> → PE @ ${hex(r.lfanew)}</div><div>Machine: ${esc(MACH[r.machine] || hex(r.machine, 4))}</div><div>Format: ${r.pe64 ? 'PE32+ (64-bit)' : r.magic === 0x10b ? 'PE32 (32-bit)' : hex(r.magic || 0, 4)}${r.isDll ? ' · DLL' : ''}${r.dotnet ? ' · managed (CLR) assembly' : ''}</div><div>Subsystem: ${esc(SUBSYS[r.subsystem] || r.subsystem)} · min OS ${esc(r.osVer || '?')}</div><div>ImageBase: <span class="text-emerald-700 font-bold">${hex(r.imageBase)}</span></div><div>Entry RVA: <span class="text-purple-700 font-bold">${hex(r.entry)}</span></div><div>Linked: ${ts}</div>`) +
      box(`Sections (${r.sections.length})`, r.sections.map(s => `<div>${esc(s.name.padEnd(8))} VA ${hex(s.va)} ${fmtBytes(s.vsize)} <span class="text-slate-500">${s.flags}</span></div>`).join('') + `<div class="font-bold">SizeOfImage: ${fmtBytes(r.sizeOfImage || 0)}</div>`) +
      box(`Imports (${r.imports.length} DLLs)`, r.imports.length ? r.imports.slice(0, 12).map(i => `<div class="text-blue-900 font-bold">• ${esc(i.dll)} (${i.fns.length})</div><div class="pl-2 text-slate-600">${esc(i.fns.slice(0, 6).join(', '))}${i.fns.length > 6 ? '…' : ''}</div>`).join('') : '<div class="text-slate-500">No import table.</div>');
  };
  const exeLoad = (ab, name) => {
    EXE.buf = ab; EXE.name = name; EXE.info = parsePE(ab); exeRender();
    const r = EXE.info;
    exeLog('Loaded ' + name + ' (' + fmtBytes(ab.byteLength) + ') — ' + (r.error ? 'not a PE file' : r.dosOnly ? 'DOS MZ only' : (r.pe64 ? 'PE32+' : 'PE32') + ', ' + r.sections.length + ' sections, ' + r.imports.length + ' import DLLs'), r.error ? '#f87171' : '#67e8f9');
  };
  window.initExeLoader = function () {
    const sel = $('exe-select'); if (!sel) return;
    if (!$('exe-file')) sel.insertAdjacentHTML('afterend', '<label class="xo px-2 py-1 font-bold rounded cursor-pointer">📂 Open file…<input type="file" id="exe-file" class="hidden" accept=".exe,.dll,.sys,.ocx,.efi,.scr,.cpl,.com" /></label>');
    $('exe-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { exeLoad(await f.slice(0, Math.min(f.size, 64 * 1048576)).arrayBuffer(), f.name); say('Parsed ' + f.name); } catch (er) { exeLog('Could not read file: ' + er.message, '#f87171'); } };
    const grid = $('pe-magic') && $('pe-magic').closest('.grid');
    if (grid) grid.id = 'exe-grid';
    const c = $('exe-console'); if (c) c.textContent = '';
    exeLog('PE Inspector ready. Open any .exe/.dll to read its real headers, or pick a built-in sample (synthesized in memory).');
    exeLog('Note: native code is never executed in the browser — "Run" shows how the loader would map the image.', '#94a3b8');
    Array.from(document.querySelectorAll('#wc button')).forEach(b => { if (b.textContent.trim() === 'Hex Dump') b.onclick = exeHexDump; });
    exeLoadSample(sel.value || 'calc');
  };
  window.exeLoadSample = function (v) { exeLoad(buildSamplePE(v), (v || 'calc') + '.exe [sample]'); };
  window.exeHexDump = function () {
    if (!EXE.buf) return;
    const u8 = new Uint8Array(EXE.buf, 0, Math.min(256, EXE.buf.byteLength));
    for (let i = 0; i < u8.length; i += 16) {
      const row = Array.from(u8.slice(i, i + 16));
      exeLog(i.toString(16).padStart(8, '0') + '  ' + row.map(b => b.toString(16).padStart(2, '0')).join(' ').padEnd(48) + ' ' + row.map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join(''), '#cbd5e1');
    }
  };
  window.exeRun = function () {
    const r = EXE.info; if (!r) return;
    if (r.error || r.dosOnly) { exeLog('Cannot map: ' + (r.error || '16-bit DOS image'), '#f87171'); return; }
    exeLog('▶ Mapping ' + EXE.name + ' at ImageBase ' + hex(r.imageBase) + ' (simulation — no code runs)', '#4ade80');
    r.sections.forEach(s => exeLog('  map ' + s.name.padEnd(8) + ' → ' + hex(r.imageBase + s.va) + '  ' + fmtBytes(s.vsize) + ' [' + s.flags + ']'));
    r.imports.forEach(i => exeLog('  resolve ' + i.dll + ': ' + i.fns.length + ' symbol(s)'));
    if (r.entryBytes) exeLog('  entry ' + hex(r.imageBase + r.entry) + ': ' + r.entryBytes, '#c4b5fd');
    exeLog(r.dotnet ? 'Managed (CLR bytecode) image — would need a managed runtime; stopping.' : 'Image mapped. Execution stops here: this browser can only inspect native x86/x64 code, not run it.', '#facc15');
    xp(5, 'Inspected a PE image');
  };

  /* -------------------------------------------------------------------
     INSTALLER: ISO 9660 reader + .html app bundle builder
  ------------------------------------------------------------------- */
  const INST = { iso: null, isoName: '', files: [], pkg: null, pkgName: '', vol: null };
  const instLog = (t, c) => { const e = $('inst-console'); if (!e) return; const d = document.createElement('div'); if (c) d.style.color = c; d.textContent = t; e.appendChild(d); e.scrollTop = e.scrollHeight; };
  window.instSwitchTab = function (t) {
    ['app', 'iso'].forEach(k => {
      const p = $('inst-panel-' + k), b = $('inst-tab-' + k);
      if (p) p.classList.toggle('hidden', k !== t);
      if (b) { b.style.borderBottom = k === t ? '2px solid #7e22ce' : '2px solid transparent'; b.style.background = k === t ? '#faf5ff' : ''; }
    });
  };
  const PRESET_ISO = {
    septerra: { vol: 'NEXUS_DEMO_DISC1', files: [['AUTORUN.INF', '[autorun]\r\nopen=SETUP.HTM\r\nlabel=Nexus Demo Disc\r\n'], ['README.TXT', 'Nexus demo disc image, generated in your browser.\r\n'], ['SETUP.HTM', '<h1>Nexus Setup</h1>']] },
    office: { vol: 'NEXUS_OFFICE_SUITE', files: [['AUTORUN.INF', '[autorun]\r\nopen=SETUP.HTM\r\n'], ['SETUP.HTM', '<h1>Nexus Office Setup</h1>'], ['EULA.TXT', 'Sample license text.\r\n']] },
    tools: { vol: 'NEXUS_SP4_DEVTOOLS', files: [['README.TXT', 'Nexus SP4 developer tools sample image.\r\n'], ['TOOLS.LST', 'shell\r\nstudio\r\nsqlstudio\r\n']] }
  };
  // Builds a minimal ISO 9660 image (PVD at sector 16, root dir, files) as a Blob.
  const buildISO = (p) => {
    const SEC = 2048, nFiles = p.files.length, rootLba = 18, firstFile = 19;
    const total = firstFile + nFiles + 1, u8 = new Uint8Array(total * SEC), dv = new DataView(u8.buffer);
    const str = (o, s, len) => { for (let i = 0; i < len; i++) u8[o + i] = i < s.length ? s.charCodeAt(i) : 32; };
    const both32 = (o, v) => { dv.setUint32(o, v, true); dv.setUint32(o + 4, v, false); };
    const both16 = (o, v) => { dv.setUint16(o, v, true); dv.setUint16(o + 2, v, false); };
    const rec = (o, lba, size, flags, name) => {
      const nl = name.length, len = 33 + nl + (nl % 2 ? 0 : 1);
      u8[o] = len; both32(o + 2, lba); both32(o + 10, size);
      const d = new Date(); u8[o + 18] = d.getFullYear() - 1900; u8[o + 19] = d.getMonth() + 1; u8[o + 20] = d.getDate();
      u8[o + 25] = flags; both16(o + 28, 1); u8[o + 32] = nl;
      for (let i = 0; i < nl; i++) u8[o + 33 + i] = name.charCodeAt(i);
      return len;
    };
    const pvd = 16 * SEC; u8[pvd] = 1; str(pvd + 1, 'CD001', 5); u8[pvd + 6] = 1;
    str(pvd + 8, 'NEXUS', 32); str(pvd + 40, p.vol, 32); both32(pvd + 80, total); both16(pvd + 120, 1); both16(pvd + 124, 1); both16(pvd + 128, SEC);
    rec(pvd + 156, rootLba, SEC, 2, '\0'); str(pvd + 318, 'NEXUS LOGISTICS', 128); str(pvd + 574, 'NEXUS INSTALLER (BROWSER)', 128);
    str(pvd + 813, new Date().toISOString().replace(/\D/g, '').slice(0, 16), 16);
    const term = 17 * SEC; u8[term] = 255; str(term + 1, 'CD001', 5); u8[term + 6] = 1;
    let o = rootLba * SEC; o += rec(o, rootLba, SEC, 2, '\0'); o += rec(o, rootLba, SEC, 2, '\x01');
    p.files.forEach(([n, body], i) => {
      o += rec(o, firstFile + i, body.length, 0, n + ';1');
      for (let k = 0; k < body.length && k < SEC; k++) u8[(firstFile + i) * SEC + k] = body.charCodeAt(k) & 255;
    });
    return new Blob([u8], { type: 'application/x-iso9660-image' });
  };
  const readIso = async (blob, name) => {
    const SEC = 2048, txt = (u, a, b) => String.fromCharCode.apply(null, u.subarray(a, b)).replace(/[\0 ]+$/, '');
    INST.iso = blob; INST.isoName = name; INST.files = [];
    if (blob.size < 17 * SEC) throw new Error('File too small for ISO 9660 (' + fmtBytes(blob.size) + ').');
    const info = { joliet: false, boot: false, udf: false };
    let pvd = null;
    for (let s = 16; s < 32 && (s + 1) * SEC <= blob.size; s++) {
      const u = new Uint8Array(await blob.slice(s * SEC, (s + 1) * SEC).arrayBuffer());
      const id = txt(u, 1, 6);
      if (id === 'CD001') {
        if (u[0] === 1 && !pvd) pvd = u;
        else if (u[0] === 0 && txt(u, 7, 30).indexOf('EL TORITO') === 0) info.boot = true;
        else if (u[0] === 2 && u[88] === 0x25 && u[89] === 0x2F) info.joliet = true;
        else if (u[0] === 255) break;
      } else if (/^(BEA01|NSR02|NSR03)$/.test(id)) info.udf = true;
      else if (s > 16 && !info.udf) break;
    }
    if (!pvd) throw new Error(info.udf ? 'UDF-only disc (no ISO 9660 descriptor) — volume label not readable here.' : 'No ISO 9660 volume descriptor at sector 16 — not an ISO 9660 image.');
    const dv = new DataView(pvd.buffer);
    info.vol = txt(pvd, 40, 72) || '(blank)'; info.sys = txt(pvd, 8, 40); info.pub = txt(pvd, 318, 446); info.app = txt(pvd, 574, 702);
    info.blocks = dv.getUint32(80, true); info.bs = dv.getUint16(128, true) || SEC; info.created = txt(pvd, 813, 829);
    const rootLba = dv.getUint32(156 + 2, true), rootLen = Math.min(dv.getUint32(156 + 10, true), 64 * 1024);
    try {
      const u = new Uint8Array(await blob.slice(rootLba * info.bs, rootLba * info.bs + rootLen).arrayBuffer());
      const d2 = new DataView(u.buffer);
      for (let o = 0; o < u.length && INST.files.length < 300;) {
        const len = u[o]; if (!len) { o = (Math.floor(o / SEC) + 1) * SEC; continue; }
        const nl = u[o + 32], raw = txt(u, o + 33, o + 33 + nl);
        if (!(nl === 1 && (u[o + 33] === 0 || u[o + 33] === 1))) INST.files.push({ name: raw.replace(/;1$/, ''), lba: d2.getUint32(o + 2, true), size: d2.getUint32(o + 10, true), dir: !!(u[o + 25] & 2) });
        o += len;
      }
    } catch (_) {}
    INST.vol = info;
    return info;
  };
  const instRender = () => {
    const i = INST.vol; if (!i) return;
    const v = $('iso-vol-id'); if (v) v.textContent = i.vol;
    const box = v && v.parentElement && v.parentElement.parentElement;
    if (box) box.innerHTML = `<div class="font-bold font-sans text-purple-900 border-b pb-0.5">ISO 9660 Volume Descriptor</div>
      <div>Image: <b>${esc(INST.isoName)}</b> (${fmtBytes(INST.iso.size)})</div>
      <div>Volume ID: <span id="iso-vol-id" class="text-blue-700 font-bold">${esc(i.vol)}</span></div>
      <div>Sectors: <span id="iso-sectors">${i.blocks.toLocaleString()} × ${i.bs} B = ${fmtBytes(i.blocks * i.bs)}</span></div>
      <div>File system: ISO 9660${i.joliet ? ' + Joliet' : ''}${i.udf ? ' + UDF bridge' : ''}${i.boot ? ' · bootable (El Torito)' : ''}</div>
      <div>Publisher: ${esc(i.pub || '—')}</div><div>Created: ${esc(i.created ? i.created.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d).*/, '$1-$2-$3 $4:$5') : '—')}</div>`;
    const fl = $('iso-file-list');
    if (fl) {
      fl.innerHTML = INST.files.length ? INST.files.map((f, n) => `<div class="cursor-pointer hover:text-purple-800 hover:underline" data-iso="${n}" title="${f.dir ? 'Folder' : 'Click to extract this file'}">${f.dir ? '📁' : '📄'} D:\\${esc(f.name)} <span class="text-slate-400">${f.dir ? '' : fmtBytes(f.size)}</span></div>`).join('') : '<i>Root directory empty or unreadable.</i>';
      fl.querySelectorAll('[data-iso]').forEach(el => { el.onclick = () => instExtract(+el.dataset.iso); });
    }
  };
  const instExtract = (n) => {
    const f = INST.files[n], bs = (INST.vol && INST.vol.bs) || 2048; if (!f || f.dir) return;
    download(f.name, INST.iso.slice(f.lba * bs, f.lba * bs + f.size));
    instLog('Extracted D:\\' + f.name + ' (' + fmtBytes(f.size) + ')', '#86efac');
  };
  window.instMountISO = async function (v) {
    try {
      let blob, name;
      if (v instanceof Blob) { blob = v; name = v.name || 'image.iso'; }
      else { const p = PRESET_ISO[v] || PRESET_ISO.septerra; blob = buildISO(p); name = p.vol + '.ISO [sample, built in memory]'; }
      instLog('Reading ' + name + '…');
      const i = await readIso(blob, name); instRender();
      instLog('Mounted "' + i.vol + '" — ' + INST.files.length + ' root entries. Click a file to extract it.', '#86efac');
      say('Mounted ' + i.vol);
    } catch (e) { instLog('⚠ ' + e.message, '#fca5a5'); beep([220], 0.15, 'square', 0.04); }
  };
  window.instInstallISO = function () {
    if (!INST.vol) { instLog('Mount an ISO first.', '#fca5a5'); return; }
    const entry = { vol: INST.vol.vol, image: INST.isoName, bytes: INST.iso.size, files: INST.files.filter(f => !f.dir).map(f => f.name), installed: new Date().toISOString() };
    let list = []; try { list = JSON.parse(localStorage.getItem('nx_installed') || '[]'); } catch (_) {}
    list = list.filter(x => x.vol !== entry.vol).concat([entry]);
    try { localStorage.setItem('nx_installed', JSON.stringify(list)); } catch (_) {}
    try { VFS.touch('C:', 'PROGRAM FILES/' + entry.vol + '/MANIFEST.TXT', entry.files.join('\r\n')); } catch (_) {}
    instLog('Registered ' + entry.vol + ' in Nexus Programs (' + entry.files.length + ' files catalogued; ' + list.length + ' program(s) total).', '#86efac');
    instLog('Disc contents stay on your disk — click any file in the list to extract it.', '#c4b5fd');
    xp(10, 'Installed from ISO');
  };
  const sha256 = async blob => { try { const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()); return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join(''); } catch (_) { return 'unavailable (needs https)'; } };
  window.instBuildApp = async function () {
    const g = id => ($(id) ? $(id).value : '').trim(), ck = id => !!($(id) && $(id).checked);
    const name = (g('inst-app-name') || 'NexusApp').replace(/[^\w.-]+/g, '_'), pub = g('inst-app-pub') || 'Unknown', ver = g('inst-app-ver') || '1.0', exe = g('inst-app-exe') || 'MAIN.EXE';
    const manifest = { name, publisher: pub, version: ver, entry: exe, desktopIcon: ck('inst-opt-desk'), startMenu: ck('inst-opt-start'), fileTypes: ck('inst-opt-assoc') ? ['.dat', '.cfg'] : [], built: new Date().toISOString() };
    const mj = JSON.stringify(manifest, null, 2).replace(/</g, '\\u003c');
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} ${esc(ver)}</title>
<style>body{margin:0;font:13px Tahoma,Verdana,sans-serif;background:#3a6ea5;display:flex;min-height:100vh;align-items:center;justify-content:center}
.w{width:min(520px,94vw);background:#ece9d8;border:2px solid #0a246a;border-radius:8px 8px 0 0;box-shadow:0 10px 30px #0006}.t{background:linear-gradient(#0058ee,#3a93ff);color:#fff;font-weight:bold;padding:6px 10px;border-radius:6px 6px 0 0}
.b{padding:12px}textarea{width:100%;height:180px;box-sizing:border-box;font:12px monospace}button{padding:4px 12px;margin-right:6px}small{color:#555}</style></head>
<body><div class="w"><div class="t">${esc(name)} — v${esc(ver)}</div><div class="b"><p><b>${esc(name)}</b> by ${esc(pub)}<br><small>Entry: ${esc(exe)} · Built with Nexus Installer</small></p>
<textarea id="n" placeholder="Your notes for ${esc(name)} are saved in this browser."></textarea><p><button id="s">Save</button><button id="x">Export .txt</button><button id="i">About</button> <small id="st"></small></p></div></div>
<script>var M=${mj};var K='app_'+M.name;var n=document.getElementById('n'),st=document.getElementById('st');try{n.value=localStorage.getItem(K)||''}catch(e){}
document.getElementById('s').onclick=function(){try{localStorage.setItem(K,n.value);st.textContent='Saved '+new Date().toLocaleTimeString()}catch(e){st.textContent='Storage unavailable'}};
document.getElementById('x').onclick=function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([n.value],{type:'text/plain'}));a.download=M.name+'.txt';a.click()};
document.getElementById('i').onclick=function(){alert(JSON.stringify(M,null,2))};<\/script></body></html>`;
    INST.pkg = new Blob([html], { type: 'text/html' }); INST.pkgName = name + '_' + ver + '.html';
    download(INST.pkgName, INST.pkg);
    instLog('Built ' + INST.pkgName + ' (' + fmtBytes(INST.pkg.size) + ') — a standalone app you can open offline in any browser.', '#86efac');
    instLog('SHA-256: ' + await sha256(INST.pkg), '#c4b5fd');
    say('Package built'); xp(10, 'Built an app bundle');
  };
  window.initInstaller = function () {
    instSwitchTab('app');
    const c = $('inst-console'); if (c) c.textContent = '';
    instLog('Nexus Installer ready. "Make an App" builds a standalone .html app; "Convert .ISO" reads real ISO 9660 images.');
    const sel = $('inst-iso-select');
    if (sel && !$('inst-iso-file')) {
      Array.from(sel.options).forEach(o => { o.textContent = (PRESET_ISO[o.value] || {}).vol + ' (sample image)'; });
      sel.insertAdjacentHTML('afterend', '<label class="xo p-1 text-xs font-bold cursor-pointer ml-1">📂 Open .iso…<input type="file" id="inst-iso-file" class="hidden" accept=".iso,.img,.bin" /></label>');
      $('inst-iso-file').onchange = e => { const f = e.target.files[0]; if (f) instMountISO(f); };
    }
    Array.from(document.querySelectorAll('#wc button')).forEach(b => {
      const t = b.textContent.trim();
      if (t === 'Verify Integrity') b.onclick = async () => { if (!INST.pkg) return instLog('Build a package first.', '#fca5a5'); instLog('Verify ' + INST.pkgName + ': SHA-256 ' + await sha256(INST.pkg), '#86efac'); };
      if (t.indexOf('Export Self-Extracting') === 0) { b.textContent = 'Export File Listing'; b.onclick = () => { if (!INST.vol) return instLog('Mount an ISO first.', '#fca5a5'); download(INST.vol.vol + '_listing.txt', INST.files.map(f => (f.dir ? '<DIR> ' : String(f.size).padStart(10) + ' ') + f.name).join('\r\n')); }; }
    });
    instMountISO(sel ? sel.value : 'septerra');
  };

  /* -------------------------------------------------------------------
     NEXUS BOX (canvas VM boot animation + tiny terminal)
  ------------------------------------------------------------------- */
  const VB = { state: 'off', t0: 0, lines: [], input: '', raf: 0, last: 0, frames: 0, fpsT: 0, os: 'xp', ram: 1024, paused: false };
  const BOOT = {
    xp: { name: 'Nexus XP', post: ['Loading Nexus XP kernel…', 'Starting Nexus XP…'], login: 'C:\\>', color: '#3b82f6' },
    debian: { name: 'Nexus Linux 12', post: ['GRUB loading.', 'Linux 6.1.0-nexus (x86_64)', '[ OK ] Mounted /', '[ OK ] Started Journal Service', '[ OK ] Reached target Multi-User System'], login: 'guest@nexusbox:~$', color: '#d946ef' },
    android: { name: 'Nexus Mobile 14', post: ['init: starting zygote', 'SurfaceFlinger: boot animation', 'ActivityManager: system ready'], login: 'nexusbox:/ $', color: '#22c55e' }
  };
  const vbStatus = (t, c) => { const s = $('vbox-status'); if (s) { s.textContent = 'VM: ' + t; s.style.background = c; } };
  const vbCmd = (c) => {
    const o = BOOT[VB.os], a = c.trim().toLowerCase();
    if (!a) return [];
    if (a === 'help') return ['help, uname, mem, date, cls, echo <t>, reboot'];
    if (a === 'uname' || a === 'ver') return [o.name + ' (Nexus Box virtual machine, canvas framebuffer)'];
    if (a === 'mem' || a === 'free') return ['Guest RAM: ' + VB.ram + ' MB (configured)', 'Host cores: ' + (navigator.hardwareConcurrency || '?') + ', device memory: ' + (navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'not reported')];
    if (a === 'date') return [new Date().toString().slice(0, 33)];
    if (a === 'cls' || a === 'clear') { VB.lines = []; return []; }
    if (a.indexOf('echo ') === 0) return [c.trim().slice(5)];
    if (a === 'reboot') { setTimeout(() => vboxAction('reset'), 50); return ['Rebooting…']; }
    return [a.split(' ')[0] + ': command not found'];
  };
  const vbDraw = (now) => {
    const cv = $('vbox-canvas'); if (!cv) { VB.raf = 0; return; }
    VB.raf = requestAnimationFrame(vbDraw);
    const cap = (window.POWER_ECO && POWER_ECO.isEco) ? 30 : 60;
    if (now - VB.last < 1000 / cap - 1) return;
    VB.last = now; VB.frames++;
    if (now - VB.fpsT > 1000) { const f = $('vbox-fps'); if (f) f.textContent = VB.frames + ' FPS' + (cap === 30 ? ' (eco)' : ''); VB.frames = 0; VB.fpsT = now; }
    if (VB.paused) return;
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, t = now - VB.t0, o = BOOT[VB.os];
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.font = '11px monospace'; x.textBaseline = 'top';
    if (VB.state === 'off') { x.fillStyle = '#64748b'; x.fillText('Powered off. Press ▶ Start.', 12, H / 2 - 6); return; }
    if (t < 2200) { // POST
      x.fillStyle = '#cbd5e1';
      x.fillText('Nexus Box BIOS v1.0  —  Virtual CPU x' + (navigator.hardwareConcurrency || 1), 8, 8);
      x.fillText('Memory test: ' + Math.min(VB.ram * 1024, Math.floor(t / 1600 * VB.ram * 1024)) + ' KB OK', 8, 24);
      if (t > 1000) x.fillText('Detecting drives… NEXUS-HDD0 (virtual)', 8, 40);
      if (t > 1600) x.fillText('Booting ' + o.name + '…', 8, 56);
      return;
    }
    if (t < 5200) { // splash
      const p = (t - 2200) / 3000;
      x.fillStyle = '#fff'; x.font = 'bold 20px Tahoma, sans-serif'; x.fillText(o.name, W / 2 - x.measureText(o.name).width / 2, H / 2 - 40);
      x.strokeStyle = '#64748b'; x.strokeRect(W / 2 - 80, H / 2, 160, 12);
      x.fillStyle = o.color; for (let i = 0; i < 3; i++) x.fillRect(W / 2 - 78 + (((p * 400) + i * 14) % 156), H / 2 + 2, 10, 8);
      x.font = '10px monospace'; x.fillStyle = '#94a3b8'; x.fillText(o.post[Math.min(o.post.length - 1, Math.floor(p * o.post.length))], 10, H - 18);
      return;
    }
    if (VB.state === 'boot') { VB.state = 'on'; VB.lines = [o.name + ' ready. Click here and type "help".', '']; vbStatus('RUNNING', '#059669'); }
    x.fillStyle = '#e2e8f0';
    const view = VB.lines.slice(-(Math.floor(H / 14) - 1));
    view.forEach((l, i) => x.fillText(l, 8, 6 + i * 14));
    x.fillStyle = o.color; x.fillText(o.login + ' ' + VB.input + (Math.floor(now / 500) % 2 ? '_' : ''), 8, 6 + view.length * 14);
  };
  window.initVBoxCanvas = function () {
    const cv = $('vbox-canvas'); if (!cv) return;
    cv.tabIndex = 0; cv.setAttribute('aria-label', 'Nexus Box virtual screen. Click and type commands.');
    cv.onkeydown = e => {
      if (VB.state !== 'on' || VB.paused) return;
      if (e.key === 'Enter') { VB.lines.push(BOOT[VB.os].login + ' ' + VB.input); vbCmd(VB.input).forEach(l => VB.lines.push(l)); VB.input = ''; }
      else if (e.key === 'Backspace') VB.input = VB.input.slice(0, -1);
      else if (e.key.length === 1 && VB.input.length < 50) VB.input += e.key;
      else return;
      e.preventDefault();
    };
    cv.onclick = () => cv.focus();
    VB.state = 'off'; VB.paused = false; vbStatus('POWERED OFF', '#475569');
    // replace branded labels in this window
    const hdr = $('vbox-status') && $('vbox-status').previousElementSibling; if (hdr) hdr.innerHTML = '<b>Nexus Box — Virtual Machine Console</b>';
    const os = $('vbox-os'); if (os) Array.from(os.options).forEach(op => { op.textContent = BOOT[op.value] ? BOOT[op.value].name + ' (guest)' : op.textContent; });
    if (!VB.raf) VB.raf = requestAnimationFrame(vbDraw);
    const prev = cl; cl = () => { if (VB.raf) cancelAnimationFrame(VB.raf); VB.raf = 0; if (prev) try { prev(); } catch (_) {} };
  };
  window.vboxAction = function (a) {
    if (!VB.raf && $('vbox-canvas')) initVBoxCanvas();
    if (a === 'start') {
      if (VB.state === 'on' || VB.state === 'boot') { if (VB.paused) { VB.paused = false; vbStatus('RUNNING', '#059669'); } return; }
      VB.os = ($('vbox-os') || {}).value || 'xp'; VB.ram = parseInt(($('vbox-ram') || {}).value || '1024', 10);
      VB.state = 'boot'; VB.paused = false; VB.t0 = performance.now(); VB.input = ''; vbStatus('BOOTING', '#d97706');
      beep([392, 523], 0.1, 'square', 0.03); say('Starting ' + BOOT[VB.os].name);
    } else if (a === 'pause') {
      if (VB.state === 'off') return;
      VB.paused = !VB.paused;
      if (VB.paused) {
        vbStatus('PAUSED', '#6366f1');
        const cv = $('vbox-canvas'); if (cv) { const x = cv.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.font = 'bold 16px Tahoma, sans-serif'; x.fillText('⏸ PAUSED', cv.width / 2 - 40, cv.height / 2 - 8); }
      } else vbStatus(VB.state === 'on' ? 'RUNNING' : 'BOOTING', '#059669');
      say(VB.paused ? 'Paused' : 'Resumed');
    } else if (a === 'reset') {
      VB.state = 'off'; VB.paused = false; VB.lines = []; vbStatus('POWERED OFF', '#475569');
      say('Machine reset'); setTimeout(() => vboxAction('start'), 400);
    }
  };

  /* -------------------------------------------------------------------
     CONTROL PANEL: modern rounded theme
  ------------------------------------------------------------------- */
  const modernCss = () => {
    if ($('nx-modern-css')) return;
    const s = document.createElement('style'); s.id = 'nx-modern-css';
    s.textContent = 'body.nx-modern #xw,body.nx-modern .xw{border-radius:12px!important;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)!important}' +
      'body.nx-modern .xo,body.nx-modern .xi,body.nx-modern button,body.nx-modern input,body.nx-modern select,body.nx-modern textarea{border-radius:6px!important}' +
      'body.nx-modern #xm{border-radius:12px!important;overflow:hidden;backdrop-filter:blur(14px)}' +
      'body.nx-modern .rounded{border-radius:8px!important}';
    document.head.appendChild(s);
  };
  window.toggleWin11 = function (force) {
    modernCss();
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('nx-modern');
    document.body.classList.toggle('nx-modern', on);
    document.body.classList.toggle('win11-mode', on);
    try { localStorage.setItem('nx_modern', on ? '1' : '0'); } catch (_) {}
    if (typeof force !== 'boolean') { say(on ? 'Modern rounded theme on' : 'Classic theme restored'); beep(on ? [523, 784] : [784, 523], 0.08, 'sine', 0.04); }
  };
  try { if (localStorage.getItem('nx_modern') === '1') { if (document.body) toggleWin11(true); else window.addEventListener('DOMContentLoaded', () => toggleWin11(true)); } } catch (_) {}

  /* -------------------------------------------------------------------
     CRYPTO_GUARD — real client-side page audit
  ------------------------------------------------------------------- */
  window.CRYPTO_GUARD = {
    pwrData: [0], last: null, raf: 0, frames: [],
    init() {
      try { this.scanNow(true); } catch (e) { console.warn(e); }
      const cv = $('cg-canvas'); if (!cv) return;
      const p = $('cg-pwr'); if (p) p.textContent = 'No sensor';
      ['cg-volt', 'cg-curr'].forEach(id => { const e = $(id); if (e) e.textContent = 'n/a'; });
      const r = $('cg-scope-rate'); if (r) r.textContent = 'Main-thread frame time (ms) — real';
      const self = this; let prevT = 0, lastDraw = 0;
      const loop = now => {
        if (!$('cg-canvas')) { self.raf = 0; return; }
        self.raf = requestAnimationFrame(loop);
        if (prevT) { self.frames.push(now - prevT); if (self.frames.length > 300) self.frames.shift(); }
        prevT = now;
        const cap = (window.POWER_ECO && POWER_ECO.isEco) ? 33 : 16;
        if (now - lastDraw < cap) return; lastDraw = now;
        const x = cv.getContext('2d'), W = cv.width, H = cv.height;
        x.fillStyle = '#020617'; x.fillRect(0, 0, W, H);
        x.strokeStyle = '#1e293b'; [16.7, 33.3, 50].forEach(v => { const y = H - v / 60 * H; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); });
        x.strokeStyle = '#facc15'; x.beginPath();
        self.frames.forEach((v, i) => { const X = i / 300 * W, Y = H - Math.min(v, 60) / 60 * H; i ? x.lineTo(X, Y) : x.moveTo(X, Y); });
        x.stroke();
        const avg = self.frames.reduce((a, b) => a + b, 0) / (self.frames.length || 1);
        x.fillStyle = '#94a3b8'; x.font = '10px monospace'; x.fillText('avg ' + avg.toFixed(1) + ' ms (' + (1000 / avg).toFixed(0) + ' fps)  — spikes = heavy scripts', 6, 12);
      };
      if (!this.raf) this.raf = requestAnimationFrame(loop);
      const prev = cl; cl = () => { if (self.raf) cancelAnimationFrame(self.raf); self.raf = 0; if (prev) try { prev(); } catch (_) {} };
    },
    scanNow(quiet) {
      const host = location.hostname, hosts = new Set(), scripts = new Set(), insecure = [];
      const base = h => h.split('.').slice(-2).join('.');
      const same = h => !h || base(h) === base(host);
      Array.from(document.scripts).forEach(s => { if (!s.src) return; try { const u = new URL(s.src, location.href); if (!same(u.hostname)) scripts.add(u.hostname); if (u.protocol === 'http:') insecure.push(u.href); } catch (_) {} });
      try { performance.getEntriesByType('resource').forEach(e => { try { const u = new URL(e.name); if (!same(u.hostname)) hosts.add(u.hostname); if (u.protocol === 'http:' && location.protocol === 'https:') insecure.push(u.href); } catch (_) {} }); } catch (_) {}
      const cookies = document.cookie ? document.cookie.split(';').filter(Boolean).length : 0;
      let ls = [], ss = 0; try { ls = Object.keys(localStorage); ss = sessionStorage.length; } catch (_) {}
      const minerRx = /coinhive|coin-hive|cryptoloot|webmine|jsecoin|minero|crypto-?night|coinimp|monerominer/i;
      const miners = Array.from(scripts).concat(Array.from(hosts)).filter(h => minerRx.test(h));
      ['CoinHive', 'CryptoLoot', 'CoinImp', 'Client'].forEach(g => { try { if (g !== 'Client' && window[g]) miners.push('global ' + g); else if (g === 'Client' && window.Client && window.Client.Anonymous) miners.push('global Client.Anonymous'); } catch (_) {} });
      const https = location.protocol === 'https:';
      const flags = (https ? 0 : 1) + insecure.length + miners.length;
      this.last = { time: new Date().toISOString(), page: location.href, https, secureContext: !!window.isSecureContext, cookiesVisible: cookies, localStorageKeys: ls, sessionStorageKeys: ss, thirdPartyScriptHosts: Array.from(scripts).sort(), thirdPartyNetworkHosts: Array.from(hosts).sort(), insecureResources: insecure, minerIndicators: miners, flags };
      const sec = $('sb-sec-status'); if (sec) { sec.textContent = flags ? 'WARN (' + flags + ')' : 'SECURE'; sec.style.background = flags ? '#b45309' : '#059669'; }
      const st = $('sb-stratum-status'); if (st) st.textContent = miners.length ? miners.length + ' Miner flag(s)' : '0 Threats · ' + scripts.size + ' 3P script host(s)';
      const log = $('cg-stratum-log');
      if (log) {
        const L = (t, c) => `<div class="${c}">${esc(t)}</div>`;
        log.innerHTML = L('[AUDIT] ' + new Date().toLocaleTimeString(), 'text-slate-400') +
          L((https ? '[PASS] HTTPS' : '[WARN] Page not served over HTTPS') + (window.isSecureContext ? ' · secure context' : ''), https ? 'text-emerald-400' : 'text-amber-400') +
          L('[INFO] Cookies readable by scripts: ' + cookies + ' (HttpOnly cookies are hidden from pages)', 'text-slate-300') +
          L('[INFO] localStorage keys: ' + ls.length + (ss ? ' · sessionStorage: ' + ss : ''), 'text-slate-300') +
          L('[INFO] Third-party script hosts (' + scripts.size + '): ' + (Array.from(scripts).join(', ') || 'none'), 'text-cyan-300') +
          L('[INFO] Other third-party hosts contacted: ' + hosts.size, 'text-cyan-300') +
          (insecure.length ? L('[WARN] Insecure (http) resources: ' + insecure.length, 'text-amber-400') : L('[PASS] No mixed content', 'text-emerald-400')) +
          (miners.length ? L('[ALERT] Miner indicators: ' + miners.join(', '), 'text-rose-400') : L('[PASS] No known browser-miner scripts or globals', 'text-emerald-400'));
      }
      if (!quiet) { say(flags ? 'Audit finished with ' + flags + ' warnings' : 'Audit finished. No issues found.'); xp(5, 'Ran security audit'); }
      return this.last;
    },
    simulateThreat() {
      const log = $('cg-stratum-log');
      if (log) log.insertAdjacentHTML('afterbegin', '<div class="text-rose-400 font-bold">[SIMULATION] Test alert: pretend mining.subscribe to pool:3333 — no network traffic was sent.</div>');
      const sec = $('sb-sec-status'); if (sec) { sec.textContent = 'ALERT (TEST)'; sec.style.background = '#be123c'; }
      const st = $('sb-stratum-status'); if (st) st.textContent = '1 Simulated';
      beep([880, 440, 880], 0.12, 'square', 0.05); say('Simulated miner alert. This is a test.');
      setTimeout(() => { try { this.scanNow(true); } catch (_) {} }, 8000);
    },
    exportAuditReport() {
      const r = this.last || this.scanNow(true);
      const txt = 'NEXUS SECURITY AUDIT\n' + '='.repeat(40) + '\n' + Object.entries(r).map(([k, v]) => k + ': ' + (Array.isArray(v) ? (v.length ? '\n  - ' + v.join('\n  - ') : 'none') : v)).join('\n') + '\n\nNote: browser pages cannot see HttpOnly cookies, other tabs, or raw network packets; this audit covers what this page can observe.\n';
      download('nexus_security_audit_' + r.time.slice(0, 10) + '.txt', txt);
      say('Audit report exported');
    }
  };

  /* -------------------------------------------------------------------
     POWER_ECO — Battery Status API + eco frame cap
  ------------------------------------------------------------------- */
  window.POWER_ECO = {
    isEco: false, bat: null,
    init() {
      try { this.isEco = localStorage.getItem('nx_eco') === '1'; } catch (_) {}
      this.paint();
      const self = this;
      if (navigator.getBattery) {
        navigator.getBattery().then(b => {
          self.bat = b; self.paint();
          ['levelchange', 'chargingchange', 'dischargingtimechange'].forEach(ev => b.addEventListener(ev, () => self.paint()));
        }).catch(() => self.paint());
      }
    },
    text() {
      const b = this.bat;
      if (!b) return 'Battery: not reported';
      let t = Math.round(b.level * 100) + '% ' + (b.charging ? '(charging)' : '(on battery)');
      if (!b.charging && isFinite(b.dischargingTime) && b.dischargingTime > 0) t += ' ~' + Math.round(b.dischargingTime / 60) + ' min';
      return t;
    },
    paint() {
      const t = this.text() + (this.isEco ? ' · Eco' : '');
      const p = $('sb-ina-pwr'); if (p) p.textContent = t;
      const w = $('w-bat-val'); if (w) w.textContent = this.text();
      const btn = $('w-eco-btn'); if (btn) btn.textContent = 'Eco Mode: ' + (this.isEco ? 'ON' : 'OFF');
      const cap = $('w-fps-cap'); if (cap) cap.textContent = this.isEco ? '30 FPS (Eco)' : '60 FPS (Full Performance)';
      if (document.body) document.body.classList.toggle('nx-eco', this.isEco);
    },
    toggleEco() {
      this.isEco = !this.isEco;
      try { localStorage.setItem('nx_eco', this.isEco ? '1' : '0'); } catch (_) {}
      this.paint();
      say('Eco mode ' + (this.isEco ? 'on. Animations capped at 30 frames per second.' : 'off.'));
    }
  };
})();

    } catch (e) { console.warn("module dev failed", e); }

    /* ===== MODULE: newapps ===== */
    try {
/* =====================================================================
   NEWAPPS MODULE: PET-Navi functions + APPS entries for dock keys that
   had no window (Nexus-branded, small, working). Plain browser JS.
   ===================================================================== */
(function () {
  const g$ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&#38;' }[c]));
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = (f, d, tp) => { try { M_.t(f, d || 0.08, tp || 'square', 0.03); } catch (_) {} };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const dl = (name, data, mime) => {
    try {
      const b = data instanceof Blob ? data : new Blob([data], { type: mime || 'text/plain' });
      const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 3000);
    } catch (_) { alert('Download is not available in this browser.'); }
  };
  const setCl = (fn) => { try { cl = fn; } catch (_) {} };
  const hasApps = typeof APPS !== 'undefined';
  const btn = "xo px-2 py-0.5 rounded text-[11px]";

  /* ---------------------------------------------------------------
     1. PET-NAVI FUNCTIONS (assigned unconditionally: replaces stubs)
     --------------------------------------------------------------- */
  const PET = { q: [], frags: lsGet('nx_pet_frags', 342), quest: lsGet('nx_pet_quest', 0), claimed: lsGet('nx_pet_claimed', '') };
  const petRender = () => {
    const c = g$('chip-queue-count'), d = g$('chip-queue-display'), f = g$('pet-bugfrags');
    if (c) c.textContent = PET.q.length + '/5';
    if (f) f.textContent = PET.frags;
    if (d) d.innerHTML = PET.q.length
      ? PET.q.map((x, i) => `<span class='px-1 rounded bg-blue-100 border border-blue-300 whitespace-nowrap'>${i + 1}.${x.icon} ${esc(x.name)} [${esc(x.code)}]</span>`).join(' ')
      : "<span class='text-slate-400'>Queue Empty. Click chips above to arm.</span>";
  };
  const petSpeak = (mm, hk) => { if (mm && g$('mm-speech')) g$('mm-speech').textContent = '"' + mm + '"'; if (hk && g$('hk-speech')) g$('hk-speech').textContent = '"' + hk + '"'; };
  window.petInitAudio = function () {
    PET.q = [];
    petRender();
    beep([660, 990], 0.08, 'square');
    if (PET.quest) petSpeak('Five-chip combo already logged today. Claim those rewards, Lan!', null);
    say('PET terminal ready. Select up to five battle chips.');
  };
  window.petQueueChip = function (name, code, dmg, icon) {
    if (PET.q.length >= 5) { petSpeak('Custom screen is full! Transmit or clear first.', null); beep([180], 0.12, 'sawtooth'); say('Chip queue full'); return; }
    PET.q.push({ name: String(name), code: String(code), dmg: +dmg || 0, icon: icon || '' });
    petRender();
    beep([520 + PET.q.length * 80], 0.06, 'square');
    say(name + ' queued. ' + PET.q.length + ' of 5.');
  };
  window.petClearChips = function () { PET.q = []; petRender(); beep([300, 200], 0.08, 'triangle'); say('Chip queue cleared'); };
  window.petTransmitChips = function () {
    if (!PET.q.length) { petSpeak('No chips armed yet! Pick some from the folder.', null); say('No chips queued'); return; }
    let atk = 0, heal = 0, shield = 0;
    PET.q.forEach(c => { if (c.code === 'R') heal += c.dmg; else if (c.code === 'K') shield += c.dmg; else atk += c.dmg; });
    const sameCode = PET.q.length >= 3 && PET.q.every(c => c.code === PET.q[0].code);
    if (sameCode) atk = Math.round(atk * 1.5);
    const n = PET.q.length;
    PET.q.forEach((c, i) => setTimeout(() => beep([400 + i * 120, 600 + i * 120], 0.09, 'square'), i * 120));
    const gain = Math.max(1, Math.round((atk + heal + shield) / 25));
    PET.frags += gain; lsSet('nx_pet_frags', PET.frags);
    if (n === 5 && !PET.quest) { PET.quest = 1; lsSet('nx_pet_quest', 1); }
    petSpeak(`Transmission complete! ${atk} damage${sameCode ? ' (program advance x1.5)' : ''}. +${gain} BugFrags.`,
      heal || shield ? `I restored ${heal} HP and raised a ${shield}-point shield. Stay comfy!` : 'Great combo! Remember to blink and stretch.');
    say(`Transmitted ${n} chips for ${atk} damage. Gained ${gain} bug frags.`);
    xp(5 + n * 2, 'Transmitted ' + n + ' battle chips');
    PET.q = []; petRender();
  };
  window.petClaimRewards = function () {
    const today = new Date().toISOString().slice(0, 10);
    if (PET.claimed === today) { petSpeak(null, 'You already claimed today\'s rewards. Come back tomorrow!'); say('Rewards already claimed today'); return; }
    let msg = 'Daily login: +25 BugFrags.'; PET.frags += 25;
    if (PET.quest) { PET.frags += 50; msg += ' Five-chip quest: +50 BugFrags, +120 XP.'; xp(120, 'Transmit 5 Battle Chips in one Turn'); PET.quest = 0; lsSet('nx_pet_quest', 0); }
    else msg += ' Transmit 5 chips in one turn to unlock the +120 XP quest.';
    PET.claimed = today; lsSet('nx_pet_claimed', today); lsSet('nx_pet_frags', PET.frags);
    petRender(); petSpeak(msg, null); beep([784, 988, 1175], 0.12, 'triangle'); say(msg);
  };

  if (!hasApps) return;

  /* ---------------------------------------------------------------
     Shared: text editor (notepad / wordpad)
     --------------------------------------------------------------- */
  const editorApp = (key, rich) => ({
    l: rich ? 'Nexus WordPad' : 'Nexus Notepad', t: rich ? 'Nexus WordPad' : 'Nexus Notepad',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'>
        <button class='${btn}' id='ed-new'>New</button>
        <select id='ed-open' class='border px-1 text-xs' aria-label='Open saved document'></select>
        <input id='ed-name' class='border px-1 w-32' aria-label='File name' value='untitled'/>
        <button class='${btn} font-bold' id='ed-save'>Save</button>
        <button class='${btn}' id='ed-dl'>Download</button>
        <button class='${btn}' id='ed-del'>Delete</button>
        ${rich ? `<span class='border-l pl-1 flex gap-1'><button class='${btn} font-bold' data-c='bold'>B</button><button class='${btn} italic' data-c='italic'>I</button><button class='${btn} underline' data-c='underline'>U</button><button class='${btn}' data-c='insertUnorderedList'>• List</button><select id='ed-sz' class='border text-xs' aria-label='Font size'><option value='2'>Small</option><option value='3' selected>Normal</option><option value='5'>Large</option><option value='6'>Huge</option></select><input type='color' id='ed-col' aria-label='Text color'/></span>` : `<label class='flex items-center gap-1'><input type='checkbox' id='ed-wrap' checked/> Word wrap</label>`}
      </div>
      ${rich ? `<div id='ed-body' contenteditable='true' role='textbox' aria-multiline='true' aria-label='Document' class='h-64 overflow-auto p-2 border bg-white font-serif text-sm'></div>`
             : `<textarea id='ed-body' aria-label='Text' class='h-64 p-2 border bg-white font-mono text-sm w-full' spellcheck='false'></textarea>`}
      <div class='flex justify-between text-[10px] text-slate-600 border-t pt-0.5'><span id='ed-stat'>Ready</span><span>Saved in this browser (localStorage)</span></div>
    </div>`,
    mount() {
      const store = 'nx_docs_' + key, body = g$('ed-body'), nm = g$('ed-name'), op = g$('ed-open');
      const get = () => rich ? body.innerHTML : body.value;
      const set = (v) => { if (rich) body.innerHTML = v; else body.value = v; stat(); };
      const txt = () => rich ? (body.innerText || body.textContent || '') : body.value;
      const stat = () => { const t = txt(); g$('ed-stat').textContent = `${t.length} chars, ${(t.trim().match(/\S+/g) || []).length} words, ${t.split('\n').length} lines`; };
      const list = () => { const d = lsGet(store, {}); op.innerHTML = "<option value=''>Open...</option>" + Object.keys(d).map(k => `<option>${esc(k)}</option>`).join(''); };
      const cur = lsGet(store + '_last', null), docs = lsGet(store, {});
      if (cur && docs[cur] != null) { nm.value = cur; set(docs[cur]); } else set(rich ? '<b>Nexus Logistics</b> memo...' : 'Nexus Logistics notes...\n');
      list();
      body.addEventListener('input', stat);
      g$('ed-new').onclick = () => { nm.value = 'untitled'; set(''); body.focus(); };
      op.onchange = () => { const d = lsGet(store, {}); if (op.value && d[op.value] != null) { nm.value = op.value; set(d[op.value]); lsSet(store + '_last', op.value); say('Opened ' + op.value); } };
      g$('ed-save').onclick = () => { const d = lsGet(store, {}); const n = (nm.value || 'untitled').trim(); d[n] = get(); if (lsSet(store, d)) { lsSet(store + '_last', n); try { VFS.touch('C:', n + (rich ? '.rtf' : '.txt'), txt()); } catch (_) {} list(); g$('ed-stat').textContent = 'Saved ' + n; say('Saved ' + n); xp(5, 'Saved a document'); } else g$('ed-stat').textContent = 'Storage full: could not save'; };
      g$('ed-dl').onclick = () => { const n = (nm.value || 'untitled').trim(); if (rich) dl(n + '.html', '<!doctype html><meta charset="utf-8"><title>' + esc(n) + '</title><body>' + get() + '</body>', 'text/html'); else dl(n + '.txt', get()); };
      g$('ed-del').onclick = () => { const d = lsGet(store, {}); const n = nm.value.trim(); if (d[n] != null && confirm('Delete "' + n + '"?')) { delete d[n]; lsSet(store, d); list(); set(''); nm.value = 'untitled'; } };
      if (rich) {
        document.querySelectorAll('#wc [data-c]').forEach(b => b.onclick = () => { body.focus(); try { document.execCommand(b.dataset.c, false, null); } catch (_) {} });
        g$('ed-sz').onchange = (e) => { body.focus(); try { document.execCommand('fontSize', false, e.target.value); } catch (_) {} };
        g$('ed-col').oninput = (e) => { body.focus(); try { document.execCommand('foreColor', false, e.target.value); } catch (_) {} };
      } else g$('ed-wrap').onchange = (e) => { body.style.whiteSpace = e.target.checked ? 'pre-wrap' : 'pre'; body.wrap = e.target.checked ? 'soft' : 'off'; };
    }
  });
  if (!APPS.notepad) APPS.notepad = editorApp('notepad', false);
  if (!APPS.wordpad) APPS.wordpad = editorApp('wordpad', true);

  /* ---------------------------------------------------------------
     Shared: console window builder
     --------------------------------------------------------------- */
  const consoleHTML = (pfx, prompt, bg) => `<div class='flex flex-col gap-1'>
      <pre id='${pfx}-out' role='log' aria-live='polite' class='h-64 overflow-auto p-2 text-[11px] font-mono whitespace-pre-wrap ${bg}'></pre>
      <div class='flex gap-1 items-center font-mono text-xs'><span id='${pfx}-pr'>${prompt}</span><input id='${pfx}-in' class='flex-1 border px-1 font-mono text-slate-900' aria-label='Command' autocomplete='off'/><button class='${btn}' id='${pfx}-go'>Run</button></div></div>`;
  const wireConsole = (pfx, run) => {
    const out = g$(pfx + '-out'), inp = g$(pfx + '-in'), hist = []; let hi = 0;
    const print = (t) => { out.textContent += t + '\n'; out.scrollTop = out.scrollHeight; };
    const go = async () => { const v = inp.value; inp.value = ''; if (v.trim()) { hist.push(v); hi = hist.length; } print(g$(pfx + "-pr").textContent + v); try { await run(v, print, out); } catch (e) { print('Error: ' + (e && e.message || e)); } };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); else if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); inp.value = hist[hi] || ''; } else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; } });
    g$(pfx + '-go').onclick = go; inp.focus();
    return print;
  };

  /* ---- cmd: Nexus Command (+ optional Python via Pyodide) ---- */
  let PYO = null;
  const loadPy = () => PYO || (PYO = new Promise((res, rej) => {
    if (window.loadPyodide) return window.loadPyodide().then(res, rej);
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js';
    s.onload = () => window.loadPyodide().then(res, rej); s.onerror = () => rej(new Error('Python runtime could not be downloaded (offline?)'));
    document.head.appendChild(s);
  }).catch(e => { PYO = null; throw e; }));
  if (!APPS.cmd) APPS.cmd = {
    l: 'CMD', t: 'Nexus Command',
    h: consoleHTML('cmd', 'C:\\&gt;', 'bg-black text-slate-200'),
    mount() {
      const env = { USER: 'NEXUS', OS: 'Nexus_XP_SP4', PROMPT: 'C:\\>' }; let py = false;
      const pr = wireConsole('cmd', async (raw, print, out) => {
        const v = raw.trim();
        if (py) {
          if (v === 'exit()' || v === 'quit()') { py = false; g$('cmd-pr').textContent = 'C:\\>'; return print('Left Python.'); }
          const P = await loadPy();
          P.runPython('import sys, io\nsys.stdout = io.StringIO()');
          let r; try { r = P.runPython(raw); } catch (e) { return print(String(e.message || e).split('\n').slice(-2).join('\n')); }
          const so = P.runPython('sys.stdout.getvalue()');
          if (so) print(so.replace(/\n$/, '')); if (r !== undefined && r !== null) print(String(r));
          return;
        }
        const [c0, ...rest] = v.split(/\s+/); const c = (c0 || '').toLowerCase(), arg = rest.join(' ');
        if (!c) return;
        if (c === 'help') return print('Commands: help, dir, echo <text>, date, time, ver, cls, type <file>, set [K=V], start <app>, apps, calc <expr>, python, exit');
        if (c === 'cls') { out.textContent = ''; return; }
        if (c === 'echo') return print(arg.replace(/%(\w+)%/g, (_, k) => env[k.toUpperCase()] || ''));
        if (c === 'date') return print('The current date is: ' + new Date().toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' }));
        if (c === 'time') return print('The current time is: ' + new Date().toLocaleTimeString());
        if (c === 'ver') return print('Nexus Command [Version 5.1.2600 SP4]');
        if (c === 'set') { if (arg.includes('=')) { const [k, ...vv] = arg.split('='); env[k.trim().toUpperCase()] = vv.join('='); return; } return print(Object.entries(env).map(([k, x]) => k + '=' + x).join('\n')); }
        if (c === 'dir') {
          let files = []; try { files = Object.entries(VFS.d['C:']).map(([n, o]) => o.type === 'dir' ? `            <DIR>          ${n}` : `${String(o.len || 0).padStart(18)} ${n}`); } catch (_) {}
          ['notepad', 'wordpad'].forEach(k => Object.entries(lsGet('nx_docs_' + k, {})).forEach(([n, x]) => files.push(`${String((x || '').length).padStart(18)} ${n}.${k === 'notepad' ? 'txt' : 'rtf'}`)));
          return print(' Directory of C:\\\n\n' + (files.join('\n') || ' File Not Found') + '\n' + files.length + ' item(s)');
        }
        if (c === 'type') {
          let t = ''; try { t = VFS.read('C:', arg); } catch (_) {}
          if (!t) { const d = lsGet('nx_docs_notepad', {}); t = d[arg.replace(/\.txt$/i, '')] || ''; }
          return print(t || 'The system cannot find the file specified.');
        }
        if (c === 'apps') return print(Object.keys(APPS).join('  '));
        if (c === 'start') { if (APPS[arg]) { openApp(arg); return; } return print('Unknown app "' + arg + '". Type apps for the list.'); }
        if (c === 'calc') { if (!/^[\d\s+\-*/().%^]+$/.test(arg)) return print('calc: numbers and + - * / ( ) % only'); try { return print(String(Function('return (' + arg.replace(/\^/g, '**') + ')')())); } catch (_) { return print('calc: syntax error'); } }
        if (c === 'python' || c === 'py') { print('Loading Python 3 runtime (about 10 MB, first time only)...'); try { await loadPy(); py = true; g$('cmd-pr').textContent = '>>> '; return print('Python ready. Type exit() to return.'); } catch (e) { return print(e.message); } }
        if (c === 'exit') { try { cls(); } catch (_) {} return; }
        print(`'${c0}' is not recognized as an internal or external command. Type help.`);
      });
      pr('Nexus Command [Version 5.1.2600 SP4]\nType help for commands.\n');
    }
  };

  /* ---- excel: open Office on the Sheets tab ---- */
  if (!APPS.excel) APPS.excel = {
    l: 'Sheets', t: 'Nexus Sheets',
    h: "<div class='p-4 text-xs text-slate-700'>Opening Nexus Sheets...</div>",
    mount() {
      if (APPS.office) { setTimeout(() => { try { openApp('office'); const b = g$('of-x'); if (b) b.click(); g$('wt').textContent = 'Nexus Sheets'; } catch (_) {} }, 0); }
      else g$('wc').innerHTML = "<div class='p-4 text-xs'>The office suite module is not loaded in this build.</div>";
    }
  };

  /* ---- SQL console (sqlite / accessdb) ---- */
  const pickDb = async () => {
    const n = window.NX_DB;
    if (n) { if (typeof n.exec === 'function') return { db: n, src: 'NX_DB' }; if (n.db && typeof n.db.exec === 'function') return { db: n.db, src: 'NX_DB' }; if (typeof n.then === 'function') { try { const d = await n; if (d && typeof d.exec === 'function') return { db: d, src: 'NX_DB' }; } catch (_) {} } }
    try { if (typeof Gundams !== 'undefined' && Gundams.sqlDb) return { db: Gundams.sqlDb, src: 'Kernel SQLite' }; } catch (_) {}
    if (typeof initSqlJs === 'function') {
      try { const SQL = await initSqlJs({ locateFile: f => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/' + f }); const d = new SQL.Database(); d.run("CREATE TABLE notes(id INTEGER PRIMARY KEY, txt TEXT); INSERT INTO notes(txt) VALUES ('Hello from Nexus SQLite');"); return { db: d, src: 'new in-memory SQLite' }; } catch (_) {}
    }
    return null;
  };
  const sqlApp = (title) => ({
    l: 'Sql.js', t: title,
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1 items-center'><span id='sq-src' class='text-[10px] font-mono text-slate-600'>Connecting...</span><span class='flex-1'></span><button class='${btn}' id='sq-tbl'>Tables</button><button class='${btn}' id='sq-exp'>Export CSV</button></div>
      <textarea id='sq-in' class='h-20 border p-1 font-mono text-[11px]' aria-label='SQL'>SELECT name, type FROM sqlite_master;</textarea>
      <div class='flex gap-1'><button class='${btn} font-bold bg-emerald-100' id='sq-run'>▶ Run (Ctrl+Enter)</button><span id='sq-msg' class='text-[10px] text-slate-600 self-center'></span></div>
      <div id='sq-res' class='h-52 overflow-auto border bg-white'></div></div>`,
    mount() {
      let D = null, last = null;
      pickDb().then(r => { D = r; g$('sq-src') && (g$('sq-src').textContent = r ? 'Engine: SQLite (' + r.src + ')' : 'SQLite engine unavailable (offline?)'); });
      const run = (q) => {
        if (!D) return g$('sq-msg').textContent = 'No database engine loaded.';
        const t0 = performance.now(); let res;
        try { res = D.db.exec(q); } catch (e) { g$('sq-msg').textContent = 'Error: ' + e.message; return; }
        g$('sq-msg').textContent = `OK in ${(performance.now() - t0).toFixed(1)} ms, ${res.length} result set(s)`;
        last = res[res.length - 1] || null;
        g$('sq-res').innerHTML = res.map(r => `<table class='text-[11px] border-collapse w-full mb-2'><tr>${r.columns.map(c => `<th class='border bg-slate-200 px-1 text-left'>${esc(c)}</th>`).join('')}</tr>${r.values.map(v => `<tr>${v.map(x => `<td class='border px-1'>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`).join('') || "<div class='p-2 text-slate-500'>Statement executed. No rows returned.</div>";
        xp(3, 'Ran a SQL query');
      };
      g$('sq-run').onclick = () => run(g$('sq-in').value);
      g$('sq-in').addEventListener('keydown', e => { if (e.key === 'Enter' && e.ctrlKey) run(g$('sq-in').value); });
      g$('sq-tbl').onclick = () => { g$('sq-in').value = "SELECT name, type FROM sqlite_master ORDER BY name;"; run(g$('sq-in').value); };
      g$('sq-exp').onclick = () => { if (!last) return; const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; dl('query.csv', [last.columns.map(q).join(',')].concat(last.values.map(r => r.map(q).join(','))).join('\n'), 'text/csv'); };
    }
  });
  if (!APPS.sqlite) APPS.sqlite = sqlApp('Nexus SQLite Console');
  if (!APPS.accessdb) APPS.accessdb = (function () {
    const a = sqlApp('Nexus Access');
    const m = a.mount;
    a.l = 'Access';
    a.mount = function () {
      if (!window.NX_DB && APPS.access2016) { setTimeout(() => { try { openApp('access2016'); } catch (_) {} }, 0); return; }
      m.call(this);
    };
    return a;
  })();

  /* ---- dueldex: local Duel-Dex + PokeAPI creature lookup ---- */
  if (!APPS.dueldex) APPS.dueldex = {
    l: 'Duel-Dex', t: 'Nexus Duel-Dex',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1'><input id='dx-q' class='flex-1 border px-1' placeholder='Card or creature name (e.g. jinzo, pikachu, 25)' aria-label='Search'/><button class='${btn} font-bold' id='dx-go'>Search</button><button class='${btn}' id='dx-api'>Creature lookup (PokeAPI)</button></div>
      <div class='grid grid-cols-1 sm:grid-cols-2 gap-2'>
        <div id='dx-list' class='h-56 overflow-auto border bg-white' role='list'></div>
        <div class='flex flex-col gap-1'><canvas id='dx-cv' width='290' height='120' class='border rounded bg-slate-900 w-full' aria-label='Card stats'></canvas><div id='dx-info' class='text-[11px] p-1 border rounded bg-slate-50 min-h-[60px]'>Pick an entry.</div></div>
      </div></div>`,
    mount() {
      const info = g$('dx-info'), cv = g$('dx-cv');
      const showLocal = (e) => { try { DD_GFX.draw(cv, e); } catch (_) {} info.innerHTML = `<b>${esc(e.n)}</b> (#${esc(e.no)})<br>${esc(e.du)} • ${esc(e.mc)}<br>${esc(e.cap)}`; say(e.n + ', attack ' + e.at + ', defense ' + e.df); };
      const listLocal = (q) => {
        let all = []; try { all = FLITE.filter('all', q, 'all'); } catch (_) {}
        g$('dx-list').innerHTML = all.length ? all.map((e, i) => `<button role='listitem' data-i='${i}' class='block w-full text-left px-1 py-0.5 border-b hover:bg-blue-50'>#${esc(e.no)} ${esc(e.n)} <span class='text-slate-500'>ATK ${e.at}</span></button>`).join('') : "<div class='p-2 text-slate-500'>No local cards match. Try Creature lookup.</div>";
        g$('dx-list').querySelectorAll('button').forEach(b => b.onclick = () => showLocal(all[+b.dataset.i]));
      };
      const lookup = async () => {
        const q = g$('dx-q').value.trim().toLowerCase().replace(/\s+/g, '-');
        if (!q) { info.textContent = 'Type a creature name or number first.'; return; }
        info.textContent = 'Looking up ' + q + '...';
        try {
          const r = await fetch('https://pokeapi.co/api/v2/pokemon/' + encodeURIComponent(q));
          if (!r.ok) { info.textContent = 'No creature found named "' + q + '".'; return; }
          const p = await r.json();
          const st = {}; p.stats.forEach(s => st[s.stat.name] = s.base_stat);
          const x = cv.getContext('2d'), w = cv.width;
          x.fillStyle = '#061523'; x.fillRect(0, 0, w, cv.height); x.strokeStyle = '#facc15'; x.strokeRect(3, 3, w - 6, cv.height - 6);
          x.fillStyle = '#facc15'; x.font = 'bold 12px monospace'; x.fillText('#' + p.id + ' ' + p.name.toUpperCase(), 10, 20);
          [['HP', st.hp, '#22c55e'], ['ATK', st.attack, '#ef4444'], ['DEF', st.defense, '#3b82f6'], ['SPD', st.speed, '#f59e0b']].forEach(([l, v, c], i) => {
            const y = 32 + i * 20; x.fillStyle = '#fff'; x.font = '10px monospace'; x.fillText(l, 10, y + 9); x.fillStyle = '#1e293b'; x.fillRect(42, y, 200, 11); x.fillStyle = c; x.fillRect(42, y, Math.min(200, (v || 0) / 255 * 200), 11); x.fillStyle = '#fff'; x.fillText(String(v), 248, y + 9);
          });
          const sp = p.sprites && p.sprites.front_default;
          info.innerHTML = (sp ? `<img src='${esc(sp)}' alt='${esc(p.name)} sprite' width='64' height='64' class='float-right'/>` : '') + `<b>${esc(p.name)}</b> #${p.id}<br>Type: ${p.types.map(t => esc(t.type.name)).join(' / ')}<br>Height ${p.height / 10} m • Weight ${p.weight / 10} kg<br>Abilities: ${p.abilities.map(a => esc(a.ability.name)).join(', ')}<br><span class='text-[9px] text-slate-500'>Data: pokeapi.co</span>`;
          say(p.name + ', type ' + p.types.map(t => t.type.name).join(' and ')); xp(5, 'Looked up a Duel-Dex creature');
        } catch (_) { info.textContent = 'Creature lookup is offline right now. Local cards still work.'; }
      };
      g$('dx-go').onclick = () => listLocal(g$('dx-q').value);
      g$('dx-api').onclick = lookup;
      g$('dx-q').addEventListener('keydown', e => { if (e.key === 'Enter') listLocal(g$('dx-q').value); });
      listLocal('');
    }
  };

  /* ---- planner: to-do list ---- */
  if (!APPS.planner) APPS.planner = {
    l: 'Planner', t: 'Nexus Daily Planner',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1 flex-wrap'><input id='pl-t' class='flex-1 border px-1' placeholder='New task' aria-label='Task'/><input id='pl-d' type='date' class='border px-1' aria-label='Due date'/><button class='${btn} font-bold' id='pl-add'>Add</button><button class='${btn}' id='pl-clip' title='Add clipboard text as a task'>📋 Paste</button></div>
      <div class='flex gap-1 text-[10px]'><button class='${btn}' data-f='all'>All</button><button class='${btn}' data-f='open'>Open</button><button class='${btn}' data-f='done'>Done</button><span class='flex-1'></span><button class='${btn}' id='pl-clr'>Clear done</button><button class='${btn}' id='pl-exp'>Export .txt</button></div>
      <ul id='pl-list' class='h-56 overflow-auto border bg-white' aria-label='Tasks'></ul><div id='pl-stat' class='text-[10px] text-slate-600'></div></div>`,
    mount() {
      let items = lsGet('nx_planner', []), filt = 'all';
      g$('pl-d').value = new Date().toISOString().slice(0, 10);
      const save = () => lsSet('nx_planner', items);
      const render = () => {
        const today = new Date().toISOString().slice(0, 10);
        const vis = items.filter(i => filt === 'all' || (filt === 'done' ? i.done : !i.done)).sort((a, b) => (a.done - b.done) || String(a.due).localeCompare(String(b.due)));
        g$('pl-list').innerHTML = vis.map(i => `<li class='flex items-center gap-1 px-1 py-0.5 border-b'><input type='checkbox' data-id='${i.id}' ${i.done ? 'checked' : ''} aria-label='Done: ${esc(i.t)}'/><span class='flex-1 ${i.done ? 'line-through text-slate-400' : ''}'>${esc(i.t)}</span><span class='text-[10px] ${!i.done && i.due && i.due < today ? 'text-red-600 font-bold' : 'text-slate-500'}'>${esc(i.due || '')}</span><button class='text-red-600 px-1' data-del='${i.id}' aria-label='Delete'>✕</button></li>`).join('') || "<li class='p-2 text-slate-500'>Nothing here yet.</li>";
        g$('pl-list').querySelectorAll('[data-id]').forEach(c => c.onchange = () => { const it = items.find(x => x.id == c.dataset.id); if (it) { it.done = c.checked; if (c.checked) xp(5, 'Completed a task'); } save(); render(); });
        g$('pl-list').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { items = items.filter(x => x.id != b.dataset.del); save(); render(); });
        g$('pl-stat').textContent = `${items.filter(i => !i.done).length} open, ${items.filter(i => i.done).length} done`;
      };
      const add = (t) => { t = (t || '').trim(); if (!t) return; items.push({ id: Date.now() + Math.random(), t: t.slice(0, 300), due: g$('pl-d').value, done: false }); save(); render(); say('Added ' + t); };
      g$('pl-add').onclick = () => { add(g$('pl-t').value); g$('pl-t').value = ''; };
      g$('pl-t').addEventListener('keydown', e => { if (e.key === 'Enter') { add(g$('pl-t').value); g$('pl-t').value = ''; } });
      g$('pl-clip').onclick = async () => { try { add(await navigator.clipboard.readText()); } catch (_) { g$('pl-stat').textContent = 'Clipboard access was blocked by the browser.'; } };
      document.querySelectorAll('#wc [data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; render(); });
      g$('pl-clr').onclick = () => { items = items.filter(i => !i.done); save(); render(); };
      g$('pl-exp').onclick = () => dl('planner.txt', items.map(i => `[${i.done ? 'x' : ' '}] ${i.due || ''} ${i.t}`).join('\n'));
      render();
    }
  };

  /* ---- startup_folder: launcher of every app ---- */
  if (!APPS.startup_folder) APPS.startup_folder = {
    l: 'Start Folder', t: 'Nexus Start Folder',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'><input id='sf-q' class='border px-1' placeholder='Filter programs' aria-label='Filter programs'/><div id='sf-grid' class='grid grid-cols-3 sm:grid-cols-5 gap-1 h-72 overflow-auto'></div></div>`,
    mount() {
      const render = () => {
        const q = g$('sf-q').value.toLowerCase();
        const keys = Object.keys(APPS).filter(k => k !== 'startup_folder' && (k + APPS[k].l + APPS[k].t).toLowerCase().includes(q)).sort((a, b) => String(APPS[a].l).localeCompare(String(APPS[b].l)));
        g$('sf-grid').innerHTML = keys.map(k => `<button class='xo p-1 rounded border flex flex-col items-center text-center hover:bg-blue-100' data-k='${esc(k)}' title='${esc(APPS[k].t)}'><span class='text-lg'>📁</span><span class='font-bold text-[10px] leading-tight'>${esc(APPS[k].l)}</span><span class='text-[9px] text-slate-500 font-mono'>${esc(k)}</span></button>`).join('');
        g$('sf-grid').querySelectorAll('[data-k]').forEach(b => b.onclick = () => openApp(b.dataset.k));
      };
      g$('sf-q').oninput = render; render();
    }
  };

  /* ---- gemsh: Help, Support and Search ---- */
  if (!APPS.gemsh) APPS.gemsh = {
    l: 'Help', t: 'Nexus Help and Support',
    h: consoleHTML('gs', 'help&gt; ', 'bg-slate-900 text-emerald-200'),
    mount() {
      const pr = wireConsole('gs', async (v, print) => {
        const q = v.trim(); if (!q) return;
        let out = null;
        if (typeof GEM_SH !== 'undefined' && GEM_SH.runCmd) { try { out = GEM_SH.runCmd(q); } catch (_) { out = null; } }
        if (out && typeof out.then === 'function') { try { out = await out; } catch (_) { out = null; } }
        if (out) return print(String(out));
        const ql = q.toLowerCase();
        if (ql === 'help' || ql === '?') return print('Type an app name to find it, "open <app>" to launch it, "search <words>" for a web answer, or "apps".');
        if (ql === 'apps') return print(Object.keys(APPS).map(k => k + ' : ' + APPS[k].t).join('\n'));
        if (ql.startsWith('open ')) { const k = ql.slice(5).trim(); if (APPS[k]) { openApp(k); return; } }
        const hits = Object.keys(APPS).filter(k => (k + ' ' + APPS[k].l + ' ' + APPS[k].t).toLowerCase().includes(ql.replace(/^search\s+/, '')));
        if (hits.length) print('Matching programs:\n' + hits.map(k => '  open ' + k + '   (' + APPS[k].t + ')').join('\n'));
        const term = q.replace(/^search\s+/i, '');
        try {
          const r = await fetch('https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&q=' + encodeURIComponent(term));
          const j = await r.json();
          const a = j.AbstractText || j.Answer || (j.RelatedTopics && j.RelatedTopics[0] && j.RelatedTopics[0].Text) || '';
          print(a ? 'Web answer: ' + a + (j.AbstractURL ? '\n' + j.AbstractURL : '') : (hits.length ? '' : 'No instant answer found for "' + term + '".'));
        } catch (_) { if (!hits.length) print('Web search is offline. Try "apps" to browse programs.'); }
      });
      pr('Nexus Help and Support. Type help, apps, open <app>, or any question.\n');
    }
  };

  /* ---- gundam: growth core stats ---- */
  if (!APPS.gundam) APPS.gundam = {
    l: 'Gundams.js', t: 'Gundams.js Growth Kernel',
    h: `<div class='flex flex-col gap-2 text-xs text-slate-900'>
      <div id='gd-card' class='p-2 rounded border border-amber-400 bg-amber-50'></div>
      <div class='flex flex-wrap gap-1'><button class='${btn}' id='gd-coach'>🔊 Hear guide</button><button class='${btn}' id='gd-learn'>Log a learning moment (+10 XP)</button><button class='${btn}' id='gd-bench'>Run worker benchmark</button></div>
      <pre id='gd-out' class='h-28 overflow-auto p-1 bg-slate-900 text-emerald-200 text-[11px] font-mono whitespace-pre-wrap'></pre></div>`,
    mount() {
      const G = A11Y.gundam;
      const render = () => {
        if (!G) { g$('gd-card').textContent = 'Growth core is not loaded.'; return; }
        const into = G.xp % 150, pct = Math.round(into / 150 * 100);
        let wk = 'n/a', sq = 'not loaded'; try { wk = Gundams.workerPool.length + ' workers, ' + Gundams.workerPool.filter(w => w.busy).length + ' busy'; sq = Gundams.sqlDb ? 'ready' : 'not loaded'; } catch (_) {}
        g$('gd-card').innerHTML = `<div class='flex justify-between font-bold text-amber-900'><span>🤖 Rank: ${esc(G.rank)}</span><span>Level ${G.level} • ${G.xp} XP</span></div>
          <div class='mt-1 h-3 bg-amber-200 rounded overflow-hidden' role='progressbar' aria-valuenow='${pct}' aria-valuemin='0' aria-valuemax='100' aria-label='Progress to next level'><div class='h-full bg-amber-600' style='width:${pct}%'></div></div>
          <div class='text-[10px] text-amber-900 mt-1'>${150 - into} XP to level ${G.level + 1} • Worker pool: ${wk} • SQLite: ${sq}</div>`;
      };
      render(); const t = setInterval(render, 2000); setCl(() => clearInterval(t));
      g$('gd-coach').onclick = () => { try { G.coach('You are level ' + G.level + ', rank ' + G.rank + '. Keep exploring at your own pace.'); } catch (_) {} };
      g$('gd-learn').onclick = () => { xp(10, 'Logged a learning moment'); render(); };
      g$('gd-bench').onclick = async () => {
        const o = g$('gd-out');
        try { const r = await Gundams.dispatch('COMPILE_C', { code: 'int main(){ printf("worker ok\\n"); return 0; }' }); o.textContent += `Worker replied in ${r.duration.toFixed(2)} ms: ${r.stdout.trim()}\n`; }
        catch (e) { o.textContent += 'Worker pool unavailable: ' + (e && e.message || e) + '\n'; }
      };
    }
  };

  /* ---- kimba: KimbaCat (Tomcat-compatible) servlet container ---- */
  if (!APPS.kimba) APPS.kimba = {
    l: 'KimbaCat', t: 'KimbaCat 10.1 Catalina :: Tomcat-Compatible Servlet Container',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1'><select id='kc-m' class='border text-xs' aria-label='Method'><option>GET</option><option>POST</option></select><input id='kc-u' class='flex-1 border px-1 font-mono' value='/api/kimbacat/status' aria-label='URL'/><button class='${btn} font-bold' id='kc-go'>Send</button><button class='${btn}' id='kc-log'>Access log</button></div>
      <div id='kc-sv' class='text-[10px] font-mono flex flex-wrap gap-1'></div>
      <pre id='kc-out' class='h-36 overflow-auto p-1 bg-slate-900 text-amber-200 text-[11px] font-mono whitespace-pre-wrap'>Catalina started on port 8080 (in-browser worker pool).</pre>
      <details><summary class='cursor-pointer font-bold'>Deploy a servlet</summary><div class='flex flex-col gap-1 mt-1'><input id='kc-p' class='border px-1 font-mono' value='/api/hello' aria-label='Servlet path'/><textarea id='kc-c' class='h-20 border p-1 font-mono text-[11px]' aria-label='Servlet body (JavaScript: req, resp, session)'>resp.setContentType('text/plain');\nresp.getWriter().println('Hello ' + (req.getParameter('name') || 'operator'));</textarea><button class='${btn} font-bold self-start' id='kc-dep'>Deploy</button></div></details></div>`,
    mount() {
      const out = g$('kc-out');
      const svl = () => { try { g$('kc-sv').innerHTML = 'Mapped: ' + Object.keys(KimbaCat.servlets).map(p => `<button class='underline text-blue-800' data-p='${esc(p)}'>${esc(p)}</button>`).join(' '); g$('kc-sv').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { g$('kc-u').value = b.dataset.p; }); } catch (_) { g$('kc-sv').textContent = 'Container not loaded.'; } };
      svl();
      g$('kc-go').onclick = async () => {
        if (typeof KimbaCat === 'undefined') { out.textContent = 'KimbaCat container is not loaded in this build.'; return; }
        try { const r = await KimbaCat.dispatch(g$('kc-m').value, g$('kc-u').value.trim()); out.textContent = `HTTP/1.1 ${r.status}\n` + Object.entries(r.headers || {}).map(([k, v]) => k + ': ' + v).join('\n') + `\n\n${r.body}` + (r.duration ? `\n-- ${r.duration.toFixed(2)} ms` : ''); xp(3, 'Sent a KimbaCat request'); }
        catch (e) { out.textContent = 'HTTP/1.1 500\n\nServlet error: ' + (e && e.message || e); }
      };
      g$('kc-dep').onclick = () => { try { const p = g$('kc-p').value.trim(); if (!p.startsWith('/')) { out.textContent = 'Path must start with /'; return; } KimbaCat.servlets[p] = g$('kc-c').value; try { Gundams.sqlDb && Gundams.sqlDb.run('INSERT OR REPLACE INTO servlet_registry VALUES (?,?,?)', [p.split('/').pop() || p, p, g$('kc-c').value]); } catch (_) {} out.textContent = 'Deployed ' + p + '. Try ' + p + '?name=Lan'; g$('kc-u').value = p + '?name=Lan'; svl(); } catch (e) { out.textContent = 'Deploy failed: ' + e.message; } };
      g$('kc-log').onclick = () => { try { const r = Gundams.sqlDb && Gundams.sqlDb.exec('SELECT method, uri, status, round(duration,2), timestamp FROM catalina_access_log ORDER BY id DESC LIMIT 20'); out.textContent = r && r[0] ? r[0].values.map(v => v.join('  ')).join('\n') : 'Access log is empty (or SQLite not loaded yet).'; } catch (e) { out.textContent = 'Access log unavailable.'; } };
    }
  };

  /* ---- ide: Nexus C++ IDE (printf preview build) ---- */
  if (!APPS.ide) APPS.ide = {
    l: 'C++ IDE', t: 'Nexus C++ IDE',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1 flex-wrap'><button class='${btn} font-bold bg-emerald-100' id='ide-run'>▶ Preview Build</button><button class='${btn}' id='ide-save'>Save</button><button class='${btn}' id='ide-dl'>Download .cpp</button><span class='text-[10px] text-slate-500 self-center'>Preview build lists symbols and printf output; no native compiler runs in the browser.</span></div>
      <textarea id='ide-src' class='h-44 border p-1 font-mono text-[11px] bg-white' spellcheck='false' aria-label='Source code'></textarea>
      <pre id='ide-out' class='h-28 overflow-auto p-1 bg-black text-slate-200 text-[11px] font-mono whitespace-pre-wrap'></pre></div>`,
    mount() {
      const src = g$('ide-src'), out = g$('ide-out');
      src.value = lsGet('nx_ide_src', '#include <stdio.h>\n\nint add(int a, int b) { return a + b; }\n\nint main() {\n  printf("Hello from Nexus Logistics!\\n");\n  printf("Build OK\\n");\n  return 0;\n}\n');
      src.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = src.selectionStart; src.value = src.value.slice(0, s) + '  ' + src.value.slice(src.selectionEnd); src.selectionStart = src.selectionEnd = s + 2; } });
      g$('ide-save').onclick = () => { lsSet('nx_ide_src', src.value); out.textContent = 'Saved.'; };
      g$('ide-dl').onclick = () => dl('main.cpp', src.value, 'text/x-c');
      g$('ide-run').onclick = async () => {
        const code = src.value, open = (code.match(/\{/g) || []).length, close = (code.match(/\}/g) || []).length;
        out.textContent = 'Checking...\n';
        if (open !== close) { out.textContent += `error: unbalanced braces ({ x${open}, } x${close})\n`; return; }
        if (!/\bmain\s*\(/.test(code)) out.textContent += 'warning: no main() found\n';
        try { const r = await Gundams.dispatch('COMPILE_C', { code }); out.textContent += 'symbols: ' + (r.symbols.join(', ') || 'none') + '\n--- printf output ---\n' + r.stdout + `\n--- ${r.duration.toFixed(2)} ms ---\n`; xp(10, 'Built a C program'); }
        catch (_) { const p = [...code.matchAll(/printf\s*\(\s*"(.*?)"/g)].map(m => m[1].replace(/\\n/g, '\n')); out.textContent += '--- printf output ---\n' + (p.join('') || '(none)') + '\n'; }
      };
    }
  };

  /* ---- gero: pen-pal letters notebook ---- */
  if (!APPS.gero) APPS.gero = {
    l: 'Gero', t: 'Gero Pen-Pal Notebook',
    h: `<div class='grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-900'>
      <div class='flex flex-col gap-1'><b>Letters</b><div id='ge-list' class='h-60 overflow-auto border bg-white'></div></div>
      <div class='sm:col-span-2 flex flex-col gap-1'><input id='ge-to' class='border px-1' placeholder='Dear...' aria-label='To'/><input id='ge-sub' class='border px-1' placeholder='Subject' aria-label='Subject'/>
        <textarea id='ge-body' class='h-40 border p-1 font-serif' aria-label='Letter'></textarea>
        <div class='flex gap-1'><button class='${btn} font-bold' id='ge-save'>Save letter</button><button class='${btn}' id='ge-new'>New</button><button class='${btn}' id='ge-dl'>Download .txt</button><button class='${btn}' id='ge-read'>🔊 Read aloud</button></div>
        <div id='ge-stat' class='text-[10px] text-slate-500'>Letters stay in this browser. Nothing is sent anywhere.</div></div></div>`,
    mount() {
      let L = lsGet('nx_gero', []), cur = null;
      const f = () => ({ to: g$('ge-to').value, sub: g$('ge-sub').value, body: g$('ge-body').value });
      const list = () => { g$('ge-list').innerHTML = L.map((l, i) => `<button data-i='${i}' class='block w-full text-left px-1 py-0.5 border-b hover:bg-blue-50'><b>${esc(l.sub || '(no subject)')}</b><br><span class='text-[10px] text-slate-500'>${esc(l.to)} • ${esc(l.date)}</span></button>`).join('') || "<div class='p-2 text-slate-500'>No letters yet.</div>"; g$('ge-list').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { cur = +b.dataset.i; const l = L[cur]; g$('ge-to').value = l.to; g$('ge-sub').value = l.sub; g$('ge-body').value = l.body; }); };
      g$('ge-new').onclick = () => { cur = null; ['ge-to', 'ge-sub', 'ge-body'].forEach(i => g$(i).value = ''); };
      g$('ge-save').onclick = () => { const l = Object.assign(f(), { date: new Date().toLocaleDateString() }); if (!l.body.trim()) return; if (cur == null) { L.unshift(l); cur = 0; } else L[cur] = l; lsSet('nx_gero', L); try { VFS.touch('C:', 'GERO_' + (l.sub || 'letter').replace(/\W+/g, '_').slice(0, 20) + '.TXT', l.body); } catch (_) {} list(); g$('ge-stat').textContent = 'Saved.'; xp(5, 'Wrote a pen-pal letter'); };
      g$('ge-dl').onclick = () => { const l = f(); dl((l.sub || 'letter').replace(/\W+/g, '_') + '.txt', `To: ${l.to}\nSubject: ${l.sub}\n\n${l.body}`); };
      g$('ge-read').onclick = () => { try { A11Y.read(g$('ge-body').value); } catch (_) {} };
      list();
    }
  };

  /* ---- photoshop: Nexus Photo (canvas editor with filters) ---- */
  if (!APPS.photoshop) APPS.photoshop = {
    l: 'Nexus Photo', t: 'Nexus Photo Editor',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><label class='${btn} cursor-pointer'>Open image<input type='file' id='ph-f' accept='image/*' class='hidden'/></label>
        <button class='${btn}' data-fx='gray'>Grayscale</button><button class='${btn}' data-fx='sepia'>Sepia</button><button class='${btn}' data-fx='invert'>Invert</button><button class='${btn}' data-fx='bright'>Brighter</button><button class='${btn}' data-fx='dark'>Darker</button><button class='${btn}' data-fx='contrast'>Contrast</button><button class='${btn}' data-fx='blur'>Blur</button><button class='${btn}' data-fx='flip'>Flip</button>
        <span class='border-l pl-1 flex items-center gap-1'>Brush <input type='color' id='ph-c' value='#e11d48' aria-label='Brush color'/><input type='range' id='ph-s' min='1' max='40' value='6' aria-label='Brush size'/></span>
        <button class='${btn}' id='ph-undo'>Undo</button><button class='${btn}' id='ph-reset'>Reset</button><button class='${btn} font-bold' id='ph-save'>Save PNG</button></div>
      <canvas id='ph-cv' width='560' height='320' class='border bg-white w-full touch-none cursor-crosshair' aria-label='Image canvas. Drag to paint.'></canvas>
      <div id='ph-st' class='text-[10px] text-slate-600'>Open an image or paint on the sample.</div></div>`,
    mount() {
      const cv = g$('ph-cv'), x = cv.getContext('2d'); let orig = null; const hist = [];
      const sample = () => { const gr = x.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, '#1e3a8a'); gr.addColorStop(0.5, '#0ea5e9'); gr.addColorStop(1, '#f59e0b'); x.fillStyle = gr; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.font = 'bold 36px sans-serif'; x.fillText('NEXUS LOGISTICS', 120, 170); orig = x.getImageData(0, 0, cv.width, cv.height); };
      const push = () => { hist.push(x.getImageData(0, 0, cv.width, cv.height)); if (hist.length > 15) hist.shift(); };
      sample();
      g$('ph-f').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const s = Math.min(1, 900 / img.width); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s); x.drawImage(img, 0, 0, cv.width, cv.height); orig = x.getImageData(0, 0, cv.width, cv.height); hist.length = 0; g$('ph-st').textContent = `${f.name}: ${cv.width}x${cv.height}`; URL.revokeObjectURL(img.src); }; img.onerror = () => g$('ph-st').textContent = 'Could not read that image.'; img.src = URL.createObjectURL(f); };
      const px = (fn) => { push(); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const r = fn(a[i], a[i + 1], a[i + 2]); a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } x.putImageData(d, 0, 0); };
      const FX = {
        gray: () => px((r, g, b) => { const v = 0.299 * r + 0.587 * g + 0.114 * b; return [v, v, v]; }),
        sepia: () => px((r, g, b) => [0.393 * r + 0.769 * g + 0.189 * b, 0.349 * r + 0.686 * g + 0.168 * b, 0.272 * r + 0.534 * g + 0.131 * b]),
        invert: () => px((r, g, b) => [255 - r, 255 - g, 255 - b]),
        bright: () => px((r, g, b) => [r + 20, g + 20, b + 20]),
        dark: () => px((r, g, b) => [r - 20, g - 20, b - 20]),
        contrast: () => px((r, g, b) => [(r - 128) * 1.2 + 128, (g - 128) * 1.2 + 128, (b - 128) * 1.2 + 128]),
        blur: () => { push(); const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); x.save(); x.filter = 'blur(2px)'; x.drawImage(t, 0, 0); x.restore(); },
        flip: () => { push(); const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); x.save(); x.setTransform(-1, 0, 0, 1, cv.width, 0); x.drawImage(t, 0, 0); x.restore(); }
      };
      document.querySelectorAll('#wc [data-fx]').forEach(b => b.onclick = () => { FX[b.dataset.fx](); g$('ph-st').textContent = 'Applied ' + b.innerText; say('Applied ' + b.innerText); });
      g$('ph-undo').onclick = () => { const h = hist.pop(); if (h) x.putImageData(h, 0, 0); };
      g$('ph-reset').onclick = () => { if (orig) { push(); x.putImageData(orig, 0, 0); } };
      g$('ph-save').onclick = () => { try { cv.toBlob(b => dl('nexus-photo.png', b)); xp(5, 'Exported an image'); } catch (_) { g$('ph-st').textContent = 'Export failed.'; } };
      let dn = false, lp = null;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = (e) => { dn = true; push(); lp = pos(e); cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (!dn) return; const p = pos(e); x.strokeStyle = g$('ph-c').value; x.lineWidth = +g$('ph-s').value; x.lineCap = 'round'; x.beginPath(); x.moveTo(lp[0], lp[1]); x.lineTo(p[0], p[1]); x.stroke(); lp = p; };
      cv.onpointerup = () => { dn = false; };
    }
  };

  /* ---- cad: Nexus CAD 2D drafting ---- */
  if (!APPS.cad) APPS.cad = {
    l: 'Nexus CAD', t: 'Nexus CAD 2D Drafting',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><button class='${btn} font-bold' data-tool='line'>╱ Line</button><button class='${btn}' data-tool='rect'>▭ Rect</button><button class='${btn}' data-tool='circle'>◯ Circle</button><label class='flex items-center gap-1'><input type='checkbox' id='cad-snap' checked/> Snap 10</label><button class='${btn}' id='cad-undo'>Undo</button><button class='${btn}' id='cad-clr'>Clear</button><button class='${btn} font-bold' id='cad-dxf'>Export DXF</button><button class='${btn}' id='cad-png'>PNG</button></div>
      <canvas id='cad-cv' width='560' height='320' class='border w-full touch-none cursor-crosshair bg-[#0b1726]' aria-label='Drafting canvas. Drag to draw.'></canvas>
      <div id='cad-st' class='text-[10px] font-mono text-slate-600'>Tool: line</div></div>`,
    mount() {
      const cv = g$('cad-cv'), x = cv.getContext('2d'); let E = lsGet('nx_cad', []), tool = 'line', a = null, cur = null;
      const snap = (v) => g$('cad-snap').checked ? Math.round(v / 10) * 10 : Math.round(v);
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [snap((e.clientX - r.left) * cv.width / r.width), snap((e.clientY - r.top) * cv.height / r.height)]; };
      const shape = (s, col) => { x.strokeStyle = col; x.lineWidth = 1.5; x.beginPath(); if (s.t === 'line') { x.moveTo(s.a[0], s.a[1]); x.lineTo(s.b[0], s.b[1]); } else if (s.t === 'rect') x.rect(s.a[0], s.a[1], s.b[0] - s.a[0], s.b[1] - s.a[1]); else x.arc(s.a[0], s.a[1], Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), 0, Math.PI * 2); x.stroke(); };
      const draw = () => {
        x.fillStyle = '#0b1726'; x.fillRect(0, 0, cv.width, cv.height); x.strokeStyle = '#13283f'; x.lineWidth = 1;
        for (let i = 0; i < cv.width; i += 20) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, cv.height); x.stroke(); }
        for (let j = 0; j < cv.height; j += 20) { x.beginPath(); x.moveTo(0, j); x.lineTo(cv.width, j); x.stroke(); }
        E.forEach(s => shape(s, '#22d3ee')); if (cur) shape(cur, '#facc15');
      };
      const meas = (s) => s.t === 'line' ? 'L=' + Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]).toFixed(1) : s.t === 'rect' ? `W=${Math.abs(s.b[0] - s.a[0])} H=${Math.abs(s.b[1] - s.a[1])}` : 'R=' + Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]).toFixed(1);
      const st = (m) => g$('cad-st').textContent = `Tool: ${tool} • Entities: ${E.length}` + (m ? ' • ' + m : '');
      document.querySelectorAll('#wc [data-tool]').forEach(b => b.onclick = () => { tool = b.dataset.tool; document.querySelectorAll('#wc [data-tool]').forEach(z => z.classList.toggle('font-bold', z === b)); st(); });
      cv.onpointerdown = (e) => { a = pos(e); cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { const p = pos(e); if (a) { cur = { t: tool, a, b: p }; draw(); st(meas(cur)); } else st(`X=${p[0]} Y=${cv.height - p[1]}`); };
      cv.onpointerup = () => { if (cur && (cur.a[0] !== cur.b[0] || cur.a[1] !== cur.b[1])) { E.push(cur); lsSet('nx_cad', E); } a = null; cur = null; draw(); st(); };
      g$('cad-undo').onclick = () => { E.pop(); lsSet('nx_cad', E); draw(); st(); };
      g$('cad-clr').onclick = () => { if (E.length && confirm('Clear the drawing?')) { E = []; lsSet('nx_cad', E); draw(); st(); } };
      g$('cad-png').onclick = () => cv.toBlob(b => dl('nexus-cad.png', b));
      g$('cad-dxf').onclick = () => {
        const H = cv.height, L = (p, q) => `0\nLINE\n8\n0\n10\n${p[0]}\n20\n${H - p[1]}\n30\n0\n11\n${q[0]}\n21\n${H - q[1]}\n31\n0\n`;
        let s = '0\nSECTION\n2\nENTITIES\n';
        E.forEach(e => { if (e.t === 'line') s += L(e.a, e.b); else if (e.t === 'rect') { const p = [e.a, [e.b[0], e.a[1]], e.b, [e.a[0], e.b[1]]]; for (let i = 0; i < 4; i++) s += L(p[i], p[(i + 1) % 4]); } else s += `0\nCIRCLE\n8\n0\n10\n${e.a[0]}\n20\n${H - e.a[1]}\n30\n0\n40\n${Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]).toFixed(3)}\n`; });
        dl('nexus-cad.dxf', s + '0\nENDSEC\n0\nEOF\n', 'application/dxf'); xp(5, 'Exported a DXF drawing');
      };
      draw(); st();
    }
  };

  /* ---- maya / paint3d: rotating 3D wireframe editor ---- */
  const PRIMS = {
    cube: { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]] },
    pyramid: { v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, 1, 0]], f: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] },
    octa: { v: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f: [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 3], [1, 3, 4], [1, 4, 2]] }
  };
  (function () { const v = [], f = [], N = 16, M = 8; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const u = i / N * Math.PI * 2, w = j / M * Math.PI * 2; v.push([(1 + 0.4 * Math.cos(w)) * Math.cos(u), 0.4 * Math.sin(w), (1 + 0.4 * Math.cos(w)) * Math.sin(u)]); f.push([i * M + j, ((i + 1) % N) * M + j, ((i + 1) % N) * M + (j + 1) % M, i * M + (j + 1) % M]); } PRIMS.torus = { v, f }; })();
  const app3d = (title, label, store, fill) => ({
    l: label, t: title,
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'>${Object.keys(PRIMS).map(k => `<button class='${btn}' data-add='${k}'>+ ${k}</button>`).join('')}
        <select id='m3-sel' class='border text-xs' aria-label='Selected object'></select><input type='color' id='m3-col' aria-label='Object color'/>
        <label>Size <input type='range' id='m3-sc' min='10' max='120' value='50' aria-label='Object size'/></label><button class='${btn}' id='m3-del'>Delete</button>
        <label class='flex items-center gap-1'><input type='checkbox' id='m3-spin' checked/> Spin</label><button class='${btn} font-bold' id='m3-obj'>Export OBJ</button></div>
      <canvas id='m3-cv' width='560' height='300' class='border w-full touch-none bg-slate-900 cursor-grab' aria-label='3D viewport. Drag to orbit.'></canvas>
      <div id='m3-st' class='text-[10px] font-mono text-slate-600'></div></div>`,
    mount() {
      const cv = g$('m3-cv'), x = cv.getContext('2d'); let O = lsGet(store, null) || [{ p: 'cube', c: fill ? '#ec4899' : '#22d3ee', s: 50, x: 0 }], sel = 0, ry = 0.6, rx = 0.4, raf = 0, drag = null;
      const save = () => lsSet(store, O);
      const opts = () => { g$('m3-sel').innerHTML = O.map((o, i) => `<option value='${i}' ${i === sel ? 'selected' : ''}>${i + 1}. ${o.p}</option>`).join(''); if (O[sel]) { g$('m3-col').value = O[sel].c; g$('m3-sc').value = O[sel].s; } };
      const proj = (p) => { let [a, b, c] = p; const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx); const x1 = a * cy - c * sy, z1 = a * sy + c * cy, y2 = b * cx - z1 * sx, z2 = b * sx + z1 * cx; const k = 320 / (z2 + 400); return [cv.width / 2 + x1 * k, cv.height / 2 - y2 * k, z2]; };
      const frame = () => {
        if (g$('m3-spin') && g$('m3-spin').checked && !drag) ry += 0.012;
        x.fillStyle = '#0f172a'; x.fillRect(0, 0, cv.width, cv.height);
        let faces = 0;
        O.forEach((o, oi) => { const m = PRIMS[o.p]; if (!m) return; const P = m.v.map(v => proj([v[0] * o.s + o.x, v[1] * o.s, v[2] * o.s]));
          const fl = m.f.map(f => ({ f, z: f.reduce((s, i) => s + P[i][2], 0) / f.length })).sort((a, b) => b.z - a.z);
          fl.forEach(({ f }) => { x.beginPath(); f.forEach((i, k) => k ? x.lineTo(P[i][0], P[i][1]) : x.moveTo(P[i][0], P[i][1])); x.closePath(); if (fill) { x.fillStyle = o.c + '99'; x.fill(); } x.strokeStyle = oi === sel ? '#facc15' : o.c; x.lineWidth = oi === sel ? 1.6 : 1; x.stroke(); faces++; }); });
        g$('m3-st').textContent = `Objects: ${O.length} • Faces: ${faces} • Drag to orbit • Selected: ${O[sel] ? O[sel].p : 'none'}`;
        raf = requestAnimationFrame(frame);
      };
      document.querySelectorAll('#wc [data-add]').forEach(b => b.onclick = () => { O.push({ p: b.dataset.add, c: g$('m3-col').value || '#22d3ee', s: 40, x: (O.length % 2 ? 1 : -1) * Math.ceil(O.length / 2) * 110 }); sel = O.length - 1; save(); opts(); });
      g$('m3-sel').onchange = (e) => { sel = +e.target.value; opts(); };
      g$('m3-col').oninput = (e) => { if (O[sel]) { O[sel].c = e.target.value; save(); } };
      g$('m3-sc').oninput = (e) => { if (O[sel]) { O[sel].s = +e.target.value; save(); } };
      g$('m3-del').onclick = () => { O.splice(sel, 1); sel = Math.max(0, sel - 1); save(); opts(); };
      g$('m3-obj').onclick = () => { let s = '# Nexus 3D export\n', base = 1; O.forEach((o, n) => { const m = PRIMS[o.p]; s += `o ${o.p}_${n + 1}\n`; m.v.forEach(v => s += `v ${(v[0] * o.s + o.x).toFixed(3)} ${(v[1] * o.s).toFixed(3)} ${(v[2] * o.s).toFixed(3)}\n`); m.f.forEach(f => s += 'f ' + f.map(i => i + base).join(' ') + '\n'); base += m.v.length; }); dl('nexus-model.obj', s); xp(5, 'Exported a 3D model'); };
      cv.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (!drag) return; ry += (e.clientX - drag[0]) * 0.01; rx += (e.clientY - drag[1]) * 0.01; drag = [e.clientX, e.clientY]; };
      cv.onpointerup = () => { drag = null; };
      opts(); frame(); setCl(() => cancelAnimationFrame(raf));
    }
  });
  if (!APPS.maya) APPS.maya = app3d('Nexus 3D Modeler', 'Nexus 3D', 'nx_3d_maya', false);
  if (!APPS.paint3d) APPS.paint3d = app3d('Nexus 3D Paint', '3D Paint', 'nx_3d_paint', true);

  /* ---- godot: 2D physics scene toy ---- */
  if (!APPS.godot) APPS.godot = {
    l: 'Nexus Engine', t: 'Nexus Engine 2D Scene Editor',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><button class='${btn}' data-sp='ball'>+ Ball</button><button class='${btn}' data-sp='box'>+ Box</button><button class='${btn} font-bold' id='gd2-play'>⏸ Pause</button><label class='flex items-center gap-1'>Gravity <input type='range' id='gd2-g' min='0' max='60' value='25' aria-label='Gravity'/></label><button class='${btn}' id='gd2-clr'>Clear</button><button class='${btn}' id='gd2-exp'>Export scene JSON</button></div>
      <canvas id='gd2-cv' width='560' height='300' class='border w-full bg-slate-800 cursor-pointer' aria-label='Scene. Click to spawn.'></canvas>
      <div id='gd2-st' class='text-[10px] font-mono text-slate-600'></div></div>`,
    mount() {
      const cv = g$('gd2-cv'), x = cv.getContext('2d'); let B = [], play = true, raf = 0, last = performance.now(), kind = 'ball', fps = 60;
      const spawn = (px, py, k) => { B.push({ k: k || kind, x: px, y: py, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 4, r: 10 + Math.random() * 12, c: `hsl(${Math.random() * 360},80%,60%)` }); if (B.length > 120) B.shift(); };
      for (let i = 0; i < 6; i++) spawn(60 + i * 80, 40, i % 2 ? 'box' : 'ball');
      const step = (t) => {
        const dt = Math.min(0.05, (t - last) / 1000); last = t; fps = fps * 0.9 + (1 / Math.max(dt, 0.001)) * 0.1;
        if (play) { const gr = +g$('gd2-g').value; B.forEach(b => { b.vy += gr * dt; b.x += b.vx; b.y += b.vy; if (b.y + b.r > cv.height) { b.y = cv.height - b.r; b.vy *= -0.7; b.vx *= 0.98; } if (b.y - b.r < 0) { b.y = b.r; b.vy *= -0.7; } if (b.x - b.r < 0 || b.x + b.r > cv.width) { b.vx *= -0.8; b.x = Math.max(b.r, Math.min(cv.width - b.r, b.x)); } }); }
        x.fillStyle = '#1e293b'; x.fillRect(0, 0, cv.width, cv.height);
        B.forEach(b => { x.fillStyle = b.c; if (b.k === 'box') x.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); else { x.beginPath(); x.arc(b.x, b.y, b.r, 0, Math.PI * 2); x.fill(); } });
        g$('gd2-st').textContent = `Nodes: ${B.length} • ${play ? 'Running' : 'Paused'} • ~${Math.round(fps)} FPS • Click canvas to spawn a ${kind}`;
        raf = requestAnimationFrame(step);
      };
      cv.onclick = (e) => { const r = cv.getBoundingClientRect(); spawn((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height); };
      document.querySelectorAll('#wc [data-sp]').forEach(b => b.onclick = () => { kind = b.dataset.sp; spawn(Math.random() * cv.width, 30); });
      g$('gd2-play').onclick = () => { play = !play; g$('gd2-play').textContent = play ? '⏸ Pause' : '▶ Play'; };
      g$('gd2-clr').onclick = () => { B = []; };
      g$('gd2-exp').onclick = () => dl('scene.json', JSON.stringify({ nodes: B.map(b => ({ type: b.k, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), color: b.c })) }, null, 2), 'application/json');
      raf = requestAnimationFrame(step); setCl(() => cancelAnimationFrame(raf));
    }
  };

  /* ---- ue3: 3D viewport driven by the existing UE3_ENGINE renderer ---- */
  if (!APPS.ue3) APPS.ue3 = {
    l: 'Nexus Engine 3', t: 'Nexus Engine 3 Viewport',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><button class='xo px-2 py-0.5 text-xs font-bold rounded bg-indigo-800 text-white' id='ue3-btn-lite'>⚡ Full</button>
        ${['gundam', 'crate', 'walker', 'jet'].map(k => `<button class='${btn}' data-ue='${k}'>+ ${k}</button>`).join('')}
        <select id='ue3-vm' class='border text-xs' aria-label='View mode'><option value='lit'>Lit</option><option value='unlit'>Unlit</option><option value='wireframe'>Wireframe</option></select>
        <label class='flex items-center gap-1'><input type='checkbox' id='ue3-orb' checked/> Orbit</label><button class='${btn}' id='ue3-png'>PNG</button><button class='${btn}' id='ue3-obj'>OBJ</button></div>
      <canvas id='ue3-canvas' width='560' height='300' class='border w-full bg-slate-900' aria-label='3D viewport'></canvas>
      <div id='ue3-status-txt' class='text-[10px] font-mono text-slate-600'>Full shading</div></div>`,
    mount() {
      if (typeof UE3_ENGINE === 'undefined') { g$('ue3-status-txt').textContent = 'Renderer module not loaded in this build.'; return; }
      const E = UE3_ENGINE, safe = (f) => { try { f(); } catch (e) { g$('ue3-status-txt') && (g$('ue3-status-txt').textContent = 'Renderer error: ' + e.message); } };
      g$('ue3-btn-lite').onclick = () => safe(() => E.setLite(!E.isLite));
      document.querySelectorAll('#wc [data-ue]').forEach(b => b.onclick = () => safe(() => E.spawn(b.dataset.ue)));
      g$('ue3-vm').value = E.viewMode || 'lit';
      g$('ue3-vm').onchange = (e) => safe(() => { E.viewMode = e.target.value; E.render(); });
      g$('ue3-orb').onchange = (e) => { E.autoOrbit = e.target.checked; };
      g$('ue3-png').onclick = () => safe(() => E.exportPNG());
      g$('ue3-obj').onclick = () => safe(() => E.exportOBJ());
      const cv = g$('ue3-canvas'); let d = null;
      cv.onpointerdown = (e) => { d = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (!d) return; E.rotY += (e.clientX - d[0]) * 0.01; E.rotX += (e.clientY - d[1]) * 0.01; d = [e.clientX, e.clientY]; };
      cv.onpointerup = () => { d = null; };
      safe(() => E.startLoop()); setCl(() => { try { E.stopLoop(); } catch (_) {} });
    }
  };

  /* ---------------------------------------------------------------
     Binary inspectors (zip / PE / ELF / SFO / PKG / ISO) — read only
     --------------------------------------------------------------- */
  const readFile = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(new Uint8Array(r.result)); r.onerror = () => rej(r.error); r.readAsArrayBuffer(f); });
  const u16 = (b, o) => b[o] | (b[o + 1] << 8), u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
  const str = (b, o, n) => { let s = ''; for (let i = o; i < o + n && i < b.length && b[i]; i++) s += String.fromCharCode(b[i]); return s; };
  const fmtB = (n) => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB';
  const zipEntries = (b) => {
    let e = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (u32(b, i) === 0x06054b50) { e = i; break; }
    if (e < 0) return null;
    const n = u16(b, e + 10); let o = u32(b, e + 16); const out = [];
    for (let k = 0; k < n && o + 46 <= b.length; k++) { if (u32(b, o) !== 0x02014b50) break; const nl = u16(b, o + 28), el = u16(b, o + 30), cl2 = u16(b, o + 32); out.push({ name: str(b, o + 46, nl), method: u16(b, o + 10), csize: u32(b, o + 20), size: u32(b, o + 24), off: u32(b, o + 42) }); o += 46 + nl + el + cl2; }
    return out;
  };
  const zipRead = async (b, en) => {
    const lo = en.off; if (u32(b, lo) !== 0x04034b50) throw new Error('bad local header');
    const st = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28), raw = b.subarray(st, st + en.csize);
    if (en.method === 0) return raw;
    if (en.method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('compression not supported here');
    const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  };
  const dexInfo = (d) => str(d, 0, 3) === 'dex' ? `DEX v${str(d, 4, 3)} • strings ${u32(d, 56)} • types ${u32(d, 64)} • methods ${u32(d, 88)} • classes ${u32(d, 96)} • ${fmtB(u32(d, 32))}` : 'not a DEX file';
  const inspect = async (b, name) => {
    const L = [`File: ${name} (${fmtB(b.length)})`];
    if (b[0] === 0x4d && b[1] === 0x5a) {
      const pe = u32(b, 0x3c);
      if (u32(b, pe) === 0x4550) { const m = u16(b, pe + 4), ns = u16(b, pe + 6), ts = u32(b, pe + 8), oh = pe + 24, mg = u16(b, oh), sub = u16(b, oh + (mg === 0x20b ? 68 : 68)); L.push('Format: PE executable (' + (mg === 0x20b ? 'PE32+ 64-bit' : 'PE32 32-bit') + ')', 'Machine: ' + ({ 0x14c: 'x86', 0x8664: 'x64', 0xaa64: 'ARM64', 0x1c0: 'ARM' }[m] || '0x' + m.toString(16)), 'Sections: ' + ns, 'Linked: ' + new Date(ts * 1000).toISOString().slice(0, 10), 'Subsystem: ' + ({ 2: 'GUI', 3: 'Console' }[sub] || sub));
        const so = oh + u16(b, pe + 20); for (let i = 0; i < ns && i < 24; i++) { const s = so + i * 40; L.push(`  ${str(b, s, 8).padEnd(8)} vsize ${fmtB(u32(b, s + 8))} raw ${fmtB(u32(b, s + 16))}`); } }
      else L.push('Format: DOS MZ executable');
    } else if (b[0] === 0x7f && str(b, 1, 3) === 'ELF') L.push('Format: ELF ' + (b[4] === 2 ? '64-bit' : '32-bit') + (b[5] === 2 ? ' big-endian' : ' little-endian'), 'Machine id: ' + (b[5] === 2 ? (b[18] << 8 | b[19]) : u16(b, 18)) + ' (e.g. 21 = PowerPC64, 40 = ARM, 62 = x86-64)');
    else if (b[0] === 0x7f && str(b, 1, 3) === 'PKG') L.push('Format: console PKG package', 'Content ID: ' + str(b, 0x30, 36), 'Declared size: ' + fmtB(u32(b, 0x1c)));
    else if (b[0] === 0 && str(b, 1, 3) === 'PSF') {
      const kt = u32(b, 8), dt = u32(b, 12), n = u32(b, 16); L.push('Format: PARAM.SFO (' + n + ' keys)');
      for (let i = 0; i < n && i < 64; i++) { const e = 20 + i * 16, k = str(b, kt + u16(b, e), 64), fm = u16(b, e + 2), len = u32(b, e + 4), off = dt + u32(b, e + 12); L.push(`  ${k} = ${fm === 0x0404 ? u32(b, off) : str(b, off, len)}`); }
    } else if (b.length > 0x8006 && str(b, 0x8001, 5) === 'CD001') L.push('Format: ISO 9660 disc image', 'Volume: ' + str(b, 0x8028, 32).trim(), 'Blocks: ' + u32(b, 0x8050));
    else if (u32(b, 0) === 0x04034b50 || zipEntries(b)) {
      const E = zipEntries(b) || []; L.push('Format: ZIP container (' + E.length + ' entries)' + (E.some(e => e.name === 'AndroidManifest.xml') ? ' — mobile app package (AndroidManifest.xml found)' : ''));
      E.slice(0, 200).forEach(e => L.push(`  ${fmtB(e.size).padStart(10)}  ${e.name}`));
      const dx = E.find(e => /^classes\d*\.dex$/.test(e.name)); if (dx) { try { L.push('classes.dex: ' + dexInfo(await zipRead(b, dx))); } catch (er) { L.push('classes.dex: could not unpack (' + er.message + ')'); } }
    } else if (str(b, 0, 4) === '%PDF') L.push('Format: PDF document ' + str(b, 5, 3));
    else if (b[0] === 0x89 && str(b, 1, 3) === 'PNG') L.push('Format: PNG image ' + ((b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0) + 'x' + ((b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0));
    else if (str(b, 0, 3) === 'dex') L.push(dexInfo(b));
    else L.push('Format: unknown. First bytes: ' + Array.from(b.subarray(0, 16)).map(v => v.toString(16).padStart(2, '0')).join(' '));
    return L.join('\n');
  };
  const inspectorApp = (title, label, accept, note, extra) => ({
    l: label, t: title,
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><label class='${btn} font-bold cursor-pointer'>Choose file<input type='file' id='bi-f' accept='${accept}' class='hidden'/></label><button class='${btn}' id='bi-dl'>Save report</button>${extra || ''}</div>
      <div class='text-[10px] text-slate-600 bg-amber-50 border border-amber-200 rounded p-1'>${note}</div>
      <pre id='bi-out' class='h-56 overflow-auto p-1 bg-slate-900 text-emerald-200 text-[11px] font-mono whitespace-pre-wrap'>No file loaded. Files are read locally and never uploaded.</pre></div>`,
    mount() {
      g$('bi-f').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; g$('bi-out').textContent = 'Reading ' + f.name + '...'; try { const r = await inspect(await readFile(f), f.name); g$('bi-out').textContent = r; lsSet('nx_bi_last', r.slice(0, 20000)); say('Analysed ' + f.name); xp(5, 'Inspected a binary file'); } catch (er) { g$('bi-out').textContent = 'Could not read file: ' + (er && er.message || er); } };
      g$('bi-dl').onclick = () => dl('inspection.txt', g$('bi-out').textContent);
      if (this.after) this.after();
    }
  });
  const biLog = (t) => { const o = g$('bi-out'); if (o) o.textContent = t + '\n\n' + o.textContent; };

  if (!APPS.apkdec) APPS.apkdec = inspectorApp('Nexus APK Inspector', 'APK Inspector', '.apk,.zip,.jar,.aab,.dex',
    'Lists every entry in an APK/ZIP and reads the classes.dex header (counts of strings, types, methods, classes). It does not decompile code.',
    `<button class='${btn}' id='apk-tab-files'>Files</button><button class='${btn}' id='apk-tab-ai'>About</button>`);
  if (APPS.apkdec && !APPS.apkdec.after && APPS.apkdec.t === 'Nexus APK Inspector') APPS.apkdec.after = function () { g$('apk-tab-files').onclick = () => window.apkSwitchTab('files'); g$('apk-tab-ai').onclick = () => window.apkSwitchTab('ai'); };
  if (typeof window.apkSwitchTab !== 'function') window.apkSwitchTab = function (t) {
    if (t === 'files') { const l = lsGet('nx_bi_last', ''); if (l && g$('bi-out')) g$('bi-out').textContent = l; return; }
    biLog('About: this inspector reads ZIP central directories and DEX headers in your browser. Source-level decompiling and AI analysis are not available here.');
  };
  if (typeof window.apkRunPsCmd !== 'function') window.apkRunPsCmd = function (cmd) { biLog('> ' + cmd + '\nSmali disassembly is not available in the browser. Load an APK to see its entries and DEX header summary instead.'); };

  if (!APPS.winlator) APPS.winlator = inspectorApp('Nexus Win Runner (Inspector)', 'Win Runner', '.exe,.dll,.iso,.zip',
    'Reads Windows executables (PE headers, sections) and ISO volume info. Running Windows programs is not possible inside a web page, so this tool inspects only.',
    `<button class='${btn}' id='wl-save'>Save state</button><button class='${btn}' id='wl-load'>Load state</button>`);
  if (APPS.winlator && APPS.winlator.t === 'Nexus Win Runner (Inspector)') APPS.winlator.after = function () { g$('wl-save').onclick = () => window.winlatorAction('save'); g$('wl-load').onclick = () => window.winlatorAction('load'); };
  if (typeof window.winlatorAction !== 'function') window.winlatorAction = function (a) {
    const o = g$('bi-out');
    if (a === 'save') { if (o) { lsSet('nx_wl_state', o.textContent.slice(0, 20000)); biLog('State saved to this browser.'); } return; }
    if (a === 'load') { const s = lsGet('nx_wl_state', ''); if (o) o.textContent = s || 'No saved state yet.'; return; }
    biLog('Running Windows programs is not available in the browser. Choose a file to inspect its headers instead.');
  };

  if (!APPS.ps3homebrew) APPS.ps3homebrew = inspectorApp('Nexus Homebrew Inspector', 'Homebrew', '.pkg,.sfo,.elf,.self,.iso,.bin,.zip',
    'Reads PARAM.SFO keys (title, IDs), PKG content IDs, ELF and ISO headers. Live gamepad readout below for key mapping. Nothing is installed or run.',
    `<button class='${btn}' id='hb-pad'>🎮 Gamepad readout</button>`);
  if (APPS.ps3homebrew && APPS.ps3homebrew.t === 'Nexus Homebrew Inspector') APPS.ps3homebrew.after = function () {
    let raf = 0;
    g$('hb-pad').onclick = () => {
      cancelAnimationFrame(raf);
      const tick = () => { const o = g$('bi-out'); if (!o) return; const pads = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter(Boolean);
        o.textContent = pads.length ? pads.map(p => `Pad ${p.index}: ${p.id}\n  Buttons pressed: ${p.buttons.map((b, i) => b.pressed ? i : null).filter(v => v !== null).join(', ') || 'none'}\n  Axes: ${p.axes.map(a => a.toFixed(2)).join('  ')}`).join('\n') : 'No gamepad detected. Connect one and press any button.';
        raf = requestAnimationFrame(tick); };
      tick(); setCl(() => cancelAnimationFrame(raf));
    };
  };

  /* ---- android_ide: web-app builder with live preview ---- */
  if (!APPS.android_ide) APPS.android_ide = {
    l: 'App Builder', t: 'Nexus Mobile App Builder',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><input id='ai-name' class='border px-1 w-32' value='NexusApp' aria-label='App name'/><button class='${btn} font-bold bg-emerald-100' id='ai-run'>▶ Preview</button><button class='${btn}' id='ai-save'>Save</button><button class='${btn}' id='ai-dl'>Download .html</button><button class='${btn}' id='ai-man'>Download manifest.json</button></div>
      <div class='text-[10px] text-slate-600'>Builds an installable web app (HTML + manifest), not an APK. Preview runs in a sandboxed frame.</div>
      <div class='grid grid-cols-1 sm:grid-cols-2 gap-1'><textarea id='ai-src' class='h-60 border p-1 font-mono text-[11px]' spellcheck='false' aria-label='App HTML'></textarea>
      <div class='flex justify-center bg-slate-200 rounded p-1'><div class='w-[200px] h-[236px] border-4 border-slate-800 rounded-xl overflow-hidden bg-white' id='ai-phone'></div></div></div></div>`,
    mount() {
      const src = g$('ai-src');
      src.value = lsGet('nx_appbuilder', `<h2 style="font-family:sans-serif;color:#1e3a8a">Nexus Tracker</h2>\n<button onclick="n.textContent=++c" style="font-size:20px">Tap</button>\n<p>Taps: <b id="n">0</b></p>\n<script>var c=0</` + `script>`);
      const doc = () => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(g$('ai-name').value)}</title><link rel="manifest" href="manifest.json"></head><body>${src.value}</body></html>`;
      g$('ai-run').onclick = () => { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.title = 'App preview'; f.className = 'w-full h-full border-0'; f.srcdoc = doc(); const p = g$('ai-phone'); p.innerHTML = ''; p.appendChild(f); setTimeout(() => { if (!p.querySelector('iframe')) p.innerHTML = "<div class='p-2 text-[10px]'>Preview frame was blocked on this page. Use Download .html to test it.</div>"; }, 300); xp(5, 'Previewed a mobile app'); };
      g$('ai-save').onclick = () => lsSet('nx_appbuilder', src.value);
      g$('ai-dl').onclick = () => dl((g$('ai-name').value || 'app').replace(/\W+/g, '') + '.html', doc(), 'text/html');
      g$('ai-man').onclick = () => dl('manifest.json', JSON.stringify({ name: g$('ai-name').value, short_name: g$('ai-name').value.slice(0, 12), start_url: './' + (g$('ai-name').value || 'app').replace(/\W+/g, '') + '.html', display: 'standalone', background_color: '#ffffff', theme_color: '#1e3a8a', icons: [] }, null, 2), 'application/json');
    }
  };

  /* ---- appmaker: template app generator ---- */
  if (!APPS.appmaker) APPS.appmaker = {
    l: 'App Maker', t: 'Nexus App Maker',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='grid grid-cols-2 gap-1'><label>App name<input id='am-n' class='border px-1 w-full' value='Shipment Checklist'/></label><label>Theme color<input id='am-c' type='color' value='#1e3a8a' class='w-full'/></label>
      <label>Template<select id='am-t' class='border w-full'><option value='list'>Checklist</option><option value='counter'>Counter</option><option value='notes'>Notes</option></select></label><label>Items (one per line)<textarea id='am-i' class='border w-full h-12'>Scan pallet\nVerify labels\nLoad truck</textarea></label></div>
      <div class='flex gap-1'><button class='${btn} font-bold' id='am-go'>Generate + download</button><span id='am-st' class='text-[10px] text-slate-600 self-center'>Makes one self-contained HTML app that saves its data on the device. It does not produce .exe or console packages.</span></div>
      <pre id='am-pv' class='h-40 overflow-auto p-1 bg-slate-100 border text-[10px] font-mono whitespace-pre-wrap'></pre></div>`,
    mount() {
      const gen = () => {
        const n = g$('am-n').value || 'App', c = g$('am-c').value, t = g$('am-t').value, items = g$('am-i').value.split('\n').map(s => s.trim()).filter(Boolean), key = 'app_' + n.replace(/\W+/g, '_');
        const body = t === 'list' ? `<ul id="l"></ul><script>var K=${JSON.stringify(key)},I=${JSON.stringify(items)},S=JSON.parse(localStorage.getItem(K)||"{}");l.innerHTML=I.map(function(x,i){return '<li><label><input type="checkbox" data-i="'+i+'"'+(S[i]?' checked':'')+'> '+x.replace(/</g,'&lt;')+'</label></li>'}).join('');l.onchange=function(e){S[e.target.dataset.i]=e.target.checked;localStorage.setItem(K,JSON.stringify(S))}</` + `script>`
          : t === 'counter' ? `<p style="font-size:48px" id="v">0</p><button id="b" style="font-size:24px">+1</button> <button id="r">Reset</button><script>var K=${JSON.stringify(key)},v0=+localStorage.getItem(K)||0;v.textContent=v0;b.onclick=function(){localStorage.setItem(K,++v0);v.textContent=v0};r.onclick=function(){v0=0;localStorage.setItem(K,0);v.textContent=0}</` + `script>`
          : `<textarea id="t" style="width:100%;height:60vh"></textarea><script>var K=${JSON.stringify(key)};t.value=localStorage.getItem(K)||${JSON.stringify(items.join('\n'))};t.oninput=function(){localStorage.setItem(K,t.value)}</` + `script>`;
        return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(n)}</title><style>body{font-family:sans-serif;margin:0}h1{background:${c};color:#fff;margin:0;padding:12px;font-size:20px}main{padding:12px}</style></head><body><h1>${esc(n)}</h1><main>${body}</main></body></html>`;
      };
      const pv = () => { g$('am-pv').textContent = gen(); };
      ['am-n', 'am-c', 'am-t', 'am-i'].forEach(i => g$(i).oninput = pv); g$('am-t').onchange = pv;
      g$('am-go').onclick = () => { dl((g$('am-n').value || 'app').replace(/\W+/g, '_') + '.html', gen(), 'text/html'); g$('am-st').textContent = 'Downloaded. Open the file on any phone or PC.'; xp(10, 'Generated an app'); };
      pv();
    }
  };

  /* ---- boot_sd: storage partition view ---- */
  if (!APPS.boot_sd) APPS.boot_sd = {
    l: 'SD Partitions', t: 'Nexus Storage Partitions',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div id='sd-bar' class='flex h-6 rounded overflow-hidden border bg-slate-200' aria-label='Storage usage by partition'></div>
      <div id='sd-sum' class='text-[10px] font-mono text-slate-700'></div>
      <div class='flex gap-1'><button class='${btn}' id='sd-ref'>Refresh</button><button class='${btn}' id='sd-bak'>Backup JSON</button><label class='${btn} cursor-pointer'>Restore<input type='file' id='sd-res' accept='.json' class='hidden'/></label></div>
      <div id='sd-tbl' class='h-52 overflow-auto border bg-white'></div></div>`,
    mount() {
      const COLS = { SYS: '#2563eb', APPS: '#059669', USER: '#d97706', OTHER: '#64748b' };
      const part = (k) => /^(xp4_|nx_variant)/.test(k) ? 'SYS' : /^(nx_|of_)/.test(k) ? 'APPS' : /^(app_|xp4_dueldex)/.test(k) ? 'USER' : 'OTHER';
      const render = async () => {
        const rows = []; let tot = 0; const P = { SYS: 0, APPS: 0, USER: 0, OTHER: 0 };
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k) || '', sz = (k.length + v.length) * 2; rows.push({ k, sz, p: part(k) }); P[part(k)] += sz; tot += sz; } } catch (_) {}
        const cap = 5 * 1024 * 1024;
        g$('sd-bar').innerHTML = Object.keys(P).map(p => `<div title='${p}: ${fmtB(P[p])}' style='width:${Math.max(P[p] ? 1 : 0, P[p] / cap * 100)}%;background:${COLS[p]}'></div>`).join('');
        let est = ''; try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); est = ` • Origin quota: ${fmtB(e.usage || 0)} of ${fmtB(e.quota || 0)}`; } } catch (_) {}
        g$('sd-sum').innerHTML = Object.keys(P).map(p => `<span style='color:${COLS[p]}'>■</span> ${p} ${fmtB(P[p])}`).join('  ') + `<br>Local storage: ${fmtB(tot)} of ~5 MB${est}`;
        rows.sort((a, b) => b.sz - a.sz);
        g$('sd-tbl').innerHTML = `<table class='w-full text-[11px]'><tr class='bg-slate-200'><th class='text-left px-1'>Key</th><th>Partition</th><th>Size</th><th></th></tr>` + rows.map(r => `<tr class='border-b'><td class='px-1 font-mono break-all'>${esc(r.k)}</td><td class='text-center'>${r.p}</td><td class='text-right px-1'>${fmtB(r.sz)}</td><td><button class='text-red-600 px-1' data-k='${esc(r.k)}' aria-label='Delete ${esc(r.k)}'>✕</button></td></tr>`).join('') + '</table>';
        g$('sd-tbl').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (confirm('Delete "' + b.dataset.k + '"? This erases that saved data.')) { try { localStorage.removeItem(b.dataset.k); } catch (_) {} render(); } });
      };
      g$('sd-ref').onclick = render;
      g$('sd-bak').onclick = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } } catch (_) {} dl('nexus-storage-backup.json', JSON.stringify(o, null, 1), 'application/json'); };
      g$('sd-res').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!confirm('Restore ' + Object.keys(o).length + ' keys? Existing keys with the same names are overwritten.')) return; Object.entries(o).forEach(([k, v]) => { try { localStorage.setItem(k, String(v)); } catch (_) {} }); render(); } catch (_) { alert('That file is not a valid backup.'); } };
      render();
    }
  };
})();

    } catch (e) { console.warn("module newapps failed", e); }

    /* ===== MODULE: tdd ===== */
    try {
    window.TDD_RUNNER = {
      last: [],
      runAll() {
        const log = $('tdd-log'), badge = $('tdd-stat-badge');
        const T = [];
        const t = (name, fn) => { let ok = false, info = ''; try { const r = fn(); ok = r !== false; info = typeof r === 'string' ? r : ''; } catch (e) { info = e.message; } T.push({ name, ok, info }); };
        t('APPS registry loaded', () => Object.keys(APPS).length + ' apps');
        t('Every app has a title and markup', () => Object.entries(APPS).every(([k, a]) => a.t && (a.h || a.mount)));
        t('Start menu populated', () => !!($('ml') || $('all-progs-menu')));
        t('Window shell present', () => !!($('xw') && $('wc')));
        t('Accessibility core', () => typeof A11Y === 'object' && typeof A11Y.say === 'function');
        t('Local storage writable', () => { localStorage.setItem('nx_tdd', '1'); localStorage.removeItem('nx_tdd'); return true; });
        t('Desktop layout (>= 1080px)', () => window.innerWidth >= 1080 ? 'viewport ' + window.innerWidth + 'px' : 'narrow viewport ' + window.innerWidth + 'px (mobile mode)');
        t('Mobile layout (no horizontal overflow)', () => document.documentElement.scrollWidth <= window.innerWidth + 2 || 'overflow ' + document.documentElement.scrollWidth + 'px');
        t('SQLite engine available', () => typeof initSqlJs === 'function' || 'sql.js not loaded yet');
        t('Weather module', () => typeof GPS_WEATHER === 'object' && typeof GPS_WEATHER.refresh === 'function');
        this.last = T;
        const pass = T.filter(x => x.ok).length;
        if (badge) badge.innerText = pass + '/' + T.length + ' PASSED';
        if (log) log.innerText = T.map(x => (x.ok ? '[PASS] ' : '[FAIL] ') + x.name + (x.info ? ' :: ' + x.info : '')).join('\n') + '\n\nResult: ' + pass + ' passed, ' + (T.length - pass) + ' failed.';
        try { A11Y.say('Test suite: ' + pass + ' of ' + T.length + ' passed.'); } catch (_) {}
        return T;
      },
      exportReport() {
        if (!this.last.length) this.runAll();
        const txt = 'Nexus TDD Report ' + new Date().toISOString() + '\n' + this.last.map(x => (x.ok ? 'PASS ' : 'FAIL ') + x.name + (x.info ? ' :: ' + x.info : '')).join('\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'NEXUS_TDD_REPORT.txt'; a.click();
      }
    };

    } catch (e) { console.warn("module tdd failed", e); }

    /* ===== MODULE: blogspot ===== */
    try {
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

    } catch (e) { console.warn("module blogspot failed", e); }

    /* ===== MODULE: moarzilla ===== */
    try {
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

    } catch (e) { console.warn("module moarzilla failed", e); }

    /* ===== MODULE: navi ===== */
    try {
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

    } catch (e) { console.warn("module navi failed", e); }

    /* ===== MODULE: kimbacat ===== */
    try {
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

    } catch (e) { console.warn("module kimbacat failed", e); }

    /* ===== MODULE: distros ===== */
    try {
// ===== Nexus distros module: Dragora, Ubuntu, Steam Engine, Godot Engine =====
// Loads after kimbacat.js. Overrides APPS.godot (the older 2D physics toy is kept as APPS.godot_physics).
(function () {
  const g$ = (id) => document.getElementById(id);
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = (f, d, tp, v) => { try { M_.t(f, d || 0.06, tp || 'square', v || 0.02); } catch (_) {} };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&' + 'amp;', '<': '&' + 'lt;', '>': '&' + 'gt;', '"': '&' + 'quot;', "'": '&' + '#39;' }[c]));
  const addCleanup = (fn) => { const prev = cl; cl = () => { try { fn(); } catch (_) {} if (prev) { try { prev(); } catch (_) {} } }; };
  const dl = (name, data, mime) => {
    try {
      const b = new Blob([data], { type: mime || 'text/plain' });
      const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 3000);
    } catch (_) { alert('Download is not available in this browser.'); }
  };
  const getJSON = async (url, ms) => {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = setTimeout(() => { try { ctl && ctl.abort(); } catch (_) {} }, ms || 12000);
    try { const r = await fetch(url, ctl ? { signal: ctl.signal } : {}); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(t); }
  };
  const SCRIPTS = {};
  const loadScript = (src) => SCRIPTS[src] || (SCRIPTS[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    const to = setTimeout(() => { delete SCRIPTS[src]; rej(new Error('timed out')); }, 60000);
    s.onload = () => { clearTimeout(to); res(); };
    s.onerror = () => { clearTimeout(to); delete SCRIPTS[src]; rej(new Error('could not download ' + src.split('/').pop())); };
    document.head.appendChild(s);
  }));
  // Shared Python runtime (Pyodide). Reuses an already-loaded loader from another module if present.
  const loadPy = () => window.NX_PYODIDE || (window.NX_PYODIDE = (async () => {
    if (typeof window.loadPyodide !== 'function') await loadScript('https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js');
    return await window.loadPyodide();
  })().catch(e => { window.NX_PYODIDE = null; throw e; }));

  // Tiny terminal widget: output div + input line, with history.
  const mkTerm = (outId, inId, onLine) => {
    const out = g$(outId), inp = g$(inId), hist = []; let hi = 0;
    const print = (txt, color) => {
      if (!out) return;
      const d = document.createElement('div'); d.style.whiteSpace = 'pre-wrap'; d.style.wordBreak = 'break-word';
      if (color) d.style.color = color; d.textContent = txt; out.appendChild(d);
      while (out.childNodes.length > 600) out.removeChild(out.firstChild);
      out.scrollTop = out.scrollHeight;
    };
    if (inp) inp.onkeydown = (e) => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; if (v.trim()) { hist.push(v); hi = hist.length; } try { onLine(v); } catch (er) { print(String(er && er.message || er), '#f87171'); } }
      else if (e.key === 'ArrowUp') { if (hi > 0) { hi--; inp.value = hist[hi] || ''; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') { if (hi < hist.length) { hi++; inp.value = hist[hi] || ''; } e.preventDefault(); }
      else if (e.key === 'l' && e.ctrlKey) { out.innerHTML = ''; e.preventDefault(); }
    };
    return { print, clear: () => { if (out) out.innerHTML = ''; }, focus: () => { try { inp && inp.focus(); } catch (_) {} } };
  };
  // Python REPL glue shared by the Ubuntu terminal
  const pyRun = async (src, print) => {
    const py = await loadPy();
    py.setStdout({ batched: s => print(s, '#e5e7eb') });
    py.setStderr({ batched: s => print(s, '#f87171') });
    try {
      py.globals.set('__nx_src', src);
      await py.runPythonAsync("exec(compile(__nx_src, '<stdin>', 'single'))");
    } catch (e) {
      const m = String(e && e.message || e).trim().split('\n'); print(m[m.length - 1], '#f87171');
    }
  };

  /* =====================================================================
     1) DRAGORA GNU/Linux-Libre
     ===================================================================== */
  // Simulated repository (sample data, not the live Dragora package tree).
  const DG_PKGS = [
    ['linux-libre', 'kernel', 'Linux-libre kernel: Linux with non-free blobs removed'],
    ['musl', 'libs', 'Lightweight, standards-conforming C library'],
    ['libressl', 'libs', 'TLS/crypto stack forked from OpenSSL by OpenBSD'],
    ['mksh', 'shells', 'MirBSD Korn Shell, a small POSIX shell'],
    ['bash', 'shells', 'GNU Bourne-Again SHell'],
    ['coreutils', 'base', 'GNU core utilities (ls, cp, mv, ...)'],
    ['sysvinit', 'base', 'SysV-style init (used since Dragora 3.0 Beta 2)'],
    ['perp', 'base', 'Persistent process supervisor for system daemons'],
    ['scron', 'base', 'Simple cron daemon'],
    ['pkgconf', 'devel', 'pkg-config compatible library metadata tool'],
    ['gcc', 'devel', 'GNU Compiler Collection'],
    ['binutils', 'devel', 'GNU assembler, linker and binary tools'],
    ['make', 'devel', 'GNU Make build tool'],
    ['qi', 'base', 'Dragora package manager (install, remove, upgrade, build)'],
    ['graft', 'base', 'Manages packages under a single directory hierarchy via symlinks'],
    ['tde', 'desktop', 'Trinity Desktop Environment'],
    ['dwm', 'desktop', 'Dynamic window manager from suckless.org'],
    ['twm', 'desktop', 'Tab Window Manager for X11'],
    ['xorg-server', 'desktop', 'X Window System display server'],
    ['emacs', 'editors', 'GNU Emacs, the extensible editor'],
    ['nano', 'editors', 'GNU nano, small terminal text editor'],
    ['lynx', 'net', 'Text-mode web browser'],
    ['wget', 'net', 'GNU Wget network downloader'],
    ['openssh', 'net', 'Secure shell client and server'],
    ['gimp', 'graphics', 'GNU Image Manipulation Program'],
    ['lzip', 'base', 'Lossless compressor; Dragora packages are .tlz (tar.lz)']
  ];
  const DG_BASE = ['linux-libre', 'musl', 'mksh', 'coreutils', 'sysvinit', 'perp', 'qi', 'graft', 'lzip'];
  const dgState = () => lsGet('nx_dragora_pkgs', DG_BASE.slice());
  let dgTerm = null, dgSel = '';
  const dgPkg = (n) => DG_PKGS.find(p => p[0] === n);
  window.dgRenderPkgs = function () {
    const box = g$('dg-pkgs'); if (!box) return;
    const q = ((g$('dg-q') || {}).value || '').toLowerCase(), cat = (g$('dg-cat') || {}).value || '';
    const inst = dgState();
    const rows = DG_PKGS.filter(p => (!cat || p[1] === cat) && (!q || (p[0] + ' ' + p[2]).toLowerCase().indexOf(q) >= 0));
    box.innerHTML = rows.map(p => {
      const on = inst.indexOf(p[0]) >= 0;
      return "<div class='flex items-center gap-2 px-2 py-1 border-b border-[#3a2a4a] hover:bg-[#2a1d36]'><span class='w-4'>" + (on ? '✔' : '·') + "</span><b class='w-24 font-mono text-[#f0c674]'>" + esc(p[0]) + "</b><span class='w-16 text-[10px] text-[#b294bb]'>" + p[1] + "</span><span class='flex-1 text-[11px] text-slate-300'>" + esc(p[2]) + "</span><button class='px-2 py-0.5 rounded text-[10px] font-bold " + (on ? 'bg-red-800' : 'bg-[#6b3fa0]') + " text-white' onclick='dgToggle(\"" + p[0] + "\")'>" + (on ? 'Remove' : 'Install') + "</button></div>";
    }).join('') || "<div class='p-2 text-slate-400'>No packages match.</div>";
    const c = g$('dg-count'); if (c) c.textContent = inst.length + ' installed / ' + DG_PKGS.length + ' in simulated repo';
  };
  const dgInstall = (n, print) => {
    const p = dgPkg(n); if (!p) { print('qi: ' + n + ': package not found in local repository', '#f87171'); return false; }
    const s = dgState(); if (s.indexOf(n) >= 0) { print('qi: ' + n + ' is already installed', '#fbbf24'); return false; }
    print('Installing ' + n + '.tlz ...', '#8abeb7'); print('  -> Decompressing into /usr/pkg/' + n); print('  -> graft -i ' + n + ' (linking into /usr)');
    s.push(n); lsSet('nx_dragora_pkgs', s); xp(5, 'Dragora: installed ' + n); beep([660, 880]); return true;
  };
  const dgRemove = (n, print) => {
    const s = dgState(), i = s.indexOf(n);
    if (i < 0) { print('qi: ' + n + ' is not installed', '#f87171'); return false; }
    if (n === 'qi' || n === 'linux-libre' || n === 'musl') { print('qi: refusing to remove essential package ' + n, '#f87171'); return false; }
    print('Removing ' + n + ' ...', '#8abeb7'); print('  -> graft -d ' + n + ' (unlinking from /usr)'); print('  -> rm -rf /usr/pkg/' + n);
    s.splice(i, 1); lsSet('nx_dragora_pkgs', s); beep([440, 330]); return true;
  };
  window.dgToggle = function (n) {
    const pr = dgTerm ? dgTerm.print : () => {};
    if (dgState().indexOf(n) >= 0) dgRemove(n, pr); else dgInstall(n, pr);
    dgRenderPkgs(); say(n + ' ' + (dgState().indexOf(n) >= 0 ? 'installed' : 'removed'));
  };
  window.dgTab = function (t) {
    ['info', 'pkgs', 'shell'].forEach(k => { const e = g$('dg-p-' + k), b = g$('dg-t-' + k); if (e) e.style.display = k === t ? '' : 'none'; if (b) b.className = 'px-3 py-1 rounded-t text-xs font-bold ' + (k === t ? 'bg-[#1d1426] text-[#f0c674]' : 'bg-[#3a2a4a] text-slate-300'); });
    if (t === 'pkgs') dgRenderPkgs(); if (t === 'shell' && dgTerm) dgTerm.focus();
  };
  window.dgLoadInfo = async function () {
    const box = g$('dg-wiki'); if (!box) return;
    box.textContent = 'Fetching summary from Wikipedia…';
    try {
      const d = await getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/Dragora_GNU%2FLinux-Libre');
      box.innerHTML = '<p>' + esc(d.extract || '') + "</p><p class='text-[10px] text-slate-400 mt-1'>Source: Wikipedia (CC BY-SA). <a class='underline text-[#81a2be]' target='_blank' rel='noopener' href='" + esc((d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page) || 'https://en.wikipedia.org/wiki/Dragora_GNU/Linux-Libre') + "'>Read more</a></p>";
    } catch (_) {
      box.innerHTML = "<p>Dragora is an independent GNU/Linux distribution written from scratch, made only of free software and built on the Linux-libre kernel. The Free Software Foundation lists it as a fully free distribution. (Offline: showing the built-in summary.)</p>";
    }
  };
  const dgShell = (line) => {
    const pr = dgTerm.print, a = line.trim().split(/\s+/), c = a[0] || '';
    pr('root@dragora:~# ' + line, '#b5bd68');
    if (!c) return;
    if (c === 'help') return pr('Commands: qi <install|remove|upgrade|extract|create|build|order|warn> ...\n  (simulator extras: qi list, qi search <word>, qi info <pkg>)\n  graft -i|-d <pkg>, ls [/usr/pkg], uname -a, cat /etc/os-release, neofetch, clear, help');
    if (c === 'clear') return dgTerm.clear();
    if (c === 'uname') return pr('Linux dragora 5.x-gnu #1 SMP x86_64 GNU/Linux   (simulated)');
    if (c === 'cat' && a[1] === '/etc/os-release') return pr('NAME="Dragora GNU/Linux-Libre"\nVERSION="3.0 Beta 2 (simulated)"\nID=dragora\nHOME_URL="https://dragora.org/"');
    if (c === 'ls') return pr(a[1] === '/usr/pkg' ? dgState().join('  ') : 'Desktop  src  .profile  .mkshrc');
    if (c === 'neofetch') return pr('   /\\_/\\     root@dragora\n  ( o.o )    OS: Dragora GNU/Linux-Libre (simulated)\n   > ^ <     Kernel: Linux-libre\n  /|   |\\    Init: SysV init + perp\n             Shell: mksh   Libc: musl\n             Packages: ' + dgState().length + ' (qi)', '#b294bb');
    if (c === 'graft') { const n = a[2]; if (!n) return pr('usage: graft -i|-d <package>'); return a[1] === '-d' ? dgRemove(n, pr) : dgInstall(n, pr), dgRenderPkgs(); }
    if (c !== 'qi') return pr('mksh: ' + c + ': not found', '#f87171');
    const sub = a[1] || '', args = a.slice(2).map(x => x.replace(/\.tlz$/, '').replace(/^.*\//, '').replace(/[_-]\d.*$/, ''));
    if (!sub || sub === '-h' || sub === '--help') return pr('Usage: qi COMMAND [OPTION...] [FILE]...\n  install   install packages (.tlz)\n  remove    remove packages\n  upgrade   upgrade or reinstall packages\n  extract   extract a package for inspection\n  create    create a .tlz package from a directory\n  build     build packages from recipe files\n  order     resolve build order from .order files\n  warn      warn about files that will be installed');
    if (sub === 'list') return pr(dgState().map(n => n.padEnd(14) + (dgPkg(n) || ['', '', ''])[2]).join('\n'));
    if (sub === 'search') { const q = (a[2] || '').toLowerCase(); const r = DG_PKGS.filter(p => (p[0] + p[2]).toLowerCase().indexOf(q) >= 0); return pr(r.length ? r.map(p => (dgState().indexOf(p[0]) >= 0 ? '[i] ' : '    ') + p[0].padEnd(14) + p[2]).join('\n') : 'no matches'); }
    if (sub === 'info') { const p = dgPkg(args[0]); return pr(p ? 'Name: ' + p[0] + '\nCategory: ' + p[1] + '\nDescription: ' + p[2] + '\nInstalled: ' + (dgState().indexOf(p[0]) >= 0 ? 'yes' : 'no') : 'qi: no such package'); }
    if (!args.length) return pr('qi ' + sub + ': missing package argument', '#f87171');
    if (sub === 'install') { args.forEach(n => dgInstall(n, pr)); return dgRenderPkgs(); }
    if (sub === 'remove') { args.forEach(n => dgRemove(n, pr)); return dgRenderPkgs(); }
    if (sub === 'upgrade') { args.forEach(n => { if (!dgPkg(n)) return pr('qi: ' + n + ': not found', '#f87171'); if (dgState().indexOf(n) < 0) dgInstall(n, pr); else pr('Upgrading ' + n + ' ... graft relinked, done.', '#8abeb7'); }); return dgRenderPkgs(); }
    if (sub === 'extract') return args.forEach(n => pr('Extracting ' + n + '.tlz into ./' + n + '/ (simulated)'));
    if (sub === 'create') return args.forEach(n => pr('Creating ' + n + '.tlz from /usr/pkg/' + n + ' ... ' + n + '.tlz.sha256 written (simulated)'));
    if (sub === 'build') return args.forEach(n => { pr('Building from recipe ' + n + ' ...'); pr('  ./configure && make && make install DESTDIR=...'); pr('  Package created: ' + n + '.tlz (simulated)', '#b5bd68'); });
    if (sub === 'order') return pr('Build order: ' + args.join(' -> '));
    if (sub === 'warn') return args.forEach(n => pr('Files from ' + n + '.tlz that would be installed: /usr/pkg/' + n + '/...'));
    pr('qi: unknown command ' + sub, '#f87171');
  };
  APPS.dragora = {
    l: 'Dragora', t: 'Dragora GNU/Linux-Libre',
    h: `<div class='flex flex-col text-xs text-slate-200 bg-[#1d1426] rounded border border-[#6b3fa0] overflow-hidden' style='min-height:420px'>
      <div class='flex items-center gap-2 px-2 py-1 bg-gradient-to-r from-[#3b1f5c] to-[#6b3fa0]'><span class='text-lg' aria-hidden='true'>🐉</span><b class='text-[#f0c674]'>Dragora GNU/Linux-Libre</b><span class='text-[10px] text-purple-200'>100% free software • Linux-libre • qi + graft</span></div>
      <div class='flex gap-1 px-2 pt-1 bg-[#2a1d36]' role='tablist'>
        <button id='dg-t-info' class='px-3 py-1 rounded-t text-xs font-bold' onclick='dgTab("info")'>About</button>
        <button id='dg-t-pkgs' class='px-3 py-1 rounded-t text-xs font-bold' onclick='dgTab("pkgs")'>Packages</button>
        <button id='dg-t-shell' class='px-3 py-1 rounded-t text-xs font-bold' onclick='dgTab("shell")'>Terminal (qi)</button>
      </div>
      <div id='dg-p-info' class='p-3 flex flex-col gap-2'>
        <div id='dg-wiki' class='leading-relaxed'></div>
        <ul class='list-disc pl-5 text-[11px] text-slate-300'>
          <li>Independent distribution written from scratch (not a fork of another distro); some similarities with Slackware; KISS philosophy.</li>
          <li>Ships only free software and the Linux-libre kernel; endorsed by the Free Software Foundation.</li>
          <li><b>qi</b> is its package manager: it installs, removes, upgrades, extracts, creates and builds <code>.tlz</code> packages; <b>graft</b> links each package from its own directory into the system.</li>
          <li>SysV init plus perp for supervising daemons (no systemd); lightweight options such as musl libc, LibreSSL, mksh, scron, pkgconf, dwm and twm; Trinity desktop.</li>
          <li>Latest release on record: 3.0 Beta 2 (April 2023); Wikipedia describes the project as dormant.</li>
        </ul>
        <div class='flex gap-2'><button class='px-2 py-1 rounded bg-[#6b3fa0] text-white font-bold' onclick='dgLoadInfo()'>↻ Refresh summary</button><a class='px-2 py-1 rounded bg-[#3a2a4a] text-white' href='https://dragora.org/' target='_blank' rel='noopener'>dragora.org ↗</a></div>
        <p class='text-[10px] text-slate-400'>The package list and terminal in this window are a simulation for learning qi; nothing is downloaded or installed.</p>
      </div>
      <div id='dg-p-pkgs' class='p-2 flex flex-col gap-1' style='display:none'>
        <div class='flex gap-1 items-center'><input id='dg-q' class='flex-1 px-1 py-0.5 bg-[#120c18] border border-[#6b3fa0] text-white rounded' placeholder='Search packages' aria-label='Search packages' oninput='dgRenderPkgs()'/>
          <select id='dg-cat' class='bg-[#120c18] border border-[#6b3fa0] text-white rounded' aria-label='Category' onchange='dgRenderPkgs()'><option value=''>All</option><option>base</option><option>kernel</option><option>libs</option><option>shells</option><option>devel</option><option>desktop</option><option>editors</option><option>net</option><option>graphics</option></select></div>
        <div id='dg-pkgs' class='overflow-auto border border-[#3a2a4a] rounded' style='max-height:300px'></div>
        <div id='dg-count' class='text-[10px] text-slate-400'></div>
      </div>
      <div id='dg-p-shell' class='p-2 flex flex-col gap-1' style='display:none'>
        <div id='dg-out' role='log' aria-live='polite' class='font-mono text-[11px] bg-black text-slate-200 p-2 rounded overflow-auto' style='height:300px'></div>
        <div class='flex items-center gap-1 font-mono bg-black rounded px-2 py-1'><span class='text-[#b5bd68]'>root@dragora:~#</span><input id='dg-in' class='flex-1 bg-black text-white outline-none' aria-label='Dragora shell command' autocomplete='off' spellcheck='false'/></div>
      </div>
    </div>`,
    mount() {
      dgTerm = mkTerm('dg-out', 'dg-in', dgShell);
      dgTerm.print('Dragora GNU/Linux-Libre (simulated shell). Type "help" or "qi --help".', '#b294bb');
      dgTab('info'); dgLoadInfo();
      addCleanup(() => { dgTerm = null; });
    }
  };

  /* =====================================================================
     2) UBUNTU (Yaru-styled window; real v86 VM or simulated bash)
     ===================================================================== */
  const V86_JS = 'https://cdn.jsdelivr.net/npm/v86@0.5.494/build/libv86.js';
  const V86_WASM = 'https://cdn.jsdelivr.net/npm/v86@0.5.494/build/v86.wasm';
  const V86_BIOS = 'https://cdn.jsdelivr.net/gh/copy/v86@3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios/seabios.bin';
  const V86_VGA = 'https://cdn.jsdelivr.net/gh/copy/v86@3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios/vgabios.bin';
  // Buildroot Linux bzImage (4.8 MB) served with Access-Control-Allow-Origin: * via GitHub LFS media host (pinned commit).
  const V86_KERNEL = 'https://media.githubusercontent.com/media/mbledkowski/hoggium/5b192cb56cc424a21e3034c3209cb0f93f75a341/frontend/src/scenes/terminal/assets/buildroot-bzimage.bin';
  const UB_LOCAL = {
    htop: 'interactive process viewer', vim: 'Vi IMproved - enhanced vi editor', nano: 'small, friendly text editor', git: 'fast, scalable, distributed revision control system',
    curl: 'command line tool for transferring data with URL syntax', python3: 'interactive high-level object-oriented language', gcc: 'GNU C compiler',
    nodejs: 'evented I/O for V8 javascript', neofetch: 'shows Linux system information with distribution logo', tree: 'displays an indented directory tree',
    'build-essential': 'Informational list of build-essential packages', ffmpeg: 'Tools for transcoding, streaming and playing of multimedia files', gimp: 'GNU Image Manipulation Program',
    vlc: 'multimedia player and streamer', sqlite3: 'Command line interface for SQLite 3', openssh_server: 'secure shell (SSH) server', cowsay: 'configurable talking cow', sl: 'Correct you if you type sl by mistake'
  };
  const UB = { cwd: '/home/nexus', py: false, pyBuf: [], vm: null, vmMode: false, sbuf: '', sraf: 0 };
  const ubFS = () => lsGet('nx_ubuntu_fs', { '/home/nexus': 'dir', '/home/nexus/Documents': 'dir', '/home/nexus/notes.txt': 'Welcome to the Nexus Ubuntu terminal.\nTry: apt search htop, python3, vm' });
  const ubInst = () => lsGet('nx_ubuntu_pkgs', ['bash', 'coreutils', 'python3', 'nano', 'curl']);
  let ubTerm = null;
  const ubPath = (p) => {
    if (!p || p === '~') return '/home/nexus';
    let s = p.indexOf('/') === 0 ? p : (p.indexOf('~/') === 0 ? '/home/nexus/' + p.slice(2) : UB.cwd + '/' + p);
    const out = []; s.split('/').forEach(x => { if (!x || x === '.') return; if (x === '..') out.pop(); else out.push(x); });
    return '/' + out.join('/');
  };
  const ubPrompt = () => { const e = g$('ub-ps'); if (e) e.textContent = UB.vmMode ? '' : UB.py ? (UB.pyBuf.length ? '...' : '>>>') : 'nexus@ubuntu:' + UB.cwd.replace('/home/nexus', '~') + '$'; };
  const ubApt = async (a, sudo) => {
    const pr = ubTerm.print, sub = a[1] || '', names = a.slice(2).filter(x => x.charAt(0) !== '-');
    const needRoot = ['install', 'remove', 'purge', 'update', 'upgrade', 'autoremove'].indexOf(sub) >= 0;
    if (needRoot && !sudo) return pr('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?', '#f87171');
    if (sub === 'update') { ['Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease', 'Hit:2 http://security.ubuntu.com/ubuntu noble-security InRelease', 'Reading package lists... Done', 'All packages are up to date. (simulated)'].forEach(l => pr(l)); return; }
    if (sub === 'upgrade') return pr('Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded. (simulated)');
    if (sub === 'list') return pr('Listing... Done\n' + ubInst().map(n => n + '/noble,now amd64 [installed]').join('\n'));
    if (sub === 'install') {
      if (!names.length) return pr('E: No packages specified');
      const s = ubInst();
      names.forEach(n => {
        if (s.indexOf(n) >= 0) return pr(n + ' is already the newest version.');
        pr('Reading package lists... Done\nBuilding dependency tree... Done\nThe following NEW packages will be installed:\n  ' + n + '\nSetting up ' + n + ' ... (simulated)', '#a3e635');
        s.push(n);
      });
      lsSet('nx_ubuntu_pkgs', s); xp(5, 'Ubuntu: apt install'); return;
    }
    if (sub === 'remove' || sub === 'purge') { const s = ubInst().filter(n => names.indexOf(n) < 0); lsSet('nx_ubuntu_pkgs', s); return pr('Removing ' + names.join(' ') + ' ... (simulated)'); }
    if (sub === 'search' || sub === 'show') {
      const q = names.join(' '); if (!q) return pr('E: You must give at least one search pattern');
      const loc = Object.keys(UB_LOCAL).filter(k => (k + ' ' + UB_LOCAL[k]).indexOf(q.toLowerCase()) >= 0);
      if (loc.length) pr('Sorting... Done\nFull Text Search... Done\n' + loc.map(k => k.replace('_', '-') + '/noble amd64\n  ' + UB_LOCAL[k]).join('\n\n'));
      pr('Looking up "' + q + '" on Wikipedia (the Ubuntu archive has no browser-readable API)…', '#94a3b8');
      try {
        const d = await getJSON('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=3&srsearch=' + encodeURIComponent(q + ' software'));
        const hits = (d.query && d.query.search) || [];
        pr(hits.length ? hits.map(h => '• ' + h.title + ': ' + h.snippet.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"')).join('\n') : 'No encyclopedia entries found.', '#e5e7eb');
      } catch (_) { if (!loc.length) pr('Offline: no local match for "' + q + '".', '#fbbf24'); }
      return;
    }
    pr('apt 2.7 (amd64) simulated\nUsage: apt [list|search|show|install|remove|update|upgrade]');
  };
  const ubBash = async (line) => {
    const pr = ubTerm.print;
    let a = line.trim().split(/\s+/), sudo = false;
    if (a[0] === 'sudo') { sudo = true; a = a.slice(1); }
    const c = a[0] || '', fs = ubFS();
    if (!c) return;
    if (c === 'help') return pr('Simulated bash. Commands: ls cd pwd cat echo touch mkdir rm whoami uname lsb_release date clear history neofetch\n  apt [search|show|install|remove|list|update|upgrade] (use sudo to change)\n  python3 [-c "code"]   real Python 3 (Pyodide) — exit() to leave\n  vm                    boot a real Linux VM (v86, ~7 MB download)');
    if (c === 'clear') return ubTerm.clear();
    if (c === 'pwd') return pr(UB.cwd);
    if (c === 'whoami') return pr(sudo ? 'root' : 'nexus');
    if (c === 'date') return pr(new Date().toString());
    if (c === 'uname') return pr(a[1] === '-a' ? 'Linux ubuntu 6.8.0-nexus #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux (simulated)' : 'Linux');
    if (c === 'lsb_release') return pr('Distributor ID: Ubuntu\nDescription:    Ubuntu 24.04 LTS (simulated)\nRelease:        24.04\nCodename:       noble');
    if (c === 'echo') return pr(line.replace(/^\s*(sudo\s+)?echo\s?/, '').replace(/^["']|["']$/g, ''));
    if (c === 'neofetch') return pr('            .-/+oossssoo+/-.          nexus@ubuntu\n        :+ssssssssssssssssss+:        OS: Ubuntu 24.04 LTS (simulated)\n     -+ssssssssssssssssssyyssss+-     Shell: bash\n   .ossssssssssssssssssdMMMNysssso.   DE: GNOME (Yaru)\n  /ssssssssssshdmmNNmmyNMMMMhssssss/  Packages: ' + ubInst().length + ' (apt)', '#E95420');
    if (c === 'ls') { const d = ubPath(a[1] || '.'); if (fs[d] !== 'dir') return pr('ls: cannot access ' + (a[1] || '.') + ': Not a directory', '#f87171'); const kids = Object.keys(fs).filter(k => k !== d && k.indexOf(d === '/' ? '/' : d + '/') === 0 && k.slice(d.length + 1).indexOf('/') < 0); return pr(kids.map(k => k.split('/').pop() + (fs[k] === 'dir' ? '/' : '')).join('  ')); }
    if (c === 'cd') { const d = ubPath(a[1]); if (fs[d] !== 'dir') return pr('bash: cd: ' + a[1] + ': No such file or directory', '#f87171'); UB.cwd = d; return ubPrompt(); }
    if (c === 'cat') { const f = ubPath(a[1]); return fs[f] && fs[f] !== 'dir' ? pr(fs[f]) : pr('cat: ' + (a[1] || '') + ': No such file', '#f87171'); }
    if (c === 'touch' || c === 'mkdir') { a.slice(1).forEach(n => { const p = ubPath(n); if (!fs[p]) fs[p] = c === 'mkdir' ? 'dir' : ''; }); lsSet('nx_ubuntu_fs', fs); return; }
    if (c === 'rm') { a.slice(1).filter(x => x.charAt(0) !== '-').forEach(n => { const p = ubPath(n); Object.keys(fs).forEach(k => { if (k === p || k.indexOf(p + '/') === 0) delete fs[k]; }); }); lsSet('nx_ubuntu_fs', fs); return; }
    if (c === 'apt' || c === 'apt-get') return ubApt(a, sudo);
    if (c === 'vm') return ubBootVM();
    if (c === 'python3' || c === 'python') {
      const m = line.match(/-c\s+(["'])([\s\S]*)\1\s*$/);
      if (m) { pr('Loading Python…', '#94a3b8'); try { await pyRun(m[2], pr); } catch (e) { pr('python3: runtime unavailable (' + e.message + ')', '#f87171'); } return; }
      pr('Loading Python 3 (Pyodide, ~10 MB first time)…', '#94a3b8');
      try { const py = await loadPy(); pr('Python ' + py.runPython('import sys; sys.version.split()[0]') + ' (Pyodide) on Nexus Ubuntu\nType exit() to return to bash.'); UB.py = true; UB.pyBuf = []; ubPrompt(); }
      catch (e) { pr('python3: could not download the Python runtime (offline?)', '#f87171'); }
      return;
    }
    if (UB_LOCAL[c.replace('-', '_')] || ubInst().indexOf(c) >= 0) { if (ubInst().indexOf(c) >= 0) return pr(c + ': installed (simulated package; it has no interactive program in this terminal). Use "vm" for a real Linux shell.', '#fbbf24'); }
    if (UB_LOCAL[c] && ubInst().indexOf(c) < 0) return pr("Command '" + c + "' not found, but can be installed with:\nsudo apt install " + c);
    pr(c + ': command not found', '#f87171');
  };
  const ubLine = async (line) => {
    if (UB.vmMode && UB.vm) { try { UB.vm.serial0_send(line + '\n'); } catch (_) {} return; }
    if (UB.py) {
      ubTerm.print((UB.pyBuf.length ? '... ' : '>>> ') + line, '#fcd34d');
      if (/^\s*(exit|quit)\(\)\s*$/.test(line)) { UB.py = false; UB.pyBuf = []; return ubPrompt(); }
      if (UB.pyBuf.length || /:\s*$/.test(line)) { if (line.trim()) { UB.pyBuf.push(line); return ubPrompt(); } }
      const src = UB.pyBuf.length ? UB.pyBuf.join('\n') + '\n' : line; UB.pyBuf = []; ubPrompt();
      if (src.trim()) await pyRun(src, ubTerm.print);
      return;
    }
    ubTerm.print('nexus@ubuntu:' + UB.cwd.replace('/home/nexus', '~') + '$ ' + line, '#8ae234');
    await ubBash(line); ubPrompt();
  };
  const ubSerialFlush = () => {
    UB.sraf = 0; const o = g$('ub-out'); if (!o || !UB.sbuf) return;
    let t = UB.sbuf.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, ''); UB.sbuf = '';
    let last = o.lastChild; if (!last || !last.dataset || last.dataset.vm !== '1') { last = document.createElement('div'); last.dataset.vm = '1'; last.style.whiteSpace = 'pre-wrap'; o.appendChild(last); }
    last.textContent = (last.textContent + t).slice(-20000); o.scrollTop = o.scrollHeight;
  };
  window.ubBootVM = async function () {
    if (!ubTerm) return;
    const pr = ubTerm.print;
    if (UB.vm) { UB.vmMode = true; ubPrompt(); return pr('VM already running. Type into the prompt; use "Leave VM" to return.', '#94a3b8'); }
    const st = g$('ub-vmstat'); const set = (t) => { if (st) st.textContent = t; };
    // Coordinate with another module that may expose a shared VM.
    try {
      if (window.GUNDAM && GUNDAM.vm) {
        const f = typeof GUNDAM.vm === 'function' ? GUNDAM.vm : (GUNDAM.vm.boot || GUNDAM.vm.start);
        if (typeof f === 'function') {
          const h = await f.call(GUNDAM.vm, { container: g$('ub-screen'), onOutput: (s) => { UB.sbuf += s; if (!UB.sraf) UB.sraf = requestAnimationFrame(ubSerialFlush); } });
          if (h && typeof h.serial0_send === 'function') { UB.vm = h; UB.vmMode = true; set('VM: shared GUNDAM VM'); ubPrompt(); return pr('Attached to the shared GUNDAM VM.', '#a3e635'); }
        }
      }
    } catch (_) {}
    pr('Booting a real x86 Linux VM in your browser (v86 emulator + Buildroot kernel, ~7 MB)…', '#94a3b8');
    pr('Note: this is a tiny Buildroot Linux, not full Ubuntu. apt is not available inside it.', '#94a3b8');
    set('VM: downloading…');
    try {
      await loadScript(V86_JS);
      if (typeof window.V86 !== 'function' && typeof window.V86Starter !== 'function') throw new Error('v86 did not load');
      const Ctor = window.V86 || window.V86Starter;
      const vm = new Ctor({
        wasm_path: V86_WASM, memory_size: 64 * 1024 * 1024, vga_memory_size: 2 * 1024 * 1024,
        screen_container: g$('ub-screen'), bios: { url: V86_BIOS }, vga_bios: { url: V86_VGA }, bzimage: { url: V86_KERNEL },
        cmdline: 'tsc=reliable mitigations=off random.trust_cpu=on console=ttyS0', autostart: true, disable_keyboard: true, disable_mouse: true, disable_speaker: true
      });
      UB.vm = vm; UB.vmMode = true; ubPrompt(); set('VM: booting…');
      vm.add_listener('serial0-output-byte', (b) => { UB.sbuf += String.fromCharCode(b); if (!UB.sraf) UB.sraf = requestAnimationFrame(ubSerialFlush); });
      vm.add_listener('emulator-ready', () => { set('VM: running (serial console)'); xp(25, 'Booted a real Linux VM'); say('Linux virtual machine running'); });
    } catch (e) {
      UB.vm = null; UB.vmMode = false; ubPrompt(); set('VM: unavailable, using simulated bash');
      pr('Could not start the VM (' + (e && e.message || e) + '). The simulated bash is still here.', '#f87171');
    }
  };
  window.ubLeaveVM = function () { UB.vmMode = false; ubPrompt(); if (ubTerm) ubTerm.print('[Back in simulated bash. The VM keeps running; type "vm" to return.]', '#94a3b8'); };
  window.ubCtrlC = function () { if (UB.vm && UB.vmMode) { try { UB.vm.serial0_send('\x03'); } catch (_) {} } else { UB.py = false; UB.pyBuf = []; if (ubTerm) ubTerm.print('^C', '#f87171'); ubPrompt(); } };
  window.ubToggleScreen = function () { const s = g$('ub-screen'); if (s) s.style.display = s.style.display === 'none' ? 'block' : 'none'; };
  window.ubClear = function () { if (ubTerm) ubTerm.clear(); };
  window.ubPython = function () { const i = g$('ub-in'); if (i) { i.value = 'python3'; } ubLine('python3'); if (i) i.value = ''; };
  APPS.ubuntu = {
    l: 'Ubuntu', t: 'Ubuntu — Terminal',
    h: `<div class='flex flex-col text-xs rounded-lg overflow-hidden border border-[#2c2c2c] shadow-lg' style='font-family:Ubuntu,"Segoe UI",Cantarell,sans-serif;min-height:430px;background:#300a24'>
      <div class='flex flex-wrap items-center gap-2 px-2 py-1 bg-[#2c2c2c] text-white'>
        <span class='w-5 h-5 rounded-full bg-[#E95420] flex items-center justify-center text-[10px] font-bold' aria-hidden='true'>◎</span>
        <b>nexus@ubuntu: ~</b><span id='ub-vmstat' class='text-[10px] text-slate-400 ml-2'>simulated bash</span>
        <span class='flex-1'></span>
        <button class='px-2 py-0.5 rounded bg-[#E95420] font-bold' onclick='ubBootVM()' title='Download and boot a real x86 Linux VM'>⚡ Boot real VM</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubLeaveVM()'>Leave VM</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubToggleScreen()'>VGA screen</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubPython()'>🐍 python3</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubCtrlC()'>Ctrl+C</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubClear()'>Clear</button>
      </div>
      <div id='ub-screen' style='display:none;background:#000;overflow:auto;max-height:260px'><div style='white-space:pre;font:12px monospace;line-height:14px;color:#ccc'></div><canvas style='display:none'></canvas></div>
      <div id='ub-out' role='log' aria-live='polite' class='flex-1 p-2 overflow-auto text-[12px] text-[#eeeeec]' style='font-family:"Ubuntu Mono",monospace;height:330px'></div>
      <div class='flex items-center gap-1 px-2 py-1' style='font-family:"Ubuntu Mono",monospace'><span id='ub-ps' class='text-[#8ae234] font-bold'></span><input id='ub-in' class='flex-1 bg-transparent text-[#eeeeec] outline-none' aria-label='Terminal input' autocomplete='off' spellcheck='false'/></div>
    </div>`,
    mount() {
      ubTerm = mkTerm('ub-out', 'ub-in', (l) => { ubLine(l); });
      ubTerm.print('Welcome to Ubuntu 24.04 LTS (GNU/Linux) — Nexus edition\n\n * This terminal is a simulated bash with apt and real Python 3.\n * Press "Boot real VM" (or type vm) to run an actual x86 Linux kernel in your browser.\n * Type help for commands.\n', '#eeeeec');
      UB.py = false; UB.pyBuf = []; UB.vmMode = false; ubPrompt(); ubTerm.focus();
      addCleanup(() => { try { if (UB.vm) { UB.vm.stop && UB.vm.stop(); UB.vm.destroy && UB.vm.destroy(); } } catch (_) {} UB.vm = null; UB.vmMode = false; if (UB.sraf) cancelAnimationFrame(UB.sraf); UB.sraf = 0; ubTerm = null; });
    }
  };

  /* =====================================================================
     3) STEAM ENGINE — game hub inspired by Valve's Steam
     ===================================================================== */
  const ST_KNOWN = ['solitaire', 'mines', 'pinball', 'pacman', 'pet', 'dueldex', 'beerpong', 'chess', 'snake', 'tetris', 'pong', 'breakout', 'invaders', 'doom', 'quake', 'kart', 'racer', 'g2048'];
  const ST_NOT = ['kimba', 'steam', 'godot', 'godot_physics', 'ue3', 'dragora', 'ubuntu', 'calc', 'paint', 'gamepad'];
  const stIsGame = (k) => {
    const a = APPS[k]; if (!a || ST_NOT.indexOf(k) >= 0) return false;
    if (a.cat === 'game' || a.category === 'game' || a.game) return true;
    if (ST_KNOWN.indexOf(k) >= 0) return true;
    return /\b(game|games|arcade|solitaire|mines|pinball|pac-?man|chess|snake|tetris|pong|breakout|invaders|duel|battle|racer|kart|platformer|puzzle|2048)\b/i.test(k + ' ' + a.l + ' ' + a.t);
  };
  const stIcon = (k, a) => { const s = (k + ' ' + a.t).toLowerCase(); return /solit|card|duel/.test(s) ? '🃏' : /mine/.test(s) ? '💣' : /pinball/.test(s) ? '🎯' : /pac/.test(s) ? '🟡' : /pet|navi|battle/.test(s) ? '🤖' : /chess/.test(s) ? '♟' : /race|kart/.test(s) ? '🏎' : /cat|kimba/.test(s) ? '🐱' : '🎮'; };
  const ST_ACH = [
    ['first', 'Hello, World', 'Launch your first game'],
    ['five', 'Regular', 'Launch games 5 times'],
    ['twenty', 'Dedicated', 'Launch games 20 times'],
    ['variety', 'Variety Pack', 'Play 3 different games'],
    ['tenmin', 'Time Well Spent', 'Accumulate 10 minutes of playtime'],
    ['hour', 'Marathon', 'Accumulate 1 hour of playtime'],
    ['store', 'Window Shopper', 'Browse the free-to-play store'],
    ['wish', 'Wishful Thinking', 'Add a game to your wishlist'],
    ['bigpic', 'Couch Mode', 'Open Big Picture mode'],
    ['social', 'Social Butterfly', 'Send a chat message to a friend']
  ];
  const stData = () => { const d = lsGet('nx_steam', null) || {}; d.play = d.play || {}; d.ach = d.ach || {}; d.wish = d.wish || []; return d; };
  const stSave = (d) => lsSet('nx_steam', d);
  const stUnlock = (id) => {
    const d = stData(); if (d.ach[id]) return; d.ach[id] = Date.now(); stSave(d);
    const a = ST_ACH.find(x => x[0] === id); if (!a) return;
    beep([523, 659, 784, 1046], 0.08, 'triangle', 0.03); xp(15, 'Achievement: ' + a[1]); say('Achievement unlocked: ' + a[1]);
    const t = document.createElement('div');
    t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;right:12px;bottom:48px;z-index:99999;background:linear-gradient(90deg,#1b2838,#2a475e);color:#c7d5e0;border:1px solid #66c0f4;padding:8px 12px;border-radius:4px;font:12px sans-serif;box-shadow:0 4px 16px #0008';
    t.textContent = '🏆 Achievement unlocked: ' + a[1] + ' — ' + a[2];
    document.body.appendChild(t); setTimeout(() => t.remove(), 4000);
  };
  const stCheckAch = () => {
    const d = stData(), games = Object.keys(d.play), launches = games.reduce((s, k) => s + (d.play[k].n || 0), 0), secs = games.reduce((s, k) => s + (d.play[k].s || 0), 0);
    if (launches >= 1) stUnlock('first'); if (launches >= 5) stUnlock('five'); if (launches >= 20) stUnlock('twenty');
    if (games.filter(k => d.play[k].n).length >= 3) stUnlock('variety');
    if (secs >= 600) stUnlock('tenmin'); if (secs >= 3600) stUnlock('hour');
  };
  const fmtTime = (s) => s < 60 ? Math.round(s) + ' sec' : s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' hrs';
  // Playtime tracking: wrap openApp so any launch of a game (from anywhere) is timed until its window closes.
  let stSession = null;
  const stEndSession = () => {
    if (!stSession) return; const s = stSession; stSession = null;
    const d = stData(), p = d.play[s.k] || { n: 0, s: 0 }; p.s = (p.s || 0) + Math.max(0, (Date.now() - s.t0) / 1000); d.play[s.k] = p; stSave(d); stCheckAch();
  };
  if (!window.__nxSteamWrapped && typeof window.openApp === 'function') {
    window.__nxSteamWrapped = true;
    const prevOpen = window.openApp;
    window.openApp = function (k) {
      const r = prevOpen.apply(this, arguments);
      try {
        if (APPS[k] && stIsGame(k)) {
          const d = stData(), p = d.play[k] || { n: 0, s: 0 }; p.n = (p.n || 0) + 1; p.last = Date.now(); d.play[k] = p; stSave(d);
          stSession = { k: k, t0: Date.now() }; addCleanup(stEndSession); stCheckAch();
        }
      } catch (_) {}
      return r;
    };
  }
  window.addEventListener('beforeunload', () => { try { stEndSession(); } catch (_) {} });

  let ST_STORE = null, stChatT = [];
  const ST_FRIENDS = [
    ['Gordon_F', 'In-Game: Nexus Pinball', '#90ba3c'], ['Alyx.V', 'Online', '#57cbde'], ['Chell', 'Online', '#57cbde'],
    ['NetNavi_MegaMan', 'In-Game: Nexus PET', '#90ba3c'], ['Kimba', 'Away', '#e6b450'], ['GLaDOS_bot', 'Offline', '#898989']
  ];
  const ST_REPLIES = ['gg!', 'Want to queue up later?', 'Did you beat my high score yet?', 'brb, grabbing snacks', 'The cake is a lie.', 'Just unlocked a new achievement 🏆', 'lol', 'Send me an invite when you launch it.'];
  window.stTab = function (t) {
    ['store', 'library', 'community', 'ach', 'about'].forEach(k => { const e = g$('st-p-' + k), b = g$('st-t-' + k); if (e) e.style.display = k === t ? '' : 'none'; if (b) b.style.color = k === t ? '#66c0f4' : '#dcdedf'; if (b) b.style.borderBottom = k === t ? '2px solid #66c0f4' : '2px solid transparent'; });
    if (t === 'library') stRenderLib(); if (t === 'ach') stRenderAch(); if (t === 'community') stRenderFriends(); if (t === 'store') { stLoadStore(); }
  };
  window.stRenderLib = function () {
    const box = g$('st-lib'); if (!box) return;
    const d = stData(), keys = Object.keys(APPS).filter(stIsGame);
    const sort = (g$('st-sort') || {}).value || 'name';
    keys.sort((a, b) => sort === 'time' ? ((d.play[b] || {}).s || 0) - ((d.play[a] || {}).s || 0) : sort === 'recent' ? ((d.play[b] || {}).last || 0) - ((d.play[a] || {}).last || 0) : String(APPS[a].t).localeCompare(String(APPS[b].t)));
    box.innerHTML = keys.map(k => {
      const a = APPS[k], p = d.play[k] || {};
      return "<div class='rounded overflow-hidden bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4] flex flex-col'><div class='h-20 flex items-center justify-center text-4xl bg-gradient-to-br from-[#2a475e] to-[#1b2838]' aria-hidden='true'>" + stIcon(k, a) + "</div><div class='p-1.5 flex flex-col gap-1'><b class='text-[#dcdedf] text-[11px] leading-tight'>" + esc(a.t) + "</b><span class='text-[10px] text-[#8f98a0]'>" + (p.s ? fmtTime(p.s) + ' on record' : 'Never played') + "</span><button class='rounded text-[11px] font-bold py-0.5 text-white' style='background:linear-gradient(90deg,#75b022,#588a1b)' onclick='stLaunch(\"" + k + "\")'>▶ PLAY</button></div></div>";
    }).join('') || "<div class='text-[#8f98a0] p-3'>No games found in this desktop yet.</div>";
    const c = g$('st-libcount'); if (c) c.textContent = keys.length + ' games';
  };
  window.stLaunch = function (k) { if (!APPS[k]) return; say('Launching ' + APPS[k].t); stExitBig(); openApp(k); };
  window.stRenderAch = function () {
    const box = g$('st-achl'); if (!box) return; const d = stData();
    const got = ST_ACH.filter(a => d.ach[a[0]]).length;
    box.innerHTML = "<div class='mb-2 text-[#dcdedf]'>" + got + ' of ' + ST_ACH.length + " achievements (" + Math.round(got * 100 / ST_ACH.length) + "%)<div class='h-2 bg-[#0e141b] rounded mt-1'><div class='h-2 rounded bg-[#66c0f4]' style='width:" + Math.round(got * 100 / ST_ACH.length) + "%'></div></div></div>" + ST_ACH.map(a => {
      const t = d.ach[a[0]];
      return "<div class='flex items-center gap-2 p-1.5 mb-1 rounded " + (t ? 'bg-[#2a475e]' : 'bg-[#16202d] opacity-60') + "'><span class='text-xl'>" + (t ? '🏆' : '🔒') + "</span><div class='flex-1'><b class='text-[#dcdedf]'>" + a[1] + "</b><div class='text-[10px] text-[#8f98a0]'>" + a[2] + "</div></div><span class='text-[10px] text-[#8f98a0]'>" + (t ? 'Unlocked ' + new Date(t).toLocaleDateString() : '') + "</span></div>";
    }).join('');
    const pt = g$('st-ptl'); if (pt) { const ks = Object.keys(d.play).filter(k => d.play[k].n); pt.innerHTML = ks.length ? ks.map(k => "<div class='flex justify-between'><span>" + esc(APPS[k] ? APPS[k].t : k) + "</span><span>" + fmtTime(d.play[k].s || 0) + ' • ' + d.play[k].n + " launches</span></div>").join('') : 'No playtime yet. Launch a game from the Library.'; }
  };
  window.stResetStats = function () { if (!confirm('Reset all Steam Engine playtime and achievements?')) return; lsSet('nx_steam', {}); stRenderAch(); stRenderLib(); };
  const stStoreRender = () => {
    const box = g$('st-store'); if (!box) return;
    if (!ST_STORE || !ST_STORE.items.length) return;
    const q = ((g$('st-q') || {}).value || '').toLowerCase(), gen = (g$('st-genre') || {}).value || '', d = stData();
    const items = ST_STORE.items.filter(i => (!q || i.title.toLowerCase().indexOf(q) >= 0) && (!gen || i.genre === gen)).slice(0, 60);
    box.innerHTML = items.map(i => "<div class='flex gap-2 p-1.5 rounded bg-[#16202d] hover:bg-[#2a475e] border border-transparent hover:border-[#66c0f4]'>" + (i.thumb ? "<img src='" + esc(i.thumb) + "' alt='' loading='lazy' class='w-28 h-16 object-cover rounded'/>" : '') + "<div class='flex-1 min-w-0'><b class='text-[#dcdedf] block truncate'>" + esc(i.title) + "</b><div class='text-[10px] text-[#8f98a0] truncate'>" + esc(i.desc) + "</div><div class='text-[10px] text-[#66c0f4]'>" + esc(i.genre) + ' • ' + esc(i.platform) + "</div></div><div class='flex flex-col gap-1 items-end'><span class='px-1 rounded text-[11px] font-bold bg-[#4c6b22] text-[#beee11]'>" + esc(i.price) + "</span><a class='px-2 py-0.5 rounded text-[10px] font-bold text-white bg-[#5c7e10]' href='" + esc(i.url) + "' target='_blank' rel='noopener'>Get ↗</a><button class='px-2 py-0.5 rounded text-[10px] text-[#c7d5e0] bg-[#3d4450]' onclick='stWish(" + i.id + ")'>" + (d.wish.indexOf(i.id) >= 0 ? '★ Wishlisted' : '☆ Wishlist') + "</button></div></div>").join('') || "<div class='p-2 text-[#8f98a0]'>No results.</div>";
    const c = g$('st-storesrc'); if (c) c.innerHTML = 'Listings from ' + ST_STORE.src + ' (opens in a new tab). Wishlist: ' + d.wish.length;
  };
  window.stStoreFilter = function () { stStoreRender(); };
  window.stWish = function (id) { const d = stData(), i = d.wish.indexOf(id); if (i >= 0) d.wish.splice(i, 1); else { d.wish.push(id); } stSave(d); if (d.wish.length) stUnlock('wish'); stStoreRender(); };
  window.stLoadStore = async function (force) {
    const box = g$('st-store'); if (!box) return;
    if (ST_STORE && !force) return stStoreRender();
    box.innerHTML = "<div class='p-3 text-[#8f98a0]'>Loading free-to-play catalog…</div>";
    try {
      const d = await getJSON('https://www.freetogame.com/api/games?sort-by=popularity', 15000);
      ST_STORE = { src: "<a class='underline' target='_blank' rel='noopener' href='https://www.freetogame.com'>FreeToGame.com</a>", items: d.map(g => ({ id: g.id, title: g.title, thumb: g.thumbnail, desc: g.short_description, genre: (g.genre || '').trim(), platform: g.platform, url: g.game_url, price: 'Free' })) };
    } catch (_) {
      try {
        const d = await getJSON('https://www.cheapshark.com/api/1.0/deals?pageSize=40&upperPrice=5&sortBy=Deal%20Rating', 15000);
        ST_STORE = { src: "<a class='underline' target='_blank' rel='noopener' href='https://www.cheapshark.com'>CheapShark</a> deals (free API fallback)", items: d.map((g, i) => ({ id: 100000 + i, title: g.title, thumb: g.thumb, desc: 'Was $' + g.normalPrice + ' • Metacritic ' + (g.metacriticScore || 'n/a'), genre: 'Deal', platform: 'PC', url: 'https://www.cheapshark.com/redirect?dealID=' + encodeURIComponent(g.dealID), price: +g.salePrice === 0 ? 'Free' : '$' + g.salePrice })) };
      } catch (_) {
        ST_STORE = null;
        box.innerHTML = "<div class='p-3 text-[#c7d5e0]'>The store could not be reached (offline?). Your Library still works. <button class='underline text-[#66c0f4]' onclick='stLoadStore(1)'>Retry</button></div>";
        return;
      }
    }
    const sel = g$('st-genre');
    if (sel) { const gs = []; ST_STORE.items.forEach(i => { if (i.genre && gs.indexOf(i.genre) < 0) gs.push(i.genre); }); sel.innerHTML = "<option value=''>All genres</option>" + gs.sort().map(gg => '<option>' + esc(gg) + '</option>').join(''); }
    stUnlock('store'); stStoreRender();
  };
  let stChatWith = 0;
  window.stRenderFriends = function () {
    const box = g$('st-friends'); if (!box) return;
    box.innerHTML = ST_FRIENDS.map((f, i) => "<button class='w-full text-left flex items-center gap-2 p-1 rounded hover:bg-[#2a475e] " + (i === stChatWith ? 'bg-[#2a475e]' : '') + "' onclick='stChat(" + i + ")'><span class='w-6 h-6 rounded bg-[#3d4450] flex items-center justify-center text-[10px]' style='border:2px solid " + f[2] + "'>" + f[0].charAt(0) + "</span><span class='flex flex-col'><b style='color:" + f[2] + "'>" + f[0] + "</b><span class='text-[9px] text-[#8f98a0]'>" + f[1] + "</span></span></button>").join('');
    const h = g$('st-chathead'); if (h) h.textContent = 'Chat with ' + ST_FRIENDS[stChatWith][0] + ' (simulated friend)';
    const log = g$('st-chatlog'), hist = lsGet('nx_steam_chat_' + stChatWith, []);
    if (log) { log.innerHTML = hist.map(m => "<div class='" + (m[0] ? 'text-right' : '') + "'><span class='inline-block px-2 py-0.5 rounded my-0.5 " + (m[0] ? 'bg-[#2a475e]' : 'bg-[#3d4450]') + "'>" + esc(m[1]) + '</span></div>').join(''); log.scrollTop = log.scrollHeight; }
  };
  window.stChat = function (i) { stChatWith = i; stRenderFriends(); };
  window.stSend = function () {
    const inp = g$('st-msg'); if (!inp || !inp.value.trim()) return;
    const who = stChatWith, key = 'nx_steam_chat_' + who, hist = lsGet(key, []);
    hist.push([1, inp.value.trim()]); inp.value = ''; lsSet(key, hist.slice(-50)); stRenderFriends(); stUnlock('social'); beep([700], 0.03);
    if (ST_FRIENDS[who][1] === 'Offline') return;
    stChatT.push(setTimeout(() => { const h = lsGet(key, []); h.push([0, ST_REPLIES[Math.floor(Math.random() * ST_REPLIES.length)]]); lsSet(key, h.slice(-50)); if (g$('st-chatlog')) { stRenderFriends(); beep([520, 780], 0.05); } }, 900 + Math.random() * 1500));
  };
  window.stBigPicture = function () {
    const root = g$('st-root'); if (!root) return;
    stUnlock('bigpic');
    root.dataset.big = '1';
    root.style.cssText = 'position:fixed;inset:0;z-index:9990;background:radial-gradient(circle at 30% 20%,#2a475e,#0e141b 70%);overflow:auto;padding:24px;font-size:16px';
    const bp = g$('st-bigbar'); if (bp) bp.style.display = 'flex';
    stTab('library');
    try { if (root.requestFullscreen) { const p = root.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } } catch (_) {}
    const lib = g$('st-lib'); if (lib) lib.style.gridTemplateColumns = 'repeat(auto-fill,minmax(200px,1fr))';
    say('Big Picture mode. Press Exit Big Picture to return.');
  };
  window.stExitBig = function () {
    const root = g$('st-root'); if (!root || root.dataset.big !== '1') return;
    root.dataset.big = ''; root.style.cssText = '';
    const bp = g$('st-bigbar'); if (bp) bp.style.display = 'none';
    const lib = g$('st-lib'); if (lib) lib.style.gridTemplateColumns = '';
    try { if (document.fullscreenElement && document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } } catch (_) {}
  };
  APPS.steam = {
    l: 'Steam Engine', t: 'Steam Engine — Game Hub',
    h: `<div id='st-root' class='flex flex-col text-xs text-[#c7d5e0] bg-[#1b2838] rounded overflow-hidden' style='min-height:440px;font-family:"Motiva Sans",Arial,sans-serif'>
      <div id='st-bigbar' class='items-center justify-between mb-3' style='display:none'><b class='text-2xl text-white'>STEAM ENGINE • BIG PICTURE</b><button class='px-4 py-2 rounded bg-[#66c0f4] text-[#1b2838] font-bold' onclick='stExitBig()'>✕ Exit Big Picture</button></div>
      <div class='flex items-center gap-3 px-3 py-2 bg-[#171a21]'>
        <span class='font-black tracking-widest text-white text-sm'>⚙ STEAM ENGINE</span>
        <nav class='flex gap-3 font-bold uppercase text-[11px]' role='tablist'>
          <button id='st-t-store' onclick='stTab("store")'>Store</button><button id='st-t-library' onclick='stTab("library")'>Library</button>
          <button id='st-t-community' onclick='stTab("community")'>Community</button><button id='st-t-ach' onclick='stTab("ach")'>Achievements</button><button id='st-t-about' onclick='stTab("about")'>About</button>
        </nav><span class='flex-1'></span><button class='px-2 py-1 rounded bg-[#3d4450] hover:bg-[#66c0f4] hover:text-[#1b2838] font-bold' onclick='stBigPicture()'>⛶ Big Picture</button>
      </div>
      <div class='px-3 py-2 text-center font-black tracking-wide text-white' style='background:linear-gradient(90deg,#0e141b,#2a475e,#66c0f4,#2a475e,#0e141b)'>🚂 The Steam Engine is coming</div>
      <div id='st-p-store' class='p-2 flex flex-col gap-1'>
        <div class='flex gap-1'><input id='st-q' class='flex-1 px-2 py-1 rounded bg-[#316282] text-white placeholder-[#9fb6c8]' placeholder='Search free-to-play games' aria-label='Search store' oninput='stStoreFilter()'/><select id='st-genre' class='rounded bg-[#316282] text-white' aria-label='Genre' onchange='stStoreFilter()'><option value=''>All genres</option></select><button class='px-2 rounded bg-[#3d4450]' onclick='stLoadStore(1)'>↻</button></div>
        <div id='st-store' class='flex flex-col gap-1 overflow-auto' style='max-height:320px'></div><div id='st-storesrc' class='text-[10px] text-[#8f98a0]'></div>
      </div>
      <div id='st-p-library' class='p-2' style='display:none'>
        <div class='flex items-center gap-2 mb-2'><b class='text-white'>LIBRARY</b><span id='st-libcount' class='text-[#8f98a0]'></span><span class='flex-1'></span><label class='text-[10px]'>Sort <select id='st-sort' class='bg-[#316282] text-white rounded' onchange='stRenderLib()'><option value='name'>A–Z</option><option value='recent'>Recently played</option><option value='time'>Hours played</option></select></label></div>
        <div id='st-lib' class='grid gap-2 overflow-auto' style='grid-template-columns:repeat(auto-fill,minmax(120px,1fr));max-height:330px'></div>
      </div>
      <div id='st-p-community' class='p-2 grid gap-2' style='display:none;grid-template-columns:170px 1fr'>
        <div><b class='text-white text-[11px]'>FRIENDS</b><div id='st-friends' class='mt-1 flex flex-col gap-0.5'></div></div>
        <div class='flex flex-col bg-[#16202d] rounded p-1'><b id='st-chathead' class='text-[#66c0f4]'></b><div id='st-chatlog' role='log' aria-live='polite' class='flex-1 overflow-auto p-1' style='height:260px'></div>
          <div class='flex gap-1'><input id='st-msg' class='flex-1 px-1 rounded bg-[#0e141b] text-white' aria-label='Chat message' onkeydown='if(event.key==="Enter")stSend()'/><button class='px-2 rounded bg-[#66c0f4] text-[#1b2838] font-bold' onclick='stSend()'>Send</button></div></div>
      </div>
      <div id='st-p-ach' class='p-2 grid gap-2' style='display:none;grid-template-columns:1fr 200px'>
        <div id='st-achl' class='overflow-auto' style='max-height:340px'></div>
        <div><b class='text-white'>PLAYTIME</b><div id='st-ptl' class='text-[10px] text-[#8f98a0] mt-1 flex flex-col gap-0.5'></div><button class='mt-2 px-2 py-0.5 rounded bg-[#3d4450]' onclick='stResetStats()'>Reset stats</button></div>
      </div>
      <div id='st-p-about' class='p-3 leading-relaxed' style='display:none'>
        <b class='text-white text-sm'>About Steam Engine</b>
        <p class='mt-1'>A game hub for this desktop, inspired by Valve's Steam. It is a fan-made tribute and is not affiliated with or endorsed by Valve.</p>
        <ul class='list-disc pl-5 mt-1'><li>Library: every game installed on this desktop, with playtime tracked whenever a game window is open (any launcher, not only this one).</li><li>Store: free-to-play listings from the public FreeToGame API (CheapShark deals as a fallback). Links open the publisher's page in a new tab.</li><li>Achievements and playtime are saved in this browser only (localStorage).</li><li>Friends and chat are simulated bots.</li><li>Big Picture: a fullscreen, couch-friendly library.</li></ul>
      </div>
    </div>`,
    mount() { stTab('library'); addCleanup(() => { stChatT.forEach(clearTimeout); stChatT = []; stExitBig(); }); }
  };

  /* =====================================================================
     4) GODOT ENGINE — honest note + mini scene editor with a GDScript subset
     ===================================================================== */
  if (APPS.godot && !APPS.godot_physics) { APPS.godot_physics = APPS.godot; APPS.godot_physics.l = 'Physics Toy'; APPS.godot_physics.t = 'Nexus 2D Physics Toy'; }
  const GD_DEFAULT = () => ({
    nodes: [
      { id: 1, parent: 0, type: 'Node2D', name: 'Main', p: { x: 0, y: 0, rot: 0, sx: 1, sy: 1, visible: true }, script: 'extends Node2D\n\nvar ticks = 0\n\nfunc _ready():\n    print("Scene ready!")\n\nfunc _on_Tick_timeout():\n    ticks += 1\n    get_node("Score").text = "Ticks: " + str(ticks)\n' },
      { id: 2, parent: 1, type: 'Sprite', name: 'Icon', p: { x: 240, y: 140, rot: 0, sx: 1, sy: 1, visible: true, texture: '🤖', size: 56, color: '#478cbf' }, script: 'extends Sprite\n\nvar speed = 120\nvar dir = 1\n\nfunc _process(delta):\n    rotation += 1.5 * delta\n    position.x += speed * dir * delta\n    if position.x > 420 or position.x < 60:\n        dir = -dir\n' },
      { id: 3, parent: 1, type: 'Label', name: 'Score', p: { x: 16, y: 28, rot: 0, sx: 1, sy: 1, visible: true, text: 'Ticks: 0', size: 18, color: '#ffffff' }, script: '' },
      { id: 4, parent: 1, type: 'Timer', name: 'Tick', p: { x: 0, y: 0, rot: 0, sx: 1, sy: 1, visible: true, wait_time: 1, autostart: true }, script: '' }
    ], next: 5
  });
  const GD = { scene: null, sel: 1, play: false, rt: null, raf: 0, keys: {}, drag: null };
  const gdOut = (t, c) => { const o = g$('gd-out'); if (!o) return; const d = document.createElement('div'); d.textContent = t; if (c) d.style.color = c; o.appendChild(d); while (o.childNodes.length > 300) o.removeChild(o.firstChild); o.scrollTop = o.scrollHeight; };
  const gdNode = (id, sc) => (sc || GD.scene).nodes.find(n => n.id === id);
  const gdKids = (id, sc) => (sc || GD.scene).nodes.filter(n => n.parent === id);
  // --- GDScript subset -> JS translator ---
  const gdExpr = (s) => s.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map((part, i) => i % 2 ? part : part
    .replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\s+/g, '!').replace(/\bself\./g, '')
    .replace(/\$(\w+)/g, 'get_node("$1")').replace(/\bInput\./g, '__input.')).join('');
  const gdStrip = (line) => { const parts = line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/); let out = ''; for (let i = 0; i < parts.length; i++) { if (i % 2 === 0 && parts[i].indexOf('#') >= 0) { out += parts[i].slice(0, parts[i].indexOf('#')); break; } out += parts[i]; } return out.replace(/\s+$/, ''); };
  const gdCompile = (src) => {
    const lines = String(src || '').replace(/\t/g, '    ').split('\n'), out = [], stack = [];
    lines.forEach((raw, ln) => {
      const line = gdStrip(raw); if (!line.trim()) return;
      const ind = line.match(/^ */)[0].length; let t = line.trim();
      while (stack.length && ind <= stack[stack.length - 1]) { stack.pop(); out.push('}'); }
      if (/^(extends|class_name|@tool)\b/.test(t)) return;
      t = t.replace(/^@\w+(\([^)]*\))?\s+/, '');
      let m;
      if (/:$/.test(t)) {
        const h = t.slice(0, -1).trim();
        if ((m = h.match(/^func\s+(\w+)\s*\(([^)]*)\)\s*(->\s*\w+)?$/))) out.push('__f.' + m[1] + ' = function(' + m[2].split(',').map(x => x.split(':')[0].split('=')[0].trim()).filter(Boolean).join(',') + ') {');
        else if ((m = h.match(/^if\s+(.+)$/))) out.push('if (' + gdExpr(m[1]) + ') {');
        else if ((m = h.match(/^elif\s+(.+)$/))) out.push('else if (' + gdExpr(m[1]) + ') {');
        else if (h === 'else') out.push('else {');
        else if ((m = h.match(/^while\s+(.+)$/))) out.push('while (__api.__guard() && (' + gdExpr(m[1]) + ')) {');
        else if ((m = h.match(/^for\s+(\w+)\s+in\s+(.+)$/))) out.push('for (let ' + m[1] + ' of __api.__iter(' + gdExpr(m[2]) + ')) {');
        else throw new Error('line ' + (ln + 1) + ': unsupported block "' + h + '"');
        stack.push(ind); return;
      }
      if ((m = t.match(/^(var|const)\s+(\w+)\s*(?::\s*\w*)?\s*:?=\s*(.+)$/))) out.push(stack.length ? 'let ' + m[2] + ' = ' + gdExpr(m[3]) + ';' : '__vars.' + m[2] + ' = ' + gdExpr(m[3]) + ';');
      else if ((m = t.match(/^(var)\s+(\w+)\s*(?::\s*\w+)?$/))) out.push(stack.length ? 'let ' + m[2] + ' = null;' : '__vars.' + m[2] + ' = null;');
      else if (t === 'pass') out.push(';');
      else out.push(gdExpr(t) + ';');
    });
    while (stack.length) { stack.pop(); out.push('}'); }
    return new Function('__vars', '__api', '__node', '__f', '__input', 'with (__api) { with (__node) { with (__vars) {\n' + out.join('\n') + '\n} } }');
  };
  // --- runtime ---
  const gdMakeProps = (n) => {
    const p = n.p;
    const o = { name: n.name, position: { x: p.x, y: p.y }, rotation: p.rot || 0, scale: { x: p.sx == null ? 1 : p.sx, y: p.sy == null ? 1 : p.sy }, visible: p.visible !== false };
    if (n.type === 'Sprite') { o.texture = p.texture || ''; o.size = p.size || 48; o.modulate = p.color || '#ffffff'; }
    if (n.type === 'Label') { o.text = p.text == null ? '' : String(p.text); o.size = p.size || 16; o.modulate = p.color || '#ffffff'; }
    if (n.type === 'Timer') { o.wait_time = +p.wait_time || 1; o.autostart = !!p.autostart; o.time_left = o.wait_time; o.__running = o.autostart; o.start = () => { o.__running = true; o.time_left = o.wait_time; }; o.stop = () => { o.__running = false; }; o.is_stopped = () => !o.__running; }
    return o;
  };
  const gdApi = (rt) => {
    let g = 0;
    const api = {
      print: (...a) => gdOut(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(''), '#e0e0e0'),
      Vector2: (x, y) => ({ x: +x || 0, y: +y || 0 }), str: (x) => typeof x === 'object' ? JSON.stringify(x) : String(x), int: (x) => Math.trunc(+x), float: (x) => +x,
      len: (x) => (x && x.length) || 0, abs: Math.abs, sin: Math.sin, cos: Math.cos, sqrt: Math.sqrt, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, randf: Math.random, randi_range: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), randi: () => Math.floor(Math.random() * 4294967296),
      deg_to_rad: (d) => d * Math.PI / 180, rad_to_deg: (r) => r * 180 / Math.PI, PI: Math.PI, TAU: Math.PI * 2, INF: Infinity, true: true, false: false, null: null,
      range: (a, b, s) => { if (b == null) { b = a; a = 0; } s = s || 1; const r = []; for (let i = a; s > 0 ? i < b : i > b; i += s) { r.push(i); if (r.length > 100000) break; } return r; },
      get_node: (name) => { const n = rt.nodes.find(x => x.name === String(name).replace(/^.*\//, '')); if (!n) throw new Error('get_node: no node named "' + name + '"'); return n.props; },
      __guard: () => { if (++g > 200000) throw new Error('loop ran too long (infinite while?)'); return true; },
      __iter: (x) => typeof x === 'number' ? api.range(x) : (x || []),
      __reset: () => { g = 0; }
    };
    return api;
  };
  const gdInput = {
    is_action_pressed: (a) => { const k = GD.keys; return a === 'ui_left' ? !!(k.ArrowLeft || k.a) : a === 'ui_right' ? !!(k.ArrowRight || k.d) : a === 'ui_up' ? !!(k.ArrowUp || k.w) : a === 'ui_down' ? !!(k.ArrowDown || k.s) : a === 'ui_accept' ? !!(k[' '] || k.Enter) : false; },
    is_key_pressed: (k) => !!GD.keys[k]
  };
  const gdCall = (n, fn, args) => {
    if (!n.f || typeof n.f[fn] !== 'function') return false;
    try { n.api.__reset(); n.f[fn].apply(null, args || []); } catch (e) { gdOut('Error in ' + n.name + '.' + fn + ': ' + (e && e.message || e), '#ff6b6b'); n.f = null; }
    return true;
  };
  const gdDraw = (ctx, nodes, editor) => {
    const cv = ctx.canvas; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1e2229'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (editor) { ctx.strokeStyle = '#2a2f38'; ctx.lineWidth = 1; for (let x = 0; x < cv.width; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); ctx.stroke(); } for (let y = 0; y < cv.height; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); } }
    const draw = (n) => {
      const o = n.props; if (o.visible === false) return;
      ctx.save(); ctx.translate(+o.position.x || 0, +o.position.y || 0); ctx.rotate(+o.rotation || 0); ctx.scale(+o.scale.x || 1, +o.scale.y || 1);
      if (n.type === 'Sprite') {
        const s = +o.size || 48;
        if (o.texture) { ctx.font = s + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.modulate || '#fff'; ctx.fillText(o.texture, 0, 0); }
        else { ctx.fillStyle = o.modulate || '#478cbf'; ctx.fillRect(-s / 2, -s / 2, s, s); }
      } else if (n.type === 'Label') { ctx.font = (+o.size || 16) + 'px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = o.modulate || '#fff'; ctx.fillText(String(o.text), 0, 0); }
      else if (editor && n.type === 'Node2D') { ctx.strokeStyle = '#e0e0e0'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.stroke(); }
      else if (editor && n.type === 'Timer') { ctx.font = '14px sans-serif'; ctx.fillText('⏱', 4, 16); }
      if (editor && n.id === GD.sel) { ctx.strokeStyle = '#ff8c1a'; ctx.lineWidth = 2; const s = n.type === 'Sprite' ? (+o.size || 48) / 2 + 3 : 10; ctx.strokeRect(-s, -s, s * 2, s * 2); }
      nodes.filter(c => c.parent === n.id).forEach(draw);
      ctx.restore();
    };
    nodes.filter(n => !nodes.some(p => p.id === n.parent)).forEach(draw);
  };
  const gdEditorNodes = () => GD.scene.nodes.map(n => ({ id: n.id, parent: n.parent, type: n.type, name: n.name, props: gdMakeProps(n) }));
  const gdRedraw = () => { const cv = g$('gd-cv'); if (!cv || GD.play) return; const ctx = cv.getContext('2d'); if (ctx) gdDraw(ctx, gdEditorNodes(), true); };
  window.gdRenderTree = function () {
    const box = g$('gd-tree'); if (!box || !GD.scene) return;
    const icon = { Node2D: '◯', Sprite: '🖼', Label: '🔤', Timer: '⏱' };
    const row = (n, d) => "<button class='w-full text-left px-1 py-0.5 rounded flex items-center gap-1 " + (n.id === GD.sel ? 'bg-[#478cbf] text-white' : 'hover:bg-[#363d4a] text-[#e0e0e0]') + "' style='padding-left:" + (4 + d * 12) + "px' onclick='gdSelect(" + n.id + ")'><span class='text-[#8eef97]'>" + icon[n.type] + '</span>' + esc(n.name) + (n.script && n.script.trim() ? " <span title='has script' class='text-[#a5b7f3]'>📜</span>" : '') + '</button>' + gdKids(n.id).map(c => row(c, d + 1)).join('');
    box.innerHTML = GD.scene.nodes.filter(n => !gdNode(n.parent)).map(n => row(n, 0)).join('');
  };
  window.gdSelect = function (id) { GD.sel = id; gdRenderTree(); gdRenderInspector(); gdRedraw(); };
  const gdField = (lab, key, val, type) => "<label class='flex items-center gap-1 py-0.5'><span class='w-16 text-[#a0a6b0]'>" + lab + "</span><input class='flex-1 min-w-0 px-1 bg-[#1e2229] border border-[#3b4250] text-[#e0e0e0] rounded' " + (type === 'checkbox' ? (val ? 'checked ' : '') : "value='" + esc(val) + "' ") + "type='" + (type || 'text') + "' data-k='" + key + "' onchange='gdSetProp(this)' oninput='gdSetProp(this)'/></label>";
  window.gdRenderInspector = function () {
    const box = g$('gd-insp'), n = GD.scene && gdNode(GD.sel); if (!box) return;
    if (!n) { box.innerHTML = "<i class='text-[#a0a6b0]'>Select a node</i>"; const s = g$('gd-script'); if (s) s.value = ''; return; }
    const p = n.p; let h = "<div class='font-bold text-[#8eef97] mb-1'>" + n.type + '</div>' + gdField('name', 'name', n.name);
    if (n.type !== 'Timer') { h += "<div class='text-[10px] text-[#478cbf] mt-1'>Transform</div>" + gdField('x', 'x', p.x, 'number') + gdField('y', 'y', p.y, 'number') + gdField('rotation°', 'rotd', Math.round((p.rot || 0) * 180 / Math.PI), 'number') + gdField('scale x', 'sx', p.sx, 'number') + gdField('scale y', 'sy', p.sy, 'number') + gdField('visible', 'visible', p.visible !== false, 'checkbox'); }
    if (n.type === 'Sprite') h += "<div class='text-[10px] text-[#478cbf] mt-1'>Sprite</div>" + gdField('texture', 'texture', p.texture || '') + gdField('size', 'size', p.size, 'number') + gdField('modulate', 'color', p.color || '#ffffff', 'color');
    if (n.type === 'Label') h += "<div class='text-[10px] text-[#478cbf] mt-1'>Label</div>" + gdField('text', 'text', p.text || '') + gdField('font size', 'size', p.size, 'number') + gdField('color', 'color', p.color || '#ffffff', 'color');
    if (n.type === 'Timer') h += "<div class='text-[10px] text-[#478cbf] mt-1'>Timer</div>" + gdField('wait_time', 'wait_time', p.wait_time, 'number') + gdField('autostart', 'autostart', !!p.autostart, 'checkbox') + "<div class='text-[10px] text-[#a0a6b0] mt-1'>On timeout calls _on_timeout() in this node's script and _on_" + esc(n.name) + "_timeout() in its parent's script.</div>";
    box.innerHTML = h;
    const s = g$('gd-script'); if (s) s.value = n.script || '';
    const sl = g$('gd-scriptlbl'); if (sl) sl.textContent = 'Script: ' + n.name + '.gd';
  };
  window.gdSetProp = function (el) {
    const n = gdNode(GD.sel); if (!n || !el) return; const k = el.getAttribute('data-k');
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? parseFloat(el.value) || 0 : el.value;
    if (k === 'name') { v = String(v).replace(/[^\w]/g, '_') || n.type; n.name = v; gdRenderTree(); }
    else if (k === 'rotd') n.p.rot = v * Math.PI / 180;
    else n.p[k] = v;
    gdRedraw();
  };
  window.gdScriptEdit = function () { const n = gdNode(GD.sel), s = g$('gd-script'); if (n && s) { n.script = s.value; const t = g$('gd-tree'); if (t && /📜/.test(t.innerHTML) !== !!s.value.trim()) gdRenderTree(); } };
  window.gdAddNode = function () {
    if (GD.play) gdStop();
    const type = (g$('gd-addtype') || {}).value || 'Sprite', par = gdNode(GD.sel) ? GD.sel : 0;
    const base = { x: 240, y: 140, rot: 0, sx: 1, sy: 1, visible: true };
    if (type === 'Sprite') Object.assign(base, { texture: '⭐', size: 40, color: '#ffd166' });
    if (type === 'Label') Object.assign(base, { text: 'Hello Godot', size: 18, color: '#ffffff', x: 20, y: 60 });
    if (type === 'Timer') Object.assign(base, { wait_time: 1, autostart: true, x: 0, y: 0 });
    if (type === 'Node2D') { base.x = 0; base.y = 0; }
    let name = type, i = 2; while (GD.scene.nodes.some(n => n.name === name)) name = type + i++;
    const id = GD.scene.next++; GD.scene.nodes.push({ id, parent: par, type, name, p: base, script: '' });
    gdSelect(id); gdOut('Added ' + type + ' "' + name + '"', '#8eef97');
  };
  window.gdDelete = function () {
    if (GD.play) gdStop();
    const n = gdNode(GD.sel); if (!n) return;
    if (!gdNode(n.parent) && GD.scene.nodes.filter(x => !gdNode(x.parent)).length === 1) { gdOut('Cannot delete the scene root.', '#ffb86c'); return; }
    const kill = [n.id]; for (let i = 0; i < kill.length; i++) gdKids(kill[i]).forEach(c => kill.push(c.id));
    GD.scene.nodes = GD.scene.nodes.filter(x => kill.indexOf(x.id) < 0); GD.sel = n.parent || (GD.scene.nodes[0] || {}).id; gdSelect(GD.sel);
  };
  window.gdPlay = function () {
    if (GD.play) return; const cv = g$('gd-cv'); if (!cv) return; const ctx = cv.getContext('2d');
    gdOut('--- Playing scene ---', '#478cbf');
    const rt = { nodes: [] }; rt.nodes = JSON.parse(JSON.stringify(GD.scene.nodes)).map(n => ({ id: n.id, parent: n.parent, type: n.type, name: n.name, script: n.script, props: gdMakeProps(n) }));
    rt.nodes.forEach(n => {
      n.api = gdApi(rt); n.vars = {}; n.f = null;
      if (n.script && n.script.trim()) {
        try { const fn = gdCompile(n.script); n.f = {}; n.api.__reset(); fn(n.vars, n.api, n.props, n.f, gdInput); }
        catch (e) { gdOut('Parse error in ' + n.name + '.gd: ' + (e && e.message || e), '#ff6b6b'); n.f = null; }
      }
    });
    GD.rt = rt; GD.play = true;
    rt.nodes.forEach(n => gdCall(n, '_ready'));
    const pb = g$('gd-playbtn'); if (pb) pb.style.background = '#478cbf';
    let last = performance.now();
    const step = (t) => {
      if (!GD.play) return;
      const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t;
      rt.nodes.forEach(n => {
        if (n.type === 'Timer' && n.props.__running) {
          n.props.time_left -= dt;
          if (n.props.time_left <= 0) { n.props.time_left += +n.props.wait_time || 1; gdCall(n, '_on_timeout'); const par = rt.nodes.find(x => x.id === n.parent); if (par) gdCall(par, '_on_' + n.name + '_timeout'); }
        }
        gdCall(n, '_process', [dt]);
      });
      if (ctx) gdDraw(ctx, rt.nodes, false);
      GD.raf = requestAnimationFrame(step);
    };
    GD.raf = requestAnimationFrame(step); say('Playing scene'); xp(10, 'Played a Godot scene');
  };
  window.gdStop = function () {
    if (!GD.play) return; GD.play = false; if (GD.raf) cancelAnimationFrame(GD.raf); GD.raf = 0; GD.rt = null;
    const pb = g$('gd-playbtn'); if (pb) pb.style.background = '';
    gdOut('--- Stopped ---', '#478cbf'); gdRedraw();
  };
  window.gdSave = function () { if (lsSet('nx_godot_scene', GD.scene)) { gdOut('Scene saved to browser storage.', '#8eef97'); say('Scene saved'); } else gdOut('Could not save (storage full or blocked).', '#ff6b6b'); };
  const gdValid = (s) => s && Array.isArray(s.nodes) && s.nodes.every(n => n && typeof n.id === 'number' && n.p && ['Node2D', 'Sprite', 'Label', 'Timer'].indexOf(n.type) >= 0);
  const gdUse = (s, msg) => { if (GD.play) gdStop(); s.next = Math.max(s.next || 0, ...s.nodes.map(n => n.id + 1)); GD.scene = s; GD.sel = (s.nodes[0] || {}).id; gdRenderTree(); gdRenderInspector(); gdRedraw(); gdOut(msg, '#8eef97'); };
  window.gdLoad = function () { const s = lsGet('nx_godot_scene', null); if (gdValid(s)) gdUse(s, 'Scene loaded from browser storage.'); else gdOut('No saved scene yet.', '#ffb86c'); };
  window.gdNew = function () { gdUse(GD_DEFAULT(), 'New demo scene.'); };
  window.gdExport = function () { dl('main_scene.json', JSON.stringify(GD.scene, null, 2), 'application/json'); gdOut('Exported main_scene.json', '#8eef97'); };
  window.gdImport = function () { const f = g$('gd-file'); if (f) f.click(); };
  window.gdImportFile = function (inp) {
    const file = inp && inp.files && inp.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => { try { const s = JSON.parse(r.result); if (!gdValid(s)) throw new Error('not a scene file'); gdUse(s, 'Imported ' + file.name); } catch (e) { gdOut('Import failed: ' + e.message, '#ff6b6b'); } inp.value = ''; };
    r.readAsText(file);
  };
  window.gdClearOut = function () { const o = g$('gd-out'); if (o) o.innerHTML = ''; };
  APPS.godot = {
    l: 'Godot Engine', t: 'Godot Engine — Mini Scene Editor',
    h: `<div class='flex flex-col text-[11px] text-[#e0e0e0] bg-[#202531] rounded overflow-hidden border border-[#363d4a]' style='min-height:460px;font-family:"Noto Sans",Arial,sans-serif'>
      <div class='flex flex-wrap items-center gap-1 px-2 py-1 bg-[#262c3b] border-b border-[#363d4a]'>
        <b class='text-[#478cbf] mr-1'>◆ Godot Mini</b>
        <button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdNew()'>New</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdSave()'>Save</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdLoad()'>Load</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdExport()'>Export JSON</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdImport()'>Import JSON</button>
        <input id='gd-file' type='file' accept='.json,application/json' class='hidden' style='display:none' onchange='gdImportFile(this)' aria-label='Import scene file'/>
        <span class='flex-1'></span>
        <button id='gd-playbtn' class='px-3 py-0.5 rounded bg-[#363d4a] font-bold' onclick='gdPlay()' title='Play scene'>▶ Play</button><button class='px-3 py-0.5 rounded bg-[#363d4a] font-bold' onclick='gdStop()' title='Stop'>■ Stop</button>
        <a class='px-2 py-0.5 rounded bg-[#478cbf] text-white font-bold' href='https://editor.godotengine.org/' target='_blank' rel='noopener'>Open real Godot web editor ↗</a>
      </div>
      <div class='px-2 py-1 bg-[#3a3220] text-[#ffd98a] text-[10px]'>Note: the real Godot web editor needs cross-origin isolation (COOP/COEP headers for SharedArrayBuffer), which a Blogger page cannot provide, so it opens in its own tab. Below is a small working scene editor with a GDScript-like subset run in JavaScript.</div>
      <div class='grid gap-1 p-1 flex-1' style='grid-template-columns:150px 1fr 190px'>
        <div class='flex flex-col bg-[#262c3b] rounded p-1'><b class='text-[10px] text-[#a0a6b0]'>SCENE</b><div id='gd-tree' class='flex-1 overflow-auto mt-1' style='max-height:230px'></div>
          <div class='flex gap-1 mt-1'><select id='gd-addtype' class='flex-1 bg-[#1e2229] border border-[#3b4250] rounded' aria-label='Node type'><option>Sprite</option><option>Label</option><option>Timer</option><option>Node2D</option></select><button class='px-1 rounded bg-[#478cbf] text-white' onclick='gdAddNode()' title='Add child node'>＋</button><button class='px-1 rounded bg-[#5a2a2a]' onclick='gdDelete()' title='Delete node'>🗑</button></div></div>
        <div class='flex flex-col gap-1'><canvas id='gd-cv' width='480' height='270' class='w-full rounded border border-[#363d4a] bg-[#1e2229]' tabindex='0' aria-label='2D viewport. Drag the selected node to move it.'></canvas>
          <div class='flex items-center justify-between'><b id='gd-scriptlbl' class='text-[10px] text-[#a5b7f3]'>Script</b><span class='text-[9px] text-[#a0a6b0]'>_ready, _process(delta), position, rotation, scale, text, print, get_node, Input.is_action_pressed</span></div>
          <textarea id='gd-script' spellcheck='false' class='w-full font-mono text-[11px] bg-[#1d2129] text-[#cdcfd2] border border-[#363d4a] rounded p-1' style='height:120px;tab-size:4' aria-label='Node script' oninput='gdScriptEdit()'></textarea></div>
        <div class='flex flex-col bg-[#262c3b] rounded p-1'><b class='text-[10px] text-[#a0a6b0]'>INSPECTOR</b><div id='gd-insp' class='overflow-auto mt-1' style='max-height:380px'></div></div>
      </div>
      <div class='px-1 pb-1'><div class='flex justify-between text-[10px] text-[#a0a6b0]'><b>OUTPUT</b><button onclick='gdClearOut()'>Clear</button></div><div id='gd-out' role='log' aria-live='polite' class='font-mono text-[10px] bg-[#1d2129] rounded p-1 overflow-auto' style='height:70px'></div></div>
    </div>`,
    mount() {
      const s = lsGet('nx_godot_scene', null);
      GD.scene = gdValid(s) ? s : GD_DEFAULT(); GD.sel = (GD.scene.nodes[0] || {}).id; GD.play = false; GD.keys = {};
      gdRenderTree(); gdRenderInspector(); gdRedraw();
      gdOut('Godot Mini ready. Press ▶ Play to run the scene.', '#478cbf');
      const cv = g$('gd-cv');
      const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / (r.width || cv.width), y: (e.clientY - r.top) * cv.height / (r.height || cv.height) }; };
      const world = (n) => { let x = 0, y = 0, c = n; while (c) { x += +c.p.x || 0; y += +c.p.y || 0; c = gdNode(c.parent); } return { x, y }; };
      if (cv) {
        cv.onpointerdown = (e) => {
          if (GD.play) return; const m = pt(e); let best = null, bd = 30;
          GD.scene.nodes.forEach(n => { if (n.type === 'Timer') return; const w = world(n), d = Math.hypot(w.x - m.x, w.y - m.y - (n.type === 'Label' ? -6 : 0)); if (d < bd) { bd = d; best = n; } });
          if (best) { gdSelect(best.id); GD.drag = { id: best.id, mx: m.x, my: m.y, x: best.p.x, y: best.p.y }; }
        };
        cv.onpointermove = (e) => { if (!GD.drag || GD.play) return; const m = pt(e), n = gdNode(GD.drag.id); if (!n) return; n.p.x = Math.round(GD.drag.x + m.x - GD.drag.mx); n.p.y = Math.round(GD.drag.y + m.y - GD.drag.my); gdRedraw(); };
        cv.onpointerup = () => { if (GD.drag) { GD.drag = null; gdRenderInspector(); } };
      }
      const kd = (e) => { if (GD.play) GD.keys[e.key] = true; }, ku = (e) => { GD.keys[e.key] = false; };
      window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
      const ta = g$('gd-script'); if (ta) ta.onkeydown = (e) => { if (e.key === 'Tab') { e.preventDefault(); const s0 = ta.selectionStart; ta.value = ta.value.slice(0, s0) + '    ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s0 + 4; gdScriptEdit(); } };
      addCleanup(() => { GD.play = false; if (GD.raf) cancelAnimationFrame(GD.raf); GD.raf = 0; window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); });
    }
  };
})();

    } catch (e) { console.warn("module distros failed", e); }

    /* ===== MODULE: eras ===== */
    try {
/* =====================================================================
   ERAS MODULE: Nexus desktop eras (loads LAST, after the module bundle)
   XP (default, untouched) / Nexus Vista / Nexus 7 / Nexus 8.1.
   Each era = body class nx-era-<id> + era behaviours, all reversible
   without reload. Persists localStorage nx_era (default 'xp').
   Hooks into the real DOM: #xw window (#wt title, #wc body, #w-cls),
   #xm Start menu, footer.xt taskbar (#ck clock, #sw viewport button),
   #all-progs-menu, header start button, global openApp/cls/APPS/VFS,
   toggleWin11 (Modern rounded) is left working and independent.
   Mobile (<=700px): eras only restyle chrome; no sidebar, no auto
   Start screen, no snapping/full-screen. Start button opens the 8.1
   Start screen on demand.
   API: window.NXERA = { set(name), get(), list }.
   Plain browser JS. No ES modules. Keyless CORS APIs only.
   ===================================================================== */
(function () {
  if (window.NXERA && window.NXERA.__v) return;
  const g$ = (id) => document.getElementById(id);
  const AMP = '&' + 'amp;';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, AMP).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const beep = (f, d) => { try { M_.t(f, d || 0.06, 'sine', 0.03); } catch (_) {} };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const mq = (q) => { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (_) { return false; } };
  const isMobile = () => mq('(max-width: 700px)') || (window.innerWidth > 0 && window.innerWidth <= 700);
  const reduced = () => mq('(prefers-reduced-motion: reduce)');
  const hasApps = () => typeof APPS !== 'undefined' && APPS;
  const appT = (k) => { try { return (APPS[k] && (APPS[k].t || APPS[k].l)) || k; } catch (_) { return k; } };
  const appL = (k) => { try { return (APPS[k] && (APPS[k].l || APPS[k].t)) || k; } catch (_) { return k; } };
  const ICON = { moarzilla: '🎀', ie: '🧭', notepad: '📝', wordpad: '📄', calc: '🧮', paint: '🎨', cpanel: '⚙', ps: '⚡', cmd: '💻', office: '📊', excel: '📗', pet: '⚡', vs2005: '💻', solitaire: '🃏', mines: '💣', pinball: '🚀', pacman: '🟡', vbox: '🖥', dewey: '📚', sqlstudio: '🗄️', sqlite: '🗄', access2016: '🗃', accessdb: '🗃', gero: '💬', ide: '⚙', kimba: '🐱', weather: '🌦', gemsh: '❓', startup_folder: '📁', exeloader: '📦', installer: '💿', dueldex: '🎴', cryptoguard: '🛡️', nxlib: '📚', nxpersonalize: '🎨', nxpcsettings: '🛠' };
  const ico = (k) => ICON[k] || '🗔';
  const ERAS = { xp: 'Nexus XP', vista: 'Nexus Vista', '7': 'Nexus 7', '81': 'Nexus 8.1' };
  const ALIAS = { xp: 'xp', luna: 'xp', vista: 'vista', 'nexus vista': 'vista', '7': '7', seven: '7', 'nexus 7': '7', '8': '81', '8.1': '81', '81': '81', 'nexus 8.1': '81', eight: '81' };
  const ACC_DEF = { xp: '#0055ea', vista: '#2f6fb3', '7': '#2a6fb0', '81': '#4b2c8a' };
  const SWATCH = ['#4b2c8a', '#2a6fb0', '#2f6fb3', '#0f7b6c', '#2d7d32', '#b45309', '#b91c1c', '#be185d', '#6d28d9', '#334155', '#0e7490', '#a16207'];
  const PIN_DEF = ['moarzilla', 'nxlib', 'notepad', 'calc', 'paint', 'cpanel'];

  let era = 'xp';
  let timers = [];
  let rafId = 0;
  let curApp = null;
  const session = {};
  const origAlert = window.alert;

  const every = (fn, ms) => { const id = setInterval(() => { try { fn(); } catch (_) {} }, ms); timers.push(id); return id; };
  const stopTimers = () => { timers.forEach(clearInterval); timers = []; if (rafId && window.cancelAnimationFrame) cancelAnimationFrame(rafId); rafId = 0; };
  const xwOpen = () => { const w = g$('xw'); return !!(w && w.style.display === 'block'); };
  const accent = () => lsGet('nx_era_accent', null) || ACC_DEF[era] || '#2a6fb0';

  async function getJSON(url, ms) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), ms || 10000) : null;
    try {
      const r = await fetch(url, ctl ? { signal: ctl.signal } : {});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } finally { if (t) clearTimeout(t); }
  }

  /* ------------------------------------------------------------------
     CSS (one style tag; every rule scoped to body.nx-era-*)
  ------------------------------------------------------------------ */
  const CSS = `
#nx-wall{position:fixed;inset:0;z-index:-1;pointer-events:none;display:none;overflow:hidden}
body.nx-era-vista #nx-wall,body.nx-era-7 #nx-wall,body.nx-era-81 #nx-wall{display:block}
body.nx-era-vista{background:#06122a!important}
body.nx-era-vista #nx-wall{background:radial-gradient(ellipse at 20% 80%,rgba(16,185,129,.55),transparent 55%),radial-gradient(ellipse at 75% 30%,rgba(59,130,246,.55),transparent 55%),radial-gradient(ellipse at 50% 50%,rgba(14,165,233,.35),transparent 70%),linear-gradient(160deg,#020617,#0b2545 55%,#05351f)}
body.nx-era-vista #nx-wall::before{content:'';position:absolute;inset:-20%;background:conic-gradient(from 200deg at 40% 60%,transparent 0deg,rgba(52,211,153,.25) 40deg,transparent 90deg,rgba(96,165,250,.25) 160deg,transparent 220deg);animation:nxAur 26s ease-in-out infinite alternate}
@keyframes nxAur{0%{transform:translate3d(-4%,2%,0) rotate(0deg)}100%{transform:translate3d(4%,-3%,0) rotate(18deg)}}
body.nx-era-7{background:#0b4f8a!important}
body.nx-era-7 #nx-wall{background:radial-gradient(ellipse at 50% 45%,rgba(255,255,255,.35),transparent 30%),radial-gradient(circle at 42% 40%,rgba(239,68,68,.45),transparent 12%),radial-gradient(circle at 58% 40%,rgba(34,197,94,.45),transparent 12%),radial-gradient(circle at 42% 58%,rgba(59,130,246,.55),transparent 12%),radial-gradient(circle at 58% 58%,rgba(234,179,8,.5),transparent 12%),linear-gradient(170deg,#0c6bc4,#0a3d75 60%,#062a52)}
body.nx-era-7 #nx-wall::before{content:'';position:absolute;left:-10%;right:-10%;top:55%;height:30%;border-radius:50%;border-top:3px solid rgba(255,255,255,.25);transform:rotate(-6deg)}
body.nx-era-81{background:var(--nx-ac)!important}
body.nx-era-81 #nx-wall{background:linear-gradient(135deg,var(--nx-ac),#111 140%)}
body.nx-era-81 #nx-wall::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(45deg,rgba(255,255,255,.04) 0 14px,transparent 14px 28px)}
/* ---- generic chrome, all three eras ---- */
body.nx-era-vista .xb,body.nx-era-7 .xb{background:linear-gradient(180deg,rgba(255,255,255,.35),rgba(255,255,255,.08) 50%,rgba(0,0,0,.08) 51%,rgba(255,255,255,.15))!important;background-color:color-mix(in srgb,var(--nx-ac) 70%,#0a1a2a)!important;color:#fff!important;text-shadow:0 0 8px rgba(255,255,255,.6),0 1px 1px rgba(0,0,0,.6)!important}
body.nx-era-vista .xw,body.nx-era-7 .xw{border:1px solid rgba(255,255,255,.55)!important;border-radius:8px!important;box-shadow:0 0 0 1px rgba(0,0,0,.45),0 10px 30px rgba(0,0,0,.45)!important}
body.nx-era-vista .xo,body.nx-era-7 .xo{border:1px solid #707070!important;border-radius:3px!important;background:linear-gradient(180deg,#f2f2f2 0%,#ebebeb 49%,#dddddd 50%,#cfcfcf 100%)!important;color:#111!important}
body.nx-era-vista .xo:hover,body.nx-era-7 .xo:hover{border-color:#3c7fb1!important;background:linear-gradient(180deg,#eaf6fd 0%,#d9f0fc 49%,#bee6fd 50%,#a7d9f5 100%)!important}
body.nx-era-vista .xb-close,body.nx-era-7 .xb-close{width:40px!important;border-radius:0 0 4px 4px!important;border:1px solid rgba(0,0,0,.5)!important;background:linear-gradient(180deg,#e8a493,#d36f56 45%,#c2401d 50%,#d8582f)!important}
body.nx-era-81 .xb{background:var(--nx-ac)!important;color:#fff!important;text-shadow:none!important}
body.nx-era-81 .xw{border:1px solid var(--nx-ac)!important;border-radius:0!important;box-shadow:0 6px 24px rgba(0,0,0,.35)!important}
body.nx-era-81 .xo{border:2px solid #cfcfcf!important;border-radius:0!important;background:#f3f3f3!important;color:#111!important;box-shadow:none!important}
body.nx-era-81 .xo:hover{border-color:var(--nx-ac)!important;background:#e5f1fb!important}
body.nx-era-81 .xb-close{border-radius:0!important;border:0!important;background:#c42b1c!important;width:36px!important}
body.nx-era-81 .xs{border-radius:0!important}
/* ---- main window #xw ---- */
body.nx-era-vista #xw,body.nx-era-7 #xw{background:color-mix(in srgb,var(--nx-ac) 35%,rgba(20,40,70,.55))!important;padding:0 6px 6px!important;backdrop-filter:blur(10px) saturate(140%);-webkit-backdrop-filter:blur(10px) saturate(140%)}
body.nx-era-vista #xw>.xb,body.nx-era-7 #xw>.xb{background:transparent!important;padding-top:6px!important;padding-bottom:6px!important;cursor:default}
body.nx-era-vista #xw #wc,body.nx-era-7 #xw #wc{background:#f5f6f7!important;border:1px solid rgba(0,0,0,.35);border-radius:2px}
body.nx-era-81 #xw #wc{background:#fff!important}
body.nx-aura-off #xw,body.nx-aura-off footer.xt,body.nx-aura-off #xm,body.nx-aura-off #nx-sidebar,body.nx-aura-off #nx-charms{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
body.nx-aura-off.nx-era-vista #xw,body.nx-aura-off.nx-era-7 #xw{background:color-mix(in srgb,var(--nx-ac) 60%,#1d3557)!important}
/* ---- taskbar ---- */
body.nx-era-vista footer.xt{background:linear-gradient(180deg,rgba(90,90,90,.7),rgba(20,20,20,.88) 50%,rgba(0,0,0,.92))!important;border-top:1px solid rgba(255,255,255,.35)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
body.nx-era-7 footer.xt{background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.05)),color-mix(in srgb,var(--nx-ac) 45%,rgba(10,25,45,.6))!important;border-top:1px solid rgba(255,255,255,.4)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
body.nx-era-81 footer.xt{background:color-mix(in srgb,var(--nx-ac) 55%,#000)!important;border-top:0!important}
body.nx-era-vista footer.xt>div:last-child,body.nx-era-7 footer.xt>div:last-child,body.nx-era-81 footer.xt>div:last-child{background:transparent!important;border-left:1px solid rgba(255,255,255,.2)!important;box-shadow:none!important}
#nx-startbtn .nx-orb{display:none}
body.nx-era-vista #nx-startbtn,body.nx-era-7 #nx-startbtn{font-size:0!important;width:40px;height:40px;margin-top:-10px;padding:0!important;border-radius:50%!important;background:radial-gradient(circle at 50% 30%,#8fd3ff 0%,#2a6fb0 40%,#0a2a55 75%,#020a18 100%)!important;border:2px solid rgba(255,255,255,.55)!important;box-shadow:0 0 10px rgba(120,200,255,.6),inset 0 2px 4px rgba(255,255,255,.6)!important;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
body.nx-era-vista #nx-startbtn .nx-orb,body.nx-era-7 #nx-startbtn .nx-orb{display:inline;font-size:18px;font-style:normal;color:#fff;text-shadow:0 0 6px #9be7ff}
body.nx-era-vista #nx-startbtn:hover,body.nx-era-7 #nx-startbtn:hover{filter:brightness(1.25)}
body.nx-era-81 #nx-startbtn{font-size:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;padding:2px 10px!important}
body.nx-era-81 #nx-startbtn .nx-orb{display:inline;font-size:18px;color:#fff;font-style:normal}
body.nx-era-81 #nx-startbtn:hover .nx-orb{color:#7dd3fc}
body.nx-era-7 footer.xt .nx-ql{display:none!important}
#nx-superbar{display:none;gap:2px;align-items:center;height:100%}
body.nx-era-7 #nx-superbar{display:flex}
.nx-sbi{position:relative;width:40px;height:30px;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:18px;cursor:pointer;border:1px solid transparent;background:transparent;color:#fff}
.nx-sbi:hover{background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.35)}
.nx-sbi.nx-run{background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,.08));border-color:rgba(255,255,255,.45);box-shadow:inset 0 -2px 6px rgba(140,210,255,.6)}
.nx-sbi b{position:absolute;right:1px;top:0;font:700 9px Tahoma,sans-serif;background:#e11d48;color:#fff;border-radius:7px;padding:0 3px;line-height:12px}
#nx-peek{display:none;width:12px;align-self:stretch;margin-left:4px;border-left:1px solid rgba(255,255,255,.35);background:linear-gradient(90deg,rgba(255,255,255,.08),rgba(255,255,255,.2));cursor:pointer}
body.nx-era-7 #nx-peek,body.nx-era-vista #nx-peek{display:block}
body.nx-peeking #xw{opacity:.06!important;outline:2px solid rgba(255,255,255,.8)}
body.nx-peeking #xm{display:none!important}
#nx-flag{display:none;cursor:pointer;position:relative;font-size:13px}
body.nx-era-7 #nx-flag,body.nx-era-81 #nx-flag,body.nx-era-vista #nx-flag{display:inline}
#nx-flag.nx-warn::after{content:'';position:absolute;right:-3px;top:-1px;width:7px;height:7px;border-radius:50%;background:#ef4444}
/* ---- start menu ---- */
#nx-sm-search{display:none;margin-bottom:4px}
body.nx-era-vista #nx-sm-search,body.nx-era-7 #nx-sm-search{display:block}
#nx-sm-search input{width:100%;padding:4px 6px;border:1px solid #9aa7b8;border-radius:3px;font:12px Tahoma,sans-serif;color:#111;background:#fff}
#xm.nx-searching #nx-smcol>:not(#nx-sm-search){display:none!important}
#nx-sm-res .menu-item{border-radius:3px}
body.nx-era-vista #xm,body.nx-era-7 #xm{border:1px solid rgba(255,255,255,.5)!important;border-radius:8px 8px 0 0!important;overflow:hidden;background:color-mix(in srgb,var(--nx-ac) 30%,rgba(15,25,40,.7))!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:6px}
body.nx-era-vista #xm>.xb,body.nx-era-7 #xm>.xb{background:transparent!important;box-shadow:none!important}
body.nx-era-vista #nx-smcol,body.nx-era-7 #nx-smcol{background:#fff!important;border-radius:4px;border:1px solid rgba(0,0,0,.4)!important}
body.nx-era-vista #nx-smcol+div,body.nx-era-7 #nx-smcol+div{background:transparent!important;color:#fff!important}
body.nx-era-vista #nx-smcol+div .menu-item,body.nx-era-7 #nx-smcol+div .menu-item{color:#fff}
body.nx-era-vista #nx-smcol+div .menu-item:hover,body.nx-era-7 #nx-smcol+div .menu-item:hover{background:rgba(255,255,255,.2)!important}
body.nx-era-vista #xm>div:last-child,body.nx-era-7 #xm>div:last-child{background:transparent!important;border-top:0!important}
body.nx-era-vista .menu-item:hover,body.nx-era-7 .menu-item:hover{background:linear-gradient(180deg,#dcebfc,#c1dcfc)!important;color:#000!important;border-radius:3px}
body.nx-era-81 #xm{border:0!important;border-radius:0!important;background:color-mix(in srgb,var(--nx-ac) 85%,#000)!important;color:#fff}
#nx-era-row{display:flex;align-items:center;gap:3px;margin-right:auto;font:11px Tahoma,sans-serif}
#nx-era-row button{padding:1px 6px;border-radius:3px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.12);color:#fff;font-weight:700;font-size:10px}
#nx-era-row button.on{background:#fff;color:#123}
/* ---- snap / modern ---- */
#xw.nx-snap-l,#xw.nx-snap-r,#xw.nx-snap-max,#xw.nx-full{max-width:none!important;top:0!important;bottom:32px!important;height:auto!important;display:flex;flex-direction:column}
#xw.nx-snap-l{left:0!important;right:auto!important;width:50vw!important}
#xw.nx-snap-r{left:50vw!important;right:0!important;width:50vw!important}
#xw.nx-snap-max,#xw.nx-full{left:0!important;right:0!important;width:100vw!important}
#xw.nx-full{z-index:45!important;bottom:0!important;border:0!important}
body.nx-era-81 #xw.nx-snap-l{width:66vw!important}
body.nx-era-81 #xw.nx-snap-r{left:34vw!important;width:66vw!important}
#xw.nx-snap-l #wc,#xw.nx-snap-r #wc,#xw.nx-snap-max #wc,#xw.nx-full #wc{max-height:none!important;flex:1;overflow:auto}
#nx-snapbtn{display:none}
body.nx-era-vista #nx-snapbtn,body.nx-era-7 #nx-snapbtn,body.nx-era-81 #nx-snapbtn{display:inline-block}
#nx-snapghost{position:fixed;z-index:39;background:rgba(160,210,255,.25);border:2px solid rgba(255,255,255,.7);border-radius:6px;pointer-events:none;display:none}
body.nx-shaken #main-core-container,body.nx-shaken header.xb,body.nx-shaken #ndk-dock,body.nx-shaken #nx-sidebar{visibility:hidden}
/* ---- sidebar (Vista) ---- */
#nx-sidebar{position:fixed;right:0;top:52px;bottom:32px;width:184px;z-index:34;padding:6px;overflow-y:auto;background:linear-gradient(90deg,rgba(0,0,0,.15),rgba(0,0,0,.45));backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:none;font:11px Tahoma,sans-serif;color:#fff;scrollbar-width:thin}
body.nx-era-vista.nx-sb-on #nx-sidebar{display:block}
body.nx-era-vista.nx-sb-on #ndk-dock{right:184px}
@media (min-width:1200px){body.nx-era-vista.nx-sb-on main{margin-right:196px!important}}
.nx-gad{background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.35);border-radius:8px;padding:6px;margin-bottom:8px;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.nx-gad h4{margin:0 0 4px;font-size:10px;letter-spacing:1px;opacity:.85;display:flex;justify-content:space-between}
.nx-gad button{background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:3px;font-size:10px;padding:0 4px;cursor:pointer}
.nx-clock{width:110px;height:110px;margin:0 auto;border-radius:50%;position:relative;background:radial-gradient(circle,#fff 0,#e5eef8 60%,#9fb7d3 100%);border:3px solid #cfd8e3;box-shadow:inset 0 2px 6px rgba(0,0,0,.4)}
.nx-hand{position:absolute;left:50%;bottom:50%;transform-origin:50% 100%;background:#222;border-radius:2px}
.nx-meter{display:flex;gap:6px;justify-content:center}
.nx-meter svg{width:70px;height:48px}
#nx-notes{width:100%;height:80px;background:#fff8a6;color:#222;border:0;border-radius:3px;font:12px 'Comic Sans MS',Tahoma,sans-serif;padding:4px;resize:vertical}
#nx-slide{height:90px;border-radius:4px;background:#123 center/cover no-repeat;position:relative;overflow:hidden}
#nx-slide span{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.55);font-size:9px;padding:2px 4px}
/* ---- overlays ---- */
.nx-ov{position:fixed;inset:0;z-index:90;font-family:'Segoe UI',Tahoma,sans-serif}
#nx-uac{background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center}
#nx-uac .bx{width:min(440px,94vw);background:#fff;border-radius:6px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.6);color:#111;font-size:12px}
#nx-uac .hd{background:linear-gradient(180deg,#f7d26b,#e9a91c);padding:10px 12px;font-weight:700;font-size:13px}
#nx-uac .bd{padding:12px}
#nx-uac .ft{padding:8px 12px;background:#f0f0f0;display:flex;justify-content:flex-end;gap:6px}
#nx-uac .ft button,#nx-dlg .ft button{padding:3px 16px;border:1px solid #707070;border-radius:3px;background:linear-gradient(180deg,#f2f2f2,#dcdcdc);cursor:pointer}
#nx-dlg{background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center}
#nx-dlg .bx{width:min(420px,94vw);background:#fff;color:#111;border-radius:6px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.5);font-size:12px}
#nx-dlg .hd{padding:7px 10px;color:#fff;font-weight:700;background:color-mix(in srgb,var(--nx-ac) 75%,#0a1a2a)}
#nx-dlg .bd{padding:14px 12px;white-space:pre-wrap}
#nx-dlg .ft{padding:8px 10px;background:#f0f0f0;text-align:right}
body.nx-era-81 #nx-dlg{align-items:center}
body.nx-era-81 #nx-dlg .bx{width:100vw;border-radius:0;background:var(--nx-ac);color:#fff}
body.nx-era-81 #nx-dlg .hd{background:transparent;font-size:18px;font-weight:300}
body.nx-era-81 #nx-dlg .ft{background:transparent}
#nx-flip{background:rgba(0,10,25,.72);perspective:1400px;overflow:hidden}
#nx-flip .st{position:absolute;left:50%;top:52%;transform-style:preserve-3d}
#nx-flip .cd{position:absolute;left:-240px;top:-160px;width:480px;height:320px;background:#f5f6f7;border:1px solid rgba(255,255,255,.7);border-radius:8px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.6);transition:transform .35s ease,opacity .35s;cursor:pointer}
#nx-flip .cd .tt{height:26px;line-height:26px;padding:0 8px;color:#fff;font:700 12px 'Segoe UI',Tahoma,sans-serif;background:color-mix(in srgb,var(--nx-ac) 70%,#0a1a2a)}
#nx-flip .cd .nx-pv{width:100%;height:294px}
#nx-flip .cd .nx-pv-in{transform:scale(.6)}
#nx-flip .cap{position:absolute;left:0;right:0;bottom:24px;text-align:center;color:#fff;font-size:14px;text-shadow:0 1px 3px #000}
.nx-pv{width:200px;height:125px;overflow:hidden;position:relative;background:#fff;color:#111;font-size:12px}
.nx-pv-in{width:800px;transform:scale(.25);transform-origin:0 0;pointer-events:none}
#nx-thumb{position:fixed;bottom:36px;z-index:80;background:color-mix(in srgb,var(--nx-ac) 40%,rgba(15,25,40,.85));border:1px solid rgba(255,255,255,.5);border-radius:6px;padding:4px;color:#fff;font:11px 'Segoe UI',Tahoma,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.5)}
#nx-thumb .tt{padding:2px 2px 4px;font-weight:700}
#nx-jl,#nx-ac-pop,#nx-setfly{position:fixed;z-index:85;width:240px;background:#f5f7fa;color:#111;border:1px solid #7a8899;border-radius:6px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:12px 'Segoe UI',Tahoma,sans-serif;padding:6px}
#nx-jl h5,#nx-ac-pop h5{margin:4px 2px;font-size:11px;color:#1e3a8a}
#nx-jl .it,#nx-ac-pop .it,#nx-setfly .it{padding:4px 6px;border-radius:3px;cursor:pointer;display:flex;gap:6px;align-items:center}
#nx-jl .it:hover,#nx-setfly .it:hover{background:#dcebfc}
#nx-ac-pop .it{cursor:default}
/* ---- 8.1 start screen, charms, lock ---- */
#nx-s8{background:var(--nx-ac);color:#fff;overflow:auto;padding:28px 40px;display:none}
#nx-s8.on{display:block}
#nx-s8 .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;gap:10px;flex-wrap:wrap}
#nx-s8 h1{font-size:34px;font-weight:300;margin:0}
#nx-s8 input{background:rgba(255,255,255,.95);border:0;padding:6px 10px;width:220px;font-size:13px;color:#111}
#nx-tiles{display:grid;grid-template-rows:repeat(4,72px);grid-auto-columns:72px;grid-auto-flow:column dense;gap:6px}
.nx-ti{position:relative;overflow:hidden;cursor:pointer;color:#fff;padding:6px;font-size:11px;user-select:none;outline-offset:2px}
.nx-ti.s{grid-row:span 1;grid-column:span 1}
.nx-ti.m{grid-row:span 2;grid-column:span 2}
.nx-ti.w{grid-row:span 2;grid-column:span 4}
.nx-ti .nm{position:absolute;left:6px;bottom:4px;right:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nx-ti .ic{font-size:28px}
.nx-ti.s .ic{font-size:24px}
.nx-ti.s .nm{display:none}
.nx-ti .lv{font-size:12px;line-height:1.25;max-height:100%;overflow:hidden}
.nx-ti.s .lv{display:none}
.nx-ti .rs{position:absolute;right:2px;top:2px;font-size:10px;opacity:0;background:rgba(0,0,0,.35);border:0;color:#fff;cursor:pointer;padding:0 3px}
.nx-ti:hover .rs,.nx-ti:focus .rs{opacity:1}
.nx-ti:hover{outline:2px solid rgba(255,255,255,.6)}
.nx-ti .bg{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.45}
.nx-ti>*:not(.bg){position:relative}
.nx-ti .nm{position:absolute}
.nx-ti .rs{position:absolute}
@media (max-width:700px){#nx-s8{padding:16px}#nx-tiles{grid-template-rows:none;grid-auto-rows:72px;grid-template-columns:repeat(4,1fr);grid-auto-columns:auto;grid-auto-flow:row dense}.nx-ti.w{grid-column:span 4}#nx-s8 h1{font-size:24px}}
.nx-hot{position:fixed;width:8px;height:8px;z-index:88;display:none}
body.nx-era-81:not(.nx-mob) .nx-hot{display:block}
#nx-hot-tl{left:0;top:0}#nx-hot-bl{left:0;bottom:0}#nx-hot-tr{right:0;top:0}#nx-hot-br{right:0;bottom:0}
#nx-charms{position:fixed;right:0;top:0;bottom:0;width:86px;z-index:89;background:rgba(17,17,17,.92);display:none;flex-direction:column;justify-content:center;gap:6px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#nx-charms.on{display:flex}
#nx-charms button{background:transparent;border:0;color:#fff;font:11px 'Segoe UI',Tahoma,sans-serif;padding:10px 0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px}
#nx-charms button span{font-size:24px}
#nx-charms button:hover{background:rgba(255,255,255,.12)}
#nx-chclock{position:fixed;left:40px;bottom:60px;z-index:89;color:#fff;background:rgba(17,17,17,.88);padding:14px 20px;display:none;font-family:'Segoe UI',Tahoma,sans-serif}
#nx-chclock.on{display:block}
#nx-chclock b{font-size:52px;font-weight:300;display:block;line-height:1}
#nx-lock{background:linear-gradient(135deg,var(--nx-ac),#000 160%);color:#fff;display:flex;flex-direction:column;justify-content:flex-end;padding:0 0 12vh 6vw;touch-action:none;transition:transform .35s ease;cursor:grab}
#nx-lock .t{font-size:96px;font-weight:200;line-height:1}
#nx-lock .d{font-size:30px;font-weight:300}
#nx-lock .h{position:absolute;left:0;right:0;bottom:24px;text-align:center;opacity:.75;font-size:13px}
@media (max-width:700px){#nx-lock .t{font-size:64px}#nx-lock .d{font-size:20px}}
.nx-pz{font:12px Tahoma,sans-serif;color:#111}
.nx-pz .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.nx-pz .card{border:2px solid #c9d3e0;border-radius:6px;cursor:pointer;overflow:hidden;background:#fff}
.nx-pz .card.on{border-color:#2a6fb0;box-shadow:0 0 0 2px #93c5fd}
.nx-pz .card .pv{height:70px}
.nx-pz .card div.l{padding:4px 6px;font-weight:700}
.nx-pz .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}
.nx-pz .sw{width:22px;height:22px;border:2px solid #fff;outline:1px solid #888;cursor:pointer}
.nx-lib{display:flex;gap:8px;min-height:340px;font:12px Tahoma,sans-serif;color:#111}
.nx-lib .nav{width:150px;flex:0 0 auto;background:#eef3fa;border:1px solid #c6d3e3;padding:4px}
.nx-lib .nav div{padding:4px;cursor:pointer;border-radius:3px}
.nx-lib .nav div.on,.nx-lib .nav div:hover{background:#cce4f7}
.nx-lib .main{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.nx-lib table{width:100%;border-collapse:collapse;background:#fff}
.nx-lib td,.nx-lib th{padding:3px 6px;border-bottom:1px solid #eee;text-align:left;font-size:11px}
.nx-lib tr.f:hover{background:#e5f1fb;cursor:pointer}
.nx-lib pre{background:#fff;border:1px solid #ccd;padding:6px;max-height:140px;overflow:auto;white-space:pre-wrap;margin:0}
@media (max-width:700px){.nx-lib{flex-direction:column}.nx-lib .nav{width:auto;display:flex;flex-wrap:wrap}}
@media (max-width:700px){#nx-sidebar,#nx-snapghost{display:none!important}body.nx-era-vista #nx-wall::before{animation:none}}
@media (prefers-reduced-motion:reduce){#nx-wall::before{animation:none!important}#nx-flip .cd,#nx-lock,.nx-ti{transition:none!important}}
body.nx-era-vista,body.nx-era-7,body.nx-era-81{--nx-ok:1}
`;

  window.nxEraCss = function () {
    if (g$('nx-era-css')) return;
    const s = document.createElement('style'); s.id = 'nx-era-css'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  };

  /* ------------------------------------------------------------------
     DOM hooks (built once, stay in place; CSS shows them per era)
  ------------------------------------------------------------------ */
  window.nxEraHook = function () {
    const body = document.body; if (!body) return;
    if (!g$('nx-wall')) { const w = document.createElement('div'); w.id = 'nx-wall'; w.setAttribute('aria-hidden', 'true'); body.insertBefore(w, body.firstChild); }
    const foot = document.querySelector('footer.xt');
    const left = foot ? foot.firstElementChild : null;
    const sb = foot ? foot.querySelector("button[aria-label='Start Menu']") : null;
    if (sb && !sb.id) sb.id = 'nx-startbtn';
    if (sb && !sb.querySelector('.nx-orb')) { const o = document.createElement('span'); o.className = 'nx-orb'; o.textContent = '✦'; sb.appendChild(o); }
    if (left) {
      left.querySelectorAll('button').forEach(b => { if (b !== sb && /openApp\(/.test(b.getAttribute('onclick') || '')) b.classList.add('nx-ql'); });
      if (!g$('nx-superbar')) { const s = document.createElement('div'); s.id = 'nx-superbar'; s.setAttribute('role', 'toolbar'); s.setAttribute('aria-label', 'Superbar'); if (sb && sb.nextSibling) left.insertBefore(s, sb.nextSibling); else left.appendChild(s); }
    }
    const tray = foot ? foot.lastElementChild : null;
    if (tray && !g$('nx-flag')) {
      tray.insertAdjacentHTML('afterbegin', "<span id='nx-flag' role='button' tabindex='0' title='Action Center' onclick='nxEraActionCenter(event)'>🚩</span>");
      tray.insertAdjacentHTML('beforeend', "<span id='nx-peek' role='button' tabindex='0' title='Show desktop (Aura Peek)' onclick='nxEraShowDesktop()' onmouseenter='nxEraPeek(true)' onmouseleave='nxEraPeek(false)'></span>");
    }
    /* Start menu: search box + era switcher */
    const xm = g$('xm');
    if (xm) {
      const cols = xm.children[1];
      const lc = cols ? cols.firstElementChild : null;
      if (lc && !lc.id) lc.id = 'nx-smcol';
      if (lc && !g$('nx-sm-search')) lc.insertAdjacentHTML('afterbegin', "<div id='nx-sm-search'><input id='nx-sm-q' type='search' placeholder='Start Search' aria-label='Start Search' autocomplete='off' oninput='nxEraSmFilter(this.value)' onkeydown='nxEraSmKey(event)'><div id='nx-sm-res' role='listbox'></div></div>");
      const ft = xm.lastElementChild;
      if (ft && !g$('nx-era-row')) {
        ft.insertAdjacentHTML('afterbegin', "<div id='nx-era-row' aria-label='Desktop era'><span>Era:</span>" +
          Object.keys(ERAS).map(k => "<button type='button' data-era='" + k + "' onclick='NXERA.set(\"" + k + "\")' title='" + ERAS[k] + "'>" + (k === '81' ? '8.1' : k === 'xp' ? 'XP' : k === 'vista' ? 'Vista' : '7') + '</button>').join('') +
          "<button type='button' title='Personalize' onclick='openApp(\"nxpersonalize\")'>🎨</button><button type='button' title='Lock' onclick='nxEraLock()'>🔒</button></div>");
        ft.style.justifyContent = 'flex-end';
      }
    }
    /* title bar of #xw: snap button + drag */
    const xw = g$('xw');
    const tb = xw ? xw.querySelector('.xb') : null;
    if (tb && !g$('nx-snapbtn')) {
      const btns = tb.lastElementChild;
      if (btns) btns.insertAdjacentHTML('afterbegin', "<button id='nx-snapbtn' class='w-5 h-4 bg-slate-200 text-black text-[10px] font-bold leading-none' title='Snap / maximize' aria-label='Snap window' onclick='nxEraSnapCycle()'>▢</button>");
      tb.addEventListener('pointerdown', nxDragStart);
      tb.addEventListener('dblclick', (e) => { if (era !== 'xp' && !isMobile() && !e.target.closest('button')) nxEraSnap(xw.classList.contains('nx-snap-max') ? 'none' : 'max'); });
    }
    if (!g$('nx-snapghost')) body.insertAdjacentHTML('beforeend', "<div id='nx-snapghost'></div>");
    /* Start menu entries */
    const apm = g$('all-progs-menu');
    if (apm) [['nxpersonalize', '🎨 Personalize (Desktop Eras)'], ['nxlib', '📚 Libraries'], ['nxpcsettings', '🛠 PC settings']].forEach(([k, t]) => {
      if (apm.innerHTML.indexOf('openApp("' + k + '")') >= 0) return;
      apm.insertAdjacentHTML('beforeend', "<div class='menu-item' onclick='openApp(\"" + k + "\")'>" + t + '</div>');
    });
  };

  /* ------------------------------------------------------------------
     Recent / pins / jump lists (localStorage)
  ------------------------------------------------------------------ */
  window.nxEraRecent = function () { const r = lsGet('nx_era_recent', []); return Array.isArray(r) ? r.filter(k => hasApps() && APPS[k]) : []; };
  window.nxEraPins = function () { const p = lsGet('nx_era_pins', null); return (Array.isArray(p) ? p : PIN_DEF).filter(k => hasApps() && APPS[k]); };
  window.nxEraTogglePin = function (k) { const p = nxEraPins(); const i = p.indexOf(k); if (i >= 0) p.splice(i, 1); else p.push(k); lsSet('nx_era_pins', p); nxEraSuperbar(); nxEraCloseFly(); };
  window.nxEraLog = function (k) {
    if (!hasApps() || !APPS[k]) return;
    const r = nxEraRecent().filter(x => x !== k); r.unshift(k); lsSet('nx_era_recent', r.slice(0, 20));
    const j = lsGet('nx_era_jl', {}); j[k] = [Date.now()].concat(Array.isArray(j[k]) ? j[k] : []).slice(0, 5); lsSet('nx_era_jl', j);
    session[k] = (session[k] || 0) + 1;
  };
  /* documents an app saved in localStorage (best effort: keys mentioning the app) */
  window.nxEraDocsFor = function (k) {
    const out = [];
    try {
      const keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      const al = { notepad: ['notepad', 'docs'], wordpad: ['wordpad', 'docs'], pet: ['navi', 'pet'], gero: ['gero'], ide: ['ide'], moarzilla: ['mzf', 'moarzilla'] };
      const pats = al[k] || [k];
      keys.filter(x => x && x.indexOf('nx_') === 0 && x.indexOf('nx_era') !== 0 && pats.some(p => x.indexOf(p) >= 0)).forEach(x => {
        const v = lsGet(x, null);
        if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).slice(0, 5).forEach(n => out.push(n));
        else if (Array.isArray(v)) v.slice(0, 5).forEach(o => out.push(o && (o.sub || o.title || o.name || o.t) ? String(o.sub || o.title || o.name || o.t) : x));
      });
    } catch (_) {}
    return out.slice(0, 6);
  };

  /* ------------------------------------------------------------------
     Previews (clone DOM snapshot, scaled; ids + handlers stripped)
  ------------------------------------------------------------------ */
  window.nxEraPreview = function (k) {
    const box = document.createElement('div'); box.className = 'nx-pv';
    const inner = document.createElement('div'); inner.className = 'nx-pv-in'; box.appendChild(inner);
    let live = null;
    try {
      if (k === curApp && xwOpen() && g$('wc')) { live = g$('wc'); inner.appendChild(live.cloneNode(true)); }
      else if (hasApps() && APPS[k] && typeof APPS[k].h === 'string') { const t = document.createElement('template'); t.innerHTML = APPS[k].h; inner.appendChild(t.content.cloneNode(true)); }
      else inner.innerHTML = "<div style='font-size:90px;padding:40px'>" + ico(k) + '</div>';
      inner.querySelectorAll('script,iframe,video,audio,object,embed').forEach(n => n.remove());
      inner.querySelectorAll('*').forEach(n => { Array.from(n.attributes).forEach(a => { if (a.name === 'id' || /^on/i.test(a.name) || a.name === 'autofocus') n.removeAttribute(a.name); }); });
      if (live) {
        const a = live.querySelectorAll('canvas'), b = inner.querySelectorAll('canvas');
        b.forEach((c, i) => { try { if (a[i]) { c.width = a[i].width; c.height = a[i].height; c.getContext('2d').drawImage(a[i], 0, 0); } } catch (_) {} });
      }
    } catch (_) {}
    return box;
  };

  /* ------------------------------------------------------------------
     Superbar (Nexus 7): pinned + running, badges, thumbs, jump lists
  ------------------------------------------------------------------ */
  let thumbT = 0;
  window.nxEraSuperbar = function () {
    const bar = g$('nx-superbar'); if (!bar) return;
    if (era !== '7') { bar.innerHTML = ''; return; }
    const items = nxEraPins().slice();
    if (curApp && xwOpen() && items.indexOf(curApp) < 0) items.push(curApp);
    bar.innerHTML = items.map(k => {
      const run = k === curApp && xwOpen();
      const n = session[k] || 0;
      return "<button type='button' class='nx-sbi" + (run ? ' nx-run' : '') + "' data-k='" + esc(k) + "' aria-label='" + esc(appT(k)) + (run ? ' (open)' : '') + "' title='" + esc(appT(k)) + (n ? ' · opened ' + n + 'x this session' : '') + "'>" + ico(k) + (run ? '<b>1</b>' : '') + '</button>';
    }).join('');
    bar.querySelectorAll('.nx-sbi').forEach(b => {
      const k = b.getAttribute('data-k');
      b.onclick = () => { if (k === curApp && xwOpen()) { cls(); } else openApp(k); };
      b.oncontextmenu = (e) => { e.preventDefault(); nxEraJumpList(k, b); };
      b.onmouseenter = () => { clearTimeout(thumbT); thumbT = setTimeout(() => nxEraThumb(k, b), 380); };
      b.onmouseleave = () => { clearTimeout(thumbT); const t = g$('nx-thumb'); if (t) t.remove(); };
    });
  };
  window.nxEraThumb = function (k, el) {
    const old = g$('nx-thumb'); if (old) old.remove();
    if (isMobile()) return;
    const d = document.createElement('div'); d.id = 'nx-thumb';
    d.innerHTML = "<div class='tt'>" + esc(appT(k)) + '</div>';
    d.appendChild(nxEraPreview(k));
    const r = el.getBoundingClientRect();
    d.style.left = Math.max(4, Math.min(window.innerWidth - 214, r.left + r.width / 2 - 104)) + 'px';
    document.body.appendChild(d);
  };
  window.nxEraCloseFly = function () { ['nx-jl', 'nx-ac-pop', 'nx-setfly', 'nx-thumb'].forEach(id => { const e = g$(id); if (e) e.remove(); }); };
  window.nxEraJumpList = function (k, el) {
    nxEraCloseFly();
    const j = (lsGet('nx_era_jl', {})[k]) || [];
    const docs = nxEraDocsFor(k);
    const pinned = nxEraPins().indexOf(k) >= 0;
    const d = document.createElement('div'); d.id = 'nx-jl'; d.setAttribute('role', 'menu');
    d.innerHTML = '<h5>Recent</h5>' +
      (docs.length ? docs.map(n => "<div class='it' data-a='open'>📄 " + esc(n) + '</div>').join('') : '') +
      (j.length ? j.map(t => "<div class='it' data-a='open'>🕘 Opened " + esc(new Date(t).toLocaleString()) + '</div>').join('') : (docs.length ? '' : "<div class='it' style='opacity:.6'>Nothing yet</div>")) +
      '<h5>Tasks</h5>' +
      "<div class='it' data-a='open'>" + ico(k) + ' ' + esc(appT(k)) + '</div>' +
      "<div class='it' data-a='pin'>📌 " + (pinned ? 'Unpin from taskbar' : 'Pin to taskbar') + '</div>' +
      (k === curApp && xwOpen() ? "<div class='it' data-a='close'>✕ Close window</div>" : '') +
      "<div class='it' data-a='clear'>🧹 Clear this list</div>";
    d.querySelectorAll('.it[data-a]').forEach(it => it.onclick = () => {
      const a = it.getAttribute('data-a');
      if (a === 'open') openApp(k);
      else if (a === 'pin') nxEraTogglePin(k);
      else if (a === 'close') cls();
      else if (a === 'clear') { const all = lsGet('nx_era_jl', {}); delete all[k]; lsSet('nx_era_jl', all); }
      nxEraCloseFly();
    });
    document.body.appendChild(d);
    const r = el.getBoundingClientRect();
    d.style.left = Math.max(4, Math.min(window.innerWidth - 248, r.left)) + 'px';
    d.style.bottom = (window.innerHeight - r.top + 4) + 'px';
  };
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest || !e.target.closest('#nx-jl,#nx-ac-pop,#nx-setfly,#nx-flag,#nx-charms')) { ['nx-jl', 'nx-ac-pop', 'nx-setfly'].forEach(id => { const x = g$(id); if (x) x.remove(); }); } }, true);

  /* ------------------------------------------------------------------
     Aura Peek / show desktop / Shake
  ------------------------------------------------------------------ */
  let peekT = 0, hiddenApp = null;
  window.nxEraPeek = function (on) { clearTimeout(peekT); if (on) peekT = setTimeout(() => document.body.classList.add('nx-peeking'), 450); else document.body.classList.remove('nx-peeking'); };
  window.nxEraShowDesktop = function () {
    document.body.classList.remove('nx-peeking');
    if (xwOpen()) { hiddenApp = curApp; cls(); say('Showing desktop'); }
    else if (hiddenApp) { const k = hiddenApp; hiddenApp = null; openApp(k); }
  };

  /* ------------------------------------------------------------------
     Drag, Aura Snap, Aura Shake (#xw, desktop eras, not mobile)
  ------------------------------------------------------------------ */
  let drag = null;
  window.nxEraSnap = function (where) {
    const w = g$('xw'); if (!w) return;
    w.classList.remove('nx-snap-l', 'nx-snap-r', 'nx-snap-max');
    if (where === 'l') w.classList.add('nx-snap-l');
    else if (where === 'r') w.classList.add('nx-snap-r');
    else if (where === 'max') w.classList.add('nx-snap-max');
    if (where && where !== 'none') { w.style.left = ''; w.style.top = ''; }
    const b = g$('nx-snapbtn'); if (b) b.textContent = where === 'max' ? '❐' : '▢';
  };
  window.nxEraSnapCycle = function () {
    if (isMobile()) return;
    const w = g$('xw'); if (!w) return;
    const order = ['none', 'max', 'l', 'r'];
    const cur = w.classList.contains('nx-snap-max') ? 'max' : w.classList.contains('nx-snap-l') ? 'l' : w.classList.contains('nx-snap-r') ? 'r' : 'none';
    nxEraSnap(order[(order.indexOf(cur) + 1) % order.length]);
  };
  function nxDragStart(e) {
    if (era === 'xp' || isMobile() || e.button !== 0 || (e.target.closest && e.target.closest('button'))) return;
    const w = g$('xw'); if (!w || w.classList.contains('nx-full')) return;
    if (w.classList.contains('nx-snap-l') || w.classList.contains('nx-snap-r') || w.classList.contains('nx-snap-max')) nxEraSnap('none');
    const r = w.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, lastX: e.clientX, dir: 0, flips: [], zone: null };
    window.addEventListener('pointermove', nxDragMove); window.addEventListener('pointerup', nxDragEnd, { once: true });
  }
  function nxDragMove(e) {
    if (!drag) return;
    const w = g$('xw');
    w.style.left = Math.max(-200, Math.min(window.innerWidth - 80, e.clientX - drag.dx)) + 'px';
    w.style.top = Math.max(0, Math.min(window.innerHeight - 60, e.clientY - drag.dy)) + 'px';
    const dx = e.clientX - drag.lastX;
    if (Math.abs(dx) > 18) { const d = dx > 0 ? 1 : -1; if (drag.dir && d !== drag.dir) drag.flips.push(Date.now()); drag.dir = d; drag.lastX = e.clientX; }
    drag.flips = drag.flips.filter(t => Date.now() - t < 700);
    if (drag.flips.length >= 4) { drag.flips = []; nxEraShake(); }
    const z = e.clientX <= 6 ? 'l' : e.clientX >= window.innerWidth - 6 ? 'r' : e.clientY <= 4 ? 'max' : null;
    drag.zone = z;
    const gh = g$('nx-snapghost');
    if (gh) {
      if (!z) gh.style.display = 'none';
      else { const half = era === '81' ? 0.66 : 0.5; gh.style.display = 'block'; gh.style.top = '0'; gh.style.bottom = '32px'; gh.style.left = z === 'r' ? (100 - half * 100) + 'vw' : '0'; gh.style.width = z === 'max' ? '100vw' : (half * 100) + 'vw'; }
    }
  }
  function nxDragEnd() {
    window.removeEventListener('pointermove', nxDragMove);
    const gh = g$('nx-snapghost'); if (gh) gh.style.display = 'none';
    if (drag && drag.zone) nxEraSnap(drag.zone);
    drag = null;
  }
  window.nxEraShake = function () {
    const on = document.body.classList.toggle('nx-shaken');
    const xm = g$('xm'); if (xm) xm.style.display = 'none';
    nxEraCloseFly();
    say(on ? 'Shake: everything else minimized' : 'Shake: everything restored');
    beep(on ? [660, 440] : [440, 660]);
  };

  /* ------------------------------------------------------------------
     Start menu search (Vista / 7): filters APPS live
  ------------------------------------------------------------------ */
  window.nxEraSmFilter = function (q) {
    const xm = g$('xm'), res = g$('nx-sm-res'); if (!xm || !res) return;
    q = String(q || '').trim().toLowerCase();
    xm.classList.toggle('nx-searching', !!q);
    if (!q || !hasApps()) { res.innerHTML = ''; return; }
    const hits = Object.keys(APPS).filter(k => (k + ' ' + appT(k) + ' ' + appL(k)).toLowerCase().indexOf(q) >= 0).slice(0, 14);
    res.innerHTML = '<div style="font-size:10px;color:#555;padding:2px 4px">Programs (' + hits.length + ')</div>' +
      (hits.length ? hits.map((k, i) => "<div class='menu-item' role='option' data-k='" + esc(k) + "'" + (i === 0 ? " style='background:#dcebfc'" : '') + " onclick='openApp(\"" + esc(k) + "\")'>" + ico(k) + ' ' + esc(appT(k)) + '</div>').join('') : "<div style='padding:6px;color:#666'>No programs match.</div>");
  };
  window.nxEraSmKey = function (e) {
    if (e.key === 'Enter') { const f = document.querySelector('#nx-sm-res [data-k]'); if (f) openApp(f.getAttribute('data-k')); }
    if (e.key === 'Escape') { e.stopPropagation(); const i = g$('nx-sm-q'); if (i && i.value) { i.value = ''; nxEraSmFilter(''); } else { const xm = g$('xm'); if (xm) xm.style.display = 'none'; } }
  };

  /* ------------------------------------------------------------------
     Era-aware Start (Ctrl+Esc, Start buttons)
  ------------------------------------------------------------------ */
  window.nxEraStart = function () {
    if (era === '81') { nxEraStartScreen(); return; }
    const xm = g$('xm'); if (!xm) return;
    xm.style.display = (xm.style.display === 'none' || !xm.style.display) ? 'block' : 'none';
    if (xm.style.display === 'block' && (era === 'vista' || era === '7')) setTimeout(() => { const i = g$('nx-sm-q'); if (i) { i.value = ''; nxEraSmFilter(''); try { i.focus(); } catch (_) {} } }, 30);
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('button') : null;
    if (!b || era === 'xp') return;
    const oc = b.getAttribute('onclick') || '';
    if (!/^\s*tgM\(\)\s*;?\s*$/.test(oc) || b.closest('#xm')) return;
    if (era === '81') { e.preventDefault(); e.stopPropagation(); nxEraStartScreen(); }
    else setTimeout(() => { const xm = g$('xm'); if (xm && xm.style.display === 'block') { const i = g$('nx-sm-q'); if (i) { i.value = ''; nxEraSmFilter(''); try { i.focus(); } catch (_) {} } } }, 30);
  }, true);

  /* ------------------------------------------------------------------
     Nexus Account Control (dim confirm) for destructive actions
  ------------------------------------------------------------------ */
  const DESTRUCT = /\b(clear|delete|erase|reset|format|wipe|uninstall|discard|purge|remove all)\b/i;
  window.nxEraConfirm = function (what, onOk) {
    const old = g$('nx-uac'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'nx-uac'; d.className = 'nx-ov'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = "<div class='bx'><div class='hd'>🛡 Nexus Account Control</div><div class='bd'><b>A program needs your permission to continue.</b><p style='margin:8px 0 0'>Action: <b>" + esc(what) + "</b></p><p style='margin:6px 0 0;color:#555'>This may remove data saved in this browser. If you started this action, continue.</p></div><div class='ft'><button type='button' data-r='1'>Continue</button><button type='button' data-r='0'>Cancel</button></div></div>";
    const done = (ok) => { d.remove(); if (ok) { try { onOk(); } catch (_) {} } else say('Cancelled'); };
    d.querySelectorAll('[data-r]').forEach(b => b.onclick = () => done(b.getAttribute('data-r') === '1'));
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } });
    document.body.appendChild(d);
    beep([880, 660], 0.08);
    try { d.querySelector('[data-r="0"]').focus(); } catch (_) {}
  };
  document.addEventListener('click', (e) => {
    if (era === 'xp') return;
    const el = e.target.closest ? e.target.closest('button,.menu-item,[role=button],input[type=button],input[type=submit]') : null;
    if (!el || el.closest('#nx-uac') || el.dataset.nxUacOk === '1' || el.dataset.nxSafe === '1') return;
    const label = ((el.innerText || el.textContent || el.value || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '')).trim();
    if (!DESTRUCT.test(label) || label.length > 80) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    nxEraConfirm(label.replace(/\s+/g, ' '), () => { el.dataset.nxUacOk = '1'; try { el.click(); } finally { delete el.dataset.nxUacOk; } });
  }, true);

  /* ------------------------------------------------------------------
     Dialogs: alert() restyled in non-XP eras (restored in XP)
  ------------------------------------------------------------------ */
  window.nxEraDialog = function (msg, title) {
    const old = g$('nx-dlg'); if (old) old.remove();
    const d = document.createElement('div'); d.id = 'nx-dlg'; d.className = 'nx-ov'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    d.innerHTML = "<div class='bx'><div class='hd'>" + esc(title || ERAS[era] || 'Nexus') + "</div><div class='bd'>ℹ️ " + esc(msg) + "</div><div class='ft'><button type='button'>OK</button></div></div>";
    const close = () => d.remove();
    d.querySelector('button').onclick = close;
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(); } });
    document.body.appendChild(d);
    say(String(msg));
    try { d.querySelector('button').focus(); } catch (_) {}
  };

  /* ------------------------------------------------------------------
     Action Center (real checks)
  ------------------------------------------------------------------ */
  window.nxEraChecks = async function () {
    const c = [];
    c.push({ ok: navigator.onLine !== false, t: navigator.onLine !== false ? 'Online: network connection available' : 'Offline: live tiles and weather will wait' });
    c.push({ ok: location.protocol === 'https:', t: location.protocol === 'https:' ? 'Secure connection (HTTPS)' : 'Not HTTPS: page loaded over ' + location.protocol.replace(':', '') });
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const e = await navigator.storage.estimate();
        const pct = e.quota ? Math.round(e.usage / e.quota * 1000) / 10 : 0;
        c.push({ ok: pct < 80, t: 'Storage: ' + (e.usage / 1048576).toFixed(1) + ' MB used of ' + (e.quota / 1073741824).toFixed(1) + ' GB (' + pct + '%)' });
        if (navigator.storage.persisted) { const p = await navigator.storage.persisted(); c.push({ ok: true, info: 1, t: p ? 'Storage is persistent' : 'Storage may be cleared by the browser under pressure' }); }
      } else c.push({ ok: true, info: 1, t: 'Storage estimate not available in this browser' });
    } catch (_) { c.push({ ok: true, info: 1, t: 'Storage estimate unavailable' }); }
    const cores = navigator.hardwareConcurrency || 0;
    c.push({ ok: true, info: 1, t: 'Performance: ' + (cores ? cores + ' CPU threads' : 'unknown CPU') + (document.body.classList.contains('nx-aura-off') ? ' · Aura off' : ' · Aura on') });
    if (reduced()) c.push({ ok: true, info: 1, t: 'Reduced motion is on: animations are calmed' });
    return c;
  };
  window.nxEraFlagUpdate = async function () {
    const f = g$('nx-flag'); if (!f || era === 'xp') return;
    try { const c = await nxEraChecks(); const bad = c.filter(x => !x.ok); f.classList.toggle('nx-warn', bad.length > 0); f.title = 'Action Center: ' + (bad.length ? bad.length + ' message(s)' : 'no issues'); } catch (_) {}
  };
  window.nxEraActionCenter = async function (ev) {
    if (ev) ev.stopPropagation();
    const ex = g$('nx-ac-pop'); if (ex) { ex.remove(); return; }
    nxEraCloseFly();
    const d = document.createElement('div'); d.id = 'nx-ac-pop'; d.innerHTML = '<h5>Action Center</h5><div class="it">Checking…</div>';
    d.style.right = '8px'; d.style.bottom = '38px';
    document.body.appendChild(d);
    const c = await nxEraChecks();
    d.innerHTML = '<h5>Action Center</h5>' + c.map(x => "<div class='it'>" + (x.ok ? (x.info ? 'ℹ️' : '✅') : '⚠️') + ' ' + esc(x.t) + '</div>').join('') +
      "<div style='text-align:right;margin-top:4px'><button class='xo px-2' type='button' onclick='openApp(\"nxpersonalize\")'>Open Personalize</button></div>";
    nxEraFlagUpdate();
  };
  window.addEventListener('online', () => { try { nxEraFlagUpdate(); } catch (_) {} });
  window.addEventListener('offline', () => { try { nxEraFlagUpdate(); } catch (_) {} });

  /* ------------------------------------------------------------------
     Shared live data: weather (Open-Meteo), Wikipedia featured feed
  ------------------------------------------------------------------ */
  const WMO = (c) => c === 0 ? ['☀️', 'Clear'] : c <= 2 ? ['🌤', 'Partly cloudy'] : c === 3 ? ['☁️', 'Overcast'] : c <= 48 ? ['🌫', 'Fog'] : c <= 57 ? ['🌦', 'Drizzle'] : c <= 67 ? ['🌧', 'Rain'] : c <= 77 ? ['❄️', 'Snow'] : c <= 82 ? ['🌧', 'Showers'] : c <= 86 ? ['🌨', 'Snow showers'] : ['⛈', 'Thunderstorm'];
  let wxCache = null, wikiCache = null;
  window.nxEraGeo = function () {
    if (!navigator.geolocation) { nxEraDialog('Location is not available in this browser.'); return; }
    navigator.geolocation.getCurrentPosition((p) => { lsSet('nx_era_geo', { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), n: 'My location' }); wxCache = null; nxEraWeather(true); }, () => nxEraDialog('Location permission was not given. Weather stays on the default city.'), { timeout: 10000 });
  };
  window.nxEraWeather = async function (force) {
    const geo = lsGet('nx_era_geo', { lat: 36.166, lon: -86.784, n: 'Nashville' });
    if (!force && wxCache && Date.now() - wxCache.at < 20 * 60000) { nxEraPaintWx(); return wxCache; }
    try {
      const j = await getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + geo.lat + '&longitude=' + geo.lon + '&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=1');
      const cur = j && j.current;
      if (!cur) throw new Error('no data');
      const w = WMO(cur.weather_code);
      wxCache = { at: Date.now(), n: geo.n, t: Math.round(cur.temperature_2m), i: w[0], c: w[1], hi: j.daily ? Math.round(j.daily.temperature_2m_max[0]) : null, lo: j.daily ? Math.round(j.daily.temperature_2m_min[0]) : null, wind: Math.round(cur.wind_speed_10m), hum: cur.relative_humidity_2m };
    } catch (_) { wxCache = { at: Date.now() - 18 * 60000, n: geo.n, err: 1 }; }
    nxEraPaintWx();
    return wxCache;
  };
  window.nxEraPaintWx = function () {
    const w = wxCache; if (!w) return;
    const html = w.err ? "<div style='opacity:.8'>Weather unavailable (offline or blocked). " + esc(w.n) + '</div>' :
      "<div style='font-size:26px;line-height:1'>" + w.i + ' ' + w.t + "°F</div><div>" + esc(w.c) + ' · ' + esc(w.n) + '</div>' + (w.hi != null ? '<div>H ' + w.hi + '° L ' + w.lo + '° · 💨 ' + w.wind + ' mph</div>' : '');
    document.querySelectorAll('.nx-wx-live').forEach(n => { n.innerHTML = html; });
  };
  window.nxEraWiki = async function () {
    if (wikiCache) return wikiCache;
    const d = new Date(), y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    try {
      const ss = sessionStorage.getItem('nx_era_wiki_' + y + m + dd);
      if (ss) { wikiCache = JSON.parse(ss); return wikiCache; }
    } catch (_) {}
    const out = { tfa: null, otd: [], imgs: [] };
    try {
      const j = await getJSON('https://en.wikipedia.org/api/rest_v1/feed/featured/' + y + '/' + m + '/' + dd);
      if (j.tfa) out.tfa = { t: j.tfa.normalizedtitle || j.tfa.title, x: j.tfa.extract || '', img: j.tfa.thumbnail ? j.tfa.thumbnail.source : '', url: j.tfa.content_urls ? j.tfa.content_urls.desktop.page : '' };
      if (Array.isArray(j.onthisday)) out.otd = j.onthisday.slice(0, 8).map(e => ({ y: e.year, t: e.text }));
      if (j.image && j.image.thumbnail) out.imgs.push({ src: j.image.thumbnail.source, t: (j.image.description && j.image.description.text ? j.image.description.text.replace(/<[^>]*>/g, '') : 'Picture of the day') });
      if (out.tfa && out.tfa.img) out.imgs.push({ src: out.tfa.img, t: out.tfa.t });
      if (j.mostread && Array.isArray(j.mostread.articles)) j.mostread.articles.filter(a => a.thumbnail).slice(0, 5).forEach(a => out.imgs.push({ src: a.thumbnail.source, t: a.normalizedtitle || a.title }));
    } catch (_) {}
    if (!out.otd.length) {
      try { const j2 = await getJSON('https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/' + m + '/' + dd); if (j2 && Array.isArray(j2.events)) out.otd = j2.events.slice(0, 8).map(e => ({ y: e.year, t: e.text })); } catch (_) {}
    }
    if (out.tfa || out.otd.length) { wikiCache = out; try { sessionStorage.setItem('nx_era_wiki_' + y + m + dd, JSON.stringify(out)); } catch (_) {} }
    return out;
  };

  /* ------------------------------------------------------------------
     Vista Sidebar + gadgets (desktop only)
  ------------------------------------------------------------------ */
  let slideI = 0, frames = [], lastF = 0;
  window.nxEraSidebar = function (on) {
    if (typeof on === 'boolean') lsSet('nx_era_sidebar', on ? 1 : 0);
    const want = era === 'vista' && !isMobile() && lsGet('nx_era_sidebar', 1) !== 0;
    document.body.classList.toggle('nx-sb-on', want);
    let sb = g$('nx-sidebar');
    if (!want) { if (sb) sb.remove(); return; }
    if (sb) return;
    sb = document.createElement('aside'); sb.id = 'nx-sidebar'; sb.setAttribute('aria-label', 'Nexus Sidebar');
    sb.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px'><b style='font-size:11px'>Sidebar</b><button class='nx-gbtn' style='background:none;border:0;color:#fff;cursor:pointer' title='Close sidebar' onclick='nxEraSidebar(false)'>✕</button></div>" +
      "<div class='nx-gad'><h4><span>CLOCK</span></h4><div class='nx-clock' id='nx-clk'><div class='nx-hand' id='nx-hh' style='width:4px;height:28px;margin-left:-2px'></div><div class='nx-hand' id='nx-mh' style='width:3px;height:42px;margin-left:-1.5px'></div><div class='nx-hand' id='nx-sh' style='width:1px;height:46px;background:#d00'></div></div><div id='nx-clkd' style='text-align:center;margin-top:3px'></div></div>" +
      "<div class='nx-gad'><h4><span>CPU METER</span><span title='Frame load from performance.now timing'>ⓘ</span></h4><div class='nx-meter'>" + meterSvg('nx-m1', 'Load') + meterSvg('nx-m2', 'Mem') + "</div><div id='nx-mtxt' style='text-align:center;font-size:9px;opacity:.85'></div></div>" +
      "<div class='nx-gad'><h4><span>WEATHER</span><span><button onclick='nxEraGeo()' title='Use my location'>📍</button> <button onclick='nxEraWeather(true)' title='Refresh'>↻</button></span></h4><div class='nx-wx-live'>Loading…</div></div>" +
      "<div class='nx-gad'><h4><span>SLIDE SHOW</span><span><button onclick='nxEraSlide(-1)'>◀</button> <button onclick='nxEraSlide(1)'>▶</button></span></h4><div id='nx-slide'><span>Loading pictures…</span></div></div>" +
      "<div class='nx-gad'><h4><span>NOTES</span><span id='nx-notes-st'></span></h4><textarea id='nx-notes' aria-label='Notes' placeholder='Type a note… saved in this browser'></textarea></div>";
    document.body.appendChild(sb);
    const n = g$('nx-notes'); n.value = lsGet('nx_era_notes', ''); let nt = 0;
    n.oninput = () => { clearTimeout(nt); nt = setTimeout(() => { lsSet('nx_era_notes', n.value); const s = g$('nx-notes-st'); if (s) s.textContent = 'saved'; }, 400); };
    nxEraClockTick(); every(nxEraClockTick, 1000);
    nxEraWeather(); every(() => nxEraWeather(), 20 * 60000);
    nxEraWiki().then(() => nxEraSlide(0)); every(() => nxEraSlide(1), reduced() ? 30000 : 9000);
    nxEraMeterStart();
  };
  function meterSvg(id, lbl) {
    return "<svg viewBox='0 0 70 48' aria-label='" + lbl + "'><path d='M8 42 A27 27 0 0 1 62 42' fill='none' stroke='rgba(255,255,255,.25)' stroke-width='7'/><path id='" + id + "a' d='M8 42 A27 27 0 0 1 62 42' fill='none' stroke='#7CFC9A' stroke-width='7' stroke-dasharray='0 200'/><line id='" + id + "n' x1='35' y1='42' x2='35' y2='18' stroke='#fff' stroke-width='2'/><text x='35' y='47' fill='#fff' font-size='7' text-anchor='middle'>" + lbl + "</text><text id='" + id + "t' x='35' y='36' fill='#fff' font-size='9' text-anchor='middle'>0%</text></svg>";
  }
  window.nxEraClockTick = function () {
    const d = new Date(), s = d.getSeconds(), m = d.getMinutes(), h = d.getHours() % 12;
    const set = (id, deg) => { const e = g$(id); if (e) e.style.transform = 'rotate(' + deg + 'deg)'; };
    set('nx-sh', s * 6); set('nx-mh', m * 6 + s / 10); set('nx-hh', h * 30 + m / 2);
    const t = g$('nx-clkd'); if (t) t.textContent = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };
  window.nxEraMeterSet = function (id, pct) {
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    const a = g$(id + 'a'), n = g$(id + 'n'), t = g$(id + 't'); if (!a) return;
    const len = 84.8;
    a.setAttribute('stroke-dasharray', (len * pct / 100).toFixed(1) + ' 200');
    a.setAttribute('stroke', pct > 75 ? '#f87171' : pct > 45 ? '#fbbf24' : '#7CFC9A');
    if (n) n.setAttribute('transform', 'rotate(' + (-90 + pct * 1.8) + ' 35 42)');
    if (t) t.textContent = pct + '%';
  };
  window.nxEraMeterStart = function () {
    frames = []; lastF = 0;
    const raf = window.requestAnimationFrame;
    if (raf) {
      const loop = (ts) => { const now = (window.performance && performance.now) ? performance.now() : ts; if (lastF && !document.hidden) { frames.push(now - lastF); if (frames.length > 120) frames.shift(); } lastF = now; rafId = raf(loop); };
      rafId = raf(loop);
    }
    every(() => {
      if (!g$('nx-sidebar')) return;
      const avg = frames.length ? frames.reduce((a, b) => a + b, 0) / frames.length : 16.7;
      const load = frames.length ? Math.max(0, 1 - 16.67 / avg) * 100 : 0;
      nxEraMeterSet('nx-m1', load);
      let mem = 0, mt = '';
      try { if (performance.memory && performance.memory.jsHeapSizeLimit) { mem = performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit * 100; mt = 'heap ' + (performance.memory.usedJSHeapSize / 1048576).toFixed(0) + ' MB'; } } catch (_) {}
      if (!mt) { mem = Math.min(100, document.getElementsByTagName('*').length / 60); mt = document.getElementsByTagName('*').length + ' DOM nodes'; }
      nxEraMeterSet('nx-m2', mem);
      const tx = g$('nx-mtxt'); if (tx) tx.textContent = (frames.length ? (1000 / avg).toFixed(0) + ' fps · ' : '') + mt;
    }, 1000);
  };
  window.nxEraSlide = function (step) {
    const el = g$('nx-slide'); if (!el) return;
    const imgs = (wikiCache && wikiCache.imgs.length) ? wikiCache.imgs : null;
    if (!imgs) { const grads = ['linear-gradient(135deg,#0ea5e9,#065f46)', 'linear-gradient(135deg,#7c3aed,#0ea5e9)', 'linear-gradient(135deg,#f59e0b,#be123c)']; slideI = (slideI + (step || 0) + 3) % 3; el.style.backgroundImage = grads[slideI]; el.innerHTML = '<span>Offline slide ' + (slideI + 1) + '/3</span>'; return; }
    slideI = (slideI + (step || 0) + imgs.length) % imgs.length;
    el.style.backgroundImage = 'url("' + imgs[slideI].src.replace(/"/g, '') + '")';
    el.innerHTML = '<span>' + esc(imgs[slideI].t).slice(0, 90) + ' · Wikipedia</span>';
  };

  /* ------------------------------------------------------------------
     Flip 3D switcher
  ------------------------------------------------------------------ */
  let flipList = [], flipI = 0;
  window.nxEraFlip = function () {
    if (g$('nx-flip')) { nxEraFlipClose(); return; }
    flipList = [];
    if (curApp && xwOpen()) flipList.push(curApp);
    nxEraRecent().forEach(k => { if (flipList.indexOf(k) < 0) flipList.push(k); });
    flipList = flipList.slice(0, 8); flipList.push('__desktop');
    flipI = 0;
    const d = document.createElement('div'); d.id = 'nx-flip'; d.className = 'nx-ov'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Flip 3D window switcher'); d.tabIndex = -1;
    d.innerHTML = "<div class='st'></div><div class='cap'></div><div style='position:absolute;top:12px;left:0;right:0;text-align:center;color:#cde;font-size:12px'>Flip 3D · Tab / arrows / wheel to cycle · Enter to open · Esc to close</div>";
    const st = d.querySelector('.st');
    flipList.forEach((k, i) => {
      const c = document.createElement('div'); c.className = 'cd'; c.dataset.i = i;
      if (k === '__desktop') c.innerHTML = "<div class='tt'>🖥 Desktop</div><div style='height:294px;background:linear-gradient(135deg,#0b2545,#0e7490);display:flex;align-items:center;justify-content:center;font-size:60px'>🖥</div>";
      else { c.innerHTML = "<div class='tt'>" + ico(k) + ' ' + esc(appT(k)) + '</div>'; c.appendChild(nxEraPreview(k)); }
      c.onclick = () => { flipI = i; nxEraFlipPick(); };
      st.appendChild(c);
    });
    d.addEventListener('wheel', (e) => { e.preventDefault(); nxEraFlipStep(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    d.addEventListener('click', (e) => { if (e.target === d) nxEraFlipClose(); });
    document.body.appendChild(d);
    nxEraFlipLayout();
    try { d.focus(); } catch (_) {}
  };
  window.nxEraFlipLayout = function () {
    const d = g$('nx-flip'); if (!d) return;
    const n = flipList.length;
    d.querySelectorAll('.cd').forEach(c => {
      const pos = (+c.dataset.i - flipI + n) % n;
      c.style.zIndex = String(100 - pos);
      c.style.opacity = pos > 6 ? '0' : String(1 - pos * 0.1);
      c.style.transform = 'translate3d(' + (-pos * 48) + 'px,' + (-pos * 36) + 'px,' + (-pos * 140) + 'px) rotateY(32deg)';
    });
    const cap = d.querySelector('.cap'); const k = flipList[flipI];
    if (cap) cap.textContent = k === '__desktop' ? 'Desktop' : appT(k);
    say(k === '__desktop' ? 'Desktop' : appT(k));
  };
  window.nxEraFlipStep = function (s) { if (!flipList.length) return; flipI = (flipI + s + flipList.length) % flipList.length; nxEraFlipLayout(); };
  window.nxEraFlipPick = function () { const k = flipList[flipI]; nxEraFlipClose(); if (k === '__desktop') { if (xwOpen()) cls(); } else openApp(k); };
  window.nxEraFlipClose = function () { const d = g$('nx-flip'); if (d) d.remove(); };

  /* ------------------------------------------------------------------
     Nexus 8.1: Start screen with live tiles
  ------------------------------------------------------------------ */
  const TILE_DEF = [['@clock', 'm'], ['@weather', 'w'], ['@wiki', 'w'], ['@otd', 'm'], ['@navi', 'm'], ['@desktop', 'm'], ['moarzilla', 'm'], ['nxlib', 's'], ['notepad', 's'], ['calc', 's'], ['paint', 's'], ['cpanel', 's'], ['nxpcsettings', 's'], ['solitaire', 's'], ['@lock', 's']];
  const TCOL = ['#00a300', '#1e7145', '#2d89ef', '#2b5797', '#603cba', '#9f00a7', '#b91d47', '#da532c', '#e3a21a', '#00aba9', '#7e3878', '#1d1d1d'];
  window.nxEraTiles = function () {
    let t = lsGet('nx_era_tiles', null);
    if (!Array.isArray(t) || !t.length) t = TILE_DEF.slice();
    return t.filter(x => Array.isArray(x) && (x[0].charAt(0) === '@' || (hasApps() && APPS[x[0]])));
  };
  window.nxEraTileSize = function (i, ev) {
    if (ev) { ev.preventDefault(); ev.stopPropagation(); }
    const t = nxEraTiles(); if (!t[i]) return;
    const nx = { s: 'm', m: 'w', w: 's' };
    t[i] = [t[i][0], nx[t[i][1]] || 'm']; lsSet('nx_era_tiles', t); nxEraRenderTiles(); say('Tile resized to ' + ({ s: 'small', m: 'medium', w: 'wide' })[t[i][1]]);
  };
  window.nxEraTileUnpin = function (i) { const t = nxEraTiles(); t.splice(i, 1); lsSet('nx_era_tiles', t); nxEraRenderTiles(); };
  window.nxEraTilePin = function (k) { const t = nxEraTiles(); if (!t.some(x => x[0] === k)) { t.push([k, 'm']); lsSet('nx_era_tiles', t); } nxEraRenderTiles(); };
  window.nxEraTileReset = function () { try { localStorage.removeItem('nx_era_tiles'); } catch (_) {} nxEraRenderTiles(); };
  window.nxEraTileGo = function (k) {
    if (k === '@desktop') { nxEraStartScreen(false); return; }
    if (k === '@lock') { nxEraStartScreen(false); nxEraLock(); return; }
    if (k === '@navi') k = 'pet';
    if (k === '@weather') k = (hasApps() && APPS.weather) ? 'weather' : null;
    if (k === '@wiki' || k === '@otd') { const u = wikiCache && wikiCache.tfa && wikiCache.tfa.url; nxEraStartScreen(false); if (hasApps() && APPS.moarzilla) openApp('moarzilla'); else if (u) window.open(u, '_blank', 'noopener'); return; }
    if (k === '@clock') { nxEraStartScreen(false); nxEraCharms(true); return; }
    nxEraStartScreen(false);
    if (k && hasApps() && APPS[k]) openApp(k);
  };
  const tileLive = (k) => {
    if (k === '@clock') { const d = new Date(); return "<div class='lv' style='font-size:26px;font-weight:300'>" + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + "</div><div class='lv'>" + d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + '</div>'; }
    if (k === '@weather') return "<div class='lv nx-wx-live'>Loading weather…</div>";
    if (k === '@wiki') { const w = wikiCache && wikiCache.tfa; return w ? "<div class='bg' style=\"background-image:url('" + esc(w.img) + "')\"></div><div class='lv'><b>Featured article</b><br>" + esc(w.t) + '<br><span style="opacity:.85">' + esc(w.x.slice(0, 140)) + '…</span></div>' : "<div class='lv'><b>Featured article</b><br>Loading from Wikipedia…</div>"; }
    if (k === '@otd') { const o = wikiCache && wikiCache.otd && wikiCache.otd.length ? wikiCache.otd[Math.floor(Date.now() / 10000) % wikiCache.otd.length] : null; return o ? "<div class='lv'><b>On this day · " + esc(o.y) + '</b><br>' + esc(o.t.slice(0, 150)) + '</div>' : "<div class='lv'><b>On this day</b><br>Loading…</div>"; }
    if (k === '@navi') { const s = lsGet('nx_navi_v1', {}) || {}; return "<div class='lv'><b>NetNavi</b><br>" + (s.battles ? 'Wins ' + (s.wins || 0) + ' / ' + s.battles + ' battles' + (s.best ? '<br>Best: ' + esc(s.best) : '') : 'Jack in and battle!') + '</div>'; }
    return '';
  };
  const tileName = (k) => ({ '@clock': 'Clock', '@weather': 'Weather', '@wiki': 'Wikipedia', '@otd': 'On this day', '@navi': 'Navi', '@desktop': 'Desktop', '@lock': 'Lock' })[k] || appL(k);
  const tileIco = (k) => ({ '@clock': '🕒', '@weather': '🌦', '@wiki': '📰', '@otd': '📅', '@navi': '⚡', '@desktop': '🖥', '@lock': '🔒' })[k] || ico(k);
  window.nxEraRenderTiles = function () {
    const box = g$('nx-tiles'); if (!box) return;
    const q = ((g$('nx-s8q') || {}).value || '').trim().toLowerCase();
    let list = nxEraTiles();
    let html = list.map((t, i) => {
      const k = t[0]; if (q && (tileName(k) + ' ' + k).toLowerCase().indexOf(q) < 0) return '';
      const col = TCOL[(k.length * 7 + k.charCodeAt(1)) % TCOL.length];
      return "<div class='nx-ti " + t[1] + "' role='button' tabindex='0' style='background:" + col + "' data-k='" + esc(k) + "' data-i='" + i + "' aria-label='" + esc(tileName(k)) + "'>" + "<span class='ic'>" + tileIco(k) + '</span>' + (t[1] !== 's' ? tileLive(k) : '') + "<span class='nm'>" + esc(tileName(k)) + "</span><button class='rs' type='button' title='Resize (small / medium / wide)' aria-label='Resize tile'>⤢</button></div>";
    }).join('');
    if (q && hasApps()) {
      const hits = Object.keys(APPS).filter(k => !list.some(t => t[0] === k) && (k + ' ' + appT(k)).toLowerCase().indexOf(q) >= 0).slice(0, 12);
      html += hits.map(k => "<div class='nx-ti s' role='button' tabindex='0' style='background:#333' data-k='" + esc(k) + "' data-i='-1' title='" + esc(appT(k)) + "'><span class='ic'>" + ico(k) + "</span><span class='nm'>" + esc(appL(k)) + '</span></div>').join('');
    }
    box.innerHTML = html || "<div style='grid-column:span 4'>No matches.</div>";
    box.querySelectorAll('.nx-ti').forEach(el => {
      const k = el.getAttribute('data-k'), i = +el.getAttribute('data-i');
      el.onclick = (e) => { if (e.target.closest('.rs')) return; nxEraTileGo(k); };
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nxEraTileGo(k); } };
      el.oncontextmenu = (e) => { if (i >= 0) nxEraTileSize(i, e); };
      const rs = el.querySelector('.rs'); if (rs) rs.onclick = (e) => nxEraTileSize(i, e);
    });
    nxEraPaintWx();
  };
  window.nxEraStartScreen = function (show) {
    let s = g$('nx-s8');
    const want = typeof show === 'boolean' ? show : !(s && s.classList.contains('on'));
    if (!want) { if (s) s.classList.remove('on'); return; }
    const xm = g$('xm'); if (xm) xm.style.display = 'none';
    if (!s) {
      s = document.createElement('div'); s.id = 'nx-s8'; s.className = 'nx-ov'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-label', 'Start');
      s.innerHTML = "<div class='top'><h1>Start</h1><div style='display:flex;gap:8px;align-items:center'><input id='nx-s8q' type='search' placeholder='Search apps' aria-label='Search apps' oninput='nxEraRenderTiles()'><span style='font-size:22px'>🦆</span><button type='button' class='rs' style='background:none;border:0;color:#fff;font-size:20px;cursor:pointer' title='Close Start' onclick='nxEraStartScreen(false)'>✕</button></div></div><div id='nx-tiles'></div><div style='margin-top:14px;font-size:11px;opacity:.8'>Tip: ⤢ or right-click resizes a tile · Ctrl+Esc toggles Start · All apps: type to search</div>";
      s.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); nxEraStartScreen(false); } });
      document.body.appendChild(s);
    }
    s.classList.add('on');
    const q = g$('nx-s8q'); if (q) q.value = '';
    nxEraRenderTiles();
    nxEraWeather();
    nxEraWiki().then(() => { if (g$('nx-s8') && g$('nx-s8').classList.contains('on')) nxEraRenderTiles(); });
    try { if (q && !isMobile()) q.focus(); } catch (_) {}
  };

  /* ------------------------------------------------------------------
     Nexus 8.1: Charms, hot corners, lock screen
  ------------------------------------------------------------------ */
  let charmT = 0;
  window.nxEraCharms = function (on) {
    let c = g$('nx-charms');
    if (!c) {
      c = document.createElement('div'); c.id = 'nx-charms'; c.setAttribute('role', 'menu'); c.setAttribute('aria-label', 'Charms');
      c.innerHTML = [['search', '🔍', 'Search'], ['share', '↗', 'Share'], ['start', '⊞', 'Start'], ['devices', '🖨', 'Devices'], ['settings', '⚙', 'Settings']].map(x => "<button type='button' role='menuitem' onclick='nxEraCharm(\"" + x[0] + "\")'><span>" + x[1] + '</span>' + x[2] + '</button>').join('');
      c.onmouseleave = () => { clearTimeout(charmT); charmT = setTimeout(() => { if (!g$('nx-setfly')) nxEraCharms(false); }, 700); };
      c.onmouseenter = () => clearTimeout(charmT);
      document.body.appendChild(c);
      const k = document.createElement('div'); k.id = 'nx-chclock'; document.body.appendChild(k);
    }
    const want = typeof on === 'boolean' ? on : !c.classList.contains('on');
    c.classList.toggle('on', want);
    const ck = g$('nx-chclock');
    if (ck) { const d = new Date(); ck.innerHTML = '<b>' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</b>' + d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + (navigator.onLine === false ? ' · offline' : ' · online'); ck.classList.toggle('on', want); }
    if (!want) { const f = g$('nx-setfly'); if (f) f.remove(); }
  };
  window.nxEraCharm = async function (w) {
    if (w === 'search') { nxEraCharms(false); nxEraStartScreen(true); return; }
    if (w === 'start') { nxEraCharms(false); nxEraStartScreen(); return; }
    if (w === 'share') {
      const data = { title: document.title || 'Nexus Logistics', text: xwOpen() ? ((g$('wt') || {}).innerText || '') : 'Nexus Logistics desktop', url: location.href };
      try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(data.url); nxEraDialog('Sharing is not available here, so the link was copied:\n' + data.url, 'Share'); } catch (_) { nxEraDialog('Share this link:\n' + data.url, 'Share'); }
      return;
    }
    if (w === 'devices') {
      const L = ['Screen: ' + screen.width + '×' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x', 'Window: ' + window.innerWidth + '×' + window.innerHeight, 'Input: ' + (mq('(pointer:coarse)') ? 'touch' : 'mouse / pen') + (navigator.maxTouchPoints ? ' (' + navigator.maxTouchPoints + ' touch points)' : '')];
      try { if (navigator.getBattery) { const b = await navigator.getBattery(); L.push('Battery: ' + Math.round(b.level * 100) + '%' + (b.charging ? ' (charging)' : '')); } } catch (_) {}
      try { const gp = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; L.push('Gamepads: ' + (gp.length ? gp.map(x => x.id).join(', ') : 'none connected')); } catch (_) {}
      try { if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) { const ds = await navigator.mediaDevices.enumerateDevices(); const c = (t) => ds.filter(d => d.kind === t).length; L.push('Audio in ' + c('audioinput') + ' · Audio out ' + c('audiooutput') + ' · Cameras ' + c('videoinput')); } } catch (_) {}
      L.push('Print: use your browser print (Ctrl+P)');
      nxEraDialog(L.join('\n'), 'Devices'); return;
    }
    if (w === 'settings') {
      const ex = g$('nx-setfly'); if (ex) { ex.remove(); return; }
      const d = document.createElement('div'); d.id = 'nx-setfly';
      d.style.right = '92px'; d.style.top = '20vh';
      d.innerHTML = "<div style='font-size:16px;font-weight:300;margin:2px 4px 6px'>Settings</div>" +
        "<div class='it' onclick='openApp(\"nxpcsettings\")'>🛠 Change PC settings</div>" +
        "<div class='it' onclick='openApp(\"nxpersonalize\")'>🎨 Personalize</div>" +
        "<div class='it' onclick='nxEraAura()'>✨ Aura effects: " + (document.body.classList.contains('nx-aura-off') ? 'off' : 'on') + '</div>' +
        "<div class='it' onclick='nxEraLock()'>🔒 Lock</div>" +
        "<div class='it' onclick='NXERA.set(\"xp\")'>↩ Back to Nexus XP</div>";
      d.querySelectorAll('.it').forEach(i => i.addEventListener('click', () => { d.remove(); nxEraCharms(false); }));
      document.body.appendChild(d);
    }
  };
  window.nxEraHot = function (where) {
    if (era !== '81' || isMobile()) return;
    if (where === 'tr' || where === 'br') { clearTimeout(charmT); nxEraCharms(true); }
    else if (where === 'bl') nxEraStartScreen();
    else if (where === 'tl') { const r = nxEraRecent().filter(k => k !== curApp || !xwOpen()); if (r[0]) { nxEraStartScreen(false); openApp(r[0]); } }
  };
  window.nxEraLock = function () {
    if (g$('nx-lock')) return;
    nxEraCloseFly(); nxEraCharms(false); nxEraStartScreen(false);
    const d = document.createElement('div'); d.id = 'nx-lock'; d.className = 'nx-ov'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Lock screen. Swipe up or press any key to unlock'); d.tabIndex = 0;
    d.innerHTML = "<div class='t'></div><div class='d'></div><div class='h'>⌃ Swipe up, click, or press any key to unlock</div>";
    const paint = () => { const n = new Date(); d.querySelector('.t').textContent = n.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); d.querySelector('.d').textContent = n.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }); };
    paint(); const iv = setInterval(paint, 1000);
    let y0 = null, moved = 0;
    const unlock = () => { clearInterval(iv); d.style.transform = 'translateY(-100%)'; setTimeout(() => d.remove(), reduced() ? 0 : 360); say('Unlocked'); };
    d.addEventListener('pointerdown', (e) => { y0 = e.clientY; moved = 0; d.style.transition = 'none'; try { d.setPointerCapture(e.pointerId); } catch (_) {} });
    d.addEventListener('pointermove', (e) => { if (y0 == null) return; moved = Math.min(0, e.clientY - y0); d.style.transform = 'translateY(' + moved + 'px)'; });
    d.addEventListener('pointerup', () => { d.style.transition = ''; if (y0 == null) return; y0 = null; if (moved < -window.innerHeight * 0.2 || Math.abs(moved) < 6) unlock(); else d.style.transform = ''; });
    d.addEventListener('keydown', (e) => { e.preventDefault(); e.stopPropagation(); unlock(); });
    document.body.appendChild(d);
    try { d.focus(); } catch (_) {}
    say('Locked. Swipe up or press any key to unlock.');
  };
  window.nxEraHotZones = function () {
    ['tl', 'bl', 'tr', 'br'].forEach(w => {
      if (g$('nx-hot-' + w)) return;
      const z = document.createElement('div'); z.id = 'nx-hot-' + w; z.className = 'nx-hot'; z.setAttribute('aria-hidden', 'true');
      z.onmouseenter = () => nxEraHot(w);
      document.body.appendChild(z);
    });
  };

  /* ------------------------------------------------------------------
     Aura on/off, accent
  ------------------------------------------------------------------ */
  window.nxEraAura = function (on) {
    const cur = !document.body.classList.contains('nx-aura-off');
    const want = typeof on === 'boolean' ? on : !cur;
    document.body.classList.toggle('nx-aura-off', !want);
    lsSet('nx_aura', want ? 1 : 0);
    say(want ? 'Aura glass effects on' : 'Aura glass effects off');
    const b = g$('nx-pz-aura'); if (b) b.checked = want;
  };
  window.nxEraAccent = function (c) {
    if (c && /^#[0-9a-f]{6}$/i.test(c)) lsSet('nx_era_accent', c);
    document.body.style.setProperty('--nx-ac', accent());
    document.querySelectorAll('.nx-acc-in').forEach(i => { i.value = accent(); });
  };

  /* ------------------------------------------------------------------
     Apps: Personalize, PC settings, Libraries
  ------------------------------------------------------------------ */
  const eraCard = (k) => {
    const pv = { xp: 'linear-gradient(180deg,#245edb 0 18%,#3a8ee6 18% 70%,#4c9a2a 70%)', vista: 'radial-gradient(ellipse at 30% 80%,#10b981,transparent 60%),linear-gradient(160deg,#020617,#0b2545)', '7': 'radial-gradient(circle at 50% 45%,#fff6,transparent 30%),linear-gradient(170deg,#0c6bc4,#062a52)', '81': 'linear-gradient(135deg,' + accent() + ',#111)' }[k];
    return "<div class='card" + (era === k ? ' on' : '') + "' role='button' tabindex='0' onclick='NXERA.set(\"" + k + "\")' onkeydown='if(event.key===\"Enter\")NXERA.set(\"" + k + "\")'><div class='pv' style='background:" + pv + "'></div><div class='l'>" + ERAS[k] + (era === k ? ' ✓' : '') + '</div></div>';
  };
  const swatches = () => SWATCH.map(c => "<span class='sw' role='button' tabindex='0' title='" + c + "' style='background:" + c + "' onclick='nxEraAccent(\"" + c + "\")'></span>").join('') + " <input class='nx-acc-in' type='color' aria-label='Custom accent color' value='" + accent() + "' oninput='nxEraAccent(this.value)'>";
  window.nxEraPzRender = function () {
    const w = g$('nx-pz'); if (!w) return;
    const modern = document.body.classList.contains('nx-modern');
    w.innerHTML = "<div class='nx-pz'>" +
      "<div style='font-size:15px;font-weight:700;color:#1e3a8a;margin-bottom:6px'>Personalize your desktop</div>" +
      "<div style='margin-bottom:6px;color:#444'>Pick a desktop era. Every window, the Start menu, the taskbar and dialogs follow it. Switch back to Nexus XP at any time.</div>" +
      "<div class='cards'>" + Object.keys(ERAS).map(eraCard).join('') + '</div>' +
      "<div class='row'><b>Accent color:</b> " + swatches() + '</div>' +
      "<div class='row'><label><input id='nx-pz-aura' type='checkbox' " + (document.body.classList.contains('nx-aura-off') ? '' : 'checked') + " onchange='nxEraAura(this.checked)'> Aura glass effects (turn off on slower PCs)</label></div>" +
      "<div class='row'><label><input type='checkbox' " + (lsGet('nx_era_sidebar', 1) !== 0 ? 'checked' : '') + " onchange='nxEraSidebar(this.checked)'> Show Sidebar gadgets (Nexus Vista, desktop screens)</label></div>" +
      "<div class='row'><label><input type='checkbox' " + (modern ? 'checked' : '') + " onchange='if(typeof toggleWin11===\"function\"){toggleWin11(this.checked)}'> Modern rounded corners (works with any era)</label></div>" +
      "<div class='row'><button class='xo px-2 py-0.5' type='button' onclick='nxEraFlip()'>Flip 3D</button><button class='xo px-2 py-0.5' type='button' onclick='nxEraLock()'>Lock screen</button><button class='xo px-2 py-0.5' type='button' onclick='nxEraStartScreen(true)'>8.1 Start screen</button><button class='xo px-2 py-0.5' type='button' onclick='nxEraActionCenter()'>Action Center</button></div>" +
      "<details><summary style='cursor:pointer;font-weight:700'>Keyboard shortcuts</summary><div style='line-height:1.7;margin-top:4px'>Ctrl+Esc: Start (Start screen in 8.1)<br>Alt+` or Ctrl+Alt+Tab: Flip 3D (Tab/arrows cycle, Enter opens)<br>Ctrl+Alt+← / → / ↑ / ↓: Snap left / right / maximize / restore<br>Ctrl+Alt+D: show desktop<br>Ctrl+Alt+C: Charms (8.1)<br>Ctrl+Alt+L: lock screen<br>Ctrl+Alt+S: search apps</div></details>" +
      '</div>';
  };
  window.nxEraPcRender = function (sec) {
    const w = g$('nx-pc'); if (!w) return;
    sec = sec || 'pz';
    const nav = [['pz', 'Personalize'], ['era', 'Desktop era'], ['start', 'Start screen'], ['dev', 'PC and devices'], ['priv', 'Privacy']];
    let body = '';
    if (sec === 'pz') body = "<h3 style='font-weight:300;font-size:20px;margin:0 0 6px'>Personalize</h3><div style='height:110px;background:linear-gradient(135deg," + accent() + ",#000 160%);color:#fff;padding:10px;display:flex;flex-direction:column;justify-content:flex-end'><div style='font-size:34px;font-weight:200'>" + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + "</div>Lock screen preview</div><div class='row'><b>Accent / Start background:</b> " + swatches() + "</div><div class='row'><button class='xo px-2' type='button' onclick='nxEraLock()'>Lock now</button></div>";
    else if (sec === 'era') body = "<h3 style='font-weight:300;font-size:20px;margin:0 0 6px'>Desktop era</h3><div class='cards'>" + Object.keys(ERAS).map(eraCard).join('') + "</div><div class='row'><label><input type='checkbox' " + (document.body.classList.contains('nx-aura-off') ? '' : 'checked') + " onchange='nxEraAura(this.checked)'> Aura effects</label></div>";
    else if (sec === 'start') body = "<h3 style='font-weight:300;font-size:20px;margin:0 0 6px'>Start screen</h3><div>" + nxEraTiles().length + " tiles pinned. Resize tiles with ⤢ or right-click on the Start screen.</div><div class='row'><button class='xo px-2' type='button' onclick='nxEraStartScreen(true)'>Open Start</button><button class='xo px-2' type='button' data-nx-safe='1' onclick='nxEraConfirm(\"Reset tiles to default\",function(){nxEraTileReset();nxEraPcRender(\"start\")})'>Reset tiles</button></div><div class='row'><b>Pin an app:</b> <select id='nx-pc-pin' class='xi'>" + (hasApps() ? Object.keys(APPS).map(k => "<option value='" + esc(k) + "'>" + esc(appT(k)) + '</option>').join('') : '') + "</select><button class='xo px-2' type='button' onclick='nxEraTilePin(document.getElementById(\"nx-pc-pin\").value);nxEraPcRender(\"start\")'>Pin to Start</button></div>";
    else if (sec === 'dev') body = "<h3 style='font-weight:300;font-size:20px;margin:0 0 6px'>PC and devices</h3><div class='row'><button class='xo px-2' type='button' onclick='nxEraCharm(\"devices\")'>Show devices</button><button class='xo px-2' type='button' onclick='nxEraActionCenter()'>Action Center checks</button></div><div>CPU threads: " + (navigator.hardwareConcurrency || 'unknown') + ' · Screen ' + screen.width + '×' + screen.height + ' · ' + (navigator.onLine === false ? 'offline' : 'online') + '</div>';
    else if (sec === 'priv') body = "<h3 style='font-weight:300;font-size:20px;margin:0 0 6px'>Privacy</h3><div>Era settings, pins, jump lists, notes and tiles live only in this browser (localStorage keys starting with nx_era).</div><div class='row'><button class='xo px-2' type='button' onclick='nxEraForget()'>Erase era data</button></div>";
    w.innerHTML = "<div class='nx-pz' style='display:flex;gap:10px;min-height:320px'><div style='width:150px;flex:0 0 auto;background:" + accent() + ";color:#fff;padding:8px'><div style='font-size:16px;font-weight:300;margin-bottom:8px'>PC settings</div>" + nav.map(n => "<div role='button' tabindex='0' style='padding:5px 4px;cursor:pointer;" + (n[0] === sec ? 'background:rgba(255,255,255,.2)' : '') + "' onclick='nxEraPcRender(\"" + n[0] + "\")'>" + n[1] + '</div>').join('') + "</div><div style='flex:1;min-width:0'>" + body + '</div></div>';
  };
  window.nxEraForget = function () {
    try { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && (k.indexOf('nx_era') === 0 || k === 'nx_aura')) ks.push(k); } ks.forEach(k => localStorage.removeItem(k)); } catch (_) {}
    try { localStorage.setItem('nx_era', era); } catch (_) {}
    nxEraAccent(); nxEraSuperbar(); nxEraPcRender('priv'); say('Era data erased');
  };
  /* Libraries over VFS (C:) + saved app data */
  let libSec = 'docs', libSel = null;
  window.nxEraLibRender = function (sec) {
    const w = g$('nx-lib'); if (!w) return;
    if (sec) { libSec = sec; libSel = null; }
    const q = ((g$('nx-lib-q') || {}).value || '').toLowerCase();
    let files = [];
    try { if (typeof VFS !== 'undefined' && VFS.d && VFS.d['C:']) files = Object.keys(VFS.d['C:']).map(n => ({ n, f: VFS.d['C:'][n] })); } catch (_) {}
    const ext = (n) => (n.match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase();
    const groups = { docs: ['txt', 'rtf', 'doc', 'md', 'json', 'csv', 'c', 'cpp', 'py', 'sql', 'html'], pics: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg'], music: ['mp3', 'wav', 'mid', 'ogg'], video: ['mp4', 'webm', 'avi'] };
    let rows = [];
    if (libSec === 'data') {
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('nx_') === 0) rows.push({ n: k, size: (localStorage.getItem(k) || '').length, kind: 'App data' }); } } catch (_) {}
    } else if (libSec === 'pc') rows = files.map(x => ({ n: x.n, size: x.f && x.f.type === 'dir' ? '' : (x.f && x.f.len) || 0, kind: x.f && x.f.type === 'dir' ? 'Folder' : (ext(x.n) || 'File').toUpperCase() }));
    else rows = files.filter(x => x.f && x.f.type !== 'dir' && (groups[libSec] || []).indexOf(ext(x.n)) >= 0 || (libSec === 'docs' && x.f && x.f.type !== 'dir' && !ext(x.n))).map(x => ({ n: x.n, size: x.f.len || 0, kind: (ext(x.n) || 'File').toUpperCase() }));
    if (q) rows = rows.filter(r => r.n.toLowerCase().indexOf(q) >= 0);
    const navs = [['docs', '📄 Documents'], ['pics', '🖼 Pictures'], ['music', '🎵 Music'], ['video', '🎬 Videos'], ['pc', '💻 Computer (C:)'], ['data', '🗂 Saved app data']];
    let prev = '';
    if (libSel) {
      let c = '';
      try { c = libSec === 'data' ? String(localStorage.getItem(libSel) || '') : (typeof VFS !== 'undefined' ? String(VFS.read('C:', libSel) || '') : ''); } catch (_) {}
      prev = "<div style='display:flex;justify-content:space-between;align-items:center'><b>" + esc(libSel) + "</b><span><button class='xo px-2' type='button' onclick='nxEraLibOpen()'>Open</button> <button class='xo px-2' type='button' onclick='nxEraLibDelete()'>Delete</button></span></div><pre>" + esc(c.slice(0, 3000) || '(empty)') + '</pre>';
    }
    w.innerHTML = "<div class='nx-lib'><div class='nav'>" + navs.map(n => "<div class='" + (n[0] === libSec ? 'on' : '') + "' role='button' tabindex='0' onclick='nxEraLibRender(\"" + n[0] + "\")'>" + n[1] + '</div>').join('') + "</div><div class='main'><div style='display:flex;gap:6px;align-items:center'><b style='font-size:14px;color:#1e3a8a'>" + navs.find(n => n[0] === libSec)[1] + " library</b><input id='nx-lib-q' class='xi' style='margin-left:auto;padding:2px 4px' placeholder='Search' value='" + esc(q) + "' oninput='nxEraLibRender()'></div>" +
      '<table><thead><tr><th>Name</th><th>Type</th><th>Size</th></tr></thead><tbody>' + (rows.length ? rows.map(r => "<tr class='f' data-n='" + esc(r.n) + "'><td>" + esc(r.n) + '</td><td>' + esc(r.kind) + '</td><td>' + (r.size === '' ? '' : r.size + ' B') + '</td></tr>').join('') : "<tr><td colspan='3' style='color:#666'>No items here yet. Files saved by Nexus Notepad, Nexus WordPad, Gero, Dewey and other apps appear here.</td></tr>") + '</tbody></table>' + prev + '</div></div>';
    w.querySelectorAll('tr.f').forEach(tr => tr.onclick = () => { libSel = tr.getAttribute('data-n'); nxEraLibRender(); });
    const qi = g$('nx-lib-q'); if (qi && q) { try { qi.focus(); qi.setSelectionRange(q.length, q.length); } catch (_) {} }
  };
  window.nxEraLibOpen = function () {
    if (!libSel) return;
    const n = libSel.toLowerCase();
    const k = /\.rtf$/.test(n) ? 'wordpad' : /\.(c|cpp)$/.test(n) ? 'ide' : /\.sql$/.test(n) ? 'sqlstudio' : /^gero/.test(n) ? 'gero' : 'notepad';
    if (hasApps() && APPS[k]) openApp(k); else nxEraDialog('No app is registered to open this file type.');
  };
  window.nxEraLibDelete = function () {
    if (!libSel) return;
    try { if (libSec === 'data') localStorage.removeItem(libSel); else if (typeof VFS !== 'undefined') VFS.del('C:', libSel); } catch (_) {}
    say('Deleted ' + libSel); libSel = null; nxEraLibRender();
  };
  window.nxEraRegisterApps = function () {
    if (!hasApps()) return;
    APPS.nxpersonalize = { l: 'Personalize', t: 'Personalize · Desktop Eras', h: "<div id='nx-pz'></div>", mount: function () { nxEraPzRender(); } };
    APPS.nxpcsettings = { l: 'PC settings', t: 'PC settings', h: "<div id='nx-pc'></div>", mount: function () { nxEraPcRender('pz'); } };
    APPS.nxlib = { l: 'Libraries', t: 'Libraries · Nexus Explorer', h: "<div id='nx-lib'></div>", mount: function () { libSel = null; nxEraLibRender('docs'); } };
  };

  /* ------------------------------------------------------------------
     openApp / cls wrappers (global function declarations)
  ------------------------------------------------------------------ */
  window.nxEraWrap = function () {
    if (typeof window.openApp === 'function' && !window.openApp.__nxEra) {
      const o = window.openApp;
      const w = function (id) {
        nxEraStartScreen(false); nxEraFlipClose(); nxEraCloseFly();
        const r = o.apply(this, arguments);
        try {
          if (hasApps() && APPS[id]) {
            curApp = id; hiddenApp = null; nxEraLog(id);
            const xw = g$('xw');
            if (xw) xw.classList.toggle('nx-full', era === '81' && !isMobile() && lsGet('nx_era_modern_full', 1) !== 0 && !xw.classList.contains('nx-snap-l') && !xw.classList.contains('nx-snap-r'));
            if (id === 'cpanel' && g$('wc') && !g$('nx-cp-pz')) g$('wc').insertAdjacentHTML('afterbegin', "<div id='nx-cp-pz' class='p-2 mb-2 border rounded bg-white flex items-center justify-between gap-2'><span><b>🎨 Personalize</b>: desktop eras (Nexus XP, Nexus Vista, Nexus 7, Nexus 8.1), accent color, Aura effects</span><button class='xo px-2 py-0.5 font-bold' onclick='openApp(\"nxpersonalize\")'>Open</button></div>");
            nxEraSuperbar();
          }
        } catch (_) {}
        return r;
      };
      w.__nxEra = 1; window.openApp = w;
    }
    if (typeof window.cls === 'function' && !window.cls.__nxEra) {
      const c = window.cls;
      const w2 = function () { const r = c.apply(this, arguments); try { const xw = g$('xw'); if (xw) xw.classList.remove('nx-full'); nxEraSuperbar(); } catch (_) {} return r; };
      w2.__nxEra = 1; window.cls = w2;
    }
  };

  /* ------------------------------------------------------------------
     Keyboard (capture phase so the desktop's Esc=close does not fire)
  ------------------------------------------------------------------ */
  let metaAlone = false;
  document.addEventListener('keydown', (e) => {
    const k = e.key;
    metaAlone = (k === 'Meta' || k === 'OS');
    const ov = g$('nx-flip');
    if (ov) {
      if (k === 'Tab' || k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); nxEraFlipStep(e.shiftKey ? -1 : 1); return; }
      if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); nxEraFlipStep(-1); return; }
      if (k === 'Enter') { e.preventDefault(); e.stopPropagation(); nxEraFlipPick(); return; }
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); nxEraFlipClose(); return; }
    }
    if (k === 'Escape' && !e.ctrlKey) {
      if (g$('nx-dlg')) { e.stopPropagation(); g$('nx-dlg').remove(); return; }
      if (g$('nx-uac')) { e.stopPropagation(); return; }
      const s8 = g$('nx-s8'); if (s8 && s8.classList.contains('on')) { e.stopPropagation(); nxEraStartScreen(false); return; }
      const ch = g$('nx-charms'); if (ch && ch.classList.contains('on')) { e.stopPropagation(); nxEraCharms(false); return; }
    }
    if (k === 'Escape' && e.ctrlKey) { e.preventDefault(); e.stopPropagation(); nxEraStart(); return; }
    if ((e.altKey && !e.ctrlKey && (k === '`' || e.code === 'Backquote')) || (e.ctrlKey && e.altKey && k === 'Tab') || (e.metaKey && k === 'Tab')) { if (era === 'xp') return; e.preventDefault(); e.stopPropagation(); nxEraFlip(); return; }
    if (e.ctrlKey && e.altKey && !e.shiftKey) {
      const lk = String(k).toLowerCase();
      if (lk === 'l') { e.preventDefault(); nxEraLock(); return; }
      if (era === 'xp') return;
      if (lk === 'd') { e.preventDefault(); nxEraShowDesktop(); return; }
      if (lk === 'c' && era === '81') { e.preventDefault(); nxEraCharms(); return; }
      if (lk === 's') { e.preventDefault(); if (era === '81') nxEraStartScreen(true); else { const xm = g$('xm'); if (xm && xm.style.display !== 'block') nxEraStart(); } return; }
      if (!isMobile() && xwOpen()) {
        if (k === 'ArrowLeft') { e.preventDefault(); nxEraSnap('l'); }
        else if (k === 'ArrowRight') { e.preventDefault(); nxEraSnap('r'); }
        else if (k === 'ArrowUp') { e.preventDefault(); nxEraSnap('max'); }
        else if (k === 'ArrowDown') { e.preventDefault(); nxEraSnap('none'); }
      }
    }
  }, true);
  document.addEventListener('keyup', (e) => { if ((e.key === 'Meta' || e.key === 'OS') && metaAlone && era !== 'xp') nxEraStart(); metaAlone = false; }, true);

  /* ------------------------------------------------------------------
     Apply era
  ------------------------------------------------------------------ */
  window.nxEraApply = function (name) {
    const body = document.body; if (!body) return;
    nxEraCss(); nxEraHook(); nxEraWrap();
    stopTimers();
    ['xp', 'vista', '7', '81'].forEach(x => body.classList.remove('nx-era-' + x));
    body.classList.remove('nx-peeking', 'nx-shaken', 'nx-sb-on');
    body.classList.add('nx-era-' + name);
    body.classList.toggle('nx-mob', isMobile());
    era = name;
    nxEraAccent();
    nxEraCloseFly(); nxEraFlipClose(); nxEraStartScreen(false); nxEraCharms(false);
    const xw = g$('xw');
    if (xw) {
      xw.classList.remove('nx-snap-l', 'nx-snap-r', 'nx-snap-max', 'nx-full');
      xw.style.left = ''; xw.style.top = '';
      if (name === '81' && xwOpen() && !isMobile()) xw.classList.add('nx-full');
    }
    const xm = g$('xm'); if (xm) xm.classList.remove('nx-searching');
    const q = g$('nx-sm-q'); if (q) q.value = '';
    const res = g$('nx-sm-res'); if (res) res.innerHTML = '';
    document.querySelectorAll('#nx-era-row button[data-era]').forEach(b => b.classList.toggle('on', b.getAttribute('data-era') === name));
    window.alert = name === 'xp' ? origAlert : function (m) { nxEraDialog(m); };
    nxEraSidebar();
    nxEraSuperbar();
    if (name === '81') nxEraHotZones();
    if (name !== 'xp') { nxEraFlagUpdate(); every(nxEraFlagUpdate, 60000); }
    if (name === '81') every(() => { const s = g$('nx-s8'); if (s && s.classList.contains('on') && !document.hidden) nxEraRenderTiles(); }, 10000);
    nxEraPzRender(); if (g$('nx-pc')) nxEraPcRender('era');
  };
  window.NXERA = {
    __v: 1,
    list: Object.keys(ERAS),
    names: ERAS,
    get: function () { return era; },
    set: function (name) {
      const k = ALIAS[String(name == null ? 'xp' : name).toLowerCase().trim()] || 'xp';
      const prev = era;
      try { nxEraApply(k); } catch (e) { try { console.warn('era apply failed', e); nxEraApply('xp'); } catch (_) {} return era; }
      try { localStorage.setItem('nx_era', k); } catch (_) {}
      if (prev !== k) { say('Desktop era: ' + ERAS[k]); beep(k === 'xp' ? [523, 659, 784] : [392, 523, 659, 880], 0.1); }
      return era;
    }
  };

  /* ------------------------------------------------------------------
     Boot
  ------------------------------------------------------------------ */
  window.nxEraBoot = function () {
    try {
      nxEraCss(); nxEraRegisterApps(); nxEraHook(); nxEraWrap();
      let aura = lsGet('nx_aura', null);
      if (aura === null) aura = !((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2));
      document.body.classList.toggle('nx-aura-off', !aura);
      let saved = 'xp';
      try { saved = String(localStorage.getItem('nx_era') || 'xp').replace(/"/g, ''); } catch (_) {}
      nxEraApply(ALIAS[String(saved).toLowerCase()] || 'xp');
      let rt = 0;
      window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const m = isMobile(); if (m !== document.body.classList.contains('nx-mob')) nxEraApply(era); }, 250); });
    } catch (e) { try { console.warn('eras boot', e); } catch (_) {} }
  };
  if (document.body) nxEraBoot(); else window.addEventListener('DOMContentLoaded', nxEraBoot);
})();

    } catch (e) { console.warn("module eras failed", e); }

    /* ===== MODULE: enhance ===== */
    try {
// ===== Nexus ENHANCE module (Dec 2 2026) =====
// Luna look, window manager polish, error boundary, search, toasts/balloons,
// offline banner, a11y, mobile Explorer shell, Daily Post reader.
// Load LAST in the bundle (after every other module) so it can wrap openApp/cls.
(function () {
  'use strict';
  const W = window, D = document;
  if (W.NX_ENH) return;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const ESC = { '&': '&#38;', '<': '&#60;', '>': '&#62;', '"': '&#34;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const say = (t) => { try { A11Y.say(t); } catch (e) {} };
  const beep = (f, d) => { try { M_.t(f, d || 0.08, 'sine', 0.03); } catch (e) {} };
  const byId = (id) => D.getElementById(id);
  const hasApps = () => { try { return typeof APPS === 'object' && !!APPS; } catch (e) { return false; } };
  const appsObj = () => (hasApps() ? APPS : {});
  const E = W.NX_ENH = { cur: null, mru: [], minimized: false, issues: [] };

  /* ---------------- branding pass (visible text only) ---------------- */
  const BRAND = [
    [/\bWindows Installer\b/g, 'Nexus Installer'], [/\bMicrosoft\b/g, 'Nexus'], [/\bWINDOWS\b/g, 'NEXUS'], [/\bWindows\b/g, 'Nexus'],
    [/\bOutlook Express\b/g, 'Nexus Mail'], [/\bOutlook\b/g, 'Nexus Mail'], [/\bExcel\b/g, 'Nexus Sheets'], [/\bPowerShell\b/gi, 'Nexus Shell'],
    [/\bVisual Studio\b/g, 'Nexus Studio'], [/\bGoogle AdSense\b/g, 'Nexus Ads'], [/\bAdSense\b/gi, 'Nexus Ads'], [/\bGoogle\b/gi, 'Nexus'],
    [/\bYouTube\b/gi, 'NexTube'], [/\bFirefox\b/g, 'Firafox'], [/\bChromium\b/g, 'Chromite'], [/\bChrome\b/g, 'Chromite'],
    [/\bYandex\b/gi, 'Nexus Search'], [/\bBing\b/g, 'Nexus Search'], [/\bBING\b/g, 'NEXUS SEARCH'], [/\bGemini\b/gi, 'Gem AI'],
    [/\bAndroid\b/gi, 'Droid'], [/\bPlayStation\b/gi, 'PlayStatic'], [/\bPS3\b/g, 'PX3'], [/\bNexus\b/g, 'Nexus']
  ];
  const brand = (s) => { let o = String(s); BRAND.forEach(([r, v]) => { o = o.replace(r, v); }); return o; };
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|PRE|CODE|INPUT|SELECT|OPTION|NOSCRIPT)$/;
  const brandTree = (root) => {
    if (!root || !D.createTreeWalker) return;
    try {
      const tw = D.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode(n) { let p = n.parentNode; while (p && p !== root.parentNode) { if (p.nodeName && SKIP.test(p.nodeName)) return NodeFilter.FILTER_REJECT; if (p.isContentEditable) return NodeFilter.FILTER_REJECT; p = p.parentNode; } return /[A-Za-z]{3}/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
      const list = []; let n; while ((n = tw.nextNode())) list.push(n);
      list.forEach((t) => { const v = brand(t.nodeValue); if (v !== t.nodeValue) t.nodeValue = v; });
      if (root.querySelectorAll) root.querySelectorAll('[title],[aria-label],[placeholder]').forEach((el) => ['title', 'aria-label', 'placeholder'].forEach((a) => { const v = el.getAttribute(a); if (v) { const b = brand(v); if (b !== v) el.setAttribute(a, b); } }));
    } catch (e) {}
  };
  const brandApps = () => { const A = appsObj(); Object.keys(A).forEach((k) => { try { if (A[k].t) A[k].t = brand(A[k].t); if (A[k].l) A[k].l = brand(A[k].l); } catch (e) {} }); };

  /* ---------------- CSS ---------------- */
  const CSS = `
body.nx-luna{font-family:Tahoma,Verdana,'Segoe UI',sans-serif;font-size:11px;background:transparent!important}
#nx-bliss{position:fixed;inset:0;z-index:-1;pointer-events:none;background:
 radial-gradient(ellipse 16% 5% at 72% 18%,rgba(255,255,255,.95),rgba(255,255,255,0) 70%),
 radial-gradient(ellipse 22% 6% at 78% 21%,rgba(255,255,255,.8),rgba(255,255,255,0) 70%),
 radial-gradient(ellipse 14% 4% at 22% 14%,rgba(255,255,255,.85),rgba(255,255,255,0) 70%),
 radial-gradient(ellipse 25% 5% at 30% 17%,rgba(255,255,255,.6),rgba(255,255,255,0) 70%),
 radial-gradient(ellipse 85% 42% at 28% 104%,#3f8f1f 0,#56a72c 45%,#6dbd3c 68%,rgba(109,189,60,0) 69.5%),
 radial-gradient(ellipse 95% 38% at 90% 110%,#357c18 0,#4f9c27 55%,#64b232 70%,rgba(100,178,50,0) 71.5%),
 radial-gradient(ellipse 140% 34% at 50% 112%,#2f7414 0,#47912a 60%,rgba(71,145,42,0) 61%),
 linear-gradient(180deg,#2a63c9 0%,#3d80df 28%,#6ea9ef 52%,#a9d0f5 66%,#cfe6fb 72%)}
body:not(.nx-luna) #nx-bliss{display:none}
body.nx-luna .xw{border:3px solid #0831d9;border-top:0;border-radius:8px 8px 0 0;background:#ece9d8;box-shadow:2px 4px 14px rgba(0,0,0,.5)}
body.nx-luna #xw>.xb,body.nx-luna .nx-xb{background:linear-gradient(180deg,#0997ff 0%,#0053ee 8%,#0050ee 40%,#06f 88%,#0055dd 93%,#0144c8 100%);border-radius:7px 7px 0 0;min-height:28px;font:bold 13px 'Trebuchet MS',Tahoma,sans-serif;color:#fff;text-shadow:1px 1px #0f1089;margin:0 -3px;padding:3px 6px 3px 8px}
body.nx-luna .xw:not(.nx-active-w)>.xb{filter:saturate(.45) brightness(1.15)}
.nx-tb{width:21px;height:21px;border:1px solid #fff;border-radius:3px;color:#fff;font:bold 12px Tahoma,sans-serif;line-height:18px;text-align:center;padding:0;cursor:pointer;background:linear-gradient(180deg,#3c8cf3 0%,#2667e5 50%,#1d55cf 100%);box-shadow:inset 0 0 2px rgba(255,255,255,.6)}
.nx-tb:hover{filter:brightness(1.15)}
.nx-tb.nx-x,#w-cls{background:linear-gradient(180deg,#e7623e 0%,#d83d1c 45%,#b22806 55%,#cc3714 100%)!important;width:21px!important;height:21px!important;border:1px solid #fff!important;border-radius:3px!important;font-size:12px!important}
body.nx-luna footer.xt{height:30px;background:linear-gradient(180deg,#3168d5 0%,#4993e6 3%,#2157d7 8%,#2663e0 40%,#1941a5 100%);border-top:1px solid #0c3aa8;padding:0 0 0 0}
body.nx-luna footer.xt .xs{height:30px;border-radius:0 12px 12px 0;padding:0 18px 0 8px;font:italic bold 18px 'Trebuchet MS',Tahoma,sans-serif;text-shadow:1px 1px 2px #1a4d1a;background:linear-gradient(180deg,#3c9a3c 0%,#56b956 10%,#3a9b3a 50%,#2f8a2f 85%,#2c7f2c 100%);box-shadow:inset -2px 0 3px rgba(0,0,0,.25),inset 1px 1px 2px rgba(255,255,255,.4);color:#fff;margin-right:6px}
body.nx-luna footer.xt .nx-ql{background:transparent;border:1px solid transparent;color:#fff;padding:2px 4px;border-radius:3px;font-weight:normal;max-width:30px;overflow:hidden;white-space:nowrap}
body.nx-luna footer.xt .nx-ql:hover{border-color:rgba(255,255,255,.5);background:rgba(255,255,255,.12);max-width:180px}
#nx-tasks{display:flex;gap:3px;margin-left:6px;min-width:0;overflow:hidden}
.nx-task{display:flex;align-items:center;gap:4px;height:24px;max-width:160px;min-width:0;padding:0 8px;border-radius:3px;color:#fff;font:11px Tahoma,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(180deg,#3c81f3 0%,#3a7ef0 50%,#2d6ee6 100%);border:1px solid #1a4ab5;box-shadow:inset 1px 1px 1px rgba(255,255,255,.35);cursor:pointer}
.nx-task.on{background:linear-gradient(180deg,#1e4fbf 0%,#1b46ad 100%);box-shadow:inset 1px 1px 3px rgba(0,0,0,.45)}
.nx-task span.t{overflow:hidden;text-overflow:ellipsis}
body.nx-luna footer.xt>div:last-child{height:30px;background:linear-gradient(180deg,#0c59b9 0%,#139ee9 6%,#18b5f2 10%,#139beb 14%,#1290e8 50%,#0d8dea 85%,#095bc9 100%);border-left:1px solid #092e6b;box-shadow:inset 1px 0 1px #18bbff;font:11px Tahoma,sans-serif;padding:0 10px}
#nx-tray{display:flex;gap:6px;align-items:center;cursor:default}
#nx-tray button{background:none;border:0;color:#fff;font-size:13px;padding:0;cursor:pointer}
#ck{cursor:pointer}
body.nx-luna #xm{width:380px;border:1px solid #0831d9!important;border-radius:8px 8px 0 0;overflow:visible;box-shadow:3px 3px 10px rgba(0,0,0,.5);font-family:Tahoma,sans-serif}
body.nx-luna #xm>div:first-child{background:linear-gradient(180deg,#1868ce 0%,#0e60cb 12%,#0e60cb 20%,#1164cf 32%,#1667cf 33%,#1b6cd3 47%,#1e70d9 54%,#2476dc 60%,#297ae0 65%,#3482e3 77%,#3786e5 79%,#428ee9 90%,#4791eb 100%);border-radius:7px 7px 0 0;padding:6px 8px;border-bottom:2px solid #e3984a;box-shadow:0 1px 0 #f9c97a}
body.nx-luna #xm>div:nth-child(2)>div:first-child{background:#fff}
body.nx-luna #xm>div:nth-child(2)>div:last-child{background:#d3e5fa;border-left:1px solid #95bdee}
body.nx-luna #xm>div:last-child{background:linear-gradient(180deg,#4282d6 0%,#3b85e0 3%,#418ae3 5%,#418ae3 17%,#3c87e2 21%,#3786e4 26%,#3482e3 29%,#2e7ee1 39%,#2374df 49%,#2072db 57%,#196edb 62%,#176bd8 72%,#1468d8 75%,#1165d6 83%,#0f61cb 88%);border-top:2px solid #e3984a!important;padding:6px 10px}
#nx-sm-search{width:100%;margin-top:4px;padding:3px 6px;border:1px solid #7f9db9;font:11px Tahoma,sans-serif}
.nx-pin-new{background:#fff6d5}
#nx-balloons{position:fixed;right:8px;bottom:38px;z-index:90;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none}
.nx-balloon{pointer-events:auto;position:relative;max-width:300px;background:#ffffe1;border:1px solid #000;border-radius:7px;padding:8px 22px 8px 10px;font:11px Tahoma,sans-serif;color:#000;box-shadow:2px 2px 6px rgba(0,0,0,.35)}
.nx-balloon b{display:block;margin-bottom:3px}
.nx-balloon:after{content:'';position:absolute;right:22px;bottom:-10px;border:10px solid transparent;border-top-color:#000;border-bottom:0}
.nx-balloon:before{content:'';position:absolute;right:23px;bottom:-8px;border:9px solid transparent;border-top-color:#ffffe1;border-bottom:0;z-index:1}
.nx-balloon .nx-bx{position:absolute;right:4px;top:3px;border:1px solid #999;background:#fff;font-size:9px;line-height:11px;width:14px;height:14px;padding:0;cursor:pointer}
.nx-balloon.err{background:#fff0f0}
#nx-offline{position:fixed;left:0;right:0;top:0;z-index:95;background:#ffffe1;border-bottom:1px solid #b9a64f;color:#000;font:11px Tahoma,sans-serif;padding:5px 10px;display:none}
body.nx-off #nx-offline{display:block}
.nx-ov{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.25);display:flex;align-items:flex-start;justify-content:center;padding-top:12vh}
.nx-dlg{width:min(440px,94vw);background:#ece9d8;border:3px solid #0831d9;border-top:0;border-radius:8px 8px 0 0;box-shadow:3px 6px 20px rgba(0,0,0,.6);font:11px Tahoma,sans-serif;color:#000}
.nx-dlg .nx-xb{display:flex;justify-content:space-between;align-items:center}
.nx-dlg .bd{padding:10px}
.nx-btn{min-width:75px;padding:3px 10px;border:1px solid #003c74;border-radius:3px;background:linear-gradient(180deg,#fff 0%,#ecebe6 86%,#d6d0c5 100%);font:11px Tahoma,sans-serif;color:#000;cursor:pointer}
.nx-btn:hover{box-shadow:inset 0 0 0 2px #f8b636}
.nx-res{max-height:50vh;overflow:auto;background:#fff;border:1px solid #7f9db9;margin-top:6px}
.nx-res button{display:flex;gap:8px;align-items:center;width:100%;text-align:left;padding:5px 8px;border:0;background:#fff;font:11px Tahoma,sans-serif;cursor:pointer}
.nx-res button:hover,.nx-res button.sel{background:#316ac5;color:#fff}
#nx-alttab{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:110;background:#fff;border:1px solid #3c6bb5;border-radius:4px;box-shadow:4px 4px 12px rgba(0,0,0,.5);padding:10px;font:11px Tahoma,sans-serif;display:none;min-width:260px}
#nx-alttab .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
#nx-alttab .it{width:56px;height:56px;display:flex;align-items:center;justify-content:center;font-size:26px;border:2px solid transparent;border-radius:3px}
#nx-alttab .it.sel{border-color:#316ac5;background:#dbe8fb}
#nx-alttab .cap{margin-top:8px;padding:4px;border:1px solid #7f9db9;text-align:center;background:#f2f2f2}
#xw.nx-max{left:0!important;top:0!important;width:100vw!important;max-width:none!important;height:calc(100vh - 30px)!important}
#xw.nx-max #wc{max-height:calc(100vh - 62px)!important;height:calc(100vh - 62px)}
#xw.nx-dragging{opacity:.92;user-select:none}
#nx-grip{position:absolute;right:0;bottom:0;width:14px;height:14px;cursor:se-resize;background:linear-gradient(135deg,transparent 0 50%,#a5a397 50% 58%,transparent 58% 66%,#a5a397 66% 74%,transparent 74%)}
body.nx-mobile #nx-grip,#xw.nx-max #nx-grip{display:none}
.nx-crash{background:#fff;border:1px solid #7f9db9;padding:10px;display:flex;gap:10px}
.nx-crash .ic{font-size:30px}
:focus-visible{outline:1px dotted #000!important;outline-offset:1px}
.xb :focus-visible,footer :focus-visible{outline-color:#fff!important}
#nx-desk{position:fixed;left:8px;top:8px;z-index:1;display:none;flex-direction:column;gap:6px}
body.nx-luna.nx-wide:not(.nx-mobile) #nx-desk{display:flex}
.nx-dicon{width:76px;padding:4px 2px;border:1px solid transparent;background:none;color:#fff;font:11px Tahoma,sans-serif;text-shadow:1px 1px 2px #000;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;text-align:center}
.nx-dicon .e{font-size:30px;line-height:34px;text-shadow:none}
.nx-dicon:focus,.nx-dicon:hover{background:rgba(49,106,197,.55);border:1px dotted #fff}
/* ---- Explorer ---- */
.nx-exp{display:flex;flex-direction:column;background:#ece9d8;font:11px Tahoma,sans-serif;color:#000;min-height:0}
.nx-exp .mb{display:flex;align-items:center;gap:0;border-bottom:1px solid #d8d2bd;background:#f2f0e4;position:relative}
.nx-exp .mb>button{border:0;background:none;padding:3px 7px;font:11px Tahoma,sans-serif;cursor:pointer}
.nx-exp .mb>button:hover{background:#316ac5;color:#fff}
.nx-exp .mb .hb{display:none;font-size:18px}
.nx-exp .mdrop{position:absolute;left:0;top:100%;z-index:20;background:#fff;border:1px solid #8c8c8c;box-shadow:2px 2px 4px rgba(0,0,0,.3);min-width:200px;display:none}
.nx-exp .mdrop.open{display:block}
.nx-exp .mdrop .h{padding:4px 8px;background:#eeede5;font-weight:bold;color:#555}
.nx-exp .mdrop button{display:block;width:100%;text-align:left;border:0;background:#fff;padding:4px 20px;font:11px Tahoma,sans-serif;cursor:pointer}
.nx-exp .mdrop button:hover{background:#316ac5;color:#fff}
.nx-exp .tb{display:flex;gap:2px;align-items:center;padding:2px 4px;border-bottom:1px solid #d8d2bd;background:linear-gradient(180deg,#fbfbf9,#ece9d8)}
.nx-exp .tb button{display:flex;align-items:center;gap:3px;border:1px solid transparent;background:none;border-radius:3px;padding:2px 6px;font:11px Tahoma,sans-serif;cursor:pointer}
.nx-exp .tb button:hover:not(:disabled){border-color:#cec9b8;background:#fff}
.nx-exp .tb button:disabled{opacity:.4}
.nx-exp .tb .ic{font-size:16px;width:20px;height:20px;line-height:20px;text-align:center;border-radius:50%;color:#fff}
.nx-exp .tb .bk .ic,.nx-exp .tb .fw .ic{background:radial-gradient(circle at 35% 30%,#7de37d,#2a9a2a 70%,#1f7a1f)}
.nx-exp .tb .up .ic{background:none;color:#000}
.nx-exp .ad{display:flex;align-items:center;gap:4px;padding:2px 4px;border-bottom:1px solid #d8d2bd}
.nx-exp .ad label{color:#555}
.nx-exp .ad input{flex:1;min-width:0;border:1px solid #7f9db9;padding:2px 4px;font:11px Tahoma,sans-serif;background:#fff}
.nx-exp .ad .go{border:0;background:none;display:flex;gap:2px;align-items:center;cursor:pointer;font:11px Tahoma,sans-serif}
.nx-exp .ad .go i{font-style:normal;background:#2aa52a;color:#fff;border-radius:2px;padding:0 3px}
.nx-exp .bd{flex:1;display:flex;min-height:0}
.nx-exp .tp{width:190px;flex:none;overflow:auto;padding:10px;background:linear-gradient(180deg,#7ba2e7 0%,#6375d6 100%)}
.nx-exp .tp.col{display:none}
.nx-exp .pn{margin-bottom:12px;border-radius:3px 3px 0 0;overflow:hidden;background:#d6dff7}
.nx-exp .pn>button{display:flex;justify-content:space-between;align-items:center;width:100%;padding:4px 8px;border:0;font:bold 11px Tahoma,sans-serif;color:#215dc6;background:linear-gradient(90deg,#fff 0%,#c6d3f7 100%);cursor:pointer}
.nx-exp .pn>button .cv{width:16px;height:16px;border-radius:50%;background:#fff;border:1px solid #9cb6ee;font-size:9px;line-height:14px;text-align:center}
.nx-exp .pn.first>button{background:linear-gradient(90deg,#0054e3 0%,#2e7af1 100%);color:#fff}
.nx-exp .pn .pb{padding:6px 8px;display:flex;flex-direction:column;gap:3px}
.nx-exp .pn.shut .pb{display:none}
.nx-exp .pn .pb button{border:0;background:none;text-align:left;color:#215dc6;font:11px Tahoma,sans-serif;cursor:pointer;display:flex;gap:5px;align-items:center;padding:1px 0}
.nx-exp .pn .pb button:hover{text-decoration:underline;color:#428eff}
.nx-exp .pn .pb .dt{color:#000;line-height:1.5}
.nx-exp .ct{flex:1;overflow:auto;background:#fff;padding:8px;align-content:flex-start;display:flex;flex-wrap:wrap;gap:4px}
.nx-exp .ct .grp{width:100%;font-weight:bold;color:#215dc6;border-bottom:1px solid #bcd0f2;margin:6px 0 2px;padding-bottom:2px}
.nx-exp .ico{width:86px;min-height:76px;display:flex;flex-direction:column;align-items:center;gap:2px;border:1px solid transparent;background:none;padding:4px 2px;font:11px Tahoma,sans-serif;cursor:pointer;text-align:center;color:#000}
.nx-exp .ico .e{font-size:34px;line-height:40px}
.nx-exp .ico .c{word-break:break-word;line-height:1.2}
.nx-exp .ico:hover,.nx-exp .ico:focus{background:#c1d2ee;border:1px solid #316ac5}
.nx-exp .ico:focus .c{background:#316ac5;color:#fff}
.nx-exp.list .ct{flex-direction:column;flex-wrap:nowrap;gap:0}
.nx-exp.list .ico{width:100%;min-height:0;flex-direction:row;gap:8px;text-align:left;padding:3px 6px}
.nx-exp.list .ico .e{font-size:20px;line-height:24px}
.nx-exp .st{border-top:1px solid #d8d2bd;padding:2px 6px;color:#333;background:#ece9d8}
#nx-exp{position:fixed;left:0;right:0;top:0;bottom:40px;z-index:35;display:none;flex-direction:column;border:0}
#nx-exp>.nx-xb{display:flex;justify-content:space-between;align-items:center;margin:0;border-radius:0}
body.nx-mobile #nx-exp{display:flex}
#nx-exp .nx-exp{flex:1}
/* ---- Daily Post ---- */
.nx-dp{display:flex;gap:8px;min-height:340px}
.nx-dp .ls{width:210px;flex:none;background:#fff;border:1px solid #7f9db9;overflow:auto;max-height:60vh}
.nx-dp .ls .h{padding:4px 6px;background:linear-gradient(90deg,#0054e3,#2e7af1);color:#fff;font-weight:bold}
.nx-dp .ls .m{padding:3px 6px;background:#eef3fc;color:#215dc6;font-weight:bold;border-top:1px solid #d6dff7}
.nx-dp .ls button{display:block;width:100%;text-align:left;border:0;background:#fff;padding:5px 8px;font:11px Tahoma,sans-serif;cursor:pointer}
.nx-dp .ls button:hover,.nx-dp .ls button.on{background:#316ac5;color:#fff}
.nx-dp .rd{flex:1;min-width:0;background:#fff;border:1px solid #7f9db9;padding:12px;overflow:auto;max-height:60vh;font:13px Georgia,serif;line-height:1.55}
.nx-dp .rd h2{font:bold 18px 'Trebuchet MS',Tahoma,sans-serif;color:#0a246a;margin:0 0 4px}
.nx-dp .rd .meta{font:11px Tahoma,sans-serif;color:#666;margin-bottom:10px}
.nx-dp .rd img,.nx-dp .rd iframe,.nx-dp .rd video{max-width:100%;height:auto}
.nx-dp .rd p{margin:0 0 .8em}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
body.nx-rm *,body.nx-rm *:before,body.nx-rm *:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
/* ---- mobile ---- */
body.nx-mobile{overflow:hidden;touch-action:manipulation;padding-bottom:0!important}
body.nx-mobile footer.xt{height:40px!important}
body.nx-mobile footer.xt .xs{height:40px!important;min-width:76px;font-size:17px!important}
body.nx-mobile footer.xt .nx-ql,body.nx-mobile #sw{display:none!important}
body.nx-mobile footer.xt>div:last-child{height:40px!important}
body.nx-mobile .nx-task{height:34px;max-width:42vw;min-width:44px}
body.nx-mobile #nx-tray button{min-width:28px;min-height:34px}
body.nx-mobile #xw{position:fixed!important;left:0!important;top:0!important;right:0;bottom:40px;width:100vw!important;max-width:none!important;height:auto!important;border-radius:0!important;border-width:0 0 0 0!important;z-index:45!important}
body.nx-mobile #xw>.xb{border-radius:0!important;margin:0!important;min-height:44px;padding:6px 6px 6px 10px!important}
body.nx-mobile #xw #wc{max-height:calc(100vh - 84px)!important;height:calc(100vh - 84px);overflow:auto;-webkit-overflow-scrolling:touch}
body.nx-mobile .nx-tb,body.nx-mobile #w-cls{width:36px!important;height:36px!important;font-size:16px!important;line-height:32px!important}
body.nx-mobile #wc button,body.nx-mobile #wc select,body.nx-mobile #wc input:not([type=checkbox]):not([type=radio]):not([type=range]){min-height:44px}
body.nx-mobile #wc button{min-width:44px}
body.nx-mobile #wc img,body.nx-mobile #wc canvas,body.nx-mobile #wc video,body.nx-mobile #wc iframe,body.nx-mobile #wc table{max-width:100%!important}
body.nx-mobile #wc canvas{height:auto}
body.nx-mobile #wc{overflow-x:hidden}
body.nx-mobile #wc pre{white-space:pre-wrap;word-break:break-word}
body.nx-mobile #xm{left:0!important;bottom:40px!important;width:100vw!important;max-width:420px;max-height:calc(100vh - 50px);overflow:auto}
body.nx-mobile #xm .menu-item{min-height:44px}
body.nx-mobile #all-progs-menu{position:static!important;width:auto!important}
body.nx-mobile .nx-exp .mb>button:not(.hb){display:none}
body.nx-mobile .nx-exp .mb .hb{display:block;min-width:44px;min-height:40px}
body.nx-mobile .nx-exp .tb button{min-width:44px;min-height:44px;justify-content:center}
body.nx-mobile .nx-exp .tb button .lb{display:none}
body.nx-mobile .nx-exp .ad input,body.nx-mobile .nx-exp .ad .go{min-height:36px}
body.nx-mobile .nx-exp .bd{flex-direction:column}
body.nx-mobile .nx-exp .tp{width:auto;max-height:42vh;padding:6px}
body.nx-mobile .nx-exp .pn{margin-bottom:6px}
body.nx-mobile .nx-exp .pn>button{min-height:44px}
body.nx-mobile .nx-exp .pn .pb button{min-height:44px}
body.nx-mobile .nx-exp .ico{width:calc(33.3% - 4px);min-height:92px}
body.nx-mobile .nx-exp.list .ico{width:100%;min-height:48px}
body.nx-mobile .nx-exp .mdrop button{min-height:44px}
body.nx-mobile .nx-dp{flex-direction:column}
body.nx-mobile .nx-dp .ls{width:auto;max-height:30vh}
body.nx-mobile .nx-dp .rd{max-height:none}
body.nx-mobile .nx-dp .ls button{min-height:44px}
body.nx-mobile .nx-balloon{max-width:86vw}
body.nx-mobile #nx-balloons{bottom:48px}
@media (max-width:700px){.nx-dlg{width:96vw}.nx-btn{min-height:44px}}
`;
  const injectCSS = () => { if (byId('nx-enh-css')) return; const s = D.createElement('style'); s.id = 'nx-enh-css'; s.textContent = CSS; (D.head || D.documentElement).appendChild(s); };

  /* ---------------- toasts & balloons ---------------- */
  const balloonHost = () => { let h = byId('nx-balloons'); if (!h) { h = D.createElement('div'); h.id = 'nx-balloons'; h.setAttribute('aria-live', 'polite'); D.body.appendChild(h); } return h; };
  W.nxBalloon = function (title, text, ms, kind) {
    try {
      const h = balloonHost(); while (h.children.length > 3) h.removeChild(h.firstChild);
      const b = D.createElement('div'); b.className = 'nx-balloon' + (kind === 'err' ? ' err' : ''); b.setAttribute('role', 'status');
      b.innerHTML = (title ? '<b>' + (kind === 'err' ? '⚠ ' : 'ℹ ') + esc(title) + '</b>' : '') + esc(text || '') + "<button class='nx-bx' aria-label='Dismiss'>✕</button>";
      b.querySelector('.nx-bx').onclick = () => b.remove();
      h.appendChild(b); say((title ? title + '. ' : '') + (text || ''));
      setTimeout(() => { try { b.remove(); } catch (e) {} }, ms || 6000);
      return b;
    } catch (e) { return null; }
  };
  W.nxToast = function (msg, kind) { return W.nxBalloon(kind === 'err' ? 'Problem' : '', msg, 4500, kind); };

  /* ---------------- dialogs ---------------- */
  const dialog = (title, bodyHTML, buttons) => {
    const ov = D.createElement('div'); ov.className = 'nx-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
    ov.innerHTML = "<div class='nx-dlg'><div class='nx-xb'><span>" + esc(title) + "</span><button class='nx-tb nx-x' aria-label='Close'>✕</button></div><div class='bd'>" + bodyHTML + "<div class='nx-bts' style='display:flex;gap:6px;justify-content:flex-end;margin-top:10px'></div></div></div>";
    const close = () => { ov.remove(); D.removeEventListener('keydown', onk, true); };
    const onk = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    ov.querySelector('.nx-x').onclick = close;
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    const bar = ov.querySelector('.nx-bts');
    (buttons || [{ t: 'OK' }]).forEach((b) => { const x = D.createElement('button'); x.className = 'nx-btn'; x.textContent = b.t; x.onclick = () => { close(); if (b.f) try { b.f(); } catch (e) {} }; bar.appendChild(x); });
    D.addEventListener('keydown', onk, true);
    D.body.appendChild(ov); const f = ov.querySelector('.nx-btn,input'); if (f) f.focus();
    return { ov, close };
  };
  W.nxDialog = dialog;

  /* ---------------- categories / icons ---------------- */
  const CATS = {
    programs: { n: 'Programs', e: '🗂' }, games: { n: 'Games', e: '🎮' }, internet: { n: 'Internet', e: '🌐' },
    navis: { n: 'Navis', e: '⚡' }, documents: { n: 'Documents', e: '📁' }, control: { n: 'Control Panel', e: '⚙' }
  };
  const CAT_MAP = {
    solitaire: 'games', mines: 'games', pinball: 'games', pacman: 'games', dueldex: 'games', ps3homebrew: 'games', winlator: 'games',
    ie: 'internet', moarzilla: 'internet', wayback: 'internet', weather: 'internet', dewey: 'internet', dailypost: 'internet', kimba: 'internet',
    pet: 'navis', gundam: 'navis', gero: 'navis', tdd: 'navis',
    notepad: 'documents', wordpad: 'documents', office: 'documents', excel: 'documents', access2016: 'documents', accessdb: 'documents', planner: 'documents', startup_folder: 'documents', sqlite: 'documents',
    cpanel: 'control', a11y: 'control', variants: 'control', cryptoguard: 'control', boot_sd: 'control', gemsh: 'control', installer: 'control'
  };
  const catOf = (k) => {
    if (CAT_MAP[k]) return CAT_MAP[k];
    const a = appsObj()[k] || {}; const s = (k + ' ' + (a.t || '') + ' ' + (a.l || '')).toLowerCase();
    if (/game|pinball|solitaire|mine|pac|chess|tetris|snake|arcade|kart/.test(s)) return 'games';
    if (/navi|pet\b|gundam|battle chip/.test(s)) return 'navis';
    if (/browser|web|internet|wayback|feed|news|weather|blog|post/.test(s)) return 'internet';
    if (/word|sheet|note|doc|planner|slides|access/.test(s)) return 'documents';
    if (/control|setting|theme|era|skin|accessib|partition|security|help/.test(s)) return 'control';
    return 'programs';
  };
  const ICONS = { ie: '🧭', moarzilla: '🎀', dailypost: '📰', explorer: '💻', cpanel: '⚙', notepad: '📝', calc: '🧮', paint: '🎨', mines: '💣', solitaire: '🃏', pinball: '🚀', pacman: '🟡', weather: '⛅', kimba: '🐱', pet: '⚡', wordpad: '📄', excel: '📊', office: '📘', cmd: '⬛', ps: '💠', gemsh: '❓', a11y: '♿', vbox: '🖥', dewey: '📚', wayback: '🕰', sqlite: '🗄', sqlstudio: '🗄', accessdb: '🗃', access2016: '🗃', dueldex: '🎴', planner: '🗓', gero: '💬', ide: '⚙', vs2005: '💻', startup_folder: '📁' };
  const iconOf = (k) => {
    if (E.icons && E.icons[k]) return E.icons[k];
    if (ICONS[k]) return ICONS[k];
    return (CATS[catOf(k)] || CATS.programs).e === '📁' ? '📄' : '🗔';
  };
  const scanIcons = () => {
    E.icons = Object.assign({}, ICONS);
    try {
      D.querySelectorAll('[onclick*="openApp("]').forEach((el) => {
        const m = /openApp\(\s*["']([\w-]+)["']\s*\)/.exec(el.getAttribute('onclick') || ''); if (!m || E.icons[m[1]]) return;
        const em = /^\s*([\u2190-\u2BFF\u2600-\u27BF]\uFE0F?|[\uD83C-\uD83E][\uDC00-\uDFFF]\uFE0F?)/.exec(el.textContent || ''); if (em) E.icons[m[1]] = em[1];
      });
    } catch (e) {}
  };
  const titleOf = (k) => { const a = appsObj()[k]; return a ? (a.l || a.t || k) : k; };

  /* ---------------- Daily Post ---------------- */
  const DP = W.nxDailyPost = { posts: [], next: 1, more: true, loading: false, sel: 0, err: '' };
  const cleanHTML = (html) => {
    try {
      const t = D.createElement('template'); t.innerHTML = String(html || '');
      t.content.querySelectorAll('script,style,link,meta,object,embed,form,iframe').forEach((n) => {
        if (n.tagName === 'IFRAME' && /^https:\/\/(www\.)?youtube-nocookie\.com\/embed\//.test(n.getAttribute('src') || '')) { n.setAttribute('data-nx-allow', '1'); n.setAttribute('loading', 'lazy'); return; }
        n.remove();
      });
      t.content.querySelectorAll('*').forEach((n) => {
        [].slice.call(n.attributes).forEach((a) => { if (/^on/i.test(a.name) || (/^(href|src|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name); });
        if (n.tagName === 'A') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener'); }
        if (n.tagName === 'IMG') n.setAttribute('loading', 'lazy');
      });
      const d = D.createElement('div'); d.appendChild(t.content.cloneNode(true)); return d.innerHTML;
    } catch (e) { return esc(String(html || '').replace(/<[^>]+>/g, ' ')); }
  };
  const parseFeed = (j) => {
    const es = (j && j.feed && j.feed.entry) || [];
    return es.map((e) => {
      const link = (e.link || []).filter((l) => l.rel === 'alternate')[0];
      return { id: (e.id && e.id.$t) || '', title: (e.title && e.title.$t) || '(untitled)', date: (e.published && e.published.$t) || '', html: (e.content && e.content.$t) || (e.summary && e.summary.$t) || '', url: link ? link.href : '', labels: (e.category || []).map((c) => c.term) };
    });
  };
  DP.load = async function (more) {
    if (DP.loading || (more && !DP.more)) return DP.posts;
    DP.loading = true; DP.err = '';
    if (!more) { try { const c = JSON.parse(sessionStorage.getItem('nx_dp') || 'null'); if (c && c.t > Date.now() - 600000 && c.p && c.p.length) { DP.posts = c.p; DP.next = c.n; DP.more = c.m; DP.loading = false; return DP.posts; } } catch (e) {} }
    try {
      if (!/^https?:$/.test(location.protocol)) throw new Error('not on the blog');
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tm = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} }, 12000);
      const r = await fetch('/feeds/posts/default?alt=json&max-results=25&start-index=' + (more ? DP.next : 1), ctl ? { signal: ctl.signal } : {});
      clearTimeout(tm);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(); const got = parseFeed(j);
      if (!j || !j.feed) throw new Error('no blog feed here');
      DP.posts = more ? DP.posts.concat(got) : got; DP.next = (more ? DP.next : 1) + got.length; DP.more = got.length >= 25;
      try { sessionStorage.setItem('nx_dp', JSON.stringify({ t: Date.now(), p: DP.posts.slice(0, 60), n: DP.next, m: DP.more })); } catch (e) {}
    } catch (e) { DP.err = String((e && e.message) || e); if (!more) DP.posts = []; }
    DP.loading = false; return DP.posts;
  };
  const fmtDate = (s) => { try { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } };
  DP.render = function () {
    const ls = byId('nx-dp-ls'), rd = byId('nx-dp-rd'); if (!ls || !rd) return;
    if (!DP.posts.length) {
      ls.innerHTML = "<div class='h'>📰 Latest</div><div style='padding:8px;color:#555'>" + (DP.loading ? 'Loading…' : 'No posts yet.') + '</div>';
      rd.innerHTML = DP.loading ? '<p>⏳ Fetching the latest post…</p>' : "<h2>Daily Post</h2><div class='meta'>Nexus Logistics</div><p>The daily post appears here when this theme runs on the blog itself. Each new post published to the blog shows up at the top, and older ones move to the Archive.</p><p style='font:11px Tahoma,sans-serif;color:#777'>" + (DP.err ? 'Status: ' + esc(DP.err) : '') + '</p>';
      return;
    }
    let h = "<div class='h'>📰 Latest</div>";
    h += "<button data-i='0' class='" + (DP.sel === 0 ? 'on' : '') + "'><b>" + esc(DP.posts[0].title) + '</b><br><span style="opacity:.7">' + esc(fmtDate(DP.posts[0].date)) + '</span></button>';
    h += "<div class='h' style='margin-top:4px'>🗄 Archive</div>";
    let month = '';
    DP.posts.forEach((p, i) => {
      if (i === 0) return;
      const m = (() => { try { const d = new Date(p.date); return isNaN(d) ? 'Undated' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long' }); } catch (e) { return 'Undated'; } })();
      if (m !== month) { month = m; h += "<div class='m'>" + esc(m) + '</div>'; }
      h += "<button data-i='" + i + "' class='" + (DP.sel === i ? 'on' : '') + "'>" + esc(p.title) + '</button>';
    });
    if (DP.more) h += "<button data-more='1' style='color:#215dc6'>⬇ Load older posts…</button>";
    ls.innerHTML = h;
    ls.querySelectorAll('button[data-i]').forEach((b) => { b.onclick = () => DP.show(+b.getAttribute('data-i')); });
    const mb = ls.querySelector('[data-more]'); if (mb) mb.onclick = async () => { mb.textContent = 'Loading…'; await DP.load(true); DP.render(); };
    DP.show(DP.sel, true);
  };
  DP.show = function (i, quiet) {
    const p = DP.posts[i]; const rd = byId('nx-dp-rd'); if (!p || !rd) return;
    DP.sel = i;
    rd.innerHTML = '<h2>' + esc(p.title) + "</h2><div class='meta'>" + esc(fmtDate(p.date)) + (p.labels.length ? ' · ' + esc(p.labels.slice(0, 5).join(', ')) : '') + (p.url ? " · <a href='" + esc(p.url) + "' target='_blank' rel='noopener'>Open on blog ↗</a>" : '') + '</div>' + cleanHTML(p.html);
    rd.scrollTop = 0;
    const ls = byId('nx-dp-ls'); if (ls) ls.querySelectorAll('button[data-i]').forEach((b) => b.classList.toggle('on', +b.getAttribute('data-i') === i));
    if (!quiet) say('Reading ' + p.title);
  };
  DP.open = function (i) { DP.sel = i || 0; W.openApp('dailypost'); };

  /* ---------------- Explorer ---------------- */
  const ROOT_ITEMS = () => [
    { f: 'mycomputer', n: 'My Computer', e: '💻' }, { f: 'documents', n: 'My Documents', e: '📁' }, { f: 'dailypost', n: 'Daily Post', e: '📰' },
    { f: 'programs', n: 'Programs', e: '🗂' }, { f: 'games', n: 'Games', e: '🎮' }, { f: 'internet', n: 'Internet', e: '🌐' },
    { f: 'navis', n: 'Navis', e: '⚡' }, { f: 'control', n: 'Control Panel', e: '⚙' }, { a: 'ie', n: 'Internet Explorer', e: '🧭' }, { f: 'recycle', n: 'Recycle Bin', e: '🗑' }
  ];
  const FOLDER_NAMES = { desktop: 'Desktop', mycomputer: 'My Computer', documents: 'My Documents', dailypost: 'Daily Post', programs: 'Programs', games: 'Games', internet: 'Internet', navis: 'Navis', control: 'Control Panel', recycle: 'Recycle Bin', allapps: 'Local Disk (C:)' };
  const appKeys = () => Object.keys(appsObj()).filter((k) => k !== 'explorer');
  const folderItems = (f) => {
    if (f === 'desktop') return ROOT_ITEMS();
    if (f === 'mycomputer') return [{ f: 'allapps', n: 'Local Disk (C:)', e: '💽' }, { f: 'documents', n: 'My Documents', e: '📁' }, { f: 'programs', n: 'Programs', e: '🗂' }, { f: 'games', n: 'Games', e: '🎮' }, { f: 'internet', n: 'Internet', e: '🌐' }, { f: 'navis', n: 'Navis', e: '⚡' }, { f: 'control', n: 'Control Panel', e: '⚙' }];
    if (f === 'recycle') return [];
    if (f === 'allapps') return appKeys().sort((a, b) => titleOf(a).localeCompare(titleOf(b))).map((k) => ({ a: k, n: titleOf(k), e: iconOf(k) }));
    if (f === 'dailypost') {
      const out = [{ a: 'dailypost', n: 'Open Daily Post', e: '📰' }];
      DP.posts.slice(0, 30).forEach((p, i) => out.push({ post: i, n: p.title, e: i === 0 ? '🆕' : '📄', g: i === 0 ? 'Latest' : 'Archive' }));
      return out;
    }
    if (f === 'documents') return appKeys().filter((k) => catOf(k) === 'documents').map((k) => ({ a: k, n: titleOf(k), e: iconOf(k) })).concat([{ f: 'dailypost', n: 'Daily Post', e: '📰' }]);
    return appKeys().filter((k) => catOf(k) === f).map((k) => ({ a: k, n: titleOf(k), e: iconOf(k) }));
  };
  const panelHTML = (cls, title, inner, first) => "<div class='pn" + (first ? ' first' : '') + (cls ? ' ' + cls : '') + "'><button aria-expanded='true'><span>" + esc(title) + "</span><span class='cv'>︿</span></button><div class='pb'>" + inner + '</div></div>';
  function Explorer(root, opts) {
    this.root = root; this.opts = opts || {}; this.path = (opts && opts.path) || ['desktop']; this.back = []; this.fwd = []; this.view = LS.get('nx_exp_view', 'icons');
    this.build();
    this.go(this.path, true);
  }
  Explorer.prototype.build = function () {
    const r = this.root; const self = this;
    r.innerHTML = "<div class='nx-exp" + (this.view === 'list' ? ' list' : '') + "'>" +
      "<div class='mb' role='menubar'><button class='hb' aria-label='Menu' aria-haspopup='true'>≡</button>" + ['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help'].map((m) => "<button data-m='" + m + "' aria-haspopup='true'><u>" + m[0] + '</u>' + m.slice(1) + '</button>').join('') + "<div class='mdrop' role='menu'></div></div>" +
      "<div class='tb'><button class='bk' aria-label='Back'><span class='ic'>◀</span><span class='lb'>Back</span></button><button class='fw' aria-label='Forward'><span class='ic'>▶</span></button><button class='up' aria-label='Up one folder'><span class='ic'>📂</span><span class='lb'>Up</span></button><button class='sr' aria-label='Search'><span class='ic' style='color:#000'>🔍</span><span class='lb'>Search</span></button><button class='fo' aria-label='Folders and tasks'><span class='ic' style='color:#000'>🗂</span><span class='lb'>Folders</span></button><button class='vw' aria-label='Change view'><span class='ic' style='color:#000'>▦</span><span class='lb'>Views</span></button></div>" +
      "<div class='ad'><label for='" + (this.opts.id || 'nxe') + "-ad'>Address</label><input id='" + (this.opts.id || 'nxe') + "-ad' autocomplete='off' spellcheck='false' aria-label='Address or search'><button class='go' aria-label='Go'><i>➜</i> Go</button></div>" +
      "<div class='bd'><nav class='tp' aria-label='Tasks'></nav><div class='ct' role='list' tabindex='-1'></div></div><div class='st' role='status'></div></div>";
    const q = (s) => r.querySelector(s);
    this.el = { exp: q('.nx-exp'), tp: q('.tp'), ct: q('.ct'), ad: q('.ad input'), st: q('.st'), bk: q('.bk'), fw: q('.fw'), up: q('.up'), drop: q('.mdrop') };
    if (W.innerWidth <= 700 && LS.get('nx_exp_tp', 'col') === 'col') this.el.tp.classList.add('col');
    q('.bk').onclick = () => self.goBack(); q('.fw').onclick = () => self.goFwd(); q('.up').onclick = () => self.goUp();
    q('.sr').onclick = () => W.nxSearch(); q('.fo').onclick = () => { const c = self.el.tp.classList.toggle('col'); LS.set('nx_exp_tp', c ? 'col' : 'open'); };
    q('.vw').onclick = () => self.setView(self.view === 'list' ? 'icons' : 'list');
    const goAd = () => self.address(self.el.ad.value);
    q('.go').onclick = goAd; this.el.ad.addEventListener('keydown', (e) => { if (e.key === 'Enter') goAd(); });
    q('.hb').onclick = (e) => { e.stopPropagation(); self.menu(null); };
    r.querySelectorAll('.mb [data-m]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); self.menu(b.getAttribute('data-m'), b); }; });
    D.addEventListener('click', () => self.el.drop.classList.remove('open'));
    this.el.ct.addEventListener('keydown', (e) => {
      const items = [].slice.call(self.el.ct.querySelectorAll('.ico')); const i = items.indexOf(D.activeElement); if (i < 0) return;
      const per = Math.max(1, Math.floor(self.el.ct.clientWidth / 92) || 1);
      const n = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: self.view === 'list' ? 1 : per, ArrowUp: self.view === 'list' ? -1 : -per }[e.key];
      if (n) { e.preventDefault(); const t = items[Math.max(0, Math.min(items.length - 1, i + n))]; if (t) t.focus(); }
      else if (e.key === 'Backspace') { e.preventDefault(); self.goBack(); }
    });
  };
  Explorer.prototype.menuItems = function () {
    const self = this;
    return {
      File: [['📰 Open Daily Post', () => W.openApp('dailypost')], ['🖥 Switch to classic desktop', () => W.nxSetMobile(false)], ['✕ Close', () => self.go(['desktop'])]],
      Edit: [['🔍 Find program… (Ctrl+K)', () => W.nxSearch()], ['☑ Select all', () => { const f = self.el.ct.querySelector('.ico'); if (f) f.focus(); }]],
      View: [['▦ Large Icons', () => self.setView('icons')], ['☰ List', () => self.setView('list')], ['🗂 Explorer Bar', () => self.el.tp.classList.toggle('col')], ['⟳ Refresh', () => self.go(self.path, true)]],
      Favorites: [['🧭 Internet Explorer', () => W.openApp('ie')], ['📰 Daily Post', () => W.openApp('dailypost')], ['🎀 Moarzilla Firafox', () => W.openApp('moarzilla')], ['⚡ Nexus PET', () => W.openApp('pet')]].filter((x) => /Daily/.test(x[0]) || appsObj()[{ '🧭 Internet Explorer': 'ie', '🎀 Moarzilla Firafox': 'moarzilla', '⚡ Nexus PET': 'pet' }[x[0]]]),
      Tools: [['⚙ Control Panel', () => self.go(['desktop', 'control'])], ['♿ Reduce motion: ' + (D.body.classList.contains('nx-rm') ? 'On' : 'Off'), () => W.nxReduceMotion()], ['🎨 Classic look: ' + (D.body.classList.contains('nx-luna') ? 'Off' : 'On'), () => W.NX_LUNA.toggle()]],
      Help: [['❓ Help and Support', () => (appsObj().gemsh ? W.openApp('gemsh') : W.nxAbout())], ['ℹ About Nexus XP', () => W.nxAbout()]]
    };
  };
  Explorer.prototype.menu = function (which, btn) {
    const d = this.el.drop; const all = this.menuItems(); const keys = which ? [which] : Object.keys(all);
    if (d.classList.contains('open') && d.getAttribute('data-w') === String(which)) { d.classList.remove('open'); return; }
    d.innerHTML = ''; d.setAttribute('data-w', String(which));
    keys.forEach((k) => { if (!which) { const h = D.createElement('div'); h.className = 'h'; h.textContent = k; d.appendChild(h); } all[k].forEach(([t, f]) => { const b = D.createElement('button'); b.setAttribute('role', 'menuitem'); b.textContent = t; b.onclick = (e) => { e.stopPropagation(); d.classList.remove('open'); try { f(); } catch (er) {} }; d.appendChild(b); }); });
    d.style.left = btn ? (btn.offsetLeft + 'px') : '0px';
    d.classList.add('open'); const f = d.querySelector('button'); if (f) f.focus();
  };
  Explorer.prototype.setView = function (v) { this.view = v; LS.set('nx_exp_view', v); this.el.exp.classList.toggle('list', v === 'list'); };
  Explorer.prototype.pathText = function (p) { return (p || this.path).map((x) => FOLDER_NAMES[x] || x).join('\\'); };
  Explorer.prototype.go = function (path, replace, fromHistory) {
    const self = this; path = path.slice();
    if (!replace && !fromHistory) { this.back.push(this.path); this.fwd = []; }
    this.path = path; const f = path[path.length - 1];
    if (this.opts.onNav && !fromHistory) this.opts.onNav(path, replace);
    const name = FOLDER_NAMES[f] || f;
    this.el.ad.value = this.pathText();
    if (this.opts.onTitle) this.opts.onTitle(name, f);
    this.el.bk.disabled = !this.back.length && !(this.opts.useHistory && path.length > 1); this.el.fw.disabled = !this.fwd.length; this.el.up.disabled = path.length < 2;
    const items = folderItems(f);
    if (f === 'dailypost' && !DP.posts.length && !DP.loading && !DP.tried) { DP.tried = true; DP.load().then(() => { if (self.path[self.path.length - 1] === 'dailypost') self.go(self.path, true, true); }); }
    let h = ''; let g = '';
    if (!items.length) h = "<div style='padding:20px;color:#777;width:100%;text-align:center'>" + (f === 'recycle' ? 'The Recycle Bin is empty.' : 'This folder is empty.') + '</div>';
    items.forEach((it, i) => {
      if (it.g && it.g !== g) { g = it.g; h += "<div class='grp'>" + esc(g) + '</div>'; }
      h += "<button class='ico' role='listitem' data-i='" + i + "' title='" + esc(it.n) + "'><span class='e' aria-hidden='true'>" + esc(it.e) + "</span><span class='c'>" + esc(it.n.length > 42 ? it.n.slice(0, 40) + '…' : it.n) + '</span></button>';
    });
    this.el.ct.innerHTML = h;
    this.el.ct.querySelectorAll('.ico').forEach((b) => {
      const it = items[+b.getAttribute('data-i')];
      b.onclick = () => self.activate(it);
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); self.activate(it); } });
    });
    this.el.st.textContent = items.length + ' object(s)' + (f === 'dailypost' && DP.err ? ' · posts load on the blog itself' : '');
    this.tasks(f, items.length);
  };
  Explorer.prototype.activate = function (it) {
    beep(880, 0.03);
    if (it.f) this.go(this.path.concat(it.f));
    else if (it.post != null) DP.open(it.post);
    else if (it.a) W.openApp(it.a);
  };
  Explorer.prototype.tasks = function (f, n) {
    const self = this; const t = this.el.tp;
    const L = (ic, txt, fn) => ({ ic, txt, fn });
    const sys = [L('📰', 'Read today’s Daily Post', () => W.openApp('dailypost')), L('🔍', 'Search for programs', () => W.nxSearch()), L('ℹ', 'View system information', () => W.nxAbout())];
    if (appsObj().cpanel) sys.push(L('⚙', 'Change a setting', () => W.openApp('cpanel')));
    const other = [['desktop', '🖥', 'Desktop'], ['mycomputer', '💻', 'My Computer'], ['documents', '📁', 'My Documents'], ['dailypost', '📰', 'Daily Post'], ['control', '⚙', 'Control Panel']].filter((x) => x[0] !== f).map((x) => L(x[1], x[2], () => self.go(x[0] === 'desktop' ? ['desktop'] : ['desktop', x[0]])));
    const mk = (arr) => arr.map((x, i) => "<button data-k='" + i + "'><span aria-hidden='true'>" + x.ic + '</span>' + esc(x.txt) + '</button>').join('');
    const shut = LS.get('nx_exp_pn', {});
    t.innerHTML = panelHTML(shut.s ? 'shut' : '', 'System Tasks', mk(sys), true) + panelHTML(shut.o ? 'shut' : '', 'Other Places', mk(other)) + panelHTML(shut.d ? 'shut' : '', 'Details', "<div class='dt'><b>" + esc(FOLDER_NAMES[f] || f) + '</b><br>' + (f === 'desktop' ? 'System Folder' : 'File Folder') + '<br>' + n + ' item(s)' + (f === 'dailypost' && DP.posts[0] ? '<br>Newest: ' + esc(fmtDate(DP.posts[0].date)) : '') + '</div>');
    const pns = t.querySelectorAll('.pn'); const keys = ['s', 'o', 'd'];
    pns.forEach((p, i) => { const hb = p.querySelector(':scope > button'); hb.setAttribute('aria-expanded', String(!p.classList.contains('shut'))); hb.onclick = () => { const s = p.classList.toggle('shut'); hb.setAttribute('aria-expanded', String(!s)); const o = LS.get('nx_exp_pn', {}); o[keys[i]] = s; LS.set('nx_exp_pn', o); }; });
    pns[0].querySelectorAll('.pb button').forEach((b) => { b.onclick = sys[+b.getAttribute('data-k')].fn; });
    pns[1].querySelectorAll('.pb button').forEach((b) => { b.onclick = other[+b.getAttribute('data-k')].fn; });
  };
  Explorer.prototype.goBack = function () {
    if (this.opts.useHistory) { if (this.path.length > 1 || this.back.length) { try { history.back(); return; } catch (e) {} } return; }
    if (!this.back.length) return; this.fwd.push(this.path); this.go(this.back.pop(), true);
  };
  Explorer.prototype.goFwd = function () {
    if (this.opts.useHistory) { try { history.forward(); } catch (e) {} return; }
    if (!this.fwd.length) return; this.back.push(this.path); this.go(this.fwd.pop(), true);
  };
  Explorer.prototype.goUp = function () { if (this.path.length > 1) this.go(this.path.slice(0, -1)); };
  Explorer.prototype.address = function (v) {
    v = String(v || '').trim(); if (!v) return;
    const parts = v.split(/[\\/]+/).filter(Boolean); const last = parts[parts.length - 1].toLowerCase();
    const fk = Object.keys(FOLDER_NAMES).filter((k) => FOLDER_NAMES[k].toLowerCase() === last || k === last)[0];
    if (fk) { this.go(fk === 'desktop' ? ['desktop'] : ['desktop', fk]); return; }
    const hits = searchApps(v);
    if (hits.length === 1) W.openApp(hits[0]); else W.nxSearch(v);
  };
  W.NxExplorer = Explorer;

  /* ---------------- search ---------------- */
  const searchApps = (q) => {
    q = String(q || '').toLowerCase().trim(); if (!q) return appKeys();
    const sc = appKeys().map((k) => { const a = appsObj()[k]; const s = (k + ' ' + (a.t || '') + ' ' + (a.l || '') + ' ' + CATS[catOf(k)].n).toLowerCase(); const i = s.indexOf(q); return [k, i < 0 ? (q.split(/\s+/).every((w) => s.indexOf(w) >= 0) ? 50 : -1) : (titleOf(k).toLowerCase().indexOf(q) === 0 ? 0 : 10 + i)]; });
    return sc.filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  };
  W.nxSearchApps = searchApps;
  W.nxSearch = function (initial) {
    if (D.querySelector('.nx-ov.nx-srch')) return;
    const d = dialog('Search Companion', "<label for='nx-sq'>What do you want to open?</label><input id='nx-sq' style='width:100%;margin-top:4px;padding:4px;border:1px solid #7f9db9;font:12px Tahoma,sans-serif' autocomplete='off' placeholder='Type a program name, e.g. paint, games, weather'><div class='nx-res' id='nx-sres' role='listbox'></div>", [{ t: 'Close' }]);
    d.ov.classList.add('nx-srch');
    const inp = d.ov.querySelector('#nx-sq'), res = d.ov.querySelector('#nx-sres'); let sel = 0, hits = [];
    const draw = () => {
      hits = searchApps(inp.value).slice(0, 40); sel = Math.min(sel, Math.max(0, hits.length - 1));
      res.innerHTML = hits.length ? hits.map((k, i) => "<button role='option' data-k='" + esc(k) + "' class='" + (i === sel ? 'sel' : '') + "'><span style='font-size:18px'>" + esc(iconOf(k)) + '</span><span><b>' + esc(titleOf(k)) + "</b><br><span style='opacity:.7'>" + esc(CATS[catOf(k)].n) + '</span></span></button>').join('') : "<div style='padding:8px;color:#777'>No programs match. Try another word.</div>";
      res.querySelectorAll('button').forEach((b) => { b.onclick = () => { d.close(); W.openApp(b.getAttribute('data-k')); }; });
    };
    inp.addEventListener('input', () => { sel = 0; draw(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(hits.length - 1, sel + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
      else if (e.key === 'Enter' && hits[sel]) { e.preventDefault(); const k = hits[sel]; d.close(); W.openApp(k); }
    });
    inp.value = initial || ''; draw(); inp.focus();
  };

  /* ---------------- about / help ---------------- */
  W.nxAbout = function (k) {
    k = k || E.cur; const a = k ? appsObj()[k] : null;
    const help = a && a.help ? '<p>' + esc(a.help) + '</p>' : '';
    const body = a
      ? "<div style='display:flex;gap:10px'><div style='font-size:34px'>" + esc(iconOf(k)) + '</div><div><b>' + esc(a.t) + '</b><br>Program: ' + esc(a.l || k) + '<br>Folder: ' + esc(CATS[catOf(k)].n) + '<br>ID: <code>' + esc(k) + '</code>' + help + "<p style='margin-top:6px'><b>Shortcuts</b><br>Esc or Alt+F4: close · Double-click title: maximize · Alt+` (or Alt+Tab where the browser allows): switch programs · Ctrl+K: find a program</p></div></div>"
      : "<div style='display:flex;gap:10px'><div style='font-size:34px'>🖥</div><div><b>Nexus XP Professional · Service Pack 4</b><br>Nexus Logistics Space workstation theme<br>" + appKeys().length + " programs installed<br><p style='margin-top:6px'>Ctrl+K finds a program. On a phone, the Explorer is your home screen and the Back button goes up a folder or closes a program.</p></div></div>";
    dialog(a ? 'About ' + (a.l || k) : 'About Nexus XP', body, [{ t: 'OK' }]);
  };

  /* ---------------- error boundary ---------------- */
  const crashView = (k, err) => {
    const a = appsObj()[k] || {}; const wc = byId('wc'); if (!wc) return;
    const msg = String((err && err.message) || err || 'Unknown error');
    E.issues.push({ app: k, error: msg, at: new Date().toISOString() });
    wc.innerHTML = "<div class='nx-crash' role='alert'><div class='ic'>⚠</div><div><b>" + esc(a.l || a.t || k) + " has encountered a problem and needs to close.</b><p style='margin:6px 0'>The rest of the desktop is fine. You can reopen the program, or pick another one.</p><details><summary>What data does this error report contain?</summary><pre style='white-space:pre-wrap;font-size:10px;background:#f4f4f4;padding:4px;border:1px solid #ccc'>" + esc(msg) + "</pre></details><div style='display:flex;gap:6px;margin-top:8px'><button class='nx-btn' id='nx-crash-re'>Reopen</button><button class='nx-btn' id='nx-crash-cl'>Close</button></div></div></div>";
    const re = byId('nx-crash-re'), cx = byId('nx-crash-cl');
    if (re) re.onclick = () => W.openApp(k); if (cx) cx.onclick = () => W.cls();
    const xw = byId('xw'); if (xw) xw.style.display = 'block';
    W.nxBalloon('Program problem', (a.l || k) + ' stopped. The desktop is still running.', 5000, 'err');
  };
  let lastAsync = 0;
  const onAsyncErr = (ev) => {
    const now = Date.now(); if (now - lastAsync < 4000) return; lastAsync = now;
    const r = ev && (ev.reason || ev.error); const m = String((r && r.message) || (ev && ev.message) || r || '');
    if (!m || /ResizeObserver|Script error|AbortError|aborted/i.test(m)) return;
    E.issues.push({ app: E.cur || '(desktop)', error: m, at: new Date().toISOString(), async: true });
    if (E.cur) W.nxBalloon('Program problem', titleOf(E.cur) + ': ' + m.slice(0, 120), 5000, 'err');
  };

  /* ---------------- window manager ---------------- */
  const isMobile = () => D.body.classList.contains('nx-mobile');
  const geo = () => LS.get('nx_wgeo', {});
  const applyGeo = (k) => {
    const xw = byId('xw'); const wc = byId('wc'); if (!xw || !wc) return;
    xw.classList.remove('nx-max');
    xw.style.left = xw.style.top = xw.style.width = xw.style.height = ''; wc.style.height = ''; wc.style.maxHeight = '';
    if (isMobile()) return;
    const g = geo()[k]; if (!g) return;
    if (g.max) { xw.classList.add('nx-max'); return; }
    const vw = W.innerWidth, vh = W.innerHeight;
    if (g.w) xw.style.width = Math.min(g.w, vw - 10) + 'px';
    if (g.x != null) xw.style.left = Math.max(0, Math.min(g.x, vw - 120)) + 'px';
    if (g.y != null) xw.style.top = Math.max(0, Math.min(g.y, vh - 80)) + 'px';
    if (g.h) { const h = Math.min(g.h, vh - 40); xw.style.height = h + 'px'; wc.style.maxHeight = wc.style.height = Math.max(80, h - 34) + 'px'; }
    xw.style.maxWidth = g.w ? 'none' : '';
  };
  const saveGeo = (patch) => { if (!E.cur || isMobile()) return; const g = geo(); g[E.cur] = Object.assign({}, g[E.cur] || {}, patch); LS.set('nx_wgeo', g); };
  W.nxMax = function () {
    const xw = byId('xw'); if (!xw || isMobile()) return;
    const on = xw.classList.toggle('nx-max'); saveGeo({ max: on });
    const b = byId('nx-maxb'); if (b) { b.textContent = on ? '❐' : '□'; b.setAttribute('aria-label', on ? 'Restore' : 'Maximize'); }
  };
  W.nxMin = function () {
    const xw = byId('xw'); if (!xw || !E.cur) { W.cls(); return; }
    xw.style.display = 'none'; E.minimized = true; drawTasks(); say('Minimized ' + titleOf(E.cur));
  };
  W.nxRestore = function () { const xw = byId('xw'); if (!xw || !E.cur) return; xw.style.display = 'block'; E.minimized = false; drawTasks(); const c = byId('w-cls'); if (c) c.focus(); };
  const setupWindow = () => {
    const xw = byId('xw'); if (!xw || xw.getAttribute('data-nx-wm')) return; xw.setAttribute('data-nx-wm', '1');
    const bar = xw.querySelector('.xb'); const btns = bar && bar.querySelector('div');
    if (btns) {
      const minB = btns.querySelector('button:not(#w-cls)');
      if (minB) { minB.setAttribute('onclick', 'nxMin()'); minB.className = 'nx-tb'; minB.textContent = '_'; minB.setAttribute('aria-label', 'Minimize'); }
      const mx = D.createElement('button'); mx.id = 'nx-maxb'; mx.className = 'nx-tb'; mx.textContent = '□'; mx.setAttribute('aria-label', 'Maximize'); mx.setAttribute('onclick', 'nxMax()');
      const hp = D.createElement('button'); hp.id = 'nx-helpb'; hp.className = 'nx-tb'; hp.textContent = '?'; hp.setAttribute('aria-label', 'Help and About this program'); hp.setAttribute('onclick', 'nxAbout()');
      const cls = byId('w-cls'); btns.insertBefore(hp, btns.firstChild); if (cls) btns.insertBefore(mx, cls); else btns.appendChild(mx);
      if (cls) { cls.textContent = '✕'; cls.classList.add('nx-x'); }
      btns.style.gap = '2px';
    }
    xw.classList.add('nx-active-w');
    if (bar) {
      bar.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; W.nxMax(); });
      let drag = null;
      bar.addEventListener('pointerdown', (e) => {
        if (isMobile() || e.button !== 0 || e.target.closest('button') || xw.classList.contains('nx-max')) return;
        const r = xw.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
        xw.classList.add('nx-dragging'); try { bar.setPointerCapture(e.pointerId); } catch (er) {}
      });
      bar.addEventListener('pointermove', (e) => { if (!drag) return; xw.style.left = Math.max(-200, Math.min(W.innerWidth - 80, e.clientX - drag.dx)) + 'px'; xw.style.top = Math.max(0, Math.min(W.innerHeight - 60, e.clientY - drag.dy)) + 'px'; });
      const end = () => { if (!drag) return; drag = null; xw.classList.remove('nx-dragging'); saveGeo({ x: parseInt(xw.style.left, 10), y: parseInt(xw.style.top, 10) }); };
      bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
      bar.style.touchAction = 'none'; bar.style.cursor = 'default';
    }
    const grip = D.createElement('div'); grip.id = 'nx-grip'; grip.setAttribute('aria-hidden', 'true'); xw.appendChild(grip);
    let rs = null;
    grip.addEventListener('pointerdown', (e) => { if (isMobile()) return; const r = xw.getBoundingClientRect(); rs = { x: e.clientX, y: e.clientY, w: r.width, h: r.height }; try { grip.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); });
    grip.addEventListener('pointermove', (e) => {
      if (!rs) return; const w = Math.max(260, rs.w + e.clientX - rs.x), h = Math.max(160, rs.h + e.clientY - rs.y);
      xw.style.width = w + 'px'; xw.style.maxWidth = 'none'; xw.style.height = h + 'px';
      const wc = byId('wc'); if (wc) wc.style.maxHeight = wc.style.height = Math.max(80, h - 34) + 'px';
    });
    const rend = () => { if (!rs) return; rs = null; const r = xw.getBoundingClientRect(); saveGeo({ w: Math.round(r.width), h: Math.round(r.height) }); };
    grip.addEventListener('pointerup', rend); grip.addEventListener('pointercancel', rend);
    if (getComputedStyle(xw).position === 'static') xw.style.position = 'fixed';
  };

  /* ---------------- taskbar ---------------- */
  const drawTasks = () => {
    const host = byId('nx-tasks'); if (!host) return;
    let h = '';
    if (isMobile()) h += "<button class='nx-task" + (!E.cur || E.minimized ? ' on' : '') + "' data-t='__exp' aria-label='Explorer'><span aria-hidden='true'>📁</span><span class='t'>" + esc(E.exp ? (FOLDER_NAMES[E.exp.path[E.exp.path.length - 1]] || 'Explorer') : 'Explorer') + '</span></button>';
    if (E.cur) h += "<button class='nx-task" + (!E.minimized ? ' on' : '') + "' data-t='" + esc(E.cur) + "' aria-pressed='" + (!E.minimized) + "'><span aria-hidden='true'>" + esc(iconOf(E.cur)) + "</span><span class='t'>" + esc(titleOf(E.cur)) + '</span></button>';
    if (!isMobile()) E.mru.filter((k) => k !== E.cur).slice(0, 3).forEach((k) => { h += "<button class='nx-task' data-t='" + esc(k) + "' title='Reopen " + esc(titleOf(k)) + "' style='opacity:.85'><span aria-hidden='true'>" + esc(iconOf(k)) + "</span><span class='t'>" + esc(titleOf(k)) + '</span></button>'; });
    host.innerHTML = h;
    host.querySelectorAll('.nx-task').forEach((b) => {
      b.onclick = () => {
        const t = b.getAttribute('data-t');
        if (t === '__exp') { if (E.cur && !E.minimized) W.nxMin(); return; }
        if (t === E.cur) { if (E.minimized) W.nxRestore(); else W.nxMin(); } else W.openApp(t);
      };
    });
  };
  const setupTaskbar = () => {
    const ft = D.querySelector('footer.xt'); if (!ft || byId('nx-tasks')) return;
    const left = ft.children[0], tray = ft.children[1];
    if (left) {
      left.querySelectorAll('button').forEach((b) => { if (!b.classList.contains('xs') && b.id !== 'sw') { b.classList.add('nx-ql'); if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', (b.textContent || '').trim()); b.title = (b.textContent || '').trim(); } });
      const t = D.createElement('div'); t.id = 'nx-tasks'; t.setAttribute('role', 'toolbar'); t.setAttribute('aria-label', 'Open programs'); left.appendChild(t);
      const st = left.querySelector('.xs'); if (st) { st.setAttribute('aria-haspopup', 'menu'); st.innerHTML = "<span class='not-italic' aria-hidden='true' style='font-size:16px'>🟢</span> start"; }
      left.style.flex = '1'; left.style.minWidth = '0';
    }
    if (tray) {
      [].slice.call(tray.children).forEach((c) => { if (c.id !== 'ck') c.style.display = 'none'; });
      const ti = D.createElement('span'); ti.id = 'nx-tray';
      ti.innerHTML = "<button id='nx-tr-net' aria-label='Network status'>🖧</button><button id='nx-tr-vol' aria-label='Volume'>🔊</button><button id='nx-tr-dp' aria-label='Daily Post'>📰</button>";
      tray.insertBefore(ti, byId('ck') || null);
      ti.querySelector('#nx-tr-net').onclick = () => W.nxBalloon(navigator.onLine === false ? 'Network cable unplugged' : 'Local Area Connection', navigator.onLine === false ? 'You are offline. Apps that need the internet will wait.' : 'Connected to the internet.');
      ti.querySelector('#nx-tr-vol').onclick = (e) => { E.mute = !E.mute; e.currentTarget.textContent = E.mute ? '🔇' : '🔊'; try { if (W.speechSynthesis && E.mute) W.speechSynthesis.cancel(); } catch (er) {} W.nxToast(E.mute ? 'Speech muted' : 'Speech on'); };
      ti.querySelector('#nx-tr-dp').onclick = () => W.openApp('dailypost');
      const ck = byId('ck'); if (ck) { ck.setAttribute('role', 'button'); ck.setAttribute('tabindex', '0'); ck.setAttribute('aria-label', 'Clock, show date'); const sh = () => W.nxBalloon(new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }), 'Nexus XP time: ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })); ck.onclick = sh; ck.onkeydown = (e) => { if (e.key === 'Enter') sh(); }; }
    }
    drawTasks();
  };

  /* ---------------- start menu ---------------- */
  const setupStart = () => {
    const xm = byId('xm'); if (!xm || xm.getAttribute('data-nx')) return; xm.setAttribute('data-nx', '1');
    const cols = xm.children[1]; const left = cols && cols.children[0]; const pinned = left && left.children[0]; const right = cols && cols.children[1];
    if (pinned && !pinned.querySelector('[data-nx-dp]')) {
      const it = D.createElement('div'); it.className = 'menu-item font-bold text-blue-900'; it.setAttribute('data-nx-dp', '1'); it.setAttribute('role', 'menuitem'); it.setAttribute('tabindex', '0');
      it.setAttribute('onclick', "openApp('dailypost'); nxCloseStart()");
      it.innerHTML = "<span class='text-base'>📰</span> <div><div>Daily Post</div><div class='text-[9px] text-slate-500 font-normal'>Today on Nexus Logistics</div></div>";
      const sep = pinned.querySelector('.border-t'); pinned.insertBefore(it, sep || pinned.children[2] || null);
      const ex = D.createElement('div'); ex.className = 'menu-item font-bold text-blue-900'; ex.setAttribute('role', 'menuitem'); ex.setAttribute('tabindex', '0'); ex.setAttribute('onclick', "openApp('explorer'); nxCloseStart()");
      ex.innerHTML = "<span class='text-base'>💻</span> <div><div>Explorer</div><div class='text-[9px] text-slate-500 font-normal'>Browse all programs</div></div>";
      pinned.insertBefore(ex, it.nextSibling);
    }
    if (left && !byId('nx-sm-search')) {
      const s = D.createElement('input'); s.id = 'nx-sm-search'; s.placeholder = 'Search programs…'; s.setAttribute('aria-label', 'Search programs');
      s.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const v = s.value; s.value = ''; W.nxCloseStart(); W.nxSearch(v); } });
      left.appendChild(s);
    }
    if (right) right.querySelectorAll('.menu-item').forEach((m) => {
      const t = (m.textContent || '').trim(); const map = [[/My Documents/, "nxOpenFolder('documents')"], [/My Recent Documents/, "nxOpenFolder('dailypost')"], [/My Computer/, "nxOpenFolder('mycomputer')"], [/^\W*Search/, 'nxSearch()']];
      map.forEach(([r, f]) => { if (r.test(t)) m.setAttribute('onclick', f + '; nxCloseStart()'); });
    });
    xm.querySelectorAll('.menu-item').forEach((m) => { if (!m.getAttribute('role')) m.setAttribute('role', 'menuitem'); if (!m.getAttribute('tabindex')) m.setAttribute('tabindex', '0'); });
    xm.addEventListener('keydown', (e) => {
      const it = e.target.closest && e.target.closest('.menu-item'); if (!it) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); it.click(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const all = [].slice.call(xm.querySelectorAll('.menu-item')).filter((x) => x.offsetParent !== null || !x.closest('#all-progs-menu')); const i = all.indexOf(it); const n = all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]; if (n) n.focus(); }
    });
  };
  W.nxCloseStart = function () { const m = byId('xm'); if (m) m.style.display = 'none'; };
  W.nxOpenFolder = function (f) {
    if (isMobile() && E.exp) { try { W.cls(); } catch (e) {} E.exp.go(f === 'desktop' ? ['desktop'] : ['desktop', f]); return; }
    E.pendingFolder = f; W.openApp('explorer');
  };

  /* ---------------- desktop icons (wide screens) ---------------- */
  const setupDesk = () => {
    if (byId('nx-desk')) return;
    const d = D.createElement('nav'); d.id = 'nx-desk'; d.setAttribute('aria-label', 'Desktop icons');
    const items = [['💻', 'My Computer', "nxOpenFolder('mycomputer')"], ['📁', 'My Documents', "nxOpenFolder('documents')"], ['📰', 'Daily Post', "openApp('dailypost')"], ['🧭', 'Internet Explorer', "openApp('ie')"], ['🗑', 'Recycle Bin', "nxOpenFolder('recycle')"]];
    d.innerHTML = items.map((x) => "<button class='nx-dicon' ondblclick=\"" + x[2] + "\" onkeydown=\"if(event.key==='Enter'){" + x[2] + "}\" aria-label='" + x[1] + "'><span class='e' aria-hidden='true'>" + x[0] + "</span><span>" + x[1] + '</span></button>').join('');
    d.querySelectorAll('.nx-dicon').forEach((b) => { b.addEventListener('click', (e) => { if (e.pointerType === 'touch') b.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); }); });
    D.body.appendChild(d);
  };

  /* ---------------- Luna toggle ---------------- */
  const otherEra = () => { const b = D.body; const de = b.getAttribute('data-era') || D.documentElement.getAttribute('data-era'); if (de && de !== 'xp') return true; return /\b(era-(vista|7|win7|8|81|seven|eight)|win11-mode)\b/.test(b.className); };
  W.NX_LUNA = {
    on() { LS.set('nx_luna', 1); D.body.classList.add('nx-luna'); },
    off() { LS.set('nx_luna', 0); D.body.classList.remove('nx-luna'); },
    toggle() { if (D.body.classList.contains('nx-luna')) this.off(); else this.on(); },
    sync() { const want = LS.get('nx_luna', 1) && !otherEra(); D.body.classList.toggle('nx-luna', !!want); }
  };
  W.nxReduceMotion = function (on) { const v = on == null ? !D.body.classList.contains('nx-rm') : !!on; D.body.classList.toggle('nx-rm', v); LS.set('nx_rm', v ? 1 : 0); W.nxToast('Reduce motion ' + (v ? 'on' : 'off')); };

  /* ---------------- mobile shell ---------------- */
  const wantMobile = () => {
    const o = LS.get('nx_mobile', null); if (o === 'desktop') return false; if (o === 'explorer') return true;
    if (D.body.classList.contains('desktop-forced')) return false;
    let touch = false; try { touch = W.matchMedia('(hover: none) and (pointer: coarse)').matches; } catch (e) {}
    return W.innerWidth <= 700 || touch;
  };
  const buildMobileShell = () => {
    let sh = byId('nx-exp');
    if (!sh) {
      sh = D.createElement('section'); sh.id = 'nx-exp'; sh.className = 'xw'; sh.setAttribute('aria-label', 'Explorer');
      sh.innerHTML = "<div class='nx-xb'><span id='nx-exp-t' style='display:flex;gap:6px;align-items:center'><span aria-hidden='true'>📁</span><span>Desktop</span></span><span style='display:flex;gap:2px'><button class='nx-tb' aria-label='Search' onclick='nxSearch()' style='width:36px;height:36px'>🔍</button><button class='nx-tb nx-x' aria-label='Go to Desktop' onclick=\"nxOpenFolder('desktop')\" style='width:36px;height:36px'>✕</button></span></div><div id='nx-exp-body' style='flex:1;display:flex;min-height:0'></div>";
      D.body.appendChild(sh);
      const bodyEl = byId('nx-exp-body');
      E.exp = new Explorer(bodyEl, {
        id: 'nxm', useHistory: true,
        onTitle: (name, f) => { const t = byId('nx-exp-t'); if (t) t.innerHTML = "<span aria-hidden='true'>" + (f === 'desktop' ? '🖥' : f === 'mycomputer' ? '💻' : '📁') + '</span><span>' + esc(name) + '</span>'; try { D.title = name + ' · Nexus XP'; } catch (e) {} drawTasks(); },
        onNav: (path, replace) => { try { const st = { nx: 'folder', path: path }; if (replace) history.replaceState(st, ''); else history.pushState(st, ''); } catch (e) {} }
      });
      E.exp.el.exp.style.flex = '1';
      try { history.replaceState({ nx: 'folder', path: ['desktop'] }, ''); } catch (e) {}
    }
    return sh;
  };
  W.nxSetMobile = function (on) {
    LS.set('nx_mobile', on ? 'explorer' : 'desktop');
    applyMode();
  };
  const applyMode = () => {
    const m = wantMobile(); D.body.classList.toggle('nx-mobile', m);
    D.body.classList.toggle('nx-wide', W.innerWidth >= 1320);
    if (m) { buildMobileShell(); try { const vp = byId('vp'); if (vp && !D.body.classList.contains('desktop-forced')) vp.setAttribute('content', 'width=device-width,initial-scale=1,viewport-fit=cover'); } catch (e) {} }
    drawTasks();
  };
  W.addEventListener('popstate', (e) => {
    if (!isMobile()) return;
    const st = e.state || { nx: 'folder', path: ['desktop'] };
    if (E.expectPop) { E.expectPop = false; if (st.nx === 'folder' && E.exp) E.exp.go(st.path || ['desktop'], true, true); return; }
    const xw = byId('xw');
    if (E.cur && xw && (xw.style.display !== 'none' || E.minimized) && st.nx !== 'app') { E.fromPop = true; try { W.cls(); } catch (er) {} E.fromPop = false; }
    if (st.nx === 'folder' && E.exp) { E.exp.go(st.path || ['desktop'], true, true); }
    else if (st.nx === 'app' && st.k && st.k !== E.cur) { E.fromPop = true; try { W.openApp(st.k); } catch (er) {} E.fromPop = false; }
  });

  /* ---------------- a11y + lazy media in windows ---------------- */
  const humanize = (s) => String(s || '').replace(/^(init|on)/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim();
  const a11yPass = (root) => {
    if (!root || !root.querySelectorAll) return;
    try {
      root.querySelectorAll('button:not([aria-label])').forEach((b) => {
        const txt = (b.textContent || '').replace(/[^\w]/g, '');
        if (txt.length >= 2) return;
        const lab = b.getAttribute('title') || humanize(((b.getAttribute('onclick') || '').match(/([A-Za-z_$][\w$]*)\s*\(/) || [])[1]) || (b.textContent || '').trim();
        if (lab) b.setAttribute('aria-label', lab);
      });
      root.querySelectorAll('img:not([alt])').forEach((i) => i.setAttribute('alt', ''));
      root.querySelectorAll('img:not([loading])').forEach((i) => i.setAttribute('loading', 'lazy'));
      root.querySelectorAll('iframe').forEach((f) => { if (!f.getAttribute('loading')) f.setAttribute('loading', 'lazy'); if (!f.getAttribute('title')) f.setAttribute('title', 'Embedded page'); });
      root.querySelectorAll('input:not([aria-label]):not([id]),textarea:not([aria-label]):not([id]),select:not([aria-label]):not([id])').forEach((i) => { const p = i.getAttribute('placeholder'); if (p) i.setAttribute('aria-label', p); });
      root.querySelectorAll('canvas:not([aria-label])').forEach((c) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', (E.cur ? titleOf(E.cur) : 'Program') + ' display'); });
    } catch (e) {}
  };

  /* ---------------- lazy loader ---------------- */
  const LAZY = {};
  W.nxLazy = function (src) {
    if (LAZY[src]) return LAZY[src];
    LAZY[src] = new Promise((res, rej) => { try { const s = D.createElement('script'); s.src = src; s.async = true; s.onload = () => res(true); s.onerror = () => { delete LAZY[src]; rej(new Error('Could not load ' + src)); }; (D.head || D.body).appendChild(s); } catch (e) { rej(e); } });
    return LAZY[src];
  };
  const isStub = (f) => typeof f === 'function' && /note\(n\)/.test(String(f));
  const fixStubs = () => {
    if (isStub(W.initSql) || typeof W.initSql !== 'function') {
      W.initSql = async function () {
        try {
          if (typeof W.initSqlJs !== 'function') await W.nxLazy('https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/sql-wasm.js');
          if (!W.NX_SQL) W.NX_SQL = await W.initSqlJs({ locateFile: (f) => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/' + f });
          if (!W.NX_DB) W.NX_DB = new W.NX_SQL.Database();
          return W.NX_DB;
        } catch (e) { W.nxToast('SQL engine could not load (offline?)', 'err'); return null; }
      };
    }
    // Any other leftover stub: keep it non-fatal but say something useful.
    Object.keys(W).forEach((k) => { try { if (k !== 'initSql' && isStub(W[k])) { E.issues.push({ app: '(global)', error: 'stub ' + k }); const nm = k; W[k] = function () { W.nxToast(humanize(nm) + ' is not available in this program yet.'); }; } } catch (e) {} });
  };

  /* ---------------- APPS: dailypost + explorer ---------------- */
  const addApps = () => {
    if (!hasApps()) return;
    APPS.dailypost = {
      l: 'Daily Post', t: 'Daily Post · Nexus Logistics',
      help: 'Shows the newest post from this blog, with older posts in the Archive list. New posts appear here as soon as they are published to the blog.',
      h: "<div class='nx-dp'><nav class='ls' id='nx-dp-ls' aria-label='Posts'></nav><article class='rd' id='nx-dp-rd' aria-live='polite'></article></div><div style='display:flex;gap:6px;margin-top:6px'><button class='nx-btn' onclick='nxDailyPost.refresh()'>⟳ Refresh</button><button class='nx-btn' onclick=\"nxOpenFolder('dailypost')\">🗄 Archive folder</button></div>",
      mount() { DP.render(); if (!DP.posts.length) { DP.load().then(() => { if (E.cur === 'dailypost') { const keep = DP.sel; DP.sel = Math.min(keep, Math.max(0, DP.posts.length - 1)); DP.render(); } }); } }
    };
    DP.refresh = async function () { try { sessionStorage.removeItem('nx_dp'); } catch (e) {} DP.posts = []; DP.sel = 0; DP.render(); await DP.load(); DP.render(); };
    APPS.explorer = {
      l: 'Explorer', t: 'My Computer',
      help: 'Browse every program by folder. Double-click or press Enter on an icon to open it; Backspace goes back.',
      h: "<div id='nx-dexp' style='height:420px;display:flex'></div>",
      mount() {
        const host = byId('nx-dexp'); if (!host) return;
        const f = E.pendingFolder; E.pendingFolder = null;
        const ex = new Explorer(host, { id: 'nxd', path: f ? (f === 'desktop' ? ['desktop'] : ['desktop', f]) : ['desktop', 'mycomputer'], onTitle: (name) => { const t = byId('wt'); if (t) t.innerText = name; } });
        ex.el.exp.style.flex = '1';
        const wc = byId('wc'); if (wc && wc.style.height) host.style.height = (parseInt(wc.style.height, 10) - 24) + 'px';
      }
    };
  };

  /* ---------------- wrap openApp / cls ---------------- */
  const wrap = () => {
    const origOpen = W.openApp, origCls = W.cls;
    if (typeof origOpen !== 'function' || origOpen.__nx) return;
    const open = function (id) {
      const A = appsObj();
      if (!A[id]) { W.nxToast('That program is not installed: ' + id, 'err'); return; }
      try { brandApps(); } catch (e) {}
      E.cur = id; E.minimized = false;
      E.mru = [id].concat(E.mru.filter((k) => k !== id)).slice(0, 8); LS.set('nx_mru', E.mru);
      try { origOpen(id); } catch (err) { console.warn('openApp(' + id + ') failed', err); crashView(id, err); }
      try { applyGeo(id); const b = byId('nx-maxb'); const xw = byId('xw'); if (b && xw) b.textContent = xw.classList.contains('nx-max') ? '❐' : '□'; } catch (e) {}
      const wc = byId('wc');
      try { brandTree(byId('wt')); brandTree(wc); a11yPass(wc); } catch (e) {}
      try { if (wc) wc.setAttribute('aria-label', titleOf(id)); } catch (e) {}
      if (isMobile() && !E.fromPop) { try { if (history.state && history.state.nx === 'app') history.replaceState({ nx: 'app', k: id, path: E.exp ? E.exp.path : ['desktop'] }, ''); else history.pushState({ nx: 'app', k: id, path: E.exp ? E.exp.path : ['desktop'] }, ''); } catch (e) {} }
      try { W.nxCloseStart(); } catch (e) {}
      drawTasks();
    };
    open.__nx = true;
    W.openApp = open;
    try { openApp = open; } catch (e) {}
    const close = function () {
      const was = E.cur; E.cur = null; E.minimized = false;
      try { origCls(); } catch (err) { console.warn('cls failed', err); const xw = byId('xw'); if (xw) xw.style.display = 'none'; }
      drawTasks();
      if (isMobile() && was && !E.fromPop) { try { if (history.state && history.state.nx === 'app') { E.expectPop = true; history.back(); } } catch (e) {} }
      try { if (isMobile() && E.exp) { const f = E.exp.el.ct.querySelector('.ico'); if (f) f.focus({ preventScroll: true }); } } catch (e) {}
    };
    if (typeof origCls === 'function') { W.cls = close; try { cls = close; } catch (e) {} }
  };

  /* ---------------- keyboard ---------------- */
  let at = null;
  const altTabShow = (step) => {
    const list = E.mru.filter((k) => appsObj()[k]); if (!list.length) return;
    let box = byId('nx-alttab'); if (!box) { box = D.createElement('div'); box.id = 'nx-alttab'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Switch program'); D.body.appendChild(box); }
    if (!at) at = { i: list.length > 1 ? 1 : 0, list }; else at.i = (at.i + step + at.list.length) % at.list.length;
    box.innerHTML = "<div class='row'>" + at.list.map((k, i) => "<div class='it" + (i === at.i ? ' sel' : '') + "' role='option' aria-selected='" + (i === at.i) + "'>" + esc(iconOf(k)) + '</div>').join('') + "</div><div class='cap'>" + esc(titleOf(at.list[at.i])) + '</div>';
    box.style.display = 'block'; say(titleOf(at.list[at.i]));
  };
  const altTabCommit = () => { const box = byId('nx-alttab'); if (box) box.style.display = 'none'; if (!at) return; const k = at.list[at.i]; at = null; if (k === E.cur && E.minimized) W.nxRestore(); else if (k !== E.cur) W.openApp(k); };
  const keys = () => {
    D.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'F4')) { e.preventDefault(); if (E.cur) W.cls(); return; }
      if (e.altKey && (e.key === 'Tab' || e.key === '`')) { e.preventDefault(); altTabShow(e.shiftKey ? -1 : 1); return; }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); W.nxSearch(); return; }
      if (e.key === 'F1' && E.cur) { e.preventDefault(); W.nxAbout(); }
    }, true);
    D.addEventListener('keyup', (e) => { if (e.key === 'Alt' && at) altTabCommit(); }, true);
    W.addEventListener('blur', () => { if (at) { const b = byId('nx-alttab'); if (b) b.style.display = 'none'; at = null; } });
  };

  /* ---------------- offline banner ---------------- */
  const setupOffline = () => {
    if (!byId('nx-offline')) { const b = D.createElement('div'); b.id = 'nx-offline'; b.setAttribute('role', 'status'); b.textContent = '⚠ You are offline. Programs that need the internet will show saved or sample data until the connection returns.'; D.body.appendChild(b); }
    const upd = (announce) => { const off = navigator.onLine === false; D.body.classList.toggle('nx-off', off); const n = byId('nx-tr-net'); if (n) n.textContent = off ? '⛔' : '🖧'; if (announce) W.nxBalloon(off ? 'Network cable unplugged' : 'Local Area Connection', off ? 'You are offline.' : 'Connected again. Programs can reach the internet.', 5000, off ? 'err' : ''); };
    W.addEventListener('online', () => upd(true)); W.addEventListener('offline', () => upd(true)); upd(false);
  };

  /* ---------------- observe window content for branding/a11y ---------------- */
  const observe = () => {
    const wc = byId('wc'); if (!wc || typeof MutationObserver === 'undefined') return;
    let t = null;
    new MutationObserver(() => { if (t) return; t = setTimeout(() => { t = null; brandTree(wc); a11yPass(wc); }, 400); }).observe(wc, { childList: true, subtree: true });
    new MutationObserver(() => W.NX_LUNA.sync()).observe(D.body, { attributes: true, attributeFilter: ['class', 'data-era'] });
  };

  /* ---------------- boot ---------------- */
  const boot = () => {
    try { injectCSS(); } catch (e) {}
    try { if (!byId('nx-bliss')) { const b = D.createElement('div'); b.id = 'nx-bliss'; b.setAttribute('aria-hidden', 'true'); D.body.insertBefore(b, D.body.firstChild); } } catch (e) {}
    try { W.NX_LUNA.sync(); } catch (e) {}
    try { if (LS.get('nx_rm', 0)) D.body.classList.add('nx-rm'); } catch (e) {}
    try { E.mru = LS.get('nx_mru', []).filter((k) => appsObj()[k]); } catch (e) {}
    [addApps, fixStubs, brandApps, scanIcons, wrap, setupWindow, setupTaskbar, setupStart, setupDesk, setupOffline, keys, observe, applyMode].forEach((f) => { try { f(); } catch (e) { console.warn('enhance step failed', f.name, e); E.issues.push({ app: '(enhance)', error: f.name + ': ' + e }); } });
    try { brandTree(D.querySelector('footer.xt')); brandTree(byId('xm')); brandTree(byId('main-core-container')); brandTree(D.querySelector('header')); } catch (e) {}
    try { a11yPass(D.querySelector('footer.xt')); } catch (e) {}
    let rt = null; W.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { try { applyMode(); } catch (e) {} }, 200); });
    W.addEventListener('unhandledrejection', onAsyncErr); W.addEventListener('error', onAsyncErr);
    try { if (typeof sessionStorage !== 'undefined' && !sessionStorage.getItem('nx_tip')) { sessionStorage.setItem('nx_tip', '1'); setTimeout(() => W.nxBalloon('Welcome to Nexus XP', isMobile() ? 'Tap a folder to browse. Your Back button goes up a folder or closes a program.' : 'Ctrl+K finds any program. Double-click a title bar to maximize.', 7000), 2500); } } catch (e) {}
    try { if (/^https?:$/.test(location.protocol)) setTimeout(() => { DP.load().then(() => { if (E.exp && E.exp.path[E.exp.path.length - 1] === 'dailypost') E.exp.go(E.exp.path, true, true); }); }, 3000); } catch (e) {}
    E.ready = true;
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();

    } catch (e) { console.warn("module enhance failed", e); }

    /* ===== MODULE: nxshell ===== */
    try {
/* =====================================================================
   NXSHELL MODULE v2: Nexus XP SP4 Start menu (Garden look) + Nexus
   Nexus Shell + NX:\ drive explorer
   - Replaces the classic Start menu at runtime. Behaves like the Nexus XP
     SP4 Start menu (pinned + recent programs on the left, places on the
     right, All Programs cascade, Log Off / Turn Off Computer, XP keyboard
     and mouse model). Only the look changes: slate gray-blue beveled outer
     frame, deep-blue translucent inner panels with silver borders and gold
     labels, MD3 elevation/state layers/ripple/easing, gloss + shimmer.
   - Classic menu toggle: localStorage nx_startmenu = 'garden' | 'classic'
     (default garden); Start Menu Style cascade; Set-StartMenu cmdlet.
   - One virtual drive NX:\ with Apps\, Server\, Linux\, Python\.
   - Nexus Shell console + explorer in the window app APPS.nxshell.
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
    'hello.py': "import sys, platform\nprint('Hello from Python inside Nexus Shell!')\nprint('Python', sys.version.split()[0], '|', platform.platform())\n",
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
    const el = D.createElement('div'); el.className = 'nxs-con'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Nexus Shell console');
    el.innerHTML = "<div class='nxs-con-out' aria-live='polite'></div><div class='nxs-con-line'><span class='nxs-con-ps'></span><input class='nxs-con-in' spellcheck='false' autocomplete='off' autocapitalize='off' aria-label='Nexus Shell command line'/></div>";
    CON.el = el; CON.out = el.querySelector('.nxs-con-out'); CON.inp = el.querySelector('.nxs-con-in'); CON.ps = el.querySelector('.nxs-con-ps');
    el.addEventListener('mouseup', () => { try { if (String(W.getSelection ? W.getSelection() : '').length === 0) CON.inp.focus(); } catch (_) {} });
    CON.inp.addEventListener('keydown', conKey);
    pr('Nexus Shell 5.1 · NX:\\ drive (Apps, Server, Linux, Python)', 'hd');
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
        pr('Starting ' + (AP()[k].t || k) + ' …', 'ok'); xp(5, 'Nexus Shell: start ' + k);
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
        pr(''); pr('Nexus Shell commands', 'hd'); pr('');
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
          const ok = await pyRun("import sys\nprint('Python ' + sys.version.split()[0] + ' (Pyodide) on Nexus Shell. Type exit() to return to PS.')", false);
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
    l.push({ t: 'Nexus Shell', d: 'NX:\\ drive explorer and console', i: '⌨', bold: true, big: true, run: () => W.nxsExplore(null) });
    l.push({ sep: true });
    let mru = lsGet('nx_mru', []); if (!Array.isArray(mru)) mru = [];
    const pick = mru.concat(['ubuntu', 'kimba', 'steam', 'notepad', 'calc', 'paint', 'pet']).filter((k, i, arr) => A[k] && PIN.indexOf(k) < 0 && arr.indexOf(k) === i).slice(0, 6);
    pick.forEach(k => l.push(appItem(k, false)));
    l.push({ grow: true, sep: true });
    l.push({ t: 'All Programs', i: '▶', all: true, sub: allPrograms });
    return l;
  };
  const allPrograms = async () => [
    dirItem(['Apps'], 'Apps (' + Object.keys(AP()).length + ')', '🎒'),
    dirItem(['Server'], 'Server · Tomcat/KimbaCat', '🐈'),
    dirItem(['Linux'], 'Linux', '🐧'),
    dirItem(['Python'], 'Python', '🐍'),
    { sep: true },
    { t: 'Nexus Shell', i: '⌨', run: () => W.nxsExplore(null) },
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
    const d = dialog('nxs-run', "<h3>🏃 Run</h3><div class='nxs-pan'><p>Type the name of an app, an NX:\\ folder or file, or a Nexus Shell command, and Nexus will open it for you.</p><label for='nxs-run-in'>Open:</label><input id='nxs-run-in' list='nxs-run-dl' autocomplete='off' spellcheck='false'/><datalist id='nxs-run-dl'>" +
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
    xp(5, 'Opened Nexus Shell');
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
      l: 'NX Shell', t: 'Nexus Shell · NX:\\ Explorer',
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
        it.innerHTML = "<span class='text-base'>☞</span> <div><div>Garden Start menu</div><div class='text-[9px] text-slate-500 font-normal'>Nexus Shell · NX:\\ drive</div></div>";
        it.onclick = () => { W.nxsSetMenu('garden'); const xx = g$('xm'); if (xx) xx.style.display = 'none'; W.nxsOpen(); };
        tgt.insertBefore(it, tgt.firstChild);
      } catch (e) { console.warn('nxshell classic hook', e); }
    }, 0);
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();

    } catch (e) { console.warn("module nxshell failed", e); }

    /* ===== refresh Start menu with module apps ===== */
    try { const NX_ML = document.getElementById('ml') || document.getElementById('all-progs-menu');
      if (NX_ML) Object.entries(APPS).forEach(([k, a]) => { if (NX_ML.innerHTML.indexOf('openApp("' + k + '")') >= 0 || NX_ML.innerHTML.indexOf("openApp('" + k + "')") >= 0) return;
        NX_ML.insertAdjacentHTML('beforeend', "<button class='w-full text-left p-1.5 hover:bg-[#316ac5] hover:text-white rounded text-slate-900 font-bold flex items-center justify-between' onclick='openApp(\"" + k + "\")'><span>" + a.t + "</span><span class='text-[10px] text-slate-500 font-mono font-normal'>[" + a.l + "]</span></button>"); });
    } catch (e) { console.warn('menu refresh', e); }

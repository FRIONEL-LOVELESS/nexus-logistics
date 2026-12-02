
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
      row('dark', 'Night theme', 'Dark colors for the whole browser shell and reader mode.', MZF.theme === 'dark') + '</div>' };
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
    const st = document.createElement('style'); st.id = 'mzf-css'; st.textContent = CSS;
    const root = g('mzf');
    if (root) { root.insertAdjacentElement('afterbegin', st); root.classList.toggle('mzf-dark', MZF.theme === 'dark'); }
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

    /* ===== refresh Start menu with module apps ===== */
    try { const NX_ML = document.getElementById('ml') || document.getElementById('all-progs-menu');
      if (NX_ML) Object.entries(APPS).forEach(([k, a]) => { if (NX_ML.innerHTML.indexOf('openApp("' + k + '")') >= 0 || NX_ML.innerHTML.indexOf("openApp('" + k + "')") >= 0) return;
        NX_ML.insertAdjacentHTML('beforeend', "<button class='w-full text-left p-1.5 hover:bg-[#316ac5] hover:text-white rounded text-slate-900 font-bold flex items-center justify-between' onclick='openApp(\"" + k + "\")'><span>" + a.t + "</span><span class='text-[10px] text-slate-500 font-mono font-normal'>[" + a.l + "]</span></button>"); });
    } catch (e) { console.warn('menu refresh', e); }

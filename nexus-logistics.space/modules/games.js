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

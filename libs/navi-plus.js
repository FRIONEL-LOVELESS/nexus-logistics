/* =====================================================================
   NAVI-PLUS.JS 1.0  ::  upgrade layer for the Nexus PET Navis
   Load AFTER navi.js (and after gundam.js if present). Works standalone
   on any page too: NAVIPLUS.mount(el, tab).

   window.NAVIPLUS = {
     users       Jonathan = Rock Man NT, Joel = Proto Man NT,
                 Patrick = Guts Man NT, Alethea = Zero NT (welcome order)
     navis       Rock Man, Proto Man, Guts Man, Zero.EXE, Roll.EXE (stats,
                 colors, sprite sets, chat personalities)
     welcome()   account picker; each person gets their own nxu_<name>_ saves
     chat        rule-based personalities (+ Gundam.ai when it is loaded)
     cinema      GIF theater using the existing sprite GIFs on jsDelivr
     patrol      Firewall Patrol minigame (keyboard, touch, gamepad)
     mount(el, tab), open(tab), store, setUser(id), user()
   }
   Desktop windows (only when APPS exists): naviplus, zeroexe, rollexe,
   firewall. Augments APPS.pet so the new Navis can battle.
   Plain browser JS. Every network use (sprite GIFs) degrades to emoji.
   ===================================================================== */
(function () {
  if (window.NAVIPLUS && window.NAVIPLUS.__v) return;
  const VERSION = '1.0.0';
  const doc = document;
  const UCFG = window.NAVIPLUS_CONFIG || {};
  const CONFIG = {
    // sprite GIFs live in the repo at nexus-logistics.space/sprites/gif/; pinned to the commit that added them
    gifBase: UCFG.gifBase || 'https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@681839efd2c4d0153b4882bbf26f48efbc0aac2b/nexus-logistics.space/sprites/gif/',
    autoWelcome: UCFG.autoWelcome != null ? !!UCFG.autoWelcome : (typeof APPS !== 'undefined'),
    sound: UCFG.sound !== false
  };

  /* ---------------- helpers ---------------- */
  const g$ = (id) => doc.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&#38;' }[c]));
  const say = (t) => { try { if (window.A11Y && A11Y.say) A11Y.say(t); } catch (_) {} };
  const beep = (f, d, tp, v) => { if (!CONFIG.sound) return; try { if (window.M_ && M_.t) M_.t(f, d || 0.06, tp || 'square', v || 0.025); } catch (_) {} };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
  const rawGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const rawSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) {} };
  const jGet = (k, d) => { const v = rawGet(k); if (v == null) return d; try { return JSON.parse(v); } catch (_) { return d; } };
  const jSet = (k, v) => rawSet(k, JSON.stringify(v));

  /* ---------------- people + navis ---------------- */
  const USERS = [
    { id: 'jonathan', name: 'Jonathan', navi: 'rockman' },
    { id: 'joel', name: 'Joel', navi: 'protoman' },
    { id: 'patrick', name: 'Patrick', navi: 'gutsman' },
    { id: 'alethea', name: 'Alethea', navi: 'zero' }
  ];
  const NAVIS = {
    rockman: { n: 'Rock Man.EXE', nt: 'Rock Man NT', sprite: 'megaman', i: '🔷', col: '#38bdf8', hp: 500, bus: 1, charge: 1.2, cd: 60,
      style: 'a kind, brave and upbeat NetNavi who always believes in his operator', sig: 'Let us do this together!' },
    protoman: { n: 'Proto Man.EXE', nt: 'Proto Man NT', sprite: 'protoman', i: '🛡️', col: '#ef4444', hp: 550, bus: 2, charge: 1.6, cd: 90,
      style: 'a calm, disciplined swordsman of few words with a strict sense of honor', sig: 'Stay sharp.' },
    gutsman: { n: 'Guts Man.EXE', nt: 'Guts Man NT', sprite: 'gutsman', i: '💪', col: '#f59e0b', hp: 700, bus: 2, charge: 2.0, cd: 100,
      style: 'a loud, big-hearted powerhouse who shouts GUTS and loves a challenge', sig: 'GUTS GUTS!' },
    zero: { n: 'Zero.EXE', nt: 'Zero NT', sprite: 'zero', i: '⚡', col: '#e11d48', hp: 520, bus: 2, charge: 1.1, cd: 80,
      style: 'a stoic, mysterious swordsman Navi who answers with quiet resolve; the keyword ONE wakes his full power', sig: 'One cut is enough.' },
    roll: { n: 'Roll.EXE', nt: 'Roll', sprite: 'roll', i: '🎀', col: '#f472b6', hp: 450, bus: 1, charge: 1.0, cd: 50,
      style: 'a cheerful, caring support Navi who keeps everyone organized and encouraged', sig: 'You have got this!' }
  };
  const STATES = ['greet', 'scan', 'think', 'fix', 'success', 'block', 'fail'];
  const STATE_LABEL = { greet: 'Greeting', scan: 'Scanning', think: 'Thinking', fix: 'Repairing', success: 'Success', block: 'Guarding', fail: 'Knocked back' };
  const gif = (navi, state) => CONFIG.gifBase + (NAVIS[navi] ? NAVIS[navi].sprite : 'megaman') + '-' + (STATES.indexOf(state) >= 0 ? state : 'greet') + '.gif';
  const imgTag = (navi, state, cls, alt) => {
    const nv = NAVIS[navi] || NAVIS.rockman;
    return `<img class='${cls || ''}' src='${gif(navi, state)}' alt='${esc(alt || (nv.n + ' ' + (STATE_LABEL[state] || '')))}' loading='lazy' decoding='async' data-npx-fallback='${nv.i}' width='64' height='64'>`;
  };
  const wireFallbacks = (root) => {
    root.querySelectorAll('img[data-npx-fallback]').forEach(im => {
      if (im.__npx) return; im.__npx = 1;
      im.addEventListener('error', () => { const s = doc.createElement('span'); s.className = (im.className || '') + ' npx-emoji'; s.setAttribute('role', 'img'); s.setAttribute('aria-label', im.alt); s.textContent = im.getAttribute('data-npx-fallback'); im.replaceWith(s); });
    });
  };

  /* ---------------- per-user storage ---------------- */
  const PET_KEYS = ['nx_navi_v1', 'nx_pet_frags', 'nx_navi_daily'];
  let current = rawGet('nxu_current');
  if (!USERS.some(u => u.id === current)) current = null;
  const userObj = (id) => USERS.find(u => u.id === (id || current)) || null;
  const store = {
    key: (k, uid) => 'nxu_' + (uid || current || 'guest') + '_' + k,
    get: (k, d, uid) => jGet(store.key(k, uid), d),
    set: (k, v, uid) => jSet(store.key(k, uid), v)
  };
  const myNavi = () => (userObj() ? userObj().navi : 'rockman');
  const setUser = (id) => {
    const u = userObj(id); if (!u) return null;
    if (current === u.id) return u;
    // park the PET save of the person leaving, bring back the PET save of the person arriving
    if (current) PET_KEYS.forEach(k => rawSet('nxu_' + current + '_' + k, rawGet(k)));
    const incoming = PET_KEYS.map(k => rawGet('nxu_' + u.id + '_' + k));
    current = u.id; rawSet('nxu_current', u.id);
    try { if (window.NAVI && NAVI.set) NAVI.set({ navi: u.navi }); } catch (_) {}
    PET_KEYS.forEach((k, i) => {
      if (k === 'nx_navi_v1') { let o = {}; try { o = incoming[i] ? JSON.parse(incoming[i]) : {}; } catch (_) { o = {}; } o.navi = u.navi; rawSet(k, JSON.stringify(o)); }
      else rawSet(k, incoming[i]);
    });
    try { doc.dispatchEvent(new CustomEvent('naviplus:user', { detail: { id: u.id, name: u.name, navi: u.navi } })); } catch (_) {}
    say('Welcome, ' + u.name + '. ' + NAVIS[u.navi].n + ' is ready.');
    return u;
  };

  /* ---------------- register navis with navi.js and gundam.js ---------------- */
  const register = () => {
    try {
      if (window.NAVI && NAVI.navis) Object.keys(NAVIS).forEach(k => { if (!NAVI.navis[k]) { const v = NAVIS[k]; NAVI.navis[k] = { n: v.n, i: v.i, hp: v.hp, bus: v.bus, charge: v.charge, cd: v.cd, col: v.col }; } });
    } catch (_) {}
    try {
      const P = window.Gundam && Gundam.navis && Gundam.navis.personalities;
      if (P) Object.keys(NAVIS).forEach(k => { if (!P[k]) P[k] = { name: NAVIS[k].n, style: NAVIS[k].style, hello: PERS[k].hello[0], lines: { battle: PERS[k].battle[0], sql: PERS[k].help[0], vm: PERS[k].help[0], help: PERS[k].help[0], one: k === 'zero' ? PERS.zero.one[0] : undefined } }; });
    } catch (_) {}
  };

  /* ---------------- chat personalities ---------------- */
  const PERS = {
    rockman: {
      hello: ['Rock Man.EXE online! Ready when you are, {name}.', 'Hey {name}! Jacked in and ready to help.'],
      help: ['I can battle viruses, run Firewall Patrol, show the Navi cinema, or just talk. What do you need?', 'Ask me about battles, the patrol, the time, or how your day is going.'],
      battle: ['Charge the buster and wait for the flash. A counter hit gives us Full Synchro!', 'Stack chips with the same code and we can hit hard together.'],
      mood: ['That sounds heavy. One step at a time, {name}. I am right here.', 'Even the toughest days end. Want to take a short break with a patrol run?'],
      thanks: ['Anytime, {name}! That is what partners are for.', 'Glad I could help!'],
      joke: ['Why did the virus skip the party? It could not get past the firewall!', 'I tried to back up my jokes, but they were all already deleted.'],
      who: ['I am Rock Man.EXE, {name}\'s NetNavi. Fast buster, big heart.'],
      bye: ['Logging out. See you soon, {name}!'],
      fallback: ['I am not sure about that one, but I am glad you asked. Try "help".', 'Hmm, let me scan... no match. Ask me something else?']
    },
    protoman: {
      hello: ['Proto Man.EXE. Standing by, {name}.', 'I am here. State your order.'],
      help: ['Battles, patrols, cinema. Choose.', 'Ask clearly. I will answer clearly.'],
      battle: ['Read the opening, then strike once. Wasted motion invites a counter.', 'Guard first. The blade follows.'],
      mood: ['Rest is part of training, {name}. Recover, then return.', 'Even a sword needs its sheath. Take a breath.'],
      thanks: ['Understood.', 'No thanks needed. It is my duty.'],
      joke: ['A joke? ...The virus lost. That is the joke.', 'Humor is not my discipline. Victory is.'],
      who: ['Proto Man.EXE. Swordsman. Navi of {name}.'],
      bye: ['Until the next mission.'],
      fallback: ['That is outside my orders. Ask again.', 'Unclear. Try "help".']
    },
    gutsman: {
      hello: ['GUTS! Guts Man.EXE is HERE, {name}!', 'Hey hey, {name}! Ready to smash some viruses? GUTS!'],
      help: ['Guts Man can BATTLE, PATROL, and show the MOVIES! Pick one, GUTS!', 'Ask Guts Man anything! Guts Man will answer with full power!'],
      battle: ['Punch FIRST, think LATER! ...Okay, maybe think a bit. GUTS!', 'Big hits! Big HP! That is the Guts Man way!'],
      mood: ['Tough day? Guts Man says you are TOUGHER, {name}!', 'Even Guts Man needs a snack break. Go get one, then we roll!'],
      thanks: ['GUTS! No problem!', 'Guts Man is always happy to help a pal!'],
      joke: ['Why is Guts Man so strong? Because he lifts... BYTES! GUTS GUTS!', 'Guts Man tried to be quiet once. It was LOUD.'],
      who: ['Guts Man.EXE! Strongest Navi around! Partner of {name}!'],
      bye: ['See ya, {name}! GUTS!'],
      fallback: ['Guts Man does not know that one... but Guts Man has GUTS! Try "help"!']
    },
    zero: {
      hello: ['Zero.EXE. Say the word ONE when you need me at full strength, {name}.', '...I am here, {name}.'],
      help: ['Speak plainly. Battles, patrol, cinema. I will answer.', 'Name the target.'],
      battle: ['One cut. One opening. Do not waste either.', 'Patience. The counter comes to those who wait.'],
      mood: ['Storms pass, {name}. Stand your ground until they do.', 'Rest. The fight will still be there tomorrow, and so will I.'],
      thanks: ['...Acknowledged.', 'You are welcome.'],
      joke: ['...I do not tell jokes. The last virus did, though. It is gone now.'],
      who: ['Zero.EXE. Navi of {name}. That is enough.'],
      one: ['ONE received. Full power. Z-Saber ready.'],
      bye: ['Until next time.'],
      fallback: ['I have no answer for that. Ask differently.']
    },
    roll: {
      hello: ['Hi {name}! Roll.EXE here. Let us keep things running smoothly!', 'Roll.EXE reporting in! How can I help, {name}?'],
      help: ['I can check the time, cheer you on, open the cinema, or start a patrol. Just ask!', 'Need a plan? Tell me what is on your list and we will take it one task at a time.'],
      battle: ['I will cover support! Keep your HP up and use Recover chips early.', 'Barrier first, then attack. Safety counts!'],
      mood: ['I am sorry today is rough, {name}. Drink some water and take five minutes. I will be here.', 'You are doing better than you think. One small win at a time!'],
      thanks: ['Aww, you are welcome!', 'Happy to help, {name}!'],
      joke: ['What does a Navi wear to the beach? A bit-kini!', 'Why was the computer cold? It left its Windows open!'],
      who: ['I am Roll.EXE, the team\'s support Navi. Organized and cheerful!'],
      bye: ['Bye {name}! Take care!'],
      fallback: ['Hmm, I am not sure! Try asking about the time, battles, or say "help".']
    }
  };
  const intent = (m) => {
    if (!m) return 'hello';
    if (/\bONE\b/.test(m)) return 'one';
    if (/^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/i.test(m)) return 'hello';
    if (/\b(time|clock|date|day is it|today)\b/i.test(m)) return 'time';
    if (/\b(thanks|thank you|thx|ty)\b/i.test(m)) return 'thanks';
    if (/\b(joke|funny|laugh)\b/i.test(m)) return 'joke';
    if (/\b(sad|tired|stress|stressed|rough|bad day|hurt|lonely|anxious|down)\b/i.test(m)) return 'mood';
    if (/\b(battle|virus|chip|fight|buster|counter)\b/i.test(m)) return 'battle';
    if (/\b(patrol|firewall|minigame|game)\b/i.test(m)) return 'patrol';
    if (/\b(cinema|movie|gif|animation|theater|theatre)\b/i.test(m)) return 'cinema';
    if (/\b(who are you|your name|what are you)\b/i.test(m)) return 'who';
    if (/\b(bye|later|log ?out|goodnight|good night)\b/i.test(m)) return 'bye';
    if (/\b(help|what can you do|commands)\b/i.test(m)) return 'help';
    return 'fallback';
  };
  const fill = (s) => s.replace(/\{name\}/g, userObj() ? userObj().name : 'Operator');
  const cannedReply = (navi, msg) => {
    const p = PERS[navi] || PERS.rockman, it = intent(String(msg || '').trim());
    if (it === 'one') return fill(rnd(p.one || p.fallback));
    if (it === 'time') { const d = new Date(); return fill((navi === 'gutsman' ? 'GUTS! ' : '') + 'It is ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ' on ' + d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + '.'); }
    if (it === 'patrol') return fill(navi === 'zero' ? 'The firewall needs a guard. Open the Patrol tab.' : navi === 'gutsman' ? 'PATROL TIME! Open the Patrol tab and smash those packets! GUTS!' : 'Open the Patrol tab: shoot the red packets, let the green ones through!');
    if (it === 'cinema') return fill('The Cinema tab has every Navi animation. Pick a scene and press Play.');
    return fill(rnd(p[it] || p.fallback));
  };
  const chat = {
    history: (navi) => store.get('chat_' + navi, []),
    clear: (navi) => store.set('chat_' + navi, []),
    async reply(navi, msg) {
      navi = NAVIS[navi] ? navi : myNavi();
      const m = String(msg || '').trim();
      let out = null;
      try {
        const ai = window.Gundam && Gundam.ai;
        if (m && ai && ai.ready && ai.ready() && intent(m) === 'fallback') {
          const hist = chat.history(navi).slice(-8).map(h => ({ role: h.who === 'me' ? 'user' : 'assistant', content: h.t }));
          out = await ai.chat('You are ' + NAVIS[navi].n + ', ' + NAVIS[navi].style + ', a NetNavi on the Nexus Logistics desktop. Your operator is ' + (userObj() ? userObj().name : 'the Operator') + '. Stay in character, be kind, answer in one to three sentences.', hist, m, { waitMs: 0 });
        }
      } catch (_) { out = null; }
      if (!out) out = cannedReply(navi, m);
      const h = chat.history(navi);
      if (m) h.push({ who: 'me', t: m, at: Date.now() });
      h.push({ who: navi, t: out, at: Date.now() });
      store.set('chat_' + navi, h.slice(-40));
      return out;
    }
  };

  /* ---------------- styles ---------------- */
  const V = (n, d) => 'var(--gfs-' + n + ',' + d + ')';
  const CSS = [
    '.npx{font:14px/1.4 "Segoe UI",Tahoma,system-ui,sans-serif;color:#10203f;background:#f4f7ff;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.25)}',
    '.npx *{box-sizing:border-box}',
    '.npx-head{display:flex;align-items:center;gap:10px;padding:8px 12px;color:#fff;background:linear-gradient(180deg,#2f6fe0,#1747b8 60%,#0f348f);border-bottom:2px solid #9cc0ff}',
    '.npx-head b{font-size:15px;letter-spacing:.02em}.npx-head .npx-who{margin-left:auto;font-size:12px;opacity:.95}',
    '.npx-tabs{display:flex;gap:2px;padding:6px 8px 0;background:#dfe8fb;border-bottom:1px solid #9db4e3;overflow-x:auto}',
    '.npx-tab{position:relative;min-height:40px;padding:0 14px;border:1px solid #9db4e3;border-bottom:0;border-radius:8px 8px 0 0;background:#eef3ff;color:#1a3a7a;font:600 13px/1 inherit;font-family:inherit;cursor:pointer}',
    '.npx-tab[aria-selected=true]{background:#fff;color:#0d2d6b;box-shadow:inset 0 3px 0 ' + V('gold', '#f3b11a') + '}',
    '.npx-tab:hover{background:#fff}',
    '.npx-body{padding:12px;min-height:240px;background:#fff}',
    '.npx-btn{position:relative;min-height:44px;min-width:44px;padding:0 16px;border-radius:22px;border:1px solid #2f5fc8;background:#2f5fc8;color:#fff;font:600 13px/1 inherit;font-family:inherit;cursor:pointer}',
    '.npx-btn:hover{filter:brightness(1.08);box-shadow:0 1px 3px rgba(0,0,0,.3)}.npx-btn.npx-ghost{background:#fff;color:#1d4bb0}',
    '.npx-btn:disabled{opacity:.45;cursor:not-allowed}',
    '.npx :focus-visible{outline:3px solid #f3b11a;outline-offset:2px}',
    '.npx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}',
    '.npx-card{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 8px;border:1px solid #c9d6f2;border-radius:12px;background:#f7f9ff;cursor:pointer;text-align:center;font:inherit;color:inherit;min-height:44px;transition:box-shadow .15s,transform .15s}',
    '.npx-card:hover{box-shadow:0 3px 8px rgba(20,50,120,.25);transform:translateY(-1px)}',
    '.npx-card[aria-pressed=true]{border:2px solid ' + V('gold', '#f3b11a') + ';background:#fffaf0}',
    '.npx-card img,.npx-card .npx-emoji{width:72px;height:72px;object-fit:contain;image-rendering:pixelated}',
    '.npx-emoji{display:inline-grid;place-items:center;font-size:40px}',
    '.npx-card small{color:#4a5b80}',
    '.npx-chatlog{height:220px;overflow:auto;padding:8px;border:1px solid #c9d6f2;border-radius:10px;background:#f7f9ff;display:flex;flex-direction:column;gap:6px}',
    '.npx-msg{max-width:85%;padding:6px 10px;border-radius:12px;background:#e3ecff}.npx-msg.npx-me{align-self:flex-end;background:#2f5fc8;color:#fff}',
    '.npx-msg b{display:block;font-size:11px;opacity:.8}',
    '.npx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}',
    '.npx-row input,.npx-row select{min-height:44px;padding:0 10px;border:1px solid #9db4e3;border-radius:8px;font:inherit;flex:1;min-width:120px}',
    '.npx-stage{display:grid;place-items:center;min-height:190px;border-radius:12px;background:radial-gradient(circle at 50% 70%,#2b4d9a,#0b1a44 70%);color:#fff;position:relative;overflow:hidden}',
    '.npx-stage img,.npx-stage .npx-emoji{width:144px;height:144px;object-fit:contain;image-rendering:pixelated;font-size:80px}',
    '.npx-cap{position:absolute;left:0;right:0;bottom:0;padding:6px 10px;background:rgba(0,0,0,.55);font-size:13px}',
    '.npx-strip{display:flex;gap:6px;overflow-x:auto;padding:6px 0}',
    '.npx-strip button{flex:0 0 auto;min-height:44px;padding:0 10px;border:1px solid #9db4e3;border-radius:8px;background:#f2f6ff;font:inherit;cursor:pointer}',
    '.npx-strip button[aria-pressed=true]{background:#1d4bb0;color:#fff}',
    '.npx-pt{display:flex;flex-direction:column;gap:8px}.npx-pt canvas{width:100%;max-width:480px;border-radius:10px;border:2px solid #2f5fc8;background:#06122e;align-self:center;touch-action:none}',
    '.npx-pad{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}',
    '.npx-welcome{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;padding:16px;background:rgba(4,12,36,.6)}',
    '.npx-welcome .npx{width:min(680px,100%);max-height:calc(100vh - 32px);overflow:auto}',
    '@media (prefers-reduced-motion:reduce){.npx-card{transition:none}.npx-card:hover{transform:none}}'
  ].join('\n');
  const inject = () => { if (g$('npx-css')) return; try { const s = doc.createElement('style'); s.id = 'npx-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); } catch (_) {} };

  /* ---------------- views ---------------- */
  const VIEWS = {};

  VIEWS.account = (box, ctx) => {
    box.innerHTML = `<p style='margin:0 0 10px'>Who is jacking in? Each person keeps their own Navi, chats, folder and patrol scores on this device.</p>
      <div class='npx-grid' role='group' aria-label='Choose your account'>${USERS.map(u => `<button class='npx-card' data-u='${u.id}' aria-pressed='${u.id === current}'>${imgTag(u.navi, 'greet', '', NAVIS[u.navi].n + ' greeting')}<b>${esc(u.name)}</b><small>${esc(NAVIS[u.navi].nt)}</small></button>`).join('')}</div>
      <p style='font-size:12px;color:#4a5b80;margin:10px 0 0'>Roll.EXE supports everyone and is always on the Chat tab. Switching people swaps the battle folder after the next page load.</p>`;
    box.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { setUser(b.dataset.u); beep([523, 659, 784], 0.08, 'triangle'); ctx.refresh(); if (ctx.onPick) ctx.onPick(userObj()); });
    wireFallbacks(box);
  };

  VIEWS.chat = (box, ctx) => {
    let navi = ctx.navi || myNavi();
    const draw = () => {
      const h = chat.history(navi);
      box.innerHTML = `<div class='npx-row' style='margin:0 0 8px'><label for='npx-cn' style='font-weight:600'>Talk to</label>
          <select id='npx-cn'>${Object.keys(NAVIS).map(k => `<option value='${k}' ${k === navi ? 'selected' : ''}>${NAVIS[k].n}</option>`).join('')}</select>
          <button class='npx-btn npx-ghost' id='npx-cclr'>Clear</button></div>
        <div class='npx-chatlog' id='npx-log' role='log' aria-live='polite'>${h.map(m => `<div class='npx-msg ${m.who === 'me' ? 'npx-me' : ''}'><b>${m.who === 'me' ? esc(userObj() ? userObj().name : 'You') : esc(NAVIS[m.who] ? NAVIS[m.who].n : m.who)}</b>${esc(m.t)}</div>`).join('') || `<div class='npx-msg'><b>${NAVIS[navi].n}</b>${esc(fill(PERS[navi].hello[0]))}</div>`}</div>
        <form class='npx-row' id='npx-cf'><input id='npx-ci' autocomplete='off' placeholder='Say something to ${esc(NAVIS[navi].n)} (try: help, joke, time${navi === 'zero' ? ', ONE' : ''})' aria-label='Message'><button class='npx-btn' type='submit'>Send</button></form>`;
      const log = g$('npx-log'); log.scrollTop = log.scrollHeight;
      g$('npx-cn').onchange = (e) => { navi = e.target.value; draw(); };
      g$('npx-cclr').onclick = () => { chat.clear(navi); draw(); };
      g$('npx-cf').onsubmit = async (e) => {
        e.preventDefault(); const inp = g$('npx-ci'); const m = inp.value.trim(); if (!m) return; inp.value = '';
        await chat.reply(navi, m); beep([784], 0.05); draw();
        const last = chat.history(navi).slice(-1)[0]; if (last) say(NAVIS[navi].n + ' says: ' + last.t);
        const ni = g$('npx-ci'); if (ni) ni.focus();
      };
    };
    draw();
  };

  VIEWS.cinema = (box, ctx) => {
    let navi = ctx.navi || myNavi(), state = 'greet', timer = 0, playing = false;
    const SCENE = ['greet', 'scan', 'think', 'fix', 'success'];
    const CAPS = { greet: '{n} jacks in and waves hello.', scan: '{n} scans the network for trouble.', think: '{n} plans the next move.', fix: '{n} patches the broken data.', success: 'Mission complete! {n} cheers.', block: '{n} raises a guard against an attack.', fail: '{n} takes a hit, but gets back up.' };
    const stop = () => { clearInterval(timer); timer = 0; playing = false; };
    const draw = () => {
      box.innerHTML = `<div class='npx-strip' role='group' aria-label='Navi'>${Object.keys(NAVIS).map(k => `<button data-n='${k}' aria-pressed='${k === navi}'>${NAVIS[k].i} ${NAVIS[k].n}</button>`).join('')}</div>
        <div class='npx-stage' aria-live='polite'>${imgTag(navi, state, '', NAVIS[navi].n + ': ' + STATE_LABEL[state])}<div class='npx-cap'>${esc(CAPS[state].replace('{n}', NAVIS[navi].n))}</div></div>
        <div class='npx-strip' role='group' aria-label='Scene'>${STATES.map(s => `<button data-s='${s}' aria-pressed='${s === state}'>${STATE_LABEL[s]}</button>`).join('')}</div>
        <div class='npx-row'><button class='npx-btn' id='npx-play'>${playing ? 'Stop scene' : 'Play mission scene'}</button><button class='npx-btn npx-ghost' id='npx-all'>All Navis: ${STATE_LABEL[state]}</button></div>
        <div id='npx-allbox'></div>`;
      box.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { navi = b.dataset.n; draw(); });
      box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { stop(); state = b.dataset.s; draw(); });
      g$('npx-play').onclick = () => {
        if (playing) { stop(); draw(); return; }
        playing = true; let i = 0; state = SCENE[0]; draw();
        timer = setInterval(() => { i++; if (i >= SCENE.length) { stop(); draw(); return; } state = SCENE[i]; draw(); }, reduced() ? 4000 : 2600);
      };
      g$('npx-all').onclick = () => { const a = g$('npx-allbox'); a.innerHTML = `<div class='npx-grid' style='margin-top:8px'>${Object.keys(NAVIS).map(k => `<div class='npx-card' style='cursor:default'>${imgTag(k, state)}<b>${NAVIS[k].n}</b></div>`).join('')}</div>`; wireFallbacks(a); };
      wireFallbacks(box);
    };
    draw();
    return stop;
  };

  /* ---------------- Firewall Patrol ---------------- */
  VIEWS.patrol = (box, ctx) => {
    const navi = ctx.navi || myNavi(), N = NAVIS[navi];
    box.innerHTML = `<div class='npx-pt'>
      <div class='npx-row' style='margin:0'><b>Firewall Patrol</b><span style='font-size:12px;color:#4a5b80'>Shoot red virus packets. Let green data through. Purple trojans take 2 hits.</span></div>
      <canvas id='npx-cv' width='480' height='240' tabindex='0' aria-label='Firewall Patrol. Up and down change lane, Space fires, P pauses.'></canvas>
      <div class='npx-pad'><button class='npx-btn' data-k='up' aria-label='Lane up'>&#9650;</button><button class='npx-btn' data-k='down' aria-label='Lane down'>&#9660;</button><button class='npx-btn' data-k='fire'>Buster</button><button class='npx-btn npx-ghost' id='npx-start'>Start</button><button class='npx-btn npx-ghost' id='npx-pause'>Pause</button></div>
      <div id='npx-pstat' role='status' style='font-size:12px;color:#4a5b80;text-align:center'></div></div>`;
    const cv = g$('npx-cv'), c = cv.getContext ? cv.getContext('2d') : null;
    if (!c) { g$('npx-pstat').textContent = 'Canvas is not available in this browser.'; return () => {}; }
    const W = 480, H = 240, LANES = 3, LH = 64, TOP = 32, WALL = 70;
    const img = new Image(); let imgOk = false; img.onload = () => { imgOk = true; }; img.onerror = () => { imgOk = false; }; img.src = gif(navi, 'scan');
    let S = null, raf = 0, last = 0, paused = false;
    const best = () => store.get('patrol_best', 0);
    const laneY = (l) => TOP + l * LH + LH / 2;
    const reset = () => { S = { lane: 1, shots: [], pk: [], t: 0, spawn: 0, score: 0, hp: 3, wave: 1, over: false, cool: 0, flash: 0, combo: 0 }; };
    const stat = () => { const e = g$('npx-pstat'); if (e && S) e.textContent = 'Score ' + S.score + ' • Firewall ' + '■'.repeat(Math.max(0, S.hp)) + '□'.repeat(Math.max(0, 3 - S.hp)) + ' • Wave ' + S.wave + ' • Best ' + best() + ' (' + (userObj() ? userObj().name : 'guest') + ')'; };
    const fire = () => { if (!S || S.over || paused || S.cool > 0) return; S.shots.push({ x: WALL + 26, l: S.lane }); S.cool = navi === 'gutsman' ? 0.38 : navi === 'zero' || navi === 'protoman' ? 0.22 : 0.28; beep([880], 0.04); };
    const lane = (d) => { if (!S || S.over || paused) return; S.lane = Math.max(0, Math.min(LANES - 1, S.lane + d)); beep([520], 0.03); };
    const end = () => { S.over = true; if (S.score > best()) store.set('patrol_best', S.score); stat(); beep([330, 220, 165], 0.15, 'sawtooth'); say('Patrol over. Score ' + S.score + '.'); try { if (window.A11Y && A11Y.gundam && A11Y.gundam.addXP) A11Y.gundam.addXP(Math.min(30, Math.round(S.score / 20)), 'Firewall Patrol'); } catch (_) {} };
    const hurt = (why) => { S.hp--; S.flash = 0.3; S.combo = 0; beep([160], 0.12, 'sawtooth'); if (S.hp <= 0) end(); else say(why); };
    const step = (dt) => {
      if (!S || S.over || paused) return;
      S.t += dt; S.cool = Math.max(0, S.cool - dt); S.flash = Math.max(0, S.flash - dt);
      S.wave = 1 + Math.floor(S.t / 20);
      const speed = 70 + S.wave * 18;
      S.spawn -= dt;
      if (S.spawn <= 0) {
        const r = Math.random(), kind = r < 0.55 ? 'virus' : r < 0.85 ? 'data' : 'trojan';
        S.pk.push({ x: W + 20, l: Math.floor(Math.random() * LANES), k: kind, hp: kind === 'trojan' ? 2 : 1, v: speed * (0.85 + Math.random() * 0.3) });
        S.spawn = Math.max(0.45, 1.4 - S.wave * 0.1) * (0.7 + Math.random() * 0.6);
      }
      S.shots.forEach(s => { s.x += 420 * dt; });
      S.pk.forEach(p => { p.x -= p.v * dt; });
      S.shots.forEach(s => {
        const hit = S.pk.find(p => !p.dead && p.l === s.l && Math.abs(p.x - s.x) < 18);
        if (hit && !s.dead) {
          s.dead = true;
          if (hit.k === 'data') { hit.dead = true; S.score = Math.max(0, S.score - 20); hurt('You hit clean data!'); }
          else { hit.hp--; if (hit.hp <= 0) { hit.dead = true; S.combo++; S.score += (hit.k === 'trojan' ? 25 : 10) + Math.min(20, S.combo * 2); beep([1046, 1318], 0.05, 'triangle'); } else beep([700], 0.04); }
        }
        if (s.x > W + 10) s.dead = true;
      });
      S.pk.forEach(p => { if (!p.dead && p.x < WALL) { p.dead = true; if (p.k === 'data') { S.score += 5; } else hurt(p.k === 'trojan' ? 'A trojan got through!' : 'A virus got through!'); } });
      S.shots = S.shots.filter(s => !s.dead); S.pk = S.pk.filter(p => !p.dead);
    };
    const draw = () => {
      c.fillStyle = '#06122e'; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(120,170,255,.18)'; c.lineWidth = 1;
      for (let x = 0; x < W; x += 24) { c.beginPath(); c.moveTo(x, TOP); c.lineTo(x, TOP + LANES * LH); c.stroke(); }
      for (let l = 0; l <= LANES; l++) { c.beginPath(); c.moveTo(0, TOP + l * LH); c.lineTo(W, TOP + l * LH); c.stroke(); }
      if (S) {
        c.fillStyle = S.flash > 0 ? '#ff5a4f' : '#3aa0ff'; c.fillRect(WALL - 6, TOP, 6, LANES * LH);
        c.fillStyle = 'rgba(58,160,255,.12)'; c.fillRect(0, TOP + S.lane * LH, W, LH);
        const py = laneY(S.lane);
        if (imgOk) { try { c.drawImage(img, WALL - 4, py - 26, 52, 52); } catch (_) { imgOk = false; } }
        if (!imgOk) { c.fillStyle = N.col; c.beginPath(); c.arc(WALL + 18, py, 16, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText(N.n[0], WALL + 18, py + 5); }
        S.shots.forEach(s => { c.fillStyle = '#fde047'; c.fillRect(s.x - 6, laneY(s.l) - 3, 12, 6); });
        S.pk.forEach(p => {
          const y = laneY(p.l), col = p.k === 'data' ? '#34d399' : p.k === 'trojan' ? '#a78bfa' : '#f87171';
          c.fillStyle = col; c.fillRect(p.x - 14, y - 12, 28, 24);
          c.fillStyle = '#06122e'; c.font = 'bold 11px monospace'; c.textAlign = 'center';
          c.fillText(p.k === 'data' ? 'OK' : p.k === 'trojan' ? (p.hp > 1 ? 'TJ2' : 'TJ') : 'VR', p.x, y + 4);
        });
        c.textAlign = 'left'; c.fillStyle = '#e2e8f0'; c.font = 'bold 12px sans-serif';
        c.fillText(N.n + '  Score ' + S.score + '  Wave ' + S.wave, 8, 20);
        c.textAlign = 'right'; c.fillText('Firewall ' + '■'.repeat(Math.max(0, S.hp)), W - 8, 20);
        if (S.over || paused) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, W, H); c.fillStyle = '#fde047'; c.textAlign = 'center'; c.font = 'bold 22px sans-serif'; c.fillText(S.over ? 'PATROL OVER' : 'PAUSED', W / 2, H / 2 - 6); c.font = '13px sans-serif'; c.fillStyle = '#fff'; c.fillText(S.over ? 'Score ' + S.score + ' • press Start to go again' : 'press P or Pause to continue', W / 2, H / 2 + 18); }
      } else {
        c.fillStyle = '#fde047'; c.textAlign = 'center'; c.font = 'bold 20px sans-serif'; c.fillText('FIREWALL PATROL', W / 2, H / 2 - 8);
        c.fillStyle = '#fff'; c.font = '13px sans-serif'; c.fillText(N.n + ' is on guard. Press Start.', W / 2, H / 2 + 16);
      }
    };
    const padPrev = {};
    const pollPad = () => {
      let pads = []; try { pads = navigator.getGamepads ? Array.prototype.slice.call(navigator.getGamepads()).filter(Boolean) : []; } catch (_) {}
      pads.forEach(p => { [[12, () => lane(-1)], [13, () => lane(1)], [0, fire], [9, () => { paused = !paused; }]].forEach(([b, fn]) => { const d = !!(p.buttons[b] && p.buttons[b].pressed), k = p.index + ':' + b; if (d && !padPrev[k]) fn(); padPrev[k] = d; }); });
    };
    const loop = (ts) => { const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; pollPad(); step(dt); draw(); stat(); raf = requestAnimationFrame(loop); };
    const onKey = (e) => {
      if (!box.isConnected) return;
      if (doc.activeElement !== cv && !box.contains(doc.activeElement)) return;
      const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); lane(-1); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); lane(1); }
      else if (k === ' ' || k === 'j' || k === 'J' || k === 'z' || k === 'Z') { if (doc.activeElement === cv) { e.preventDefault(); fire(); } }
      else if (k === 'p' || k === 'P') { paused = !paused; }
      else if (k === 'Enter' && doc.activeElement === cv && (!S || S.over)) { reset(); }
    };
    const onVis = () => { if (doc.hidden) paused = true; };
    box.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { const k = b.dataset.k; if (k === 'up') lane(-1); else if (k === 'down') lane(1); else fire(); }; });
    g$('npx-start').onclick = () => { reset(); paused = false; cv.focus(); beep([523, 659, 784], 0.07, 'triangle'); say(N.n + ' is on patrol.'); };
    g$('npx-pause').onclick = () => { paused = !paused; };
    cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), y = (e.clientY - r.top) * (H / r.height); if (!S || S.over) { reset(); return; } const l = Math.max(0, Math.min(LANES - 1, Math.floor((y - TOP) / LH))); if (l !== S.lane) S.lane = l; else fire(); });
    doc.addEventListener('keydown', onKey);
    doc.addEventListener('visibilitychange', onVis);
    if (typeof requestAnimationFrame === 'function') { last = (window.performance ? performance.now() : 0); raf = requestAnimationFrame(loop); } else draw();
    stat();
    return () => { cancelAnimationFrame(raf); raf = 0; doc.removeEventListener('keydown', onKey); doc.removeEventListener('visibilitychange', onVis); S = null; };
  };

  /* ---------------- hub mount ---------------- */
  const TABS = [['account', 'Account'], ['chat', 'Chat'], ['cinema', 'Cinema'], ['patrol', 'Firewall Patrol']];
  function mount(target, tab, opts) {
    inject(); register();
    opts = opts || {};
    const host = typeof target === 'string' ? (g$(target) || doc.querySelector(target)) : target;
    if (!host) return null;
    const root = doc.createElement('div'); root.className = 'npx';
    host.innerHTML = ''; host.appendChild(root);
    let cur = tab || (current ? 'chat' : 'account'), cleanup = null;
    const ctx = { navi: opts.navi, refresh: () => render(), onPick: opts.onPick };
    const render = () => {
      if (cleanup) { try { cleanup(); } catch (_) {} cleanup = null; }
      const u = userObj(), nv = NAVIS[opts.navi || myNavi()];
      root.innerHTML = `<div class='npx-head'><span aria-hidden='true' style='font-size:20px'>${nv.i}</span><b>${esc(opts.title || 'Navi Hub')}</b><span class='npx-who'>${u ? esc(u.name) + ' • ' + esc(NAVIS[u.navi].nt) : 'No account picked'}</span></div>
        <div class='npx-tabs' role='tablist'>${(opts.tabs || TABS).map(t => `<button class='npx-tab' role='tab' id='npx-t-${t[0]}' aria-selected='${t[0] === cur}' data-t='${t[0]}'>${t[1]}</button>`).join('')}</div>
        <div class='npx-body' role='tabpanel' aria-labelledby='npx-t-${cur}'></div>`;
      root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { cur = b.dataset.t; render(); const nb = root.querySelector('[data-t="' + cur + '"]'); if (nb) nb.focus(); });
      root.querySelector('.npx-tabs').addEventListener('keydown', (e) => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const ts = (opts.tabs || TABS).map(t => t[0]); const i = ts.indexOf(cur); cur = ts[(i + (e.key === 'ArrowRight' ? 1 : ts.length - 1)) % ts.length]; render(); const nb = root.querySelector('[data-t="' + cur + '"]'); if (nb) nb.focus(); });
      const v = VIEWS[cur] || VIEWS.account;
      const r = v(root.querySelector('.npx-body'), ctx); if (typeof r === 'function') cleanup = r;
    };
    render();
    return { go: (t) => { cur = t; render(); }, close: () => { if (cleanup) try { cleanup(); } catch (_) {} cleanup = null; root.remove(); }, el: root };
  }

  /* ---------------- welcome overlay ---------------- */
  function welcome(o) {
    o = o || {};
    if (!o.force && current) return null;
    inject();
    const wrap = doc.createElement('div'); wrap.className = 'npx-welcome'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', 'Welcome: choose who is using Nexus');
    const inner = doc.createElement('div'); wrap.appendChild(inner);
    (doc.body || doc.documentElement).appendChild(wrap);
    let m = null;
    const close = () => { if (m) m.close(); wrap.remove(); doc.removeEventListener('keydown', onEsc, true); };
    const onEsc = (e) => { if (e.key === 'Escape') close(); };
    doc.addEventListener('keydown', onEsc, true);
    m = mount(inner, 'account', { title: 'Welcome to Nexus Logistics', tabs: [['account', 'Choose your Navi']], onPick: (u) => { setTimeout(close, reduced() ? 0 : 450); try { if (o.onPick) o.onPick(u); } catch (_) {} } });
    const skip = doc.createElement('div'); skip.className = 'npx-row'; skip.style.cssText = 'justify-content:flex-end;padding:0 12px 12px;background:#fff;margin:0';
    skip.innerHTML = "<button class='npx-btn npx-ghost'>Continue as guest</button>";
    skip.firstChild.onclick = close; m.el.appendChild(skip);
    try { const f = inner.querySelector('.npx-card'); if (f) f.focus(); } catch (_) {}
    return { close: close };
  }

  /* ---------------- desktop windows ---------------- */
  const openWin = (key) => { try { if (typeof openApp === 'function') { openApp(key); return true; } } catch (_) {} return false; };
  try {
    if (typeof APPS !== 'undefined') {
      const win = (key, title, tab, mopts) => ({ l: title, t: title, h: `<div id='npx-host-${key}' style='min-height:380px;max-height:72vh;overflow:auto'></div>`,
        mount() { const h = mount('npx-host-' + key, tab, mopts); try { const prev = cl; cl = () => { if (h) h.close(); if (prev) try { prev(); } catch (_) {} }; } catch (_) {} } });
      APPS.naviplus = win('naviplus', 'Navi Hub', null, {});
      APPS.zeroexe = win('zeroexe', 'Zero.EXE', 'chat', { navi: 'zero', title: 'Zero.EXE', tabs: [['chat', 'Chat'], ['cinema', 'Cinema'], ['patrol', 'Firewall Patrol']] });
      APPS.rollexe = win('rollexe', 'Roll.EXE', 'chat', { navi: 'roll', title: 'Roll.EXE', tabs: [['chat', 'Chat'], ['cinema', 'Cinema']] });
      APPS.firewall = win('firewall', 'Firewall Patrol', 'patrol', { title: 'Firewall Patrol', tabs: [['patrol', 'Patrol'], ['account', 'Account']] });
      // let the new Navis battle in the PET: add them to its Navi picker
      if (APPS.pet && !APPS.pet.__npx) {
        const base = APPS.pet.mount;
        APPS.pet.__npx = true;
        APPS.pet.mount = function () {
          register();
          try {
            const sel = g$('nv-navi');
            if (sel) Object.keys(NAVIS).forEach(k => { if (!sel.querySelector('option[value="' + k + '"]')) { const op = doc.createElement('option'); op.value = k; op.textContent = NAVIS[k].n; sel.appendChild(op); } });
            const d = window.NAVI && NAVI.data ? NAVI.data() : null; if (sel && d && d.navi) sel.value = d.navi;
          } catch (_) {}
          return base.apply(this, arguments);
        };
      }
    }
  } catch (_) {}

  /* ---------------- export + boot ---------------- */
  window.NAVIPLUS = {
    __v: VERSION, version: VERSION, config: CONFIG,
    users: USERS, navis: NAVIS, states: STATES, personalities: PERS,
    user: () => userObj(), setUser: setUser, store: store,
    welcome: welcome, mount: mount, open: (tab) => openWin(tab === 'patrol' ? 'firewall' : 'naviplus'),
    chat: chat, cinema: { gif: gif, states: STATES }, patrol: { best: (uid) => store.get('patrol_best', 0, uid) },
    register: register
  };
  window.naviPlusOpen = function (tab) { return window.NAVIPLUS.open(tab); };
  window.naviPlusWelcome = function () { return welcome({ force: true }); };
  const boot = () => { register(); if (CONFIG.autoWelcome && !current) setTimeout(() => welcome(), 600); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();

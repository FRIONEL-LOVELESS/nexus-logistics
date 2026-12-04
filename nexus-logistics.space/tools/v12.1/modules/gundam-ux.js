/* =====================================================================
   GUNDAM.JS 2.1 PART 10: Gundam.StartMenu + Gundam.Sound (Dec 4 2026)
   Self-contained; attaches to window.Gundam (alias window.GUNDAM), creating it if absent.
   Ships inside libs/gundam.js 2.1 and inside the Nexus Logistics .space bundle v12.1.
   Algorithms reviewed with Gemini (gemini-3.5-flash-lite, Dec 4 2026): pointer-distance drag filter,
   capture-phase outside close, Escape returns focus; click ADSR 2 ms / 28 ms sine 400->200 Hz, peak 0.05,
   low-pass 800 Hz; chime triangle C5, A 10 ms, D 100 ms to 0.01, R 150 ms, peak 0.08, low-pass 1200 Hz;
   50-100 ms throttle; mute in localStorage cancels speech; speech opt-in, local voice in the page language.
   Changes from that advice: the toggle fires on 'click' only (one event per tap on every browser, and
   keyboard Enter/Space on a <button> is a click too), never pointerup + click; pointer/mouse/touch down on the
   button is stopped at window capture so other outside-close handlers cannot close-then-reopen.
   Sounds also need a real user gesture in the last 1.5 s, so timers can never make noise.
   ===================================================================== */
(function () {
  var W = window, D = document;
  var G = W.Gundam || W.GUNDAM || {};
  W.Gundam = G; if (!W.GUNDAM) W.GUNDAM = G;
  if (G.Sound && G.StartMenu && G.Sound.__v >= 1) return;
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var now = function () { return (W.performance && performance.now) ? performance.now() : Date.now(); };

  /* ------------------------------ Gundam.Sound ------------------------------ */
  var S = { ctx: null, master: null, last: -1e9, lastGesture: -1e9, listeners: [] };
  var KEY_MUTE = 'gd_sound_muted', KEY_SPEECH = 'gd_speech';
  var gesture = function (e) { if (e && e.isTrusted === false) return; S.lastGesture = now(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { try { D.addEventListener(t, gesture, { capture: true, passive: true }); } catch (e) {} });
  var recentGesture = function () {
    if (now() - S.lastGesture < 1500) return true;
    try { if (navigator.userActivation && navigator.userActivation.isActive) return true; } catch (e) {}
    return false;
  };
  var isMuted = function () { return lsGet(KEY_MUTE) === '1'; };
  var notify = function () { var st = { muted: isMuted(), speech: speechOn() }; S.listeners.forEach(function (f) { try { f(st); } catch (e) {} }); };
  /* the AudioContext is created or resumed only inside (or right after) a user gesture */
  var ctx = function () {
    if (isMuted() || !recentGesture()) return null;
    try {
      if (!S.ctx) {
        var C = W.AudioContext || W.webkitAudioContext; if (!C) return null;
        S.ctx = new C(); S.master = S.ctx.createGain(); S.master.gain.value = 0.9; S.master.connect(S.ctx.destination);
      }
      if (S.ctx.state === 'suspended' && S.ctx.resume) S.ctx.resume().catch(function () {});
      return S.ctx;
    } catch (e) { S.ctx = null; return null; }
  };
  var throttle = function (ms) { var t = now(); if (t - S.last < ms) return false; S.last = t; return true; };
  /* one enveloped voice: osc -> low-pass -> gain(ADSR) -> master */
  var voice = function (c, o) {
    var t = c.currentTime + 0.005, osc = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + o.a + o.d);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.lp || 1200, t); lp.Q.value = 0.5;
    var peak = Math.min(0.1, o.peak || 0.05), sus = Math.max(0.0001, o.s || 0.0001);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + o.a);
    g.gain.exponentialRampToValueAtTime(sus, t + o.a + o.d);
    g.gain.linearRampToValueAtTime(0.0001, t + o.a + o.d + (o.r || 0.01));
    osc.connect(lp); lp.connect(g); g.connect(S.master);
    osc.start(t); osc.stop(t + o.a + o.d + (o.r || 0.01) + 0.02);
  };
  var Sound = {
    __v: 1,
    /* soft UI click: sine 400 -> 200 Hz, A 2 ms, D 28 ms, R 10 ms, peak 0.05, low-pass 800 Hz */
    click: function (o) { o = o || {}; var c = ctx(); if (!c || !throttle(50)) return false; try { voice(c, { f: o.freq || 400, f2: (o.freq || 400) / 2, type: 'sine', a: 0.002, d: 0.028, r: 0.01, peak: o.gain || 0.05, lp: 800 }); } catch (e) { return false; } return true; },
    /* gentle chime: triangle C5 + E5 a third above at half level, A 10 ms, D 100 ms to 0.01, R 150 ms, peak 0.08, low-pass 1200 Hz */
    chime: function (o) {
      o = o || {}; var c = ctx(); if (!c || !throttle(100)) return false;
      var f = o.freq || 523.25;
      try { voice(c, { f: f, type: 'triangle', a: 0.01, d: 0.1, s: 0.01, r: 0.15, peak: o.gain || 0.08, lp: 1200 }); if (o.third !== false) voice(c, { f: f * 1.26, type: 'triangle', a: 0.01, d: 0.1, s: 0.005, r: 0.15, peak: (o.gain || 0.08) / 2, lp: 1200 }); } catch (e) { return false; }
      return true;
    },
    /* drop-in for old beep(freqs, dur, type, gain) callers: always sine/triangle, enveloped, quiet */
    tone: function (freqs, dur, o) {
      o = o || {}; var c = ctx(); if (!c || !throttle(40)) return false;
      var fs = [].concat(freqs || [440]).slice(0, 3), d = Math.max(0.03, Math.min(0.35, +dur || 0.08));
      var peak = Math.min(0.05, Math.max(0.01, (+o.gain || 0.03))) / Math.sqrt(fs.length);
      try { fs.forEach(function (f) { f = Math.max(110, Math.min(1400, +f || 440)); voice(c, { f: f, type: o.type === 'triangle' ? 'triangle' : 'sine', a: 0.006, d: d, s: 0.0001, r: 0.06, peak: peak, lp: 1500 }); }); } catch (e) { return false; }
      return true;
    },
    /* speech: only when the visitor turned it on (default off), or for a button they pressed (explicit) */
    speak: function (text, o) {
      o = o || {};
      if (!('speechSynthesis' in W) || isMuted()) return false;
      if (!speechOn() && !(o.explicit && recentGesture())) return false;
      try {
        var ss = W.speechSynthesis; ss.cancel();
        var u = new SpeechSynthesisUtterance(String(text || '').slice(0, o.max || 1500));
        var lang = o.lang || D.documentElement.lang || navigator.language || 'en-US'; u.lang = lang;
        var vs = ss.getVoices ? ss.getVoices() : [], base = lang.slice(0, 2).toLowerCase();
        var v = vs.filter(function (x) { return x.localService && String(x.lang).toLowerCase().indexOf(base) === 0; })[0] || vs.filter(function (x) { return String(x.lang).toLowerCase().indexOf(base) === 0; })[0];
        if (v) u.voice = v;
        u.rate = o.rate || 1; u.pitch = o.pitch || 1; u.volume = o.volume == null ? 0.9 : o.volume;
        ss.speak(u); return true;
      } catch (e) { return false; }
    },
    stopSpeech: function () { try { W.speechSynthesis && W.speechSynthesis.cancel(); } catch (e) {} },
    /* mute(): toggle; mute(true|false): set. Remembered in localStorage; muting cancels speech. Returns the new state. */
    mute: function (on) {
      var m = on === undefined ? !isMuted() : !!on; lsSet(KEY_MUTE, m ? '1' : '0');
      if (m) { Sound.stopSpeech(); try { if (S.ctx && S.ctx.suspend) S.ctx.suspend().catch(function () {}); } catch (e) {} }
      notify(); return m;
    },
    get muted() { return isMuted(); },
    speech: function (on) { var v = on === undefined ? !speechOn() : !!on; lsSet(KEY_SPEECH, v ? '1' : '0'); if (!v) Sound.stopSpeech(); notify(); return v; },
    get speechOn() { return speechOn(); },
    onChange: function (fn) { S.listeners.push(fn); return function () { S.listeners = S.listeners.filter(function (f) { return f !== fn; }); }; },
    /* bind a tray button: shows the state, toggles the master mute */
    bindMuteButton: function (btn) {
      if (!btn || btn.__gdMute) return; btn.__gdMute = true;
      var paint = function () { var m = isMuted(); btn.textContent = m ? '\uD83D\uDD07' : '\uD83D\uDD0A'; btn.setAttribute('aria-pressed', String(m)); btn.setAttribute('aria-label', m ? 'Sound is off. Turn sound on' : 'Sound is on. Turn sound off'); btn.title = m ? 'Sound off (click to turn on)' : 'Sound on (click to mute)'; };
      btn.onclick = null; btn.addEventListener('click', function (e) { e.preventDefault(); var m = Sound.mute(); if (!m) Sound.click(); paint(); });
      Sound.onChange(paint); paint();
    }
  };
  function speechOn() { return lsGet(KEY_SPEECH) === '1'; }

  /* ---------------------------- Gundam.StartMenu ---------------------------- */
  /* bind(button, menu, opts) -> unbind()
     opts: open(), close(), isOpen() (default: menu visible), above: [elements or selectors the menu must sit over],
           zIndex (minimum), onToggle(open), sound (default true: Gundam.Sound.click on open)
     One toggle per tap or click (mouse, touch, pen, keyboard), drags over 10 px ignored, outside tap closes,
     Escape closes and returns focus to the button, aria-expanded kept in sync. */
  var vis = function (e) { if (!e || !e.isConnected) return false; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  var StartMenu = {
    bind: function (button, menu, opts) {
      opts = opts || {};
      var getMenu = function () { return typeof menu === 'function' ? menu() : (typeof menu === 'string' ? D.querySelector(menu) : menu); };
      var isOpen = opts.isOpen || function () { return vis(getMenu()); };
      var down = null, moved = false, lastToggle = -1e9;
      var inBtn = function (t) { return !!(t && button.contains(t)); };
      var sync = function () { button.setAttribute('aria-expanded', String(!!isOpen())); };
      var raise = function () {
        var m = getMenu(); if (!m) return;
        var z = +opts.zIndex || 80;
        (opts.above || []).forEach(function (a) { [].concat(typeof a === 'string' ? [].slice.call(D.querySelectorAll(a)) : [a]).forEach(function (el) { if (!el) return; var zz = parseInt(getComputedStyle(el).zIndex, 10); if (zz >= z) z = zz + 1; }); });
        var cur = parseInt(getComputedStyle(m).zIndex, 10) || 0; if (cur < z) m.style.zIndex = String(z);
      };
      var doOpen = function () { try { opts.open && opts.open(); } catch (e) {} watch(); wasOpen = !!isOpen(); raise(); sync(); if (opts.sound !== false && G.Sound) G.Sound.click(); if (opts.onToggle) opts.onToggle(true); };
      var doClose = function (focus) { try { opts.close && opts.close(); } catch (e) {} sync(); if (focus) { try { button.focus({ preventScroll: true }); } catch (e) {} } if (opts.onToggle) opts.onToggle(false); };
      var stopDown = function (e) {
        if (!inBtn(e.target)) return;
        gesture(e); /* the document-level gesture listener will not see this press */
        e.stopPropagation(); /* outside-close handlers elsewhere never see a press on the Start button */
        if (e.type === 'pointerdown') { down = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = false; }
      };
      var onMove = function (e) { if (down && e.pointerId === down.id && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 10) moved = true; };
      var onClick = function (e) {
        if (!inBtn(e.target)) return;
        e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        var wasDrag = moved && down; down = null; moved = false;
        if (wasDrag) return;
        var t = now(); if (t - lastToggle < 120) return; lastToggle = t; /* belt and braces against any synthetic second click */
        if (isOpen()) doClose(false); else doOpen();
      };
      var onOutside = function (e) {
        if (!isOpen() || inBtn(e.target)) return;
        var m = getMenu(); if (m && m.contains(e.target)) return;
        if (opts.keepOpen && opts.keepOpen(e.target)) return;
        doClose(false);
      };
      var onKey = function (e) { if (e.key === 'Escape' && isOpen()) { e.stopPropagation(); doClose(true); } };
      W.addEventListener('pointerdown', stopDown, true); W.addEventListener('mousedown', stopDown, true);
      W.addEventListener('touchstart', stopDown, { capture: true, passive: true });
      W.addEventListener('pointermove', onMove, { capture: true, passive: true });
      W.addEventListener('click', onClick, true);
      D.addEventListener('pointerdown', onOutside, true);
      W.addEventListener('keydown', onKey, true);
      button.setAttribute('aria-haspopup', button.getAttribute('aria-haspopup') || 'dialog');
      /* follow the menu even when other code opens or closes it (Ctrl+Esc, its own Escape handler, an item click):
         keep aria-expanded right, and give focus back to the button when the menu closes with focus inside it */
      var mo = null, moEl = null, wasOpen = false;
      var watch = function () {
        var m = getMenu(); if (!m || m === moEl || !W.MutationObserver) return;
        if (mo) mo.disconnect(); moEl = m;
        mo = new MutationObserver(function () {
          var o = !!isOpen(); sync();
          if (wasOpen && !o) { var a = D.activeElement; if (!a || a === D.body || m.contains(a)) { try { button.focus({ preventScroll: true }); } catch (e) {} } }
          wasOpen = o;
        });
        mo.observe(m, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] }); wasOpen = !!isOpen();
      };
      watch(); sync();
      return function unbind() {
        W.removeEventListener('pointerdown', stopDown, true); W.removeEventListener('mousedown', stopDown, true);
        W.removeEventListener('touchstart', stopDown, { capture: true }); W.removeEventListener('pointermove', onMove, { capture: true });
        W.removeEventListener('click', onClick, true); D.removeEventListener('pointerdown', onOutside, true); W.removeEventListener('keydown', onKey, true);
        if (mo) mo.disconnect();
      };
    }
  };
  G.Sound = Sound;
  G.StartMenu = StartMenu;
  if (!G.__v || parseFloat(G.__v) < 2.1) { try { G.uxVersion = '2.1.0'; } catch (e) {} }
})();

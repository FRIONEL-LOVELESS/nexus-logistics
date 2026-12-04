/* v121ux.js (Dec 4 2026) - Nexus Logistics Space v12.1: Start button and sound, from Jonathan's live screen recording.
   1. Start button: one reliable toggle on touch, pen, mouse and keyboard through Gundam.StartMenu.bind (no double fire,
      outside tap and Escape close, aria-expanded, menu above windows, the taskbar and the O'WAKA'S bar).
   2. The "MIDI tone voice": the Growth coach (A11Y.gundam.coach) spoke through speechSynthesis on its own whenever a
      Mastery XP / Growth XP award crossed a level, and every module beeped with raw square waves (M_.t). Now:
      no sound at load, sounds only right after a tap or key press, soft enveloped sine/triangle tones (Gundam.Sound),
      speech only when the visitor turns the spoken guide on (default off) or presses a Hear guide / Speak button,
      and one master mute in the tray (remembered). */
(function () {
  var W = window, D = document, G = W.Gundam || W.GUNDAM;
  if (!G || !G.Sound || !G.StartMenu || W.__nxV121ux) return; W.__nxV121ux = true;
  var Snd = G.Sound;
  var $ = function (s) { return D.querySelector(s); };
  var vis = function (e) { if (!e) return false; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  var now = function () { return Date.now(); };
  var toast = function (t) { try { if (W.nxToast) W.nxToast(t); } catch (e) {} };

  /* ---------- sound: every old beep goes through Gundam.Sound.tone ---------- */
  try {
    if (typeof M_ !== 'undefined' && M_ && typeof M_.t === 'function' && !M_.t.__gd) {
      var soft = function (fs, d, tp) { try { if (typeof A11Y !== 'undefined' && A11Y.st && A11Y.st.calm) return; } catch (e) {} Snd.tone(fs, d, { type: tp === 'triangle' ? 'triangle' : 'sine', gain: 0.03 }); };
      soft.__gd = true; M_.t = soft;
    }
  } catch (e) {}

  /* ---------- speech: the coach speaks only when asked ---------- */
  var explicitUntil = 0;
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button,[onclick]') : null; if (!b) return;
    var oc = b.getAttribute('onclick') || '', t = (b.textContent || '');
    if (b.id === 'gd-coach' || b.id === 'b-sp' || b.id === 'ge-read' || /coach\(|A11Y\.read\(|\.voice\(/.test(oc) || /Hear (g|G)uide|\bSpeak\b|Read aloud/.test(t)) explicitUntil = now() + 800;
  }, true);
  var hookA11y = function () {
    try {
      if (typeof A11Y === 'undefined' || !A11Y) return;
      if (A11Y.gundam && !A11Y.gundam.__gdCoach) {
        A11Y.gundam.coach = function (msg) {
          var ex = now() < explicitUntil;
          if (!Snd.speak(msg, { explicit: ex, rate: 0.95 }) && !ex) { try { if (W.nxBalloon) W.nxBalloon('Growth', String(msg).slice(0, 140), 4000); } catch (e) {} }
        };
        A11Y.gundam.__gdCoach = true;
      }
      if (typeof A11Y.read === 'function' && !A11Y.read.__gd) {
        var orig = A11Y.read;
        var rd = function () { if (Snd.muted) { toast('Sound is off. Turn it on with the speaker button in the tray.'); return; } return orig.apply(A11Y, arguments); };
        rd.__gd = true; A11Y.read = rd;
      }
    } catch (e) {}
  };
  hookA11y();

  /* ---------- tray: master mute ---------- */
  var hookTray = function () { var v = D.getElementById('nx-tr-vol'); if (v && !v.__gdMute) Snd.bindMuteButton(v); };
  /* the theme hid the speaker on phones; the master mute must be reachable there too */
  try { var cs = D.createElement('style'); cs.id = 'nx-v121ux-css'; cs.textContent = 'body.nx-mobile #nx-tr-vol{display:inline-flex!important;align-items:center;justify-content:center;min-width:32px;min-height:32px}'; (D.head || D.documentElement).appendChild(cs); } catch (e) {}
  Snd.onChange(function (st) { if (st.muted) Snd.stopSpeech(); });

  /* ---------- Tools menu + Accessibility: spoken guide on/off ---------- */
  W.nxSpeechToggle = function () { var on = Snd.speech(); toast(on ? 'Spoken guide on' : 'Spoken guide off'); if (on) Snd.speak('Spoken guide on.', { explicit: true }); return on; };

  /* ---------- Start button ---------- */
  var START_RE = /^\s*tgM\(\)\s*;?\s*$/;
  var bound = [];
  var garden = function () { try { return !!(W.NXS && W.NXS.mode === 'garden'); } catch (e) { return false; } };
  var menuEl = function () { return garden() ? $('#nxs-menu') : $('#xm'); };
  var isOpen = function () { try { if (garden()) return !!(W.NXS && W.NXS.isOpen) || vis($('#nxs-menu')); } catch (e) {} return vis($('#xm')); };
  var open = function () {
    if (garden() && W.nxsOpen) { W.nxsOpen(); return; }
    if (vis($('#xm'))) return;
    if (W.nxEraStart) { W.nxEraStart(); return; }
    var xm = $('#xm'); if (xm) xm.style.display = 'block';
  };
  var close = function () { try { W.nxsClose && W.nxsClose(); } catch (e) {} try { W.nxCloseStart && W.nxCloseStart(); } catch (e) {} var xm = $('#xm'); if (xm && xm.style.display === 'block') xm.style.display = 'none'; };
  var hookStart = function () {
    [].slice.call(D.querySelectorAll('button[onclick], [data-nx-start]')).forEach(function (b) {
      if (b.__gdStart || b.closest('#xm') || b.closest('#nxs-menu')) return;
      var oc = b.getAttribute('onclick') || '';
      if (!b.hasAttribute('data-nx-start') && !START_RE.test(oc)) return;
      b.__gdStart = true; b.setAttribute('data-nx-start', '1'); b.removeAttribute('onclick');
      bound.push(G.StartMenu.bind(b, menuEl, {
        open: open, close: close, isOpen: isOpen, zIndex: 80,
        above: ['#xw', '.nxs-root', '.owv-root', 'footer[data-nx-taskbar]', '#nx-shop-host'],
        onToggle: function (o) { if (o) [].slice.call(D.querySelectorAll('.nx-balloon')).forEach(function (b) { b.remove(); }); },
        keepOpen: function (t) { return !!(t.closest && (t.closest('.nxs-sub') || t.closest('.nxs-dlg') || t.closest('#all-progs-menu'))); }
      }));
    });
  };
  /* Ctrl+Esc and the Windows key still use nxEraStart; keep aria-expanded right for them too */
  var run = function () { hookStart(); hookTray(); hookA11y(); };
  run();
  if (D.readyState !== 'complete') W.addEventListener('load', run);
  setTimeout(run, 1500);
})();

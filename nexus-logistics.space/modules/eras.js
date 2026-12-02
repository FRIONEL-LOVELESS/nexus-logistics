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
      '<table><thead><tr><th>Name</th><th>Type</th><th>Size</th></tr></thead><tbody>' + (rows.length ? rows.map(r => "<tr class='f' data-n='" + esc(r.n) + "'><td>" + esc(r.n) + '</td><td>' + esc(r.kind) + '</td><td>' + (r.size === '' ? '' : r.size + ' B') + '</td></tr>').join('') : "<tr><td colspan='3' style='color:#666'>No items here yet. Files saved by Nexus Notepad, WordPad, Gero, Dewey and other apps appear here.</td></tr>") + '</tbody></table>' + prev + '</div></div>';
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

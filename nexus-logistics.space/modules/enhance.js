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
    [/\bAndroid\b/gi, 'Droid'], [/\bPlayStation\b/gi, 'PlayStatic'], [/\bPS3\b/g, 'PX3'], [/\bNexus Nexus\b/g, 'Nexus']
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

/* v121.js (Dec 4 2026) - Nexus Logistics Space v12.1 behavior fixes from the live feature audit.
   1. Window menu bar: real File / Programs / Shop / Mastery XP / Tools / Help drop-down menus (keyboard and touch).
   2. Toolbar: Back closes what is open, then goes back only when this visit has somewhere to go (else it is disabled);
      Home closes programs in place when you are already home; Folders shows or hides the task pane.
   3. Address bar: a real field. Go (or Enter) opens a program by name, follows a site address, or searches.
   4. Help and Support opens with its topic list. Start menu E-mail and Wayback items do what they say.
   5. Open APIs only on a visitor action: weather only after a click or when the weather program is opened;
      shop policies only when the shop is opened (works with the v12 kernel too). Works on v12 and v12.1 markup. */
(function () {
  var W = window, D = document;
  if (W.__nxV121) return; W.__nxV121 = true;
  var $ = function (s, r) { return (r || D).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var vis = function (e) { if (!e) return false; var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  var tell = function (t, x) { try { if (W.nxBalloon) W.nxBalloon(t, x, 4500); else if (W.nxToast) W.nxToast(t + ': ' + x); } catch (e) {} };
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var open = function (k) { try { W.openApp(k); } catch (e) {} };
  var folder = function (f) { try { if (W.nxOpenFolder) W.nxOpenFolder(f); else open('explorer'); } catch (e) {} };
  var winOpen = function () { return vis($('#xw')); };
  var closeAll = function () { try { for (var i = 0; i < 8 && winOpen(); i++) W.cls(); } catch (e) {} try { W.nxCloseStart && W.nxCloseStart(); W.nxsClose && W.nxsClose(); } catch (e) {} };

  /* ---------- CSS ---------- */
  var css = D.createElement('style'); css.id = 'nx-v121-css';
  css.textContent = [
    '.xpw-dd{position:fixed;z-index:70;min-width:210px;background:#fff;border:1px solid #808080;box-shadow:2px 2px 4px rgba(0,0,0,.35);padding:2px;font:11px Tahoma,Verdana,sans-serif;color:#000}',
    '.xpw-dd[hidden]{display:none}',
    '.xpw-dd button{display:flex;justify-content:space-between;gap:16px;width:100%;text-align:left;padding:4px 18px;border:0;background:none;color:#000;font:inherit;cursor:pointer;min-height:24px}',
    '.xpw-dd button:hover,.xpw-dd button:focus{background:#316ac5;color:#fff;outline:none}',
    '.xpw-dd button[aria-disabled=true]{color:#8d8d8d;cursor:default}',
    '.xpw-dd button[aria-disabled=true]:hover,.xpw-dd button[aria-disabled=true]:focus{background:#d4d0c8;color:#8d8d8d}',
    '.xpw-dd hr{border:0;border-top:1px solid #aca899;margin:2px 1px}',
    '.xpw-dd kbd{font:inherit;opacity:.7}',
    '.xpw-mb > button[aria-expanded=true]{background:#316ac5;color:#fff}',
    'body.nx-tp-off #nx-taskpane{display:none!important}',
    '.xpw-tb > button[aria-disabled=true]{opacity:.45;cursor:default}',
    '.xpw-tb > button[aria-pressed=true]{background:rgba(0,0,0,.08);box-shadow:inset 1px 1px 0 #aca899}',
    '.xpw-ad input#nx-addr{flex:1;min-width:0;border:1px solid #7f9db9;background:#fff;font:11px Tahoma,Verdana,sans-serif;padding:2px 4px;height:20px;color:#000}',
    'body.nx-mobile .xpw-ad input#nx-addr{height:32px;font-size:13px}'
  ].join('\n');
  (D.head || D.documentElement).appendChild(css);

  /* ---------- 5. API-on-need guards (also cover the v12 kernel/theme, which call these at load) ---------- */
  var gesture = function () { try { return !!(navigator.userActivation && navigator.userActivation.isActive); } catch (e) { return false; } };
  var guardWeather = function () {
    var G = W.GPS_WEATHER; if (!G || G.__v121) return; G.__v121 = true;
    var orig = G.refresh;
    G.refresh = function (geo) {
      var cur = ''; try { cur = (W.NXE && W.NXE.cur) || ''; } catch (e) {}
      var ok = geo === true || gesture() || W.__nxWxAllowed;
      if (!ok) {
        var st = D.getElementById('sb-w-status'), cd = D.getElementById('sb-w-cond');
        if (st && /READY|LOADING|LOCATING/.test(st.textContent)) st.textContent = 'READY';
        if (cd && /loading/i.test(cd.textContent)) cd.textContent = 'Condition: not loaded yet. Press Use my location or Full radar.';
        return Promise.resolve();
      }
      return orig.apply(G, arguments);
    };
  };
  guardWeather();
  var guardPolicies = function () {
    var V = W.nxV12; if (!V || V.__v121) return; V.__v121 = true;
    var orig = V.loadPolicies;
    if (typeof orig === 'function') V.loadPolicies = function () { if (!W.__owvOpened) return Promise.resolve(); return orig.apply(V, arguments); };
  };
  guardPolicies();
  /* opening the weather program or the shop by any route counts as the visitor's request */
  var wrapOpen = function () {
    if (!W.openApp || W.openApp.__v121) return;
    var o = W.openApp;
    var n = function (k) {
      if (k === 'weather' || k === 'moarzilla') { W.__nxWxAllowed = true; setTimeout(function () { W.__nxWxAllowed = false; }, 1500); }
      var r = o.apply(this, arguments);
      if (k === 'gemsh') setTimeout(helpTopics, 60);
      if (k === 'owakas') setTimeout(function () { try { W.nxV12 && W.nxV12.focusShop(); } catch (e) {} }, 60);
      return r;
    };
    n.__v121 = true; W.openApp = n;
    try { openApp = n; } catch (e) {}
  };

  /* ---------- 4. Help and Support starts with its topic list ---------- */
  var helpTopics = function () {
    var i = D.getElementById('gs-in'), go = D.getElementById('gs-go'), out = D.getElementById('gs-out');
    if (!i || !go || !out || out.getAttribute('data-nx-help')) return;
    out.setAttribute('data-nx-help', '1'); i.value = 'help'; go.click(); i.value = '';
    try { i.focus(); } catch (e) {}
  };

  /* ---------- 1. window menu bar drop-downs ---------- */
  var MENUS = {
    File: function () {
      var w = winOpen();
      return [['New Notepad document', function () { open('notepad'); }, 'Ctrl+N'], ['Open My Documents', function () { folder('documents'); }], ['Open an address\u2026', function () { var a = D.getElementById('nx-addr'); if (a) { a.focus(); a.select(); } }, 'Alt+D'], '-',
        ['Print this page\u2026', function () { W.print(); }, 'Ctrl+P'], '-',
        ['Close program', function () { try { W.cls(); } catch (e) {} }, 'Esc', !w], ['Close all programs', closeAll, '', !w]];
    },
    Programs: function () {
      return [['All Programs', function () { open('explorer'); }], ['Search programs\u2026', function () { W.nxSearch ? W.nxSearch() : open('explorer'); }, 'Ctrl+K'], '-',
        ['Games', function () { folder('games'); }], ['Internet', function () { folder('internet'); }], ['Documents and Office', function () { folder('documents'); }], ['Programs folder', function () { folder('programs'); }], ['Control Panel', function () { folder('control'); }], '-',
        ['Daily Post', function () { open('dailypost'); }], ['Internet Explorer', function () { open('ie'); }]];
    },
    Shop: function () {
      return [["Browse O'WAKA'S", function () { W.nxV12 && W.nxV12.focusShop(); }], ['View cart', function () { if (W.OWKVault) W.OWKVault.open().then(function () { W.NXShop && W.NXShop.openCart(); }); else if (W.nxshopCart) W.nxshopCart(); }], ['Checkout in this tab', function () { W.nxV12 && W.nxV12.checkoutHere(); }], '-',
        ['Store policies', function () { W.nxV12 && W.nxV12.focusShop(); setTimeout(function () { var p = D.getElementById('nx-shop-trust'); if (p) p.scrollIntoView({ block: 'nearest' }); }, 400); }], ['Contact the seller', function () { location.href = '/p/contact.html'; }]];
    },
    'Mastery XP': function () {
      return [['Open Mastery XP', function () { open('mastery'); }], ['Pi Spigot benchmark', function () { open('pibench'); }, '', !(W.APPS && W.APPS.pibench)], ['Gundam learning guide', function () { open('gundam'); }, '', !(W.APPS && W.APPS.gundam)]];
    },
    Tools: function () {
      var classic = lsGet('nx_startmenu') === 'classic';
      return [['Control Panel', function () { open('cpanel'); }], ['Personalize (Desktop Eras)', function () { open('nxpersonalize'); }], ['PC settings', function () { open('nxpcsettings'); }], ['Accessibility', function () { open('a11y'); }], '-',
        [(classic ? 'Use the Garden Start menu' : 'Use the classic Start menu'), function () { try { W.nxsSetMenu(classic ? 'garden' : 'classic'); } catch (e) {} }], ['Show the boot menu (BIOS)', function () { W.nxShowBios && W.nxShowBios(); }], [((W.Gundam && W.Gundam.Sound && W.Gundam.Sound.speechOn) ? 'Turn the spoken guide off' : 'Turn the spoken guide on'), function () { W.nxSpeechToggle && W.nxSpeechToggle(); }, '', !(W.Gundam && W.Gundam.Sound)], [((W.Gundam && W.Gundam.Sound && W.Gundam.Sound.muted) ? 'Turn sound on' : 'Mute all sound'), function () { if (W.Gundam && W.Gundam.Sound) { var m = W.Gundam.Sound.mute(); tell('Sound', m ? 'All sound is off.' : 'Sound is on.'); } }, '', !(W.Gundam && W.Gundam.Sound)], ['Show or hide the task pane', toggleFolders]];
    },
    Help: function () {
      return [['Help and Support', function () { open('gemsh'); }, 'F1'], ['Keyboard shortcuts', function () { W.nxAbout ? W.nxAbout() : open('gemsh'); }], '-', ['About Nexus Logistics', function () { location.href = '/p/about-us.html'; }], ['Contact us', function () { location.href = '/p/contact.html'; }], ['Privacy Policy', function () { location.href = '/p/privacy-policy.html'; }]];
    }
  };
  var dd = null, ddBtn = null;
  var closeMenu = function (back) { if (dd) dd.hidden = true; if (ddBtn) { ddBtn.setAttribute('aria-expanded', 'false'); if (back) try { ddBtn.focus(); } catch (e) {} } ddBtn = null; };
  var showMenu = function (btn) {
    var name = (btn.getAttribute('data-nx-menu') || '').trim(), fn = MENUS[name]; if (!fn) return;
    if (ddBtn === btn && dd && !dd.hidden) { closeMenu(); return; }
    closeMenu();
    if (!dd) { dd = D.createElement('div'); dd.className = 'xpw-dd'; dd.setAttribute('role', 'menu'); dd.hidden = true; D.body.appendChild(dd); dd.addEventListener('keydown', ddKey); }
    dd.setAttribute('aria-label', name + ' menu'); dd.innerHTML = '';
    fn().forEach(function (it) {
      if (it === '-') { dd.appendChild(D.createElement('hr')); return; }
      var b = D.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem');
      b.innerHTML = '<span></span>' + (it[2] ? '<kbd></kbd>' : ''); b.firstChild.textContent = it[0]; if (it[2]) b.lastChild.textContent = it[2];
      if (it[3]) b.setAttribute('aria-disabled', 'true');
      b.addEventListener('click', function (e) { e.stopPropagation(); if (it[3]) return; closeMenu(); try { it[1](); } catch (er) {} });
      dd.appendChild(b);
    });
    var r = btn.getBoundingClientRect();
    dd.style.left = Math.max(0, Math.min(r.left, innerWidth - 220)) + 'px'; dd.style.top = (r.bottom) + 'px';
    dd.hidden = false; ddBtn = btn; btn.setAttribute('aria-expanded', 'true');
    var f = dd.querySelector('button:not([aria-disabled=true])'); if (f) f.focus();
  };
  var ddKey = function (e) {
    var items = $$('button', dd), i = items.indexOf(D.activeElement), mb = $$('.xpw-mb > button[data-nx-menu]'), j = mb.indexOf(ddBtn);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = mb[(j + (e.key === 'ArrowRight' ? 1 : mb.length - 1)) % mb.length]; if (n) showMenu(n); }
    else if (e.key === 'Tab') closeMenu();
  };
  D.addEventListener('mousedown', function (e) { if (dd && !dd.hidden && !dd.contains(e.target) && !(ddBtn && ddBtn.contains(e.target))) closeMenu(); }, true);
  W.addEventListener('resize', function () { closeMenu(); });
  var setupMenus = function () {
    $$('.xpw-mb > button').forEach(function (b) {
      var name = b.textContent.trim(); if (!MENUS[name] || b.getAttribute('data-nx-menu')) return;
      b.setAttribute('data-nx-menu', name); b.removeAttribute('onclick');
      b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); showMenu(b); });
      b.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); showMenu(b); } });
    });
  };

  /* ---------- 2. toolbar ---------- */
  var visitDepth = function () { try { return +(sessionStorage.getItem('nx_depth') || 0); } catch (e) { return 0; } };
  try {
    var ref = D.referrer ? new URL(D.referrer) : null, same = ref && ref.host === location.host;
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    if (nav.type === 'back_forward') sessionStorage.setItem('nx_depth', String(Math.max(0, visitDepth() - 1)));
    else if (nav.type !== 'reload') sessionStorage.setItem('nx_depth', String(same ? visitDepth() + 1 : 0));
  } catch (e) {}
  var somethingOpen = function () { return vis($('.nx-ov')) || winOpen() || vis($('#xm')) || vis($('#nxs-menu')) || (dd && !dd.hidden); };
  var backBtn = null, foldBtn = null;
  var syncBack = function () { if (!backBtn) return; var can = somethingOpen() || visitDepth() > 0; backBtn.setAttribute('aria-disabled', String(!can)); backBtn.title = can ? 'Back' : 'Nothing to go back to yet'; };
  var goBack = function () {
    var ov = $$('.nx-ov').filter(vis).pop();
    if (ov) { var c = ov.querySelector('button'); ov.remove(); return; }
    if (dd && !dd.hidden) { closeMenu(); return; }
    if (vis($('#nxs-menu')) || vis($('#xm'))) { try { W.nxsClose && W.nxsClose(); W.nxCloseStart && W.nxCloseStart(); } catch (e) {} return; }
    if (winOpen()) { try { W.cls(); } catch (e) {} return; }
    if (visitDepth() > 0) { history.back(); return; }
    tell('Back', 'This is the first page of your visit, so there is nothing to go back to.');
  };
  var toggleFolders = function () {
    var off = !D.body.classList.contains('nx-tp-off');
    D.body.classList.toggle('nx-tp-off', off); lsSet('nx_tp', off ? 'off' : 'on');
    if (foldBtn) foldBtn.setAttribute('aria-pressed', String(!off));
  };
  var setupToolbar = function () {
    $$('.xpw-tb > button').forEach(function (b) {
      if (b.getAttribute('data-nx-tb')) return;
      var t = (b.getAttribute('aria-label') || b.textContent).trim();
      if (/Back/.test(t)) { backBtn = b; b.setAttribute('data-nx-tb', 'back'); b.removeAttribute('onclick'); b.addEventListener('click', function (e) { e.preventDefault(); goBack(); setTimeout(syncBack, 50); }); }
      else if (/Home/.test(t)) { b.setAttribute('data-nx-tb', 'home'); b.removeAttribute('onclick'); b.addEventListener('click', function (e) { e.preventDefault(); if (location.pathname === '/' && !location.search) { closeAll(); var ct = $('.xpw-ct'); if (ct) ct.scrollTop = 0; W.scrollTo(0, 0); syncBack(); } else location.href = '/'; }); }
      else if (/Folders/.test(t)) { foldBtn = b; b.setAttribute('data-nx-tb', 'folders'); b.removeAttribute('onclick'); b.setAttribute('aria-pressed', String(!D.body.classList.contains('nx-tp-off'))); b.title = 'Show or hide the task pane'; b.addEventListener('click', function (e) { e.preventDefault(); toggleFolders(); }); }
    });
    if (lsGet('nx_tp') === 'off' && !D.body.classList.contains('nx-mobile')) { D.body.classList.add('nx-tp-off'); if (foldBtn) foldBtn.setAttribute('aria-pressed', 'false'); }
    syncBack();
    D.addEventListener('click', function () { setTimeout(syncBack, 30); }, true);
    D.addEventListener('keyup', function () { setTimeout(syncBack, 30); }, true);
    var xw = $('#xw'); if (xw && W.MutationObserver) new MutationObserver(syncBack).observe(xw, { attributes: true, attributeFilter: ['style', 'class'] });
  };

  /* ---------- 3. address bar ---------- */
  var addrGo = function (raw) {
    var v = String(raw || '').trim(); if (!v) return;
    var site = /^(https?:\/\/)?(www\.)?nexuslogistics\.(space|life)(\/[^\s]*)?$/i.exec(v);
    if (site) { var host = 'https://www.nexuslogistics.' + site[3].toLowerCase(), path = site[4] || '/'; if (host === location.origin && path === location.pathname + location.search) { closeAll(); return; } location.href = host + path; return; }
    if (/^\/[^\s]*$/.test(v)) { location.href = v; return; }
    if (/^https?:\/\/\S+$/i.test(v) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(v)) { var u = /^https?:/i.test(v) ? v : 'https://' + v; var w = W.open(u, '_blank', 'noopener'); if (!w) location.href = u; return; }
    var apps = W.APPS || {}, low = v.toLowerCase(), key = Object.keys(apps).filter(function (k) { return k.toLowerCase() === low; })[0];
    if (!key && W.nxSearchApps) { var hits = W.nxSearchApps(low); if (hits.length && (hits.length === 1 || String((apps[hits[0]] || {}).t || '').toLowerCase().indexOf(low) === 0 || String((apps[hits[0]] || {}).l || '').toLowerCase().indexOf(low) === 0)) key = hits[0]; }
    if (key) { open(key); return; }
    if (W.nxSearch) W.nxSearch(v); else open('explorer');
  };
  var setupAddress = function () {
    var bar = $('.xpw-ad'); if (!bar || bar.getAttribute('data-nx-ad')) return; bar.setAttribute('data-nx-ad', '1');
    var inp = D.getElementById('nx-addr');
    if (!inp) {
      var f = bar.querySelector('.f');
      inp = D.createElement('input'); inp.id = 'nx-addr'; inp.type = 'text'; inp.setAttribute('aria-label', 'Address: type a program, a page of this site, or a web address');
      inp.autocomplete = 'off'; inp.spellcheck = false;
      if (f) f.parentNode.replaceChild(inp, f); else bar.insertBefore(inp, bar.querySelector('.go'));
    }
    inp.value = location.href;
    inp.addEventListener('focus', function () { try { inp.select(); } catch (e) {} });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addrGo(inp.value); } else if (e.key === 'Escape') { inp.value = location.href; inp.blur(); } });
    var go = bar.querySelector('.go');
    if (go) { go.removeAttribute('href'); go.setAttribute('role', 'button'); go.setAttribute('tabindex', '0'); go.setAttribute('aria-label', 'Go to the address'); go.addEventListener('click', function (e) { e.preventDefault(); addrGo(inp.value); }); go.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); addrGo(inp.value); } }); }
    D.addEventListener('keydown', function (e) { if (e.altKey && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); inp.focus(); } });
  };

  /* ---------- 4b. Start menu items that only alerted or opened the wrong program ---------- */
  var fixStart = function () {
    $$('#xm [onclick]').forEach(function (m) {
      var oc = m.getAttribute('onclick') || '', t = m.textContent || '';
      if (/alert\(\s*["']Nexus Mail/.test(oc)) { m.setAttribute('onclick', "nxCloseStart(); location.href='/p/contact.html'"); var s = m.querySelectorAll('div div'); if (s[1]) s[1].textContent = 'Write to Nexus Logistics'; }
      if (/Wayback/.test(t) && /openApp\(\s*["']moarzilla["']\)/.test(oc) && !/Moarzilla/.test(t)) m.setAttribute('onclick', "openApp('wayback'); nxCloseStart()");
    });
  };

  /* ---------- shop app entry: opens the vault in the task pane ---------- */
  var fixShopApp = function () {
    try {
      if (W.APPS && W.APPS.owakas) {
        W.APPS.owakas.h = "<div style='padding:16px;font:13px Tahoma,sans-serif;line-height:1.5'><b>O'WAKA'S</b> is in the task pane on the left of the Nexus Logistics Space window (on phones, at the top of the page).<br><br><button class='nx-btn' type='button' onclick='cls(); nxV12.focusShop()'>Open the shop</button> <button class='nx-btn' type='button' onclick='cls(); NXShop.openCart()'>Open cart</button></div>";
        W.APPS.owakas.mount = function () {};
      }
    } catch (e) {}
  };

  var boot = function () {
    [wrapOpen, guardWeather, guardPolicies, setupMenus, setupToolbar, setupAddress, fixStart, fixShopApp].forEach(function (f) { try { f(); } catch (e) { try { console.warn('v12.1 step', e); } catch (_) {} } });
    D.addEventListener('keydown', function (e) { if (e.key === 'F1' && !e.ctrlKey && !e.altKey) { e.preventDefault(); open('gemsh'); } });
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
  /* enhance re-wraps openApp after boot; re-check on load */
  W.addEventListener('load', function () { try { wrapOpen(); fixStart(); } catch (e) {} });
})();

/* owkvault.js 1.0 (Dec 4 2026) - O'WAKA'S "item vault" view, shared by .space (nxshop) and .life (owakas-inpage 1.3).
   Look: A.L.U.C.A.R.D. dashboard styling (velvet panels, gold Cinzel-style headings, Explorer tree, crest, KPI tiles,
   section bars with pills, offer-card grid). Layout: a JRPG-style item menu: compartments on the left, item rows with
   quantity counters and a hand cursor, a detail pane for the selected item. Styling only: no game art, no logos.
   Network rule: nothing is fetched until the visitor opens the vault (button, search box, compartment, Shop menu).
   Products are then cached in sessionStorage for 30 minutes, so later pages in the same visit open with no call.
   Uses window.NXShop (store, add to cart, cart sheet, checkout, product dialog). Fonts: local fallbacks only. */
(function () {
  if (window.OWKVault) return;
  var CACHE_KEY = 'owk_vault_products_v1', CACHE_MS = 30 * 60 * 1000;
  var COMPS = [
    { id: 'key', label: 'Key Items', ico: '\u2726', hint: 'Featured picks and deals' },
    { id: 'tech', label: 'Tech & Gaming', ico: '\u2318', groups: ['car-tech', 'game-gear'], hint: 'Dash gear, chargers, wheels and sticks' },
    { id: 'bat', label: 'Batteries', ico: '\u26A1', groups: ['car-batteries'], hint: '12V, 24V, 36V and 48V lithium packs' },
    { id: 'alt', label: 'Alternators', ico: '\u2699', groups: ['alternators'], hint: 'Direct-fit charging alternators' },
    { id: 'seat', label: 'Seating', ico: '\u2742', groups: ['car-seating'], hint: 'Covers, cushions and organizers' }
  ];
  var views = [];
  function S() { return window.NXShop || window.OWKShop || null; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(m) {
    if (!m) return '';
    var n = +m.amount, cc = m.currencyCode || 'USD';
    try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cc }).format(n) + ' ' + cc; } catch (e) { return '$' + n.toFixed(2) + ' ' + cc; }
  }
  function altOf(p) {
    var d = String((p && p.description) || '').replace(/\s+/g, ' ').trim(), t = String((p && p.title) || 'Product');
    var s = t + (d ? '. ' + d : '');
    if (s.length > 125) { s = s.slice(0, 124); var k = s.lastIndexOf(' '); s = (k > 80 ? s.slice(0, k) : s) + '\u2026'; }
    return s;
  }
  function imgUrl(u, w) { if (!u) return ''; return u + (u.indexOf('?') < 0 ? '?' : '&') + 'width=' + w; }
  function groupOfFallback(p) {
    var t = (p.title || '') + ' ' + (p.productType || '');
    if (/\balternator/i.test(t)) return 'alternators';
    if (/\bgam(e|ing)\b|joystick|controller|racing wheel|fight(ing)? stick/i.test(t)) return 'game-gear';
    if (/\bseat(s|ing)?\b|backseat|seat cover|cushion|lumbar|headrest/i.test(t)) return 'car-seating';
    if (/\bbatter(y|ies)\b/i.test(t) && !/jump|\bstarter\b|power bank/i.test(t)) return 'car-batteries';
    return 'car-tech';
  }
  function cacheGet() { try { var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null'); if (c && c.t > Date.now() - CACHE_MS && c.p && c.p.length) return c.p; } catch (e) {} return null; }
  function cachePut(p) { try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), p: p })); } catch (e) {} }
  var loading = null, cartTried = false;
  /* the saved cart (id in localStorage) is read from Shopify only after a visitor action */
  function ensureCart() {
    var A = S(); if (!A || !A.store || !A.store.loadCart || cartTried) return Promise.resolve(A && A.store && A.store.cart);
    cartTried = true; return Promise.resolve(A.store.loadCart()).catch(function () { return null; });
  }
  /* the one place that may call the Storefront API for products (and the saved cart): only from a visitor action */
  function ensure(user) {
    var A = S(); if (!A || !A.store) return Promise.resolve(false);
    var st = A.store;
    if (st.status === 'ready' && st.products.length) { if (user) ensureCart(); return Promise.resolve(true); }
    if (loading) return loading;
    var c = cacheGet();
    if (c) {
      c.forEach(function (p) { if (!p._g) p._g = st.groupOf ? st.groupOf(p) : groupOfFallback(p); });
      st.products = c; st.status = 'ready'; st.emit('products');
      if (user) ensureCart();
      return Promise.resolve(true);
    }
    loading = Promise.resolve(st.load()).then(function (ok) {
      loading = null;
      if (ok && st.products.length) cachePut(st.products);
      ensureCart();
      return !!ok;
    }, function () { loading = null; return false; });
    return loading;
  }
  /* store policies (kernel on .space) are fetched together with the products, never on a timer */
  function afterOpen() { window.__owvOpened = true; try { if (window.nxV12 && typeof window.nxV12.loadPolicies === 'function') window.nxV12.loadPolicies(); } catch (e) {} }

  var CSS = [
    '.owv{--owv-bg:#07060d;--owv-velvet:#0e0c1a;--owv-chamber:#151226;--owv-border:#2d254d;--owv-crimson:#be123c;--owv-gold:#d4af37;--owv-violet:#9d4edd;--owv-cyan:#38bdf8;--owv-ivory:#f1effa;--owv-silver:#a8a2c4;--owv-ash:#8e88ad;--owv-blue:#1e3a8a;',
    '--owv-serif:Cinzel,"Trajan Pro","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;--owv-sans:Inter,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--owv-mono:"JetBrains Mono","DejaVu Sans Mono",Consolas,"Lucida Console",monospace;',
    'font:12px/1.4 var(--owv-sans);color:var(--owv-ivory);background:linear-gradient(160deg,#0b0914,#110e20);border:1px solid var(--owv-border);border-radius:10px;overflow:hidden;box-shadow:0 6px 22px rgba(0,0,0,.45);text-align:left;position:relative}',
    '.owv *{box-sizing:border-box}',
    '.owv button{font:inherit;color:inherit;cursor:pointer}',
    '.owv .owv-bar{background:linear-gradient(90deg,var(--owv-blue),#312e81);color:#fff;padding:5px 8px;display:flex;justify-content:space-between;align-items:center;gap:6px;font:600 11px var(--owv-sans)}',
    '.owv .owv-path{background:#121726;color:var(--owv-silver);padding:4px 8px;border-bottom:1px solid #262c4a;font:11px var(--owv-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.owv .owv-crest{display:flex;align-items:center;gap:10px;padding:10px 10px 8px;border-bottom:1px solid var(--owv-border)}',
    '.owv .owv-shield{width:34px;height:40px;flex:none;display:grid;place-items:center;font:700 17px var(--owv-serif);color:#1a1208;background:linear-gradient(160deg,#f4dd8a,var(--owv-gold) 55%,#8c6d12);clip-path:polygon(50% 0,100% 14%,100% 58%,50% 100%,0 58%,0 14%)}',
    '.owv .owv-ttl{font:700 16px var(--owv-serif);letter-spacing:.06em;color:var(--owv-gold);line-height:1.1}',
    '.owv .owv-sub{font:10px var(--owv-mono);color:var(--owv-ash);letter-spacing:.04em}',
    '.owv .owv-cartb{margin-left:auto;display:flex;align-items:center;gap:6px;background:rgba(56,189,248,.1);border:1px solid rgba(56,189,248,.45);color:var(--owv-cyan);border-radius:14px;padding:5px 10px;font:600 11px var(--owv-mono);min-height:32px}',
    '.owv .owv-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:8px 10px}',
    '.owv .owv-kpi{background:var(--owv-velvet);border:1px solid var(--owv-border);border-left:3px solid var(--owv-gold);border-radius:6px;padding:5px 6px;min-width:0}',
    '.owv .owv-kpi b{display:block;font:700 14px var(--owv-serif);color:var(--owv-gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.owv .owv-kpi span{font:9px var(--owv-mono);color:var(--owv-silver);text-transform:uppercase;letter-spacing:.05em}',
    '.owv .owv-q{display:flex;gap:6px;padding:0 10px 8px}',
    '.owv .owv-q input{flex:1;min-width:0;background:#0b0a16;border:1px solid var(--owv-border);border-radius:6px;color:var(--owv-ivory);padding:7px 9px;font:12px var(--owv-sans);min-height:34px}',
    '.owv .owv-q input:focus{outline:2px solid var(--owv-cyan);outline-offset:1px}',
    '.owv .owv-main{display:grid;grid-template-columns:118px 1fr;min-height:260px;border-top:1px solid var(--owv-border)}',
    '.owv .owv-tree{background:linear-gradient(#0b0914,#110e20);border-right:1px solid var(--owv-border);padding:6px 4px;font:11px var(--owv-mono)}',
    '.owv .owv-root{color:var(--owv-gold);padding:3px 6px;font-weight:700}',
    '.owv .owv-sublist{padding-left:8px;border-left:1px dashed #2e365c;margin-left:8px}',
    '.owv .owv-comp{display:flex;align-items:center;gap:5px;width:100%;background:none;border:0;border-radius:4px;padding:6px 4px;color:var(--owv-silver);text-align:left;min-height:32px;position:relative}',
    '.owv .owv-comp .n{margin-left:auto;font-size:10px;color:var(--owv-ash)}',
    '.owv .owv-comp:hover,.owv .owv-comp.on{background:rgba(56,189,248,.14);color:var(--owv-ivory)}',
    '.owv .owv-comp.on{box-shadow:inset 2px 0 0 var(--owv-gold)}',
    '.owv .owv-hand{position:absolute;left:-14px;font-size:14px;color:#fff;text-shadow:0 0 4px var(--owv-cyan);pointer-events:none;animation:owv-bob 1s ease-in-out infinite}',
    '@keyframes owv-bob{50%{transform:translateX(-3px)}}',
    '.owv .owv-pane{min-width:0;display:flex;flex-direction:column}',
    '.owv .owv-sec{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding:7px 8px;border-bottom:1px solid var(--owv-border)}',
    '.owv .owv-sec h3{margin:0;font:700 13px var(--owv-serif);color:var(--owv-ivory);letter-spacing:.04em}',
    '.owv .owv-pill{font:10px var(--owv-mono);background:rgba(56,189,248,.1);color:var(--owv-cyan);border:1px solid rgba(56,189,248,.4);padding:2px 8px;border-radius:12px}',
    '.owv .owv-pill.g{background:rgba(212,175,55,.12);color:var(--owv-gold);border-color:rgba(212,175,55,.45)}',
    '.owv .owv-list{list-style:none;margin:0;padding:4px 4px 4px 18px;max-height:236px;overflow:auto;outline:none}',
    '.owv .owv-it{position:relative;display:flex;align-items:center;gap:6px;width:100%;background:none;border:0;border-bottom:1px solid rgba(45,37,77,.6);padding:6px 4px;text-align:left;color:var(--owv-silver);min-height:34px}',
    '.owv .owv-it .t{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.owv .owv-it .c{font:11px var(--owv-mono);color:var(--owv-ash);flex:none}',
    '.owv .owv-it .c.has{color:var(--owv-gold)}',
    '.owv .owv-it .p{font:11px var(--owv-mono);color:var(--owv-cyan);flex:none}',
    '.owv .owv-it.on,.owv .owv-it:hover{background:rgba(56,189,248,.12);color:var(--owv-ivory)}',
    '.owv .owv-offers{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px;padding:6px 8px}',
    '.owv .owv-offer{background:linear-gradient(145deg,var(--owv-velvet),var(--owv-chamber));border:1px solid var(--owv-border);border-top:2px solid var(--owv-crimson);border-radius:8px;padding:6px;text-align:left;color:var(--owv-silver);min-height:44px}',
    '.owv .owv-offer b{display:block;font:700 11px var(--owv-serif);color:var(--owv-cyan);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.owv .owv-offer.on{outline:2px solid var(--owv-gold)}',
    '.owv .owv-det{border-top:1px solid var(--owv-border);background:var(--owv-velvet);padding:8px;display:grid;grid-template-columns:72px 1fr;gap:8px;align-items:start}',
    '.owv .owv-det img{width:72px;height:72px;object-fit:cover;border-radius:6px;border:1px solid var(--owv-border);background:#000}',
    '.owv .owv-det h4{margin:0 0 2px;font:700 12px var(--owv-serif);color:var(--owv-ivory)}',
    '.owv .owv-det .pr{font:700 12px var(--owv-mono);color:var(--owv-gold)}',
    '.owv .owv-det .pr s{color:var(--owv-ash);font-weight:400;margin-left:4px}',
    '.owv .owv-det .ds{grid-column:1/-1;margin:0;color:var(--owv-silver);font-size:11px;border-top:1px dashed var(--owv-border);padding-top:6px}',
    '.owv .owv-acts{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
    '.owv .owv-acts select{background:#0b0a16;color:var(--owv-ivory);border:1px solid var(--owv-border);border-radius:6px;padding:5px;max-width:100%;min-height:32px}',
    '.owv .owv-stp{display:flex;align-items:center;border:1px solid var(--owv-border);border-radius:6px}',
    '.owv .owv-stp button{background:none;border:0;width:30px;min-height:32px;color:var(--owv-cyan)}',
    '.owv .owv-stp output{min-width:22px;text-align:center;font:12px var(--owv-mono)}',
    '.owv .owv-btn{background:linear-gradient(180deg,#d4af37,#9c7d1b);color:#140f02;border:0;border-radius:6px;padding:7px 12px;font:700 11px var(--owv-sans);letter-spacing:.04em;min-height:32px}',
    '.owv .owv-btn.alt{background:rgba(56,189,248,.1);color:var(--owv-cyan);border:1px solid rgba(56,189,248,.45)}',
    '.owv .owv-btn[disabled]{opacity:.5;cursor:default}',
    '.owv .owv-help{padding:6px 10px;border-top:1px solid var(--owv-border);font:10px var(--owv-mono);color:var(--owv-ash);background:#0b0914}',
    '.owv .owv-closed{padding:12px 10px 14px;display:grid;gap:8px}',
    '.owv .owv-closed p{margin:0;color:var(--owv-silver)}',
    '.owv .owv-closed .owv-btn{width:100%;font-size:13px;min-height:40px}',
    '.owv .owv-msg{padding:16px 10px;color:var(--owv-silver);text-align:center}',
    '.owv .owv-live{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}',
    '.owv.owv-narrow .owv-main{grid-template-columns:1fr}',
    '.owv.owv-narrow .owv-tree{border-right:0;border-bottom:1px solid var(--owv-border);padding:4px 6px}',
    '.owv.owv-narrow .owv-root{display:none}',
    '.owv.owv-narrow .owv-sublist{display:flex;flex-wrap:wrap;gap:2px;padding:0;border:0;margin:0}',
    '.owv.owv-narrow .owv-comp{width:auto;flex:1 1 45%;font-size:10px;padding:5px 6px 5px 16px;justify-content:flex-start}',
    '.owv.owv-narrow .owv-hand{left:1px}',
    '.owv.owv-narrow .owv-list{max-height:220px}',
    '.owv.owv-narrow .owv-kpis{grid-template-columns:repeat(2,1fr)}',
    '.owv.owv-wide .owv-main{grid-template-columns:170px 1fr}',
    '.owv.owv-wide .owv-list{max-height:380px}',
    '.owv :focus-visible{outline:2px solid var(--owv-cyan);outline-offset:1px}',
    '@media (prefers-reduced-motion:reduce){.owv .owv-hand{animation:none}}',
    'html.nxu-reduced .owv .owv-hand{animation:none}'
  ].join('\n');
  function injectCss() {
    if (document.getElementById('owv-css')) return;
    var s = document.createElement('style'); s.id = 'owv-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s);
  }

  function Vault(host, opts) {
    this.host = host; this.opts = opts || {}; this.comp = 'key'; this.sel = 0; this.focusCol = 'items'; this.q = ''; this.qty = 1; this.isOpen = false;
    this.root = document.createElement('section');
    this.root.className = 'owv'; this.root.setAttribute('aria-label', "O'WAKA'S shop");
    host.innerHTML = ''; host.appendChild(this.root); host.style.height = 'auto'; host.style.maxHeight = 'none'; host.style.overflow = 'visible';
    var self = this;
    this.root.addEventListener('keydown', function (e) { self.onKey(e); });
    try { if (window.ResizeObserver) new ResizeObserver(function () { self.size(); }).observe(host); } catch (e) {}
    this.size();
    var A = S(); if (A && A.store && A.store.on) A.store.on(function (what) { if (self.isOpen && (what === 'products' || what === 'cart' || what === 'busy')) self.render(); });
    if (cacheGet()) this.open(true, true); else this.renderClosed();
  }
  Vault.prototype.size = function () {
    var w = this.host.clientWidth || 300;
    this.root.classList.toggle('owv-narrow', w < 360); this.root.classList.toggle('owv-wide', w >= 640);
  };
  Vault.prototype.head = function (count, cartN) {
    return "<div class='owv-bar'><span>O'WAKA'S \u00B7 Item Vault</span><span class='owv-sub' style='color:#c7d2fe'>Shopify secure checkout</span></div>" +
      "<div class='owv-crest'><div class='owv-shield' aria-hidden='true'>O</div><div><div class='owv-ttl'>O'WAKA'S</div><div class='owv-sub'>Nexus Logistics traveling merchant</div></div>" +
      "<button type='button' class='owv-cartb' data-a='cart' aria-label='Cart, " + cartN + " items'>\uD83D\uDED2 <span>" + cartN + '</span></button></div>';
  };
  Vault.prototype.renderClosed = function () {
    this.isOpen = false;
    this.root.innerHTML = this.head(0, 0) +
      "<div class='owv-q'><input type='search' aria-label=\"Search O'WAKA'S\" placeholder='Search the vault (opens the shop)' data-a='q'></div>" +
      "<div class='owv-closed'><p>Car batteries, alternators, seating and tech &amp; gaming gear. Prices in US dollars (USD); checkout on Shopify.</p>" +
      "<button type='button' class='owv-btn' data-a='open'>\u261E Open the item vault</button>" +
      "<p class='owv-sub'>The catalog loads only when you open it.</p></div><div class='owv-live' aria-live='polite'></div>";
    this.bind();
  };
  Vault.prototype.open = function (quiet, restore) {
    var self = this;
    if (!restore) ensureCart();
    if (this.isOpen && S() && S().store.status === 'ready') { return Promise.resolve(true); }
    this.isOpen = true;
    if (!(S() && S().store.status === 'ready')) this.root.innerHTML = this.head(0, 0) + "<div class='owv-msg' role='status'>\u23F3 Opening the vault\u2026</div>";
    if (!restore) afterOpen();
    return ensure(!restore).then(function (ok) { self.render(); if (!quiet) self.say(ok ? 'Vault open. Use the arrow keys or tap to choose an item.' : 'The shop is offline right now.'); return ok; });
  };
  Vault.prototype.say = function (t) { var l = this.root.querySelector('.owv-live'); if (l) { l.textContent = ''; l.textContent = t; } };
  Vault.prototype.products = function () { var A = S(); return (A && A.store && A.store.products) || []; };
  Vault.prototype.inComp = function (id) {
    var all = this.products(), c = COMPS.filter(function (x) { return x.id === id; })[0];
    if (id === 'key') {
      var picks = all.filter(function (p) { var ca = p.compareAtPriceRange && p.compareAtPriceRange.minVariantPrice, pr = p.priceRange && p.priceRange.minVariantPrice; return ca && pr && +ca.amount > +pr.amount; });
      var seen = {};
      all.forEach(function (p) { if (!seen[p._g]) { seen[p._g] = 1; if (picks.indexOf(p) < 0) picks.push(p); } });
      return picks.slice(0, 8);
    }
    return all.filter(function (p) { return c && c.groups.indexOf(p._g || groupOfFallback(p)) > -1; });
  };
  Vault.prototype.items = function () {
    var q = this.q.trim().toLowerCase();
    if (q) return this.products().filter(function (p) { return ((p.title || '') + ' ' + (p.productType || '') + ' ' + (p.description || '')).toLowerCase().indexOf(q) > -1; });
    return this.inComp(this.comp);
  };
  Vault.prototype.inCart = function (p) {
    var A = S(), c = A && A.store && A.store.cart, n = 0; if (!c || !c.lines) return 0;
    var ids = ((p.variants && p.variants.nodes) || []).map(function (v) { return v.id; });
    (c.lines.nodes || []).forEach(function (l) { if (l.merchandise && ids.indexOf(l.merchandise.id) > -1) n += l.quantity; });
    return n;
  };
  Vault.prototype.render = function () {
    var A = S(), st = A && A.store; if (!st) return;
    if (st.status !== 'ready') {
      if (st.status === 'loading' || loading) { this.root.innerHTML = this.head(0, 0) + "<div class='owv-msg' role='status'>\u23F3 Opening the vault\u2026</div>"; return; }
      this.root.innerHTML = this.head(0, 0) + "<div class='owv-msg' role='alert'>The shop is offline right now" + (st.error ? ' (' + esc(st.error) + ')' : '') + ".<br><button type='button' class='owv-btn alt' data-a='retry' style='margin-top:8px'>Try again</button></div>";
      this.bind(); return;
    }
    var self = this, all = this.products(), items = this.items(), cartN = st.count ? st.count() : 0;
    if (this.sel >= items.length) this.sel = Math.max(0, items.length - 1);
    var sub = st.cart && st.cart.cost && st.cart.cost.subtotalAmount ? money(st.cart.cost.subtotalAmount) : '$0.00 USD';
    var comp = COMPS.filter(function (c) { return c.id === self.comp; })[0];
    var h = this.head(all.length, cartN);
    h += "<div class='owv-kpis'><div class='owv-kpi'><b>" + all.length + "</b><span>Items</span></div><div class='owv-kpi'><b>" + COMPS.length + "</b><span>Compartments</span></div><div class='owv-kpi'><b>" + cartN + "</b><span>In cart</span></div><div class='owv-kpi'><b title='" + esc(sub) + "'>" + esc(sub.replace(' USD', '')) + '</b><span>Subtotal USD</span></div></div>';
    h += "<div class='owv-q'><input type='search' aria-label=\"Search O'WAKA'S\" placeholder='Search all 52 items' data-a='q' value='" + esc(this.q) + "'></div>";
    h += "<div class='owv-path'>NX:\\O'WAKA'S\\" + esc(this.q ? 'Search' : comp.label) + '</div>';
    h += "<div class='owv-main'><nav class='owv-tree' aria-label='Compartments'><div class='owv-root'>\u25BE O'WAKA'S</div><div class='owv-sublist' role='tablist' aria-orientation='vertical'>";
    COMPS.forEach(function (c) {
      var on = !self.q && c.id === self.comp, n = self.inComp(c.id).length;
      h += "<button type='button' role='tab' class='owv-comp" + (on ? ' on' : '') + "' data-comp='" + c.id + "' aria-selected='" + on + "' tabindex='" + (on ? 0 : -1) + "'>" + (on && self.focusCol === 'comps' ? "<span class='owv-hand' aria-hidden='true'>\u261E</span>" : '') + "<span aria-hidden='true'>" + c.ico + '</span>' + esc(c.label) + "<span class='n'>" + n + '</span></button>';
    });
    h += '</div></nav><div class="owv-pane">';
    h += "<div class='owv-sec'><h3>" + esc(this.q ? 'Search: ' + this.q : comp.label) + "</h3><span><span class='owv-pill'>" + items.length + " items</span> <span class='owv-pill g'>" + esc(this.q ? 'all compartments' : comp.hint) + '</span></span></div>';
    if (!this.q && this.comp === 'key') {
      h += "<div class='owv-offers' role='listbox' aria-label='Key items'>";
      items.forEach(function (p, i) { var pr = p.priceRange && p.priceRange.minVariantPrice; h += "<button type='button' role='option' class='owv-offer" + (i === self.sel ? ' on' : '') + "' data-i='" + i + "' aria-selected='" + (i === self.sel) + "'><b>" + esc(p.title) + '</b>' + esc(money(pr)) + '</button>'; });
      h += '</div>';
    } else {
      h += "<ul class='owv-list' role='listbox' aria-label='" + esc(this.q ? 'Search results' : comp.label) + "'>";
      if (!items.length) h += "<li class='owv-msg'>No items match \u201C" + esc(this.q) + '\u201D. Try another word.</li>';
      items.forEach(function (p, i) {
        var pr = p.priceRange && p.priceRange.minVariantPrice, n = self.inCart(p);
        h += "<li><button type='button' role='option' class='owv-it" + (i === self.sel ? ' on' : '') + "' data-i='" + i + "' aria-selected='" + (i === self.sel) + "'>" + (i === self.sel && self.focusCol === 'items' ? "<span class='owv-hand' aria-hidden='true'>\u261E</span>" : '') + "<span class='t'>" + esc(p.title) + "</span><span class='p'>" + esc(money(pr).replace(' USD', '')) + "</span><span class='c" + (n ? ' has' : '') + "' aria-label='" + n + " in cart'>\u00D7" + (n < 10 ? '0' : '') + n + '</span></button></li>';
      });
      h += '</ul>';
    }
    h += this.detail(items[this.sel]) + '</div></div>';
    h += "<div class='owv-help'>\u2191\u2193 choose \u00B7 \u2190\u2192 compartments \u00B7 Enter add to cart \u00B7 Esc back \u00B7 type to search</div><div class='owv-live' aria-live='polite'></div>";
    var had = document.activeElement && this.root.contains(document.activeElement) ? (document.activeElement.getAttribute('data-a') || (document.activeElement.getAttribute('data-comp') ? 'comp' : (document.activeElement.getAttribute('data-i') != null ? 'item' : ''))) : '';
    this.root.innerHTML = h; this.bind();
    if (had === 'q') { var qi = this.root.querySelector('[data-a=q]'); qi.focus(); try { qi.setSelectionRange(qi.value.length, qi.value.length); } catch (e) {} }
    else if (had === 'comp') { var cb = this.root.querySelector('.owv-comp.on'); if (cb) cb.focus(); }
    else if (had === 'item') { var ib = this.root.querySelector('[data-i="' + this.sel + '"]'); if (ib) { ib.focus(); try { ib.scrollIntoView({ block: 'nearest' }); } catch (e) {} } }
  };
  Vault.prototype.variant = function (p) {
    var vs = (p.variants && p.variants.nodes) || [];
    var id = this.vsel && this.vsel[p.id];
    return vs.filter(function (v) { return v.id === id; })[0] || vs.filter(function (v) { return v.availableForSale; })[0] || vs[0] || null;
  };
  Vault.prototype.detail = function (p) {
    if (!p) return "<div class='owv-det'><p class='ds'>Choose an item to see its details.</p></div>";
    var v = this.variant(p), vs = (p.variants && p.variants.nodes) || [];
    var im = (v && v.image) || p.featuredImage || ((p.images && p.images.nodes) || [])[0];
    var price = v ? v.price : (p.priceRange && p.priceRange.minVariantPrice), was = v && v.compareAtPrice && +v.compareAtPrice.amount > +v.price.amount ? v.compareAtPrice : null;
    var d = String(p.description || '').replace(/\s+/g, ' ').trim(); if (d.length > 220) d = d.slice(0, 219) + '\u2026';
    var h = "<div class='owv-det' aria-label='Selected item'>" + (im ? "<img src='" + esc(imgUrl(im.url, 160)) + "' alt='" + esc(im.altText || altOf(p)) + "' loading='lazy' width='72' height='72'>" : '<span></span>') +
      '<div><h4>' + esc(p.title) + "</h4><div class='pr'>" + esc(money(price)) + (was ? '<s>' + esc(money(was)) + '</s>' : '') + '</div>' + (v && !v.availableForSale ? "<div class='owv-sub'>Sold out</div>" : '') + '</div>';
    if (d) h += "<p class='ds'>" + esc(d) + '</p>';
    h += "<div class='owv-acts'>";
    if (vs.length > 1) h += "<select data-a='variant' aria-label='Option'>" + vs.map(function (x) { return "<option value='" + esc(x.id) + "'" + (v && x.id === v.id ? ' selected' : '') + (x.availableForSale ? '' : ' disabled') + '>' + esc(x.title) + ' \u2014 ' + esc(money(x.price)) + '</option>'; }).join('') + '</select>';
    h += "<span class='owv-stp'><button type='button' data-a='minus' aria-label='One less'>\u2212</button><output aria-label='Quantity'>" + this.qty + "</output><button type='button' data-a='plus' aria-label='One more'>+</button></span>";
    h += "<button type='button' class='owv-btn' data-a='add'" + (v && v.availableForSale && !(S().store.busy) ? '' : ' disabled') + '>Add to cart</button>';
    h += "<button type='button' class='owv-btn alt' data-a='more'>Photos &amp; details</button>";
    if (S().store.count && S().store.count()) h += "<button type='button' class='owv-btn alt' data-a='checkout'>Checkout</button>";
    return h + '</div></div>';
  };
  Vault.prototype.bind = function () {
    var self = this, r = this.root;
    r.querySelectorAll('[data-a]').forEach(function (b) {
      var a = b.getAttribute('data-a');
      if (a === 'q') {
        b.addEventListener('focus', function () { if (!self.isOpen) self.open(); });
        b.addEventListener('input', function () { self.q = b.value; self.sel = 0; if (self.isOpen && S().store.status === 'ready') self.render(); });
        return;
      }
      if (a === 'variant') { b.addEventListener('change', function () { var it = self.items()[self.sel]; if (!it) return; self.vsel = self.vsel || {}; self.vsel[it.id] = b.value; self.render(); }); return; }
      b.addEventListener('click', function (e) { e.preventDefault(); self.act(a); });
    });
    r.querySelectorAll('[data-comp]').forEach(function (b) { b.addEventListener('click', function () { self.q = ''; self.comp = b.getAttribute('data-comp'); self.sel = 0; self.qty = 1; self.focusCol = 'comps'; if (!self.isOpen) self.open(); else self.render(); }); });
    r.querySelectorAll('[data-i]').forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-i'); var again = i === self.sel && self.focusCol === 'items'; self.sel = i; self.qty = 1; self.focusCol = 'items'; self.render(); if (again) { var add = self.root.querySelector('[data-a=add]'); if (add) add.focus(); } }); });
  };
  Vault.prototype.act = function (a) {
    var self = this, A = S(); if (!A) return;
    if (a === 'open' || a === 'retry') { if (a === 'retry') { A.store.status = 'idle'; } this.open(); return; }
    if (a === 'cart') { this.open().then(function () { return ensureCart(); }).then(function () { A.openCart(); }); return; }
    if (a === 'checkout') { A.checkout(); return; }
    var p = this.items()[this.sel]; if (!p) return;
    if (a === 'minus') { this.qty = Math.max(1, this.qty - 1); this.render(); return; }
    if (a === 'plus') { this.qty = Math.min(20, this.qty + 1); this.render(); return; }
    if (a === 'more') { A.openProduct(p.handle || p.id); return; }
    if (a === 'add') {
      var v = this.variant(p); if (!v || !v.availableForSale) return;
      this.say('Adding ' + p.title + '\u2026');
      var q = this.qty;
      ensureCart().then(function () { return A.store.add(v.id, q); }).then(function (r) { self.say(r && r.error ? 'Could not add: ' + r.error : q + ' \u00D7 ' + p.title + ' added to your cart.'); self.qty = 1; self.render(); });
    }
  };
  Vault.prototype.onKey = function (e) {
    if (!this.isOpen) return;
    var t = e.target, k = e.key, typing = t && t.getAttribute && t.getAttribute('data-a') === 'q';
    if (t && (t.tagName === 'SELECT')) return;
    var items = this.items(), self = this;
    if (typing) { if (k === 'ArrowDown' && items.length) { e.preventDefault(); this.focusCol = 'items'; this.sel = 0; this.render(); var b = this.root.querySelector('[data-i="0"]'); if (b) b.focus(); } else if (k === 'Escape' && this.q) { e.preventDefault(); this.q = ''; this.render(); } return; }
    var inComp = t && t.getAttribute && t.getAttribute('data-comp');
    var idx = COMPS.map(function (c) { return c.id; }).indexOf(this.comp);
    if (inComp) {
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); idx = (idx + (k === 'ArrowDown' ? 1 : COMPS.length - 1)) % COMPS.length; this.comp = COMPS[idx].id; this.sel = 0; this.focusCol = 'comps'; this.render(); return; }
      if (k === 'ArrowRight' || k === 'Enter' || k === ' ') { e.preventDefault(); this.focusCol = 'items'; this.render(); var f = this.root.querySelector('[data-i="0"]'); if (f) f.focus(); return; }
    }
    if (t && t.getAttribute && t.getAttribute('data-i') != null) {
      var grid = this.comp === 'key' && !this.q;
      if (k === 'ArrowDown' || (grid && k === 'ArrowRight')) { e.preventDefault(); this.sel = Math.min(items.length - 1, this.sel + 1); this.qty = 1; this.render(); return; }
      if (k === 'ArrowUp' || (grid && k === 'ArrowLeft' && this.sel > 0)) { e.preventDefault(); this.sel = Math.max(0, this.sel - 1); this.qty = 1; this.render(); return; }
      if (k === 'ArrowLeft' || k === 'Escape') { e.preventDefault(); this.q = ''; this.focusCol = 'comps'; this.render(); var c = this.root.querySelector('.owv-comp.on'); if (c) c.focus(); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); this.act('add'); return; }
      if (k === '+' ) { this.act('plus'); return; } if (k === '-') { this.act('minus'); return; }
    }
    if (k && k.length === 1 && /[a-z0-9]/i.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { var qi = this.root.querySelector('[data-a=q]'); if (qi && document.activeElement !== qi) { e.preventDefault(); this.q += k; this.sel = 0; this.render(); var q2 = this.root.querySelector('[data-a=q]'); if (q2) q2.focus(); } }
  };

  window.OWKVault = {
    version: '1.0.0',
    mount: function (host, opts) { host = typeof host === 'string' ? document.querySelector(host) : host; if (!host) return null; if (host.__owv) return host.__owv; injectCss(); var v = new Vault(host, opts); host.__owv = v; views.push(v); return v; },
    open: function () { return Promise.all(views.map(function (v) { return v.open(); })); },
    openAll: function () { return this.open(); },
    views: views, ensure: ensure, comps: COMPS
  };
})();

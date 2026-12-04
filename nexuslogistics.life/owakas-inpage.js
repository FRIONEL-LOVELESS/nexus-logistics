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

/* owakas-inpage.js 1.3 (Dec 4 2026): item-vault view, API on need (no Storefront call at page load; IntersectionObserver after a visitor gesture, or the Open button), 30-min sessionStorage cache.
   owakas-inpage.js 1.2 - O'WAKA'S in-page shop for the .life blog. Theme variant: FFX/FFVIII-dark, Material Design 1 (2014).
   Renders into #owk-mini-host (pinned sidebar gadget, bottom sheet on phones) and #owk-shop-host (full page).
   Self-contained: carries the Material subset it needs (FFX tokens, MD1 z-depth, ripple, optional Gear for your track strip). Docs: out/docs/NXSHOP.md
   1.2: config flag. Set window.OWAKAS_CONFIG = { mastery: false } BEFORE this script to turn off every Mastery/XP/track feature
   (no "Gear for your track" strip, no track filter, no nx-mastery listener). Default stays on, so older pages behave as before. */
(function () {
  if (window.NXShop && window.NXShop.version) return;
  'use strict';
  var NXS_VARIANT = 'FFX/FFVIII-dark'; /* theme variant (Material Design 1) */
  var OWK_CFG = (window.OWAKAS_CONFIG && typeof window.OWAKAS_CONFIG === 'object') ? window.OWAKAS_CONFIG : {};
  var MASTERY_ON = OWK_CFG.mastery !== false; /* .life v3 sets mastery:false (no XP/levels on .life) */
  /* ================= config ================= */
  var NX_SHOP_DOMAIN = 'ry04y8-1a.myshopify.com';
  var NX_SHOP_API = 'https://' + NX_SHOP_DOMAIN + '/api/2025-01/graphql.json';
  var NX_SHOP_TOKEN = '7ffe6a4ba2ff9925137cfebed6ea2c86'; /* public Storefront token (Buy Button channel), safe in the page */
  var LS_CART = 'nxshop_cart_id', LS_STATE = 'nxshop_panel_state';
  /* chip order as the user listed it; collection membership decides first, keywords only for products not yet in a collection */
  var GROUPS = [
    { id: 'car-batteries', label: 'Car Batteries', re: /\bbatter(y|ies)\b/i, not: /jump|\bstarter\b|power bank/i },
    { id: 'alternators', label: 'Alternators', re: /\balternator/i },
    { id: 'car-seating', label: 'Car Seating', re: /\bseat(s|ing)?\b|backseat|seat cover|cushion|lumbar|headrest/i },
    { id: 'car-tech', label: 'Car Tech', re: /./ },
    { id: 'game-gear', label: 'Game Gear', re: /\bgam(e|ing)\b|joystick|controller|racing wheel|light gun|arcade|fight(ing)? stick/i }
  ];
  var CLASSIFY = ['alternators', 'game-gear', 'car-seating', 'car-batteries', 'car-tech'];
  var GROUP_BY_TITLE = {};
  GROUPS.forEach(function (g) { GROUP_BY_TITLE[g.label.toLowerCase()] = g.id; GROUP_BY_TITLE[g.id] = g.id; });
  GROUP_BY_TITLE['car tech'] = 'car-tech'; GROUP_BY_TITLE['game gear'] = 'game-gear';

  /* Gear for your track: the Mastery XP tracks (mastery.js) mapped to shop collections, plus the Steam lounge */
  var TRACKS = !MASTERY_ON ? [] : [
    { id: 'lah', label: 'Language Arts / History', gear: 'Dash cams & road logs', groups: ['car-tech'] },
    { id: 'msc', label: 'Maths / Science', gear: 'Volts, amps & charging', groups: ['car-batteries', 'alternators'] },
    { id: 'civ', label: 'Civics I & II', gear: 'Road-ready seating', groups: ['car-seating'] },
    { id: 'div', label: 'Divinity I, II & III', gear: 'Quiet-cabin comfort', groups: ['car-seating', 'car-tech'] },
    { id: 'steam', label: 'Steam lounge', gear: 'FFX / FFVIII game gear', groups: ['game-gear'] }
  ];
  function masteryFocus() {
    if (!MASTERY_ON) return null;
    try { if (window.NXMastery && typeof window.NXMastery.focus === 'function') return window.NXMastery.focus() || null; } catch (e) {}
    try { var j = JSON.parse(lsGet('nx_mastery_v1') || 'null'); return (j && j.focus) || null; } catch (e) { return null; }
  }

  /* FFX dark scheme (copied from Gundam.Material tokens({theme:'ffx'}), used when Gundam is absent) */
  var FFX = {"primary":"#c9d6ff","on-primary":"#0e1c60","primary-container":"#3a5bd0","on-primary-container":"#ffffff","secondary":"#b9c6ee","on-secondary":"#1f3050","secondary-container":"#384668","on-secondary-container":"#d9e2ff","tertiary":"#ffe98a","on-tertiary":"#0e1c60","tertiary-container":"#504700","on-tertiary-container":"#f8e284","error":"#ffb4a1","on-error":"#630e00","error-container":"#920500","on-error-container":"#ffdad1","surface":"#0b1650","surface-dim":"#0b1650","surface-bright":"#2b46c0","surface-container-lowest":"#060d3a","surface-container-low":"#0e1c60","surface-container":"#14247a","surface-container-high":"#18288a","surface-container-highest":"#22349a","on-surface":"#ffffff","surface-variant":"#47445a","on-surface-variant":"#c4d0f7","background":"#0b1650","on-background":"#e4e0f3","outline":"#8fa2e6","outline-variant":"#34479e","inverse-surface":"#e4e0f3","inverse-on-surface":"#312f3d","inverse-primary":"#3a5bd0","shadow":"#000000","scrim":"#000000","surface-tint":"#6a8cff"};
  /* Material Design 1 (2014) type scale: Title 20 medium, Subhead 16, Body 14, Caption 12, Button 14 medium caps */
  var TYPE = { 'title-large': [20, 28, 500, 0.25], 'title-medium': [16, 24, 400, 0.15], 'title-small': [14, 20, 500, 0.1], 'body-large': [16, 24, 400, 0.15], 'body-medium': [14, 20, 400, 0.25], 'body-small': [12, 16, 400, 0.4], 'label-large': [14, 20, 500, 0.5], 'label-medium': [12, 16, 500, 0.4], 'headline-small': [24, 32, 400, 0] };
  /* MD1 z-depth shadows (paper on paper: key light + ambient light) */
  var ELEV = ['none', '0 2px 2px 0 rgba(0,0,0,.14),0 3px 1px -2px rgba(0,0,0,.12),0 1px 5px 0 rgba(0,0,0,.2)', '0 4px 5px 0 rgba(0,0,0,.14),0 1px 10px 0 rgba(0,0,0,.12),0 2px 4px -1px rgba(0,0,0,.3)', '0 8px 17px 2px rgba(0,0,0,.14),0 3px 14px 2px rgba(0,0,0,.12),0 5px 5px -3px rgba(0,0,0,.2)', '0 16px 24px 2px rgba(0,0,0,.14),0 6px 30px 5px rgba(0,0,0,.12),0 8px 10px -7px rgba(0,0,0,.2)', '0 24px 38px 3px rgba(0,0,0,.14),0 9px 46px 8px rgba(0,0,0,.12),0 11px 15px -7px rgba(0,0,0,.2)'];
  /* MD1 shape: 2dp paper corners everywhere; pills only for chips, circles for FAB and icon buttons */
  var SHAPE = { 'extra-small': '2px', small: '2px', medium: '2px', large: '2px', 'extra-large': '2px', full: '2px', pill: '16px', circle: '50%' };

  var ICONS = {
    search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    cart: 'M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1.003 1.003 0 0 0 20 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z',
    store: 'M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z',
    right: 'M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
    left: 'M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z',
    down: 'M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z',
    up: 'M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z',
    add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    remove: 'M19 13H5v-2h14v2z',
    del: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    open: 'M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
    refresh: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    offline: 'M19.35 10.04A7.49 7.49 0 0 0 12 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46A5.497 5.497 0 0 1 17.5 11v.5H19c1.66 0 3 1.34 3 3 0 1.13-.64 2.11-1.56 2.62l1.45 1.45C23.16 17.16 24 15.68 24 14c0-2.64-2.05-4.78-4.65-4.96zM3 5.27l2.75 2.74C2.56 8.15 0 10.77 0 14c0 3.31 2.69 6 6 6h11.73l2 2L21 20.73 4.27 4 3 5.27zM7.73 10l8 8H6c-2.21 0-4-1.79-4-4s1.79-4 4-4h1.73z'
  };

  /* ================= helpers ================= */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&#38;', '<': '&#60;', '>': '&#62;', '"': '&#34;', "'": '&#39;' }[c]; }); }
  function ic(name) { return '<svg class="nxs-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + ICONS[name] + '"/></svg>'; }
  function say(t) { try { if (window.A11Y && A11Y.say) A11Y.say(t); } catch (e) {} }
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch (e) {} }
  function money(m) {
    if (!m) return '';
    var n = parseFloat(m.amount); if (isNaN(n)) return '';
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: m.currencyCode || 'USD' }).format(n); } catch (e) { return '$' + n.toFixed(2); }
  }
  function img(url, w) { if (!url) return ''; return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'width=' + (w || 400); }
  function hexRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, function (c) { return c + c; }); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lum(h) { var r = hexRgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) / 100; }
  function gm() { try { return window.Gundam && window.Gundam.Material && typeof window.Gundam.Material.apply === 'function' ? window.Gundam.Material : null; } catch (e) { return null; } }
  function isPhone() {
    try { if (window.matchMedia) { var m = window.matchMedia('(max-width: 599px)'); if (m && typeof m.matches === 'boolean' && window.innerWidth) return window.innerWidth < 600; } } catch (e) {}
    return (window.innerWidth || 1024) < 600;
  }
  function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  /* ripple + state layer: Gundam.Material.ripple when loaded, a small local copy otherwise */
  function ripple(b) {
    var M = gm();
    if (M && M.ripple) { try { M.ripple(b); return b; } catch (e) {} }
    if (b.__nxsRip) return b; b.__nxsRip = 1;
    b.classList.add('nxs-sl');
    b.addEventListener('pointerdown', function (e) {
      if (b.disabled || reducedMotion()) return;
      var r = b.getBoundingClientRect(), w = r.width || 48, h = r.height || 48;
      var x = r.width ? e.clientX - r.left : w / 2, y = r.height ? e.clientY - r.top : h / 2, s = Math.max(w, h) * 2;
      var wv = el('span', 'nxs-wave'); wv.style.width = wv.style.height = s + 'px'; wv.style.left = (x - s / 2) + 'px'; wv.style.top = (y - s / 2) + 'px';
      b.appendChild(wv); setTimeout(function () { try { wv.remove(); } catch (er) {} }, 450);
    });
    return b;
  }

  /* ================= stylesheet (scoped to .nxs-scope) ================= */
  function tokenCss() {
    var v = [];
    Object.keys(FFX).forEach(function (k) { v.push('--gm-sys-color-' + k + ':' + FFX[k]); v.push('--gm-sys-color-' + k + '-rgb:' + hexRgb(FFX[k]).join(',')); });
    Object.keys(TYPE).forEach(function (k) { var t = TYPE[k]; v.push('--gm-sys-typescale-' + k + '-size:' + t[0] + 'px', '--gm-sys-typescale-' + k + '-line-height:' + t[1] + 'px', '--gm-sys-typescale-' + k + '-weight:' + t[2], '--gm-sys-typescale-' + k + '-tracking:' + t[3] + 'px'); });
    ELEV.forEach(function (s, i) { v.push('--gm-sys-elevation-level' + i + ':' + s); });
    Object.keys(SHAPE).forEach(function (k) { v.push('--gm-sys-shape-corner-' + k + ':' + SHAPE[k]); });
    v.push('--gm-sys-state-hover-opacity:.08', '--gm-sys-state-focus-opacity:.10', '--gm-sys-state-pressed-opacity:.10', '--gm-sys-state-dragged-opacity:.16');
    v.push('--gm-sys-motion-easing-standard:cubic-bezier(0.2,0,0,1)', '--gm-sys-motion-easing-emphasized-decelerate:cubic-bezier(0.05,0.7,0.1,1)', '--gm-sys-motion-duration-short4:200ms', '--gm-sys-motion-duration-medium2:300ms', '--gm-sys-motion-duration-medium4:400ms');
    v.push("--gm-ref-typeface-plain:Roboto,'Roboto Flex','Helvetica Neue',system-ui,-apple-system,'Noto Sans',Arial,sans-serif");
    return v.join(';');
  }
  function css() {
    var C = function (r) { return 'var(--gm-sys-color-' + r + ')'; };
    var A = function (r, a) { return 'rgba(var(--gm-sys-color-' + r + '-rgb),' + a + ')'; };
    var TY = function (k) { return 'font-family:var(--gm-ref-typeface-plain);font-size:var(--gm-sys-typescale-' + k + '-size);line-height:var(--gm-sys-typescale-' + k + '-line-height);font-weight:var(--gm-sys-typescale-' + k + '-weight);letter-spacing:var(--gm-sys-typescale-' + k + '-tracking)'; };
    var EL = function (n) { return 'box-shadow:' + ELEV[n]; };
    var SH = function (k) { return SHAPE[k]; };
    var T = 'var(--gm-sys-motion-duration-short4) var(--gm-sys-motion-easing-standard)';
    var S = '.nxs-scope';
    return [
      /* tokens: always present so the shop works without Gundam; Gundam.Material.apply() overrides them inline */
      S + '{' + tokenCss() + ';--nxs-s1:8px;--nxs-s2:16px;--nxs-s3:24px;--nxs-s4:32px;--nxs-inset:0px;color-scheme:dark;' + TY('body-medium') + ';color:' + C('on-surface') + ';box-sizing:border-box;-webkit-text-size-adjust:100%}',
      S + ' *,' + S + ' *::before,' + S + ' *::after{box-sizing:border-box}',
      S + ' .nxs-ic{width:24px;height:24px;fill:currentColor;flex:none;display:block}',
      S + ' button{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer}',
      S + ' [hidden]{display:none!important}',
      /* touch target: 48x48 minimum on every interactive control */
      S + ' .nxs-t{min-width:48px;min-height:48px;position:relative;display:inline-flex;align-items:center;justify-content:center;gap:var(--nxs-s1);-webkit-tap-highlight-color:transparent;overflow:hidden;isolation:isolate}',
      /* state layers */
      S + ' .nxs-sl::before{content:"";position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity ' + T + '}',
      S + ' .nxs-sl:hover::before{opacity:var(--gm-sys-state-hover-opacity)}' + S + ' .nxs-sl:focus-visible::before{opacity:var(--gm-sys-state-focus-opacity)}' + S + ' .nxs-sl:active::before{opacity:var(--gm-sys-state-pressed-opacity)}',
      S + ' .nxs-wave{position:absolute;border-radius:50%;background:currentColor;opacity:.12;transform:scale(0);pointer-events:none;animation:nxs-rip var(--gm-sys-motion-duration-medium4) var(--gm-sys-motion-easing-emphasized-decelerate) forwards}',
      '@keyframes nxs-rip{to{transform:scale(1);opacity:0}}',
      /* focus ring: 3px secondary outline, 2px offset (kept from the accessible build) */
      S + ' :focus{outline:none}' + S + ' :focus-visible{outline:3px solid ' + C('secondary') + ';outline-offset:2px}',
      S + ' input:focus-visible{outline:none}',
      /* buttons */
      S + ' .nxs-btn{border-radius:' + SH('full') + ';padding:0 var(--nxs-s3);height:48px;' + TY('label-large') + ';white-space:nowrap}',
      S + ' .nxs-btn-filled{background:' + C('primary') + ';color:' + C('on-primary') + '}' + S + ' .nxs-btn-filled:hover{' + EL(1) + '}',
      S + ' .nxs-btn-tonal{background:' + C('secondary-container') + ';color:' + C('on-secondary-container') + '}',
      S + ' .nxs-btn-text{color:' + C('primary') + ';padding:0 var(--nxs-s2)}',
      S + ' .nxs-btn-outlined{border:1px solid ' + C('outline') + ';color:' + C('primary') + '}',
      S + ' .nxs-btn[disabled],' + S + ' .nxs-btn[aria-disabled="true"]{background:' + A('on-surface', .12) + ';color:' + A('on-surface', .38) + ';box-shadow:none;cursor:default}',
      S + ' .nxs-block{width:100%}',
      S + ' .nxs-ib{border-radius:' + SH('full') + ';color:' + C('on-surface-variant') + '}',
      S + ' .nxs-ib[disabled]{color:' + A('on-surface', .38) + '}',
      S + ' .nxs-ib > .nxs-badge,' + S + ' .nxs-cartbtn > .nxs-badge{position:absolute;top:6px;right:4px;z-index:2;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:' + C('error') + ';color:' + C('on-error') + ';' + TY('label-medium') + ';font-size:11px;line-height:16px;text-align:center}',
      S + ' .nxs-fab{width:56px;height:56px;border-radius:' + SH('large') + ';background:' + C('primary-container') + ';color:' + C('on-primary-container') + ';' + EL(3) + '}',
      S + ' .nxs-fab:hover{' + EL(4) + '}',
      /* ===== the pinned panel ===== */
      S + '.nxs-root{position:fixed;z-index:48;display:flex;flex-direction:column;' + T.replace(/^/, 'transition:width ') + ',height ' + T + ',transform ' + T + '}',
      /* FFVIII silver bevel frame, kept subtle */
      S + ' .nxs-frame{flex:1;min-height:0;display:flex;flex-direction:column;padding:3px;background:linear-gradient(135deg,#f4f6fb 0%,#c3c9d6 35%,#8d95a8 65%,#e6e9f0 100%);' + EL(2) + '}',
      S + ' .nxs-body{flex:1;min-height:0;display:flex;flex-direction:column;background:' + C('surface-container-low') + ';color:' + C('on-surface') + ';box-shadow:inset 1px 1px 0 rgba(255,255,255,.55),inset -1px -1px 0 rgba(40,48,70,.7)}',
      /* desktop side sheet */
      S + '.nxs-side{top:0;right:0;bottom:var(--nxs-inset);width:360px;max-width:100vw}',
      S + '.nxs-side .nxs-frame{border-radius:' + SH('large') + ' 0 0 ' + SH('large') + '}',
      S + '.nxs-side .nxs-body{border-radius:2px 0 0 2px}',
      S + '.nxs-side.nxs-collapsed{width:80px}',
      /* phone bottom sheet */
      S + '.nxs-sheet{left:0;right:0;bottom:var(--nxs-inset);height:var(--nxs-sheet-h,88vh);max-height:calc(100vh - var(--nxs-inset) - 24px)}',
      S + '.nxs-sheet.nxs-collapsed{height:64px}',
      S + '.nxs-sheet.nxs-collapsed .nxs-body{flex-direction:row}',
      S + '.nxs-sheet.nxs-dragging{transition:none}',
      S + '.nxs-sheet .nxs-frame{border-radius:' + SH('extra-large') + ' ' + SH('extra-large') + ' 0 0;padding-bottom:0}',
      S + '.nxs-sheet .nxs-body{border-radius:2px 2px 0 0}',
      S + ' .nxs-handle{display:none;align-items:center;justify-content:center;width:100%;min-height:48px;touch-action:none;cursor:grab;flex:none}',
      S + '.nxs-sheet.nxs-collapsed .nxs-handle{display:none}',
      S + ' .nxs-handle span{width:32px;height:4px;border-radius:2px;background:' + C('on-surface-variant') + ';opacity:.6}',
      S + '.nxs-sheet .nxs-handle{display:flex}',
      S + ' .nxs-peek{display:none;align-items:center;justify-content:flex-start;gap:var(--nxs-s1);padding:var(--nxs-s1) var(--nxs-s1) 0 var(--nxs-s2);flex:1;width:100%;text-align:left;touch-action:none;' + TY('title-medium') + ';border-radius:2px 2px 0 0}',
      S + ' .nxs-peek::after{content:"";position:absolute;top:6px;left:50%;width:32px;height:4px;margin-left:-16px;border-radius:2px;background:' + C('on-surface-variant') + ';opacity:.6}',
      S + '.nxs-sheet.nxs-collapsed .nxs-peek{display:flex}',
      S + ' .nxs-peek .nxs-grow{flex:1}',
      /* in-flow layouts (.life) */
      S + '.nxs-page,' + S + '.nxs-gadget{position:relative;z-index:auto;width:100%}',
      S + '.nxs-gadget{position:sticky;top:16px;max-height:calc(100vh - 32px)}',
      S + '.nxs-page .nxs-frame,' + S + '.nxs-gadget .nxs-frame{border-radius:' + SH('large') + '}',
      S + '.nxs-page .nxs-body,' + S + '.nxs-gadget .nxs-body{border-radius:2px}',
      S + '.nxs-page .nxs-grid{grid-template-columns:repeat(auto-fill,minmax(184px,1fr))}',
      S + '.nxs-gadget .nxs-scroll{max-height:560px}',
      /* rail (collapsed desktop / gadget) */
      S + ' .nxs-rail{display:none;flex-direction:column;align-items:center;gap:var(--nxs-s2);padding:var(--nxs-s2) 0}',
      S + '.nxs-collapsed:not(.nxs-sheet) .nxs-rail{display:flex}',
      S + '.nxs-collapsed .nxs-main{display:none}',
      S + '.nxs-gadget.nxs-collapsed .nxs-rail{flex-direction:row;justify-content:space-between;padding:var(--nxs-s1) var(--nxs-s2)}',
      S + ' .nxs-raillabel{writing-mode:vertical-rl;transform:rotate(180deg);' + TY('title-small') + ';letter-spacing:2px;color:' + C('on-surface-variant') + '}',
      S + '.nxs-gadget .nxs-raillabel{writing-mode:horizontal-tb;transform:none;' + TY('title-medium') + '}',
      S + ' .nxs-main{flex:1;min-height:0;display:flex;flex-direction:column}',
      /* top app bar */
      S + ' .nxs-bar{display:flex;align-items:center;gap:var(--nxs-s1);padding:var(--nxs-s1) var(--nxs-s1) var(--nxs-s1) var(--nxs-s2);min-height:64px;flex:none;transition:box-shadow ' + T + ',background ' + T + '}',
      S + ' .nxs-bar.nxs-raised{background:' + C('surface-container') + ';' + EL(2) + '}',
      S + ' .nxs-title{flex:1;margin:0;' + TY('title-large') + ';letter-spacing:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      S + ' .nxs-sub{display:block;' + TY('label-medium') + ';color:' + C('on-surface-variant') + ';letter-spacing:.5px}',
      /* search bar */
      S + ' .nxs-search{display:flex;align-items:center;gap:var(--nxs-s1);margin:0 var(--nxs-s2) var(--nxs-s1);padding:0 var(--nxs-s1) 0 var(--nxs-s2);height:56px;border-radius:' + SH('full') + ';background:' + C('surface-container-high') + ';color:' + C('on-surface-variant') + ';flex:none}',
      S + ' .nxs-search:focus-within{outline:3px solid ' + C('secondary') + ';outline-offset:2px}',
      S + ' .nxs-search input{flex:1;min-width:0;height:48px;border:0;background:transparent;color:' + C('on-surface') + ';' + TY('body-large') + ';outline:none}',
      S + ' .nxs-search input::placeholder{color:' + C('on-surface-variant') + ';opacity:1}',
      S + ' .nxs-search input::-webkit-search-cancel-button{display:none}',
      /* filter chips (listbox) */
      S + ' .nxs-chips{display:flex;gap:var(--nxs-s1);overflow-x:auto;padding:0 var(--nxs-s2);flex:none;scrollbar-width:none}',
      S + ' .nxs-chips::-webkit-scrollbar{display:none}',
      S + ' .nxs-chip{flex:none;height:48px;padding:0;background:none}',
      S + ' .nxs-chip > span{display:inline-flex;align-items:center;gap:var(--nxs-s1);height:32px;padding:0 var(--nxs-s2);border-radius:' + SH('small') + ';border:1px solid ' + C('outline') + ';' + TY('label-large') + ';color:' + C('on-surface-variant') + ';position:relative;z-index:1}',
      S + ' .nxs-chip[aria-selected="true"] > span{background:' + C('secondary-container') + ';border-color:transparent;color:' + C('on-secondary-container') + ';padding-left:var(--nxs-s1)}',
      S + ' .nxs-chip .nxs-ic{width:18px;height:18px}',
      S + ' .nxs-chip.nxs-sl::before{inset:8px 0;border-radius:' + SH('small') + '}',
      /* scroller + grid */
      S + ' .nxs-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:var(--nxs-s1) var(--nxs-s2) var(--nxs-s2)}',
      S + ' .nxs-status{' + TY('body-medium') + ';color:' + C('on-surface-variant') + ';margin:0 0 var(--nxs-s1)}',
      S + ' .nxs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(144px,1fr));gap:var(--nxs-s1);list-style:none;margin:0;padding:0}',
      S + ' .nxs-card{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;width:100%;height:100%;text-align:left;border-radius:' + SH('medium') + ';background:' + C('surface-container') + ';color:' + C('on-surface') + ';' + EL(1) + ';padding:0}',
      S + ' .nxs-card:hover{' + EL(2) + '}',
      S + ' .nxs-card .nxs-thumb{display:block;width:100%;aspect-ratio:1/1;object-fit:contain;background:#fff;border-radius:' + SH('medium') + ' ' + SH('medium') + ' 0 0}',
      S + ' .nxs-card .nxs-cbody{display:flex;flex-direction:column;gap:var(--nxs-s1);padding:var(--nxs-s1) var(--nxs-s2) var(--nxs-s2)}',
      S + ' .nxs-clamp{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      S + ' .nxs-card .nxs-name{' + TY('body-medium') + ';min-height:40px}',
      S + ' .nxs-price{' + TY('title-large') + ';font-weight:500;color:' + C('tertiary') + '}',
      S + ' .nxs-compare{' + TY('body-medium') + ';color:' + C('on-surface-variant') + ';text-decoration:line-through;margin-left:var(--nxs-s1)}',
      S + ' .nxs-tag{' + TY('label-medium') + ';color:' + C('on-surface-variant') + '}',
      S + ' .nxs-empty{display:flex;flex-direction:column;align-items:center;gap:var(--nxs-s2);padding:var(--nxs-s4) var(--nxs-s2);text-align:center;' + TY('body-large') + ';color:' + C('on-surface-variant') + '}',
      S + ' .nxs-empty .nxs-ic{width:48px;height:48px;color:' + C('primary') + '}',
      S + ' .nxs-skel{border-radius:' + SH('medium') + ';background:' + C('surface-container') + ';aspect-ratio:3/4;animation:nxs-pulse 1.2s ease-in-out infinite alternate}',
      '@keyframes nxs-pulse{to{opacity:.5}}',
      /* phone: body-large minimum */
      '@media (max-width:599px){' + S + ' .nxs-card .nxs-name,' + S + ' .nxs-line-title,' + S + ' .nxs-desc,' + S + ' .nxs-status{' + TY('body-large') + '}' + S + ' .nxs-card .nxs-name{min-height:48px}' + S + ' .nxs-grid{grid-template-columns:repeat(auto-fill,minmax(152px,1fr))}}',
      /* ===== overlays (dialog, side sheet, snackbar) ===== */
      S + '.nxs-layer{position:fixed;inset:0;z-index:2147483000;pointer-events:none}',
      S + '.nxs-layer > *{pointer-events:auto}',
      S + ' .nxs-scrim{position:fixed;inset:0;background:' + A('scrim', .32) + ';animation:nxs-fade var(--gm-sys-motion-duration-short4) linear}',
      '@keyframes nxs-fade{from{opacity:0}}',
      S + ' .nxs-dialog{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 48px));max-height:calc(100vh - 48px);display:flex;flex-direction:column;border-radius:' + SH('extra-large') + ';background:' + C('surface-container-high') + ';color:' + C('on-surface') + ';' + EL(3) + ';animation:nxs-pop var(--gm-sys-motion-duration-medium2) var(--gm-sys-motion-easing-emphasized-decelerate)}',
      '@keyframes nxs-pop{from{opacity:0;transform:translate(-50%,-46%)}}',
      S + ' .nxs-dhead{display:flex;align-items:center;gap:var(--nxs-s1);padding:var(--nxs-s2) var(--nxs-s1) 0 var(--nxs-s3);flex:none}',
      S + ' .nxs-dhead h2{flex:1;margin:0;' + TY('headline-small') + ';font-size:22px;line-height:28px}',
      S + ' .nxs-dcontent{flex:1;min-height:0;overflow-y:auto;padding:var(--nxs-s2) var(--nxs-s3)}',
      S + ' .nxs-dactions{display:flex;justify-content:flex-end;align-items:center;gap:var(--nxs-s1);padding:var(--nxs-s2) var(--nxs-s3) var(--nxs-s3);flex:none;flex-wrap:wrap}',
      S + ' .nxs-full{left:0;top:0;transform:none;width:100vw;height:100vh;max-height:none;border-radius:0;animation:nxs-up var(--gm-sys-motion-duration-medium2) var(--gm-sys-motion-easing-emphasized-decelerate)}',
      '@keyframes nxs-up{from{opacity:0;transform:translateY(24px)}}',
      S + ' .nxs-full .nxs-dhead{padding:var(--nxs-s1) var(--nxs-s1) var(--nxs-s1) var(--nxs-s1);min-height:64px;background:' + C('surface-container-high') + '}',
      S + ' .nxs-full .nxs-dhead h2{' + TY('title-large') + '}',
      S + ' .nxs-full .nxs-dcontent{padding:var(--nxs-s2)}',
      S + ' .nxs-full .nxs-dactions{padding:var(--nxs-s2);border-top:1px solid ' + C('outline-variant') + '}',
      /* carousel */
      S + ' .nxs-car{position:relative;border-radius:' + SH('large') + ';overflow:hidden;background:#fff;touch-action:pan-y}',
      S + ' .nxs-track{display:flex;transition:transform var(--gm-sys-motion-duration-medium2) var(--gm-sys-motion-easing-standard)}',
      S + ' .nxs-track img{flex:0 0 100%;width:100%;aspect-ratio:1/1;object-fit:contain;display:block}',
      S + ' .nxs-car .nxs-nav{position:absolute;top:50%;transform:translateY(-50%);background:' + A('surface-container-highest', .85) + ';color:' + C('on-surface') + '}',
      S + ' .nxs-car .nxs-prev{left:var(--nxs-s1)}' + S + ' .nxs-car .nxs-next{right:var(--nxs-s1)}',
      S + ' .nxs-dots{display:flex;justify-content:center;gap:0;margin-top:var(--nxs-s1)}',
      S + ' .nxs-dot{width:48px;height:48px}',
      S + ' .nxs-dot > span{width:8px;height:8px;border-radius:4px;background:' + C('outline') + ';position:relative;z-index:1;transition:width ' + T + '}',
      S + ' .nxs-dot[aria-current="true"] > span{width:24px;background:' + C('primary') + '}',
      /* product details */
      S + ' .nxs-pd{display:flex;flex-direction:column;gap:var(--nxs-s2)}',
      S + ' .nxs-pd .nxs-price{font-size:28px;line-height:36px}',
      S + ' .nxs-desc{' + TY('body-medium') + ';color:' + C('on-surface-variant') + ';margin:0;white-space:pre-line}',
      S + ' .nxs-optlabel{' + TY('label-large') + ';color:' + C('on-surface-variant') + ';margin:0 0 var(--nxs-s1)}',
      /* segmented buttons */
      S + ' .nxs-seg{display:flex;flex-wrap:wrap;border-radius:' + SH('full') + '}',
      S + ' .nxs-seg button{flex:1 1 auto;min-height:48px;padding:0 var(--nxs-s2);border:1px solid ' + C('outline') + ';margin-left:-1px;' + TY('label-large') + ';color:' + C('on-surface') + '}',
      S + ' .nxs-seg button:first-child{border-radius:' + SH('full') + ' 0 0 ' + SH('full') + ';margin-left:0}' + S + ' .nxs-seg button:last-child{border-radius:0 ' + SH('full') + ' ' + SH('full') + ' 0}' + S + ' .nxs-seg button:only-child{border-radius:' + SH('full') + '}',
      S + ' .nxs-seg button[aria-checked="true"]{background:' + C('secondary-container') + ';color:' + C('on-secondary-container') + '}',
      S + ' .nxs-seg button[aria-disabled="true"]{color:' + A('on-surface', .38) + ';text-decoration:line-through}',
      S + ' .nxs-seg .nxs-ic{width:18px;height:18px}',
      /* menu (select) */
      S + ' .nxs-select{width:100%;justify-content:space-between;padding:0 var(--nxs-s1) 0 var(--nxs-s2);height:56px;border-radius:' + SH('extra-small') + ';border:1px solid ' + C('outline') + ';' + TY('body-large') + ';text-align:left}',
      S + ' .nxs-select span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      S + ' .nxs-menu{position:fixed;min-width:200px;max-height:320px;overflow-y:auto;margin:0;padding:var(--nxs-s1) 0;list-style:none;border-radius:' + SH('extra-small') + ';background:' + C('surface-container') + ';color:' + C('on-surface') + ';' + EL(2) + '}',
      S + ' .nxs-menu li{display:flex;align-items:center;gap:var(--nxs-s2);min-height:48px;padding:0 var(--nxs-s2);cursor:pointer;' + TY('body-large') + ';position:relative}',
      S + ' .nxs-menu li[aria-selected="true"]{background:' + C('secondary-container') + ';color:' + C('on-secondary-container') + '}',
      S + ' .nxs-menu li.nxs-active{outline:3px solid ' + C('secondary') + ';outline-offset:-3px}',
      S + ' .nxs-menu li[aria-disabled="true"]{color:' + A('on-surface', .38) + '}',
      /* stepper */
      S + ' .nxs-step{display:inline-flex;align-items:center;border:1px solid ' + C('outline') + ';border-radius:' + SH('full') + '}',
      S + ' .nxs-step output{min-width:40px;text-align:center;' + TY('title-medium') + '}',
      S + ' .nxs-row{display:flex;align-items:center;gap:var(--nxs-s2);flex-wrap:wrap}',
      /* cart side sheet */
      S + ' .nxs-cart{position:fixed;top:0;right:0;bottom:0;width:min(400px,100vw);display:flex;flex-direction:column;background:' + C('surface-container-low') + ';color:' + C('on-surface') + ';border-radius:' + SH('large') + ' 0 0 ' + SH('large') + ';' + EL(1) + ';animation:nxs-in var(--gm-sys-motion-duration-medium2) var(--gm-sys-motion-easing-emphasized-decelerate)}',
      '@keyframes nxs-in{from{transform:translateX(48px);opacity:0}}',
      '@media (max-width:599px){' + S + ' .nxs-cart{width:100vw;border-radius:0}}',
      S + ' .nxs-lines{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:var(--nxs-s2)}',
      S + ' .nxs-line{display:grid;grid-template-columns:64px 1fr;gap:var(--nxs-s1) var(--nxs-s2);padding-bottom:var(--nxs-s2);border-bottom:1px solid ' + C('outline-variant') + '}',
      S + ' .nxs-line img{width:64px;height:64px;object-fit:contain;background:#fff;border-radius:' + SH('small') + '}',
      S + ' .nxs-line-title{' + TY('body-medium') + ';margin:0}',
      S + ' .nxs-line .nxs-row{grid-column:1 / -1;justify-content:space-between}',
      S + ' .nxs-line .nxs-price{font-size:18px;line-height:24px}',
      S + ' .nxs-tot{display:flex;justify-content:space-between;align-items:baseline;' + TY('title-medium') + ';margin:var(--nxs-s2) 0 var(--nxs-s1)}',
      S + ' .nxs-tot .nxs-price{font-size:24px;line-height:32px}',
      S + ' .nxs-note{' + TY('body-small') + ';color:' + C('on-surface-variant') + ';margin:0}',
      /* snackbar */
      S + ' .nxs-snack{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--nxs-inset) + var(--nxs-snack-lift,0px) + 16px);max-width:min(560px,calc(100vw - 32px));min-height:48px;display:flex;align-items:center;gap:var(--nxs-s1);padding:var(--nxs-s1) var(--nxs-s1) var(--nxs-s1) var(--nxs-s2);border-radius:' + SH('extra-small') + ';background:' + C('inverse-surface') + ';color:' + C('inverse-on-surface') + ';' + TY('body-medium') + ';' + EL(3) + '}',
      S + ' .nxs-snack .nxs-btn-text{color:' + C('inverse-primary') + '}',
      S + ' .nxs-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
      /* ===== Material Design 1 (2014) layer, theme variant set by NXS_VARIANT ===== */
      S + ' .nxs-btn{text-transform:uppercase;letter-spacing:.5px;font-weight:500;border-radius:2px}',
      S + ' .nxs-btn-filled{' + EL(1) + '}' + S + ' .nxs-btn-filled:hover,' + S + ' .nxs-btn-filled:focus-visible{' + EL(2) + '}' + S + ' .nxs-btn-filled:active{' + EL(3) + '}',
      S + ' .nxs-btn-tonal{' + EL(1) + '}',
      S + ' .nxs-ib{border-radius:50%}',
      S + ' .nxs-fab{border-radius:50%;' + EL(2) + '}' + S + ' .nxs-fab:hover{' + EL(3) + '}' + S + ' .nxs-fab:active{' + EL(4) + '}',
      S + ' .nxs-chip > span{border-radius:16px}',
      S + ' .nxs-chip.nxs-sl::before{border-radius:16px}',
      S + ' .nxs-card{border-radius:2px;transition:box-shadow ' + T + '}' + S + ' .nxs-card:hover,' + S + ' .nxs-card:focus-visible{' + EL(3) + '}',
      S + ' .nxs-card .nxs-thumb{border-radius:2px 2px 0 0}',
      S + ' .nxs-bar{background:' + C('surface-container') + ';' + EL(1) + '}' + S + ' .nxs-bar.nxs-raised{' + EL(2) + '}',
      S + ' .nxs-search{border-radius:2px;' + EL(1) + '}',
      S + ' .nxs-dialog{' + EL(5) + '}' + S + ' .nxs-cart{' + EL(4) + '}' + S + ' .nxs-menu{' + EL(2) + '}' + S + ' .nxs-snack{border-radius:2px}',
      S + ' .nxs-wave{opacity:.2}',
      /* ===== Gear for your track: Mastery tracks -> shop collections. FFX blue paper inside an FFVIII silver bevel, FFVIII hand cursor ===== */
      S + ' .nxs-gear{flex:none;padding:0 var(--nxs-s2) var(--nxs-s1)}',
      S + ' .nxs-gear-h{display:flex;align-items:center;justify-content:space-between;gap:var(--nxs-s1);margin:0 0 var(--nxs-s1);' + TY('label-medium') + ';text-transform:uppercase;letter-spacing:1px;color:' + C('on-surface-variant') + '}',
      S + ' .nxs-gear-row{display:flex;gap:var(--nxs-s1);overflow-x:auto;scrollbar-width:none;padding:4px 4px 8px;margin:0 -4px}',
      S + ' .nxs-gear-row::-webkit-scrollbar{display:none}',
      S + ' .nxs-gt{flex:0 0 152px;min-height:64px;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;padding:var(--nxs-s1) var(--nxs-s2) var(--nxs-s1) 24px;text-align:left;border-radius:2px;color:#ffffff;background:linear-gradient(160deg,#2b46c0 0%,#14247a 60%,#0e1c60 100%);box-shadow:inset 1px 1px 0 rgba(244,246,251,.85),inset -1px -1px 0 rgba(40,48,70,.9),inset 0 0 0 2px #8d95a8,' + ELEV[1] + ';transition:box-shadow ' + T + '}',
      S + ' .nxs-gt:hover,' + S + ' .nxs-gt:focus-visible{box-shadow:inset 1px 1px 0 rgba(244,246,251,.85),inset -1px -1px 0 rgba(40,48,70,.9),inset 0 0 0 2px #c3c9d6,' + ELEV[2] + '}',
      S + ' .nxs-gt .nxs-gt-cur{position:absolute;left:8px;top:50%;margin-top:-10px;font-size:14px;line-height:20px;color:' + C('tertiary') + ';opacity:0}',
      S + ' .nxs-gt[aria-pressed="true"] .nxs-gt-cur,' + S + ' .nxs-gt:focus-visible .nxs-gt-cur,' + S + ' .nxs-gt:hover .nxs-gt-cur{opacity:1}',
      S + ' .nxs-gt[aria-pressed="true"]{box-shadow:inset 0 0 0 2px ' + C('tertiary') + ',inset 1px 1px 0 4px rgba(244,246,251,.35),' + ELEV[2] + '}',
      S + ' .nxs-gt-k{' + TY('label-medium') + ';color:#c4d0f7;text-transform:uppercase;letter-spacing:.8px}',
      S + ' .nxs-gt-t{' + TY('title-small') + ';color:#ffffff}',
      S + ' .nxs-gt-n{' + TY('body-small') + ';color:#c4d0f7}',
      S + ' .nxs-gt-you{display:inline-block;padding:0 8px;border-radius:2px;background:' + C('tertiary') + ';color:' + C('on-tertiary') + ';' + TY('label-medium') + ';font-size:11px;line-height:16px;text-transform:uppercase}',
      S + ' .nxs-gt-clear{min-height:48px;padding:0 var(--nxs-s1);' + TY('label-medium') + ';text-transform:uppercase;color:' + C('primary') + ';border-radius:2px}',
      '@media (max-width:599px){' + S + ' .nxs-gt{flex-basis:144px}' + S + ' .nxs-gt-t{' + TY('body-large') + ';font-weight:500}}',
      /* reduced motion */
      '@media (prefers-reduced-motion: reduce){' + S + ',' + S + ' *{transition-duration:1ms!important;animation-duration:1ms!important;animation-iteration-count:1!important}' + S + ' .nxs-wave{display:none}}',
      S + '.nxs-rm,' + S + '.nxs-rm *{transition-duration:1ms!important;animation-duration:1ms!important}',
      '@media (forced-colors: active){' + S + ' .nxs-card,' + S + ' .nxs-chip > span,' + S + ' .nxs-btn{border:1px solid CanvasText}}'
    ].join('\n');
  }
  function injectCss() {
    if (document.getElementById('nxs-css')) return;
    var s = document.createElement('style'); s.id = 'nxs-css'; s.textContent = css();
    (document.head || document.documentElement).appendChild(s);
  }
  function theme(node) {
    node.classList.add('nxs-scope'); node.classList.add('nxs-md1');
    node.setAttribute('data-nxs-style', 'md1'); node.setAttribute('data-nxs-variant', NXS_VARIANT);
    var M = gm();
    if (M) { try { M.apply(node, { theme: 'ffx', upgrade: false }); node.setAttribute('data-nxs-tokens', 'gundam'); return; } catch (e) {} }
    node.setAttribute('data-nxs-tokens', 'embedded');
  }

  /* ================= Storefront API ================= */
  var CART_Q = 'id checkoutUrl totalQuantity cost{subtotalAmount{amount currencyCode} totalAmount{amount currencyCode}} lines(first:100){nodes{id quantity cost{totalAmount{amount currencyCode}} merchandise{... on ProductVariant{id title availableForSale price{amount currencyCode} image{url altText} product{title handle featuredImage{url altText}}}}}}';
  var PROD_Q = 'id handle title productType vendor description availableForSale featuredImage{url altText} images(first:10){nodes{url altText}} options{name values} priceRange{minVariantPrice{amount currencyCode}} compareAtPriceRange{minVariantPrice{amount currencyCode}} collections(first:10){nodes{handle title}} variants(first:100){nodes{id title availableForSale selectedOptions{name value} price{amount currencyCode} compareAtPrice{amount currencyCode} image{url altText}}}';
  function tokenOk() { return !!NX_SHOP_TOKEN && NX_SHOP_TOKEN.indexOf('__') !== 0; }
  function gql(query, variables) {
    if (!tokenOk()) return Promise.resolve({ offline: true, error: 'No storefront token' });
    try {
      return fetch(NX_SHOP_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Shopify-Storefront-Access-Token': NX_SHOP_TOKEN },
        body: JSON.stringify({ query: query, variables: variables || {} })
      }).then(function (r) {
        if (!r || !r.ok) return { offline: true, error: 'HTTP ' + (r ? r.status : '?') };
        return r.json().then(function (j) {
          if (!j || (j.errors && !j.data)) return { offline: false, error: (j && j.errors && j.errors[0] && j.errors[0].message) || 'Bad response' };
          return { data: j.data };
        });
      }).catch(function (e) { return { offline: true, error: String(e && e.message || e) }; });
    } catch (e) { return Promise.resolve({ offline: true, error: String(e && e.message || e) }); }
  }

  /* ================= store (one per page, shared by every view) ================= */
  var Store = {
    products: [], groups: [], status: 'idle', error: '', cart: null, busy: false, subs: [],
    on: function (fn) { this.subs.push(fn); },
    emit: function (what) { var s = this; this.subs.forEach(function (fn) { try { fn(what, s); } catch (e) { try { console.warn('nxshop view', e); } catch (_) {} } }); },
    groupOf: function (p) {
      var cols = (p.collections && p.collections.nodes) || [];
      for (var i = 0; i < cols.length; i++) { var g = GROUP_BY_TITLE[String(cols[i].title).toLowerCase()] || GROUP_BY_TITLE[cols[i].handle]; if (g) return g; }
      /* title first (product types are sometimes off, e.g. an alternator typed "Car Battery"), then product type */
      var hays = [p.title || '', p.productType || ''];
      for (var h = 0; h < hays.length; h++) for (var j = 0; j < CLASSIFY.length - 1; j++) {
        var G = GROUPS.filter(function (g) { return g.id === CLASSIFY[j]; })[0];
        if (G.re.test(hays[h]) && !(G.not && G.not.test(hays[h]))) return G.id;
      }
      return 'car-tech';
    },
    load: function () {
      var s = this; s.status = 'loading'; s.emit('products');
      var all = [], after = null, pages = 0;
      function page() {
        return gql('query P($after:String){products(first:100, after:$after, sortKey:TITLE){pageInfo{hasNextPage endCursor} nodes{' + PROD_Q + '}}}', { after: after }).then(function (r) {
          if (!r || !r.data || !r.data.products) return r || { offline: true };
          var pr = r.data.products; all = all.concat(pr.nodes || []); pages++;
          if (pr.pageInfo && pr.pageInfo.hasNextPage && pages < 5) { after = pr.pageInfo.endCursor; return page(); }
          return { ok: true };
        });
      }
      return page().then(function (r) {
        if (!r || !r.ok) { s.status = 'offline'; s.error = (r && r.error) || 'offline'; s.emit('products'); return false; }
        all.forEach(function (p) { p._g = s.groupOf(p); });
        s.products = all;
        s.groups = GROUPS.filter(function (g) { return all.some(function (p) { return p._g === g.id; }); }).map(function (g) { return { id: g.id, label: g.label, count: all.filter(function (p) { return p._g === g.id; }).length }; });
        s.status = 'ready'; s.emit('products'); return true;
      }).catch(function (e) { s.status = 'offline'; s.error = String(e); s.emit('products'); return false; });
    },
    loadCart: function () {
      var s = this, id = lsGet(LS_CART);
      if (!id) return Promise.resolve(null);
      return gql('query C($id:ID!){cart(id:$id){' + CART_Q + '}}', { id: id }).then(function (r) {
        if (r && r.data) { s.cart = r.data.cart || null; if (!s.cart) lsSet(LS_CART, null); s.emit('cart'); }
        return s.cart;
      }).catch(function () { return null; });
    },
    mutate: function (name, query, vars) {
      var s = this; s.busy = true; s.emit('busy');
      return gql(query, vars).then(function (r) {
        s.busy = false;
        var res = r && r.data && r.data[name];
        if (!res) { s.emit('busy'); return { error: (r && r.error) || 'The shop is offline right now.' }; }
        if (res.userErrors && res.userErrors.length) { s.emit('busy'); return { error: res.userErrors[0].message }; }
        if (res.cart) { s.cart = res.cart; lsSet(LS_CART, res.cart.id); }
        s.emit('cart'); return { cart: s.cart };
      }).catch(function (e) { s.busy = false; s.emit('busy'); return { error: String(e) }; });
    },
    add: function (variantId, qty) {
      var s = this, line = [{ merchandiseId: variantId, quantity: qty || 1 }];
      if (s.cart && s.cart.id) {
        return s.mutate('cartLinesAdd', 'mutation A($c:ID!,$l:[CartLineInput!]!){cartLinesAdd(cartId:$c,lines:$l){cart{' + CART_Q + '} userErrors{field message}}}', { c: s.cart.id, l: line }).then(function (r) {
          if (r.error && /not exist|not found|invalid/i.test(r.error)) { s.cart = null; lsSet(LS_CART, null); return s.add(variantId, qty); }
          return r;
        });
      }
      return s.mutate('cartCreate', 'mutation C($i:CartInput){cartCreate(input:$i){cart{' + CART_Q + '} userErrors{field message}}}', { i: { lines: line } });
    },
    update: function (lineId, qty) {
      if (!this.cart) return Promise.resolve({ error: 'No cart' });
      if (qty <= 0) return this.remove(lineId);
      return this.mutate('cartLinesUpdate', 'mutation U($c:ID!,$l:[CartLineUpdateInput!]!){cartLinesUpdate(cartId:$c,lines:$l){cart{' + CART_Q + '} userErrors{field message}}}', { c: this.cart.id, l: [{ id: lineId, quantity: qty }] });
    },
    remove: function (lineId) {
      if (!this.cart) return Promise.resolve({ error: 'No cart' });
      return this.mutate('cartLinesRemove', 'mutation R($c:ID!,$l:[ID!]!){cartLinesRemove(cartId:$c,lineIds:$l){cart{' + CART_Q + '} userErrors{field message}}}', { c: this.cart.id, l: [lineId] });
    },
    count: function () { return (this.cart && this.cart.totalQuantity) || 0; }
  };

  Store.on(function (what) { if ((what === 'cart' || what === 'busy') && cartRec && !cartRec.closed) cartRec.render(); });

  /* ================= overlay layer: dialogs, sheet, menu, snackbar ================= */
  var layer = null, openStack = [];
  function getLayer() {
    if (!layer || !layer.isConnected) {
      layer = el('div', 'nxs-layer'); layer.setAttribute('data-nxs', 'layer');
      theme(layer); (document.body || document.documentElement).appendChild(layer);
    }
    layer.style.setProperty('--nxs-inset', Views.inset + 'px');
    layer.style.setProperty('--nxs-snack-lift', Views.sheetLift() + 'px');
    return layer;
  }
  /* modal: role=dialog, aria-modal, focus trap, Escape, scrim click, focus restore */
  function modal(opts) {
    var L = getLayer(), prev = document.activeElement;
    var scrim = el('div', 'nxs-scrim'); scrim.setAttribute('aria-hidden', 'true');
    var box = el('div', opts.cls || 'nxs-dialog');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    var hid = 'nxs-h' + Math.random().toString(36).slice(2, 8);
    box.setAttribute('aria-labelledby', hid);
    box.innerHTML = opts.html.replace('%HID%', hid);
    L.appendChild(scrim); L.appendChild(box);
    var rec = { box: box, scrim: scrim, closed: false };
    rec.close = function (v) {
      if (rec.closed) return; rec.closed = true;
      try { scrim.remove(); box.remove(); } catch (e) {}
      openStack = openStack.filter(function (x) { return x !== rec; });
      if (opts.onClose) try { opts.onClose(v); } catch (e) {}
      try { if (prev && prev.isConnected && prev.focus) prev.focus(); } catch (e) {}
    };
    scrim.addEventListener('click', function () { rec.close(null); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (!closeMenus()) rec.close(null); return; }
      if (e.key === 'Tab') {
        var f = [].slice.call(box.querySelectorAll(FOCUSABLE)).filter(function (n) { return !n.closest('[hidden]'); });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      e.stopPropagation(); /* keep the XP desktop's global Escape/shortcuts out of the dialog */
    });
    [].forEach.call(box.querySelectorAll('button'), ripple);
    openStack.push(rec);
    setTimeout(function () { var t = box.querySelector('[data-autofocus]') || box.querySelector(FOCUSABLE); try { if (t) t.focus(); } catch (e) {} }, 0);
    return rec;
  }
  var menuOpen = null;
  function closeMenus() { if (menuOpen) { menuOpen(); return true; } return false; }
  function snack(text, action, onAction) {
    var L = getLayer();
    [].forEach.call(L.querySelectorAll('.nxs-snack'), function (n) { n.remove(); });
    var s = el('div', 'nxs-snack'); s.setAttribute('role', 'status'); s.setAttribute('aria-live', 'polite');
    s.innerHTML = '<span style="flex:1">' + esc(text) + '</span>' + (action ? '<button type="button" class="nxs-t nxs-btn nxs-btn-text">' + esc(action) + '</button>' : '');
    L.appendChild(s);
    var b = s.querySelector('button'); if (b) { ripple(b); b.onclick = function () { s.remove(); if (onAction) onAction(); }; }
    say(text);
    setTimeout(function () { try { s.remove(); } catch (e) {} }, action ? 6000 : 4000);
    return s;
  }

  /* ---------- product dialog ---------- */
  function productDialog(p) {
    var full = isPhone();
    var images = ((p.images && p.images.nodes) || []).slice();
    if (!images.length && p.featuredImage) images.push(p.featuredImage);
    var opts = (p.options || []).filter(function (o) { return !(o.values.length === 1 && /^(title|default title)$/i.test(o.name + '') || (o.values.length === 1 && o.values[0] === 'Default Title')); });
    var variants = (p.variants && p.variants.nodes) || [];
    var first = variants.filter(function (v) { return v.availableForSale; })[0] || variants[0];
    var sel = {}; if (first) first.selectedOptions.forEach(function (o) { sel[o.name] = o.value; });
    var qty = 1, idx = 0;
    var optHtml = opts.map(function (o, oi) {
      var lab = 'nxs-ol' + oi;
      var seg = o.values.length <= 4 && o.values.every(function (v) { return String(v).length <= 14; });
      if (seg) {
        return '<div><p class="nxs-optlabel" id="' + lab + '">' + esc(o.name) + '</p><div class="nxs-seg" role="radiogroup" aria-labelledby="' + lab + '" data-opt="' + esc(o.name) + '">' +
          o.values.map(function (v) { return '<button type="button" role="radio" class="nxs-t" data-val="' + esc(v) + '" aria-checked="false" tabindex="-1"><svg class="nxs-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS.check + '"/></svg><span>' + esc(v) + '</span></button>'; }).join('') + '</div></div>';
      }
      return '<div><p class="nxs-optlabel" id="' + lab + '">' + esc(o.name) + '</p><button type="button" class="nxs-t nxs-select" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="' + lab + ' ' + lab + 'v" data-opt="' + esc(o.name) + '" data-menu="1"><span id="' + lab + 'v"></span>' + ic('down') + '</button></div>';
    }).join('');
    var html =
      '<div class="nxs-dhead">' + (full ? '<button type="button" class="nxs-t nxs-ib" data-act="close" aria-label="Close product details">' + ic('close') + '</button>' : '') +
      '<h2 id="%HID%" class="nxs-clamp">' + esc(p.title) + '</h2>' + (full ? '' : '<button type="button" class="nxs-t nxs-ib" data-act="close" aria-label="Close product details">' + ic('close') + '</button>') + '</div>' +
      '<div class="nxs-dcontent"><div class="nxs-pd">' +
      '<div><div class="nxs-car" role="region" aria-roledescription="carousel" aria-label="Product photos"><div class="nxs-track" aria-live="polite">' +
      images.map(function (im, i) { return '<img src="' + esc(img(im.url, 800)) + '" alt="' + esc(im.altText || (p.title + ', photo ' + (i + 1) + ' of ' + images.length)) + '" aria-hidden="' + (i ? 'true' : 'false') + '" loading="' + (i ? 'lazy' : 'eager') + '">'; }).join('') +
      '</div>' + (images.length > 1 ? '<button type="button" class="nxs-t nxs-ib nxs-nav nxs-prev" data-act="prev" aria-label="Previous photo">' + ic('left') + '</button><button type="button" class="nxs-t nxs-ib nxs-nav nxs-next" data-act="next" aria-label="Next photo">' + ic('right') + '</button>' : '') + '</div>' +
      (images.length > 1 ? '<div class="nxs-dots" role="group" aria-label="Choose photo">' + images.map(function (im, i) { return '<button type="button" class="nxs-t nxs-dot" data-dot="' + i + '" aria-label="Photo ' + (i + 1) + ' of ' + images.length + '"><span></span></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<div><span class="nxs-price" data-price></span><span class="nxs-compare" data-compare></span><div class="nxs-tag" data-avail></div></div>' +
      optHtml +
      '<div><p class="nxs-optlabel" id="nxs-qtyl">Quantity</p><div class="nxs-step" role="group" aria-labelledby="nxs-qtyl"><button type="button" class="nxs-t nxs-ib" data-act="minus" aria-label="Decrease quantity">' + ic('remove') + '</button><output data-qty aria-live="polite">1</output><button type="button" class="nxs-t nxs-ib" data-act="plus" aria-label="Increase quantity">' + ic('add') + '</button></div></div>' +
      (p.description ? '<p class="nxs-desc">' + esc(String(p.description).slice(0, 700)) + '</p>' : '') +
      '</div></div>' +
      '<div class="nxs-dactions"><button type="button" class="nxs-t nxs-btn nxs-btn-text" data-act="viewcart">View cart</button><button type="button" class="nxs-t nxs-btn nxs-btn-filled" data-act="add" data-autofocus>' + ic('cart') + '<span>Add to cart</span></button></div>';
    var d = modal({ html: html, cls: 'nxs-dialog' + (full ? ' nxs-full' : '') });
    var box = d.box;
    box.setAttribute('data-nxs', 'product');
    function current() { return variants.filter(function (v) { return v.selectedOptions.every(function (o) { return sel[o.name] == null || sel[o.name] === o.value || !opts.some(function (x) { return x.name === o.name; }); }); })[0] || null; }
    function availableWith(name, val) { return variants.some(function (v) { return v.availableForSale && v.selectedOptions.every(function (o) { return o.name === name ? o.value === val : (sel[o.name] == null || sel[o.name] === o.value || !opts.some(function (x) { return x.name === o.name; })); }); }); }
    function go(i) {
      if (!images.length) return; idx = (i + images.length) % images.length;
      var tr = box.querySelector('.nxs-track'); tr.style.transform = 'translateX(' + (-100 * idx) + '%)';
      [].forEach.call(tr.children, function (n, k) { n.setAttribute('aria-hidden', k === idx ? 'false' : 'true'); });
      [].forEach.call(box.querySelectorAll('.nxs-dot'), function (n, k) { n.setAttribute('aria-current', k === idx ? 'true' : 'false'); });
    }
    function paint() {
      var v = current();
      box.querySelector('[data-price]').textContent = v ? money(v.price) : money(p.priceRange && p.priceRange.minVariantPrice);
      var cmp = v && v.compareAtPrice && parseFloat(v.compareAtPrice.amount) > parseFloat(v.price.amount) ? money(v.compareAtPrice) : '';
      box.querySelector('[data-compare]').textContent = cmp; box.querySelector('[data-compare]').setAttribute('aria-label', cmp ? 'Was ' + cmp : '');
      var ok = !!(v && v.availableForSale);
      box.querySelector('[data-avail]').textContent = !v ? 'This combination is not available' : ok ? 'In stock' : 'Sold out';
      var add = box.querySelector('[data-act="add"]'); add.disabled = !ok || Store.busy; add.setAttribute('aria-disabled', String(!ok));
      box.querySelector('[data-qty]').textContent = qty;
      box.querySelector('[data-act="minus"]').disabled = qty <= 1;
      [].forEach.call(box.querySelectorAll('.nxs-seg'), function (g) {
        var name = g.getAttribute('data-opt');
        [].forEach.call(g.querySelectorAll('[role="radio"]'), function (b) {
          var on = sel[name] === b.getAttribute('data-val');
          b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
          b.querySelector('.nxs-ic').style.display = on ? '' : 'none';
          b.setAttribute('aria-disabled', String(!availableWith(name, b.getAttribute('data-val'))));
        });
        if (!g.querySelector('[aria-checked="true"]')) { var f0 = g.querySelector('[role="radio"]'); if (f0) f0.tabIndex = 0; }
      });
      [].forEach.call(box.querySelectorAll('[data-menu]'), function (b) { b.querySelector('span').textContent = sel[b.getAttribute('data-opt')] || 'Choose'; });
      if (v && v.image) { var k = images.map(function (im) { return im.url; }).indexOf(v.image.url); if (k >= 0 && k !== idx) go(k); }
    }
    function pick(name, val) { sel[name] = val; paint(); }
    function openMenu(btn) {
      var name = btn.getAttribute('data-opt'), o = opts.filter(function (x) { return x.name === name; })[0]; if (!o) return;
      closeMenus();
      var ul = el('ul', 'nxs-menu'); ul.setAttribute('role', 'listbox'); ul.setAttribute('aria-label', name); ul.tabIndex = -1;
      ul.innerHTML = o.values.map(function (v, i) { return '<li role="option" id="nxs-mo' + i + '" data-val="' + esc(v) + '" aria-selected="' + (sel[name] === v) + '"' + (availableWith(name, v) ? '' : ' aria-disabled="true"') + '>' + esc(v) + (availableWith(name, v) ? '' : ' (sold out)') + '</li>'; }).join('');
      box.appendChild(ul);
      try { var r = btn.getBoundingClientRect(); ul.style.left = Math.max(8, r.left) + 'px'; ul.style.top = Math.min(r.bottom + 4, (window.innerHeight || 800) - 330) + 'px'; ul.style.width = Math.max(200, r.width) + 'px'; } catch (e) {}
      var items = [].slice.call(ul.children), act = Math.max(0, o.values.indexOf(sel[name]));
      function mark() { items.forEach(function (li, i) { li.classList.toggle('nxs-active', i === act); }); ul.setAttribute('aria-activedescendant', items[act].id); try { items[act].scrollIntoView({ block: 'nearest' }); } catch (e) {} }
      function done(v) { menuOpen = null; try { ul.remove(); } catch (e) {} btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', outside, true); if (v != null) pick(name, v); try { btn.focus(); } catch (e) {} }
      function outside(e) { if (!ul.contains(e.target)) done(null); }
      ul.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) done(li.getAttribute('data-val')); });
      ul.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { act = (act + 1) % items.length; mark(); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { act = (act - 1 + items.length) % items.length; mark(); e.preventDefault(); }
        else if (e.key === 'Home') { act = 0; mark(); e.preventDefault(); } else if (e.key === 'End') { act = items.length - 1; mark(); e.preventDefault(); }
        else if (e.key === 'Enter' || e.key === ' ') { done(items[act].getAttribute('data-val')); e.preventDefault(); }
        else if (e.key === 'Escape') { done(null); e.preventDefault(); e.stopPropagation(); }
        else if (e.key === 'Tab') done(null);
      });
      document.addEventListener('pointerdown', outside, true);
      btn.setAttribute('aria-expanded', 'true'); menuOpen = function () { done(null); };
      mark(); ul.focus();
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !box.contains(b)) return;
      var a = b.getAttribute('data-act');
      if (b.getAttribute('role') === 'radio') { pick(b.closest('[data-opt]').getAttribute('data-opt'), b.getAttribute('data-val')); return; }
      if (b.hasAttribute('data-menu')) { openMenu(b); return; }
      if (b.hasAttribute('data-dot')) { go(+b.getAttribute('data-dot')); return; }
      if (a === 'close') d.close(null);
      else if (a === 'prev') go(idx - 1);
      else if (a === 'next') go(idx + 1);
      else if (a === 'minus') { qty = Math.max(1, qty - 1); paint(); }
      else if (a === 'plus') { qty = Math.min(99, qty + 1); paint(); }
      else if (a === 'viewcart') { d.close(null); cartSheet(); }
      else if (a === 'add') {
        var v = current(); if (!v || !v.availableForSale) return;
        b.disabled = true; b.querySelector('span').textContent = 'Adding...';
        Store.add(v.id, qty).then(function (r) {
          if (r.error) { b.disabled = false; b.querySelector('span').textContent = 'Add to cart'; snack('Could not add: ' + r.error); return; }
          d.close('added');
          snack('Added ' + qty + ' to cart', 'View cart', function () { cartSheet(); });
        });
      }
    });
    box.addEventListener('keydown', function (e) {
      var r = e.target.closest && e.target.closest('[role="radio"]');
      if (r && /Arrow(Left|Right|Up|Down)/.test(e.key)) {
        var g = [].slice.call(r.parentNode.querySelectorAll('[role="radio"]')), i = g.indexOf(r);
        i = (i + (/Right|Down/.test(e.key) ? 1 : -1) + g.length) % g.length; g[i].focus(); g[i].click(); e.preventDefault();
      } else if (e.target.closest && e.target.closest('.nxs-car') && /Arrow(Left|Right)/.test(e.key)) { go(idx + (e.key === 'ArrowRight' ? 1 : -1)); e.preventDefault(); }
    });
    var car = box.querySelector('.nxs-car'), sx = null;
    if (car) { car.addEventListener('pointerdown', function (e) { sx = e.clientX; }); car.addEventListener('pointerup', function (e) { if (sx != null && Math.abs(e.clientX - sx) > 40) go(idx + (e.clientX < sx ? 1 : -1)); sx = null; }); }
    go(0); paint();
    say(p.title + ', ' + box.querySelector('[data-price]').textContent);
    return d;
  }

  /* ---------- cart side sheet ---------- */
  var cartRec = null;
  function cartSheet() {
    if (cartRec && !cartRec.closed) { cartRec.render(); return cartRec; }
    var d = modal({ cls: 'nxs-cart', html: '<div class="nxs-dhead"><h2 id="%HID%">Cart</h2><button type="button" class="nxs-t nxs-ib" data-act="close" aria-label="Close cart">' + ic('close') + '</button></div><div class="nxs-dcontent" data-lines></div><div class="nxs-dactions" data-foot></div>', onClose: function () { cartRec = null; } });
    d.box.setAttribute('data-nxs', 'cart');
    cartRec = d;
    d.render = function () {
      var c = Store.cart, lines = (c && c.lines && c.lines.nodes) || [];
      var L = d.box.querySelector('[data-lines]'), F = d.box.querySelector('[data-foot]');
      d.box.setAttribute('aria-busy', String(Store.busy));
      if (!lines.length) {
        L.innerHTML = '<div class="nxs-empty">' + ic('cart') + '<p>Your cart is empty. Pick something from the shop and it will show up here.</p></div>';
        F.innerHTML = '<button type="button" class="nxs-t nxs-btn nxs-btn-tonal nxs-block" data-act="close">Keep shopping</button>';
      } else {
        L.innerHTML = '<ul class="nxs-lines" aria-label="Items in cart">' + lines.map(function (ln) {
          var m = ln.merchandise || {}, pr = m.product || {}, im = m.image || pr.featuredImage, vt = m.title && m.title !== 'Default Title' ? m.title : '';
          return '<li class="nxs-line" data-line="' + esc(ln.id) + '">' + (im ? '<img src="' + esc(img(im.url, 160)) + '" alt="">' : '<span></span>') +
            '<div><p class="nxs-line-title nxs-clamp">' + esc(pr.title || 'Item') + '</p>' + (vt ? '<div class="nxs-tag">' + esc(vt) + '</div>' : '') + '<div class="nxs-tag">' + esc(money(m.price)) + ' each</div></div>' +
            '<div class="nxs-row"><div class="nxs-step" role="group" aria-label="Quantity for ' + esc(pr.title || 'item') + '"><button type="button" class="nxs-t nxs-ib" data-act="dec" aria-label="Decrease quantity"' + (Store.busy ? ' disabled' : '') + '>' + ic('remove') + '</button><output aria-live="polite">' + ln.quantity + '</output><button type="button" class="nxs-t nxs-ib" data-act="inc" aria-label="Increase quantity"' + (Store.busy ? ' disabled' : '') + '>' + ic('add') + '</button></div>' +
            '<span class="nxs-price">' + esc(money(ln.cost && ln.cost.totalAmount)) + '</span><button type="button" class="nxs-t nxs-ib" data-act="rm" aria-label="Remove ' + esc(pr.title || 'item') + '"' + (Store.busy ? ' disabled' : '') + '>' + ic('del') + '</button></div></li>';
        }).join('') + '</ul>' +
          '<div class="nxs-tot"><span>Subtotal (' + c.totalQuantity + ' item' + (c.totalQuantity === 1 ? '' : 's') + ')</span><span class="nxs-price">' + esc(money(c.cost && c.cost.subtotalAmount)) + '</span></div><p class="nxs-note">Shipping and taxes are worked out at checkout. Checkout opens in its own window; this page stays where it is.</p>';
        F.innerHTML = '<button type="button" class="nxs-t nxs-btn nxs-btn-filled nxs-block" data-act="checkout"' + (Store.busy ? ' disabled' : '') + '>' + ic('open') + '<span>Checkout</span></button>';
      }
      [].forEach.call(d.box.querySelectorAll('button'), ripple);
    };
    d.box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-act'), li = b.closest('[data-line]'), id = li && li.getAttribute('data-line');
      var ln = id && Store.cart && Store.cart.lines.nodes.filter(function (x) { return x.id === id; })[0];
      if (a === 'close') d.close(null);
      else if (a === 'inc' && ln) Store.update(id, ln.quantity + 1).then(feedback);
      else if (a === 'dec' && ln) Store.update(id, ln.quantity - 1).then(feedback);
      else if (a === 'rm' && ln) Store.remove(id).then(function (r) { feedback(r); if (!r.error) snack('Removed from cart'); });
      else if (a === 'checkout') checkout();
    });
    function feedback(r) { if (r && r.error) snack('Cart update failed: ' + r.error); }
    d.render();
    return d;
  }

  /* ---------- checkout: hosted page in a centered popup ---------- */
  var popupWatch = null;
  function checkout() {
    var c = Store.cart;
    if (!c || !c.checkoutUrl || !c.totalQuantity) { snack('Your cart is empty.'); return null; }
    var url = c.checkoutUrl, w = Math.min(520, (window.screen && screen.availWidth) || 520), h = Math.min(760, ((window.screen && screen.availHeight) || 800) - 40);
    var left = Math.max(0, ((window.screenX || 0) + ((window.outerWidth || w) - w) / 2) | 0), top = Math.max(0, ((window.screenY || 0) + ((window.outerHeight || h) - h) / 2) | 0);
    var pop = null;
    try { pop = window.open(url, 'nxshop_checkout', 'popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top + ',resizable=yes,scrollbars=yes'); } catch (e) { pop = null; }
    if (!pop || pop.closed) {
      var d = modal({ html: '<div class="nxs-dhead"><h2 id="%HID%">Open secure checkout</h2></div><div class="nxs-dcontent"><p class="nxs-desc" style="font-size:16px;line-height:24px">Your browser blocked the checkout window. Checkout is hosted by the store and cannot run inside this page, so it needs its own window. Your cart and this page stay as they are.</p></div><div class="nxs-dactions"><button type="button" class="nxs-t nxs-btn nxs-btn-text" data-act="cancel">Not now</button><a class="nxs-t nxs-btn nxs-btn-filled" data-act="go" href="' + esc(url) + '" target="_blank" rel="noopener" style="text-decoration:none" data-autofocus>' + ic('open') + '<span>Open checkout</span></a></div>' });
      d.box.setAttribute('data-nxs', 'checkout-blocked'); ripple(d.box.querySelector('a'));
      d.box.addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (!b) return; if (b.getAttribute('data-act') === 'cancel') d.close(null); else setTimeout(function () { d.close('opened'); }, 0); });
      return d;
    }
    try { pop.opener = null; } catch (e) {}
    try { pop.focus(); } catch (e) {}
    snack('Checkout opened in a new window. This page stays here.');
    clearInterval(popupWatch);
    popupWatch = setInterval(function () { try { if (pop.closed) { clearInterval(popupWatch); Store.loadCart(); } } catch (e) { clearInterval(popupWatch); } }, 1500);
    return pop;
  }

  /* ================= views ================= */
  var Views = {
    list: [], inset: 0,
    sheetLift: function () { var l = 0; this.list.forEach(function (v) { if (v.layout() === 'sheet') l = Math.max(l, v.root.offsetHeight || 64); }); return l; }
  };
  function View(host, kind) {
    var v = this; v.kind = kind; v.host = host; v.group = 'all'; v.track = null; v.q = ''; v.state = 'expanded';
    if (kind === 'pinned' || kind === 'gadget') { var saved = lsGet(LS_STATE + '_' + kind); if (saved === 'collapsed') v.state = 'collapsed'; }
    var root = v.root = el(kind === 'page' ? 'section' : 'aside', 'nxs-root');
    root.setAttribute('data-nxs', 'shop-' + kind);
    root.setAttribute('aria-label', "O'WAKA'S shop");
    if (kind !== 'page') root.setAttribute('role', 'complementary');
    root.innerHTML =
      '<div class="nxs-frame"><div class="nxs-body">' +
      '<div class="nxs-handle" role="button" tabindex="0" aria-label="Shop sheet handle. Drag, or press Enter to expand or collapse" data-act="handle"><span></span></div>' +
      '<button type="button" class="nxs-t nxs-peek nxs-sl" data-act="expand" aria-label="Expand O\'WAKA\'S shop">' + ic('store') + '<span class="nxs-grow">O\'WAKA\'S</span><span class="nxs-cartbtn nxs-t" aria-hidden="true">' + ic('cart') + '<span class="nxs-badge" data-badge hidden></span></span>' + ic('up') + '</button>' +
      '<div class="nxs-rail" role="navigation" aria-label="Shop rail"><button type="button" class="nxs-t nxs-fab" data-act="expand" aria-label="Expand O\'WAKA\'S shop" aria-expanded="false">' + ic('store') + '</button>' +
      '<button type="button" class="nxs-t nxs-ib nxs-cartbtn" data-act="cart" aria-label="Cart">' + ic('cart') + '<span class="nxs-badge" data-badge hidden></span></button><span class="nxs-raillabel" aria-hidden="true">O\'WAKA\'S</span></div>' +
      '<div class="nxs-main">' +
      '<header class="nxs-bar"><h2 class="nxs-title">O\'WAKA\'S<span class="nxs-sub">Nexus Logistics traveling merchant</span></h2>' +
      '<button type="button" class="nxs-t nxs-ib nxs-cartbtn" data-act="cart" aria-label="Cart">' + ic('cart') + '<span class="nxs-badge" data-badge hidden></span></button>' +
      (kind === 'page' ? '' : '<button type="button" class="nxs-t nxs-ib" data-act="collapse" aria-expanded="true" aria-label="Collapse shop">' + ic(kind === 'pinned' ? 'right' : 'down') + '</button>') + '</header>' +
      '<div class="nxs-search" role="search">' + ic('search') + '<label class="nxs-sr" for="nxs-q-' + kind + '">Search the shop</label><input id="nxs-q-' + kind + '" type="search" placeholder="Search O\'WAKA\'S" autocomplete="off" enterkeyhint="search"><button type="button" class="nxs-t nxs-ib" data-act="clear" aria-label="Clear search" hidden>' + ic('close') + '</button></div>' +
      '<div class="nxs-chips" role="listbox" aria-label="Filter by collection" aria-orientation="horizontal"></div>' +
      (MASTERY_ON ? '<div class="nxs-gear" role="group" aria-label="Gear for your track" hidden></div>' : '') +
      '<div class="nxs-scroll"><p class="nxs-status" role="status" aria-live="polite"></p><ul class="nxs-grid" aria-label="Products"></ul></div>' +
      '</div></div></div>';
    theme(root);
    if (reducedMotion()) root.classList.add('nxs-rm');
    host.appendChild(root);
    [].forEach.call(root.querySelectorAll('button'), ripple);
    v.$ = function (s) { return root.querySelector(s); };
    var input = v.$('input');
    var tmr = null;
    input.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { v.q = input.value.trim().toLowerCase(); v.$('[data-act="clear"]').hidden = !input.value; v.renderGrid(); }, 150); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape' && input.value) { input.value = ''; v.q = ''; v.$('[data-act="clear"]').hidden = true; v.renderGrid(); e.stopPropagation(); } });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act],[data-pid],[data-track],[role="option"]'); if (!b || !root.contains(b)) return;
      if (b.getAttribute('role') === 'option') { v.setGroup(b.getAttribute('data-g')); return; }
      var tk = b.getAttribute('data-track');
      if (tk) { v.setTrack(v.track === tk ? null : tk); return; }
      var pid = b.getAttribute('data-pid');
      if (pid) { var p = Store.products.filter(function (x) { return x.id === pid; })[0]; if (p) productDialog(p); return; }
      var a = b.getAttribute('data-act');
      if (a === 'expand') { if (v._dragged) { v._dragged = false; return; } v.setState('expanded'); }
      else if (a === 'collapse') v.setState('collapsed');
      else if (a === 'cart') cartSheet();
      else if (a === 'clear') { input.value = ''; v.q = ''; b.hidden = true; v.renderGrid(); input.focus(); }
      else if (a === 'retry') { Store.load(); Store.loadCart(); }
      else if (a === 'track-clear') v.setTrack(null);
      else if (a === 'handle') { if (!v._dragged) v.setState(v.state === 'expanded' ? 'collapsed' : 'expanded'); v._dragged = false; }
    });
    root.addEventListener('keydown', function (e) {
      var o = e.target.closest && e.target.closest('[role="option"]');
      if (o) {
        var all = [].slice.call(root.querySelectorAll('.nxs-chip')), i = all.indexOf(o), n = i;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = Math.min(all.length - 1, i + 1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = Math.max(0, i - 1);
        else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = all.length - 1;
        else if (e.key === 'Enter' || e.key === ' ') { v.setGroup(o.getAttribute('data-g')); e.preventDefault(); return; }
        else return;
        e.preventDefault(); all[n].focus(); v.setGroup(all[n].getAttribute('data-g'), true); return;
      }
      if (e.target.getAttribute && e.target.getAttribute('data-act') === 'handle') {
        if (e.key === 'Enter' || e.key === ' ') { v.setState(v.state === 'expanded' ? 'collapsed' : 'expanded'); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { v.setState('expanded'); e.preventDefault(); } else if (e.key === 'ArrowDown') { v.setState('collapsed'); e.preventDefault(); }
      }
    });
    var sc = v.$('.nxs-scroll');
    sc.addEventListener('scroll', function () { v.$('.nxs-bar').classList.toggle('nxs-raised', sc.scrollTop > 0); });
    v.bindDrag();
    v.applyLayout();
    v.renderAll();
    Store.on(function (what) { if (what === 'products') v.renderAll(); else v.renderBadge(); });
    Views.list.push(v);
  }
  View.prototype.layout = function () {
    if (this.kind === 'page') return 'page';
    if (this.kind === 'gadget') return (isPhone() && !Views.hasPage) ? 'sheet' : 'gadget';
    return isPhone() ? 'sheet' : 'side';
  };
  View.prototype.applyLayout = function () {
    var r = this.root, L = this.layout();
    ['nxs-side', 'nxs-sheet', 'nxs-page', 'nxs-gadget'].forEach(function (c) { r.classList.remove(c); });
    r.classList.add('nxs-' + L);
    r.setAttribute('data-layout', L);
    r.style.setProperty('--nxs-inset', (L === 'side' || L === 'sheet' ? Views.inset : 0) + 'px');
    if (L === 'sheet' && this.state === 'expanded' && !r.style.getPropertyValue('--nxs-sheet-h')) r.style.setProperty('--nxs-sheet-h', '88vh');
    var col = this.$('[data-act="collapse"]');
    if (col) col.innerHTML = ic(L === 'side' ? 'right' : 'down');
    this.setState(this.kind === 'page' ? 'expanded' : this.state, true);
  };
  View.prototype.setState = function (s, quiet) {
    if (this.kind === 'page') s = 'expanded';
    this.state = s === 'collapsed' ? 'collapsed' : 'expanded';
    var r = this.root, col = this.state === 'collapsed';
    r.classList.toggle('nxs-collapsed', col);
    r.classList.toggle('nxs-expanded', !col);
    r.setAttribute('data-state', this.state);
    var main = this.$('.nxs-main'); if (main) { if (col) main.setAttribute('aria-hidden', 'true'); else main.removeAttribute('aria-hidden'); }
    try { if ('inert' in main) main.inert = col; } catch (e) {}
    [].forEach.call(r.querySelectorAll('[data-act="expand"]'), function (b) { b.setAttribute('aria-expanded', String(!col)); });
    var cb = this.$('[data-act="collapse"]'); if (cb) cb.setAttribute('aria-expanded', String(!col));
    var h = this.$('.nxs-handle'); if (h) h.setAttribute('aria-expanded', String(!col));
    if (this.kind !== 'page') lsSet(LS_STATE + '_' + this.kind, this.state);
    if (!quiet) {
      say(col ? "O'WAKA'S shop collapsed" : "O'WAKA'S shop expanded");
      var t = !col ? this.$('input') : this.layout() === 'sheet' ? this.$('.nxs-peek') : this.$('.nxs-fab');
      try { if (t) t.focus(); } catch (e) {}
    }
    if (layer) layer.style.setProperty('--nxs-snack-lift', Views.sheetLift() + 'px');
  };
  View.prototype.bindDrag = function () {
    var v = this, h = this.$('.nxs-handle'), pk = this.$('.nxs-peek'), y0 = 0, h0 = 0, on = false;
    function y(e) { return e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY; }
    function down(e) { if (v.layout() !== 'sheet') return; on = true; v._dragged = false; y0 = y(e); h0 = v.root.getBoundingClientRect().height || (v.state === 'collapsed' ? 64 : (window.innerHeight || 800) * 0.88); v.root.classList.add('nxs-dragging'); try { if (e.pointerId != null && h.setPointerCapture) h.setPointerCapture(e.pointerId); } catch (er) {} }
    function move(e) {
      if (!on) return; var dy = y0 - y(e); if (Math.abs(dy) > 4) v._dragged = true;
      var max = (window.innerHeight || 800) - Views.inset - 24, nh = Math.max(64, Math.min(max, h0 + dy));
      v.root.classList.remove('nxs-collapsed'); v.root.style.setProperty('--nxs-sheet-h', nh + 'px'); v._dragH = nh;
      if (e.cancelable) e.preventDefault();
    }
    function up() {
      if (!on) return; on = false; v.root.classList.remove('nxs-dragging');
      if (!v._dragged) return;
      var max = (window.innerHeight || 800) - Views.inset - 24, nh = v._dragH || 64;
      if (nh < Math.max(140, max * 0.35)) { v.root.style.setProperty('--nxs-sheet-h', '88vh'); v.setState('collapsed'); }
      else { v.root.style.setProperty('--nxs-sheet-h', (nh > max * 0.7 ? '88vh' : nh + 'px')); v.setState('expanded'); }
    }
    h.addEventListener('pointerdown', down); pk.addEventListener('pointerdown', down); window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    h.addEventListener('touchstart', function (e) { if (!window.PointerEvent) down(e); }, { passive: true });
    pk.addEventListener('touchstart', function (e) { if (!window.PointerEvent) down(e); }, { passive: true });
    window.addEventListener('touchmove', function (e) { if (!window.PointerEvent) move(e); }, { passive: false });
    window.addEventListener('touchend', function () { if (!window.PointerEvent) up(); });
  };
  View.prototype.setGroup = function (g, keepFocus, fromTrack) {
    this.group = g || 'all';
    if (!fromTrack && this.track) { this.track = null; this.renderGear(); }
    [].forEach.call(this.root.querySelectorAll('.nxs-chip'), function (c) {
      var on = c.getAttribute('data-g') === g;
      c.setAttribute('aria-selected', String(on)); c.tabIndex = on ? 0 : -1;
      var s = c.querySelector('span'); var chk = s.querySelector('.nxs-ic'); if (chk) chk.style.display = on ? '' : 'none';
    });
    this.renderGrid();
  };
  View.prototype.renderAll = function () { this.renderChips(); this.renderGear(); this.renderGrid(); this.renderBadge(); };
  View.prototype.setTrack = function (id) {
    if (!MASTERY_ON) { this.track = null; return; }
    var t = TRACKS.filter(function (x) { return x.id === id; })[0] || null;
    this.track = t ? t.id : null;
    if (t) this.setGroup('all', false, true);
    this.renderGear(); this.renderGrid();
    say(t ? 'Gear for ' + t.label + ': ' + t.gear : 'Track filter cleared');
  };
  View.prototype.renderGear = function () {
    var v = this, box = this.$('.nxs-gear'); if (!MASTERY_ON || !box) { v.track = null; return; }
    if (Store.status !== 'ready') { box.hidden = true; box.innerHTML = ''; return; }
    var have = {}; Store.groups.forEach(function (g) { have[g.id] = g.count; });
    var mine = masteryFocus();
    var tiles = TRACKS.map(function (t) { var n = 0; t.groups.forEach(function (g) { n += have[g] || 0; }); return { t: t, n: n }; }).filter(function (x) { return x.n > 0; });
    if (!tiles.length) { box.hidden = true; box.innerHTML = ''; v.track = null; return; }
    if (v.track && !tiles.some(function (x) { return x.t.id === v.track; })) v.track = null;
    tiles.sort(function (a, b) { return (b.t.id === mine) - (a.t.id === mine); });
    box.hidden = false;
    box.innerHTML = '<div class="nxs-gear-h"><span id="nxs-gear-h-' + v.kind + '">Gear for your track</span>' + (v.track ? '<button type="button" class="nxs-t nxs-gt-clear" data-act="track-clear">Clear</button>' : '') + '</div>' +
      '<div class="nxs-gear-row">' + tiles.map(function (x) {
        var on = v.track === x.t.id;
        return '<button type="button" class="nxs-t nxs-gt" data-track="' + x.t.id + '" aria-pressed="' + on + '" aria-label="' + esc(x.t.gear + ' for ' + x.t.label + ', ' + x.n + ' items' + (x.t.id === mine ? ', your current Mastery track' : '')) + '">' +
          '<span class="nxs-gt-cur" aria-hidden="true">&#9656;</span><span class="nxs-gt-k">' + esc(x.t.label) + '</span><span class="nxs-gt-t">' + esc(x.t.gear) + '</span>' +
          '<span class="nxs-gt-n">' + x.n + ' item' + (x.n === 1 ? '' : 's') + (x.t.id === mine ? ' <span class="nxs-gt-you">Your track</span>' : '') + '</span></button>';
      }).join('') + '</div>';
    box.setAttribute('aria-labelledby', 'nxs-gear-h-' + v.kind);
    [].forEach.call(box.querySelectorAll('button'), ripple);
  };
  View.prototype.renderChips = function () {
    var v = this, box = this.$('.nxs-chips');
    var gs = [{ id: 'all', label: 'All', count: Store.products.length }].concat(Store.groups);
    if (Store.status !== 'ready') { box.innerHTML = ''; return; }
    if (!gs.some(function (g) { return g.id === v.group; })) v.group = 'all';
    box.innerHTML = gs.map(function (g) { return '<button type="button" class="nxs-t nxs-chip" role="option" data-g="' + g.id + '" aria-selected="false" tabindex="-1"><span>' + ic('check') + esc(g.label) + '</span></button>'; }).join('');
    [].forEach.call(box.querySelectorAll('button'), ripple);
    this.setGroup(v.group);
  };
  View.prototype.renderGrid = function () {
    var v = this, grid = this.$('.nxs-grid'), st = this.$('.nxs-status');
    if (Store.status === 'loading' || Store.status === 'idle') {
      st.textContent = 'Loading the shop...'; this.root.setAttribute('aria-busy', 'true');
      grid.innerHTML = '<li class="nxs-skel" aria-hidden="true"></li><li class="nxs-skel" aria-hidden="true"></li><li class="nxs-skel" aria-hidden="true"></li><li class="nxs-skel" aria-hidden="true"></li>';
      return;
    }
    this.root.setAttribute('aria-busy', 'false');
    if (Store.status === 'offline') {
      this.root.setAttribute('data-shop', 'offline');
      st.textContent = 'Shop offline';
      grid.innerHTML = '<li class="nxs-empty" style="grid-column:1/-1">' + ic('offline') + '<strong style="font-size:22px;line-height:28px;font-weight:400">Shop offline</strong><span>O\'Waka\'s cart is packed up for now. Check your connection and try again.</span><button type="button" class="nxs-t nxs-btn nxs-btn-tonal" data-act="retry">' + ic('refresh') + '<span>Try again</span></button></li>';
      ripple(grid.querySelector('button'));
      return;
    }
    this.root.setAttribute('data-shop', 'ready');
    var tr = v.track ? TRACKS.filter(function (x) { return x.id === v.track; })[0] : null;
    var list = Store.products.filter(function (p) {
      if (tr && tr.groups.indexOf(p._g) < 0) return false;
      if (v.group !== 'all' && p._g !== v.group) return false;
      if (v.q) return ((p.title || '') + ' ' + (p.productType || '') + ' ' + (p.vendor || '')).toLowerCase().indexOf(v.q) >= 0;
      return true;
    });
    var gl = tr ? 'gear for ' + tr.label : v.group === 'all' ? 'all collections' : ((Store.groups.filter(function (g) { return g.id === v.group; })[0] || {}).label || '');
    st.textContent = list.length + ' item' + (list.length === 1 ? '' : 's') + ' in ' + gl + (v.q ? ' matching "' + v.q + '"' : '');
    if (!list.length) { grid.innerHTML = '<li class="nxs-empty" style="grid-column:1/-1">' + ic('search') + '<span>Nothing here yet, friend. Try another collection or search.</span></li>'; return; }
    grid.innerHTML = list.map(function (p) {
      var im = p.featuredImage || (p.images && p.images.nodes && p.images.nodes[0]);
      var pr = money(p.priceRange && p.priceRange.minVariantPrice), many = (p.variants && p.variants.nodes || []).some(function (x) { return x.price && p.priceRange && x.price.amount !== p.priceRange.minVariantPrice.amount; });
      return '<li><button type="button" class="nxs-t nxs-card" data-pid="' + esc(p.id) + '" aria-label="' + esc(p.title + ', ' + (many ? 'from ' : '') + pr + (p.availableForSale ? '' : ', sold out')) + '">' +
        (im ? '<img class="nxs-thumb" src="' + esc(img(im.url, 400)) + '" alt="" loading="lazy">' : '<span class="nxs-thumb"></span>') +
        '<span class="nxs-cbody"><span class="nxs-name nxs-clamp">' + esc(p.title) + '</span><span class="nxs-price">' + (many ? '<span class="nxs-tag">from </span>' : '') + esc(pr) + '</span>' + (p.availableForSale ? '' : '<span class="nxs-tag">Sold out</span>') + '</span></button></li>';
    }).join('');
    [].forEach.call(grid.querySelectorAll('button'), ripple);
  };
  View.prototype.renderBadge = function () {
    var n = Store.count();
    [].forEach.call(this.root.querySelectorAll('[data-badge]'), function (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : String(n); });
    [].forEach.call(this.root.querySelectorAll('[data-act="cart"]'), function (b) { b.setAttribute('aria-label', 'Cart, ' + n + ' item' + (n === 1 ? '' : 's')); });
    var pk = this.$('.nxs-peek'); if (pk) pk.setAttribute('aria-label', "Expand O'WAKA'S shop. Cart has " + n + ' item' + (n === 1 ? '' : 's'));
  };

  /* the pinned shop cannot be closed: if anything removes or hides it, put it back */
  function guard(v) {
    var host = v.host;
    try {
      new MutationObserver(function () {
        if (!v.root.isConnected) { try { host.appendChild(v.root); } catch (e) {} }
        var cs = v.root.style;
        if (cs.display === 'none' || cs.visibility === 'hidden' || v.root.hidden) { cs.display = ''; cs.visibility = ''; v.root.hidden = false; }
      }).observe(host, { childList: true });
      new MutationObserver(function () {
        var cs = v.root.style;
        if (cs.display === 'none' || cs.visibility === 'hidden' || v.root.hidden || cs.opacity === '0') { cs.display = ''; cs.visibility = ''; cs.opacity = ''; v.root.hidden = false; }
      }).observe(v.root, { attributes: true, attributeFilter: ['style', 'hidden'] });
    } catch (e) {}
    setInterval(function () { if (!v.root.isConnected && host.isConnected) host.appendChild(v.root); }, 3000);
  }

  if (MASTERY_ON) try { window.addEventListener('nx-mastery', function () { Views.list.forEach(function (v) { try { v.renderGear(); } catch (e) {} }); }); } catch (e) {}
  function relayout() { Views.list.forEach(function (v) { v.applyLayout(); }); if (layer) getLayer(); }
  var rz = null;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(relayout, 100); });

  /* ================= audit (MD1 + accessibility self-check) ================= */
  function audit() {
    var out = { touchTargets: { checked: 0, failed: [] }, contrast: [], aria: [], typeScaleMobilePx: 16 };
    var scope = [].slice.call(document.querySelectorAll('.nxs-root, .nxs-layer'));
    scope.forEach(function (s) {
      [].forEach.call(s.querySelectorAll('button, a[href], [role="button"], [role="option"], [role="radio"], input'), function (b) {
        if (b.closest('[hidden]') || b.tagName === 'LI') return;
        out.touchTargets.checked++;
        var r = b.getBoundingClientRect ? b.getBoundingClientRect() : null;
        var measured = r && r.width && r.height;
        var ok = measured ? (r.width >= 47.5 && r.height >= 47.5) : (b.classList.contains('nxs-t') || b.classList.contains('nxs-handle') || b.tagName === 'INPUT');
        if (!ok) out.touchTargets.failed.push((b.getAttribute('aria-label') || b.textContent || b.tagName).trim().slice(0, 40));
        if (b.tagName === 'BUTTON' && !(b.getAttribute('aria-label') || b.textContent.trim() || b.getAttribute('aria-labelledby'))) out.aria.push('unlabeled button');
      });
    });
    var P = FFX, M = gm();
    try { var root = document.querySelector('.nxs-root'); if (root && M) { var cs = getComputedStyle(root); P = {}; Object.keys(FFX).forEach(function (k) { var val = (root.style.getPropertyValue('--gm-sys-color-' + k) || cs.getPropertyValue('--gm-sys-color-' + k) || FFX[k]).trim(); P[k] = /^#[0-9a-f]{3,6}$/i.test(val) ? val : FFX[k]; }); } } catch (e) {}
    [['on-surface', 'surface-container-low', 'body text on the panel'], ['on-surface-variant', 'surface-container-low', 'secondary text on the panel'], ['on-surface', 'surface-container', 'card title'], ['tertiary', 'surface-container', 'card price'], ['tertiary', 'surface-container-high', 'dialog price'], ['on-surface-variant', 'surface-container-high', 'search placeholder / dialog body'], ['on-primary', 'primary', 'filled button (Add to cart, Checkout)'], ['on-primary-container', 'primary-container', 'FAB'], ['on-secondary-container', 'secondary-container', 'selected chip / segment, tonal button'], ['primary', 'surface-container-high', 'text button in dialog'], ['on-surface', 'surface-container-high', 'dialog headline'], ['on-error', 'error', 'cart badge'], ['inverse-on-surface', 'inverse-surface', 'snackbar text'], ['inverse-primary', 'inverse-surface', 'snackbar action'], ['secondary', 'surface-container-low', 'focus ring (3:1 non-text)'], ['outline', 'surface-container-low', 'chip / stepper outline (3:1 non-text)'], ['tertiary', 'surface-container-low', 'cart line prices'], ['on-surface', 'surface-container', 'variant menu items'], ['on-surface', 'surface-container-highest', 'carousel arrow icons (3:1 non-text)'], ['on-primary-container', 'surface-container-low', 'rail label / FAB icon on panel (3:1 non-text)'], ['on-surface', 'surface-bright', 'gear tile title (lightest stop)'], ['on-surface-variant', 'surface-bright', 'gear tile track label (lightest stop)'], ['on-tertiary', 'tertiary', 'Your track badge'], ['tertiary', 'surface-container', 'gear tile cursor / pressed ring (3:1 non-text)']].forEach(function (x) {
      var r = contrast(P[x[0]], P[x[1]]), nonText = /3:1/.test(x[2]);
      out.contrast.push({ fg: x[0], bg: x[1], use: x[2], fgHex: P[x[0]], bgHex: P[x[1]], ratio: r, need: nonText ? 3 : 4.5, pass: r >= (nonText ? 3 : 4.5) });
    });
    out.pass = !out.touchTargets.failed.length && out.contrast.every(function (c) { return c.pass; }) && !out.aria.length;
    return out;
  }

  /* ================= public API ================= */
  function setInset(px) { Views.inset = Math.max(0, px | 0); relayout(); }
  var API = {
    version: '1.3.0', style: 'md1', variant: NXS_VARIANT, tracks: TRACKS, mastery: MASTERY_ON,
    setTrack: function (id) { Views.list.forEach(function (v) { v.setTrack(id); }); },
    store: Store,
    views: Views.list,
    mount: function (host, kind) {
      host = typeof host === 'string' ? document.querySelector(host) : host;
      if (!host) return null;
      if (host.__nxsView) return host.__nxsView;
      injectCss();
      if (kind === 'page') Views.hasPage = true;
      var v = new View(host, kind || 'pinned'); host.__nxsView = v;
      if (kind !== 'page') guard(v);
      if (kind === 'page') relayout();
      /* 1.3: products load on the visitor's action (OWKVault.ensure), never at mount */
      return v;
    },
    expand: function () { if (window.OWKVault) window.OWKVault.open(); Views.list.forEach(function (v) { v.setState('expanded'); }); },
    collapse: function () { Views.list.forEach(function (v) { v.setState('collapsed'); }); },
    toggle: function () { Views.list.forEach(function (v) { v.setState(v.state === 'expanded' ? 'collapsed' : 'expanded'); }); },
    openCart: cartSheet, checkout: checkout,
    openProduct: function (idOrHandle) { var p = Store.products.filter(function (x) { return x.id === idOrHandle || x.handle === idOrHandle; })[0]; return p ? productDialog(p) : null; },
    reload: function () { return Promise.all([Store.load(), Store.loadCart()]); },
    ensure: function () { return window.OWKVault ? window.OWKVault.ensure(true) : Promise.all([Store.load(), Store.loadCart()]); },
    setInset: setInset, relayout: relayout, audit: audit, contrast: contrast,
    setToken: function (t) { NX_SHOP_TOKEN = String(t || ''); },
    tokensSource: function () { return gm() ? 'gundam' : 'embedded'; },
    isPhone: isPhone
  };

  /* ---------- .life boot: #owk-mini-host (sidebar gadget) + #owk-shop-host (O'WAKA'S page) ---------- */
  window.NXShop = API; window.OWKShop = API;
  window.owkShopExpand = function () { API.expand(); };
  window.owkShopCollapse = function () { API.collapse(); };
  window.owkShopCart = function () { API.openCart(); };
  window.owkShopCheckout = function () { return API.checkout(); };
  window.owkShopOpenProduct = function (handle) { return API.openProduct(handle); };
  window.owkShopAudit = function () { return API.audit(); };
  var owkInsetSet = false;
  /* open the vault when it scrolls into view, but only after the visitor has scrolled, tapped or typed */
  var owkGest = false, owkPending = [];
  ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) {
    window.addEventListener(ev, function onG() { if (owkGest) return; owkGest = true; owkPending.forEach(function (f) { f(); }); owkPending = []; }, { passive: true, capture: true });
  });
  function owkWatch(host, v) {
    if (!v || v.isOpen || !('IntersectionObserver' in window)) return;
    var start = function () {
      try {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > 0.25) { io.disconnect(); v.open(true); } }); }, { threshold: [0, 0.25, 0.5] });
        io.observe(host);
      } catch (e) {}
    };
    if (owkGest) start(); else owkPending.push(start);
  }
  function owkBoot() {
    var page = document.getElementById('owk-shop-host'), mini = document.getElementById('owk-mini-host');
    try {
      if (!owkInsetSet) { owkInsetSet = true; API.setInset(0); }
      injectCss();
      [page, mini].forEach(function (h) { if (h && !h.__owv && !h.__nxsView) { var v = window.OWKVault.mount(h, { site: 'life', wide: h === page }); h.__nxsView = v; owkWatch(h, v); } });
    } catch (e) { try { console.warn('owakas shop boot', e); } catch (_) {} }
    return !!(page && page.__nxsView) + !!(mini && mini.__nxsView);
  }
  function owkStart() {
    if (owkBoot() === 2) return;
    /* Blogger can add widget markup late: watch for a missing host for up to 15 s (cheap check, no re-render) */
    try {
      var mo = new MutationObserver(function () {
        var p = document.getElementById('owk-shop-host'), m = document.getElementById('owk-mini-host');
        if ((p && !p.__nxsView) || (m && !m.__nxsView)) { if (owkBoot() === 2) mo.disconnect(); }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(function () { mo.disconnect(); }, 15000);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', owkStart); else owkStart();
})();

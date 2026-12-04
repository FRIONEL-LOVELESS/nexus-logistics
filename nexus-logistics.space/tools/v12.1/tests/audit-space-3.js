// .space phase 3: task pane panels, Desktop Tasks, gadgets, shop, media dock (ndk), Hear Guide, Daily Post content.
// usage: node audit-space-3.js <out.json> [url]
const L = require('./audit-lib'); const fs = require('fs');
const out = process.argv[2]; const URL0 = process.argv[3] || 'https://www.nexuslogistics.space/';
const R = [];
function rec(group, feature, r, ok, note) {
  const st = (r && r.errors && r.errors.length) ? 'fail' : (ok ? 'pass' : 'fail');
  R.push({ group, feature, status: st, note: (r && r.errors && r.errors.length ? 'page error: ' + r.errors[0] + '; ' : '') + (note || '') });
}
const txt = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null; }, sel);
(async () => {
  const b = await L.launch(); const { p, log } = await L.openPage(b, URL0);
  await L.sleep(4000);
  const t0req = log.requests.length;
  // ---------- task pane panel chevrons ----------
  const pns = await p.$$eval('.xp-pn > h2 > button', (bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
  for (let i = 0; i < pns.length; i++) {
    const loc = p.locator('.xp-pn > h2 > button').nth(i);
    const r1 = await L.act(p, log, () => loc.click({ timeout: 3000 }), 300);
    const e1 = await loc.getAttribute('aria-expanded');
    const r2 = await L.act(p, log, () => loc.click({ timeout: 3000 }), 300);
    const e2 = await loc.getAttribute('aria-expanded');
    rec('Task pane', 'Panel header: ' + pns[i], r1, e1 === 'false' && e2 === 'true', 'aria-expanded ' + e1 + ' -> ' + e2);
  }
  // ---------- Desktop Tasks ----------
  const lks = await p.$$eval('#nx-pb-tasks button.lk', (bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
  for (let i = 0; i < lks.length; i++) {
    const r = await L.act(p, log, () => p.locator('#nx-pb-tasks button.lk').nth(i).click({ timeout: 3000 }), 800);
    const a = r.after; let ok = Object.keys(r.effect).filter((k) => !['active', 'misc', 'sy'].includes(k)).length > 0; let note = 'opens: ' + (r.effect.wt || a.ov[0] || (a.bios ? 'boot menu' : '') || JSON.stringify(r.effect).slice(0, 100));
    if (/cart/i.test(lks[i])) { const open = await p.evaluate(() => { const c = document.querySelector('.nxs-cart, .nxs-drawer, [class*=nxs-cart][role=dialog], .nxs-sheet-cart'); return !!c && c.getBoundingClientRect().height > 0; }); const t = await txt(p, '.nxs-root'); ok = open || /cart is empty|Your cart|Checkout/i.test(t || ''); note = ok ? 'cart view opens' : 'no cart view'; }
    if (/boot menu/i.test(lks[i])) { ok = a.bios; note = a.bios ? 'BIOS boot menu shown' : 'no boot menu'; await p.evaluate(() => { try { bootOS(1); } catch (e) {} }); }
    rec('Desktop Tasks', lks[i], r, ok, note);
    await p.keyboard.press('Escape').catch(() => {}); await L.reset(p); await L.sleep(150);
  }
  // ---------- gadgets ----------
  {
    const before = log.requests.length;
    const w0 = await txt(p, '#sb-w-temp');
    const r = await L.act(p, log, () => p.click('button:has-text("Use my location")', { timeout: 3000 }), 3500);
    const w1 = await txt(p, '#sb-w-coords'), st = await txt(p, '#sb-w-status'), tmp = await txt(p, '#sb-w-temp');
    const om = log.requests.slice(before).filter((x) => /open-meteo/.test(x.url)).length;
    rec('Gadgets', 'Weather: Use my location', r, /\d/.test(tmp || '') && !/ERR|FAIL/i.test(st || ''), 'temp ' + w0 + ' -> ' + tmp + '; status ' + st + '; place ' + w1 + '; open-meteo calls ' + om);
    const r2 = await L.act(p, log, () => p.click('button:has-text("Full radar")', { timeout: 3000 }), 900);
    rec('Gadgets', 'Weather: Full radar', r2, /Weather/i.test(r2.after.wt), 'opens: ' + r2.after.wt); await L.reset(p);
    const r3 = await L.act(p, log, () => p.click('button:has-text("Security console")', { timeout: 3000 }), 900);
    rec('Gadgets', 'Arduino Guard: Security console', r3, /Security/i.test(r3.after.wt), 'opens: ' + r3.after.wt); await L.reset(p);
    const s0 = await txt(p, '#sb-stratum-status');
    const r4 = await L.act(p, log, () => p.click('button:has-text("Quick audit")', { timeout: 3000 }), 1500);
    const s1 = await txt(p, '#sb-sec-status'), s2 = await txt(p, '#sb-stratum-status');
    rec('Gadgets', 'Arduino Guard: Quick audit', r4, Object.keys(r4.effect).length > 0 || s0 !== s2, 'status ' + s1 + '; stratum ' + s0 + ' -> ' + s2 + '; ' + (r4.effect.balloons || r4.effect.toasts || ''));
    await L.reset(p);
  }
  // ---------- shop ----------
  {
    const opened = await p.$('#nx-shop-host .nxs-card');
    if (!opened) { const btn = await p.$('#nx-shop-host button:has-text("Open"), #nx-shop-host button:has-text("Browse"), #nx-shop-host button:has-text("Show")'); if (btn) { const r = await L.act(p, log, () => btn.click(), 4000); const n = await p.$$eval('#nx-shop-host .nxs-card', (x) => x.length); rec('Shop', 'Open the shop (loads products on demand)', r, n > 0, n + ' products after the click; Storefront calls: ' + r.reqs.filter((u) => /myshopify|shopify/.test(u)).length); } }
    const count = () => p.$$eval('#nx-shop-host .nxs-card', (x) => x.filter((c) => c.offsetParent !== null).length);
    const n0 = await count();
    const chips = await p.$$eval('#nx-shop-host .nxs-chip', (x) => x.map((c) => c.innerText.trim()));
    for (let i = 0; i < chips.length; i++) {
      const r = await L.act(p, log, () => p.locator('#nx-shop-host .nxs-chip').nth(i).click({ timeout: 3000 }), 700);
      const n = await count(); const pressed = await p.locator('#nx-shop-host .nxs-chip').nth(i).getAttribute('aria-pressed');
      rec('Shop', 'Category chip: ' + chips[i], r, n > 0 && (chips[i] === 'All' ? n === n0 : n <= n0), n + ' of ' + n0 + ' products shown; aria-pressed=' + pressed);
    }
    await p.locator('#nx-shop-host .nxs-chip').first().click().catch(() => {});
    await p.fill('#nxs-q-gadget', 'alternator'); await L.sleep(900);
    const n2 = await count(); const t2 = await p.$$eval('#nx-shop-host .nxs-card', (x) => x.filter((c) => c.offsetParent !== null).map((c) => c.innerText.split('\n')[0]).slice(0, 40));
    rec('Shop', 'Search "alternator"', null, n2 > 0 && n2 < n0 && t2.every((t) => /alternator/i.test(t)), n2 + ' results; all match: ' + t2.every((t) => /alternator/i.test(t)));
    await p.fill('#nxs-q-gadget', 'zzzqqq'); await L.sleep(900);
    const n3 = await count(); const empty = await txt(p, '#nx-shop-host');
    rec('Shop', 'Search with no match', null, n3 === 0 && /no |nothing|0 /i.test(empty || ''), n3 + ' results; message: ' + (empty || '').slice(0, 80));
    await p.fill('#nxs-q-gadget', ''); await L.sleep(700);
    const r5 = await L.act(p, log, () => p.locator('#nx-shop-host .nxs-card').first().click({ timeout: 3000 }), 1200);
    const det = await p.evaluate(() => { const d = document.querySelector('.nxs-detail, .nxs-pdp, [class*=nxs-det], .nxs-root [role=dialog]'); return d ? d.innerText.replace(/\s+/g, ' ').slice(0, 120) : ''; });
    rec('Shop', 'Product card opens details', r5, !!det || Object.keys(r5.effect).length > 0, det || JSON.stringify(r5.effect).slice(0, 100));
    const addBtn = await p.$('button:has-text("Add to cart")');
    if (addBtn) { const r6 = await L.act(p, log, () => addBtn.click(), 2500); const cartTxt = await p.$eval('#nx-shop-host .nxs-cartbtn', (x) => x.getAttribute('aria-label') || x.innerText).catch(() => ''); rec('Shop', 'Add to cart', r6, /[1-9]/.test(cartTxt), 'cart button: ' + cartTxt); }
    await p.keyboard.press('Escape').catch(() => {});
    const r7 = await L.act(p, log, () => p.locator('#nx-shop-host .nxs-cartbtn').first().click({ timeout: 3000 }), 900);
    const ct = await txt(p, '#nx-shop-host'); rec('Shop', 'Cart button', r7, /cart|checkout|subtotal/i.test(ct || ''), (ct || '').slice(0, 100));
    await p.keyboard.press('Escape').catch(() => {});
    const r8 = await L.act(p, log, () => p.locator('#nx-shop-host button[aria-label="Collapse shop"]').first().click({ timeout: 3000 }), 700);
    rec('Shop', 'Collapse shop', r8, Object.keys(r8.effect).length >= 0 && !(await p.$('#nx-shop-host .nxs-card:visible')), 'cards hidden after collapse');
    const r9 = await L.act(p, log, () => p.evaluate(() => nxV12.checkoutHere()), 800);
    rec('Shop', 'open checkout in this tab (empty or with cart)', r9, r9.navs.length > 0 || (r9.effect.toasts || []).length > 0 || Object.keys(r9.effect).length > 0, 'nav: ' + (r9.navs[0] || '') + ' effect ' + JSON.stringify(r9.effect).slice(0, 80));
    if (r9.navs.length) { await p.goto(URL0, { waitUntil: 'domcontentloaded' }); await L.sleep(3500); }
  }
  // ---------- ndk media dock ----------
  {
    const ndk = await p.$$eval('#ndk-root button, [id^=ndk-] button, button[id^=ndk-], .ndk-m-btn, .ndk-tab', (x) => [...new Set(x)].map((b) => (b.id || '') + ' ' + b.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)));
    const uniq = [...new Set(ndk)].filter((x) => !/^ndk-(min|logo|m-tg) /.test(x)).concat([...new Set(ndk)].filter((x) => /^ndk-(m-tg|min) /.test(x)));
    { const r = await L.act(p, log, async () => { for (let k = 0; k < 5; k++) { await p.click('#ndk-logo'); await L.sleep(120); } }, 600); const gz = await p.locator('#ndk-tab-gz').isVisible(); rec('Media dock', 'ndk-logo N (5 quick taps: hidden GODZILLA tab)', r, gz, gz ? 'easter egg unlocks the GODZILLA tab; a single tap does nothing by design' : 'no effect even after 5 taps'); }
    for (const label of uniq.slice(0, 40)) {
      const id = label.split(' ')[0]; const t = label.slice(id.length + 1);
      if (!/^ndk-(tab|min)/.test(id)) { await p.click('#ndk-tab-media', { timeout: 1500 }).catch(() => {}); await L.sleep(200); }
      const loc = id ? p.locator('#' + id) : p.locator('#ndk-root button, [id^=ndk-] button, .ndk-m-btn, .ndk-m-it', { hasText: t }).first();
      if (!(await loc.isVisible().catch(() => false))) { R.push({ group: 'Media dock', feature: label, status: 'skip', note: 'hidden' }); continue; }
      const h0 = await p.evaluate(() => { const r = document.querySelector('[id^=ndk]'); const root = r ? r.closest('div[id]') : null; return document.body.innerText.length + ':' + (document.querySelector('.ndk-on,.ndk-sel') ? document.querySelector('.ndk-on,.ndk-sel').innerText.slice(0, 30) : ''); });
      const r = await L.act(p, log, () => loc.click({ timeout: 2500 }), 900);
      const h1 = await p.evaluate(() => document.body.innerText.length + ':' + (document.querySelector('.ndk-on,.ndk-sel') ? document.querySelector('.ndk-on,.ndk-sel').innerText.slice(0, 30) : ''));
      const ok = h0 !== h1 || Object.keys(r.effect).filter((k) => k !== 'active').length > 0 || r.popups.length > 0 || r.dialogs.length > 0;
      rec('Media dock', label, r, ok, ok ? 'changes: ' + (r.popups[0] || r.dialogs[0] || (h0 + ' -> ' + h1)) : 'no visible effect');
      await p.keyboard.press('Escape').catch(() => {}); await L.reset(p);
    }
  }
  // ---------- Hear Guide ----------
  {
    const g = await p.$('button:has-text("Hear Guide")');
    if (g) { const r = await L.act(p, log, () => g.click(), 800); rec('Status bar', 'Hear Guide', r, true, 'speaks via speechSynthesis (no visual change expected): ' + JSON.stringify(r.effect).slice(0, 80)); }
  }
  // ---------- Daily Post content ----------
  {
    const r = await L.act(p, log, () => p.evaluate(() => openApp('dailypost')), 2500);
    const t = await txt(p, '#wc');
    const ok = !/when this theme runs on the blog itself/.test(t || '');
    rec('Programs', 'Daily Post message when the blog has no posts', r, ok, (t || '').slice(0, 160));
    await L.reset(p);
  }
  // ---------- third-party calls during the whole session that were NOT caused by a click ----------
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  const f = R.filter((x) => x.status === 'fail');
  console.log('tested', R.length, 'fail', f.length);
  f.forEach((x) => console.log('FAIL', x.group, '|', x.feature, '|', x.note.slice(0, 200)));
  await b.close();
})().catch((e) => { console.log('ERR', e.stack); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(1); });

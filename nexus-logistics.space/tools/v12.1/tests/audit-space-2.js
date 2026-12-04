// .space phase 2: window menu bar, toolbar, address bar, desktop icons, Start menu, taskbar, tray.
// Each feature gets an expectation (logic check), not just "something happened".
// usage: node audit-space-2.js <out.json> [url]
const L = require('./audit-lib'); const fs = require('fs');
const out = process.argv[2]; const URL0 = process.argv[3] || 'https://www.nexuslogistics.space/';
const R = []; const PHS = (process.env.PHASE || 'ABC'); const PH = (x) => PHS.indexOf(x) >= 0;
function rec(group, feature, r, ok, note) {
  const st = r.errors.length ? 'fail' : (ok ? 'pass' : 'fail');
  R.push({ group, feature, status: st, note: (r.errors.length ? 'page error: ' + r.errors[0] + '; ' : '') + (note || ''), effect: JSON.stringify(r.effect).slice(0, 300), dialogs: r.dialogs, popups: r.popups, navs: r.navs });
}
(async () => {
  const b = await L.launch(); let { p, log } = await L.openPage(b, URL0);
  await L.sleep(4500);
  const click = (sel, opt) => () => p.click(sel, Object.assign({ timeout: 4000 }, opt || {}));
  if (PH('A')) {
  // ---------- window menu bar ----------
  const mb = await p.$$eval('.xpw-mb > button, .xpw-mb > div > button', (bs) => bs.map((b) => b.innerText.trim()));
  for (let i = 0; i < mb.length; i++) {
    const name = mb[i];
    const r = await L.act(p, log, () => p.locator('.xpw-mb > button, .xpw-mb > div > button').nth(i).click({ timeout: 4000 }), 800);
    const e = r.after; let ok = true, note = '';
    const dd = await p.evaluate(() => { const m = document.querySelector('.xpw-mb .xpw-dd:not([hidden])'); return m ? [...m.querySelectorAll('button,a')].map((x) => x.innerText.trim()).filter(Boolean) : null; });
    if (dd && dd.length) { note = 'opens a ' + name + ' menu: ' + dd.join(' | '); ok = true; }
    else if (name === 'File') { ok = false; note = (e.xm || e.gm) ? 'File opens the Start menu, not a File menu (illogical)' : 'no effect'; }
    else if (name === 'Programs') { ok = e.xw && /Computer|Programs|Explorer/i.test(e.wt); note = 'opens: ' + e.wt; }
    else if (name === 'Shop') { ok = /nxs|search/i.test(e.active) || /input/i.test(e.active); note = 'focus: ' + e.active; }
    else if (name === 'Mastery XP') { ok = /Mastery/.test(e.wt); note = 'opens: ' + e.wt; }
    else if (name === 'Tools') { ok = e.xw; note = 'opens: ' + e.wt + ' (no Tools menu: Control Panel only)'; }
    else if (name === 'Help') { ok = e.xw && /Help/.test(e.wt); note = 'opens: ' + e.wt + (e.wcLen < 200 ? ' (window nearly empty: ' + e.wcLen + ')' : ''); if (e.wcLen < 200) ok = false; }
    rec('Window menu bar', name, r, ok, note);
    await p.keyboard.press('Escape').catch(() => {}); await L.reset(p); await L.sleep(150);
  }
  // ---------- toolbar ----------
  const tb = await p.$$eval('.xpw-tb > button', (bs) => bs.map((b) => (b.getAttribute('aria-label') || b.innerText).trim()));
  for (let i = 0; i < tb.length; i++) {
    const name = tb[i];
    if (/Home/.test(name)) continue; // tested last (navigates)
    let r, ok = true, note = '';
    if (/Back/.test(name)) {
      r = await L.act(p, log, () => p.locator('.xpw-tb > button').nth(i).click({ timeout: 4000 }), 900);
      const dis = await p.locator('.xpw-tb > button').nth(i).isDisabled().catch(() => false);
      ok = dis || r.navs.length > 0 || Object.keys(r.effect).length > 0; note = dis ? 'disabled when there is nowhere to go back to' : (ok ? 'went back / closed: ' + JSON.stringify(r.effect).slice(0, 80) : 'fresh visit: Back does nothing (no history, no feedback)');
      if (r.navs.length) { await p.goto(URL0, { waitUntil: 'domcontentloaded' }); await L.sleep(3000); }
      // Back after opening a program should close it / return
      await p.evaluate(() => openApp('notepad')); await L.sleep(400);
      const r2 = await L.act(p, log, () => p.locator('.xpw-tb > button').nth(i).click({ timeout: 4000 }), 900);
      const ok2 = !r2.after.xw || r2.navs.length; rec('Toolbar', 'Back (with a program open)', r2, ok2, ok2 ? 'closes the open program / goes back' : 'program stays open; Back ignores it');
      if (r2.navs.length) { await p.goto(URL0, { waitUntil: 'domcontentloaded' }); await L.sleep(3000); }
    } else if (/Search/.test(name)) {
      r = await L.act(p, log, () => p.locator('.xpw-tb > button').nth(i).click({ timeout: 4000 }), 700);
      ok = r.after.ov.length > 0; note = ok ? 'opens Search Companion' : 'no search UI';
      if (ok) { await p.keyboard.type('paint'); await L.sleep(300); const hits = await p.$$eval('#nx-sres button', (bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim())); const okf = hits.length > 0 && /paint/i.test(hits.join(' ')); note += '; typing "paint" -> ' + hits.slice(0, 3).join(', '); ok = okf; await p.keyboard.press('Enter'); await L.sleep(500); const s = await p.evaluate(L.SNAP); note += '; Enter opens: ' + s.wt; ok = ok && /Paint/.test(s.wt); }
    } else if (/Folders/.test(name)) {
      r = await L.act(p, log, () => p.locator('.xpw-tb > button').nth(i).click({ timeout: 4000 }), 700);
      const t1 = r.after.tp; await L.reset(p);
      const r3 = await L.act(p, log, () => p.locator('.xpw-tb > button').nth(i).click({ timeout: 4000 }), 700);
      ok = r.effect.tp !== undefined && r3.effect.tp !== undefined; note = ok ? 'toggles the task pane: ' + t1 + ' -> ' + r3.after.tp : 'does not toggle the folders/task pane; opens: ' + (r.after.wt || 'nothing');
    } else if (/Shop/.test(name)) {
      r = await L.act(p, log, () => p.locator('.xpw-tb > button').nth(i).click({ timeout: 4000 }), 800);
      ok = /input/i.test(r.after.active); note = 'focus: ' + r.after.active;
    } else { r = await L.act(p, log, () => p.locator('.xpw-tb > button').nth(i).click({ timeout: 4000 }), 700); ok = Object.keys(r.effect).length > 0; }
    rec('Toolbar', name, r, ok, note);
    await p.keyboard.press('Escape').catch(() => {}); await L.reset(p); await L.sleep(150);
  }
  // ---------- address bar ----------
  {
    const hasInput = await p.$('.xpw-ad input');
    if (!hasInput) {
      const r = await L.act(p, log, () => p.click('.xpw-ad .go', { timeout: 4000 }), 2500);
      rec('Address bar', 'Address field', r, false, 'address is static text; nothing can be typed');
      rec('Address bar', 'Go', r, false, 'Go is a plain link to / (reloads home), ignores the address');
      await p.goto(URL0, { waitUntil: 'domcontentloaded' }); await L.sleep(3500);
    } else {
      await p.fill('.xpw-ad input', 'paint');
      let r = await L.act(p, log, () => p.click('.xpw-ad .go', { timeout: 4000 }), 900);
      rec('Address bar', 'Go with a program name ("paint")', r, /Paint/.test(r.after.wt), 'opens: ' + r.after.wt); await L.reset(p);
      await p.fill('.xpw-ad input', 'nexuslogistics.space/p/about-us.html');
      r = await L.act(p, log, () => p.press('.xpw-ad input', 'Enter'), 3000);
      rec('Address bar', 'Enter with a site address', r, r.navs.some((u) => /about-us/.test(u)), 'navigates: ' + r.navs.join(','));
      if (r.navs.length) { await p.goto(URL0, { waitUntil: 'domcontentloaded' }); await L.sleep(3500); }
      await p.fill('.xpw-ad input', 'zzqx nothing');
      r = await L.act(p, log, () => p.click('.xpw-ad .go', { timeout: 4000 }), 900);
      rec('Address bar', 'Go with unknown text', r, r.after.ov.length > 0 || r.navs.length > 0, 'falls back to: ' + (r.after.ov[0] || r.navs[0] || 'nothing'));
      await p.keyboard.press('Escape').catch(() => {}); await L.reset(p);
    }
  }
  // ---------- desktop icons ----------
  const icons = await p.$$eval('.nx-dicon', (bs) => bs.map((b) => b.getAttribute('aria-label') || b.innerText.trim()));
  for (let i = 0; i < icons.length; i++) {
    const name = icons[i];
    const r = await L.act(p, log, () => p.locator('.nx-dicon').nth(i).dblclick({ timeout: 4000 }), 900);
    const a = r.after; let ok = a.xw && a.wcLen > 30, note = 'opens: ' + a.wt;
    const body = await p.evaluate(() => (document.querySelector('#wc') || {}).innerText || '');
    if (/Recycle/.test(name)) { const expl = /empty/i.test(body) && body.length > 0; const why = /(deleted|delete|restore|Notepad|files you)/i.test(body); ok = ok && why; note += why ? '; explains what lands there' : '; shows "empty" with no explanation of what the Recycle Bin holds'; }
    if (/My Documents/.test(name)) { const n = await p.$$eval('#wc .it, #wc [data-k], #wc .nx-exp .ic, #wc button[data-a], #wc .itm', (x) => x.length).catch(() => 0); note += '; items: ' + n + ' text ' + body.slice(0, 80).replace(/\s+/g, ' '); }
    if (/Internet Explorer/.test(name)) ok = /Internet Explorer/.test(a.wt);
    if (/Daily Post/.test(name)) { const posts = await p.$$eval('#nx-dp-ls button[data-i]', (x) => x.length).catch(() => 0); note += '; posts listed: ' + posts; ok = ok && posts > 0; }
    rec('Desktop icons', name + ' (double-click)', r, ok, note);
    await L.reset(p); await L.sleep(150);
    // single click: selection only (XP); Enter key opens
    const r2 = await L.act(p, log, async () => { await p.locator('.nx-dicon').nth(i).focus(); await p.keyboard.press('Enter'); }, 700);
    rec('Desktop icons', name + ' (keyboard Enter)', r2, r2.after.xw, 'opens: ' + r2.after.wt);
    await L.reset(p); await L.sleep(150);
  }
  }
  // ---------- Start button + Start menu ----------
  if (PH('B')) {
    const r = await L.act(p, log, () => p.click('footer button.xs, [data-nx-taskbar] button.xs', { timeout: 4000 }), 600);
    rec('Taskbar', 'Start button', r, r.after.xm || r.after.gm, (r.after.xm || r.after.gm) ? 'Start menu opens' : 'no Start menu');
    // second click closes it (toggle)
    { const rr = await L.act(p, log, () => p.click('footer button.xs', { timeout: 4000 }), 500); rec('Taskbar', 'Start button (second click closes)', rr, !rr.after.gm && !rr.after.xm, 'menu open after 2nd click: ' + (rr.after.gm || rr.after.xm)); }
    // garden (default) Start menu rows
    const rows = await (async () => { await p.click('footer button.xs'); await L.sleep(400); const x = await p.$$eval('#nxs-menu [role=menuitem], #nxs-menu .nxs-foot button, #nxs-menu button', (els) => els.map((e) => ({ t: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50), col: e.getAttribute('data-col'), i: e.getAttribute('data-i'), sub: e.getAttribute('aria-haspopup') === 'true' }))); await L.reset(p); return x; })();
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j]; if (!row.t) continue;
      if (p.isClosed()) { R.push({ group: 'Start menu (default)', feature: rows[j - 1].t, status: 'fail', note: 'closed the browser tab' }); ({ p, log } = await L.openPage(b, URL0)); await L.sleep(3500); }
      if (process.env.V) console.log('ROW', j, row.t);
      try { await p.click('footer button.xs', { timeout: 4000 }); } catch (e) { console.log('row', row.t, e.message.slice(0, 80)); continue; } await L.sleep(350);
      const loc = p.locator('#nxs-menu [role=menuitem], #nxs-menu .nxs-foot button, #nxs-menu button').nth(j);
      const r4 = /Run\.\.\./.test(row.t) ? await L.act(p, log, async () => { await p.evaluate(() => { nxsRunDialog(); const i = document.getElementById('nxs-run-in'); i.blur(); i.value = 'calc'; document.getElementById('nxs-run-ok').click(); }); }, 800)
        : await L.act(p, log, () => loc.click({ timeout: 1500 }), 800);
      const a = r4.after; let ok = !r4.thrown && (a.xw && r4.effect.wt !== undefined || r4.effect.xw || a.ov.length > 0 || a.nxdlg.length > 0 || r4.navs.length > 0 || r4.popups.length > 0 || a.gsub > 0 || Object.keys(r4.effect).some((k) => !['gm', 'active', 'misc', 'balloons'].includes(k)));
      if (r4.thrown) { rec('Start menu (default)', row.t, r4, false, 'cannot be clicked: ' + (/intercepts pointer/.test(r4.thrown) ? 'the Start menu is unstyled and sits under the Explorer window (CSS id clash with the shop: both use style#nxs-css)' : r4.thrown)); await L.reset(p); continue; }
      let note = 'opens: ' + (a.wt || a.ov[0] || a.nxdlg[0] || (a.gsub ? 'submenu' : '') || r4.popups[0] || r4.navs[0] || JSON.stringify(r4.effect).slice(0, 80));
      if (r4.dialogs.length) { ok = false; note = 'only a browser alert(): ' + r4.dialogs[0]; }
      rec('Start menu (default)', row.t, r4, ok, note);
      await p.keyboard.press('Escape').catch(() => {}); await L.reset(p); await L.sleep(120);
    }
    await p.evaluate(() => { try { nxsSetMenu('classic'); } catch (e) {} });
    const items = await p.$$eval('#xm [onclick], #xm button', (els) => els.map((e) => ({ t: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60), oc: e.getAttribute('onclick') || '', vis: e.offsetParent !== null })));
    await L.reset(p);
    const seen = new Set();
    for (let i = 0; i < items.length; i++) {
      const it = items[i]; const key = it.t + '|' + it.oc; if (seen.has(key) || !it.t) continue; seen.add(key);
      await p.evaluate(() => { const m = document.getElementById('xm'); if (m) m.style.display = 'block'; const a = document.getElementById('all-progs-btn'); });
      const r2 = await L.act(p, log, () => p.evaluate((i) => { const el = document.querySelectorAll('#xm [onclick], #xm button')[i]; el.click(); }, i), 700);
      const a = r2.after; let ok = a.xw || a.ov.length > 0 || r2.navs.length > 0 || r2.popups.length > 0 || Object.keys(r2.effect).some((k) => !['xm', 'active'].includes(k)) || /toggleAllProgs/.test(it.oc);
      let note = 'opens: ' + (a.wt || a.ov[0] || r2.navs[0] || JSON.stringify(r2.effect).slice(0, 80));
      if (r2.dialogs.length) { ok = false; note = 'only a browser alert(): "' + r2.dialogs[0] + '"'; }
      if (/Wayback/i.test(it.t) && !/Wayback/i.test(a.wt)) { ok = false; note = 'Wayback item opens ' + a.wt + ' instead of the Wayback program'; }
      if (/Accessories|Games|Nexus Office|System|Archival/.test(it.t) && /▸/.test(it.t) && !it.oc) { ok = true; note = 'submenu header'; }
      rec('Start menu (classic style)', it.t + (it.oc ? '  [' + it.oc.slice(0, 40) + ']' : ''), r2, ok, note);
      await L.reset(p); await L.sleep(100);
    }
    // Start menu search box
    await p.evaluate(() => { const m = document.getElementById('xm'); if (m) m.style.display = 'block'; });
    const sq = await p.$('#nx-sm-q');
    if (sq) { await p.fill('#nx-sm-q', 'mines'); const r3 = await L.act(p, log, () => p.press('#nx-sm-q', 'Enter'), 700); const hits = await p.$$eval('#nx-sres button', (bs) => bs.map((b) => b.innerText.replace(/\s+/g, ' ').trim())).catch(() => []); rec('Start menu (classic style)', 'Start Search box', r3, hits.length > 0 && /Mines/i.test(hits[0]), 'results: ' + hits.slice(0, 3).join(', ')); }
    await p.keyboard.press('Escape').catch(() => {}); await L.reset(p);
    await p.evaluate(() => { try { nxsSetMenu('garden'); } catch (e) {} });
  }
  if (PH('C')) {
  // ---------- taskbar quick launch, tray, badge, viewport ----------
  const tbs = await p.$$eval('button.nx-ql, #nx-tr-net, #nx-tr-vol, #nx-tr-dp, #nx-mastery-badge, #sw, #ck', (bs) => bs.map((b) => (b.id || '') + ' ' + (b.getAttribute('onclick') || '') + ' ' + b.innerText.trim()));
  for (let i = 0; i < tbs.length; i++) {
    const name = tbs[i].trim();
    const r = await L.act(p, log, () => p.locator('button.nx-ql, #nx-tr-net, #nx-tr-vol, #nx-tr-dp, #nx-mastery-badge, #sw, #ck').nth(i).click({ timeout: 4000 }), 800);
    await p.evaluate(() => document.querySelectorAll('.nx-balloon').forEach((x) => x.remove())).catch(() => {});
    let ok = Object.keys(r.effect).filter((k) => k !== 'active' && k !== 'misc').length > 0;
    let note = 'effect: ' + (r.effect.wt || (r.effect.balloons || [])[0] || JSON.stringify(r.effect).slice(0, 100));
    if (/^ck/.test(name)) { ok = Object.keys(r.effect).filter((k) => k !== 'active').length > 0; note = ok ? 'clock shows date: ' + (r.after.balloons[0] || r.after.wt) : 'clicking the clock does nothing (XP shows the date)'; }
    rec('Taskbar', name, r, ok, note);
    if (/sw/.test(name)) { await p.locator('#sw').click().catch(() => {}); }
    if (/nx-tr-vol/.test(name)) { await p.locator('#nx-tr-vol').click().catch(() => {}); }
    await L.reset(p); await L.sleep(120);
  }
  // ---------- Home (navigates) ----------
  {
    await p.evaluate(() => { openApp('notepad'); const x = document.getElementById('xw'); x.style.left = '700px'; x.style.top = '300px'; }); await L.sleep(300);
    const r = await L.act(p, log, () => p.locator('.xpw-tb > button[aria-label=Home]').click({ timeout: 4000 }), 2500);
    const s = await p.evaluate(L.SNAP).catch(() => ({}));
    rec('Toolbar', 'Home', r, !s.xw, (r.navs.length ? 'reloads the page (' + r.navs.length + ' nav)' : 'closes programs in place') + '; program closed: ' + !s.xw);
  }
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  const f = R.filter((x) => x.status !== 'pass');
  console.log('tested', R.length, 'fail', f.length);
  f.forEach((x) => console.log('FAIL', x.group, '|', x.feature, '|', x.note.slice(0, 200)));
  await b.close();
})().catch((e) => { console.log('ERR', e.stack); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(1); });

// .life audit: load (errors, third-party calls), top bar, dock, gadget panel (search + index), overview tabs,
// page buttons, and every visible control inside every gadget. usage: node audit-life.js <out.json> [url] (PHASE=A|B)
const L = require('./audit-lib'); const fs = require('fs');
const out = process.argv[2]; const URL0 = process.argv[3] || 'https://www.nexuslogistics.life/';
const PHS = process.env.PHASE || 'AB'; const PH = (x) => PHS.indexOf(x) >= 0;
const R = []; const res = { url: URL0, at: new Date().toISOString(), features: R };
function rec(group, feature, r, ok, note, st) {
  const status = st || ((r && r.errors && r.errors.length) ? 'fail' : (ok ? 'pass' : 'fail'));
  R.push({ group, feature, status, note: (r && r.errors && r.errors.length ? 'page error: ' + r.errors[0] + '; ' : '') + (note || '') });
}
const inView = (p, id) => p.evaluate((id) => { const e = document.getElementById(id); if (!e) return 'missing'; const r = e.getBoundingClientRect(); return r.top < innerHeight - 60 && r.bottom > 0 ? 'in view' : 'top=' + Math.round(r.top); }, id);
const hashOf = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return ''; const cv = [...e.querySelectorAll('canvas')].map((c) => { try { const u = c.toDataURL(); let h = 0; for (let i = 0; i < u.length; i += 7) h = (h * 31 + u.charCodeAt(i)) | 0; return h; } catch (x) { return 0; } }).join(',') + '|' + document.body.style.cssText + '|' + [...e.querySelectorAll('*')].filter((x) => getComputedStyle(x).display === 'none').length; return (e.innerText || '').length + ':' + e.querySelectorAll('*').length + ':' + [...e.querySelectorAll('[aria-pressed],[aria-selected],[aria-expanded],.on,.active,.is-on,.sel,[hidden]')].map((x) => x.className + (x.getAttribute('aria-pressed') || '') + (x.getAttribute('aria-selected') || '') + (x.getAttribute('aria-expanded') || '') + (x.hidden ? 'h' : '')).join('').length + ':' + (e.innerText || '').slice(0, 2000).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0) + '|' + cv; }, sel);
(async () => {
  const b = await L.launch(); const { p, ctx, log } = await L.openPage(b, URL0);
  await L.sleep(9000);
  if (PH('A')) {
    res.load = { errors: log.errors.map((x) => x.msg), consoleErr: log.console.filter((x) => x.type === 'error').map((x) => x.msg + ' @' + (x.url || '')).slice(0, 15),
      thirdParty: L.thirdParty(log.requests, 'nexuslogistics.life').map((r) => r.method + ' ' + r.url.slice(0, 170)) };
    // ---------- top bar ----------
    for (const id of ['nxu-activities', 'nxu-gadgets-btn']) {
      await p.evaluate(() => window.scrollTo(0, 0)); await L.sleep(300);
      const r = await L.act(p, log, () => p.click('#' + id, { timeout: 3000 }), 1200);
      const where = await p.evaluate(() => { const a = document.activeElement; return (a.id || a.className || a.tagName).toString().slice(0, 40) + ' y=' + Math.round(scrollY); });
      rec('Top bar', id === 'nxu-activities' ? 'Activities' : 'Gadgets', r, true, 'focus/scroll: ' + where);
    }
    { const a = R[R.length - 2].note, g = R[R.length - 1].note; if (a === g) { R[R.length - 2].status = 'fail'; R[R.length - 2].note += ' (Activities does exactly what Gadgets does; Ubuntu Activities should show the overview)'; } }
    { const m0 = await p.evaluate(() => document.documentElement.classList.contains('nxu-reduced')); const r = await L.act(p, log, () => p.click('#nxu-motion'), 400); const m1 = await p.evaluate(() => document.documentElement.classList.contains('nxu-reduced') + ' ' + localStorage.getItem('nxu_motion') + ' ' + document.getElementById('nxu-motion').getAttribute('aria-pressed')); await p.click('#nxu-motion'); rec('Top bar', 'Reduce motion', r, m1.startsWith(String(!m0)), 'reduced ' + m0 + ' -> ' + m1); }
    { const n0 = await p.evaluate(() => { const n = document.getElementById('nxu-net'); return n ? n.innerText.trim() : 'missing'; }); await ctx.setOffline(true); await L.sleep(500); const n1 = await p.evaluate(() => { const n = document.getElementById('nxu-net'); return n ? n.innerText.trim() : 'missing'; }); await ctx.setOffline(false); await L.sleep(400); const n2 = await p.evaluate(() => (document.getElementById('nxu-net') || {}).innerText); rec('Top bar', 'Online indicator', null, /Online/.test(n0) && /Offline/.test(n1) && /Online/.test(n2), n0 + ' -> offline: ' + n1 + ' -> back: ' + n2); }
    // ---------- dock ----------
    const dock = await p.$$eval('#nxu-dock .nxu-launch', (bs) => bs.map((b) => ({ t: b.innerText.trim() || b.getAttribute('aria-label'), kind: b.getAttribute('data-kind'), target: b.getAttribute('data-target') })));
    for (let i = 0; i < dock.length; i++) {
      const d = dock[i]; await p.evaluate(() => window.scrollTo(0, 0)); await L.sleep(200);
      const r = await L.act(p, log, () => p.locator('#nxu-dock .nxu-launch').nth(i).click({ timeout: 3000 }), 1100);
      let ok, note;
      if (d.kind === 'gadget') { const v = await inView(p, d.target); ok = v === 'in view'; note = d.target + ': ' + v; }
      else if (d.kind === 'panel') { const a = await p.evaluate(() => document.activeElement.id); ok = a === 'nxu-gsearch'; note = 'focus: ' + a; }
      else if (d.target === 'posts') { const v = await inView(p, 'Blog1'); ok = v === 'in view'; note = 'Blog1: ' + v; }
      else { const sel = await p.evaluate((t) => { const x = document.querySelector('.nxu-tab[data-view="' + t + '"]'); return x ? x.getAttribute('aria-selected') : 'no tab'; }, d.target); const v = await inView(p, 'nxu-overview'); ok = sel === 'true' && v === 'in view'; note = 'tab ' + d.target + ' selected=' + sel + ', overview ' + v; }
      rec('Dock', d.t, r, ok, note);
    }
    // ---------- overview tabs ----------
    const tabs = await p.$$eval('.nxu-tab', (x) => x.map((t) => t.id));
    for (const id of tabs) { const r = await L.act(p, log, () => p.click('#' + id), 300); const vis = await p.evaluate((id) => { const t = document.getElementById(id); const pn = document.getElementById(t.getAttribute('aria-controls')); return t.getAttribute('aria-selected') + ' panel ' + (pn && !pn.hidden ? 'shown' : 'hidden') + ' items ' + (pn ? pn.innerText.trim().length : 0); }, id); rec('Overview tabs', id, r, /^true panel shown/.test(vis) && !/items 0$/.test(vis), vis); }
    // ---------- gadget panel search + index ----------
    { await p.fill('#nxu-gsearch', 'konami'); await L.sleep(400); const st = await p.evaluate(() => ({ cards: [...document.querySelectorAll('.sidebar-container .widget')].filter((c) => !c.classList.contains('nxu-filtered-out')).map((c) => c.id), rows: [...document.querySelectorAll('.nxu-index li')].filter((l) => !l.hidden).map((l) => l.innerText.trim()), count: (document.getElementById('nxu-gcount') || {}).innerText }));
      rec('Gadget panel', 'Search "konami" filters gadgets', null, st.cards.length >= 1 && st.cards.length <= 3 && st.rows.every((r) => /konami/i.test(r)), 'cards ' + st.cards.join(',') + '; rows ' + st.rows.join(' / ') + '; count ' + st.count);
      const r = await L.act(p, log, () => p.press('#nxu-gsearch', 'Enter'), 1000); const v = await inView(p, st.cards[0] || 'x'); rec('Gadget panel', 'Search + Enter jumps to first match', r, v === 'in view', (st.cards[0] || '') + ' ' + v);
      await p.fill('#nxu-gsearch', 'zzqq'); await L.sleep(300); const z = await p.evaluate(() => (document.getElementById('nxu-gcount') || {}).innerText + ' | empty msg: ' + !!document.querySelector('.nxu-gempty:not([hidden]), #nxu-gempty:not([hidden])'));
      rec('Gadget panel', 'Search with no match', null, /0 found/.test(z), z);
      await p.fill('#nxu-gsearch', ''); await L.sleep(200);
    }
    const rows = await p.$$eval('.nxu-row', (x) => x.map((a) => ({ t: a.innerText.trim(), h: a.getAttribute('href') })));
    for (let i = 0; i < rows.length; i++) { await p.evaluate(() => window.scrollTo(0, 0)); const r = await L.act(p, log, () => p.locator('.nxu-row').nth(i).click({ timeout: 3000 }), 900); const v = await inView(p, rows[i].h.slice(1)); rec('Gadget panel', 'Index: ' + rows[i].t, r, v === 'in view', rows[i].h + ' ' + v); }
  }
  if (PH('B')) {
    // ---------- every visible control inside each gadget ----------
    const widgets = await p.$$eval('.sidebar-container .widget, #HTML12, #HTML1, #HTML2, #HTML3, #HTML4, #HTML6, #HTML9, #HTML11', (ws) => [...new Set(ws)].map((w) => ({ id: w.id, t: ((w.querySelector('.title') || {}).innerText || w.id).trim() })));
    const seenW = new Set(); if (process.env.V) console.log('WIDGETS', JSON.stringify(widgets), p.url());
    for (const wd of widgets) {
      if (seenW.has(wd.id) || !wd.id) continue; seenW.add(wd.id);
      if (/^(HTML12)$/.test(wd.id)) continue; // shop: tested below
      const sel = '#' + wd.id;
      await p.evaluate((s) => { document.querySelectorAll(s + ' details').forEach((d) => { d.open = true; }); }, sel);
      const ctrls = await p.$$eval(sel + ' button, ' + sel + ' select, ' + sel + ' [onclick]:not(button)', (xs) => xs.map((x, i) => ({ i, tag: x.tagName, id: x.id, t: (x.innerText || x.getAttribute('aria-label') || x.title || x.getAttribute('onclick') || '').trim().replace(/\s+/g, ' ').slice(0, 50), oc: x.getAttribute('onclick') || '', vis: x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden' })));
      const seenT = new Set(); let n = 0;
      for (const c of ctrls) {
        if (!c.vis) continue; const key = c.t + c.oc.replace(/'[^']*'/g, ''); if (seenT.has(key) && !/nlFilter/.test(c.oc)) continue; seenT.add(key); if (++n > 16) break;
        if (/nlLaunchFromRss/.test(c.oc) && seenT.has('launched')) continue; if (/nlLaunchFromRss/.test(c.oc)) seenT.add('launched');
        if (process.env.V) console.log('CTRL', wd.id, c.t, c.oc.slice(0, 40));
        const loc = p.locator(sel + ' button, ' + sel + ' select, ' + sel + ' [onclick]:not(button)').nth(c.i);
        const h0 = await hashOf(p, sel);
        let r;
        if (c.tag === 'SELECT') { const opts = await loc.evaluate((s) => [...s.options].map((o) => o.value)); r = await L.act(p, log, () => loc.evaluate((s, v) => { s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); }, opts[Math.min(1, opts.length - 1)]), 700); }
        else {
          const hit = await loc.evaluate((el) => { const pan = el.closest('#nxu-panel'); if (pan) pan.scrollTop += el.getBoundingClientRect().top - pan.getBoundingClientRect().top - 250; else el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !h ? 'nothing' : (el.contains(h) || h.contains(el) ? 'ok' : (h.tagName + '#' + h.id + '.' + String(h.className).slice(0, 40))); }).catch((e) => 'err ' + e.message.slice(0, 60));
          await L.sleep(250);
          r = await L.act(p, log, () => loc.evaluate((el) => { el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); el.click(); }), 900);
        }
        const h1 = await hashOf(p, sel);
        const ok = !r.thrown && (h0 !== h1 || r.popups.length > 0 || r.navs.length > 0 || Object.keys(r.effect).filter((k) => !['active', 'misc', 'sy'].includes(k)).length > 0 || r.reqs.length > 0);
        rec('Gadget: ' + wd.t, (c.t || c.id || c.tag) + (c.oc ? ' [' + c.oc.slice(0, 40) + ']' : ''), r, ok, r.thrown ? 'click failed: ' + r.thrown.slice(0, 120) : (ok ? 'reacts' + (r.popups[0] ? ' (opens ' + r.popups[0].slice(0, 60) + ')' : '') + (r.reqs.length ? '; requests: ' + r.reqs.filter((u) => !/blogger|blogspot|googleusercontent/.test(u)).slice(0, 2).map((u) => u.slice(0, 70)).join(' ') : '') : 'no visible effect'));
        if (r.navs.length) { await p.goto(URL0, { waitUntil: 'domcontentloaded' }); await L.sleep(4000); }
        await p.keyboard.press('Escape').catch(() => {});
      }
      if (!n) rec('Gadget: ' + wd.t, '(content)', null, (await p.evaluate((s) => (document.querySelector(s).innerText || '').trim().length, sel)) > 20, 'no buttons; content length ' + (await p.evaluate((s) => (document.querySelector(s).innerText || '').trim().length, sel)));
    }
    // ---------- shop gadget ----------
    {
      const host = '#HTML12';
      const loaded = await p.$$eval(host + ' .nxs-card', (x) => x.length);
      rec('Gadget: O\'WAKA\'S shop', 'Products listed', null, loaded > 0, loaded + ' products');
      const cnt = () => p.$$eval(host + ' .nxs-card', (x) => x.filter((c) => c.getClientRects().length).length);
      const chips = await p.$$eval(host + ' .nxs-chip', (x) => x.map((c) => c.innerText.trim()));
      for (let i = 0; i < Math.min(chips.length, 6); i++) { const r = await L.act(p, log, () => p.locator(host + ' .nxs-chip').nth(i).click({ timeout: 2500 }), 600); rec('Gadget: O\'WAKA\'S shop', 'Chip ' + chips[i], r, (await cnt()) > 0, (await cnt()) + ' shown'); }
      await p.locator(host + ' .nxs-chip').first().click().catch(() => {});
      await p.fill(host + ' input[type=search]', 'battery').catch(() => {}); await L.sleep(800); const n = await cnt(); rec('Gadget: O\'WAKA\'S shop', 'Search "battery"', null, n > 0 && n < loaded, n + ' of ' + loaded); await p.fill(host + ' input[type=search]', '').catch(() => {});
    }
    // ---------- TV widget + page buttons ----------
    for (const fn of ['castPage', 'castVideo', 'openWVC', 'shareToTV', 'toggleTVMode']) {
      const r = await L.act(p, log, () => p.evaluate((fn) => { document.getElementById('tv-hover-tab') && document.getElementById('tv-hover-tab').parentElement.classList.add('open'); window[fn](); }, fn), 900);
      const ok = !r.thrown && (r.popups.length || r.navs.length || r.dialogs.length || Object.keys(r.effect).filter((k) => k !== 'active').length || (await p.evaluate(() => document.body.className)) !== r.before.body);
      rec('TV widget', fn, r, !!ok, r.thrown ? 'error: ' + r.thrown : ('effect: ' + (r.popups[0] || r.navs[0] || r.dialogs[0] || JSON.stringify(r.effect).slice(0, 100))));
      if (r.navs.length) { await p.goto(URL0, { waitUntil: 'domcontentloaded' }); await L.sleep(3500); }
      if (fn === 'toggleTVMode') await p.evaluate(() => window.toggleTVMode()).catch(() => {});
    }
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  const f = R.filter((x) => x.status === 'fail');
  if (res.load) { console.log('load errors', res.load.errors); console.log('3p at load', res.load.thirdParty); console.log('consoleErr', res.load.consoleErr.slice(0, 6)); }
  console.log('tested', R.length, 'fail', f.length);
  f.forEach((x) => console.log('FAIL', x.group, '|', x.feature, '|', x.note.slice(0, 220)));
  await b.close();
})().catch((e) => { console.log('ERR', e.stack); fs.writeFileSync(out, JSON.stringify(res, null, 1)); process.exit(1); });

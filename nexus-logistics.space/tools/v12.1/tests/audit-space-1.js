// .space phase 1: page load (errors + third-party requests with no interaction) and every program in APPS.
// usage: node audit-space-1.js <out.json> [url]
const L = require('./audit-lib'); const fs = require('fs');
const out = process.argv[2]; const URL0 = process.argv[3] || 'https://www.nexuslogistics.space/';
(async () => {
  const b = await L.launch(); const { p, log } = await L.openPage(b, URL0);
  await L.sleep(9000); // idle: no clicks, timers run (policies were at 1.5 s)
  const loadReq = log.requests.slice();
  const res = { url: URL0, at: new Date().toISOString(), load: {
    errors: log.errors.map((x) => x.msg), consoleErr: log.console.filter((x) => x.type === 'error').map((x) => x.msg + ' @' + (x.url || '')),
    thirdParty: L.thirdParty(loadReq, 'nexuslogistics.space').map((r) => r.method + ' ' + r.url.slice(0, 160)),
    ownFeed: loadReq.filter((r) => /\/feeds\//.test(r.url)).map((r) => r.url.slice(0, 160)),
    total: loadReq.length } , apps: {} };
  const keys = await p.evaluate(() => Object.keys(APPS));
  res.appCount = keys.length;
  for (const k of keys) {
    const r = await L.act(p, log, () => p.evaluate((k) => openApp(k), k), 650);
    const a = r.after;
    let status = 'pass', note = '';
    if (r.thrown) { status = 'fail'; note = 'openApp threw: ' + r.thrown; }
    else if (r.errors.length) { status = 'fail'; note = 'page error: ' + r.errors[0]; }
    else if (a.crash) { status = 'fail'; note = 'crash view'; }
    else if (!a.xw && !(a.ov && a.ov.length) && !r.popups.length) { status = 'fail'; note = 'no window opened'; }
    else if (a.xw && a.wcLen < 20) { status = 'fail'; note = 'empty window'; }
    const tp = L.thirdParty(r.reqs.map((u) => ({ url: u })), 'nexuslogistics.space').map((x) => x.url.slice(0, 120));
    res.apps[k] = { status, note, title: a.wt, wcLen: a.wcLen, consoleErr: r.consoleErr.slice(0, 3), netOnOpen: tp.slice(0, 5) };
    await L.reset(p); await L.sleep(120);
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  const f = Object.entries(res.apps).filter(([k, v]) => v.status !== 'pass');
  console.log('apps', keys.length, 'fail', f.length, JSON.stringify(f).slice(0, 1500));
  console.log('load errors', res.load.errors.length, res.load.errors.slice(0, 5));
  console.log('consoleErr', res.load.consoleErr.slice(0, 8));
  console.log('3p at load', res.load.thirdParty);
  console.log('own feed', res.load.ownFeed);
  await b.close();
})().catch((e) => { console.log('ERR', e.stack); process.exit(1); });

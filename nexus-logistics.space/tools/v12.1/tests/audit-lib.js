// audit-lib.js: shared Playwright helpers for the Dec 4 2026 feature audit (real headless Chromium).
// Env: LIVE=1 hits the live site; BUNDLE=<file> serves a local .space bundle in place of the jsDelivr one;
// DOC=<file> serves a local HTML file as the main document (local build test); OWAKA=<file> swaps owakas-inpage.js.
const { chromium } = require('playwright-core');
const fs = require('fs');
process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = '1';
const FIRST = /(^|\.)(nexuslogistics\.(space|life)|blogger\.com|blogspot\.com|blogblog\.com|googleusercontent\.com|bp\.blogspot\.com|gstatic\.com\/(?!.*fonts))/;
const ALLOW3P = /(googlesyndication\.com|googletagmanager\.com|google-analytics\.com|doubleclick\.net|googleadservices\.com|adtrafficquality\.google|fundingchoicesmessages\.google\.com|google\.com\/(recaptcha|ads|pagead)|www\.google\.com\/js\/bg|blogger\.com|blogspot\.com|blogblog\.com|googleusercontent\.com|gstatic\.com|cdn\.jsdelivr\.net\/gh\/FRIONEL-LOVELESS\/nexus-logistics@)/;
async function launch() {
  const u = new URL(process.env.HTTPS_PROXY);
  const proxy = { server: u.protocol + '//' + u.host };
  if (u.username) { proxy.username = decodeURIComponent(u.username); proxy.password = decodeURIComponent(u.password); }
  return chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required'], proxy, env: { ...process.env, LD_LIBRARY_PATH: '/tmp/debs/root/usr/lib/aarch64-linux-gnu' } });
}
async function openPage(b, url, opts = {}) {
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: opts.viewport || { width: 1366, height: 800 }, permissions: ['geolocation'], geolocation: { latitude: 36.16, longitude: -86.78 } });
  const p = await ctx.newPage();
  const log = { errors: [], console: [], requests: [], dialogs: [], popups: [], navs: [] };
  p.on('pageerror', (e) => log.errors.push({ t: Date.now(), msg: String(e.message || e).slice(0, 300) }));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.console.push({ t: Date.now(), type: m.type(), msg: m.text().slice(0, 300), url: (m.location() || {}).url }); });
  p.on('request', (r) => log.requests.push({ t: Date.now(), url: r.url(), method: r.method(), type: r.resourceType() }));
  p.on('dialog', async (d) => { log.dialogs.push({ t: Date.now(), type: d.type(), msg: d.message().slice(0, 200) }); try { await d.dismiss(); } catch (e) {} });
  ctx.on('page', (np) => { log.popups.push({ t: Date.now(), url: np.url() }); np.on('load', () => { log.popups.push({ t: Date.now(), url: np.url(), loaded: 1 }); }); setTimeout(() => np.close().catch(() => {}), 1500); });
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) log.navs.push({ t: Date.now(), url: f.url() }); });
  if (process.env.BUNDLE) await p.route(/nexus-modules\.js/, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(process.env.BUNDLE, 'utf8') }));
  if (process.env.OWAKA) await p.route(/owakas-inpage\.js/, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(process.env.OWAKA, 'utf8') }));
  if (process.env.DOC) {
    const docUrl = new URL(url); const html = fs.readFileSync(process.env.DOC, 'utf8');
    await p.route((u) => u.href === docUrl.href, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
  }
  const t0 = Date.now(); log.t0 = t0;
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  return { p, ctx, log };
}
function thirdParty(reqs, site) {
  return reqs.filter((r) => { try { const h = new URL(r.url).hostname; if (/^(data|blob):/.test(r.url)) return false; if (h.endsWith(site)) return false; return !ALLOW3P.test(r.url); } catch (e) { return false; } });
}
const SNAP = () => {
  const vis = (e) => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const q = (s) => document.querySelector(s);
  const xw = q('#xw'), wc = q('#wc');
  const ae = document.activeElement;
  return {
    url: location.href,
    xw: vis(xw),
    wt: q('#wt') ? q('#wt').innerText.trim().slice(0, 60) : '',
    wcLen: wc ? (wc.innerText || '').trim().length + wc.querySelectorAll('canvas,iframe,svg,img,input,textarea,button').length * 20 : 0,
    crash: !!q('#wc .nx-crash'),
    xm: vis(q('#xm')), gm: vis(q('#nxs-menu')), gsub: [...document.querySelectorAll('.nxs-sub')].filter(vis).length, nxdlg: [...document.querySelectorAll('.nxs-dlg')].filter(vis).map((o) => (o.innerText || '').trim().slice(0, 60)),
    ov: [...document.querySelectorAll('.nx-ov')].filter(vis).map((o) => (o.innerText || '').trim().slice(0, 80)),
    balloons: [...document.querySelectorAll('.nx-balloon')].map((o) => (o.innerText || '').trim().slice(0, 80)),
    toasts: [...document.querySelectorAll('.nx-toast,[class*=toast]')].filter(vis).map((o) => (o.innerText || '').trim().slice(0, 80)),
    tp: q('#nx-taskpane') ? (vis(q('#nx-taskpane')) ? 'shown' : 'hidden') : 'none',
    shut: [...document.querySelectorAll('.xp-pn.shut')].map((e) => e.id),
    active: ae ? (ae.tagName + '#' + (ae.id || '') + '.' + (ae.getAttribute('placeholder') || ae.getAttribute('aria-label') || '')).slice(0, 80) : '',
    body: document.body.className,
    bios: vis(q('#boot-screen')),
    sy: Math.round((q('.xpw-ct') || document.scrollingElement).scrollTop + window.scrollY),
    hash: location.hash,
    misc: (window.__auditMisc ? window.__auditMisc() : '')
  };
};
function diff(a, b) {
  const d = {};
  for (const k of Object.keys(b)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) d[k] = b[k];
  return d;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function act(pg, log, fn, wait = 700) {
  const n0 = { e: log.errors.length, c: log.console.length, d: log.dialogs.length, pop: log.popups.length, nav: log.navs.length, rq: log.requests.length };
  let a = {}; try { a = await pg.evaluate(SNAP); } catch (e) {}
  let thrown = null;
  try { await fn(); } catch (e) { thrown = String(e.message || e).split('\n')[0].slice(0, 200); }
  await sleep(wait);
  let b = {}; try { b = await pg.evaluate(SNAP); } catch (e) { b = { navigatedAway: true }; }
  b = Object.assign({ ov: [], balloons: [], toasts: [], shut: [], nxdlg: [], gsub: 0, wt: '', active: '' }, b); a = Object.assign({ ov: [], balloons: [] }, a);
  return {
    effect: diff(a, b), before: a, after: b, thrown,
    errors: log.errors.slice(n0.e).map((x) => x.msg),
    consoleErr: log.console.slice(n0.c).filter((x) => x.type === 'error').map((x) => x.msg),
    dialogs: log.dialogs.slice(n0.d).map((x) => x.msg),
    popups: log.popups.slice(n0.pop).map((x) => x.url),
    navs: log.navs.slice(n0.nav).map((x) => x.url),
    reqs: log.requests.slice(n0.rq).map((x) => x.url)
  };
}
async function reset(pg) {
  try {
    await pg.evaluate(() => {
      document.querySelectorAll('.nx-ov').forEach((o) => { const b = o.querySelector('button'); o.remove(); });
      try { if (typeof nxCloseStart === 'function') nxCloseStart(); } catch (e) {}
      try { if (typeof nxsClose === 'function') nxsClose(); } catch (e) {}
      document.querySelectorAll('.nxs-dlg').forEach((o) => o.remove());
      try { for (let i = 0; i < 6; i++) { const x = document.getElementById('xw'); if (!x || getComputedStyle(x).display === 'none') break; cls(); } } catch (e) {}
    });
  } catch (e) {}
}
module.exports = { launch, openPage, thirdParty, SNAP, diff, act, reset, sleep };

/* =====================================================================
   ASH2K.JS 1.0  ::  ASH2K & MY & WORK Matrix (Blogger sidebar widget)
   "Separates portfolio risk / training drills and single-view client
    control (MY) from structured execution checklists (WORK)."

   Usage in a Blogger HTML/JavaScript gadget:
     <div id="ash2k-host"></div>
     <script src="https://cdn.jsdelivr.net/gh/FRIONEL-LOVELESS/nexus-logistics@SHA/libs/ash2k.js"></script>
   It mounts itself into div#ash2k-host (or call ASH2K.mount(el)).

   Tabs:  ASH2K  training drills (done today, last done, streak days)
                 + portfolio risk notes (low / medium / high)
          MY     single-view control board: clients and personal items,
                 status lanes (Active / Waiting / Done), next action, due
          WORK   checklists with progress bars
   Saved in localStorage ("ash2k_v1"). Export / import as JSON.
   Ubuntu Yaru palette, Material Design 3 cards. Shadow DOM keeps the
   theme's CSS out. No network use at all.
   ===================================================================== */
(function () {
  if (window.ASH2K && window.ASH2K.__v) return;
  const VERSION = '1.0.0';
  const KEY = 'ash2k_v1';
  const doc = document;
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&#38;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const today = () => ymd(new Date());
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

  const SEED = () => ({
    tab: 'ash2k',
    drills: [
      { id: uid(), name: 'Review open positions and stop-loss points', every: 'daily', log: [] },
      { id: uid(), name: 'Read one market or industry brief', every: 'daily', log: [] },
      { id: uid(), name: 'Practice one logistics or code drill (25 min)', every: 'weekdays', log: [] }
    ],
    risks: [
      { id: uid(), asset: 'Cash reserve', sev: 'low', note: 'Keep one month of costs liquid.' }
    ],
    my: [
      { id: uid(), name: 'Nexus Logistics blogs', kind: 'personal', lane: 'active', next: 'Post the daily dispatch', due: '' }
    ],
    work: [
      { id: uid(), name: 'Daily publish run', items: [{ id: uid(), t: 'Draft post', d: false }, { id: uid(), t: 'Check links and images', d: false }, { id: uid(), t: 'Publish and share', d: false }] }
    ]
  });
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && v.drills && v.risks && v.my && v.work) return v; } catch (_) {} return SEED(); };
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} };

  const streak = (log) => {
    if (!log.length) return 0;
    const set = new Set(log); let n = 0, d = today();
    if (!set.has(d)) { const y = new Date(); y.setDate(y.getDate() - 1); d = ymd(y); if (!set.has(d)) return 0; }
    let cur = new Date(d + 'T12:00:00');
    while (set.has(ymd(cur))) { n++; cur.setDate(cur.getDate() - 1); }
    return n;
  };

  const CSS = `
  :host{all:initial;display:block}
  .a2{--y-orange:#E95420;--y-orange-dark:#b23c12;--y-aubergine:#77216F;--y-aubergine-dark:#5E2750;--y-warm:#3D3D3D;--y-ash:#666;--y-light:#FAFAFA;--y-line:#e0dcdc;
      --surface:#ffffff;--surface-2:#f6f3f2;--on:#2b2b2b;--on-2:#5a5552;--ok:#0e8420;--warn:#c47d00;--bad:#c7162b;
      font:14px/1.45 Ubuntu,"Noto Sans","Segoe UI",system-ui,sans-serif;color:var(--on);background:var(--y-light);border-radius:16px;overflow:hidden;
      box-shadow:0 1px 2px rgba(0,0,0,.25),0 1px 3px 1px rgba(0,0,0,.12)}
  @media (prefers-color-scheme:dark){.a2.auto{--surface:#2c2c2c;--surface-2:#242424;--on:#f2f2f2;--on-2:#c9c4c1;--y-light:#1d1d1d;--y-line:#3d3d3d;--ok:#4fc861;--warn:#f0b13c;--bad:#ff6b7d}.a2.auto .tab[aria-selected=true],.a2.auto .btn.t,.a2.auto .sum b{color:var(--y-orange)}.a2.auto .card h3{color:#e7a3dc}}
  *{box-sizing:border-box}
  .hd{display:flex;align-items:center;gap:8px;padding:10px 14px;color:#fff;background:linear-gradient(135deg,var(--y-aubergine-dark),var(--y-aubergine) 55%,var(--y-orange))}
  .hd b{font-size:15px;letter-spacing:.04em}.hd span{margin-left:auto;font-size:11px;opacity:.9}
  .tabs{display:flex;background:var(--surface);border-bottom:1px solid var(--y-line)}
  .tab{flex:1;min-height:44px;border:0;background:none;color:var(--on-2);font:600 13px/1 inherit;font-family:inherit;letter-spacing:.06em;cursor:pointer;position:relative}
  .tab:hover{background:rgba(233,84,32,.06)}
  .tab[aria-selected=true]{color:var(--y-orange-dark)}
  .tab[aria-selected=true]:after{content:"";position:absolute;left:18%;right:18%;bottom:0;height:3px;border-radius:3px 3px 0 0;background:var(--y-orange)}
  .pane{padding:12px;display:grid;gap:12px;max-height:560px;overflow:auto}
  .card{background:var(--surface);border-radius:12px;padding:12px;box-shadow:0 1px 2px rgba(0,0,0,.18),0 1px 3px 1px rgba(0,0,0,.08)}
  .card h3{margin:0 0 8px;font:600 13px/1.2 inherit;font-family:inherit;letter-spacing:.06em;text-transform:uppercase;color:var(--y-aubergine)}
  .row{display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 0;border-bottom:1px solid var(--y-line)}
  .row:last-child{border-bottom:0}
  .grow{flex:1;min-width:0}.grow small{display:block;color:var(--on-2);font-size:12px}
  .chk{width:22px;height:22px;accent-color:var(--y-orange);flex:0 0 auto;margin:11px}
  .ib{flex:0 0 auto;width:44px;height:44px;border:0;border-radius:50%;background:none;color:var(--on-2);font-size:16px;cursor:pointer}
  .ib:hover{background:rgba(0,0,0,.06)}
  .btn{min-height:44px;padding:0 16px;border-radius:22px;border:0;background:var(--y-orange);color:#fff;font:600 13px/1 inherit;font-family:inherit;cursor:pointer}
  .btn:hover{background:var(--y-orange-dark)}.btn.t{background:none;color:var(--y-orange-dark);border:1px solid var(--y-line)}
  form{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  input:not([type=checkbox]),select{min-height:44px;padding:0 10px;border:1px solid var(--y-line);border-radius:8px;background:var(--surface-2);color:var(--on);font:inherit;flex:1;min-width:90px}
  :focus-visible{outline:3px solid var(--y-orange);outline-offset:2px}
  .pill{display:inline-block;padding:2px 8px;border-radius:999px;font:600 11px/16px inherit;font-family:inherit;color:#fff}
  .low{background:var(--ok)}.medium{background:var(--warn)}.high{background:var(--bad)}
  .lanes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  @media (max-width:420px){.lanes{grid-template-columns:1fr}}
  .lane{background:var(--surface-2);border-radius:10px;padding:8px;min-height:80px}
  .lane h4{margin:0 0 6px;font:600 12px/1.2 inherit;font-family:inherit;color:var(--on-2);text-transform:uppercase;letter-spacing:.05em}
  .mini{background:var(--surface);border-radius:8px;padding:6px 8px;margin-bottom:6px;box-shadow:0 1px 2px rgba(0,0,0,.15);font-size:13px}
  .mini small{display:block;color:var(--on-2)}
  .mini .acts{display:flex;gap:2px;justify-content:flex-end}
  .mini .acts button{min-width:44px;min-height:32px;border:0;background:none;color:var(--on-2);cursor:pointer;border-radius:6px}
  .mini .acts button:hover{background:rgba(0,0,0,.06)}
  .sum{display:flex;gap:8px;flex-wrap:wrap}
  .sum div{flex:1;min-width:70px;background:var(--surface);border-radius:10px;padding:8px;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.12)}
  .sum b{display:block;font-size:20px;color:var(--y-orange-dark)}
  .bar{height:8px;border-radius:4px;background:var(--y-line);overflow:hidden;margin:6px 0}
  .bar i{display:block;height:100%;background:linear-gradient(90deg,var(--y-aubergine),var(--y-orange));transition:width .3s}
  .ft{display:flex;gap:6px;justify-content:flex-end;padding:0 12px 12px}
  .done{text-decoration:line-through;color:var(--on-2)}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  @media (prefers-reduced-motion:reduce){.bar i{transition:none}}
  `;

  function mount(target, opts) {
    opts = opts || {};
    const host = typeof target === 'string' ? (doc.getElementById(target) || doc.querySelector(target)) : (target || doc.getElementById('ash2k-host'));
    if (!host) return null;
    if (host.__ash2k) return host.__ash2k;
    let root;
    try { root = host.shadowRoot || host.attachShadow({ mode: 'open' }); } catch (_) { root = host; }
    const style = doc.createElement('style'); style.textContent = CSS.replace(':host{all:initial;display:block}', root === host ? '' : ':host{all:initial;display:block}');
    const wrap = doc.createElement('div'); wrap.className = 'a2' + (opts.theme === 'light' ? '' : ' auto');
    root.innerHTML = ''; root.appendChild(style); root.appendChild(wrap);
    const live = () => root.querySelector('#a2-live');
    const announce = (t) => { const l = live(); if (l) l.textContent = t; };

    const viewAsh = () => {
      const t = today();
      const drills = S.drills.map(d => {
        const on = d.log.indexOf(t) >= 0, last = d.log.length ? d.log[d.log.length - 1] : '';
        const ago = last ? (dayDiff(last, t) === 0 ? 'today' : dayDiff(last, t) + 'd ago') : 'never';
        return `<div class='row'><input type='checkbox' class='chk' data-dr='${d.id}' ${on ? 'checked' : ''} aria-label='Done today: ${esc(d.name)}'>
          <div class='grow'><span class='${on ? 'done' : ''}'>${esc(d.name)}</span><small>${esc(d.every)} &middot; last ${ago} &middot; streak ${streak(d.log)} day(s)</small></div>
          <button class='ib' data-del-dr='${d.id}' aria-label='Remove drill ${esc(d.name)}'>&#10005;</button></div>`;
      }).join('') || '<p>No drills yet.</p>';
      const risks = S.risks.slice().sort((a, b) => ['high', 'medium', 'low'].indexOf(a.sev) - ['high', 'medium', 'low'].indexOf(b.sev)).map(r =>
        `<div class='row'><span class='pill ${r.sev}'>${r.sev}</span><div class='grow'>${esc(r.asset)}<small>${esc(r.note)}</small></div>
         <button class='ib' data-cyc='${r.id}' aria-label='Change risk for ${esc(r.asset)}'>&#8635;</button><button class='ib' data-del-rk='${r.id}' aria-label='Remove ${esc(r.asset)}'>&#10005;</button></div>`).join('') || '<p>No risk notes yet.</p>';
      const doneN = S.drills.filter(d => d.log.indexOf(t) >= 0).length;
      return `<div class='card'><h3>Training drills &middot; ${doneN}/${S.drills.length} today</h3>${drills}
          <form data-f='drill'><input name='name' placeholder='New drill' aria-label='New drill name' required><select name='every' aria-label='How often'><option>daily</option><option>weekdays</option><option>weekly</option></select><button class='btn'>Add</button></form></div>
        <div class='card'><h3>Portfolio risk notes</h3>${risks}
          <form data-f='risk'><input name='asset' placeholder='Asset or exposure' aria-label='Asset' required><select name='sev' aria-label='Risk'><option value='low'>low</option><option value='medium'>medium</option><option value='high'>high</option></select><input name='note' placeholder='Note / rule' aria-label='Note'><button class='btn'>Add</button></form></div>`;
    };
    const LANES = [['active', 'Active'], ['waiting', 'Waiting'], ['done', 'Done']];
    const viewMy = () => {
      const t = today();
      const cnt = (l) => S.my.filter(m => m.lane === l).length;
      const overdue = S.my.filter(m => m.lane !== 'done' && m.due && m.due < t).length;
      const lanes = LANES.map(([k, lbl]) => `<div class='lane'><h4>${lbl} (${cnt(k)})</h4>${S.my.filter(m => m.lane === k).map(m =>
        `<div class='mini'><b>${esc(m.name)}</b> <small>${m.kind === 'client' ? 'Client' : 'Personal'}${m.due ? ' &middot; due ' + esc(m.due) + (m.lane !== 'done' && m.due < t ? ' (overdue)' : '') : ''}</small>${m.next ? `<small>Next: ${esc(m.next)}</small>` : ''}
          <div class='acts'>${k !== 'active' ? `<button data-mv='${m.id}' data-to='${k === 'done' ? 'active' : 'active'}' aria-label='Move ${esc(m.name)} to Active'>&#8592;</button>` : ''}${k !== 'done' ? `<button data-mv='${m.id}' data-to='${k === 'active' ? 'waiting' : 'done'}' aria-label='Move ${esc(m.name)} to ${k === 'active' ? 'Waiting' : 'Done'}'>&#8594;</button>` : ''}<button data-del-my='${m.id}' aria-label='Remove ${esc(m.name)}'>&#10005;</button></div></div>`).join('')}</div>`).join('');
      return `<div class='sum'><div><b>${cnt('active')}</b>Active</div><div><b>${cnt('waiting')}</b>Waiting</div><div><b>${overdue}</b>Overdue</div><div><b>${S.my.filter(m => m.kind === 'client').length}</b>Clients</div></div>
        <div class='card'><h3>MY control board</h3><div class='lanes'>${lanes}</div>
          <form data-f='my'><input name='name' placeholder='Client or item' aria-label='Name' required><select name='kind' aria-label='Type'><option value='client'>Client</option><option value='personal'>Personal</option></select><input name='next' placeholder='Next action' aria-label='Next action'><input name='due' type='date' aria-label='Due date'><button class='btn'>Add</button></form></div>`;
    };
    const viewWork = () => S.work.map(w => {
      const n = w.items.length, d = w.items.filter(i => i.d).length, pct = n ? Math.round(d / n * 100) : 0;
      return `<div class='card'><h3>${esc(w.name)}</h3><div class='bar' role='progressbar' aria-label='${esc(w.name)} progress' aria-valuemin='0' aria-valuemax='100' aria-valuenow='${pct}'><i style='width:${pct}%'></i></div><small>${d} of ${n} done (${pct}%)</small>
        ${w.items.map(i => `<div class='row'><input type='checkbox' class='chk' data-it='${w.id}:${i.id}' ${i.d ? 'checked' : ''} aria-label='${esc(i.t)}'><div class='grow ${i.d ? 'done' : ''}'>${esc(i.t)}</div><button class='ib' data-del-it='${w.id}:${i.id}' aria-label='Remove step ${esc(i.t)}'>&#10005;</button></div>`).join('')}
        <form data-f='item' data-w='${w.id}'><input name='t' placeholder='Add a step' aria-label='New step for ${esc(w.name)}' required><button class='btn'>Add</button></form>
        <div class='ft' style='padding:8px 0 0'><button class='btn t' data-reset='${w.id}'>Reset</button><button class='btn t' data-del-w='${w.id}'>Delete list</button></div></div>`;
    }).join('') + `<div class='card'><h3>New checklist</h3><form data-f='work'><input name='name' placeholder='Checklist name' aria-label='Checklist name' required><button class='btn'>Create</button></form></div>`;

    const TABS = [['ash2k', 'ASH2K'], ['my', 'MY'], ['work', 'WORK']];
    const render = (focusSel) => {
      const tab = TABS.some(x => x[0] === S.tab) ? S.tab : 'ash2k';
      wrap.innerHTML = `<div class='hd'><b>ASH2K &amp; MY &amp; WORK</b><span>Matrix</span></div>
        <div class='tabs' role='tablist' aria-label='Matrix sections'>${TABS.map(([k, l]) => `<button class='tab' role='tab' id='a2t-${k}' aria-controls='a2p' aria-selected='${k === tab}' tabindex='${k === tab ? 0 : -1}' data-tab='${k}'>${l}</button>`).join('')}</div>
        <div class='pane' id='a2p' role='tabpanel' aria-labelledby='a2t-${tab}'>${tab === 'my' ? viewMy() : tab === 'work' ? viewWork() : viewAsh()}</div>
        <div class='ft'><button class='btn t' data-x='export'>Save copy</button><button class='btn t' data-x='import'>Load copy</button></div>
        <div id='a2-live' class='sr' aria-live='polite'></div>`;
      if (focusSel) { const f = wrap.querySelector(focusSel); if (f) try { f.focus(); } catch (_) {} }
    };
    const find = (arr, id) => arr.find(x => x.id === id);
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button,input[type=checkbox]'); if (!b) return;
      const ds = b.dataset;
      if (ds.tab) { S.tab = ds.tab; save(); render('[data-tab="' + ds.tab + '"]'); return; }
      if (ds.delDr) { S.drills = S.drills.filter(d => d.id !== ds.delDr); }
      else if (ds.delRk) { S.risks = S.risks.filter(d => d.id !== ds.delRk); }
      else if (ds.cyc) { const r = find(S.risks, ds.cyc); r.sev = { low: 'medium', medium: 'high', high: 'low' }[r.sev]; announce(r.asset + ' risk is now ' + r.sev); }
      else if (ds.delMy) { S.my = S.my.filter(d => d.id !== ds.delMy); }
      else if (ds.mv) { const m = find(S.my, ds.mv); m.lane = ds.to; announce(m.name + ' moved to ' + ds.to); }
      else if (ds.delW) { S.work = S.work.filter(w => w.id !== ds.delW); }
      else if (ds.reset) { const w = find(S.work, ds.reset); w.items.forEach(i => { i.d = false; }); announce(w.name + ' reset'); }
      else if (ds.delIt) { const [wid, iid] = ds.delIt.split(':'); const w = find(S.work, wid); w.items = w.items.filter(i => i.id !== iid); }
      else if (ds.dr) { const d = find(S.drills, ds.dr), t = today(); if (b.checked) { if (d.log.indexOf(t) < 0) d.log.push(t); d.log = d.log.slice(-120); } else d.log = d.log.filter(x => x !== t); }
      else if (ds.it) { const [wid, iid] = ds.it.split(':'); const w = find(S.work, wid); const it = find(w.items, iid); it.d = b.checked; const left = w.items.filter(i => !i.d).length; announce(left ? left + ' steps left in ' + w.name : w.name + ' complete'); }
      else if (ds.x === 'export') { exportJSON(); return; }
      else if (ds.x === 'import') { importJSON(); return; }
      else return;
      save(); render(b.id ? '#' + b.id : null);
    });
    wrap.addEventListener('keydown', (e) => {
      const t = e.target; if (!t.dataset || !t.dataset.tab || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      const ks = TABS.map(x => x[0]); const i = ks.indexOf(S.tab); S.tab = ks[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; save(); render('[data-tab="' + S.tab + '"]');
    });
    wrap.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target, v = (n) => (f.elements[n] ? String(f.elements[n].value || '').trim() : '');
      const kind = f.dataset.f;
      if (kind === 'drill' && v('name')) S.drills.push({ id: uid(), name: v('name'), every: v('every') || 'daily', log: [] });
      else if (kind === 'risk' && v('asset')) S.risks.push({ id: uid(), asset: v('asset'), sev: v('sev') || 'low', note: v('note') });
      else if (kind === 'my' && v('name')) S.my.push({ id: uid(), name: v('name'), kind: v('kind') || 'client', lane: 'active', next: v('next'), due: v('due') });
      else if (kind === 'work' && v('name')) S.work.push({ id: uid(), name: v('name'), items: [] });
      else if (kind === 'item' && v('t')) { const w = find(S.work, f.dataset.w); if (w) w.items.push({ id: uid(), t: v('t'), d: false }); }
      else return;
      save(); render('form[data-f="' + kind + '"]' + (f.dataset.w ? '[data-w="' + f.dataset.w + '"]' : '') + ' input');
      announce('Added');
    });
    const exportJSON = () => {
      try {
        const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
        const a = doc.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ash2k-matrix-' + today() + '.json';
        (doc.body || doc.documentElement).appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        announce('Saved a copy');
      } catch (_) { announce('Could not save a copy in this browser'); }
    };
    const importJSON = () => {
      try {
        const i = doc.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
        i.onchange = () => { const file = i.files && i.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => { try { const v = JSON.parse(r.result); if (v && v.drills && v.risks && v.my && v.work) { S = v; save(); render(); announce('Loaded'); } else announce('That file is not a Matrix copy'); } catch (_) { announce('That file could not be read'); } }; r.readAsText(file); };
        i.click();
      } catch (_) { announce('Loading is not available here'); }
    };
    render();
    const api = { el: wrap, render: render, data: () => JSON.parse(JSON.stringify(S)), reset: () => { S = SEED(); save(); render(); } };
    host.__ash2k = api;
    return api;
  }

  window.ASH2K = { __v: VERSION, version: VERSION, mount: mount, key: KEY };
  const boot = () => { const h = doc.getElementById('ash2k-host'); if (h) mount(h); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();

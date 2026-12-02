/* =====================================================================
   NEXUS DEV MODULE (dev.js)
   Nexus Access + Nexus SQL Studio (shared sql.js DB: window.NX_DB),
   Nexus Shell, Nexus Studio, PE Inspector, Installer / ISO reader,
   Nexus Box, Control Panel theme toggle, CRYPTO_GUARD, POWER_ECO.
   ===================================================================== */
(function () {
  const esc = s => String(s == null ? 'NULL' : s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&#38;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = t => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = (f, d, ty, v) => { try { M_.t(f, d, ty, v); } catch (_) {} };
  const hex = (n, w) => '0x' + (n > 0xFFFFFFFF ? n : n >>> 0).toString(16).toUpperCase().padStart(w || 8, '0');
  const fmtBytes = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : n < 1073741824 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1073741824).toFixed(2) + ' GB';
  const download = (name, data, type) => {
    try {
      const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' }));
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch (e) { console.warn('download failed', e); }
  };
  window.NX_DEV = { esc, download, fmtBytes };

  /* -------------------------------------------------------------------
     SHARED DATABASE (window.NX_DB) — sql.js, persisted as base64
  ------------------------------------------------------------------- */
  const DB_KEY = 'nx_db_b64_v1';
  let dbPromise = null;
  const SEED = `
CREATE TABLE tbl_customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, state TEXT, balance REAL, joined TEXT);
INSERT INTO tbl_customers VALUES
 (1,'Harbor Freight Partners','Nashville','TN',1250.00,'2019-03-14'),
 (2,'Cumberland Supply Co','Hermitage','TN',480.50,'2020-07-01'),
 (3,'Volunteer Parcel LLC','Franklin','TN',2210.75,'2018-11-22'),
 (4,'Old Hickory Outfitters','Old Hickory','TN',95.00,'2021-02-09'),
 (5,'Brentwood Medical Depot','Brentwood','TN',3400.00,'2017-05-30'),
 (6,'Music Row Merch','Nashville','TN',615.20,'2022-09-18'),
 (7,'Gallatin Grain & Feed','Gallatin','TN',720.00,'2016-04-04'),
 (8,'Smyrna Auto Parts','Smyrna','TN',0.00,'2023-01-12');
CREATE TABLE tbl_manifest (id INTEGER PRIMARY KEY, tracking TEXT, customer_id INTEGER, origin TEXT, destination TEXT, weight_kg REAL, status TEXT, ship_date TEXT);
INSERT INTO tbl_manifest VALUES
 (1,'NX-1Z-000184',1,'Nashville TN','Memphis TN',42.5,'Delivered','2026-11-20'),
 (2,'NX-1Z-000185',3,'Franklin TN','Atlanta GA',118.0,'In Transit','2026-11-28'),
 (3,'NX-1Z-000186',5,'Brentwood TN','Louisville KY',12.2,'Out for Delivery','2026-12-01'),
 (4,'NX-1Z-000187',2,'Hermitage TN','Knoxville TN',230.4,'Pending Pickup','2026-12-02'),
 (5,'NX-1Z-000188',6,'Nashville TN','Chicago IL',8.9,'In Transit','2026-11-30'),
 (6,'NX-1Z-000189',7,'Gallatin TN','St. Louis MO',540.0,'Delayed','2026-11-26');
CREATE TABLE tbl_duelists (id INTEGER PRIMARY KEY, card_name TEXT, card_type TEXT, attribute TEXT, level INTEGER, atk INTEGER, def INTEGER, owner TEXT);
INSERT INTO tbl_duelists VALUES
 (1,'Azure-Eyed Wyrm','Monster','LIGHT',8,3000,2500,'Kai'),
 (2,'Dark Arcanist','Monster','DARK',7,2500,2100,'Yuma'),
 (3,'Crimson Flame Drake','Monster','FIRE',7,2400,2000,'Jo'),
 (4,'Cyber Sentinel','Monster','EARTH',4,1800,1200,'Kai'),
 (5,'Mirror Barrier','Trap','—',0,0,0,'Yuma'),
 (6,'Lightning Sigil','Spell','—',0,0,0,'Jo'),
 (7,'Gear Golem','Monster','EARTH',4,800,2200,'Kai');
CREATE TABLE tbl_inventory (id INTEGER PRIMARY KEY, name TEXT, category TEXT, stock_level INTEGER, unit_price REAL);
INSERT INTO tbl_inventory VALUES
 (101,'CORE_CPU_I386','Processors',140,45.00),
 (102,'RAM_DDR_512MB','Memory',220,18.50),
 (103,'HDD_IDE_40GB','Storage',35,39.99),
 (104,'NIC_10_100_PCI','Networking',88,12.75),
 (105,'GPU_AGP_64MB','Graphics',12,59.00),
 (106,'PSU_350W_ATX','Power',64,27.40),
 (107,'CDRW_52X_IDE','Optical',51,22.10),
 (108,'FLOPPY_1_44MB','Storage',300,4.99);`;

  const b64enc = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const b64dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

  window.nxDbReady = function () {
    if (window.NX_DB) return Promise.resolve(window.NX_DB);
    if (dbPromise) return dbPromise;
    dbPromise = (async () => {
      if (typeof initSqlJs !== 'function') throw new Error('SQL engine script not loaded (offline?)');
      const SQL = await initSqlJs({ locateFile: f => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/' + f });
      let db = null;
      try { const s = localStorage.getItem(DB_KEY); if (s) db = new SQL.Database(b64dec(s)); } catch (_) { db = null; }
      if (!db) { db = new SQL.Database(); db.run(SEED); }
      window.NX_DB = db;
      window.NX_SQL = SQL;
      nxDbSave();
      return db;
    })().catch(e => { dbPromise = null; throw e; });
    return dbPromise;
  };
  window.nxDbSave = function () {
    try { if (window.NX_DB) localStorage.setItem(DB_KEY, b64enc(window.NX_DB.export())); } catch (e) { console.warn('NX_DB persist failed (quota?)', e); }
  };
  window.nxDbReset = function () {
    try { localStorage.removeItem(DB_KEY); } catch (_) {}
    if (window.NX_DB) { try { window.NX_DB.close(); } catch (_) {} }
    window.NX_DB = null; dbPromise = null;
    return nxDbReady();
  };
  // Run SQL; returns { sets:[{columns,values}], changes, ms }
  const runSql = (db, sql) => {
    const t0 = performance.now();
    const before = db.exec('SELECT total_changes()')[0].values[0][0];
    const sets = db.exec(sql);
    const changes = db.exec('SELECT total_changes()')[0].values[0][0] - before;
    if (changes > 0 || /\b(create|drop|alter|insert|update|delete|replace)\b/i.test(sql)) nxDbSave();
    return { sets, changes, ms: Math.max(1, Math.round(performance.now() - t0)) };
  };
  window.nxRunSql = async sql => runSql(await nxDbReady(), sql);
  const gridHtml = (set, cls) => {
    if (!set) return '';
    let h = `<table class="w-full text-left font-mono text-[10px] border-collapse ${cls || ''}"><thead><tr class="bg-slate-800 text-white">`;
    set.columns.forEach(c => { h += `<th class="p-1 border border-slate-600">${esc(c)}</th>`; });
    h += '</tr></thead><tbody>';
    set.values.forEach((r, i) => {
      h += `<tr class="${i % 2 ? 'bg-slate-50' : 'bg-white'} hover:bg-emerald-50">`;
      r.forEach(v => { h += `<td class="p-1 border border-slate-300">${v instanceof Uint8Array ? '[BLOB ' + v.length + ' B]' : esc(v)}</td>`; });
      h += '</tr>';
    });
    return h + '</tbody></table>';
  };
  const asciiTable = set => {
    const rows = [set.columns].concat(set.values.map(r => r.map(v => v == null ? 'NULL' : String(v))));
    const w = set.columns.map((_, i) => Math.min(28, Math.max.apply(null, rows.map(r => String(r[i]).length))));
    const line = r => r.map((v, i) => String(v).slice(0, 28).padEnd(w[i])).join('  ');
    return [line(rows[0]), w.map(n => '-'.repeat(n)).join('  ')].concat(rows.slice(1).map(line)).join('\n');
  };
  const sqlDump = db => {
    let out = '-- Nexus Access / Nexus SQL Studio export\n-- ' + new Date().toISOString() + '\nBEGIN TRANSACTION;\n';
    const t = db.exec("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
    (t[0] ? t[0].values : []).forEach(([name, ddl]) => {
      out += `\nDROP TABLE IF EXISTS "${name}";\n${ddl};\n`;
      const r = db.exec(`SELECT * FROM "${name}"`);
      if (r[0]) r[0].values.forEach(row => {
        out += `INSERT INTO "${name}" VALUES (${row.map(v => v == null ? 'NULL' : typeof v === 'number' ? v : "'" + String(v).replace(/'/g, "''") + "'").join(',')});\n`;
      });
    });
    return out + 'COMMIT;\n';
  };
  window.nxSqlDump = async () => sqlDump(await nxDbReady());

  /* ---------------- Nexus Access ---------------- */
  const accMsg = (h) => { const g = $('acc-grid'); if (g) g.innerHTML = h; };
  window.accLoadTable = async function (t) {
    if (!/^\w+$/.test(t || '')) return;
    const inp = $('acc-sql-input');
    if (inp) inp.value = `SELECT * FROM ${t};`;
    accMsg('Opening database…');
    try {
      const r = await nxRunSql(`SELECT * FROM "${t}" LIMIT 500`);
      accMsg(r.sets[0] ? `<div class="text-slate-500 mb-1">${esc(t)}: ${r.sets[0].values.length} record(s)</div>` + gridHtml(r.sets[0]) : `<i>${esc(t)} is empty.</i>`);
      say('Loaded ' + t.replace(/_/g, ' '));
    } catch (e) { accMsg(`<span class="text-red-700">⚠ ${esc(e.message)}</span>`); }
  };
  window.accRunSQL = async function () {
    const inp = $('acc-sql-input'); const q = inp ? inp.value.trim() : '';
    if (!q) return;
    try {
      const r = await nxRunSql(q);
      const last = r.sets[r.sets.length - 1];
      accMsg(last ? `<div class="text-slate-500 mb-1">${last.values.length} row(s) · ${r.ms} ms</div>` + gridHtml(last) : `<div class="text-emerald-800">✔ Query OK — ${r.changes} row(s) affected (${r.ms} ms). Saved.</div>`);
      xp(5, 'Ran Nexus Access query');
      say(last ? last.values.length + ' rows' : r.changes + ' rows affected');
    } catch (e) { accMsg(`<span class="text-red-700">⚠ SQL error: ${esc(e.message)}</span>`); beep([220], 0.15, 'square', 0.04); }
  };
  window.accExportSQL = async function () {
    try {
      const db = await nxDbReady();
      download('nexus_access_dump.sql', sqlDump(db), 'application/sql');
      setTimeout(() => download('nexus_access.sqlite', new Blob([db.export()], { type: 'application/x-sqlite3' })), 600);
      accMsg('<div class="text-emerald-800">✔ Exported nexus_access_dump.sql (script) and nexus_access.sqlite (binary database file).</div>');
      say('Database exported');
    } catch (e) { accMsg(`<span class="text-red-700">⚠ ${esc(e.message)}</span>`); }
  };

  /* ---------------- Nexus SQL Studio ---------------- */
  const ENGINES = {
    mssql: { badge: 'T-SQL compatibility mode', sample: "SELECT TOP 5 [name], [city], ISNULL([balance],0) AS balance, GETDATE() AS run_at\nFROM [tbl_customers]\nORDER BY balance DESC;" },
    mysql: { badge: 'MySQL compatibility mode', sample: "SELECT `tracking`, `destination`, `status`, NOW() AS checked_at\nFROM `tbl_manifest`\nWHERE `status` <> 'Delivered'\nLIMIT 10;" },
    oracle: { badge: 'Oracle compatibility mode', sample: "SELECT card_name, atk, NVL(owner,'none') AS owner, SYSDATE AS ts\nFROM tbl_duelists\nWHERE card_type = 'Monster'\nORDER BY atk DESC\nFETCH FIRST 3 ROWS ONLY;" },
    sqlite: { badge: 'Native SQLite (WASM)', sample: "SELECT c.name, COUNT(m.id) AS shipments, ROUND(SUM(m.weight_kg),1) AS total_kg\nFROM tbl_customers c LEFT JOIN tbl_manifest m ON m.customer_id = c.id\nGROUP BY c.id ORDER BY shipments DESC;" }
  };
  let sqlEngine = 'mssql';
  const splitSql = sql => {
    const out = []; let cur = '', q = null;
    for (let i = 0; i < sql.length; i++) {
      const ch = sql[i];
      if (q) { if (ch === q) q = null; cur += ch; continue; }
      if (ch === "'" || ch === '"' || ch === '`') { q = ch; cur += ch; continue; }
      if (ch === '-' && sql[i + 1] === '-') { while (i < sql.length && sql[i] !== '\n') i++; cur += '\n'; continue; }
      if (ch === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  const translate = (st, eng) => {
    let s = st, limit = null;
    const ver = "('Nexus SQL Engine / SQLite ' || sqlite_version())";
    if (eng === 'mssql') {
      s = s.replace(/^\s*SELECT\s+TOP\s*\(?\s*(\d+)\s*\)?/i, (m, n) => { limit = n; return 'SELECT '; })
        .replace(/@@VERSION/gi, ver).replace(/\bDB_NAME\s*\(\s*\)/gi, "'NexusDB'")
        .replace(/\bGETDATE\s*\(\s*\)/gi, "datetime('now','localtime')").replace(/\bISNULL\s*\(/gi, 'IFNULL(')
        .replace(/\bLEN\s*\(/gi, 'LENGTH(').replace(/\bNEWID\s*\(\s*\)/gi, 'lower(hex(randomblob(16)))')
        .replace(/\[([^\]]+)\]/g, '"$1"');
    } else if (eng === 'mysql') {
      s = s.replace(/`([^`]+)`/g, '"$1"').replace(/\bNOW\s*\(\s*\)/gi, "datetime('now','localtime')")
        .replace(/\bCURDATE\s*\(\s*\)/gi, "date('now','localtime')").replace(/\bVERSION\s*\(\s*\)/gi, ver)
        .replace(/\bDATABASE\s*\(\s*\)/gi, "'NexusDB'").replace(/\bRAND\s*\(\s*\)/gi, '(abs(random())/9223372036854775807.0)');
    } else if (eng === 'oracle') {
      s = s.replace(/\s+FROM\s+DUAL\b/gi, '').replace(/\bSYSDATE\b/gi, "datetime('now','localtime')")
        .replace(/\bNVL\s*\(/gi, 'IFNULL(').replace(/\bSUBSTR\s*\(/gi, 'substr(')
        .replace(/\s+FETCH\s+FIRST\s+(\d+)\s+ROWS?\s+ONLY/gi, (m, n) => { limit = n; return ''; })
        .replace(/\bWHERE\s+ROWNUM\s*<=?\s*(\d+)\s+AND\b/gi, (m, n) => { limit = n; return 'WHERE'; })
        .replace(/\s+AND\s+ROWNUM\s*<=?\s*(\d+)/gi, (m, n) => { limit = n; return ''; })
        .replace(/\s+WHERE\s+ROWNUM\s*<=?\s*(\d+)/gi, (m, n) => { limit = n; return ''; })
        .replace(/\bv\$version\b/gi, '(SELECT 1)');
      if (/^\s*SELECT\s+BANNER\b/i.test(s)) s = 'SELECT ' + ver + ' AS BANNER';
    }
    if (limit && !/\bLIMIT\s+\d+\s*$/i.test(s)) s += ' LIMIT ' + limit;
    return s;
  };
  window.sqlSetEngine = function (v) {
    if (!ENGINES[v]) return;
    sqlEngine = v;
    const sel = $('sql-engine-select'); if (sel && sel.value !== v) sel.value = v;
    const b = $('sql-engine-badge'); if (b) b.textContent = ENGINES[v].badge;
    try { localStorage.setItem('nx_sql_engine', v); } catch (_) {}
    say('Dialect ' + ENGINES[v].badge);
  };
  window.sqlLoadSample = function () {
    const t = $('sql-query-text'); if (t) t.value = ENGINES[sqlEngine].sample;
    sqlExecute();
  };
  window.sqlExecute = async function () {
    const t = $('sql-query-text'), out = $('sql-results-table'), meta = $('sql-results-meta');
    if (!t || !out) return;
    const stmts = splitSql(t.value);
    if (!stmts.length) { out.innerHTML = '<i>Nothing to run.</i>'; return; }
    out.innerHTML = '<i>Executing…</i>';
    let db;
    try { db = await nxDbReady(); } catch (e) { out.innerHTML = `<span class="text-red-700">⚠ Engine unavailable: ${esc(e.message)}</span>`; return; }
    let html = '', rows = 0, changes = 0; const t0 = performance.now(); const notes = [];
    for (const st of stmts) {
      const tr = translate(st, sqlEngine);
      if (tr !== st) notes.push(tr);
      try {
        const r = runSql(db, tr);
        changes += r.changes;
        r.sets.forEach(s => { rows += s.values.length; html += gridHtml(s, 'mb-1'); });
        if (!r.sets.length) html += `<div class="text-emerald-800 font-mono text-[10px] mb-1">✔ ${esc(st.slice(0, 60))}… — ${r.changes} row(s) affected</div>`;
      } catch (e) {
        html += `<div class="text-red-700 font-mono text-[10px] mb-1">⚠ ${esc(e.message)}<br/><span class="text-slate-500">in: ${esc(tr)}</span></div>`;
        beep([220], 0.15, 'square', 0.04);
      }
    }
    if (notes.length) html += `<details class="text-[10px] text-slate-500 font-mono"><summary>Translated to SQLite (${notes.length})</summary>${notes.map(esc).join('<br/>')}</details>`;
    out.innerHTML = html || '<i>No result sets.</i>';
    if (meta) meta.textContent = `${rows} row(s) returned${changes ? ', ' + changes + ' affected' : ''} (${Math.max(1, Math.round(performance.now() - t0))} ms)`;
    xp(5, 'Executed SQL');
  };
  window.sqlExportScript = function () {
    const t = $('sql-query-text'); if (!t) return;
    download('nexus_query_' + sqlEngine + '.sql', `-- Nexus SQL Studio script (${ENGINES[sqlEngine].badge})\n-- Saved ${new Date().toISOString()}\n\n` + t.value, 'application/sql');
    say('Script exported');
  };
  window.initSQLStudio = function () {
    let v = 'mssql'; try { v = localStorage.getItem('nx_sql_engine') || 'mssql'; } catch (_) {}
    sqlSetEngine(v);
    const t = $('sql-query-text');
    if (t) t.onkeydown = e => { if (e.key === 'F5' || (e.ctrlKey && e.key === 'Enter')) { e.preventDefault(); sqlExecute(); } };
    sqlExecute();
  };

  /* -------------------------------------------------------------------
     NEXUS SHELL (ps / cmd / python via Pyodide)
  ------------------------------------------------------------------- */
  const SH = { mode: 'ps', cwd: 'C:\\Users\\Nexus', hist: [], hi: 0, py: null, pyLoading: null };
  const shOut = (txt, color) => {
    const c = $('ps-console'); if (!c) return;
    const s = document.createElement('span'); if (color) s.style.color = color;
    s.textContent = txt + '\n'; c.appendChild(s); c.scrollTop = c.scrollHeight;
  };
  const prompt = () => SH.mode === 'py' ? '>>> ' : SH.mode === 'cmd' ? SH.cwd + '>' : 'PS ' + SH.cwd + '> ';
  const setPrompt = () => {
    const l = $('ps-prompt-label'); if (l) l.textContent = prompt().trim();
    const b = $('ps-mode-badge'); if (b) b.textContent = SH.mode === 'py' ? 'PYTHON' : SH.mode === 'cmd' ? 'COMMAND' : 'NEXUS SHELL';
  };
  const banner = () => SH.mode === 'cmd'
    ? 'Nexus Command [Version 5.1.2600]\nType HELP for commands.\n'
    : 'Nexus Shell 5.1 — type "help" for commands, "python" for Python mode.\n';
  window.initPowerShellConsole = function () {
    const c = $('ps-console'); if (c) c.textContent = banner();
    setPrompt();
    const inp = $('ps-input');
    if (inp) {
      inp.placeholder = 'Type a command (help, Get-Date, Get-Process, Invoke-SqliteQuery -Sql "...", 2+2, python)';
      inp.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' && SH.hist.length) { SH.hi = Math.max(0, SH.hi - 1); inp.value = SH.hist[SH.hi] || ''; e.preventDefault(); }
        if (e.key === 'ArrowDown' && SH.hist.length) { SH.hi = Math.min(SH.hist.length, SH.hi + 1); inp.value = SH.hist[SH.hi] || ''; e.preventDefault(); }
      });
      inp.focus();
    }
    const row = c && c.previousElementSibling ? c.previousElementSibling.querySelector('.flex.gap-1') : null;
    if (row && !$('ps-py-btn')) row.insertAdjacentHTML('afterbegin', "<button id='ps-py-btn' class='xo px-1.5 py-0.2 text-black' onclick='psSetMode(\"py\")'>Python</button>");
    // rename existing mode buttons to Nexus names
    if (row) row.querySelectorAll('button').forEach(b => { if (/^PowerShell$/.test(b.textContent.trim())) b.textContent = 'Nexus Shell'; });
  };
  window.psClear = function () { const c = $('ps-console'); if (c) c.textContent = ''; };
  window.psSetMode = function (m) {
    if (!['ps', 'cmd', 'py'].includes(m)) return;
    SH.mode = m; setPrompt();
    if (m === 'py') { shOut('Python mode (Pyodide). Type exit() to return.', '#facc15'); loadPy(); }
    else shOut(banner(), '#94a3b8');
    say(m === 'py' ? 'Python mode' : m === 'cmd' ? 'Command mode' : 'Nexus Shell mode');
  };
  const loadPy = () => {
    if (SH.py) return Promise.resolve(SH.py);
    if (SH.pyLoading) return SH.pyLoading;
    shOut('Loading Python runtime (~10 MB, first time only)…', '#94a3b8');
    SH.pyLoading = new Promise((res, rej) => {
      const go = async () => {
        try {
          const py = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/' });
          py.setStdout({ batched: s => shOut(s, '#e2e8f0') });
          py.setStderr({ batched: s => shOut(s, '#f87171') });
          SH.py = py; shOut('Python ' + py.runPython('import sys; sys.version.split()[0]') + ' ready.', '#4ade80'); res(py);
        } catch (e) { SH.pyLoading = null; shOut('Python failed to load: ' + e.message, '#f87171'); rej(e); }
      };
      if (typeof loadPyodide === 'function') return go();
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js';
      s.onload = go;
      s.onerror = () => { SH.pyLoading = null; shOut('Could not reach the Python runtime CDN (offline?).', '#f87171'); rej(new Error('offline')); };
      document.head.appendChild(s);
    });
    return SH.pyLoading;
  };
  const argOf = (raw, name) => {
    const m = raw.match(new RegExp('-' + name + '\\s+("([^"]*)"|\'([^\']*)\'|(\\S+))', 'i'));
    return m ? (m[2] != null ? m[2] : m[3] != null ? m[3] : m[4]) : null;
  };
  const calc = s => {
    if (!/^[\d\s+\-*/%().^eE,]+$/.test(s) || !/\d/.test(s) || /[a-df-z]/i.test(s)) return null;
    try { const v = Function('"use strict";return (' + s.replace(/\^/g, '**').replace(/,/g, '') + ')')(); return typeof v === 'number' && isFinite(v) ? v : null; } catch (_) { return null; }
  };
  const HELP_PS = `Nexus Shell commands:
  help / Get-Help              this list
  Get-Date                     current date and time
  Get-Process (ps)             running Nexus apps
  Start-Process <app>          open an app (e.g. Start-Process paint)
  Invoke-SqliteQuery -Sql "…"  query the shared Nexus database
  Get-Table                    list database tables
  Invoke-RestMethod <url>      GET a CORS-enabled URL
  echo / Write-Output <text>   print text
  Get-Random [-Maximum n]      random number
  Get-Location / Set-Location  working folder
  whoami, hostname, $PSVersionTable, history
  cls / Clear-Host             clear the screen
  cmd / python                 switch mode
  <expression>                 calculator, e.g. (2+3)*4^2`;
  const HELP_CMD = `Nexus Command: DIR  CD  CLS  ECHO  VER  DATE /T  TIME /T  TASKLIST  START <app>  SET  WHOAMI  HOSTNAME  SQL <query>  NEXUS  PYTHON  EXIT`;
  window.psExecute = async function () {
    const inp = $('ps-input'); if (!inp) return;
    const raw = inp.value; inp.value = '';
    if (!raw.trim() && SH.mode !== 'py') return;
    SH.hist.push(raw); SH.hi = SH.hist.length;
    shOut(prompt() + raw, '#7dd3fc');
    const line = raw.trim(), lo = line.toLowerCase();
    if (SH.mode === 'py') {
      if (lo === 'exit()' || lo === 'exit' || lo === 'quit()') return psSetMode('ps');
      try {
        const py = await loadPy();
        const r = await py.runPythonAsync(raw);
        if (r !== undefined && r !== null) shOut(String(r), '#e2e8f0');
      } catch (e) { shOut(String(e.message || e).split('\n').slice(-4).join('\n'), '#f87171'); }
      return;
    }
    try { shOut(await shCmd(line, lo, raw)); } catch (e) { shOut('Error: ' + e.message, '#f87171'); }
  };
  const shCmd = async (line, lo, raw) => {
    const first = lo.split(/\s+/)[0], rest = line.slice(first.length).trim();
    const cmd = SH.mode === 'cmd';
    if (['cls', 'clear', 'clear-host'].includes(first)) { psClear(); return ''; }
    if (first === 'help' || first === 'get-help' || first === '?') return cmd ? HELP_CMD : HELP_PS;
    if (first === 'python' || first === 'python3' || first === 'py') { psSetMode('py'); return ''; }
    if (first === 'cmd') { psSetMode('cmd'); return ''; }
    if (first === 'nexus' || first === 'powershell' || first === 'pwsh' || (cmd && first === 'exit')) { psSetMode('ps'); return ''; }
    if (first === 'echo' || first === 'write-output' || first === 'write-host') return rest.replace(/^["']|["']$/g, '');
    if (first === 'get-date' || lo === 'date /t' || lo === 'date') return cmd ? new Date().toLocaleDateString() : new Date().toString();
    if (lo === 'time /t' || lo === 'time') return new Date().toLocaleTimeString();
    if (first === 'get-process' || first === 'ps' || first === 'tasklist' || first === 'gps') {
      const keys = Object.keys(APPS);
      return 'Id    Name\n----  ' + '-'.repeat(20) + '\n' + keys.map((k, i) => String(1000 + i * 4).padEnd(6) + k).join('\n') + '\n\n' + keys.length + ' app(s)';
    }
    if (first === 'start-process' || first === 'start' || first === 'saps') {
      const k = rest.replace(/["']/g, '').toLowerCase();
      if (APPS[k]) { setTimeout(() => openApp(k), 300); return 'Starting ' + k + '…'; }
      return 'No app named "' + k + '". Try Get-Process.';
    }
    if (first === 'invoke-sqlitequery' || (cmd && first === 'sql')) {
      const q = first === 'sql' ? rest : (argOf(raw, 'Sql') || argOf(raw, 'Query'));
      if (!q) return 'Usage: Invoke-SqliteQuery -Sql "SELECT * FROM tbl_inventory"';
      const r = await nxRunSql(q);
      if (!r.sets.length) return r.changes + ' row(s) affected (' + r.ms + ' ms)';
      return r.sets.map(asciiTable).join('\n\n') + '\n(' + r.sets.reduce((a, s) => a + s.values.length, 0) + ' rows, ' + r.ms + ' ms)';
    }
    if (first === 'get-table' || (cmd && first === 'dir' && SH.cwd.endsWith('DB'))) {
      const r = await nxRunSql("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
      return r.sets[0] ? r.sets[0].values.map(v => v[0]).join('\n') : '(no tables)';
    }
    if (first === 'invoke-restmethod' || first === 'irm' || first === 'invoke-webrequest' || first === 'curl') {
      const u = rest.replace(/^-uri\s+/i, '').replace(/["']/g, '');
      if (!/^https:\/\//i.test(u)) return 'Usage: Invoke-RestMethod https://api.example.com/... (CORS-enabled URLs only)';
      try { const r = await fetch(u); const t = await r.text(); return 'HTTP ' + r.status + '\n' + t.slice(0, 2000) + (t.length > 2000 ? '\n… (' + t.length + ' chars)' : ''); }
      catch (e) { return 'Request blocked or offline (the site must allow cross-origin requests).'; }
    }
    if (first === 'get-random') { const m = parseInt(argOf(raw, 'Maximum') || '2147483647', 10); return String(Math.floor(Math.random() * m)); }
    if (first === 'get-location' || first === 'pwd' || (cmd && first === 'cd' && !rest)) return SH.cwd;
    if (first === 'set-location' || first === 'cd' || first === 'chdir') {
      if (rest === '..') SH.cwd = SH.cwd.replace(/\\[^\\]+$/, '') || 'C:'; else if (/^[a-z]:/i.test(rest)) SH.cwd = rest.replace(/\\$/, ''); else SH.cwd += '\\' + rest;
      setPrompt(); return '';
    }
    if (first === 'dir' || first === 'ls' || first === 'get-childitem' || first === 'gci') {
      let files = [];
      try { files = Object.entries(VFS.d['C:'] || {}).map(([n, f]) => (f.type === 'dir' ? '<DIR>      ' : String(f.len || 0).padStart(10) + ' ') + n); } catch (_) {}
      return ' Directory of ' + SH.cwd + ' (Nexus virtual drive)\n\n' + (files.join('\n') || '(empty)') + '\n\nTip: Get-Table lists database tables.';
    }
    if (first === 'whoami') return 'nexus\\guest';
    if (first === 'hostname') return location.hostname || 'NEXUS-PC';
    if (first === 'ver' || lo === '$psversiontable' || first === 'get-host') return 'Nexus Shell 5.1 (browser JS)\nUser agent: ' + navigator.userAgent;
    if (first === 'set' || first === 'get-childitem env:') return ['COMPUTERNAME=NEXUS-PC', 'USERNAME=guest', 'LANG=' + navigator.language, 'CORES=' + (navigator.hardwareConcurrency || '?'), 'ONLINE=' + navigator.onLine].join('\n');
    if (first === 'history' || first === 'get-history' || first === 'h') return SH.hist.map((h, i) => String(i + 1).padStart(4) + '  ' + h).join('\n');
    const v = calc(line);
    if (v !== null) return String(+v.toPrecision(15));
    return (cmd ? "'" + first + "' is not recognized as a command." : "The term '" + first + "' is not recognized. Type help.");
  };

  /* -------------------------------------------------------------------
     NEXUS STUDIO (form designer + JS, sandboxed run)
  ------------------------------------------------------------------- */
  const VS = {
    tab: 'cs', built: null, frameMsg: null, n: { Button: 1, TextBox: 1, Label: 1, DataGrid: 1, NaviAvatar: 1 },
    controls: [{ type: 'Label', id: 'label1', text: 'Hello from Nexus Studio' }, { type: 'TextBox', id: 'textbox1', text: 'Type here' }, { type: 'Button', id: 'button1', text: 'Click me' }],
    buf: {
      cs: "// Form1.js — runs in a sandboxed frame when you press Start (F5).\n// Controls are real elements; use their ids from the designer.\nconst btn = document.getElementById('button1');\nconst lbl = document.getElementById('label1');\nconst box = document.getElementById('textbox1');\nlet clicks = 0;\nbtn.addEventListener('click', () => {\n  clicks++;\n  lbl.textContent = 'Hi ' + box.value + ' (' + clicks + ' clicks)';\n  console.log('button1 clicked', clicks);\n  if (clicks === 3) MessageBox.Show('Three clicks!');\n});\n",
      vb: "/* Form1.css — styles applied inside the running form */\nbody { font: 12px Tahoma, sans-serif; background: #ece9d8; margin: 8px; }\nbutton { padding: 3px 10px; }\ntable { border-collapse: collapse; } td, th { border: 1px solid #999; padding: 2px 4px; }\n",
      cpp: "<!-- Form1.extra.html — optional extra markup appended to the form -->\n"
    }
  };
  const VS_LABEL = { cs: 'Form1.js', vb: 'Form1.css', cpp: 'Form1.extra.html', designer: '[Design] Form1' };
  const vsLog = (t, c) => { const o = $('vs-output'); if (!o) return; const d = document.createElement('div'); if (c) d.style.color = c; d.textContent = t; o.appendChild(d); o.scrollTop = o.scrollHeight; };
  const ctlHtml = (c, design) => {
    const a = `id="${esc(c.id)}" data-ctl="${esc(c.id)}"`;
    const pe = design ? ' style="pointer-events:none"' : '';
    if (c.type === 'Button') return `<button ${a}${design ? '' : ''}>${esc(c.text)}</button>`;
    if (c.type === 'TextBox') return `<input ${a} value="${esc(c.text)}"${pe} />`;
    if (c.type === 'Label') return `<div ${a}>${esc(c.text)}</div>`;
    if (c.type === 'DataGrid') return `<table ${a}><tr><th>id</th><th>name</th><th>stock_level</th></tr><tr><td colspan="3">(fills from NX_DATA at run)</td></tr></table>`;
    if (c.type === 'NaviAvatar') return `<canvas ${a} width="120" height="60" style="background:#0b1530"></canvas>`;
    return '';
  };
  const vsRenderDesigner = () => {
    const cv = $('vs-designer-canvas'); if (!cv) return;
    cv.innerHTML = VS.controls.map(c => `<div class="relative border border-dashed border-transparent hover:border-blue-500 cursor-pointer p-0.5" title="${esc(c.type)} ${esc(c.id)} — click to edit text, right-click to delete" data-vs="${esc(c.id)}">${ctlHtml(c, true)}</div>`).join('') || '<i class="text-slate-400">Empty form — add controls from the Toolbox.</i>';
    cv.querySelectorAll('[data-vs]').forEach(el => {
      const c = VS.controls.find(x => x.id === el.dataset.vs);
      el.onclick = e => { e.preventDefault(); const t = window.prompt(c.id + ' text:', c.text); if (t != null) { c.text = t; vsRenderDesigner(); } };
      el.oncontextmenu = e => { e.preventDefault(); VS.controls = VS.controls.filter(x => x !== c); vsLog('Removed ' + c.id); vsRenderDesigner(); };
    });
    const t = cv.parentElement && cv.parentElement.querySelector('span'); if (t) t.textContent = 'Form1 — Designer (' + VS.controls.length + ' controls)';
  };
  const vsInit = () => {
    if (!$('vs-code') || $('vs-code').dataset.nx) return;
    $('vs-code').dataset.nx = '1';
    $('vs-code').value = VS.buf.cs; VS.tab = 'cs';
    Object.keys(VS_LABEL).forEach(k => { const b = $('vs-tab-' + k); if (b) b.textContent = VS_LABEL[k]; });
    vsRenderDesigner();
    const o = $('vs-output'); if (o) o.textContent = '';
    vsLog('Nexus Studio — JavaScript forms. Ready. Toolbox adds controls; Build checks syntax; Start (F5) runs in a sandbox.');
    $('vs-code').onkeydown = e => { if (e.key === 'F5') { e.preventDefault(); vsRun(); } if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '  '); } };
  };
  try { if (APPS.vs2005) APPS.vs2005.mount = () => { vsInit(); }; } catch (_) {}
  window.vsSwitchTab = function (t) {
    vsInit();
    if (!VS_LABEL[t]) return;
    const code = $('vs-code'), ed = $('vs-editor-panel'), ds = $('vs-designer-panel');
    if (code && VS.tab !== 'designer') VS.buf[VS.tab] = code.value;
    VS.tab = t;
    if (t === 'designer') { if (ed) ed.classList.add('hidden'); if (ds) ds.classList.remove('hidden'); vsRenderDesigner(); }
    else { if (ds) ds.classList.add('hidden'); if (ed) ed.classList.remove('hidden'); if (code) code.value = VS.buf[t]; }
    Object.keys(VS_LABEL).forEach(k => { const b = $('vs-tab-' + k); if (b) { b.style.background = k === t ? '#fff' : ''; b.style.borderTop = k === t ? '2px solid #f97316' : ''; } });
  };
  window.vsInsertControl = function (type) {
    vsInit();
    if (!VS.n[type]) return;
    let id; do { id = type.toLowerCase() + VS.n[type]++; } while (VS.controls.some(c => c.id === id));
    const text = { Button: 'Button', TextBox: '', Label: 'Label', DataGrid: '', NaviAvatar: '' }[type];
    VS.controls.push({ type, id, text: type === 'Button' || type === 'Label' ? text + ' ' + id.replace(/\D/g, '') : text });
    vsLog('Added ' + type + ' "' + id + '" — reference it in Form1.js with document.getElementById(\'' + id + '\')');
    vsSwitchTab('designer');
    beep([660], 0.05, 'sine', 0.03);
  };
  window.vsBuild = async function () {
    vsInit();
    const code = $('vs-code'); if (code && VS.tab !== 'designer') VS.buf[VS.tab] = code.value;
    const t0 = performance.now();
    vsLog('------ Build started: Project NexusApp, Configuration: Debug ------');
    try { Function(VS.buf.cs); } catch (e) {
      vsLog('Form1.js: error: ' + e.message, '#f87171'); vsLog('========== Build: 0 succeeded, 1 failed ==========', '#f87171');
      VS.built = null; beep([200], 0.2, 'square', 0.04); return null;
    }
    let data = '[]';
    if (VS.controls.some(c => c.type === 'DataGrid')) {
      try { const r = await nxRunSql('SELECT id, name, stock_level FROM tbl_inventory LIMIT 50'); data = JSON.stringify(r.sets[0] ? r.sets[0].values : []); vsLog('Bound NX_DATA ← tbl_inventory (' + JSON.parse(data).length + ' rows)'); }
      catch (_) { vsLog('Database offline; NX_DATA is empty.', '#facc15'); }
    }
    const boot = `(function(){var P=function(k,v){try{parent.postMessage({nxStudio:1,k:k,v:String(v)},'*')}catch(e){}};
console.log=function(){P('log',[].slice.call(arguments).join(' '))};console.error=function(){P('err',[].slice.call(arguments).join(' '))};
window.alert=function(m){P('alert',m)};window.MessageBox={Show:function(m){P('alert',m)}};
window.onerror=function(m,s,l){P('err',m+' (line '+l+')')};window.NX_DATA=${data.replace(/</g, '\\u003c')};
document.querySelectorAll('table[data-ctl]').forEach(function(t){if(!NX_DATA.length)return;t.innerHTML='<tr><th>id</th><th>name</th><th>stock_level</th></tr>'+NX_DATA.map(function(r){return '<tr><td>'+r.join('</td><td>')+'</td></tr>'}).join('')});
document.querySelectorAll('canvas[data-ctl]').forEach(function(c){var x=c.getContext('2d'),f=0;(function a(){f++;x.fillStyle='#0b1530';x.fillRect(0,0,c.width,c.height);x.fillStyle='#38bdf8';x.beginPath();x.arc(60+Math.sin(f/15)*40,30,10,0,7);x.fill();requestAnimationFrame(a)})()});})();`;
    const userJs = VS.buf.cs.replace(/<\/script/gi, '<\\/script');
    VS.built = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${VS.buf.vb.replace(/<\/style/gi, '')}</style></head><body>${VS.controls.map(c => ctlHtml(c, false)).map(h => '<div style="margin:3px 0">' + h + '</div>').join('')}${VS.buf.cpp}<script>${boot}<\/script><script>try{${userJs}\n}catch(e){console.error(e.message)}<\/script></body></html>`;
    vsLog('Form1.js → NexusApp.html (' + VS.built.length + ' bytes, ' + VS.controls.length + ' controls)');
    vsLog('========== Build: 1 succeeded, 0 failed (' + Math.round(performance.now() - t0) + ' ms) ==========', '#4ade80');
    xp(10, 'Built a Nexus Studio app');
    return VS.built;
  };
  window.vsRun = async function () {
    const html = await vsBuild(); if (!html) return;
    const wc = $('wc'); if (!wc) return;
    const old = $('vs-run-host'); if (old) old.remove();
    if (VS.frameMsg) window.removeEventListener('message', VS.frameMsg);
    const host = document.createElement('div');
    host.id = 'vs-run-host';
    host.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;width:min(420px,92vw);background:#ece9d8;border:2px solid #0a246a;border-radius:6px 6px 0 0;box-shadow:0 8px 24px rgba(0,0,0,.4)';
    host.innerHTML = '<div style="background:linear-gradient(#0058ee,#3a93ff);color:#fff;font:bold 11px Tahoma,sans-serif;padding:3px 6px;display:flex;justify-content:space-between"><span>Form1 — running (sandboxed)</span><span style="display:flex;gap:4px"><button id="vs-run-dl" style="background:#fff;color:#000;padding:0 4px;border-radius:2px">Save .html</button><button id="vs-run-x" style="background:#c33;color:#fff;padding:0 6px;border-radius:2px">✕</button></span></div>';
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts');
    f.setAttribute('data-nx-allow', '1');
    f.setAttribute('title', 'Nexus Studio running form');
    f.style.cssText = 'width:100%;height:260px;border:0;background:#fff;display:block';
    f.srcdoc = html;
    host.appendChild(f);
    document.body.appendChild(host);
    VS.frameMsg = e => {
      if (e.source !== f.contentWindow || !e.data || !e.data.nxStudio) return;
      const { k, v } = e.data;
      if (k === 'log') vsLog('[Form1] ' + v, '#e2e8f0');
      else if (k === 'err') vsLog('[Form1] error: ' + v, '#f87171');
      else if (k === 'alert') { vsLog('[MessageBox] ' + v, '#facc15'); say(v); beep([880, 660], 0.08, 'sine', 0.04); }
    };
    window.addEventListener('message', VS.frameMsg);
    const stop = () => { host.remove(); if (VS.frameMsg) window.removeEventListener('message', VS.frameMsg); VS.frameMsg = null; vsLog('The program has exited.'); };
    host.querySelector('#vs-run-x').onclick = stop;
    host.querySelector('#vs-run-dl').onclick = () => download('NexusApp.html', html, 'text/html');
    const prev = cl; cl = () => { try { stop(); } catch (_) {} if (prev) try { prev(); } catch (_) {} };
    vsLog('Started NexusApp (sandbox: allow-scripts; no access to this page, storage, or cookies).', '#4ade80');
    say('Form running');
  };

  /* -------------------------------------------------------------------
     PE / MZ INSPECTOR (exeloader) — parses headers, never executes
  ------------------------------------------------------------------- */
  const EXE = { buf: null, name: '', info: null };
  const MACH = { 0x14c: 'x86 (i386)', 0x8664: 'x64 (AMD64)', 0x1c0: 'ARM', 0x1c4: 'ARMv7 Thumb-2', 0xaa64: 'ARM64', 0x200: 'Itanium', 0x0: 'Unknown/any' };
  const SUBSYS = { 1: 'Native', 2: 'GUI', 3: 'Console', 5: 'OS/2 CUI', 7: 'POSIX CUI', 9: 'CE GUI', 10: 'EFI app', 11: 'EFI boot driver', 12: 'EFI runtime driver', 14: 'Game console', 16: 'Boot app' };
  const parsePE = (ab) => {
    const dv = new DataView(ab), u8 = new Uint8Array(ab), L = ab.byteLength;
    const r = { size: L, warnings: [] };
    if (L < 64 || dv.getUint16(0, true) !== 0x5A4D) { r.error = 'No MZ signature (first bytes ' + Array.from(u8.slice(0, 4)).map(b => b.toString(16).padStart(2, '0')).join(' ') + '). Not a DOS/PE executable.'; return r; }
    r.mz = true; r.lfanew = dv.getUint32(0x3C, true);
    if (r.lfanew + 24 > L || dv.getUint32(r.lfanew, true) !== 0x00004550) { r.dosOnly = true; return r; }
    const c = r.lfanew + 4;
    r.machine = dv.getUint16(c, true); r.nsec = dv.getUint16(c + 2, true); r.timestamp = dv.getUint32(c + 4, true);
    r.optSize = dv.getUint16(c + 16, true); r.chars = dv.getUint16(c + 18, true);
    const o = c + 20;
    if (r.optSize >= 2 && o + 2 <= L) {
      r.magic = dv.getUint16(o, true); r.pe64 = r.magic === 0x20b;
      if (o + 72 <= L) {
        r.entry = dv.getUint32(o + 16, true);
        r.imageBase = r.pe64 ? Number(dv.getBigUint64(o + 24, true)) : dv.getUint32(o + 28, true);
        r.subsystem = dv.getUint16(o + 68, true); r.dllChars = dv.getUint16(o + 70, true);
        r.osVer = dv.getUint16(o + 40, true) + '.' + dv.getUint16(o + 42, true);
        r.sizeOfImage = dv.getUint32(o + 56, true);
      }
      const ddOff = o + (r.pe64 ? 112 : 96), nDD = o + (r.pe64 ? 108 : 92) + 4 <= L ? dv.getUint32(o + (r.pe64 ? 108 : 92), true) : 0;
      r.dirs = [];
      for (let i = 0; i < Math.min(nDD, 16); i++) if (ddOff + i * 8 + 8 <= L) r.dirs.push([dv.getUint32(ddOff + i * 8, true), dv.getUint32(ddOff + i * 8 + 4, true)]);
    }
    r.sections = [];
    let s = o + r.optSize;
    for (let i = 0; i < Math.min(r.nsec, 96) && s + 40 <= L; i++, s += 40) {
      let name = ''; for (let j = 0; j < 8 && u8[s + j]; j++) name += String.fromCharCode(u8[s + j]);
      const ch = dv.getUint32(s + 36, true);
      r.sections.push({ name, vsize: dv.getUint32(s + 8, true), va: dv.getUint32(s + 12, true), rawSize: dv.getUint32(s + 16, true), raw: dv.getUint32(s + 20, true), flags: (ch & 0x20000000 ? 'X' : '-') + (ch & 0x40000000 ? 'R' : '-') + (ch & 0x80000000 ? 'W' : '-') });
    }
    const rva2off = rva => { for (const x of r.sections) if (rva >= x.va && rva < x.va + Math.max(x.vsize, x.rawSize)) return rva - x.va + x.raw; return rva < L ? rva : -1; };
    const cstr = off => { let t = ''; for (let i = off; i >= 0 && i < L && u8[i] && t.length < 120; i++) t += String.fromCharCode(u8[i]); return t; };
    r.imports = [];
    try {
      const imp = r.dirs && r.dirs[1];
      if (imp && imp[0]) {
        let d = rva2off(imp[0]);
        for (let n = 0; d > 0 && d + 20 <= L && n < 64; n++, d += 20) {
          const oft = dv.getUint32(d, true), nameRva = dv.getUint32(d + 12, true), ft = dv.getUint32(d + 16, true);
          if (!nameRva && !ft) break;
          const dll = cstr(rva2off(nameRva)); const fns = [];
          let t = rva2off(oft || ft); const step = r.pe64 ? 8 : 4;
          for (let k = 0; t > 0 && t + step <= L && k < 400; k++, t += step) {
            const lo = dv.getUint32(t, true), hi = r.pe64 ? dv.getUint32(t + 4, true) : 0;
            if (!lo && !hi) break;
            if (r.pe64 ? (hi & 0x80000000) : (lo & 0x80000000)) fns.push('#' + (lo & 0xffff)); else fns.push(cstr(rva2off(lo) + 2));
          }
          r.imports.push({ dll, fns });
        }
      }
    } catch (e) { r.warnings.push('Import table unreadable: ' + e.message); }
    r.dotnet = !!(r.dirs && r.dirs[14] && r.dirs[14][0]);
    const eo = r.entry ? rva2off(r.entry) : -1;
    r.entryBytes = eo > 0 ? Array.from(u8.slice(eo, eo + 32)).map(b => b.toString(16).padStart(2, '0')).join(' ') : '';
    r.isDll = !!(r.chars & 0x2000);
    return r;
  };
  const SAMPLES = {
    calc: { sub: 2, imp: { 'KERNEL32.dll': ['GetModuleHandleA', 'ExitProcess', 'GetCommandLineA'], 'USER32.dll': ['CreateWindowExA', 'GetMessageA', 'DispatchMessageA', 'SetWindowTextA'] } },
    notepad: { sub: 2, imp: { 'KERNEL32.dll': ['CreateFileA', 'ReadFile', 'WriteFile', 'CloseHandle'], 'USER32.dll': ['CreateWindowExA', 'SendMessageA'], 'COMDLG32.dll': ['GetOpenFileNameA', 'GetSaveFileNameA'] } },
    sysbench: { sub: 3, imp: { 'KERNEL32.dll': ['QueryPerformanceCounter', 'QueryPerformanceFrequency', 'VirtualAlloc', 'GetSystemInfo'], 'msvcrt.dll': ['printf', 'malloc', 'free'] } },
    matrix: { sub: 2, imp: { 'KERNEL32.dll': ['Sleep', 'GetTickCount'], 'USER32.dll': ['GetDC', 'ReleaseDC'], 'GDI32.dll': ['TextOutA', 'SetTextColor', 'SetBkColor', 'BitBlt'] } },
    gundam: { sub: 3, imp: { 'KERNEL32.dll': ['GetTickCount', 'ExitProcess'], 'msvcrt.dll': ['printf', 'sqrt', 'sin', 'cos'] } }
  };
  // Builds a tiny but structurally valid PE32 image in memory, so the parser runs on real bytes.
  const buildSamplePE = (key) => {
    const S = SAMPLES[key] || SAMPLES.calc, buf = new ArrayBuffer(0xA00), dv = new DataView(buf), u8 = new Uint8Array(buf);
    const w16 = (o, v) => dv.setUint16(o, v, true), w32 = (o, v) => dv.setUint32(o, v, true), str = (o, s) => { for (let i = 0; i < s.length; i++) u8[o + i] = s.charCodeAt(i); };
    w16(0, 0x5A4D); w32(0x3C, 0x80); str(0x40, 'This program cannot be run in DOS mode.');
    w32(0x80, 0x4550); const c = 0x84;
    w16(c, 0x14c); w16(c + 2, 3); w32(c + 4, 1136073600 + key.length * 86400); w16(c + 16, 0xE0); w16(c + 18, 0x0102);
    const o = c + 20;
    w16(o, 0x10b); u8[o + 2] = 8; w32(o + 4, 0x200); w32(o + 16, 0x1000); w32(o + 20, 0x1000); w32(o + 24, 0x2000);
    w32(o + 28, 0x400000); w32(o + 32, 0x1000); w32(o + 36, 0x200); w16(o + 40, 5); w16(o + 42, 1); w16(o + 48, 5); w16(o + 50, 1);
    w32(o + 56, 0x4000); w32(o + 60, 0x400); w16(o + 68, S.sub); w32(o + 92, 16);
    const secs = [['.text', 0x1000, 0x400, 0x60000020], ['.rdata', 0x2000, 0x600, 0x40000040], ['.data', 0x3000, 0x800, 0xC0000040]];
    secs.forEach((x, i) => { const s = o + 0xE0 + i * 40; str(s, x[0]); w32(s + 8, 0x200); w32(s + 12, x[1]); w32(s + 16, 0x200); w32(s + 20, x[2]); w32(s + 36, x[3]); });
    // entry stub: push ebp; mov ebp,esp; push 0; call [IAT]; xor eax,eax; pop ebp; ret
    [0x55, 0x8B, 0xEC, 0x6A, 0x00, 0xFF, 0x15, 0x00, 0x00, 0x00, 0x00, 0x33, 0xC0, 0x5D, 0xC3].forEach((b, i) => { u8[0x400 + i] = b; });
    const dlls = Object.keys(S.imp), base = 0x600, rva = off => off - 0x600 + 0x2000;
    let p = base + (dlls.length + 1) * 20;
    dlls.forEach((dll, di) => {
      const fns = S.imp[dll], ilt = p; p += (fns.length + 1) * 4; const iat = p; p += (fns.length + 1) * 4;
      fns.forEach((fn, fi) => { w32(ilt + fi * 4, rva(p)); w32(iat + fi * 4, rva(p)); w16(p, fi); str(p + 2, fn); p += 2 + fn.length + 1 + ((fn.length + 1) % 2); });
      const nm = p; str(p, dll); p += dll.length + 1;
      const d = base + di * 20; w32(d, rva(ilt)); w32(d + 12, rva(nm)); w32(d + 16, rva(iat));
      if (di === 0) w32(0x400 + 7, 0x400000 + rva(iat));
    });
    w32(o + 96 + 8, 0x2000); w32(o + 96 + 12, (dlls.length + 1) * 20);
    return buf;
  };
  const exeLog = (t, c) => { const e = $('exe-console'); if (!e) return; const d = document.createElement('div'); if (c) d.style.color = c; d.textContent = t; e.appendChild(d); e.scrollTop = e.scrollHeight; };
  const exeRender = () => {
    const r = EXE.info, g = $('exe-grid'); if (!g || !r) return;
    const box = (title, body) => `<div class="border p-2 rounded bg-white shadow-sm space-y-0.5 font-mono text-[10px] overflow-hidden"><div class="font-bold text-teal-900 font-sans text-xs border-b pb-0.5">${title}</div>${body}</div>`;
    if (r.error || r.dosOnly) { g.innerHTML = box('Header', `<div class="text-red-700">${esc(r.error || 'MZ (DOS) executable without a PE header — 16-bit DOS program.')}</div><div>Size: ${fmtBytes(r.size)}</div>`); return; }
    const ts = r.timestamp ? new Date(r.timestamp * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC' : '—';
    g.innerHTML =
      box('DOS & COFF Header', `<div>File: <b>${esc(EXE.name)}</b> (${fmtBytes(r.size)})</div><div>Magic: <span class="text-blue-700 font-bold">0x5A4D (MZ)</span> → PE @ ${hex(r.lfanew)}</div><div>Machine: ${esc(MACH[r.machine] || hex(r.machine, 4))}</div><div>Format: ${r.pe64 ? 'PE32+ (64-bit)' : r.magic === 0x10b ? 'PE32 (32-bit)' : hex(r.magic || 0, 4)}${r.isDll ? ' · DLL' : ''}${r.dotnet ? ' · managed (CLR) assembly' : ''}</div><div>Subsystem: ${esc(SUBSYS[r.subsystem] || r.subsystem)} · min OS ${esc(r.osVer || '?')}</div><div>ImageBase: <span class="text-emerald-700 font-bold">${hex(r.imageBase)}</span></div><div>Entry RVA: <span class="text-purple-700 font-bold">${hex(r.entry)}</span></div><div>Linked: ${ts}</div>`) +
      box(`Sections (${r.sections.length})`, r.sections.map(s => `<div>${esc(s.name.padEnd(8))} VA ${hex(s.va)} ${fmtBytes(s.vsize)} <span class="text-slate-500">${s.flags}</span></div>`).join('') + `<div class="font-bold">SizeOfImage: ${fmtBytes(r.sizeOfImage || 0)}</div>`) +
      box(`Imports (${r.imports.length} DLLs)`, r.imports.length ? r.imports.slice(0, 12).map(i => `<div class="text-blue-900 font-bold">• ${esc(i.dll)} (${i.fns.length})</div><div class="pl-2 text-slate-600">${esc(i.fns.slice(0, 6).join(', '))}${i.fns.length > 6 ? '…' : ''}</div>`).join('') : '<div class="text-slate-500">No import table.</div>');
  };
  const exeLoad = (ab, name) => {
    EXE.buf = ab; EXE.name = name; EXE.info = parsePE(ab); exeRender();
    const r = EXE.info;
    exeLog('Loaded ' + name + ' (' + fmtBytes(ab.byteLength) + ') — ' + (r.error ? 'not a PE file' : r.dosOnly ? 'DOS MZ only' : (r.pe64 ? 'PE32+' : 'PE32') + ', ' + r.sections.length + ' sections, ' + r.imports.length + ' import DLLs'), r.error ? '#f87171' : '#67e8f9');
  };
  window.initExeLoader = function () {
    const sel = $('exe-select'); if (!sel) return;
    if (!$('exe-file')) sel.insertAdjacentHTML('afterend', '<label class="xo px-2 py-1 font-bold rounded cursor-pointer">📂 Open file…<input type="file" id="exe-file" class="hidden" accept=".exe,.dll,.sys,.ocx,.efi,.scr,.cpl,.com" /></label>');
    $('exe-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { exeLoad(await f.slice(0, Math.min(f.size, 64 * 1048576)).arrayBuffer(), f.name); say('Parsed ' + f.name); } catch (er) { exeLog('Could not read file: ' + er.message, '#f87171'); } };
    const grid = $('pe-magic') && $('pe-magic').closest('.grid');
    if (grid) grid.id = 'exe-grid';
    const c = $('exe-console'); if (c) c.textContent = '';
    exeLog('PE Inspector ready. Open any .exe/.dll to read its real headers, or pick a built-in sample (synthesized in memory).');
    exeLog('Note: native code is never executed in the browser — "Run" shows how the loader would map the image.', '#94a3b8');
    Array.from(document.querySelectorAll('#wc button')).forEach(b => { if (b.textContent.trim() === 'Hex Dump') b.onclick = exeHexDump; });
    exeLoadSample(sel.value || 'calc');
  };
  window.exeLoadSample = function (v) { exeLoad(buildSamplePE(v), (v || 'calc') + '.exe [sample]'); };
  window.exeHexDump = function () {
    if (!EXE.buf) return;
    const u8 = new Uint8Array(EXE.buf, 0, Math.min(256, EXE.buf.byteLength));
    for (let i = 0; i < u8.length; i += 16) {
      const row = Array.from(u8.slice(i, i + 16));
      exeLog(i.toString(16).padStart(8, '0') + '  ' + row.map(b => b.toString(16).padStart(2, '0')).join(' ').padEnd(48) + ' ' + row.map(b => b >= 32 && b < 127 ? String.fromCharCode(b) : '.').join(''), '#cbd5e1');
    }
  };
  window.exeRun = function () {
    const r = EXE.info; if (!r) return;
    if (r.error || r.dosOnly) { exeLog('Cannot map: ' + (r.error || '16-bit DOS image'), '#f87171'); return; }
    exeLog('▶ Mapping ' + EXE.name + ' at ImageBase ' + hex(r.imageBase) + ' (simulation — no code runs)', '#4ade80');
    r.sections.forEach(s => exeLog('  map ' + s.name.padEnd(8) + ' → ' + hex(r.imageBase + s.va) + '  ' + fmtBytes(s.vsize) + ' [' + s.flags + ']'));
    r.imports.forEach(i => exeLog('  resolve ' + i.dll + ': ' + i.fns.length + ' symbol(s)'));
    if (r.entryBytes) exeLog('  entry ' + hex(r.imageBase + r.entry) + ': ' + r.entryBytes, '#c4b5fd');
    exeLog(r.dotnet ? 'Managed (CLR bytecode) image — would need a managed runtime; stopping.' : 'Image mapped. Execution stops here: this browser can only inspect native x86/x64 code, not run it.', '#facc15');
    xp(5, 'Inspected a PE image');
  };

  /* -------------------------------------------------------------------
     INSTALLER: ISO 9660 reader + .html app bundle builder
  ------------------------------------------------------------------- */
  const INST = { iso: null, isoName: '', files: [], pkg: null, pkgName: '', vol: null };
  const instLog = (t, c) => { const e = $('inst-console'); if (!e) return; const d = document.createElement('div'); if (c) d.style.color = c; d.textContent = t; e.appendChild(d); e.scrollTop = e.scrollHeight; };
  window.instSwitchTab = function (t) {
    ['app', 'iso'].forEach(k => {
      const p = $('inst-panel-' + k), b = $('inst-tab-' + k);
      if (p) p.classList.toggle('hidden', k !== t);
      if (b) { b.style.borderBottom = k === t ? '2px solid #7e22ce' : '2px solid transparent'; b.style.background = k === t ? '#faf5ff' : ''; }
    });
  };
  const PRESET_ISO = {
    septerra: { vol: 'NEXUS_DEMO_DISC1', files: [['AUTORUN.INF', '[autorun]\r\nopen=SETUP.HTM\r\nlabel=Nexus Demo Disc\r\n'], ['README.TXT', 'Nexus demo disc image, generated in your browser.\r\n'], ['SETUP.HTM', '<h1>Nexus Setup</h1>']] },
    office: { vol: 'NEXUS_OFFICE_SUITE', files: [['AUTORUN.INF', '[autorun]\r\nopen=SETUP.HTM\r\n'], ['SETUP.HTM', '<h1>Nexus Office Setup</h1>'], ['EULA.TXT', 'Sample license text.\r\n']] },
    tools: { vol: 'NEXUS_SP4_DEVTOOLS', files: [['README.TXT', 'Nexus SP4 developer tools sample image.\r\n'], ['TOOLS.LST', 'shell\r\nstudio\r\nsqlstudio\r\n']] }
  };
  // Builds a minimal ISO 9660 image (PVD at sector 16, root dir, files) as a Blob.
  const buildISO = (p) => {
    const SEC = 2048, nFiles = p.files.length, rootLba = 18, firstFile = 19;
    const total = firstFile + nFiles + 1, u8 = new Uint8Array(total * SEC), dv = new DataView(u8.buffer);
    const str = (o, s, len) => { for (let i = 0; i < len; i++) u8[o + i] = i < s.length ? s.charCodeAt(i) : 32; };
    const both32 = (o, v) => { dv.setUint32(o, v, true); dv.setUint32(o + 4, v, false); };
    const both16 = (o, v) => { dv.setUint16(o, v, true); dv.setUint16(o + 2, v, false); };
    const rec = (o, lba, size, flags, name) => {
      const nl = name.length, len = 33 + nl + (nl % 2 ? 0 : 1);
      u8[o] = len; both32(o + 2, lba); both32(o + 10, size);
      const d = new Date(); u8[o + 18] = d.getFullYear() - 1900; u8[o + 19] = d.getMonth() + 1; u8[o + 20] = d.getDate();
      u8[o + 25] = flags; both16(o + 28, 1); u8[o + 32] = nl;
      for (let i = 0; i < nl; i++) u8[o + 33 + i] = name.charCodeAt(i);
      return len;
    };
    const pvd = 16 * SEC; u8[pvd] = 1; str(pvd + 1, 'CD001', 5); u8[pvd + 6] = 1;
    str(pvd + 8, 'NEXUS', 32); str(pvd + 40, p.vol, 32); both32(pvd + 80, total); both16(pvd + 120, 1); both16(pvd + 124, 1); both16(pvd + 128, SEC);
    rec(pvd + 156, rootLba, SEC, 2, '\0'); str(pvd + 318, 'NEXUS LOGISTICS', 128); str(pvd + 574, 'NEXUS INSTALLER (BROWSER)', 128);
    str(pvd + 813, new Date().toISOString().replace(/\D/g, '').slice(0, 16), 16);
    const term = 17 * SEC; u8[term] = 255; str(term + 1, 'CD001', 5); u8[term + 6] = 1;
    let o = rootLba * SEC; o += rec(o, rootLba, SEC, 2, '\0'); o += rec(o, rootLba, SEC, 2, '\x01');
    p.files.forEach(([n, body], i) => {
      o += rec(o, firstFile + i, body.length, 0, n + ';1');
      for (let k = 0; k < body.length && k < SEC; k++) u8[(firstFile + i) * SEC + k] = body.charCodeAt(k) & 255;
    });
    return new Blob([u8], { type: 'application/x-iso9660-image' });
  };
  const readIso = async (blob, name) => {
    const SEC = 2048, txt = (u, a, b) => String.fromCharCode.apply(null, u.subarray(a, b)).replace(/[\0 ]+$/, '');
    INST.iso = blob; INST.isoName = name; INST.files = [];
    if (blob.size < 17 * SEC) throw new Error('File too small for ISO 9660 (' + fmtBytes(blob.size) + ').');
    const info = { joliet: false, boot: false, udf: false };
    let pvd = null;
    for (let s = 16; s < 32 && (s + 1) * SEC <= blob.size; s++) {
      const u = new Uint8Array(await blob.slice(s * SEC, (s + 1) * SEC).arrayBuffer());
      const id = txt(u, 1, 6);
      if (id === 'CD001') {
        if (u[0] === 1 && !pvd) pvd = u;
        else if (u[0] === 0 && txt(u, 7, 30).indexOf('EL TORITO') === 0) info.boot = true;
        else if (u[0] === 2 && u[88] === 0x25 && u[89] === 0x2F) info.joliet = true;
        else if (u[0] === 255) break;
      } else if (/^(BEA01|NSR02|NSR03)$/.test(id)) info.udf = true;
      else if (s > 16 && !info.udf) break;
    }
    if (!pvd) throw new Error(info.udf ? 'UDF-only disc (no ISO 9660 descriptor) — volume label not readable here.' : 'No ISO 9660 volume descriptor at sector 16 — not an ISO 9660 image.');
    const dv = new DataView(pvd.buffer);
    info.vol = txt(pvd, 40, 72) || '(blank)'; info.sys = txt(pvd, 8, 40); info.pub = txt(pvd, 318, 446); info.app = txt(pvd, 574, 702);
    info.blocks = dv.getUint32(80, true); info.bs = dv.getUint16(128, true) || SEC; info.created = txt(pvd, 813, 829);
    const rootLba = dv.getUint32(156 + 2, true), rootLen = Math.min(dv.getUint32(156 + 10, true), 64 * 1024);
    try {
      const u = new Uint8Array(await blob.slice(rootLba * info.bs, rootLba * info.bs + rootLen).arrayBuffer());
      const d2 = new DataView(u.buffer);
      for (let o = 0; o < u.length && INST.files.length < 300;) {
        const len = u[o]; if (!len) { o = (Math.floor(o / SEC) + 1) * SEC; continue; }
        const nl = u[o + 32], raw = txt(u, o + 33, o + 33 + nl);
        if (!(nl === 1 && (u[o + 33] === 0 || u[o + 33] === 1))) INST.files.push({ name: raw.replace(/;1$/, ''), lba: d2.getUint32(o + 2, true), size: d2.getUint32(o + 10, true), dir: !!(u[o + 25] & 2) });
        o += len;
      }
    } catch (_) {}
    INST.vol = info;
    return info;
  };
  const instRender = () => {
    const i = INST.vol; if (!i) return;
    const v = $('iso-vol-id'); if (v) v.textContent = i.vol;
    const box = v && v.parentElement && v.parentElement.parentElement;
    if (box) box.innerHTML = `<div class="font-bold font-sans text-purple-900 border-b pb-0.5">ISO 9660 Volume Descriptor</div>
      <div>Image: <b>${esc(INST.isoName)}</b> (${fmtBytes(INST.iso.size)})</div>
      <div>Volume ID: <span id="iso-vol-id" class="text-blue-700 font-bold">${esc(i.vol)}</span></div>
      <div>Sectors: <span id="iso-sectors">${i.blocks.toLocaleString()} × ${i.bs} B = ${fmtBytes(i.blocks * i.bs)}</span></div>
      <div>File system: ISO 9660${i.joliet ? ' + Joliet' : ''}${i.udf ? ' + UDF bridge' : ''}${i.boot ? ' · bootable (El Torito)' : ''}</div>
      <div>Publisher: ${esc(i.pub || '—')}</div><div>Created: ${esc(i.created ? i.created.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d).*/, '$1-$2-$3 $4:$5') : '—')}</div>`;
    const fl = $('iso-file-list');
    if (fl) {
      fl.innerHTML = INST.files.length ? INST.files.map((f, n) => `<div class="cursor-pointer hover:text-purple-800 hover:underline" data-iso="${n}" title="${f.dir ? 'Folder' : 'Click to extract this file'}">${f.dir ? '📁' : '📄'} D:\\${esc(f.name)} <span class="text-slate-400">${f.dir ? '' : fmtBytes(f.size)}</span></div>`).join('') : '<i>Root directory empty or unreadable.</i>';
      fl.querySelectorAll('[data-iso]').forEach(el => { el.onclick = () => instExtract(+el.dataset.iso); });
    }
  };
  const instExtract = (n) => {
    const f = INST.files[n], bs = (INST.vol && INST.vol.bs) || 2048; if (!f || f.dir) return;
    download(f.name, INST.iso.slice(f.lba * bs, f.lba * bs + f.size));
    instLog('Extracted D:\\' + f.name + ' (' + fmtBytes(f.size) + ')', '#86efac');
  };
  window.instMountISO = async function (v) {
    try {
      let blob, name;
      if (v instanceof Blob) { blob = v; name = v.name || 'image.iso'; }
      else { const p = PRESET_ISO[v] || PRESET_ISO.septerra; blob = buildISO(p); name = p.vol + '.ISO [sample, built in memory]'; }
      instLog('Reading ' + name + '…');
      const i = await readIso(blob, name); instRender();
      instLog('Mounted "' + i.vol + '" — ' + INST.files.length + ' root entries. Click a file to extract it.', '#86efac');
      say('Mounted ' + i.vol);
    } catch (e) { instLog('⚠ ' + e.message, '#fca5a5'); beep([220], 0.15, 'square', 0.04); }
  };
  window.instInstallISO = function () {
    if (!INST.vol) { instLog('Mount an ISO first.', '#fca5a5'); return; }
    const entry = { vol: INST.vol.vol, image: INST.isoName, bytes: INST.iso.size, files: INST.files.filter(f => !f.dir).map(f => f.name), installed: new Date().toISOString() };
    let list = []; try { list = JSON.parse(localStorage.getItem('nx_installed') || '[]'); } catch (_) {}
    list = list.filter(x => x.vol !== entry.vol).concat([entry]);
    try { localStorage.setItem('nx_installed', JSON.stringify(list)); } catch (_) {}
    try { VFS.touch('C:', 'PROGRAM FILES/' + entry.vol + '/MANIFEST.TXT', entry.files.join('\r\n')); } catch (_) {}
    instLog('Registered ' + entry.vol + ' in Nexus Programs (' + entry.files.length + ' files catalogued; ' + list.length + ' program(s) total).', '#86efac');
    instLog('Disc contents stay on your disk — click any file in the list to extract it.', '#c4b5fd');
    xp(10, 'Installed from ISO');
  };
  const sha256 = async blob => { try { const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()); return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join(''); } catch (_) { return 'unavailable (needs https)'; } };
  window.instBuildApp = async function () {
    const g = id => ($(id) ? $(id).value : '').trim(), ck = id => !!($(id) && $(id).checked);
    const name = (g('inst-app-name') || 'NexusApp').replace(/[^\w.-]+/g, '_'), pub = g('inst-app-pub') || 'Unknown', ver = g('inst-app-ver') || '1.0', exe = g('inst-app-exe') || 'MAIN.EXE';
    const manifest = { name, publisher: pub, version: ver, entry: exe, desktopIcon: ck('inst-opt-desk'), startMenu: ck('inst-opt-start'), fileTypes: ck('inst-opt-assoc') ? ['.dat', '.cfg'] : [], built: new Date().toISOString() };
    const mj = JSON.stringify(manifest, null, 2).replace(/</g, '\\u003c');
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} ${esc(ver)}</title>
<style>body{margin:0;font:13px Tahoma,Verdana,sans-serif;background:#3a6ea5;display:flex;min-height:100vh;align-items:center;justify-content:center}
.w{width:min(520px,94vw);background:#ece9d8;border:2px solid #0a246a;border-radius:8px 8px 0 0;box-shadow:0 10px 30px #0006}.t{background:linear-gradient(#0058ee,#3a93ff);color:#fff;font-weight:bold;padding:6px 10px;border-radius:6px 6px 0 0}
.b{padding:12px}textarea{width:100%;height:180px;box-sizing:border-box;font:12px monospace}button{padding:4px 12px;margin-right:6px}small{color:#555}</style></head>
<body><div class="w"><div class="t">${esc(name)} — v${esc(ver)}</div><div class="b"><p><b>${esc(name)}</b> by ${esc(pub)}<br><small>Entry: ${esc(exe)} · Built with Nexus Installer</small></p>
<textarea id="n" placeholder="Your notes for ${esc(name)} are saved in this browser."></textarea><p><button id="s">Save</button><button id="x">Export .txt</button><button id="i">About</button> <small id="st"></small></p></div></div>
<script>var M=${mj};var K='app_'+M.name;var n=document.getElementById('n'),st=document.getElementById('st');try{n.value=localStorage.getItem(K)||''}catch(e){}
document.getElementById('s').onclick=function(){try{localStorage.setItem(K,n.value);st.textContent='Saved '+new Date().toLocaleTimeString()}catch(e){st.textContent='Storage unavailable'}};
document.getElementById('x').onclick=function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([n.value],{type:'text/plain'}));a.download=M.name+'.txt';a.click()};
document.getElementById('i').onclick=function(){alert(JSON.stringify(M,null,2))};<\/script></body></html>`;
    INST.pkg = new Blob([html], { type: 'text/html' }); INST.pkgName = name + '_' + ver + '.html';
    download(INST.pkgName, INST.pkg);
    instLog('Built ' + INST.pkgName + ' (' + fmtBytes(INST.pkg.size) + ') — a standalone app you can open offline in any browser.', '#86efac');
    instLog('SHA-256: ' + await sha256(INST.pkg), '#c4b5fd');
    say('Package built'); xp(10, 'Built an app bundle');
  };
  window.initInstaller = function () {
    instSwitchTab('app');
    const c = $('inst-console'); if (c) c.textContent = '';
    instLog('Nexus Installer ready. "Make an App" builds a standalone .html app; "Convert .ISO" reads real ISO 9660 images.');
    const sel = $('inst-iso-select');
    if (sel && !$('inst-iso-file')) {
      Array.from(sel.options).forEach(o => { o.textContent = (PRESET_ISO[o.value] || {}).vol + ' (sample image)'; });
      sel.insertAdjacentHTML('afterend', '<label class="xo p-1 text-xs font-bold cursor-pointer ml-1">📂 Open .iso…<input type="file" id="inst-iso-file" class="hidden" accept=".iso,.img,.bin" /></label>');
      $('inst-iso-file').onchange = e => { const f = e.target.files[0]; if (f) instMountISO(f); };
    }
    Array.from(document.querySelectorAll('#wc button')).forEach(b => {
      const t = b.textContent.trim();
      if (t === 'Verify Integrity') b.onclick = async () => { if (!INST.pkg) return instLog('Build a package first.', '#fca5a5'); instLog('Verify ' + INST.pkgName + ': SHA-256 ' + await sha256(INST.pkg), '#86efac'); };
      if (t.indexOf('Export Self-Extracting') === 0) { b.textContent = 'Export File Listing'; b.onclick = () => { if (!INST.vol) return instLog('Mount an ISO first.', '#fca5a5'); download(INST.vol.vol + '_listing.txt', INST.files.map(f => (f.dir ? '<DIR> ' : String(f.size).padStart(10) + ' ') + f.name).join('\r\n')); }; }
    });
    instMountISO(sel ? sel.value : 'septerra');
  };

  /* -------------------------------------------------------------------
     NEXUS BOX (canvas VM boot animation + tiny terminal)
  ------------------------------------------------------------------- */
  const VB = { state: 'off', t0: 0, lines: [], input: '', raf: 0, last: 0, frames: 0, fpsT: 0, os: 'xp', ram: 1024, paused: false };
  const BOOT = {
    xp: { name: 'Nexus XP', post: ['Loading Nexus XP kernel…', 'Starting Nexus XP…'], login: 'C:\\>', color: '#3b82f6' },
    debian: { name: 'Nexus Linux 12', post: ['GRUB loading.', 'Linux 6.1.0-nexus (x86_64)', '[ OK ] Mounted /', '[ OK ] Started Journal Service', '[ OK ] Reached target Multi-User System'], login: 'guest@nexusbox:~$', color: '#d946ef' },
    android: { name: 'Nexus Mobile 14', post: ['init: starting zygote', 'SurfaceFlinger: boot animation', 'ActivityManager: system ready'], login: 'nexusbox:/ $', color: '#22c55e' }
  };
  const vbStatus = (t, c) => { const s = $('vbox-status'); if (s) { s.textContent = 'VM: ' + t; s.style.background = c; } };
  const vbCmd = (c) => {
    const o = BOOT[VB.os], a = c.trim().toLowerCase();
    if (!a) return [];
    if (a === 'help') return ['help, uname, mem, date, cls, echo <t>, reboot'];
    if (a === 'uname' || a === 'ver') return [o.name + ' (Nexus Box virtual machine, canvas framebuffer)'];
    if (a === 'mem' || a === 'free') return ['Guest RAM: ' + VB.ram + ' MB (configured)', 'Host cores: ' + (navigator.hardwareConcurrency || '?') + ', device memory: ' + (navigator.deviceMemory ? navigator.deviceMemory + ' GB' : 'not reported')];
    if (a === 'date') return [new Date().toString().slice(0, 33)];
    if (a === 'cls' || a === 'clear') { VB.lines = []; return []; }
    if (a.indexOf('echo ') === 0) return [c.trim().slice(5)];
    if (a === 'reboot') { setTimeout(() => vboxAction('reset'), 50); return ['Rebooting…']; }
    return [a.split(' ')[0] + ': command not found'];
  };
  const vbDraw = (now) => {
    const cv = $('vbox-canvas'); if (!cv) { VB.raf = 0; return; }
    VB.raf = requestAnimationFrame(vbDraw);
    const cap = (window.POWER_ECO && POWER_ECO.isEco) ? 30 : 60;
    if (now - VB.last < 1000 / cap - 1) return;
    VB.last = now; VB.frames++;
    if (now - VB.fpsT > 1000) { const f = $('vbox-fps'); if (f) f.textContent = VB.frames + ' FPS' + (cap === 30 ? ' (eco)' : ''); VB.frames = 0; VB.fpsT = now; }
    if (VB.paused) return;
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, t = now - VB.t0, o = BOOT[VB.os];
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.font = '11px monospace'; x.textBaseline = 'top';
    if (VB.state === 'off') { x.fillStyle = '#64748b'; x.fillText('Powered off. Press ▶ Start.', 12, H / 2 - 6); return; }
    if (t < 2200) { // POST
      x.fillStyle = '#cbd5e1';
      x.fillText('Nexus Box BIOS v1.0  —  Virtual CPU x' + (navigator.hardwareConcurrency || 1), 8, 8);
      x.fillText('Memory test: ' + Math.min(VB.ram * 1024, Math.floor(t / 1600 * VB.ram * 1024)) + ' KB OK', 8, 24);
      if (t > 1000) x.fillText('Detecting drives… NEXUS-HDD0 (virtual)', 8, 40);
      if (t > 1600) x.fillText('Booting ' + o.name + '…', 8, 56);
      return;
    }
    if (t < 5200) { // splash
      const p = (t - 2200) / 3000;
      x.fillStyle = '#fff'; x.font = 'bold 20px Tahoma, sans-serif'; x.fillText(o.name, W / 2 - x.measureText(o.name).width / 2, H / 2 - 40);
      x.strokeStyle = '#64748b'; x.strokeRect(W / 2 - 80, H / 2, 160, 12);
      x.fillStyle = o.color; for (let i = 0; i < 3; i++) x.fillRect(W / 2 - 78 + (((p * 400) + i * 14) % 156), H / 2 + 2, 10, 8);
      x.font = '10px monospace'; x.fillStyle = '#94a3b8'; x.fillText(o.post[Math.min(o.post.length - 1, Math.floor(p * o.post.length))], 10, H - 18);
      return;
    }
    if (VB.state === 'boot') { VB.state = 'on'; VB.lines = [o.name + ' ready. Click here and type "help".', '']; vbStatus('RUNNING', '#059669'); }
    x.fillStyle = '#e2e8f0';
    const view = VB.lines.slice(-(Math.floor(H / 14) - 1));
    view.forEach((l, i) => x.fillText(l, 8, 6 + i * 14));
    x.fillStyle = o.color; x.fillText(o.login + ' ' + VB.input + (Math.floor(now / 500) % 2 ? '_' : ''), 8, 6 + view.length * 14);
  };
  window.initVBoxCanvas = function () {
    const cv = $('vbox-canvas'); if (!cv) return;
    cv.tabIndex = 0; cv.setAttribute('aria-label', 'Nexus Box virtual screen. Click and type commands.');
    cv.onkeydown = e => {
      if (VB.state !== 'on' || VB.paused) return;
      if (e.key === 'Enter') { VB.lines.push(BOOT[VB.os].login + ' ' + VB.input); vbCmd(VB.input).forEach(l => VB.lines.push(l)); VB.input = ''; }
      else if (e.key === 'Backspace') VB.input = VB.input.slice(0, -1);
      else if (e.key.length === 1 && VB.input.length < 50) VB.input += e.key;
      else return;
      e.preventDefault();
    };
    cv.onclick = () => cv.focus();
    VB.state = 'off'; VB.paused = false; vbStatus('POWERED OFF', '#475569');
    // replace branded labels in this window
    const hdr = $('vbox-status') && $('vbox-status').previousElementSibling; if (hdr) hdr.innerHTML = '<b>Nexus Box — Virtual Machine Console</b>';
    const os = $('vbox-os'); if (os) Array.from(os.options).forEach(op => { op.textContent = BOOT[op.value] ? BOOT[op.value].name + ' (guest)' : op.textContent; });
    if (!VB.raf) VB.raf = requestAnimationFrame(vbDraw);
    const prev = cl; cl = () => { if (VB.raf) cancelAnimationFrame(VB.raf); VB.raf = 0; if (prev) try { prev(); } catch (_) {} };
  };
  window.vboxAction = function (a) {
    if (!VB.raf && $('vbox-canvas')) initVBoxCanvas();
    if (a === 'start') {
      if (VB.state === 'on' || VB.state === 'boot') { if (VB.paused) { VB.paused = false; vbStatus('RUNNING', '#059669'); } return; }
      VB.os = ($('vbox-os') || {}).value || 'xp'; VB.ram = parseInt(($('vbox-ram') || {}).value || '1024', 10);
      VB.state = 'boot'; VB.paused = false; VB.t0 = performance.now(); VB.input = ''; vbStatus('BOOTING', '#d97706');
      beep([392, 523], 0.1, 'square', 0.03); say('Starting ' + BOOT[VB.os].name);
    } else if (a === 'pause') {
      if (VB.state === 'off') return;
      VB.paused = !VB.paused;
      if (VB.paused) {
        vbStatus('PAUSED', '#6366f1');
        const cv = $('vbox-canvas'); if (cv) { const x = cv.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.font = 'bold 16px Tahoma, sans-serif'; x.fillText('⏸ PAUSED', cv.width / 2 - 40, cv.height / 2 - 8); }
      } else vbStatus(VB.state === 'on' ? 'RUNNING' : 'BOOTING', '#059669');
      say(VB.paused ? 'Paused' : 'Resumed');
    } else if (a === 'reset') {
      VB.state = 'off'; VB.paused = false; VB.lines = []; vbStatus('POWERED OFF', '#475569');
      say('Machine reset'); setTimeout(() => vboxAction('start'), 400);
    }
  };

  /* -------------------------------------------------------------------
     CONTROL PANEL: modern rounded theme
  ------------------------------------------------------------------- */
  const modernCss = () => {
    if ($('nx-modern-css')) return;
    const s = document.createElement('style'); s.id = 'nx-modern-css';
    s.textContent = 'body.nx-modern #xw,body.nx-modern .xw{border-radius:12px!important;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35)!important}' +
      'body.nx-modern .xo,body.nx-modern .xi,body.nx-modern button,body.nx-modern input,body.nx-modern select,body.nx-modern textarea{border-radius:6px!important}' +
      'body.nx-modern #xm{border-radius:12px!important;overflow:hidden;backdrop-filter:blur(14px)}' +
      'body.nx-modern .rounded{border-radius:8px!important}';
    document.head.appendChild(s);
  };
  window.toggleWin11 = function (force) {
    modernCss();
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('nx-modern');
    document.body.classList.toggle('nx-modern', on);
    document.body.classList.toggle('win11-mode', on);
    try { localStorage.setItem('nx_modern', on ? '1' : '0'); } catch (_) {}
    if (typeof force !== 'boolean') { say(on ? 'Modern rounded theme on' : 'Classic theme restored'); beep(on ? [523, 784] : [784, 523], 0.08, 'sine', 0.04); }
  };
  try { if (localStorage.getItem('nx_modern') === '1') { if (document.body) toggleWin11(true); else window.addEventListener('DOMContentLoaded', () => toggleWin11(true)); } } catch (_) {}

  /* -------------------------------------------------------------------
     CRYPTO_GUARD — real client-side page audit
  ------------------------------------------------------------------- */
  window.CRYPTO_GUARD = {
    pwrData: [0], last: null, raf: 0, frames: [],
    init() {
      try { this.scanNow(true); } catch (e) { console.warn(e); }
      const cv = $('cg-canvas'); if (!cv) return;
      const p = $('cg-pwr'); if (p) p.textContent = 'No sensor';
      ['cg-volt', 'cg-curr'].forEach(id => { const e = $(id); if (e) e.textContent = 'n/a'; });
      const r = $('cg-scope-rate'); if (r) r.textContent = 'Main-thread frame time (ms) — real';
      const self = this; let prevT = 0, lastDraw = 0;
      const loop = now => {
        if (!$('cg-canvas')) { self.raf = 0; return; }
        self.raf = requestAnimationFrame(loop);
        if (prevT) { self.frames.push(now - prevT); if (self.frames.length > 300) self.frames.shift(); }
        prevT = now;
        const cap = (window.POWER_ECO && POWER_ECO.isEco) ? 33 : 16;
        if (now - lastDraw < cap) return; lastDraw = now;
        const x = cv.getContext('2d'), W = cv.width, H = cv.height;
        x.fillStyle = '#020617'; x.fillRect(0, 0, W, H);
        x.strokeStyle = '#1e293b'; [16.7, 33.3, 50].forEach(v => { const y = H - v / 60 * H; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); });
        x.strokeStyle = '#facc15'; x.beginPath();
        self.frames.forEach((v, i) => { const X = i / 300 * W, Y = H - Math.min(v, 60) / 60 * H; i ? x.lineTo(X, Y) : x.moveTo(X, Y); });
        x.stroke();
        const avg = self.frames.reduce((a, b) => a + b, 0) / (self.frames.length || 1);
        x.fillStyle = '#94a3b8'; x.font = '10px monospace'; x.fillText('avg ' + avg.toFixed(1) + ' ms (' + (1000 / avg).toFixed(0) + ' fps)  — spikes = heavy scripts', 6, 12);
      };
      if (!this.raf) this.raf = requestAnimationFrame(loop);
      const prev = cl; cl = () => { if (self.raf) cancelAnimationFrame(self.raf); self.raf = 0; if (prev) try { prev(); } catch (_) {} };
    },
    scanNow(quiet) {
      const host = location.hostname, hosts = new Set(), scripts = new Set(), insecure = [];
      const base = h => h.split('.').slice(-2).join('.');
      const same = h => !h || base(h) === base(host);
      Array.from(document.scripts).forEach(s => { if (!s.src) return; try { const u = new URL(s.src, location.href); if (!same(u.hostname)) scripts.add(u.hostname); if (u.protocol === 'http:') insecure.push(u.href); } catch (_) {} });
      try { performance.getEntriesByType('resource').forEach(e => { try { const u = new URL(e.name); if (!same(u.hostname)) hosts.add(u.hostname); if (u.protocol === 'http:' && location.protocol === 'https:') insecure.push(u.href); } catch (_) {} }); } catch (_) {}
      const cookies = document.cookie ? document.cookie.split(';').filter(Boolean).length : 0;
      let ls = [], ss = 0; try { ls = Object.keys(localStorage); ss = sessionStorage.length; } catch (_) {}
      const minerRx = /coinhive|coin-hive|cryptoloot|webmine|jsecoin|minero|crypto-?night|coinimp|monerominer/i;
      const miners = Array.from(scripts).concat(Array.from(hosts)).filter(h => minerRx.test(h));
      ['CoinHive', 'CryptoLoot', 'CoinImp', 'Client'].forEach(g => { try { if (g !== 'Client' && window[g]) miners.push('global ' + g); else if (g === 'Client' && window.Client && window.Client.Anonymous) miners.push('global Client.Anonymous'); } catch (_) {} });
      const https = location.protocol === 'https:';
      const flags = (https ? 0 : 1) + insecure.length + miners.length;
      this.last = { time: new Date().toISOString(), page: location.href, https, secureContext: !!window.isSecureContext, cookiesVisible: cookies, localStorageKeys: ls, sessionStorageKeys: ss, thirdPartyScriptHosts: Array.from(scripts).sort(), thirdPartyNetworkHosts: Array.from(hosts).sort(), insecureResources: insecure, minerIndicators: miners, flags };
      const sec = $('sb-sec-status'); if (sec) { sec.textContent = flags ? 'WARN (' + flags + ')' : 'SECURE'; sec.style.background = flags ? '#b45309' : '#059669'; }
      const st = $('sb-stratum-status'); if (st) st.textContent = miners.length ? miners.length + ' Miner flag(s)' : '0 Threats · ' + scripts.size + ' 3P script host(s)';
      const log = $('cg-stratum-log');
      if (log) {
        const L = (t, c) => `<div class="${c}">${esc(t)}</div>`;
        log.innerHTML = L('[AUDIT] ' + new Date().toLocaleTimeString(), 'text-slate-400') +
          L((https ? '[PASS] HTTPS' : '[WARN] Page not served over HTTPS') + (window.isSecureContext ? ' · secure context' : ''), https ? 'text-emerald-400' : 'text-amber-400') +
          L('[INFO] Cookies readable by scripts: ' + cookies + ' (HttpOnly cookies are hidden from pages)', 'text-slate-300') +
          L('[INFO] localStorage keys: ' + ls.length + (ss ? ' · sessionStorage: ' + ss : ''), 'text-slate-300') +
          L('[INFO] Third-party script hosts (' + scripts.size + '): ' + (Array.from(scripts).join(', ') || 'none'), 'text-cyan-300') +
          L('[INFO] Other third-party hosts contacted: ' + hosts.size, 'text-cyan-300') +
          (insecure.length ? L('[WARN] Insecure (http) resources: ' + insecure.length, 'text-amber-400') : L('[PASS] No mixed content', 'text-emerald-400')) +
          (miners.length ? L('[ALERT] Miner indicators: ' + miners.join(', '), 'text-rose-400') : L('[PASS] No known browser-miner scripts or globals', 'text-emerald-400'));
      }
      if (!quiet) { say(flags ? 'Audit finished with ' + flags + ' warnings' : 'Audit finished. No issues found.'); xp(5, 'Ran security audit'); }
      return this.last;
    },
    simulateThreat() {
      const log = $('cg-stratum-log');
      if (log) log.insertAdjacentHTML('afterbegin', '<div class="text-rose-400 font-bold">[SIMULATION] Test alert: pretend mining.subscribe to pool:3333 — no network traffic was sent.</div>');
      const sec = $('sb-sec-status'); if (sec) { sec.textContent = 'ALERT (TEST)'; sec.style.background = '#be123c'; }
      const st = $('sb-stratum-status'); if (st) st.textContent = '1 Simulated';
      beep([880, 440, 880], 0.12, 'square', 0.05); say('Simulated miner alert. This is a test.');
      setTimeout(() => { try { this.scanNow(true); } catch (_) {} }, 8000);
    },
    exportAuditReport() {
      const r = this.last || this.scanNow(true);
      const txt = 'NEXUS SECURITY AUDIT\n' + '='.repeat(40) + '\n' + Object.entries(r).map(([k, v]) => k + ': ' + (Array.isArray(v) ? (v.length ? '\n  - ' + v.join('\n  - ') : 'none') : v)).join('\n') + '\n\nNote: browser pages cannot see HttpOnly cookies, other tabs, or raw network packets; this audit covers what this page can observe.\n';
      download('nexus_security_audit_' + r.time.slice(0, 10) + '.txt', txt);
      say('Audit report exported');
    }
  };

  /* -------------------------------------------------------------------
     POWER_ECO — Battery Status API + eco frame cap
  ------------------------------------------------------------------- */
  window.POWER_ECO = {
    isEco: false, bat: null,
    init() {
      try { this.isEco = localStorage.getItem('nx_eco') === '1'; } catch (_) {}
      this.paint();
      const self = this;
      if (navigator.getBattery) {
        navigator.getBattery().then(b => {
          self.bat = b; self.paint();
          ['levelchange', 'chargingchange', 'dischargingtimechange'].forEach(ev => b.addEventListener(ev, () => self.paint()));
        }).catch(() => self.paint());
      }
    },
    text() {
      const b = this.bat;
      if (!b) return 'Battery: not reported';
      let t = Math.round(b.level * 100) + '% ' + (b.charging ? '(charging)' : '(on battery)');
      if (!b.charging && isFinite(b.dischargingTime) && b.dischargingTime > 0) t += ' ~' + Math.round(b.dischargingTime / 60) + ' min';
      return t;
    },
    paint() {
      const t = this.text() + (this.isEco ? ' · Eco' : '');
      const p = $('sb-ina-pwr'); if (p) p.textContent = t;
      const w = $('w-bat-val'); if (w) w.textContent = this.text();
      const btn = $('w-eco-btn'); if (btn) btn.textContent = 'Eco Mode: ' + (this.isEco ? 'ON' : 'OFF');
      const cap = $('w-fps-cap'); if (cap) cap.textContent = this.isEco ? '30 FPS (Eco)' : '60 FPS (Full Performance)';
      if (document.body) document.body.classList.toggle('nx-eco', this.isEco);
    },
    toggleEco() {
      this.isEco = !this.isEco;
      try { localStorage.setItem('nx_eco', this.isEco ? '1' : '0'); } catch (_) {}
      this.paint();
      say('Eco mode ' + (this.isEco ? 'on. Animations capped at 30 frames per second.' : 'off.'));
    }
  };
})();

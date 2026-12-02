/* =====================================================================
   NEWAPPS MODULE: PET-Navi functions + APPS entries for dock keys that
   had no window (Nexus-branded, small, working). Plain browser JS.
   ===================================================================== */
(function () {
  const g$ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&#38;' }[c]));
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = (f, d, tp) => { try { M_.t(f, d || 0.08, tp || 'square', 0.03); } catch (_) {} };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const dl = (name, data, mime) => {
    try {
      const b = data instanceof Blob ? data : new Blob([data], { type: mime || 'text/plain' });
      const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 3000);
    } catch (_) { alert('Download is not available in this browser.'); }
  };
  const setCl = (fn) => { try { cl = fn; } catch (_) {} };
  const hasApps = typeof APPS !== 'undefined';
  const btn = "xo px-2 py-0.5 rounded text-[11px]";

  /* ---------------------------------------------------------------
     1. PET-NAVI FUNCTIONS (assigned unconditionally: replaces stubs)
     --------------------------------------------------------------- */
  const PET = { q: [], frags: lsGet('nx_pet_frags', 342), quest: lsGet('nx_pet_quest', 0), claimed: lsGet('nx_pet_claimed', '') };
  const petRender = () => {
    const c = g$('chip-queue-count'), d = g$('chip-queue-display'), f = g$('pet-bugfrags');
    if (c) c.textContent = PET.q.length + '/5';
    if (f) f.textContent = PET.frags;
    if (d) d.innerHTML = PET.q.length
      ? PET.q.map((x, i) => `<span class='px-1 rounded bg-blue-100 border border-blue-300 whitespace-nowrap'>${i + 1}.${x.icon} ${esc(x.name)} [${esc(x.code)}]</span>`).join(' ')
      : "<span class='text-slate-400'>Queue Empty. Click chips above to arm.</span>";
  };
  const petSpeak = (mm, hk) => { if (mm && g$('mm-speech')) g$('mm-speech').textContent = '"' + mm + '"'; if (hk && g$('hk-speech')) g$('hk-speech').textContent = '"' + hk + '"'; };
  window.petInitAudio = function () {
    PET.q = [];
    petRender();
    beep([660, 990], 0.08, 'square');
    if (PET.quest) petSpeak('Five-chip combo already logged today. Claim those rewards, Lan!', null);
    say('PET terminal ready. Select up to five battle chips.');
  };
  window.petQueueChip = function (name, code, dmg, icon) {
    if (PET.q.length >= 5) { petSpeak('Custom screen is full! Transmit or clear first.', null); beep([180], 0.12, 'sawtooth'); say('Chip queue full'); return; }
    PET.q.push({ name: String(name), code: String(code), dmg: +dmg || 0, icon: icon || '' });
    petRender();
    beep([520 + PET.q.length * 80], 0.06, 'square');
    say(name + ' queued. ' + PET.q.length + ' of 5.');
  };
  window.petClearChips = function () { PET.q = []; petRender(); beep([300, 200], 0.08, 'triangle'); say('Chip queue cleared'); };
  window.petTransmitChips = function () {
    if (!PET.q.length) { petSpeak('No chips armed yet! Pick some from the folder.', null); say('No chips queued'); return; }
    let atk = 0, heal = 0, shield = 0;
    PET.q.forEach(c => { if (c.code === 'R') heal += c.dmg; else if (c.code === 'K') shield += c.dmg; else atk += c.dmg; });
    const sameCode = PET.q.length >= 3 && PET.q.every(c => c.code === PET.q[0].code);
    if (sameCode) atk = Math.round(atk * 1.5);
    const n = PET.q.length;
    PET.q.forEach((c, i) => setTimeout(() => beep([400 + i * 120, 600 + i * 120], 0.09, 'square'), i * 120));
    const gain = Math.max(1, Math.round((atk + heal + shield) / 25));
    PET.frags += gain; lsSet('nx_pet_frags', PET.frags);
    if (n === 5 && !PET.quest) { PET.quest = 1; lsSet('nx_pet_quest', 1); }
    petSpeak(`Transmission complete! ${atk} damage${sameCode ? ' (program advance x1.5)' : ''}. +${gain} BugFrags.`,
      heal || shield ? `I restored ${heal} HP and raised a ${shield}-point shield. Stay comfy!` : 'Great combo! Remember to blink and stretch.');
    say(`Transmitted ${n} chips for ${atk} damage. Gained ${gain} bug frags.`);
    xp(5 + n * 2, 'Transmitted ' + n + ' battle chips');
    PET.q = []; petRender();
  };
  window.petClaimRewards = function () {
    const today = new Date().toISOString().slice(0, 10);
    if (PET.claimed === today) { petSpeak(null, 'You already claimed today\'s rewards. Come back tomorrow!'); say('Rewards already claimed today'); return; }
    let msg = 'Daily login: +25 BugFrags.'; PET.frags += 25;
    if (PET.quest) { PET.frags += 50; msg += ' Five-chip quest: +50 BugFrags, +120 XP.'; xp(120, 'Transmit 5 Battle Chips in one Turn'); PET.quest = 0; lsSet('nx_pet_quest', 0); }
    else msg += ' Transmit 5 chips in one turn to unlock the +120 XP quest.';
    PET.claimed = today; lsSet('nx_pet_claimed', today); lsSet('nx_pet_frags', PET.frags);
    petRender(); petSpeak(msg, null); beep([784, 988, 1175], 0.12, 'triangle'); say(msg);
  };

  if (!hasApps) return;

  /* ---------------------------------------------------------------
     Shared: text editor (notepad / wordpad)
     --------------------------------------------------------------- */
  const editorApp = (key, rich) => ({
    l: rich ? 'WordPad' : 'Notepad', t: rich ? 'Nexus WordPad' : 'Nexus Notepad',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'>
        <button class='${btn}' id='ed-new'>New</button>
        <select id='ed-open' class='border px-1 text-xs' aria-label='Open saved document'></select>
        <input id='ed-name' class='border px-1 w-32' aria-label='File name' value='untitled'/>
        <button class='${btn} font-bold' id='ed-save'>Save</button>
        <button class='${btn}' id='ed-dl'>Download</button>
        <button class='${btn}' id='ed-del'>Delete</button>
        ${rich ? `<span class='border-l pl-1 flex gap-1'><button class='${btn} font-bold' data-c='bold'>B</button><button class='${btn} italic' data-c='italic'>I</button><button class='${btn} underline' data-c='underline'>U</button><button class='${btn}' data-c='insertUnorderedList'>• List</button><select id='ed-sz' class='border text-xs' aria-label='Font size'><option value='2'>Small</option><option value='3' selected>Normal</option><option value='5'>Large</option><option value='6'>Huge</option></select><input type='color' id='ed-col' aria-label='Text color'/></span>` : `<label class='flex items-center gap-1'><input type='checkbox' id='ed-wrap' checked/> Word wrap</label>`}
      </div>
      ${rich ? `<div id='ed-body' contenteditable='true' role='textbox' aria-multiline='true' aria-label='Document' class='h-64 overflow-auto p-2 border bg-white font-serif text-sm'></div>`
             : `<textarea id='ed-body' aria-label='Text' class='h-64 p-2 border bg-white font-mono text-sm w-full' spellcheck='false'></textarea>`}
      <div class='flex justify-between text-[10px] text-slate-600 border-t pt-0.5'><span id='ed-stat'>Ready</span><span>Saved in this browser (localStorage)</span></div>
    </div>`,
    mount() {
      const store = 'nx_docs_' + key, body = g$('ed-body'), nm = g$('ed-name'), op = g$('ed-open');
      const get = () => rich ? body.innerHTML : body.value;
      const set = (v) => { if (rich) body.innerHTML = v; else body.value = v; stat(); };
      const txt = () => rich ? (body.innerText || body.textContent || '') : body.value;
      const stat = () => { const t = txt(); g$('ed-stat').textContent = `${t.length} chars, ${(t.trim().match(/\S+/g) || []).length} words, ${t.split('\n').length} lines`; };
      const list = () => { const d = lsGet(store, {}); op.innerHTML = "<option value=''>Open...</option>" + Object.keys(d).map(k => `<option>${esc(k)}</option>`).join(''); };
      const cur = lsGet(store + '_last', null), docs = lsGet(store, {});
      if (cur && docs[cur] != null) { nm.value = cur; set(docs[cur]); } else set(rich ? '<b>Nexus Logistics</b> memo...' : 'Nexus Logistics notes...\n');
      list();
      body.addEventListener('input', stat);
      g$('ed-new').onclick = () => { nm.value = 'untitled'; set(''); body.focus(); };
      op.onchange = () => { const d = lsGet(store, {}); if (op.value && d[op.value] != null) { nm.value = op.value; set(d[op.value]); lsSet(store + '_last', op.value); say('Opened ' + op.value); } };
      g$('ed-save').onclick = () => { const d = lsGet(store, {}); const n = (nm.value || 'untitled').trim(); d[n] = get(); if (lsSet(store, d)) { lsSet(store + '_last', n); try { VFS.touch('C:', n + (rich ? '.rtf' : '.txt'), txt()); } catch (_) {} list(); g$('ed-stat').textContent = 'Saved ' + n; say('Saved ' + n); xp(5, 'Saved a document'); } else g$('ed-stat').textContent = 'Storage full: could not save'; };
      g$('ed-dl').onclick = () => { const n = (nm.value || 'untitled').trim(); if (rich) dl(n + '.html', '<!doctype html><meta charset="utf-8"><title>' + esc(n) + '</title><body>' + get() + '</body>', 'text/html'); else dl(n + '.txt', get()); };
      g$('ed-del').onclick = () => { const d = lsGet(store, {}); const n = nm.value.trim(); if (d[n] != null && confirm('Delete "' + n + '"?')) { delete d[n]; lsSet(store, d); list(); set(''); nm.value = 'untitled'; } };
      if (rich) {
        document.querySelectorAll('#wc [data-c]').forEach(b => b.onclick = () => { body.focus(); try { document.execCommand(b.dataset.c, false, null); } catch (_) {} });
        g$('ed-sz').onchange = (e) => { body.focus(); try { document.execCommand('fontSize', false, e.target.value); } catch (_) {} };
        g$('ed-col').oninput = (e) => { body.focus(); try { document.execCommand('foreColor', false, e.target.value); } catch (_) {} };
      } else g$('ed-wrap').onchange = (e) => { body.style.whiteSpace = e.target.checked ? 'pre-wrap' : 'pre'; body.wrap = e.target.checked ? 'soft' : 'off'; };
    }
  });
  if (!APPS.notepad) APPS.notepad = editorApp('notepad', false);
  if (!APPS.wordpad) APPS.wordpad = editorApp('wordpad', true);

  /* ---------------------------------------------------------------
     Shared: console window builder
     --------------------------------------------------------------- */
  const consoleHTML = (pfx, prompt, bg) => `<div class='flex flex-col gap-1'>
      <pre id='${pfx}-out' role='log' aria-live='polite' class='h-64 overflow-auto p-2 text-[11px] font-mono whitespace-pre-wrap ${bg}'></pre>
      <div class='flex gap-1 items-center font-mono text-xs'><span id='${pfx}-pr'>${prompt}</span><input id='${pfx}-in' class='flex-1 border px-1 font-mono text-slate-900' aria-label='Command' autocomplete='off'/><button class='${btn}' id='${pfx}-go'>Run</button></div></div>`;
  const wireConsole = (pfx, run) => {
    const out = g$(pfx + '-out'), inp = g$(pfx + '-in'), hist = []; let hi = 0;
    const print = (t) => { out.textContent += t + '\n'; out.scrollTop = out.scrollHeight; };
    const go = async () => { const v = inp.value; inp.value = ''; if (v.trim()) { hist.push(v); hi = hist.length; } print(g$(pfx + "-pr").textContent + v); try { await run(v, print, out); } catch (e) { print('Error: ' + (e && e.message || e)); } };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); else if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); inp.value = hist[hi] || ''; } else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; } });
    g$(pfx + '-go').onclick = go; inp.focus();
    return print;
  };

  /* ---- cmd: Nexus Command (+ optional Python via Pyodide) ---- */
  let PYO = null;
  const loadPy = () => PYO || (PYO = new Promise((res, rej) => {
    if (window.loadPyodide) return window.loadPyodide().then(res, rej);
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js';
    s.onload = () => window.loadPyodide().then(res, rej); s.onerror = () => rej(new Error('Python runtime could not be downloaded (offline?)'));
    document.head.appendChild(s);
  }).catch(e => { PYO = null; throw e; }));
  if (!APPS.cmd) APPS.cmd = {
    l: 'CMD', t: 'Nexus Command',
    h: consoleHTML('cmd', 'C:\\&gt;', 'bg-black text-slate-200'),
    mount() {
      const env = { USER: 'NEXUS', OS: 'Nexus_XP_SP4', PROMPT: 'C:\\>' }; let py = false;
      const pr = wireConsole('cmd', async (raw, print, out) => {
        const v = raw.trim();
        if (py) {
          if (v === 'exit()' || v === 'quit()') { py = false; g$('cmd-pr').textContent = 'C:\\>'; return print('Left Python.'); }
          const P = await loadPy();
          P.runPython('import sys, io\nsys.stdout = io.StringIO()');
          let r; try { r = P.runPython(raw); } catch (e) { return print(String(e.message || e).split('\n').slice(-2).join('\n')); }
          const so = P.runPython('sys.stdout.getvalue()');
          if (so) print(so.replace(/\n$/, '')); if (r !== undefined && r !== null) print(String(r));
          return;
        }
        const [c0, ...rest] = v.split(/\s+/); const c = (c0 || '').toLowerCase(), arg = rest.join(' ');
        if (!c) return;
        if (c === 'help') return print('Commands: help, dir, echo <text>, date, time, ver, cls, type <file>, set [K=V], start <app>, apps, calc <expr>, python, exit');
        if (c === 'cls') { out.textContent = ''; return; }
        if (c === 'echo') return print(arg.replace(/%(\w+)%/g, (_, k) => env[k.toUpperCase()] || ''));
        if (c === 'date') return print('The current date is: ' + new Date().toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit' }));
        if (c === 'time') return print('The current time is: ' + new Date().toLocaleTimeString());
        if (c === 'ver') return print('Nexus Command [Version 5.1.2600 SP4]');
        if (c === 'set') { if (arg.includes('=')) { const [k, ...vv] = arg.split('='); env[k.trim().toUpperCase()] = vv.join('='); return; } return print(Object.entries(env).map(([k, x]) => k + '=' + x).join('\n')); }
        if (c === 'dir') {
          let files = []; try { files = Object.entries(VFS.d['C:']).map(([n, o]) => o.type === 'dir' ? `            <DIR>          ${n}` : `${String(o.len || 0).padStart(18)} ${n}`); } catch (_) {}
          ['notepad', 'wordpad'].forEach(k => Object.entries(lsGet('nx_docs_' + k, {})).forEach(([n, x]) => files.push(`${String((x || '').length).padStart(18)} ${n}.${k === 'notepad' ? 'txt' : 'rtf'}`)));
          return print(' Directory of C:\\\n\n' + (files.join('\n') || ' File Not Found') + '\n' + files.length + ' item(s)');
        }
        if (c === 'type') {
          let t = ''; try { t = VFS.read('C:', arg); } catch (_) {}
          if (!t) { const d = lsGet('nx_docs_notepad', {}); t = d[arg.replace(/\.txt$/i, '')] || ''; }
          return print(t || 'The system cannot find the file specified.');
        }
        if (c === 'apps') return print(Object.keys(APPS).join('  '));
        if (c === 'start') { if (APPS[arg]) { openApp(arg); return; } return print('Unknown app "' + arg + '". Type apps for the list.'); }
        if (c === 'calc') { if (!/^[\d\s+\-*/().%^]+$/.test(arg)) return print('calc: numbers and + - * / ( ) % only'); try { return print(String(Function('return (' + arg.replace(/\^/g, '**') + ')')())); } catch (_) { return print('calc: syntax error'); } }
        if (c === 'python' || c === 'py') { print('Loading Python 3 runtime (about 10 MB, first time only)...'); try { await loadPy(); py = true; g$('cmd-pr').textContent = '>>> '; return print('Python ready. Type exit() to return.'); } catch (e) { return print(e.message); } }
        if (c === 'exit') { try { cls(); } catch (_) {} return; }
        print(`'${c0}' is not recognized as an internal or external command. Type help.`);
      });
      pr('Nexus Command [Version 5.1.2600 SP4]\nType help for commands.\n');
    }
  };

  /* ---- excel: open Office on the Sheets tab ---- */
  if (!APPS.excel) APPS.excel = {
    l: 'Sheets', t: 'Nexus Sheets',
    h: "<div class='p-4 text-xs text-slate-700'>Opening Nexus Sheets...</div>",
    mount() {
      if (APPS.office) { setTimeout(() => { try { openApp('office'); const b = g$('of-x'); if (b) b.click(); g$('wt').textContent = 'Nexus Sheets'; } catch (_) {} }, 0); }
      else g$('wc').innerHTML = "<div class='p-4 text-xs'>The office suite module is not loaded in this build.</div>";
    }
  };

  /* ---- SQL console (sqlite / accessdb) ---- */
  const pickDb = async () => {
    const n = window.NX_DB;
    if (n) { if (typeof n.exec === 'function') return { db: n, src: 'NX_DB' }; if (n.db && typeof n.db.exec === 'function') return { db: n.db, src: 'NX_DB' }; if (typeof n.then === 'function') { try { const d = await n; if (d && typeof d.exec === 'function') return { db: d, src: 'NX_DB' }; } catch (_) {} } }
    try { if (typeof Gundams !== 'undefined' && Gundams.sqlDb) return { db: Gundams.sqlDb, src: 'Kernel SQLite' }; } catch (_) {}
    if (typeof initSqlJs === 'function') {
      try { const SQL = await initSqlJs({ locateFile: f => 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/' + f }); const d = new SQL.Database(); d.run("CREATE TABLE notes(id INTEGER PRIMARY KEY, txt TEXT); INSERT INTO notes(txt) VALUES ('Hello from Nexus SQLite');"); return { db: d, src: 'new in-memory SQLite' }; } catch (_) {}
    }
    return null;
  };
  const sqlApp = (title) => ({
    l: 'Sql.js', t: title,
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1 items-center'><span id='sq-src' class='text-[10px] font-mono text-slate-600'>Connecting...</span><span class='flex-1'></span><button class='${btn}' id='sq-tbl'>Tables</button><button class='${btn}' id='sq-exp'>Export CSV</button></div>
      <textarea id='sq-in' class='h-20 border p-1 font-mono text-[11px]' aria-label='SQL'>SELECT name, type FROM sqlite_master;</textarea>
      <div class='flex gap-1'><button class='${btn} font-bold bg-emerald-100' id='sq-run'>▶ Run (Ctrl+Enter)</button><span id='sq-msg' class='text-[10px] text-slate-600 self-center'></span></div>
      <div id='sq-res' class='h-52 overflow-auto border bg-white'></div></div>`,
    mount() {
      let D = null, last = null;
      pickDb().then(r => { D = r; g$('sq-src') && (g$('sq-src').textContent = r ? 'Engine: SQLite (' + r.src + ')' : 'SQLite engine unavailable (offline?)'); });
      const run = (q) => {
        if (!D) return g$('sq-msg').textContent = 'No database engine loaded.';
        const t0 = performance.now(); let res;
        try { res = D.db.exec(q); } catch (e) { g$('sq-msg').textContent = 'Error: ' + e.message; return; }
        g$('sq-msg').textContent = `OK in ${(performance.now() - t0).toFixed(1)} ms, ${res.length} result set(s)`;
        last = res[res.length - 1] || null;
        g$('sq-res').innerHTML = res.map(r => `<table class='text-[11px] border-collapse w-full mb-2'><tr>${r.columns.map(c => `<th class='border bg-slate-200 px-1 text-left'>${esc(c)}</th>`).join('')}</tr>${r.values.map(v => `<tr>${v.map(x => `<td class='border px-1'>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`).join('') || "<div class='p-2 text-slate-500'>Statement executed. No rows returned.</div>";
        xp(3, 'Ran a SQL query');
      };
      g$('sq-run').onclick = () => run(g$('sq-in').value);
      g$('sq-in').addEventListener('keydown', e => { if (e.key === 'Enter' && e.ctrlKey) run(g$('sq-in').value); });
      g$('sq-tbl').onclick = () => { g$('sq-in').value = "SELECT name, type FROM sqlite_master ORDER BY name;"; run(g$('sq-in').value); };
      g$('sq-exp').onclick = () => { if (!last) return; const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; dl('query.csv', [last.columns.map(q).join(',')].concat(last.values.map(r => r.map(q).join(','))).join('\n'), 'text/csv'); };
    }
  });
  if (!APPS.sqlite) APPS.sqlite = sqlApp('Nexus SQLite Console');
  if (!APPS.accessdb) APPS.accessdb = (function () {
    const a = sqlApp('Nexus Access');
    const m = a.mount;
    a.l = 'Access';
    a.mount = function () {
      if (!window.NX_DB && APPS.access2016) { setTimeout(() => { try { openApp('access2016'); } catch (_) {} }, 0); return; }
      m.call(this);
    };
    return a;
  })();

  /* ---- dueldex: local Duel-Dex + PokeAPI creature lookup ---- */
  if (!APPS.dueldex) APPS.dueldex = {
    l: 'Duel-Dex', t: 'Nexus Duel-Dex',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1'><input id='dx-q' class='flex-1 border px-1' placeholder='Card or creature name (e.g. jinzo, pikachu, 25)' aria-label='Search'/><button class='${btn} font-bold' id='dx-go'>Search</button><button class='${btn}' id='dx-api'>Creature lookup (PokeAPI)</button></div>
      <div class='grid grid-cols-1 sm:grid-cols-2 gap-2'>
        <div id='dx-list' class='h-56 overflow-auto border bg-white' role='list'></div>
        <div class='flex flex-col gap-1'><canvas id='dx-cv' width='290' height='120' class='border rounded bg-slate-900 w-full' aria-label='Card stats'></canvas><div id='dx-info' class='text-[11px] p-1 border rounded bg-slate-50 min-h-[60px]'>Pick an entry.</div></div>
      </div></div>`,
    mount() {
      const info = g$('dx-info'), cv = g$('dx-cv');
      const showLocal = (e) => { try { DD_GFX.draw(cv, e); } catch (_) {} info.innerHTML = `<b>${esc(e.n)}</b> (#${esc(e.no)})<br>${esc(e.du)} • ${esc(e.mc)}<br>${esc(e.cap)}`; say(e.n + ', attack ' + e.at + ', defense ' + e.df); };
      const listLocal = (q) => {
        let all = []; try { all = FLITE.filter('all', q, 'all'); } catch (_) {}
        g$('dx-list').innerHTML = all.length ? all.map((e, i) => `<button role='listitem' data-i='${i}' class='block w-full text-left px-1 py-0.5 border-b hover:bg-blue-50'>#${esc(e.no)} ${esc(e.n)} <span class='text-slate-500'>ATK ${e.at}</span></button>`).join('') : "<div class='p-2 text-slate-500'>No local cards match. Try Creature lookup.</div>";
        g$('dx-list').querySelectorAll('button').forEach(b => b.onclick = () => showLocal(all[+b.dataset.i]));
      };
      const lookup = async () => {
        const q = g$('dx-q').value.trim().toLowerCase().replace(/\s+/g, '-');
        if (!q) { info.textContent = 'Type a creature name or number first.'; return; }
        info.textContent = 'Looking up ' + q + '...';
        try {
          const r = await fetch('https://pokeapi.co/api/v2/pokemon/' + encodeURIComponent(q));
          if (!r.ok) { info.textContent = 'No creature found named "' + q + '".'; return; }
          const p = await r.json();
          const st = {}; p.stats.forEach(s => st[s.stat.name] = s.base_stat);
          const x = cv.getContext('2d'), w = cv.width;
          x.fillStyle = '#061523'; x.fillRect(0, 0, w, cv.height); x.strokeStyle = '#facc15'; x.strokeRect(3, 3, w - 6, cv.height - 6);
          x.fillStyle = '#facc15'; x.font = 'bold 12px monospace'; x.fillText('#' + p.id + ' ' + p.name.toUpperCase(), 10, 20);
          [['HP', st.hp, '#22c55e'], ['ATK', st.attack, '#ef4444'], ['DEF', st.defense, '#3b82f6'], ['SPD', st.speed, '#f59e0b']].forEach(([l, v, c], i) => {
            const y = 32 + i * 20; x.fillStyle = '#fff'; x.font = '10px monospace'; x.fillText(l, 10, y + 9); x.fillStyle = '#1e293b'; x.fillRect(42, y, 200, 11); x.fillStyle = c; x.fillRect(42, y, Math.min(200, (v || 0) / 255 * 200), 11); x.fillStyle = '#fff'; x.fillText(String(v), 248, y + 9);
          });
          const sp = p.sprites && p.sprites.front_default;
          info.innerHTML = (sp ? `<img src='${esc(sp)}' alt='${esc(p.name)} sprite' width='64' height='64' class='float-right'/>` : '') + `<b>${esc(p.name)}</b> #${p.id}<br>Type: ${p.types.map(t => esc(t.type.name)).join(' / ')}<br>Height ${p.height / 10} m • Weight ${p.weight / 10} kg<br>Abilities: ${p.abilities.map(a => esc(a.ability.name)).join(', ')}<br><span class='text-[9px] text-slate-500'>Data: pokeapi.co</span>`;
          say(p.name + ', type ' + p.types.map(t => t.type.name).join(' and ')); xp(5, 'Looked up a Duel-Dex creature');
        } catch (_) { info.textContent = 'Creature lookup is offline right now. Local cards still work.'; }
      };
      g$('dx-go').onclick = () => listLocal(g$('dx-q').value);
      g$('dx-api').onclick = lookup;
      g$('dx-q').addEventListener('keydown', e => { if (e.key === 'Enter') listLocal(g$('dx-q').value); });
      listLocal('');
    }
  };

  /* ---- planner: to-do list ---- */
  if (!APPS.planner) APPS.planner = {
    l: 'Planner', t: 'Nexus Daily Planner',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1 flex-wrap'><input id='pl-t' class='flex-1 border px-1' placeholder='New task' aria-label='Task'/><input id='pl-d' type='date' class='border px-1' aria-label='Due date'/><button class='${btn} font-bold' id='pl-add'>Add</button><button class='${btn}' id='pl-clip' title='Add clipboard text as a task'>📋 Paste</button></div>
      <div class='flex gap-1 text-[10px]'><button class='${btn}' data-f='all'>All</button><button class='${btn}' data-f='open'>Open</button><button class='${btn}' data-f='done'>Done</button><span class='flex-1'></span><button class='${btn}' id='pl-clr'>Clear done</button><button class='${btn}' id='pl-exp'>Export .txt</button></div>
      <ul id='pl-list' class='h-56 overflow-auto border bg-white' aria-label='Tasks'></ul><div id='pl-stat' class='text-[10px] text-slate-600'></div></div>`,
    mount() {
      let items = lsGet('nx_planner', []), filt = 'all';
      g$('pl-d').value = new Date().toISOString().slice(0, 10);
      const save = () => lsSet('nx_planner', items);
      const render = () => {
        const today = new Date().toISOString().slice(0, 10);
        const vis = items.filter(i => filt === 'all' || (filt === 'done' ? i.done : !i.done)).sort((a, b) => (a.done - b.done) || String(a.due).localeCompare(String(b.due)));
        g$('pl-list').innerHTML = vis.map(i => `<li class='flex items-center gap-1 px-1 py-0.5 border-b'><input type='checkbox' data-id='${i.id}' ${i.done ? 'checked' : ''} aria-label='Done: ${esc(i.t)}'/><span class='flex-1 ${i.done ? 'line-through text-slate-400' : ''}'>${esc(i.t)}</span><span class='text-[10px] ${!i.done && i.due && i.due < today ? 'text-red-600 font-bold' : 'text-slate-500'}'>${esc(i.due || '')}</span><button class='text-red-600 px-1' data-del='${i.id}' aria-label='Delete'>✕</button></li>`).join('') || "<li class='p-2 text-slate-500'>Nothing here yet.</li>";
        g$('pl-list').querySelectorAll('[data-id]').forEach(c => c.onchange = () => { const it = items.find(x => x.id == c.dataset.id); if (it) { it.done = c.checked; if (c.checked) xp(5, 'Completed a task'); } save(); render(); });
        g$('pl-list').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { items = items.filter(x => x.id != b.dataset.del); save(); render(); });
        g$('pl-stat').textContent = `${items.filter(i => !i.done).length} open, ${items.filter(i => i.done).length} done`;
      };
      const add = (t) => { t = (t || '').trim(); if (!t) return; items.push({ id: Date.now() + Math.random(), t: t.slice(0, 300), due: g$('pl-d').value, done: false }); save(); render(); say('Added ' + t); };
      g$('pl-add').onclick = () => { add(g$('pl-t').value); g$('pl-t').value = ''; };
      g$('pl-t').addEventListener('keydown', e => { if (e.key === 'Enter') { add(g$('pl-t').value); g$('pl-t').value = ''; } });
      g$('pl-clip').onclick = async () => { try { add(await navigator.clipboard.readText()); } catch (_) { g$('pl-stat').textContent = 'Clipboard access was blocked by the browser.'; } };
      document.querySelectorAll('#wc [data-f]').forEach(b => b.onclick = () => { filt = b.dataset.f; render(); });
      g$('pl-clr').onclick = () => { items = items.filter(i => !i.done); save(); render(); };
      g$('pl-exp').onclick = () => dl('planner.txt', items.map(i => `[${i.done ? 'x' : ' '}] ${i.due || ''} ${i.t}`).join('\n'));
      render();
    }
  };

  /* ---- startup_folder: launcher of every app ---- */
  if (!APPS.startup_folder) APPS.startup_folder = {
    l: 'Start Folder', t: 'Nexus Start Folder',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'><input id='sf-q' class='border px-1' placeholder='Filter programs' aria-label='Filter programs'/><div id='sf-grid' class='grid grid-cols-3 sm:grid-cols-5 gap-1 h-72 overflow-auto'></div></div>`,
    mount() {
      const render = () => {
        const q = g$('sf-q').value.toLowerCase();
        const keys = Object.keys(APPS).filter(k => k !== 'startup_folder' && (k + APPS[k].l + APPS[k].t).toLowerCase().includes(q)).sort((a, b) => String(APPS[a].l).localeCompare(String(APPS[b].l)));
        g$('sf-grid').innerHTML = keys.map(k => `<button class='xo p-1 rounded border flex flex-col items-center text-center hover:bg-blue-100' data-k='${esc(k)}' title='${esc(APPS[k].t)}'><span class='text-lg'>📁</span><span class='font-bold text-[10px] leading-tight'>${esc(APPS[k].l)}</span><span class='text-[9px] text-slate-500 font-mono'>${esc(k)}</span></button>`).join('');
        g$('sf-grid').querySelectorAll('[data-k]').forEach(b => b.onclick = () => openApp(b.dataset.k));
      };
      g$('sf-q').oninput = render; render();
    }
  };

  /* ---- gemsh: Help, Support and Search ---- */
  if (!APPS.gemsh) APPS.gemsh = {
    l: 'Help', t: 'Nexus Help and Support',
    h: consoleHTML('gs', 'help&gt; ', 'bg-slate-900 text-emerald-200'),
    mount() {
      const pr = wireConsole('gs', async (v, print) => {
        const q = v.trim(); if (!q) return;
        let out = null;
        if (typeof GEM_SH !== 'undefined' && GEM_SH.runCmd) { try { out = GEM_SH.runCmd(q); } catch (_) { out = null; } }
        if (out && typeof out.then === 'function') { try { out = await out; } catch (_) { out = null; } }
        if (out) return print(String(out));
        const ql = q.toLowerCase();
        if (ql === 'help' || ql === '?') return print('Type an app name to find it, "open <app>" to launch it, "search <words>" for a web answer, or "apps".');
        if (ql === 'apps') return print(Object.keys(APPS).map(k => k + ' : ' + APPS[k].t).join('\n'));
        if (ql.startsWith('open ')) { const k = ql.slice(5).trim(); if (APPS[k]) { openApp(k); return; } }
        const hits = Object.keys(APPS).filter(k => (k + ' ' + APPS[k].l + ' ' + APPS[k].t).toLowerCase().includes(ql.replace(/^search\s+/, '')));
        if (hits.length) print('Matching programs:\n' + hits.map(k => '  open ' + k + '   (' + APPS[k].t + ')').join('\n'));
        const term = q.replace(/^search\s+/i, '');
        try {
          const r = await fetch('https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&q=' + encodeURIComponent(term));
          const j = await r.json();
          const a = j.AbstractText || j.Answer || (j.RelatedTopics && j.RelatedTopics[0] && j.RelatedTopics[0].Text) || '';
          print(a ? 'Web answer: ' + a + (j.AbstractURL ? '\n' + j.AbstractURL : '') : (hits.length ? '' : 'No instant answer found for "' + term + '".'));
        } catch (_) { if (!hits.length) print('Web search is offline. Try "apps" to browse programs.'); }
      });
      pr('Nexus Help and Support. Type help, apps, open <app>, or any question.\n');
    }
  };

  /* ---- gundam: growth core stats ---- */
  if (!APPS.gundam) APPS.gundam = {
    l: 'Gundams.js', t: 'Gundams.js Growth Kernel',
    h: `<div class='flex flex-col gap-2 text-xs text-slate-900'>
      <div id='gd-card' class='p-2 rounded border border-amber-400 bg-amber-50'></div>
      <div class='flex flex-wrap gap-1'><button class='${btn}' id='gd-coach'>🔊 Hear guide</button><button class='${btn}' id='gd-learn'>Log a learning moment (+10 XP)</button><button class='${btn}' id='gd-bench'>Run worker benchmark</button></div>
      <pre id='gd-out' class='h-28 overflow-auto p-1 bg-slate-900 text-emerald-200 text-[11px] font-mono whitespace-pre-wrap'></pre></div>`,
    mount() {
      const G = A11Y.gundam;
      const render = () => {
        if (!G) { g$('gd-card').textContent = 'Growth core is not loaded.'; return; }
        const into = G.xp % 150, pct = Math.round(into / 150 * 100);
        let wk = 'n/a', sq = 'not loaded'; try { wk = Gundams.workerPool.length + ' workers, ' + Gundams.workerPool.filter(w => w.busy).length + ' busy'; sq = Gundams.sqlDb ? 'ready' : 'not loaded'; } catch (_) {}
        g$('gd-card').innerHTML = `<div class='flex justify-between font-bold text-amber-900'><span>🤖 Rank: ${esc(G.rank)}</span><span>Level ${G.level} • ${G.xp} XP</span></div>
          <div class='mt-1 h-3 bg-amber-200 rounded overflow-hidden' role='progressbar' aria-valuenow='${pct}' aria-valuemin='0' aria-valuemax='100' aria-label='Progress to next level'><div class='h-full bg-amber-600' style='width:${pct}%'></div></div>
          <div class='text-[10px] text-amber-900 mt-1'>${150 - into} XP to level ${G.level + 1} • Worker pool: ${wk} • SQLite: ${sq}</div>`;
      };
      render(); const t = setInterval(render, 2000); setCl(() => clearInterval(t));
      g$('gd-coach').onclick = () => { try { G.coach('You are level ' + G.level + ', rank ' + G.rank + '. Keep exploring at your own pace.'); } catch (_) {} };
      g$('gd-learn').onclick = () => { xp(10, 'Logged a learning moment'); render(); };
      g$('gd-bench').onclick = async () => {
        const o = g$('gd-out');
        try { const r = await Gundams.dispatch('COMPILE_C', { code: 'int main(){ printf("worker ok\\n"); return 0; }' }); o.textContent += `Worker replied in ${r.duration.toFixed(2)} ms: ${r.stdout.trim()}\n`; }
        catch (e) { o.textContent += 'Worker pool unavailable: ' + (e && e.message || e) + '\n'; }
      };
    }
  };

  /* ---- kimba: KimbaCat (Tomcat-compatible) servlet container ---- */
  if (!APPS.kimba) APPS.kimba = {
    l: 'KimbaCat', t: 'KimbaCat 10.1 Catalina :: Tomcat-Compatible Servlet Container',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1'><select id='kc-m' class='border text-xs' aria-label='Method'><option>GET</option><option>POST</option></select><input id='kc-u' class='flex-1 border px-1 font-mono' value='/api/kimbacat/status' aria-label='URL'/><button class='${btn} font-bold' id='kc-go'>Send</button><button class='${btn}' id='kc-log'>Access log</button></div>
      <div id='kc-sv' class='text-[10px] font-mono flex flex-wrap gap-1'></div>
      <pre id='kc-out' class='h-36 overflow-auto p-1 bg-slate-900 text-amber-200 text-[11px] font-mono whitespace-pre-wrap'>Catalina started on port 8080 (in-browser worker pool).</pre>
      <details><summary class='cursor-pointer font-bold'>Deploy a servlet</summary><div class='flex flex-col gap-1 mt-1'><input id='kc-p' class='border px-1 font-mono' value='/api/hello' aria-label='Servlet path'/><textarea id='kc-c' class='h-20 border p-1 font-mono text-[11px]' aria-label='Servlet body (JavaScript: req, resp, session)'>resp.setContentType('text/plain');\nresp.getWriter().println('Hello ' + (req.getParameter('name') || 'operator'));</textarea><button class='${btn} font-bold self-start' id='kc-dep'>Deploy</button></div></details></div>`,
    mount() {
      const out = g$('kc-out');
      const svl = () => { try { g$('kc-sv').innerHTML = 'Mapped: ' + Object.keys(KimbaCat.servlets).map(p => `<button class='underline text-blue-800' data-p='${esc(p)}'>${esc(p)}</button>`).join(' '); g$('kc-sv').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { g$('kc-u').value = b.dataset.p; }); } catch (_) { g$('kc-sv').textContent = 'Container not loaded.'; } };
      svl();
      g$('kc-go').onclick = async () => {
        if (typeof KimbaCat === 'undefined') { out.textContent = 'KimbaCat container is not loaded in this build.'; return; }
        try { const r = await KimbaCat.dispatch(g$('kc-m').value, g$('kc-u').value.trim()); out.textContent = `HTTP/1.1 ${r.status}\n` + Object.entries(r.headers || {}).map(([k, v]) => k + ': ' + v).join('\n') + `\n\n${r.body}` + (r.duration ? `\n-- ${r.duration.toFixed(2)} ms` : ''); xp(3, 'Sent a KimbaCat request'); }
        catch (e) { out.textContent = 'HTTP/1.1 500\n\nServlet error: ' + (e && e.message || e); }
      };
      g$('kc-dep').onclick = () => { try { const p = g$('kc-p').value.trim(); if (!p.startsWith('/')) { out.textContent = 'Path must start with /'; return; } KimbaCat.servlets[p] = g$('kc-c').value; try { Gundams.sqlDb && Gundams.sqlDb.run('INSERT OR REPLACE INTO servlet_registry VALUES (?,?,?)', [p.split('/').pop() || p, p, g$('kc-c').value]); } catch (_) {} out.textContent = 'Deployed ' + p + '. Try ' + p + '?name=Lan'; g$('kc-u').value = p + '?name=Lan'; svl(); } catch (e) { out.textContent = 'Deploy failed: ' + e.message; } };
      g$('kc-log').onclick = () => { try { const r = Gundams.sqlDb && Gundams.sqlDb.exec('SELECT method, uri, status, round(duration,2), timestamp FROM catalina_access_log ORDER BY id DESC LIMIT 20'); out.textContent = r && r[0] ? r[0].values.map(v => v.join('  ')).join('\n') : 'Access log is empty (or SQLite not loaded yet).'; } catch (e) { out.textContent = 'Access log unavailable.'; } };
    }
  };

  /* ---- ide: Nexus C++ IDE (printf preview build) ---- */
  if (!APPS.ide) APPS.ide = {
    l: 'C++ IDE', t: 'Nexus C++ IDE',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex gap-1 flex-wrap'><button class='${btn} font-bold bg-emerald-100' id='ide-run'>▶ Preview Build</button><button class='${btn}' id='ide-save'>Save</button><button class='${btn}' id='ide-dl'>Download .cpp</button><span class='text-[10px] text-slate-500 self-center'>Preview build lists symbols and printf output; no native compiler runs in the browser.</span></div>
      <textarea id='ide-src' class='h-44 border p-1 font-mono text-[11px] bg-white' spellcheck='false' aria-label='Source code'></textarea>
      <pre id='ide-out' class='h-28 overflow-auto p-1 bg-black text-slate-200 text-[11px] font-mono whitespace-pre-wrap'></pre></div>`,
    mount() {
      const src = g$('ide-src'), out = g$('ide-out');
      src.value = lsGet('nx_ide_src', '#include <stdio.h>\n\nint add(int a, int b) { return a + b; }\n\nint main() {\n  printf("Hello from Nexus Logistics!\\n");\n  printf("Build OK\\n");\n  return 0;\n}\n');
      src.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = src.selectionStart; src.value = src.value.slice(0, s) + '  ' + src.value.slice(src.selectionEnd); src.selectionStart = src.selectionEnd = s + 2; } });
      g$('ide-save').onclick = () => { lsSet('nx_ide_src', src.value); out.textContent = 'Saved.'; };
      g$('ide-dl').onclick = () => dl('main.cpp', src.value, 'text/x-c');
      g$('ide-run').onclick = async () => {
        const code = src.value, open = (code.match(/\{/g) || []).length, close = (code.match(/\}/g) || []).length;
        out.textContent = 'Checking...\n';
        if (open !== close) { out.textContent += `error: unbalanced braces ({ x${open}, } x${close})\n`; return; }
        if (!/\bmain\s*\(/.test(code)) out.textContent += 'warning: no main() found\n';
        try { const r = await Gundams.dispatch('COMPILE_C', { code }); out.textContent += 'symbols: ' + (r.symbols.join(', ') || 'none') + '\n--- printf output ---\n' + r.stdout + `\n--- ${r.duration.toFixed(2)} ms ---\n`; xp(10, 'Built a C program'); }
        catch (_) { const p = [...code.matchAll(/printf\s*\(\s*"(.*?)"/g)].map(m => m[1].replace(/\\n/g, '\n')); out.textContent += '--- printf output ---\n' + (p.join('') || '(none)') + '\n'; }
      };
    }
  };

  /* ---- gero: pen-pal letters notebook ---- */
  if (!APPS.gero) APPS.gero = {
    l: 'Gero', t: 'Gero Pen-Pal Notebook',
    h: `<div class='grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-900'>
      <div class='flex flex-col gap-1'><b>Letters</b><div id='ge-list' class='h-60 overflow-auto border bg-white'></div></div>
      <div class='sm:col-span-2 flex flex-col gap-1'><input id='ge-to' class='border px-1' placeholder='Dear...' aria-label='To'/><input id='ge-sub' class='border px-1' placeholder='Subject' aria-label='Subject'/>
        <textarea id='ge-body' class='h-40 border p-1 font-serif' aria-label='Letter'></textarea>
        <div class='flex gap-1'><button class='${btn} font-bold' id='ge-save'>Save letter</button><button class='${btn}' id='ge-new'>New</button><button class='${btn}' id='ge-dl'>Download .txt</button><button class='${btn}' id='ge-read'>🔊 Read aloud</button></div>
        <div id='ge-stat' class='text-[10px] text-slate-500'>Letters stay in this browser. Nothing is sent anywhere.</div></div></div>`,
    mount() {
      let L = lsGet('nx_gero', []), cur = null;
      const f = () => ({ to: g$('ge-to').value, sub: g$('ge-sub').value, body: g$('ge-body').value });
      const list = () => { g$('ge-list').innerHTML = L.map((l, i) => `<button data-i='${i}' class='block w-full text-left px-1 py-0.5 border-b hover:bg-blue-50'><b>${esc(l.sub || '(no subject)')}</b><br><span class='text-[10px] text-slate-500'>${esc(l.to)} • ${esc(l.date)}</span></button>`).join('') || "<div class='p-2 text-slate-500'>No letters yet.</div>"; g$('ge-list').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { cur = +b.dataset.i; const l = L[cur]; g$('ge-to').value = l.to; g$('ge-sub').value = l.sub; g$('ge-body').value = l.body; }); };
      g$('ge-new').onclick = () => { cur = null; ['ge-to', 'ge-sub', 'ge-body'].forEach(i => g$(i).value = ''); };
      g$('ge-save').onclick = () => { const l = Object.assign(f(), { date: new Date().toLocaleDateString() }); if (!l.body.trim()) return; if (cur == null) { L.unshift(l); cur = 0; } else L[cur] = l; lsSet('nx_gero', L); try { VFS.touch('C:', 'GERO_' + (l.sub || 'letter').replace(/\W+/g, '_').slice(0, 20) + '.TXT', l.body); } catch (_) {} list(); g$('ge-stat').textContent = 'Saved.'; xp(5, 'Wrote a pen-pal letter'); };
      g$('ge-dl').onclick = () => { const l = f(); dl((l.sub || 'letter').replace(/\W+/g, '_') + '.txt', `To: ${l.to}\nSubject: ${l.sub}\n\n${l.body}`); };
      g$('ge-read').onclick = () => { try { A11Y.read(g$('ge-body').value); } catch (_) {} };
      list();
    }
  };

  /* ---- photoshop: Nexus Photo (canvas editor with filters) ---- */
  if (!APPS.photoshop) APPS.photoshop = {
    l: 'Nexus Photo', t: 'Nexus Photo Editor',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><label class='${btn} cursor-pointer'>Open image<input type='file' id='ph-f' accept='image/*' class='hidden'/></label>
        <button class='${btn}' data-fx='gray'>Grayscale</button><button class='${btn}' data-fx='sepia'>Sepia</button><button class='${btn}' data-fx='invert'>Invert</button><button class='${btn}' data-fx='bright'>Brighter</button><button class='${btn}' data-fx='dark'>Darker</button><button class='${btn}' data-fx='contrast'>Contrast</button><button class='${btn}' data-fx='blur'>Blur</button><button class='${btn}' data-fx='flip'>Flip</button>
        <span class='border-l pl-1 flex items-center gap-1'>Brush <input type='color' id='ph-c' value='#e11d48' aria-label='Brush color'/><input type='range' id='ph-s' min='1' max='40' value='6' aria-label='Brush size'/></span>
        <button class='${btn}' id='ph-undo'>Undo</button><button class='${btn}' id='ph-reset'>Reset</button><button class='${btn} font-bold' id='ph-save'>Save PNG</button></div>
      <canvas id='ph-cv' width='560' height='320' class='border bg-white w-full touch-none cursor-crosshair' aria-label='Image canvas. Drag to paint.'></canvas>
      <div id='ph-st' class='text-[10px] text-slate-600'>Open an image or paint on the sample.</div></div>`,
    mount() {
      const cv = g$('ph-cv'), x = cv.getContext('2d'); let orig = null; const hist = [];
      const sample = () => { const gr = x.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, '#1e3a8a'); gr.addColorStop(0.5, '#0ea5e9'); gr.addColorStop(1, '#f59e0b'); x.fillStyle = gr; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.font = 'bold 36px sans-serif'; x.fillText('NEXUS LOGISTICS', 120, 170); orig = x.getImageData(0, 0, cv.width, cv.height); };
      const push = () => { hist.push(x.getImageData(0, 0, cv.width, cv.height)); if (hist.length > 15) hist.shift(); };
      sample();
      g$('ph-f').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const s = Math.min(1, 900 / img.width); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s); x.drawImage(img, 0, 0, cv.width, cv.height); orig = x.getImageData(0, 0, cv.width, cv.height); hist.length = 0; g$('ph-st').textContent = `${f.name}: ${cv.width}x${cv.height}`; URL.revokeObjectURL(img.src); }; img.onerror = () => g$('ph-st').textContent = 'Could not read that image.'; img.src = URL.createObjectURL(f); };
      const px = (fn) => { push(); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const r = fn(a[i], a[i + 1], a[i + 2]); a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } x.putImageData(d, 0, 0); };
      const FX = {
        gray: () => px((r, g, b) => { const v = 0.299 * r + 0.587 * g + 0.114 * b; return [v, v, v]; }),
        sepia: () => px((r, g, b) => [0.393 * r + 0.769 * g + 0.189 * b, 0.349 * r + 0.686 * g + 0.168 * b, 0.272 * r + 0.534 * g + 0.131 * b]),
        invert: () => px((r, g, b) => [255 - r, 255 - g, 255 - b]),
        bright: () => px((r, g, b) => [r + 20, g + 20, b + 20]),
        dark: () => px((r, g, b) => [r - 20, g - 20, b - 20]),
        contrast: () => px((r, g, b) => [(r - 128) * 1.2 + 128, (g - 128) * 1.2 + 128, (b - 128) * 1.2 + 128]),
        blur: () => { push(); const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); x.save(); x.filter = 'blur(2px)'; x.drawImage(t, 0, 0); x.restore(); },
        flip: () => { push(); const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); x.save(); x.setTransform(-1, 0, 0, 1, cv.width, 0); x.drawImage(t, 0, 0); x.restore(); }
      };
      document.querySelectorAll('#wc [data-fx]').forEach(b => b.onclick = () => { FX[b.dataset.fx](); g$('ph-st').textContent = 'Applied ' + b.innerText; say('Applied ' + b.innerText); });
      g$('ph-undo').onclick = () => { const h = hist.pop(); if (h) x.putImageData(h, 0, 0); };
      g$('ph-reset').onclick = () => { if (orig) { push(); x.putImageData(orig, 0, 0); } };
      g$('ph-save').onclick = () => { try { cv.toBlob(b => dl('nexus-photo.png', b)); xp(5, 'Exported an image'); } catch (_) { g$('ph-st').textContent = 'Export failed.'; } };
      let dn = false, lp = null;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = (e) => { dn = true; push(); lp = pos(e); cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (!dn) return; const p = pos(e); x.strokeStyle = g$('ph-c').value; x.lineWidth = +g$('ph-s').value; x.lineCap = 'round'; x.beginPath(); x.moveTo(lp[0], lp[1]); x.lineTo(p[0], p[1]); x.stroke(); lp = p; };
      cv.onpointerup = () => { dn = false; };
    }
  };

  /* ---- cad: Nexus CAD 2D drafting ---- */
  if (!APPS.cad) APPS.cad = {
    l: 'Nexus CAD', t: 'Nexus CAD 2D Drafting',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><button class='${btn} font-bold' data-tool='line'>╱ Line</button><button class='${btn}' data-tool='rect'>▭ Rect</button><button class='${btn}' data-tool='circle'>◯ Circle</button><label class='flex items-center gap-1'><input type='checkbox' id='cad-snap' checked/> Snap 10</label><button class='${btn}' id='cad-undo'>Undo</button><button class='${btn}' id='cad-clr'>Clear</button><button class='${btn} font-bold' id='cad-dxf'>Export DXF</button><button class='${btn}' id='cad-png'>PNG</button></div>
      <canvas id='cad-cv' width='560' height='320' class='border w-full touch-none cursor-crosshair bg-[#0b1726]' aria-label='Drafting canvas. Drag to draw.'></canvas>
      <div id='cad-st' class='text-[10px] font-mono text-slate-600'>Tool: line</div></div>`,
    mount() {
      const cv = g$('cad-cv'), x = cv.getContext('2d'); let E = lsGet('nx_cad', []), tool = 'line', a = null, cur = null;
      const snap = (v) => g$('cad-snap').checked ? Math.round(v / 10) * 10 : Math.round(v);
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [snap((e.clientX - r.left) * cv.width / r.width), snap((e.clientY - r.top) * cv.height / r.height)]; };
      const shape = (s, col) => { x.strokeStyle = col; x.lineWidth = 1.5; x.beginPath(); if (s.t === 'line') { x.moveTo(s.a[0], s.a[1]); x.lineTo(s.b[0], s.b[1]); } else if (s.t === 'rect') x.rect(s.a[0], s.a[1], s.b[0] - s.a[0], s.b[1] - s.a[1]); else x.arc(s.a[0], s.a[1], Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), 0, Math.PI * 2); x.stroke(); };
      const draw = () => {
        x.fillStyle = '#0b1726'; x.fillRect(0, 0, cv.width, cv.height); x.strokeStyle = '#13283f'; x.lineWidth = 1;
        for (let i = 0; i < cv.width; i += 20) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, cv.height); x.stroke(); }
        for (let j = 0; j < cv.height; j += 20) { x.beginPath(); x.moveTo(0, j); x.lineTo(cv.width, j); x.stroke(); }
        E.forEach(s => shape(s, '#22d3ee')); if (cur) shape(cur, '#facc15');
      };
      const meas = (s) => s.t === 'line' ? 'L=' + Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]).toFixed(1) : s.t === 'rect' ? `W=${Math.abs(s.b[0] - s.a[0])} H=${Math.abs(s.b[1] - s.a[1])}` : 'R=' + Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]).toFixed(1);
      const st = (m) => g$('cad-st').textContent = `Tool: ${tool} • Entities: ${E.length}` + (m ? ' • ' + m : '');
      document.querySelectorAll('#wc [data-tool]').forEach(b => b.onclick = () => { tool = b.dataset.tool; document.querySelectorAll('#wc [data-tool]').forEach(z => z.classList.toggle('font-bold', z === b)); st(); });
      cv.onpointerdown = (e) => { a = pos(e); cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { const p = pos(e); if (a) { cur = { t: tool, a, b: p }; draw(); st(meas(cur)); } else st(`X=${p[0]} Y=${cv.height - p[1]}`); };
      cv.onpointerup = () => { if (cur && (cur.a[0] !== cur.b[0] || cur.a[1] !== cur.b[1])) { E.push(cur); lsSet('nx_cad', E); } a = null; cur = null; draw(); st(); };
      g$('cad-undo').onclick = () => { E.pop(); lsSet('nx_cad', E); draw(); st(); };
      g$('cad-clr').onclick = () => { if (E.length && confirm('Clear the drawing?')) { E = []; lsSet('nx_cad', E); draw(); st(); } };
      g$('cad-png').onclick = () => cv.toBlob(b => dl('nexus-cad.png', b));
      g$('cad-dxf').onclick = () => {
        const H = cv.height, L = (p, q) => `0\nLINE\n8\n0\n10\n${p[0]}\n20\n${H - p[1]}\n30\n0\n11\n${q[0]}\n21\n${H - q[1]}\n31\n0\n`;
        let s = '0\nSECTION\n2\nENTITIES\n';
        E.forEach(e => { if (e.t === 'line') s += L(e.a, e.b); else if (e.t === 'rect') { const p = [e.a, [e.b[0], e.a[1]], e.b, [e.a[0], e.b[1]]]; for (let i = 0; i < 4; i++) s += L(p[i], p[(i + 1) % 4]); } else s += `0\nCIRCLE\n8\n0\n10\n${e.a[0]}\n20\n${H - e.a[1]}\n30\n0\n40\n${Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]).toFixed(3)}\n`; });
        dl('nexus-cad.dxf', s + '0\nENDSEC\n0\nEOF\n', 'application/dxf'); xp(5, 'Exported a DXF drawing');
      };
      draw(); st();
    }
  };

  /* ---- maya / paint3d: rotating 3D wireframe editor ---- */
  const PRIMS = {
    cube: { v: [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]] },
    pyramid: { v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [0, 1, 0]], f: [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] },
    octa: { v: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], f: [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 3], [1, 3, 4], [1, 4, 2]] }
  };
  (function () { const v = [], f = [], N = 16, M = 8; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const u = i / N * Math.PI * 2, w = j / M * Math.PI * 2; v.push([(1 + 0.4 * Math.cos(w)) * Math.cos(u), 0.4 * Math.sin(w), (1 + 0.4 * Math.cos(w)) * Math.sin(u)]); f.push([i * M + j, ((i + 1) % N) * M + j, ((i + 1) % N) * M + (j + 1) % M, i * M + (j + 1) % M]); } PRIMS.torus = { v, f }; })();
  const app3d = (title, label, store, fill) => ({
    l: label, t: title,
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'>${Object.keys(PRIMS).map(k => `<button class='${btn}' data-add='${k}'>+ ${k}</button>`).join('')}
        <select id='m3-sel' class='border text-xs' aria-label='Selected object'></select><input type='color' id='m3-col' aria-label='Object color'/>
        <label>Size <input type='range' id='m3-sc' min='10' max='120' value='50' aria-label='Object size'/></label><button class='${btn}' id='m3-del'>Delete</button>
        <label class='flex items-center gap-1'><input type='checkbox' id='m3-spin' checked/> Spin</label><button class='${btn} font-bold' id='m3-obj'>Export OBJ</button></div>
      <canvas id='m3-cv' width='560' height='300' class='border w-full touch-none bg-slate-900 cursor-grab' aria-label='3D viewport. Drag to orbit.'></canvas>
      <div id='m3-st' class='text-[10px] font-mono text-slate-600'></div></div>`,
    mount() {
      const cv = g$('m3-cv'), x = cv.getContext('2d'); let O = lsGet(store, null) || [{ p: 'cube', c: fill ? '#ec4899' : '#22d3ee', s: 50, x: 0 }], sel = 0, ry = 0.6, rx = 0.4, raf = 0, drag = null;
      const save = () => lsSet(store, O);
      const opts = () => { g$('m3-sel').innerHTML = O.map((o, i) => `<option value='${i}' ${i === sel ? 'selected' : ''}>${i + 1}. ${o.p}</option>`).join(''); if (O[sel]) { g$('m3-col').value = O[sel].c; g$('m3-sc').value = O[sel].s; } };
      const proj = (p) => { let [a, b, c] = p; const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx); const x1 = a * cy - c * sy, z1 = a * sy + c * cy, y2 = b * cx - z1 * sx, z2 = b * sx + z1 * cx; const k = 320 / (z2 + 400); return [cv.width / 2 + x1 * k, cv.height / 2 - y2 * k, z2]; };
      const frame = () => {
        if (g$('m3-spin') && g$('m3-spin').checked && !drag) ry += 0.012;
        x.fillStyle = '#0f172a'; x.fillRect(0, 0, cv.width, cv.height);
        let faces = 0;
        O.forEach((o, oi) => { const m = PRIMS[o.p]; if (!m) return; const P = m.v.map(v => proj([v[0] * o.s + o.x, v[1] * o.s, v[2] * o.s]));
          const fl = m.f.map(f => ({ f, z: f.reduce((s, i) => s + P[i][2], 0) / f.length })).sort((a, b) => b.z - a.z);
          fl.forEach(({ f }) => { x.beginPath(); f.forEach((i, k) => k ? x.lineTo(P[i][0], P[i][1]) : x.moveTo(P[i][0], P[i][1])); x.closePath(); if (fill) { x.fillStyle = o.c + '99'; x.fill(); } x.strokeStyle = oi === sel ? '#facc15' : o.c; x.lineWidth = oi === sel ? 1.6 : 1; x.stroke(); faces++; }); });
        g$('m3-st').textContent = `Objects: ${O.length} • Faces: ${faces} • Drag to orbit • Selected: ${O[sel] ? O[sel].p : 'none'}`;
        raf = requestAnimationFrame(frame);
      };
      document.querySelectorAll('#wc [data-add]').forEach(b => b.onclick = () => { O.push({ p: b.dataset.add, c: g$('m3-col').value || '#22d3ee', s: 40, x: (O.length % 2 ? 1 : -1) * Math.ceil(O.length / 2) * 110 }); sel = O.length - 1; save(); opts(); });
      g$('m3-sel').onchange = (e) => { sel = +e.target.value; opts(); };
      g$('m3-col').oninput = (e) => { if (O[sel]) { O[sel].c = e.target.value; save(); } };
      g$('m3-sc').oninput = (e) => { if (O[sel]) { O[sel].s = +e.target.value; save(); } };
      g$('m3-del').onclick = () => { O.splice(sel, 1); sel = Math.max(0, sel - 1); save(); opts(); };
      g$('m3-obj').onclick = () => { let s = '# Nexus 3D export\n', base = 1; O.forEach((o, n) => { const m = PRIMS[o.p]; s += `o ${o.p}_${n + 1}\n`; m.v.forEach(v => s += `v ${(v[0] * o.s + o.x).toFixed(3)} ${(v[1] * o.s).toFixed(3)} ${(v[2] * o.s).toFixed(3)}\n`); m.f.forEach(f => s += 'f ' + f.map(i => i + base).join(' ') + '\n'); base += m.v.length; }); dl('nexus-model.obj', s); xp(5, 'Exported a 3D model'); };
      cv.onpointerdown = (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (!drag) return; ry += (e.clientX - drag[0]) * 0.01; rx += (e.clientY - drag[1]) * 0.01; drag = [e.clientX, e.clientY]; };
      cv.onpointerup = () => { drag = null; };
      opts(); frame(); setCl(() => cancelAnimationFrame(raf));
    }
  });
  if (!APPS.maya) APPS.maya = app3d('Nexus 3D Modeler', 'Nexus 3D', 'nx_3d_maya', false);
  if (!APPS.paint3d) APPS.paint3d = app3d('Nexus 3D Paint', '3D Paint', 'nx_3d_paint', true);

  /* ---- godot: 2D physics scene toy ---- */
  if (!APPS.godot) APPS.godot = {
    l: 'Nexus Engine', t: 'Nexus Engine 2D Scene Editor',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><button class='${btn}' data-sp='ball'>+ Ball</button><button class='${btn}' data-sp='box'>+ Box</button><button class='${btn} font-bold' id='gd2-play'>⏸ Pause</button><label class='flex items-center gap-1'>Gravity <input type='range' id='gd2-g' min='0' max='60' value='25' aria-label='Gravity'/></label><button class='${btn}' id='gd2-clr'>Clear</button><button class='${btn}' id='gd2-exp'>Export scene JSON</button></div>
      <canvas id='gd2-cv' width='560' height='300' class='border w-full bg-slate-800 cursor-pointer' aria-label='Scene. Click to spawn.'></canvas>
      <div id='gd2-st' class='text-[10px] font-mono text-slate-600'></div></div>`,
    mount() {
      const cv = g$('gd2-cv'), x = cv.getContext('2d'); let B = [], play = true, raf = 0, last = performance.now(), kind = 'ball', fps = 60;
      const spawn = (px, py, k) => { B.push({ k: k || kind, x: px, y: py, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 4, r: 10 + Math.random() * 12, c: `hsl(${Math.random() * 360},80%,60%)` }); if (B.length > 120) B.shift(); };
      for (let i = 0; i < 6; i++) spawn(60 + i * 80, 40, i % 2 ? 'box' : 'ball');
      const step = (t) => {
        const dt = Math.min(0.05, (t - last) / 1000); last = t; fps = fps * 0.9 + (1 / Math.max(dt, 0.001)) * 0.1;
        if (play) { const gr = +g$('gd2-g').value; B.forEach(b => { b.vy += gr * dt; b.x += b.vx; b.y += b.vy; if (b.y + b.r > cv.height) { b.y = cv.height - b.r; b.vy *= -0.7; b.vx *= 0.98; } if (b.y - b.r < 0) { b.y = b.r; b.vy *= -0.7; } if (b.x - b.r < 0 || b.x + b.r > cv.width) { b.vx *= -0.8; b.x = Math.max(b.r, Math.min(cv.width - b.r, b.x)); } }); }
        x.fillStyle = '#1e293b'; x.fillRect(0, 0, cv.width, cv.height);
        B.forEach(b => { x.fillStyle = b.c; if (b.k === 'box') x.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); else { x.beginPath(); x.arc(b.x, b.y, b.r, 0, Math.PI * 2); x.fill(); } });
        g$('gd2-st').textContent = `Nodes: ${B.length} • ${play ? 'Running' : 'Paused'} • ~${Math.round(fps)} FPS • Click canvas to spawn a ${kind}`;
        raf = requestAnimationFrame(step);
      };
      cv.onclick = (e) => { const r = cv.getBoundingClientRect(); spawn((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height); };
      document.querySelectorAll('#wc [data-sp]').forEach(b => b.onclick = () => { kind = b.dataset.sp; spawn(Math.random() * cv.width, 30); });
      g$('gd2-play').onclick = () => { play = !play; g$('gd2-play').textContent = play ? '⏸ Pause' : '▶ Play'; };
      g$('gd2-clr').onclick = () => { B = []; };
      g$('gd2-exp').onclick = () => dl('scene.json', JSON.stringify({ nodes: B.map(b => ({ type: b.k, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), color: b.c })) }, null, 2), 'application/json');
      raf = requestAnimationFrame(step); setCl(() => cancelAnimationFrame(raf));
    }
  };

  /* ---- ue3: 3D viewport driven by the existing UE3_ENGINE renderer ---- */
  if (!APPS.ue3) APPS.ue3 = {
    l: 'Nexus Engine 3', t: 'Nexus Engine 3 Viewport',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><button class='xo px-2 py-0.5 text-xs font-bold rounded bg-indigo-800 text-white' id='ue3-btn-lite'>⚡ Full</button>
        ${['gundam', 'crate', 'walker', 'jet'].map(k => `<button class='${btn}' data-ue='${k}'>+ ${k}</button>`).join('')}
        <select id='ue3-vm' class='border text-xs' aria-label='View mode'><option value='lit'>Lit</option><option value='unlit'>Unlit</option><option value='wireframe'>Wireframe</option></select>
        <label class='flex items-center gap-1'><input type='checkbox' id='ue3-orb' checked/> Orbit</label><button class='${btn}' id='ue3-png'>PNG</button><button class='${btn}' id='ue3-obj'>OBJ</button></div>
      <canvas id='ue3-canvas' width='560' height='300' class='border w-full bg-slate-900' aria-label='3D viewport'></canvas>
      <div id='ue3-status-txt' class='text-[10px] font-mono text-slate-600'>Full shading</div></div>`,
    mount() {
      if (typeof UE3_ENGINE === 'undefined') { g$('ue3-status-txt').textContent = 'Renderer module not loaded in this build.'; return; }
      const E = UE3_ENGINE, safe = (f) => { try { f(); } catch (e) { g$('ue3-status-txt') && (g$('ue3-status-txt').textContent = 'Renderer error: ' + e.message); } };
      g$('ue3-btn-lite').onclick = () => safe(() => E.setLite(!E.isLite));
      document.querySelectorAll('#wc [data-ue]').forEach(b => b.onclick = () => safe(() => E.spawn(b.dataset.ue)));
      g$('ue3-vm').value = E.viewMode || 'lit';
      g$('ue3-vm').onchange = (e) => safe(() => { E.viewMode = e.target.value; E.render(); });
      g$('ue3-orb').onchange = (e) => { E.autoOrbit = e.target.checked; };
      g$('ue3-png').onclick = () => safe(() => E.exportPNG());
      g$('ue3-obj').onclick = () => safe(() => E.exportOBJ());
      const cv = g$('ue3-canvas'); let d = null;
      cv.onpointerdown = (e) => { d = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => { if (!d) return; E.rotY += (e.clientX - d[0]) * 0.01; E.rotX += (e.clientY - d[1]) * 0.01; d = [e.clientX, e.clientY]; };
      cv.onpointerup = () => { d = null; };
      safe(() => E.startLoop()); setCl(() => { try { E.stopLoop(); } catch (_) {} });
    }
  };

  /* ---------------------------------------------------------------
     Binary inspectors (zip / PE / ELF / SFO / PKG / ISO) — read only
     --------------------------------------------------------------- */
  const readFile = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(new Uint8Array(r.result)); r.onerror = () => rej(r.error); r.readAsArrayBuffer(f); });
  const u16 = (b, o) => b[o] | (b[o + 1] << 8), u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
  const str = (b, o, n) => { let s = ''; for (let i = o; i < o + n && i < b.length && b[i]; i++) s += String.fromCharCode(b[i]); return s; };
  const fmtB = (n) => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB';
  const zipEntries = (b) => {
    let e = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (u32(b, i) === 0x06054b50) { e = i; break; }
    if (e < 0) return null;
    const n = u16(b, e + 10); let o = u32(b, e + 16); const out = [];
    for (let k = 0; k < n && o + 46 <= b.length; k++) { if (u32(b, o) !== 0x02014b50) break; const nl = u16(b, o + 28), el = u16(b, o + 30), cl2 = u16(b, o + 32); out.push({ name: str(b, o + 46, nl), method: u16(b, o + 10), csize: u32(b, o + 20), size: u32(b, o + 24), off: u32(b, o + 42) }); o += 46 + nl + el + cl2; }
    return out;
  };
  const zipRead = async (b, en) => {
    const lo = en.off; if (u32(b, lo) !== 0x04034b50) throw new Error('bad local header');
    const st = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28), raw = b.subarray(st, st + en.csize);
    if (en.method === 0) return raw;
    if (en.method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('compression not supported here');
    const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  };
  const dexInfo = (d) => str(d, 0, 3) === 'dex' ? `DEX v${str(d, 4, 3)} • strings ${u32(d, 56)} • types ${u32(d, 64)} • methods ${u32(d, 88)} • classes ${u32(d, 96)} • ${fmtB(u32(d, 32))}` : 'not a DEX file';
  const inspect = async (b, name) => {
    const L = [`File: ${name} (${fmtB(b.length)})`];
    if (b[0] === 0x4d && b[1] === 0x5a) {
      const pe = u32(b, 0x3c);
      if (u32(b, pe) === 0x4550) { const m = u16(b, pe + 4), ns = u16(b, pe + 6), ts = u32(b, pe + 8), oh = pe + 24, mg = u16(b, oh), sub = u16(b, oh + (mg === 0x20b ? 68 : 68)); L.push('Format: PE executable (' + (mg === 0x20b ? 'PE32+ 64-bit' : 'PE32 32-bit') + ')', 'Machine: ' + ({ 0x14c: 'x86', 0x8664: 'x64', 0xaa64: 'ARM64', 0x1c0: 'ARM' }[m] || '0x' + m.toString(16)), 'Sections: ' + ns, 'Linked: ' + new Date(ts * 1000).toISOString().slice(0, 10), 'Subsystem: ' + ({ 2: 'GUI', 3: 'Console' }[sub] || sub));
        const so = oh + u16(b, pe + 20); for (let i = 0; i < ns && i < 24; i++) { const s = so + i * 40; L.push(`  ${str(b, s, 8).padEnd(8)} vsize ${fmtB(u32(b, s + 8))} raw ${fmtB(u32(b, s + 16))}`); } }
      else L.push('Format: DOS MZ executable');
    } else if (b[0] === 0x7f && str(b, 1, 3) === 'ELF') L.push('Format: ELF ' + (b[4] === 2 ? '64-bit' : '32-bit') + (b[5] === 2 ? ' big-endian' : ' little-endian'), 'Machine id: ' + (b[5] === 2 ? (b[18] << 8 | b[19]) : u16(b, 18)) + ' (e.g. 21 = PowerPC64, 40 = ARM, 62 = x86-64)');
    else if (b[0] === 0x7f && str(b, 1, 3) === 'PKG') L.push('Format: console PKG package', 'Content ID: ' + str(b, 0x30, 36), 'Declared size: ' + fmtB(u32(b, 0x1c)));
    else if (b[0] === 0 && str(b, 1, 3) === 'PSF') {
      const kt = u32(b, 8), dt = u32(b, 12), n = u32(b, 16); L.push('Format: PARAM.SFO (' + n + ' keys)');
      for (let i = 0; i < n && i < 64; i++) { const e = 20 + i * 16, k = str(b, kt + u16(b, e), 64), fm = u16(b, e + 2), len = u32(b, e + 4), off = dt + u32(b, e + 12); L.push(`  ${k} = ${fm === 0x0404 ? u32(b, off) : str(b, off, len)}`); }
    } else if (b.length > 0x8006 && str(b, 0x8001, 5) === 'CD001') L.push('Format: ISO 9660 disc image', 'Volume: ' + str(b, 0x8028, 32).trim(), 'Blocks: ' + u32(b, 0x8050));
    else if (u32(b, 0) === 0x04034b50 || zipEntries(b)) {
      const E = zipEntries(b) || []; L.push('Format: ZIP container (' + E.length + ' entries)' + (E.some(e => e.name === 'AndroidManifest.xml') ? ' — mobile app package (AndroidManifest.xml found)' : ''));
      E.slice(0, 200).forEach(e => L.push(`  ${fmtB(e.size).padStart(10)}  ${e.name}`));
      const dx = E.find(e => /^classes\d*\.dex$/.test(e.name)); if (dx) { try { L.push('classes.dex: ' + dexInfo(await zipRead(b, dx))); } catch (er) { L.push('classes.dex: could not unpack (' + er.message + ')'); } }
    } else if (str(b, 0, 4) === '%PDF') L.push('Format: PDF document ' + str(b, 5, 3));
    else if (b[0] === 0x89 && str(b, 1, 3) === 'PNG') L.push('Format: PNG image ' + ((b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0) + 'x' + ((b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0));
    else if (str(b, 0, 3) === 'dex') L.push(dexInfo(b));
    else L.push('Format: unknown. First bytes: ' + Array.from(b.subarray(0, 16)).map(v => v.toString(16).padStart(2, '0')).join(' '));
    return L.join('\n');
  };
  const inspectorApp = (title, label, accept, note, extra) => ({
    l: label, t: title,
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><label class='${btn} font-bold cursor-pointer'>Choose file<input type='file' id='bi-f' accept='${accept}' class='hidden'/></label><button class='${btn}' id='bi-dl'>Save report</button>${extra || ''}</div>
      <div class='text-[10px] text-slate-600 bg-amber-50 border border-amber-200 rounded p-1'>${note}</div>
      <pre id='bi-out' class='h-56 overflow-auto p-1 bg-slate-900 text-emerald-200 text-[11px] font-mono whitespace-pre-wrap'>No file loaded. Files are read locally and never uploaded.</pre></div>`,
    mount() {
      g$('bi-f').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; g$('bi-out').textContent = 'Reading ' + f.name + '...'; try { const r = await inspect(await readFile(f), f.name); g$('bi-out').textContent = r; lsSet('nx_bi_last', r.slice(0, 20000)); say('Analysed ' + f.name); xp(5, 'Inspected a binary file'); } catch (er) { g$('bi-out').textContent = 'Could not read file: ' + (er && er.message || er); } };
      g$('bi-dl').onclick = () => dl('inspection.txt', g$('bi-out').textContent);
      if (this.after) this.after();
    }
  });
  const biLog = (t) => { const o = g$('bi-out'); if (o) o.textContent = t + '\n\n' + o.textContent; };

  if (!APPS.apkdec) APPS.apkdec = inspectorApp('Nexus APK Inspector', 'APK Inspector', '.apk,.zip,.jar,.aab,.dex',
    'Lists every entry in an APK/ZIP and reads the classes.dex header (counts of strings, types, methods, classes). It does not decompile code.',
    `<button class='${btn}' id='apk-tab-files'>Files</button><button class='${btn}' id='apk-tab-ai'>About</button>`);
  if (APPS.apkdec && !APPS.apkdec.after && APPS.apkdec.t === 'Nexus APK Inspector') APPS.apkdec.after = function () { g$('apk-tab-files').onclick = () => window.apkSwitchTab('files'); g$('apk-tab-ai').onclick = () => window.apkSwitchTab('ai'); };
  if (typeof window.apkSwitchTab !== 'function') window.apkSwitchTab = function (t) {
    if (t === 'files') { const l = lsGet('nx_bi_last', ''); if (l && g$('bi-out')) g$('bi-out').textContent = l; return; }
    biLog('About: this inspector reads ZIP central directories and DEX headers in your browser. Source-level decompiling and AI analysis are not available here.');
  };
  if (typeof window.apkRunPsCmd !== 'function') window.apkRunPsCmd = function (cmd) { biLog('> ' + cmd + '\nSmali disassembly is not available in the browser. Load an APK to see its entries and DEX header summary instead.'); };

  if (!APPS.winlator) APPS.winlator = inspectorApp('Nexus Win Runner (Inspector)', 'Win Runner', '.exe,.dll,.iso,.zip',
    'Reads Windows executables (PE headers, sections) and ISO volume info. Running Windows programs is not possible inside a web page, so this tool inspects only.',
    `<button class='${btn}' id='wl-save'>Save state</button><button class='${btn}' id='wl-load'>Load state</button>`);
  if (APPS.winlator && APPS.winlator.t === 'Nexus Win Runner (Inspector)') APPS.winlator.after = function () { g$('wl-save').onclick = () => window.winlatorAction('save'); g$('wl-load').onclick = () => window.winlatorAction('load'); };
  if (typeof window.winlatorAction !== 'function') window.winlatorAction = function (a) {
    const o = g$('bi-out');
    if (a === 'save') { if (o) { lsSet('nx_wl_state', o.textContent.slice(0, 20000)); biLog('State saved to this browser.'); } return; }
    if (a === 'load') { const s = lsGet('nx_wl_state', ''); if (o) o.textContent = s || 'No saved state yet.'; return; }
    biLog('Running Windows programs is not available in the browser. Choose a file to inspect its headers instead.');
  };

  if (!APPS.ps3homebrew) APPS.ps3homebrew = inspectorApp('Nexus Homebrew Inspector', 'Homebrew', '.pkg,.sfo,.elf,.self,.iso,.bin,.zip',
    'Reads PARAM.SFO keys (title, IDs), PKG content IDs, ELF and ISO headers. Live gamepad readout below for key mapping. Nothing is installed or run.',
    `<button class='${btn}' id='hb-pad'>🎮 Gamepad readout</button>`);
  if (APPS.ps3homebrew && APPS.ps3homebrew.t === 'Nexus Homebrew Inspector') APPS.ps3homebrew.after = function () {
    let raf = 0;
    g$('hb-pad').onclick = () => {
      cancelAnimationFrame(raf);
      const tick = () => { const o = g$('bi-out'); if (!o) return; const pads = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter(Boolean);
        o.textContent = pads.length ? pads.map(p => `Pad ${p.index}: ${p.id}\n  Buttons pressed: ${p.buttons.map((b, i) => b.pressed ? i : null).filter(v => v !== null).join(', ') || 'none'}\n  Axes: ${p.axes.map(a => a.toFixed(2)).join('  ')}`).join('\n') : 'No gamepad detected. Connect one and press any button.';
        raf = requestAnimationFrame(tick); };
      tick(); setCl(() => cancelAnimationFrame(raf));
    };
  };

  /* ---- android_ide: web-app builder with live preview ---- */
  if (!APPS.android_ide) APPS.android_ide = {
    l: 'App Builder', t: 'Nexus Mobile App Builder',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='flex flex-wrap gap-1 items-center'><input id='ai-name' class='border px-1 w-32' value='NexusApp' aria-label='App name'/><button class='${btn} font-bold bg-emerald-100' id='ai-run'>▶ Preview</button><button class='${btn}' id='ai-save'>Save</button><button class='${btn}' id='ai-dl'>Download .html</button><button class='${btn}' id='ai-man'>Download manifest.json</button></div>
      <div class='text-[10px] text-slate-600'>Builds an installable web app (HTML + manifest), not an APK. Preview runs in a sandboxed frame.</div>
      <div class='grid grid-cols-1 sm:grid-cols-2 gap-1'><textarea id='ai-src' class='h-60 border p-1 font-mono text-[11px]' spellcheck='false' aria-label='App HTML'></textarea>
      <div class='flex justify-center bg-slate-200 rounded p-1'><div class='w-[200px] h-[236px] border-4 border-slate-800 rounded-xl overflow-hidden bg-white' id='ai-phone'></div></div></div></div>`,
    mount() {
      const src = g$('ai-src');
      src.value = lsGet('nx_appbuilder', `<h2 style="font-family:sans-serif;color:#1e3a8a">Nexus Tracker</h2>\n<button onclick="n.textContent=++c" style="font-size:20px">Tap</button>\n<p>Taps: <b id="n">0</b></p>\n<script>var c=0</` + `script>`);
      const doc = () => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(g$('ai-name').value)}</title><link rel="manifest" href="manifest.json"></head><body>${src.value}</body></html>`;
      g$('ai-run').onclick = () => { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.title = 'App preview'; f.className = 'w-full h-full border-0'; f.srcdoc = doc(); const p = g$('ai-phone'); p.innerHTML = ''; p.appendChild(f); setTimeout(() => { if (!p.querySelector('iframe')) p.innerHTML = "<div class='p-2 text-[10px]'>Preview frame was blocked on this page. Use Download .html to test it.</div>"; }, 300); xp(5, 'Previewed a mobile app'); };
      g$('ai-save').onclick = () => lsSet('nx_appbuilder', src.value);
      g$('ai-dl').onclick = () => dl((g$('ai-name').value || 'app').replace(/\W+/g, '') + '.html', doc(), 'text/html');
      g$('ai-man').onclick = () => dl('manifest.json', JSON.stringify({ name: g$('ai-name').value, short_name: g$('ai-name').value.slice(0, 12), start_url: './' + (g$('ai-name').value || 'app').replace(/\W+/g, '') + '.html', display: 'standalone', background_color: '#ffffff', theme_color: '#1e3a8a', icons: [] }, null, 2), 'application/json');
    }
  };

  /* ---- appmaker: template app generator ---- */
  if (!APPS.appmaker) APPS.appmaker = {
    l: 'App Maker', t: 'Nexus App Maker',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div class='grid grid-cols-2 gap-1'><label>App name<input id='am-n' class='border px-1 w-full' value='Shipment Checklist'/></label><label>Theme color<input id='am-c' type='color' value='#1e3a8a' class='w-full'/></label>
      <label>Template<select id='am-t' class='border w-full'><option value='list'>Checklist</option><option value='counter'>Counter</option><option value='notes'>Notes</option></select></label><label>Items (one per line)<textarea id='am-i' class='border w-full h-12'>Scan pallet\nVerify labels\nLoad truck</textarea></label></div>
      <div class='flex gap-1'><button class='${btn} font-bold' id='am-go'>Generate + download</button><span id='am-st' class='text-[10px] text-slate-600 self-center'>Makes one self-contained HTML app that saves its data on the device. It does not produce .exe or console packages.</span></div>
      <pre id='am-pv' class='h-40 overflow-auto p-1 bg-slate-100 border text-[10px] font-mono whitespace-pre-wrap'></pre></div>`,
    mount() {
      const gen = () => {
        const n = g$('am-n').value || 'App', c = g$('am-c').value, t = g$('am-t').value, items = g$('am-i').value.split('\n').map(s => s.trim()).filter(Boolean), key = 'app_' + n.replace(/\W+/g, '_');
        const body = t === 'list' ? `<ul id="l"></ul><script>var K=${JSON.stringify(key)},I=${JSON.stringify(items)},S=JSON.parse(localStorage.getItem(K)||"{}");l.innerHTML=I.map(function(x,i){return '<li><label><input type="checkbox" data-i="'+i+'"'+(S[i]?' checked':'')+'> '+x.replace(/</g,'&lt;')+'</label></li>'}).join('');l.onchange=function(e){S[e.target.dataset.i]=e.target.checked;localStorage.setItem(K,JSON.stringify(S))}</` + `script>`
          : t === 'counter' ? `<p style="font-size:48px" id="v">0</p><button id="b" style="font-size:24px">+1</button> <button id="r">Reset</button><script>var K=${JSON.stringify(key)},v0=+localStorage.getItem(K)||0;v.textContent=v0;b.onclick=function(){localStorage.setItem(K,++v0);v.textContent=v0};r.onclick=function(){v0=0;localStorage.setItem(K,0);v.textContent=0}</` + `script>`
          : `<textarea id="t" style="width:100%;height:60vh"></textarea><script>var K=${JSON.stringify(key)};t.value=localStorage.getItem(K)||${JSON.stringify(items.join('\n'))};t.oninput=function(){localStorage.setItem(K,t.value)}</` + `script>`;
        return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(n)}</title><style>body{font-family:sans-serif;margin:0}h1{background:${c};color:#fff;margin:0;padding:12px;font-size:20px}main{padding:12px}</style></head><body><h1>${esc(n)}</h1><main>${body}</main></body></html>`;
      };
      const pv = () => { g$('am-pv').textContent = gen(); };
      ['am-n', 'am-c', 'am-t', 'am-i'].forEach(i => g$(i).oninput = pv); g$('am-t').onchange = pv;
      g$('am-go').onclick = () => { dl((g$('am-n').value || 'app').replace(/\W+/g, '_') + '.html', gen(), 'text/html'); g$('am-st').textContent = 'Downloaded. Open the file on any phone or PC.'; xp(10, 'Generated an app'); };
      pv();
    }
  };

  /* ---- boot_sd: storage partition view ---- */
  if (!APPS.boot_sd) APPS.boot_sd = {
    l: 'SD Partitions', t: 'Nexus Storage Partitions',
    h: `<div class='flex flex-col gap-1 text-xs text-slate-900'>
      <div id='sd-bar' class='flex h-6 rounded overflow-hidden border bg-slate-200' aria-label='Storage usage by partition'></div>
      <div id='sd-sum' class='text-[10px] font-mono text-slate-700'></div>
      <div class='flex gap-1'><button class='${btn}' id='sd-ref'>Refresh</button><button class='${btn}' id='sd-bak'>Backup JSON</button><label class='${btn} cursor-pointer'>Restore<input type='file' id='sd-res' accept='.json' class='hidden'/></label></div>
      <div id='sd-tbl' class='h-52 overflow-auto border bg-white'></div></div>`,
    mount() {
      const COLS = { SYS: '#2563eb', APPS: '#059669', USER: '#d97706', OTHER: '#64748b' };
      const part = (k) => /^(xp4_|nx_variant)/.test(k) ? 'SYS' : /^(nx_|of_)/.test(k) ? 'APPS' : /^(app_|xp4_dueldex)/.test(k) ? 'USER' : 'OTHER';
      const render = async () => {
        const rows = []; let tot = 0; const P = { SYS: 0, APPS: 0, USER: 0, OTHER: 0 };
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k) || '', sz = (k.length + v.length) * 2; rows.push({ k, sz, p: part(k) }); P[part(k)] += sz; tot += sz; } } catch (_) {}
        const cap = 5 * 1024 * 1024;
        g$('sd-bar').innerHTML = Object.keys(P).map(p => `<div title='${p}: ${fmtB(P[p])}' style='width:${Math.max(P[p] ? 1 : 0, P[p] / cap * 100)}%;background:${COLS[p]}'></div>`).join('');
        let est = ''; try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); est = ` • Origin quota: ${fmtB(e.usage || 0)} of ${fmtB(e.quota || 0)}`; } } catch (_) {}
        g$('sd-sum').innerHTML = Object.keys(P).map(p => `<span style='color:${COLS[p]}'>■</span> ${p} ${fmtB(P[p])}`).join('  ') + `<br>Local storage: ${fmtB(tot)} of ~5 MB${est}`;
        rows.sort((a, b) => b.sz - a.sz);
        g$('sd-tbl').innerHTML = `<table class='w-full text-[11px]'><tr class='bg-slate-200'><th class='text-left px-1'>Key</th><th>Partition</th><th>Size</th><th></th></tr>` + rows.map(r => `<tr class='border-b'><td class='px-1 font-mono break-all'>${esc(r.k)}</td><td class='text-center'>${r.p}</td><td class='text-right px-1'>${fmtB(r.sz)}</td><td><button class='text-red-600 px-1' data-k='${esc(r.k)}' aria-label='Delete ${esc(r.k)}'>✕</button></td></tr>`).join('') + '</table>';
        g$('sd-tbl').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (confirm('Delete "' + b.dataset.k + '"? This erases that saved data.')) { try { localStorage.removeItem(b.dataset.k); } catch (_) {} render(); } });
      };
      g$('sd-ref').onclick = render;
      g$('sd-bak').onclick = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } } catch (_) {} dl('nexus-storage-backup.json', JSON.stringify(o, null, 1), 'application/json'); };
      g$('sd-res').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!confirm('Restore ' + Object.keys(o).length + ' keys? Existing keys with the same names are overwritten.')) return; Object.entries(o).forEach(([k, v]) => { try { localStorage.setItem(k, String(v)); } catch (_) {} }); render(); } catch (_) { alert('That file is not a valid backup.'); } };
      render();
    }
  };
})();

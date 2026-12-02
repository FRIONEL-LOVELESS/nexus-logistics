// ===== Nexus distros module: Dragora, Ubuntu, Steam Engine, Godot Engine =====
// Loads after kimbacat.js. Overrides APPS.godot (the older 2D physics toy is kept as APPS.godot_physics).
(function () {
  const g$ = (id) => document.getElementById(id);
  const say = (t) => { try { A11Y.say(t); } catch (_) {} };
  const xp = (n, why) => { try { if (A11Y.gundam) A11Y.gundam.addXP(n, why); } catch (_) {} };
  const beep = (f, d, tp, v) => { try { M_.t(f, d || 0.06, tp || 'square', v || 0.02); } catch (_) {} };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&' + 'amp;', '<': '&' + 'lt;', '>': '&' + 'gt;', '"': '&' + 'quot;', "'": '&' + '#39;' }[c]));
  const addCleanup = (fn) => { const prev = cl; cl = () => { try { fn(); } catch (_) {} if (prev) { try { prev(); } catch (_) {} } }; };
  const dl = (name, data, mime) => {
    try {
      const b = new Blob([data], { type: mime || 'text/plain' });
      const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(u); } catch (_) {} }, 3000);
    } catch (_) { alert('Download is not available in this browser.'); }
  };
  const getJSON = async (url, ms) => {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = setTimeout(() => { try { ctl && ctl.abort(); } catch (_) {} }, ms || 12000);
    try { const r = await fetch(url, ctl ? { signal: ctl.signal } : {}); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(t); }
  };
  const SCRIPTS = {};
  const loadScript = (src) => SCRIPTS[src] || (SCRIPTS[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    const to = setTimeout(() => { delete SCRIPTS[src]; rej(new Error('timed out')); }, 60000);
    s.onload = () => { clearTimeout(to); res(); };
    s.onerror = () => { clearTimeout(to); delete SCRIPTS[src]; rej(new Error('could not download ' + src.split('/').pop())); };
    document.head.appendChild(s);
  }));
  // Shared Python runtime (Pyodide). Reuses an already-loaded loader from another module if present.
  const loadPy = () => window.NX_PYODIDE || (window.NX_PYODIDE = (async () => {
    if (typeof window.loadPyodide !== 'function') await loadScript('https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js');
    return await window.loadPyodide();
  })().catch(e => { window.NX_PYODIDE = null; throw e; }));

  // Tiny terminal widget: output div + input line, with history.
  const mkTerm = (outId, inId, onLine) => {
    const out = g$(outId), inp = g$(inId), hist = []; let hi = 0;
    const print = (txt, color) => {
      if (!out) return;
      const d = document.createElement('div'); d.style.whiteSpace = 'pre-wrap'; d.style.wordBreak = 'break-word';
      if (color) d.style.color = color; d.textContent = txt; out.appendChild(d);
      while (out.childNodes.length > 600) out.removeChild(out.firstChild);
      out.scrollTop = out.scrollHeight;
    };
    if (inp) inp.onkeydown = (e) => {
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; if (v.trim()) { hist.push(v); hi = hist.length; } try { onLine(v); } catch (er) { print(String(er && er.message || er), '#f87171'); } }
      else if (e.key === 'ArrowUp') { if (hi > 0) { hi--; inp.value = hist[hi] || ''; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') { if (hi < hist.length) { hi++; inp.value = hist[hi] || ''; } e.preventDefault(); }
      else if (e.key === 'l' && e.ctrlKey) { out.innerHTML = ''; e.preventDefault(); }
    };
    return { print, clear: () => { if (out) out.innerHTML = ''; }, focus: () => { try { inp && inp.focus(); } catch (_) {} } };
  };
  // Python REPL glue shared by the Ubuntu terminal
  const pyRun = async (src, print) => {
    const py = await loadPy();
    py.setStdout({ batched: s => print(s, '#e5e7eb') });
    py.setStderr({ batched: s => print(s, '#f87171') });
    try {
      py.globals.set('__nx_src', src);
      await py.runPythonAsync("exec(compile(__nx_src, '<stdin>', 'single'))");
    } catch (e) {
      const m = String(e && e.message || e).trim().split('\n'); print(m[m.length - 1], '#f87171');
    }
  };

  /* =====================================================================
     1) DRAGORA GNU/Linux-Libre
     ===================================================================== */
  // Simulated repository (sample data, not the live Dragora package tree).
  const DG_PKGS = [
    ['linux-libre', 'kernel', 'Linux-libre kernel: Linux with non-free blobs removed'],
    ['musl', 'libs', 'Lightweight, standards-conforming C library'],
    ['libressl', 'libs', 'TLS/crypto stack forked from OpenSSL by OpenBSD'],
    ['mksh', 'shells', 'MirBSD Korn Shell, a small POSIX shell'],
    ['bash', 'shells', 'GNU Bourne-Again SHell'],
    ['coreutils', 'base', 'GNU core utilities (ls, cp, mv, ...)'],
    ['sysvinit', 'base', 'SysV-style init (used since Dragora 3.0 Beta 2)'],
    ['perp', 'base', 'Persistent process supervisor for system daemons'],
    ['scron', 'base', 'Simple cron daemon'],
    ['pkgconf', 'devel', 'pkg-config compatible library metadata tool'],
    ['gcc', 'devel', 'GNU Compiler Collection'],
    ['binutils', 'devel', 'GNU assembler, linker and binary tools'],
    ['make', 'devel', 'GNU Make build tool'],
    ['qi', 'base', 'Dragora package manager (install, remove, upgrade, build)'],
    ['graft', 'base', 'Manages packages under a single directory hierarchy via symlinks'],
    ['tde', 'desktop', 'Trinity Desktop Environment'],
    ['dwm', 'desktop', 'Dynamic window manager from suckless.org'],
    ['twm', 'desktop', 'Tab Window Manager for X11'],
    ['xorg-server', 'desktop', 'X Window System display server'],
    ['emacs', 'editors', 'GNU Emacs, the extensible editor'],
    ['nano', 'editors', 'GNU nano, small terminal text editor'],
    ['lynx', 'net', 'Text-mode web browser'],
    ['wget', 'net', 'GNU Wget network downloader'],
    ['openssh', 'net', 'Secure shell client and server'],
    ['gimp', 'graphics', 'GNU Image Manipulation Program'],
    ['lzip', 'base', 'Lossless compressor; Dragora packages are .tlz (tar.lz)']
  ];
  const DG_BASE = ['linux-libre', 'musl', 'mksh', 'coreutils', 'sysvinit', 'perp', 'qi', 'graft', 'lzip'];
  const dgState = () => lsGet('nx_dragora_pkgs', DG_BASE.slice());
  let dgTerm = null, dgSel = '';
  const dgPkg = (n) => DG_PKGS.find(p => p[0] === n);
  window.dgRenderPkgs = function () {
    const box = g$('dg-pkgs'); if (!box) return;
    const q = ((g$('dg-q') || {}).value || '').toLowerCase(), cat = (g$('dg-cat') || {}).value || '';
    const inst = dgState();
    const rows = DG_PKGS.filter(p => (!cat || p[1] === cat) && (!q || (p[0] + ' ' + p[2]).toLowerCase().indexOf(q) >= 0));
    box.innerHTML = rows.map(p => {
      const on = inst.indexOf(p[0]) >= 0;
      return "<div class='flex items-center gap-2 px-2 py-1 border-b border-[#3a2a4a] hover:bg-[#2a1d36]'><span class='w-4'>" + (on ? '✔' : '·') + "</span><b class='w-24 font-mono text-[#f0c674]'>" + esc(p[0]) + "</b><span class='w-16 text-[10px] text-[#b294bb]'>" + p[1] + "</span><span class='flex-1 text-[11px] text-slate-300'>" + esc(p[2]) + "</span><button class='px-2 py-0.5 rounded text-[10px] font-bold " + (on ? 'bg-red-800' : 'bg-[#6b3fa0]') + " text-white' onclick='dgToggle(\"" + p[0] + "\")'>" + (on ? 'Remove' : 'Install') + "</button></div>";
    }).join('') || "<div class='p-2 text-slate-400'>No packages match.</div>";
    const c = g$('dg-count'); if (c) c.textContent = inst.length + ' installed / ' + DG_PKGS.length + ' in simulated repo';
  };
  const dgInstall = (n, print) => {
    const p = dgPkg(n); if (!p) { print('qi: ' + n + ': package not found in local repository', '#f87171'); return false; }
    const s = dgState(); if (s.indexOf(n) >= 0) { print('qi: ' + n + ' is already installed', '#fbbf24'); return false; }
    print('Installing ' + n + '.tlz ...', '#8abeb7'); print('  -> Decompressing into /usr/pkg/' + n); print('  -> graft -i ' + n + ' (linking into /usr)');
    s.push(n); lsSet('nx_dragora_pkgs', s); xp(5, 'Dragora: installed ' + n); beep([660, 880]); return true;
  };
  const dgRemove = (n, print) => {
    const s = dgState(), i = s.indexOf(n);
    if (i < 0) { print('qi: ' + n + ' is not installed', '#f87171'); return false; }
    if (n === 'qi' || n === 'linux-libre' || n === 'musl') { print('qi: refusing to remove essential package ' + n, '#f87171'); return false; }
    print('Removing ' + n + ' ...', '#8abeb7'); print('  -> graft -d ' + n + ' (unlinking from /usr)'); print('  -> rm -rf /usr/pkg/' + n);
    s.splice(i, 1); lsSet('nx_dragora_pkgs', s); beep([440, 330]); return true;
  };
  window.dgToggle = function (n) {
    const pr = dgTerm ? dgTerm.print : () => {};
    if (dgState().indexOf(n) >= 0) dgRemove(n, pr); else dgInstall(n, pr);
    dgRenderPkgs(); say(n + ' ' + (dgState().indexOf(n) >= 0 ? 'installed' : 'removed'));
  };
  window.dgTab = function (t) {
    ['info', 'pkgs', 'shell'].forEach(k => { const e = g$('dg-p-' + k), b = g$('dg-t-' + k); if (e) e.style.display = k === t ? '' : 'none'; if (b) b.className = 'px-3 py-1 rounded-t text-xs font-bold ' + (k === t ? 'bg-[#1d1426] text-[#f0c674]' : 'bg-[#3a2a4a] text-slate-300'); });
    if (t === 'pkgs') dgRenderPkgs(); if (t === 'shell' && dgTerm) dgTerm.focus();
  };
  window.dgLoadInfo = async function () {
    const box = g$('dg-wiki'); if (!box) return;
    box.textContent = 'Fetching summary from Wikipedia…';
    try {
      const d = await getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/Dragora_GNU%2FLinux-Libre');
      box.innerHTML = '<p>' + esc(d.extract || '') + "</p><p class='text-[10px] text-slate-400 mt-1'>Source: Wikipedia (CC BY-SA). <a class='underline text-[#81a2be]' target='_blank' rel='noopener' href='" + esc((d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page) || 'https://en.wikipedia.org/wiki/Dragora_GNU/Linux-Libre') + "'>Read more</a></p>";
    } catch (_) {
      box.innerHTML = "<p>Dragora is an independent GNU/Linux distribution written from scratch, made only of free software and built on the Linux-libre kernel. The Free Software Foundation lists it as a fully free distribution. (Offline: showing the built-in summary.)</p>";
    }
  };
  const dgShell = (line) => {
    const pr = dgTerm.print, a = line.trim().split(/\s+/), c = a[0] || '';
    pr('root@dragora:~# ' + line, '#b5bd68');
    if (!c) return;
    if (c === 'help') return pr('Commands: qi <install|remove|upgrade|extract|create|build|order|warn> ...\n  (simulator extras: qi list, qi search <word>, qi info <pkg>)\n  graft -i|-d <pkg>, ls [/usr/pkg], uname -a, cat /etc/os-release, neofetch, clear, help');
    if (c === 'clear') return dgTerm.clear();
    if (c === 'uname') return pr('Linux dragora 5.x-gnu #1 SMP x86_64 GNU/Linux   (simulated)');
    if (c === 'cat' && a[1] === '/etc/os-release') return pr('NAME="Dragora GNU/Linux-Libre"\nVERSION="3.0 Beta 2 (simulated)"\nID=dragora\nHOME_URL="https://dragora.org/"');
    if (c === 'ls') return pr(a[1] === '/usr/pkg' ? dgState().join('  ') : 'Desktop  src  .profile  .mkshrc');
    if (c === 'neofetch') return pr('   /\\_/\\     root@dragora\n  ( o.o )    OS: Dragora GNU/Linux-Libre (simulated)\n   > ^ <     Kernel: Linux-libre\n  /|   |\\    Init: SysV init + perp\n             Shell: mksh   Libc: musl\n             Packages: ' + dgState().length + ' (qi)', '#b294bb');
    if (c === 'graft') { const n = a[2]; if (!n) return pr('usage: graft -i|-d <package>'); return a[1] === '-d' ? dgRemove(n, pr) : dgInstall(n, pr), dgRenderPkgs(); }
    if (c !== 'qi') return pr('mksh: ' + c + ': not found', '#f87171');
    const sub = a[1] || '', args = a.slice(2).map(x => x.replace(/\.tlz$/, '').replace(/^.*\//, '').replace(/[_-]\d.*$/, ''));
    if (!sub || sub === '-h' || sub === '--help') return pr('Usage: qi COMMAND [OPTION...] [FILE]...\n  install   install packages (.tlz)\n  remove    remove packages\n  upgrade   upgrade or reinstall packages\n  extract   extract a package for inspection\n  create    create a .tlz package from a directory\n  build     build packages from recipe files\n  order     resolve build order from .order files\n  warn      warn about files that will be installed');
    if (sub === 'list') return pr(dgState().map(n => n.padEnd(14) + (dgPkg(n) || ['', '', ''])[2]).join('\n'));
    if (sub === 'search') { const q = (a[2] || '').toLowerCase(); const r = DG_PKGS.filter(p => (p[0] + p[2]).toLowerCase().indexOf(q) >= 0); return pr(r.length ? r.map(p => (dgState().indexOf(p[0]) >= 0 ? '[i] ' : '    ') + p[0].padEnd(14) + p[2]).join('\n') : 'no matches'); }
    if (sub === 'info') { const p = dgPkg(args[0]); return pr(p ? 'Name: ' + p[0] + '\nCategory: ' + p[1] + '\nDescription: ' + p[2] + '\nInstalled: ' + (dgState().indexOf(p[0]) >= 0 ? 'yes' : 'no') : 'qi: no such package'); }
    if (!args.length) return pr('qi ' + sub + ': missing package argument', '#f87171');
    if (sub === 'install') { args.forEach(n => dgInstall(n, pr)); return dgRenderPkgs(); }
    if (sub === 'remove') { args.forEach(n => dgRemove(n, pr)); return dgRenderPkgs(); }
    if (sub === 'upgrade') { args.forEach(n => { if (!dgPkg(n)) return pr('qi: ' + n + ': not found', '#f87171'); if (dgState().indexOf(n) < 0) dgInstall(n, pr); else pr('Upgrading ' + n + ' ... graft relinked, done.', '#8abeb7'); }); return dgRenderPkgs(); }
    if (sub === 'extract') return args.forEach(n => pr('Extracting ' + n + '.tlz into ./' + n + '/ (simulated)'));
    if (sub === 'create') return args.forEach(n => pr('Creating ' + n + '.tlz from /usr/pkg/' + n + ' ... ' + n + '.tlz.sha256 written (simulated)'));
    if (sub === 'build') return args.forEach(n => { pr('Building from recipe ' + n + ' ...'); pr('  ./configure && make && make install DESTDIR=...'); pr('  Package created: ' + n + '.tlz (simulated)', '#b5bd68'); });
    if (sub === 'order') return pr('Build order: ' + args.join(' -> '));
    if (sub === 'warn') return args.forEach(n => pr('Files from ' + n + '.tlz that would be installed: /usr/pkg/' + n + '/...'));
    pr('qi: unknown command ' + sub, '#f87171');
  };
  APPS.dragora = {
    l: 'Dragora', t: 'Dragora GNU/Linux-Libre',
    h: `<div class='flex flex-col text-xs text-slate-200 bg-[#1d1426] rounded border border-[#6b3fa0] overflow-hidden' style='min-height:420px'>
      <div class='flex items-center gap-2 px-2 py-1 bg-gradient-to-r from-[#3b1f5c] to-[#6b3fa0]'><span class='text-lg' aria-hidden='true'>🐉</span><b class='text-[#f0c674]'>Dragora GNU/Linux-Libre</b><span class='text-[10px] text-purple-200'>100% free software • Linux-libre • qi + graft</span></div>
      <div class='flex gap-1 px-2 pt-1 bg-[#2a1d36]' role='tablist'>
        <button id='dg-t-info' class='px-3 py-1 rounded-t text-xs font-bold' onclick='dgTab("info")'>About</button>
        <button id='dg-t-pkgs' class='px-3 py-1 rounded-t text-xs font-bold' onclick='dgTab("pkgs")'>Packages</button>
        <button id='dg-t-shell' class='px-3 py-1 rounded-t text-xs font-bold' onclick='dgTab("shell")'>Terminal (qi)</button>
      </div>
      <div id='dg-p-info' class='p-3 flex flex-col gap-2'>
        <div id='dg-wiki' class='leading-relaxed'></div>
        <ul class='list-disc pl-5 text-[11px] text-slate-300'>
          <li>Independent distribution written from scratch (not a fork of another distro); some similarities with Slackware; KISS philosophy.</li>
          <li>Ships only free software and the Linux-libre kernel; endorsed by the Free Software Foundation.</li>
          <li><b>qi</b> is its package manager: it installs, removes, upgrades, extracts, creates and builds <code>.tlz</code> packages; <b>graft</b> links each package from its own directory into the system.</li>
          <li>SysV init plus perp for supervising daemons (no systemd); lightweight options such as musl libc, LibreSSL, mksh, scron, pkgconf, dwm and twm; Trinity desktop.</li>
          <li>Latest release on record: 3.0 Beta 2 (April 2023); Wikipedia describes the project as dormant.</li>
        </ul>
        <div class='flex gap-2'><button class='px-2 py-1 rounded bg-[#6b3fa0] text-white font-bold' onclick='dgLoadInfo()'>↻ Refresh summary</button><a class='px-2 py-1 rounded bg-[#3a2a4a] text-white' href='https://dragora.org/' target='_blank' rel='noopener'>dragora.org ↗</a></div>
        <p class='text-[10px] text-slate-400'>The package list and terminal in this window are a simulation for learning qi; nothing is downloaded or installed.</p>
      </div>
      <div id='dg-p-pkgs' class='p-2 flex flex-col gap-1' style='display:none'>
        <div class='flex gap-1 items-center'><input id='dg-q' class='flex-1 px-1 py-0.5 bg-[#120c18] border border-[#6b3fa0] text-white rounded' placeholder='Search packages' aria-label='Search packages' oninput='dgRenderPkgs()'/>
          <select id='dg-cat' class='bg-[#120c18] border border-[#6b3fa0] text-white rounded' aria-label='Category' onchange='dgRenderPkgs()'><option value=''>All</option><option>base</option><option>kernel</option><option>libs</option><option>shells</option><option>devel</option><option>desktop</option><option>editors</option><option>net</option><option>graphics</option></select></div>
        <div id='dg-pkgs' class='overflow-auto border border-[#3a2a4a] rounded' style='max-height:300px'></div>
        <div id='dg-count' class='text-[10px] text-slate-400'></div>
      </div>
      <div id='dg-p-shell' class='p-2 flex flex-col gap-1' style='display:none'>
        <div id='dg-out' role='log' aria-live='polite' class='font-mono text-[11px] bg-black text-slate-200 p-2 rounded overflow-auto' style='height:300px'></div>
        <div class='flex items-center gap-1 font-mono bg-black rounded px-2 py-1'><span class='text-[#b5bd68]'>root@dragora:~#</span><input id='dg-in' class='flex-1 bg-black text-white outline-none' aria-label='Dragora shell command' autocomplete='off' spellcheck='false'/></div>
      </div>
    </div>`,
    mount() {
      dgTerm = mkTerm('dg-out', 'dg-in', dgShell);
      dgTerm.print('Dragora GNU/Linux-Libre (simulated shell). Type "help" or "qi --help".', '#b294bb');
      dgTab('info'); dgLoadInfo();
      addCleanup(() => { dgTerm = null; });
    }
  };

  /* =====================================================================
     2) UBUNTU (Yaru-styled window; real v86 VM or simulated bash)
     ===================================================================== */
  const V86_JS = 'https://cdn.jsdelivr.net/npm/v86@0.5.494/build/libv86.js';
  const V86_WASM = 'https://cdn.jsdelivr.net/npm/v86@0.5.494/build/v86.wasm';
  const V86_BIOS = 'https://cdn.jsdelivr.net/gh/copy/v86@3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios/seabios.bin';
  const V86_VGA = 'https://cdn.jsdelivr.net/gh/copy/v86@3d290f2fcdde31e41a70374fc87fc6ba19bc6849/bios/vgabios.bin';
  // Buildroot Linux bzImage (4.8 MB) served with Access-Control-Allow-Origin: * via GitHub LFS media host (pinned commit).
  const V86_KERNEL = 'https://media.githubusercontent.com/media/mbledkowski/hoggium/5b192cb56cc424a21e3034c3209cb0f93f75a341/frontend/src/scenes/terminal/assets/buildroot-bzimage.bin';
  const UB_LOCAL = {
    htop: 'interactive process viewer', vim: 'Vi IMproved - enhanced vi editor', nano: 'small, friendly text editor', git: 'fast, scalable, distributed revision control system',
    curl: 'command line tool for transferring data with URL syntax', python3: 'interactive high-level object-oriented language', gcc: 'GNU C compiler',
    nodejs: 'evented I/O for V8 javascript', neofetch: 'shows Linux system information with distribution logo', tree: 'displays an indented directory tree',
    'build-essential': 'Informational list of build-essential packages', ffmpeg: 'Tools for transcoding, streaming and playing of multimedia files', gimp: 'GNU Image Manipulation Program',
    vlc: 'multimedia player and streamer', sqlite3: 'Command line interface for SQLite 3', openssh_server: 'secure shell (SSH) server', cowsay: 'configurable talking cow', sl: 'Correct you if you type sl by mistake'
  };
  const UB = { cwd: '/home/nexus', py: false, pyBuf: [], vm: null, vmMode: false, sbuf: '', sraf: 0 };
  const ubFS = () => lsGet('nx_ubuntu_fs', { '/home/nexus': 'dir', '/home/nexus/Documents': 'dir', '/home/nexus/notes.txt': 'Welcome to the Nexus Ubuntu terminal.\nTry: apt search htop, python3, vm' });
  const ubInst = () => lsGet('nx_ubuntu_pkgs', ['bash', 'coreutils', 'python3', 'nano', 'curl']);
  let ubTerm = null;
  const ubPath = (p) => {
    if (!p || p === '~') return '/home/nexus';
    let s = p.indexOf('/') === 0 ? p : (p.indexOf('~/') === 0 ? '/home/nexus/' + p.slice(2) : UB.cwd + '/' + p);
    const out = []; s.split('/').forEach(x => { if (!x || x === '.') return; if (x === '..') out.pop(); else out.push(x); });
    return '/' + out.join('/');
  };
  const ubPrompt = () => { const e = g$('ub-ps'); if (e) e.textContent = UB.vmMode ? '' : UB.py ? (UB.pyBuf.length ? '...' : '>>>') : 'nexus@ubuntu:' + UB.cwd.replace('/home/nexus', '~') + '$'; };
  const ubApt = async (a, sudo) => {
    const pr = ubTerm.print, sub = a[1] || '', names = a.slice(2).filter(x => x.charAt(0) !== '-');
    const needRoot = ['install', 'remove', 'purge', 'update', 'upgrade', 'autoremove'].indexOf(sub) >= 0;
    if (needRoot && !sudo) return pr('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?', '#f87171');
    if (sub === 'update') { ['Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease', 'Hit:2 http://security.ubuntu.com/ubuntu noble-security InRelease', 'Reading package lists... Done', 'All packages are up to date. (simulated)'].forEach(l => pr(l)); return; }
    if (sub === 'upgrade') return pr('Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded. (simulated)');
    if (sub === 'list') return pr('Listing... Done\n' + ubInst().map(n => n + '/noble,now amd64 [installed]').join('\n'));
    if (sub === 'install') {
      if (!names.length) return pr('E: No packages specified');
      const s = ubInst();
      names.forEach(n => {
        if (s.indexOf(n) >= 0) return pr(n + ' is already the newest version.');
        pr('Reading package lists... Done\nBuilding dependency tree... Done\nThe following NEW packages will be installed:\n  ' + n + '\nSetting up ' + n + ' ... (simulated)', '#a3e635');
        s.push(n);
      });
      lsSet('nx_ubuntu_pkgs', s); xp(5, 'Ubuntu: apt install'); return;
    }
    if (sub === 'remove' || sub === 'purge') { const s = ubInst().filter(n => names.indexOf(n) < 0); lsSet('nx_ubuntu_pkgs', s); return pr('Removing ' + names.join(' ') + ' ... (simulated)'); }
    if (sub === 'search' || sub === 'show') {
      const q = names.join(' '); if (!q) return pr('E: You must give at least one search pattern');
      const loc = Object.keys(UB_LOCAL).filter(k => (k + ' ' + UB_LOCAL[k]).indexOf(q.toLowerCase()) >= 0);
      if (loc.length) pr('Sorting... Done\nFull Text Search... Done\n' + loc.map(k => k.replace('_', '-') + '/noble amd64\n  ' + UB_LOCAL[k]).join('\n\n'));
      pr('Looking up "' + q + '" on Wikipedia (the Ubuntu archive has no browser-readable API)…', '#94a3b8');
      try {
        const d = await getJSON('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=3&srsearch=' + encodeURIComponent(q + ' software'));
        const hits = (d.query && d.query.search) || [];
        pr(hits.length ? hits.map(h => '• ' + h.title + ': ' + h.snippet.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"')).join('\n') : 'No encyclopedia entries found.', '#e5e7eb');
      } catch (_) { if (!loc.length) pr('Offline: no local match for "' + q + '".', '#fbbf24'); }
      return;
    }
    pr('apt 2.7 (amd64) simulated\nUsage: apt [list|search|show|install|remove|update|upgrade]');
  };
  const ubBash = async (line) => {
    const pr = ubTerm.print;
    let a = line.trim().split(/\s+/), sudo = false;
    if (a[0] === 'sudo') { sudo = true; a = a.slice(1); }
    const c = a[0] || '', fs = ubFS();
    if (!c) return;
    if (c === 'help') return pr('Simulated bash. Commands: ls cd pwd cat echo touch mkdir rm whoami uname lsb_release date clear history neofetch\n  apt [search|show|install|remove|list|update|upgrade] (use sudo to change)\n  python3 [-c "code"]   real Python 3 (Pyodide) — exit() to leave\n  vm                    boot a real Linux VM (v86, ~7 MB download)');
    if (c === 'clear') return ubTerm.clear();
    if (c === 'pwd') return pr(UB.cwd);
    if (c === 'whoami') return pr(sudo ? 'root' : 'nexus');
    if (c === 'date') return pr(new Date().toString());
    if (c === 'uname') return pr(a[1] === '-a' ? 'Linux ubuntu 6.8.0-nexus #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux (simulated)' : 'Linux');
    if (c === 'lsb_release') return pr('Distributor ID: Ubuntu\nDescription:    Ubuntu 24.04 LTS (simulated)\nRelease:        24.04\nCodename:       noble');
    if (c === 'echo') return pr(line.replace(/^\s*(sudo\s+)?echo\s?/, '').replace(/^["']|["']$/g, ''));
    if (c === 'neofetch') return pr('            .-/+oossssoo+/-.          nexus@ubuntu\n        :+ssssssssssssssssss+:        OS: Ubuntu 24.04 LTS (simulated)\n     -+ssssssssssssssssssyyssss+-     Shell: bash\n   .ossssssssssssssssssdMMMNysssso.   DE: GNOME (Yaru)\n  /ssssssssssshdmmNNmmyNMMMMhssssss/  Packages: ' + ubInst().length + ' (apt)', '#E95420');
    if (c === 'ls') { const d = ubPath(a[1] || '.'); if (fs[d] !== 'dir') return pr('ls: cannot access ' + (a[1] || '.') + ': Not a directory', '#f87171'); const kids = Object.keys(fs).filter(k => k !== d && k.indexOf(d === '/' ? '/' : d + '/') === 0 && k.slice(d.length + 1).indexOf('/') < 0); return pr(kids.map(k => k.split('/').pop() + (fs[k] === 'dir' ? '/' : '')).join('  ')); }
    if (c === 'cd') { const d = ubPath(a[1]); if (fs[d] !== 'dir') return pr('bash: cd: ' + a[1] + ': No such file or directory', '#f87171'); UB.cwd = d; return ubPrompt(); }
    if (c === 'cat') { const f = ubPath(a[1]); return fs[f] && fs[f] !== 'dir' ? pr(fs[f]) : pr('cat: ' + (a[1] || '') + ': No such file', '#f87171'); }
    if (c === 'touch' || c === 'mkdir') { a.slice(1).forEach(n => { const p = ubPath(n); if (!fs[p]) fs[p] = c === 'mkdir' ? 'dir' : ''; }); lsSet('nx_ubuntu_fs', fs); return; }
    if (c === 'rm') { a.slice(1).filter(x => x.charAt(0) !== '-').forEach(n => { const p = ubPath(n); Object.keys(fs).forEach(k => { if (k === p || k.indexOf(p + '/') === 0) delete fs[k]; }); }); lsSet('nx_ubuntu_fs', fs); return; }
    if (c === 'apt' || c === 'apt-get') return ubApt(a, sudo);
    if (c === 'vm') return ubBootVM();
    if (c === 'python3' || c === 'python') {
      const m = line.match(/-c\s+(["'])([\s\S]*)\1\s*$/);
      if (m) { pr('Loading Python…', '#94a3b8'); try { await pyRun(m[2], pr); } catch (e) { pr('python3: runtime unavailable (' + e.message + ')', '#f87171'); } return; }
      pr('Loading Python 3 (Pyodide, ~10 MB first time)…', '#94a3b8');
      try { const py = await loadPy(); pr('Python ' + py.runPython('import sys; sys.version.split()[0]') + ' (Pyodide) on Nexus Ubuntu\nType exit() to return to bash.'); UB.py = true; UB.pyBuf = []; ubPrompt(); }
      catch (e) { pr('python3: could not download the Python runtime (offline?)', '#f87171'); }
      return;
    }
    if (UB_LOCAL[c.replace('-', '_')] || ubInst().indexOf(c) >= 0) { if (ubInst().indexOf(c) >= 0) return pr(c + ': installed (simulated package; it has no interactive program in this terminal). Use "vm" for a real Linux shell.', '#fbbf24'); }
    if (UB_LOCAL[c] && ubInst().indexOf(c) < 0) return pr("Command '" + c + "' not found, but can be installed with:\nsudo apt install " + c);
    pr(c + ': command not found', '#f87171');
  };
  const ubLine = async (line) => {
    if (UB.vmMode && UB.vm) { try { UB.vm.serial0_send(line + '\n'); } catch (_) {} return; }
    if (UB.py) {
      ubTerm.print((UB.pyBuf.length ? '... ' : '>>> ') + line, '#fcd34d');
      if (/^\s*(exit|quit)\(\)\s*$/.test(line)) { UB.py = false; UB.pyBuf = []; return ubPrompt(); }
      if (UB.pyBuf.length || /:\s*$/.test(line)) { if (line.trim()) { UB.pyBuf.push(line); return ubPrompt(); } }
      const src = UB.pyBuf.length ? UB.pyBuf.join('\n') + '\n' : line; UB.pyBuf = []; ubPrompt();
      if (src.trim()) await pyRun(src, ubTerm.print);
      return;
    }
    ubTerm.print('nexus@ubuntu:' + UB.cwd.replace('/home/nexus', '~') + '$ ' + line, '#8ae234');
    await ubBash(line); ubPrompt();
  };
  const ubSerialFlush = () => {
    UB.sraf = 0; const o = g$('ub-out'); if (!o || !UB.sbuf) return;
    let t = UB.sbuf.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\r/g, ''); UB.sbuf = '';
    let last = o.lastChild; if (!last || !last.dataset || last.dataset.vm !== '1') { last = document.createElement('div'); last.dataset.vm = '1'; last.style.whiteSpace = 'pre-wrap'; o.appendChild(last); }
    last.textContent = (last.textContent + t).slice(-20000); o.scrollTop = o.scrollHeight;
  };
  window.ubBootVM = async function () {
    if (!ubTerm) return;
    const pr = ubTerm.print;
    if (UB.vm) { UB.vmMode = true; ubPrompt(); return pr('VM already running. Type into the prompt; use "Leave VM" to return.', '#94a3b8'); }
    const st = g$('ub-vmstat'); const set = (t) => { if (st) st.textContent = t; };
    // Coordinate with another module that may expose a shared VM.
    try {
      if (window.GUNDAM && GUNDAM.vm) {
        const f = typeof GUNDAM.vm === 'function' ? GUNDAM.vm : (GUNDAM.vm.boot || GUNDAM.vm.start);
        if (typeof f === 'function') {
          const h = await f.call(GUNDAM.vm, { container: g$('ub-screen'), onOutput: (s) => { UB.sbuf += s; if (!UB.sraf) UB.sraf = requestAnimationFrame(ubSerialFlush); } });
          if (h && typeof h.serial0_send === 'function') { UB.vm = h; UB.vmMode = true; set('VM: shared GUNDAM VM'); ubPrompt(); return pr('Attached to the shared GUNDAM VM.', '#a3e635'); }
        }
      }
    } catch (_) {}
    pr('Booting a real x86 Linux VM in your browser (v86 emulator + Buildroot kernel, ~7 MB)…', '#94a3b8');
    pr('Note: this is a tiny Buildroot Linux, not full Ubuntu. apt is not available inside it.', '#94a3b8');
    set('VM: downloading…');
    try {
      await loadScript(V86_JS);
      if (typeof window.V86 !== 'function' && typeof window.V86Starter !== 'function') throw new Error('v86 did not load');
      const Ctor = window.V86 || window.V86Starter;
      const vm = new Ctor({
        wasm_path: V86_WASM, memory_size: 64 * 1024 * 1024, vga_memory_size: 2 * 1024 * 1024,
        screen_container: g$('ub-screen'), bios: { url: V86_BIOS }, vga_bios: { url: V86_VGA }, bzimage: { url: V86_KERNEL },
        cmdline: 'tsc=reliable mitigations=off random.trust_cpu=on console=ttyS0', autostart: true, disable_keyboard: true, disable_mouse: true, disable_speaker: true
      });
      UB.vm = vm; UB.vmMode = true; ubPrompt(); set('VM: booting…');
      vm.add_listener('serial0-output-byte', (b) => { UB.sbuf += String.fromCharCode(b); if (!UB.sraf) UB.sraf = requestAnimationFrame(ubSerialFlush); });
      vm.add_listener('emulator-ready', () => { set('VM: running (serial console)'); xp(25, 'Booted a real Linux VM'); say('Linux virtual machine running'); });
    } catch (e) {
      UB.vm = null; UB.vmMode = false; ubPrompt(); set('VM: unavailable, using simulated bash');
      pr('Could not start the VM (' + (e && e.message || e) + '). The simulated bash is still here.', '#f87171');
    }
  };
  window.ubLeaveVM = function () { UB.vmMode = false; ubPrompt(); if (ubTerm) ubTerm.print('[Back in simulated bash. The VM keeps running; type "vm" to return.]', '#94a3b8'); };
  window.ubCtrlC = function () { if (UB.vm && UB.vmMode) { try { UB.vm.serial0_send('\x03'); } catch (_) {} } else { UB.py = false; UB.pyBuf = []; if (ubTerm) ubTerm.print('^C', '#f87171'); ubPrompt(); } };
  window.ubToggleScreen = function () { const s = g$('ub-screen'); if (s) s.style.display = s.style.display === 'none' ? 'block' : 'none'; };
  window.ubClear = function () { if (ubTerm) ubTerm.clear(); };
  window.ubPython = function () { const i = g$('ub-in'); if (i) { i.value = 'python3'; } ubLine('python3'); if (i) i.value = ''; };
  APPS.ubuntu = {
    l: 'Ubuntu', t: 'Ubuntu — Terminal',
    h: `<div class='flex flex-col text-xs rounded-lg overflow-hidden border border-[#2c2c2c] shadow-lg' style='font-family:Ubuntu,"Segoe UI",Cantarell,sans-serif;min-height:430px;background:#300a24'>
      <div class='flex flex-wrap items-center gap-2 px-2 py-1 bg-[#2c2c2c] text-white'>
        <span class='w-5 h-5 rounded-full bg-[#E95420] flex items-center justify-center text-[10px] font-bold' aria-hidden='true'>◎</span>
        <b>nexus@ubuntu: ~</b><span id='ub-vmstat' class='text-[10px] text-slate-400 ml-2'>simulated bash</span>
        <span class='flex-1'></span>
        <button class='px-2 py-0.5 rounded bg-[#E95420] font-bold' onclick='ubBootVM()' title='Download and boot a real x86 Linux VM'>⚡ Boot real VM</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubLeaveVM()'>Leave VM</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubToggleScreen()'>VGA screen</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubPython()'>🐍 python3</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubCtrlC()'>Ctrl+C</button>
        <button class='px-2 py-0.5 rounded bg-[#3d3d3d]' onclick='ubClear()'>Clear</button>
      </div>
      <div id='ub-screen' style='display:none;background:#000;overflow:auto;max-height:260px'><div style='white-space:pre;font:12px monospace;line-height:14px;color:#ccc'></div><canvas style='display:none'></canvas></div>
      <div id='ub-out' role='log' aria-live='polite' class='flex-1 p-2 overflow-auto text-[12px] text-[#eeeeec]' style='font-family:"Ubuntu Mono",monospace;height:330px'></div>
      <div class='flex items-center gap-1 px-2 py-1' style='font-family:"Ubuntu Mono",monospace'><span id='ub-ps' class='text-[#8ae234] font-bold'></span><input id='ub-in' class='flex-1 bg-transparent text-[#eeeeec] outline-none' aria-label='Terminal input' autocomplete='off' spellcheck='false'/></div>
    </div>`,
    mount() {
      ubTerm = mkTerm('ub-out', 'ub-in', (l) => { ubLine(l); });
      ubTerm.print('Welcome to Ubuntu 24.04 LTS (GNU/Linux) — Nexus edition\n\n * This terminal is a simulated bash with apt and real Python 3.\n * Press "Boot real VM" (or type vm) to run an actual x86 Linux kernel in your browser.\n * Type help for commands.\n', '#eeeeec');
      UB.py = false; UB.pyBuf = []; UB.vmMode = false; ubPrompt(); ubTerm.focus();
      addCleanup(() => { try { if (UB.vm) { UB.vm.stop && UB.vm.stop(); UB.vm.destroy && UB.vm.destroy(); } } catch (_) {} UB.vm = null; UB.vmMode = false; if (UB.sraf) cancelAnimationFrame(UB.sraf); UB.sraf = 0; ubTerm = null; });
    }
  };

  /* =====================================================================
     3) STEAM ENGINE — game hub inspired by Valve's Steam
     ===================================================================== */
  const ST_KNOWN = ['solitaire', 'mines', 'pinball', 'pacman', 'pet', 'dueldex', 'beerpong', 'chess', 'snake', 'tetris', 'pong', 'breakout', 'invaders', 'doom', 'quake', 'kart', 'racer', 'g2048'];
  const ST_NOT = ['kimba', 'steam', 'godot', 'godot_physics', 'ue3', 'dragora', 'ubuntu', 'calc', 'paint', 'gamepad'];
  const stIsGame = (k) => {
    const a = APPS[k]; if (!a || ST_NOT.indexOf(k) >= 0) return false;
    if (a.cat === 'game' || a.category === 'game' || a.game) return true;
    if (ST_KNOWN.indexOf(k) >= 0) return true;
    return /\b(game|games|arcade|solitaire|mines|pinball|pac-?man|chess|snake|tetris|pong|breakout|invaders|duel|battle|racer|kart|platformer|puzzle|2048)\b/i.test(k + ' ' + a.l + ' ' + a.t);
  };
  const stIcon = (k, a) => { const s = (k + ' ' + a.t).toLowerCase(); return /solit|card|duel/.test(s) ? '🃏' : /mine/.test(s) ? '💣' : /pinball/.test(s) ? '🎯' : /pac/.test(s) ? '🟡' : /pet|navi|battle/.test(s) ? '🤖' : /chess/.test(s) ? '♟' : /race|kart/.test(s) ? '🏎' : /cat|kimba/.test(s) ? '🐱' : '🎮'; };
  const ST_ACH = [
    ['first', 'Hello, World', 'Launch your first game'],
    ['five', 'Regular', 'Launch games 5 times'],
    ['twenty', 'Dedicated', 'Launch games 20 times'],
    ['variety', 'Variety Pack', 'Play 3 different games'],
    ['tenmin', 'Time Well Spent', 'Accumulate 10 minutes of playtime'],
    ['hour', 'Marathon', 'Accumulate 1 hour of playtime'],
    ['store', 'Window Shopper', 'Browse the free-to-play store'],
    ['wish', 'Wishful Thinking', 'Add a game to your wishlist'],
    ['bigpic', 'Couch Mode', 'Open Big Picture mode'],
    ['social', 'Social Butterfly', 'Send a chat message to a friend']
  ];
  const stData = () => { const d = lsGet('nx_steam', null) || {}; d.play = d.play || {}; d.ach = d.ach || {}; d.wish = d.wish || []; return d; };
  const stSave = (d) => lsSet('nx_steam', d);
  const stUnlock = (id) => {
    const d = stData(); if (d.ach[id]) return; d.ach[id] = Date.now(); stSave(d);
    const a = ST_ACH.find(x => x[0] === id); if (!a) return;
    beep([523, 659, 784, 1046], 0.08, 'triangle', 0.03); xp(15, 'Achievement: ' + a[1]); say('Achievement unlocked: ' + a[1]);
    const t = document.createElement('div');
    t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;right:12px;bottom:48px;z-index:99999;background:linear-gradient(90deg,#1b2838,#2a475e);color:#c7d5e0;border:1px solid #66c0f4;padding:8px 12px;border-radius:4px;font:12px sans-serif;box-shadow:0 4px 16px #0008';
    t.textContent = '🏆 Achievement unlocked: ' + a[1] + ' — ' + a[2];
    document.body.appendChild(t); setTimeout(() => t.remove(), 4000);
  };
  const stCheckAch = () => {
    const d = stData(), games = Object.keys(d.play), launches = games.reduce((s, k) => s + (d.play[k].n || 0), 0), secs = games.reduce((s, k) => s + (d.play[k].s || 0), 0);
    if (launches >= 1) stUnlock('first'); if (launches >= 5) stUnlock('five'); if (launches >= 20) stUnlock('twenty');
    if (games.filter(k => d.play[k].n).length >= 3) stUnlock('variety');
    if (secs >= 600) stUnlock('tenmin'); if (secs >= 3600) stUnlock('hour');
  };
  const fmtTime = (s) => s < 60 ? Math.round(s) + ' sec' : s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' hrs';
  // Playtime tracking: wrap openApp so any launch of a game (from anywhere) is timed until its window closes.
  let stSession = null;
  const stEndSession = () => {
    if (!stSession) return; const s = stSession; stSession = null;
    const d = stData(), p = d.play[s.k] || { n: 0, s: 0 }; p.s = (p.s || 0) + Math.max(0, (Date.now() - s.t0) / 1000); d.play[s.k] = p; stSave(d); stCheckAch();
  };
  if (!window.__nxSteamWrapped && typeof window.openApp === 'function') {
    window.__nxSteamWrapped = true;
    const prevOpen = window.openApp;
    window.openApp = function (k) {
      const r = prevOpen.apply(this, arguments);
      try {
        if (APPS[k] && stIsGame(k)) {
          const d = stData(), p = d.play[k] || { n: 0, s: 0 }; p.n = (p.n || 0) + 1; p.last = Date.now(); d.play[k] = p; stSave(d);
          stSession = { k: k, t0: Date.now() }; addCleanup(stEndSession); stCheckAch();
        }
      } catch (_) {}
      return r;
    };
  }
  window.addEventListener('beforeunload', () => { try { stEndSession(); } catch (_) {} });

  let ST_STORE = null, stChatT = [];
  const ST_FRIENDS = [
    ['Gordon_F', 'In-Game: Nexus Pinball', '#90ba3c'], ['Alyx.V', 'Online', '#57cbde'], ['Chell', 'Online', '#57cbde'],
    ['NetNavi_MegaMan', 'In-Game: Nexus PET', '#90ba3c'], ['Kimba', 'Away', '#e6b450'], ['GLaDOS_bot', 'Offline', '#898989']
  ];
  const ST_REPLIES = ['gg!', 'Want to queue up later?', 'Did you beat my high score yet?', 'brb, grabbing snacks', 'The cake is a lie.', 'Just unlocked a new achievement 🏆', 'lol', 'Send me an invite when you launch it.'];
  window.stTab = function (t) {
    ['store', 'library', 'community', 'ach', 'about'].forEach(k => { const e = g$('st-p-' + k), b = g$('st-t-' + k); if (e) e.style.display = k === t ? '' : 'none'; if (b) b.style.color = k === t ? '#66c0f4' : '#dcdedf'; if (b) b.style.borderBottom = k === t ? '2px solid #66c0f4' : '2px solid transparent'; });
    if (t === 'library') stRenderLib(); if (t === 'ach') stRenderAch(); if (t === 'community') stRenderFriends(); if (t === 'store') { stLoadStore(); }
  };
  window.stRenderLib = function () {
    const box = g$('st-lib'); if (!box) return;
    const d = stData(), keys = Object.keys(APPS).filter(stIsGame);
    const sort = (g$('st-sort') || {}).value || 'name';
    keys.sort((a, b) => sort === 'time' ? ((d.play[b] || {}).s || 0) - ((d.play[a] || {}).s || 0) : sort === 'recent' ? ((d.play[b] || {}).last || 0) - ((d.play[a] || {}).last || 0) : String(APPS[a].t).localeCompare(String(APPS[b].t)));
    box.innerHTML = keys.map(k => {
      const a = APPS[k], p = d.play[k] || {};
      return "<div class='rounded overflow-hidden bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4] flex flex-col'><div class='h-20 flex items-center justify-center text-4xl bg-gradient-to-br from-[#2a475e] to-[#1b2838]' aria-hidden='true'>" + stIcon(k, a) + "</div><div class='p-1.5 flex flex-col gap-1'><b class='text-[#dcdedf] text-[11px] leading-tight'>" + esc(a.t) + "</b><span class='text-[10px] text-[#8f98a0]'>" + (p.s ? fmtTime(p.s) + ' on record' : 'Never played') + "</span><button class='rounded text-[11px] font-bold py-0.5 text-white' style='background:linear-gradient(90deg,#75b022,#588a1b)' onclick='stLaunch(\"" + k + "\")'>▶ PLAY</button></div></div>";
    }).join('') || "<div class='text-[#8f98a0] p-3'>No games found in this desktop yet.</div>";
    const c = g$('st-libcount'); if (c) c.textContent = keys.length + ' games';
  };
  window.stLaunch = function (k) { if (!APPS[k]) return; say('Launching ' + APPS[k].t); stExitBig(); openApp(k); };
  window.stRenderAch = function () {
    const box = g$('st-achl'); if (!box) return; const d = stData();
    const got = ST_ACH.filter(a => d.ach[a[0]]).length;
    box.innerHTML = "<div class='mb-2 text-[#dcdedf]'>" + got + ' of ' + ST_ACH.length + " achievements (" + Math.round(got * 100 / ST_ACH.length) + "%)<div class='h-2 bg-[#0e141b] rounded mt-1'><div class='h-2 rounded bg-[#66c0f4]' style='width:" + Math.round(got * 100 / ST_ACH.length) + "%'></div></div></div>" + ST_ACH.map(a => {
      const t = d.ach[a[0]];
      return "<div class='flex items-center gap-2 p-1.5 mb-1 rounded " + (t ? 'bg-[#2a475e]' : 'bg-[#16202d] opacity-60') + "'><span class='text-xl'>" + (t ? '🏆' : '🔒') + "</span><div class='flex-1'><b class='text-[#dcdedf]'>" + a[1] + "</b><div class='text-[10px] text-[#8f98a0]'>" + a[2] + "</div></div><span class='text-[10px] text-[#8f98a0]'>" + (t ? 'Unlocked ' + new Date(t).toLocaleDateString() : '') + "</span></div>";
    }).join('');
    const pt = g$('st-ptl'); if (pt) { const ks = Object.keys(d.play).filter(k => d.play[k].n); pt.innerHTML = ks.length ? ks.map(k => "<div class='flex justify-between'><span>" + esc(APPS[k] ? APPS[k].t : k) + "</span><span>" + fmtTime(d.play[k].s || 0) + ' • ' + d.play[k].n + " launches</span></div>").join('') : 'No playtime yet. Launch a game from the Library.'; }
  };
  window.stResetStats = function () { if (!confirm('Reset all Steam Engine playtime and achievements?')) return; lsSet('nx_steam', {}); stRenderAch(); stRenderLib(); };
  const stStoreRender = () => {
    const box = g$('st-store'); if (!box) return;
    if (!ST_STORE || !ST_STORE.items.length) return;
    const q = ((g$('st-q') || {}).value || '').toLowerCase(), gen = (g$('st-genre') || {}).value || '', d = stData();
    const items = ST_STORE.items.filter(i => (!q || i.title.toLowerCase().indexOf(q) >= 0) && (!gen || i.genre === gen)).slice(0, 60);
    box.innerHTML = items.map(i => "<div class='flex gap-2 p-1.5 rounded bg-[#16202d] hover:bg-[#2a475e] border border-transparent hover:border-[#66c0f4]'>" + (i.thumb ? "<img src='" + esc(i.thumb) + "' alt='' loading='lazy' class='w-28 h-16 object-cover rounded'/>" : '') + "<div class='flex-1 min-w-0'><b class='text-[#dcdedf] block truncate'>" + esc(i.title) + "</b><div class='text-[10px] text-[#8f98a0] truncate'>" + esc(i.desc) + "</div><div class='text-[10px] text-[#66c0f4]'>" + esc(i.genre) + ' • ' + esc(i.platform) + "</div></div><div class='flex flex-col gap-1 items-end'><span class='px-1 rounded text-[11px] font-bold bg-[#4c6b22] text-[#beee11]'>" + esc(i.price) + "</span><a class='px-2 py-0.5 rounded text-[10px] font-bold text-white bg-[#5c7e10]' href='" + esc(i.url) + "' target='_blank' rel='noopener'>Get ↗</a><button class='px-2 py-0.5 rounded text-[10px] text-[#c7d5e0] bg-[#3d4450]' onclick='stWish(" + i.id + ")'>" + (d.wish.indexOf(i.id) >= 0 ? '★ Wishlisted' : '☆ Wishlist') + "</button></div></div>").join('') || "<div class='p-2 text-[#8f98a0]'>No results.</div>";
    const c = g$('st-storesrc'); if (c) c.innerHTML = 'Listings from ' + ST_STORE.src + ' (opens in a new tab). Wishlist: ' + d.wish.length;
  };
  window.stStoreFilter = function () { stStoreRender(); };
  window.stWish = function (id) { const d = stData(), i = d.wish.indexOf(id); if (i >= 0) d.wish.splice(i, 1); else { d.wish.push(id); } stSave(d); if (d.wish.length) stUnlock('wish'); stStoreRender(); };
  window.stLoadStore = async function (force) {
    const box = g$('st-store'); if (!box) return;
    if (ST_STORE && !force) return stStoreRender();
    box.innerHTML = "<div class='p-3 text-[#8f98a0]'>Loading free-to-play catalog…</div>";
    try {
      const d = await getJSON('https://www.freetogame.com/api/games?sort-by=popularity', 15000);
      ST_STORE = { src: "<a class='underline' target='_blank' rel='noopener' href='https://www.freetogame.com'>FreeToGame.com</a>", items: d.map(g => ({ id: g.id, title: g.title, thumb: g.thumbnail, desc: g.short_description, genre: (g.genre || '').trim(), platform: g.platform, url: g.game_url, price: 'Free' })) };
    } catch (_) {
      try {
        const d = await getJSON('https://www.cheapshark.com/api/1.0/deals?pageSize=40&upperPrice=5&sortBy=Deal%20Rating', 15000);
        ST_STORE = { src: "<a class='underline' target='_blank' rel='noopener' href='https://www.cheapshark.com'>CheapShark</a> deals (free API fallback)", items: d.map((g, i) => ({ id: 100000 + i, title: g.title, thumb: g.thumb, desc: 'Was $' + g.normalPrice + ' • Metacritic ' + (g.metacriticScore || 'n/a'), genre: 'Deal', platform: 'PC', url: 'https://www.cheapshark.com/redirect?dealID=' + encodeURIComponent(g.dealID), price: +g.salePrice === 0 ? 'Free' : '$' + g.salePrice })) };
      } catch (_) {
        ST_STORE = null;
        box.innerHTML = "<div class='p-3 text-[#c7d5e0]'>The store could not be reached (offline?). Your Library still works. <button class='underline text-[#66c0f4]' onclick='stLoadStore(1)'>Retry</button></div>";
        return;
      }
    }
    const sel = g$('st-genre');
    if (sel) { const gs = []; ST_STORE.items.forEach(i => { if (i.genre && gs.indexOf(i.genre) < 0) gs.push(i.genre); }); sel.innerHTML = "<option value=''>All genres</option>" + gs.sort().map(gg => '<option>' + esc(gg) + '</option>').join(''); }
    stUnlock('store'); stStoreRender();
  };
  let stChatWith = 0;
  window.stRenderFriends = function () {
    const box = g$('st-friends'); if (!box) return;
    box.innerHTML = ST_FRIENDS.map((f, i) => "<button class='w-full text-left flex items-center gap-2 p-1 rounded hover:bg-[#2a475e] " + (i === stChatWith ? 'bg-[#2a475e]' : '') + "' onclick='stChat(" + i + ")'><span class='w-6 h-6 rounded bg-[#3d4450] flex items-center justify-center text-[10px]' style='border:2px solid " + f[2] + "'>" + f[0].charAt(0) + "</span><span class='flex flex-col'><b style='color:" + f[2] + "'>" + f[0] + "</b><span class='text-[9px] text-[#8f98a0]'>" + f[1] + "</span></span></button>").join('');
    const h = g$('st-chathead'); if (h) h.textContent = 'Chat with ' + ST_FRIENDS[stChatWith][0] + ' (simulated friend)';
    const log = g$('st-chatlog'), hist = lsGet('nx_steam_chat_' + stChatWith, []);
    if (log) { log.innerHTML = hist.map(m => "<div class='" + (m[0] ? 'text-right' : '') + "'><span class='inline-block px-2 py-0.5 rounded my-0.5 " + (m[0] ? 'bg-[#2a475e]' : 'bg-[#3d4450]') + "'>" + esc(m[1]) + '</span></div>').join(''); log.scrollTop = log.scrollHeight; }
  };
  window.stChat = function (i) { stChatWith = i; stRenderFriends(); };
  window.stSend = function () {
    const inp = g$('st-msg'); if (!inp || !inp.value.trim()) return;
    const who = stChatWith, key = 'nx_steam_chat_' + who, hist = lsGet(key, []);
    hist.push([1, inp.value.trim()]); inp.value = ''; lsSet(key, hist.slice(-50)); stRenderFriends(); stUnlock('social'); beep([700], 0.03);
    if (ST_FRIENDS[who][1] === 'Offline') return;
    stChatT.push(setTimeout(() => { const h = lsGet(key, []); h.push([0, ST_REPLIES[Math.floor(Math.random() * ST_REPLIES.length)]]); lsSet(key, h.slice(-50)); if (g$('st-chatlog')) { stRenderFriends(); beep([520, 780], 0.05); } }, 900 + Math.random() * 1500));
  };
  window.stBigPicture = function () {
    const root = g$('st-root'); if (!root) return;
    stUnlock('bigpic');
    root.dataset.big = '1';
    root.style.cssText = 'position:fixed;inset:0;z-index:9990;background:radial-gradient(circle at 30% 20%,#2a475e,#0e141b 70%);overflow:auto;padding:24px;font-size:16px';
    const bp = g$('st-bigbar'); if (bp) bp.style.display = 'flex';
    stTab('library');
    try { if (root.requestFullscreen) { const p = root.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } } catch (_) {}
    const lib = g$('st-lib'); if (lib) lib.style.gridTemplateColumns = 'repeat(auto-fill,minmax(200px,1fr))';
    say('Big Picture mode. Press Exit Big Picture to return.');
  };
  window.stExitBig = function () {
    const root = g$('st-root'); if (!root || root.dataset.big !== '1') return;
    root.dataset.big = ''; root.style.cssText = '';
    const bp = g$('st-bigbar'); if (bp) bp.style.display = 'none';
    const lib = g$('st-lib'); if (lib) lib.style.gridTemplateColumns = '';
    try { if (document.fullscreenElement && document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); } } catch (_) {}
  };
  APPS.steam = {
    l: 'Steam Engine', t: 'Steam Engine — Game Hub',
    h: `<div id='st-root' class='flex flex-col text-xs text-[#c7d5e0] bg-[#1b2838] rounded overflow-hidden' style='min-height:440px;font-family:"Motiva Sans",Arial,sans-serif'>
      <div id='st-bigbar' class='items-center justify-between mb-3' style='display:none'><b class='text-2xl text-white'>STEAM ENGINE • BIG PICTURE</b><button class='px-4 py-2 rounded bg-[#66c0f4] text-[#1b2838] font-bold' onclick='stExitBig()'>✕ Exit Big Picture</button></div>
      <div class='flex items-center gap-3 px-3 py-2 bg-[#171a21]'>
        <span class='font-black tracking-widest text-white text-sm'>⚙ STEAM ENGINE</span>
        <nav class='flex gap-3 font-bold uppercase text-[11px]' role='tablist'>
          <button id='st-t-store' onclick='stTab("store")'>Store</button><button id='st-t-library' onclick='stTab("library")'>Library</button>
          <button id='st-t-community' onclick='stTab("community")'>Community</button><button id='st-t-ach' onclick='stTab("ach")'>Achievements</button><button id='st-t-about' onclick='stTab("about")'>About</button>
        </nav><span class='flex-1'></span><button class='px-2 py-1 rounded bg-[#3d4450] hover:bg-[#66c0f4] hover:text-[#1b2838] font-bold' onclick='stBigPicture()'>⛶ Big Picture</button>
      </div>
      <div class='px-3 py-2 text-center font-black tracking-wide text-white' style='background:linear-gradient(90deg,#0e141b,#2a475e,#66c0f4,#2a475e,#0e141b)'>🚂 The Steam Engine is coming</div>
      <div id='st-p-store' class='p-2 flex flex-col gap-1'>
        <div class='flex gap-1'><input id='st-q' class='flex-1 px-2 py-1 rounded bg-[#316282] text-white placeholder-[#9fb6c8]' placeholder='Search free-to-play games' aria-label='Search store' oninput='stStoreFilter()'/><select id='st-genre' class='rounded bg-[#316282] text-white' aria-label='Genre' onchange='stStoreFilter()'><option value=''>All genres</option></select><button class='px-2 rounded bg-[#3d4450]' onclick='stLoadStore(1)'>↻</button></div>
        <div id='st-store' class='flex flex-col gap-1 overflow-auto' style='max-height:320px'></div><div id='st-storesrc' class='text-[10px] text-[#8f98a0]'></div>
      </div>
      <div id='st-p-library' class='p-2' style='display:none'>
        <div class='flex items-center gap-2 mb-2'><b class='text-white'>LIBRARY</b><span id='st-libcount' class='text-[#8f98a0]'></span><span class='flex-1'></span><label class='text-[10px]'>Sort <select id='st-sort' class='bg-[#316282] text-white rounded' onchange='stRenderLib()'><option value='name'>A–Z</option><option value='recent'>Recently played</option><option value='time'>Hours played</option></select></label></div>
        <div id='st-lib' class='grid gap-2 overflow-auto' style='grid-template-columns:repeat(auto-fill,minmax(120px,1fr));max-height:330px'></div>
      </div>
      <div id='st-p-community' class='p-2 grid gap-2' style='display:none;grid-template-columns:170px 1fr'>
        <div><b class='text-white text-[11px]'>FRIENDS</b><div id='st-friends' class='mt-1 flex flex-col gap-0.5'></div></div>
        <div class='flex flex-col bg-[#16202d] rounded p-1'><b id='st-chathead' class='text-[#66c0f4]'></b><div id='st-chatlog' role='log' aria-live='polite' class='flex-1 overflow-auto p-1' style='height:260px'></div>
          <div class='flex gap-1'><input id='st-msg' class='flex-1 px-1 rounded bg-[#0e141b] text-white' aria-label='Chat message' onkeydown='if(event.key==="Enter")stSend()'/><button class='px-2 rounded bg-[#66c0f4] text-[#1b2838] font-bold' onclick='stSend()'>Send</button></div></div>
      </div>
      <div id='st-p-ach' class='p-2 grid gap-2' style='display:none;grid-template-columns:1fr 200px'>
        <div id='st-achl' class='overflow-auto' style='max-height:340px'></div>
        <div><b class='text-white'>PLAYTIME</b><div id='st-ptl' class='text-[10px] text-[#8f98a0] mt-1 flex flex-col gap-0.5'></div><button class='mt-2 px-2 py-0.5 rounded bg-[#3d4450]' onclick='stResetStats()'>Reset stats</button></div>
      </div>
      <div id='st-p-about' class='p-3 leading-relaxed' style='display:none'>
        <b class='text-white text-sm'>About Steam Engine</b>
        <p class='mt-1'>A game hub for this desktop, inspired by Valve's Steam. It is a fan-made tribute and is not affiliated with or endorsed by Valve.</p>
        <ul class='list-disc pl-5 mt-1'><li>Library: every game installed on this desktop, with playtime tracked whenever a game window is open (any launcher, not only this one).</li><li>Store: free-to-play listings from the public FreeToGame API (CheapShark deals as a fallback). Links open the publisher's page in a new tab.</li><li>Achievements and playtime are saved in this browser only (localStorage).</li><li>Friends and chat are simulated bots.</li><li>Big Picture: a fullscreen, couch-friendly library.</li></ul>
      </div>
    </div>`,
    mount() { stTab('library'); addCleanup(() => { stChatT.forEach(clearTimeout); stChatT = []; stExitBig(); }); }
  };

  /* =====================================================================
     4) GODOT ENGINE — honest note + mini scene editor with a GDScript subset
     ===================================================================== */
  if (APPS.godot && !APPS.godot_physics) { APPS.godot_physics = APPS.godot; APPS.godot_physics.l = 'Physics Toy'; APPS.godot_physics.t = 'Nexus 2D Physics Toy'; }
  const GD_DEFAULT = () => ({
    nodes: [
      { id: 1, parent: 0, type: 'Node2D', name: 'Main', p: { x: 0, y: 0, rot: 0, sx: 1, sy: 1, visible: true }, script: 'extends Node2D\n\nvar ticks = 0\n\nfunc _ready():\n    print("Scene ready!")\n\nfunc _on_Tick_timeout():\n    ticks += 1\n    get_node("Score").text = "Ticks: " + str(ticks)\n' },
      { id: 2, parent: 1, type: 'Sprite', name: 'Icon', p: { x: 240, y: 140, rot: 0, sx: 1, sy: 1, visible: true, texture: '🤖', size: 56, color: '#478cbf' }, script: 'extends Sprite\n\nvar speed = 120\nvar dir = 1\n\nfunc _process(delta):\n    rotation += 1.5 * delta\n    position.x += speed * dir * delta\n    if position.x > 420 or position.x < 60:\n        dir = -dir\n' },
      { id: 3, parent: 1, type: 'Label', name: 'Score', p: { x: 16, y: 28, rot: 0, sx: 1, sy: 1, visible: true, text: 'Ticks: 0', size: 18, color: '#ffffff' }, script: '' },
      { id: 4, parent: 1, type: 'Timer', name: 'Tick', p: { x: 0, y: 0, rot: 0, sx: 1, sy: 1, visible: true, wait_time: 1, autostart: true }, script: '' }
    ], next: 5
  });
  const GD = { scene: null, sel: 1, play: false, rt: null, raf: 0, keys: {}, drag: null };
  const gdOut = (t, c) => { const o = g$('gd-out'); if (!o) return; const d = document.createElement('div'); d.textContent = t; if (c) d.style.color = c; o.appendChild(d); while (o.childNodes.length > 300) o.removeChild(o.firstChild); o.scrollTop = o.scrollHeight; };
  const gdNode = (id, sc) => (sc || GD.scene).nodes.find(n => n.id === id);
  const gdKids = (id, sc) => (sc || GD.scene).nodes.filter(n => n.parent === id);
  // --- GDScript subset -> JS translator ---
  const gdExpr = (s) => s.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map((part, i) => i % 2 ? part : part
    .replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\s+/g, '!').replace(/\bself\./g, '')
    .replace(/\$(\w+)/g, 'get_node("$1")').replace(/\bInput\./g, '__input.')).join('');
  const gdStrip = (line) => { const parts = line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/); let out = ''; for (let i = 0; i < parts.length; i++) { if (i % 2 === 0 && parts[i].indexOf('#') >= 0) { out += parts[i].slice(0, parts[i].indexOf('#')); break; } out += parts[i]; } return out.replace(/\s+$/, ''); };
  const gdCompile = (src) => {
    const lines = String(src || '').replace(/\t/g, '    ').split('\n'), out = [], stack = [];
    lines.forEach((raw, ln) => {
      const line = gdStrip(raw); if (!line.trim()) return;
      const ind = line.match(/^ */)[0].length; let t = line.trim();
      while (stack.length && ind <= stack[stack.length - 1]) { stack.pop(); out.push('}'); }
      if (/^(extends|class_name|@tool)\b/.test(t)) return;
      t = t.replace(/^@\w+(\([^)]*\))?\s+/, '');
      let m;
      if (/:$/.test(t)) {
        const h = t.slice(0, -1).trim();
        if ((m = h.match(/^func\s+(\w+)\s*\(([^)]*)\)\s*(->\s*\w+)?$/))) out.push('__f.' + m[1] + ' = function(' + m[2].split(',').map(x => x.split(':')[0].split('=')[0].trim()).filter(Boolean).join(',') + ') {');
        else if ((m = h.match(/^if\s+(.+)$/))) out.push('if (' + gdExpr(m[1]) + ') {');
        else if ((m = h.match(/^elif\s+(.+)$/))) out.push('else if (' + gdExpr(m[1]) + ') {');
        else if (h === 'else') out.push('else {');
        else if ((m = h.match(/^while\s+(.+)$/))) out.push('while (__api.__guard() && (' + gdExpr(m[1]) + ')) {');
        else if ((m = h.match(/^for\s+(\w+)\s+in\s+(.+)$/))) out.push('for (let ' + m[1] + ' of __api.__iter(' + gdExpr(m[2]) + ')) {');
        else throw new Error('line ' + (ln + 1) + ': unsupported block "' + h + '"');
        stack.push(ind); return;
      }
      if ((m = t.match(/^(var|const)\s+(\w+)\s*(?::\s*\w*)?\s*:?=\s*(.+)$/))) out.push(stack.length ? 'let ' + m[2] + ' = ' + gdExpr(m[3]) + ';' : '__vars.' + m[2] + ' = ' + gdExpr(m[3]) + ';');
      else if ((m = t.match(/^(var)\s+(\w+)\s*(?::\s*\w+)?$/))) out.push(stack.length ? 'let ' + m[2] + ' = null;' : '__vars.' + m[2] + ' = null;');
      else if (t === 'pass') out.push(';');
      else out.push(gdExpr(t) + ';');
    });
    while (stack.length) { stack.pop(); out.push('}'); }
    return new Function('__vars', '__api', '__node', '__f', '__input', 'with (__api) { with (__node) { with (__vars) {\n' + out.join('\n') + '\n} } }');
  };
  // --- runtime ---
  const gdMakeProps = (n) => {
    const p = n.p;
    const o = { name: n.name, position: { x: p.x, y: p.y }, rotation: p.rot || 0, scale: { x: p.sx == null ? 1 : p.sx, y: p.sy == null ? 1 : p.sy }, visible: p.visible !== false };
    if (n.type === 'Sprite') { o.texture = p.texture || ''; o.size = p.size || 48; o.modulate = p.color || '#ffffff'; }
    if (n.type === 'Label') { o.text = p.text == null ? '' : String(p.text); o.size = p.size || 16; o.modulate = p.color || '#ffffff'; }
    if (n.type === 'Timer') { o.wait_time = +p.wait_time || 1; o.autostart = !!p.autostart; o.time_left = o.wait_time; o.__running = o.autostart; o.start = () => { o.__running = true; o.time_left = o.wait_time; }; o.stop = () => { o.__running = false; }; o.is_stopped = () => !o.__running; }
    return o;
  };
  const gdApi = (rt) => {
    let g = 0;
    const api = {
      print: (...a) => gdOut(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(''), '#e0e0e0'),
      Vector2: (x, y) => ({ x: +x || 0, y: +y || 0 }), str: (x) => typeof x === 'object' ? JSON.stringify(x) : String(x), int: (x) => Math.trunc(+x), float: (x) => +x,
      len: (x) => (x && x.length) || 0, abs: Math.abs, sin: Math.sin, cos: Math.cos, sqrt: Math.sqrt, floor: Math.floor, ceil: Math.ceil, round: Math.round, min: Math.min, max: Math.max, pow: Math.pow,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, randf: Math.random, randi_range: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), randi: () => Math.floor(Math.random() * 4294967296),
      deg_to_rad: (d) => d * Math.PI / 180, rad_to_deg: (r) => r * 180 / Math.PI, PI: Math.PI, TAU: Math.PI * 2, INF: Infinity, true: true, false: false, null: null,
      range: (a, b, s) => { if (b == null) { b = a; a = 0; } s = s || 1; const r = []; for (let i = a; s > 0 ? i < b : i > b; i += s) { r.push(i); if (r.length > 100000) break; } return r; },
      get_node: (name) => { const n = rt.nodes.find(x => x.name === String(name).replace(/^.*\//, '')); if (!n) throw new Error('get_node: no node named "' + name + '"'); return n.props; },
      __guard: () => { if (++g > 200000) throw new Error('loop ran too long (infinite while?)'); return true; },
      __iter: (x) => typeof x === 'number' ? api.range(x) : (x || []),
      __reset: () => { g = 0; }
    };
    return api;
  };
  const gdInput = {
    is_action_pressed: (a) => { const k = GD.keys; return a === 'ui_left' ? !!(k.ArrowLeft || k.a) : a === 'ui_right' ? !!(k.ArrowRight || k.d) : a === 'ui_up' ? !!(k.ArrowUp || k.w) : a === 'ui_down' ? !!(k.ArrowDown || k.s) : a === 'ui_accept' ? !!(k[' '] || k.Enter) : false; },
    is_key_pressed: (k) => !!GD.keys[k]
  };
  const gdCall = (n, fn, args) => {
    if (!n.f || typeof n.f[fn] !== 'function') return false;
    try { n.api.__reset(); n.f[fn].apply(null, args || []); } catch (e) { gdOut('Error in ' + n.name + '.' + fn + ': ' + (e && e.message || e), '#ff6b6b'); n.f = null; }
    return true;
  };
  const gdDraw = (ctx, nodes, editor) => {
    const cv = ctx.canvas; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1e2229'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (editor) { ctx.strokeStyle = '#2a2f38'; ctx.lineWidth = 1; for (let x = 0; x < cv.width; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); ctx.stroke(); } for (let y = 0; y < cv.height; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); } }
    const draw = (n) => {
      const o = n.props; if (o.visible === false) return;
      ctx.save(); ctx.translate(+o.position.x || 0, +o.position.y || 0); ctx.rotate(+o.rotation || 0); ctx.scale(+o.scale.x || 1, +o.scale.y || 1);
      if (n.type === 'Sprite') {
        const s = +o.size || 48;
        if (o.texture) { ctx.font = s + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = o.modulate || '#fff'; ctx.fillText(o.texture, 0, 0); }
        else { ctx.fillStyle = o.modulate || '#478cbf'; ctx.fillRect(-s / 2, -s / 2, s, s); }
      } else if (n.type === 'Label') { ctx.font = (+o.size || 16) + 'px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = o.modulate || '#fff'; ctx.fillText(String(o.text), 0, 0); }
      else if (editor && n.type === 'Node2D') { ctx.strokeStyle = '#e0e0e0'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.stroke(); }
      else if (editor && n.type === 'Timer') { ctx.font = '14px sans-serif'; ctx.fillText('⏱', 4, 16); }
      if (editor && n.id === GD.sel) { ctx.strokeStyle = '#ff8c1a'; ctx.lineWidth = 2; const s = n.type === 'Sprite' ? (+o.size || 48) / 2 + 3 : 10; ctx.strokeRect(-s, -s, s * 2, s * 2); }
      nodes.filter(c => c.parent === n.id).forEach(draw);
      ctx.restore();
    };
    nodes.filter(n => !nodes.some(p => p.id === n.parent)).forEach(draw);
  };
  const gdEditorNodes = () => GD.scene.nodes.map(n => ({ id: n.id, parent: n.parent, type: n.type, name: n.name, props: gdMakeProps(n) }));
  const gdRedraw = () => { const cv = g$('gd-cv'); if (!cv || GD.play) return; const ctx = cv.getContext('2d'); if (ctx) gdDraw(ctx, gdEditorNodes(), true); };
  window.gdRenderTree = function () {
    const box = g$('gd-tree'); if (!box || !GD.scene) return;
    const icon = { Node2D: '◯', Sprite: '🖼', Label: '🔤', Timer: '⏱' };
    const row = (n, d) => "<button class='w-full text-left px-1 py-0.5 rounded flex items-center gap-1 " + (n.id === GD.sel ? 'bg-[#478cbf] text-white' : 'hover:bg-[#363d4a] text-[#e0e0e0]') + "' style='padding-left:" + (4 + d * 12) + "px' onclick='gdSelect(" + n.id + ")'><span class='text-[#8eef97]'>" + icon[n.type] + '</span>' + esc(n.name) + (n.script && n.script.trim() ? " <span title='has script' class='text-[#a5b7f3]'>📜</span>" : '') + '</button>' + gdKids(n.id).map(c => row(c, d + 1)).join('');
    box.innerHTML = GD.scene.nodes.filter(n => !gdNode(n.parent)).map(n => row(n, 0)).join('');
  };
  window.gdSelect = function (id) { GD.sel = id; gdRenderTree(); gdRenderInspector(); gdRedraw(); };
  const gdField = (lab, key, val, type) => "<label class='flex items-center gap-1 py-0.5'><span class='w-16 text-[#a0a6b0]'>" + lab + "</span><input class='flex-1 min-w-0 px-1 bg-[#1e2229] border border-[#3b4250] text-[#e0e0e0] rounded' " + (type === 'checkbox' ? (val ? 'checked ' : '') : "value='" + esc(val) + "' ") + "type='" + (type || 'text') + "' data-k='" + key + "' onchange='gdSetProp(this)' oninput='gdSetProp(this)'/></label>";
  window.gdRenderInspector = function () {
    const box = g$('gd-insp'), n = GD.scene && gdNode(GD.sel); if (!box) return;
    if (!n) { box.innerHTML = "<i class='text-[#a0a6b0]'>Select a node</i>"; const s = g$('gd-script'); if (s) s.value = ''; return; }
    const p = n.p; let h = "<div class='font-bold text-[#8eef97] mb-1'>" + n.type + '</div>' + gdField('name', 'name', n.name);
    if (n.type !== 'Timer') { h += "<div class='text-[10px] text-[#478cbf] mt-1'>Transform</div>" + gdField('x', 'x', p.x, 'number') + gdField('y', 'y', p.y, 'number') + gdField('rotation°', 'rotd', Math.round((p.rot || 0) * 180 / Math.PI), 'number') + gdField('scale x', 'sx', p.sx, 'number') + gdField('scale y', 'sy', p.sy, 'number') + gdField('visible', 'visible', p.visible !== false, 'checkbox'); }
    if (n.type === 'Sprite') h += "<div class='text-[10px] text-[#478cbf] mt-1'>Sprite</div>" + gdField('texture', 'texture', p.texture || '') + gdField('size', 'size', p.size, 'number') + gdField('modulate', 'color', p.color || '#ffffff', 'color');
    if (n.type === 'Label') h += "<div class='text-[10px] text-[#478cbf] mt-1'>Label</div>" + gdField('text', 'text', p.text || '') + gdField('font size', 'size', p.size, 'number') + gdField('color', 'color', p.color || '#ffffff', 'color');
    if (n.type === 'Timer') h += "<div class='text-[10px] text-[#478cbf] mt-1'>Timer</div>" + gdField('wait_time', 'wait_time', p.wait_time, 'number') + gdField('autostart', 'autostart', !!p.autostart, 'checkbox') + "<div class='text-[10px] text-[#a0a6b0] mt-1'>On timeout calls _on_timeout() in this node's script and _on_" + esc(n.name) + "_timeout() in its parent's script.</div>";
    box.innerHTML = h;
    const s = g$('gd-script'); if (s) s.value = n.script || '';
    const sl = g$('gd-scriptlbl'); if (sl) sl.textContent = 'Script: ' + n.name + '.gd';
  };
  window.gdSetProp = function (el) {
    const n = gdNode(GD.sel); if (!n || !el) return; const k = el.getAttribute('data-k');
    let v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? parseFloat(el.value) || 0 : el.value;
    if (k === 'name') { v = String(v).replace(/[^\w]/g, '_') || n.type; n.name = v; gdRenderTree(); }
    else if (k === 'rotd') n.p.rot = v * Math.PI / 180;
    else n.p[k] = v;
    gdRedraw();
  };
  window.gdScriptEdit = function () { const n = gdNode(GD.sel), s = g$('gd-script'); if (n && s) { n.script = s.value; const t = g$('gd-tree'); if (t && /📜/.test(t.innerHTML) !== !!s.value.trim()) gdRenderTree(); } };
  window.gdAddNode = function () {
    if (GD.play) gdStop();
    const type = (g$('gd-addtype') || {}).value || 'Sprite', par = gdNode(GD.sel) ? GD.sel : 0;
    const base = { x: 240, y: 140, rot: 0, sx: 1, sy: 1, visible: true };
    if (type === 'Sprite') Object.assign(base, { texture: '⭐', size: 40, color: '#ffd166' });
    if (type === 'Label') Object.assign(base, { text: 'Hello Godot', size: 18, color: '#ffffff', x: 20, y: 60 });
    if (type === 'Timer') Object.assign(base, { wait_time: 1, autostart: true, x: 0, y: 0 });
    if (type === 'Node2D') { base.x = 0; base.y = 0; }
    let name = type, i = 2; while (GD.scene.nodes.some(n => n.name === name)) name = type + i++;
    const id = GD.scene.next++; GD.scene.nodes.push({ id, parent: par, type, name, p: base, script: '' });
    gdSelect(id); gdOut('Added ' + type + ' "' + name + '"', '#8eef97');
  };
  window.gdDelete = function () {
    if (GD.play) gdStop();
    const n = gdNode(GD.sel); if (!n) return;
    if (!gdNode(n.parent) && GD.scene.nodes.filter(x => !gdNode(x.parent)).length === 1) { gdOut('Cannot delete the scene root.', '#ffb86c'); return; }
    const kill = [n.id]; for (let i = 0; i < kill.length; i++) gdKids(kill[i]).forEach(c => kill.push(c.id));
    GD.scene.nodes = GD.scene.nodes.filter(x => kill.indexOf(x.id) < 0); GD.sel = n.parent || (GD.scene.nodes[0] || {}).id; gdSelect(GD.sel);
  };
  window.gdPlay = function () {
    if (GD.play) return; const cv = g$('gd-cv'); if (!cv) return; const ctx = cv.getContext('2d');
    gdOut('--- Playing scene ---', '#478cbf');
    const rt = { nodes: [] }; rt.nodes = JSON.parse(JSON.stringify(GD.scene.nodes)).map(n => ({ id: n.id, parent: n.parent, type: n.type, name: n.name, script: n.script, props: gdMakeProps(n) }));
    rt.nodes.forEach(n => {
      n.api = gdApi(rt); n.vars = {}; n.f = null;
      if (n.script && n.script.trim()) {
        try { const fn = gdCompile(n.script); n.f = {}; n.api.__reset(); fn(n.vars, n.api, n.props, n.f, gdInput); }
        catch (e) { gdOut('Parse error in ' + n.name + '.gd: ' + (e && e.message || e), '#ff6b6b'); n.f = null; }
      }
    });
    GD.rt = rt; GD.play = true;
    rt.nodes.forEach(n => gdCall(n, '_ready'));
    const pb = g$('gd-playbtn'); if (pb) pb.style.background = '#478cbf';
    let last = performance.now();
    const step = (t) => {
      if (!GD.play) return;
      const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t;
      rt.nodes.forEach(n => {
        if (n.type === 'Timer' && n.props.__running) {
          n.props.time_left -= dt;
          if (n.props.time_left <= 0) { n.props.time_left += +n.props.wait_time || 1; gdCall(n, '_on_timeout'); const par = rt.nodes.find(x => x.id === n.parent); if (par) gdCall(par, '_on_' + n.name + '_timeout'); }
        }
        gdCall(n, '_process', [dt]);
      });
      if (ctx) gdDraw(ctx, rt.nodes, false);
      GD.raf = requestAnimationFrame(step);
    };
    GD.raf = requestAnimationFrame(step); say('Playing scene'); xp(10, 'Played a Godot scene');
  };
  window.gdStop = function () {
    if (!GD.play) return; GD.play = false; if (GD.raf) cancelAnimationFrame(GD.raf); GD.raf = 0; GD.rt = null;
    const pb = g$('gd-playbtn'); if (pb) pb.style.background = '';
    gdOut('--- Stopped ---', '#478cbf'); gdRedraw();
  };
  window.gdSave = function () { if (lsSet('nx_godot_scene', GD.scene)) { gdOut('Scene saved to browser storage.', '#8eef97'); say('Scene saved'); } else gdOut('Could not save (storage full or blocked).', '#ff6b6b'); };
  const gdValid = (s) => s && Array.isArray(s.nodes) && s.nodes.every(n => n && typeof n.id === 'number' && n.p && ['Node2D', 'Sprite', 'Label', 'Timer'].indexOf(n.type) >= 0);
  const gdUse = (s, msg) => { if (GD.play) gdStop(); s.next = Math.max(s.next || 0, ...s.nodes.map(n => n.id + 1)); GD.scene = s; GD.sel = (s.nodes[0] || {}).id; gdRenderTree(); gdRenderInspector(); gdRedraw(); gdOut(msg, '#8eef97'); };
  window.gdLoad = function () { const s = lsGet('nx_godot_scene', null); if (gdValid(s)) gdUse(s, 'Scene loaded from browser storage.'); else gdOut('No saved scene yet.', '#ffb86c'); };
  window.gdNew = function () { gdUse(GD_DEFAULT(), 'New demo scene.'); };
  window.gdExport = function () { dl('main_scene.json', JSON.stringify(GD.scene, null, 2), 'application/json'); gdOut('Exported main_scene.json', '#8eef97'); };
  window.gdImport = function () { const f = g$('gd-file'); if (f) f.click(); };
  window.gdImportFile = function (inp) {
    const file = inp && inp.files && inp.files[0]; if (!file) return;
    const r = new FileReader();
    r.onload = () => { try { const s = JSON.parse(r.result); if (!gdValid(s)) throw new Error('not a scene file'); gdUse(s, 'Imported ' + file.name); } catch (e) { gdOut('Import failed: ' + e.message, '#ff6b6b'); } inp.value = ''; };
    r.readAsText(file);
  };
  window.gdClearOut = function () { const o = g$('gd-out'); if (o) o.innerHTML = ''; };
  APPS.godot = {
    l: 'Godot Engine', t: 'Godot Engine — Mini Scene Editor',
    h: `<div class='flex flex-col text-[11px] text-[#e0e0e0] bg-[#202531] rounded overflow-hidden border border-[#363d4a]' style='min-height:460px;font-family:"Noto Sans",Arial,sans-serif'>
      <div class='flex flex-wrap items-center gap-1 px-2 py-1 bg-[#262c3b] border-b border-[#363d4a]'>
        <b class='text-[#478cbf] mr-1'>◆ Godot Mini</b>
        <button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdNew()'>New</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdSave()'>Save</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdLoad()'>Load</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdExport()'>Export JSON</button><button class='px-2 py-0.5 rounded hover:bg-[#363d4a]' onclick='gdImport()'>Import JSON</button>
        <input id='gd-file' type='file' accept='.json,application/json' class='hidden' style='display:none' onchange='gdImportFile(this)' aria-label='Import scene file'/>
        <span class='flex-1'></span>
        <button id='gd-playbtn' class='px-3 py-0.5 rounded bg-[#363d4a] font-bold' onclick='gdPlay()' title='Play scene'>▶ Play</button><button class='px-3 py-0.5 rounded bg-[#363d4a] font-bold' onclick='gdStop()' title='Stop'>■ Stop</button>
        <a class='px-2 py-0.5 rounded bg-[#478cbf] text-white font-bold' href='https://editor.godotengine.org/' target='_blank' rel='noopener'>Open real Godot web editor ↗</a>
      </div>
      <div class='px-2 py-1 bg-[#3a3220] text-[#ffd98a] text-[10px]'>Note: the real Godot web editor needs cross-origin isolation (COOP/COEP headers for SharedArrayBuffer), which a Blogger page cannot provide, so it opens in its own tab. Below is a small working scene editor with a GDScript-like subset run in JavaScript.</div>
      <div class='grid gap-1 p-1 flex-1' style='grid-template-columns:150px 1fr 190px'>
        <div class='flex flex-col bg-[#262c3b] rounded p-1'><b class='text-[10px] text-[#a0a6b0]'>SCENE</b><div id='gd-tree' class='flex-1 overflow-auto mt-1' style='max-height:230px'></div>
          <div class='flex gap-1 mt-1'><select id='gd-addtype' class='flex-1 bg-[#1e2229] border border-[#3b4250] rounded' aria-label='Node type'><option>Sprite</option><option>Label</option><option>Timer</option><option>Node2D</option></select><button class='px-1 rounded bg-[#478cbf] text-white' onclick='gdAddNode()' title='Add child node'>＋</button><button class='px-1 rounded bg-[#5a2a2a]' onclick='gdDelete()' title='Delete node'>🗑</button></div></div>
        <div class='flex flex-col gap-1'><canvas id='gd-cv' width='480' height='270' class='w-full rounded border border-[#363d4a] bg-[#1e2229]' tabindex='0' aria-label='2D viewport. Drag the selected node to move it.'></canvas>
          <div class='flex items-center justify-between'><b id='gd-scriptlbl' class='text-[10px] text-[#a5b7f3]'>Script</b><span class='text-[9px] text-[#a0a6b0]'>_ready, _process(delta), position, rotation, scale, text, print, get_node, Input.is_action_pressed</span></div>
          <textarea id='gd-script' spellcheck='false' class='w-full font-mono text-[11px] bg-[#1d2129] text-[#cdcfd2] border border-[#363d4a] rounded p-1' style='height:120px;tab-size:4' aria-label='Node script' oninput='gdScriptEdit()'></textarea></div>
        <div class='flex flex-col bg-[#262c3b] rounded p-1'><b class='text-[10px] text-[#a0a6b0]'>INSPECTOR</b><div id='gd-insp' class='overflow-auto mt-1' style='max-height:380px'></div></div>
      </div>
      <div class='px-1 pb-1'><div class='flex justify-between text-[10px] text-[#a0a6b0]'><b>OUTPUT</b><button onclick='gdClearOut()'>Clear</button></div><div id='gd-out' role='log' aria-live='polite' class='font-mono text-[10px] bg-[#1d2129] rounded p-1 overflow-auto' style='height:70px'></div></div>
    </div>`,
    mount() {
      const s = lsGet('nx_godot_scene', null);
      GD.scene = gdValid(s) ? s : GD_DEFAULT(); GD.sel = (GD.scene.nodes[0] || {}).id; GD.play = false; GD.keys = {};
      gdRenderTree(); gdRenderInspector(); gdRedraw();
      gdOut('Godot Mini ready. Press ▶ Play to run the scene.', '#478cbf');
      const cv = g$('gd-cv');
      const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / (r.width || cv.width), y: (e.clientY - r.top) * cv.height / (r.height || cv.height) }; };
      const world = (n) => { let x = 0, y = 0, c = n; while (c) { x += +c.p.x || 0; y += +c.p.y || 0; c = gdNode(c.parent); } return { x, y }; };
      if (cv) {
        cv.onpointerdown = (e) => {
          if (GD.play) return; const m = pt(e); let best = null, bd = 30;
          GD.scene.nodes.forEach(n => { if (n.type === 'Timer') return; const w = world(n), d = Math.hypot(w.x - m.x, w.y - m.y - (n.type === 'Label' ? -6 : 0)); if (d < bd) { bd = d; best = n; } });
          if (best) { gdSelect(best.id); GD.drag = { id: best.id, mx: m.x, my: m.y, x: best.p.x, y: best.p.y }; }
        };
        cv.onpointermove = (e) => { if (!GD.drag || GD.play) return; const m = pt(e), n = gdNode(GD.drag.id); if (!n) return; n.p.x = Math.round(GD.drag.x + m.x - GD.drag.mx); n.p.y = Math.round(GD.drag.y + m.y - GD.drag.my); gdRedraw(); };
        cv.onpointerup = () => { if (GD.drag) { GD.drag = null; gdRenderInspector(); } };
      }
      const kd = (e) => { if (GD.play) GD.keys[e.key] = true; }, ku = (e) => { GD.keys[e.key] = false; };
      window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
      const ta = g$('gd-script'); if (ta) ta.onkeydown = (e) => { if (e.key === 'Tab') { e.preventDefault(); const s0 = ta.selectionStart; ta.value = ta.value.slice(0, s0) + '    ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s0 + 4; gdScriptEdit(); } };
      addCleanup(() => { GD.play = false; if (GD.raf) cancelAnimationFrame(GD.raf); GD.raf = 0; window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); });
    }
  };
})();

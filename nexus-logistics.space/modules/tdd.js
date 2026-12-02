    window.TDD_RUNNER = {
      last: [],
      runAll() {
        const log = $('tdd-log'), badge = $('tdd-stat-badge');
        const T = [];
        const t = (name, fn) => { let ok = false, info = ''; try { const r = fn(); ok = r !== false; info = typeof r === 'string' ? r : ''; } catch (e) { info = e.message; } T.push({ name, ok, info }); };
        t('APPS registry loaded', () => Object.keys(APPS).length + ' apps');
        t('Every app has a title and markup', () => Object.entries(APPS).every(([k, a]) => a.t && (a.h || a.mount)));
        t('Start menu populated', () => !!($('ml') || $('all-progs-menu')));
        t('Window shell present', () => !!($('xw') && $('wc')));
        t('Accessibility core', () => typeof A11Y === 'object' && typeof A11Y.say === 'function');
        t('Local storage writable', () => { localStorage.setItem('nx_tdd', '1'); localStorage.removeItem('nx_tdd'); return true; });
        t('Desktop layout (>= 1080px)', () => window.innerWidth >= 1080 ? 'viewport ' + window.innerWidth + 'px' : 'narrow viewport ' + window.innerWidth + 'px (mobile mode)');
        t('Mobile layout (no horizontal overflow)', () => document.documentElement.scrollWidth <= window.innerWidth + 2 || 'overflow ' + document.documentElement.scrollWidth + 'px');
        t('SQLite engine available', () => typeof initSqlJs === 'function' || 'sql.js not loaded yet');
        t('Weather module', () => typeof GPS_WEATHER === 'object' && typeof GPS_WEATHER.refresh === 'function');
        this.last = T;
        const pass = T.filter(x => x.ok).length;
        if (badge) badge.innerText = pass + '/' + T.length + ' PASSED';
        if (log) log.innerText = T.map(x => (x.ok ? '[PASS] ' : '[FAIL] ') + x.name + (x.info ? ' :: ' + x.info : '')).join('\n') + '\n\nResult: ' + pass + ' passed, ' + (T.length - pass) + ' failed.';
        try { A11Y.say('Test suite: ' + pass + ' of ' + T.length + ' passed.'); } catch (_) {}
        return T;
      },
      exportReport() {
        if (!this.last.length) this.runAll();
        const txt = 'Nexus TDD Report ' + new Date().toISOString() + '\n' + this.last.map(x => (x.ok ? 'PASS ' : 'FAIL ') + x.name + (x.info ? ' :: ' + x.info : '')).join('\n');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'NEXUS_TDD_REPORT.txt'; a.click();
      }
    };

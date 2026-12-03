#!/usr/bin/env python3
"""Build the data that eidolons.html shows: the Blogger theme XML index and the
redirect map for both blogs. Writes:
  out/libs/redirects.json, out/libs/redirects.xml, out/libs/tools/themes.json
and rewrites the two <script type="application/json"> blocks inside
out/libs/eidolons.html (ids: eid-themes, eid-redirects) when that file exists.

Usage (from the project root):
  python3 out/libs/tools/build-eidolons-data.py [--repo /path/to/nexus-logistics clone] [--no-net]
Feeds are public Blogger JSON feeds; no keys, no login.
"""
import hashlib, json, os, re, sys, glob, datetime, urllib.request, urllib.error, html

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIBS = os.path.join(ROOT, 'out', 'libs')
OWNER_REPO = 'FRIONEL-LOVELESS/nexus-logistics'
args = sys.argv[1:]
REPO = args[args.index('--repo') + 1] if '--repo' in args else None
NONET = '--no-net' in args
UA = {'User-Agent': 'Mozilla/5.0 (Nexus Eidolons redirect builder)'}

BLOGS = [
    {'key': 'life', 'name': 'Nexus Logistics (.life)', 'canonical': 'https://www.nexuslogistics.life',
     'blogspot': ['nexus-logistics-aplus.blogspot.com'], 'apex': 'nexuslogistics.life'},
    {'key': 'space', 'name': 'Nexus Logistics Space (.space)', 'canonical': 'https://www.nexuslogistics.space',
     'blogspot': ['nexus-logistics.blogspot.com'], 'apex': 'nexuslogistics.space'},
]
# Path redirects worth adding in Blogger > Settings > Errors and redirects > Custom redirects.
# status: 'removed' = page existed and was deleted; 'proposed' = alias that helps visitors.
CUSTOM = [
    ('life', '/p/nexus-logistics-space.html', 'https://www.nexuslogistics.space/', 'removed',
     'Page was trashed on .life on 2026-12-02; the XP desktop now lives only on .space.'),
    ('life', '/p/about-us.html', '/p/about.html', 'proposed', '.space calls this page about-us; same alias on .life.'),
    ('life', '/2026/11/blog-post1.html', '/2026/11/httpsnexus-logistics-aplus.blogspot.com202611blog-post1.htm.html', 'proposed',
     'The opening post was titled with its old blog-post1 address (inferred from the title); this sends that address to it.'),
    ('space', '/p/about.html', '/p/about-us.html', 'proposed', '.life calls this page about; same alias on .space.'),
    ('space', '/p/portfolio.html', 'https://www.nexuslogistics.life/p/portfolio.html', 'proposed', 'Portfolio lives on .life.'),
    ('space', '/p/owakas.html', 'https://www.nexuslogistics.life/p/owakas.html', 'proposed', "O'WAKA'S shop page lives on .life."),
    ('space', '/p/nexus-time-machine.html', 'https://www.nexuslogistics.life/p/nexus-time-machine.html', 'proposed', 'Time Machine page lives on .life.'),
]


def get(url, timeout=25, tries=4):
    import time
    for i in range(tries):
        st, final, body = _get(url, timeout)
        if st not in (429, 503) or i == tries - 1:
            return st, final, body
        time.sleep(3 * (i + 1))


def _get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.geturl(), r.read()
    except urllib.error.HTTPError as e:
        return e.code, url, b''
    except Exception as e:  # offline etc.
        return 0, url, str(e).encode()


def feed(blog, kind):
    url = blog['canonical'] + '/feeds/' + kind + '/default?alt=json&max-results=500'
    st, _, body = get(url)
    if st != 200:
        return url, []
    d = json.loads(body.decode('utf-8'))
    out = []
    for e in d.get('feed', {}).get('entry', []):
        alt = [l['href'] for l in e.get('link', []) if l.get('rel') == 'alternate']
        if not alt:
            continue
        out.append({'title': html.unescape(e.get('title', {}).get('$t', '')).strip(), 'url': alt[0],
                    'published': e.get('published', {}).get('$t', '')[:10], 'updated': e.get('updated', {}).get('$t', '')[:10]})
    return url, out


def build_redirects():
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    entries, rows, sources, blogs_out = [], [], [], []
    for b in BLOGS:
        counts = {}
        for kind, ftype in (('posts', 'post'), ('pages', 'page')):
            src, items = ([], []) if NONET else feed(b, kind)
            if src:
                sources.append(src)
            counts[ftype] = len(items)
            for it in items:
                can = it['url'].replace('http://', 'https://')
                path = re.sub(r'^https?://[^/]+', '', can)
                entries.append({'blog': b['key'], 'type': ftype, 'title': it['title'], 'path': path, 'canonical': can, 'published': it['published']})
                variants = [
                    ('mobile', can + '?m=1'), ('mobile', can + '?m=0'),
                    ('http', 'http://www.' + b['apex'] + path), ('apex', 'https://' + b['apex'] + path), ('apex', 'http://' + b['apex'] + path),
                ]
                for h in b['blogspot']:
                    variants += [('blogspot', 'https://' + h + path), ('blogspot', 'http://' + h + path), ('blogspot', 'https://' + h + path + '?m=1')]
                for t, v in variants:
                    rows.append({'blog': b['key'], 'type': t, 'from': v, 'to': can, 'title': it['title'], 'kind': ftype, 'handled': 'automatic'})
        blogs_out.append({'key': b['key'], 'name': b['name'], 'canonical': b['canonical'], 'blogspot': b['blogspot'], 'posts': counts.get('post', 0), 'pages': counts.get('page', 0)})
    custom = []
    for key, frm, to, status, why in CUSTOM:
        b = next(x for x in BLOGS if x['key'] == key)
        dest = to if to.startswith('http') else b['canonical'] + to
        live_from = live_to = None
        if not NONET:
            live_from = get(b['canonical'] + frm)[0]
            live_to = get(dest)[0]
        custom.append({'blog': key, 'from': frm, 'to': to, 'destination': dest, 'permanent': True, 'status': status, 'why': why,
                       'checked': {'from_status': live_from, 'to_status': live_to, 'at': now}})
    # spot-check the automatic host/mobile redirects (first post of each blog)
    checks = []
    if not NONET:
        for b in BLOGS:
            e = next((x for x in entries if x['blog'] == b['key']), None)
            if not e:
                continue
            for v in (e['canonical'] + '?m=1', 'http://' + b['apex'] + e['path'], 'https://' + b['blogspot'][0] + e['path']):
                st, final, _ = get(v)
                checks.append({'from': v, 'status': st, 'final': final, 'ok': st == 200 and final.split('?')[0] == e['canonical']})
    return {'generated': now, 'sources': sources, 'blogs': blogs_out, 'entries': entries, 'custom': custom, 'variants': rows, 'checks': checks,
            'notes': ['Host, http, apex and ?m=1 variants are already redirected by Blogger itself (custom domain + HTTPS redirect are on). They are listed so every old address has a known canonical target; they need no setting.',
                      'Only the "custom" list needs entering in Blogger > Settings > Errors and redirects > Custom redirects (From = path, To = path or full URL, Permanent = on). Blogger matches the path only, without the ?m=1 query.',
                      'Nothing here has been applied in Blogger.']}


def write_redirect_files(R):
    with open(os.path.join(LIBS, 'redirects.json'), 'w') as f:
        json.dump(R, f, indent=1, ensure_ascii=False)
    q = lambda s: html.escape(s, quote=True)
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<!-- Nexus Logistics redirect map, generated ' + R['generated'] + '.',
             '     type="custom": enter in Blogger > Settings > Errors and redirects > Custom redirects (not applied yet).',
             '     type="mobile|http|apex|blogspot": already handled automatically by Blogger; listed for reference. -->',
             '<redirects generated="' + R['generated'] + '">']
    for c in R['custom']:
        lines.append('  <redirect blog="%s" type="custom" status="%s" from="%s" to="%s" permanent="true"/>' % (c['blog'], c['status'], q(c['from']), q(c['to'])))
    for v in R['variants']:
        lines.append('  <redirect blog="%s" type="%s" from="%s" to="%s" permanent="true"/>' % (v['blog'], v['type'], q(v['from']), q(v['to'])))
    lines.append('</redirects>')
    with open(os.path.join(LIBS, 'redirects.xml'), 'w') as f:
        f.write('\n'.join(lines) + '\n')


def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()


def build_themes():
    files = sorted(glob.glob(os.path.join(ROOT, 'out', '*.xml')) + glob.glob(os.path.join(ROOT, 'out', 'life', '*.xml')) +
                   glob.glob(os.path.join(ROOT, 'out', 'backups', '*')) + glob.glob(os.path.join(ROOT, 'backups', '*.xml')))
    repo_files = {}
    if REPO and os.path.isdir(REPO):
        for p in glob.glob(os.path.join(REPO, '**', '*.xml'), recursive=True):
            rel = os.path.relpath(p, REPO)
            if '/kimbacat-server/' in '/' + rel:
                continue
            repo_files[rel] = md5(p)
    by_md5 = {}
    for rel, h in repo_files.items():
        by_md5.setdefault(h, []).append(rel)
    out = []
    for p in files:
        name = os.path.basename(p)
        rel = os.path.relpath(p, ROOT)
        st = os.stat(p)
        blog = 'life' if 'life' in name else 'space'
        m = re.search(r'-v(\d+)\.xml$', name)
        ver = ('v' + m.group(1)) if m else ('v1 (fixed)' if 'fixed' in name and not name.endswith('.bak') else 'backup')
        if name.endswith('.bak'):
            ver = 'v1 (fixed, .bak)'
        status = 'archived (superseded)'
        if rel.startswith('out/backups') or rel.startswith('backups'):
            status = 'backup of the live theme'
            if 'before-v7' in name: status = 'backup: live .space theme before v7'
            if 'life-before-upgrade' in name: status = 'backup: live .life theme before v2'
            if 'live-theme-2026-12-02' in name: status = 'backup: original live .space theme (2026-12-02)'
        if name == 'nexus-sp4-blogger-v11.xml': status = 'LIVE on .space (installed 2026-12-03)'
        if name == 'nexuslogistics-life-v2.xml': status = 'LIVE on .life (installed 2026-12-03)'
        if name == 'nexus-sp4-blogger-v12.xml': status = 'v12 in progress (not installed)'
        if blog == 'life' and re.search(r'-v3\.xml$', name): status = '.life v3 in progress (not installed)'
        h = md5(p)
        repo_match = by_md5.get(h, [])
        same_name = [r for r in repo_files if os.path.basename(r) == name]
        repo_path = repo_match[0] if repo_match else (same_name[0] if same_name else None)
        out.append({'file': rel, 'name': name, 'blog': blog, 'version': ver, 'bytes': st.st_size,
                    'modified': datetime.datetime.fromtimestamp(st.st_mtime).strftime('%Y-%m-%d %H:%M'), 'md5': h, 'status': status,
                    'repo_path': repo_path, 'repo_identical': bool(repo_match),
                    'raw': ('https://raw.githubusercontent.com/%s/main/%s' % (OWNER_REPO, repo_path)) if repo_path else None})
    listed = {o['repo_path'] for o in out if o['repo_path']}
    for rel in sorted(repo_files):
        if rel not in listed:
            out.append({'file': None, 'name': os.path.basename(rel), 'blog': 'life' if 'life' in rel else 'space', 'version': 'repo copy',
                        'bytes': os.path.getsize(os.path.join(REPO, rel)), 'modified': None, 'md5': repo_files[rel],
                        'status': 'repo only (no matching project file)', 'repo_path': rel, 'repo_identical': True,
                        'raw': 'https://raw.githubusercontent.com/%s/main/%s' % (OWNER_REPO, rel)})
    return out


def inject(themes, R):
    p = os.path.join(LIBS, 'eidolons.html')
    if not os.path.exists(p):
        return False
    s = open(p).read()
    def put(s, id_, data):
        blob = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
        return re.sub(r'(<script type="application/json" id="%s">)(.*?)(</script>)' % id_, lambda m: m.group(1) + blob + m.group(3), s, flags=re.S)
    slim = {k: R[k] for k in ('generated', 'sources', 'blogs', 'entries', 'custom', 'checks', 'notes')}
    slim['variants'] = [[v['blog'], v['type'], v['from'], v['to']] for v in R['variants']]
    s = put(s, 'eid-themes', themes)
    s = put(s, 'eid-redirects', slim)
    open(p, 'w').write(s)
    return True


if __name__ == '__main__':
    R = build_redirects()
    write_redirect_files(R)
    T = build_themes()
    os.makedirs(os.path.join(LIBS, 'tools'), exist_ok=True)
    with open(os.path.join(LIBS, 'tools', 'themes.json'), 'w') as f:
        json.dump(T, f, indent=1)
    print('entries', len(R['entries']), 'variants', len(R['variants']), 'custom', len(R['custom']), 'themes', len(T), 'injected', inject(T, R))
    for c in R['custom']:
        print(' custom', c['blog'], c['from'], '->', c['to'], c['checked'])
    for c in R['checks']:
        print(' check', c)

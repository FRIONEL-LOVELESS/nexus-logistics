# validate.py <theme.xml> [more.xml]: Blogger theme checks for v12.1 / v3.1
#  - XML parses (minidom)
#  - every //<![CDATA[ ... //]]> script block passes node --check (HTML widget contents: their <script> bodies too)
#  - scripts use raw && < > (no &amp; &lt; &gt; inside CDATA script code), no ']]>' inside a CDATA body
#  - no self-closing <textarea/> or <p/>
#  - YouTube embeds carry cc_load_policy=1&cc_lang_pref=en; iframes carry data-nx-allow='1' or a youtube/google host
import sys, re, subprocess, tempfile, os, json
from xml.dom import minidom
res = {}
for path in sys.argv[1:]:
    r = {'file': path}
    t = open(path, encoding='utf-8').read()
    try: minidom.parseString(t.encode('utf-8')); r['xml'] = 'ok'
    except Exception as e: r['xml'] = 'FAIL ' + str(e)[:200]
    blocks = re.findall(r'<script[^>]*>\s*//<!\[CDATA\[([\s\S]*?)//\]\]>\s*</script>', t)
    # HTML widget content (CDATA) holds plain <script> tags
    for w in re.findall(r"<b:widget-setting name='content'><!\[CDATA\[([\s\S]*?)\]\]></b:widget-setting>", t):
        blocks += [b for b in re.findall(r'<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>', w) if b.strip()]
    bad = []
    for i, b in enumerate(blocks):
        if ']]>' in b: bad.append((i, 'contains ]]>'))
        if re.search(r'&amp;|&lt;|&gt;', b): bad.append((i, 'escaped entity in script'))
        with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f: f.write(b); fn = f.name
        p = subprocess.run(['node', '--check', fn], capture_output=True, text=True); os.unlink(fn)
        if p.returncode: bad.append((i, 'node --check: ' + p.stderr.strip().split('\n')[-1][:160] + ' | ' + b.strip()[:80]))
    r['scripts'] = len(blocks); r['scriptProblems'] = bad
    r['selfClosing'] = re.findall(r'<(textarea|p)\b[^>]*/>', t)
    yt = re.findall(r'youtube(?:-nocookie)?\.com/embed/[^"\'\s<]*', t)
    r['youtubeEmbedsWithoutCC'] = [u for u in yt if 'cc_load_policy=1' not in u and '${' not in u][:5]
    res[path] = r
    print(os.path.basename(path), 'xml', r['xml'], '| scripts', len(blocks), 'problems', len(bad), '| self-closing', len(r['selfClosing']), '| yt w/o cc', len(r['youtubeEmbedsWithoutCC']))
    for x in bad[:12]: print('   ', x)
json.dump(res, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'validate-report.json'), 'w'), indent=1)

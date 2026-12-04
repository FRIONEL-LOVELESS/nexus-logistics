# make_test_doc.py <raw.html> <patch.json> <out.html>: apply a theme's rendered-HTML edits to the live page (SHA pins skipped:
# the click test serves the local bundle in place of the jsDelivr one)
import sys, json, re
raw, pj, out = sys.argv[1:4]
h = open(raw, encoding='utf-8').read()
for o, n in json.load(open(pj)):
    if re.fullmatch(r'[0-9a-f]{7,40}', o): continue
    assert h.count(o) >= 1, o[:80]
    h = h.replace(o, n, 1)
open(out, 'w', encoding='utf-8').write(h); print('wrote', out)

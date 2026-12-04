# build_life_v31.py: out/life/nexuslogistics-life-v3.xml -> out/life/nexuslogistics-life-v3.1.xml (Dec 4 2026)
# usage: python3 build_life_v31.py <SHA of the commit holding nexuslogistics.life/owakas-inpage.js 1.3>
# Every replacement is asserted. Writes work/v121/patch_html_life.json (same edits against Blogger's rendered HTML).
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(ROOT, 'out', 'life')
SHA = sys.argv[1] if len(sys.argv) > 1 else '@@SHA@@'
t = open(os.path.join(OUT, 'nexuslogistics-life-v3.xml'), encoding='utf-8').read()
EDITS = []
def rep(old, new, html=None):
    global t
    assert t.count(old) == 1, ('count', t.count(old), old[:100]); t = t.replace(old, new)
    if html is not False: EDITS.append(html or [old, new])

# 1) O'WAKA'S 1.3 (vault view, no Storefront call at page load)
rep('nexus-logistics@7cc5a85/nexuslogistics.life/owakas-inpage.js', 'nexus-logistics@' + SHA + '/nexuslogistics.life/owakas-inpage.js')
# 2) cross-domain redirect: the Space page lives on nexuslogistics.space
R = "<script>//<![CDATA[\n(function(){if(location.pathname==='/p/nexus-logistics-space.html')location.replace('https://www.nexuslogistics.space/');})();\n//]]></script>\n"
rep("  <head>\n", "  <head>\n    " + R, html=['<head>', '<head>' + R.replace('//<![CDATA[', '').replace('//]]>', '')])
# 3) UBI-HARD weather: correct Open-Meteo URL; fetched only when the visitor opens the panel or picks a city; cached
rep("fetch(`https://open-meteo.com{d[4]}&longitude=${d[5]}&daily=",
    "if(!$('uh-cb').classList.contains('op'))return;\nconst ck='uh_wx_'+a;try{const c=JSON.parse(sessionStorage.getItem(ck)||'null');if(c&&c.t>Date.now()-1800000){C[a]=c.w;return rW(c.w);}}catch(e){}\ntry{fetch(`https://api.open-meteo.com/v1/forecast?latitude=${d[4]}&longitude=${d[5]}&daily=")
i = t.index("try{fetch(`https://api.open-meteo.com/v1/forecast?latitude=${d[4]}")
j = t.index('\n', i)
line = t[i:j]
assert line.endswith(".catch(()=>{})};"), line[-60:]
nl = line.replace(".then(r=>r.json())", ".then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})", 1)
nl = nl.replace("if(D[a]===d)rW(C[a])", "try{sessionStorage.setItem(ck,JSON.stringify({t:Date.now(),w:C[a]}))}catch(e){}if(D[a]===d)rW(C[a])", 1)
nl = nl[:-len(".catch(()=>{})};")] + ".catch(()=>{if(D[a]===d)$('uh-mt').textContent+=' // live forecast unavailable, showing typical values'})}catch(e){}};"
t = t[:i] + nl + t[j:]
EDITS.append([line, nl])
rep("$('uh-tg').onclick=e=>{e.stopPropagation();const o=$('uh-cb').classList.toggle('op');$('uh-ch').classList.toggle('op',o);if(!o)sD(false)};",
    "$('uh-tg').onclick=e=>{e.stopPropagation();const o=$('uh-cb').classList.toggle('op');$('uh-ch').classList.toggle('op',o);if(!o)sD(false);else u()};")
# 4) Ubuntu shell: Activities shows the Overview (Gadgets opens the panel); rows and dock items whose target is not on the page are hidden
rep("    if (act) { act.addEventListener('click', openPanel); }",
    "    if (act) { act.addEventListener('click', function () { var i0 = Math.max(0, idx); if (ov) { goTo(ov); flash(ov); } if (tabs[i0]) { tabs[i0].focus(); } running(null); }); }")
rep("    qa('.nxu-row').forEach(function (row) {",
    "    qa('.nxu-row').forEach(function (row) { var tid = (row.getAttribute('href') || '').replace(/^#/, ''); if (tid && !d.getElementById(tid)) { var li = row.closest('li'); (li || row).setAttribute('hidden', 'hidden'); } });\n    qa('#nxu-dock .nxu-launch[data-kind=gadget]').forEach(function (b) { if (!d.getElementById(b.getAttribute('data-target') || '')) { b.setAttribute('hidden', 'hidden'); } });\n    qa('.nxu-row').forEach(function (row) {")
# 5) TV app button on a computer: explain instead of failing silently
rep("}else{location.href='wvc-x-callback://open?url='+encodeURIComponent(location.href)}}",
    "}else if(/iPhone|iPad/i.test(navigator.userAgent)){location.href='wvc-x-callback://open?url='+encodeURIComponent(location.href)}else{try{navigator.clipboard&&navigator.clipboard.writeText(location.href).catch(function(){})}catch(e){}alert('The TV app button opens Web Video Caster on a phone. This page link is copied: open it in the app on your phone or TV browser.')}}")
# 6) ULTRA GODZILLA: say why ULTRA is not ready
rep("if(ul||sc<3)return;", "if(ul)return;if(sc<3){msg(`COLLECT 3 S-CELLS ON THE MAP FIRST (${sc}/3)`);return;}")
open(os.path.join(OUT, 'nexuslogistics-life-v3.1.xml'), 'w', encoding='utf-8').write(t)
json.dump(EDITS, open(os.path.join(HERE, 'patch_html_life.json'), 'w'), indent=1)
print('wrote v3.1', len(t.encode('utf-8')), 'edits', len(EDITS))

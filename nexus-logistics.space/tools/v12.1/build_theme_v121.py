# build_theme_v121.py: out/nexus-sp4-blogger-v12.xml -> out/nexus-sp4-blogger-v12.1.xml (Dec 4 2026)
# usage: python3 build_theme_v121.py <SHA>   (SHA of the commit that holds nexus-logistics.space/nexus-modules.js v12.1)
# Never edits the v12 file; every replacement is asserted. Also writes work/v121/patch_html.json: the same edits
# expressed against Blogger's rendered HTML, so the click test can run the new theme on top of the live page.
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = os.path.join(ROOT, 'out')
SHA = sys.argv[1] if len(sys.argv) > 1 else '@@SHA@@'
OLD_SHA = 'bbb9b168510247b3dac1c9637c8cdb4320578d7c'
t = open(os.path.join(OUT, 'nexus-sp4-blogger-v12.xml'), encoding='utf-8').read()
HTML_EDITS = []
def rep(old, new, count=1, html=None):
    global t
    n = t.count(old); assert n == count, ('expected %d, found %d' % (count, n), old[:100])
    t = t.replace(old, new)
    if html is not False: HTML_EDITS.append(html or [old, new])

# 1) jsDelivr pins (bundle, css, og image) -> the v12.1 commit
n = t.count(OLD_SHA); assert n >= 3, n
t = t.replace(OLD_SHA, SHA); HTML_EDITS.append([OLD_SHA, SHA])
# 2) cross-domain redirects: these pages live on nexuslogistics.life
REDIR = "<script>//<![CDATA[\n(function(){var p=location.pathname;if(/^\\/p\\/(portfolio|owakas|nexus-time-machine)\\.html$/.test(p))location.replace('https://www.nexuslogistics.life'+p+location.search+location.hash);})();\n//]]></script>\n"
rep("  <meta charset='utf-8'/>\n", "  <meta charset='utf-8'/>\n  " + REDIR, html=['<head>', '<head>' + REDIR.replace('//<![CDATA[', '').replace('//]]>', '')])
# 3) kernel: store policies load with the shop (no timer at page load)
rep("var V = W.nxV12 = { version: '12.0.0' };", "var V = W.nxV12 = { version: '12.1.0' };")
rep("  var start = function () { setTimeout(function () { V.loadPolicies(); }, 1500); };\n  if (D.readyState === 'complete') start(); else W.addEventListener('load', start);",
    "  /* v12.1: policies load when the visitor opens the shop (OWKVault calls nxV12.loadPolicies), never on a timer */")
rep("    var box = D.getElementById('nx-shop-pol'); if (!box || box.getAttribute('data-done')) return;\n    box.setAttribute('data-done', '1');",
    "    var box = D.getElementById('nx-shop-pol'); if (!box || box.getAttribute('data-done')) return;\n    box.setAttribute('data-done', '1');\n    try { var ch = sessionStorage.getItem('nx_pol_v1'); if (ch) { box.innerHTML = ch; return; } } catch (e) {}")
rep("      if (h) box.innerHTML = h;", "      if (h) { box.innerHTML = h; try { sessionStorage.setItem('nx_pol_v1', h); } catch (e) {} }")
# 4) boot: no weather fetch at page load
rep("() => CRYPTO_GUARD.init(), () => GPS_WEATHER.refresh(), () => POWER_ECO.init()", "() => CRYPTO_GUARD.init(), () => POWER_ECO.init()")
rep("<div class='ln' id='sb-w-cond'>Condition: loading</div>", "<div class='ln' id='sb-w-cond'>Condition: not loaded yet. Press Use my location or Full radar.</div>",
    html=['Condition: loading</div>', 'Condition: not loaded yet. Press Use my location or Full radar.</div>'])
# 5) address bar: a real field (v12.1 bundle adds the behavior; it also upgrades old markup)
rep("<span class='f'><span aria-hidden='true'>&#128421;</span> https://www.nexuslogistics.space/</span>",
    "<input aria-label='Address: type a program, a page of this site, or a web address' autocomplete='off' id='nx-addr' spellcheck='false' type='text' value='https://www.nexuslogistics.space/'/>", html=False)
# 6) window menu: File no longer doubles as the Start button (the bundle builds the drop-down menus)
rep("<button onclick='tgM()' type='button'>File</button>", "<button aria-expanded='false' aria-haspopup='menu' type='button'>File</button>", html=False)
# 7) Start menu: E-mail and Wayback items do what they say
rep("""onclick='alert("Nexus Mail: 2 messages waiting.")'>""", """onclick='nxCloseStart(); location.href="/p/contact.html"'>""", html=False)
rep("""<div role='button' tabindex='0' class='menu-item' onclick='openApp("moarzilla")'>🕰 Wayback Machine Crawler</div>""",
    """<div role='button' tabindex='0' class='menu-item' onclick='openApp("wayback")'>🕰 Wayback Machine Crawler</div>""", html=False)
# 8) media deck CAST on a computer: say what is needed instead of failing silently
rep("function mCast(){\n  var u=mDl(mCur()[2]);\n",
    "function mCast(){\n  var u=mDl(mCur()[2]);\n  if(!/Android|iPhone|iPad/i.test(navigator.userAgent)){try{if(navigator.clipboard)navigator.clipboard.writeText(u).catch(function(){});}catch(e){}say('CAST NEEDS THE WEB VIDEO CASTER APP ON A PHONE. LINK COPIED: OPEN IT THERE, OR USE SHARE.');return;}\n")
# 9) sound (Jonathan's screen recording, Dec 4): no boot chord, every beep through Gundam.Sound (soft, gesture-only,
#    master mute), and the Growth coach never speaks on its own (the v12.1 bundle adds the spoken-guide toggle)
rep("() => M_.t([523, 659, 784, 1046], 0.25, 'sine', 0.05), ", "")
rep("      t(fs, d = 0.1, tp = 'sine', gv = 0.04, lpf = 0) {\n        if (A11Y.st.calm) return;",
    "      t(fs, d = 0.1, tp = 'sine', gv = 0.04, lpf = 0) {\n        if (A11Y.st.calm) return;\n        if (window.Gundam && Gundam.Sound && Gundam.Sound.tone) { Gundam.Sound.tone(fs, d, { type: tp === 'triangle' ? 'triangle' : 'sine', gain: gv }); return; }\n        return; /* no raw oscillator: sounds wait for Gundam.Sound (soft, gesture-only, master mute) */")
rep("function tone(f,d,type,vol,ramp){\n  var c=actx();if(!c)return;",
    "function tone(f,d,type,vol,ramp){\n  if(W.Gundam&&W.Gundam.Sound&&W.Gundam.Sound.tone){W.Gundam.Sound.tone([f],d,{type:type==='triangle'?'triangle':'sine',gain:Math.min(.05,vol||.04)});return;}\n  var c=actx();if(!c)return;")
rep("        coach(msg) {\n          if (!('speechSynthesis' in window)) return;",
    "        coach(msg) {\n          if (window.Gundam && Gundam.Sound && Gundam.Sound.speak) { Gundam.Sound.speak(msg, { rate: 0.95 }); return; }\n          return; /* speech only through Gundam.Sound: opt-in spoken guide, master mute */\n          if (!('speechSynthesis' in window)) return;")
assert ']]>' in t
out = os.path.join(OUT, 'nexus-sp4-blogger-v12.1.xml')
open(out, 'w', encoding='utf-8').write(t)
json.dump(HTML_EDITS, open(os.path.join(HERE, 'patch_html_space.json'), 'w'), indent=1)
print('wrote', out, len(t.encode('utf-8')), 'bytes; html edits', len(HTML_EDITS))

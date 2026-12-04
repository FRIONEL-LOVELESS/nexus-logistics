# build_owakas_13.py: work/life-v3/owakas-inpage.js (1.2) -> work/v121/owakas-inpage.js (1.3) (Dec 4 2026)
# 1.3: item-vault view (owkvault.js) in both hosts; no Storefront call at DOMContentLoaded. Products load when the
# visitor opens the vault, or when the vault scrolls into view after the visitor has scrolled/tapped/typed
# (IntersectionObserver gated on a real gesture). sessionStorage cache 30 min.
import os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
src = open(os.path.join(ROOT, 'work', 'life-v3', 'owakas-inpage.js'), encoding='utf-8').read()
vault = open(os.path.join(HERE, 'modules', 'owkvault.js'), encoding='utf-8').read()
def rep(a, b):
    global src
    assert src.count(a) == 1, a[:80]; src = src.replace(a, b)
rep("/* owakas-inpage.js 1.2 - ", "/* owakas-inpage.js 1.3 (Dec 4 2026): item-vault view, API on need (no Storefront call at page load; IntersectionObserver after a visitor gesture, or the Open button), 30-min sessionStorage cache.\n   owakas-inpage.js 1.2 - ")
rep("version: '1.2.0'", "version: '1.3.0'")
rep("      if (Store.status === 'idle') { Store.load(); Store.loadCart(); }\n      return v;", "      /* 1.3: products load on the visitor's action (OWKVault.ensure), never at mount */\n      return v;")
rep("    expand: function () { Views.list.forEach(function (v) { v.setState('expanded'); }); },", "    expand: function () { if (window.OWKVault) window.OWKVault.open(); Views.list.forEach(function (v) { v.setState('expanded'); }); },")
rep("    reload: function () { return Promise.all([Store.load(), Store.loadCart()]); },", "    reload: function () { return Promise.all([Store.load(), Store.loadCart()]); },\n    ensure: function () { return window.OWKVault ? window.OWKVault.ensure(true) : Promise.all([Store.load(), Store.loadCart()]); },")
rep("""      if (page && !page.__nxsView) API.mount(page, 'page');
      if (mini && !mini.__nxsView) API.mount(mini, 'gadget');
    } catch (e) { try { console.warn('owakas shop boot', e); } catch (_) {} }
    return !!(page && page.__nxsView) + !!(mini && mini.__nxsView);""", """      injectCss();
      [page, mini].forEach(function (h) { if (h && !h.__owv && !h.__nxsView) { var v = window.OWKVault.mount(h, { site: 'life', wide: h === page }); h.__nxsView = v; owkWatch(h, v); } });
    } catch (e) { try { console.warn('owakas shop boot', e); } catch (_) {} }
    return !!(page && page.__nxsView) + !!(mini && mini.__nxsView);""")
rep("  var owkInsetSet = false;", """  var owkInsetSet = false;
  /* open the vault when it scrolls into view, but only after the visitor has scrolled, tapped or typed */
  var owkGest = false, owkPending = [];
  ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) {
    window.addEventListener(ev, function onG() { if (owkGest) return; owkGest = true; owkPending.forEach(function (f) { f(); }); owkPending = []; }, { passive: true, capture: true });
  });
  function owkWatch(host, v) {
    if (!v || v.isOpen || !('IntersectionObserver' in window)) return;
    var start = function () {
      try {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > 0.25) { io.disconnect(); v.open(true); } }); }, { threshold: [0, 0.25, 0.5] });
        io.observe(host);
      } catch (e) {}
    };
    if (owkGest) start(); else owkPending.push(start);
  }""")
out = vault + '\n' + src
open(os.path.join(HERE, 'owakas-inpage.js'), 'w', encoding='utf-8').write(out)
print('wrote owakas-inpage 1.3', len(out))

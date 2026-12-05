/* apps1211.js (Dec 5 2026) - v12.1.1 programs for Nexus Logistics Space:
   Pod-Racer, Godot VFX and Portfolio open their GitHub Pages in an XP window (iframe data-nx-allow='1');
   the BMI Calculator is native (computed in the page, nothing stored, nothing sent).
   Nothing loads until a window is opened: each iframe is created by its app's markup when openApp runs. */
(function () {
  var W = window, D = document;
  if (typeof APPS === 'undefined' || APPS.podracer) return;
  var BASE = 'https://frionel-loveless.github.io/nexus-logistics/';
  function frameApp(key, label, title, path, note, frameTitle) {
    var url = BASE + path, id = 'nx-' + key + '-f';
    APPS[key] = {
      l: label, t: title,
      help: note + ' The full page also opens in its own tab from the link at the top.',
      h: "<div style='display:flex;flex-direction:column;gap:6px;min-height:60vh'>" +
        "<div style='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px'>" +
        "<span style='font-size:11px;color:#333'>" + note + "</span>" +
        "<a class='xo px-2 py-0.5 rounded font-bold' style='text-decoration:none' href='" + url + "' target='_blank' rel='noopener'>Open full page \u2197</a></div>" +
        "<iframe data-nx-allow='1' id='" + id + "' title='" + frameTitle + "' loading='lazy' referrerpolicy='no-referrer' style='flex:1;width:100%;min-height:60vh;border:1px solid #7f9db9;background:#fff' src='" + url + "'></iframe></div>",
      mount: function () { try { var f = D.getElementById(id); if (f) f.focus(); } catch (e) {} }
    };
  }
  frameApp('podracer', 'Pod-Racer', 'Pod-Racer Simulator', 'pod-racer/',
    'Fictional hover-pod simulator and telemetry workbench. Sound starts only when you tap the synth button, and it has a Mute button and captions.', 'Pod-Racer Simulator');
  frameApp('godotvfx', 'Godot VFX', 'Godot Impact VFX Pack', 'godot-vfx/',
    'Shaders, controller script and starter scene, shown read-only, with the original zip to download.', 'Godot Impact VFX Pack');
  frameApp('portfolio', 'Portfolio', 'Jonathan M. Kelly \u2014 Systems Designer Portfolio', 'portfolio/',
    'Jonathan M. Kelly, Systems Designer and Software Engineer: the DCSS portfolio package in order.', 'Systems Designer Portfolio');

  /* ---- BMI Calculator (native) ---- */
  function bmiCat(b) {
    if (b < 18.5) return 'Underweight';
    if (b < 25) return 'Healthy weight';
    if (b < 30) return 'Overweight';
    if (b < 35) return 'Obesity, class 1';
    if (b < 40) return 'Obesity, class 2';
    return 'Obesity, class 3 (severe)';
  }
  var inp = function (id, lab, max) {
    return "<label for='" + id + "' style='font-size:12px'>" + lab + "</label> <input id='" + id + "' type='number' min='0' max='" + max + "' step='any' inputmode='decimal' autocomplete='off' style='width:6.5em;min-height:32px;padding:2px 4px;border:1px solid #7f9db9'> ";
  };
  APPS.bmi = {
    l: 'BMI', t: 'BMI Calculator',
    help: 'Type a height and weight to see the body mass index and its CDC adult category. It is worked out on this page: nothing is saved or sent.',
    h: "<form id='nx-bmi' autocomplete='off' novalidate style='font-size:12px;color:#111;display:flex;flex-direction:column;gap:8px;max-width:520px'>" +
      "<p style='margin:0'>Body mass index for adults (age 20 and over). Computed on this page only; the numbers you type are not saved or sent anywhere.</p>" +
      "<fieldset style='border:1px solid #7f9db9;padding:4px 8px'><legend>Units</legend>" +
      "<label style='margin-right:14px'><input type='radio' name='nx-bmi-u' id='nx-bmi-imp' value='imperial' checked> Imperial (ft, in, lb)</label>" +
      "<label><input type='radio' name='nx-bmi-u' id='nx-bmi-met' value='metric'> Metric (cm, kg)</label></fieldset>" +
      "<div id='nx-bmi-ri'>" + inp('nx-bmi-ft', 'Height, feet', 8) + inp('nx-bmi-in', 'inches', 11.9) + inp('nx-bmi-lb', 'Weight, pounds', 1500) + "</div>" +
      "<div id='nx-bmi-rm' hidden>" + inp('nx-bmi-cm', 'Height, centimetres', 272) + inp('nx-bmi-kg', 'Weight, kilograms', 700) + "</div>" +
      "<div><button type='reset' class='xo px-2 py-0.5 rounded font-bold'>Clear</button></div>" +
      "<output id='nx-bmi-out' aria-live='polite' style='font-size:16px;font-weight:bold'>Enter a height and weight.</output>" +
      "<div style='font-size:11px;color:#333'>CDC adult categories: under 18.5 Underweight \u00b7 18.5 to under 25 Healthy weight \u00b7 25 to under 30 Overweight \u00b7 30 to under 35 Obesity class 1 \u00b7 35 to under 40 Obesity class 2 \u00b7 40 or more Obesity class 3 (severe). BMI is a screening number, not a diagnosis.</div>" +
      "</form>",
    mount: function () {
      var f = D.getElementById('nx-bmi'); if (!f || f.__nx) return; f.__nx = 1;
      var g = function (id) { return D.getElementById(id); };
      var n = function (id) { var v = parseFloat(g(id).value); return isFinite(v) && v >= 0 ? v : NaN; };
      var calc = function () {
        var metric = g('nx-bmi-met').checked, b = NaN;
        g('nx-bmi-ri').hidden = metric; g('nx-bmi-rm').hidden = !metric;
        if (metric) { var cm = n('nx-bmi-cm'), kg = n('nx-bmi-kg'); if (cm > 0 && kg > 0) b = kg / ((cm / 100) * (cm / 100)); }
        else { var ft = n('nx-bmi-ft'), i = g('nx-bmi-in').value === '' ? 0 : n('nx-bmi-in'), lb = n('nx-bmi-lb'), h = ft * 12 + i; if (h > 0 && lb > 0) b = 703 * lb / (h * h); }
        g('nx-bmi-out').textContent = isFinite(b) && b > 0 && b < 200 ? 'BMI ' + b.toFixed(1) + ' \u2014 ' + bmiCat(b) : 'Enter a height and weight.';
      };
      f.addEventListener('input', calc); f.addEventListener('change', calc);
      f.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
      f.addEventListener('reset', function () { setTimeout(calc, 0); });
      try { g('nx-bmi-ft').focus(); } catch (e) {}
    }
  };
  W.nxBmiCategory = bmiCat;
})();

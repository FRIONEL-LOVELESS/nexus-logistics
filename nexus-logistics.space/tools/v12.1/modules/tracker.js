/* tracker.js (Dec 4 2026) - "Work & Tax Tracker" window: Jonathan M. Kelly's Bit Jet Kit & Nexus Logistics
   Work, Tax & SAM.gov Tracker, served from GitHub Pages and shown in an XP window (iframe data-nx-allow='1').
   Its data stays in the browser's localStorage for the GitHub Pages origin; Export CSV inside it is the backup.
   Adds: APPS.tracker, a desktop icon, a Garden Start menu pin (nxshell patch) and the classic All Programs row
   (the bundle's menu refresh). Nothing loads until the window is opened. */
(function () {
  var W = window, D = document;
  if (typeof APPS === 'undefined' || APPS.tracker) return;
  var URL = 'https://frionel-loveless.github.io/nexus-logistics/nexus-logistics.space/apps/tracker/';
  APPS.tracker = {
    l: 'Tracker', t: 'Work & Tax Tracker (Bit Jet Kit & Nexus Logistics)',
    h: "<div class='nx-trk' style='display:flex;flex-direction:column;gap:6px;min-height:60vh'>" +
      "<div style='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px'>" +
      "<span style='font-size:11px;color:#333'>Work, taxes and SAM.gov in one place. Entries are saved in this browser only; use <b>Export CSV</b> in the tracker to keep a backup.</span>" +
      "<a class='xo px-2 py-0.5 rounded font-bold' style='text-decoration:none' href='" + URL + "' target='_blank' rel='noopener'>Open full page \u2197</a></div>" +
      "<iframe data-nx-allow='1' id='nx-trk-f' title='Work and Tax Tracker' loading='lazy' referrerpolicy='no-referrer' style='flex:1;width:100%;min-height:60vh;border:1px solid #7f9db9;background:#fff' src='" + URL + "'></iframe></div>",
    mount: function () { try { var f = D.getElementById('nx-trk-f'); if (f) f.focus(); } catch (e) {} }
  };
  var addIcon = function () {
    var d = D.getElementById('nx-desk'); if (!d || d.querySelector('[data-k=tracker]')) return !!d;
    var b = D.createElement('button'); b.className = 'nx-dicon'; b.setAttribute('data-k', 'tracker'); b.setAttribute('aria-label', 'Work and Tax Tracker');
    b.innerHTML = "<span class='e' aria-hidden='true'>\uD83D\uDCCB</span><span>Work &amp; Tax Tracker</span>";
    var go = function () { try { W.openApp('tracker'); } catch (e) {} };
    b.addEventListener('dblclick', go);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    b.addEventListener('click', function (e) { if (e.pointerType === 'touch') go(); });
    var rb = d.querySelector('[aria-label="Recycle Bin"]'); d.insertBefore(b, rb || null);
    return true;
  };
  var tries = 0, t = setInterval(function () { if (addIcon() || ++tries > 20) clearInterval(t); }, 500);
})();

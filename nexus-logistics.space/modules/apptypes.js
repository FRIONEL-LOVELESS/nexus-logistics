/* apptypes.js (v12.3, Dec 5 2026): group every program by type.
   Rebuilds Start > All Programs as one cascading folder per type and lays the
   Garden desktop icons (#nx-desk) out in typed columns with headings. The home
   page #dock-grid keeps its icons, sorted under the same type headings.
   v12.3: the Nexus Garden Start menu (nxshell) asks window.nxAppTypesGarden for
   its All Programs list each time the cascade opens, so it shows Startup (Start
   Folder) first and then the same typed folders with counts. Hover, tap, Enter
   and the right arrow open them through nxshell's own cascade code.
   Launch functions are untouched: every item still calls openApp("key") or the
   original shortcut handler. Unknown keys fall into Tools & Utilities. */
try{(function(){
var W=window,D=document;
if(W.NX_APPTYPES_LOADED)return;W.NX_APPTYPES_LOADED=1;
var TYPES=[
 {id:"games",n:"Games"},
 {id:"net",n:"Internet & Browsers"},
 {id:"dev",n:"Developer & Server"},
 {id:"veh",n:"Vehicles & Logistics"},
 {id:"media",n:"Media & Music"},
 {id:"office",n:"Office & Writing"},
 {id:"shop",n:"Shop"},
 {id:"learn",n:"Learning & Docs"},
 {id:"tools",n:"Tools & Utilities"},
 {id:"sys",n:"System"}
];
var MAP={
 games:"solitaire mines pinball pacman dueldex pet steam godot_physics",
 net:"ie moarzilla wayback dailypost weather",
 dev:"vs2005 ide sqlstudio sqlite sqlcon accessdb access2016 kimba kimbalion vbox exeloader apkdec winlator ps3homebrew android_ide appmaker installer godot godotvfx ue3 tdd gundamxp apiexplorer seclab pibench dragora ubuntu gmaterial",
 veh:"podracer tracker",
 media:"paint paint3d photoshop cad maya",
 office:"office notepad wordpad excel planner gero",
 shop:"owakas",
 learn:"mastery dewey gemsh portfolio",
 tools:"calc bmi cryptoguard",
 sys:"explorer cpanel nxpersonalize nxpcsettings nxlib nxshell startup_folder cmd ps variants a11y gundam boot_sd"
};
var K2T={};Object.keys(MAP).forEach(function(t){MAP[t].split(" ").forEach(function(k){if(k)K2T[k]=t})});
var RX=[
 ["games",/game|arcade|solitaire|pinball|racer|duel|chess|tetris|puzzle|quiz/i],
 ["veh",/vehicle|truck|logistic|fleet|freight|car\b|racer|shipping|dispatch/i],
 ["shop",/shop|store|cart|merch/i],
 ["net",/browser|internet|web|news|feed|weather|crawler/i],
 ["media",/paint|photo|music|audio|video|media|3d|cad|draw|art/i],
 ["dev",/sql|server|ide|studio|engine|shell|kernel|compiler|api|sdk|linux|vm\b|virtual|inspector|code/i],
 ["office",/note|word|sheet|office|planner|doc\b|writer/i],
 ["learn",/learn|mastery|help|tutorial|library|archive|portfolio|docs/i],
 ["sys",/control panel|settings|personaliz|explorer|system|accessib/i]
];
W.nxAppType=function(k){
 if(K2T[k])return K2T[k];
 var a=(typeof APPS!=="undefined"&&APPS[k])||{};var s=k+" "+(a.l||"")+" "+(a.t||"");
 for(var i=0;i<RX.length;i++)if(RX[i][1].test(s))return RX[i][0];
 return "tools";
};
W.nxAppTypes=function(){return TYPES.map(function(t){return {id:t.id,name:t.n}})};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})};
/* icons: reuse the glyphs the theme already draws for each key */
var ICON={};
var harvest=function(){
 var els=D.querySelectorAll("[onclick*='openApp'],[ondblclick*='openApp']");
 for(var i=0;i<els.length;i++){var el=els[i];
  var m=/openApp\(["']([^"']+)["']\)/.exec(el.getAttribute("onclick")||el.getAttribute("ondblclick")||"");
  if(!m||ICON[m[1]])continue;
  var e=el.querySelector(".e,.text-sm");var g=e?e.textContent.trim():"";
  if(!g){var t=(el.textContent||"").trim();var c=t.codePointAt?t.codePointAt(0):0;if(c>0x2000)g=String.fromCodePoint(c);}
  if(g&&g.length<=4&&!/[A-Za-z0-9]/.test(g))ICON[m[1]]=g;
 }
};
var iconHTML=function(k,a,t){
 if(ICON[k])return "<span class='e' aria-hidden='true'>"+esc(ICON[k])+"</span>";
 var lbl=String((a&&a.l)||k).replace(/[^A-Za-z0-9]/g,"").slice(0,2)||"?";
 return "<span class='e nx-at-tile nx-at-"+t+"' aria-hidden='true'>"+esc(lbl)+"</span>";
};
var title=function(k,a){var s=(a&&a.t)||(a&&a.l)||k;s=String(s).split(" :: ")[0];return s.length>44?s.slice(0,42)+"\u2026":s};
var grouped=function(){
 var g={};TYPES.forEach(function(t){g[t.id]=[]});
 if(typeof APPS==="undefined")return g;
 Object.keys(APPS).forEach(function(k){var a=APPS[k];if(!a||typeof a!=="object")return;g[W.nxAppType(k)].push(k)});
 Object.keys(g).forEach(function(t){g[t].sort(function(x,y){return title(x,APPS[x]).localeCompare(title(y,APPS[y]))})});
 return g;
};
var css=function(){
 if(D.getElementById("nx-at-css"))return;
 var s=D.createElement("style");s.id="nx-at-css";
 s.textContent=[
 "#all-progs-menu .nx-at-f{position:relative}",
 "#all-progs-menu .nx-at-sub{top:auto;bottom:-4px;max-height:78vh;overflow-y:auto;min-width:220px}",
 "#all-progs-menu .nx-at-f.nx-at-open>.nx-at-sub,#all-progs-menu .nx-at-f:focus-within>.nx-at-sub{display:block}",
 "#all-progs-menu .nx-at-n{margin-left:auto;color:#667;font-weight:normal;font-size:10px}",
 "#all-progs-menu .nx-at-f>.menu-item:hover .nx-at-n{color:#fff}",
 "body.nx-mobile #all-progs-menu .nx-at-sub{position:static;box-shadow:none;max-height:none;margin-left:12px}",
 ".nx-at-tile{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:4px;font:bold 12px Tahoma,sans-serif!important;color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.5);background:linear-gradient(#5b8de8,#245edb);border:1px solid #1941a5;box-sizing:border-box}",
 ".menu-item .nx-at-tile{width:16px;height:16px;font-size:8px!important;border-radius:2px}",
 ".nx-at-games{background:linear-gradient(#7ad86a,#2f9a22);border-color:#1f6e16}",
 ".nx-at-net{background:linear-gradient(#6fc3f2,#1d82c8);border-color:#155f93}",
 ".nx-at-dev{background:linear-gradient(#8a8fa0,#4b5060);border-color:#33363f}",
 ".nx-at-veh{background:linear-gradient(#f5b25a,#d2741a);border-color:#9a5310}",
 ".nx-at-media{background:linear-gradient(#e889c8,#b8408f);border-color:#862d68}",
 ".nx-at-office{background:linear-gradient(#7fa6ee,#2f5fc6);border-color:#20438f}",
 ".nx-at-shop{background:linear-gradient(#f1d35a,#c99a12);border-color:#8f6d0c}",
 ".nx-at-learn{background:linear-gradient(#a08ae8,#6346c4);border-color:#45308f}",
 ".nx-at-sys{background:linear-gradient(#b9c3cf,#7b8694);border-color:#566070}",
 "#nx-desk.nx-at-desk{flex-direction:row;align-items:flex-start;gap:4px;max-width:calc(100vw - 16px);overflow-x:auto;bottom:40px}",
 "#nx-desk .nx-at-col{display:flex;flex-direction:column;gap:2px;width:80px;max-height:calc(100vh - 56px);overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}",
 "#nx-desk .nx-at-h{font:bold 10px Tahoma,sans-serif;color:#fff;text-shadow:1px 1px 2px #000;text-align:center;padding:2px 0 3px;border-bottom:1px solid rgba(255,255,255,.55);margin-bottom:2px;position:sticky;top:0;background:rgba(36,94,219,.35)}",
 "#nx-desk .nx-at-col .nx-dicon{width:76px;flex:0 0 auto}",
 "#nx-desk .nx-at-col .nx-dicon .e{font-size:26px;line-height:30px}",
 "#nx-desk .nx-at-col .nx-dicon>span:last-child{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
 "#dock-grid.nx-at-grid{grid-auto-rows:auto}",
 "#dock-grid.nx-at-grid .xp-ico{height:86px}",
 "#dock-grid .nx-at-gh{grid-column:1/-1;margin:8px 0 0;padding:0 0 2px;font:bold 11px Tahoma,sans-serif;color:#215dc6;border-bottom:1px solid #c1d2ee}"
 ].join("\n");
 (D.head||D.body).appendChild(s);
};
/* ---- Start > All Programs ---- */
W.nxAtToggleFolder=function(el,ev){
 if(ev){ev.stopPropagation();}
 var f=el.closest?el.closest(".nx-at-f"):el.parentNode;if(!f)return;
 var open=!f.classList.contains("nx-at-open");
 var sib=f.parentNode?f.parentNode.querySelectorAll(".nx-at-f.nx-at-open"):[];
 for(var i=0;i<sib.length;i++)if(sib[i]!==f){sib[i].classList.remove("nx-at-open");var b=sib[i].querySelector("[aria-expanded]");if(b)b.setAttribute("aria-expanded","false")}
 f.classList.toggle("nx-at-open",open);el.setAttribute("aria-expanded",open?"true":"false");
};
var renderStart=function(){
 var m=D.getElementById("all-progs-menu");if(!m||typeof APPS==="undefined")return;
 var g=grouped(),h=[];
 h.push("<div role='button' tabindex='0' data-nx-at-own='1' class='menu-item font-bold text-blue-900' onclick='openApp(\"startup_folder\")'><span>\uD83D\uDCC1</span> <span>Startup (Start Folder)</span></div>");
 h.push("<div data-nx-at-own='1' class='border-t border-slate-200 my-0.5'></div>");
 TYPES.forEach(function(t){
  var ks=g[t.id];if(!ks.length)return;
  h.push("<div data-nx-at-own='1' class='relative group has-cascade nx-at-f' data-type='"+t.id+"'>");
  h.push("<div role='button' tabindex='0' class='menu-item font-bold' aria-haspopup='true' aria-expanded='false' onclick='nxAtToggleFolder(this,event)' onkeydown='if(event.key===\"Enter\"||event.key===\" \"||event.key===\"ArrowRight\"){event.preventDefault();nxAtToggleFolder(this,event)}'><span aria-hidden='true'>\uD83D\uDCC1</span> <span>"+esc(t.n)+"</span><span class='nx-at-n'>"+ks.length+" &#9656;</span></div>");
  h.push("<div class='cascade-menu nx-at-sub p-1 space-y-0.5' role='group' aria-label='"+esc(t.n)+"'>");
  ks.forEach(function(k){var a=APPS[k];
   h.push("<div role='button' tabindex='0' class='menu-item' title='"+esc((a&&a.t)||k)+"' onclick='openApp(\""+esc(k)+"\")' onkeydown='if(event.key===\"Enter\"||event.key===\" \"){event.preventDefault();openApp(\""+esc(k)+"\")}'>"+iconHTML(k,a,t.id).replace("class='e","class='text-sm")+" <span>"+esc(title(k,a))+"</span></div>");
  });
  h.push("</div></div>");
 });
 m.innerHTML=h.join("");m.setAttribute("data-nx-at",String(Object.keys(APPS).length));
};
/* ---- Garden desktop (#nx-desk) in typed columns ---- */
var renderDesk=function(){
 var d=D.getElementById("nx-desk");if(!d||typeof APPS==="undefined")return;
 /* keep shortcuts that are not programs (My Computer, My Documents, Recycle Bin) as live nodes in System;
    icons for programs are redrawn in their type column */
 var keep=d.__nxAtKeep||(d.__nxAtKeep=[]);
 var top=[].slice.call(d.children).filter(function(x){return x.classList&&x.classList.contains("nx-dicon")});
 top.forEach(function(x){
  var dk=x.getAttribute("data-k")||"",m=/openApp\(["']([^"']+)["']\)/.exec(x.getAttribute("ondblclick")||"");
  var k=dk||(m?m[1]:"");
  if(k&&APPS[k])return;
  if(keep.indexOf(x)<0)keep.push(x);
 });
 var g=grouped(),h=[];
 TYPES.forEach(function(t){
  var ks=g[t.id];
  if(!ks.length&&!(t.id==="sys"&&keep.length))return;
  h.push("<div class='nx-at-col' role='group' data-type='"+t.id+"' aria-label='"+esc(t.n)+"'><div class='nx-at-h'>"+esc(t.n)+"</div>");
  ks.forEach(function(k){var a=APPS[k],run="openApp('"+esc(k)+"')";
   h.push("<button class='nx-dicon' type='button' data-k='"+esc(k)+"' ondblclick=\""+run+"\" onkeydown=\"if(event.key==='Enter'||event.key===' '){event.preventDefault();"+run+"}\" aria-label='"+esc(title(k,a))+"' title='"+esc((a&&a.t)||k)+"'>"+iconHTML(k,a,t.id)+"<span>"+esc((a&&a.l)||k)+"</span></button>");
  });
  h.push("</div>");
 });
 d.classList.add("nx-at-desk");d.innerHTML=h.join("");
 var sc=d.querySelector(".nx-at-col[data-type=sys]");
 if(sc){var h1=sc.firstChild;for(var i=keep.length-1;i>=0;i--)sc.insertBefore(keep[i],h1.nextSibling)}
 var bs2=d.querySelectorAll(".nx-at-col>button[data-k]");
 for(var j=0;j<bs2.length;j++)(function(b){b.addEventListener("click",function(e){if(e.pointerType==="touch")b.dispatchEvent(new MouseEvent("dblclick",{bubbles:true}))})})(bs2[j]);
 d.setAttribute("data-nx-at",String(Object.keys(APPS).length));
};
/* ---- home page #dock-grid: same icons, sorted under type headings ---- */
var renderGrid=function(){
 var gr=D.getElementById("dock-grid");if(!gr||gr.getAttribute("data-nx-at"))return;
 var bs=[].slice.call(gr.querySelectorAll(".xp-ico"));if(!bs.length)return;
 var by={};TYPES.forEach(function(t){by[t.id]=[]});
 bs.forEach(function(b){var m=/openApp\(["']([^"']+)["']\)/.exec(b.getAttribute("onclick")||"");var k=m?m[1]:"";by[k==="explorer"?"sys":W.nxAppType(k)].push(b)});
 TYPES.forEach(function(t){
  if(!by[t.id].length)return;
  var hd=D.createElement("h3");hd.className="nx-at-gh";hd.textContent=t.n;gr.appendChild(hd);
  by[t.id].forEach(function(b){gr.appendChild(b)});
 });
 gr.classList.add("nx-at-grid");gr.setAttribute("data-nx-at","1");
};
var last="";
W.nxAppTypesRender=function(force){
 try{
  if(typeof APPS==="undefined")return;
  var sig=Object.keys(APPS).join(",");if(!force&&sig===last)return;last=sig;
  css();harvest();renderStart();renderDesk();renderGrid();
 }catch(e){try{console.warn("apptypes render",e)}catch(_){}}
};
/* ---- Nexus Garden Start menu (nxshell): All Programs items ----
   Called by nxshell's allPrograms() every time All Programs opens, so new apps
   show up without a re-render. api.launch is nxshell's launchApp (closes the
   menu, records recent programs, then calls openApp(k)); api.icon is its icon picker. */
W.nxAppTypesGarden=function(api){
 if(typeof APPS==="undefined")return null;
 api=api||{};
 var run=function(k){return function(){if(typeof api.launch==="function")api.launch(k);else if(typeof W.openApp==="function")W.openApp(k);else openApp(k)}};
 var ic=function(k,a){try{if(typeof api.icon==="function")return api.icon(k,a)}catch(e){}return ICON[k]||"\uD83D\uDCC1"};
 var g=grouped(),out=[];
 if(APPS.startup_folder)out.push({t:"Startup (Start Folder)",d:"Programs that open when Nexus starts",i:"\uD83D\uDCC1",bold:true,run:run("startup_folder")});
 else out.push({t:"Startup (Start Folder)",i:"\uD83D\uDCC1",bold:true,run:function(){if(typeof W.nxsExplore==="function")W.nxsExplore(["Apps"])}});
 out.push({sep:true});
 TYPES.forEach(function(t){
  var ks=g[t.id];if(!ks.length)return;
  out.push({t:t.n+" ("+ks.length+")",i:"\uD83D\uDCC1",nxType:t.id,sub:function(){
   var g2=grouped(),ks2=g2[t.id]||[];
   return Promise.resolve(ks2.map(function(k){var a=APPS[k]||{};return {t:title(k,a),i:ic(k,a),nxKey:k,run:run(k)}}));
  }});
 });
 return out;
};
W.nxAppTypesReport=function(){var g=grouped(),o={};TYPES.forEach(function(t){o[t.n]=g[t.id].slice()});return o};
var kick=function(){W.nxAppTypesRender()};
kick();
D.addEventListener("DOMContentLoaded",kick);
W.addEventListener("load",function(){kick();setTimeout(kick,1500);setTimeout(kick,5000)});
/* re-render if another module adds apps or rebuilds the desktop later */
setInterval(function(){
 if(typeof APPS==="undefined")return;
 var d=D.getElementById("nx-desk"),m=D.getElementById("all-progs-menu"),n=String(Object.keys(APPS).length);
 if((d&&(d.getAttribute("data-nx-at")!==n||d.querySelector(":scope>.nx-dicon")))||(m&&(m.getAttribute("data-nx-at")!==n||m.querySelector(":scope>:not([data-nx-at-own])"))))W.nxAppTypesRender(true);
},4000);
})()}catch(e){console.warn("module apptypes failed",e)}

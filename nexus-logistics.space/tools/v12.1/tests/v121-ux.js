const L=require('./audit-lib.js');const fs=require('fs');
const INIT=()=>{window.__au={ctx:0,osc:[],speak:[]};const C=window.AudioContext;if(C){const P=C.prototype;const co=P.createOscillator;P.createOscillator=function(){const o=co.call(this);const st=o.start.bind(o);o.start=function(t){window.__auStack=window.__auStack||new Error().stack.split('\n').slice(2,6).join(' | ');window.__au.osc.push({type:o.type,f:o.frequency.value,at:performance.now()});return st(t)};return o};window.AudioContext=function(){window.__au.ctx++;return new C()};window.AudioContext.prototype=P;window.webkitAudioContext=window.AudioContext;}
 if(window.speechSynthesis){const sp=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=function(u){window.__au.speak.push(u.text.slice(0,80));try{return sp(u)}catch(e){}}}};
async function page(b,mobile){const ctx=await b.newContext(mobile?{ignoreHTTPSErrors:true,viewport:{width:390,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'}:{ignoreHTTPSErrors:true,viewport:{width:1366,height:800}});
 const p=await ctx.newPage();const log={errors:[]};p.on('pageerror',e=>log.errors.push(String(e.message).slice(0,200)));p.on('dialog',d=>d.dismiss().catch(()=>{}));
 await p.addInitScript(INIT);
 if(process.env.BUNDLE)await p.route(/nexus-modules\.js/,r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(process.env.BUNDLE,'utf8')}));
 const U=mobile?'https://www.nexuslogistics.space/?m=1':'https://www.nexuslogistics.space/';const html=fs.readFileSync(process.env.DOC,'utf8');
 await p.route(u=>u.href===U,r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}));
 await p.goto(U,{waitUntil:'domcontentloaded',timeout:60000});await L.sleep(8000);return {p,log};}
const st=(p)=>p.evaluate(()=>{const b=document.querySelector('[data-nx-start]');const g=document.getElementById('nxs-menu'),x=document.getElementById('xm');const v=e=>e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0;return{open:v(g)||v(x),exp:b&&b.getAttribute('aria-expanded'),z:g?getComputedStyle(g).zIndex:null}});
(async()=>{const R={};const b=await L.launch();
 for(const mobile of [false,true]){const k=mobile?'mobile':'desktop';const {p,log}=await page(b,mobile);const r=R[k]={};
  r.atLoad=await p.evaluate(()=>({ctx:__au.ctx,osc:__au.osc.length,speak:__au.speak.length,ux:!!window.__nxV121ux,sound:!!(window.Gundam&&Gundam.Sound),startBound:document.querySelectorAll('[data-nx-start]').length,startOnclick:[...document.querySelectorAll('[data-nx-start]')].map(b=>b.getAttribute('onclick'))}));
  // no gesture: try a beep and the coach
  await p.evaluate(()=>{try{M_.t([880],0.1,'square',0.05)}catch(e){}try{A11Y.gundam.addXP(600,'test level up')}catch(e){}});await L.sleep(300);
  r.noGesture=await p.evaluate(()=>({oscDetail:__au.osc.map(o=>o.type+':'+o.f+'@'+Math.round(o.at)),stack:window.__auStack||'',ua:navigator.userActivation?navigator.userActivation.hasBeenActive:null,osc:__au.osc.length,speak:__au.speak.length,balloon:[...document.querySelectorAll('.nx-balloon')].map(x=>x.innerText.slice(0,60))}));
  const sb='[data-nx-start]';const tap=async()=>{if(mobile)await p.tap(sb);else await p.click(sb);await L.sleep(500);};
  await tap();r.tap1=await st(p);await tap();r.tap2=await st(p);await tap();r.tap3=await st(p);
  r.hitTest=await p.evaluate(()=>{const m=document.getElementById('nxs-menu');const it=[...m.querySelectorAll('[role=menuitem],button')].filter(e=>e.offsetParent);let h=0;it.forEach(e=>{const q=e.getBoundingClientRect();if(q.bottom>innerHeight||q.top<0)return;const el=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(el&&(el===e||e.contains(el)))h++;});return h+'/'+it.length});
  r.soundAfterTap=await p.evaluate(()=>__au.osc.map(o=>o.type+':'+Math.round(o.f)).slice(-4));
  // outside tap closes
  if(mobile)await p.touchscreen.tap(200,120);else await p.mouse.click(1200,150);await L.sleep(500);r.outside=await st(p);
  await tap();await p.keyboard.press('Escape');await L.sleep(400);r.escape=await st(p);r.focusAfterEsc=await p.evaluate(()=>document.activeElement&&document.activeElement.hasAttribute('data-nx-start'));
  // open, tap a menu item (Notepad)
  await tap();const it=p.locator('#nxs-menu [role=menuitem], #nxs-menu button').filter({hasText:'Notepad'}).first();try{if(mobile)await it.tap({timeout:3000});else await it.click({timeout:3000});}catch(e){r.itemErr=e.message.slice(0,80)}await L.sleep(1000);
  r.itemOpens=await p.evaluate(()=>{const x=document.getElementById('xw');return x&&getComputedStyle(x).display!=='none'?document.getElementById('wt').innerText.slice(0,40):''});
  await p.evaluate(()=>{try{for(let i=0;i<5;i++)cls()}catch(e){}});
  // with a window open, Start still toggles
  await p.evaluate(()=>openApp('calc'));await L.sleep(500);await tap();r.withWindow=await st(p);await tap();
  // level-up right after a real tap: still no automatic speech
  await p.evaluate(()=>{const b=document.createElement('button');b.id='t-lv';b.textContent='lv';b.style.cssText='position:fixed;left:5px;top:300px;z-index:99999';b.onclick=()=>A11Y.gundam.addXP(900,'level');document.body.appendChild(b);const h=document.createElement('button');h.id='t-hg';h.textContent='Hear guide';h.style.cssText='position:fixed;left:60px;top:300px;z-index:99999';h.setAttribute('onclick','A11Y.gundam.coach("Hello from the guide")');document.body.appendChild(h);});
  const s0=await p.evaluate(()=>__au.speak.length);await p.click('#t-lv');await L.sleep(300);r.autoSpeechAfterLevelUp=(await p.evaluate(()=>__au.speak.length))-s0;
  await p.click('#t-hg');await L.sleep(300);r.hearGuideSpeaks=(await p.evaluate(()=>__au.speak.slice(-1)[0]))||'none';
  // sound shape after a gesture
  await p.click('#t-lv');await p.evaluate(()=>M_.t([880,1320],0.2,'square',0.2));await L.sleep(200);r.oscTypesAll=await p.evaluate(()=>[...new Set(__au.osc.map(o=>o.type))]);
  // mute via tray
  const vol=await p.$('#nx-tr-vol');if(vol){r.volVisible=await vol.isVisible();await vol.evaluate(e=>e.click());await L.sleep(200);r.muted=await p.evaluate(()=>localStorage.getItem('gd_sound_muted'));const n0=await p.evaluate(()=>__au.osc.length);await p.click('#t-lv');await p.evaluate(()=>M_.t([660],0.1));await L.sleep(200);r.oscWhileMuted=(await p.evaluate(()=>__au.osc.length))-n0;r.volLabel=await vol.getAttribute('aria-label');await vol.evaluate(e=>e.click());}else r.vol='no tray button';
  r.errors=log.errors;await p.screenshot({path:'./out-ux-'+k+'.png'});
  await p.context().close();}
 fs.writeFileSync(process.argv[2],JSON.stringify(R,null,1));console.log(JSON.stringify(R,null,1));await b.close();})().catch(e=>console.log('ERR',String(e.message).split('\n')[0]));

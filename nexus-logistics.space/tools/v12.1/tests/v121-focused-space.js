const L=require('./audit-lib.js');const fs=require('fs');
const R={};const S=(ms)=>L.sleep(ms);
(async()=>{const b=await L.launch();const {p,log}=await L.openPage(b,'https://www.nexuslogistics.space/');await S(9000);
R.load={errors:log.errors.map(x=>x.msg),consoleErr:log.console.filter(x=>x.type==='error').map(x=>x.msg.slice(0,160)),thirdParty:L.thirdParty(log.requests,'nexuslogistics.space').map(r=>r.method+' '+r.url.slice(0,120)),shopifyAtLoad:log.requests.filter(r=>/shopify/.test(r.url)).length,openMeteoAtLoad:log.requests.filter(r=>/open-meteo/.test(r.url)).length,total:log.requests.length,
 page:await p.evaluate(()=>({v121:!!window.__nxV121,kernel:(window.nxV12||{}).version,bundle:[...document.scripts].map(s=>s.src).find(s=>/nexus-modules/.test(s)),wx:(document.getElementById('sb-w-cond')||{}).textContent}))};
const wt=()=>p.evaluate(()=>{const x=document.getElementById('xw');return x&&getComputedStyle(x).display!=='none'?document.getElementById('wt').innerText.trim().slice(0,60):''});
const closeAll=async()=>{await p.evaluate(()=>{try{nxsClose&&nxsClose()}catch(e){}try{nxCloseStart&&nxCloseStart()}catch(e){}for(let i=0;i<8;i++){const x=document.getElementById('xw');if(!x||getComputedStyle(x).display==='none')break;try{cls()}catch(e){break}}});await S(500);};
// Start menu styling + hit test
await p.click('footer button.xs');await S(600);
R.startMenu=await p.evaluate(()=>{const m=document.getElementById('nxs-menu');if(!m)return{missing:true};const cs=getComputedStyle(m),r=m.getBoundingClientRect();const xw=document.getElementById('xw');
 const items=[...m.querySelectorAll('[role=menuitem], button')].filter(e=>e.offsetParent!==null);let hit=0;items.forEach(e=>{const q=e.getBoundingClientRect();const el=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);if(el&&(e===el||e.contains(el)))hit++;});
 return{position:cs.position,zIndex:cs.zIndex,bg:cs.backgroundColor+' '+cs.backgroundImage.slice(0,40),w:Math.round(r.width),h:Math.round(r.height),items:items.length,itemsHitTestable:hit,styleTags:[...document.querySelectorAll('style[id]')].map(s=>s.id).filter(i=>/nxs/.test(i))}});
await closeAll();
R.startItems=[];
for(const name of ['Nexus Notepad','Calculator','Paint','Control Panel','Help and Support','Search']){
 await p.click('footer button.xs');await S(450);
 const loc=p.locator('#nxs-menu [role=menuitem], #nxs-menu button').filter({hasText:name}).first();
 let err=null;try{await loc.click({timeout:2000})}catch(e){err=e.message.split('\n')[0].slice(0,120)}
 await S(1300);const t=await wt();const ov=await p.evaluate(()=>[...document.querySelectorAll('.nx-ov,.nxs-dlg')].filter(e=>e.offsetParent!==null).map(e=>e.innerText.slice(0,50)));
 R.startItems.push({name,clicked:!err,err,opens:t||ov[0]||'',url:p.url()});await p.keyboard.press('Escape').catch(()=>{});await closeAll();
 if(!/nexuslogistics\.space\/$/.test(p.url())){R.startItems.push({note:'navigated away, stopping'});break;}
}
// classic menu items
R.classic=await p.evaluate(()=>[...document.querySelectorAll('#xm [onclick]')].map(e=>({t:e.innerText.replace(/\s+/g,' ').trim().slice(0,40),oc:e.getAttribute('onclick')})).filter(x=>/Wayback|Mail|Write to/.test(x.t)));
await p.evaluate(()=>{try{openApp('wayback')}catch(e){}});await S(1200);R.waybackApp=await wt();await closeAll();
// window menus
R.menus=[];
for(const n of ['File','Programs','Shop','Mastery XP','Tools','Help']){
 await p.click(`.xpw-mb > button[data-nx-menu="${n}"]`);await S(300);
 R.menus.push(await p.evaluate((n)=>{const d=document.querySelector('.xpw-dd');return{menu:n,open:!!d&&!d.hidden,items:d?[...d.querySelectorAll('button')].map(b=>b.textContent.trim()).slice(0,12):[],expanded:document.querySelector(`.xpw-mb > button[data-nx-menu="${n}"]`).getAttribute('aria-expanded')}},n));
 await p.keyboard.press('Escape');await S(200);
}
await p.click('.xpw-mb > button[data-nx-menu="File"]');await S(300);await p.locator('.xpw-dd button',{hasText:'Notepad document'}).click();await S(1000);R.fileNewNotepad=await wt();
R.backCoveredByWindow=await p.evaluate(()=>{const b=document.querySelector('.xpw-tb > button[data-nx-tb=back]').getBoundingClientRect();const el=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return !!(el&&el.closest('#xw'))});await p.evaluate(()=>document.querySelector('.xpw-tb > button[data-nx-tb=back]').click());await S(600);R.backClosesProgram=!(await wt());
await p.evaluate(()=>{try{openApp('gemsh')}catch(e){}});await S(1500);R.helpTopicsLen=await p.evaluate(()=>((document.getElementById('gs-out')||{}).innerText||'').length);await closeAll();
const tp0=await p.evaluate(()=>document.body.classList.contains('nx-tp-off'));await p.locator('.xpw-tb > button[data-nx-tb=folders]').click();await S(300);const tp1=await p.evaluate(()=>document.body.classList.contains('nx-tp-off'));await p.locator('.xpw-tb > button[data-nx-tb=folders]').click();await S(300);R.foldersToggles=tp0!==tp1;
await p.fill('#nx-addr','calc');await p.press('#nx-addr','Enter');await S(1200);R.addressCalc=await wt();await closeAll();
// vault
const n0=log.requests.length;
await p.locator('#nx-shop-host [data-a=open]').first().click();await S(7000);
R.vault=await p.evaluate(()=>{const r=document.querySelector('#nx-shop-host .owv-root')||document.querySelector('#nx-shop-host');return{items:r.querySelectorAll('.owv-it').length,pids:new Set([...r.querySelectorAll('[data-pid]')].map(e=>e.getAttribute('data-pid'))).size,kpis:[...r.querySelectorAll('.owv-kpi')].map(k=>k.innerText.replace(/\s+/g,' ').slice(0,40)),text:r.innerText.slice(0,300).replace(/\s+/g,' ')}});
R.vault.shopifyReqsAfterOpen=log.requests.slice(n0).filter(r=>/shopify/.test(r.url)).length;
R.vault.policies=await p.evaluate(()=>{const b=document.getElementById('nx-shop-pol');return b?b.getAttribute('data-done')+' '+b.innerText.length:'none'});
await p.locator('#nx-shop-host .owv-root').first().screenshot({path:'./out-space-vault.png'}).catch(e=>R.shotErr=e.message.slice(0,80));
R.endErrors=log.errors.map(x=>x.msg);R.dialogs=log.dialogs;
fs.writeFileSync(process.argv[2],JSON.stringify(R,null,1));console.log(JSON.stringify(R,null,1).slice(0,6000));await b.close();})().catch(e=>{console.log('ERR',e.stack);fs.writeFileSync(process.argv[2],JSON.stringify(R,null,1));});

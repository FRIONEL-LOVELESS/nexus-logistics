const L=require('./audit-lib.js');const fs=require('fs');
(async()=>{const site=process.argv[2];const b=await L.launch();const {p,log}=await L.openPage(b,site==='life'?'https://www.nexuslogistics.life/':'https://www.nexuslogistics.space/');await L.sleep(7000);
const n0=log.requests.length;
const roots=await p.evaluate(()=>[...document.querySelectorAll('.owv')].map(r=>({host:(r.parentElement&&(r.parentElement.id||r.parentElement.className))||'',cls:r.className.slice(0,60),openBtns:r.querySelectorAll('[data-a=open]').length})));
console.log('roots',JSON.stringify(roots));
const btn=p.locator('.owv [data-a=open]').first();await btn.scrollIntoViewIfNeeded().catch(()=>{});await btn.click({timeout:5000}).catch(e=>console.log('click',e.message.slice(0,100)));await L.sleep(8000);
const info=await p.evaluate(()=>[...document.querySelectorAll('.owv')].map(r=>{const cls={};r.querySelectorAll('*').forEach(e=>{(e.className&&e.className.baseVal===undefined?e.className:'').split(/\s+/).forEach(c=>{if(/^owv-/.test(c))cls[c]=(cls[c]||0)+1})});return{cls:r.className.slice(0,60),counts:cls,pids:new Set([...r.querySelectorAll('[data-pid]')].map(e=>e.getAttribute('data-pid'))).size,kpi:[...r.querySelectorAll('.owv-kpi')].map(k=>k.innerText.replace(/\s+/g,' ')),txt:r.innerText.replace(/\s+/g,' ').slice(0,400)}}));
console.log(JSON.stringify(info,null,1).slice(0,4000));
console.log('shopify after open',log.requests.slice(n0).filter(r=>/shopify/.test(r.url)).length,'3p before open',L.thirdParty(log.requests.slice(0,n0),site==='life'?'nexuslogistics.life':'nexuslogistics.space').length,'errors',JSON.stringify(log.errors.map(x=>x.msg)));
const el=await p.$('.owv');if(el){await el.scrollIntoViewIfNeeded();await p.screenshot({path:'./out-'+site+'-vault.png'});}
fs.writeFileSync('./out-'+site+'-vault.json',JSON.stringify({roots,info},null,1));
await b.close();})().catch(e=>console.log('ERR',e.message));

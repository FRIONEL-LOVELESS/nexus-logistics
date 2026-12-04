const L=require('./audit-lib.js');const fs=require('fs');
(async()=>{const b=await L.launch();const p=await (await b.newContext({hasTouch:true})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.setContent('<button id=s>Start</button><div id=m hidden style="position:fixed;bottom:40px">menu <button id=i>item</button></div><div id=w style="position:fixed;z-index:200;left:300px;top:0;width:10px;height:10px"></div><script>'+fs.readFileSync(process.argv[2],'utf8')+'</script>');
const r=await p.evaluate(()=>{const m=document.getElementById('m');window.u=Gundam.StartMenu.bind(document.getElementById('s'),m,{open:()=>m.hidden=false,close:()=>m.hidden=true,isOpen:()=>!m.hidden,above:['#w']});return{v:Gundam.version,sound:Object.keys(Gundam.Sound),sm:typeof Gundam.StartMenu.bind,menu:typeof Gundam.Menu}});
await p.tap('#s');const a=await p.evaluate(()=>[!document.getElementById('m').hidden,document.getElementById('s').getAttribute('aria-expanded'),document.getElementById('m').style.zIndex]);
await L.sleep(300);await p.tap('#s');const c=await p.evaluate(()=>!document.getElementById('m').hidden);
console.log(JSON.stringify({r,afterTap1:a,openAfterTap2:c,errs}));await b.close();})();

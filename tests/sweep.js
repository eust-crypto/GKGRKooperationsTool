const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const roles={1:'Admin',2:'Vorstand',3:'Projektl.',4:'Mitglied',6:'Gast'};const found={};
for(const th of ['light','dark'])for(const r of Object.keys(roles)){
 const p=await b.newPage({viewport:{width:360,height:800}});const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.goto('file://'+require('path').resolve(__dirname,'../_build/demo/index.html')+'');await p.waitForTimeout(500);
 await p.evaluate(t=>document.documentElement.setAttribute('data-theme',t),th);
 await p.selectOption('#demorole','00000000-0000-4000-8000-00000000000'+r);await p.waitForTimeout(250);
 const views=['today','projects','home','meins','acts','admin','konto','cal'];
 const projs=await p.evaluate(()=>NODES.filter(n=>!n.parent||true).slice(0,40).map(n=>n.id));
 const targets=views.map(v=>({v}));projs.slice(0,14).forEach(id=>targets.push({v:'projects',sel:id}));
 for(const t of targets){
  await p.evaluate(t=>{S.view=t.v;S.sel=t.sel||null;S.xm.clear&&0;document.documentElement.scrollTop=0;try{render()}catch(e){}},t);await p.waitForTimeout(120);
  await p.evaluate(()=>document.querySelectorAll('.grp-h[aria-expanded=false]').forEach(b=>b.click()));await p.waitForTimeout(150);
  const res=await p.evaluate(()=>{const o=[];const W=document.documentElement.clientWidth;if(document.documentElement.scrollWidth>W+1)o.push('overflowX '+document.documentElement.scrollWidth);
   document.querySelectorAll('#main .t,#main .grow,#main h1,#main h2,#main b').forEach(e=>{const w=e.clientWidth,tx=(e.textContent||'').trim();if(tx.length>10&&w>0&&w<70&&!e.closest('[hidden]')&&e.getClientRects().length)o.push('schmal '+w+'px: '+tx.slice(0,24))});
   document.querySelectorAll('#main button,#main .btn').forEach(e=>{const r=e.getBoundingClientRect();if(r.width>0&&(r.right>W+1||r.left<-1))o.push('Taste außerhalb: '+(e.textContent||e.title).trim().slice(0,20))});return o});
  res.forEach(x=>{const k=x.replace(/\d+px/,'Npx');(found[k]=found[k]||new Set()).add(`${roles[r]}/${th}/${t.v}${t.sel?':'+t.sel:''}`)});
 }
 if(er.length)(found['JS '+er[0]]=found['JS '+er[0]]||new Set()).add(roles[r]);
 await p.close()}
for(const [k,v] of Object.entries(found))console.log(k,'->',[...v].slice(0,3).join(' | '),`(${v.size}x)`);
await b.close()})()

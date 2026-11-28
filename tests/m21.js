const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for(const th of ['light','dark']){for(const role of ['1','4']){
const p=await b.newPage({viewport:{width:390,height:800}});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('file://'+require('path').resolve(__dirname,'../_build/demo/index.html')+'');await p.waitForTimeout(700);
await p.evaluate(t=>{document.documentElement.setAttribute('data-theme',t)},th);
await p.selectOption('#demorole','00000000-0000-4000-8000-00000000000'+role);await p.waitForTimeout(300);
const res={};
for(const v of ['today','projects','meins','acts','admin','home']){
 await p.evaluate(v=>{S.view=v;S.sel=null;render()},v);await p.waitForTimeout(200);
 res[v]=await p.evaluate(()=>document.documentElement.scrollWidth)}
await p.evaluate(()=>{S.view='projects';S.sel='p5';S.xm.set('chat:p5',true);render()});await p.waitForTimeout(300);
res.proj=await p.evaluate(()=>document.documentElement.scrollWidth);
const cr=await p.evaluate(()=>{const x=document.querySelector('.dh-act'),c=document.querySelector('.dhead .crumb,.dhead .bc,.dhead nav');if(!x||!c)return null;const a=x.getBoundingClientRect(),b=c.getBoundingClientRect();return a.left<b.right&&a.bottom>b.top&&a.top<b.bottom});
console.log(th,role,JSON.stringify(res),'overlapCrumb',cr,er.length?er:'');
if(role==='4')await p.screenshot({path:`/tmp/smoke/m21_${th}.png`});
await p.close()}}
await b.close()})()

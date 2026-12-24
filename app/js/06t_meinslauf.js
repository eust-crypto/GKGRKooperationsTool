/* ---------- M283 Meins als durchlaufende Liste (24.12.2026, Schalter meins_lauf, kein SQL) ----------
   Liste und Kalender zeigen alle Monate am Stück, auch leere. Start beim gewählten Tag (sonst heute), Vergangenes grau.
   Kopf und Kalender bleiben oben stehen. Beim Scrollen läuft der Kalender mit (Monat und Tag); Tag, Monat oder
   „Heute“ im Kalender lassen die Liste sanft dorthin laufen. */
const MLF=()=>MOD_ON('meins_lauf')&&MOD_ON('zugweg')&&MOD_ON('meinsliste');
// L Einträge der letzten Zeichnung, sel angetippter Tag, go Ziel (Tag oder Monat), ani laufende Fahrt, day zuletzt gezeigter Tag
const ML={L:[],sel:null,go:null,ani:null,day:null,on:0};
const mlfYm=(y,m)=>{const d=new Date(y,m,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const mlfAdd=(k,n)=>mlfYm(+k.slice(0,4),+k.slice(5,7)-1+n);
const mlfHere=()=>MLF()&&!S.auth&&S.view==='meins'&&!NOEXT;
function mlfMonths(L){
  const now=TODAY.slice(0,7),cal=mlfYm(S.mcal.y,S.mcal.m),have=new Set(L.map(i=>i.d.slice(0,7)));
  const all=[...have,mlfAdd(now,-3),mlfAdd(now,6),mlfAdd(cal,-1),mlfAdd(cal,3)].sort(),end=all[all.length-1];
  const stop=[...new Set(all)].filter(k=>k!==end),o=[];
  for(let k=all[0];k<=end;){o.push(k);const nx=stop.find(s=>s>k)||end;
    /* Schutz vor Tippfehlern im Jahr: Lücken über 5 Jahre nicht ausschreiben */
    k=(+nx.slice(0,4)-+k.slice(0,4))>5?nx:mlfAdd(k,1)}
  return o}
function mlfList(){
  const L=ML.L,by=new Map();L.forEach(i=>(by.get(i.d)||by.set(i.d,[]).get(i.d)).push(i));
  [TODAY,ML.sel].forEach(d=>{if(d&&!by.has(d))by.set(d,[])});
  const mon=new Map();[...by.keys()].sort().forEach(d=>{const m=d.slice(0,7);(mon.get(m)||mon.set(m,[]).get(m)).push(d)});
  const day=d=>{const l=by.get(d),pl=l.filter(i=>!i.e),sp=l.filter(i=>i.e),w=`<div class="zwday${d===TODAY?' heute':''}${d<TODAY?' vorbei':''}" data-f="${d}" aria-label="${esc(tmWdL(d))}">`;
    if(!l.length)return w+`<div class="zwr">${zwDate(d)}<p class="zwnix">${d===TODAY?'Heute steht nichts an.':'Hier steht nichts an.'}</p></div></div>`;
    return w+(pl.length?`<div class="zwr">${zwDate(d)}<div class="mklist">${pl.map(mlRow).join('')}</div></div>`:'')+sp.map(i=>`<div class="zwr">${zwSpan(d,i.e,'wd')}<div class="mklist">${mlRow(i)}</div></div>`).join('')+'</div>'};
  return `<div class="zwweg">${mlfMonths(L).map(m=>`<div class="zwmon">${esc(zwMon(m+'-01'))}</div>`+(mon.has(m)?mon.get(m).map(day).join(''):`<div class="zwday mlfleer" data-f="${m}"><p class="zwnix">Keine Termine</p></div>`)).join('')}</div>`}
function mlfCal(){
  const {y,m}=S.mcal,off=(new Date(y,m,1).getDay()+6)%7,cnt=new Map(),ov=new Set();
  ML.L.forEach(e=>{cnt.set(e.d,(cnt.get(e.d)||0)+1);if(e.over)ov.add(e.d)});
  let c='';for(let i=0;i<42;i++){const dt=new Date(y,m,i-off+1),s=iso(dt),n=cnt.get(s)||0;/*immer 6 Wochen: Höhe bleibt gleich, die Liste springt nicht*/
    c+=`<button class="day ${dt.getMonth()!==m?'out':''} ${s===TODAY?'today':''} ${S.mday===s?'pick mark':''}" data-act="mday" data-v="${s}" ${S.mday===s?'aria-current="date"':''} aria-label="${dt.getDate()}. ${MON[dt.getMonth()]}, ${n} ${n===1?'Eintrag':'Einträge'}"><span class="dn">${dt.getDate()}</span>${n?`<span class="dot${ov.has(s)?' mlov':''}">${n}</span>`:''}</button>`}
  return `<div class="crow mkhead"><button class="btn sm" data-act="mcnav" data-v="-1" aria-label="Vorheriger Monat">${ic('back',16)}</button><b class="grow">${MON[m]} ${y}</b><button class="btn sm" data-act="mcnav" data-v="1" aria-label="Nächster Monat" style="transform:scaleX(-1)">${ic('back',16)}</button><button class="btn sm" data-act="mctoday">Heute</button></div><div class="calgrid">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>`<div class="wd">${d}</div>`).join('')}${c}</div>`}
{const M0=meinsML;meinsML=function(){if(!MLF())return M0();
  const md=mlMode(),A=mlItems(),nd=A.filter(i=>!i.d),op=S.gx.has('tog:mlnod');ML.L=A.filter(i=>i.d);
  const seg=`<div class="seg mlseg" role="group" aria-label="Ansicht"><button data-act="mlmode" data-v="liste" aria-pressed="${md==='liste'}">${ic('list',18)}Liste</button><button data-act="mlmode" data-v="kal" aria-pressed="${md==='kal'}">${ic('cal',18)}Kalender</button></div>`;
  const nod=nd.length?`<section class="card mlnod"><button class="grp-h" data-act="xtog" data-id="mlnod" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">Ohne Termin</span><span class="pill">${nd.length}</span></button>${op?`<div class="mklist">${nd.map(mlRow).join('')}</div>`:''}</section>`:'';
  return `<div class="page meinsml zw mlf"><div class="mlftop" id="mlftop"><div class="page-head"><h1>Meins</h1>${seg}</div>${md==='kal'?`<div class="mkal" id="mlfcal">${mlfCal()}</div>`:''}</div>${nod}<section class="card mllist">${mlfList()}</section></div>`}}
{const T0=mlScrollTo;mlScrollTo=function(r){if(!MLF())T0(r)}}

/* ----- Scrollen ----- */
const mlfEdge=()=>{const t=$('#mlftop');return t?t.offsetHeight+(parseFloat(getComputedStyle(t).top)||0):0};
function mlfEl(k){const q=v=>document.querySelector(`.mlf .zwday[data-f${v}"]`);
  if(k.length===7){const e=q('^="'+k);return e&&(e.closest('.mkach')||e)}
  const e=q('="'+k);return e&&e.closest('.mkach')&&e.closest('.mkach').querySelector('.zwday')===e?e.closest('.mkach'):e}
const mlfY=e=>Math.max(0,Math.round(e.getBoundingClientRect().top+scrollY-mlfEdge()-8));
// Eintrag, der gerade direkt unter dem Kalender steht
function mlfTop(){const p=mlfEdge()+56,l=document.querySelectorAll('.mlf .zwday[data-f]');let a=0,b=l.length-1;
  while(a<b){const m=(a+b+1)>>1;l[m].getBoundingClientRect().top<=p?a=m:b=m-1}return l[a]||null}
// Kalender an die Liste anpassen, ohne die Seite neu zu zeichnen
function mlfFollow(){if(!mlfHere()||ML.ani)return;const e=mlfTop();if(!e)return;
  const k=e.dataset.f,d=k.length===10?k:null,y=+k.slice(0,4),m=+k.slice(5,7)-1,nm=y!==S.mcal.y||m!==S.mcal.m;
  if(!nm&&d===S.mday)return;S.mday=ML.day=d;S.mcal={y,m};mlfPaint(nm)}
function mlfPaint(full){const c=$('#mlfcal');if(!c)return;if(full){c.innerHTML=mlfCal();return}
  c.querySelectorAll('.day').forEach(b=>{const on=b.dataset.v===S.mday;b.classList.toggle('pick',on);b.classList.toggle('mark',on);on?b.setAttribute('aria-current','date'):b.removeAttribute('aria-current')})}
function mlfRun(k,smooth){const e=mlfEl(k);if(!e){ML.ani=null;return}
  const calm=!smooth||matchMedia('(prefers-reduced-motion:reduce)').matches,A=ML.ani={k};let last=-1,still=0,n=0;
  scrollTo({top:mlfY(e),behavior:calm?'instant':'smooth'});
  const da=()=>Math.abs(scrollY-Math.min(mlfY(e),document.documentElement.scrollHeight-innerHeight))<3;
  const tick=()=>{if(ML.ani!==A)return;still=Math.abs(scrollY-last)<1?still+1:0;last=scrollY;n++;
    /* erst am Ziel fertig; bleibt die Fahrt stehen (langsames Gerät), direkt hinspringen */
    if(!(still>=4&&da())&&still<40&&n<240){requestAnimationFrame(tick);return}
    if(!da())scrollTo({top:mlfY(e),behavior:'instant'});
    ML.ani=null;if(k.length===7)mlfFollow()};
  requestAnimationFrame(tick)}
let mlfQ=0;addEventListener('scroll',()=>{if(mlfQ||!mlfHere())return;mlfQ=1;requestAnimationFrame(()=>{mlfQ=0;mlfFollow()})},{passive:true});
// Eigenes Scrollen hat Vorrang vor der laufenden Fahrt
['touchmove','wheel'].forEach(t=>addEventListener(t,()=>{ML.ani=null},{passive:true}));
{const R0=render;render=function(){
  const was=ML.on&&mlfHere()&&$('#mlftop'),old=was?mlfTop():null,ok=old&&old.dataset.f,ot=old?old.getBoundingClientRect().top:0;
  if(mlfHere()){if(!ML.on&&!S.mday)S.mday=TODAY;
    /* Tag von außen gesetzt (z. B. nach dem Anlegen eines Termins) */
    if(S.mday&&S.mday!==ML.day&&!ML.go)ML.go=S.mday;
    if(ML.go&&ML.go.length===10){ML.sel=ML.go;S.mcal={y:+ML.go.slice(0,4),m:+ML.go.slice(5,7)-1}}}
  const r=R0.apply(this,arguments);
  if(!mlfHere()||!$('#mlftop')){ML.on=0;ML.ani=null;ML.go=null;ML.day=null;return r}
  if(was&&ok){const e=document.querySelector(`.mlf .zwday[data-f="${ok}"]`);if(e){const dy=e.getBoundingClientRect().top-ot;if(Math.abs(dy)>1)scrollBy({top:dy,behavior:'instant'})}}
  const go=ML.go||(ML.ani&&ML.ani.k);ML.go=null;ML.day=S.mday;
  if(go)mlfRun(go,!!was);
  ML.on=1;return r}}

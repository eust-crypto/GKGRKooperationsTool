/* ---------- M282 Statistik unter Mitglieder (24.12.2026, Schalter mitglied_statistik, SQL 81) ----------
   Zugriffe = verschiedene Mitglieder, die die App an dem Tag bzw. in dem Monat geöffnet haben. Die Datenbank zählt nur
   Summen, kein Protokoll je Person. Dazu Glocke an jeder Mitgliederkarte: Push an (mindestens ein Gerät) oder aus. Nur Admin. */
ICON.bellno='<path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4"/><path d="M4 3l17 18"/>';
const STA_ON=()=>MOD_ON('mitglied_statistik')&&isAdm();
let STA=null,STAL=false,STAT=0,STAP={};
function staLoad(){if(STAL||(STAT&&Date.now()-STAT<3e5))return;STAL=true;const u=S.user;
  const end=d=>{STAL=false;STAT=Date.now();if(u!==S.user){STA=null;STAT=0;return}STA=d;if(S.view==='admin')render()};
  sb.rpc('mitglieder_statistik').then(r=>end(r.error||!r.data?{err:1}:r.data),()=>end({err:1}))}
const staPush=u=>STA&&!STA.err&&Array.isArray(STA.push)?STA.push.includes(u):null;
function staBell(u){if(!STA_ON())return '';staLoad();const p=staPush(u.id);if(p===null)return '';
  const t=p?'Push an':'Push aus';return `<span class="stab${p?' on':''} mneu" role="img" title="${t}" aria-label="${t}">${ic(p?'bell':'bellno',18)}</span>`}
function staChart(k,title,rows,lbl,axis,now){
  const mx=Math.max(1,...rows.map(r=>r.n||0)),sel=rows.find(r=>r.k===STAP[k])||rows[rows.length-1];
  return `<div class="stac"><div class="stah"><b>${title}</b><span aria-live="polite">${esc(lbl(sel.k))}: <b>${sel.n===null?'nicht gezählt':sel.n}</b></span></div>
  <div class="stap"><span class="stam" aria-hidden="true">${mx}</span><div class="stag" role="group" aria-label="${title}">${rows.map(r=>`<button data-sta="${k}" data-v="${r.k}" class="${r===sel?'on':''}" aria-pressed="${r===sel}" title="${esc(lbl(r.k))}: ${r.n===null?'nicht gezählt':r.n}" aria-label="${esc(lbl(r.k))}: ${r.n===null?'nicht gezählt':r.n}">${r.n?`<i style="height:${(r.n/mx*100).toFixed(1)}%"></i>`:''}</button>`).join('')}</div></div>
  <div class="stax" aria-hidden="true">${axis.map(a=>`<span>${esc(a)}</span>`).join('')}</div></div>`}
function staSec(){if(!STA_ON())return '';
  let body='<p class="empty">Lade …</p>';staLoad();
  if(STA&&STA.err)body='<p class="empty">Die Statistik ist gerade nicht erreichbar.</p>';
  else if(STA){
    const T=new Map((STA.tage||[]).map(r=>[r.ab,r.n])),M=new Map((STA.monate||[]).map(r=>[r.ab.slice(0,7),r.n])),ab=STA.seit||TODAY;
    const d0=new Date(TODAY+'T12:00'),tg=[],mo=[];
    for(let i=29;i>=0;i--){const d=new Date(d0);d.setDate(d0.getDate()-i);const k=iso(d);tg.push({k,n:T.get(k)??(k<ab?null:0)})}
    for(let i=11;i>=0;i--){const d=new Date(d0.getFullYear(),d0.getMonth()-i,1),k=iso(d).slice(0,7);mo.push({k,n:M.get(k)??(k<ab.slice(0,7)?null:0)})}
    const dl=k=>new Date(k+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'}),ds=k=>k.slice(8)+'.'+k.slice(5,7)+'.',ms=k=>MON[+k.slice(5,7)-1].slice(0,3),pn=USERS.filter(u=>staPush(u.id)).length;
    body=`<div class="stak"><div><b>${tg[29].n||0}</b><span>heute</span></div><div><b>${mo[11].n||0}</b><span>diesen Monat</span></div><div><b>${pn}<small> von ${USERS.length}</small></b><span>mit Push</span></div></div>
    ${staChart('t','Pro Tag',tg,dl,[ds(tg[0].k),ds(tg[15].k),'heute'])}${staChart('m','Pro Monat',mo,k=>MON[+k.slice(5,7)-1]+' '+k.slice(0,4),mo.map(r=>ms(r.k).slice(0,1)))}
    <p class="stan">Verschiedene Mitglieder, die die App geöffnet haben. Gezählt seit ${esc(fmt(ab))}.</p>`}
  return `<div class="stasec">${xsec('adm','stat','<span class="mneu tl">Statistik</span>','',false,body)}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sta]');if(!b)return;STAP[b.dataset.sta]=b.dataset.v;render()});

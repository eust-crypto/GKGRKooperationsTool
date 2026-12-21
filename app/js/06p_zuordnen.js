/* ---------- M269 Direkt zuordnen ----------
   Projektleitung (bei Terminen: wer den Termin angelegt hat, oder Admin) teilt Personen direkt in Dienste und
   Besetzungs-Plätze ein. Die Person bestätigt in Neues („Passt“ / „Kann nicht“, Grund freiwillig).
   Bis dahin: Zeile mit bestaetigt=false, hält den Platz (Max), zählt nicht für Min.
   Absage (auch späteres Austragen) landet bei der einteilenden Person in Neues (Tabelle zuordnung_absagen, SQL 78).
   Push läuft über notifications -> send-push (Nachtruhe und 1-Stunden-Regel gelten dort).
   Art: 'dienst' (ref = shifts.id), 'bes' (ref = poll_options.id), 'tbes' (ref = termin_options.id). */
const DZ_ON=()=>MOD_ON('direkt_zuordnen');
let DZA=[];
{const L0=DB.load;DB.load=async function(){
  const p=DZ_ON()&&!offNow()?sb.from('zuordnung_absagen').select('*').order('created_at',{ascending:false}).then(r=>r,()=>({error:1})):null;
  const d=await L0.call(DB);if(p){const r=await p;d.dza=r.error||!r.data?null:r.data}return d}}
{const A0=apply;apply=function(d){A0(d);if(d&&d.dza)DZA=d.dza}}
const dzOffen=z=>!!z&&z.bestaetigt===false;
const dzName=u=>((uid(u)||{}).name||'Jemand');
const dzVor=u=>dzName(u).split(' ')[0];
/* Eintrag zu art/ref: Titel, Projekt, Termin, Datum */
function dzInfo(art,ref){
  if(art==='dienst'){const s=SHIFTS.find(x=>x.id===ref);if(!s)return null;return {t:'Dienst „'+s.title+'“',w:sWhen(s),pid:s.project_id,slots:s.slots,jump:'shift',ty:'Schicht'}}
  if(art==='bes'){const o=OPTS.find(x=>x.id===ref),q=o&&POLLS.find(x=>x.id===o.poll_id);if(!q)return null;return {t:'„'+o.text+'“',w:q.question,pid:q.project_id,max:o.max_n||0,poll:q.id,jump:'bes',ty:'Besetzung'}}
  if(art==='tbes'){const o=TMO.find(x=>x.id===ref),q=o&&TMP.find(x=>x.id===o.poll_id),t=o&&TMS.find(x=>x.id===o.termin_id);if(!q||!t)return null;return {t:'„'+o.text+'“',w:t.title+' · '+fmt(t.datum),tm:t,max:o.max_n||0,poll:q.id,ty:'Besetzung'}}
  return null}
/* Zeilen (Personen) zu art/ref */
const dzRows=(art,ref)=>art==='dienst'?SIGNUPS.filter(z=>z.shift_id===ref):art==='bes'?VOTES.filter(z=>z.option_id===ref):TMV.filter(z=>z.option_id===ref);
/* Darf ich einteilen? */
function dzDarf(art,ref){if(!DZ_ON()||NOEXT)return false;const i=dzInfo(art,ref);if(!i)return false;
  if(art==='tbes')return isAdm()||i.tm.created_by===S.user;const r=rootOf(i.pid);return !!r&&!r.arch&&isLead(r)}
/* Wählbar: aktive Mitglieder aus den Gruppen des Projekts/Termins (Projekt: plus alle, die dort eingetragen sind) */
function dzPool(art,ref){const i=dzInfo(art,ref);if(!i)return [];
  if(art==='tbes')return USERS.filter(u=>tmFor(i.tm,u.id));
  const r=rootOf(i.pid);if(!r)return [];const gs=PGRP.filter(q=>q.project_id===r.id).map(q=>q.group_id);
  return USERS.filter(u=>GMEM.some(m=>gs.includes(m.group_id)&&m.user_id===u.id)||ALL.some(x=>rootOf(x.id)===r&&(x.owners.includes(u.id)||x.members.includes(u.id))))}
/* Wer ist in der Abfrage schon dabei (Besetzung: ganze Besetzung, jede Person nur einmal) */
function dzSchon(art,ref){const i=dzInfo(art,ref);if(!i)return new Set();
  if(art==='dienst')return new Set(SIGNUPS.filter(z=>z.shift_id===ref).map(z=>z.user_id));
  return new Set((art==='bes'?VOTES:TMV).filter(z=>z.poll_id===i.poll).map(z=>z.user_id))}
/* Taste „+ Person“ */
const dzBtn=(art,ref)=>dzDarf(art,ref)?`<button class="btn sm ghost dzadd mneu" data-act="dzpick" data-id="${ref}" data-v="${art}" title="Personen einteilen" aria-label="Personen einteilen">${ic('plus',14)}Person</button>`:'';
/* Wartende Namen (grau, „?“), für die Leitung mit × zum Zurücknehmen */
function dzWait(art,ref){const L=dzRows(art,ref).filter(z=>dzOffen(z)&&z.user_id!==S.user)/*eigene steht in dzMine*/;if(!L.length)return '';const may=dzDarf(art,ref);
  return `<div class="dzw mneu"><span class="hint">Wartet auf Bestätigung:</span>${L.map(z=>`<span class="dzn" title="Eingeteilt von ${esc(dzName(z.eingeteilt_von))}, noch nicht bestätigt">${z.user_id===S.user?'Du':esc(dzName(z.user_id))} ?${may?`<button class="dzx" data-act="dzrm" data-id="${ref}" data-v="${art}" data-u="${z.user_id}" aria-label="${esc(dzName(z.user_id))} wieder austragen" title="Wieder austragen">${ic('x',12)}</button>`:''}</span>`).join('')}</div>`}
/* Eigene offene Einteilung direkt am Eintrag bestätigen */
function dzMine(art,ref){const z=dzRows(art,ref).find(x=>x.user_id===S.user&&dzOffen(x));if(!z)return '';
  return `<div class="dzme mneu"><span class="grow">${esc(dzVor(z.eingeteilt_von))} hat dich eingeteilt.</span><span class="frbtn"><button class="btn sm pri" data-act="dzja" data-id="${ref}" data-v="${art}">Passt</button><button class="btn sm" data-act="dznein" data-id="${ref}" data-v="${art}">Kann nicht</button></span></div>`}
/* Haken für den Dienst (05_module shiftBody) */
const dzShift=s=>DZ_ON()?dzMine('dienst',s.id)+dzWait('dienst',s.id)+(SIGNUPS.filter(z=>z.shift_id===s.id).length<s.slots?`<div class="dzrow">${dzBtn('dienst',s.id)}</div>`:''):'';
/* Offene Einteilungen der angemeldeten Person */
function dzOffenMir(){if(!DZ_ON()||NOEXT)return [];const L=[],u=S.user;
  SIGNUPS.filter(z=>z.user_id===u&&dzOffen(z)).forEach(z=>{const i=dzInfo('dienst',z.shift_id);if(i)L.push({art:'dienst',ref:z.shift_id,z,i})});
  VOTES.filter(z=>z.user_id===u&&dzOffen(z)).forEach(z=>{const i=dzInfo('bes',z.option_id);if(i)L.push({art:'bes',ref:z.option_id,z,i})});
  (typeof TMV==='object'?TMV:[]).filter(z=>z.user_id===u&&dzOffen(z)).forEach(z=>{const i=dzInfo('tbes',z.option_id);if(i)L.push({art:'tbes',ref:z.option_id,z,i})});
  return L}
const dzAbsOffen=()=>DZ_ON()?DZA.filter(a=>a.an_user===S.user&&!a.gesehen):[];
/* Neues: Bitte bestätigen + Absagen */
function dzAkt(){if(!DZ_ON()||NOEXT)return '';const L=dzOffenMir(),A=dzAbsOffen();let h='';
  if(L.length)h+=`<section class="card dzsec mneu"><h2>Bitte bestätigen <span class="hint">${L.length}</span></h2><div class="list">${L.map(({art,ref,z,i})=>{const pth=i.pid?anc(i.pid).map(a=>a.title).join(' › '):'Termin';
    return `<div class="trow2 dzr"><span class="tpill" title="${esc(i.ty)}">${tIc(i.ty,18)}</span><button class="grow" ${i.pid?`data-act="open" data-id="${i.pid}" data-jump="${i.jump}"`:`data-act="tmak" data-id="${i.tm.id}"`} style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(i.t)}${i.w?' · '+esc(i.w):''}</div><div class="p">${esc(dzVor(z.eingeteilt_von))} hat dich eingeteilt · ${esc(pth)}</div></button><span class="frbtn"><button class="btn sm pri" data-act="dzja" data-id="${ref}" data-v="${art}">Passt</button><button class="btn sm" data-act="dznein" data-id="${ref}" data-v="${art}">Kann nicht</button></span></div>`}).join('')}</div></section>`;
  if(A.length)h+=`<section class="card dzsec mneu"><h2>Absagen <span class="hint">${A.length}</span></h2><div class="list">${A.map(a=>`<div class="trow2 dzr"><span class="tpill dzab" title="Absage">${ic('x',18)}</span><button class="grow" ${a.project_id&&node(a.project_id)?`data-act="open" data-id="${a.project_id}" data-jump="${a.art==='dienst'?'shift':'bes'}"`:a.termin_id?`data-act="tmak" data-id="${a.termin_id}"`:'disabled'} style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(dzName(a.user_id))} ${a.spaeter?'hat sich ausgetragen':'kann nicht'}: ${esc(a.titel)}</div><div class="p">${a.grund?'Grund: '+esc(a.grund)+' · ':''}${esc(fmtTs(new Date(a.created_at)))}${a.project_id&&node(a.project_id)?' · '+esc(anc(a.project_id).map(x=>x.title).join(' › ')):''}</div></button><button class="btn sm" data-act="dzseen" data-id="${a.id}">Gesehen</button></div>`).join('')}</div></section>`;
  return h}
{const N0=navItems;navItems=function(){const a=N0();if(DZ_ON()&&!NOEXT){const n=dzOffenMir().length+dzAbsOffen().length;if(n){const t=a.find(i=>i.id==='today');if(t)t.b=(t.b||0)+n}}return a}}
/* Fenster: Personen wählen */
function dzPickModal(){const {art,ref}=S.modal.dz,i=dzInfo(art,ref);if(!i)return '';const schon=dzSchon(art,ref);
  const P=dzPool(art,ref).filter(u=>u.id!==S.user).sort((a,b)=>(schon.has(a.id)-schon.has(b.id))||a.name.localeCompare(b.name,'de'));
  const frei=art==='dienst'?i.slots-SIGNUPS.filter(z=>z.shift_id===ref).length:i.max?i.max-dzRows(art,ref).length:null;
  return `<div class="scrim" data-act="closemodal"><div class="modal dzm" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">Personen einteilen</h2><p class="hint" style="margin:0 0 8px">${esc(i.t)}${i.w?' · '+esc(i.w):''}${frei!==null?` · ${frei>0?'noch '+frei+' frei':'voll'}`:''}</p>
  ${P.length>6?`<input type="search" class="npsrch" placeholder="Name suchen …" aria-label="Name suchen" oninput="const q=this.value.toLowerCase();this.nextElementSibling.querySelectorAll('label').forEach(l=>l.style.display=l.textContent.toLowerCase().includes(q)?'':'none')">`:''}
  <div class="checks dzl">${P.length?P.map(u=>{const s=schon.has(u.id);return `<label class="${s?'dzschon':''}"><input type="checkbox" class="dzc" value="${u.id}" ${s?'disabled':''} onchange="const n=this.closest('.dzm').querySelectorAll('.dzc:checked').length,b=this.closest('.dzm').querySelector('[data-act=dzsave]');b.disabled=!n;b.lastChild.textContent='Einteilen'+(n?' ('+n+')':'')">${av(u.id)}<span class="grow">${esc(u.name)}</span>${s?'<span class="hint">schon dabei</span>':''}</label>`}).join(''):'<p class="empty">In den Gruppen dieses Eintrags ist sonst niemand.</p>'}</div>
  <p class="hint" style="margin:8px 0 10px">Die Personen bekommen eine Mitteilung und bestätigen in Neues. Bis dahin halten sie den Platz frei.</p>
  <div class="crow" style="gap:8px"><button class="btn pri" data-act="dzsave" disabled>${ic('check',16)}<span>Einteilen</span></button><button class="btn" data-act="closemodal">Abbrechen</button></div></div></div>`}
/* Fenster: Kann nicht */
function dzNeinModal(){const {art,ref}=S.modal.dzn,i=dzInfo(art,ref),z=dzRows(art,ref).find(x=>x.user_id===S.user);if(!i||!z)return '';
  return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">Kann nicht</h2><p class="hint" style="margin:0 0 8px">${esc(i.t)}${i.w?' · '+esc(i.w):''}</p>
  <div class="field"><label for="dz-grund">Grund (freiwillig)</label><textarea id="dz-grund" data-in="gen" rows="2" maxlength="200" placeholder="z. B. Bin an dem Tag verreist">${esc(S.draft['dz-grund']||'')}</textarea><span class="hint">Sieht nur ${esc(dzVor(z.eingeteilt_von))}.</span></div>
  <div class="crow" style="gap:8px;margin-top:10px"><button class="btn pri" data-act="dzneinok">Absagen</button><button class="btn" data-act="closemodal">Zurück</button></div></div></div>`}
{const M0=modal;modal=function(){if(S.modal&&S.modal.dz&&DZ_ON())return dzPickModal();if(S.modal&&S.modal.dzn&&DZ_ON())return dzNeinModal();return M0.apply(this,arguments)}}
/* Aktionen */
async function dzAct(a,e,id,v){
  switch(a.dataset.act){
    case 'dzpick':S.modal={dz:{art:v,ref:id}};return true;
    case 'dzsave':{const m=S.modal&&S.modal.dz;if(!m)return true;m.sel=[...document.querySelectorAll('.dzl .dzc:checked')].map(x=>x.value);if(!m.sel.length){toast('Bitte mindestens eine Person wählen.');return true}
      try{const r=await sb.rpc('zuordnen',{p_art:m.art,p_ref:m.ref,p_users:m.sel});if(r.error)throw r.error;S.modal=null;await sync();toast(m.sel.length===1?dzVor(m.sel[0])+' ist eingeteilt und bekommt eine Mitteilung.':m.sel.length+' Personen eingeteilt. Sie bekommen eine Mitteilung.')}
      catch(err){toast(String(err.message||err))}return true}
    case 'dzrm':{const u=a.dataset.u;if(!confirm(dzName(u)+' wieder austragen?'))return true;
      try{const r=await sb.rpc('zuordnung_entfernen',{p_art:v,p_ref:id,p_user:u});if(r.error)throw r.error;await sync();toast('Ausgetragen')}catch(err){toast(String(err.message||err))}return true}
    case 'dzja':try{const r=await sb.rpc('zuordnung_antwort',{p_art:v,p_ref:id,p_ja:true});if(r.error)throw r.error;await sync();toast('Bestätigt. Danke!')}catch(err){toast(String(err.message||err))}return true;
    case 'dznein':delete S.draft['dz-grund'];S.modal={dzn:{art:v,ref:id}};return true;
    case 'dzneinok':{const m=S.modal&&S.modal.dzn;if(!m)return true;const el=document.getElementById('dz-grund'),g=(el?el.value:S.draft['dz-grund']||'').trim();
      try{const r=await sb.rpc('zuordnung_antwort',{p_art:m.art,p_ref:m.ref,p_ja:false,p_grund:g||null});if(r.error)throw r.error;S.modal=null;delete S.draft['dz-grund'];await sync();toast('Abgesagt. Die Projektleitung bekommt Bescheid.')}catch(err){toast(String(err.message||err))}return true}
    case 'dzseen':{const x=DZA.find(z=>z.id===id);if(x)x.gesehen=true;try{await DB.run(sb.from('zuordnung_absagen').update({gesehen:true}).eq('id',id))}catch(err){toast(String(err.message||err))}return true}
  }
  return false}
/* Teilnehmerliste beim Dienst: Eingetragene und Wartende getrennt */
if(DZ_ON()&&typeof resData==='function'){const R0=resData;resData=function(k,id){const r=R0(k,id);if(!r||k!=='s')return r;
  const L=SIGNUPS.filter(z=>z.shift_id===id),w=L.filter(dzOffen).map(z=>z.user_id);if(!w.length)return r;
  r.g=[['Eingetragen',[...new Set(L.filter(z=>!dzOffen(z)).map(z=>z.user_id))]],['Wartet auf Bestätigung',[...new Set(w)]],...r.g.slice(1)];return r}}
/* Haken für die Besetzung (06o besCard): je Platz Wartende, eigene Bestätigung, „+ Person“ (nicht bei geschlossener Besetzung) */
const dzBes=(art,ref,q)=>dzMine(art,ref)+dzWait(art,ref)+(q&&!q.closed?`<div class="dzrow">${dzBtn(art,ref)}</div>`:'');

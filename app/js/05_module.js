/* ---------- Zusatzfunktionen je Eintrag ---------- */
const dv=k=>esc(S.draft[k]!==undefined?S.draft[k]:'');
const canStatus=x=>!!x&&!isGuest()&&!(rootOf(x.id)||{}).arch&&(x.owners.includes(S.user)||isLead(rootOf(x.id)));
const dotBtn=x=>{const ok=canStatus(x)&&S.view!=='cal',inner=x.status==='erledigt'?ic('check',14):'';
  return ok?`<button class="dot ${x.status}" data-act="cycle" data-id="${x.id}" title="Status: ${SL[x.status]}. Klicken zum Wechseln" aria-label="Status ${SL[x.status]}, wechseln">${inner}</button>`
   :`<span class="dot ${x.status}" role="img" title="Status: ${SL[x.status]}" aria-label="Status ${SL[x.status]}">${inner}</span>`};
const SRT={shift:(a,b)=>(a.sort||0)-(b.sort||0)||String(a.created_at).localeCompare(String(b.created_at)),poll:(a,b)=>(a.sort||0)-(b.sort||0)||String(b.created_at).localeCompare(String(a.created_at)),ckl:(a,b)=>(a.sort||0)-(b.sort||0)||String(a.created_at).localeCompare(String(b.created_at)),cki:(a,b)=>(a.sort||0)-(b.sort||0)||String(a.created_at).localeCompare(String(b.created_at))};
const ckSib=c=>CHECKS.filter(z=>z.list_id===c.list_id).sort(SRT.cki);
const mvB=(k,id,i,n,t)=>n>1?`<span class="mvs"><button class="mv" data-act="lmv" data-k="${k}" data-id="${id}" data-v="-1" ${i<=0?'disabled':''} aria-label="${esc(t)} nach oben">${ic('up',14)}</button><button class="mv" data-act="lmv" data-k="${k}" data-id="${id}" data-v="1" ${i>=n-1?'disabled':''} aria-label="${esc(t)} nach unten">${ic('down',14)}</button></span>`:'';
const canEdit=x=>x&&!isGuest()&&(MOD_ON('feste_rechte')&&x.id&&node(x.id)?canMng(x.id):(x.created_by===S.user||isLead(rootOf(x.id))));
/*M157 Feste Rechte: Admin überall; Vorstand/Projektleiter, wo sie (darüber) Leitung oder verantwortlich sind; Ersteller eines Eintrags darüber*/const canMng=id=>{if(isAdm())return true;if(isGuest())return false;const ld=isVor()||role()==='projektleiter',nd=i=>node(i)||(TRASH||[]).find(t=>t.id===i);let x=nd(id),n=0;while(x&&n++<50){if(x.created_by===S.user||(ld&&(x.owners.includes(S.user)||x.leads.includes(S.user))))return true;x=x.parent?nd(x.parent):null}return false};
/*M149 Löschen: alle außer Mitglied/Gast, dazu Ersteller*/const delOk=(cb,pid)=>!isGuest()&&(MOD_ON('feste_rechte')?(canMng(pid)||cb===S.user):MOD_ON('weniger')?(canRoot()||cb===S.user||isLead(rootOf(pid))):(cb===S.user||isAdm()));
const names=l=>l.map(u=>uid(u)).filter(Boolean).map(u=>`<span class="chip">${av(u.id)}${esc(u.name)}</span>`).join('');
const XOP={};
let DBG=null,DBGL=false;
function fmtB(b){return b>=1073741824?(b/1073741824).toFixed(2)+' GB':b>=1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB'}
function dbSec(){
  const k='db:adm',op=S.xm.has(k)&&S.xm.get(k);
  if(op&&!DBG&&!DBGL){DBGL=true;sb.rpc('db_groesse').then(r=>{DBG=r.error?{err:r.error.message}:r.data;DBGL=false;render()},()=>{DBG={err:'nicht erreichbar'};DBGL=false;render()})}
  const LIM=524288000,g=DBG&&DBG.gesamt,pc=g?Math.min(100,g/LIM*100):0;
  const body=!DBG?'<p class="empty">Lade …</p>':DBG.err?`<p class="empty">${esc(DBG.err)}</p>`:`<div class="dbbar"><i style="width:${pc.toFixed(1)}%"></i></div><p class="hint" style="margin:4px 0 8px"><b>${fmtB(g)}</b> von 500 MB (Free-Plan) · ${pc.toFixed(1)} %</p><div class="list">${DBG.tabellen.map(t=>`<div class="trow2"><span class="grow t">${esc(t.name)}</span><span class="pill plain">${fmtB(t.bytes)}</span></div>`).join('')}</div><button class="btn sm" data-act="dbreload">Neu laden</button>`;
  return xsec('adm','db','Datenbank-Speicher',DBG&&DBG.gesamt?fmtB(DBG.gesamt):'',false,body)
}
function msorted(){const l=[...USERS],t=u=>u.last_active?new Date(u.last_active).getTime():0;if(S.msort==='desc')l.sort((a,b)=>t(b)-t(a));else if(S.msort==='asc')l.sort((a,b)=>t(a)-t(b));return l}
function xsec(id,key,title,badge,open,body){
  const k=key+':'+id,op=S.xm.has(k)?S.xm.get(k):open;XOP[k]=op;
  return `<section class="card xs"><button class="grp-h"${modHead(MODKEY[key]||(key==='kids'?'kids':''))} data-act="xtog" data-id="${k}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span>${MOD_ON('symbole')&&SECIC[key]?`<span class="secic"${secSty(key)}>${ic(SECIC[key],18)}</span>`:''}<span class="gt">${title}</span>${badge?`<span class="pill${key==='shift'||key==='kids'?' plain':''}">${badge}</span>`:''}</button>${op?`<div class="xb">${body}</div>`:''}</section>`;
}
const RQSER=/^(.*) · (?:Mo|Di|Mi|Do|Fr|Sa|So)\., \d\d\.\d\d\.(?:\d{4})?$/;
/* M150 Anwesenheit mit eigenem Datum und Beginn */
const RQT=()=>MOD_ON('anwesenheit_termin');
function rqSer(q){const m=q.title.match(RQSER);if(m)return m[1];return RQT()&&q.datum?q.title:null}
function rqD(q){return q?(RQT()&&q.datum)||rqDate(q.title)||'':''}
function rqDay(d){if(!d)return '';const z=new Date(d+'T12:00');return ['So','Mo','Di','Mi','Do','Fr','Sa'][z.getDay()]+'., '+String(z.getDate()).padStart(2,'0')+'.'+String(z.getMonth()+1).padStart(2,'0')+'.'+(z.getFullYear()!==new Date().getFullYear()?z.getFullYear():'')}
function rqWhen(q){if(!RQT()||!q)return '';return [q.datum?rqDay(q.datum):'',q.zeit?q.zeit+' Uhr':''].filter(Boolean).join(' · ')}
function rsvpBody(id,x){
  const qs=RQS.filter(q=>q.project_id===id).sort((a,b)=>a.sort-b.sort||String(a.created_at).localeCompare(String(b.created_at))),can=!isGuest()&&!NOEXT;
  const rt=rootOf(id),gids=new Set(PGRP.filter(q=>rt&&q.project_id===rt.id).map(q=>q.group_id)),gu=new Set(GMEM.filter(m=>gids.has(m.group_id)).map(m=>m.user_id));
  const one=(q,g)=>{const l=RSVPS.filter(r=>r.query_id===q.id),mine=l.find(r=>r.user_id===S.user),by=a=>l.filter(r=>r.answer===a).map(r=>r.user_id);
    const no=USERS.filter(u=>gu.has(u.id)&&!l.some(r=>r.user_id===u.id)),mayDel=can&&delOk(q.created_by,id),mayClose=MOD_ON('weniger')&&can&&(mayDel||canStatus(node(id)));
    const qi=qs.indexOf(q);let h=`<div class="poll"><div class="crow">${mayDel&&qs.length>1?`<span class="mvs"><button class="mv" data-act="rqmv" data-id="${q.id}" data-v="-1" ${qi<=0?'disabled':''} aria-label="${esc(q.title)} nach oben">${ic('up',14)}</button><button class="mv" data-act="rqmv" data-id="${q.id}" data-v="1" ${qi>=qs.length-1?'disabled':''} aria-label="${esc(q.title)} nach unten">${ic('down',14)}</button></span>`:''}<b>${esc(g?(RQSER.test(q.title)?q.title.slice(g.length+3):rqWhen(q)||q.title):q.title)}</b><span class="grow"></span>${mayDel?`<button class="btn sm ghost" data-act="xtog" data-id="rl:${q.id}" aria-label="${esc(q.title)} bearbeiten" title="Bearbeiten" aria-expanded="${S.gx.has('tog:rl:'+q.id)}">${ic('pencil',16)}</button>${MOD_ON('rsvp_minmax')?'':`<button class="btn sm ghost" data-act="rqdel" data-id="${q.id}" aria-label="Abfrage ${esc(q.title)} löschen">${ic('trash',16)}</button>`}`:''}</div>`;
    if(RQT()&&rqWhen(q)&&!(g&&!RQSER.test(q.title)))h+=`<p class="rqwhen mneu">${ic('cal',16)}<span>${esc(rqWhen(q))}</span></p>`;
    if(MOD_ON('notizje')&&q.note)h+=`<p class="qnote">${ic('note',16)}<span>${esc(q.note)}</span></p>`;
    if(mayDel&&S.gx.has('tog:rl:'+q.id)){const dd=(k,v)=>esc(S.draft[k]!==undefined?S.draft[k]:(v||''));if(MOD_ON('rsvp_minmax'))h+=`<div class="stack" style="margin-top:8px">${RQT()?`<div class="field mneu"><label>Termin der Abfrage (optional)</label><div class="pkrow">${pkBtn('rl-dt-'+q.id,'date',ic('cal',24),'Datum',dd('rl-dt-'+q.id,q.datum))}${pkBtn('rl-z-'+q.id,'time',ic('clock',24)+PKARR('r'),'Beginn',dd('rl-z-'+q.id,q.zeit))}</div></div>`:''}<div class="meta"><div class="field"><label for="rl-m-${q.id}">Zusagen mindestens</label><input type="number" min="1" inputmode="numeric" id="rl-m-${q.id}" data-in="gen" value="${dd('rl-m-'+q.id,q.min_ja)}" placeholder="–"></div><div class="field"><label for="rl-j-${q.id}">Zusagen höchstens</label><input type="number" min="1" inputmode="numeric" id="rl-j-${q.id}" data-in="gen" value="${dd('rl-j-'+q.id,q.max_ja)}" placeholder="–"></div></div><p class="hint" style="margin:0">Leer lassen = keine Grenze. Unter der Mindestzahl zeigt die Abfrage, wie viele noch fehlen. Über der Höchstzahl kann man sich trotzdem eintragen.</p>${MOD_ON('notizje')?`<div class="field"><label for="rl-h-${q.id}">Hinweis (optional)</label><textarea id="rl-h-${q.id}" data-in="gen" rows="2" maxlength="300" placeholder="z. B. Treffpunkt Hintereingang">${dd('rl-h-'+q.id,q.note)}</textarea></div>`:''}<div class="addrow"><button class="btn sm pri" data-act="rqlimit" data-id="${q.id}">Speichern</button><span class="grow"></span><button class="btn sm ghost edel noenh" data-act="rqdel" data-id="${q.id}">${ic('trash',16)}Abfrage löschen</button></div></div>`;else h+=`<div class="stack" style="margin-top:8px">${RQT()?`<div class="field mneu"><label>Termin der Abfrage (optional)</label><div class="pkrow">${pkBtn('rl-dt-'+q.id,'date',ic('cal',24),'Datum',dd('rl-dt-'+q.id,q.datum))}${pkBtn('rl-z-'+q.id,'time',ic('clock',24)+PKARR('r'),'Beginn',dd('rl-z-'+q.id,q.zeit))}</div></div>`:''}<div class="meta"><div class="field"><label for="rl-j-${q.id}">Zusagen höchstens (optional)</label><input type="number" min="1" inputmode="numeric" id="rl-j-${q.id}" data-in="gen" value="${dd('rl-j-'+q.id,q.max_ja)}"></div><div class="field"><label for="rl-n-${q.id}">Absagen höchstens (optional)</label><input type="number" min="1" inputmode="numeric" id="rl-n-${q.id}" data-in="gen" value="${dd('rl-n-'+q.id,q.max_nein)}"></div></div><p class="hint" style="margin:0">Leer lassen = keine Begrenzung. Nach Erreichen kann man sich trotzdem eintragen.</p>${MOD_ON('notizje')?`<div class="field"><label for="rl-h-${q.id}">Hinweis (optional)</label><textarea id="rl-h-${q.id}" data-in="gen" rows="2" maxlength="300" placeholder="z. B. Treffpunkt Hintereingang">${dd('rl-h-'+q.id,q.note)}</textarea></div>`:''}<div class="addrow"><button class="btn sm pri" data-act="rqlimit" data-id="${q.id}">Speichern</button></div></div>`}
    const items=[['ja','Ja',by('ja')],['vielleicht','Vielleicht',by('vielleicht')],['nein','Nein',by('nein')]];
    {const mn=MOD_ON('rsvp_minmax')&&q.min_ja,nj=by('ja').length;if(mn&&nj<mn)h+=`<p class="rqmin">Noch ${mn-nj} ${mn-nj===1?'Zusage':'Zusagen'} nötig (mindestens ${mn})</p>`}
    h+=`<div class="rrow3" role="group" aria-label="Meine Antwort: ${esc(q.title)}">${items.map(([k,t,ids])=>{const mx=k==='ja'?q.max_ja:k==='nein'&&!MOD_ON('rsvp_minmax')?q.max_nein:null,op=S.gx.has('tog:rs:'+q.id+':'+k);
      return `<div class="rcol k-${k}"><div class="seg"><button data-act="rsvp" data-id="${q.id}" data-v="${k}" aria-pressed="${!!mine&&mine.answer===k}" ${q.closed?'disabled':''} style="display:inline-flex;align-items:center;gap:6px">${MOD_ON('rsvpbadge')?'':face(k,20)}${t}</button></div><button class="rcnt${ids.length?'':' z'}${MOD_ON('rsvpbadge')?' rb':''}" data-act="xtog" data-id="rs:${q.id}:${k}" aria-expanded="${op}" aria-label="${t}: ${ids.length}${mx?' von '+mx:''}. Zeigt, wer es ist." ${mx&&ids.length>mx?'style="background:var(--rot)"':''}>${ids.length}${mx?`<small>/${mx}</small>`:''}</button></div>`}).join('')}</div>`;
    const pan=it=>{const [k,t,ids]=it;if(!S.gx.has('tog:rs:'+q.id+':'+k))return '';
      return `<div class="rcp"><b>${t}</b><div class="chips" style="margin-top:6px">${names(ids)||`<span class="hint">niemand</span>`}</div></div>`};
    h+=`${items.map(pan).join('')}${q.closed?'<p class="hint" style="margin:6px 0 0">Geschlossen, keine Antworten mehr möglich.</p>':''}${mayClose?`<div class="addrow"><button class="btn sm" data-act="rqclose" data-id="${q.id}">${q.closed?'Wieder öffnen':'Schließen'}</button></div>`:''}</div>`;
    return h};
  const grp=()=>{if(!MOD_ON('rsvp_serie'))return qs.map(q=>one(q)).join('');const by=new Map();qs.forEach(q=>{const sk=rqSer(q),k=sk!==null?sk:'\u0000'+q.id;if(!by.has(k))by.set(k,[]);by.get(k).push(q)});
    return [...by.entries()].map(([t,L])=>{if(L.length<2||t[0]==='\u0000')return L.map(q=>one(q)).join('');const k='rqg:'+id+':'+t,op=!S.gx.has('tog:'+k),ja=L.reduce((a,q)=>a+RSVPS.filter(r=>r.query_id===q.id&&r.answer==='ja').length,0);
      return `<div class="shgrp"><button class="grp-h shgh" data-act="xtog" data-id="${k}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">${esc(t)}<small>${L.length} Termine</small></span><span class="pill plain" title="Zusagen gesamt">${ja} ja</span></button>${op?`<div class="shgb">${L.map(q=>one(q,t)).join('')}${can&&L.some(q=>q.created_by===S.user||isAdm()||isLead(rootOf(id)))?`<div class="addrow serdel"><button class="btn sm ghost edel noenh" data-act="serdel" data-v="rq" data-id="${id}" data-t="${esc(t)}">${ic('trash',16)}Ganze Serie löschen</button></div>`:''}</div>`:''}</div>`}).join('')};
  return (qs.length?grp():'<p class="hint">Noch keine Abfrage.</p>')+
  (can?`<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="nq:${id}" aria-expanded="${S.gx.has('tog:nq:'+id)}">${ic('plus',16)}Neue Abfrage</button>${S.gx.has('tog:nq:'+id)?`<div class="stack" style="margin-top:8px"><input type="text" id="rq-t-${id}" data-in="gen" value="${dv('rq-t-'+id)}" maxlength="120" placeholder="Überschrift, z. B. Anreise oder Essen" aria-label="Überschrift">${RQT()?`<div class="pkrow mneu">${S.draft['rq-r-'+id]?'':pkBtn('rq-dt-'+id,'date',ic('cal',24),'Datum',dv('rq-dt-'+id))}${pkBtn('rq-z-'+id,'time',ic('clock',24)+PKARR('r'),'Beginn',dv('rq-z-'+id))}</div>`:''}${MOD_ON('rsvp_minmax')?`<div class="meta"><div class="field"><label for="rq-m-${id}">Zusagen mindestens (optional)</label><input type="number" min="1" inputmode="numeric" id="rq-m-${id}" data-in="gen" value="${dv('rq-m-'+id)}"></div><div class="field"><label for="rq-j-${id}">Zusagen höchstens (optional)</label><input type="number" min="1" inputmode="numeric" id="rq-j-${id}" data-in="gen" value="${dv('rq-j-'+id)}"></div></div>`:`<div class="meta"><div class="field"><label for="rq-j-${id}">Zusagen höchstens (optional)</label><input type="number" min="1" inputmode="numeric" id="rq-j-${id}" data-in="gen" value="${dv('rq-j-'+id)}"></div><div class="field"><label for="rq-n-${id}">Absagen höchstens (optional)</label><input type="number" min="1" inputmode="numeric" id="rq-n-${id}" data-in="gen" value="${dv('rq-n-'+id)}"></div></div>`}${MOD_ON('rsvp_serie')?`<div class="shrep"><label class="chk"><input type="checkbox" id="rq-r-${id}" data-in="gen" data-act="shrep" ${S.draft['rq-r-'+id]?'checked':''}> Wiederholen</label>${S.draft['rq-r-'+id]?`<div class="addrow"><label for="rq-d-${id}" class="hint">ab</label><input type="date" id="rq-d-${id}" data-in="gen" value="${dv('rq-d-'+id)}" aria-label="Erster Termin" style="width:auto"><label for="rq-u-${id}" class="hint">bis</label><input type="date" id="rq-u-${id}" data-in="gen" value="${dv('rq-u-'+id)}" aria-label="Wiederholen bis" style="width:auto"></div><div class="shwd" role="group" aria-label="Wochentage">${['Mo','Di','Mi','Do','Fr','Sa','So'].map((w,i)=>`<label class="chk"><input type="checkbox" id="rq-w${(i+1)%7}-${id}" data-in="gen" ${S.draft['rq-w'+((i+1)%7)+'-'+id]?'checked':''}>${w}</label>`).join('')}</div><span class="hint">Für jeden Termin entsteht eine eigene Abfrage${RQT()?" mit eigenem Datum":" mit dem Datum im Titel"}. Ohne Häkchen bei einem Wochentag gilt der Wochentag von „ab“.</span>`:''}</div>`:''}${MOD_ON('notizje')?`<textarea id="rq-h-${id}" data-in="gen" rows="2" maxlength="300" placeholder="Hinweis (optional), z. B. Treffpunkt" aria-label="Hinweis">${dv('rq-h-'+id)}</textarea>`:''}<div class="addrow"><button class="btn sm pri" data-act="rqadd" data-id="${id}">Abfrage anlegen</button></div></div>`:''}</div>`:'');
}
/* M122 Datum/Zeit als Symboltasten mit Wähler */
const PKAR={r:'<path d="M14 8l4 4-4 4M18 12H9"/>',l:'<path d="M10 8l-4 4 4 4M6 12h9"/>'};
const PKARR=d=>`<svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${PKAR[d]}</svg>`;
const pkFmt=(t,v)=>!v?'':t==='date'?fmt(v):v;
function pkBtn(fid,t,icon,lab,v){
  return `<label class="pkb${v?' has':''}${t==='date'&&/\d{4}$/.test(pkFmt(t,v))?' yr':''}" title="${lab}" aria-label="${lab}">${icon}<span class="pkv">${esc(pkFmt(t,v))}</span><input type="${t}" id="${fid}" data-in="gen" value="${esc(v||'')}" aria-label="${lab}" onclick="try{this.showPicker()}catch(e){}" oninput="const b=this.closest('.pkb');b.querySelector('.pkv').textContent=this.value?(this.type==='date'?fmt(this.value):this.value):'';b.classList.toggle('has',!!this.value);b.classList.toggle('yr',this.type==='date'&&/[0-9]{4}$/.test(b.querySelector('.pkv').textContent))"></label>`;
}
function pkRow(id){
  const ser=MOD_ON('schicht_serie')&&S.draft['sh-r-'+id],arr=d=>`<svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${PKAR[d]}</svg>`;
  return `<div class="pkrow" style="margin-top:10px">${ser?'':pkBtn('sh-d-'+id,'date',ic('cal',24),'Datum',dv('sh-d-'+id))}${pkBtn('sh-z1-'+id,'time',ic('clock',24)+arr('r'),'Beginn',dv('sh-z1-'+id))}${pkBtn('sh-z2-'+id,'time',arr('l')+ic('clock',24),'Ende',dv('sh-z2-'+id))}</div>`;
}
function shiftBody(id){
  const l=SHIFTS.filter(s=>s.project_id===id).sort(SRT.shift);
  let row=(s,g)=>{const mvs=!g&&(s.created_by===S.user||isAdm())&&!isGuest()&&!NOEXT?mvB('shift',s.id,l.indexOf(s),l.length,s.title):'';const su=SIGNUPS.filter(z=>z.shift_id===s.id).map(z=>z.user_id),n=su.length,full=n>=s.slots,in_=su.includes(S.user),no=NOS.filter(z=>z.shift_id===s.id).map(z=>z.user_id),noMe=no.includes(S.user),opn=S.gx.has('tog:sn:'+s.id);
    return `<div class="shift"><div class="crow">${mvs}<div class="grow">${PJ&&s.datum?(g?(s.zeit?`<b>${esc(String(s.zeit).replace(/ Uhr$/,''))}</b>`:''):`<b>${esc(s.title)}</b>${s.zeit?' · '+esc(String(s.zeit).replace(/ Uhr$/,'')):''}`):g?`<b>${esc(sWhen(s)||'ohne Datum')}</b>`:`<b>${esc(s.title)}</b>${sWhen(s)?' · '+esc(sWhen(s)):''}`} <span class="pill plain" title="${n} von ${s.slots} Plätzen belegt">${n}/${s.slots}${full?' · voll':''}</span></div>
      <div class="addrow">${in_?`<button class="btn sm" data-act="shiftleave" data-id="${s.id}">Austragen</button>`:`<button class="btn sm pri" data-act="shiftjoin" data-id="${s.id}" ${full?'disabled':''}>Eintragen</button>`}${in_?'':`<button class="btn sm" data-act="shiftno" data-id="${s.id}" aria-pressed="${noMe}" style="${noMe?'background:var(--rot-hell);border-color:var(--rot);color:#8a1015':''}">${noMe?'Nein ✓':'Nein'}</button>`}${MOD_ON('notizje')&&canEdit({created_by:s.created_by})?`<button class="btn sm ghost" data-act="xtog" data-id="shn:${s.id}" title="Hinweis" aria-label="Hinweis zu ${esc(s.title)}" aria-expanded="${S.gx.has('tog:shn:'+s.id)}">${ic('note',14)}</button>`:''}${(MOD_ON('weniger')?delOk(s.created_by,id):canEdit({created_by:s.created_by}))?`<button class="btn sm ghost" data-act="shiftdel" data-id="${s.id}" aria-label="Dienst ${esc(s.title)} löschen">${ic('x',14)}</button>`:''}</div></div>
      ${MOD_ON('notizje')?(S.gx.has('tog:shn:'+s.id)?`<div class="stack" style="margin:6px 0"><textarea id="shn-${s.id}" data-in="gen" rows="2" maxlength="300" placeholder="Hinweis, z. B. schwarze Kleidung" aria-label="Hinweis">${esc(S.draft['shn-'+s.id]!==undefined?S.draft['shn-'+s.id]:(s.note||''))}</textarea><div class="addrow"><button class="btn sm pri" data-act="shnote" data-id="${s.id}">Speichern</button></div></div>`:s.note?`<p class="qnote">${ic('note',16)}<span>${esc(s.note)}</span></p>`:''):''}<div class="bar"><i style="width:${Math.min(100,Math.round(n/s.slots*100))}%"></i></div><div class="chips" style="margin-top:6px">${names(su)}</div>${no.length&&!MOD_ON('fenster_ruhig')?`<div style="margin-top:6px"><button class="btn sm ghost" data-act="xtog" data-id="sn:${s.id}" aria-expanded="${opn}"><span class="car ${opn?'open':''}">${ic('caret',14)}</span>Nein <b>${no.length}</b></button>${opn?`<div class="chips" style="margin-top:4px">${names(no)}</div>`:''}</div>`:''}</div>`};
  const row0=row,PJ=MOD_ON('projektstil')&&typeof zwDate==='function';row=(s,g)=>PJ&&s.datum?`<div class="pjsh${s.datum===TODAY?' heute':''}${s.datum<TODAY?' vorbei':''}">${zwDate(s.datum)}${row0(s,g)}</div>`:row0(s,g);
  const grp=()=>{if(!MOD_ON('schicht_serie'))return l.map(row).join('');const by=new Map();l.forEach(s=>{const k=s.title.trim();if(!by.has(k))by.set(k,[]);by.get(k).push(s)});
    return [...by.entries()].map(([t,L])=>{if(L.length<2)return row(L[0]);L.sort((a,b)=>String(a.datum||'9').localeCompare(String(b.datum||'9'))||(a.sort||0)-(b.sort||0));const k='shg:'+id+':'+t,op=!S.gx.has('tog:'+k),fr=L.reduce((a,s)=>a+SIGNUPS.filter(z=>z.shift_id===s.id).length,0),tot=L.reduce((a,s)=>a+s.slots,0);
      return `<div class="shgrp"><button class="grp-h shgh" data-act="xtog" data-id="${k}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">${esc(t)}<small>${L.length} Termine</small></span><span class="pill plain" title="${fr} von ${tot} Plätzen belegt">${fr}/${tot}</span></button>${op?`<div class="shgb">${(()=>{if(!MOD_ON('serie_aktuell')||isGuest()||NOEXT)return '';const o=L.filter(s=>(!s.datum||s.datum>=TODAY)&&SIGNUPS.filter(z=>z.shift_id===s.id).length<s.slots&&!SIGNUPS.some(z=>z.shift_id===s.id&&z.user_id===S.user));return o.length>1?`<div class="addrow shall"><button class="btn sm pri" data-act="shiftall" data-id="${o.map(s=>s.id).join(',')}" data-v="ja">Für alle ${o.length} freien Termine eintragen</button></div>`:''})()}${L.map(s=>row(s,true)).join('')}${!NOEXT&&L.some(s=>(MOD_ON('weniger')?delOk(s.created_by,id):canEdit({created_by:s.created_by}))||isLead(rootOf(id)))?`<div class="addrow serdel"><button class="btn sm ghost edel noenh" data-act="serdel" data-v="shift" data-id="${id}" data-t="${esc(t)}">${ic('trash',16)}Ganze Serie löschen</button></div>`:''}</div>`:''}</div>`}).join('')};
  return (l.length?grp():'<p class="hint">Noch keine Dienste. Lege unten den ersten an.</p>')+
  `<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="ns:${id}" aria-expanded="${S.gx.has('tog:ns:'+id)}">${ic('plus',16)}Neuer Dienst</button>${S.gx.has('tog:ns:'+id)?`${MOD_ON('pickertasten')?pkRow(id):''}<div class="addrow" style="margin-top:10px"><input type="text" id="sh-t-${id}" data-in="gen" value="${dv('sh-t-'+id)}" placeholder="Dienst, z. B. Garderobe" aria-label="Dienst" style="flex:2;min-width:120px">${MOD_ON('pickertasten')?'':`${MOD_ON('schicht_serie')&&S.draft['sh-r-'+id]?'':`<input type="date" id="sh-d-${id}" data-in="gen" value="${dv('sh-d-'+id)}" aria-label="Datum">`}<span class="tpair"><input type="time" id="sh-z1-${id}" data-in="gen" value="${dv('sh-z1-'+id)}" aria-label="Beginn"><span>–</span><input type="time" id="sh-z2-${id}" data-in="gen" value="${dv('sh-z2-'+id)}" aria-label="Ende"></span>`}<span style="display:inline-flex;align-items:center;gap:6px"><label for="sh-n-${id}" class="hint">Anzahl</label><input type="number" id="sh-n-${id}" data-in="gen" min="1" max="100" value="${dv('sh-n-'+id)||2}" aria-label="Anzahl Plätze" style="width:70px;flex:none"></span><button class="btn sm pri" data-act="shiftadd" data-id="${id}">${ic('plus',16)}${MOD_ON('schicht_teilen')&&S.draft['sh-a-'+id]?'Aufteilen':'Dienst'}</button></div>${MOD_ON('notizje')?`<textarea id="sh-h-${id}" data-in="gen" rows="2" maxlength="300" placeholder="Hinweis (optional), z. B. schwarze Kleidung" aria-label="Hinweis" style="margin-top:8px">${dv('sh-h-'+id)}</textarea>`:''}${MOD_ON('schicht_teilen')?shTeilUI(id):''}${MOD_ON('schicht_serie')?`<div class="shrep"><label class="chk"><input type="checkbox" id="sh-r-${id}" data-in="gen" data-act="shrep" ${S.draft['sh-r-'+id]?'checked':''}> Wiederholen</label>${S.draft['sh-r-'+id]?`<div class="addrow"><label for="sh-d-${id}" class="hint">ab</label><input type="date" id="sh-d-${id}" data-in="gen" value="${dv('sh-d-'+id)}" aria-label="Erster Termin" style="width:auto"><label for="sh-u-${id}" class="hint">bis</label><input type="date" id="sh-u-${id}" data-in="gen" value="${dv('sh-u-'+id)}" aria-label="Wiederholen bis" style="width:auto"></div><div class="shwd" role="group" aria-label="Wochentage">${['Mo','Di','Mi','Do','Fr','Sa','So'].map((w,i)=>`<label class="chk"><input type="checkbox" id="sh-w${(i+1)%7}-${id}" data-in="gen" ${S.draft['sh-w'+((i+1)%7)+'-'+id]?'checked':''}>${w}</label>`).join('')}</div><span class="hint">Ohne Häkchen bei einem Wochentag gilt der Wochentag von „ab“. Gleichnamige Dienste stehen später unter einer Überschrift.</span>`:''}</div>`:''}`:''}</div>`;
}
function checkBody(id){
  const ls=CKL.filter(l=>l.project_id===id).sort(SRT.ckl),can=!isGuest()&&!NOEXT;
  const item=c=>`<div class="ckrow">${can?mvB('cki',c.id,ckSib(c).indexOf(c),ckSib(c).length,c.text):''}<label class="chk"><input type="checkbox" data-chg="cktog" data-id="${c.id}" ${c.done?'checked':''} ${c.done&&c.done_by&&c.done_by!==S.user?'disabled title="Nur wer den Haken gesetzt hat, kann ihn entfernen"':''}><span class="grow" style="min-width:0"><span style="${c.done?'text-decoration:line-through;color:var(--text2)':''}">${esc(c.text)}</span>${c.done?`<span class="hint" style="display:block;font-size:12.5px"><b>${c.done_by?(c.done_by===S.user?'Abgehakt von dir':'Abgehakt von '+(uid(c.done_by)?esc(uid(c.done_by).name):'unbekannt')):'Abgehakt, Person unbekannt'}</b>${c.done_at?' · '+fmtTs(new Date(c.done_at)):''}</span>`:''}</span></label>${can&&(!MOD_ON('weniger')||delOk((CKL.find(l=>l.id===c.list_id)||{}).created_by,id))?`<button class="btn sm ghost" data-act="ckdel" data-id="${c.id}" aria-label="${esc(c.text)} entfernen">${ic('x',14)}</button>`:''}</div>`;
  const one=l=>{const it=CHECKS.filter(c=>c.list_id===l.id).sort(SRT.cki),dn=it.filter(c=>c.done).length,mayDel=can&&delOk(l.created_by,id);
    return `<div class="poll"><div class="crow">${mayDel?mvB('ckl',l.id,ls.indexOf(l),ls.length,l.title):''}<b>${esc(l.title)}</b><span class="hint grow">${dn}/${it.length}</span>${mayDel?`<button class="btn sm ghost" data-act="cldel" data-id="${l.id}" aria-label="Liste ${esc(l.title)} löschen">${ic('trash',16)}</button>`:''}</div>
    ${it.length?it.map(item).join(''):'<p class="hint">Noch keine Punkte, z. B. Material oder Aufbau.</p>'}
    ${can?`<div class="addrow" style="margin-top:8px"><input type="text" id="ck-${l.id}" data-in="gen" value="${dv('ck-'+l.id)}" placeholder="Neuer Punkt, Enter fügt hinzu" aria-label="Neuer Punkt in ${esc(l.title)}" style="flex:1"><button class="btn sm pri" data-act="ckadd" data-id="${l.id}">${ic('plus',16)}Punkt</button></div>`:''}</div>`};
  return (ls.length?ls.map(one).join(''):'<p class="hint">Noch keine Checkliste.</p>')+
  (can?`<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="nc:${id}" aria-expanded="${S.gx.has('tog:nc:'+id)}">${ic('plus',16)}Neue Checkliste</button>${S.gx.has('tog:nc:'+id)?`<div class="stack" style="margin-top:8px"><input type="text" id="cl-t-${id}" data-in="gen" value="${dv('cl-t-'+id)}" maxlength="120" placeholder="Bezeichnung, z. B. Einkauf oder Aufbau" aria-label="Bezeichnung"><textarea id="cl-o-${id}" data-in="gen" rows="3" placeholder="Punkte, einer pro Zeile (optional)" aria-label="Punkte">${dv('cl-o-'+id)}</textarea><div class="addrow"><button class="btn sm pri" data-act="cladd" data-id="${id}">Checkliste anlegen</button></div></div>`:''}</div>`:'');
}
/*M148: Umfrage verwalten (schließen, löschen, sortieren): Ersteller, Projektleitung, Vorstand, Admin*/
const pollMay=q=>!!q&&!isGuest()&&(MOD_ON('feste_rechte')?canMng(q.project_id):(q.created_by===S.user||isAdm()||isVor()||isLead(rootOf(q.project_id))));
function pollBody(id){
  const l=POLLS.filter(q=>q.project_id===id).sort(SRT.poll);
  const one=q=>{const os=OPTS.filter(o=>o.poll_id===q.id).sort((a,b)=>a.sort-b.sort),vs=VOTES.filter(v=>v.poll_id===q.id),voters=new Set(vs.map(v=>v.user_id)).size;
    return `<div class="poll"><div class="crow">${pollMay(q)&&!NOEXT?mvB('poll',q.id,l.indexOf(q),l.length,q.question):''}<b>${esc(q.question)}</b><span class="pill plain" title="${q.multi?'Mehrfachauswahl':'Eine Antwort'}">${voters}${q.closed?' · zu':''}</span></div>
    ${os.map(o=>{const ov=vs.filter(v=>v.option_id===o.id),mine=ov.some(v=>v.user_id===S.user),pc=voters?Math.round(ov.length/voters*100):0;
      return `<button class="opt" data-act="vote" data-id="${o.id}" aria-pressed="${mine}" ${q.closed?'disabled':''}><i style="width:${pc}%"></i><span class="ol">${esc(o.text)}</span>${ov.length?`<span class="avs fit vv">${ov.map(v=>av(v.user_id)).join('')}</span>`:''}<span class="on">${ov.length}</span></button>`}).join('')}
    ${pollMay(q)||(MOD_ON('weniger')&&canStatus(node(q.project_id)))?`<div class="addrow"><button class="btn sm" data-act="pollclose" data-id="${q.id}">${q.closed?'Wieder öffnen':'Schließen'}</button>${pollMay(q)?`<button class="btn sm ghost" data-act="polldel" data-id="${q.id}">Löschen</button>`:''}</div>`:''}</div>`};
  return (l.length?l.map(one).join(''):'<p class="hint">Noch keine Umfrage.</p>')+
  `<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="np:${id}" aria-expanded="${S.gx.has('tog:np:'+id)}">${ic('plus',16)}Neue Umfrage</button>${S.gx.has('tog:np:'+id)?`<div class="stack" style="margin-top:8px"><input type="text" id="pl-q-${id}" data-in="gen" value="${dv('pl-q-'+id)}" placeholder="Frage, z. B. Welcher Termin passt?" aria-label="Frage"><textarea id="pl-o-${id}" data-in="gen" rows="3" placeholder="Antworten, eine pro Zeile" aria-label="Antworten">${dv('pl-o-'+id)}</textarea><label class="chk"><input type="checkbox" id="pl-m-${id}" data-in="gen" ${S.draft['pl-m-'+id]?'checked':''}> Mehrfachauswahl erlauben</label><button class="btn sm pri" data-act="polladd" data-id="${id}" style="align-self:flex-start">Umfrage starten</button></div>`:''}</div>`;
}
async function ensureLead(id){const x=node(id);if(!x||x.parent||x.vis==='offen'||x.leads.length)return false;
  await DB.removeMember(id,S.user);await DB.addMembers([{project_id:id,user_id:S.user,role:'leitung'}]);return true}
const rootDate=id=>{const r=rootOf(id);return r?(r.start||r.due):null};
/*M158 Eigener Zeitraum: Umschalter Abstand / eigener Zeitraum*/
const omodeSel=(fid,own,chg)=>`<div class="omode mneu" role="group" aria-label="Art des Termins" style="margin-bottom:6px"><label class="chk"><input type="radio" name="${fid}" value="abst" ${own?'':'checked'} ${chg}> Abstand zur Veranstaltung</label><label class="chk"><input type="radio" name="${fid}" value="eigen" ${own?'checked':''} ${chg}> Eigener Zeitraum</label></div>`;
function offHTML(id,x){
  const rd=rootDate(id),o=x.off,n=o==null?'':Math.abs(o),dir=o!=null&&o>0?'nach':'vor';
  const wd=d=>{if(!d)return '';const z=new Date(d+'T12:00:00');return ['So','Mo','Di','Mi','Do','Fr','Sa'][z.getDay()]+', '+fmt(d)};
  if(MOD_ON('zeitraum_eigen')&&x.own)return omodeSel('omode-'+id,true,`data-chg="omode" data-id="${id}"`)+`<div class="addrow"><div style="flex:1"><label for="start" class="hint">Beginn</label><input type="date" id="start" data-chg="start" data-id="${id}" value="${x.start||''}"></div><div style="flex:1"><label for="due" class="hint">Ende</label><input type="date" id="due" data-chg="due" data-id="${id}" value="${x.due||''}"></div></div>
  <span class="hint" style="display:block;margin-top:4px">Festes Datum, bleibt stehen, wenn die Veranstaltung verschoben wird. Beginn oder Ende darf leer bleiben.</span>`;
  return (MOD_ON('zeitraum_eigen')?omodeSel('omode-'+id,false,`data-chg="omode" data-id="${id}"`):'')+`<span class="hint" style="display:block;margin-bottom:4px">${MOD_ON('zeitraum_eigen')?'Der Termin wandert mit, wenn sich der Start der Veranstaltung ändert.':'Unteraufgaben haben kein eigenes Datum, nur einen Abstand zum Start der Veranstaltung.'}</span>
  <div class="addrow"><div style="flex:1"><label for="offn" class="hint">Abstand in Tagen</label><input type="number" min="0" max="3650" inputmode="numeric" id="offn" data-chg="off" data-id="${id}" value="${n}" placeholder="z. B. 14"></div><div style="flex:1"><label for="offd" class="hint">Vor oder nach dem Start</label><select id="offd" data-chg="off" data-id="${id}"><option value="vor" ${dir==='vor'?'selected':''}>Tage vor dem Start</option><option value="nach" ${dir==='nach'?'selected':''}>Tage nach dem Start</option></select></div></div>
  <span class="hint" style="display:block;margin-top:4px">${o==null?'Kein Termin gesetzt.':!rd?'Die Veranstaltung hat noch kein Datum, daher steht der Termin noch nicht fest.':'Fällig: <b>'+esc(wd(x.due))+'</b>'+(o===0?' (am Starttag)':'')}</span>`}
function moveHTML(id,x){
  const rt=rootOf(id);if(!rt||!(MOD_ON('feste_rechte')?canMng(id):(isAdm()||isVor()||isLead(rt))))return '';
  const ex=new Set(descIds(id)),h=Math.max(...[...ex].map(i=>depth(i)))-depth(id);
  const T=NODES.filter(y=>rootOf(y.id)&&rootOf(y.id).id===rt.id&&!ex.has(y.id)&&y.id!==x.parent&&depth(y.id)+1+h<=2);
  if(!T.length)return `<div class="field"><span class="lbl">Verschieben</span><span class="hint">Kein anderes Ziel möglich (höchstens drei Ebenen, nur innerhalb dieser Veranstaltung).</span></div>`;
  return `<div class="field"><span class="lbl">Verschieben nach</span><div class="crow"><select id="mv-to-${id}" aria-label="Neues übergeordnetes Projekt">${T.map(y=>`<option value="${y.id}">${'— '.repeat(depth(y.id))}${esc(y.title)}</option>`).join('')}</select><button class="btn sm" data-act="domove" data-id="${id}">Verschieben</button></div><span class="hint">Der Eintrag zieht mit allem darunter um. Nur innerhalb dieser Veranstaltung, höchstens drei Ebenen.</span></div>`}
function modBar(id,x,det,ro){
  if(isGuest()||S.modp!==id)return '';
  const isRoot=!x.parent,acc=isRoot?accessHTML(id,x,true):'';
  if(x.arch&&!acc&&!det)return '';
  const mods=x.arch?'':`<div class="field"><span class="lbl">Module dieses Eintrags</span><div class="chips">${MODS.filter(m=>m[0]!=='feedback'||isRoot).map(m=>{const on=x.mods.has(m[0]),n=on?modCount(id,m[0]):0,c=MC[m[0]];
    return `<button class="modtg${MOD_ON('symbole')?'':''}" data-act="modbtn" data-id="${id}" data-m="${m[0]}" aria-pressed="${on}" data-tip="${esc(m[1])}: ${on?'aus':'ein'}" title="${esc(m[1])}" ${on?`style="background:${c[0]};color:${c[1]};border-color:${c[2]}"`:MOD_ON('tasten12')?`style="background:transparent;color:${c[1]};border:1.5px dashed ${c[2]}"`:''} ${n?'title="Enthält Einträge, nicht abschaltbar"':''}>${n?ic('lock',14):''}${MOD_ON('symbole')&&SECIC[m[0]]?`${ic(SECIC[m[0]],20)}<span class="sr">${m[1]}</span>`:m[1]}</button>`}).join('')}</div><span class="hint">Module mit Einträgen bleiben eingeschaltet. Abgeschaltete Module sind für alle ausgeblendet.</span></div>`;
  const mvF=MOD_ON('move')&&!isRoot&&!x.arch&&!NOEXT?moveHTML(id,x):'';
  const nq=isRoot&&isLead(x)?JREQ.filter(r=>r.project_id===id&&r.status==='offen'&&uid(r.user_id)).length:0;
  return `<section class="card"><h2 style="margin:0 0 8px;font-size:18px">${isRoot?'Details, Module, Zugriff und Sichtbarkeit':'Details und Module'}${nq?` <span class="pill rot">${nq} ${nq===1?'Anfrage':'Anfragen'}</span>`:''}</h2><div class="stack" style="gap:14px"><fieldset class="ro" ${ro?'disabled':''}><div class="stack" style="gap:14px">${det||''}</div></fieldset>${mods}${MOD_ON('mitglied_rechte')&&!MOD_ON('feste_rechte')&&!x.arch?rightsHTML(id,x):''}${mvF}${fbEditor(id,x)}${acc}</div></section>`;
}
function extrasHTML(id){
  const x=node(id);
  if(NOEXT)return `<section class="card"><p class="hint" style="margin:0">Zusagen, Dienste, Checkliste und Umfragen sind noch nicht freigeschaltet. Bitte das Skript <b>05_erweiterungen.sql</b> im Supabase SQL Editor ausführen.</p></section>`;
  const l=RSVPS.filter(r=>r.project_id===id),ja=l.filter(r=>r.answer==='ja').length,nq=RQS.filter(r=>r.project_id===id).length;
  const sh=SHIFTS.filter(s=>s.project_id===id),fill=sh.reduce((a,s)=>a+SIGNUPS.filter(z=>z.shift_id===s.id).length,0),tot=sh.reduce((a,s)=>a+s.slots,0);
  const ck=CHECKS.filter(c=>c.project_id===id),nl=CKL.filter(c=>c.project_id===id).length,pl=POLLS.filter(q=>q.project_id===id).length;
  return (x.mods.has('rsvp')?xsec(id,'rsvp',RSN(),nq>1?`${nq} Abfragen`:`${ja} ja`,true,rsvpBody(id,x)):'')
   +(x.mods.has('shifts')?xsec(id,'shift','Schichtplan',sh.length?`${fill}/${tot}`:'',sh.length>0,shiftBody(id)):'')
   +(x.mods.has('checks')?xsec(id,'check','Checklisten',nl>1?`${nl} Listen · ${ck.filter(c=>c.done).length}/${ck.length}`:ck.length?`${ck.filter(c=>c.done).length}/${ck.length}`:'',nl>0,checkBody(id)):'')
   +(x.mods.has('polls')?xsec(id,'poll','Umfragen',pl||'',pl>0,pollBody(id)):'')
   +(!x.parent&&x.mods.has('feedback')?feedbackSec(id,x):'');
}
function fbEditor(id,x){
  if(x.parent||!x.mods.has('feedback')||x.arch)return '';
  const sum=FB.sums.find(s=>s.project_id===id),lead=isLead(x),qs=x.fbq||[],free=FBQ_STD.filter(q=>!qs.includes(q)),can=lead&&!sum;
  return `<div class="field fbed"><span class="lbl">Fragen der Rückmeldung (${qs.length})</span>
    <span class="hint">Sobald diese Veranstaltung auf „Erledigt“ gesetzt wird, bekommen alle Beteiligten (Verantwortliche, Eingetragene in Diensten, Zusagen mit Ja) eine Mitteilung mit diesen Fragen. Die Auswertung erscheint dann unter „Rückmeldung“, ohne Namen.${can?' Die Fragen lassen sich nur bis dahin ändern.':sum?' Die Einladung ist schon verschickt, die Fragen sind festgelegt.':''}</span>
    ${qs.map((q,i)=>`<div class="fbqi"><span>${esc(q)}</span>${can&&qs.length>1?`<button class="rbtn sm" data-act="fbqdel" data-id="${id}" data-i="${i}" title="Frage entfernen" aria-label="Frage entfernen: ${esc(q)}">${ic('x',14)}</button>`:''}</div>`).join('')}
    ${can&&qs.length<8?`${free.length?`<div class="chips" style="margin-top:8px">${free.map(q=>`<button class="btn sm" data-act="fbqadd" data-id="${id}" data-q="${esc(q)}">${ic('plus',14)}${esc(q)}</button>`).join('')}</div>`:''}
    <div class="addrow" style="margin-top:8px"><input id="fbn-${id}" data-in="gen" maxlength="100" placeholder="Eigene Frage …" aria-label="Eigene Frage" value="${dv('fbn-'+id)}"><button class="btn sm" data-act="fbqadd" data-id="${id}">${ic('plus',16)}Hinzufügen</button></div>`:''}</div>`;
}
function feedbackSec(id,x){
  const mine=FB.mine.find(m=>m.project_id===id),sum=FB.sums.find(s=>s.project_id===id),lead=isLead(x),qs=x.fbq||[];
  if(!mine&&!sum)return '';
  if(node(id).status!=='erledigt')return '';
  const open=!!mine&&!mine.done,R=(S.fbr&&S.fbr[id])||{};let b='';
  if(open)b+=`<div class="fbq"><p style="margin:0 0 6px"><b>Wie war „${esc(x.title)}“?</b> Deine Antwort ist anonym.</p>${qs.map((q,i)=>`<div class="fbrow"><div class="fbl">${esc(q)}</div><div class="smis sm">${[3,2,1].map(v=>`<button class="smi${R[i]===v?' on':''}" data-act="fbrate" data-id="${id}" data-i="${i}" data-v="${v}" aria-pressed="${R[i]===v}" title="${SMN[v]}" aria-label="${esc(q)}: ${SMN[v]}">${smiley(v,32)}</button>`).join('')}</div></div>`).join('')}
    <label class="hint" for="fbc-${id}" style="display:block;margin-top:10px">Weitere Anmerkungen (optional)</label>
    <textarea id="fbc-${id}" data-in="gen" rows="2" maxlength="500" placeholder="Was war gut, was können wir besser machen?" style="width:100%">${dv('fbc-'+id)}</textarea>
    <div class="crow" style="justify-content:flex-end;margin-top:8px"><button class="btn pri" data-act="fbsend" data-id="${id}">Senden</button></div></div>`;
  else if(mine)b+='<p class="hint" style="margin:0 0 8px">Danke für deine Rückmeldung.</p>';
  if(sum){const L=sum.lead!==false;
    b+=`<div class="fbres"><p class="hint" style="margin:0 0 6px">${L?`${sum.answered} von ${sum.invited} haben geantwortet. Die Antworten sind anonym.`:'Ergebnis in Prozent. Die Antworten sind anonym.'}</p>${sum.q.map(z=>{const t=z.gut+z.egal+z.schlecht,pc=n=>L?(t?Math.round(100*n/t):0):n,v=[pc(z.gut),pc(z.egal),pc(z.schlecht)],seg=(n,c)=>n?`<i style="flex:${n};background:${c}"></i>`:'';
    return `<div class="fbrow"><div class="fbl">${esc(z.q)}</div><div class="fbst">${seg(v[0],'var(--gut)')}${seg(v[1],'var(--gelb)')}${seg(v[2],'var(--rot)')}${t?'':'<i style="flex:1;background:var(--linie)"></i>'}</div><div class="fbn">${[[3,v[0]],[2,v[1]],[1,v[2]]].map(a=>`<span>${smiley(a[0],18)} ${a[1]} %</span>`).join('')}</div></div>`}).join('')}${L&&sum.comments&&sum.comments.length?`<div class="lbl" style="margin-top:10px">Weitere Anmerkungen</div>${sum.comments.map(c=>`<div class="fbcm">${esc(c)}</div>`).join('')}`:''}</div>`}
  return xsec(id,'fb','Rückmeldung',open?'neu':sum&&sum.lead!==false?`${sum.answered}/${sum.invited}`:'',open,b);
}

function followBtn(id,x){
  const own=x.owners.includes(S.user),lead=x.lead===S.user,fol=x.members.includes(S.user)&&!lead;
  if(own)return '<span class="hint">Als Verantwortliche/r bekommst du die Mitteilungen ohnehin.</span>';
  if(lead)return '<span class="hint">Du bekommst die Mitteilungen als Verantwortliche.</span>';
  return `<button class="btn sm ${fol?'':'pri'}" data-act="follow" data-id="${id}" aria-pressed="${fol}">${fol?'Folge ich · Entfolgen':'Folgen'}</button><span class="hint">${fol?'Du bekommst Mitteilungen zu Chat, Status und Umfragen.':'Mitteilungen zu diesem Eintrag und darunter erhalten, ohne verantwortlich zu sein.'}</span>`;
}
/*M140 Projektkopf: Datum links, Titel, Fortschrittsbalken*/
function pjHead(id,x){const d=x.start||x.due||'',p=progress(id),k=kids(id).length,pr=p.all?Math.round(p.done/p.all*100):0;
  const dc=MOD_ON('spanne')&&x.start&&x.due&&x.due>x.start&&typeof zwSpan==='function'?zwSpan(x.start,x.due,'mon'):d&&typeof zwDate==='function'?zwDate(d):'';const rng=x.start&&x.due&&x.start!==x.due&&!MOD_ON('spanne')?rangeText(x):'';
  return `<div class="pjh${dc?'':' nod'}">${dc}<div class="pjt"><h1>${esc(x.title)}${escMark(id,22)}</h1>${rng?`<span class="pjr">${esc(rng)}</span>`:''}${k&&p.all?`<div class="tzbar pjbar"><span class="tzb" role="progressbar" aria-valuemin="0" aria-valuemax="${p.all}" aria-valuenow="${p.done}" aria-label="Fortschritt"><i style="width:${pr}%"></i></span><span class="tzbt">${p.done} von ${p.all} erledigt</span></div>`:''}</div></div>`}
function detail(id){
  const x=node(id);if(!x)return '';
  const d=depth(id),k=kids(id),crumbs=anc(id);
  const lead=x.lead?uid(x.lead):null;
  const eff=[...people(id)].filter(u=>uid(u));
  const rt0=rootOf(id),isRoot=!x.parent;
  const OW=isRoot?x.leads:x.owners,canOW=!isRoot||isLead(x),lastLead=isRoot&&x.vis!=='offen'&&x.leads.length<=1;
  const addable=USERS.filter(u=>!OW.includes(u.id)&&(isRoot?u.role!=='gast':seesRoot(u.id,rt0)));
  const addMem=USERS.filter(u=>!x.members.includes(u.id));
  const ro=roFor(id);
  const banner=rt0.arch?`<div class="banner"><b>Archiviert.</b> Dieses Projekt ist nur lesbar.${isLead(rt0)?' Über das Zahnrad (Zugriff und Sichtbarkeit) kannst du es aus dem Archiv holen.':''}${canCopyArch(rt0)?' Du kannst es als Vorlage kopieren.':''}</div>`:'';
  /*M146 Entwurf*/const canPub=rt0.draft&&(rt0.created_by===S.user||isAdm());
  const draftB=rt0.draft?`<div class="banner drb mneu"><b>Entwurf.</b> Nur Ersteller, Projektleitung, Vorstand und Admin sehen dieses Projekt. Mitglieder bekommen noch keine Mitteilungen.${canPub?`<div class="addrow" style="margin-top:8px"><button class="btn sm pri" data-act="publish" data-id="${rt0.id}">Veröffentlichen</button></div>`:' Veröffentlichen kann der Ersteller.'}</div>`:'';
  const p=k.length?progress(id):null;
  const detBody=`<div class="hd-b">
    ${x.desc?`<p style="margin:0">${esc(x.desc)}</p>`:''}
    <div class="meta">
      <div class="field"><span class="lbl">Zeitraum</span>${x.parent?offHTML(id,x):`<div class="addrow"><div style="flex:1"><label for="start" class="hint">Von</label><input type="date" id="start" data-chg="start" data-id="${id}" value="${x.start||''}"></div><div style="flex:1"><label for="due" class="hint">Bis</label><input type="date" id="due" data-chg="due" data-id="${id}" value="${x.due||''}"></div></div>`}
        </div>
    </div>
    <div class="meta">
      <div class="field"><span class="lbl">Verantwortlich</span><div class="chips">${OW.map((o,i)=>`<span class="chip"><b class="ord">${i+1}.</b>${av(o)}${esc(uid(o).name)}${canOW&&!(isRoot&&lastLead)?`<button data-act="${isRoot?'unlead':'unown'}" data-id="${id}" data-u="${o}" aria-label="${esc(uid(o).name)} entfernen">${ic('x',14)}</button>`:''}</span>`).join('')||`<span class="open-tag">noch niemand${x.wish?' · '+esc(x.wish):''}</span>`}</div>
        ${canOW?`<div class="addrow" style="margin-top:8px">${OW.includes(S.user)?'':`<button class="btn sm pri" data-act="own" data-id="${id}">Ich übernehme</button>`}
        <select data-chg="${isRoot?'addlead':'addowner'}" data-id="${id}" aria-label="Person zuordnen"><option value="">Person zuordnen …</option>${addable.map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select></div>`:''}</div>
      ${d===0?`<div class="field"><span class="lbl">Mitteilungen</span><div class="addrow">${followBtn(id,x)}</div></div>`
      :`<div class="field"><span class="lbl">Im Chat benachrichtigt</span><div class="chips">${eff.map(o=>`<span class="chip">${av(o)}${esc(uid(o).name)}</span>`).join('')}</div><div class="addrow" style="margin-top:8px">${followBtn(id,x)}</div></div>`}
    </div>
    </div></div>`;
  /*M114 Kopf, M118 Einstellungen, M115/M117/M119 Abschnitte*/
  const KOPF=MOD_ON('projkopf'),EIN=MOD_ON('einst1'),LEER=MOD_ON('leerweg'),SPR=MOD_ON('sprung'),ORD=MOD_ON('secorder');
  const canGear=!isGuest()&&(!rt0.arch||(isRoot&&isLead(rt0))),nq0=isRoot&&isLead(x)?JREQ.filter(r=>r.project_id===id&&r.status==='offen'&&uid(r.user_id)).length:0;
  const hideBtn=!isRoot&&isLeaf(x)&&!isGuest()?(hidSet().has(id)?`<button class="rbtn sm" data-act="unhide1" data-id="${id}" title="Doch für mich" aria-label="Doch für mich">${ic('eye',18)}</button>`:`<button class="rbtn sm" data-act="nohide" data-id="${id}" title="Nichts für mich: in Aktuell ausblenden" aria-label="Nichts für mich">${ic('x',18)}</button>`):'';
  const tSort=`<button class="rbtn" data-act="sortmode" aria-pressed="${!!S.sortmode}" title="Reihenfolge ändern" aria-label="Reihenfolge ändern">${ic('up',22)}</button>`,tPrint=`<button class="rbtn" data-act="print" data-id="${id}" title="Drucken" aria-label="Drucken"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/></svg></button>`,tShare=`<button class="rbtn" data-act="share" data-id="${id}" title="Teilen" aria-label="Teilen"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg></button>`,tCopy=`${(!isGuest()&&(!rt0.arch||canCopyArch(rt0)))?`<button class="rbtn" data-act="copy" data-id="${id}" title="Kopieren" aria-label="Kopieren"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>`:''}`,tRen=`${(canEdit(x)&&!rt0.arch)?`<button class="rbtn" data-act="rename" data-id="${id}" title="Umbenennen" aria-label="Umbenennen"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>`:''}`,tDel=`${(MOD_ON('weniger')?delOk(x.created_by,x.id):canEdit(x))?`<button class="rbtn danger" data-act="delproj" data-id="${id}" title="In den Papierkorb" aria-label="In den Papierkorb"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>`:''}`,tHist=`${!isGuest()?`<button class="rbtn" data-act="hist" data-id="${id}" title="Verlauf" aria-label="Verlauf"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></button>`:''}`;
  const T=tSort+tPrint+tShare+tCopy+tRen+tDel+tHist;
  const gearItem=canGear?`<button class="rbtn" data-act="modpanel" data-id="${id}" title="${isRoot?'Module, Zugriff und Sichtbarkeit':'Module einstellen'}${nq0?` (${nq0} Anfragen)`:''}" aria-label="${isRoot?'Module, Zugriff und Sichtbarkeit':'Module einstellen'}">${ic('gear',20)}</button>`:'';
  const STT=MOD_ON('stiftteilen');/*M160 Details und Module unten statt Stift*/
  const opM=S.tbm===id,einMenu=!STT&&EIN&&opM?`<div class="tbmenu" role="menu">${gearItem}${hideBtn}${T}</div>`:'';
  const statusSeg=`<div class="seg" role="group" aria-label="Status">${['offen','arbeit','erledigt'].map(s=>`<button data-act="status" data-id="${id}" data-v="${s}" aria-pressed="${x.status===s}" ${canStatus(x)?'':'disabled'}>${SL[s]}</button>`).join('')}</div>`;
  const crumbsH=`<div class="crumbs${KOPF?' ck':''}">${KOPF?`<button class="ckback" data-act="back" title="Zurück" aria-label="Zurück">${ic('back',18)}</button>`:''}${KOPF?'<span class="ckt">':''}<span class="evd" style="background:${evColor(id)}"></span><button data-act="nav" data-id="projects">Projekte</button><span>›</span>${crumbs.map((c,i)=>i<crumbs.length-1?`<button data-act="sel" data-id="${c.id}">${esc(c.title)}</button><span>›</span>`:`<span>${typeOf(d)}</span>`).join('')}${KOPF?'</span>':''}</div>`;
  const headAct=STT?'':EIN?`<div class="dh-act"><button class="gearbtn${opM?' on':''}" data-act="tbmenu" data-id="${id}" aria-expanded="${opM}" title="Bearbeiten und Einstellungen" aria-label="Bearbeiten und Einstellungen${nq0?`, ${nq0} offene Anfragen`:''}">${ic('pencil',20)}${nq0?`<span class="bd">${nq0}</span>`:''}</button></div>`
    :`<div class="dh-act">${hideBtn}
    ${canGear?`<button class="gearbtn" data-act="modpanel" data-id="${id}" aria-expanded="${S.modp===id}" aria-label="${isRoot?'Module, Zugriff und Sichtbarkeit einstellen':'Module einstellen'}${nq0?`, ${nq0} offene Anfragen`:''}" title="${isRoot?'Module, Zugriff und Sichtbarkeit':'Module einstellen'}">${ic('gear',20)}${nq0?`<span class="bd">${nq0}</span>`:''}</button>`:''}</div>`;
  const detItems=tSort+tRen+tPrint+tShare+tCopy+tHist+hideBtn.replace('rbtn sm','rbtn')+tDel;
  const dmH=STT?`<div class="dmrow mneu"><button class="btn${opM?' on':''}" data-act="tbmenu" data-id="${id}" aria-expanded="${opM}"><span class="dmc${opM?' open':''}">${ic('caret',16)}</span>Details</button>${canGear?`<button class="btn${S.modp===id?' on':''}" data-act="modpanel" data-id="${id}" aria-expanded="${S.modp===id}"${nq0?` aria-label="Module, ${nq0} offene Anfragen"`:''}><span class="dmc${S.modp===id?' open':''}">${ic('caret',16)}</span>Module${nq0?`<span class="bd">${nq0}</span>`:''}</button>`:''}</div>${opM?`<div class="tbmenu dmmenu" role="menu">${detItems}</div>`:''}${modBar(id,x,detBody,ro)}`:'';
  const tbBottom=STT?dmH:EIN?'':!MOD_ON('symbole_stift')?`<div class="addrow icons">${T}</div>`:`<div class="addrow icons tbright"><button class="rbtn${opM?' on':''}" data-act="tbmenu" data-id="${id}" title="Bearbeiten" aria-label="Bearbeiten" aria-expanded="${opM}">${ic('pencil',22)}</button></div>${opM?`<div class="tbmenu" role="menu">${T}</div>`:''}`;
  const SECS=projSecs(id,x,rt0,ro,k,d),edit=!isGuest()&&!ro&&!rt0.arch;
  const shown=SECS.filter(s=>!LEER||s.n||s.always||S.xshow.has(s.k+':'+id)),hid=LEER&&edit?SECS.filter(s=>!shown.includes(s)&&s.add):[];
  const jumpH=SPR&&shown.length>1?`<nav class="jbar" aria-label="Abschnitte">${shown.map(s=>{const I=MOD_ON('symbole')&&SECIC[s.k];return `<button data-act="secjump" data-id="${s.k}:${id}"${I?secSty(s.k):''}${I?` data-tip="${esc(s.j)}" title="${esc(s.j)}" aria-label="${esc(s.j)}"`:''}>${I?ic(SECIC[s.k],MOD_ON('tasten12')?22:18):esc(s.j)}${s.n?`<b>${s.jb||s.n}</b>`:''}</button>`}).join('')}</nav>`:'';
  const addH=hid.length?`<div class="secadd">${MOD_ON('tasten12')?'':'<span class="hint">Hinzufügen:</span>'}${hid.map(s=>{const I=MOD_ON('symbole')&&SECIC[s.k],L=I?ic(SECIC[s.k],MOD_ON('tasten12')?22:18):esc(s.add),T=I?` data-tip="${esc(s.add)} hinzufügen" title="${esc(s.add)} hinzufügen" aria-label="${esc(s.add)} hinzufügen"`:'';return s.k==='kids'?`<button class="btn sm" data-act="newproj" data-id="${id}"${T}${I?secSty(s.k):''}>${ic('plus',14)}${L}</button>`:`<button class="btn sm" data-act="secshow" data-id="${s.k}:${id}"${T}${I?secSty(s.k):''}>${ic('plus',14)}${L}</button>`}).join('')}</div>`:'';
  return `<div class="stack">
  ${KOPF?'':`<button class="btn sm back" data-act="back" style="align-self:flex-start">${ic('back',16)}Zurück</button>`}${banner}${draftB}
  <section class="card dhead${KOPF?' dk':''}${MOD_ON('projektstil')?' pjs':''}" style="--pc:${evColor(id)}">
    ${crumbsH}
    <fieldset class="ro" ${ro?'disabled':''}>${MOD_ON('projektstil')?pjHead(id,x):`<h1>${esc(x.title)}${escMark(id,22)}</h1>`}
    <div class="ownrow">${OW.length?`<span class="lbl">Verantwortlich</span><span class="avs">${OW.map(o=>`<span class="oa">${av(o)}<span>${esc(uid(o).name)}</span></span>`).join('')}</span>`:`<span class="open-tag">Noch niemand verantwortlich</span>${isGuest()||x.status==='erledigt'||!canOW?'':`<button class="btn sm pri" data-act="own" data-id="${id}">Ich übernehme</button>`}`}</div>${sugCard(id)}
    ${KOPF?`<div class="stline">${statusSeg}</div>`:`<div class="meta">
      <div class="field"><span class="lbl">Status</span>${statusSeg}</div>
    </div>`}
    </fieldset>
    ${headAct}
    ${einMenu}
  </section>
  ${STT?'':modBar(id,x,detBody,ro)}
  ${jumpH}
  ${(MOD_ON('sprungoben')&&S.secOrd[id]?.length?[...shown].sort((a,b)=>{const O=S.secOrd[id],i=O.indexOf(a.k+':'+id),j=O.indexOf(b.k+':'+id);return (i<0?1e3:i)-(j<0?1e3:j)}).map(s=>S.secOrd[id].includes(s.k+':'+id)?s.html.replace('<section class="card xs"','<section class="card xs"'):s.html):shown.map(s=>s.html)).join('')}
  ${addH}
  ${(!isGuest()&&(!rt0.arch||(isRoot&&isLead(rt0))))?'':`<fieldset class="ro" ${ro?'disabled':''}>${xsec(id,'det','Details','',false,detBody)}</fieldset>`}
  ${tbBottom}
  </div>`;
}
/* Abschnitte eines Projekts als Liste (M115 leer ausblenden, M117 Sprungleiste, M119 Reihenfolge) */
function projSecs(id,x,rt0,ro,k,d){
  const A=rt0.arch,w=h=>A?`<fieldset class="ro" disabled>${h}</fieldset>`:h,L=[];
  const nn=PNOTES.filter(n=>n.project_id===id).length,ms=MSGS[id];
  L.push({k:'notes',j:'Notizen',n:nn,add:'Notiz',html:`<fieldset class="ro" ${ro?'disabled':''}>${xsec(id,'notes','Notizen',nn||'',false,notesHTML(id,rt0))}</fieldset>`});
  if(x.mods.has('chat'))L.push({k:'chat',j:'Chat',n:ms&&ms.length||0,always:1,html:w(chatHTML(id))});
  const kt=d===0?'Aufgaben':d===1?'Mikroaufgaben':'Unteraufgaben';
  L.push({k:'kids',j:kt,n:k.length,add:d===0?'Aufgabe':d===1?'Mikroaufgabe':'Unteraufgabe',html:xsec(id,'kids',kt,kidBadge(k),false,`<div class="crow" style="margin-bottom:8px"><span class="hint">${k.length} ${k.length===1?'Eintrag':'Einträge'}</span><button class="btn sm" data-act="newproj" data-id="${id}">${ic('plus',16)}Hinzufügen</button></div><div class="list">${k.length?k.map(c=>kidRow(c)).join(''):'<p class="empty">Noch keine Einträge. Mit „Hinzufügen“ legst du die erste an.</p>'}</div>`)});
  if(NOEXT){L.push({k:'ext',j:'',n:1,html:extrasHTML(id)});return L}
  const l=RSVPS.filter(r=>r.project_id===id),ja=l.filter(r=>r.answer==='ja').length,nq=RQS.filter(r=>r.project_id===id).length;
  const sh=SHIFTS.filter(s=>s.project_id===id),fill=sh.reduce((a,s)=>a+SIGNUPS.filter(z=>z.shift_id===s.id).length,0),tot=sh.reduce((a,s)=>a+s.slots,0);
  const ck=CHECKS.filter(c=>c.project_id===id),nl=CKL.filter(c=>c.project_id===id).length,pl=POLLS.filter(q=>q.project_id===id).length;
  const ex=[];
  if(x.mods.has('rsvp'))ex.push({k:'rsvp',j:MOD_ON('symbole')?'Anwesenheit':'Zu-/Absagen',n:nq,add:MOD_ON('symbole')?'Anwesenheit':'Zu-/Absage',html:w(xsec(id,'rsvp',RSN(),nq>1?`${nq} Abfragen`:`${ja} ja`,true,rsvpBody(id,x)))});
  if(x.mods.has('shifts'))ex.push({k:'shift',j:'Dienste',n:sh.length,jb:sh.length?`${fill}/${tot}`:'',add:'Dienst',html:w(xsec(id,'shift','Schichtplan',sh.length?`${fill}/${tot}`:'',sh.length>0,shiftBody(id)))});
  const exPoll=x.mods.has('polls')?{k:'poll',j:'Umfragen',n:pl,add:'Umfrage',html:w(xsec(id,'poll','Umfragen',pl||'',pl>0,pollBody(id)))}:null;
  const exChk=x.mods.has('checks')?{k:'check',j:'Checklisten',n:ck.length||nl,add:'Checkliste',html:w(xsec(id,'check','Checklisten',nl>1?`${nl} Listen · ${ck.filter(c=>c.done).length}/${ck.length}`:ck.length?`${ck.filter(c=>c.done).length}/${ck.length}`:'',nl>0,checkBody(id)))}:null;
  /*M156*/const exTt=TT_ON()&&x.mods.has('ttasks')?(()=>{const n=TTASKS.filter(t=>t.project_id===id).length;return {k:'tt',j:'Aufgaben mit Termin',n,add:'Aufgabe mit Termin',html:w(xsec(id,'tt','Aufgaben mit Termin',ttBadge(id),n>0,ttBody(id)))}})():null;
  const exFb=!x.parent&&x.mods.has('feedback')?{k:'fb',j:'Rückmeldung',n:0,always:1,html:w(feedbackSec(id,x))}:null;
  if(MOD_ON('secorder')){[exPoll,exChk,exTt,exFb].forEach(e=>e&&ex.push(e));const [no,ch,ki]=[L.find(s=>s.k==='notes'),L.find(s=>s.k==='chat'),L.find(s=>s.k==='kids')];return [...ex,ch,no,ki].filter(Boolean)}
  [exChk,exPoll,exTt,exFb].forEach(e=>e&&ex.push(e));return [...L,...ex];
}
const kidBadge=k=>k.length?['offen','arbeit','erledigt'].map(t=>`<span class="sc" title="${SL[t]}" aria-label="${SL[t]}: ${k.filter(c=>c.status===t).length}"><span class="dot ${t}">${k.filter(c=>c.status===t).length}</span></span>`).join(''):'';
function kidRow(c){
  const kk=kids(c.id).length,sib=kids(c.parent),ix=sib.findIndex(z=>z.id===c.id);
  return `<div class="trow2"><span class="mvs"><button class="mv" data-act="mv" data-id="${c.id}" data-v="-1" ${ix<=0?'disabled':''} aria-label="${esc(c.title)} nach oben">${ic('up',14)}</button><button class="mv" data-act="mv" data-id="${c.id}" data-v="1" ${ix>=sib.length-1?'disabled':''} aria-label="${esc(c.title)} nach unten">${ic('down',14)}</button></span><button class="dot ${c.status}" data-act="cycle" data-id="${c.id}" title="Status: ${SL[c.status]}. Klicken zum Wechseln" aria-label="Status ${SL[c.status]}, wechseln">${c.status==='erledigt'?ic('check',14):''}</button>
  <button class="grow" data-act="sel" data-id="${c.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(c.title)}</div>${kk?`<div class="p">${kk} ${kk===1?'Unteraufgabe':'Unteraufgaben'}</div>`:''}</button>${escMark(c.id)}${duePill(c)}
  ${c.owners.length?`<div class="avs">${c.owners.map(av).join('')}</div>`:`<button class="btn sm pri" data-act="own" data-id="${c.id}">Übernehmen</button>`}</div>`;
}
function chatHTML(id){
  const ms=MSGS[id],a=S.att;
  const rec=[...people(id)].filter(u=>u!==S.user).length;
  const fileBox=m=>m.file_path?(m.url?`<img src="${m.url}" alt="${esc(m.file_name)}">`:'')+`<button class="file" data-act="dl" data-path="${esc(m.file_path)}" data-name="${esc(m.file_name||'Datei')}">${ic((m.file_mime||'').startsWith('image/')?'img':'clip',16)}${esc(m.file_name||'Datei')} <span class="hint">${fsize(m.file_size)}</span></button>`:'';
  return xsec(id,'chat','Chat',ms&&ms.length?ms.length:'',false,`<div class="chat">
  <div class="chat-log" id="chatlog">${ms===undefined?'<p class="empty">Lade Nachrichten …</p>':ms.length?ms.map(m=>{const u=uid(m.user_id),mine=m.user_id===S.user;return `<div class="msg ${mine?'me':''}">${av(m.user_id)}<div class="bub"><div class="h"><b>${esc(u?u.name:'Unbekannt')}</b> · ${fmtTs(m.t)}${mine||me().admin?`<button class="msgdel" data-act="msgdel" data-id="${m.id}" data-p="${id}" aria-label="Nachricht löschen" title="Nachricht löschen">${ic('x',13)}</button>`:''}</div>${m.body?`<p>${esc(m.body)}</p>`:''}${fileBox(m)}</div></div>`}).join(''):'<p class="empty">Noch keine Nachrichten. Schreib die erste.</p>'}</div>
  <div class="compose">
    ${a?`<div class="chips"><span class="chip">${ic(a.kind==='img'?'img':'clip',16)}${esc(a.name)}<button data-act="rmatt" aria-label="Anhang entfernen">${ic('x',14)}</button></span></div>`:''}
    <label for="msg" class="lbl" style="margin:0">Nachricht</label>
    <textarea id="msg" data-in="draft" data-id="${id}" placeholder="Nachricht schreiben …" rows="1">${esc(S.draft[id]||'')}</textarea>
    <div class="chatbar"><label class="btn sm" for="file" title="Datei oder Bild" aria-label="Datei oder Bild">${ic('clip',18)}</label><input type="file" id="file" data-chg="file" hidden><span class="hint" title="${rec} ${rec===1?'Person bekommt':'Personen bekommen'} eine Mitteilung">${ic('users',14)}${rec}</span><span class="grow"></span><button class="btn pri" data-act="send" data-id="${id}" ${S.busy?'disabled':''}>${ic('send',16)}Senden</button></div>
  </div></div>`);
}
const fsize=b=>!b?'':b>1e6?(b/1e6).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(b/1e3))+' KB';

function mine(){
  let l=NODES.filter(x=>x.owners.includes(S.user)&&(S.mineAll||x.status!=='erledigt')).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const g=[['Überfällig',x=>x.status!=='erledigt'&&x.due&&diff(x.due)<0],['Diese Woche',x=>x.status!=='erledigt'&&x.due&&diff(x.due)>=0&&diff(x.due)<=7],['Später',x=>x.status!=='erledigt'&&(!x.due||diff(x.due)>7)],['Erledigt',x=>x.status==='erledigt']];
  return `<div class="page"><div class="page-head"><div><h1>Meine Aufgaben</h1><p class="sub">${esc(me().name)}</p></div><div class="seg" role="group" aria-label="Filter"><button data-act="mineflt" data-v="0" aria-pressed="${!S.mineAll}">Offen</button><button data-act="mineflt" data-v="1" aria-pressed="${S.mineAll}">Alle</button></div></div>
  ${l.length?g.map(([t,f])=>{const r=l.filter(f);return r.length?`<section class="card"><h2>${t} <span class="hint">${r.length}</span></h2><div class="list">${r.map(x=>row(x)).join('')}</div></section>`:''}).join(''):'<div class="card empty">Dir sind keine Aufgaben zugeordnet. Unter Aktuell stehen freie Aufgaben.</div>'}</div>`;
}

function cal(){
  const {y,m}=S.cal,first=new Date(y,m,1),off=(first.getDay()+6)%7,dim=new Date(y,m+1,0).getDate();
  let cells='';
  for(let i=0;i<42;i++){
    const dn=i-off+1,dt=new Date(y,m,dn),s=iso(dt),out=dt.getMonth()!==m;
    const it=NODES.filter(x=>hits(x,s)&&pub(x));
    const show=it.sort((a,b)=>depth(a.id)-depth(b.id)).slice(0,3);
    cells+=`<button class="day ${out?'out':''} ${s===TODAY?'today':''} ${(S.rs&&s>=S.rs&&s<=(S.re||S.rs))?'pick mark':''}" data-act="day" data-v="${s}" aria-label="${dt.getDate()}. ${MON[dt.getMonth()]}, ${it.length} Termine"><span class="dn">${dt.getDate()}</span>${show.map(x=>`<span class="ci ${depth(x.id)===0?'ev':''} ${x.status==='erledigt'?'erledigt':(diff(x.due||x.start)<0?'late':'')}" style="border-left-color:${evColor(x.id)}">${(x.start||x.due)!==s?'↳ ':''}${esc(x.title)}</span>`).join('')}${it.length>3?`<span class="more">+${it.length-3} weitere</span>`:''}</button>`;
    if(i>=off+dim-1&&(i+1)%7===0)break;
  }
  const selDays=[];if(S.rs){const e=S.re||S.rs;for(let d=new Date(S.rs+'T12:00:00');iso(d)<=e&&selDays.length<62;d.setDate(d.getDate()+1))selDays.push(iso(d))}
  const dl=S.rs?NODES.filter(x=>selDays.some(dd=>hits(x,dd))&&pub(x)):[];
  const selTxt=S.rs?(S.re&&S.re!==S.rs?fmt(S.rs)+' bis '+fmt(S.re):fmt(S.rs)):'';
  return `<div class="page"><div class="page-head ovhead"><div><h1>Kalender</h1></div>${ovSeg('cal')}</div>
  <div class="crow" style="gap:10px"><button class="btn sm" data-act="calnav" data-v="-1" aria-label="Vorheriger Monat">${ic('back',16)}</button><b style="font:700 22px var(--display);min-width:140px;text-align:center">${MON[m]} ${y}</b><button class="btn sm" data-act="calnav" data-v="1" aria-label="Nächster Monat" style="transform:scaleX(-1)">${ic('back',16)}</button><button class="btn sm" data-act="caltoday">Heute</button></div>
  <div class="calgrid">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>`<div class="wd">${d}</div>`).join('')}${cells}</div>
  ${S.rs?`<section class="card"><div class="crow" style="gap:10px;flex-wrap:wrap"><h2 style="margin:0" class="grow">${selTxt}</h2>${isGuest()?'':`<button class="btn pri" data-act="calnew">${ic('plus')}Projekt anlegen</button>`}<button class="btn" data-act="calclr">Auswahl aufheben</button></div><p class="hint" style="margin:6px 0 8px">Tipp: Zweiten Tag antippen, um einen Zeitraum zu markieren.</p><div class="list">${dl.length?dl.map(x=>row(x)).join(''):'<p class="empty">In diesem Zeitraum ist nichts fällig.</p>'}</div></section>`:'<p class="hint">Tag antippen zum Markieren, zweiten Tag antippen für einen Zeitraum. Daraus kannst du direkt ein Projekt anlegen.</p>'}</div>`;
}

function notesHTML(id,rt0){
  const L=PNOTES.filter(n=>n.project_id===id),canAdd=!NOEXT&&!(rt0&&rt0.arch),del=n=>n.user_id===S.user||isAdm()||isVor();
  const item=n=>{const u=n.user_id?uid(n.user_id):null,mine=n.user_id===S.user;
    if(S.nedit===n.id)return `<div class="note-i"><textarea id="ne-${n.id}" rows="4" maxlength="4000" style="width:100%">${esc(S.draft['ne:'+n.id]!==undefined?S.draft['ne:'+n.id]:n.body)}</textarea><div class="crow" style="justify-content:flex-end;margin-top:6px">${ib('nxedit','Abbrechen','x',{sm:1})}${ib('nupd','Speichern','check',{id:n.id,sm:1,cls:'pri'})}</div></div>`;
    return `<div class="note-i" style="border-top:1px solid var(--linie);padding:8px 0"><div class="crow" style="gap:8px;align-items:center">${n.user_id?av(n.user_id):''}<b>${n.user_id?esc(u?u.name:'Unbekannt'):'Frühere Notiz'}</b><span class="hint grow">${fmtTs(new Date(n.created_at))}${n.updated_at?' · bearbeitet':''}</span>${mine&&canAdd?`${ib('nedit','Bearbeiten','pencil',{id:n.id,sm:1})}`:''}${del(n)?`<button class="btn sm ghost" data-act="ndel" data-id="${n.id}" aria-label="Notiz löschen">${ic('trash',16)}</button>`:''}</div><div style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px">${esc(n.body)}</div></div>`};
  return `<div class="field">${L.length?'':'<p class="empty" style="margin:0">Noch keine Notizen.</p>'}${L.map(item).join('')}
  ${canAdd?`<div style="margin-top:8px"><textarea id="nn-${id}" data-in="note" data-id="${id}" rows="3" maxlength="4000" placeholder="Neue Notiz, z. B. Absprachen, Telefonnummern, Links." aria-label="Neue Notiz">${esc(S.draft['n:'+id]||'')}</textarea><div class="crow" style="justify-content:flex-end;margin-top:6px"><button class="btn sm pri" data-act="nadd" data-id="${id}">Notiz hinzufügen</button></div></div>`:''}</div>`}

const appUrl=()=>location.origin+location.pathname.replace(/index\.html$/,'');
function qrSvg(text){const q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:4,margin:4,scalable:true})}
function qrCard(){
  if(isGuest())return '';
  const u=appUrl();let svg='';try{svg=qrSvg(u)}catch(e){return ''}
  return `<section class="card qrcard"><h2 style="margin-bottom:10px">App weitergeben</h2><div class="qrwrap"><div class="qrbox" role="img" aria-label="QR-Code mit dem Link zur App">${svg}</div>
    <div class="qrtx"><p class="hint" style="margin:0 0 8px">Mit der Handy-Kamera scannen und öffnen. Dann im Browser „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ wählen. Danach anmelden oder registrieren, ein Admin schaltet neue Konten frei.</p>
    <div class="urlbox">${esc(u)}</div><div class="crow" style="justify-content:flex-start">${ib('copyurl','Link kopieren','copy')}${ib('shareurl','Link teilen','share')}${ib('printqr','QR-Code drucken','print')}</div></div></div></section>`;
}
const canDel=u=>u.id!==S.user&&(isAdm()||u.role!=='admin'),delBtn=u=>canDel(u)?ib('deluser','Mitglied löschen: '+u.name,'trash',{id:u.id,sm:1}):'';
function wishChips(p){const w=(p.group_wish||[]).map(i=>GROUPS.find(g=>g.id===i)).filter(Boolean);if(!w.length)return '';return `<div class="chips" style="margin-top:6px"><span class="hint">Gruppenwunsch (wird mit „Freigeben“ übernommen):</span>${w.map(g=>`<label class="chip" style="padding:4px 10px;cursor:pointer"><input type="checkbox" data-wg="${g.id}" checked> ${esc(g.name)}</label>`).join('')}</div>`}
const PUSHG=[['chat','Chat-Nachrichten','Neue Nachrichten in Einträgen, denen du folgst'],['zuord','Zuordnung','Du wirst zugeordnet, Beitrittsanfragen'],['faellig','Tagesübersicht','Nur Projektleitung: einmal am Tag, was noch fehlt'],['info','Dienst-Erinnerungen und Vereinsmitteilungen','Erinnerung am Vortag eines Dienstes, Rundschreiben']];
const ppOff=()=>{const r=(PP||[]).find(x=>x.user_id===S.user);return r?r.off||[]:[]};
function pushSet(){
  const op=S.gx.has('tog:pushset'),off=ppOff(),perm='Notification' in window?Notification.permission:'none';
  const st=!VAPID_PUBLIC?'Push ist für diese App nicht eingerichtet.':perm==='granted'?'Dieses Gerät erhält Hinweise.':perm==='denied'?'Auf diesem Gerät sind Hinweise im Browser gesperrt.':perm==='default'?'Auf diesem Gerät noch nicht erlaubt.':'Dieser Browser unterstützt keine Hinweise.';
  return `<section class="card"><button class="grp-h" data-act="xtog" data-id="pushset" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">Push-Einstellungen<small>Wer was mitbekommen will</small></span></button>${op?`<div class="stack" style="margin-top:8px"><p class="hint" style="margin:0">${st}${perm==='default'&&VAPID_PUBLIC?' <button class="btn sm" data-act="pushperm">Erlauben</button>':''}</p>${PP===null?'<p class="empty" style="margin:0">Zum Speichern bitte zuerst 32_push_einstellungen.sql ausführen.</p>':''}${PUSHG.map(g=>`<label class="chk" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-chg="pushpref" data-v="${g[0]}" ${off.includes(g[0])?'':'checked'} ${PP===null?'disabled':''}><span><b>${g[1]}</b><br><span class="hint">${g[2]}</span></span></label>`).join('')}<p class="hint" style="margin:0">Gilt nur für Hinweise aufs Handy. Die Liste unten bleibt vollständig.</p>${MOD_ON('entwurf')?'<p class="hint mneu" style="margin:0"><b>Nachtruhe:</b> Zwischen 21 und 8 Uhr kommen keine Hinweise aufs Handy. Sie werden um 8 Uhr nachgeholt.</p>':''}</div>`:''}</section>`;
}
const sDate=q=>q&&q.datum?new Date(q.datum+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'}):'';
const sWhen=q=>[sDate(q),q&&q.zeit?String(q.zeit).replace(/ Uhr$/,''):''].filter(Boolean).join(' · ');
const TYORD=['Schicht','Umfrage','Checkliste','Zu-/Absage'],TYN={'Schicht':'Schichten','Umfrage':'Umfragen','Checkliste':'Checklisten','Zu-/Absage':RSN(),'Folgen':'Folgen'};
const tIc=(k,z=18)=>k==='Termin-Aufgabe'?ic('calclock',z):k==='Schicht'?ic('clock',z):k==='Umfrage'?ic('list',z):k==='Checkliste'?ic('checks',z):k==='Folgen'?ic('bell',z):ic('users',z);
function notesSec(){
  if(MOD_ON('aktuell_ruhig'))return '';/*M152 Mitteilungen nicht mehr in Aktuell*/
  const l=NOTES.filter(x=>x.to===S.user);if(!l.length&&(MOD_ON('weniger')||!(MOD_ON('mitteilung_taste')&&canRoot()&&!isGuest())))return '';
  return `<section class="card"><div class="crow" style="margin-bottom:8px"><h2 style="margin:0">Mitteilungen ${l.filter(x=>!x.read).length?`<span class="pill rot">${l.filter(x=>!x.read).length} neu</span>`:''}</h2><div class="crow">${canRoot()&&!isGuest()&&!MOD_ON('weniger')?`<button class="btn sm pri" data-act="newbc">${ic('plus',16)}Neue Mitteilung</button>`:''}${l.some(x=>!x.read)?ib('readall','Alle als gelesen markieren','checks'):''}${l.some(x=>x.read)?ib('noteclear','Gelesene löschen','trash'):''}</div></div><div class="list">${l.length?l.map(x=>`<div class="crow" style="align-items:flex-start;gap:4px"><button class="note ${x.read?'':'unread'}" data-act="note" data-id="${x.id}" style="flex:1"><span class="ndot ${x.read?'r':''}"></span><span style="flex:1">${x.kind==='mitteilung'?`<span style="display:block;font-weight:${x.read?400:700}">${esc(x.title)}</span><span style="display:block;white-space:pre-wrap;overflow-wrap:anywhere;font-weight:400">${esc(x.text)}</span><span class="hint">${x.from&&uid(x.from)?'Von '+esc(uid(x.from).name)+' · ':''}${fmtTs(x.t)}</span>`:`<span style="display:block;font-weight:${x.read?400:600}">${esc(x.text)}</span><span class="hint">${fmtTs(x.t)}</span>`}</span></button><button class="btn sm ghost" data-act="notedel" data-id="${x.id}" aria-label="Mitteilung löschen" title="Löschen">${ic('trash',16)}</button></div>`).join(''):'<p class="empty">Keine Mitteilungen.</p>'}</div></section>`;
}
function greqSec(){
  if(!isAdm()||!GREQ.length)return '';
  const L=GREQ.filter(r=>uid(r.user_id)&&GROUPS.find(g=>g.id===r.group_id));if(!L.length)return '';
  return `<section class="card"><h2>Gruppenanfragen <span class="hint">${L.length}</span></h2><div class="list">${L.map(r=>{const g=GROUPS.find(z=>z.id===r.group_id);return `<div class="trow2"><span class="grow"><span class="t" style="display:block">${esc(uid(r.user_id).name)} möchte in die Gruppe „${esc(g.name)}“</span></span><span class="frbtn"><button class="btn sm pri" data-act="grpok" data-id="${g.id}" data-u="${r.user_id}">Bestätigen</button><button class="btn sm" data-act="grpno" data-id="${g.id}" data-u="${r.user_id}">Ablehnen</button></span></div>`}).join('')}</div></section>`;
}
function groupsSec(){
  if(isGuest())return '';
  const mine=GROUPS.filter(g=>g.is_all||GMEM.some(m=>m.group_id===g.id&&m.user_id===S.user)),others=GROUPS.filter(g=>!mine.includes(g));
  const asked=g=>GREQ.some(r=>r.group_id===g.id&&r.user_id===S.user),op=S.gx.has('tog:grpmore');
  return `<section class="card"><h2>Meine Gruppen <span class="hint">${mine.length}</span></h2><p class="hint" style="margin:0 0 8px">Gruppen geben Zugriff auf Veranstaltungen. Beitritte bestätigt der Admin.</p><div class="list">${mine.map(g=>`<div class="trow2"><span class="grow t">${esc(g.name)}</span>${g.is_all?'<span class="hint">automatisch</span>':`<button class="btn sm" data-act="grpleave" data-id="${g.id}">Austreten</button>`}</div>`).join('')||'<p class="empty">Du bist in keiner Gruppe.</p>'}</div>
  ${others.length?`<button class="grp-h" style="margin-top:12px" data-act="xtog" data-id="grpmore" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">Weitere Gruppen<small>${others.length} zur Auswahl${others.some(asked)?' · Anfrage läuft':''}</small></span></button>${op?`<div class="list">${others.map(g=>`<div class="trow2"><span class="grow t">${esc(g.name)}</span>${asked(g)?`<span class="pill gelb">Angefragt</span><button class="btn sm" data-act="grpreqdel" data-id="${g.id}">Zurückziehen</button>`:`<button class="btn sm pri" data-act="grpreq" data-id="${g.id}">Beitritt anfragen</button>`}</div>`).join('')}</div>`:''}`:''}</section>`;
}
function zugangSec(){const ml=S.gx.has('tog:zd:mail'),pw=S.gx.has('tog:zd:pw');
  const inp=(id,lab,t,ac,x='')=>`<div class="field"><label for="${id}">${lab}</label>${t==='password'?`<div class="pwrow"><input type="password" id="${id}" name="${id.replace('zd-','')}" data-in="gen" value="${dv(id)}" autocomplete="${ac}" required ${x}><button class="btn sm" type="button" data-pwtog="1" aria-pressed="false" aria-label="Passwort anzeigen">Anzeigen</button></div>`:`<input type="${t}" id="${id}" name="${id.replace('zd-','')}" data-in="gen" value="${dv(id)}" autocomplete="${ac}" required ${x}>`}</div>`;
  const tb=(k,on)=>`<button class="btn sm" data-act="xtog" data-id="zd:${k}" aria-expanded="${on}">${on?'Abbrechen':'Ändern'}</button>`;
  return `<section class="card mneu" id="zugang"><h2>Zugangsdaten</h2><div class="list">
  <div class="trow2"><div class="grow"><div class="t">E-Mail</div><div class="p">${esc(S.email||'–')}</div></div>${tb('mail',ml)}</div>
  ${ml?`<form data-form="kmail" class="stack" style="margin:4px 0 10px">${inp('zd-email','Neue E-Mail','email','email')}${inp('zd-email2','Neue E-Mail wiederholen','email','off')}<p class="zdh" style="margin:0;font-size:13px;color:var(--text2)">Ab sofort meldest du dich mit der neuen Adresse an. Prüfe sie gut.</p><p class="fmsg" role="status" aria-live="polite"></p><button class="btn pri" type="submit">E-Mail speichern</button></form>`:''}
  <div class="trow2"><div class="grow"><div class="t">Passwort</div><div class="p">••••••••</div></div>${tb('pw',pw)}</div>
  ${pw?`<form data-form="kpw" class="stack" style="margin:4px 0 10px">${inp('zd-password','Neues Passwort (mindestens 8 Zeichen)','password','new-password','minlength="8"')}${inp('zd-password2','Neues Passwort wiederholen','password','new-password','minlength="8"')}<p class="fmsg" role="status" aria-live="polite"></p><button class="btn pri" type="submit">Passwort speichern</button></form>`:''}
  </div>${S.zdOk?`<p class="zdh" role="status" style="margin:8px 0 0;font-size:13px;font-weight:600">${esc(S.zdOk)}</p>`:''}</section>`}
function konto(){
  return `<div class="page"><div class="page-head"><div><h1>Konto</h1><p class="sub">${esc(me().name)} · ${esc(ROLES[role()]||'')}</p></div></div>
  ${groupsSec()}${zugangSec()}${pushSet()}${qrCard()}
  ${MOD_ON('kontostil')?`<section class="card kfoot"><div class="kf1"><span class="grow">Angemeldet als <b>${esc(me().name)}</b><span class="hint" style="display:block">${esc(ROLES[role()]||'')} · ${isAdm()?`<button class="lnk" data-act="changelog">Version ${APP_VERSION}</button>`:`Version ${APP_VERSION}`}${MOD_ON('info_link')?` · <a class="lnk" href="hilfe/${['admin','vorstand','projektleiter'].includes(role())?'leitung':'mitglied'}.html" target="_blank" rel="noopener">Info</a>`:''}</span></span><button class="btn" data-act="logout">Abmelden</button></div><button class="kdel" data-act="delself">${ic('trash',14)}Mein Konto löschen</button></section>`:`<section class="card"><h2>Angemeldet</h2><p class="hint" style="margin:0 0 10px">Angemeldet als <b>${esc(me().name)}</b> · ${esc(ROLES[role()]||'')} · ${isAdm()?`<button class="lnk" data-act="changelog">Version ${APP_VERSION}</button>`:`Version ${APP_VERSION}`}${MOD_ON('info_link')?` · <a class="lnk" href="hilfe/${['admin','vorstand','projektleiter'].includes(role())?'leitung':'mitglied'}.html" target="_blank" rel="noopener">Info</a>`:''}</p><button class="btn" data-act="logout">Abmelden</button></section>
  <section class="card"><h2>Konto löschen</h2><p class="hint" style="margin:0 0 10px">Du kannst dein Konto samt deinen Zusagen, Schichten und Nachrichten endgültig löschen.</p><button class="btn" data-act="delself" style="border-color:var(--rot);color:var(--rot)">${ic('trash',16)} Mein Konto löschen</button></section>`}</div>`;
}
function grpBody(){return `<p class="hint" style="margin:0 0 8px">Eine Gruppe (z. B. Garde, Technik) gibt ihren Mitgliedern Zugriff auf Veranstaltungen. Zugewiesen wird sie in der Veranstaltung unter „Zugriff und Sichtbarkeit“. Mitteilungen bekommt man dadurch nicht, dafür gibt es „Folgen“.</p>
   ${GROUPS.map(g=>{const ms=GMEM.filter(m=>m.group_id===g.id).map(m=>m.user_id).filter(u=>uid(u)),ed=S.gx.has('tog:ge:'+g.id)&&!g.is_all;return `<div class="field" style="border-top:1px solid var(--linie);padding-top:10px"><div class="crow"><b class="grow">${esc(g.name)}</b>${g.is_all?'<span class="hint">automatisch</span>':`<button class="rbtn sm" data-act="xtog" data-id="ge:${g.id}" aria-expanded="${ed}" title="Bearbeiten" aria-label="Gruppe bearbeiten">${ic('pencil',16)}</button>`}</div><div class="chips">${ms.map(u=>`<span class="chip">${av(u)}${esc(uid(u).name)}${ed?`<button data-act="gmdel" data-id="${g.id}" data-u="${u}" aria-label="${esc(uid(u).name)} entfernen">${ic('x',14)}</button>`:''}</span>`).join('')||'<span class="hint">noch niemand</span>'}</div>${g.is_all?'<p class="hint" style="margin:6px 0 0">Alle aktiven Mitglieder außer Gästen, wird automatisch gepflegt.</p>':''}${ed?`<div class="medit" style="padding-left:0"><label class="hint" style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-chg="grpreg" data-id="${g.id}" ${g.registrable?'checked':''}> Bei Registrierung wählbar</label><select data-chg="gmadd" data-id="${g.id}" aria-label="Person zur Gruppe ${esc(g.name)} hinzufügen"><option value="">Person hinzufügen …</option>${USERS.filter(u=>!ms.includes(u.id)&&u.role!=='gast').map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select><button class="btn sm ghost edel" data-act="grpdel" data-id="${g.id}">${ic('trash',16)}Gruppe löschen</button></div>`:''}</div>`}).join('')}
   <div class="addrow" style="margin-top:10px"><input type="text" id="grp-new" data-in="gen" value="${dv('grp-new')}" placeholder="Neue Gruppe, z. B. Garde" autocomplete="off"><button class="btn sm pri" data-act="grpadd">Gruppe anlegen</button></div>`}
function plGroups(){return `<div class="page"><div class="page-head"><div><h1>Gruppen</h1><p class="sub">Als Projektleiter kannst du Gruppen anlegen, Mitglieder zuordnen und Gruppen löschen.</p></div></div><section class="card">${grpBody()}</section></div>`}
function admin(){
  if(isPLG())return plGroups();
  const cnt=u=>NODES.filter(x=>x.owners.includes(u.id)&&x.status!=='erledigt').length;
  const A=isAdm();
  const roleCell=u=>A&&u.id!==S.user?`<select data-chg="role" data-id="${u.id}" aria-label="Rolle von ${esc(u.name)}">${Object.keys(ROLES).map(r=>`<option value="${r}" ${u.role===r?'selected':''}>${ROLES[r]}</option>`).join('')}</select>`:`<span class="pill ${u.role==='admin'?'blau':''}">${ROLES[u.role]||u.role}</span>`;
  const gastCell=u=>u.role!=='gast'?'':A?`<label class="hint" style="display:flex;align-items:center;gap:6px">Gast bis<input type="date" data-chg="gastbis" data-id="${u.id}" value="${u.gast_bis||''}" style="width:auto"></label>`:`<span class="pill">Gast bis ${u.gast_bis?fmt(u.gast_bis):'offen'}</span>`;
  const gabl=u=>u.role==='gast'&&u.gast_bis&&u.gast_bis<TODAY?'<span class="pill rot">abgelaufen</span>':'';
  return `<div class="page"><div class="page-head"><div><h1>Mitglieder</h1><p class="sub">Registrierungen freigeben${A?', Rollen und Gruppen verwalten':' und Gruppen pflegen'}. Version ${APP_VERSION}${isAdm()?` · <button class="btn sm ghost" data-act="changelog" style="padding:0 6px">Was ist neu?</button>`:''}</p></div></div>
  <section class="card"><h2>Wartet auf Freigabe <span class="hint">${PENDING.length}</span></h2><div class="list">${PENDING.length?PENDING.map(p=>`<div class="trow2"><div class="grow"><div class="t">${esc(p.name)}</div><div class="p">${A&&p.email?esc(p.email)+' · ':''}registriert am ${fmt(iso(new Date(p.created_at)))}</div>${wishChips(p)}</div><button class="btn sm pri" data-act="approve" data-id="${p.id}">Freigeben</button><button class="btn sm" data-act="reject" data-id="${p.id}">Ablehnen</button>${delBtn(p)}</div>`).join(''):'<p class="empty">Keine offenen Registrierungen.</p>'}</div></section>
  ${xsec('adm','aktiv','Aktive Mitglieder',USERS.length,false,`<p class="hint" style="margin:0 0 8px">Admin: verwaltet Rollen, Technik und Sicherung. Vorstand: gibt frei, sperrt und sieht geschlossene Projekte. Projektleiter: legt eigene Veranstaltungen an. Gast: nur in eingeladenen Projekten, mit Ablaufdatum.</p><div class="crow" style="margin-bottom:6px"><span class="hint">Sortierung</span><span class="seg"><button data-act="msort" data-v="name" ${(S.msort||'name')==='name'?'aria-pressed="true" class="on"':''}>Name</button><button data-act="msort" data-v="desc" ${S.msort==='desc'?'aria-pressed="true" class="on"':''} title="Zuletzt aktiv zuerst">Aktivität ↓</button><button data-act="msort" data-v="asc" ${S.msort==='asc'?'aria-pressed="true" class="on"':''} title="Am längsten inaktiv zuerst">Aktivität ↑</button></span></div><div class="list">${msorted().map(u=>`<div class="trow2 mrow" style="flex-wrap:nowrap">${av(u.id)}<div class="grow"><div class="t">${esc(u.name)}</div><div class="p">${u.last_active?'aktiv '+fmtTs(new Date(u.last_active)):'noch nie aktiv'}</div>${A&&u.email?`<div class="p">${esc(u.email)}</div>`:''}</div><button class="rbtn sm" data-act="xtog" data-id="mu:${u.id}" aria-expanded="${S.gx.has('tog:mu:'+u.id)}" title="Bearbeiten" aria-label="Bearbeiten">${ic('pencil',16)}</button>${S.gx.has('tog:mu:'+u.id)?`<div class="medit">${gabl(u)}${gastCell(u)}${roleCell(u)}<span class="pill">${cnt(u)} offene Aufgaben</span>${A?`${ib('preview','Rechte-Vorschau','eye',{id:u.id,sm:1})}`:''}${(u.id===S.user||u.role==='admin')?'':`<button class="btn sm" data-act="reject" data-id="${u.id}">Sperren</button>`}${delBtn(u)}</div>`:''}</div>`).join('')}</div>`)}
  ${BLOCKED.length?`<section class="card"><h2>Gesperrt <span class="hint">${BLOCKED.length}</span></h2><div class="list">${BLOCKED.map(p=>`<div class="trow2"><div class="grow"><div class="t">${esc(p.name)}</div>${A?`<div class="p">${esc(p.email||'')}</div>`:''}</div><button class="btn sm pri" data-act="approve" data-id="${p.id}">Wieder freigeben</button>${delBtn(p)}</div>`).join('')}</div></section>`:''}
  ${MOD_ON('kontostil')?'':(A?dbSec():'')}
  ${xsec('adm','grp','Gruppen',GROUPS.length,false,grpBody())}
  ${MOD_ON('kontostil')?`<section class="card mweit"><h2>Verlauf und Sicherung</h2><div class="list"><div class="trow2"><div class="grow"><div class="t">Verlauf der Personen</div><div class="p">Wer wann freigegeben, gesperrt oder umgestuft wurde</div></div><button class="rbtn" data-act="perslog" title="Verlauf anzeigen" aria-label="Verlauf anzeigen">${ic('clock',18)}</button></div>${A?`<div class="trow2"><div class="grow"><div class="t">Export als Datei</div><div class="p">Alles, was dieses Konto sehen darf, ohne Chat und Dateien. Vollständig: <code>select public.backup_all();</code></div></div><button class="btn sm" data-act="export">Laden</button></div>`:''}</div></section>${A?dbSec():''}`:`<section class="card"><h2>Verlauf der Personen</h2><p class="hint" style="margin:0 0 8px">Wer wurde wann freigegeben, gesperrt oder bekam eine andere Rolle. Auch Änderungen direkt in der Datenbank erscheinen hier.</p>${ib('perslog','Verlauf anzeigen','clock')}</section>
  ${A?`<section class="card"><h2>Sicherung</h2><p class="hint" style="margin:0 0 8px">Der Export enthält alles, was dieses Konto sehen darf (Projekte, Zuordnungen, Gruppen, Zusagen), ohne Chat-Nachrichten und Dateien. Geheime Projekte stehen nur drin, wenn du Mitglied bist. Die vollständige Sicherung läuft über die Datenbank: im Supabase SQL Editor <code>select public.backup_all();</code> ausführen und das Ergebnis speichern. Zusätzlich empfehlen sich die automatischen Backups im Supabase-Dashboard (Database, Backups).</p><button class="btn sm" data-act="export">Export als Datei laden</button></section>`:''}`}</div>`;
}

const descIds=id=>[id,...kids(id).flatMap(c=>descIds(c.id))];
function modal(){
  if(!S.modal)return '';
  if(S.modal.anf&&typeof anfModal==='function')return anfModal();
  if(S.modal.tm&&typeof tmForm==='function')return tmForm();if(S.modal.tmlist&&typeof tmListModal==='function')return tmListModal();
  if(S.modal.log)return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<h2 id="mt">Was ist neu? · Version ${APP_VERSION}</h2>${CHANGELOG.map(c=>`<div class="field"><b>${c[0]}</b><p style="margin:2px 0 0">${esc(c[1])}</p></div>`).join('')}<p class="hint" style="margin:0">Datenbank-Version: ${esc(SCHEMA||'unbekannt')}. Die vorherige Version bleibt bei Netlify unter „Deploys“ erhalten und kann dort mit „Publish deploy“ wieder aktiv gesetzt werden.</p></div></div>`;
  if(S.modal.hist!==undefined||S.modal.persons){const L=S.AUD,canRev=n=>n&&!isGuest()&&!roFor(n.id);
    return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" style="max-width:640px">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<h2 id="mt">${S.modal.persons?'Verlauf der Personen':'Änderungsverlauf'}</h2>
    ${L===null?'<p class="empty">Lade …</p>':L.length?`<div class="list" style="max-height:60vh;overflow:auto">${L.map(r=>{const u=r.user_id?uid(r.user_id):null,n=r.project_id?node(r.project_id):null;
      const rev=(r.entity==='projekt'&&r.action==='UPDATE'&&canRev(n))?`<button class="btn sm" data-act="revert" data-id="${r.id}">Zurücksetzen</button>`:'';
      return `<div class="trow2"><div class="grow"><div class="t">${esc(r.summary)}</div><div class="p">${fmtTs(new Date(r.at))} · ${r.user_id?esc(u?u.name:'Unbekannt'):'Datenbank'}</div></div>${rev}</div>`}).join('')}</div>`:'<p class="empty">Noch keine Einträge.</p>'}
    <p class="hint" style="margin:0">Der Verlauf wird ein Jahr aufbewahrt. „Zurücksetzen“ stellt die damals geänderten Felder auf den früheren Wert.</p>
    </div></div>`}
  if(S.modal.prev){const R=S.modal.rows,p=uid(S.modal.prev);
    return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" style="max-width:640px">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<h2 id="mt">Rechte-Vorschau: ${esc(p?p.name:'')}</h2>
    <p class="hint" style="margin:0">Zeigt, was diese Person sieht, ohne Inhalte. Geheime Projekte erscheinen ohne Titel, wenn du selbst nicht Mitglied bist.</p>
    ${R?`<div class="list" style="max-height:55vh;overflow:auto">${R.map(r=>`<div class="trow2"><div class="grow"><div class="t">${esc(r.title)}</div><div class="p">${VISL[r.visibility]||r.visibility}</div></div><span class="pill ${r.sees_content?'gut':r.level==='unsichtbar'?'':'gelb'}">${esc(r.level)}</span></div>`).join('')}</div>`:'<p class="empty">Lade …</p>'}
    </div></div>`}
  if(S.modal.copy){const x=node(S.modal.copy),ex=new Set(descIds(x.id)),n=ex.size;
    const opts=NODES.filter(y=>!ex.has(y.id)).map(y=>`<option value="${y.id}" ${y.id===x.parent?'selected':''}>${'— '.repeat(depth(y.id))}${esc(y.title)}</option>`).join('');
    return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
   <h2 id="mt">Projekt kopieren</h2>
   <div class="field"><label for="cp-title">Titel der Kopie</label><input type="text" id="cp-title" value="${esc(x.title)} (Kopie)" autocomplete="off"></div>
   <div class="field"><label for="cp-parent">Einfügen unter</label><select id="cp-parent">${canRoot()?`<option value="" ${x.parent?'':'selected'}>Neue Veranstaltung (oberste Ebene)</option>`:''}${opts}</select></div>
   ${MOD_ON('notes')?`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="cp-notes"> Notizen mitkopieren</label>`:''}
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="cp-shifts" checked> Schichtpläne mitkopieren (ohne Eintragungen)</label>
   ${MOD_ON('suggest')&&[...ex].some(i=>node(i)&&node(i).owners.length)?`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="cp-own" checked> Bisherige Verantwortliche vorschlagen (sie müssen zusagen)</label>`:''}
   <div class="field"><label for="cp-dates">Termine</label><select id="cp-dates"><option value="keep">Unverändert übernehmen</option><option value="year">Um 1 Jahr nach hinten verschieben</option><option value="none">Alle Termine weglassen</option></select></div>
   <p class="hint" style="margin:0">Kopiert werden ${n} ${n===1?'Eintrag':'Einträge'} mit Titel, Beschreibung und Struktur. Nicht kopiert werden Zuordnungen, Chat-Nachrichten, Dateien und der Status (Notizen nur, wenn du sie ankreuzt): alles beginnt wieder auf „Offen“. Bei verschobenen Terminen ändern sich die Wochentage, bitte prüfen.</p>
   <div class="err" id="cp-err"></div>
   <div class="crow" style="justify-content:flex-end"><button class="btn pri" data-act="docopy" data-id="${x.id}">Kopieren</button></div></div></div>`}
  if(S.modal.bc){const sel=S.modal.sel||[];
    return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
   <h2 id="mt">Neue Mitteilung</h2>
   <div class="field"><span class="lbl">An Gruppen</span>${GROUPS.length?GROUPS.map(g=>{const n=GMEM.filter(m=>m.group_id===g.id&&uid(m.user_id)).length;return `<label class="chk"><input type="checkbox" data-chg="bcgrp" data-id="${g.id}" ${sel.includes(g.id)?'checked':''}> ${esc(g.name)} <span class="hint">${n} ${n===1?'Person':'Personen'}</span></label>`}).join(''):'<p class="empty">Noch keine Gruppen.</p>'}</div>
   <div class="field"><label for="bc-title">Betreff</label><input type="text" id="bc-title" maxlength="120" autocomplete="off" value="${esc(S.modal.title||'')}"></div>
   <div class="field"><label for="bc-text">Text</label><textarea id="bc-text" rows="5" maxlength="2000">${esc(S.modal.text||'')}</textarea></div>
   <p class="hint" style="margin:0">Die Nachricht erscheint bei allen Mitgliedern der gewählten Gruppen unter Mitteilungen. Du selbst bekommst sie nicht.</p>
   <div class="err" id="bc-err"></div>
   <div class="crow" style="justify-content:flex-end"><button class="btn pri" data-act="dobc">Senden</button></div></div></div>`}
  if(S.modal.rename){const x=node(S.modal.rename);return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
   <h2 id="mt">Umbenennen</h2>
   <div class="field"><label for="rn-title">Neuer Titel</label><input type="text" id="rn-title" value="${esc(x.title)}" autocomplete="off"></div>
   <div class="err" id="rn-err"></div>
   <div class="crow" style="justify-content:flex-end"><button class="btn pri" data-act="dorename" data-id="${x.id}">Speichern</button></div></div></div>`}
  const par=S.modal.parent||'';
  const opts=NODES.filter(x=>x.id===par||mayR(x.id,'add')).map(x=>`<option value="${x.id}" ${x.id===par?'selected':''}>${'— '.repeat(depth(x.id))}${esc(x.title)}</option>`).join('');
  return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
   <h2 id="mt">Neues Projekt anlegen</h2>
   <div class="field"><label for="np-title">Titel</label><input type="text" id="np-title" placeholder="z. B. Kinderschminken am Sommerfest" autocomplete="off"></div>
   <div class="field" id="np-multi-f"${par?'':' hidden'}><label for="np-multi">Weitere Einträge (optional, eine Zeile pro Eintrag, keine Beschreibung)</label><textarea id="np-multi" rows="3" placeholder="Zum Beispiel eine Liste aus Mail oder Notizen einfügen. Aufzählungszeichen und Nummern werden entfernt."></textarea><span class="hint">Alle Einträge bekommen denselben Zeitraum und dieselben Personen. Nur unter einem bestehenden Eintrag möglich.</span></div>
   <div class="field"><label for="np-parent">Gehört zu</label><select id="np-parent" data-chg="nppar">${canRoot()?'<option value="">Neue Veranstaltung (oberste Ebene)</option>':'<option value="" disabled selected>Bitte wählen …</option>'}${opts}</select></div>
   ${canRoot()?`<div class="field"><label for="np-vis">Sichtbarkeit (gilt für neue Veranstaltungen)</label><select id="np-vis"><option value="offen">Offen: alle sehen und bearbeiten</option><option value="geschlossen">Geschlossen: alle sehen Titel, Inhalt nur Mitglieder</option><option value="geheim">Geheim: nur Mitglieder sehen es</option></select></div>`:''}
   <div class="field" id="np-off-f"${par?'':' hidden'}><span class="lbl">Termin</span>${MOD_ON('zeitraum_eigen')?omodeSel('np-omode',false,'data-chg="npomode"')+`<div class="addrow" id="np-own-f" hidden><div style="flex:1"><label for="np-ostart" class="hint">Beginn</label><input type="date" id="np-ostart"></div><div style="flex:1"><label for="np-odue" class="hint">Ende</label><input type="date" id="np-odue"></div></div>`:''}<div class="addrow" id="np-abst-f"><div style="flex:1"><label for="np-offn" class="hint">Abstand in Tagen (optional)</label><input type="number" min="0" max="3650" inputmode="numeric" id="np-offn" placeholder="z. B. 14" value="${MOD_ON('termin_erben')&&par&&inhOff(par)!=null?Math.abs(inhOff(par)):''}"></div><div style="flex:1"><label for="np-offd" class="hint">Vor oder nach dem Start</label><select id="np-offd"><option value="vor">Tage vor dem Start</option><option value="nach" ${MOD_ON('termin_erben')&&par&&inhOff(par)>=0?'selected':''}>Tage nach dem Start</option></select></div></div><span class="hint" id="np-abst-h">${MOD_ON('zeitraum_eigen')?'Abstand zum Start der Veranstaltung, wandert mit.':'Unteraufgaben haben kein eigenes Datum, nur einen Abstand zum Start der Veranstaltung.'}${MOD_ON('termin_erben')?' Vorgabe ist der Termin des Eintrags darüber.':''}</span>${MOD_ON('zeitraum_eigen')?'<span class="hint" id="np-own-h" hidden>Festes Datum, bleibt stehen, wenn die Veranstaltung verschoben wird. Beginn oder Ende darf leer bleiben.</span>':''}</div>
   <div class="meta" id="np-dt-f"${par?' hidden':''}><div class="field"><label for="np-start">Von</label><input type="date" id="np-start" data-chg="npfill" data-to="np-due" value="${(S.modal.pre||{}).start||''}"></div><div class="field"><label for="np-due">Bis</label><input type="date" id="np-due" value="${(S.modal.pre||{}).due||''}"></div></div>
   <p class="hint" id="np-dt-h"${par?' hidden':''} style="margin:-6px 0 0">Für einen einzelnen Tag nur ein Feld ausfüllen.</p>
   ${MOD_ON('leerweg')&&!canRoot()?'':`<div class="field"><span class="lbl">Personen zuordnen</span>${MOD_ON('leerweg')?`<input type="search" class="npsrch" placeholder="Name suchen …" aria-label="Name suchen" oninput="const q=this.value.toLowerCase();this.nextElementSibling.querySelectorAll('label').forEach(l=>l.style.display=l.textContent.toLowerCase().includes(q)?'':'none')">`:''}<div class="checks">${USERS.map(u=>`<label><input type="checkbox" id="np-u-${u.id}">${esc(u.name)}</label>`).join('')}</div><p class="hint" style="margin:6px 0 0">Ohne Auswahl bleibt der Eintrag unbesetzt, und jemand kann ihn später übernehmen. Bei einer Veranstaltung werden die Gewählten Mitglieder, sonst Verantwortliche, und du wirst bei einer Veranstaltung automatisch Leitung. Gewählte bekommen eine Mitteilung.</p></div>`}
   <div class="err" id="np-err">${esc(S.err)}</div>
   <div class="crow" style="justify-content:flex-end"><button class="btn pri" data-act="create">Anlegen</button></div></div></div>`;
}

function sugCard(id){
  const L=SUGG.filter(z=>z.project_id===id);if(!L.length||isGuest())return '';
  const mine=L.find(z=>z.user_id===S.user),others=L.filter(z=>z.user_id!==S.user);
  return (mine?`<div class="banner" style="margin:8px 0"><b>Vorschlag:</b> Du warst im Vorjahr${mine.from_title?' bei „'+esc(mine.from_title)+'“':''} verantwortlich. Wieder übernehmen? <span class="crow" style="display:inline-flex;gap:6px;margin-left:6px"><button class="btn sm pri" data-act="sugy" data-id="${id}">Ja, übernehmen</button><button class="btn sm" data-act="sugn" data-id="${id}">Nein danke</button></span></div>`:'')
   +(others.length?`<div class="hint" style="margin:4px 0">Vorgeschlagen aus dem Vorjahr, Zusage steht aus: ${others.map(z=>esc(uid(z.user_id)?uid(z.user_id).name:'?')).join(', ')}</div>`:'');
}
const staleNode=id=>anc(id).some(a=>a.status==='erledigt'||(a.due&&diff(a.due)<=-2));
function openItems(withFree){
  const L=[],u=S.user,g=isGuest(),hid=hidSet();
  const inGrp=r=>!g&&PGRP.some(q=>q.project_id===r.id&&GMEM.some(m=>m.group_id===q.group_id&&m.user_id===u));
  NODES.forEach(x=>{const r=rootOf(x.id);if(!r||r.arch||x.arch||staleNode(x.id))return;
    const part=anc(x.id).some(a=>a.members.includes(u)||a.owners.includes(u))||inGrp(r);
    if(withFree&&!g&&x.parent&&isLeaf(x)&&!x.owners.length&&x.status!=='erledigt'&&pub(x)&&!hid.has(x.id)&&(part||memberOfRoot(r)))L.push({n:x.id,k:'Frei',tx:x.title});
    if(!g&&SUGG.some(z=>z.project_id===x.id&&z.user_id===u))L.push({n:x.id,k:'Vorschlag',tx:'Wieder verantwortlich übernehmen?'+(SUGG.find(z=>z.project_id===x.id&&z.user_id===u).from_title?' (Vorjahr: '+SUGG.find(z=>z.project_id===x.id&&z.user_id===u).from_title+')':'')});
    if(!part)return;
    if(x.mods.has('rsvp'))rqOne(RQS.filter(q=>q.project_id===x.id&&!q.closed&&!RSVPS.some(r=>r.query_id===q.id&&r.user_id===u))).forEach(q=>L.push({n:x.id,k:'Zu-/Absage',i:q._ser?q._ser.join(','):q.id,tx:'Noch keine Antwort: '+q.title}));
    if(MOD_ON('serie_aktuell')&&x.mods.has('shifts'))shOpen(x,u).forEach(q=>L.push({n:x.id,k:'Schicht',_sh:1,i:q._ser?q._ser.join(','):q.id,tx:'Noch offen: '+q.title+(q._ser?' ('+q._ser.length+' Termine)':'')}));
    if(x.mods.has('polls'))POLLS.filter(q=>q.project_id===x.id&&!q.closed&&!VOTES.some(v=>v.poll_id===q.id&&v.user_id===u)).forEach(q=>L.push({n:x.id,k:'Umfrage',i:q.id,tx:q.question}));
  });
  return L;
}
function tomorrowHTML(){
  if(NOEXT)return '';const t=addDays(TODAY,1),u=S.user,m=new Map();
  const ok=id=>{const x=node(id),r=x&&rootOf(id);if(!x||!r||r.arch||x.arch)return false;return (x.start||x.due||r.start||r.due)===t};
  const add=(id,tx)=>{if(ok(id))(m.get(id)||m.set(id,[]).get(id)).push(tx)};
  SIGNUPS.filter(z=>z.user_id===u).forEach(z=>{const q=SHIFTS.find(v=>v.id===z.shift_id);if(q)add(q.project_id,'Dienst: '+q.title+(sWhen(q)?' · '+sWhen(q):''))});
  CHECKS.filter(c=>c.done&&c.done_by===u).forEach(c=>add(c.project_id,'Checkliste: '+c.text));
  if(!m.size)return '';
  return `<section class="card"><h2>Morgen für dich <span class="hint">${m.size}</span></h2><div class="list">${[...m.entries()].map(([id,l])=>{const nd=node(id),mid=anc(id).slice(1).map(a=>a.title).join(' › ');return `<button class="trow2 actrow" data-act="open" data-id="${id}"><span class="pill gelb">Morgen</span><span class="grow"><span class="t" style="display:block">${esc(nd.title)}</span><span class="p" style="display:block">${esc(l.join(' · '))}${mid?' · '+esc(mid):''}</span></span></button>`}).join('')}</div></section>`}
function openHTML(){
  const L=NOEXT?[]:openItems(true);if(!L.length)return '';
  const by={};L.forEach(x=>{const r=rootOf(x.n);(by[r.id]=by[r.id]||[]).push(x)});
  const evs=NODES.filter(x=>!x.parent&&by[x.id]).sort((a,b)=>(a.start||a.due||'9').localeCompare(b.start||b.due||'9'));
  return `<section class="card"><h2>Offene Anfragen <span class="hint">${L.length}</span></h2>`
   +evs.map(e=>{const key='open:'+e.id,op=S.xm.has(key)?S.xm.get(key):false;XOP[key]=op;
    return `<div class="grp"><button class="grp-h" style="border-left:6px solid ${evColor(e.id)}" data-act="xtog" data-id="${key}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">${esc(e.title)}</span><span class="pill rot">${by[e.id].length}</span></button>`
   +(op?by[e.id].sort((a,b)=>pathText(a.n).localeCompare(pathText(b.n))).map(x=>{const nd=node(x.n),mid=anc(x.n).slice(1).map(a=>a.title).join(' › ');
     return `<button class="trow2 actrow" ${anfR(x)}><span class="tpill" title="${x.k}">${tIc(x.k,18)}</span><span class="grow"><span class="t" style="display:block">${esc(x.tx)}</span><span class="p" style="display:block">${esc(mid||(x.k==='Frei'?'Ohne Verantwortliche':nd.title))}</span></span>${nd.start||nd.due?`<span class="pill">${rangeText(nd)}</span>`:''}</button>`}).join(''):'')+'</div>'}).join('')+'</section>';
}
const FACE={ja:['var(--gut)','M8 14.5c1 2 2.5 3 4 3s3-1 4-3','Zugesagt'],vielleicht:['#d9a400','M8.5 15.5h7','Unentschlossen'],nein:['var(--rot)','M8 17c1-2 2.5-3 4-3s3 1 4 3','Abgesagt']};
const face=(a,z=26)=>{const f=FACE[a];return f?`<svg class="face" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="${f[0]}" stroke-width="2" stroke-linecap="round" role="img" aria-label="${f[2]}"><circle cx="12" cy="12" r="10" fill="${f[0]}" fill-opacity=".15"/><circle cx="9" cy="9.5" r=".6" fill="${f[0]}"/><circle cx="15" cy="9.5" r=".6" fill="${f[0]}"/><path d="${f[1]}"/></svg>`:''};
function acts(){
  const L=[],ANS={ja:'Ja',vielleicht:'Vielleicht',nein:'Nein'};
  RSVPS.filter(r=>r.user_id===S.user&&node(r.project_id)).forEach(r=>L.push({n:r.project_id,k:'Zu-/Absage',sm:r.answer,tx:((RQS.find(q=>q.id===r.query_id)||{}).title||'Zu-/Absage')+' · '+(ANS[r.answer]||r.answer),t:r.updated_at}));
  SIGNUPS.filter(z=>z.user_id===S.user).forEach(z=>{const s=SHIFTS.find(q=>q.id===z.shift_id);if(s&&node(s.project_id))L.push({n:s.project_id,k:'Schicht',tx:s.title,dt:sWhen(s),dd:s.datum||'',t:z.created_at})});
  CHECKS.filter(c=>c.done&&c.done_by===S.user&&node(c.project_id)).forEach(c=>L.push({n:c.project_id,k:'Checkliste',tx:c.text+((CKL.find(l=>l.id===c.list_id)||{}).title?' · '+CKL.find(l=>l.id===c.list_id).title:''),t:c.done_at}));
  const pv={};VOTES.filter(v=>v.user_id===S.user).forEach(v=>{(pv[v.poll_id]=pv[v.poll_id]||[]).push(v)});
  Object.keys(pv).forEach(pid=>{const q=POLLS.find(z=>z.id===pid);if(!q||!node(q.project_id))return;
    L.push({n:q.project_id,k:'Umfrage',tx:q.question+' → '+pv[pid].map(v=>(OPTS.find(o=>o.id===v.option_id)||{}).text||'?').join(', '),t:pv[pid][0].created_at})});
  let NE=[];if(MOD_ON('beteiligung_nein')){NOS.filter(z=>z.user_id===S.user).forEach(z=>{const s=SHIFTS.find(q=>q.id===z.shift_id);if(s&&node(s.project_id))L.push({n:s.project_id,k:'Schicht',sm:'nein',tx:s.title+' · Nein',dt:sWhen(s),dd:s.datum||'',t:z.created_at})});
    NE=L.filter(x=>x.sm==='nein'&&(()=>{const r=node(x.n)&&rootOf(x.n);return r&&!r.arch&&!staleNode(x.n)})());for(let i=L.length-1;i>=0;i--)if(L[i].sm==='nein')L.splice(i,1)}
  const by={};L.filter(x=>{const r=node(x.n)&&rootOf(x.n);return r&&!r.arch&&!staleNode(x.n)}).forEach(x=>{(by[rootOf(x.n).id]=by[rootOf(x.n).id]||[]).push(x)});
  const evs=NODES.filter(x=>!x.parent).sort((a,b)=>(a.start||a.due||'9').localeCompare(b.start||b.due||'9'));
  const body=NOEXT?'<p class="empty">Bitte zuerst das Skript 05_erweiterungen.sql ausführen.</p>':L.length||NE.length?evs.filter(e=>by[e.id]).map(e=>{
    const g=by[e.id].sort((a,b)=>pathText(a.n).localeCompare(pathText(b.n))||String(b.t).localeCompare(String(a.t))),key='act:'+e.id,op=S.xm.has(key)?S.xm.get(key):false;XOP[key]=op;
    const JS={'Schicht':'shift','Umfrage':'poll','Checkliste':'check','Zu-/Absage':'rsvp'};
    const row=x=>{const nd=node(x.n),mid=anc(x.n).slice(1).map(a=>a.title).join(' › ');
      const dtx=x.dt?x.dt.split(' · '):null,d1=dtx?dtx[0]:(nd.start||nd.due?rangeText(nd):''),d2=dtx&&dtx[1]?dtx[1]:'';
      return `<button class="trow2 actrow" data-act="open" data-id="${x.n}" ${JS[x.k]?`data-jump="${JS[x.k]}"`:''}><span class="dtb"><b>${esc(d1||'–')}</b>${d2?`<small>${esc(d2)}</small>`:''}</span><span class="grow"><span class="t" style="display:block">${esc(x.tx)}</span>${mid?`<span class="p" style="display:block">${esc(mid)}</span>`:''}</span></button>`};
    const tyg=TYORD.map(k=>{const q=g.filter(x=>x.k===k).sort((a,b)=>(a.dd||'9').localeCompare(b.dd||'9'));return q.length?`<div class="tgh tgs">${tIc(k,16)}<span>${TYN[k]}</span><span class="hint">${q.length}</span></div>${q.map(row).join('')}`:''}).join('');
    return `<div class="grp"><button class="grp-h" style="border-left:6px solid ${evColor(e.id)}" data-act="xtog" data-id="${key}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">${esc(e.title)}</span><span class="pill">${g.length}</span></button>${op?tyg:''}</div>`}).join(''):'<p class="empty">Nichts zu tun.</p>';
  const neH=NE.length?(()=>{const op=S.gx.has('tog:actnein');return `<div class="grp nein"><button class="grp-h" data-act="xtog" data-id="actnein" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">Abgesagt</span><span class="pill">${NE.length}</span></button>${op?NE.sort((a,b)=>(a.dd||'9').localeCompare(b.dd||'9')).map(x=>{const mid=anc(x.n).slice(1).map(a=>a.title).join(' › ');return `<button class="trow2 actrow" data-act="open" data-id="${x.n}" data-jump="${x.k==='Schicht'?'shift':'rsvp'}"><span class="tpill" title="${esc(x.k)}">${tIc(x.k,18)}</span><span class="grow"><span class="t" style="display:block">${esc(x.tx)}${x.dt?' · '+esc(x.dt):''}</span>${mid?`<span class="p" style="display:block">${esc(mid)}</span>`:''}</span></button>`}).join(''):''}</div>`})():'';
  return `<div class="page"><div class="page-head"><div><h1>Meine Einträge</h1></div></div>${tomorrowHTML()}<section class="card"><div class="freelist" style="max-height:none">${(body+neH).trim()?body+neH:'<p class="empty">Du machst gerade bei nichts mit.</p>'}</div></section></div>`;
}

/*M109 Zeitraum aufteilen*/
const shMin=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?(+m[1])*60+(+m[2]):null};
const shHM=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const shDauer=m=>m<60?m+' min':Math.floor(m/60)+(m%60?':'+String(m%60).padStart(2,'0'):'')+' h';
function shSplit(z1,z2,d){const a=shMin(z1);let b=shMin(z2);if(a===null||b===null||!d)return null;if(b<=a)b+=1440;
  const k=Math.max(1,Math.min(48,Math.floor((b-a)/d))),r=[];for(let i=0;i<k;i++)r.push([shHM(a+i*d),shHM(i===k-1?b:a+(i+1)*d)]);return r}
function shTeilText(id){const g=k=>{const el=document.getElementById(k+id);return el?el.value:dv(k+id)};
  const L=shSplit(g('sh-z1-'),g('sh-z2-'),parseInt(g('sh-l-')||60));if(!L)return 'Bitte Beginn und Ende eintragen.';
  return `${L.length} ${L.length===1?'Dienst':'Dienste'}: `+L.map(z=>z[0]+'–'+z[1]).join(' · ')}
function shTeilUI(id){const on=!!S.draft['sh-a-'+id],cur=parseInt(dv('sh-l-'+id)||60),op=[];for(let m=15;m<=480;m+=15)op.push(`<option value="${m}" ${m===cur?'selected':''}>${shDauer(m)}</option>`);
  return `<div class="shrep"><label class="chk"><input type="checkbox" id="sh-a-${id}" data-in="gen" data-act="shrep" ${on?'checked':''}> Zeitraum aufteilen</label>${on?`<div class="addrow"><label for="sh-l-${id}" class="hint">Dauer je Dienst</label><select id="sh-l-${id}" data-in="gen" style="width:auto">${op.join('')}</select></div><span class="hint" id="sh-p-${id}">${esc(shTeilText(id))}</span><span class="hint">Beginn und Ende oben gelten als Zeitraum. Die Restzeit geht an den letzten Dienst. Ende vor Beginn heißt: bis zum nächsten Tag.</span>`:''}</div>`}
document.addEventListener('input',e=>{const m=/^sh-(z1|z2|l)-(.+)$/.exec(e.target.id||'');if(!m)return;const p=document.getElementById('sh-p-'+m[2]);if(p)p.textContent=shTeilText(m[2])});

/*M110 Termin vom Eintrag darüber übernehmen*/
function inhOff(id){let x=node(id),n=0;while(x&&n++<50){if(!x.parent)return (x.start||x.due)?0:null;if(x.off!=null)return x.off;const rd=rootDate(x.id),d=x.due||x.start;if(rd&&d)return Math.round((new Date(d+'T12:00:00')-new Date(rd+'T12:00:00'))/864e5);x=node(x.parent)}return null}

/*M111 Mitgliederrechte je Projekt*/
const RK=[['add','Hinzufügen','Unteraufgaben, Dienste, Abfragen, Checklisten, Umfragen und Notizen anlegen'],['del','Löschen','Einträge löschen'],['edit','Ändern','Titel, Termin, Module und Einträge bearbeiten']];
const RACT={add:new Set(['newproj','create','rqadd','shiftadd','cladd','ckadd','polladd','nadd','fbqadd']),del:new Set(['rqdel','shiftdel','serdel','polldel','ckdel','cldel','ndel','delproj','fbqdel']),edit:new Set(['rename','dorename','nedit','nupd','rqlimit','rqmv','lmv','pollclose','rqclose','mv','domove','modbtn'])};
const RCHG={due:'edit',start:'edit',off:'edit',omode:'edit',modtog:'edit'};
function rightsPriv(id){if(isAdm()||isVor())return true;const r=rootOf(id);if(isLead(r))return true;let x=node(id),n=0;while(x&&n++<50){if(x.created_by===S.user)return true;x=x.parent?node(x.parent):null}return false}
function rightsEff(id,k){let x=node(id),n=0;while(x&&n++<50){if(x.mr&&typeof x.mr[k]==='boolean')return {v:x.mr[k],from:x};x=x.parent?node(x.parent):null}return {v:true,from:null}}
const RON=()=>MOD_ON('mitglied_rechte')||MOD_ON('feste_rechte');
const mayR=(id,k)=>MOD_ON('feste_rechte')?(!id||!node(id)||canMng(id)):!MOD_ON('mitglied_rechte')||!id||!node(id)||isGuest()||rightsPriv(id)||rightsEff(id,k).v;
const canSetR=x=>!!x&&!isGuest()&&(isAdm()||(x.parent?x.created_by===S.user:(isLead(x)||isVor())));
function rPid(a){const c=a.dataset.act;let id=c==='create'?($('#np-parent')?$('#np-parent').value:''):(a.dataset.id||'');
  if(c==='xtog'){const m=/^n[sqcp]:(.+)$/.exec(id);return m?m[1]:null}
  if(c==='rename'||c==='dorename')id=id||(S.modal&&S.modal.rename)||'';
  id=String(id);if(node(id))return id;
  for(const L of [SHIFTS,RQS,CKL,CHECKS,POLLS,PNOTES]){const z=(L||[]).find(q=>String(q.id)===id);if(z)return z.project_id}
  return null}
function rCat(a){const c=a.dataset.act;if(c==='xtog')return /^n[sqcp]:/.test(a.dataset.id||'')?'add':null;for(const k in RACT)if(RACT[k].has(c))return k;return null}
const rMsg=k=>MOD_ON('feste_rechte')?(k==='add'?'Anlegen':k==='del'?'Löschen':'Ändern')+' dürfen hier nur die Verantwortlichen.':({add:'Hinzufügen',del:'Löschen',edit:'Ändern'}[k])+' ist hier nur für Ersteller, Leitung, Vorstand und Admin freigegeben.';
/*M157 Mitglieder: Checklisten, Punkte, Notizen anlegen; Eigenes ändern/löschen*/const FR_ADD=new Set(['cladd','ckadd','nadd']);
function frOwn(a){const id=String(a.dataset.id||'');for(const L of [CKL,CHECKS,PNOTES]){const z=(L||[]).find(q=>String(q.id)===id);if(z)return (z.created_by||z.user_id)===S.user}return false}
const frOk=(a,k,pid)=>canMng(pid)||(!isGuest()&&(k==='add'?(FR_ADD.has(a.dataset.act)||(a.dataset.act==='xtog'&&/^nc:/.test(a.dataset.id||''))):frOwn(a)));
function rightsGate(a){if(!RON())return '';const k=rCat(a);if(!k)return '';const pid=rPid(a);return pid&&!(MOD_ON('feste_rechte')?frOk(a,k,pid):mayR(pid,k))?rMsg(k):''}
function rightsHide(root){if(!RON()||!root)return;root.querySelectorAll('[data-act]').forEach(el=>{const k=rCat(el);if(!k)return;const pid=rPid(el);if(!pid||(MOD_ON('feste_rechte')?frOk(el,k,pid):mayR(pid,k)))return;
  const c=el.dataset.act;if(c==='nadd'){const i=$('#nn-'+el.dataset.id);if(i)i.remove()}if(c==='ckadd'){const i=$('#ck-'+el.dataset.id);if(i)i.remove()}el.remove()});
  root.querySelectorAll('[data-chg]').forEach(el=>{const k=RCHG[el.dataset.chg];if(k&&el.dataset.id&&!mayR(el.dataset.id,k))el.disabled=true})}
function rightsHTML(id,x){
  const can=canSetR(x),cur=x.mr||{},d=(S.rdraft&&S.rdraft[id])||null,val=k=>d&&k in d?d[k]:(k in cur?cur[k]:null),dirty=!!d;
  const par=x.parent?node(x.parent):null;
  const row=([k,l,h])=>{const v=val(k),inh=par?rightsEff(par.id,k).v:true;
    const opts=x.parent?[[null,`wie darüber (${inh?'ja':'nein'})`],[true,'ja'],[false,'nein']]:[[true,'ja'],[false,'nein']];
    const cv=x.parent?v:(v===null?true:v);
    return `<div class="rrow"><div class="grow"><div class="t">${l}</div><div class="hint">${h}</div></div>${can?`<div class="seg" role="group" aria-label="${l}">${opts.map(([o,t])=>`<button data-act="rset" data-id="${id}" data-k="${k}" data-v="${o===null?'':o}" aria-pressed="${cv===o}">${t}</button>`).join('')}</div>`:`<span class="pill">${(v===null?inh:v)?'ja':'nein'}</span>`}</div>`};
  return `<div class="field rights"><span class="lbl">Mitglieder dürfen</span>${RK.map(row).join('')}
   ${dirty?`<div class="addrow"><button class="btn sm pri" data-act="rsave" data-id="${id}">Übernehmen</button><button class="btn sm" data-act="rdrop" data-id="${id}">Verwerfen</button></div><span class="hint" style="color:var(--rot,#ed1c24)">Noch nicht gespeichert.</span>`:''}
   <span class="hint">Gilt für diesen Eintrag und alles darunter. ${x.parent?'Nur wer diese Unteraufgabe angelegt hat, kann hier abweichen.':'Unteraufgaben können von ihrem Ersteller abweichend eingestellt werden.'} Ersteller, Leitung, Vorstand und Admin dürfen immer.</span></div>`}
async function rightsSave(id){const x=node(id),d=S.rdraft&&S.rdraft[id];if(!x||!d)return;const m={...(x.mr||{})};for(const k in d){if(d[k]===null)delete m[k];else m[k]=d[k]}
  await DB.updateProject(id,{member_rights:Object.keys(m).length?m:null});delete S.rdraft[id];await sync();toast('Rechte gespeichert')}
async function rightsLeave(){if(!S.rdraft)return;for(const id of Object.keys(S.rdraft)){const x=node(id);if(!x){delete S.rdraft[id];continue}
  if(confirm(`Geänderte Rechte für „${x.title}“ speichern?\nOK = speichern, Abbrechen = verwerfen`))await rightsSave(id);else delete S.rdraft[id]}}
window.addEventListener('beforeunload',e=>{if(S.rdraft&&Object.keys(S.rdraft).length){e.preventDefault();e.returnValue=''}});

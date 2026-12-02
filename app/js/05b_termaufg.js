/*M156 Terminierte Aufgaben (Projektmodul 'ttasks'): Titel, Datum, Notiz, Personen, Status offen/arbeit/erledigt, keine Unteraufgaben*/
const TT_ON=()=>MOD_ON('ttasks');
const ttSort=(a,b)=>(a.status==='erledigt')-(b.status==='erledigt')||String(a.datum||'9').localeCompare(String(b.datum||'9'))||String(a.created_at).localeCompare(String(b.created_at));
const ttOf=id=>TTASKS.filter(t=>t.project_id===id).sort(ttSort);
const ttLive=pid=>{const x=node(pid),r=x&&rootOf(pid);return !!x&&!!r&&!r.arch&&!x.arch};
const ttCan=pid=>!isGuest()&&!NOEXT&&ttLive(pid);
// Verwalten: Ersteller oder Verantwortliche der Ebene, Leitung, Vorstand, Admin (wie ta_mgr in SQL 55)
const ttMgr=pid=>{const x=node(pid);return ttCan(pid)&&(isAdm()||isVor()||x.owners.includes(S.user)||x.created_by===S.user||isLead(rootOf(pid)))};
const ttMay=t=>ttMgr(t.project_id)||(ttCan(t.project_id)&&(t.owners||[]).includes(S.user));
const ttOver=t=>t.status!=='erledigt'&&!!t.datum&&t.datum<TODAY;
const ttPill=t=>t.datum?`<span class="pill${ttOver(t)?' rot':t.status!=='erledigt'&&diff(t.datum)<=3?' gelb':' plain'}">${diff(t.datum)===0?'Heute':diff(t.datum)===1?'Morgen':esc(fmt(t.datum))}</span>`:'';
const ttDot=t=>{const inner=t.status==='erledigt'?ic('check',14):'';return ttMay(t)
  ?`<button class="dot ${t.status}" data-act="ttcyc" data-id="${t.id}" title="Status: ${SL[t.status]}. Tippen zum Wechseln" aria-label="Status ${SL[t.status]}, wechseln">${inner}</button>`
  :`<span class="dot ${t.status}" role="img" title="Status: ${SL[t.status]}" aria-label="Status ${SL[t.status]}">${inner}</span>`};
function ttForm(pid,t){
  const f=t?t.id:'n'+pid,v=(k,d)=>{const z=S.draft['tt-'+k+'-'+f];return esc(z!==undefined?z:d||'')},sel=new Set(t?t.owners:[]);
  const ppl=USERS.filter(u=>u.role!=='gast'||sel.has(u.id));
  return `<div class="stack ttform mneu" style="margin-top:8px">
  <input type="text" id="tt-t-${f}" data-in="gen" value="${v('t',t&&t.title)}" maxlength="200" placeholder="Aufgabe, z. B. Saal reservieren" aria-label="Aufgabe">
  <div class="addrow"><label for="tt-d-${f}" class="hint">Fällig am</label><input type="date" id="tt-d-${f}" data-in="gen" value="${v('d',t&&t.datum)}" aria-label="Fällig am" style="width:auto"></div>
  <textarea id="tt-n-${f}" data-in="gen" rows="2" maxlength="2000" placeholder="Notiz (optional)" aria-label="Notiz">${v('n',t&&t.note)}</textarea>
  <div class="field"><span class="lbl">Personen (optional)</span><input type="search" class="npsrch" placeholder="Name suchen …" aria-label="Name suchen" oninput="const q=this.value.toLowerCase();this.nextElementSibling.querySelectorAll('label').forEach(l=>l.style.display=l.textContent.toLowerCase().includes(q)?'':'none')"><div class="checks">${ppl.map(u=>`<label><input type="checkbox" class="ttu" data-f="${f}" value="${u.id}" ${sel.has(u.id)?'checked':''}>${esc(u.name)}</label>`).join('')}</div><p class="hint" style="margin:6px 0 0">Ohne Auswahl ist die Aufgabe frei, und jemand kann sie übernehmen.</p></div>
  <div class="addrow">${t?`<button class="btn sm" data-act="ttcancel" data-id="${t.id}">Abbrechen</button>`:''}<button class="btn sm pri" data-act="ttsave" data-id="${pid}" data-v="${t?t.id:''}">${ic('check',16)}${t?'Speichern':'Anlegen'}</button></div></div>`;
}
function ttRow(t,full){
  const pid=t.project_id,may=ttMay(t),mg=ttMgr(pid),can=ttCan(pid),mine=t.owners.includes(S.user),op=full||S.gx.has('tog:ttx:'+t.id);
  if(S.ttEd===t.id&&mg)return `<div class="poll">${ttForm(pid,t)}</div>`;
  const head=full?'':`<div class="trow2 ttrow">${ttDot(t)}<button class="grow" data-act="xtog" data-id="ttx:${t.id}" aria-expanded="${op}" style="background:none;border:0;padding:0;text-align:left"><div class="t" style="${t.status==='erledigt'?'color:var(--text2)':''}">${esc(t.title)}</div>${t.note&&!op?`<div class="p">${esc(t.note.length>60?t.note.slice(0,60)+' …':t.note)}</div>`:''}</button>${ttPill(t)}${t.owners.length?`<div class="avs">${t.owners.map(av).join('')}</div>`:can&&t.status!=='erledigt'?`<button class="btn sm pri" data-act="ttown" data-id="${t.id}">Übernehmen</button>`:''}</div>`;
  if(!op)return head;
  const nk='tt-nn-'+t.id,nv=S.draft[nk]!==undefined?S.draft[nk]:t.note||'';
  const body=`<div class="ttdet">
   ${may?`<div class="seg" role="group" aria-label="Status">${['offen','arbeit','erledigt'].map(s=>`<button data-act="ttst" data-id="${t.id}" data-v="${s}" aria-pressed="${t.status===s}">${SL[s]}</button>`).join('')}</div>`:`<span class="pill">${esc(SL[t.status])}</span>`}
   <div class="ownrow">${t.owners.length?`<span class="lbl">Zugeordnet</span><span class="avs">${t.owners.map(o=>uid(o)?`<span class="oa">${av(o)}<span>${esc(uid(o).name)}</span></span>`:'').join('')}</span>`:'<span class="open-tag">Noch niemand zugeordnet</span>'}${can&&t.status!=='erledigt'?(mine?`<button class="btn sm ghost" data-act="ttleave" data-id="${t.id}">Austragen</button>`:`<button class="btn sm pri" data-act="ttown" data-id="${t.id}">Ich übernehme</button>`):''}</div>
   ${may?`<textarea id="${nk}" data-in="gen" rows="2" maxlength="2000" placeholder="Notiz" aria-label="Notiz">${esc(nv)}</textarea>${nv!==(t.note||'')?`<div class="addrow"><button class="btn sm pri" data-act="ttnote" data-id="${t.id}">Notiz speichern</button></div>`:''}`:t.note?`<p class="mldesc">${esc(t.note)}</p>`:''}
   ${mg?`<div class="addrow"><button class="btn sm" data-act="ttedit" data-id="${t.id}">${ic('pencil',16)}Bearbeiten</button><button class="btn sm ghost" data-act="ttdel" data-id="${t.id}">${ic('trash',16)}Löschen</button></div>`:''}</div>`;
  return full?body:`<div class="ttwrap">${head}${body}</div>`;
}
function ttBody(id){
  const l=ttOf(id),mg=ttMgr(id),offen=l.filter(t=>t.status!=='erledigt'),dn=l.filter(t=>t.status==='erledigt');
  return `<div class="list">${offen.map(t=>ttRow(t)).join('')}${dn.map(t=>ttRow(t)).join('')}${l.length?'':'<p class="hint">Noch keine Aufgabe mit Termin.</p>'}</div>`+
  (mg?`<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="nt:${id}" aria-expanded="${S.gx.has('tog:nt:'+id)}">${ic('plus',16)}Neue Aufgabe mit Termin</button>${S.gx.has('tog:nt:'+id)?ttForm(id,null):''}</div>`:'');
}
const ttBadge=id=>{const l=TTASKS.filter(t=>t.project_id===id);return l.length?`${l.filter(t=>t.status==='erledigt').length}/${l.length}`:''};
// Meine offenen bzw. freien Aufgaben, fällig in höchstens 3 Tagen (Aktuell)
function ttAktList(){
  if(!TT_ON()||NOEXT||isGuest())return [];const u=S.user;
  return TTASKS.filter(t=>{const x=node(t.project_id);if(!x||!x.mods.has('ttasks')||!ttLive(t.project_id)||t.status==='erledigt'||!t.datum||diff(t.datum)>3)return false;
    if(t.owners.includes(u))return true;
    return !t.owners.length&&(ttMgr(t.project_id)||anc(x.id).some(a=>a.members.includes(u)||a.owners.includes(u)))}).sort(ttSort);
}
function ttAkt(){
  const l=ttAktList();if(!l.length)return '';
  return `<section class="card mneu"><h2>Aufgaben mit Termin <span class="hint">${l.length}</span></h2><div class="list">${l.map(t=>`<div class="trow2"><span class="tpill" title="Aufgabe mit Termin">${ic('calclock',18)}</span><button class="grow" data-act="open" data-id="${t.project_id}" data-jump="tt" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(t.title)}</div><div class="p">${esc(anc(t.project_id).map(a=>a.title).join(' › '))}</div></button>${ttPill(t)}${t.owners.length?`<div class="avs">${t.owners.map(av).join('')}</div>`:`<button class="btn sm pri" data-act="ttown" data-id="${t.id}">Übernehmen</button>`}</div>`).join('')}</div></section>`;
}
// Warndreieck: zugeordnet und heute/überfällig, oder als Verwalter überfällig bzw. frei und in weniger als 7 Tagen fällig
function ttTodo(m){
  if(!TT_ON()||NOEXT||isGuest())return;const u=S.user;
  TTASKS.forEach(t=>{const x=node(t.project_id);if(!x||!x.mods.has('ttasks')||!ttLive(t.project_id)||t.status==='erledigt'||!t.datum)return;const d=diff(t.datum);
    if((t.owners.includes(u)&&d<=0)||(ttMgr(t.project_id)&&(d<0||(!t.owners.length&&d<7))))m.set(t.project_id,m.get(t.project_id)||'tt')});
}

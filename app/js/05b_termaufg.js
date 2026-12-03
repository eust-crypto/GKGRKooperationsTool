/*M156 Aufgaben mit Termin (Projektmodul 'ttasks'): Titel, Datum, Notiz, Haken „erledigt“; keine Personen, keine Unteraufgaben*/
const TT_ON=()=>MOD_ON('ttasks');
const ttSort=(a,b)=>(MOD_ON('tt_datum')?0:(!!a.done-!!b.done))||/*M163 erledigte bleiben in der Datumsreihe*/String(a.datum||'9').localeCompare(String(b.datum||'9'))||String(a.created_at).localeCompare(String(b.created_at));
const ttOf=id=>TTASKS.filter(t=>t.project_id===id).sort(ttSort);
const ttLive=pid=>{const x=node(pid),r=x&&rootOf(pid);return !!x&&!!r&&!r.arch&&!x.arch};
// Anlegen, ändern, abhaken, löschen: Ersteller oder Verantwortliche der Ebene, Leitung, Vorstand, Admin (wie ta_mgr in SQL 55)
const ttMgr=pid=>{const x=node(pid);return !isGuest()&&!NOEXT&&ttLive(pid)&&(RS2()?rOk('ta_verwalten',pid):MOD_ON('rechte_soll')?canMng(pid):(isAdm()||isVor()||x.owners.includes(S.user)||x.created_by===S.user||isLead(rootOf(pid))))};
/*M168 Abhaken: Verwalter und Verantwortliche der Ebene*/const ttChk=pid=>RS2()?!isGuest()&&!NOEXT&&ttLive(pid)&&rOk('ta_haken',pid):ttMgr(pid)||(MOD_ON('rechte_soll')&&!isGuest()&&!NOEXT&&ttLive(pid)&&node(pid).owners.includes(S.user));
// Für mich zuständig: Verantwortliche der Ebene bzw. Leitung der Veranstaltung
const ttMine=t=>{const x=node(t.project_id);return !!x&&x.owners.includes(S.user)};/*M156b: nur Verantwortliche der Ebene*/
const ttOver=t=>!t.done&&!!t.datum&&t.datum<TODAY;
const ttPill=t=>t.datum?`<span class="pill${ttOver(t)?' rot':!t.done&&diff(t.datum)<=3?' gelb':' plain'}">${diff(t.datum)===0?'Heute':diff(t.datum)===1?'Morgen':esc(fmt(t.datum))}</span>`:'';
const ttBox=t=>`<label class="chk ttck"><input type="checkbox" data-chg="ttdone" data-id="${t.id}" ${t.done?'checked':''} ${ttChk(t.project_id)?'':'disabled title="Abhaken dürfen die Verantwortlichen dieser Ebene"'} aria-label="${esc(t.title)} erledigt"></label>`;
const ttWho=t=>t.done?`<span class="hint" style="display:block;font-size:12.5px"><b>${t.done_by?(t.done_by===S.user?'Abgehakt von dir':'Abgehakt von '+(uid(t.done_by)?esc(uid(t.done_by).name):'unbekannt')):'Erledigt'}</b>${t.done_at?' · '+fmtTs(new Date(t.done_at)):''}</span>`:'';
function ttForm(pid,t){
  const f=t?t.id:'n'+pid,v=(k,d)=>{const z=S.draft['tt-'+k+'-'+f];return esc(z!==undefined?z:d||'')};
  return `<div class="stack ttform mneu" style="margin-top:8px">
  <input type="text" id="tt-t-${f}" data-in="gen" value="${v('t',t&&t.title)}" maxlength="200" placeholder="Aufgabe, z. B. Saal reservieren" aria-label="Aufgabe">
  <div class="addrow"><label for="tt-d-${f}" class="hint">Fällig am</label><input type="date" id="tt-d-${f}" data-in="gen" value="${v('d',t&&t.datum)}" aria-label="Fällig am" style="width:auto"></div>
  <textarea id="tt-n-${f}" data-in="gen" rows="2" maxlength="2000" placeholder="Notiz (optional)" aria-label="Notiz">${v('n',t&&t.note)}</textarea>
  <div class="addrow">${t?`<button class="btn sm" data-act="ttcancel" data-id="${t.id}">Abbrechen</button>`:''}<button class="btn sm pri" data-act="ttsave" data-id="${pid}" data-v="${t?t.id:''}">${ic('check',16)}${t?'Speichern':'Anlegen'}</button></div></div>`;
}
function ttRow(t,full){
  const mg=ttMgr(t.project_id),op=full||S.gx.has('tog:ttx:'+t.id);
  if(S.ttEd===t.id&&mg)return `<div class="poll">${ttForm(t.project_id,t)}</div>`;
  const head=full?'':`<div class="trow2 ttrow">${ttBox(t)}<button class="grow" data-act="xtog" data-id="ttx:${t.id}" aria-expanded="${op}" style="background:none;border:0;padding:0;text-align:left"><div class="t" style="${t.done?'text-decoration:line-through;color:var(--text2)':''}">${esc(t.title)}</div>${t.done?ttWho(t):t.note&&!op?`<div class="p">${esc(t.note.length>60?t.note.slice(0,60)+' …':t.note)}</div>`:''}</button>${ttPill(t)}</div>`;
  if(!op)return head;
  const nk='tt-nn-'+t.id,nv=S.draft[nk]!==undefined?S.draft[nk]:t.note||'';
  const body=`<div class="ttdet">${full?`<div class="crow">${ttBox(t)}<span>${t.done?'Erledigt':'Noch offen'}</span>${ttPill(t)}</div>${ttWho(t)}`:''}
   ${mg?`<textarea id="${nk}" data-in="gen" rows="2" maxlength="2000" placeholder="Notiz" aria-label="Notiz">${esc(nv)}</textarea>${nv!==(t.note||'')?`<div class="addrow"><button class="btn sm pri" data-act="ttnote" data-id="${t.id}">Notiz speichern</button></div>`:''}`:t.note?`<p class="mldesc">${esc(t.note)}</p>`:''}
   ${mg?`<div class="addrow"><button class="btn sm" data-act="ttedit" data-id="${t.id}">${ic('pencil',16)}Bearbeiten</button><button class="btn sm ghost" data-act="ttdel" data-id="${t.id}">${ic('trash',16)}Löschen</button></div>`:''}</div>`;
  return full?body:`<div class="ttwrap">${head}${body}</div>`;
}
function ttBody(id){
  const l=ttOf(id),mg=ttMgr(id);
  return `<div class="list">${l.map(t=>ttRow(t)).join('')}${l.length?'':'<p class="hint">Noch keine Aufgabe mit Termin.</p>'}</div>`+
  (mg?`<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="nt:${id}" aria-expanded="${S.gx.has('tog:nt:'+id)}">${ic('plus',16)}Neue Aufgabe mit Termin</button>${S.gx.has('tog:nt:'+id)?ttForm(id,null):''}</div>`:'');
}
const ttBadge=id=>{const l=TTASKS.filter(t=>t.project_id===id);return l.length?`${l.filter(t=>t.done).length}/${l.length}`:''};
const ttUse=t=>{const x=node(t.project_id);return !!x&&x.mods.has('ttasks')&&ttLive(t.project_id)};
// Aktuell: abgeschaltet (Bernd 02.12.), Aufgaben stehen nur in Meins
function ttAktList(){
  return [];/*M156b Bernd: nicht in Aktuell, nur in Meins*/
  if(!TT_ON()||NOEXT||isGuest())return [];
  return TTASKS.filter(t=>ttUse(t)&&!t.done&&t.datum&&diff(t.datum)<=3&&ttMine(t)).sort(ttSort);
}
function ttAkt(){
  const l=ttAktList();if(!l.length)return '';
  const row=t=>`<div class="trow2">${ttBox(t)}<button class="grow" data-act="open" data-id="${t.project_id}" data-jump="tt" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(t.title)}</div><div class="p">${ttOver(t)?'<b style="color:var(--rot)">überfällig</b> · ':''}${esc(anc(t.project_id).map(a=>a.title).join(' › '))}</div></button></div>`;
  return `<section class="card"><h2>Aufgaben mit Termin <span class="hint">${l.length}</span></h2>${typeof aktDays==='function'?aktDays(l.map(t=>({d:t.datum,h:row(t)}))):`<div class="list">${l.map(row).join('')}</div>`}</section>`;
}
// Warndreieck: überfällig und nicht erledigt, nur bei den Verantwortlichen der Ebene
function ttTodo(m){
  if(!TT_ON()||NOEXT||isGuest())return;
  TTASKS.forEach(t=>{if(ttUse(t)&&ttOver(t)&&ttMine(t))m.set(t.project_id,m.get(t.project_id)||'tt')});
}

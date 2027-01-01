/* ---------- 2.0: Sichtbarkeit, Beitritt, Archiv, Papierkorb, Verlauf ---------- */
const seesRoot=(u,r)=>{const p=uid(u);if(!p||p.status!=='active')return false;
  if(r.created_by===u&&p.role!=='gast')return true;
  if(ALL.some(x=>rootOf(x.id)===r&&(x.owners.includes(u)||x.members.includes(u))))return true;
  if(p.role==='gast')return false;
  if(PGRP.some(g=>g.project_id===r.id&&GMEM.some(m=>m.group_id===g.group_id&&m.user_id===u)))return true;
  if(MOD_ON('nur_zugriff'))return false;/*M172*/
  return r.vis==='offen'||(r.vis==='geschlossen'&&(p.role==='vorstand'||(MOD_ON('vorstand_weg')&&p.role==='admin')))};
const canCopyArch=r=>!!r&&!isGuest()&&(isAdm()||isVor()||role()==='projektleiter')&&memberOfRoot(r);
const stubRange=z=>rangeText({start:z.start_date,due:z.due_date,st:'',et:''});
function stubsHTML(){
  if(!STUBS.length)return '';
  return `<section class="card"><h2 style="margin-bottom:6px">Geschlossene Projekte <span class="hint">${STUBS.length}</span></h2><p class="hint" style="margin:0 0 8px">Du siehst Titel, Zeitraum und Verantwortliche. Den Inhalt sehen Mitglieder. Mit einer Anfrage kannst du beitreten.</p><div class="list">${STUBS.map(z=>`<button class="trow2" data-act="stubopen" data-id="${z.id}" style="text-align:left;width:100%">${ic('lock',16)}<span class="grow"><span class="t" style="display:block">${esc(z.title)}</span><span class="p" style="display:block">${esc(stubRange(z))}${z.leitung&&z.leitung.length?' · Leitung: '+esc(z.leitung.join(', ')):''}</span></span>${z.my_request==='offen'?'<span class="pill gelb">Anfrage läuft</span>':''}</button>`).join('')}</div></section>`;
}
function stubHTML(id){
  const z=STUBS.find(q=>q.id===id);
  if(!z)return '<div class="card empty">Dieses Projekt ist nicht mehr gesperrt oder nicht mehr vorhanden.</div>';
  const rq=z.my_request;
  return `<div class="stack"><button class="btn sm back" data-act="back" style="align-self:flex-start">${ic('back',16)}Zurück</button>
  <section class="card dhead"><div class="crumbs"><span>Geschlossene Veranstaltung</span></div><h1>${ic('lock',22)} ${esc(z.title)}</h1>
  <div class="meta"><div class="field"><span class="lbl">Zeitraum</span>${esc(stubRange(z))}</div><div class="field"><span class="lbl">Verantwortliche</span>${z.leitung&&z.leitung.length?esc(z.leitung.join(', ')):'noch niemand eingetragen'}</div></div>
  <p class="hint" style="margin:0">Den Inhalt (Aufgaben, Chat, Notizen) sehen nur Personen mit Zugriff. Die Verantwortlichen entscheiden über deine Anfrage und du bekommst eine Mitteilung.</p>
  ${isGuest()?'<p class="hint">Als Gast kannst du keine Anfrage stellen.</p>':rq==='offen'?`<div class="addrow"><span class="pill gelb">Anfrage läuft, die Verantwortlichen entscheiden.</span><button class="btn sm" data-act="jrdel" data-id="${z.id}">Anfrage zurückziehen</button></div>`
   :`${rq==='abgelehnt'?'<p class="hint" style="color:#b3121a;margin:0">Deine letzte Anfrage wurde abgelehnt. Du kannst es erneut versuchen.</p>':''}<div class="field"><label for="jr-note">Nachricht an die Verantwortlichen (optional)</label><input type="text" id="jr-note" data-in="gen" value="${dv('jr-note')}" placeholder="z. B. Ich möchte beim Aufbau helfen" autocomplete="off"></div><div><button class="btn pri" data-act="jrnew" data-id="${z.id}">Beitritt anfragen</button></div>`}
  </section></div>`;
}
function accessHTML(id,x,raw,noArch){/*M224 noArch: Archiv steht im Schritt „Mehr“*/
  const lead=isLead(x),ro=!!x.arch;
  const pg=PGRP.filter(g=>g.project_id===id).map(g=>GROUPS.find(z=>z.id===g.group_id)).filter(Boolean);
  const NZ=MOD_ON('nur_zugriff');/*M172 keine Sichtbarkeit, keine Beitrittsanfragen, „Alle“ nicht zuordnen*/
  const free=GROUPS.filter(g=>!pg.includes(g)&&!(NZ&&g.is_all));
  const rq=NZ?[]:JREQ.filter(r=>r.project_id===id&&r.status==='offen'&&uid(r.user_id));
  const VT={offen:'Alle sehen und bearbeiten diese Veranstaltung.',geschlossen:'Alle sehen Titel, Zeitraum und Verantwortliche. Den Inhalt sehen Verantwortliche, freigegebene Gruppen und Einzelpersonen sowie der Vorstand. Andere können den Zugriff anfragen.',geheim:'Nur Personen mit Zugriff wissen, dass es dieses Projekt gibt. Es erscheint auch nicht in Kalender, Eskalation und Meine Einträge.'};
  const body=`${NZ?'':`<div class="field"><span class="lbl">Sichtbarkeit</span>${lead&&!ro?`<div class="seg" role="group" aria-label="Sichtbarkeit">${['offen','geschlossen','geheim'].map(v=>`<button data-act="vis" data-id="${id}" data-v="${v}" aria-pressed="${x.vis===v}">${VISL[v]}</button>`).join('')}</div>`:`<span class="pill blau" style="align-self:flex-start">${VISL[x.vis]}</span>`}<span class="hint">${VT[x.vis]}</span></div>`}
  <div class="field"><span class="lbl">Gruppen mit Zugriff</span><div class="chips">${pg.map(g=>`<span class="chip" style="padding-left:10px">${esc(g.name)}${lead&&!ro?`<button data-act="pgdel" data-id="${id}" data-g="${g.id}" aria-label="Gruppe ${esc(g.name)} entfernen">${ic('x',14)}</button>`:''}</span>`).join('')||'<span class="hint">keine</span>'}</div>
   ${lead&&!ro&&free.length?`<div class="addrow" style="margin-top:8px"><select data-chg="addgroup" data-id="${id}" aria-label="Gruppe hinzufügen"><option value="">Gruppe hinzufügen …</option>${free.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select></div>`:''}
   <span class="hint xh">Personen in einer Gruppe sehen und bearbeiten diese Veranstaltung.</span></div>
  <div class="field"><span class="lbl">Einzelpersonen mit Zugriff</span><div class="chips">${x.members.filter(o=>!x.leads.includes(o)&&uid(o)).map(o=>`<span class="chip">${av(o)}${esc(uid(o).name)}${uid(o).role==='gast'?' <small>(Gast)</small>':''}${lead&&!ro?`<button data-act="unmem" data-id="${id}" data-u="${o}" aria-label="${esc(uid(o).name)} entfernen">${ic('x',14)}</button>`:''}</span>`).join('')||'<span class="hint">keine</span>'}</div>
   ${lead&&!ro?`<div class="addrow" style="margin-top:8px"><select data-chg="addmem" data-id="${id}" aria-label="Person hinzufügen"><option value="">Person hinzufügen …</option>${USERS.filter(u=>!x.members.includes(u.id)).map(u=>`<option value="${u.id}">${esc(u.name)}${u.role==='gast'?' (Gast)':''}</option>`).join('')}</select></div>`:''}
   <span class="hint xh">Die Verantwortlichen der Veranstaltung haben immer Zugriff.</span></div>
  ${lead&&rq.length?`<div class="field"><span class="lbl">Beitrittsanfragen</span><div class="list">${rq.map(r=>`<div class="trow2">${av(r.user_id)}<div class="grow"><div class="t">${esc(uid(r.user_id).name)}</div>${r.note?`<div class="p">${esc(r.note)}</div>`:''}</div><button class="btn sm pri" data-act="jrok" data-id="${r.id}">Annehmen</button><button class="btn sm" data-act="jrno" data-id="${r.id}">Ablehnen</button></div>`).join('')}</div></div>`:''}
  ${lead&&!noArch?`<div class="addrow">${x.arch?`<button class="btn sm pri" data-act="unarchive" data-id="${id}">Aus dem Archiv holen</button>`:`<button class="btn sm" data-act="archive" data-id="${id}">${ic('box',16)}Ins Archiv verschieben</button>`}</div><span class="hint">Archivierte Projekte sind nur lesbar, dienen als Vorlage fürs nächste Jahr und wandern nach 2 Jahren in den Papierkorb.</span>`:''}`;
  return raw?body:xsec(id,'acc',NZ?'Zugriff':'Zugriff und Sichtbarkeit',NZ?[pg.length?pg.length+(pg.length===1?' Gruppe':' Gruppen'):'',x.members.filter(o=>!x.leads.includes(o)&&uid(o)).length?x.members.filter(o=>!x.leads.includes(o)&&uid(o)).length+' Personen':''].filter(Boolean).join(' · ')||'nur Verantwortliche':VISL[x.vis]+(lead&&rq.length?` · ${rq.length} ${rq.length===1?'Anfrage':'Anfragen'}`:''),true,body);
}
function archHTML(){
  return `<div class="card">${ib('back','Zurück','back',{sm:1})}<div class="crow"><h2 style="margin:8px 0 0">Archiv <span class="hint">${ARCHR.length}</span></h2>${ARCHR.some(r=>isAdm()||isLead(r))?'<button class="btn sm ghost" data-act="archdelall">Archiv leeren</button>':''}</div>
  <p class="hint" style="margin:0 0 10px">Abgeschlossene Veranstaltungen, nur lesbar. Als Vorlage kopieren dürfen Admins und Projektleiter, die dort Mitglied waren. Nach 2 Jahren wandern sie in den Papierkorb.</p>
  ${ARCHR.length?`<div class="list">${ARCHR.map(r=>`<div class="trow2" style="flex-wrap:wrap"><button class="grow" data-act="open" data-id="${r.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(r.title)}</div><div class="p">archiviert am ${fmt(iso(new Date(r.arch)))} · ${esc(rangeText(r))}</div></button><span class="pill">${VISL[r.vis]}</span>${canCopyArch(r)?`<button class="btn sm pri" data-act="copy" data-id="${r.id}">Als Vorlage kopieren</button>`:''}${isLead(r)?`<button class="btn sm" data-act="unarchive" data-id="${r.id}">Aus dem Archiv holen</button>`:''}${(isAdm()||isLead(r))?`<button class="btn sm ghost" data-act="archdel" data-id="${r.id}">Löschen</button>`:''}</div>`).join('')}</div>`:'<p class="empty">Noch nichts archiviert.</p>'}</div>`;
}
const trashOK=x=>!isGuest()&&(MOD_ON('feste_rechte')?canMng(x.id):x.created_by===S.user||isAdm()||(MOD_ON('weniger')&&canRoot())||isLead(x.parent?rootOf(x.parent):x));
function trashHTML(){
  return `<div class="card">${ib('back','Zurück','back',{sm:1})}<div class="crow"><h2 style="margin:8px 0 0">Papierkorb <span class="hint">${TRASH.length}</span></h2>${TRASH.some(trashOK)?'<button class="btn sm ghost" data-act="purgeall">Alles endgültig löschen</button>':''}</div>
  <p class="hint" style="margin:0 0 10px">Gelöschte Einträge bleiben 30 Tage erhalten und können wiederhergestellt werden. Danach werden sie endgültig gelöscht.</p>
  ${TRASH.length?`<div class="list">${TRASH.map(x=>`<div class="trow2" style="flex-wrap:wrap"><div class="grow"><div class="t">${esc(x.title)}</div><div class="p">${x.parent&&node(x.parent)?esc(anc(x.parent).map(q=>q.title).join(' › ')):'Veranstaltung'} · gelöscht ${fmtTs(new Date(x.del))} · noch ${isDown(x.del)} Tage</div></div>${trashOK(x)?`<button class="btn sm pri" data-act="restore" data-id="${x.id}">Wiederherstellen</button><button class="btn sm ghost" data-act="purge" data-id="${x.id}" aria-label="Endgültig löschen" title="Endgültig löschen">${MOD_ON('tasten_text')?'Löschen':'Endgültig löschen'}</button>`:''}</div>`).join('')}</div>`:'<p class="empty">Der Papierkorb ist leer.</p>'}</div>`;
}
function exportJSON(){
  const d=RAW||{},ex=d.extra||{};
  const out={app:'GKGR KooperationsTool',version:APP_VERSION,exportiert:new Date().toISOString(),hinweis:'Nur Daten, die dieses Konto sehen darf. Ohne Chat-Nachrichten und Dateien.',
   personen:(d.profiles||[]).map(({id,name,role,status,gast_bis,created_at})=>({id,name,role,status,gast_bis,created_at})),emails:d.emails||{},
   projekte:d.projects,zuordnungen:d.members,gruppen:d.groups,gruppenmitglieder:d.gmem,projektgruppen:d.pgrp,beitrittsanfragen:d.jreq,
   zusagen:ex.rsvps,schichten:ex.shifts,eintragungen:ex.signups,checklisten:ex.checks,umfragen:ex.polls,umfrage_optionen:ex.opts,umfrage_stimmen:ex.votes};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}));a.download=`KooperationsTool_Export_${TODAY}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
const myEsc=()=>{const e=new Set(escList().map(x=>x.id));return NODES.filter(x=>x.owners.includes(S.user)&&x.status!=='erledigt'&&e.has(x.id)).length};
const ovSeg=v=>MOD_ON('immer_baum')?'':`<div class="seg${MOD_ON('nobaum')?' nobaum':''}" role="group" aria-label="Ansicht"><button data-act="nav" data-id="projects" aria-pressed="${v==='projects'}" title="Baum">${ic('list',18)}Baum</button>${MOD_ON('kacheln_weg')?'':`<button data-act="nav" data-id="home" aria-pressed="${v==='home'}" title="Kacheln">${ic('home',18)}Kacheln</button>`}<button class="deskonly" data-act="nav" data-id="table" aria-pressed="${v==='table'}" title="Tabelle">${ic('list',18)}Tabelle</button></div>
`;
function rqDate(t){const m=String(t).match(/ · (?:Mo|Di|Mi|Do|Fr|Sa|So)\., (\d\d)\.(\d\d)\.(\d{4})?$/);if(!m)return '';let y=m[3]?+m[3]:+TODAY.slice(0,4);let d=`${y}-${m[2]}-${m[1]}`;if(!m[3]&&d<iso(new Date(Date.now()-180*864e5)))d=`${y+1}-${m[2]}-${m[1]}`;return d}
function myCalItems(){
  // Einträge, an denen ich beteiligt bin: Aufgaben, Dienste, Zusagen (ja/vielleicht), Umfragen. Datum aus dem Eintrag.
  const mine=id=>!MOD_ON('meins_eigene')||anc(id).some(a=>a.owners.includes(S.user)||a.members.includes(S.user)),m=new Map(),addD=(id,k,d,tt,tm,ty)=>{const x0=node(id);if(!x0)return;const r=rootOf(id);if(r&&r.arch)return;const key=id+'@'+d,e=m.get(key)||{x:{...x0,start:d,due:d},k:new Set(),dd:1,it:[]};e.k.add(k);e.it.push({tt,tm,ty,d});m.set(key,e)},add=(id,k)=>{const x=node(id);if(!x||!(x.start||x.due)||(k==='Umfrage'&&!mine(id)))return;const r=rootOf(id);if(r&&r.arch)return;const e=m.get(id)||{x,k:new Set()};e.k.add(k);m.set(id,e)};
  NODES.filter(x=>x.owners.includes(S.user)).forEach(x=>add(x.id,'Aufgabe'));
  if(!NOEXT){
    SIGNUPS.filter(z=>z.user_id===S.user).forEach(z=>{const s=SHIFTS.find(q=>q.id===z.shift_id);if(!s)return;if(MOD_ON('meins_kalender')&&s.datum)addD(s.project_id,'Dienst: '+s.title+(s.zeit?' '+s.zeit:''),s.datum,s.title,s.zeit||'','Dienst');else add(s.project_id,'Dienst')});
    RSVPS.filter(r=>r.user_id===S.user&&r.answer!=='nein').forEach(r=>{const k=r.answer==='ja'?'Zusage':'Vielleicht',q=RQS.find(z=>z.id===r.query_id),d=MOD_ON('meins_kalender')&&q&&rqD(q);if(d)addD(r.project_id,k+': '+q.title.replace(/ · [A-Z][a-z]\., .*$/,''),d,q.title.replace(/ · [A-Z][a-z]\., .*$/,''),RQT()&&q.zeit||'',k);else add(r.project_id,k)});
    VOTES.filter(v=>v.user_id===S.user).forEach(v=>{const q=POLLS.find(z=>z.id===v.poll_id);if(q)add(q.project_id,'Umfrage')});
  }
  return [...m.values()];
}
function mkList(dl){const wd=d=>new Date(d+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'});
  const I=[];dl.forEach(e=>{const pth=anc(e.x.id).map(a=>a.title).join(' › ');if(e.it)e.it.forEach(i=>I.push({id:e.x.id,ty:i.ty,t:i.tt,d:wd(i.d)+(i.tm?' · '+i.tm:''),p:pth}));else I.push({id:e.x.id,ty:[...e.k].join(', '),t:e.x.title,d:rangeText(e.x),p:anc(e.x.id).slice(0,-1).map(a=>a.title).join(' › ')})});
  const jm=t=>/Dienst/.test(t)?'shift':/Zusage|Vielleicht/.test(t)?'rsvp':'',ik=t=>/Dienst/.test(t)?'Schicht':/Zusage|Vielleicht/.test(t)?'Zu-/Absage':/Umfrage/.test(t)?'Umfrage':'';
  return `<div class="mklist">${I.map(i=>`<button class="mkit" data-act="open" data-id="${i.id}" ${jm(i.ty)?`data-jump="${jm(i.ty)}"`:''}><span class="mkic">${ik(i.ty)?tIc(ik(i.ty),20):ic('check',20)}</span><span class="grow"><span class="mkt">${esc(i.t)}</span><span class="mkd">${esc(i.d)}</span><span class="mkp">${esc(i.ty)}${i.p?' · '+esc(i.p):''}</span></span></button>`).join('')}</div>`}
function mcal(){
  const {y,m}=S.mcal,first=new Date(y,m,1),off=(first.getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),L=myCalItems();
  let cells='';
  for(let i=0;i<42;i++){
    const dn=i-off+1,dt=new Date(y,m,dn),s=iso(dt),out=dt.getMonth()!==m,it=L.filter(e=>hits(e.x,s)),nt=typeof tmOn==='function'?tmOn(s).length:0;
    cells+=`<button class="day ${out?'out':''} ${s===TODAY?'today':''} ${S.mday===s?'pick mark':''}" data-act="mday" data-v="${s}" aria-label="${dt.getDate()}. ${MON[dt.getMonth()]}, ${it.length} Einträge"><span class="dn">${dt.getDate()}</span>${it.length+nt?`<span class="dot${nt?' tmdot':''}">${it.length+nt}</span>`:''}</button>`;
    if(i>=off+dim-1&&(i+1)%7===0)break;
  }
  const dl=S.mday?L.filter(e=>hits(e.x,S.mday)).sort((a,b)=>(a.x.st||'').localeCompare(b.x.st||'')):[];
  return `<div class="stack"><div class="crow mkhead" style="gap:8px;flex-wrap:nowrap"><button class="btn sm" data-act="mcnav" data-v="-1" aria-label="Vorheriger Monat">${ic('back',16)}</button><b style="font:700 20px var(--display);min-width:140px;text-align:center">${MON[m]} ${y}</b><button class="btn sm" data-act="mcnav" data-v="1" aria-label="Nächster Monat" style="transform:scaleX(-1)">${ic('back',16)}</button><button class="btn sm" data-act="mctoday">Heute</button>${typeof tmHeadBtn==='function'?tmHeadBtn():''}</div>
  <div class="calgrid">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>`<div class="wd">${d}</div>`).join('')}${cells}</div>
  ${S.mday?`<section class="card"><h2 style="margin:0 0 8px">${fmt(S.mday)}</h2>${typeof tmDay==='function'?tmDay(S.mday):''}${dl.length&&MOD_ON('kal_design')?mkList(dl):dl.length?`<div class="list">${dl.map(e=>e.dd&&MOD_ON('meins_eigene')?`<button class="trow2 actrow" data-act="open" data-id="${e.x.id}" data-jump="${[...e.k][0].startsWith('Dienst')?'shift':'rsvp'}"><span class="tpill">${tIc([...e.k][0].startsWith('Dienst')?'Schicht':'Zu-/Absage',18)}</span><span class="grow"><span class="t" style="display:block">${esc([...e.k].join(' · '))}</span><span class="p" style="display:block">${esc(anc(e.x.id).map(a=>a.title).join(' › '))}</span></span></button>`:`<div class="stack" style="gap:2px">${row(e.x)}<span class="hint">${[...e.k].join(', ')}</span></div>`).join('')}</div>`:(typeof tmOn==='function'&&tmOn(S.mday).length?'':'<p class="empty" style="margin:0">An diesem Tag bist du nirgends beteiligt.</p>')}</section>`:`<p class="hint" style="margin:0">${L.length||(typeof tmAll==='function'&&TM_ON()&&tmAll().length)?'Tippe einen Tag an, um deine Einträge zu sehen.':'Du bist an keinem Eintrag mit Datum beteiligt.'}</p>`}</div>`;
}
function meins(){
  if(MOD_ON('meinsliste')&&!NOEXT&&typeof meinsML==='function')return meinsML();
  const f=S.mf==='erl'?'erl':'offen',done=x=>x.status==='erledigt',byDue=(a,b)=>(a.due||'9').localeCompare(b.due||'9');
  const my=NODES.filter(x=>x.owners.includes(S.user)),open=my.filter(x=>!done(x)).sort(byDue);
  const eS=new Set(escList().map(x=>x.id)),eL=open.filter(x=>eS.has(x.id)),bald=open.filter(x=>x.due&&diff(x.due)>=1&&diff(x.due)<=7),fin=my.filter(done).sort(byDue);
  const w=x=>eS.has(x.id)?row(x).replace('<div class="trow2">','<div class="trow2 isesc">').replace(/(<span class="pill[^"]*">)/,'$1<span class="wt wi" aria-label="Eskaliert">'+ic('warn',14)+'</span>'):row(x);
  const sec=(t,l)=>l.length?`<section class="card"><h2>${t} <span class="hint">${l.length}</span></h2><div class="list">${l.map(w).join('')}</div></section>`:'';
  const nAnt=NOEXT?0:openItems().length;
  const chips=[['offen','Offen',open.length],['erl','Erledigt',fin.length]];
  const ant=acts().replace(/^<div class="page"><div class="page-head"><div><h1>Meine Einträge<\/h1><\/div><\/div>/,'').replace(/<\/div>$/,'');
  let body;
  if(f==='erl')body=fin.length?sec('Erledigt',fin):'<div class="card empty">Noch nichts erledigt.</div>';
  else body=open.length?[['Überfällig',x=>x.due&&diff(x.due)<0],['Bald fällig (7 Tage)',x=>x.due&&diff(x.due)>=0&&diff(x.due)<=7],['Später',x=>!x.due||diff(x.due)>7]].map(([t,g])=>sec(t,open.filter(g))).join(''):'<div class="card empty">Nichts zu tun.</div>';
  return `<div class="page"><div class="page-head"><div><h1>Meins</h1><p class="sub">${esc(me().name)}</p></div></div>${MOD_ON('meins_kalender')&&!NOEXT?`${MOD_ON('leerweg')?'':'<div class="band gelb">Mein Kalender</div>'}<div class="tint gelb mkal">${mcal()}</div>`:''}<div class="band gruen${MOD_ON('vereinskalender')?'':''}" style="margin-top:10px">Beteiligung</div><div class="tint gruen">${ant}</div>${typeof tmNext==='function'?tmNext():''}${MOD_ON('leerweg')&&!open.length&&f!=='erl'?'':`<div class="band blau mrow" style="margin-top:10px"><span>Meine Projekte</span><div class="seg" role="group" aria-label="Filter">${chips.map(c=>`<button data-act="mf" data-v="${c[0]}" aria-pressed="${f===c[0]}">${c[1]}${c[2]?' '+c[2]:''}</button>`).join('')}</div></div><div class="tint blau">${body}</div>`}</div>`;
}
const VIEWS={today,home,projects,mine,acts,cal,notes:today,konto,admin,meins,table:tableView};
function authView(){
  const wrap=c=>`<div class="authwrap"><div class="card authcard"><img class="logo" src="${LOGO}" alt="Logo GKGR" style="width:72px"><h1>KooperationsTool</h1><p class="sub" style="margin:-8px 0 0">GKGR · Session 2026/27</p>${c}</div></div>`;
  const fld=(id,label,type,ac,extra='')=>`<div class="field"><label for="${id}">${label}</label><input type="${type}" id="${id}" name="${id}" autocomplete="${ac}" required ${extra}></div>`;
  const msg='<div class="err" id="auth-msg" role="alert"></div>';
  const pwf=(id,label,ac,extra='')=>`<div class="field"><label for="${id}">${label}</label><div class="pwrow"><input type="password" id="${id}" name="${id}" autocomplete="${ac}" required ${extra}><button class="btn sm" type="button" data-pwtog="1" aria-pressed="false" aria-label="Passwort anzeigen">Anzeigen</button></div></div>`;
  switch(S.auth){
   case 'login':return wrap(`<form data-form="login" class="stack">${fld('email','E-Mail','email','username')}${pwf('password','Passwort','current-password')}${msg}<button class="btn pri" type="submit">Anmelden</button></form>
     <div class="crow"><button class="btn sm ghost" data-act="auth" data-v="register">Neu registrieren</button>${(MOD_ON('pw_vergessen')&&!MOD_ON('passwort_vergessen'))?'':'<button class="btn sm ghost" data-act="auth" data-v="forgot">Passwort vergessen</button>'}</div>${(MOD_ON('pw_vergessen')&&!MOD_ON('passwort_vergessen'))?'<p class="hint" style="margin:0">Passwort vergessen? Melde dich beim Admin.</p>':''}`);
   case 'register':return wrap(`<form data-form="register" class="stack">${fld('name','Vor- und Nachname','text','name')}${fld('email','E-Mail','email','username')}${pwf('password','Passwort (mindestens 8 Zeichen)','new-password','minlength="8"')}${pwf('password2','Passwort wiederholen','new-password','minlength="8"')}${MOD_ON('telefon')?`<div class="field"><label for="phone">Telefon (Handy, freiwillig)</label><input type="text" id="phone" name="phone" autocomplete="tel" inputmode="tel" maxlength="25" placeholder="0171 1234567">${typeof phW==='function'?phW('phone',''):''}<label class="phwa" style="margin-top:6px"><input type="checkbox" name="phone_wa" ${MOD_ON('wa_aus')?'':'checked'}> Über WhatsApp erreichbar</label><span class="hint">${PH_HINT}</span></div>`:''}${REGG.length?`<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="lbl">Zu welchen Gruppen möchtest du gehören? <span class="hint">(optional, ein Admin prüft das)</span></legend><div class="chips">${REGG.map(g=>`<label class="chip" style="padding:6px 12px;cursor:pointer"><input type="checkbox" name="grp" value="${g.id}"> ${esc(g.name)}</label>`).join('')}</div></fieldset>`:''}${msg}<button class="btn pri" type="submit">Registrieren</button></form><p class="hint">Nach der Registrierung schaltet dich ein Admin frei.</p><button class="btn sm ghost" data-act="auth" data-v="login" style="align-self:flex-start">Zurück zur Anmeldung</button>`);
   case 'forgot':return wrap(`<form data-form="forgot" class="stack">${fld('email','E-Mail','email','username')}${msg}<button class="btn pri" type="submit">Link zum Zurücksetzen senden</button></form><button class="btn sm ghost" data-act="auth" data-v="login" style="align-self:flex-start">Zurück zur Anmeldung</button>`);
   case 'recover':return wrap(`<form data-form="recover" class="stack">${pwf('password','Neues Passwort (mindestens 8 Zeichen)','new-password','minlength="8"')}${pwf('password2','Neues Passwort wiederholen','new-password','minlength="8"')}${msg}<button class="btn pri" type="submit">Passwort speichern</button></form>`);
   case 'mail':return wrap(`<p>Fast geschafft. Wir haben dir eine E-Mail geschickt. Klicke auf den Link darin, danach kannst du dich anmelden.</p><button class="btn" data-act="auth" data-v="login">Zur Anmeldung</button>`);
   case 'pending':return wrap(`<p><b>Dein Konto wartet auf Freigabe.</b> Ein Admin schaltet dich frei. Danach siehst du hier deine Projekte.</p><div class="crow">${ib('recheck','Status prüfen','refresh',{cls:'pri'})}<button class="btn" data-act="logout">Abmelden</button></div>`);
   case 'blocked':return wrap(`<p><b>Dieses Konto ist gesperrt.</b> Bitte wende dich an einen Admin.</p><button class="btn" data-act="logout">Abmelden</button>`);
   case 'schema':return wrap(`<p><b>Die Datenbank ist noch nicht auf dem Stand der App (Version ${SCHEMA_NEEDED}).</b></p><p class="hint">Gefunden: ${esc(SCHEMA||'keine Versionsangabe')}. Ein Admin muss im Supabase SQL Editor ${schemaHint()} ausführen. Danach hier erneut prüfen.</p><div class="crow">${ib('recheck','Noch einmal prüfen','refresh',{cls:'pri'})}<button class="btn" data-act="logout">Abmelden</button></div>`);
   case 'expired':return wrap(`<p><b>Dein Gastzugang ist abgelaufen.</b> Bitte wende dich an einen Admin, wenn du weiter Zugriff brauchst.</p><button class="btn" data-act="logout">Abmelden</button>`);
   case 'noprofile':return wrap(`<p><b>Zu diesem Konto gibt es kein Profil.</b> Wurde das Datenbank-Skript ausgeführt?</p><button class="btn" data-act="logout">Abmelden</button>`);
   case 'error':return wrap(`<p><b>Die Verbindung zur Datenbank klappt nicht.</b></p><p class="hint">${esc(MOD_ON('klare_fehler')&&typeof klar==='function'?klar(S.err):S.err)}</p>${ib('recheck','Noch einmal versuchen','refresh',{cls:'pri'})}`);
   default:return wrap('<p>Lade …</p>');
  }
}
let CBN=0;
function enhanceCombos(root){
  root.querySelectorAll('select[data-chg="addowner"],select[data-chg="addlead"],select[data-chg="addmem"],select[data-chg="addgroup"],select[data-chg="gmadd"],select#np-parent,select#cp-parent').forEach(sel=>{
    if(sel.dataset.cb||sel.options.length<7)return;sel.dataset.cb='1';
    const id='cbl'+(++CBN),opts=[...sel.options].filter(o=>o.value!==''||sel.id);
    const ph=sel.options[0]&&sel.options[0].value===''?sel.options[0].text:'Suchen …';
    const dl=document.createElement('datalist');dl.id=id;
    opts.forEach(o=>{const d=document.createElement('option');d.value=o.text;dl.appendChild(d)});
    const inp=document.createElement('input');inp.type='text';inp.setAttribute('list',id);inp.placeholder=ph+' (tippen zum Filtern)';inp.autocomplete='off';inp.setAttribute('aria-label',sel.getAttribute('aria-label')||ph);
    const cur=[...sel.options].find(o=>o.selected&&o.value!=='');if(cur&&sel.id)inp.value=cur.text;
    inp.addEventListener('change',()=>{const o=opts.find(z=>z.text===inp.value.trim());
      if(!o){if(!inp.value.trim()&&sel.id){}else{inp.value='';return}}
      else{sel.value=o.value;if(sel.id)inp.value=o.text;sel.dispatchEvent(new Event('change',{bubbles:true}))}});
    sel.style.display='none';sel.after(inp,dl);
  });
}
function printHTML(id){
  const root=node(id),ST={offen:'☐',arbeit:'◐',erledigt:'☑'};
  const nm=l=>l.map(u=>uid(u)).filter(Boolean).map(u=>esc(u.name)).join(', ')||'–';
  const one=(x,d)=>{let h=`<div class="pr-n" style="margin-left:${d*18}px"><b>${ST[x.status]||'☐'} ${esc(x.title)}</b>`;
    const meta=[];if(x.start||x.due)meta.push(esc(rangeText(x)));const ow=d===0?x.leads:x.owners;if(ow.length)meta.push('Verantwortlich: '+nm(ow));if(meta.length)h+=` <span class="pr-m">${meta.join(' · ')}</span>`;h+='</div>';
    if(x.desc)h+=`<div class="pr-t" style="margin-left:${d*18+18}px">${esc(x.desc)}</div>`;
    if(!NOEXT){
      const sh=SHIFTS.filter(q=>q.project_id===x.id);
      if(sh.length)h+=`<table class="pr-tb" style="margin-left:${d*18+18}px"><tr><th>Dienst</th><th>Zeit</th><th>Plätze</th><th>Eingetragen</th></tr>${sh.map(q=>{const su=SIGNUPS.filter(z=>z.shift_id===q.id).map(z=>z.user_id);return `<tr><td>${esc(q.title)}</td><td>${esc(q.zeit||'')}</td><td>${su.length}/${q.slots}</td><td>${nm(su)}</td></tr>`}).join('')}</table>`;
      CKL.filter(l=>l.project_id===x.id).forEach(l=>{const it=CHECKS.filter(c=>c.list_id===l.id).sort((a,b)=>a.sort-b.sort);h+=`<div class="pr-t" style="margin-left:${d*18+18}px"><b>Checkliste ${esc(l.title||'')}</b>${it.map(c=>`<div>${c.done?'☑':'☐'} ${esc(c.text)}</div>`).join('')}</div>`});
      RQS.filter(q=>q.project_id===x.id).forEach(q=>{const l=RSVPS.filter(r=>r.query_id===q.id),g=a=>l.filter(r=>r.answer===a).map(r=>r.user_id);h+=`<div class="pr-t" style="margin-left:${d*18+18}px"><b>${esc(q.title)}</b><div>Ja (${g('ja').length}): ${nm(g('ja'))}</div><div>Vielleicht (${g('vielleicht').length}): ${nm(g('vielleicht'))}</div><div>Nein (${g('nein').length}): ${nm(g('nein'))}</div></div>`})}
    return h+kids(x.id).map(c=>one(c,d+1)).join('')};
  return `<h1>${esc(root.title)}</h1><div class="pr-m">Stand ${new Date().toLocaleDateString('de-DE')} · GKGR KooperationsTool</div>`+one(root,0);
}
function doPrint(id,html){
  let el=document.getElementById('printview');if(!el){el=document.createElement('div');el.id='printview';document.body.appendChild(el)}
  el.innerHTML=html||printHTML(id);document.body.classList.add('printing');
  const done=()=>{document.body.classList.remove('printing');el.innerHTML='';window.removeEventListener('afterprint',done)};
  window.addEventListener('afterprint',done);setTimeout(()=>window.print(),50)}
function shareText(id){
  const root=node(id),ST={offen:'☐',arbeit:'◐',erledigt:'☑'};
  const nm=l=>l.map(u=>uid(u)).filter(Boolean).map(u=>u.name).join(', ')||'–';
  const L=[];
  const one=(x,d)=>{const pad='   '.repeat(d);let t=`${pad}${ST[x.status]||'☐'} *${x.title}*`;
    const meta=[];if(x.start||x.due)meta.push(rangeText(x));const ow=d===0?x.leads:x.owners;if(ow.length)meta.push('Verantwortlich: '+nm(ow));if(meta.length)t+=' ('+meta.join(', ')+')';L.push(t);
    if(x.desc)L.push(pad+'   '+String(x.desc).replace(/\n/g,'\n'+pad+'   '));
    if(!NOEXT){
      SHIFTS.filter(q=>q.project_id===x.id).forEach(q=>{const su=SIGNUPS.filter(z=>z.shift_id===q.id).map(z=>z.user_id);L.push(`${pad}   • ${q.title}${q.zeit?' ('+q.zeit+')':''} ${su.length}/${q.slots}: ${nm(su)}`)});
      CKL.filter(l=>l.project_id===x.id).forEach(l=>{L.push(`${pad}   Checkliste ${l.title||''}`);CHECKS.filter(c=>c.list_id===l.id).sort((a,b)=>a.sort-b.sort).forEach(c=>L.push(`${pad}   ${c.done?'☑':'☐'} ${c.text}`))});
      RQS.filter(q=>q.project_id===x.id).forEach(q=>{const l=RSVPS.filter(r=>r.query_id===q.id),g=a=>l.filter(r=>r.answer===a).map(r=>r.user_id);L.push(`${pad}   ${q.title}: Ja ${g('ja').length} (${nm(g('ja'))}), Vielleicht ${g('vielleicht').length}, Nein ${g('nein').length}`)})}
    kids(x.id).forEach(c=>one(c,d+1))};
  one(root,0);
  return `Stand ${new Date().toLocaleDateString('de-DE')} · GKGR KooperationsTool\n\n`+L.join('\n')}
async function doShare(id){
  const text=shareText(id),title=node(id).title;
  try{if(navigator.share){await navigator.share({title,text});return}}catch(e){if(e&&e.name==='AbortError')return}
  window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank')}
const b64u=v=>{const p='='.repeat((4-v.length%4)%4),b=(v+p).replace(/-/g,'+').replace(/_/g,'/'),r=atob(b);return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function pushSubscribe(){
  try{if(!VAPID_PUBLIC||!S.user||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)||Notification.permission!=='granted')return false;
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID_PUBLIC)});
    const j=sub.toJSON();const r=await sb.from('push_subscriptions').upsert({endpoint:j.endpoint,user_id:S.user,p256dh:j.keys.p256dh,auth:j.keys.auth});
    return !r.error}catch(e){return false}}
const DELS=['ndel','msgdel','rqdel','shiftdel','polldel','ckdel','cldel','fbqdel','delproj'],HASED={ndel:'nedit',rqdel:'rqlimit'};
/* M122: alle Datums-/Zeitfelder als Symboltasten mit Wähler */
function enhancePickers(root){if(!root)return;
  root.querySelectorAll('input[type=date],input[type=time]').forEach(i=>{if(i.closest('.pkb'))return;
    const k=((i.id||'')+' '+(i.getAttribute('aria-label')||'')+' '+(i.dataset.chg||'')+' '+(i.dataset.dk||'')),dt=i.type==='date';
    const L=/(^|[-\s])(due|u|z2)([-\s]|$)|bis|Ende/i.test(k),R=!L&&/start|von|erster|beginn|z1/i.test(k);
    const b=document.createElement('label');b.className='pkb pkg';const lab=i.getAttribute('aria-label')||(dt?'Datum':'Uhrzeit');b.title=lab;
    const v=document.createElement('span');v.className='pkv';
    const sh=()=>{v.textContent=i.value?(dt?fmt(i.value):i.value):'';b.classList.toggle('has',!!i.value);b.classList.toggle('yr',dt&&/\d{4}$/.test(v.textContent))};
    const a=d=>`<svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${PKAR[d]}</svg>`,I=ic(dt?'cal':'clock',24);
    i.parentNode.insertBefore(b,i);b.innerHTML=L?a('l')+I:R?I+a('r'):I;b.appendChild(v);b.appendChild(i);i.style.width='';
    i.addEventListener('click',()=>{try{i.showPicker()}catch(e){}});i.addEventListener('input',sh);i.addEventListener('change',sh);sh();
  })}
function enhanceTbMenu(root){root.querySelectorAll('.tbmenu .rbtn').forEach(b=>{if(b.querySelector('.tbl'))return;b.classList.remove('rbtn','sm');b.classList.add('tbi');b.setAttribute('role','menuitem');const l=document.createElement('span');l.className='tbl';l.textContent=b.title||b.getAttribute('aria-label')||'';b.appendChild(l);if(b.dataset.act==='delproj')b.classList.add('danger')})}
function enhanceDelete(root){
  if(!S.ed)S.ed=new Set();
  root.querySelectorAll(DELS.map(a=>`[data-act="${a}"]`).join()).forEach(b=>{
    if(b.closest('.tbmenu')||b.classList.contains('noenh'))return;
    const a=b.dataset.act,k=a+':'+(b.dataset.id||'')+':'+(b.dataset.i||'')+':'+(b.dataset.p||''),open=S.ed.has(k),row=b.parentElement;
    const ex=HASED[a]&&row.querySelector(`[data-act="${HASED[a]}"]`);
    if(ex)ex.dataset.edk=k;
    else{const t=document.createElement('button');t.className='rbtn sm';t.dataset.act='edtog';t.dataset.id=k;t.title='Bearbeiten';t.setAttribute('aria-label','Bearbeiten');t.setAttribute('aria-expanded',open);t.innerHTML=ic('pencil',16);b.before(t)}
    if(open){const d=document.createElement('div');d.className='edrow';b.className='btn sm ghost edel';b.innerHTML=ic('trash',16)+'Löschen';d.appendChild(b);row.after(d)}else b.remove();
  })
}
function jumpTo(root){
  if(S.jump){S.jumpK=S.jump;S.jump=null;S.jumpT=Date.now()+1800;S.jumpF=1}
  if(!S.jumpK||Date.now()>S.jumpT)return;
  const k=S.jumpK,b=[...root.querySelectorAll('[data-act="xtog"]')].find(x=>x.dataset.id===k),sec=b&&b.closest('section');
  if(!sec)return;
  const go=()=>{const y=sec.getBoundingClientRect().top+scrollY-8;scrollTo(0,y);const m=$('#main');if(m&&m.scrollHeight>m.clientHeight+4)m.scrollTop=sec.offsetTop-8};
  go();[80,250,600,1100].forEach(t=>setTimeout(()=>{if(Date.now()<S.jumpT)go()},t));
  if(S.jumpF){S.jumpF=0;sec.classList.add('flash');setTimeout(()=>sec.classList.remove('flash'),2200)}
}
function enhanceInitials(root){
  root.querySelectorAll('.chip,.oa').forEach(el=>{
    if(el.dataset.ini||!el.querySelector('.av'))return;el.dataset.ini='1';
    [...el.childNodes].forEach(n=>{if(n.nodeType===3&&n.textContent.trim()){const sp=document.createElement('span');sp.className='nm';sp.textContent=n.textContent;n.replaceWith(sp)}});
    el.querySelectorAll(':scope>span:not(.av):not(.nm):not(.ord)').forEach(q=>q.classList.add('nm'));
    if(el.querySelector('.nm'))el.classList.add('ini');
  });
}
function fitAvatars(root){
  root.querySelectorAll('.avs.fit').forEach(el=>{
    const k=[...el.children];if(k.length<2)return;k.forEach(c=>c.style.marginLeft='');
    const w=k[0].offsetWidth||28,avail=el.clientWidth,need=k.length*w;
    if(need>avail){const ov=Math.min(w-8,(need-avail)/(k.length-1));k.slice(1).forEach(c=>c.style.marginLeft='-'+ov.toFixed(1)+'px')}
  });
}
const BTN_IC={polldel:'trash',grpdel:'trash',purge:'trash',purgeall:'trash',archdel:'trash',archdelall:'trash',unarchive:'refresh',restore:'refresh',copy:'copy',shiftadd:'plus',grpadd:'plus'};
function enhanceButtons(root){
  root.querySelectorAll('.btn[data-act]').forEach(b=>{
    if(b.dataset.bi||b.querySelector('svg'))return;b.dataset.bi='1';const i=BTN_IC[b.dataset.act];if(i)b.insertAdjacentHTML('afterbegin',ic(i,16));
  });
}
function enhanceExplain(root){
  root.querySelectorAll('p.hint,span.hint').forEach(el=>{
    if(el.closest('.authwrap,.modal,#modal,.empty')||el.querySelector('input,button,a')||el.classList.contains('grow'))return;
    const t=el.textContent.trim();
    if(/^(Noch (keine|nichts)|Du machst)/.test(t))return;
    if(/(bekommen?|bekommt) eine Mitteilung$/.test(t)||/\.$/.test(t)&&t.length>=28)el.remove();
  });
}
function enhanceVoice(root){
  if(!(window.SpeechRecognition||window.webkitSpeechRecognition))return;
  root.querySelectorAll('textarea#msg,textarea[id^="nn-"],textarea[id^="ne-"]').forEach(t=>{
    if(t.dataset.mic)return;t.dataset.mic='1';
    const b=document.createElement('button');b.type='button';b.className='micbtn'+(VOICE.id===t.id?' on':'');b.dataset.mic=t.id;b.setAttribute('aria-label','Spracheingabe');b.title='Spracheingabe';b.innerHTML=ic('mic',20);const bar=t.parentElement.querySelector('.chatbar')||(t.nextElementSibling&&t.nextElementSibling.matches('.crow')?t.nextElementSibling:t.parentElement.querySelector(':scope>.crow'));if(bar)bar.insertBefore(b,bar.firstChild);else t.insertAdjacentElement('afterend',b);
  });
}
const VOICE={id:null,rec:null};
function voiceToggle(id){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;
  if(VOICE.rec){try{VOICE.rec.stop()}catch(e){}const same=VOICE.id===id;VOICE.rec=null;VOICE.id=null;document.querySelectorAll('.micbtn.on').forEach(b=>b.classList.remove('on'));if(same)return}
  const r=new SR();r.lang='de-DE';r.continuous=true;r.interimResults=false;VOICE.rec=r;VOICE.id=id;
  document.querySelectorAll('.micbtn').forEach(b=>b.classList.toggle('on',b.dataset.mic===id));
  r.onresult=ev=>{const t=document.getElementById(id);if(!t)return;let add='';for(let i=ev.resultIndex;i<ev.results.length;i++)if(ev.results[i].isFinal)add+=ev.results[i][0].transcript;
    if(add){t.value=(t.value&&!/\s$/.test(t.value)?t.value+' ':t.value)+add.trim();t.dispatchEvent(new Event('input',{bubbles:true}))}};
  r.onend=()=>{if(VOICE.rec===r){VOICE.rec=null;VOICE.id=null;document.querySelectorAll('.micbtn.on').forEach(b=>b.classList.remove('on'))}};
  r.onerror=()=>{};try{r.start()}catch(e){}
}
function render(){
  const app=$('#app'),main=$('#main');
  const ae=document.activeElement,keep=ae&&main.contains(ae)&&ae.id?{id:ae.id,s:ae.selectionStart,e:ae.selectionEnd}:null;
  const st=main.scrollTop,lg0=$('#chatlog'),lgTop=lg0?lg0.scrollTop:0,lgNear=lg0?(lg0.scrollHeight-lg0.scrollTop-lg0.clientHeight<80):true;
  app.classList.toggle('auth',!!S.auth);
  if(S.auth){main.innerHTML=authView();$('#modal').innerHTML='';document.title='GKGR KooperationsTool';return}
  if(S.view==='home'&&MOD_ON('kacheln_weg'))S.view='projects';
  if(S.view==='table'&&MOD_ON('immer_baum'))S.view='projects';/*M178*/
  if(S.view==='admin'&&!(isAdm()||isVor()||isPLG()))S.view='today';
  if(S.sel&&!/^(__|stub:)/.test(S.sel)&&!node(S.sel))S.sel=null;
  {const hk=S.view+'|'+(S.view==='projects'?(S.sel||''):'');
   if(S.hk!==hk){try{if(S.hk===undefined)history.replaceState({hk},'',location.pathname);else history.pushState({hk},'',location.pathname)}catch(e){}S.hk=hk}}
  $('#side').innerHTML=side();$('#top').innerHTML=topbar();$('#corner').innerHTML=S.auth?'':syncHTML()+themeBtn();$('#tabs').innerHTML=tabs();
  main.innerHTML=VIEWS[S.view]();
  if(typeof phNeedAsk==='function'&&!S.phAsked&&phNeedAsk()){S.phAsked=1;S.modal={phask:1}}/*M180*/
  const _om=$('#modal .modal.tmv2'),_os=_om?_om.scrollTop:0;/*M233*/const _tl=$('#modal .tmliste'),_ts=_tl?_tl.scrollTop:0;/*M285*/
  $('#modal').innerHTML=modal();if(_ts){const n=$('#modal .tmliste');if(n)n.scrollTop=_ts}if(_om&&MOD_ON('balken_fest')){const _nm=$('#modal .modal.tmv2');if(_nm){_nm.classList.add('still');_nm.scrollTop=_os}}enhanceExplain(main);jumpTo(main);if(typeof mlScrollTo==='function')mlScrollTo(main);rightsHide(main);enhanceDelete(main);if(typeof enhanceAnf==='function')enhanceAnf(main);enhanceTbMenu(main);if(MOD_ON('pickertasten')){enhancePickers(main);enhancePickers($('#modal'))}enhanceInitials(main);enhanceVoice(main);document.body.classList.toggle('sortmode',!!S.sortmode);enhanceButtons(main);fitAvatars(main);enhanceCombos(main);enhanceCombos($('#modal'));if(typeof enhanceTime==='function'){enhanceTime(main);enhanceTime($('#modal'))}if(typeof enhanceLater==='function')enhanceLater(main);if(typeof enhanceMonths==='function')enhanceMonths(main);
  main.scrollTop=st;
  const lg=$('#chatlog');if(lg){lg.scrollTop=(lgNear||S.lastSel!==S.sel)?lg.scrollHeight:lgTop}
  S.lastSel=S.sel;syncChip();
  if(keep){const el=document.getElementById(keep.id);if(el){el.focus();try{el.setSelectionRange(keep.s,keep.e)}catch(_){}}}
  const u=unread();document.title=(u?'('+u+') ':'')+'GKGR KooperationsTool';
  if(S.view==='projects'&&S.sel&&node(S.sel)&&MSGS[S.sel]===undefined)ensureMsgs(S.sel);
}


/* ---------- Ansichten ---------- */
function side(){
  const items=navItems();
  return `<div class="brand"><img class="logo" src="${LOGO}" alt="Logo GKGR"><div><b>GKGR KooperationsTool</b></div></div>
  <div class="nav">${items.map(i=>`<button data-act="${i.act||'nav'}" data-id="${i.id}" class="${i.pulse?'pulse':''}${i.desk?' deskonly':''}${i.mneu?' trole':''}" ${(S.view===i.id||(i.id==='projects'&&(S.view==='home'||S.view==='cal'||S.view==='table')))?'aria-current="page"':''}>${ic(i.ic)}${i.t}${i.b?`<span class="badge">${i.b}</span>`:''}</button>`).join('')}</div>`;
}
function navItems(){
  const a=[{id:'today',t:MOD_ON('neues')?'Neues':'Aktuell',ic:MOD_ON('neues')?'bell':'cal',b:(NOEXT?0:openItems().length)+(typeof ttAktList==='function'?ttAktList().length:0)+(typeof tmOpen==='function'?tmOpen().length:0)+unread()+(isAdm()?GREQ.length:0)},{id:'projects',t:'Projekte',ic:'folder',tic:MOD_ON('projekte_icon')?'listgear':0,tneu:MOD_ON('projekte_icon')},{id:'meins',t:'Meins',ic:'check',tic:MOD_ON('meins_icon')?'cal':0,tneu:MOD_ON('meins_icon'),b:myEsc(),pulse:!MOD_ON('meins_ruhig')&&NODES.some(x=>x.owners.includes(S.user)&&x.status!=='erledigt'&&(x.due===TODAY||x.start===TODAY))},{id:'konto',t:'Konto',ic:MOD_ON('konto_symbol')?'user':'users'}];
  if(canRoot()&&MOD_ON('dashboard'))a.splice(2,0,{id:'dash',t:'Dashboard',ic:'dash',desk:1});
  if(isAdm()||isVor())a.push({id:'admin',t:'Mitglieder',ic:'users',b:PENDING.length});
  else if(isPLG())a.push({id:'admin',t:'Gruppen',ic:'grp'});
  if(S.realAdm)a.push({id:'trole',act:'trole',t:S.trole==='mitglied'?'Mitglied':'Admin',ic:S.trole==='mitglied'?'eye':'gear',mneu:1});/*M151*/
  return a;
}
function topbar(){return `<img class="logo" src="${LOGO}" alt="Logo GKGR"><b class="ttl">GKGR KooperationsTool</b><span class="grow"></span>${syncHTML()}${themeBtn()}`}
function tabs(){return navItems().map(i=>`<button data-act="${i.act||'nav'}" data-id="${i.id}" class="${i.pulse?'pulse':''}${i.desk?' deskonly':''}${i.mneu||i.tneu?' trole':''}" ${(S.view===i.id||(i.id==='projects'&&(S.view==='home'||S.view==='cal'||S.view==='table')))?'aria-current="page"':''}><span class="tic">${ic(i.tic||i.ic,22)}${i.b?`<span class="badge">${i.b}</span>`:''}</span><span class="tl${MOD_ON('tablabels')?' tlall':''}">${i.t}</span></button>`).join('')}

function row(x,showPath=true){
  const o=x.owners.length?`<div class="avs">${x.owners.map((u,i)=>`<span class="oa"><b class="ord">${i+1}</b>${av(u)}</span>`).join('')}</div>`:x.parent?'<span class="open-tag">unbesetzt</span>':'';
  return `<div class="trow2">${dotBtn(x)}
  <button class="grow" data-act="open" data-id="${x.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(x.title)}</div>${showPath?`<div class="p">${esc(pathText(x.id))}</div>`:''}</button>
  ${duePill(x)}${o}</div>`;
}

function home(){
  const all=NODES.filter(isLeaf);
  const hid=hidSet(),mine=NODES.filter(x=>x.owners.includes(S.user)&&x.status!=='erledigt'&&!hid.has(x.id));
  const open0=all.filter(x=>x.parent&&!x.owners.length&&x.status!=='erledigt'&&pub(x)),open=open0.filter(x=>!hid.has(x.id)),nHid=open0.length-open.length+NODES.filter(x=>x.owners.includes(S.user)&&x.status!=='erledigt'&&hid.has(x.id)).length;
  const escSet=new Set(escList().map(x=>x.id));
  const next=mine.slice().sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')).slice(0,6);
  
  const evs=NODES.filter(x=>!x.parent).sort((a,b)=>(a.start||a.due||'9').localeCompare(b.start||b.due||'9'));
  return `<div class="page"><div class="page-head ovhead"><div><h1>Projekte</h1></div><div class="ovtools">${ovSeg('home')}${(isGuest()||(MOD_ON('feste_rechte')&&!canRoot()&&!NODES.some(x=>canMng(x.id))))?'':`<button class="btn pri" data-act="newproj">${ic('plus')}Neues Projekt</button>`}</div></div>
  <section><div class="crow" style="margin-bottom:10px"><h2 style="margin:0">Veranstaltungen</h2></div>${evs.length?'':'<div class="card empty">Noch keine Veranstaltung sichtbar. Lege die erste an oder lass dich von jemandem eintragen.</div>'}<div class="evgrid">${evs.map(e=>{const p=progress(e.id),pc=p.all?Math.round(p.done/p.all*100):0,d=e.due?diff(e.due):null;return `<button class="card evcard" data-act="open" data-id="${e.id}"><h3>${esc(e.title)}${escMark(e.id,18)}</h3><span class="hint">${rangeText(e)}${d===null?'':' · '+(d<0?'vorbei':d===0?'heute':'in '+d+' Tagen')}</span><div class="bar"><i style="width:${pc}%"></i></div><span class="hint">${p.done} von ${p.all} Aufgaben erledigt</span></button>`}).join('')}</div></section><div class="arcrow"><button class="btn sm ghost" data-act="nav" data-id="projects" data-sel="__arch">${ic('box',16)}Archiv <b>${ARCHR.length}</b></button><button class="btn sm ghost" data-act="nav" data-id="projects" data-sel="__trash">${ic('trash',16)}Papierkorb <b>${TRASH.length}</b></button></div></div>`;
}

const openCnt=id=>leaves(id).filter(x=>x.status!=='erledigt').length;
function groupHTML(list,evs,key,label,rowFn,empty){
  if(!list.length)return `<p class="empty">${empty}</p>`;
  const by={};list.forEach(x=>{(by[rootOf(x.id).id]=by[rootOf(x.id).id]||[]).push(x)});
  return `<div class="freelist">${evs.filter(e=>by[e.id]).map(e=>{const l=by[e.id].sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')),k=key+':'+e.id,op=S.gx.has(k);
    return `<div class="grp"><button class="grp-h" data-act="gtog" data-id="${k}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">${esc(e.title)}<small>${openCnt(e.id)} offen gesamt</small></span>${key==='mine'&&(MOD_ON('weniger')?(m=>l.some(x=>m.has(x.id)))(todoMap()):l.some(x=>escList().includes(x)))?`<span class="wt" title="Enthält eskalierte Einträge" aria-label="Eskaliert">${ic('warn',20)}</span>`:''}<span class="pill rot">${l.length} ${label}</span></button>${op?l.map(rowFn).join(''):''}<button class="btn sm ghost" data-act="open" data-id="${e.id}" style="display:${op?'inline-flex':'none'};margin:4px 0 0 8px">Veranstaltung öffnen</button></div>`}).join('')}</div>`;
}
const hidSet=()=>new Set(HID.filter(h=>h.user_id===S.user).map(h=>h.project_id));
function freeHTML(open,evs){
  const row=x=>{const mid=anc(x.id).slice(1,-1).map(a=>a.title).join(' › ');
    return `<div class="trow2"><div class="grow"><button data-act="open" data-id="${x.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(x.title)}</div>${mid||x.wish?`<div class="p">${esc(mid)}${mid&&x.wish?' · ':''}${esc(x.wish)}</div>`:''}</button></div>${duePill(x)}<span class="frbtn"><button class="btn sm pri" data-act="own" data-id="${x.id}">Ich übernehme</button><button class="btn sm" data-act="nohide" data-id="${x.id}">Nichts für mich</button></span></div>`};
  return groupHTML(open,evs,'free','frei',row,'Alle Aufgaben sind besetzt.');
}
const ESC='__esc',ARCH='__arch',TRSH='__trash';
function escList(){
  return NODES.filter(x=>{
    if(!isLeaf(x)||x.status==='erledigt'||!pub(x))return false;
    const e=x.due||x.start;if(!e)return false;const d=diff(e);
    return d<=0||(x.parent&&!x.owners.length&&d<7);
  });
}
/*M149 Warndreieck: nur wo ich etwas tun muss*/
function todoMap(){
  const m=new Map();if(NOEXT||isGuest())return m;const u=S.user;
  escList().forEach(x=>{const r=rootOf(x.id),d=diff(x.due||x.start);if((x.owners.includes(u)&&d<=0)||(r&&(r.leads.includes(u)||r.created_by===u)))m.set(x.id,'')});
  openItems(false).forEach(o=>{if(o.k==='Umfrage')m.set(o.n,'poll');else if(o.k==='Besetzung')m.set(o.n,m.get(o.n)||'bes');else if(o.k==='Zu-/Absage')m.set(o.n,m.get(o.n)||'rsvp');else if(o.k==='Vorschlag'&&!m.has(o.n))m.set(o.n,'')});
  if(typeof ttTodo==='function')ttTodo(m);/*M156*/
  return m}
function escMap(){if(MOD_ON('weniger')){const m=new Map();todoMap().forEach((j,id)=>{m.set(id,'self');let p=node(id)&&node(id).parent?node(node(id).parent):null;while(p){if(!m.has(p.id))m.set(p.id,'sub');p=p.parent?node(p.parent):null}});return m}
  const m=new Map();escList().forEach(x=>{m.set(x.id,'self');let p=x.parent?node(x.parent):null;while(p){if(!m.has(p.id))m.set(p.id,'sub');p=p.parent?node(p.parent):null}});return m}
/*M146 Entwurf-Marke*/const draftTag=id=>{const x=node(id);return x&&!x.parent&&x.draft?'<span class="drft" title="Entwurf: noch nicht veröffentlicht">Entwurf</span>':''};
const escMark=(id,sz=16,m)=>{const t=(m||escMap()).get(id);if(!t)return draftTag(id);if(MOD_ON('weniger')){const l=t==='self'?'Hier ist etwas für dich zu tun':'Darunter ist etwas für dich zu tun';return `<span class="wt" data-act="todogo" data-id="${id}" title="${l}" role="button" aria-label="${l}">${ic('warn',sz)}</span>`+draftTag(id)}const l=t==='self'?'Eskaliert: überfällig, heute fällig oder unbesetzt und bald fällig':'Enthält eskalierte Aufgaben';return `<span class="wt" title="${l}" role="img" aria-label="${l}">${ic('warn',sz)}</span>`+draftTag(id)};
function escHTML(){
  const l=escList(),evs=NODES.filter(x=>!x.parent).sort((a,b)=>(a.start||a.due||'9').localeCompare(b.start||b.due||'9'));
  const by={};l.forEach(x=>{(by[rootOf(x.id).id]=by[rootOf(x.id).id]||[]).push(x)});
  const row=x=>{const mid=anc(x.id).slice(1,-1).map(a=>a.title).join(' › ');const d=diff(x.due||x.start);
    const why=[];if(d<0)why.push('überfällig');else if(d===0)why.push('heute fällig, nicht erledigt');if(x.parent&&!x.owners.length)why.push('unbesetzt');
    return `<div class="trow2">${dotBtn(x)}<div class="grow"><button data-act="open" data-id="${x.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(x.title)}</div><div class="p">${esc(mid)}${mid?' · ':''}${esc(why.join(', '))}</div></button></div>${duePill(x)}${x.owners.length?`<div class="avs">${x.owners.map(av).join('')}</div>`:`<button class="btn sm pri" data-act="own" data-id="${x.id}">Ich übernehme</button>`}</div>`};
  return `<div class="card">${ib('back','Zurück','back',{sm:1})}<h2 style="margin-top:8px">Eskalation <span class="hint">${l.length}</span></h2>
  <p class="hint" style="margin:0 0 10px">Unbesetzte Aufgaben, die in weniger als 7 Tagen enden, und Aufgaben, die am Fälligkeitstag oder danach noch nicht erledigt sind.</p>
  ${l.length?`<div class="freelist">${evs.filter(e=>by[e.id]).map(e=>{const g=by[e.id].sort((a,b)=>(a.due||a.start||'9').localeCompare(b.due||b.start||'9'));
   return `<div class="grp"><button class="grp-h" data-act="open" data-id="${e.id}"><span>${esc(e.title)}</span><span class="pill rot">${g.length}</span></button>${g.map(row).join('')}</div>`}).join('')}</div>`:'<p class="empty">Nichts eskaliert. Alles im grünen Bereich.</p>'}</div>`;
}
function treeHTML(){
  if(MOD_ON('baumdesign'))return treeZW();
  const roots=NODES.filter(x=>!x.parent).sort((a,b)=>(a.start||a.due||'9').localeCompare(b.start||b.due||'9'));
  const rec=(x,d)=>{
    const k=kids(x.id),op=S.open.has(x.id),p=d===0?progress(x.id):null;
    return `<div class="trow l${d} ${S.sel===x.id?'sel':''}" style="padding-left:${8+d*18}px" data-act="sel" data-id="${x.id}">
    <button class="car ${k.length?(op?'open':''):'none'}" data-act="tog" data-id="${x.id}" aria-label="${op?'Zuklappen':'Aufklappen'}">${ic('caret',16)}</button>
    <span class="sd ${x.status}" title="${SL[x.status]}"></span>${d===0?`<span class="evd" style="background:${evColor(x.id)}"></span>`:''}<span class="cn">${esc(x.title)}</span>${escMark(x.id,15,em)}${p?`<span class="cnt">${p.done}/${p.all}</span>`:''}${!x.owners.length&&isLeaf(x)&&x.status!=='erledigt'?'<span class="pill rot" style="padding:0 6px;font-size:11px">frei</span>':''}</div>`
    +(k.length&&op?k.map(c=>rec(c,d+1)).join(''):'');
  };
  const em=escMap();
  const lockrow=z=>`<div class="trow l0 ${S.sel==='stub:'+z.id?'sel':''}" style="padding-left:8px" data-act="sel" data-id="stub:${z.id}"><span class="sd lk" title="Geschlossen: Beitritt anfragen" aria-hidden="true">${ic('lock',16)}</span><span class="cn">${esc(z.title)}<span class="sr-only"> (geschlossen)</span></span></div>`;
  const sp=(id,ico,txt,n)=>`<div class="trow l0 ${S.sel===id?'sel':''}" style="padding-left:8px" data-act="sel" data-id="${id}"><span class="sd" style="background:#9a9a9a"></span><span class="cn">${ic(ico,14)} ${txt}</span><span class="cnt">${n}</span></div>`;
  return roots.map(r=>rec(r,0)).join('')+STUBS.map(lockrow).join('')+'<div style="height:30px"></div>'+sp(ARCH,'box','Archiv',ARCHR.length)+sp(TRSH,'trash','Papierkorb',TRASH.length);
}
/*M138 Projektbaum: Datumsspalte, Farbstreifen, Fortschrittsbalken, Baumlinien*/
function treeZW(){
  const em=escMap(),end=x=>x.due||x.start||'',beg=x=>x.start||x.due||'';
  const all=NODES.filter(x=>!x.parent),fut=all.filter(x=>!end(x)||end(x)>=TODAY).sort((a,b)=>(beg(a)||'9').localeCompare(beg(b)||'9')),past=all.filter(x=>end(x)&&end(x)<TODAY).sort((a,b)=>end(b).localeCompare(end(a)));
  const dcol=d=>{if(!d)return '<div class="zwd tzd" aria-hidden="true"><span class="zww">–</span></div>';const t=new Date(d+'T12:00');return `<div class="zwd tzd" aria-hidden="true"><span class="zwn">${t.getDate()}</span><span class="zww">${MON[t.getMonth()].slice(0,3)}</span></div>`};
  const ok=`<span class="tzok" title="Erledigt" aria-label="Erledigt">${ic('check',14)}</span>`;
  const car=(x,k,op)=>k.length?`<button class="car ${op?'open':''}" data-act="tog" data-id="${x.id}" aria-label="${op?'Zuklappen':'Aufklappen'}" aria-expanded="${op}">${ic('caret',16)}</button>`:'<span class="car none"></span>';
  const side=x=>{const k=kids(x.id);if(x.status==='erledigt'&&!k.length)return ok;if(k.length){const p=progress(x.id);return p.all&&p.done===p.all?ok:`<span class="cnt">${p.done}/${p.all}</span>`}
    return x.status==='inarbeit'||x.status==='in_arbeit'||x.status==='arbeit'?`<span class="tzst">${esc(SL[x.status]||'')}</span>`:''};
  const sub=x=>{const k=kids(x.id),op=S.open.has(x.id);
    return `<div class="tzi"><div class="trow tzr ${S.sel===x.id?'sel':''}" data-act="sel" data-id="${x.id}">${car(x,k,op)}<span class="cn">${esc(x.title)}</span>${x.own&&(x.start||x.due)?`<span class="tzdt">${esc(rangeText0(x))}</span>`:''}${!x.owners.length&&isLeaf(x)&&x.status!=='erledigt'?'<span class="pill rot tzfrei">frei</span>':''}${escMark(x.id,15,em)}${side(x)}</div>${k.length&&op?`<div class="tzkids">${k.map(sub).join('')}</div>`:''}</div>`};
  const root=x=>{const k=kids(x.id),op=S.open.has(x.id),p=progress(x.id),fertig=x.status==='erledigt'||(p.all&&p.done===p.all),pr=p.all?Math.round(p.done/p.all*100):0;
    return `<div class="tzp${end(x)&&end(x)<TODAY?' vorbei':''}" style="--pc:${evColor(x.id)}"><div class="tzg">${MOD_ON('spanne')&&x.start&&x.due&&x.due>x.start?zwSpan(x.start,x.due,'mon'):dcol(beg(x))}<div class="tzm"><div class="trow l0 tzr ${S.sel===x.id?'sel':''}" data-act="sel" data-id="${x.id}">${car(x,k,op)}<span class="cn">${esc(x.title)}</span>${escMark(x.id,16,em)}${fertig?ok:''}</div>${p.all&&!fertig?`<div class="tzbar" data-act="sel" data-id="${x.id}"><span class="tzb" role="progressbar" aria-valuemin="0" aria-valuemax="${p.all}" aria-valuenow="${p.done}" aria-label="Fortschritt"><i style="width:${pr}%"></i></span><span class="tzbt">${p.done} von ${p.all} erledigt</span></div>`:''}${k.length&&op?`<div class="tzkids">${k.map(sub).join('')}</div>`:''}</div></div></div>`};
  const lock=z=>`<div class="tzp tzlock" style="--pc:transparent"><div class="tzg"><div class="zwd tzd" aria-hidden="true">${ic('lock',18)}</div><div class="tzm"><div class="trow l0 tzr ${S.sel==='stub:'+z.id?'sel':''}" data-act="sel" data-id="stub:${z.id}"><span class="cn">${esc(z.title)}</span><span class="tzst">geschlossen</span></div></div></div></div>`;
  const foot=`<div class="tzfoot"><button class="tzf ${S.sel===ARCH?'sel':''}" data-act="sel" data-id="${ARCH}">${ic('box',16)}Archiv <b>${ARCHR.length}</b></button><button class="tzf ${S.sel===TRSH?'sel':''}" data-act="sel" data-id="${TRSH}">${ic('trash',16)}Papierkorb <b>${TRASH.length}</b></button></div>`;
  return `<div class="tzweg">${fut.map(root).join('')}${STUBS.map(lock).join('')}${past.length?`<div class="tzvh">Vergangen</div>${past.map(root).join('')}`:''}</div>${foot}`;
}
function projects(){
  return `<div class="page"><div class="page-head ovhead"><div><h1>Projekte</h1></div><div class="ovtools">${ovSeg('projects')}${(isGuest()||(MOD_ON('feste_rechte')&&!canRoot()&&!NODES.some(x=>canMng(x.id))))?'':`<button class="btn pri" data-act="newproj">${ic('plus')}Neues Projekt</button>`}</div></div>
  <div class="split ${S.sel?'has-sel':''}"><div class="card tree" id="tree">${NODES.length?treeHTML():'<p class="empty">Noch keine Projekte.</p>'}</div><div class="detail ${S.sel&&node(S.sel)&&roFor(S.sel)?'ro-mode':''}">${S.sel===ESC?escHTML():S.sel===ARCH?archHTML():S.sel===TRSH?trashHTML():String(S.sel||'').startsWith('stub:')?stubHTML(S.sel.slice(5)):S.sel?detail(S.sel):'<div class="card empty">Wähle links eine Veranstaltung oder Aufgabe.</div>'}</div></div></div>`;
}

/* ---------- Heute (2.45) ---------- */
/* M99: offene Serien-Abfragen zählen als eine Anfrage (die erste offene, mit Seriennamen) */
function rqOne(L){if(!MOD_ON('rsvp_serie'))return L;L=[...L].sort((a,b)=>(rqD(a)||'9').localeCompare(rqD(b)||'9'));const seen=new Set();return L.filter(q=>{const k0=rqSer(q);if(k0===null)return true;const k=q.project_id+'|'+k0;if(seen.has(k))return false;seen.add(k);return true}).map(q=>{const k0=rqSer(q);if(k0===null)return q;const G=L.filter(z=>rqSer(z)===k0&&z.project_id===q.project_id),n=G.length;if(n<2)return q;if(MOD_ON('serie_aktuell'))return {...q,title:q.title+' (+'+(n-1)+' weitere)',_ser:G.map(z=>z.id)};return {...q,title:k0+' ('+n+' Termine offen)'}})}
function rsvpOpenList(){
  if(NOEXT||isGuest())return [];const u=S.user,L=[];
  NODES.forEach(x=>{const r=rootOf(x.id);if(!r||r.arch||x.arch||staleNode(x.id)||!x.mods.has('rsvp'))return;
    if(!anc(x.id).some(a=>a.members.includes(u)||a.owners.includes(u))&&!(MOD_ON('aktuell_gruppe')&&PGRP.some(q=>q.project_id===r.id&&GMEM.some(m=>m.group_id===q.group_id&&m.user_id===u))))return;
    rqOne(RQS.filter(q=>q.project_id===x.id&&!q.closed&&!(RQT()&&q.datum&&q.datum<TODAY)&&!(MOD_ON('vergangen_weg')&&rqD(q)&&rqD(q)<TODAY)/*M187*/&&!RSVPS.some(z=>z.query_id===q.id&&z.user_id===u&&!anfRecent(z.updated_at||z.created_at)))).forEach(q=>L.push({q,x}))});
  return L.sort((a,b)=>(a.x.start||a.x.due||'9').localeCompare(b.x.start||b.x.due||'9'));
}
function shOpen(x,u){const fr=s=>SIGNUPS.filter(z=>z.shift_id===s.id).length<s.slots||SIGNUPS.some(z=>z.shift_id===s.id&&z.user_id===u&&anfRecent(z.created_at));
  const L=SHIFTS.filter(s=>s.project_id===x.id&&(!s.datum||s.datum>=TODAY)&&fr(s)&&!SIGNUPS.some(z=>z.shift_id===s.id&&z.user_id===u&&!anfRecent(z.created_at))&&!NOS.some(z=>z.shift_id===s.id&&z.user_id===u&&!anfRecent(z.created_at))).sort((a,b)=>String(a.datum||'9').localeCompare(String(b.datum||'9'))||(a.sort||0)-(b.sort||0));
  const by=new Map();L.forEach(s=>{const k=s.title.trim();if(!by.has(k))by.set(k,[]);by.get(k).push(s)});
  return [...by.values()].map(G=>G.length<2?G[0]:{...G[0],_ser:G.map(s=>s.id)})}
function shOpenList(){
  if(NOEXT||isGuest()||!MOD_ON('serie_aktuell'))return [];const u=S.user,L=[];
  NODES.forEach(x=>{const r=rootOf(x.id);if(!r||r.arch||x.arch||staleNode(x.id)||!x.mods.has('shifts'))return;
    if(!anc(x.id).some(a=>a.members.includes(u)||a.owners.includes(u))&&!(MOD_ON('aktuell_gruppe')&&PGRP.some(q=>q.project_id===r.id&&GMEM.some(m=>m.group_id===q.group_id&&m.user_id===u))))return;
    shOpen(x,u).forEach(s=>L.push({s,x}))});
  return L.sort((a,b)=>String(a.s.datum||'9').localeCompare(String(b.s.datum||'9')));
}
function myShifts(){const dd=x=>{const r=rootOf(x.id);return x.start||x.due||(r&&(r.start||r.due))||''};
  return NOEXT?[]:SIGNUPS.filter(z=>z.user_id===S.user).map(z=>{const q=SHIFTS.find(v=>v.id===z.shift_id),nd=q&&node(q.project_id);return q&&nd&&rootOf(nd.id)&&!rootOf(nd.id).arch?{q,nd,d:dd(nd)}:null}).filter(z=>z&&(!z.d||z.d>=TODAY)).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'))}
function shiftsSec(){const sh=myShifts();if(!sh.length)return '';return `<section class="card"><h2>Meine Schichten <span class="hint">${sh.length}</span></h2><div class="list">${sh.slice(0,8).map(z=>`<button class="trow2 actrow" data-act="open" data-id="${z.nd.id}"><span class="pill gelb">${z.d?(diff(z.d)===0?'Heute':diff(z.d)===1?'Morgen':fmt(z.d)):'ohne Datum'}</span><span class="grow"><span class="t" style="display:block">${esc(z.q.title)}${sWhen(z.q)?' · '+esc(sWhen(z.q)):''}</span><span class="p" style="display:block">${esc(anc(z.nd.id).map(a=>a.title).join(' › '))}</span></span></button>`).join('')}</div></section>`}
/*M139 Aktuell: offene Anfragen nach Tagen mit Datumsspalte (wie Meins)*/
function aktDays(L){
  const by=new Map();L.sort((a,b)=>(a.d||'9').localeCompare(b.d||'9')).forEach(i=>{const k=i.d||'';(by.get(k)||by.set(k,[]).get(k)).push(i)});
  let lm=null;
  return `<div class="zwweg akw">${[...by.entries()].map(([d,l])=>{let mh='';if(d){const m=d.slice(0,7);if(m!==lm){lm=m;mh=`<div class="zwmon">${esc(MON[+d.slice(5,7)-1]+(d.slice(0,4)!==TODAY.slice(0,4)?' '+d.slice(0,4):''))}</div>`}}else mh='<div class="zwmon">Ohne Termin</div>';
    return mh+`<div class="zwday${d===TODAY?' heute':''}"><div class="zwr">${d?zwDate(d):'<div class="zwd" aria-hidden="true"><span class="zww">–</span></div>'}<div class="list akl">${l.map(i=>i.h).join('')}</div></div></div>`}).join('')}</div>`;
}
let AKT_LEER='';
function today(){
  const RUHIG=MOD_ON('aktuell_ruhig');/*M152 Offene Anfragen nur Text*/
  const hid=hidSet(),dd=x=>{const r=rootOf(x.id);return x.start||x.due||(r&&(r.start||r.due))||''};
  const rs=rsvpOpenList(),rest=NOEXT?[]:openItems(false).filter(r=>r.k!=='Zu-/Absage'&&!r._sh),shs=shOpenList();
  const open0=NODES.filter(isLeaf).filter(x=>x.parent&&!x.owners.length&&x.status!=='erledigt'&&pub(x)),SPL=MOD_ON('spaeter_gruppe')?addDays(TODAY,28):null/*M185*/,openA=open0.filter(x=>!hid.has(x.id)),openL=SPL?openA.filter(x=>dd(x)&&dd(x)>=SPL):[],open=SPL?openA.filter(x=>!openL.includes(x)):openA,nHid=open0.length-open.length+NODES.filter(x=>x.owners.includes(S.user)&&x.status!=='erledigt'&&hid.has(x.id)).length;
  const evs=NODES.filter(x=>!x.parent).sort((a,b)=>(a.start||a.due||'9').localeCompare(b.start||b.due||'9'));
  const TMI=MOD_ON('eine_liste')&&typeof tmAktItems==='function'?tmAktItems():[];/*M186*/
  const sec=(t,n,body)=>`<section class="card"><h2>${t} <span class="hint">${n}</span></h2>${body}</section>`;
  const body=[typeof dzAkt==='function'?dzAkt():''/*M269*/,typeof anmAkt==='function'?anmAkt():''/*M263*/,typeof afAkt==='function'?afAkt():''/*M257*/,typeof akAkt==='function'?akAkt():''/*M236*/,typeof tmAkt==='function'&&!MOD_ON('eine_liste')?tmAkt():'',typeof ttAkt==='function'?ttAkt():'',
    MOD_ON('aktuellstil')&&(rs.length||rest.length||shs.length||TMI.length)?sec(MOD_ON('eine_liste')?'<span>Offen für dich</span>':'Offene Anfragen',rs.length+rest.length+shs.length+TMI.length,aktDays([...TMI,...shs.slice(0,8).map(o=>({d:o.s.datum||dd(o.x),h:(({s:q,x})=>`<div class="trow2">${MOD_ON('aktsym')?`<span class="tpill" title="Dienst">${tIc('Schicht',18)}</span>`:''}<button class="grow" ${anfA(x.id,'shift',q._ser?q._ser.join(','):q.id)} style="background:none;border:0;padding:0;text-align:left"><div class="t">${MOD_ON('aktsym')?'':'Dienst: '}${esc(q.title)}${q.zeit?' · '+esc(String(q.zeit).replace(/ Uhr$/,'')):''}${q._ser?' (+'+(q._ser.length-1)+' weitere)':''}</div><div class="p">${esc(anc(x.id).map(a=>a.title).join(' › '))}</div></button>${RUHIG?'':(()=>{const all=q._ser&&S.rsall===q.id,did=all?q._ser.join(','):q.id;return `<span class="frbtn"><button class="btn sm pri" data-act="shiftall" data-id="${did}" data-v="ja">Eintragen</button><button class="btn sm" data-act="shiftall" data-id="${did}" data-v="nein">Nein</button></span>${q._ser?`<label class="chk rsall"><input type="checkbox" data-act="rsalltog" data-id="${q.id}" ${all?'checked':''}> Für alle ${q._ser.length} offenen Termine</label>`:''}`})()}</div>`)(o)})),...rs.slice(0,8).map(o=>({d:rqD(o.q)||dd(o.x),h:(({q,x})=>`<div class="trow2">${MOD_ON('aktsym')?`<span class="tpill" title="${MOD_ON('symbole')?'Anwesenheit':'Zu-/Absage'}">${tIc('Zu-/Absage',18)}</span>`:''}<button class="grow" ${anfA(x.id,'rsvp',q._ser?q._ser.join(','):q.id)} style="background:none;border:0;padding:0;text-align:left"><div class="t">${MOD_ON('aktsym')?'':'Zu-/Absage: '}${esc(q.title)}${RQT()&&q.zeit?' · '+esc(q.zeit):''}</div><div class="p">${esc(anc(x.id).map(a=>a.title).join(' › '))}</div></button>${RUHIG?'':(()=>{const all=q._ser&&S.rsall===q.id,act=all?'rsvpall':'rsvp',did=all?q._ser.join(','):q.id;return `<span class="frbtn"><button class="btn sm pri" data-act="${act}" data-id="${did}" data-v="ja">Ja</button><button class="btn sm" data-act="${act}" data-id="${did}" data-v="vielleicht">Vielleicht</button><button class="btn sm" data-act="${act}" data-id="${did}" data-v="nein">Nein</button></span>${q._ser?`<label class="chk rsall"><input type="checkbox" data-act="rsalltog" data-id="${q.id}" ${all?'checked':''}> Für alle ${q._ser.length} offenen Termine</label>`:''}`})()}</div>`)(o)})),...rest.slice(0,8).map(o=>({d:dd(node(o.n)||{id:o.n}),h:(r=>`<button class="trow2 actrow" ${anfR(r)}><span class="tpill" title="${esc(r.k)}">${tIc(r.k,18)}</span><span class="grow"><span class="t" style="display:block">${esc(r.tx)}</span><span class="p" style="display:block">${esc(anc(r.n).map(a=>a.title).join(' › '))}</span></span></button>`)(o)}))])):
    (rs.length||rest.length||shs.length)?sec('Offene Anfragen',rs.length+rest.length+shs.length,`<div class="list">${shs.slice(0,8).map(({s:q,x})=>`<div class="trow2">${MOD_ON('aktsym')?`<span class="tpill" title="Dienst">${tIc('Schicht',18)}</span>`:''}<button class="grow" ${anfA(x.id,'shift',q._ser?q._ser.join(','):q.id)} style="background:none;border:0;padding:0;text-align:left"><div class="t">${MOD_ON('aktsym')?'':'Dienst: '}${esc(q.title)}${sWhen(q)?' · '+esc(sWhen(q)):''}${q._ser?' (+'+(q._ser.length-1)+' weitere)':''}</div><div class="p">${esc(anc(x.id).map(a=>a.title).join(' › '))}</div></button>${RUHIG?'':(()=>{const all=q._ser&&S.rsall===q.id,did=all?q._ser.join(','):q.id;return `<span class="frbtn"><button class="btn sm pri" data-act="shiftall" data-id="${did}" data-v="ja">Eintragen</button><button class="btn sm" data-act="shiftall" data-id="${did}" data-v="nein">Nein</button></span>${q._ser?`<label class="chk rsall"><input type="checkbox" data-act="rsalltog" data-id="${q.id}" ${all?'checked':''}> Für alle ${q._ser.length} offenen Termine</label>`:''}`})()}</div>`).join('')}${rs.slice(0,8).map(({q,x})=>`<div class="trow2">${MOD_ON('aktsym')?`<span class="tpill" title="${MOD_ON('symbole')?'Anwesenheit':'Zu-/Absage'}">${tIc('Zu-/Absage',18)}</span>`:''}<button class="grow" ${anfA(x.id,'rsvp',q._ser?q._ser.join(','):q.id)} style="background:none;border:0;padding:0;text-align:left"><div class="t">${MOD_ON('aktsym')?'':'Zu-/Absage: '}${esc(q.title)}</div><div class="p">${esc(anc(x.id).map(a=>a.title).join(' › '))}${(rqD(q)||dd(x))?' · '+fmt(rqD(q)||dd(x)):''}${RQT()&&q.zeit?' · '+esc(q.zeit):''}</div></button>${RUHIG?'':(()=>{const all=q._ser&&S.rsall===q.id,act=all?'rsvpall':'rsvp',did=all?q._ser.join(','):q.id;return `<span class="frbtn"><button class="btn sm pri" data-act="${act}" data-id="${did}" data-v="ja">Ja</button><button class="btn sm" data-act="${act}" data-id="${did}" data-v="vielleicht">Vielleicht</button><button class="btn sm" data-act="${act}" data-id="${did}" data-v="nein">Nein</button></span>${q._ser?`<label class="chk rsall"><input type="checkbox" data-act="rsalltog" data-id="${q.id}" ${all?'checked':''}> Für alle ${q._ser.length} offenen Termine</label>`:''}`})()}</div>`).join('')}${rest.slice(0,8).map(r=>`<button class="trow2 actrow" ${anfR(r)}><span class="tpill" title="${esc(r.k)}">${tIc(r.k,18)}</span><span class="grow"><span class="t" style="display:block">${esc(r.tx)}</span><span class="p" style="display:block">${esc(anc(r.n).map(a=>a.title).join(' › '))}</span></span></button>`).join('')}</div>`):''
    ,typeof chnSec==='function'?chnSec():''/*M214*/
    ,open.length?`<section class="card"><h2>Projektverantwortung übernehmen? <span class="hint">${open.length}</span></h2>${freeHTML(open,evs)}</section>`:'',
    SPL?`<section class="card spaet" id="spaet" data-lim="${SPL}"><h2>Später <span class="hint" id="spaetn">${openL.length}</span></h2><p class="hint" style="margin:0 0 8px">Ab ${esc(fmt(SPL))}, also in 4 Wochen oder später.</p><div class="zwweg akw" id="spaetz"></div>${openL.length?`<h3 class="spaeth">Projektverantwortung übernehmen? <span class="hint">${openL.length}</span></h3>${freeHTML(openL,evs)}`:''}</section>`:'',
  ].join('');
  const NFML=nHid?`<div class="list">${NODES.filter(x=>hid.has(x.id)).map(x=>{const mid=anc(x.id).map(a=>a.title).join(' › ');return `<div class="trow2"><button class="grow" data-act="open" data-id="${x.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(x.title)}</div><div class="p">${esc(mid)}</div></button><button class="btn sm ghost" data-act="unhide1" data-id="${x.id}" title="Wieder einblenden" aria-label="Wieder einblenden">${ic('eye',16)}</button></div>`}).join('')}</div>`:'';
  const NFMX=MOD_ON('nfm_unten'),op=S.gx.has('tog:nfm');
  const nfmH=!nHid?'':NFMX?`<section class="card nfm nfmlow"><button class="grp-h" data-act="xtog" data-id="nfm" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">Nichts für mich</span><span class="pill plain">${nHid}</span></button>${op?NFML:''}</section>`:`<section class="card nfm"><h2>Nichts für mich <span class="hint">${nHid}</span></h2>${NFML}</section>`;
  const leer=NFMX?`<div class="card empty narr"><div class="narr-ic">🎉</div><b>Helau!</b><span>${MOD_ON('neues')?'Gerade ist nichts Neues für dich offen.':'Aktuell ist nichts Neues für dich offen.'}</span><span class="hint">Deine Projekte und Dienste findest du unter <button class="lnk" data-act="nav" data-id="meins">Meins</button>.</span></div>`:'<div class="card empty">Für dich ist gerade nichts offen. Deine eigenen Projekte und Schichten stehen unter <button class="lnk" data-act="nav" data-id="meins">Meins</button>.</div>';

  AKT_LEER=leer;/*M189*/
  return `<div class="page"><div class="page-head"><div><h1 class="hello">Hallo, ${esc(me().name.split(' ')[0])} <small>${new Date().toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short'})}</small></h1></div><span class="akhb">${MOD_ON('termin_statt')?(typeof tmNew==='function'&&tmNew()?(MOD_ON('termin_taste_neues')?`<span class="mneu tmneuw"><button class="tmbt on tmneu" data-act="tmnew" data-v="" title="Neuer Termin" aria-label="Neuer Termin">${ic('tm',24)}<span>+ Termin</span></button></span>`/*M218*/:`<button class="btn sm pri" data-act="tmnew" data-v="" title="Neuer Termin" aria-label="Neuer Termin">${ic('plus',16)}Termin</button>`):''):MOD_ON('weniger')&&canRoot()&&!isGuest()?`<button class="btn sm pri" data-act="newbc" title="Neue Mitteilung an Mitglieder" aria-label="Neue Mitteilung">${ic('plus',16)}Mitteilung</button>`:''}${typeof akHeadBtn==='function'?akHeadBtn():''/*M236*/}</span></div>
  ${greqSec()}${notesSec()}${NFMX?`<div class="aktop">${body||leer}</div>${nfmH}`:(body+nfmH)||leer}</div>`;
}

/* ---------- M90 Desktop: Tabellenansicht ---------- */
const TCOLS=[['t','Titel'],['p','Projekt'],['o','Verantwortliche'],['d','Termin'],['s','Status']];
function tableView(){
  const ts=S.tsort||(S.tsort={k:'d',d:1});
  const hid=hidSet();
  const rows=NODES.filter(x=>x.parent&&isLeaf(x)&&!x.arch&&!(rootOf(x.id)||{}).arch&&pub(x)&&!hid.has(x.id));
  const key={t:x=>x.title.toLowerCase(),p:x=>pathText(x.id).toLowerCase(),o:x=>x.owners.map(u=>(uid(u)||{}).name||'').join(' ').toLowerCase()||'\uffff',d:x=>x.due||x.start||'9999',s:x=>x.status||''}[ts.k];
  rows.sort((a,b)=>String(key(a)).localeCompare(String(key(b)),'de')*ts.d||a.title.localeCompare(b.title,'de'));
  const th=TCOLS.map(([k,l])=>`<th><button data-act="tsort" data-id="${k}" aria-sort="${ts.k===k?(ts.d>0?'ascending':'descending'):'none'}">${l}<span class="ar">${ts.k===k?(ts.d>0?'▲':'▼'):''}</span></button></th>`).join('');
  const tr=rows.map(x=>`<tr data-act="open" data-id="${x.id}"><td class="tt">${esc(x.title)}</td><td class="tp">${esc(pathText(x.id))}</td><td>${x.owners.length?`<span class="avs">${x.owners.map(u=>av(u)).join('')}</span> <span class="tn">${x.owners.map(u=>esc(((uid(u)||{}).name||'').split(' ')[0])).join(', ')}</span>`:'<span class="open-tag">unbesetzt</span>'}</td><td>${duePill(x)}</td><td>${({offen:'Offen',arbeit:'In Arbeit',erledigt:'Erledigt'})[x.status]||esc(x.status||'')}</td></tr>`).join('');
  return `<div class="page"><div class="page-head ovhead"><div><h1>Projekte</h1></div><div class="ovtools">${ovSeg('table')}${(isGuest()||(MOD_ON('feste_rechte')&&!canRoot()&&!NODES.some(x=>canMng(x.id))))?'':`<button class="btn pri" data-act="newproj">${ic('plus')}Neues Projekt</button>`}</div></div>
  <div class="card tblwrap">${rows.length?`<table class="dtable"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`:'<p class="empty">Keine Mikroaufgaben.</p>'}</div></div>`;
}

/*M224 Neues Projekt in Schritten (wie + Termin V2b).
  Neu: 1 Was, 2 Wann, 3 Wer, 4 Module; danach je gewähltem Modul ein Einrichtungs-Schritt (Projekt ist dann schon als Entwurf angelegt).
  Bearbeiten (Stift): 1 Was, 2 Wann, 3 Wer, 4 Module, 5 Mehr. Außer Titel/Beschreibung speichert alles sofort (vorhandene Bausteine).
  Entwurf in S.draft['np-…'], Zustand in S.modal.np.*/
const NP_ON=()=>MOD_ON('projekt_schritte');
const NP_MI={rsvp:'users',shifts:'clock',checks:'checks',polls:'list',chat:'msg',ttasks:'calclock',feedback:'smile'};
const NP_ML={rsvp:'Anwesenheit',shifts:'Dienste',checks:'Checkliste',polls:'Umfrage',chat:'Chat',ttasks:'Aufgaben mit Termin',feedback:'Rückmeldung'};
const NP_MQ={rsvp:'Wen fragst du nach Anwesenheit?',shifts:'Welche Dienste gibt es?',checks:'Was steht auf der Checkliste?',polls:'Was möchtest du abfragen?',ttasks:'Welche Aufgaben haben einen Termin?',feedback:'Welche Fragen kommen in die Rückmeldung?'};
const NP_TOG={rsvp:'nq',shifts:'ns',checks:'nc',polls:'np',ttasks:'nt'};
const npKind=par=>{if(!par)return 'Veranstaltung';const d=depth(par);return d===0?'Aufgabe':d===1?'Mikroaufgabe':'Unteraufgabe'};
const npD=k=>S.draft['np-'+k];
const npMods=par=>MODS.filter(m=>(m[0]!=='feedback'||!par)&&(m[0]!=='ttasks'||typeof TT_ON!=='function'||TT_ON())).map(m=>m[0]);
function npOpen(par,pre){Object.keys(S.draft).filter(k=>k.startsWith('np-')).forEach(k=>delete S.draft[k]);
  S.draft['np-par']=par||'';S.draft['np-u']=[];S.draft['np-g']=[];S.draft['np-m']=[];S.draft['np-omode']='abst';
  if(pre){S.draft['np-start']=pre.start||'';S.draft['np-due']=pre.due||''}else if(MOD_ON('start_heute'))S.draft['np-start']=TODAY;/*M234*/
  if(par&&MOD_ON('termin_erben')&&inhOff(par)!=null){S.draft['np-offn']=String(Math.abs(inhOff(par)));S.draft['np-offd']=inhOff(par)>=0?'nach':'vor'}
  S.modal={np:1,par:par||'',fix:!!par,st:0};S.err=''}
function npEdit(id){const x=node(id);if(!x)return;Object.keys(S.draft).filter(k=>k.startsWith('np-')).forEach(k=>delete S.draft[k]);
  S.draft['np-t']=x.title;S.draft['np-b']=x.desc||'';S.modal={np:1,ed:id,st:0}}
/* Liste der Schritte */
function npSteps(){const m=S.modal;
  if(m.ed)return ['was','wann','wer','mod','mehr'];
  const base=['was','wann','wer','mod'],par=npD('par')||'';
  return base.concat((npD('m')||[]).filter(k=>k!=='chat'&&(k!=='feedback'||!par)))}
const NP_Q=(s,m)=>({was:'Was ist es?',wann:'Wann?',wer:m.ed?(node(m.ed)&&!node(m.ed).parent?'Wer ist dabei?':'Wer ist verantwortlich?'):(npD('par')?'Wer ist verantwortlich?':'Wer ist dabei?'),mod:'Was brauchst du?',mehr:'Mehr'}[s]||NP_MQ[s]||'');
function npBar(L,st,m){const head=m.ed?npKind(node(m.ed)&&node(m.ed).parent)+' bearbeiten':'Neue '+npKind(npD('par'));
  const can=i=>m.ed||(!m.pid?i<4:i>=4);
  /*M233*/const fest=MOD_ON('balken_fest')&&!m.ed&&!m.pid,extra=fest?L.length-4:0;if(fest)L=L.slice(0,4);
  return `<div class="tmv2h${fest?' npfest':''}"><div class="tmv2pw"><div class="tmv2p" style="grid-template-columns:repeat(${L.length},1fr)" role="progressbar" aria-valuemin="1" aria-valuemax="${L.length}" aria-valuenow="${st+1}">${L.map((s,i)=>`<button class="${i<=st?'on':''}" ${can(i)?`data-act="npst" data-v="${i}"`:'disabled'} aria-label="Schritt ${i+1}"></button>`).join('')}</div>${fest?`<span class="npplus"${extra?'':' style="visibility:hidden"'} title="Danach ${extra} Modul-Schritte">+${extra}</span>`:''}</div><span class="tmv2k">${esc(head)} · Schritt ${st+1} von ${L.length}</span><h3 class="tmv2q">${st>=4&&!m.ed&&NP_ML[L[st]]?`<span class="npqi" style="color:${MC[L[st]]?MC[L[st]][L[st]==='shifts'?1:2]:'var(--blau)'}">${ic(NP_MI[L[st]],26)}</span>`:''}${esc(NP_Q(L[st],m))}</h3></div>`}
/* Bausteine */
const npChip=(act,id,lbl,on)=>`<button class="tmchip${on?' on':''}" data-act="${act}" data-id="${id}" aria-pressed="${!!on}">${esc(lbl)}</button>`;
const npTag=(act,id,lbl,icn,ex)=>`<span class="nptag">${icn||''}${esc(lbl)}<button data-act="${act}" data-id="${id}"${ex||''} aria-label="${esc(lbl)} entfernen">${ic('x',14)}</button></span>`;
function npWas(m){const par=npD('par')||'',x=m.ed?node(m.ed):null;
  const opts=NODES.filter(y=>y.id===par||mayR(y.id,'add')).map(y=>`<option value="${y.id}" ${y.id===par?'selected':''}>${'— '.repeat(depth(y.id))}${esc(y.title)}</option>`).join('');
  return `<div class="field"><label for="np-t">Titel</label><input type="text" id="np-t" data-in="gen" maxlength="200" value="${esc(npD('t')||'')}" placeholder="${par||(x&&x.parent)?'z. B. Kinderschminken':'z. B. Sommerfest 2027'}" autocomplete="off"></div>
  <div class="field"><label for="np-b">Beschreibung (optional)</label><textarea id="np-b" data-in="gen" rows="3" maxlength="2000">${esc(npD('b')||'')}</textarea></div>
  ${m.ed||m.fix?'':`<div class="field"><label for="np-par">Gehört zu</label><select id="np-par" data-chg="nppar2">${canRoot()?`<option value="" ${par?'':'selected'}>Neue Veranstaltung</option>`:`<option value="" disabled ${par?'':'selected'}>Bitte wählen …</option>`}${opts}</select></div>`}
  ${!m.ed&&par?(npD('mx')?`<div class="field"><label for="np-multi">Weitere Einträge, einer pro Zeile</label><textarea id="np-multi" data-in="gen" rows="4" placeholder="Liste einfügen, Aufzählungszeichen fallen weg.">${esc(npD('multi')||'')}</textarea></div>`:`<button class="nplink" data-act="npmx">${ic('plus',16)}Mehrere auf einmal</button>`):''}`}
function npWann(m){
  if(m.ed){const x=node(m.ed);if(!x)return '';
    return x.parent?`<div class="field">${offHTML(m.ed,x)}</div>`:`<div class="meta"><div class="field"><label for="start">Von</label><input type="date" id="start" data-chg="start" data-id="${x.id}" value="${x.start||''}"></div><div class="field"><label for="due">Bis</label><input type="date" id="due" data-chg="due" data-id="${x.id}" value="${x.due||''}"></div></div><p class="hint xh" style="margin:0">Wird sofort gespeichert.</p>`}
  const par=npD('par')||'';
  if(!par)return `<div class="meta"><div class="field"><label for="np-start">Von</label><input type="date" id="np-start" data-in="gen" data-chg="npfill2" value="${esc(npD('start')||'')}"></div><div class="field"><label for="np-due">Bis</label><input type="date" id="np-due" data-in="gen" value="${esc(npD('due')||'')}"></div></div><p class="hint xh" style="margin:0">Ein Tag: nur „Von“.</p>`;
  const own=MOD_ON('zeitraum_eigen')&&npD('omode')==='eigen',rd=rootDate(par);
  return `${MOD_ON('zeitraum_eigen')?`<div class="seg npseg" role="group" aria-label="Art des Termins"><button data-act="npomode" data-v="abst" aria-pressed="${!own}">Abstand zum Start</button><button data-act="npomode" data-v="eigen" aria-pressed="${own}">Eigenes Datum</button></div>`:''}
  ${own?`<div class="meta"><div class="field"><label for="np-ostart">Beginn</label><input type="date" id="np-ostart" data-in="gen" value="${esc(npD('ostart')||'')}"></div><div class="field"><label for="np-odue">Ende</label><input type="date" id="np-odue" data-in="gen" value="${esc(npD('odue')||'')}"></div></div><p class="hint xh" style="margin:0">Bleibt stehen, wenn die Veranstaltung verschoben wird.</p>`
  :`<div class="meta"><div class="field"><label for="np-offn">Tage</label><input type="number" min="0" max="3650" inputmode="numeric" id="np-offn" data-in="gen" value="${esc(npD('offn')||'')}" placeholder="z. B. 14"></div><div class="field"><label for="np-offd">vor / nach Start</label><select id="np-offd" data-in="gen"><option value="vor">vor dem Start</option><option value="nach" ${npD('offd')==='nach'?'selected':''}>nach dem Start</option></select></div></div><p class="hint xh" style="margin:0">Wandert mit der Veranstaltung mit${rd?` (Start ${esc(fmt(rd))})`:''}. Leer = ohne Termin.</p>`}`}
function npWer(m){
  if(m.ed){const x=node(m.ed);if(!x)return '';const isRoot=!x.parent,OW=isRoot?x.leads:x.owners,canOW=!isRoot||isLead(x),canOM=MOD_ON('rechte_soll')?(isRoot?isLead(x):RS2()?rOk('pers_eintragen',x.id):canMng(x.id)):canOW,lastLead=isRoot&&x.leads.length<=1;
    const rt0=rootOf(x.id),addable=USERS.filter(u=>!OW.includes(u.id)&&(isRoot||seesRoot(u.id,rt0)));
    return `<div class="field"><span class="lbl">${isRoot?'Leitung':'Verantwortlich'}</span><div class="chips">${OW.filter(uid).map(o=>`<span class="chip">${av(o)}${esc(uid(o).name)}${(canOM||(canOW&&o===S.user))&&!(isRoot&&lastLead)?`<button data-act="${isRoot?'unlead':'unown'}" data-id="${x.id}" data-u="${o}" aria-label="${esc(uid(o).name)} entfernen">${ic('x',14)}</button>`:''}</span>`).join('')||'<span class="hint">noch niemand</span>'}</div>
     ${canOW?`<div class="addrow" style="margin-top:8px">${OW.includes(S.user)?'':`<button class="btn sm pri" data-act="own" data-id="${x.id}">Ich übernehme</button>`}${canOM?`<select data-chg="${isRoot?'addlead':'addowner'}" data-id="${x.id}" aria-label="Person zuordnen"><option value="">Person zuordnen …</option>${addable.map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select>`:''}</div>`:''}</div>
     ${isRoot?accessHTML(x.id,x,true,true):''}`}
  const par=npD('par')||'',su=new Set(npD('u')||[]),sg=new Set(npD('g')||[]),q=(npD('uq')||'').trim().toLowerCase();
  const pers=MOD_ON('leerweg')&&!canRoot()?'':`<div class="field"><span class="lbl">${par?'Verantwortlich':'Personen'}</span>${su.size?`<div class="chips nptags">${[...su].filter(uid).map(u=>npTag('npu',u,uid(u).name,av(u))).join('')}</div>`:''}
   <input type="text" enterkeyhint="search" id="np-uq" data-in="gen" data-npq="1" class="gxq npsrch" placeholder="Name suchen …" aria-label="Name suchen" value="${esc(npD('uq')||'')}" autocomplete="off">
   <div class="tmg npul">${USERS.filter(u=>!su.has(u.id)).map(u=>`<button class="tmchip" data-act="npu" data-id="${u.id}" data-nm="${esc(u.name.toLowerCase())}" ${q&&!u.name.toLowerCase().includes(q)?'hidden':''}>${esc(u.name)}</button>`).join('')}</div>
   <span class="hint xh">${par?'Ohne Auswahl bleibt der Eintrag frei.':'Du wirst automatisch Leitung.'}</span></div>`;
  if(par)return pers;
  const gs=GROUPS.filter(g=>!g.is_all),nm=gs.filter(g=>sg.has(g.id)).map(g=>g.name);
  const chips=`<div class="tmg" role="group" aria-label="Gruppen">${gs.map(g=>`<button class="tmchip${sg.has(g.id)?' on':''}" data-gn="${esc(g.name)}" ${!gxHit(g.name)?'hidden':''} data-act="npg" data-id="${g.id}" aria-pressed="${sg.has(g.id)}">${esc(g.name)}</button>`).join('')}</div>`;
  return pers+`<div class="field"><span class="lbl">Gruppen mit Zugriff</span>${gs.length>8?`<input type="text" enterkeyhint="search" class="gxq" id="gx-q" data-in="gen" placeholder="Gruppe suchen …" aria-label="Gruppe suchen" value="${esc(S.draft['gx-q']||'')}" autocomplete="off">`:''}${chips}</div>`}
function npMod(m){
  const x=m.ed?node(m.ed):null,par=x?x.parent:(npD('par')||''),L=x?MODS.filter(z=>z[0]!=='feedback'||!x.parent).map(z=>z[0]):npMods(par);
  const on=k=>x?x.mods.has(k):(npD('m')||[]).includes(k),act=x?'modbtn':'npm',sel=L.filter(on);
  const tile=k=>{const c=MC[k]||['','var(--blau)','var(--blau)'],o=on(k),n=x&&o?modCount(x.id,k):0;
    return `<button class="tmbt npmt${o?' on':''}" data-act="${act}" ${x?`data-id="${x.id}" data-m="${k}"`:`data-id="${k}"`} aria-pressed="${o}" ${o?'':`style="color:${k==='shifts'?c[1]:c[2]}"`}>${n?`<span class="nplock">${ic('lock',12)}</span>`:''}${ic(NP_MI[k]||'plus',26)}<span>${esc(NP_ML[k]||k)}</span></button>`};
  return `<div class="tmbig npmods">${L.map(tile).join('')}</div>${x?'<p class="hint xh" style="margin:0">Antippen schaltet ein oder aus. Module mit Einträgen bleiben an.</p>':'<p class="hint xh" style="margin:0">Antippen schaltet ein oder aus. Danach richtest du jedes Modul in einem eigenen Schritt ein.</p>'}`}
function npMehr(m){const x=node(m.ed);if(!x)return '';const isRoot=!x.parent;
  const mv=MOD_ON('move')&&!isRoot&&!x.arch&&!NOEXT&&!(MOD_ON('feste_rechte')&&!canMng(x.id))?moveHTML(x.id,x):'';
  const ar=isRoot&&isLead(x)?`<div class="field"><span class="lbl">Archiv</span><div class="addrow">${x.arch?`<button class="btn sm pri" data-act="unarchive" data-id="${x.id}">Aus dem Archiv holen</button>`:`<button class="btn sm" data-act="archive" data-id="${x.id}">${ic('box',16)}Ins Archiv verschieben</button>`}</div></div>`:'';
  return `<div class="field"><span class="lbl">Mitteilungen</span><div class="addrow">${followBtn(x.id,x)}</div></div>${mv}${isRoot&&x.mods.has('feedback')?fbEditor(x.id,x):''}${ar}`}
function npModStep(k,pid){const x=node(pid);if(!x)return '';
  const b=k==='rsvp'?rsvpBody(pid,x):k==='shifts'?shiftBody(pid):k==='checks'?checkBody(pid):k==='polls'?pollBody(pid):k==='ttasks'&&typeof ttBody==='function'?ttBody(pid):k==='feedback'?fbEditor(pid,x):k==='besetzung'&&MOD_ON('besetzung_schritt')&&typeof besBody==='function'?besBody(pid)/*M270*/:'';
  return `<div class="npms">${b}</div><p class="hint xh" style="margin:0">Du kannst das auch später im Projekt einrichten. „Weiter“ überspringt.</p>`}
function npSum(){const par=npD('par')||'',su=(npD('u')||[]).filter(uid),sg=(npD('g')||[]).map(id=>(GROUPS.find(g=>g.id===id)||{}).name).filter(Boolean);
  let w='';if(!par){const a=npD('start'),b=npD('due');w=a?fmt(a)+(b&&b!==a?' – '+fmt(b):''):b?fmt(b):'ohne Datum'}
  else if(npD('omode')==='eigen'){const a=npD('ostart'),b=npD('odue');w=a||b?[a,b].filter(Boolean).map(fmt).join(' – '):'ohne Datum'}
  else{const n=npD('offn');w=n!==undefined&&n!==''?`${n} Tage ${npD('offd')==='nach'?'nach':'vor'} dem Start`:'ohne Termin'}
  return `<div class="tmsum"><b>${esc(npD('t')||'')}</b><span>${ic('folder',14)} ${esc(par?(node(par)||{}).title||'':'Neue Veranstaltung')}</span><span>${ic('cal',14)} ${esc(w)}</span><span>${ic('users',14)} ${esc(su.length?su.map(u=>uid(u).name).join(', '):par?'noch frei':'nur du')}${sg.length?' · '+esc(sg.join(', ')):''}</span></div>`}
/* Fenster */
function npForm(){const m=S.modal,L=npSteps(),st=Math.min(m.st||0,L.length-1),s=L[st];
  const body=s==='was'?npWas(m):s==='wann'?npWann(m):s==='wer'?npWer(m):s==='mod'?(m.ed?'':npSum())+npMod(m):s==='mehr'?npMehr(m):npModStep(s,m.pid);
  let foot;
  if(m.ed){const bk=st>0?`<button class="btn tmv2go tmv2bk" data-act="npst" data-v="${st-1}">${ic('back',18)}Zurück</button>`:'';
    const nx=st<L.length-1?`<button class="rbtn tmv2b" data-act="npst" data-v="${st+1}" title="Weiter" aria-label="Weiter">${ic('fwd',22)}</button>`:'';
    foot=`${bk}<button class="btn pri tmv2go" data-act="npdone">${ic('check',18)}Fertig</button>${nx}`}
  else{const first=m.pid?4:0,bk=st>first?`<button class="btn tmv2go tmv2bk" data-act="npst" data-v="${st-1}">${ic('back',18)}Zurück</button>`:'';
    const main=st<3?`<button class="btn pri tmv2go" data-act="npst" data-v="${st+1}">Weiter${ic('fwd',18)}</button>`
      :st===3?`<button class="btn pri tmv2go" data-act="npcreate">${ic('check',18)}${L.length>4?'Anlegen, weiter':'Anlegen'}</button>`
      :st<L.length-1?`<button class="btn pri tmv2go" data-act="npst" data-v="${st+1}">Weiter${ic('fwd',18)}</button>`:`<button class="btn pri tmv2go" data-act="npdone">${ic('check',18)}Fertig</button>`;
    foot=bk+main}
  return `<div class="scrim" data-act="closemodal"><div class="modal tmform tmv2 npform${m.anim?' anim':''}" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<h2 id="mt">${m.ed?'Bearbeiten':'Neues Projekt'}</h2>${npBar(L,st,m)}${body}${S.err?`<div class="err">${esc(S.err)}</div>`:''}<div class="tmstf tmv2f">${foot}</div></div></div>`}
/* Prüfen */
function npErr(st){const par=npD('par')||'';
  if(st>=1){const t=String(npD('t')||'').trim(),mu=String(npD('multi')||'').trim();if(!t&&!mu)return 'Bitte gib einen Titel ein.';if(!par&&!canRoot())return 'Bitte wähle aus, wozu der Eintrag gehört.'}
  if(st>=2&&!par){const a=npD('start'),b=npD('due');if(a&&b&&b<a)return '„Bis“ liegt vor „Von“.'}
  if(st>=2&&par&&npD('omode')==='eigen'){const a=npD('ostart'),b=npD('odue');if(a&&b&&b<a)return 'Das Ende liegt vor dem Beginn.'}
  return ''}
async function npSaveText(){const m=S.modal,x=m&&m.ed?node(m.ed):null;if(!x)return true;
  const t=String(npD('t')||'').trim(),b=String(npD('b')||'').trim();if(!t){toast('Der Titel darf nicht leer sein.');return false}
  if(t!==x.title||b!==(x.desc||'')){await DB.updateProject(x.id,{title:t,description:b||''});await sync();toast('Gespeichert')}return true}
async function npCreate(){const par=npD('par')||null,e=npErr(3);if(e){toast(e);return}
  const multi=String(npD('multi')||'').split('\n').map(z=>z.replace(/^\s*(?:[-*•–]|\d+[.)])\s*/,'').trim()).filter(Boolean);
  const t=String(npD('t')||'').trim()||multi.shift()||'',desc=String(npD('b')||'').trim();
  let st=null,due=null,off=null,own=false;
  if(!par){st=npD('start')||null;due=npD('due')||null;if(st&&!due)due=st;if(st===due)st=null}
  else if(MOD_ON('zeitraum_eigen')&&npD('omode')==='eigen'){own=true;st=npD('ostart')||null;due=npD('odue')||null}
  else{const n=npD('offn');off=n!==undefined&&n!==''?(npD('offd')==='nach'?1:-1)*Math.min(3650,Math.abs(Number(n)||0)):null}
  const sel=(npD('u')||[]).filter(uid),mods=(npD('m')||[]).filter(k=>k!=='feedback'||!par);
  let sort0=par?kids(par).reduce((mx,z)=>Math.max(mx,z.sort),0)+10:0,p=null;
  try{for(const tt of [t,...multi]){
    const q=await DB.addProject({title:tt,parent_id:par,description:tt===t?desc:'',start_date:st,due_date:due,modules:mods,...(own?{own_range:true}:par&&off!==null?{due_offset:off}:{}),sort:sort0});
    sort0+=10;if(!p)p=q;
    if(sel.length)await DB.addMembers(sel.map(u=>({project_id:q.id,user_id:u,role:par?'verantwortlich':'mitglied'})))}
   if(!par)for(const g of (npD('g')||[]))await DB.run(sb.from('project_groups').insert({project_id:p.id,group_id:g}));
  }catch(err){toast(String(err.message||err));return}
  await sync();if(!par&&await ensureLead(p.id))await sync();
  openNode(multi.length?par:p.id);
  const L=npSteps();
  if(L.length>4&&!multi.length){Object.values(NP_TOG).forEach(k=>S.gx.add('tog:'+k+':'+p.id));S.gx.add('tog:fbq:'+p.id);S.modal={np:1,par:par||'',pid:p.id,st:4,anim:1};toast(`„${t}“ angelegt`);return}
  S.modal=null;toast(multi.length?`${multi.length+1} Einträge angelegt`:`„${t}“ angelegt`+(!par&&MOD_ON('entwurf')?' – noch als Entwurf.':''))}
/* Aktionen */
async function npAct(a,e,id,v){const m=S.modal;
  switch(a.dataset.act){
    case 'npst':{if(!m||!m.np)return true;const n=+v,cur=m.st||0;
      if(!m.ed&&n>cur&&cur<4){const er=npErr(Math.min(n,3));if(er){toast(er);return true}}
      if(m.ed&&cur===0&&n!==0&&!(await npSaveText()))return true;
      m.st=n;m.anim=1;S.draft['gx-q']='';setTimeout(()=>{const md=$('.npform');if(md)md.scrollTop=0;if(S.modal)S.modal.anim=0},0);return true}
    case 'npcreate':if(MOD_ON('besetzung_schritt')){/*M270 Doppeltipp-Sperre*/if(S.npBusy)return true;S.npBusy=1;a.disabled=true;try{await npCreate()}finally{S.npBusy=0}return true}await npCreate();return true;
    case 'npdone':{if(m&&m.ed){if(!(await npSaveText()))return true}const pid=m&&(m.pid||m.ed);S.modal=null;if(pid&&node(pid)&&!m.ed)openNode(pid);if(m&&m.pid&&!m.ed)toast('Fertig. '+(MOD_ON('entwurf')&&!node(m.pid).parent?'Noch als Entwurf, veröffentliche es, wenn es passt.':''));return true}
    case 'npu':{const s=new Set(npD('u')||[]);s.has(id)?s.delete(id):s.add(id);S.draft['np-u']=[...s];return true}
    case 'npg':{const s=new Set(npD('g')||[]);s.has(id)?s.delete(id):s.add(id);S.draft['np-g']=[...s];return true}
    case 'npgx':S.draft['np-gx']=!npD('gx');S.draft['gx-q']='';return true;
    case 'npm':{const s=new Set(npD('m')||[]);s.has(id)?s.delete(id):s.add(id);const O=npMods(npD('par')||'');S.draft['np-m']=O.filter(k=>s.has(k));return true}
    case 'npmx':S.draft['np-mx']=1;return true;
    case 'npomode':S.draft['np-omode']=v;return true;
  }
  return false}
/* Suche Personen ohne Neuzeichnen, „Gehört zu“ wechseln */
document.addEventListener('input',e=>{if(!e.target.dataset||!e.target.dataset.npq)return;const q=e.target.value.trim().toLowerCase();document.querySelectorAll('.npul .tmchip').forEach(b=>{b.hidden=!!q&&!b.dataset.nm.includes(q)})});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;
  if(t.dataset.chg==='nppar2'){S.draft['np-par']=t.value;S.draft['np-m']=(npD('m')||[]).filter(k=>k!=='feedback'||!t.value);if(!t.value)delete S.draft['np-mx'];render()}
  if(t.dataset.chg==='npfill2'){const d=$('#np-due');if(d&&!d.value){d.value=t.value;S.draft['np-due']=t.value}}});

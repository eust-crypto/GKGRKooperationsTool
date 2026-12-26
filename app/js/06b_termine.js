/* ---------- M126 Vereinskalender: Termine ohne Tiefe, optional mit Umfragen, CSV für Excel ---------- */
ICON.tm='<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M12 13.2l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z"/>';
ICON.pin='<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
ICON.belloff='<path d="M6 8a6 6 0 0 1 9.3-5M18 8c0 7 3 9 3 9H9M13.7 21a2 2 0 0 1-3.4 0M3 3l18 18M6 8c0 3-.5 5-1.2 6.5"/>';
let TMN=[],TMN_OK=false;/*M303 Personen am Termin (Tabelle termin_personen, SQL 85); TMN_OK = Tabelle vorhanden*/
let TMS=[],TMG=[],TMP=[],TMO=[],TMV=[],TMU=[],TMT=[],TMZ=[];/*M184 Teilnahme*/
const TM_ON=()=>MOD_ON('vereinskalender');
const TMC=['#FCE4E5','#7a1015','#ed1c24'];
{const L0=DB.load;DB.load=async function(){/*M259 gleichzeitig mit den anderen Abfragen*/
  const p=TM_ON()?Promise.all(['termine','termin_groups','termin_polls','termin_options','termin_votes','termin_unfollow',...(MOD_ON('termin_teilnahme')?['termin_teilnahme','termin_zusagen']:[])].map(n=>sb.from(n).select('*').then(x=>x,()=>({error:1})))):null;
  const pn=TM_ON()&&MOD_ON('termin_personen')?sb.from('termin_personen').select('*').then(x=>x,()=>({error:1})):null;/*M303*/
  const d=await L0.call(DB);if(pn){const r=await pn;d.tmn=r.error||!r.data?null:r.data}
  if(p){const r=await p;d.tm=r.map(x=>x.error||!x.data?[]:x.data)}
  return d}}
{const A0=apply;apply=function(d){A0(d);const t=d.tm||[[],[],[],[],[],[]];TMS=t[0];TMG=t[1];TMP=t[2];TMO=t[3];TMV=t[4];TMU=(t[5]||[]).filter(x=>x.user_id===S.user);TMT=t[6]||[];TMZ=t[7]||[];TMN=d.tmn||[];TMN_OK=!!d.tmn}}

const tmGrp=t=>TMG.filter(g=>g.termin_id===t.id).map(g=>g.group_id).filter(g=>GROUPS.some(x=>x.id===g));
/*M303: auch Gruppen, die ich selbst nicht sehe; eine Person kann ohne die Gruppe eingeladen sein*/
const tmGrpAll=t=>TMG.filter(g=>g.termin_id===t.id).map(g=>g.group_id);
const tmPer=t=>TMN.filter(x=>x.termin_id===t.id).map(x=>x.user_id);
const tmAlle=t=>!t.nur_auswahl&&!tmGrpAll(t).length&&!tmPer(t).length;
const PN_ON=()=>MOD_ON('termin_personen')&&TMN_OK;
// Für wen: ohne Auswahl alle aktiven Mitglieder, sonst die Mitglieder der Gruppen und die einzeln gewählten Personen.
const tmFor=(t,u=S.user)=>{const p=uid(u);if(!p||p.status!=='active')return false;if(PN_ON()){if(tmAlle(t))return p.role!=='gast';return tmPer(t).includes(u)||tmGrpAll(t).some(g=>GMEM.some(m=>m.group_id===g&&m.user_id===u))}const gs=tmGrp(t);if(!gs.length)return p.role!=='gast';return gs.some(g=>GMEM.some(m=>m.group_id===g&&m.user_id===u))};
const tmSee=t=>tmFor(t)||t.created_by===S.user||isAdm()||isVor();
const tmNew=()=>TM_ON()&&(MOD_ON('termin_recht')&&RS2()?rOk('termin_neu'):canRoot())&&!NOEXT;/*M223*/
const tmListOk=()=>TM_ON()&&canRoot()&&!NOEXT;/*M223 Terminliste/Excel*/
const tmEdit=t=>RS2()?TM_ON()&&!NOEXT&&rOk('termin_aendern',null,t.created_by):tmNew()&&(isAdm()||isVor()||t.created_by===S.user);
const tmAll=()=>TMS.filter(tmSee).sort((a,b)=>(a.datum+(a.beginn||'')).localeCompare(b.datum+(b.beginn||'')));
const tmOn=d=>TM_ON()?tmAll().filter(t=>t.datum===d):[];
const hm=v=>v?String(v).slice(0,5):'';
const tmZeit=t=>t.beginn?hm(t.beginn)+(t.ende?'–'+hm(t.ende):'')+' Uhr':'';
const tmWd=d=>new Date(d+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'});
const tmNames=(ids,max)=>{const n=ids.map(u=>(uid(u)||{}).name).filter(Boolean).sort((a,b)=>a.localeCompare(b,'de'));return max&&n.length>max?[...n.slice(0,max),'+'+(n.length-max)]:n};
const tmGn=t=>{if(PN_ON()&&!tmAlle(t)){const x=tmGrpAll(t).length-tmGrp(t).length,n=[...tmGrp(t).map(id=>(GROUPS.find(z=>z.id===id)||{}).name).filter(Boolean),...tmNames(tmPer(t),3)];
  if(x)n.push(n.length?(x===1?'eine weitere Gruppe':x+' weitere Gruppen'):(x===1?'eine Gruppe':x+' Gruppen'));return n.length?n.join(', '):'Niemand mehr ausgewählt'}/*M303*/
  const g=tmGrp(t).map(id=>(GROUPS.find(x=>x.id===id)||{}).name).filter(Boolean);return g.length?g.join(', '):'Alle'};
// Umfragen je Termin (mehrere möglich). Offen für mich: Termin ab heute, Umfrage offen, noch nicht abgestimmt.
const tmPolls=t=>TMP.filter(p=>p.termin_id===t.id).sort((a,b)=>(a.sort||0)-(b.sort||0)||String(a.created_at).localeCompare(String(b.created_at)));
const tmPOpen=p=>!p.closed&&!TMV.some(v=>v.poll_id===p.id&&v.user_id===S.user);
// Entfolgt: Termin bleibt ausgegraut sichtbar, aber ohne Aktuell, Push und Erinnerung.
const tmMuted=t=>TMU.some(x=>x.termin_id===t.id);
const tmOpen=()=>!TM_ON()||NOEXT?[]:TMS.filter(t=>t.datum>=TODAY&&tmFor(t)&&!tmMuted(t)).sort((a,b)=>a.datum.localeCompare(b.datum)).flatMap(t=>[...(typeof tmTOpen==='function'&&tmTOpen(t)?[{t,z:1}]:[]),...tmPolls(t).filter(tmPOpen).map(p=>({t,p}))]);

function tmPoll(t,q){
  if(typeof isBes==='function'&&isBes(q)&&BES_ON())return besCard(q,true,{can:tmFor(t),lead:tmEdit(t),foot:tmEdit(t)?`<div class="addrow"><button class="btn sm" data-act="tmclose" data-id="${q.id}">${q.closed?'Wieder öffnen':'Besetzung schließen'}</button></div>`:''});/*M268*/
  const os=TMO.filter(o=>o.poll_id===q.id).sort((a,b)=>a.sort-b.sort),vs=TMV.filter(v=>v.poll_id===q.id),voters=new Set(vs.map(v=>v.user_id)).size,can=tmFor(t)&&!q.closed&&!NOEXT;
  return `<div class="poll tmpoll"><div class="crow"><span class="tpill" title="Umfrage">${tIc('Umfrage',16)}</span><b class="grow">${esc(q.question)}</b>${TWU()?resHd('t',q.id,voters,q.closed?' · zu':''):`<span class="pill plain" title="${q.multi?'Mehrfachauswahl':'Eine Antwort'}">${voters}${q.closed?' · zu':''}</span>`}</div>
  ${os.map(o=>{const ov=vs.filter(v=>v.option_id===o.id),mine=ov.some(v=>v.user_id===S.user),pc=voters?Math.round(ov.length/voters*100):0;
    if(RES_ON())return optRow('tmvote',o,ov,mine,pc,!can);
    return `<button class="opt" data-act="tmvote" data-id="${o.id}" aria-pressed="${mine}" ${can?'':'disabled'}><i style="width:${pc}%"></i><span class="ol">${esc(o.text)}</span>${ov.length?`<span class="avs fit vv">${ov.map(v=>av(v.user_id)).join('')}</span>`:''}<span class="on">${ov.length}</span></button>`}).join('')}${RES_ON()&&!TWU()?resLine('t',q.id,voters):''}
  ${tmEdit(t)?`<div class="addrow"><button class="btn sm" data-act="tmclose" data-id="${q.id}">${q.closed?'Wieder öffnen':'Umfrage schließen'}</button></div>`:''}</div>`;
}
function tmCard(t,o={}){
  const meta=[o.d?tmWd(t.datum):'',tmZeit(t)].filter(Boolean).join(' · ');
  const mu=tmMuted(t),bell=tmFor(t)&&!NOEXT?`<button class="rbtn sm tmbell${mu?' off':''}" data-act="tmfollow" data-id="${t.id}" title="${mu?'Wieder folgen':'Nicht mehr folgen'}" aria-label="${mu?'Wieder folgen':'Nicht mehr folgen'}" aria-pressed="${!mu}">${ic(mu?'belloff':'bell',22)}</button>`:'';
  if(o.nohead)return `<div class="tmcard tmsub${mu?' tmmute':''}"><div class="crow" style="gap:10px;align-items:center"><span class="tmp grow">Für: ${esc(tmGn(t))}${mu?' · entfolgt':''}</span>${o.d||typeof erBtn!=='function'?'':erBtn(t)}${bell}${tmEdit(t)?ib('tmedit','Termin bearbeiten','pencil',{id:t.id,sm:1}):''}</div>${t.beschreibung?`<p class="tmb">${esc(t.beschreibung)}</p>`:''}${typeof tmElfInfo==='function'?tmElfInfo(t):''}${typeof tmTeil==='function'?tmTeil(t):''}${tmPolls(t).map(q=>tmPoll(t,q)).join('')}</div>`;
  return `<div class="tmcard${mu?' tmmute':''}"><div class="crow" style="gap:10px;align-items:flex-start"><span class="tpill tmic">${ic('tm',18)}</span><div class="grow" style="min-width:0"><b class="tmt">${esc(t.title)}</b>${meta?`<span class="tmd">${esc(meta)}</span>`:''}${t.ort?`<span class="tmd">${ic('pin',14)} ${esc(t.ort)}</span>`:''}<span class="tmp">Für: ${esc(tmGn(t))}${mu?' · entfolgt':''}</span></div>${o.d||typeof erBtn!=='function'?'':erBtn(t)}${bell}${tmEdit(t)?ib('tmedit','Termin bearbeiten','pencil',{id:t.id,sm:1}):''}</div>${t.beschreibung?`<p class="tmb">${esc(t.beschreibung)}</p>`:''}${typeof tmElfInfo==='function'?tmElfInfo(t):''}${typeof tmTeil==='function'?tmTeil(t):''}${tmPolls(t).map(q=>tmPoll(t,q)).join('')}</div>`;
}
// Tageskarte im Meins-Kalender
function tmDay(d){
  if(!TM_ON())return '';const L=tmOn(d);
  return `${L.map(t=>tmCard(t)).join('')}${tmNew()&&!MOD_ON('termin_statt')?`<div class="addrow tmadd"><button class="btn sm pri" data-act="tmnew" data-v="${d}">${ic('plus',16)}Termin anlegen</button></div>`:''}`;
}
// Nächste Termine unter dem Kalender, wenn kein Tag gewählt ist
function tmNext(){
  if(!TM_ON())return '';const L=tmAll().filter(t=>t.datum>=TODAY&&tmFor(t)).slice(0,3);if(!L.length)return '';
  return `<section class="card tmnext"><h2 style="margin:0 0 6px">Nächste Termine</h2>${L.map(t=>`<button class="mkit${tmMuted(t)?' tmmute':''}" data-act="tmgo" data-v="${t.datum}"><span class="mkic tmic">${ic('tm',20)}</span><span class="grow"><span class="mkt">${esc(t.title)}</span><span class="mkd">${esc(tmWd(t.datum)+(t.beginn?' · '+tmZeit(t):''))}${t.ort?' · '+esc(t.ort):''}</span>${(n=>tmMuted(t)?'<span class="mkp">entfolgt</span>':n?`<span class="mkp">${n===1?'Umfrage':n+' Umfragen'} offen</span>`:'')(tmPolls(t).filter(tmPOpen).length)}</span></button>`).join('')}</section>`;
}
// Abschnitt unter Aktuell: offene Umfragen zu Terminen, direkt abstimmen
function tmAkt(){
  const L=tmOpen();if(!L.length)return '';
  if(MOD_ON('aktuellstil')&&typeof zwDate==='function')return `<section class="card"><h2>Umfragen zu Terminen <span class="hint">${L.length}</span></h2><div class="zwweg akw">${(lm=>[...new Set(L.map(x=>x.t))].slice(0,6).map(t=>{const m=t.datum.slice(0,7),mh=MOD_ON('monatskachel')&&m!==lm?`<div class="zwmon">${esc(zwMon(t.datum))}</div>`:'';lm=m;return mh+`<div class="zwday${t.datum===TODAY?' heute':''}"><div class="zwr">${zwDate(t.datum)}<div class="tmakt akl"><button class="tmakth" data-act="tmgo" data-v="${t.datum}"><span class="tpill tmic">${ic('tm',16)}</span><span class="grow"><b>${esc(t.title)}</b>${t.beginn?`<span class="hint akz">${esc(tmZeit(t))}</span>`:''}</span></button>${L.filter(x=>x.t===t).map(x=>x.z?tmTeil(t):tmPoll(t,x.p)).join('')}</div></div></div>`}).join(''))(null)}</div></section>`;
  return `<section class="card"><h2>Umfragen zu Terminen <span class="hint">${L.length}</span></h2>${[...new Set(L.map(x=>x.t))].slice(0,6).map(t=>`<div class="tmakt"><button class="tmakth" data-act="tmgo" data-v="${t.datum}"><span class="tpill tmic">${ic('tm',16)}</span><span class="grow"><b>${esc(t.title)}</b><span class="hint"> · ${esc(tmWd(t.datum))}${t.beginn?' · '+esc(tmZeit(t)):''}</span></span></button>${L.filter(x=>x.t===t).map(x=>x.z?tmTeil(t):tmPoll(t,x.p)).join('')}</div>`).join('')}</section>`;
}
// Kopf des Meins-Kalenders: Liste aller Termine (Export/Import) für Admin, Vorstand, Projektleiter
const tmHeadBtn=()=>tmListOk()?`<button class="btn sm" data-act="tmlist" title="Alle Termine, Excel-Export und Import" aria-label="Alle Termine">${ic('tm',16)}</button>`:'';

/* ----- Formular ----- */
/* Umfragen am Termin: vorhandene und neue; mit M286 unter den Kacheln */
function tmPollForm(t){const old=t?tmPolls(t):[],pn=S.draft['tm-pn']||0,v=k=>S.draft['tm-'+k]!==undefined?S.draft['tm-'+k]:'',H=MOD_ON('einheit'),X=i=>ib('tmprm','Umfrage entfernen','x',{id:String(i),sm:1});
  return `${old.filter(q=>q.art!=='besetzung').map(q=>`<div class="tmpold"><span class="tpill">${tIc('Umfrage',16)}</span><span class="grow">${esc(q.question)}<span class="hint"> · ${new Set(TMV.filter(z=>z.poll_id===q.id).map(z=>z.user_id)).size} Stimmen</span></span>${ib('tmpdel','Umfrage löschen','trash',{id:q.id,sm:1})}</div>`).join('')}
  ${Array.from({length:pn},(_,i)=>S.draft['tm-px-'+i]?'':`<div class="tmpnew pqnew stack">${H?`<div class="crow"><span class="tpill">${ic('list',16)}</span><b class="grow">Umfrage</b>${X(i)}</div>`:''}<div class="crow" style="gap:6px"><input type="text" id="tm-pq-${i}" data-in="gen" maxlength="200" value="${esc(v('pq-'+i))}" placeholder="Frage, z. B. Kommst du mit zum Essen?" aria-label="Frage" class="grow">${H?'':X(i)}</div><textarea id="tm-po-${i}" data-in="gen" rows="3" placeholder="Antworten, eine pro Zeile" aria-label="Antworten">${esc(S.draft['tm-po-'+i]!==undefined?S.draft['tm-po-'+i]:'Ja\nNein')}</textarea><label class="chk"><input type="checkbox" id="tm-pm-${i}" data-in="gen" ${S.draft['tm-pm-'+i]?'checked':''}> Mehrfachauswahl erlauben</label></div>`).join('')}`}
function tmForm(){
  const m=S.modal,t=m.tm==='new'?null:TMS.find(x=>x.id===m.tm),k=f=>'tm-'+f,v=f=>S.draft[k(f)]!==undefined?S.draft[k(f)]:'';
  const gsel=new Set(S.draft['tm-g']||[]),pn=S.draft['tm-pn']||0,old=t?tmPolls(t):[];
  const gs=GROUPS.filter(g=>!g.is_all),psel=PN_ON()?(S.draft['tm-u']||[]).filter(uid):[];
  const SW=MOD_ON('termin_schritte'),st=SW?(S.draft['tm-st']||1):0,ST=n=>!SW||st===n;/*M221 Schritte*/
  return `<div class="scrim" data-act="closemodal"><div class="modal tmform${SW&&MOD_ON('termin_schritte_v2')?' tmv2'+(S.draft['tm-anim']?' anim':''):''}" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">${t?'Termin bearbeiten':'Neuer Termin'}</h2>${!t&&ST(1)&&MOD_ON('termintaste')&&!(m.back)&&tmListOk()?`<button class="btn sm ghost tmalle" data-act="tmlist">${ic('list',16)}Alle Termine, Export und Import</button>`:''}${SW?tmStBar(st,!!t):''}
  ${ST(1)?`<div class="field"><label for="tm-t">Titel</label><input type="text" id="tm-t" data-in="gen" maxlength="120" value="${esc(v('t'))}" placeholder="z. B. Jahreshauptversammlung" autocomplete="off"></div>
  <div class="pkrow">${pkBtn('tm-d','date',ic('cal',24),'Datum',v('d'))}${pkBtn('tm-z1','time',ic('clock',24)+'<svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+PKAR.r+'</svg>','Beginn',v('z1'))}${pkBtn('tm-z2','time','<svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+PKAR.l+'</svg>'+ic('clock',24),'Ende',v('z2'))}</div>
  ${!t&&MOD_ON('termin_serie')?tmRepHTML():''}`:''}
  ${ST(2)?`<div class="field"><label for="tm-o">Ort${MOD_ON('ak_texte_kurz')?'':' (optional)'}</label><input type="text" id="tm-o" data-in="gen" maxlength="120" value="${esc(v('o'))}"${MOD_ON('termin_ohne')?' autocomplete="off"':' placeholder="z. B. Vereinsheim"'}></div>
  <div class="field"><label for="tm-b">Beschreibung${MOD_ON('ak_texte_kurz')?'':' (optional)'}</label><textarea id="tm-b" data-in="gen" rows="3" maxlength="1000">${esc(v('b'))}</textarea></div>
  ${(()=>{const chips=`<div class="tmg" role="group" aria-label="Für wen">
    <button class="tmchip${gsel.size||psel.length?'':' on'}" data-act="tmgrp" data-id="" aria-pressed="${!gsel.size&&!psel.length}">Alle</button>${gs.map(g=>`<button class="tmchip${gsel.has(g.id)?' on':''}" data-gn="${esc(g.name)}" ${MOD_ON('grp_expander')&&!gxHit(g.name)?'hidden':''} data-act="tmgrp" data-id="${g.id}" aria-pressed="${gsel.has(g.id)}">${esc(g.name)}</button>`).join('')}</div>${PN_ON()?tmPerForm(psel):''}
    <span class="hint">${psel.length?(gsel.size?'Nur diese Gruppen und Personen sehen den Termin.':'Nur diese Personen sehen den Termin.')+' Admins sehen ihn immer.':gsel.size?'Nur Mitglieder dieser Gruppen sehen den Termin.':(MOD_ON('gast_weg')?'Alle Mitglieder sehen den Termin.':'Alle Mitglieder sehen den Termin, Gäste nicht.')}</span>`;
    if(!MOD_ON('grp_expander'))return `<div class="field"><span class="lbl">Für wen?</span>${chips}</div>`;
    const nm=[...gs.filter(g=>gsel.has(g.id)).map(g=>g.name),...tmNames(psel)];
    const h=grpExp('tmgx',!!S.draft['tm-gx'],'Für wen?',nm.length?nm.join(', '):'Alle Mitglieder',chips);return PN_ON()?h.replace('Gruppe suchen …','Gruppe oder Person suchen …').replace('"Gruppe suchen"','"Gruppe oder Person suchen"'):h})()}
  ${typeof tmElfForm==='function'?tmElfForm():''}`:''}
  ${SW&&st===3?tmStSum(t):''}${ST(3)?`<div class="field tmpf"><span class="lbl">${MOD_ON('termin_tasten')?(typeof BES_ON==='function'&&BES_ON()?(MOD_ON('einheit')?'Antippen zum Hinzufügen (optional)':'Umfrage, Teilnahme oder Besetzung (optional)'):'Umfrage oder Teilnahme (optional)'):'Umfragen (optional)'}</span>
  ${MOD_ON('einheit')?'':tmPollForm(t)}
  ${MOD_ON('termin_tasten')&&MOD_ON('termin_teilnahme')?`<div class="tmbig"><button class="tmbt${MOD_ON('termin_farbe')&&(old.some(q=>q.art!=='besetzung')||Array.from({length:pn},(_,i)=>!S.draft['tm-px-'+i]).some(Boolean))?' on':''}" data-act="tmpadd">${ic('list',26)}<span>Umfrage</span></button><button class="tmbt${S.draft['tm-tn']?' on':''}" data-act="${S.draft['tm-tn']&&!MOD_ON('einheit')?'tmtnrm':'tmtnadd'}" aria-pressed="${!!S.draft['tm-tn']}" title="${S.draft['tm-tn']&&!MOD_ON('einheit')?'Teilnahme-Abfrage entfernen':'Teilnahme abfragen'}">${ic('users',26)}<span>Teilnahme</span></button>${typeof BES_ON==='function'&&BES_ON()?`<button class="tmbt${MOD_ON('termin_farbe')&&(besTmKeys().length||(t&&TMP.some(q=>q.termin_id===t.id&&q.art==='besetzung')))?' on':''}" data-act="bestmadd" title="Besetzung abfragen">${ic('seat',26)}<span>Besetzung</span></button>`:''}${MOD_ON('einheit')&&!MOD_ON('termin_ohne_aufgaben')/*M288*/?`<button class="tmbt${tmTdKeys().length?' on':''}" data-act="tmtdadd" title="Aufgabe mit Datum">${ic('calclock',26)}<span>Aufgaben</span></button>`/*M286*/:''}</div>${MOD_ON('einheit')?tmPollForm(t):''}${typeof besTmForm==='function'?besTmForm(t):''}${MOD_ON('einheit')?tmTdForm(t):''}`/*M217, M268*/:MOD_ON('termin_teilnahme')?`<div class="crow" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-act="tmpadd">${ic('plus',16)}Umfrage</button>${S.draft['tm-tn']?'':`<button class="btn sm" data-act="tmtnadd">${ic('plus',16)}Teilnahme</button>`}</div>`:`<button class="btn sm" data-act="tmpadd" style="align-self:flex-start">${ic('plus',16)}Umfrage</button>`}</div>
  ${MOD_ON('termin_teilnahme')&&S.draft['tm-tn']?`<div class="field tmtn"><div class="crow"><span class="lbl grow">Teilnahme abfragen</span>${ib('tmtnrm','Teilnahme-Abfrage entfernen','x',{sm:1})}</div>
   ${MOD_ON('termin_schritte_v2')?'':`<p class="hint" style="margin:0 0 6px">Alle, die den Termin sehen, antworten mit Ja, Vielleicht oder Nein. Die Abfrage läuft bis zum Termin.</p>`}
   ${MOD_ON('termin_schritte_v2')?`<div class="meta tmmm"><div class="field"><label for="tm-tn-m">${ic('users',16)}Min</label><input type="number" min="1" inputmode="numeric" id="tm-tn-m" aria-label="Zusagen mindestens" data-in="gen" value="${esc(v('tn-m'))}" placeholder="–"></div><div class="field"><label for="tm-tn-j">${ic('users',16)}Max</label><input type="number" min="1" inputmode="numeric" id="tm-tn-j" aria-label="Zusagen höchstens" data-in="gen" value="${esc(v('tn-j'))}" placeholder="–"></div></div>`:`<div class="meta"><div class="field"><label for="tm-tn-m">Zusagen mindestens</label><input type="number" min="1" inputmode="numeric" id="tm-tn-m" data-in="gen" value="${esc(v('tn-m'))}" placeholder="–"></div><div class="field"><label for="tm-tn-j">Zusagen höchstens</label><input type="number" min="1" inputmode="numeric" id="tm-tn-j" data-in="gen" value="${esc(v('tn-j'))}" placeholder="–"></div></div>`}
   ${MOD_ON('termin_schritte_v2')?'':`<p class="hint" style="margin:0">Leer lassen = keine Grenze. Unter der Mindestzahl zeigt die Abfrage, wie viele noch fehlen. Über der Höchstzahl kann man sich trotzdem eintragen.</p>`}
   <div class="field"><label for="tm-tn-h">Hinweis (optional)</label><textarea id="tm-tn-h" data-in="gen" rows="2" maxlength="300" placeholder="z. B. Treffpunkt Hintereingang">${esc(v('tn-h'))}</textarea></div></div>`:''}`:''}
  ${SW?tmStFoot(t,st):`<div class="crow" style="justify-content:space-between;margin-top:6px">${t?`<span class="crow" style="gap:6px;flex-wrap:wrap"><button class="btn ghost" data-act="tmdel" data-id="${t.id}">${ic('trash',16)}Löschen</button>${MOD_ON('termin_serie')&&t.serie_id&&tmSer(t).length>1?`<button class="btn ghost" data-act="tmdelser" data-id="${t.id}">${ic('trash',16)}Ganze Serie (${tmSer(t).length})</button>`:''}</span>`:'<span></span>'}<button class="btn pri" data-act="tmsave">${ic('check',16)}Speichern</button></div>`}
  </div></div>`;
}
/*M303 Personen: gewählte mit ×, weitere erscheinen beim Tippen im Suchfeld*/
const pnHit=n=>{const q=(S.draft['gx-q']||'').trim().toLowerCase();return !!q&&n.toLowerCase().includes(q)};
function tmPerForm(sel){const L=USERS.filter(u=>u.status==='active'&&!sel.includes(u.id)).sort((a,b)=>a.name.localeCompare(b.name,'de'));
  return `<span class="lbl tmpl">Personen</span>${sel.length?`<div class="chips nptags">${sel.map(u=>npTag('tmper',u,uid(u).name,av(u))).join('')}</div>`:''}
  <div class="tmg tmpu" role="group" aria-label="Personen hinzufügen">${L.map(u=>`<button class="tmchip" data-pn="${esc(u.name)}" ${pnHit(u.name)?'':'hidden'} data-act="tmper" data-id="${u.id}">${ic('plus',14)}${esc(u.name)}</button>`).join('')}</div>
  <span class="hint tmpq" ${(S.draft['gx-q']||'').trim()?'hidden':''}>Für einzelne Personen den Namen oben ins Suchfeld tippen.</span><span class="hint tmpz" ${(S.draft['gx-q']||'').trim()&&![...L.map(u=>u.name),...sel.map(u=>uid(u).name)].some(pnHit)?'':'hidden'}>Keine Person mit diesem Namen.</span>`}
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('gxq'))return;const b=e.target.closest('.gxb');if(!b||!b.querySelector('.tmpu'))return;const q=e.target.value.trim().toLowerCase();let n=0;
  b.querySelectorAll('[data-pn]').forEach(el=>{const h=!!q&&el.dataset.pn.toLowerCase().includes(q);el.hidden=!h;if(h)n++});
  const sel=(S.draft['tm-u']||[]).some(u=>uid(u)&&uid(u).name.toLowerCase().includes(q));
  b.querySelector('.tmpq').hidden=!!q;b.querySelector('.tmpz').hidden=!q||n>0||sel});
/*M285 Zeile im Fenster „Termine“: zu = Titel, Datum, Uhrzeit; Antippen zeigt den Rest. Merker im Fenster selbst, beim nächsten Öffnen ist alles zu*/
function tmZeile(t){
  const op=!!(S.modal.auf&&S.modal.auf[t.id]);
  return `<div class="tmzl${tmMuted(t)?' tmmute':''}"><button class="tmzh" data-act="tmauf" data-id="${t.id}" aria-expanded="${op}"><span class="tpill tmic">${ic('tm',18)}</span><span class="grow"><b class="tmt">${esc(t.title)}</b><span class="tmd">${esc([tmWd(t.datum),tmZeit(t)].filter(Boolean).join(' · '))}</span></span><span class="car ${op?'open':''}">${ic('caret',18)}</span></button>${op?`<div class="tmzb">${t.ort?`<span class="tmd">${ic('pin',14)} ${esc(t.ort)}</span>`:''}${tmCard(t,{nohead:1,d:1})}</div>`:''}</div>`;
}
function tmListModal(){
  const zu=MOD_ON('termine_zu');
  const L=tmAll(),up=L.filter(t=>t.datum>=TODAY),old=L.length-up.length;
  return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" style="max-width:640px">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">Termine <span class="hint">${up.length}</span></h2>
  <div class="addrow${zu?' tmtools':''}"><button class="btn sm pri" data-act="tmnew" data-v="${TODAY}">${ic('plus',16)}Neu</button>${zu?`<button class="rbtn" data-act="tmexp" title="Export" aria-label="Export">${ic('dlx',20)}</button><label class="rbtn tmimp" title="Import" aria-label="Import">${ic('ulx',20)}<input type="file" id="tm-imp" accept=".csv,text/csv" aria-label="Datei wählen"></label>`:`<button class="btn sm" data-act="tmexp">${ic('down',16)}Excel-Export</button><label class="btn sm">${ic('up',16)}Excel-Import<input type="file" id="tm-imp" accept=".csv,text/csv" hidden></label>`}</div>
  <div class="list tmliste" style="max-height:${zu?"calc(100dvh - 330px)":"55vh"};overflow:auto;margin-top:8px">${up.length?up.map(t=>zu?tmZeile(t):tmCard(t,{d:1})).join(''):'<p class="empty">Keine kommenden Termine.</p>'}</div>
  ${zu?'':`<p class="hint" style="margin:0">Excel-Datei (CSV) mit den Spalten Datum, Beginn, Ende, Titel, Ort, Beschreibung, Gruppen${PN_ON()?', Personen':''}. Mehrere ${PN_ON()?'Namen':'Gruppen'} mit Komma trennen, ${PN_ON()?'beides leer':'leer'} heißt alle. Beim Import werden Termine mit gleichem Datum und Titel übersprungen.${old?` Vergangene Termine: ${old} (im Export enthalten).`:''}</p>`}</div></div>`;
}

/* ----- CSV (Excel, deutsch: Semikolon, UTF-8 mit BOM) ----- */
const TMCOLS=['Datum','Beginn','Ende','Titel','Ort','Beschreibung','Gruppen'];
const csvQ=s=>{s=String(s==null?'':s);return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function tmCsv(L){const de=d=>d?d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4):'';
  const P=PN_ON();return '﻿'+[TMCOLS.concat(P?['Personen']:[]).join(';')].concat(L.map(t=>[de(t.datum),hm(t.beginn),hm(t.ende),t.title,t.ort||'',t.beschreibung||'',...(P?[tmGrp(t).map(id=>(GROUPS.find(x=>x.id===id)||{}).name).filter(Boolean).join(', '),tmPer(t).length?tmNames(tmPer(t)).join(', '):tmAlle(t)||tmGrp(t).length?'':'(nur Ausgewählte)']:[tmGrp(t).length?tmGn(t):''])].map(csvQ).join(';'))).join('\r\n')+'\r\n'}
function csvParse(txt){
  txt=String(txt).replace(/^﻿/,'');const sep=(txt.split(/\r?\n/)[0].match(/;/g)||[]).length>=(txt.split(/\r?\n/)[0].match(/,/g)||[]).length?';':',';
  const rows=[];let r=[],f='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c;continue}
    if(c==='"')q=true;else if(c===sep){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;r.push(f);rows.push(r);r=[];f=''}else f+=c}
  if(f||r.length){r.push(f);rows.push(r)}
  return rows.filter(x=>x.some(c=>c.trim()))}
const tmDate=s=>{s=String(s||'').trim();let m=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}m=s.match(/^(\d{4})-(\d\d)-(\d\d)$/);return m?s:''};
const tmTime=s=>{const m=String(s||'').trim().match(/^(\d{1,2})[:.](\d\d)/);return m&&+m[1]<24&&+m[2]<60?m[1].padStart(2,'0')+':'+m[2]:null};
async function tmImport(file){
  const rows=csvParse(await file.text());if(!rows.length){toast('Die Datei ist leer.');return}
  const h=rows[0].map(c=>c.trim().toLowerCase()),ix=n=>h.indexOf(n.toLowerCase());
  if(ix('Datum')<0||ix('Titel')<0){toast('Spalten „Datum“ und „Titel“ fehlen in der ersten Zeile.');return}
  const get=(r,n)=>ix(n)>=0?String(r[ix(n)]||'').trim():'';
  const ok=[],bad=[],dup=[],unk=new Set();
  rows.slice(1).forEach((r,i)=>{const d=tmDate(get(r,'Datum')),t=get(r,'Titel').slice(0,120);if(!d||!t){bad.push(i+2);return}
    if(TMS.some(x=>x.datum===d&&x.title.trim().toLowerCase()===t.toLowerCase())||ok.some(x=>x.datum===d&&x.title.toLowerCase()===t.toLowerCase())){dup.push(t);return}
    const gn=get(r,'Gruppen').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean),gids=GROUPS.filter(g=>!g.is_all&&gn.includes(g.name.toLowerCase())).map(g=>g.id);
    /*M303 Spalte Personen: genannte, aber unbekannte Namen machen den Termin nicht für alle sichtbar*/
    const pc=PN_ON()?get(r,'Personen').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean):[],pids=USERS.filter(u=>u.status==='active'&&pc.includes(u.name.toLowerCase())).map(u=>u.id);
    pc.filter(n=>!USERS.some(u=>u.status==='active'&&u.name.toLowerCase()===n)).forEach(n=>unk.add(n));
    const pers=PN_ON()?{_p:pids,nur_auswahl:!!(gids.length||pc.length)}:{};
    ok.push({id:crypto.randomUUID(),datum:d,title:t,beginn:tmTime(get(r,'Beginn')),ende:tmTime(get(r,'Ende')),ort:get(r,'Ort').slice(0,120)||null,beschreibung:get(r,'Beschreibung').slice(0,1000)||null,_g:gids,...pers})});
  if(!ok.length){toast(`Nichts zu importieren.${bad.length?' Zeilen ohne Datum oder Titel: '+bad.join(', ')+'.':''}${dup.length?' Schon vorhanden: '+dup.length+'.':''}`);return}
  if(!confirm(`${ok.length} ${ok.length===1?'Termin':'Termine'} importieren?${dup.length?`\n${dup.length} schon vorhanden, werden übersprungen.`:''}${bad.length?`\nZeilen ohne Datum oder Titel werden übersprungen: ${bad.join(', ')}.`:''}${unk.size?`\nNamen nicht gefunden: ${[...unk].join(', ')}.`:''}`))return;
  await DB.run(sb.from('termine').insert(ok.map(({_g,_p,...x})=>x)));
  const gr=ok.flatMap(x=>x._g.map(g=>({termin_id:x.id,group_id:g})));if(gr.length)await DB.run(sb.from('termin_groups').insert(gr));
  const pe=ok.flatMap(x=>(x._p||[]).map(u=>({termin_id:x.id,user_id:u})));if(pe.length)await DB.run(sb.from('termin_personen').insert(pe));/*M303*/
  await sync();render();toast(`${ok.length} ${ok.length===1?'Termin':'Termine'} importiert`);
}
document.addEventListener('change',e=>{if(e.target.id==='tm-imp'&&e.target.files[0]){const f=e.target.files[0];e.target.value='';tmImport(f).catch(err=>{fail(err);render()})}});

/* ----- Aktionen ----- */
function tmFill(t,d){Object.keys(S.draft).filter(k=>k.startsWith('tm-')).forEach(k=>delete S.draft[k]);
  if(t)Object.assign(S.draft,{'tm-t':t.title,'tm-d':t.datum,'tm-z1':hm(t.beginn),'tm-z2':hm(t.ende),'tm-o':t.ort||'','tm-b':t.beschreibung||'','tm-g':tmGrp(t),'tm-u':tmPer(t)});else S.draft['tm-d']=d||(MOD_ON('termin_statt')&&!MOD_ON('start_heute')?'':TODAY);/*M234*/
  if(typeof tmElfFill==='function')tmElfFill(t);/*M206*/
  if(t&&MOD_ON('termin_teilnahme')){const q=TMT.find(x=>x.termin_id===t.id);if(q)Object.assign(S.draft,{'tm-tn':1,'tm-tn-m':q.min_ja||'','tm-tn-j':q.max_ja||'','tm-tn-h':q.note||''})}}
async function tmAct(a,e,id,v){
  if(typeof tmElfAct==='function'&&tmElfAct(a,id,v))return true;/*M206*/
  switch(a.dataset.act){
    case 'tmnew':tmFill(null,v);S.modal={tm:'new',back:S.modal&&S.modal.tmlist?1:0};return true;
    case 'tmedit':tmFill(TMS.find(x=>x.id===id));S.modal={tm:id,back:S.modal&&S.modal.tmlist?1:0};return true;
    case 'tmlist':S.modal={tmlist:1};return true;
    case 'tmauf':{const a=S.modal.auf||(S.modal.auf={});a[id]=!a[id];return true}
    case 'tmfollow':{const t=TMS.find(x=>x.id===id);if(!t)return true;
      if(tmMuted(t)){await DB.run(sb.from('termin_unfollow').delete().eq('termin_id',id).eq('user_id',S.user));await sync();toast('Du folgst dem Termin wieder')}
      else{await DB.run(sb.from('termin_unfollow').insert({termin_id:id,user_id:S.user}));await sync();toast('Entfolgt: keine Umfragen, Hinweise und Erinnerung mehr zu diesem Termin')}return true}
    case 'tmgx':S.draft['tm-gx']=!S.draft['tm-gx'];S.draft['gx-q']='';return true;/*M174*/
    case 'tmtnadd':if(typeof tmLeer==='function'&&tmLeer('t'))return true;/*M286*/S.draft['tm-tn']=1;return true;
    case 'tmtnrm':S.draft['tm-tn']=0;return true;
    case 'tmz':{const t=TMS.find(x=>x.id===id),mine=TMZ.find(z=>z.termin_id===id&&z.user_id===S.user);if(!t)return true;
      if(mine&&mine.answer===v)await DB.run(sb.from('termin_zusagen').delete().eq('termin_id',id).eq('user_id',S.user));else await DB.run(sb.from('termin_zusagen').upsert({termin_id:id,user_id:S.user,answer:v,updated_at:new Date().toISOString()}));
      await sync();return true}
    case 'tmpadd':if(typeof tmLeer==='function'&&tmLeer('p'))return true;/*M286*/S.draft['tm-pn']=(S.draft['tm-pn']||0)+1;return true;
    case 'tmprm':S.draft['tm-px-'+id]=1;return true;
    case 'tmpdel':{const q=TMP.find(z=>z.id===id);if(!q||!confirm(`Umfrage „${q.question}“ mit allen Stimmen löschen?`))return true;await DB.run(sb.from('termin_polls').delete().eq('id',id));await sync();toast('Umfrage gelöscht');return true}
    case 'tmgrp':{const s=new Set(S.draft['tm-g']||[]);if(!id){s.clear();S.draft['tm-u']=[]}else s.has(id)?s.delete(id):s.add(id);S.draft['tm-g']=[...s];return true}
    case 'tmper':{const s=new Set(S.draft['tm-u']||[]);if(s.has(id))s.delete(id);else{
        /*erste Auswahl: wer anlegt, ist selbst dabei (mit × abwählbar), sonst fehlt der Termin in der eigenen Liste*/
        if(!s.size&&!(S.draft['tm-g']||[]).length&&!S.draft['tm-ich']&&S.modal&&S.modal.tm==='new'){s.add(S.user);S.draft['tm-ich']=1}
        s.add(id);S.draft['gx-q']=''}
      S.draft['tm-u']=[...s];return true}/*M303*/
    case 'tmgo':{const d=new Date(v+'T12:00');S.view='meins';S.sel=null;S.mcal={y:d.getFullYear(),m:d.getMonth()};S.mday=v;S.modal=null;return true}
    case 'tmst':{const n=+v,cur=S.draft['tm-st']||1;if(n>cur&&cur===1){const e1=tmStErr();if(e1){toast(e1);return true}}S.draft['tm-st']=Math.max(1,Math.min(3,n));S.draft['tm-anim']=n>cur?'f':n<cur?'b':'';setTimeout(()=>{const md=$('.tmform');if(md)md.scrollTop=0;delete S.draft['tm-anim']},0);return true}/*M221*/
    case 'tmsave':{const g=f=>{const el=$('#tm-'+f);if(el)return el.type==='checkbox'?el.checked:el.value.trim();if(!MOD_ON('termin_schritte'))return '';/*M221: Felder anderer Schritte aus dem Entwurf*/
        const x=S.draft['tm-'+f];if(x===undefined||x===null)return /^po-/.test(f)?'Ja\nNein':'';return typeof x==='boolean'?x:String(x).trim()};
      const t=g('t'),d=g('d'),z1=g('z1')||null,z2=g('z2')||null,edit=S.modal.tm!=='new'?TMS.find(x=>x.id===S.modal.tm):null;
      if(!t||!d){toast('Bitte Titel und Datum eintragen.');return true}
      if(z1&&z2&&z2<z1){toast('Das Ende liegt vor dem Beginn.');return true}
      if(MOD_ON('termin_teilnahme')&&S.draft['tm-tn']){const mn=parseInt(g('tn-m'),10),mx=parseInt(g('tn-j'),10);if(mn>0&&mx>0&&mx<mn){toast('Höchstzahl ist kleiner als die Mindestzahl.');return true}}
      const row={title:t.slice(0,120),datum:d,beginn:z1,ende:z2,ort:g('o')||null,beschreibung:g('b')||null};
      const hid=edit?tmGrpAll(edit).length-tmGrp(edit).length:0,wantU=new Set((S.draft['tm-u']||[]).filter(uid));if(PN_ON())row.nur_auswahl=!!((S.draft['tm-g']||[]).length||wantU.size||hid);/*M303: bleibt nur für Ausgewählte, auch wenn später Gruppe oder Konto gelöscht wird*/
      const np=[];for(let i=0;i<(S.draft['tm-pn']||0);i++){if(S.draft['tm-px-'+i])continue;const q=g('pq-'+i),os=String(g('po-'+i)).split('\n').map(s=>s.trim()).filter(Boolean);if(!q)continue;
        if(os.length<2){toast(`Umfrage „${q}“: bitte mindestens zwei Antworten eintragen.`);return true}np.push({q:q.slice(0,200),os,m:!!g('pm-'+i)})}
      if(typeof besTmErr==='function'){const be=besTmErr();if(be){toast(be);return true}}/*M268*/
      if(MOD_ON('einheit')){const te=tmTdErr();if(te){toast(te);return true}}/*M286*/
      /*M202 Wiederholung: ein eigener Termin je Treffer, gemeinsame serie_id*/
      const RP=!edit&&MOD_ON('termin_serie')&&S.draft['tm-rp'],DS=RP?tmRepDates(d,g('bis'),S.draft['tm-wd']||[]):[d];
      if(RP&&typeof DS==='string'){toast(DS);return true}
      const SER=RP?crypto.randomUUID():null;
      for(const [di,dx] of DS.entries()){row.datum=dx;if(SER)row.serie_id=SER;
      const tid=edit?edit.id:crypto.randomUUID();
      if(edit)await DB.run(sb.from('termine').update(row).eq('id',tid));else await DB.run(sb.from('termine').insert({id:tid,...row}));
      const s0=edit?tmPolls(edit).length:0;
      for(const [j,x] of np.entries()){const pid=crypto.randomUUID();await DB.run(sb.from('termin_polls').insert({id:pid,termin_id:tid,question:x.q,multi:x.m,sort:s0+j}));await DB.run(sb.from('termin_options').insert(x.os.map((tx,i)=>({poll_id:pid,termin_id:tid,text:tx.slice(0,120),sort:i}))))}
      if(typeof besTmSave==='function')await besTmSave(tid,s0);/*M268*/
      if(MOD_ON('einheit'))await tmTdSave(tid,d,dx,edit);/*M286*/
      if(MOD_ON('termin_teilnahme')){const old=TMT.find(x=>x.termin_id===tid),n=k=>{const x=parseInt(g(k),10);return x>0?x:null};/*M184*/
        if(S.draft['tm-tn']){const mn=n('tn-m'),mx=n('tn-j');
          await DB.run(sb.from('termin_teilnahme').upsert({termin_id:tid,min_ja:mn,max_ja:mx,note:g('tn-h')||null,closed:false,...(old?{}:{created_by:S.user})}))}
        else if(old)await DB.run(sb.from('termin_teilnahme').delete().eq('termin_id',tid))}
      const want=new Set(S.draft['tm-g']||[]),have=new Set(edit?tmGrp(edit):[]);
      const add=[...want].filter(x=>!have.has(x)),rem=[...have].filter(x=>!want.has(x));
      if(rem.length)await DB.run(sb.from('termin_groups').delete().eq('termin_id',tid).in('group_id',rem));
      if(add.length)await DB.run(sb.from('termin_groups').insert(add.map(x=>({termin_id:tid,group_id:x}))));
      if(PN_ON()){const haveU=new Set(edit?tmPer(edit):[]),ad=[...wantU].filter(x=>!haveU.has(x)),rm=[...haveU].filter(x=>!wantU.has(x));/*M303*/
        if(rm.length)await DB.run(sb.from('termin_personen').delete().eq('termin_id',tid).in('user_id',rm));
        if(ad.length)await DB.run(sb.from('termin_personen').insert(ad.map(x=>({termin_id:tid,user_id:x}))))}
      if(typeof tmElfSave==='function')await tmElfSave(tid);/*M206*/
      }/*M202 Ende Schleife*/
      const back=S.modal.back;tmFill(null);S.modal=back?{tmlist:1}:null;S.mday=d;const dd=new Date(d+'T12:00');S.mcal={y:dd.getFullYear(),m:dd.getMonth()};
      await sync();toast(edit?'Termin gespeichert':DS.length>1?DS.length+' Termine angelegt':'Termin angelegt');return true}
    case 'tmrp':S.draft['tm-rp']=!S.draft['tm-rp'];return true;
    case 'tmwd':{const w=new Set(S.draft['tm-wd']||[]),n=+id;w.has(n)?w.delete(n):w.add(n);S.draft['tm-wd']=[...w];return true}
    case 'tmdelser':{const t=TMS.find(x=>x.id===id);if(!t)return true;const L=tmSer(t);if(!confirm(`Ganze Serie „${t.title}“ löschen? Das sind ${L.length} Termine mit allen Antworten.`))return true;
      await DB.run(sb.from('termine').delete().eq('serie_id',t.serie_id));S.modal=S.modal&&S.modal.back?{tmlist:1}:null;await sync();toast(L.length+' Termine gelöscht');return true}
    case 'tmdel':{const t=TMS.find(x=>x.id===id);if(!t||!confirm(`Termin „${t.title}“ am ${fmt(t.datum)} löschen?`))return true;
      await DB.run(sb.from('termine').delete().eq('id',id));S.modal=S.modal&&S.modal.back?{tmlist:1}:null;await sync();toast('Termin gelöscht');return true}
    case 'tmvote':{const o=TMO.find(z=>z.id===id);if(!o)return true;const q=TMP.find(x=>x.id===o.poll_id),mine=TMV.some(z=>z.option_id===id&&z.user_id===S.user);
      try{if(mine)await DB.run(sb.from('termin_votes').delete().eq('option_id',id).eq('user_id',S.user));
        else{if(q&&!q.multi){const old=TMV.filter(z=>z.poll_id===q.id&&z.user_id===S.user);for(const z of old)await DB.run(sb.from('termin_votes').delete().eq('option_id',z.option_id).eq('user_id',S.user))}
          await DB.run(sb.from('termin_votes').insert({option_id:id,poll_id:o.poll_id,termin_id:o.termin_id,user_id:S.user}))}}catch(err){toast(String(err.message))}
      await sync();return true}
    case 'tmclose':{const q=TMP.find(x=>x.id===id);await DB.run(sb.from('termin_polls').update({closed:!q.closed}).eq('id',id));await sync();return true}
    case 'tmexp':{const L=tmAll(),a2=document.createElement('a');a2.href=URL.createObjectURL(new Blob([tmCsv(L)],{type:'text/csv;charset=utf-8'}));a2.download=`Termine_${TODAY}.csv`;document.body.appendChild(a2);a2.click();setTimeout(()=>{URL.revokeObjectURL(a2.href);a2.remove()},1000);toast(`${L.length} Termine exportiert`);return true}
  }
  return false;
}

/*M202 Termin-Wiederholung nach Wochentagen*/
const TM_WD=[[1,'Mo'],[2,'Di'],[3,'Mi'],[4,'Do'],[5,'Fr'],[6,'Sa'],[0,'So']];
const tmSer=t=>t&&t.serie_id?TMS.filter(x=>x.serie_id===t.serie_id):[t];
function tmRepHTML(){const on=!!S.draft['tm-rp'],wd=new Set(S.draft['tm-wd']||[]),d=S.draft['tm-d'];
  if(on&&!wd.size&&d){wd.add(new Date(d+'T12:00').getDay());S.draft['tm-wd']=[...wd]}
  const cnt=on?tmRepDates(d,S.draft['tm-bis']||'',[...wd]):null;
  return `<div class="field tmrp"><label class="chk"><input type="checkbox" data-act="tmrp" ${on?'checked':''}> Wiederholen</label>
  ${on?`<div class="tmg" role="group" aria-label="Wochentage">${TM_WD.map(([n,l])=>`<button class="tmchip${wd.has(n)?' on':''}" data-act="tmwd" data-id="${n}" aria-pressed="${wd.has(n)}">${l}</button>`).join('')}</div>
  <div class="field" style="margin-top:8px"><label for="tm-bis">Bis</label><input type="date" id="tm-bis" data-in="gen" value="${esc(S.draft['tm-bis']||'')}" min="${esc(d||TODAY)}"></div>
  <span class="hint">${typeof cnt==='string'?esc(cnt):cnt.length+' Termine, jeder einzeln mit gleicher Uhrzeit, Ort und Gruppe.'}</span>`:''}</div>`}
function tmRepDates(d,bis,wd){if(!d)return 'Bitte zuerst ein Datum wählen.';if(!bis)return 'Bitte ein Bis-Datum wählen.';if(bis<d)return 'Das Bis-Datum liegt vor dem Datum.';
  const W=new Set(wd.map(Number));if(!W.size)return 'Bitte mindestens einen Wochentag wählen.';
  const L=[],x=new Date(d+'T12:00'),e=new Date(bis+'T12:00');while(x<=e){if(W.has(x.getDay()))L.push(iso(x));x.setDate(x.getDate()+1);if(L.length>60)break}
  if(!L.length)return 'In diesem Zeitraum liegt kein gewählter Wochentag.';if(L.length>60)return 'Höchstens 60 Termine. Bitte den Zeitraum verkürzen.';return L}

/*M221 Termin in Schritten: 1 Was & wann, 2 Wo & für wen, 3 Abfragen. Felder anderer Schritte bleiben im Entwurf (S.draft).*/
ICON.fwd='<path d="M9 6l6 6-6 6"/>';
const TM_ST=['Was & wann','Wo & für wen','Abfragen'];
function tmStErr(){const d=S.draft,t=String(d['tm-t']||'').trim(),z1=d['tm-z1']||'',z2=d['tm-z2']||'';
  if(!t||!d['tm-d'])return 'Bitte Titel und Datum eintragen.';if(z1&&z2&&z2<z1)return 'Das Ende liegt vor dem Beginn.';
  if(d['tm-rp']&&S.modal&&S.modal.tm==='new'){const r=tmRepDates(d['tm-d'],d['tm-bis']||'',d['tm-wd']||[]);if(typeof r==='string')return r}return ''}
const TM_Q=['Was steht an?','Wo und für wen?',MOD_ON('einheit')?'Was brauchst du noch?':'Noch etwas abfragen?'];
function tmStBar(st,ed){if(MOD_ON('termin_schritte_v2'))return `<div class="tmv2h"><div class="tmv2p" role="progressbar" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${st}">${[1,2,3].map(i=>`<button class="${i<=st?'on':''}" data-act="tmst" data-v="${i}" aria-label="Schritt ${i}: ${TM_ST[i-1]}"></button>`).join('')}</div><span class="tmv2k">${ed?'Termin bearbeiten':'Neuer Termin'} · Schritt ${st} von 3</span><h3 class="tmv2q">${TM_Q[st-1]}</h3></div>`;/*M221 V2*/
  return `<div class="tmst" role="tablist" aria-label="Schritte">${TM_ST.map((l,i)=>`<button class="tmsti${st===i+1?' on':st>i+1?' ok':''}" data-act="tmst" data-v="${i+1}" role="tab" aria-selected="${st===i+1}"><b>${st>i+1?ic('check',14):i+1}</b><span>${l}</span></button>`).join('')}</div>`}
function tmStSum(t){const d=S.draft,gs=(d['tm-g']||[]).map(id=>(GROUPS.find(g=>g.id===id)||{}).name).filter(Boolean).concat(PN_ON()?tmNames(d['tm-u']||[],4):[]),z1=d['tm-z1'],z2=d['tm-z2'];
  const rp=!t&&d['tm-rp']?tmRepDates(d['tm-d'],d['tm-bis']||'',d['tm-wd']||[]):null;
  const when=[d['tm-d']?tmWd(d['tm-d']):'',z1?hm(z1)+(z2?'–'+hm(z2):'')+' Uhr':''].filter(Boolean).join(' · ');
  return `<div class="tmsum"><b>${esc(d['tm-t']||'')}</b><span>${ic('cal',14)} ${esc(when)}${Array.isArray(rp)&&rp.length>1?` · ${rp.length} Termine`:''}</span>${d['tm-o']?`<span>${ic('pin',14)} ${esc(d['tm-o'])}</span>`:''}<span>${ic('users',14)} ${esc(gs.length?gs.join(', '):'Alle')}</span></div>`}
function tmStFoot(t,st){
  if(MOD_ON('termin_schritte_v2')){/*M221 V2: große Taste unten, Zurück als Pfeil*/
    const bk=st>1?`<button class="btn tmv2go tmv2bk" data-act="tmst" data-v="${st-1}">${ic('back',18)}Zurück</button>`:'';/*Zurück gleich groß wie die Haupttaste*/
    const del=t&&st===1?`<button class="btn ghost tmv2del" data-act="tmdel" data-id="${t.id}">${ic('trash',16)}Termin löschen</button>${MOD_ON('termin_serie')&&t.serie_id&&tmSer(t).length>1?`<button class="btn ghost tmv2del" data-act="tmdelser" data-id="${t.id}">${ic('trash',16)}Ganze Serie (${tmSer(t).length})</button>`:''}`:'';
    const main=st<3&&!t?`<button class="btn pri tmv2go" data-act="tmst" data-v="${st+1}">Weiter${ic('fwd',18)}</button>`:`<button class="btn pri tmv2go" data-act="tmsave">${ic('check',18)}${t?'Speichern':'Termin anlegen'}</button>`;
    const nx=t&&st<3?`<button class="rbtn tmv2b" data-act="tmst" data-v="${st+1}" title="Weiter" aria-label="Weiter">${ic('fwd',22)}</button>`:'';
    return `${del?`<div class="tmv2dl">${del}</div>`:''}<div class="tmstf tmv2f">${bk}${main}${nx}</div>`}
  const left=st>1?(t?`<button class="rbtn" data-act="tmst" data-v="${st-1}" title="Zurück" aria-label="Zurück">${ic('back',20)}</button>`:`<button class="btn" data-act="tmst" data-v="${st-1}">${ic('back',16)}Zurück</button>`)
    :t?`<span class="crow" style="gap:6px;flex-wrap:wrap"><button class="btn ghost" data-act="tmdel" data-id="${t.id}">${ic('trash',16)}Löschen</button>${MOD_ON('termin_serie')&&t.serie_id&&tmSer(t).length>1?`<button class="btn ghost" data-act="tmdelser" data-id="${t.id}">${ic('trash',16)}Ganze Serie (${tmSer(t).length})</button>`:''}</span>`:'<span></span>';
  const next=st<3?(t?`<button class="rbtn" data-act="tmst" data-v="${st+1}" title="Weiter" aria-label="Weiter">${ic('fwd',20)}</button>`:`<button class="btn pri" data-act="tmst" data-v="${st+1}">Weiter${ic('fwd',16)}</button>`):'';/*Bearbeiten: Pfeile kompakt, Speichern in jedem Schritt*/
  const save=st===3||t?`<button class="btn pri" data-act="tmsave">${ic('check',16)}Speichern</button>`:'';
  return `<div class="tmstf">${left}<span class="crow" style="gap:6px;margin-left:auto">${next}${save}</span></div>`}

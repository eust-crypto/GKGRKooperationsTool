/* ---------- M236 AktivTermin: Training/Auftritt mit Zu-/Absage, Instrumenten und Statistik (Schalter aktiv_termin, SQL 71) ----------
   Eigene Tabellen: aktiv_termine, aktiv_antworten (ja/nein/unent), aktiv_gruende (Grund einer Absage, nur PL/Admin/die Person selbst),
   aktiv_rollen (Instrumente je Gruppe), aktiv_mitrolle (Instrument je Mitglied). Gruppen-Eigenschaft groups.aktiv.
   Normale Termine (M126/M203) bleiben unberührt. Abstimmen bis zur Antwort-Frist (frist_min Minuten vor Beginn, Standard 120), Erinnerung 2 Std. vor Fristende (pg_cron, SQL 71/80). */
ICON.drum='<path d="M2 10v4M5 8v8M19 8v8M22 10v4M5 12h3.5M16 12h3"/><path d="M12.9 17V4.5c0 2 3 3 3 6"/><ellipse cx="10.8" cy="17" rx="2.2" ry="1.8" transform="rotate(-20 10.8 17)"/>';/*M236c Hantel mit Note*/
ICON.buehne='<path d="M2.5 3h19"/><path d="M3 3v2.2c1.5 1.4 3 1.4 4.5 0 1.5 1.4 3 1.4 4.5 0 1.5 1.4 3 1.4 4.5 0 1.5 1.4 3 1.4 4.5 0V3"/><path d="M3 6v8.5M5 6.5c0 3 .8 5.5 2.5 8M21 6v8.5M19 6.5c0 3-.8 5.5-2.5 8"/><circle cx="6" cy="18" r="1.5"/><circle cx="12" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/><path d="M3.5 22a2.5 2.5 0 0 1 5 0M9.5 22a2.5 2.5 0 0 1 5 0M15.5 22a2.5 2.5 0 0 1 5 0"/>';/*M236c offene Bühne*/
ICON.star='<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>';
ICON.tup='<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7c1.5 0 2.5 1 2.5 2.5V10h5a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.3 20H7"/>';
ICON.tdn='<g transform="rotate(180 12 12)"><path d="M7 11v9H4v-9z"/><path d="M7 11l4-7c1.5 0 2.5 1 2.5 2.5V10h5a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 17.3 20H7"/></g>';
ICON.repeat='<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>';if(!ICON.minus)ICON.minus='<path d="M5 12h14"/>';
ICON.stat='<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>';
let AKT=[],AKA=[],AKG=[],AKR=[],AKM=[];
const AK_ON=()=>MOD_ON('aktiv_termin');
const AK_TY={training:'Training',auftritt:'Auftritt'};
const AK_ST={ja:'Zugesagt',nein:'Abgesagt (entschuldigt)',unent:'Unentschuldigt'};
const akIn=(g,u=S.user)=>GMEM.some(m=>m.group_id===g&&m.user_id===u);
const akGrps=()=>GROUPS.filter(g=>g.aktiv&&!g.is_all);
const akMyGrps=()=>akGrps().filter(g=>akIn(g.id));
// Projektleitung einer Aktiv-Gruppe: Admin oder Projektleiter, der Mitglied der Gruppe ist
const akPL=g=>isAdm()||(role()==='projektleiter'&&akIn(g));
const akNewOk=()=>AK_ON()&&!NOEXT&&['admin','projektleiter'].includes(role())&&akMyGrps().length>0;
const akT=id=>AKT.find(t=>t.id===id);
const akEd=t=>!!t&&!NOEXT&&(t.created_by===S.user||akPL(t.group_id));
const akMem=g=>[...new Set(GMEM.filter(m=>m.group_id===g).map(m=>m.user_id))].filter(u=>{const p=uid(u);return p&&p.status==='active'});
const akStart=t=>new Date(t.datum+'T'+(hm(t.beginn)||'00:00')+':00');
// M280 Antwort-Frist: gespeichert als Minuten vor Beginn, damit sie bei Serien und beim Verschieben mitläuft
const AK_FMIN=120,AKF_ON=()=>MOD_ON('ak_frist');
const akFMin=t=>AKF_ON()&&t.frist_min!=null?+t.frist_min:AK_FMIN;
// M290 Standard-Abstand je Gruppe (groups.aktiv_frist_min, SQL 83): nur Vorbelegung für neue Termine
const AKGF_ON=()=>AKF_ON()&&MOD_ON('gruppe_frist');
const akGFMin=gid=>{const g=AKGF_ON()&&GROUPS.find(x=>x.id===gid);return g&&g.aktiv_frist_min!=null?+g.aktiv_frist_min:AK_FMIN};
const AK_FOPT=[60,120,240,360,720,1440,2880,4320,10080];
const akDauer=m=>m>=1440&&m%1440===0?m/1440+(m===1440?' Tag':' Tage'):m>=60&&m%60===0?m/60+(m===60?' Stunde':' Stunden'):m+(m===1?' Minute':' Minuten');
const akUtc=(d,z)=>Date.parse(d+'T'+z+':00Z')/6e4;/*Wandzeit in Minuten, unabhängig von der Sommerzeit*/
const akFrAt=(d,z,min)=>{const s=new Date((akUtc(d,z)-min)*6e4).toISOString();return [s.slice(0,10),s.slice(11,16)]};
const akFrist=t=>{const [d,z]=akFrAt(t.datum,hm(t.beginn)||'00:00',akFMin(t));return new Date(d+'T'+z+':00')};
const akZu=t=>'Die Abstimmung ist seit '+akFr(akFrist(t))+' geschlossen.';
const akOffen=t=>Date.now()<akFrist(t).getTime();
const akAns=(t,u=S.user)=>AKA.find(a=>a.termin_id===t.id&&a.user_id===u);
const akGr=(t,u)=>(AKG.find(a=>a.termin_id===t.id&&a.user_id===u)||{}).grund||'';
const akRollen=g=>AKR.filter(r=>r.group_id===g).sort((a,b)=>(a.sort||0)-(b.sort||0)||String(a.name).localeCompare(b.name,'de'));
const akRolle=(g,u)=>{const m=AKM.find(x=>x.group_id===g&&x.user_id===u);return m?AKR.find(r=>r.id===m.rolle_id)||null:null};
const akTit=t=>t.titel||AK_TY[t.typ]||'Termin';
const akIc=(t,z=20)=>ic(t&&t.typ==='auftritt'?'buehne':'drum',z);
const akZeit=t=>t.beginn?hm(t.beginn)+(t.ende?'–'+hm(t.ende):'')+' Uhr':'';
const akWann=t=>[tmWd(t.datum),akZeit(t)].filter(Boolean).join(' · ');
const akFr=d=>d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'})+', '+d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr';
const akGn=t=>(GROUPS.find(g=>g.id===t.group_id)||{}).name||'';
const akSrt=(a,b)=>(a.datum+(a.beginn||'')).localeCompare(b.datum+(b.beginn||''));
const akMine=()=>AK_ON()&&!NOEXT?AKT.filter(t=>akIn(t.group_id)).sort(akSrt):[];
const akOpenList=()=>akMine().filter(t=>akOffen(t)&&!akAns(t));
const akFrisch=t=>{const a=akAns(t);return !!a&&Date.now()-new Date(a.updated_at).getTime()<36e5};/*M236c beantwortet: 1 Stunde stehen lassen*/
const akNeuList=()=>akMine().filter(t=>akOffen(t)&&(!akAns(t)||akFrisch(t)));
const akNow=()=>new Date().toISOString();

{const L0=DB.load;DB.load=async function(){const p=AK_ON()?Promise.all(['aktiv_termine','aktiv_antworten','aktiv_gruende','aktiv_rollen','aktiv_mitrolle'].map(n=>sb.from(n).select('*').then(x=>x,()=>({error:1})))):null;/*M259*/const d=await L0.call(DB);
  if(p){const r=await p;d.ak=r.map(x=>x.error||!x.data?[]:x.data)}
  return d}}
{const A0=apply;apply=function(d){A0(d);const a=d.ak||[[],[],[],[],[]];AKT=a[0];AKA=a[1];AKG=a[2];AKR=a[3];AKM=a[4]}}

// Zählung je Instrument, z. B. „3 Trompete · 2 Snare · 1 ohne Angabe“
function akZahl(g,ids){const c=new Map();let o=0;ids.forEach(u=>{const r=akRolle(g,u);if(r)c.set(r.id,(c.get(r.id)||0)+1);else o++});
  const L=akRollen(g).filter(r=>c.has(r.id)).map(r=>c.get(r.id)+' '+r.name);if(o)L.push(o+' ohne Angabe');return L.join(' · ')}
// Gruppen der Abstimmung: Zugesagt, Abgesagt, Unentschuldigt, Noch offen (nur aktuelle Gruppenmitglieder)
function akCats(t){const ms=akMem(t.group_id),A=AKA.filter(a=>a.termin_id===t.id&&ms.includes(a.user_id)),by=s=>A.filter(a=>a.status===s).map(a=>a.user_id),ans=new Set(A.map(a=>a.user_id));
  return [['ja','Zugesagt',by('ja')],['nein','Abgesagt',by('nein')],['unent','Unentschuldigt',by('unent')],['offen','Noch offen',ms.filter(u=>!ans.has(u))]]}
// Für Mitglieder ohne Leitung: Unentschuldigt erscheint als „Abgesagt“, kein Grund
const akCatsV=t=>{const C=akCats(t);return akPL(t.group_id)?C:[C[0],['nein','Abgesagt',[...C[1][2],...C[2][2]]],C[3]]};

function akBtns(t,sm){const my=akAns(t),op=akOffen(t)&&!NOEXT,ab=!!(S.modal&&S.modal.ak===t.id&&S.modal.abs);
  return `<div class="akbtns${sm?' sm':''}" role="group" aria-label="Deine Antwort: ${esc(akTit(t))}"><button class="akb ja" data-act="akans" data-id="${t.id}" data-v="ja" aria-pressed="${!!my&&my.status==='ja'&&!ab}" ${op?'':'disabled'}>${ic('tup',sm?18:22)}Zusage</button><button class="akb nein" data-act="akans" data-id="${t.id}" data-v="nein" aria-pressed="${(!!my&&my.status!=='ja')||ab}" ${op?'':'disabled'}>${ic('tdn',sm?18:22)}Absage</button></div>`}

// PL überschreibt die Antwort einer Person
function akOvHTML(t,u){const a=akAns(t,u),s=a?a.status:'',nn=S.draft['ak-ovn']===u;
  return `<div class="akov"><div class="tmg">${[['ja','Zusage'],['nein','Entschuldigt'],['unent','Unentschuldigt'],['','Offen']].map(([k,l])=>`<button class="tmchip${(nn?k==='nein':s===k)?' on':''}" data-act="akset" data-id="${t.id}" data-u="${u}" data-v="${k}" aria-pressed="${(nn?k==='nein':s===k)}">${l}</button>`).join('')}</div>
  ${nn?`<div class="addrow"><input type="text" id="ak-ovg" data-in="gen" maxlength="200" value="${dv('ak-ovg')}" placeholder="Grund, z. B. Anruf: krank" aria-label="Grund" autocomplete="off"><button class="btn sm pri" data-act="aksetn" data-id="${t.id}" data-u="${u}">Speichern</button></div>`:''}</div>`}

/* ----- Abstimmungs-Fenster ----- */
function akModal(){const t=akT(S.modal.ak);if(!t)return '';const m=S.modal,pl=akPL(t.group_id),mem=akIn(t.group_id),my=akAns(t),op=akOffen(t);
  const srt=ids=>ids.filter(uid).sort((a,b)=>(b===S.user)-(a===S.user)||uid(a).name.localeCompare(uid(b).name,'de'));
  const by=my&&my.set_by&&my.set_by!==S.user?' · eingetragen von '+esc((uid(my.set_by)||{}).name||'der Projektleitung'):'';
  const mine=mem?`<div class="akme">${akBtns(t)}
    ${m.abs?`<div class="field akgr"><label for="ak-gr">Grund der Absage</label><input type="text" id="ak-gr" data-in="gen" maxlength="200" value="${dv('ak-gr')}" placeholder="z. B. Arbeit, Urlaub, krank" autocomplete="off"><span class="hint">Pflicht. Den Grund sehen nur die Projektleiter.</span><div class="addrow"><button class="btn sm" data-act="akabsx">Abbrechen</button><button class="btn sm pri" data-act="akabs" data-id="${t.id}">Absage senden</button></div></div>`
    :my&&my.status==='nein'?`<p class="hint akmy">Dein Grund: ${esc(akGr(t,S.user)||'–')}${by}</p>`
    :my&&my.status==='unent'?`<p class="hint akmy">Als unentschuldigt eingetragen${by}.</p>`:my&&by?`<p class="hint akmy">Zusage${by}.</p>`:''}
    <p class="hint akfrist">${op?'Antworten bis '+esc(akFr(akFrist(t))):'Abstimmung geschlossen seit '+esc(akFr(akFrist(t)))}</p></div>`:'';
  const per=(u,k)=>{const p=uid(u),r=akRolle(t.group_id,u),a=akAns(t,u),gr=pl&&(k==='nein'||k==='unent')?akGr(t,u):'',ov=pl&&m.ov===u&&!NOEXT,vp=pl&&a&&a.set_by&&a.set_by!==u;
    return `<div class="trow2 akrow${ov?' ov':''}">${av(u)}<div class="grow"><div class="t">${u===S.user?'Du':esc(p.name)}</div>${r||gr||vp?`<div class="p">${esc([r?r.name:'',gr].filter(Boolean).join(' · '))}${vp?`<span class="akvp">von PL</span>`:''}</div>`:''}${ov?akOvHTML(t,u):''}</div>${pl&&!NOEXT?`<button class="rbtn sm" data-act="akov" data-id="${t.id}" data-u="${u}" aria-expanded="${ov}" title="Antwort ändern" aria-label="Antwort von ${esc(p.name)} ändern">${ic('pencil',16)}</button>`:''}</div>`};
  const zu=MOD_ON('ak_eingeklappt');/*M265 Abschnitte immer eingeklappt, keine Rollen-Zeile, einheitlicher Pfeil*/
  const grp=akCatsV(t).map(([k,l,ids])=>{const cl=zu?!S.gx.has('tog:akzo:'+t.id+':'+k):S.gx.has('tog:akz:'+t.id+':'+k);
    if(zu)return `<div class="akg k-${k}"><button class="akgh" data-act="xtog" data-id="akzo:${t.id}:${k}" aria-expanded="${!cl&&!!ids.length}"${ids.length?'':' disabled'}><b class="grow">${l}</b><span class="akn">${ids.length}</span><span class="car${ids.length?'':' none'}${cl?'':' open'}">${ic('caret',16)}</span></button>${cl||!ids.length?'':`<div class="list">${srt(ids).map(u=>per(u,k)).join('')}</div>`}</div>`;
    return `<div class="akg k-${k}"><button class="akgh" data-act="xtog" data-id="akz:${t.id}:${k}" aria-expanded="${!cl}"><b class="grow">${l}</b><span class="akn">${ids.length}</span><span class="car ${cl?'':'open'}">${ic('caret',14)}</span></button>${ids.length?`<div class="akzl">${esc(akZahl(t.group_id,ids))}</div>`:''}${cl||!ids.length?'':`<div class="list">${srt(ids).map(u=>per(u,k)).join('')}</div>`}</div>`}).join('');
  return `<div class="scrim" data-act="closemodal"><div class="modal akm" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <div class="akhd"><span class="akic ${t.typ}">${akIc(t,26)}</span><div class="grow"><h2 id="mt">${esc(akTit(t))}</h2><p class="hint">${esc([t.titel?AK_TY[t.typ]:'',akWann(t)].filter(Boolean).join(' · '))}</p>${t.ort?`<p class="hint">${ic('pin',14)} ${esc(t.ort)}</p>`:''}<div class="erz"><p class="hint">Für: ${esc(akGn(t))}</p>${typeof erBtn==='function'?erBtn(t):''}</div></div></div>
  ${t.hinweis?`<p class="qnote">${ic('note',16)}<span>${esc(t.hinweis)}</span></p>`:''}${mine}<div class="akgs">${grp}</div>
  ${pl||akEd(t)?`<div class="addrow akfoot">${pl?`<button class="btn sm" data-act="akstat" data-v="${t.group_id}">${ic('stat',16)}Statistik</button>`:''}${akEd(t)?`<button class="btn sm" data-act="akedit" data-id="${t.id}">${ic('pencil',16)}Bearbeiten</button>`:''}</div>`:''}</div></div>`}

/* ----- Anlegen und Bearbeiten ----- */
function akFill(t){Object.keys(S.draft).filter(k=>k.startsWith('ak-')).forEach(k=>delete S.draft[k]);const my=akMyGrps();
  if(t)Object.assign(S.draft,{'ak-ty':t.typ,'ak-g':t.group_id,'ak-ti':t.titel||'','ak-d':t.datum,'ak-z1':hm(t.beginn),'ak-z2':hm(t.ende),'ak-o':t.ort||'','ak-h':t.hinweis||'','ak-fm':akFMin(t)});
  else Object.assign(S.draft,{'ak-ty':'training','ak-g':my.length===1?my[0].id:'','ak-d':TODAY,'ak-fm':akGFMin(my.length===1?my[0].id:''),...(AKF_ON()&&MOD_ON('uhrzeit')&&MOD_ON('uhrzeit_15')?{'ak-z1':'15:00'}:{})});akFrSet()}
// M280 Feld „Antwort bis“: S.draft['ak-fm'] = Minuten vor Beginn, Datum und Uhrzeit daraus berechnet
function akFrSet(){if(!AKF_ON())return;const d=S.draft['ak-d'],z=hm(S.draft['ak-z1']),f=d&&z?akFrAt(d,z,S.draft['ak-fm']??AK_FMIN):['',''];S.draft['ak-fd']=f[0];S.draft['ak-fz']=f[1]}
function akFrHTML(){if(!AKF_ON())return '';const ser=S.draft['ak-rp']&&S.modal.akf==='new'&&(S.draft['ak-ty']||'training')==='training';
  return `<div class="field akfr"><span class="lbl">Antwort bis</span><div class="pkrow">${pkBtn('ak-fd','date',ic('cal',24),'Antwort bis, Datum',S.draft['ak-fd'])}${pkBtn('ak-fz','time',ic('clock',24),'Antwort bis, Uhrzeit',S.draft['ak-fz'])}</div>${ser?'<span class="hint">Bei jedem Training der Serie gleich lange vor Beginn.</span>':''}</div>`}
// Termin geändert: Frist läuft mit. Frist geändert: neuer Abstand zum Beginn. Leer: wieder der Standard der Gruppe (M290)
document.addEventListener('input',e=>{const id=e.target.id;if(!AKF_ON()||!S.modal||!S.modal.akf||!['ak-d','ak-z1','ak-fd','ak-fz'].includes(id))return;
  S.draft[id]=e.target.value;const d=S.draft['ak-d'],z=hm(S.draft['ak-z1']);
  if(id==='ak-fd'||id==='ak-fz'){const fd=S.draft['ak-fd'],fz=S.draft['ak-fz'];if(d&&z&&fd&&fz){S.draft['ak-fm']=akUtc(d,z)-akUtc(fd,fz);S.draft['ak-fmx']=1}else if(!e.target.value){S.draft['ak-fm']=akGFMin(S.draft['ak-g']);delete S.draft['ak-fmx']}else return;if(e.target.value)return}
  akFrSet();['ak-fd','ak-fz'].forEach(k=>{const el=$('#'+k);if(!el)return;const v=S.draft[k]||'';el.value=v;const b=el.closest('.pkb'),s=b.querySelector('.uzsel'),t=pkFmt(el.type,v);
    b.querySelector('.pkv').textContent=t;b.classList.toggle('has',!!v);b.classList.toggle('yr',el.type==='date'&&/\d{4}$/.test(t));
    if(s){if(v&&![...s.options].some(o=>o.value===v))s.add(new Option(v,v));s.value=v}})});
function akForm(){const m=S.modal,t=m.akf==='new'?null:akT(m.akf),v=f=>S.draft['ak-'+f]!==undefined?S.draft['ak-'+f]:'';
  const gs=akGrps().filter(g=>akIn(g.id)||(t&&g.id===t.group_id)),gsel=v('g'),ty=v('ty')||'training';
  const V2=!t&&AK3()&&MOD_ON('termin_schritte_v2');/*M238 gleiches Blatt wie + Termin, kein Flackern*/
  return `<div class="scrim" data-act="closemodal"><div class="modal tmform akform${V2?' tmv2':''}" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">${t?(ty==='auftritt'?'Auftritt bearbeiten':'Training bearbeiten'):AK3()?'Neuer Termin':'Neuer AktivTermin'}</h2>${V2?`${MOD_ON('termintaste')&&typeof tmListOk==='function'&&tmListOk()?`<button class="btn sm ghost tmalle" data-act="tmlist">${ic('list',16)}Alle Termine, Export und Import</button>`:''}<div class="tmv2h"><div class="tmv2p akv2p"><button class="on" tabindex="-1" aria-hidden="true"></button></div><span class="tmv2k">Neuer Termin · ${ty==='auftritt'?'Auftritt':'Training'}</span><h3 class="tmv2q">Was steht an?</h3></div>`:''}
 ${!t&&AK3()?akTyp3(ty):`<div class="field"><span class="lbl">Was?</span><div class="tmbig akty" role="group" aria-label="Art">${Object.entries(AK_TY).map(([k,l])=>`<button class="tmbt${ty===k?' on':''}" data-act="akty" data-v="${k}" aria-pressed="${ty===k}">${ic(k==='auftritt'?'buehne':'drum',26)}<span>${l}</span></button>`).join('')}</div></div>`}
  <div class="field">${MOD_ON('ak_texte_kurz')?'':'<span class="lbl">Für welche Gruppe?</span>'}${gs.length===1?`<div class="akg1">${ic('users',18)}${esc(gs[0].name)}</div>`:`<div class="tmg" role="group" aria-label="Gruppe">${gs.map(g=>`<button class="tmchip${gsel===g.id?' on':''}" data-act="akgrp" data-id="${g.id}" aria-pressed="${gsel===g.id}">${esc(g.name)}</button>`).join('')}</div>`}${MOD_ON('ak_texte_kurz')?'':'<span class="hint">Nur Gruppen mit „AktivTermin“, in denen du Mitglied bist.</span>'}</div>
  <div class="field"><label for="ak-ti">Titel (optional)</label><input type="text" id="ak-ti" data-in="gen" maxlength="120" value="${esc(v('ti'))}" placeholder="${ty==='auftritt'?'z. B. Weihnachtsmarkt':'leer = „Training“'}" autocomplete="off"></div>
  <div class="pkrow">${pkBtn('ak-d','date',ic('cal',24),'Datum',v('d'))}${pkBtn('ak-z1','time',ic('clock',24)+PKARR('r'),'Beginn',v('z1'))}${pkBtn('ak-z2','time',PKARR('l')+ic('clock',24),'Ende',v('z2'))}</div>
  ${akFrHTML()}
  ${!t&&ty==='training'?akRepHTML():''}${t&&t.serie_id?`<p class="hint akser">${ic('repeat',14)} Teil einer Serie (${akSer(t).length} Termine). Änderungen gelten nur für diesen Termin.</p>`:''}
  <div class="field"><label for="ak-o">Ort${MOD_ON('ak_texte_kurz')?'':' (optional)'}</label><input type="text" id="ak-o" data-in="gen" maxlength="120" value="${esc(v('o'))}" autocomplete="off"></div>
  <div class="field"><label for="ak-h">Hinweis${MOD_ON('ak_texte_kurz')?'':' (optional)'}</label><textarea id="ak-h" data-in="gen" rows="2" maxlength="500">${esc(v('h'))}</textarea></div>
  ${MOD_ON('ak_texte_kurz')?'':'<p class="hint">Abstimmen geht bis 2 Stunden vor Beginn. 4 Stunden vorher bekommt jeder, der noch nicht geantwortet hat, eine Erinnerung.</p>'}
  <div class="addrow akfoot${V2?' tmstf tmv2f':''}">${t?(t.serie_id&&akSer(t).length>1?`<span class="akdelw"><button class="btn sm ghost edel" data-act="akdel" data-id="${t.id}">${ic('trash',16)}Nur diesen löschen</button><button class="btn sm ghost edel" data-act="akdelser" data-id="${t.id}">${ic('trash',16)}Serie ab hier löschen</button></span>`:`<button class="btn sm ghost edel" data-act="akdel" data-id="${t.id}">${ic('trash',16)}Löschen</button>`):''}<button class="btn pri${V2?' tmv2go':''}" data-act="aksave">${V2?ic('check',18):''}${t?'Speichern':V2?(ty==='auftritt'?'Auftritt anlegen':'Training anlegen'):'Anlegen'}</button></div></div></div>`}
// M236b Serie (nur Training): Wochentage + Bis, höchstens 60 Termine
const akSer=t=>t&&t.serie_id?AKT.filter(x=>x.serie_id===t.serie_id).sort(akSrt):[];
function akRepHTML(){const on=!!S.draft['ak-rp'],wd=new Set(S.draft['ak-wd']||[]),d=S.draft['ak-d'];
  if(on&&!wd.size&&d){wd.add(new Date(d+'T12:00').getDay());S.draft['ak-wd']=[...wd]}
  const cnt=on?tmRepDates(d,S.draft['ak-bis']||'',[...wd]):null;
  return `<div class="field tmrp"><label class="chk"><input type="checkbox" data-act="akrp" ${on?'checked':''}> Wiederholen (Serie)</label>
  ${on?`<div class="tmg" role="group" aria-label="Wochentage">${TM_WD.map(([n,l])=>`<button class="tmchip${wd.has(n)?' on':''}" data-act="akwd" data-id="${n}" aria-pressed="${wd.has(n)}">${l}</button>`).join('')}</div>
  <div class="field" style="margin-top:8px"><label for="ak-bis">Bis</label><input type="date" id="ak-bis" data-in="gen" data-akc="bisrp" value="${esc(S.draft['ak-bis']||'')}" min="${esc(d||TODAY)}"></div>
  <span class="hint">${typeof cnt==='string'?esc(cnt):cnt.length+' Trainings mit gleicher Uhrzeit und gleichem Ort. Einzelne kannst du später löschen.'}</span>`:''}</div>`}

/* ----- Statistik ----- */
ICON.dlx='<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/>';/*M266 Download-Symbol*/
ICON.ulx='<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 20h16"/>';/*M285 Hochladen*/
const AKS=()=>S.aks||(S.aks={von:addDays(TODAY,-56),bis:TODAY,ty:{training:1,auftritt:1},g:'',so:'p-',grp:false});
const akStatGrps=()=>akGrps().filter(g=>akPL(g.id)||akIn(g.id));
const akStatOk=()=>AK_ON()&&akGrps().some(g=>akPL(g.id));
function akStatBody(){const f=AKS(),gs=akStatGrps();if(!gs.length)return '<p class="empty">Du bist in keiner Gruppe mit AktivTermin.</p>';
  if(!gs.some(g=>g.id===f.g))f.g=(gs.find(g=>akPL(g.id))||gs[0]).id;const g=f.g,pl=akPL(g);
  const T=AKT.filter(t=>t.group_id===g&&f.ty[t.typ]&&t.datum>=f.von&&t.datum<=f.bis).sort((a,b)=>akSrt(b,a)),nT=T.filter(t=>t.typ==='training').length,nA=T.length-nT;
  const rows=(pl?akMem(g):[S.user]).filter(uid).map(u=>{const c=T.map(t=>{const a=akAns(t,u);return a?a.status:''}),j=c.filter(x=>x==='ja').length;return {u,c,j,p:T.length?Math.round(j/T.length*100):0}})
    .sort((a,b)=>{const nm=uid(a.u).name.localeCompare(uid(b.u).name,'de'),so=f.so||'p-';return so==='n+'?nm:so==='n-'?-nm:so==='p+'?(a.p-b.p||nm):(b.p-a.p||nm)});
  const sym=s=>s==='ja'?ic('tup',18):s==='nein'?ic('tdn',18):s==='unent'?ic('x',18):'–';
  const filt=`<div class="akflt"><label class="akdt">Von<input type="date" data-akc="von" value="${f.von}"></label><label class="akdt">bis<input type="date" data-akc="bis" value="${f.bis}"></label>
    <div class="tmg" role="group" aria-label="Art">${Object.entries(AK_TY).map(([k,l])=>`<button class="tmchip${f.ty[k]?' on':''}" data-act="akfty" data-v="${k}" aria-pressed="${!!f.ty[k]}">${l}</button>`).join('')}</div>
    ${pl?`<button class="tmchip${f.grp?' on':''}" data-act="akfgrp" aria-pressed="${!!f.grp}">${ic('list',16)} Nach Rolle</button>`:''}
    ${pl&&MOD_ON('ak_export_symbol')?`<button class="rbtn akxls" data-act="akexp" title="Excel-Export" aria-label="Excel-Export">${ic('dlx',20)}</button>`:''}
    ${gs.length>1?`<div class="tmg" role="group" aria-label="Gruppe">${gs.map(x=>`<button class="tmchip${x.id===g?' on':''}" data-act="akfg" data-id="${x.id}" aria-pressed="${x.id===g}">${esc(x.name)}</button>`).join('')}</div>`:''}</div>`;
  const sum='';/*M236e Zusammenfassung weg*/
  if(!T.length)return filt+sum+'<p class="empty">Keine Termine in diesem Zeitraum.</p>';
  const tab=`<div class="akscroll"><table class="akst"><thead><tr><th class="akp">${akSoB('n','Person')}</th><th class="akq">${akSoB('p','Teilnahme')}</th>${T.map(t=>`<th><button class="akth" data-act="akopen" data-id="${t.id}" title="${esc(akTit(t)+' · '+akWann(t))}">${akIc(t,16)}<span>${t.datum.slice(8,10)}.${t.datum.slice(5,7)}</span><span class="akpz">${akQuote(t)} %</span></button></th>`).join('')}</tr></thead>
    <tbody>${akRowsG(g,rows,f.grp&&pl,T.length).map(r=>{if(r.hd)return r.hd;const ro=akRolle(g,r.u);return `<tr><td class="akp"><span class="akpn">${av(r.u)}<span><span class="t">${r.u===S.user?'Du':esc(uid(r.u).name)}</span>${ro?`<span class="hint">${esc(ro.name)}</span>`:''}</span></span></td><td class="akq"><b>${r.j}</b> <span class="hint">(${r.p} %)</span></td>${T.map((t,i)=>`<td><button class="akc s-${r.c[i]||'o'}" data-act="akcell" data-id="${t.id}" data-u="${r.u}" title="${esc(akTit(t)+': '+(AK_ST[r.c[i]]||'keine Antwort'))}" aria-label="${esc((r.u===S.user?'Du':uid(r.u).name)+', '+akTit(t)+' '+fmt(t.datum)+': '+(AK_ST[r.c[i]]||'keine Antwort'))}">${sym(r.c[i])}</button></td>`).join('')}</tr>`}).join('')}</tbody></table></div>`;
  S.akx={g,T,rows:akRowsG(g,rows,false,T.length)};
  return filt+sum+(pl&&!MOD_ON('ak_export_symbol')?`<div class="addrow akexp"><button class="btn sm" data-act="akexp">${ic('down',16)}Excel-Export</button></div>`:'')+tab+`<p class="hint akleg"><span class="akc s-ja">${ic('tup',14)}</span> zugesagt <span class="akc s-nein">${ic('tdn',14)}</span> entschuldigt <span class="akc s-unent">${ic('x',14)}</span> unentschuldigt <span class="akc s-o">–</span> keine Antwort · Eintrag antippen zeigt die Abstimmung${pl?' mit Grund':''}.</p>`}
// M236c Anteil Zusagen je Termin (Zusagen ÷ Gruppenmitglieder)
function akQuote(t){const n=akMem(t.group_id).length;return n?Math.round(AKA.filter(a=>a.termin_id===t.id&&a.status==='ja').length/n*100):0}
// M236c CSV für Excel (Semikolon, UTF-8 mit BOM), nur Projektleitung
function akCsv(g,T,rows){const st=(t,u)=>{const a=akAns(t,u);if(!a)return 'keine Antwort';if(a.status==='ja')return 'zugesagt';if(a.status==='unent')return 'unentschuldigt';const gr=akGr(t,u);return 'entschuldigt'+(gr?': '+gr:'')};
  const H=['Person','Rolle','Zusagen','Teilnahme %'].concat(T.map(t=>`${fmt(t.datum)} ${akTit(t)}`));
  const L=rows.map(r=>[uid(r.u).name,(akRolle(g,r.u)||{}).name||'',r.j,r.p].concat(T.map(t=>st(t,r.u))));
  const Q=['Quote je Termin','','',''].concat(T.map(t=>akQuote(t)+' %'));
  return '\ufeff'+[H].concat(L,[Q]).map(x=>x.map(csvQ).join(';')).join('\r\n')+'\r\n'}
// Sortier-Tasten im Tabellenkopf: Person A–Z/Z–A, Teilnahme meiste/wenigste zuerst
function akSoB(k,l){const so=AKS().so||'p-',on=so[0]===k,dir=on?so[1]:'',ar=!on?'':k==='n'?(dir==='+'?'A–Z':'Z–A'):(dir==='-'?'▼':'▲');
  return `<button class="aksob${on?' on':''}" data-act="akso" data-v="${k}" title="Sortieren nach ${l}" aria-label="Sortieren nach ${l}${on?', '+(k==='n'?ar:dir==='-'?'meiste zuerst':'wenigste zuerst'):''}">${l}${on?`<span class="akar">${ar}</span>`:''}</button>`}
// Gruppierung nach Instrument: Zwischenzeile je Instrument, Reihenfolge wie in der Gruppe angelegt
function akRowsG(g,rows,on,nT){if(!on)return rows;const out=[],R=[...akRollen(g),{id:'',name:'ohne Angabe'}];
  R.forEach(r=>{const L=rows.filter(x=>((akRolle(g,x.u)||{}).id||'')===r.id);if(!L.length)return;const j=L.reduce((a,x)=>a+x.j,0),p=nT?Math.round(j/(nT*L.length)*100):0;
    out.push({hd:`<tr class="akgr"><td class="akp"><b>${esc(r.name)}</b> <span class="hint">${L.length}</span></td><td class="akq"><span class="hint">Ø ${p} %</span></td><td colspan="${nT}"></td></tr>`},...L)});return out}
VIEWS.akstat=function(){return `<div class="page akpage"><div class="page-head"><div><h1>Statistik</h1><p class="sub">Training und Auftritte</p></div><button class="btn sm" data-act="nav" data-id="${S.akback||'today'}">${ic('back',16)}Zurück</button></div><section class="card">${akStatBody()}</section></div>`};

// Fenster zu einem Eintrag der Statistik
function akCellModal(){const t=akT(S.modal.akc),u=S.modal.u,p=uid(u);if(!t||!p)return '';const pl=akPL(t.group_id),a=akAns(t,u),gr=(pl||u===S.user)?akGr(t,u):'',by=a&&a.set_by?uid(a.set_by):null;
  return `<div class="scrim" data-act="closemodal"><div class="modal akm" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <div class="akhd"><span class="akic ${t.typ}">${akIc(t,26)}</span><div class="grow"><h2 id="mt">${esc(akTit(t))}</h2><p class="hint">${esc(akWann(t))}</p></div></div>
  <div class="trow2 akrow">${av(u)}<div class="grow"><div class="t">${u===S.user?'Du':esc(p.name)}</div><div class="p">${esc((akRolle(t.group_id,u)||{}).name||'')}</div></div><span class="akst1 s-${a?a.status:'o'}">${a?AK_ST[a.status]:'Keine Antwort'}</span></div>
  ${gr?`<p class="qnote">${ic('note',16)}<span><b>Grund:</b> ${esc(gr)}</span></p>`:''}${a?`<p class="hint">${by&&by.id!==u?'Eingetragen von '+esc(by.name):'Selbst geantwortet'} · ${esc(fmtTs(new Date(a.updated_at)))}</p>`:''}
  ${pl&&!NOEXT?`<div class="field"><span class="lbl">Antwort ändern</span>${akOvHTML(t,u)}</div>`:''}
  <div class="addrow akfoot"><button class="btn sm" data-act="akopen" data-id="${t.id}">Ganze Abstimmung</button></div></div></div>`}

/* M236d: AktivTermin unter „+ Termin“ – erster Schritt Termin / Training / Auftritt (nur wer Training anlegen darf) */
const AK3=()=>AK_ON()&&akNewOk();
function akTyp3(cur){return `<div class="tmbig ak3" role="group" aria-label="Art des Termins">${[['termin','Termin','tm'],['training','Training','drum'],['auftritt','Auftritt','buehne']].map(([k,l,i])=>`<button class="tmbt${cur===k?' on':''}" data-act="akty3" data-v="${k}" aria-pressed="${cur===k}">${ic(i,26)}<span>${l}</span></button>`).join('')}</div>`}
if(typeof tmForm==='function'){const F0=tmForm;tmForm=function(){let h=F0();const m=S.modal;if(!AK3()||m.tm!=='new'||(S.draft['tm-st']||1)!==1)return h;
  const i=h.indexOf('</h3></div>');return i<0?h.replace('</h2>','</h2>'+akTyp3('termin')):h.slice(0,i+11)+akTyp3('termin')+h.slice(i+11)}}

/* ----- Einhängen: Neues, Meins, Konto, Gruppen, Dashboard, Reiter-Zähler ----- */
// M236e: Training/Auftritt als Einträge in „Offen für dich“, Antippen öffnet das Abstimm-Fenster; Serie nur 2 Wochen, Rest als (+N weitere)
if(typeof tmAktItems==='function'){const TA0=tmAktItems;tmAktItems=function(){const L=TA0();if(!AK_ON()||NOEXT)return L;
  const A=akNeuList(),N=A.filter(akBald),W={};A.filter(t=>!akBald(t)).forEach(t=>{W[t.serie_id]=(W[t.serie_id]||0)+1});
  const OP=sid=>S.gx.has('tog:akser:'+sid),L2=A.filter(t=>akBald(t)||OP(t.serie_id)),last={};L2.forEach(t=>{if(t.serie_id)last[t.serie_id]=t.id});
  L2.forEach(t=>{const a=akAns(t),op=t.serie_id&&OP(t.serie_id),more=t.serie_id&&last[t.serie_id]===t.id&&W[t.serie_id]?`<button class="btn sm ghost akmorew" data-act="xtog" data-id="akser:${t.serie_id}" aria-expanded="${!!op}">${ic(op?'minus':'plus',14)}${op?'weniger':W[t.serie_id]+' weitere'}</button>`:'';
    L.push({d:t.datum,h:`<div class="trow2 akrw2${a?' akdone':''}"><span class="tpill akic ${t.typ}" title="${esc(AK_TY[t.typ]||'Training')}">${akIc(t,18)}</span><button class="grow" data-act="akopen" data-id="${t.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(akTit(t))}${t.beginn?' · '+esc(hm(t.beginn)):''}</div><div class="p">${esc(akGn(t))}${a?' · '+(a.status==='ja'?'Zugesagt':'Abgesagt'):''}</div></button>${more}</div>`})});
  return L}}

function akHeadBtn(){return ''}/*M236d: Einstieg jetzt über „+ Termin“*/
const akBald=t=>!t.serie_id||t.datum<=addDays(TODAY,14);/*M236b Serie: nur die nächsten 2 Wochen*/
function akAkt(){if(!AK_ON()||(MOD_ON('eine_liste')&&typeof tmAktItems==='function'))return '';/*M236e: jetzt in „Offen für dich“*/const A=akNeuList(),more=S.gx.has('tog:akmore'),N=A.filter(akBald),W=A.length-N.length,L=more?A:N,Z=N.filter(t=>!akAns(t)).length;if(!A.length)return '';
  return `<section class="card akakt"><h2>Training und Auftritte${Z?` <span class="hint">${Z}</span>`:''}</h2><div class="list">${L.map(t=>`<div class="trow2 akrw${akAns(t)?' akdone':''}"><button class="grow akopenb" data-act="akopen" data-id="${t.id}"><span class="akic ${t.typ}">${akIc(t,20)}</span><span class="grow"><span class="t">${esc(akTit(t))}</span><span class="p">${esc(akWann(t))} · ${esc(akGn(t))}</span></span></button>${akBtns(t,1)}</div>`).join('')}</div>${W?`<button class="btn sm ghost akmore" data-act="xtog" data-id="akmore" aria-expanded="${more}">${ic(more?'minus':'plus',16)}${more?'Weniger zeigen':W+' weitere später'}</button>`:''}</section>`}
function akInline(t){const C=akCatsV(t),op=akOffen(t);
  return `<div class="akin">${akBtns(t,1)}<button class="lnk akinl" data-act="akopen" data-id="${t.id}">${C[0][2].length} zugesagt · ${C[1][2].length} abgesagt · ${C[C.length-1][2].length} offen ›</button>${op?'':'<span class="hint">Abstimmung geschlossen</span>'}</div>`}
function akKonto(){if(!AK_ON()||NOEXT)return '';const gs=akMyGrps();if(!gs.length)return '';
  return `<section class="card akk"><h2>Training und Auftritte</h2>${gs.map(g=>{const R=akRollen(g.id),r=akRolle(g.id,S.user);return `<div class="field"><label for="akr-${g.id}">Rolle im ${esc(g.name)}</label>${R.length?`<select id="akr-${g.id}" data-akc="mrolle" data-id="${g.id}"><option value="">Bitte wählen …</option>${R.map(x=>`<option value="${x.id}" ${r&&r.id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:'<span class="hint">Die Projektleitung hat noch keine Rollen angelegt.</span>'}</div>`}).join('')}
  <button class="btn sm" data-act="akstat">${ic('stat',16)}${gs.some(g=>akPL(g.id))?'Statistik':'Meine Teilnahme'}</button></section>`}
function akGrpTag(g){return AK_ON()&&g.aktiv&&!g.is_all?`<span class="akpill">${ic('drum',14)}AktivTermin</span>`:''}
function akGrpEd(g){if(!AK_ON()||g.is_all)return '';const R=akRollen(g.id);
  return `<div class="akge"><label class="hint" style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-akc="gakt" data-id="${g.id}" ${g.aktiv?'checked':''}> AktivTermin (Training und Auftritt)</label>${g.aktiv?`<div class="akrl"><span class="lbl">Rollen</span><div class="chips">${R.map(r=>`<span class="chip">${esc(r.name)}<button data-act="akrdel" data-id="${r.id}" aria-label="${esc(r.name)} löschen">${ic('x',14)}</button></span>`).join('')||'<span class="hint">noch keine</span>'}</div><div class="addrow"><input type="text" id="akr-n-${g.id}" data-in="gen" value="${dv('akr-n-'+g.id)}" maxlength="40" placeholder="z. B. Trompete" autocomplete="off" aria-label="Neue Rolle"><button class="btn sm" data-act="akradd" data-id="${g.id}">${ic('plus',16)}Hinzufügen</button></div><span class="hint">Die Mitglieder wählen ihre Rolle selbst im Konto.</span></div>${akGrpFrist(g)}`:''}</div>`}
function akGrpFrist(g){if(!AKGF_ON())return '';const c=akGFMin(g.id),O=[...new Set([...AK_FOPT,c])].sort((a,b)=>a-b);
  return `<div class="akgf"><label class="lbl" for="akgf-${g.id}">Antwort bis (Vorgabe für neue Termine)</label><select id="akgf-${g.id}" data-akc="gfrist" data-id="${g.id}">${O.map(m=>`<option value="${m}" ${m===c?'selected':''}>${akDauer(m)} vor Beginn</option>`).join('')}</select></div>`}

if(typeof ML_TY==='object'){ML_TY.Training='Training';ML_TY.Auftritt='Auftritt'}
if(typeof mlItems==='function'){const M0=mlItems;mlItems=function(){const L=M0();if(!AK_ON()||NOEXT)return L;
  akMine().forEach(t=>{const a=akAns(t);L.push({k:'ak'+t.id,d:t.datum,tm:t.beginn?hm(t.beginn)+(t.ende?'–'+hm(t.ende):''):'',ty:AK_TY[t.typ]||'Training',t:akTit(t),p:t.ort||'',tmid:'ak:'+t.id,akid:t.id,an:a?(a.status==='ja'?'Zugesagt':'Abgesagt'):'',st:a&&a.status!=='ja'?'nein':''})});
  return L.sort((a,b)=>(a.d+(a.tm||'99')).localeCompare(b.d+(b.tm||'99')))}}
function akMlRow(i){const t=akT(i.akid);if(!t)return '';const C=akCats(t),my=akAns(t),op=akOffen(t)&&!NOEXT,nj=C[0][2].length,nn=C[1][2].length+C[2][2].length,no=C[3][2].length,sub=[i.tm].filter(Boolean).join(' · ');
  const bd=n=>`<span class="akbd">${n}</span>`;
  return `<div class="mlrow akml"><div class="mlr"><div class="mkit mlit akmli${my&&my.status!=='ja'?' mlnein':''}"><span class="mkic">${akIc(t,20)}</span><span class="grow"><span class="mkt">${esc(i.t)}</span>${sub?`<span class="mkd">${esc(sub)}</span>`:''}<span class="mkp">${esc(AK_TY[t.typ]||'Training')}${i.p?' · '+esc(i.p):''}</span></span></div>
  <div class="akmz" role="group" aria-label="Abstimmung ${esc(akTit(t))}"><span class="akmb ja${my&&my.status==='ja'?' on':''}${op?'':' zu'}" title="Zugesagt" aria-label="${nj} zugesagt${my&&my.status==='ja'?', du auch':''}">${ic('tup',20)}${bd(nj)}</span><span class="akmb nein${my&&my.status!=='ja'?' on':''}${op?'':' zu'}" title="Abgesagt" aria-label="${nn} abgesagt${my&&my.status!=='ja'?', du auch':''}">${ic('tdn',20)}${bd(nn)}</span><span class="akmb fr" title="Ohne Antwort" aria-label="${no} ohne Antwort"><b>?</b>${bd(no)}</span><button class="akmb inf" data-act="akopen" data-id="${t.id}" title="Abstimmung ansehen" aria-label="Abstimmung ansehen"><b>i</b></button></div></div></div>`}
if(typeof mlRow==='function'){const W0=mlRow;mlRow=function(i){return i.akid&&!MOD_ON('ak_meins_auf')?akMlRow(i):W0(i)}}
if(typeof mlBody==='function'){const B0=mlBody;mlBody=function(i){if(i.akid){const t=akT(i.akid);return t?(MOD_ON('ak_meins_auf')?akMlBody(t):akInline(t)):''}return B0(i)}}
/* M239: Meins-Zeile wie andere Termine aufklappbar, ohne Daumen-Zähler und i-Taste; aufgeklappt Details + Taste zur Abstimmung */
function akMlBody(t){const op=akOffen(t)&&!NOEXT,f=akFrist(t),fs=f.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'})+', '+f.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr';
  return `<div class="mltask akmlb"><div class="erz"><p class="hint">Für: ${esc(akGn(t))}</p>${typeof erBtn==='function'?erBtn(t):''}</div>${t.hinweis?`<p class="mldesc">${esc(t.hinweis)}</p>`:''}<p class="hint" style="margin:6px 0">${op?'Antworten bis '+esc(fs):'Abstimmung geschlossen'}</p><button class="btn sm" data-act="akopen" data-id="${t.id}">${op&&!akAns(t)?'Jetzt abstimmen':'Abstimmung ansehen'}</button></div>`}
{const N0=navItems;navItems=function(){const a=N0();const t=a.find(i=>i.id==='today');if(t&&AK_ON()&&!NOEXT)t.b=(t.b||0)+akOpenList().filter(akBald).length;return a}}

/* ----- Aktionen ----- */
async function akAct(a,e,id,v){const act=a.dataset.act;if(!act||!act.startsWith('ak'))return false;const u=a.dataset.u;
  const gv=k=>{const el=$('#ak-'+k);return (el?el.value:String(S.draft['ak-'+k]||'')).trim()};
  switch(act){
    case 'aknew':akFill(null);S.modal={akf:'new'};return true;
    case 'akedit':akFill(akT(id));S.modal={akf:id};return true;
    case 'akty3':{if(v==='termin'){if(S.modal&&S.modal.akf){tmFill(null,'');S.modal={tm:'new'}}return true}
      if(S.modal&&S.modal.tm){const ti=$('#tm-t');akFill(null);if(ti&&ti.value)S.draft['ak-ti']=ti.value;S.draft['ak-ty']=v;S.modal={akf:'new'};return true}
      ['ti','o','h'].forEach(k=>{const el=$('#ak-'+k);if(el)S.draft['ak-'+k]=el.value});S.draft['ak-ty']=v;return true}
    case 'akty':['ti','o','h'].forEach(k=>{const el=$('#ak-'+k);if(el)S.draft['ak-'+k]=el.value});S.draft['ak-ty']=v;return true;
    case 'akgrp':S.draft['ak-g']=id;if(AKGF_ON()&&S.modal&&S.modal.akf==='new'&&!S.draft['ak-fmx']){S.draft['ak-fm']=akGFMin(id);akFrSet()}return true;/*M290*/
    case 'aksave':{const m=S.modal,t=m.akf==='new'?null:akT(m.akf);
      const row={typ:S.draft['ak-ty']||'training',group_id:S.draft['ak-g']||(akMyGrps().length===1?akMyGrps()[0].id:''),titel:gv('ti')||null,datum:gv('d'),beginn:gv('z1')||null,ende:gv('z2')||null,ort:gv('o')||null,hinweis:gv('h')||null};
      if(!row.group_id){toast('Bitte eine Gruppe wählen.');return true}
      if(!row.datum||!row.beginn){toast('Bitte Datum und Beginn angeben.');return true}
      if(AKF_ON()){row.frist_min=+(S.draft['ak-fm']??AK_FMIN);const st=akStart(row).getTime(),fr=akFrist(row).getTime();
        if(row.frist_min<0){toast('„Antwort bis“ liegt nach dem Beginn. Bitte früher wählen.');return true}
        if(row.frist_min>86400){toast('„Antwort bis“ darf höchstens 60 Tage vor dem Beginn liegen.');return true}
        if(!t&&fr<=Date.now()&&st>Date.now()){toast('„Antwort bis“ ist schon vorbei. Bitte später wählen.');return true}}
      if(!t&&row.typ==='training'&&S.draft['ak-rp']){const L=tmRepDates(row.datum,S.draft['ak-bis']||'',S.draft['ak-wd']||[]);if(typeof L==='string'){toast(L);return true}
        const sid=(crypto.randomUUID?crypto.randomUUID():'s'+Date.now());await DB.run(sb.from('aktiv_termine').insert(L.map(d=>({...row,datum:d,serie_id:sid,created_by:S.user}))));
        S.modal=null;await sync();toast(L.length+' Trainings angelegt. Helau!');return true}
      if(t)await DB.run(sb.from('aktiv_termine').update(row).eq('id',t.id));else await DB.run(sb.from('aktiv_termine').insert({...row,created_by:S.user}));
      S.modal=null;await sync();toast(t?'Gespeichert':(AK_TY[row.typ]||'Termin')+' angelegt. Helau!');return true}
    case 'akrp':S.draft['ak-rp']=!S.draft['ak-rp'];return true;
    case 'akwd':{const w=new Set(S.draft['ak-wd']||[]),n=+id;w.has(n)?w.delete(n):w.add(n);S.draft['ak-wd']=[...w];return true}
    case 'akdelser':{const t=akT(id);if(!t)return true;const L=akSer(t).filter(x=>x.datum>=t.datum);
      if(!confirm(`${L.length} ${L.length===1?'Training':'Trainings'} der Serie ab ${fmt(t.datum)} löschen? Frühere bleiben für die Statistik erhalten.`))return true;
      await DB.run(sb.from('aktiv_termine').delete().in('id',L.map(x=>x.id)));S.modal=null;await sync();toast('Serie gelöscht');return true}
    case 'akdel':{const t=akT(id);if(!t||!confirm(`„${akTit(t)}“ am ${fmt(t.datum)} löschen? Alle Antworten gehen verloren.`))return true;
      await DB.run(sb.from('aktiv_termine').delete().eq('id',id));S.modal=null;await sync();toast('Gelöscht');return true}
    case 'akopen':S.modal={ak:id};return true;
    case 'akcell':S.modal={akc:id,u};delete S.draft['ak-ovn'];return true;
    case 'akans':{const t=akT(id);if(!t)return true;if(!akOffen(t)){toast(akZu(t));return true}
      if(v==='ja'){await DB.run(sb.from('aktiv_antworten').upsert({termin_id:id,user_id:S.user,status:'ja',set_by:S.user,updated_at:akNow()}));await DB.run(sb.from('aktiv_gruende').delete().eq('termin_id',id).eq('user_id',S.user));
        if(S.modal&&S.modal.ak===id)S.modal.abs=0;await sync();toast('Zugesagt. Helau!');return true}
      S.draft['ak-gr']=akGr(t,S.user);if(!S.modal||S.modal.ak!==id)S.modal={ak:id};S.modal.abs=1;setTimeout(()=>{const el=$('#ak-gr');if(el)el.focus()},60);return true}
    case 'akabsx':if(S.modal)S.modal.abs=0;return true;
    case 'akabs':{const t=akT(id),el=$('#ak-gr'),gr=(el?el.value:String(S.draft['ak-gr']||'')).trim().slice(0,200);if(!t)return true;
      if(!gr){toast('Bitte einen Grund angeben.');if(el)el.focus();return false}
      if(!akOffen(t)){toast(akZu(t));return true}
      await DB.run(sb.from('aktiv_antworten').upsert({termin_id:id,user_id:S.user,status:'nein',set_by:S.user,updated_at:akNow()}));await DB.run(sb.from('aktiv_gruende').upsert({termin_id:id,user_id:S.user,grund:gr}));
      S.modal.abs=0;await sync();toast('Abgesagt. Danke für die Rückmeldung.');return true}
    case 'akov':S.modal.ov=S.modal.ov===u?null:u;delete S.draft['ak-ovn'];return true;
    case 'akset':{const t=akT(id);if(!t||!akPL(t.group_id))return true;
      if(v==='nein'){S.draft['ak-ovn']=u;S.draft['ak-ovg']=akGr(t,u);setTimeout(()=>{const el=$('#ak-ovg');if(el)el.focus()},60);return true}
      delete S.draft['ak-ovn'];
      if(!v)await DB.run(sb.from('aktiv_antworten').delete().eq('termin_id',id).eq('user_id',u));
      else await DB.run(sb.from('aktiv_antworten').upsert({termin_id:id,user_id:u,status:v,set_by:S.user,updated_at:akNow()}));
      await DB.run(sb.from('aktiv_gruende').delete().eq('termin_id',id).eq('user_id',u));if(S.modal.ak)S.modal.ov=null;await sync();toast('Geändert');return true}
    case 'aksetn':{const t=akT(id),el=$('#ak-ovg'),gr=(el?el.value:String(S.draft['ak-ovg']||'')).trim().slice(0,200);if(!t||!akPL(t.group_id))return true;
      if(!gr){toast('Bitte einen Grund angeben.');if(el)el.focus();return false}
      await DB.run(sb.from('aktiv_antworten').upsert({termin_id:id,user_id:u,status:'nein',set_by:S.user,updated_at:akNow()}));await DB.run(sb.from('aktiv_gruende').upsert({termin_id:id,user_id:u,grund:gr}));
      delete S.draft['ak-ovn'];if(S.modal.ak)S.modal.ov=null;await sync();toast('Entschuldigt eingetragen');return true}
    case 'akexp':{const x=S.akx;if(!x||!akPL(x.g))return true;const gn=(GROUPS.find(q=>q.id===x.g)||{}).name||'Gruppe',f=AKS(),a2=document.createElement('a');a2.href=URL.createObjectURL(new Blob([akCsv(x.g,x.T,x.rows)],{type:'text/csv;charset=utf-8'}));a2.download=`Statistik_${gn.replace(/[^\wÄÖÜäöüß-]+/g,'_')}_${f.von}_bis_${f.bis}.csv`;document.body.appendChild(a2);a2.click();setTimeout(()=>{URL.revokeObjectURL(a2.href);a2.remove()},1000);toast(`${x.rows.length} Personen exportiert`);return true}
    case 'akstat':{if(S.view!=='akstat')S.akback=S.view;if(v)AKS().g=v;S.modal=null;S.view='akstat';setTimeout(()=>window.scrollTo(0,0),0);return true}
    case 'akfty':{const f=AKS();f.ty[v]=f.ty[v]?0:1;if(!f.ty.training&&!f.ty.auftritt)f.ty[v]=1;return true}
    case 'akfg':AKS().g=id;return true;
    case 'akso':{const f=AKS(),so=f.so||'p-';f.so=so[0]===v?v+(so[1]==='+'?'-':'+'):(v==='n'?'n+':'p-');return true}
    case 'akfgrp':AKS().grp=!AKS().grp;return true;
    case 'akradd':{const el=$('#akr-n-'+id),n=(el?el.value:'').trim().slice(0,40);if(!n){toast('Bitte einen Namen eingeben.');return false}
      if(akRollen(id).some(r=>r.name.toLowerCase()===n.toLowerCase())){toast('Gibt es schon.');return false}
      await DB.run(sb.from('aktiv_rollen').insert({group_id:id,name:n,sort:akRollen(id).length}));delete S.draft['akr-n-'+id];await sync();return true}
    case 'akrdel':{const r=AKR.find(x=>x.id===id);if(!r)return true;const n=AKM.filter(m=>m.rolle_id===id).length;
      if(n&&!confirm(`„${r.name}“ löschen? ${n} ${n===1?'Mitglied hat':'Mitglieder haben'} es gewählt.`))return true;
      await DB.run(sb.from('aktiv_rollen').delete().eq('id',id));await sync();return true}
  }
  return false}

document.addEventListener('change',async e=>{const t=e.target,k=t.dataset&&t.dataset.akc;if(!k)return;
  try{
    if(k==='bisrp'){S.draft['ak-bis']=t.value;render();return}
    if(k==='von'||k==='bis'){if(t.value){AKS()[k]=t.value;render()}return}
    if(k==='gakt'){await DB.run(sb.from('groups').update({aktiv:t.checked}).eq('id',t.dataset.id));await sync();render();toast(t.checked?'AktivTermin für diese Gruppe an':'AktivTermin aus');return}
    if(k==='gfrist'){const n=(GROUPS.find(q=>q.id===t.dataset.id)||{}).name||'';await DB.run(sb.from('groups').update({aktiv_frist_min:+t.value}).eq('id',t.dataset.id));await sync();render();toast(`${n}: Antwort bis ${akDauer(+t.value)} vor Beginn`);return}/*M290*/
    if(k==='mrolle'){const g=t.dataset.id;if(t.value)await DB.run(sb.from('aktiv_mitrolle').upsert({group_id:g,user_id:S.user,rolle_id:t.value}));else await DB.run(sb.from('aktiv_mitrolle').delete().eq('group_id',g).eq('user_id',S.user));await sync();render();toast('Gespeichert');return}
  }catch(err){fail(err);render()}});
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const id=e.target.id||'';const b=id==='ak-gr'?document.querySelector('[data-act="akabs"]'):id==='ak-ovg'?document.querySelector('[data-act="aksetn"]'):id.startsWith('akr-n-')?document.querySelector(`[data-act="akradd"][data-id="${id.slice(6)}"]`):null;if(b){e.preventDefault();b.click()}});

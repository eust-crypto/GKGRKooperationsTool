/*M128 Meins: Liste/Kalender*/
// Alle meine Einträge mit Datum: Aufgaben, Dienste, Zusagen, Umfragen, Checklisten, Vereinstermine (M126)
function mlItems(){
  const L=[],u=S.user,ok=id=>{const x=node(id),r=x&&rootOf(id);return x&&r&&!r.arch&&!x.arch};
  const pD=id=>{const x=node(id),r=rootOf(id);return (x&&(x.due||x.start))||(r&&(r.due||r.start))||''};
  const pth=(id,self)=>{const a=anc(id).map(z=>z.title);return (self?a:a.slice(0,-1)).join(' › ')};
  NODES.filter(x=>(x.owners.includes(u)||(MOD_ON('meinsleitung')&&!x.parent&&(x.leads||[]).includes(u)))&&ok(x.id)).forEach(x=>{const pl=!x.owners.includes(u);const done=x.status==='erledigt',d=x.due||x.start||'';
    const sp=MOD_ON('spanne')&&x.start&&x.due&&x.due>x.start;L.push({k:'a'+x.id,d:sp?x.start:d,e:sp?x.due:'',tm:'',ty:pl?'Projekt':'Aufgabe',t:x.title,p:pth(x.id),id:x.id,done,over:!done&&!!x.due&&x.due<TODAY})});
  if(!NOEXT){
    SIGNUPS.filter(z=>z.user_id===u).forEach(z=>{const s=SHIFTS.find(q=>q.id===z.shift_id);if(!s||!ok(s.project_id))return;
      L.push({k:'s'+s.id,sid:s.id,d:s.datum||pD(s.project_id),tm:s.zeit?String(s.zeit).replace(/ Uhr$/,''):'',ty:'Schicht',an:'Eingetragen',ok:1,t:s.title,p:pth(s.project_id,1),id:s.project_id,jump:'shift'})});
    /*M193*/if(MOD_ON('abgesagt_grau'))NOS.filter(z=>z.user_id===u&&!SIGNUPS.some(y=>y.shift_id===z.shift_id&&y.user_id===u)).forEach(z=>{const s=SHIFTS.find(q=>q.id===z.shift_id);if(!s||!ok(s.project_id))return;
      L.push({k:'sn'+s.id,sid:s.id,d:s.datum||pD(s.project_id),tm:s.zeit?String(s.zeit).replace(/ Uhr$/,''):'',ty:'Schicht',an:'Nein',st:'nein',t:s.title,p:pth(s.project_id,1),id:s.project_id,jump:'shift'})});
    RSVPS.filter(r=>r.user_id===u&&(MOD_ON('abgesagt_grau')||r.answer!=='nein')&&ok(r.project_id)).forEach(r=>{const q=RQS.find(z=>z.id===r.query_id),tt=q?q.title.replace(/ · [A-Z][a-z]\., .*$/,''):'Anwesenheit';
      L.push({k:'r'+r.query_id,d:rqD(q)||pD(r.project_id),tm:RQT()&&q&&q.zeit||'',ty:'Zu-/Absage',an:r.answer==='ja'?'Ja':r.answer==='nein'?'Nein':'Vielleicht',ok:r.answer==='ja',st:MOD_ON('abgesagt_grau')&&r.answer!=='ja'?r.answer:'',t:tt,p:pth(r.project_id,1),id:r.project_id,jump:'rsvp'})});
    const pv=new Set();VOTES.filter(v=>v.user_id===u).forEach(v=>{if(pv.has(v.poll_id))return;pv.add(v.poll_id);const q=POLLS.find(z=>z.id===v.poll_id);if(!q||q.art==='besetzung'||!ok(q.project_id))return;
      const an=OPTS.filter(o=>o.poll_id===q.id&&VOTES.some(z=>z.user_id===u&&z.option_id===o.id)).sort((a,b)=>(a.sort||0)-(b.sort||0)).map(o=>o.text).join(', ');
      L.push({k:'p'+q.id,d:pD(q.project_id),tm:'',ty:'Umfrage',an,ok:1,st:MOD_ON('abgesagt_grau')?(/^nein\b/i.test(an.trim())?'nein':/^vielleicht\b/i.test(an.trim())?'vielleicht':''):'',t:q.question,p:pth(q.project_id,1),id:q.project_id,jump:'poll',done:!!q.closed})});
    if(typeof besMeins==='function')besMeins(L,ok,pth,pD);/*M268*/
    CHECKS.filter(c=>c.done&&c.done_by===u&&ok(c.project_id)).forEach(c=>L.push({k:'c'+c.id,lid:c.list_id,d:pD(c.project_id),tm:'',ty:'Checkliste',t:c.text,p:pth(c.project_id,1),id:c.project_id,jump:'check',done:1}));
  }
  /*M156*/if(TT_ON()&&!NOEXT)TTASKS.filter(t=>ok(t.project_id)&&node(t.project_id).mods.has('ttasks')&&node(t.project_id).owners.includes(u)).forEach(t=>L.push({k:'ta'+t.id,ttid:t.id,d:t.datum||'',tm:'',ty:'Termin-Aufgabe',t:t.title,p:pth(t.project_id,1),id:t.project_id,jump:'tt',done:!!t.done,over:ttOver(t)}));
  if(typeof tmAll==='function'&&MOD_ON('vereinskalender')&&!NOEXT)tmAll().filter(t=>tmFor(t)).forEach(t=>L.push({k:'t'+t.id,d:t.datum,tm:t.beginn?tmZeit(t).replace(/ Uhr$/,''):'',ty:'Termin',t:t.title,p:t.ort||'',tmid:t.id,mute:tmMuted(t),st:MOD_ON('abgesagt_grau')&&typeof tmMyStat==='function'?tmMyStat(t):'',...(MOD_ON('termin_teilnahme')&&typeof tmTMine==='function'&&tmTMine(t)?{an:'Teilnahme: '+({ja:'Ja',nein:'Nein',vielleicht:'Vielleicht'}[tmTMine(t).answer])}:{})}));
  if(MOD_ON('spanne'))L.filter(i=>i.e).forEach(i=>{const a=new Date(i.d+'T12:00'),n=Math.round((new Date(i.e+'T12:00')-a)/864e5)+1;for(let j=1;j<n;j++){const t=new Date(a);t.setDate(a.getDate()+j);L.push({...i,k:i.k+'@'+j,d:iso(t),e:'',part:'Tag '+(j+1)+' von '+n})}});
  return L.sort((a,b)=>(a.d+(a.tm||'99')).localeCompare(b.d+(b.tm||'99')));
}
const ML_TY={Aufgabe:'Aufgabe',Projekt:'Projektleitung',Schicht:'Dienst','Zu-/Absage':'Anwesenheit',Umfrage:'Umfrage',Checkliste:'Checkliste',Termin:'Vereinstermin','Termin-Aufgabe':'Aufgabe mit Termin'};
// Inhalt aus dem Projekt zum Aufklappen
function mlBody(i){
  if(i.tmid){const t=TMS.find(z=>z.id===i.tmid);return t?tmCard(t,{nohead:1}):''}
  const x=node(i.id);if(!x)return '';
  const only=(get,set,f,fn)=>{const a=get();set(a.filter(f));try{return fn()}finally{set(a)}};
  if(i.ty==='Schicht'&&x.mods.has('shifts'))return only(()=>SHIFTS,v=>{SHIFTS=v},z=>z.id===i.sid,()=>shiftBody(i.id));
  if(i.ty==='Zu-/Absage'&&x.mods.has('rsvp'))return rsvpBody(i.id,x);
  if(i.ty==='Besetzung'&&typeof besBody==='function')return besBody(i.id,new Set([i.bid]));/*M268*/
  if(i.ty==='Umfrage'&&x.mods.has('polls'))return pollBody(i.id);
  if(i.ttid){const t=TTASKS.find(z=>z.id===i.ttid);return t?`<div class="mltask">${ttRow(t,1)}</div>`:''}
  if(i.ty==='Checkliste')return only(()=>CKL,v=>{CKL=v},z=>z.id===i.lid,()=>checkBody(i.id));
  const k=kids(i.id);
  return `<div class="mltask"><div class="crow"><span class="pill${x.status==='erledigt'?' gut':''}">${esc(SL[x.status]||x.status)}</span>${x.start||x.due?`<span class="pill plain">${esc(rangeText(x))}</span>`:''}</div>${x.owners.length?`<div class="ownrow"><span class="lbl">Verantwortlich</span><span class="avs">${x.owners.map(o=>`<span class="oa">${av(o)}<span>${esc(uid(o).name)}</span></span>`).join('')}</span></div>`:''}${x.desc?`<p class="mldesc">${esc(x.desc)}</p>`:''}${k.length?`<div class="list">${k.map(c=>row(c,false)).join('')}</div>`:''}${!x.desc&&!k.length?'<p class="hint" style="margin:4px 0 0">Keine weiteren Inhalte.</p>':''}</div>`;
}
function mlRow(i){
  const icn=i.akid&&typeof akIc==='function'?akIc(akT(i.akid),20)/*M236*/:i.ty==='Aufgabe'?ic('check',20):i.ty==='Projekt'?ic('folder',20):i.ty==='Termin'?ic('tm',20):tIc(i.ty,20),key='mlx:'+i.k,op=S.gx.has('tog:'+key);
  const sub=[i.tm,i.over?'überfällig':''].filter(Boolean).join(' · '),ty=(i.part?i.part+' · ':'')+(ML_TY[i.ty]||i.ty)+(i.lb?': '+i.lb:'')+(i.mute?' · entfolgt':'');
  const go=i.tmid||!op?'':`<button class="rbtn mlgo" data-act="open" data-id="${i.id}"${i.jump?` data-jump="${i.jump}"`:''} title="Ins Projekt" aria-label="${esc(i.t)}: ins Projekt">${ic('back',18)}</button>`;
  return `<div class="mlrow${op?' op':''}"><div class="mlr"><button class="mkit mlit${i.over?' mlover':''}${i.done?' mldone':''}${i.mute?' tmmute':''}${i.ty==='Termin'?' mltmr':''}${i.st==='nein'?' mlnein':''}" data-act="xtog" data-id="${key}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',14)}</span><span class="mkic">${icn}</span><span class="grow"><span class="mkt">${esc(i.t)}</span>${i.an?`<span class="mkans">${esc(i.an)}</span>`:''}${sub?`<span class="mkd">${esc(sub)}</span>`:''}${MOD_ON('termin_ohne')&&i.ty==='Termin'?(i.p?`<span class="mkp">${esc(i.p)}</span>`:''):`<span class="mkp">${esc(ty)}${i.p?' · '+esc(i.p):''}</span>`}</span>${MOD_ON('ohne_kreise')?'':i.st==='nein'?`<span class="mlx0" title="Abgesagt" aria-label="Abgesagt">${ic('x',16)}</span>`:i.st==='vielleicht'?`<span class="mlvl" title="Vielleicht" aria-label="Vielleicht"></span>`:''}${!MOD_ON('ohne_kreise')&&(i.st==="ja"||(!i.st&&(i.done||i.ok)))?`<span class="mlok" title="${i.an?'Beantwortet':'Erledigt'}" aria-label="${i.an?'Beantwortet':'Erledigt'}">${ic('check',16)}</span>`:''}</button>${go}</div>${op?`<div class="mlx">${mlBody(i)}</div>`:''}</div>`;
}
function mlDays(L,anchor){
  if(MOD_ON('zugweg'))return zwDays(L,anchor);
  const by=new Map();L.forEach(i=>(by.get(i.d)||by.set(i.d,[]).get(i.d)).push(i));
  let first=true;
  return [...by.entries()].map(([d,l])=>{const isA=anchor&&first&&d>=TODAY;if(isA)first=false;
    const hx=isA&&d>TODAY?`<div class="mlday heute" id="mlanchor"><div class="mldh"><b>${esc(tmWdL(TODAY))}</b><span class="pill gelb">Heute</span></div><p class="hint" style="margin:6px 0">Heute steht nichts an.</p></div>`:'';
    return hx+`<div class="mlday${d===TODAY?' heute':''}${d<TODAY?' vorbei':''}"${isA&&!hx?' id="mlanchor"':''}><div class="mldh"><b>${esc(tmWdL(d))}</b>${d===TODAY?'<span class="pill gelb">Heute</span>':''}</div><div class="mklist">${l.map(mlRow).join('')}</div></div>`}).join('');
}
const tmWdL=d=>new Date(d+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',year:d.slice(0,4)!==TODAY.slice(0,4)?'numeric':undefined});
function mlList(){
  const L=mlItems(),nd=L.filter(i=>!i.d),dd=L.filter(i=>i.d),op=S.gx.has('tog:mlnod');
  const nodH=nd.length?`<section class="card mlnod"><button class="grp-h" data-act="xtog" data-id="mlnod" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">Ohne Termin</span><span class="pill">${nd.length}</span></button>${op?`<div class="mklist">${nd.map(mlRow).join('')}</div>`:''}</section>`:'';
  const hasA=dd.some(i=>i.d>=TODAY);
  return `${nodH}<section class="card mllist">${dd.length?mlDays(dd,1)+(hasA?'':'<p class="hint" id="mlanchor" style="margin:8px 0 0">Ab heute steht nichts mehr an.</p>'):'<p class="empty" style="margin:0">Du hast noch keine Termine.</p>'}</section>`;
}
function mlCal(){
  const {y,m}=S.mcal,first=new Date(y,m,1),off=(first.getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),L=mlItems().filter(i=>i.d),mp=`${y}-${String(m+1).padStart(2,'0')}`;
  let cells='';
  for(let i=0;i<42;i++){
    const dn=i-off+1,dt=new Date(y,m,dn),s=iso(dt),out=dt.getMonth()!==m,n=L.filter(e=>e.d===s).length,ov=L.some(e=>e.d===s&&e.over);
    cells+=`<button class="day ${out?'out':''} ${s===TODAY?'today':''} ${S.mday===s?'pick mark':''}" data-act="mday" data-v="${s}" aria-label="${dt.getDate()}. ${MON[dt.getMonth()]}, ${n} Einträge"><span class="dn">${dt.getDate()}</span>${n?`<span class="dot${ov?' mlov':''}">${n}</span>`:''}</button>`;
    if(i>=off+dim-1&&(i+1)%7===0)break;
  }
  const day=S.mday&&S.mday.startsWith(mp)?S.mday:null,dl=day?L.filter(e=>e.d===day):L.filter(e=>e.d.startsWith(mp));
  const add=!MOD_ON('termin_statt')&&day&&typeof tmNew==='function'&&tmNew()?`<div class="addrow tmadd"><button class="btn sm pri" data-act="tmnew" data-v="${day}">${ic('plus',16)}Termin anlegen</button></div>`:'';
  return `<div class="tint gelb mkal"><div class="stack"><div class="crow mkhead" style="gap:8px;flex-wrap:nowrap"><button class="btn sm" data-act="mcnav" data-v="-1" aria-label="Vorheriger Monat">${ic('back',16)}</button><b style="font:700 20px var(--display);min-width:140px;text-align:center">${MON[m]} ${y}</b><button class="btn sm" data-act="mcnav" data-v="1" aria-label="Nächster Monat" style="transform:scaleX(-1)">${ic('back',16)}</button><button class="btn sm" data-act="mctoday">Heute</button>${MOD_ON('termintaste')?'':(typeof tmHeadBtn==='function'?tmHeadBtn():'')}</div>
  <div class="calgrid">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>`<div class="wd">${d}</div>`).join('')}${cells}</div></div></div>
  <section class="card mllist"><h2 class="mlh">${day?esc(tmWdL(day)):esc(MON[m]+' '+y)}<span class="hint">${dl.length}</span></h2>${dl.length?(day?`<div class="mklist">${dl.map(mlRow).join('')}</div>`:mlDays(dl,0)):`<p class="empty" style="margin:0">${day?'An diesem Tag bist du nirgends beteiligt.':'In diesem Monat steht nichts an.'}</p>`}${add}</section>`;
}
function mlMode(){if(!S.mmode){let v=null;try{v=localStorage.getItem('kt-mmode')}catch(e){}S.mmode=v==='kal'?'kal':'liste'}return S.mmode}
function meinsML(){
  const md=mlMode(),seg=`<div class="seg mlseg" role="group" aria-label="Ansicht"><button data-act="mlmode" data-v="liste" aria-pressed="${md==='liste'}">${ic('list',18)}Liste</button><button data-act="mlmode" data-v="kal" aria-pressed="${md==='kal'}">${ic('cal',18)}Kalender</button></div>`;
  const tb=!MOD_ON('termin_statt')&&MOD_ON('termintaste')&&typeof tmNew==='function'&&tmNew()?`<button class="rbtn mltmnew" data-act="tmnew" data-v="${md==='kal'&&S.mday?S.mday:TODAY}" title="Neuer Termin" aria-label="Neuer Termin">${ic('tm',18)}</button>`:'';
  return `<div class="page meinsml${MOD_ON('zugweg')?' zw':''}"><div class="page-head"><div><h1>Meins</h1><p class="sub">${esc(me().name)}</p></div><div class="mltop">${seg}${tb}</div></div>${md==='kal'?mlCal():mlList()}</div>`;
}
// Liste beim Öffnen auf „heute“ stellen
function mlScrollTo(root){
  if(S.view!=='meins'||mlMode()!=='liste'){S._mlIn=0;return}
  if(S._mlIn)return;S._mlIn=1;const a=root.querySelector('#mlanchor');if(!a)return;
  const go=()=>{const y=a.getBoundingClientRect().top+scrollY-70;scrollTo(0,Math.max(0,y));const mm=$('#main');if(mm&&mm.scrollHeight>mm.clientHeight+4)mm.scrollTop=Math.max(0,a.offsetTop-70)};
  go();[80,300].forEach(t=>setTimeout(go,t));
}

/*M137 Datumsspalte: Tageszahl und Wochentag links, Einträge rechts*/
const zwMon=d=>MON[+d.slice(5,7)-1]+(d.slice(0,4)!==TODAY.slice(0,4)?' '+d.slice(0,4):'');
function zwDate(d){const t=new Date(d+'T12:00');return `<div class="zwd" data-d="${d}" aria-hidden="true"><span class="zwn">${t.getDate()}</span><span class="zww">${t.toLocaleDateString('de-DE',{weekday:'short'}).replace('.','')}</span>${d===TODAY?'<span class="zwh">Heute</span>':''}</div>`}
/*M142 Spanne: Start oben, Linie mit Tagesanzahl, Ende unten*/
function zwSpan(d1,d2,mode){const a=new Date(d1+'T12:00'),b=new Date(d2+'T12:00'),n=Math.round((b-a)/864e5)+1,sm=d1.slice(0,7)===d2.slice(0,7),mo=t=>MON[t.getMonth()].slice(0,3);
  const top=mode==='wd'?a.toLocaleDateString('de-DE',{weekday:'short'}).replace('.',''):(sm?'':mo(a));
  return `<div class="zwd zws" aria-hidden="true"><span class="zwn">${a.getDate()}</span>${top?`<span class="zww">${top}</span>`:''}${d1===TODAY?'<span class="zwh">Heute</span>':''}<span class="zwl"><i></i><small>${n} T</small><i></i></span><span class="zwn zwe">${b.getDate()}</span><span class="zww">${mo(b)}</span></div><span class="sr-only">${n} Tage bis ${b.getDate()}. ${MON[b.getMonth()]}</span>`}
function zwDays(L,anchor){
  const by=new Map();L.forEach(i=>(by.get(i.d)||by.set(i.d,[]).get(i.d)).push(i));
  let first=true,lm=null,o='';
  const mh=d=>{const m=d.slice(0,7);if(m===lm)return '';const show=lm!==null||anchor||MOD_ON('monatskachel');lm=m;return show?`<div class="zwmon">${esc(zwMon(d))}</div>`:''};
  [...by.entries()].forEach(([d,l])=>{const isA=anchor&&first&&d>=TODAY;if(isA)first=false;
    if(isA&&d>TODAY)o+=mh(TODAY)+`<div class="zwday heute" id="mlanchor"><div class="zwr">${zwDate(TODAY)}<p class="zwnix">Heute steht nichts an.</p></div></div>`;
    o+=mh(d)+`<div class="zwday${d===TODAY?' heute':''}${d<TODAY?' vorbei':''}"${isA&&d===TODAY?' id="mlanchor"':''} aria-label="${esc(tmWdL(d))}">${(()=>{const pl=l.filter(i=>!i.e),sp=l.filter(i=>i.e);return (pl.length?`<div class="zwr">${zwDate(d)}<div class="mklist">${pl.map(mlRow).join('')}</div></div>`:'')+sp.map(i=>`<div class="zwr">${zwSpan(d,i.e,'wd')}<div class="mklist">${mlRow(i)}</div></div>`).join('')})()}</div>`});
  return `<div class="zwweg">${o}</div>`;
}

/* ---------- M286 Ein Formular für alles (Schalter einheit, SQL 82) ----------
   Besetzung = Besetzung + Dienste + Schichten, Teilnahme = Teilnahme + Anwesenheit; gleiche Namen und Felder
   unter „+ Termin“ und im Projekt. Neu unter „+ Termin“: Aufgaben (eigenes Datum, Haken).
   Plätze: poll_options/termin_options mit von/bis (HH:MM), min_n/max_n; „Aufteilen“ legt je Schicht einen Platz an.
   polls.datum = Tag der Besetzung im Projekt, note = Hinweis, multi = mehrere Plätze je Person.
   Alte Dienste (shifts) bleiben sichtbar und bedienbar, neue entstehen nur noch als Besetzung.
   Aufgaben am Termin: Tabelle termin_todos, sieht und hakt ab, wer den Termin angelegt hat oder ändern darf. */
const EIN_ON=()=>MOD_ON('einheit')&&BES_ON();
let TMTD=[];
if(EIN_ON()){
  /* Namen */
  const ren=(o,k,v)=>{if(typeof o==='object'&&o&&o[k]!==undefined)o[k]=v};
  ren(NP_ML,'rsvp','Teilnahme');NP_ML.ttasks='Aufgaben';NP_MQ.rsvp='Wer nimmt teil?';NP_MQ.besetzung='Wer hilft wo und wann?';NP_MQ.ttasks='Was ist zu erledigen?';
  ren(DKMOD,'rsvp','Teilnahme');ren(ML_TY,'Zu-/Absage','Teilnahme');ren(ML_TY,'Termin-Aufgabe','Aufgabe');ANF_K.rsvp[0]='Teilnahme';PB_N.rsvp='Teilnahmen';
  /* Modul „Dienste“ nicht mehr anbieten */
  {const i=MODS.findIndex(m=>m[0]==='shifts');if(i>=0)MODS.splice(i,1)}
}
/* Laden: Aufgaben am Termin; Projekte mit altem Modul „Dienste“ bekommen den Abschnitt Besetzung */
{const L0=DB.load;DB.load=async function(){const p=EIN_ON()&&TM_ON()?sb.from('termin_todos').select('*').then(r=>r,()=>({error:1})):null,d=await L0.call(DB);if(p){const r=await p;d.tmtd=r.error||!r.data?[]:r.data}return d}}
{const A0=apply;apply=function(d){A0(d);if(!EIN_ON())return;TMTD=d.tmtd||[];
  ALL.forEach(x=>{if(!x.mods.has('shifts'))return;x.mods.add('besetzung');if(!SHIFTS.some(s=>s.project_id===x.id))x.mods.delete('shifts')})}}

/* ----- Besetzung: Eingabe ----- */
const bsZeit=o=>o&&o.von?o.von+(o.bis?'–'+o.bis:''):'';
const bsDauer=[15,30,45,60,90,120,150,180,240,300,360,480];
const bsTeile=(a,b,d)=>a&&b&&a!==b&&d>0?shSplit(a,b,d):null;
const bsPv=(a,b,d)=>{if(!d)return '';const L=bsTeile(a,b,d);return L?`${L.length} ${L.length===1?'Schicht':'Schichten'}: ${L.map(z=>z.join('–')).join(' · ')}`:'Bitte Beginn und Ende eintragen.'};
/* Wiederholen im Projekt (Teilnahme k=rq, Besetzung k=be): gleiche Felder, gleiche Prüfung */
function prjRep(k,id){const on=!!S.draft[k+'-r-'+id];
  return `<div class="shrep"><label class="chk"><input type="checkbox" id="${k}-r-${id}" data-in="gen" data-act="shrep" ${on?'checked':''}> Wiederholen</label>${on?`<div class="addrow"><label for="${k}-d-${id}" class="hint">ab</label><input type="date" id="${k}-d-${id}" data-in="gen" value="${dv(k+'-d-'+id)}" aria-label="Erster Termin" style="width:auto"><label for="${k}-u-${id}" class="hint">bis</label><input type="date" id="${k}-u-${id}" data-in="gen" value="${dv(k+'-u-'+id)}" aria-label="Wiederholen bis" style="width:auto"></div><div class="shwd" role="group" aria-label="Wochentage">${['Mo','Di','Mi','Do','Fr','Sa','So'].map((w,i)=>`<label class="chk"><input type="checkbox" id="${k}-w${(i+1)%7}-${id}" data-in="gen" ${S.draft[k+'-w'+((i+1)%7)+'-'+id]?'checked':''}>${w}</label>`).join('')}</div>`:''}</div>`}
function prjRepDates(k,id){const D=S.draft,da=D[k+'-d-'+id]||'',un=D[k+'-u-'+id]||'';if(!da||!un)return 'Bitte „ab“ und „bis“ wählen.';
  let wd=[0,1,2,3,4,5,6].filter(i=>D[k+'-w'+i+'-'+id]);if(!wd.length)wd=[new Date(da+'T12:00').getDay()];return tmRepDates(da,un,wd)}
const hinwFeld=(fid,v)=>`<div class="field"><label for="${fid}">Hinweis (optional)</label><textarea id="${fid}" data-in="gen" rows="2" maxlength="300" placeholder="z. B. Treffpunkt Hintereingang">${esc(v||'')}</textarea></div>`;
if(EIN_ON()){
besEd=function(p){
  const d=k=>S.draft[p+k]!==undefined?S.draft[p+k]:'',n=S.draft[p+'-n']||2,prj=p.startsWith('bs-'),id=prj?p.slice(3):'';
  const L=Array.from({length:n},(_,j)=>j).filter(j=>!S.draft[p+'-x'+j]);
  const row=j=>{const z=S.draft[p+'-z'+j],du=+d('-d'+j)||0;return `<div class="bsplz"><div class="bser"><input type="text" id="${p}-e${j}" data-in="gen" maxlength="120" value="${esc(d('-e'+j))}" placeholder="${['z. B. Theke','z. B. Kasse'][j]||'Platz'}" aria-label="Platz ${j+1}"><input type="number" min="0" inputmode="numeric" id="${p}-mn${j}" data-in="gen" value="${esc(d('-mn'+j))}" placeholder="–" aria-label="Platz ${j+1} mindestens"><input type="number" min="1" inputmode="numeric" id="${p}-mx${j}" data-in="gen" value="${esc(d('-mx'+j))}" placeholder="–" aria-label="Platz ${j+1} höchstens">${ib('besrm','Platz entfernen','x',{id:p+'|'+j,sm:1})}</div>
   ${z?`<div class="bszt">${pkBtn(p+'-v'+j,'time',ic('clock',22)+PKARR('r'),'Beginn',d('-v'+j))}${pkBtn(p+'-b'+j,'time',PKARR('l')+ic('clock',22),'Ende',d('-b'+j))}${ib('beszeit','Uhrzeit entfernen','x',{id:p+'|'+j,sm:1})}</div>
    <div class="bstl"><label for="${p}-d${j}">Schichten</label><select id="${p}-d${j}" data-in="gen"><option value="">nicht aufteilen</option>${bsDauer.map(m=>`<option value="${m}" ${m===du?'selected':''}>je ${shDauer(m)}</option>`).join('')}</select></div><span class="hint bspv" id="${p}-pv${j}" ${du?'':'hidden'}>${esc(bsPv(d('-v'+j),d('-b'+j),du))}</span>`
   :`<button class="btn sm ghost bszb" data-act="beszeit" data-id="${p}|${j}">${ic('clock',16)}Uhrzeit oder Schichten</button>`}</div>`};
  return `<div class="bsed stack">${prj?`<div class="field"><label for="${p}-q">Überschrift</label>`:''}<input type="text" id="${p}-q" data-in="gen" maxlength="200" value="${esc(d('-q'))}" placeholder="z. B. Wer hilft wo?" aria-label="Überschrift">${prj?'</div>':''}
  ${prj?`${S.draft['be-r-'+id]?'':`<div class="pkrow">${pkBtn('be-dt-'+id,'date',ic('cal',24),'Datum',S.draft['be-dt-'+id]||'')}</div>`}${prjRep('be',id)}`:''}
  <div class="bseh"><span class="lbl grow">Plätze</span><span class="lbl bsc">Min</span><span class="lbl bsc">Max</span><span class="bsx"></span></div>
  ${L.map(row).join('')}
  <button class="btn sm ghost" data-act="besrow" data-id="${p}" style="align-self:flex-start">${ic('plus',16)}Platz</button>
  <label class="chk"><input type="checkbox" id="${p}-mm" data-in="gen" ${S.draft[p+'-mm']?'checked':''}> Mehrere Plätze pro Person</label>
  ${hinwFeld(p+'-h',d('-h'))}</div>`};
besRead=function(p){
  const g=k=>{const el=document.getElementById(p+k);const v=el?el.value:S.draft[p+k];return v===undefined||v===null?'':String(v).trim()};
  const q=g('-q'),n=S.draft[p+'-n']||2,os=[],num=k=>{const x=parseInt(g(k),10);return x>0?x:null};
  for(let j=0;j<n;j++){if(S.draft[p+'-x'+j])continue;const t=g('-e'+j).slice(0,120);if(!t)continue;const mn=num('-mn'+j),mx=num('-mx'+j);
    if(mn&&mx&&mx<mn)return `„${t}“: Max ist kleiner als Min.`;
    let Z=[[null,null]];if(S.draft[p+'-z'+j]){const a=g('-v'+j),b=g('-b'+j),du=+g('-d'+j)||0;
      if(!a)return `„${t}“: bitte den Beginn eintragen.`;
      if(du){Z=bsTeile(a,b,du);if(!Z)return `„${t}“: zum Aufteilen bitte Beginn und Ende eintragen.`}else Z=[[a,b&&b!==a?b:null]]}
    Z.forEach(z=>os.push({text:t,min_n:mn,max_n:mx,von:z[0],bis:z[1]}))}
  if(!q&&!os.length)return null;
  if(!q)return 'Bitte eine Überschrift für die Besetzung eintragen.';
  if(!os.length)return `Besetzung „${q}“: bitte mindestens einen Platz eintragen.`;
  const mm=document.getElementById(p+'-mm');
  return {q:q.slice(0,200),os,note:g('-h').slice(0,300)||null,multi:mm?mm.checked:!!S.draft[p+'-mm']}};
besTmSave=async function(tid,s0){let j=0;
  for(const i of besTmKeys()){const r=besRead('tm-bs'+i);if(!r||typeof r==='string')continue;const pid=crypto.randomUUID();
    await DB.run(sb.from('termin_polls').insert({id:pid,termin_id:tid,question:r.q,multi:r.multi,note:r.note,art:'besetzung',sort:(s0||0)+50+j++}));
    await DB.run(sb.from('termin_options').insert(r.os.map((o,k)=>({poll_id:pid,termin_id:tid,...o,sort:k}))))}};
}
/* Vorschau der Schichten beim Tippen; Aufteilen schaltet „Mehrere Plätze pro Person“ ein */
document.addEventListener('input',e=>{const m=/^(.+)-(v|b|d)(\d+)$/.exec(e.target.id||'');if(!m||!/^(bs-|tm-bs)/.test(m[1]))return;const p=m[1],j=m[3],el=document.getElementById(p+'-pv'+j);if(!el)return;
  const g=k=>{const x=document.getElementById(p+'-'+k+j);return x?x.value:''},du=+g('d')||0;el.hidden=!du;el.textContent=bsPv(g('v'),g('b'),du);
  if(m[2]==='d'&&du&&S.draft[p+'-mm']===undefined){S.draft[p+'-mm']=true;const c=document.getElementById(p+'-mm');if(c)c.checked=true}});

/* ----- Besetzung: Anzeige ----- */
if(EIN_ON()){
besCard=function(q,t,o={}){
  const os=(t?TMO:OPTS).filter(x=>x.poll_id===q.id).sort((a,b)=>(a.sort||0)-(b.sort||0)),vs=(t?TMV:VOTES).filter(v=>v.poll_id===q.id),DZ=DZ_ON();
  const n=new Set(vs.map(v=>v.user_id)).size,can=o.can&&!q.closed&&!NOEXT,low=[],cnt={};os.forEach(x=>{cnt[x.text]=(cnt[x.text]||0)+1});let last=null;
  const rows=os.map(x=>{const ov=vs.filter(v=>v.option_id===x.id).sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||''))),c=ov.length,mine=ov.some(v=>v.user_id===S.user);
    const cOk=DZ?ov.filter(v=>v.bestaetigt!==false).length:c,mn=x.min_n||0,mx=x.max_n||0,ziel=mx||mn,pc=ziel?Math.min(100,Math.round(c/ziel*100)):0,st=mx&&c>mx?'over':mn&&cOk<mn?'low':c?'ok':'';
    const zt=bsZeit(x),grp=!!zt&&cnt[x.text]>1,hd=grp&&last!==x.text?`<div class="bsg">${esc(x.text)}</div>`:'';last=grp?x.text:null;
    if(mn&&cOk<mn)low.push(`${x.text}${zt?' '+zt:''} (${cOk}/${mn})`);
    const nm=ov.map((v,i)=>{if(DZ&&v.bestaetigt===false)return '';const p=uid(v.user_id),ov2=mx&&i>=mx;return `<span class="bsp${ov2?' over':''}${v.user_id===S.user?' me':''}"${ov2?' title="Über der Höchstzahl"':''}>${v.user_id===S.user?'Du':esc(p?p.name:'?')}</span>`}).join('');
    const sub=[grp?'':zt,besLbl(mn,mx)].filter(Boolean).join(' · ');
    return `${hd}<div class="bsr ${st}"><button class="opt bso" data-act="besvote" data-id="${x.id}" data-v="${t?'t':'p'}" aria-pressed="${mine}" ${can?'':'disabled'} aria-label="${esc(x.text)}${zt?', '+zt:''}, ${c} gemeldet${mine?', du bist gemeldet':''}"><i style="width:${pc}%"></i><span class="ol">${esc(grp?zt:x.text)}${sub?`<small class="bsl">${esc(sub)}</small>`:''}</span><span class="on">${c}${mx?`<small>/${mx}</small>`:''}</span></button>`
      +(cOk||(mn&&cOk<mn)?`<div class="bsn">${nm}${mn&&cOk<mn?`<span class="bsf">noch ${mn-cOk} ${mn-cOk===1?'fehlt':'fehlen'}</span>`:''}</div>`:'')+(DZ?dzBes(t?'tbes':'bes',x.id,q):'')+`</div>`}).join('');
  const mine=vs.some(v=>v.user_id===S.user);
  const head=`<div class="crow"><span class="tpill bstp" title="Besetzung">${ic('seat',16)}</span><b class="grow">${esc(q.question)}</b><span class="pill plain" title="Gemeldet">${zsym()}${n}${q.closed?' · zu':''}</span></div>`;
  const dt=!t&&q.datum?`<p class="rqwhen">${ic('cal',16)}<span>${esc(sDate(q))}</span></p>`:'',note=q.note?`<p class="qnote">${ic('note',16)}<span>${esc(q.note)}</span></p>`:'';
  const tip=can?`<p class="hint bsh">${q.multi?(mine?'Nochmal antippen meldet dich ab.':'Tippe auf alles, was du übernimmst.'):mine?'Antippen wechselt den Platz, nochmal antippen meldet dich ab.':'Tippe auf den Platz, den du übernimmst.'}</p>`:'';
  const warn=o.lead&&low.length&&!q.closed?`<div class="bsw">${ic('bell',16)}<span>Mindestzahl fehlt: ${esc(low.join(', '))}. ${t?'Wer den Termin angelegt hat':'Die Projektleitung'} bekommt am Tag vorher um 18 Uhr eine Erinnerung.</span></div>`:'';
  return `<div class="poll bes${t?' tmpoll':''}">${o.mv||''}${head}${dt}${note}${tip}${rows}${warn}${o.foot||''}</div>`};
besBody=function(id,only){
  const l=POLLS.filter(q=>q.project_id===id&&isBes(q)&&(!only||only.has(q.id))).sort((a,b)=>String(a.datum||'').localeCompare(String(b.datum||''))||SRT.poll(a,b)),x=node(id),rt=rootOf(id);
  const one=q=>{const may=pollMay(q);return besCard(q,false,{can:!isGuest(),lead:isLead(rt)||may,
    foot:may||(MOD_ON('weniger')&&canStatus(x))?`<div class="addrow"><button class="btn sm" data-act="pollclose" data-id="${q.id}">${q.closed?'Wieder öffnen':'Schließen'}</button>${may?`<button class="btn sm ghost" data-act="polldel" data-id="${q.id}">Löschen</button>`:''}</div>`:''})};
  if(only)return l.length?l.map(one).join(''):'<p class="hint">Diese Besetzung gibt es nicht mehr.</p>';
  const by=new Map();l.forEach(q=>{const k=q.datum?q.question.trim():'\u0000'+q.id;(by.get(k)||by.set(k,[]).get(k)).push(q)});
  const body=[...by.entries()].map(([t,L])=>{if(L.length<2)return one(L[0]);const k='bsg:'+id+':'+t,op=S.gx.has('tog:'+k);
    return `<div class="shgrp"><button class="grp-h shgh" data-act="xtog" data-id="${esc(k)}" aria-expanded="${op}"><span class="car ${op?'open':''}">${ic('caret',16)}</span><span class="gt">${esc(t)}<small>${L.length} Termine, ab ${esc(sDate(L.find(q=>q.datum>=TODAY)||L[0]))}</small></span></button>${op?`<div class="shgb">${L.map(one).join('')}${L.some(pollMay)?`<div class="addrow serdel"><button class="btn sm ghost edel noenh" data-act="besserdel" data-id="${L.filter(pollMay).map(q=>q.id).join(',')}">${ic('trash',16)}Ganze Serie löschen</button></div>`:''}</div>`:''}</div>`}).join('');
  const op=S.gx.has('tog:nb:'+id);
  return (l.length?body:'<p class="hint xh">Noch keine Besetzung.</p>')+
   (x&&!x.arch&&!isGuest()?`<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="nb:${id}" aria-expanded="${op}">${ic('plus',16)}Neue Besetzung</button>${op?`<div class="stack" style="margin-top:8px">${besEd('bs-'+id)}<button class="btn sm pri" data-act="besadd" data-id="${id}" style="align-self:flex-start">${ic('plus',16)}Besetzung anlegen</button></div>`:''}</div>`:'')};
/* Meins: jede eigene Meldung mit Tag und Uhrzeit */
besMeins=function(L,ok,pth,pD){const u=S.user;
  POLLS.filter(q=>isBes(q)&&ok(q.project_id)).forEach(q=>VOTES.filter(z=>z.poll_id===q.id&&z.user_id===u).forEach(v=>{const o=OPTS.find(z=>z.id===v.option_id);
    L.push({k:'b'+q.id+(q.multi?':'+v.option_id:''),bid:q.id,d:q.datum||pD(q.project_id),tm:bsZeit(o),ty:'Besetzung',an:o?o.text:'',ok:1,t:q.question,p:pth(q.project_id,1),id:q.project_id,jump:'bes',done:!!q.closed})}))};
/* Neues: vergangene Tage weg, Serie als eine Zeile */
{const O0=openItems;openItems=function(f){const by=new Map(),R=[];O0(f).forEach(r=>{if(r.k!=='Besetzung'){R.push(r);return}
    const q=POLLS.find(z=>z.id===r.i);if(!q||!q.datum){R.push(r);return}if(q.datum<TODAY)return;const k=r.n+'|'+q.question.trim();(by.get(k)||by.set(k,[]).get(k)).push({r,q})});
  by.forEach(G=>{G.sort((a,b)=>a.q.datum.localeCompare(b.q.datum));R.push({...G[0].r,d:G[0].q.datum,i:G.map(g=>g.q.id).join(','),tx:G[0].q.question+(G.length>1?` (+${G.length-1} weitere)`:'')})});return R}}
{const D0=anfDate;anfDate=function(m,x){if(m.k==='bes'){const L=POLLS.filter(q=>String(m.v||'').split(',').includes(q.id)&&q.datum);if(L.length>1)return '';if(L.length)return rqDay(L[0].datum)}return D0(m,x)}}
/* Direkt zuordnen: Uhrzeit und Tag nennen; bei „Mehrere Plätze“ zählt nur derselbe Platz als „schon dabei“ */
{const I0=dzInfo;dzInfo=function(art,ref){const i=I0(art,ref);if(!i||art==='dienst')return i;const o=(art==='bes'?OPTS:TMO).find(x=>x.id===ref),z=bsZeit(o);if(z)i.t='„'+o.text+' '+z+'“';
  if(art==='bes'){const q=POLLS.find(x=>x.id===i.poll);if(q&&q.datum)i.w=q.question+' · '+sDate(q)}return i}}
{const S0=dzSchon;dzSchon=function(art,ref){const i=dzInfo(art,ref),q=i&&art!=='dienst'&&(art==='bes'?POLLS:TMP).find(x=>x.id===i.poll);return q&&q.multi?new Set(dzRows(art,ref).map(z=>z.user_id)):S0(art,ref)}}
/* Aktionen */
{const B0=besAct;besAct=async function(a,e,id,v){
  switch(a.dataset.act){
    case 'bestmadd':if(tmLeer('b'))return true;break;
    case 'besrow':{const j=Array.from({length:S.draft[id+'-n']||2},(_,k)=>k).find(k=>!S.draft[id+'-x'+k]&&!String(S.draft[id+'-e'+k]||'').trim());if(j!==undefined){tmZeig(id+'-e'+j,1);return true}tmZeig(id+'-e'+(S.draft[id+'-n']||2),1)}
      S.draft[id+'-n']=(S.draft[id+'-n']||2)+1;return true;
    case 'beszeit':{const [p,j]=String(id).split('|'),k=p+'-z'+j;if(S.draft[k]){['z','v','b','d'].forEach(x=>delete S.draft[p+'-'+x+j]);return true}
      const tm=p.startsWith('tm-'),a1=tm&&S.draft['tm-z1']||'15:00';let b1=tm&&S.draft['tm-z2']||'';if(!b1||b1===a1)b1=shHM(shMin(a1)+120);
      S.draft[k]=1;S.draft[p+'-v'+j]=a1;S.draft[p+'-b'+j]=b1;return true}
    case 'besadd':{const r=besRead('bs-'+id);if(!r){toast('Bitte eine Überschrift und mindestens einen Platz eintragen.');return true}if(typeof r==='string'){toast(r);return true}
      const DS=S.draft['be-r-'+id]?prjRepDates('be',id):[S.draft['be-dt-'+id]||null];if(typeof DS==='string'){toast(DS);return true}
      if(S.besBusy)return true;S.besBusy=1;a.disabled=true;
      try{const s0=POLLS.filter(s=>s.project_id===id).reduce((m,s)=>Math.min(m,s.sort||0),0)-10;
        for(const d of DS){const pid=crypto.randomUUID();
          await DB.run(sb.from('polls').insert({id:pid,project_id:id,question:r.q,multi:r.multi,note:r.note,datum:d,art:'besetzung',sort:s0}));
          await DB.run(sb.from('poll_options').insert(r.os.map((o,k)=>({poll_id:pid,...o,sort:k}))))}
      }finally{S.besBusy=0}
      besClear('bs-'+id);Object.keys(S.draft).filter(k=>/^be-/.test(k)&&k.endsWith('-'+id)).forEach(k=>delete S.draft[k]);S.gx.delete('tog:nb:'+id);await sync();toast(DS.length>1?DS.length+' Besetzungen angelegt':'Besetzung angelegt');return true}
    case 'besserdel':{const I=String(id).split(',');if(!confirm(`Ganze Serie löschen? Das sind ${I.length} Termine mit allen Meldungen.`))return true;await DB.run(sb.from('polls').delete().in('id',I));await sync();toast('Serie gelöscht');return true}
    case 'besvote':{const t=v==='t',o=(t?TMO:OPTS).find(z=>z.id===id),q=o&&(t?TMP:POLLS).find(z=>z.id===o.poll_id);if(!q||!q.multi)return B0(a,e,id,v);
      const tb=t?'termin_votes':'poll_votes',mine=(t?TMV:VOTES).some(z=>z.option_id===id&&z.user_id===S.user);
      try{if(mine)await DB.run(sb.from(tb).delete().eq('option_id',id).eq('user_id',S.user));else await DB.run(sb.from(tb).insert({option_id:id,poll_id:o.poll_id,...(t?{termin_id:o.termin_id}:{}),user_id:S.user}))}catch(err){toast(String(err.message));return true}
      await sync();const c=(t?TMV:VOTES).filter(z=>z.option_id===id).length,mx=o.max_n||0,nm=`„${o.text}${bsZeit(o)?' '+bsZeit(o):''}“`;
      toast(mine?`Abgemeldet von ${nm}`:mx&&c>mx?`Gemeldet für ${nm}, aber schon voll (${c}/${mx}). Du stehst rot.`:`Gemeldet für ${nm}`);return true}
  }
  return tmTdAct(a,id)||B0(a,e,id,v)}}
/* Alte Dienste: nur noch anzeigen und bedienen, keine neuen */
const ohneNeu=h=>{const i=h.lastIndexOf('<div class="newpoll">');return i<0?h:h.slice(0,i)};
{const B0=shiftBody;shiftBody=function(id){return ohneNeu(B0(id))}}

/* ----- Teilnahme im Projekt: gleiches Formular wie unter „+ Termin“ ----- */
{const B0=rsvpBody;rsvpBody=function(id,x){const h=B0(id,x);if(isGuest()||NOEXT)return h;const op=S.gx.has('tog:nq:'+id);
  return ohneNeu(h).replace('Noch keine Abfrage.','Noch keine Teilnahme-Abfrage.')+`<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="nq:${id}" aria-expanded="${op}">${ic('plus',16)}Neue Teilnahme</button>${op?`<div class="stack" style="margin-top:8px"><div class="field"><label for="rq-t-${id}">Überschrift</label><input type="text" id="rq-t-${id}" data-in="gen" value="${dv('rq-t-'+id)}" maxlength="120" placeholder="z. B. Vorbesprechung"></div>
   <div class="pkrow">${S.draft['rq-r-'+id]?'':pkBtn('rq-dt-'+id,'date',ic('cal',24),'Datum',dv('rq-dt-'+id))}${pkBtn('rq-z-'+id,'time',ic('clock',24)+PKARR('r'),'Beginn',dv('rq-z-'+id))}</div>${prjRep('rq',id)}${tnFelder('rq-m-'+id,'rq-j-'+id,'rq-h-'+id)}<div class="addrow"><button class="btn sm pri" data-act="rqadd" data-id="${id}">${ic('plus',16)}Teilnahme anlegen</button></div></div>`:''}</div>`}}
}
function tnFelder(mi,ma,hi){const v=k=>esc(S.draft[k]!==undefined?S.draft[k]:'');
  const f=(id,l,al)=>`<div class="field"><label for="${id}">${ic('users',16)}${l}</label><input type="number" min="1" inputmode="numeric" id="${id}" aria-label="${al}" data-in="gen" value="${v(id)}" placeholder="–"></div>`;
  return `<div class="meta tmmm">${f(mi,'Min','Zusagen mindestens')}${f(ma,'Max','Zusagen höchstens')}</div>${hinwFeld(hi,S.draft[hi])}`}

/* Von jeder Art höchstens ein leeres Formular: ist noch eins offen, springt die Kachel dorthin statt ein zweites anzulegen.
   f=1 setzt den Cursor ins Feld */
const tmZeig=(fid,f)=>setTimeout(()=>{const el=document.getElementById(fid);if(!el)return;const b=el.closest('.tmpnew,.tmtn')||el;
  if(f)el.focus({preventScroll:true});(f?el:b).scrollIntoView({block:f?'center':'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},40);
function tmLeer(art){if(!EIN_ON())return false;const g=k=>String(S.draft['tm-'+k]||'').trim(),hin=(fid,neu)=>{tmZeig(fid,!neu);if(!neu)toast('Bitte erst dieses Formular ausfüllen.');return !neu};
  if(art==='t'){const da=!!S.draft['tm-tn'];tmZeig('tm-tn-m',da);return da}
  if(art==='p'){const n=S.draft['tm-pn']||0,i=Array.from({length:n},(_,k)=>k).find(k=>!S.draft['tm-px-'+k]&&(!g('pq-'+k)||(S.draft['tm-po-'+k]!==undefined&&!g('po-'+k))));
    return i===undefined?hin('tm-pq-'+n,1):hin(g('pq-'+i)?'tm-po-'+i:'tm-pq-'+i)}
  if(art==='b'){const i=besTmKeys().find(k=>{const r=besRead('tm-bs'+k);return !r||typeof r==='string'});if(i===undefined)return hin('tm-bs'+(S.draft['tm-bn']||0)+'-q',1);
    const p='tm-bs'+i,j=Array.from({length:S.draft[p+'-n']||2},(_,k)=>k).find(k=>!S.draft[p+'-x'+k]);return hin(g('bs'+i+'-q')&&j!==undefined?p+'-e'+j:p+'-q')}
  const i=tmTdKeys().find(k=>!g('at-'+k));return i===undefined?hin('tm-at-'+(S.draft['tm-an']||0),1):hin('tm-at-'+i)}

/* ----- Aufgaben am Termin ----- */
const tmTdSee=t=>!!t&&!NOEXT&&(t.created_by===S.user||tmEdit(t));
const tmTdOf=t=>TMTD.filter(z=>z.termin_id===t.id).sort((a,b)=>String(a.datum).localeCompare(String(b.datum))||(a.sort||0)-(b.sort||0));
const tmTdKeys=()=>Array.from({length:S.draft['tm-an']||0},(_,i)=>i).filter(i=>!S.draft['tm-ax-'+i]);
/* Punkte je Aufgabe: termin_todos.punkte = [{t:Text,d:erledigt}]; Entwurf: tm-ap-<Aufgabe>-<Punkt> */
const tdPkt=z=>Array.isArray(z&&z.punkte)?z.punkte:[];
const tdPktN=z=>{const P=tdPkt(z);return P.length?P.filter(x=>x.d).length+'/'+P.length:''};
const tmTdPk=i=>Array.from({length:S.draft['tm-apn-'+i]||0},(_,j)=>j).filter(j=>!S.draft[`tm-apx-${i}-${j}`]);
const tmTdVal=i=>({id:S.draft['tm-aid-'+i]||'',title:String(S.draft['tm-at-'+i]||'').trim().slice(0,200),P:tmTdPk(i).map(j=>({t:String(S.draft[`tm-ap-${i}-${j}`]||'').trim().slice(0,200),o:S.draft[`tm-apo-${i}-${j}`]})).filter(x=>x.t)});
{const F0=tmFill;tmFill=function(t,d){F0(t,d);if(!t||!EIN_ON()||!tmTdSee(t))return;const L=tmTdOf(t);S.draft['tm-an']=L.length;
  L.forEach((z,i)=>{const P=tdPkt(z);Object.assign(S.draft,{['tm-aid-'+i]:z.id,['tm-at-'+i]:z.title,['tm-ad-'+i]:z.datum,['tm-apn-'+i]:P.length});P.forEach((x,j)=>{S.draft[`tm-ap-${i}-${j}`]=x.t;S.draft[`tm-apo-${i}-${j}`]=j})})}}
function tmTdForm(t){if(!EIN_ON())return '';const K=tmTdKeys();if(!K.length)return '';
  return `<div class="tmpnew tdnew stack"><div class="crow"><span class="tpill tdtp">${ic('calclock',16)}</span><b class="grow">Aufgaben</b></div>
  ${K.map(i=>`<div class="tdr"><input type="text" id="tm-at-${i}" data-in="gen" maxlength="200" value="${esc(S.draft['tm-at-'+i]||'')}" placeholder="z. B. Einkauf" aria-label="Aufgabe">${ib('tmtdrm','Aufgabe entfernen','x',{id:String(i),sm:1})}<label class="hint" for="tm-ad-${i}">Fällig am</label><input type="date" id="tm-ad-${i}" data-in="gen" value="${esc(S.draft['tm-ad-'+i]||'')}" aria-label="Fällig am">
   <div class="tdps">${tmTdPk(i).map(j=>`<div class="tdp"><span class="tdo" aria-hidden="true"></span><input type="text" id="tm-ap-${i}-${j}" data-in="gen" maxlength="200" value="${esc(S.draft[`tm-ap-${i}-${j}`]||'')}" placeholder="z. B. Getränke" aria-label="Punkt" enterkeyhint="next">${ib('tmtdprm','Punkt entfernen','x',{id:i+'-'+j,sm:1})}</div>`).join('')}<button class="btn sm ghost tdpb" data-act="tmtdpadd" data-id="${i}">${ic('plus',16)}Punkt</button></div></div>`).join('')}
  ${MOD_ON('termin_ohne_aufgaben')?'':`<button class="btn sm ghost" data-act="tmtdadd" style="align-self:flex-start">${ic('plus',16)}Aufgabe</button>`}<p class="hint" style="margin:0">Nur du und Admins sehen die Aufgaben und haken sie ab.</p></div>`}
const tmTdErr=()=>{if(!EIN_ON())return '';const x=tmTdKeys().map(tmTdVal).find(r=>!r.title&&(r.P.length||r.id));return x?'Bitte jeder Aufgabe einen Namen geben.':''};
async function tmTdSave(tid,d0,dx,edit){if(!EIN_ON())return;const v=Math.round((new Date(dx+'T12:00')-new Date(d0+'T12:00'))/864e5),K=tmTdKeys(),old=edit&&tmTdSee(edit)?tmTdOf(edit):[],neu=[];
  for(const [k,i] of K.entries()){const r=tmTdVal(i);if(!r.title)continue;const z=r.id&&old.find(x=>x.id===r.id),OP=tdPkt(z);if(r.id&&!z)continue;/*inzwischen gelöscht*/
    const punkte=r.P.map(x=>({t:x.t,d:!!(z&&x.o!==undefined&&OP[x.o]&&OP[x.o].d)})),row={title:r.title,datum:addDays(S.draft['tm-ad-'+i]||d0,v)/*Serie: gleicher Abstand zum Termin*/,sort:k,punkte};
    if(!z){neu.push({termin_id:tid,...row});continue}
    row.done=punkte.length?punkte.every(x=>x.d):!!z.done;
    if(row.title!==z.title||row.datum!==z.datum||row.sort!==(z.sort||0)||row.done!==!!z.done||JSON.stringify(punkte.map(x=>[x.t,x.d]))!==JSON.stringify(OP.map(x=>[x.t,!!x.d])))await DB.run(sb.from('termin_todos').update(row).eq('id',z.id))}
  const weg=Array.from({length:S.draft['tm-an']||0},(_,i)=>S.draft['tm-ax-'+i]&&S.draft['tm-aid-'+i]).filter(Boolean);
  if(edit&&weg.length)await DB.run(sb.from('termin_todos').delete().in('id',weg));
  if(neu.length)await DB.run(sb.from('termin_todos').insert(neu))}
const tmTdRow=z=>{const ov=!z.done&&z.datum<TODAY,P=tdPkt(z),dn='text-decoration:line-through;color:var(--text2)';return `<div class="trow2 ttrow"><label class="chk ttck"><input type="checkbox" data-chg="ttdone" data-tmtd="${z.id}" ${z.done?'checked':''} aria-label="${esc(z.title)} erledigt"></label><span class="grow"><span class="t" style="display:block;${z.done?dn:''}">${esc(z.title)}${P.length?` <span class="hint">${tdPktN(z)}</span>`:''}</span></span><span class="pill${ov?' rot':' plain'}">${diff(z.datum)===0?'Heute':diff(z.datum)===1?'Morgen':esc(fmt(z.datum))}</span></div>${P.length?`<div class="tdpl">${P.map((x,j)=>`<label class="chk ttck tdpk"><input type="checkbox" data-chg="ttdone" data-tmtd="${z.id}" data-pk="${j}" ${x.d?'checked':''}><span style="${x.d?dn:''}">${esc(x.t)}</span></label>`).join('')}</div>`:''}`};
function tmTdCard(t){if(!EIN_ON()||!tmTdSee(t))return '';const L=tmTdOf(t);if(!L.length)return '';
  return `<div class="poll tdc"><div class="crow"><span class="tpill tdtp">${ic('calclock',16)}</span><b class="grow">Aufgaben</b><span class="pill plain">${L.filter(z=>z.done).length}/${L.length}</span></div>${L.map(tmTdRow).join('')}</div>`}
{const C0=tmCard;tmCard=function(t,o){const h=C0(t,o),x=tmTdCard(t);if(!x)return h;const i=h.lastIndexOf('</div>');return h.slice(0,i)+x+h.slice(i)}}
{const M0=mlItems;mlItems=function(){const L=M0();if(!EIN_ON()||NOEXT)return L;const n=L.length;
  TMTD.forEach(z=>{const t=TMS.find(x=>x.id===z.termin_id);if(!t||t.created_by!==S.user)return;L.push({k:'td'+z.id,d:z.datum,tm:'',ty:'Termin-Aufgabe',t:z.title,p:(tdPktN(z)?tdPktN(z)+' Punkte · ':'')+t.title+', '+fmt(t.datum),tmid:t.id,done:!!z.done,over:!z.done&&z.datum<TODAY})});
  return L.length===n?L:L.sort((a,b)=>(a.d+(a.tm||'99')).localeCompare(b.d+(b.tm||'99')))}}
document.addEventListener('change',async e=>{const id=e.target.dataset&&e.target.dataset.tmtd;if(!id)return;e.stopPropagation();const on=e.target.checked,z=TMTD.find(x=>x.id===id),j=e.target.dataset.pk;
  /*Punkt: alle abgehakt = Aufgabe erledigt; Haken an der Aufgabe gilt für alle Punkte*/
  const punkte=tdPkt(z).map((x,k)=>({t:x.t,d:j===undefined||k===+j?on:!!x.d})),done=punkte.length?punkte.every(x=>x.d):on;
  try{await DB.run(sb.from('termin_todos').update(punkte.length?{done,punkte}:{done}).eq('id',id))}catch(err){toast(String(err.message||err))}
  await sync();if(done)toast('Erledigt. Helau!');render()},true);
/* Enter im Punkt legt den nächsten an */
document.addEventListener('keydown',e=>{const m=e.key==='Enter'&&/^tm-ap-(\d+)-\d+$/.exec(e.target.id||'');if(!m)return;e.preventDefault();if(!e.target.value.trim())return;const b=document.querySelector(`[data-act="tmtdpadd"][data-id="${m[1]}"]`);if(b)b.click()});
/* liefert true, wenn erledigt */
function tmTdAct(a,id){
  switch(a.dataset.act){
    case 'tmtdadd':{if(tmLeer('a'))return true;const n=S.draft['tm-an']||0;S.draft['tm-an']=n+1;S.draft['tm-ad-'+n]=S.draft['tm-d']||TODAY;return true}
    case 'tmtdrm':{const T=S.draft['tm-at-'+id];if(S.draft['tm-aid-'+id]&&!confirm(`Aufgabe „${T}“ entfernen? Sie wird beim Speichern gelöscht.`))return true;S.draft['tm-ax-'+id]=1;return true}
    case 'tmtdpadd':{const l=tmTdPk(id).find(j=>!String(S.draft[`tm-ap-${id}-${j}`]||'').trim());if(l!==undefined){tmZeig(`tm-ap-${id}-${l}`,1);return true}
      const n=S.draft['tm-apn-'+id]||0;S.draft['tm-apn-'+id]=n+1;tmZeig(`tm-ap-${id}-${n}`,1);return true}
    case 'tmtdprm':S.draft['tm-apx-'+id]=1;return true;
  }
  return false}

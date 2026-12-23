/* ---------- M268 Besetzung: eigener Abfragetyp in Projekt und +Termin ----------
   Daten: polls/termin_polls mit art='besetzung', Einträge = poll_options/termin_options mit min_n/max_n.
   Jede Person meldet sich nur einmal (ein Eintrag je Besetzung), kein Nein.
   Über der Höchstzahl geht es trotzdem, wer zu viel ist, steht rot.
   Mindestzahl nicht erreicht: Erinnerung an die Projektleitung, bei Terminen an den Ersteller (SQL 76, 18 Uhr, Nachtruhe gilt). */
const BES_ON=()=>MOD_ON('besetzung');
const isBes=q=>!!q&&q.art==='besetzung';
ICON.seat='<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.5h18M3 15h18"/><circle cx="7" cy="12.2" r="1.1" fill="currentColor" stroke="none"/><circle cx="7" cy="17.6" r="1.1" fill="currentColor" stroke="none"/><path d="M10.5 12.2h6.5M10.5 17.6h4"/>';
if(BES_ON()){
  MC.besetzung=['#FDE8EF','#7A1846','#C2185B'];MODKEY.bes='besetzung';SECIC.bes='seat';SECIC.besetzung='seat';SECMC.bes='besetzung';SECMC.besetzung='besetzung';
  if(!MODS.some(m=>m[0]==='besetzung')){const i=MODS.findIndex(m=>m[0]==='polls');MODS.splice(i<0?MODS.length:i+1,0,['besetzung','Besetzung'])}
  if(typeof DKMOD==='object')DKMOD.besetzung='Besetzung';
  if(typeof NP_MI==='object'){NP_MI.besetzung='seat';NP_ML.besetzung='Besetzung';NP_MQ.besetzung='Welche Plätze sind zu besetzen?';if(MOD_ON('besetzung_schritt')&&typeof NP_TOG==='object')NP_TOG.besetzung='nb'/*M270*/}
  if(typeof ANF_J==='object'){ANF_J.Besetzung='bes';ANF_K.bes=['Besetzung','seat']}
  if(typeof ML_TY==='object')ML_TY.Besetzung='Besetzung';
}
const besLbl=(mn,mx)=>mn&&mx?(mn===mx?`${mn} ${mn===1?'Person':'Personen'}`:`${mn}–${mx} Personen`):mx?`bis ${mx} ${mx===1?'Person':'Personen'}`:mn?`mind. ${mn} ${mn===1?'Person':'Personen'}`:'';
/* Eine Besetzung zeichnen. t: true = Termin. can: darf sich melden. may: darf schließen/löschen. lead: sieht Hinweis zur Erinnerung */
function besCard(q,t,o={}){
  const os=(t?TMO:OPTS).filter(x=>x.poll_id===q.id).sort((a,b)=>(a.sort||0)-(b.sort||0)),vs=(t?TMV:VOTES).filter(v=>v.poll_id===q.id);
  const n=new Set(vs.map(v=>v.user_id)).size,can=o.can&&!q.closed&&!NOEXT,low=[];
  const rows=os.map(x=>{const ov=vs.filter(v=>v.option_id===x.id).sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||''))),c=ov.length,mine=ov.some(v=>v.user_id===S.user);
    /*M269 Eingeteilte ohne Bestätigung halten den Platz (Max), zählen nicht für Min*/const DZ=typeof DZ_ON==='function'&&DZ_ON(),cOk=DZ?ov.filter(v=>v.bestaetigt!==false).length:c;
    const mn=x.min_n||0,mx=x.max_n||0,ziel=mx||mn,pc=ziel?Math.min(100,Math.round(c/ziel*100)):0,st=mx&&c>mx?'over':mn&&cOk<mn?'low':c?'ok':'';
    if(mn&&cOk<mn)low.push(`${x.text} (${cOk}/${mn})`);
    const nm=ov.map((v,i)=>{if(DZ&&v.bestaetigt===false)return '';const p=uid(v.user_id),ov2=mx&&i>=mx;return `<span class="bsp${ov2?' over':''}${v.user_id===S.user?' me':''}"${ov2?' title="Über der Höchstzahl"':''}>${v.user_id===S.user?'Du':esc(p?p.name:'?')}</span>`}).join('');
    return `<div class="bsr ${st}"><button class="opt bso" data-act="besvote" data-id="${x.id}" data-v="${t?'t':'p'}" aria-pressed="${mine}" ${can?'':'disabled'} aria-label="${esc(x.text)}, ${c} gemeldet${mine?', du bist gemeldet':''}"><i style="width:${pc}%"></i><span class="ol">${esc(x.text)}${besLbl(mn,mx)?`<small class="bsl">${besLbl(mn,mx)}</small>`:''}</span><span class="on">${c}${mx?`<small>/${mx}</small>`:''}</span></button>`
      +(cOk||(mn&&cOk<mn)?`<div class="bsn">${nm}${mn&&cOk<mn?`<span class="bsf">noch ${mn-cOk} ${mn-cOk===1?'fehlt':'fehlen'}</span>`:''}</div>`:'')+(DZ?dzBes(t?'tbes':'bes',x.id,q):'')/*M269*/+`</div>`}).join('');
  const mine=vs.find(v=>v.user_id===S.user);
  const head=`<div class="crow"><span class="tpill bstp" title="Besetzung">${ic('seat',16)}</span><b class="grow">${esc(q.question)}</b><span class="pill plain" title="Gemeldet">${zsym()}${n}${q.closed?' · zu':''}</span></div>`;
  const tip=can?`<p class="hint bsh">${mine?'Antippen wechselt den Platz, nochmal antippen meldet dich ab.':'Tippe auf den Platz, den du übernimmst. Du kannst dich nur einmal melden.'}</p>`:'';
  const warn=o.lead&&low.length&&!q.closed?`<div class="bsw">${ic('bell',16)}<span>Mindestzahl fehlt: ${esc(low.join(', '))}. ${t?'Wer den Termin angelegt hat, bekommt am Tag vorher um 18 Uhr eine Erinnerung.':'Die Projektleitung bekommt am Tag vorher um 18 Uhr eine Erinnerung.'}</span></div>`:'';
  return `<div class="poll bes${t?' tmpoll':''}">${o.mv||''}${head}${tip}${rows}${warn}${o.foot||''}</div>`;
}
/* Projekt-Abschnitt Besetzung */
function besBody(id,only){
  const l=POLLS.filter(q=>q.project_id===id&&isBes(q)&&(!only||only.has(q.id))).sort(SRT.poll),x=node(id),rt=rootOf(id);
  const one=q=>{const may=pollMay(q);return besCard(q,false,{can:!isGuest(),lead:isLead(rt)||may,
    foot:may||(MOD_ON('weniger')&&canStatus(x))?`<div class="addrow"><button class="btn sm" data-act="pollclose" data-id="${q.id}">${q.closed?'Wieder öffnen':'Schließen'}</button>${may?`<button class="btn sm ghost" data-act="polldel" data-id="${q.id}">Löschen</button>`:''}</div>`:''})};
  if(only)return l.length?l.map(one).join(''):'<p class="hint">Diese Besetzung gibt es nicht mehr.</p>';
  const op=S.gx.has('tog:nb:'+id);
  return (l.length?l.map(one).join(''):'<p class="hint xh">Noch keine Besetzung.</p>')+
   (x&&!x.arch&&!isGuest()?`<div class="newpoll"><button class="btn sm" data-act="xtog" data-id="nb:${id}" aria-expanded="${op}">${ic('plus',16)}Neue Besetzung</button>${op?`<div class="stack" style="margin-top:8px">${besEd('bs-'+id)}<button class="btn sm pri" data-act="besadd" data-id="${id}" style="align-self:flex-start">Besetzung starten</button></div>`:''}</div>`:'');
}
/* Eingabe: Frage + Einträge untereinander, je Eintrag Min/Max */
function besEd(p){
  const d=k=>S.draft[p+k]!==undefined?S.draft[p+k]:'',n=S.draft[p+'-n']||3;
  return `<div class="bsed stack"><input type="text" id="${p}-q" data-in="gen" maxlength="200" value="${esc(d('-q'))}" placeholder="Frage, z. B. Wer hilft wo?" aria-label="Frage">
  <div class="bseh"><span class="lbl grow">Plätze</span><span class="lbl bsc">Min</span><span class="lbl bsc">Max</span><span class="bsx"></span></div>
  ${Array.from({length:n},(_,j)=>S.draft[p+'-x'+j]?'':`<div class="bser"><input type="text" id="${p}-e${j}" data-in="gen" maxlength="120" value="${esc(d('-e'+j))}" placeholder="${['z. B. Kasse','z. B. Theke','z. B. Garderobe'][j]||'Platz'}" aria-label="Platz ${j+1}"><input type="number" min="0" inputmode="numeric" id="${p}-mn${j}" data-in="gen" value="${esc(d('-mn'+j))}" placeholder="–" aria-label="Platz ${j+1} mindestens"><input type="number" min="1" inputmode="numeric" id="${p}-mx${j}" data-in="gen" value="${esc(d('-mx'+j))}" placeholder="–" aria-label="Platz ${j+1} höchstens">${ib('besrm','Platz entfernen','x',{id:p+'|'+j,sm:1})}</div>`).join('')}
  <button class="btn sm ghost" data-act="besrow" data-id="${p}" style="align-self:flex-start">${ic('plus',16)}Platz</button>
  <p class="hint" style="margin:0">Leer = keine Grenze. Über Max kann man sich trotzdem melden, steht dann rot.</p></div>`;
}
/* Eingabe lesen: liefert {q,os:[{text,min_n,max_n}]} oder Fehlertext */
function besRead(p){
  const g=k=>{const el=document.getElementById(p+k);const v=el?el.value:S.draft[p+k];return v===undefined||v===null?'':String(v).trim()};
  const q=g('-q'),n=S.draft[p+'-n']||3,os=[],num=k=>{const x=parseInt(g(k),10);return x>0?x:null};
  for(let j=0;j<n;j++){if(S.draft[p+'-x'+j])continue;const t=g('-e'+j);if(!t)continue;const mn=num('-mn'+j),mx=num('-mx'+j);
    if(mn&&mx&&mx<mn)return `„${t}“: Max ist kleiner als Min.`;os.push({text:t.slice(0,120),min_n:mn,max_n:mx})}
  if(!q&&!os.length)return null;
  if(!q)return 'Bitte eine Frage für die Besetzung eintragen.';
  if(!os.length)return `Besetzung „${q}“: bitte mindestens einen Platz eintragen.`;
  return {q:q.slice(0,200),os}}
const besClear=p=>Object.keys(S.draft).filter(k=>k.startsWith(p+'-')).forEach(k=>delete S.draft[k]);
/* +Termin: Besetzungen im Formular */
const besTmKeys=()=>Array.from({length:S.draft['tm-bn']||0},(_,i)=>i).filter(i=>!S.draft['tm-bx-'+i]);
function besTmForm(t){
  if(!BES_ON())return '';const old=t?TMP.filter(q=>q.termin_id===t.id&&isBes(q)):[];
  return old.map(q=>`<div class="tmpold"><span class="tpill bstp">${ic('seat',16)}</span><span class="grow">${esc(q.question)}<span class="hint"> · ${new Set(TMV.filter(z=>z.poll_id===q.id).map(z=>z.user_id)).size} gemeldet</span></span>${ib('tmpdel','Besetzung löschen','trash',{id:q.id,sm:1})}</div>`).join('')
   +besTmKeys().map(i=>`<div class="tmpnew bsnew stack"><div class="crow"><span class="tpill bstp">${ic('seat',16)}</span><b class="grow">Besetzung</b>${ib('besrmtm','Besetzung entfernen','x',{id:String(i),sm:1})}</div>${besEd('tm-bs'+i)}</div>`).join('')}
function besTmErr(){if(!BES_ON())return '';for(const i of besTmKeys()){const r=besRead('tm-bs'+i);if(typeof r==='string')return r}return ''}
async function besTmSave(tid,s0){if(!BES_ON())return;let j=0;
  for(const i of besTmKeys()){const r=besRead('tm-bs'+i);if(!r||typeof r==='string')continue;const pid=crypto.randomUUID();
    await DB.run(sb.from('termin_polls').insert({id:pid,termin_id:tid,question:r.q,multi:false,art:'besetzung',sort:(s0||0)+50+j++}));
    await DB.run(sb.from('termin_options').insert(r.os.map((o,k)=>({poll_id:pid,termin_id:tid,text:o.text,min_n:o.min_n,max_n:o.max_n,sort:k}))))}}
/* Meins: eigene Meldung als Zeile */
function besMeins(L,ok,pth,pD){if(!BES_ON())return;const u=S.user;
  POLLS.filter(q=>isBes(q)&&ok(q.project_id)).forEach(q=>{const v=VOTES.find(z=>z.poll_id===q.id&&z.user_id===u);if(!v)return;const o=OPTS.find(z=>z.id===v.option_id);
    L.push({k:'b'+q.id,bid:q.id,d:pD(q.project_id),tm:'',ty:'Besetzung',an:o?o.text:'',ok:1,t:q.question,p:pth(q.project_id,1),id:q.project_id,jump:'bes',done:!!q.closed})})}
/* Aktionen */
async function besAct(a,e,id,v){
  switch(a.dataset.act){
    case 'besrow':S.draft[id+'-n']=(S.draft[id+'-n']||3)+1;return true;
    case 'besrm':{const [p,j]=String(id).split('|');S.draft[p+'-x'+j]=1;return true}
    case 'bestmadd':S.draft['tm-bn']=(S.draft['tm-bn']||0)+1;return true;
    case 'besrmtm':S.draft['tm-bx-'+id]=1;besClear('tm-bs'+id);return true;
    case 'besadd':{const r=besRead('bs-'+id);if(!r){toast('Bitte eine Frage und mindestens einen Platz eintragen.');return true}if(typeof r==='string'){toast(r);return true}
      const pid=crypto.randomUUID();
      await DB.run(sb.from('polls').insert({id:pid,project_id:id,question:r.q,multi:false,art:'besetzung',sort:POLLS.filter(s=>s.project_id===id).reduce((m,s)=>Math.min(m,s.sort||0),0)-10}));
      await DB.run(sb.from('poll_options').insert(r.os.map((o,k)=>({poll_id:pid,text:o.text,min_n:o.min_n,max_n:o.max_n,sort:k}))));
      besClear('bs-'+id);S.gx.delete('tog:nb:'+id);await sync();toast('Besetzung gestartet');return true}
    case 'besvote':{const t=v==='t',OO=t?TMO:OPTS,VV=t?TMV:VOTES,tb=t?'termin_votes':'poll_votes',o=OO.find(z=>z.id===id);if(!o)return true;
      const mine=VV.some(z=>z.option_id===id&&z.user_id===S.user);
      try{if(mine)await DB.run(sb.from(tb).delete().eq('option_id',id).eq('user_id',S.user));
        else{for(const z of VV.filter(z=>z.poll_id===o.poll_id&&z.user_id===S.user))await DB.run(sb.from(tb).delete().eq('option_id',z.option_id).eq('user_id',S.user));
          await DB.run(sb.from(tb).insert({option_id:id,poll_id:o.poll_id,...(t?{termin_id:o.termin_id}:{}),user_id:S.user}))}}catch(err){toast(String(err.message))}
      await sync();
      if(!mine){const c=VV.filter(z=>z.option_id===id).length,mx=o.max_n||0;toast(mx&&c>mx?`Gemeldet für „${o.text}“, aber schon voll (${c}/${mx}). Du stehst rot.`:`Gemeldet für „${o.text}“`)}else toast('Abgemeldet');
      return true}
  }
  return false}
/* Projekt: Umfragen ohne Besetzungen zeichnen; Fenster aus Neues mit nur Besetzungen zeigt die Besetzung */
if(BES_ON()){const _pb=pollBody;pollBody=function(id){const all=POLLS;POLLS=all.filter(q=>!isBes(q));try{return _pb(id)}finally{POLLS=all}}}

/*M155 Offene Anfragen im Fenster: Tipp öffnet nur diesen Eintrag, Schließen nur über die Taste*/
const ANF_J={'Zu-/Absage':'rsvp','Umfrage':'poll','Schicht':'shift','Checkliste':'check','Frei':'frei','Vorschlag':'sug'};
function anfA(id,k,ids){return MOD_ON('anfrage_fenster')&&k!=='check'?`data-act="anf" data-id="${id}" data-k="${k}" data-v="${esc(ids||'')}"`:`data-act="open" data-id="${id}"${k&&k!=='frei'&&k!=='sug'?` data-jump="${k}"`:''}`}
function anfR(r){return anfA(r.n,ANF_J[r.k]||'',r.i||'')}
const ANF_K={shift:['Dienst','clock'],rsvp:['Zu-/Absage','users'],poll:['Umfrage','list'],frei:['Freie Aufgabe','clip'],sug:['Vorschlag','note']};
function anfModal(){
  const m=S.modal.anf,x=node(m.n);if(!x)return '';
  const ids=new Set(String(m.v||'').split(',').filter(Boolean));
  const only=(get,set,f,fn)=>{const a=get();set(a.filter(f));try{return fn()}finally{set(a)}};
  const keep=z=>z.project_id!==x.id||!ids.size||ids.has(z.id);
  const PK=typeof pbKopf==='function'?pbKopf(m,ids):{t:x.title,one:null};/*M274*/let b='',t=PK.t;
  if(m.k==='shift')b=only(()=>SHIFTS,v=>{SHIFTS=v},keep,()=>shiftBody(x.id));
  else if(m.k==='rsvp')b=only(()=>RQS,v=>{RQS=v},keep,()=>rsvpBody(x.id,x));
  else if(m.k==='bes'&&typeof besBody==='function')b=besBody(x.id,ids.size?ids:null);/*M268*/
  else if(m.k==='poll')b=only(()=>POLLS,v=>{POLLS=v},keep,()=>pollBody(x.id));
  else if(m.k==='sug')b=sugCard(x.id)||'<p class="hint">Der Vorschlag ist erledigt.</p>';
  else if(m.k==='frei'){const own=x.owners.includes(S.user);
    b=`${x.desc?`<p class="mldesc">${esc(x.desc)}</p>`:''}${x.wish?`<p class="hint" style="margin:0 0 8px">${esc(x.wish)}</p>`:''}<div class="crow">${duePill(x)}</div>`+
      (own?'<p class="hint">Du bist jetzt verantwortlich.</p>':x.owners.length?'<p class="hint">Die Aufgabe ist schon besetzt.</p>':hidSet().has(x.id)?'<p class="hint">Ausgeblendet.</p>':`<div class="crow" style="margin-top:8px"><button class="btn sm pri" data-act="own" data-id="${x.id}">Ich übernehme</button><button class="btn sm" data-act="nohide" data-id="${x.id}">Nichts für mich</button></div>`)}
  if(PK.one&&m.k==='shift')b=pbShift(b,PK.one);const pz=typeof pbZeile==='function'?pbZeile(m):'';
  const path=PB_ON()?'':anc(x.id).slice(0,-1).map(a=>a.title).join(' › ');
  const dl=MOD_ON('anfrage_1h')?anfDate(m,x):'';
  if(MOD_ON('fenster_einheit')){const K=ANF_K[m.k]||['Eintrag','users'];/*M171 einheitlich: Kopf und Fuß fest, Inhalt scrollt*/
    return `<div class="scrim anfs"><div class="modal anfm anfe${PK.one?' anf1':''}" role="dialog" aria-modal="true" aria-labelledby="mt"><div class="anfh">${MOD_ON('fenster_ruhig')?'':ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<p class="anfk">${ic(K[1],15)}<span>${K[0]}</span></p><h2 id="mt">${esc(t)}</h2>${path?`<p class="hint anfp">${esc(path)}</p>`:''}${pz}${dl?`<p class="anfd">${ic('cal',16)}<span>${esc(dl)}</span></p>`:''}</div><div class="anfb">${b}</div><div class="anff"><button class="btn pri" data-act="closemodal">Schließen</button></div></div></div>`}
  return `<div class="scrim anfs"><div class="modal anfm" role="dialog" aria-modal="true" aria-labelledby="mt">${MOD_ON('fenster_ruhig')?'':ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<h2 id="mt">${esc(t)}</h2>${path?`<p class="hint anfp">${esc(path)}</p>`:''}${dl?`<p class="anfd">${ic('cal',16)}<span>${esc(dl)}</span></p>`:''}<div class="anfb">${b}</div><div class="crow" style="justify-content:flex-end;margin-top:12px"><button class="btn pri" data-act="closemodal">Schließen</button></div></div></div>`;
}

/*M161 Datum im Fenster; beantwortete Anfragen bleiben 1 Stunde in Aktuell*/
let ANF_KEEP=false;
function anfRecent(t){return ANF_KEEP&&MOD_ON('anfrage_1h')&&!!t&&(Date.now()-new Date(t).getTime())<36e5}
if(typeof VIEWS==='object'){const t0=VIEWS.today;VIEWS.today=function(){ANF_KEEP=true;try{return t0()}finally{ANF_KEEP=false}}}
function anfDate(m,x){
  const ids=String(m.v||'').split(',').filter(Boolean),z=t=>t?String(t).replace(/ Uhr$/,'')+' Uhr':'';
  const one=(d,t)=>[d?rqDay(d):'',t?z(t):''].filter(Boolean).join(', ');
  if(MOD_ON('fenster_einheit')&&(m.k==='shift'||m.k==='rsvp')){/*M171 gleiche Daten einmal, Serie kurz*/
    const L=m.k==='shift'?SHIFTS.filter(s=>ids.includes(s.id)).map(s=>({d:s.datum||'',t:s.zeit||''})):RQS.filter(q=>ids.includes(q.id)).map(q=>({d:rqD(q),t:RQT()&&q.zeit?q.zeit:''}));
    if(!L.length)return '';const D=[...new Set(L.map(e=>e.d).filter(Boolean))].sort(),T=[...new Set(L.map(e=>e.t).filter(Boolean))],tt=T.length===1?z(T[0]):'';
    if(D.length<2)return one(D[0]||x.start||x.due||'',T.length===1?T[0]:'');
    return '';/*M171b Bernd 04.12.: bei Serien keine Datumszeile, die Daten stehen in der Liste*/
    const kd=d=>{const q=new Date(d+'T12:00');return String(q.getDate()).padStart(2,'0')+'.'+String(q.getMonth()+1).padStart(2,'0')+'.'+q.getFullYear()};
    return [D.length+' Termine',kd(D[0])+' – '+kd(D[D.length-1]),tt].filter(Boolean).join(' · ')}
  if(m.k==='shift'){const L=SHIFTS.filter(s=>ids.includes(s.id)).sort((a,b)=>String(a.datum||'').localeCompare(String(b.datum||'')));if(!L.length)return '';
    const d0=L[0].datum||x.start||x.due||'';return L.length>1?L.map(s=>s.datum?rqDay(s.datum):'').filter(Boolean).join(' · ')+(L[0].zeit?', '+z(L[0].zeit):''):one(d0,L[0].zeit)}
  if(m.k==='rsvp'){const L=RQS.filter(q=>ids.includes(q.id));if(!L.length)return '';const t=q=>RQT()&&q.zeit?q.zeit:'';
    return L.length>1?L.map(q=>rqD(q)?rqDay(rqD(q)):'').filter(Boolean).join(' · ')+(t(L[0])?', '+z(t(L[0])):''):one(rqD(L[0])||x.start||x.due||'',t(L[0]))}
  const r=rootOf(x.id),d=x.start||x.due||(r&&(r.start||r.due))||'';const y=x.start||x.due?x:r;return !d?'':(y.start&&y.due&&y.start!==y.due?rangeText(y):rqDay(d));
}
function anfAns(k,ids){const u=S.user,I=new Set(ids);
  if(k==='shift'){if(SIGNUPS.some(z=>I.has(z.shift_id)&&z.user_id===u))return 'Eingetragen';if(NOS.some(z=>I.has(z.shift_id)&&z.user_id===u))return 'Nein';return ''}
  if(k==='rsvp'){const r=RSVPS.find(z=>I.has(z.query_id)&&z.user_id===u);return r?({ja:'Ja',vielleicht:'Vielleicht',nein:'Nein'})[r.answer]||r.answer:''}
  if(k==='poll'){const v=new Set(VOTES.filter(z=>I.has(z.poll_id)&&z.user_id===u).map(z=>z.option_id));return OPTS.filter(o=>v.has(o.id)).sort((a,b)=>(a.sort||0)-(b.sort||0)).map(o=>o.text).join(', ')}
  return ''}
function enhanceAnf(root){
  if(!MOD_ON('anfrage_1h')||S.view!=='today')return;
  root.querySelectorAll('[data-act=anf]').forEach(b=>{const a=anfAns(b.dataset.k,String(b.dataset.v||'').split(',').filter(Boolean));if(!a)return;
    const row=b.classList.contains('trow2')?b:(b.closest('.trow2')||b);row.classList.add('anfdone');
    const t=b.querySelector('.t');if(t&&!b.querySelector('.mkans'))t.insertAdjacentHTML('afterend',`<span class="mkans" style="display:block">${esc(a)}</span>`);
    if(MOD_ON('neues_grau')&&/^nein\b/i.test(a.trim()))row.classList.add('anfnein');/*M200*/
    if(!MOD_ON('ohne_kreise')&&!row.querySelector('.mlok'))row.insertAdjacentHTML('beforeend',`<span class="mlok" title="Beantwortet" aria-label="Beantwortet">${ic('check',16)}</span>`)})}

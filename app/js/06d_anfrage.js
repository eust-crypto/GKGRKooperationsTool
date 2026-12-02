/*M155 Offene Anfragen im Fenster: Tipp öffnet nur diesen Eintrag, Schließen nur über die Taste*/
const ANF_J={'Zu-/Absage':'rsvp','Umfrage':'poll','Schicht':'shift','Checkliste':'check','Frei':'frei','Vorschlag':'sug'};
function anfA(id,k,ids){return MOD_ON('anfrage_fenster')&&k!=='check'?`data-act="anf" data-id="${id}" data-k="${k}" data-v="${esc(ids||'')}"`:`data-act="open" data-id="${id}"${k&&k!=='frei'&&k!=='sug'?` data-jump="${k}"`:''}`}
function anfR(r){return anfA(r.n,ANF_J[r.k]||'',r.i||'')}
function anfModal(){
  const m=S.modal.anf,x=node(m.n);if(!x)return '';
  const ids=new Set(String(m.v||'').split(',').filter(Boolean));
  const only=(get,set,f,fn)=>{const a=get();set(a.filter(f));try{return fn()}finally{set(a)}};
  const keep=z=>z.project_id!==x.id||!ids.size||ids.has(z.id);
  let b='',t=x.title;
  if(m.k==='shift')b=only(()=>SHIFTS,v=>{SHIFTS=v},keep,()=>shiftBody(x.id));
  else if(m.k==='rsvp')b=only(()=>RQS,v=>{RQS=v},keep,()=>rsvpBody(x.id,x));
  else if(m.k==='poll')b=only(()=>POLLS,v=>{POLLS=v},keep,()=>pollBody(x.id));
  else if(m.k==='sug')b=sugCard(x.id)||'<p class="hint">Der Vorschlag ist erledigt.</p>';
  else if(m.k==='frei'){const own=x.owners.includes(S.user);
    b=`${x.desc?`<p class="mldesc">${esc(x.desc)}</p>`:''}${x.wish?`<p class="hint" style="margin:0 0 8px">${esc(x.wish)}</p>`:''}<div class="crow">${duePill(x)}</div>`+
      (own?'<p class="hint">Du bist jetzt verantwortlich.</p>':x.owners.length?'<p class="hint">Die Aufgabe ist schon besetzt.</p>':hidSet().has(x.id)?'<p class="hint">Ausgeblendet.</p>':`<div class="crow" style="margin-top:8px"><button class="btn sm pri" data-act="own" data-id="${x.id}">Ich übernehme</button><button class="btn sm" data-act="nohide" data-id="${x.id}">Nichts für mich</button></div>`)}
  const path=anc(x.id).slice(0,-1).map(a=>a.title).join(' › ');
  return `<div class="scrim anfs"><div class="modal anfm" role="dialog" aria-modal="true" aria-labelledby="mt">${MOD_ON('fenster_ruhig')?'':ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<h2 id="mt" class="mneu">${esc(t)}</h2>${path?`<p class="hint anfp">${esc(path)}</p>`:''}<div class="anfb">${b}</div><div class="crow" style="justify-content:flex-end;margin-top:12px"><button class="btn pri" data-act="closemodal">Schließen</button></div></div></div>`;
}

/* ---------- M126 Vereinskalender: Termine ohne Tiefe, optional mit Umfrage, CSV für Excel ---------- */
ICON.tm='<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M12 13.2l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z"/>';
ICON.pin='<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
let TMS=[],TMG=[],TMO=[],TMV=[];
const TM_ON=()=>MOD_ON('vereinskalender');
const TMC=['#FCE4E5','#7a1015','#ed1c24'];
{const L0=DB.load;DB.load=async function(){const d=await L0.call(DB);
  if(TM_ON()){const r=await Promise.all(['termine','termin_groups','termin_options','termin_votes'].map(n=>sb.from(n).select('*').then(x=>x,()=>({error:1}))));d.tm=r.map(x=>x.error||!x.data?[]:x.data)}
  return d}}
{const A0=apply;apply=function(d){A0(d);const t=d.tm||[[],[],[],[]];TMS=t[0];TMG=t[1];TMO=t[2];TMV=t[3]}}

const tmGrp=t=>TMG.filter(g=>g.termin_id===t.id).map(g=>g.group_id).filter(g=>GROUPS.some(x=>x.id===g));
// Für wen: ohne Gruppe alle aktiven Mitglieder außer Gästen, sonst nur die Mitglieder der Gruppen.
const tmFor=(t,u=S.user)=>{const p=uid(u);if(!p||p.status!=='active')return false;const gs=tmGrp(t);if(!gs.length)return p.role!=='gast';return gs.some(g=>GMEM.some(m=>m.group_id===g&&m.user_id===u))};
const tmSee=t=>tmFor(t)||t.created_by===S.user||isAdm()||isVor();
const tmNew=()=>TM_ON()&&canRoot()&&!NOEXT;
const tmEdit=t=>tmNew()&&(isAdm()||isVor()||t.created_by===S.user);
const tmAll=()=>TMS.filter(tmSee).sort((a,b)=>(a.datum+(a.beginn||'')).localeCompare(b.datum+(b.beginn||'')));
const tmOn=d=>TM_ON()?tmAll().filter(t=>t.datum===d):[];
const hm=v=>v?String(v).slice(0,5):'';
const tmZeit=t=>t.beginn?hm(t.beginn)+(t.ende?'–'+hm(t.ende):'')+' Uhr':'';
const tmWd=d=>new Date(d+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'});
const tmGn=t=>{const g=tmGrp(t).map(id=>(GROUPS.find(x=>x.id===id)||{}).name).filter(Boolean);return g.length?g.join(', '):'Alle'};
// Offene Umfragen für mich: Termin ab heute, Umfrage offen, ich habe noch nicht abgestimmt.
const tmOpen=()=>!TM_ON()||NOEXT?[]:TMS.filter(t=>t.umfrage&&!t.closed&&t.datum>=TODAY&&tmFor(t)&&!TMV.some(v=>v.termin_id===t.id&&v.user_id===S.user)).sort((a,b)=>a.datum.localeCompare(b.datum));

function tmPoll(t){
  const os=TMO.filter(o=>o.termin_id===t.id).sort((a,b)=>a.sort-b.sort),vs=TMV.filter(v=>v.termin_id===t.id),voters=new Set(vs.map(v=>v.user_id)).size,can=tmFor(t)&&!t.closed&&!NOEXT;
  return `<div class="poll tmpoll"><div class="crow"><span class="tpill" title="Umfrage">${tIc('Umfrage',16)}</span><b class="grow">${esc(t.umfrage)}</b><span class="pill plain" title="${t.multi?'Mehrfachauswahl':'Eine Antwort'}">${voters}${t.closed?' · zu':''}</span></div>
  ${os.map(o=>{const ov=vs.filter(v=>v.option_id===o.id),mine=ov.some(v=>v.user_id===S.user),pc=voters?Math.round(ov.length/voters*100):0;
    return `<button class="opt" data-act="tmvote" data-id="${o.id}" aria-pressed="${mine}" ${can?'':'disabled'}><i style="width:${pc}%"></i><span class="ol">${esc(o.text)}</span>${ov.length?`<span class="avs fit vv">${ov.map(v=>av(v.user_id)).join('')}</span>`:''}<span class="on">${ov.length}</span></button>`}).join('')}
  ${tmEdit(t)?`<div class="addrow"><button class="btn sm" data-act="tmclose" data-id="${t.id}">${t.closed?'Wieder öffnen':'Umfrage schließen'}</button></div>`:''}</div>`;
}
function tmCard(t,o={}){
  const meta=[o.d?tmWd(t.datum):'',tmZeit(t)].filter(Boolean).join(' · ');
  return `<div class="tmcard mneu"><div class="crow" style="gap:10px;align-items:flex-start"><span class="tpill tmic">${ic('tm',18)}</span><div class="grow" style="min-width:0"><b class="tmt">${esc(t.title)}</b>${meta?`<span class="tmd">${esc(meta)}</span>`:''}${t.ort?`<span class="tmd">${ic('pin',14)} ${esc(t.ort)}</span>`:''}<span class="tmp">Für: ${esc(tmGn(t))}</span></div>${tmEdit(t)?ib('tmedit','Termin bearbeiten','pencil',{id:t.id,sm:1}):''}</div>${t.beschreibung?`<p class="tmb">${esc(t.beschreibung)}</p>`:''}${t.umfrage?tmPoll(t):''}</div>`;
}
// Tageskarte im Meins-Kalender
function tmDay(d){
  if(!TM_ON())return '';const L=tmOn(d);
  return `${L.map(t=>tmCard(t)).join('')}${tmNew()?`<div class="addrow tmadd"><button class="btn sm pri mneu" data-act="tmnew" data-v="${d}">${ic('plus',16)}Termin anlegen</button></div>`:''}`;
}
// Nächste Termine unter dem Kalender, wenn kein Tag gewählt ist
function tmNext(){
  if(!TM_ON())return '';const L=tmAll().filter(t=>t.datum>=TODAY&&tmFor(t)).slice(0,3);if(!L.length)return '';
  return `<section class="card tmnext mneu"><h2 style="margin:0 0 6px">Nächste Termine</h2>${L.map(t=>`<button class="mkit" data-act="tmgo" data-v="${t.datum}"><span class="mkic tmic">${ic('tm',20)}</span><span class="grow"><span class="mkt">${esc(t.title)}</span><span class="mkd">${esc(tmWd(t.datum)+(t.beginn?' · '+tmZeit(t):''))}${t.ort?' · '+esc(t.ort):''}</span>${t.umfrage&&!t.closed&&!TMV.some(v=>v.termin_id===t.id&&v.user_id===S.user)?'<span class="mkp">Umfrage offen</span>':''}</span></button>`).join('')}</section>`;
}
// Abschnitt unter Aktuell: offene Umfragen zu Terminen, direkt abstimmen
function tmAkt(){
  const L=tmOpen();if(!L.length)return '';
  return `<section class="card mneu"><h2>Umfragen zu Terminen <span class="hint">${L.length}</span></h2>${L.slice(0,6).map(t=>`<div class="tmakt"><button class="tmakth" data-act="tmgo" data-v="${t.datum}"><span class="tpill tmic">${ic('tm',16)}</span><span class="grow"><b>${esc(t.title)}</b><span class="hint"> · ${esc(tmWd(t.datum))}${t.beginn?' · '+esc(tmZeit(t)):''}</span></span></button>${tmPoll(t)}</div>`).join('')}</section>`;
}
// Kopf des Meins-Kalenders: Liste aller Termine (Export/Import) für Admin, Vorstand, Projektleiter
const tmHeadBtn=()=>tmNew()?`<button class="btn sm mneu" data-act="tmlist" title="Alle Termine, Excel-Export und Import" aria-label="Alle Termine">${ic('tm',16)}</button>`:'';

/* ----- Formular ----- */
function tmForm(){
  const m=S.modal,t=m.tm==='new'?null:TMS.find(x=>x.id===m.tm),k=f=>'tm-'+f,v=f=>S.draft[k(f)]!==undefined?S.draft[k(f)]:'';
  const gsel=new Set(S.draft['tm-g']||[]),ups=!!S.draft['tm-u'];
  const gs=GROUPS.filter(g=>!g.is_all);
  return `<div class="scrim" data-act="closemodal"><div class="modal tmform" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">${t?'Termin bearbeiten':'Neuer Termin'}</h2>
  <div class="field"><label for="tm-t">Titel</label><input type="text" id="tm-t" data-in="gen" maxlength="120" value="${esc(v('t'))}" placeholder="z. B. Jahreshauptversammlung" autocomplete="off"></div>
  <div class="pkrow">${pkBtn('tm-d','date',ic('cal',24),'Datum',v('d'))}${pkBtn('tm-z1','time',ic('clock',24)+'<svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+PKAR.r+'</svg>','Beginn',v('z1'))}${pkBtn('tm-z2','time','<svg class="ic" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+PKAR.l+'</svg>'+ic('clock',24),'Ende',v('z2'))}</div>
  <div class="field"><label for="tm-o">Ort (optional)</label><input type="text" id="tm-o" data-in="gen" maxlength="120" value="${esc(v('o'))}" placeholder="z. B. Vereinsheim"></div>
  <div class="field"><label for="tm-b">Beschreibung (optional)</label><textarea id="tm-b" data-in="gen" rows="3" maxlength="1000">${esc(v('b'))}</textarea></div>
  <div class="field"><span class="lbl">Für wen?</span><div class="tmg" role="group" aria-label="Für wen">
    <button class="tmchip${gsel.size?'':' on'}" data-act="tmgrp" data-id="" aria-pressed="${!gsel.size}">Alle</button>${gs.map(g=>`<button class="tmchip${gsel.has(g.id)?' on':''}" data-act="tmgrp" data-id="${g.id}" aria-pressed="${gsel.has(g.id)}">${esc(g.name)}</button>`).join('')}</div>
    <span class="hint">${gsel.size?'Nur Mitglieder dieser Gruppen sehen den Termin.':'Alle Mitglieder sehen den Termin, Gäste nicht.'}</span></div>
  ${t&&t.umfrage?`<p class="hint" style="margin:0">Umfrage: „${esc(t.umfrage)}“. Antworten lassen sich nach dem Start nicht mehr ändern.</p>`:`<label class="chk"><input type="checkbox" id="tm-u" data-in="gen" data-act="tmu" ${ups?'checked':''}> Umfrage dazu anlegen</label>
  ${ups?`<div class="stack"><input type="text" id="tm-pq" data-in="gen" maxlength="200" value="${esc(v('pq'))}" placeholder="Frage, z. B. Kommst du mit zum Essen?" aria-label="Frage"><textarea id="tm-po" data-in="gen" rows="3" placeholder="Antworten, eine pro Zeile" aria-label="Antworten">${esc(v('po')||'Ja\nNein')}</textarea><label class="chk"><input type="checkbox" id="tm-pm" data-in="gen" ${S.draft['tm-pm']?'checked':''}> Mehrfachauswahl erlauben</label></div>`:''}`}
  <div class="crow" style="justify-content:space-between;margin-top:6px">${t?`<button class="btn ghost" data-act="tmdel" data-id="${t.id}">${ic('trash',16)}Löschen</button>`:'<span></span>'}<button class="btn pri" data-act="tmsave">${ic('check',16)}Speichern</button></div>
  </div></div>`;
}
function tmListModal(){
  const L=tmAll(),up=L.filter(t=>t.datum>=TODAY),old=L.length-up.length;
  return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt" style="max-width:640px">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">Termine <span class="hint">${up.length}</span></h2>
  <div class="addrow"><button class="btn sm pri" data-act="tmnew" data-v="${TODAY}">${ic('plus',16)}Neu</button><button class="btn sm" data-act="tmexp">${ic('down',16)}Excel-Export</button><label class="btn sm">${ic('up',16)}Excel-Import<input type="file" id="tm-imp" accept=".csv,text/csv" hidden></label></div>
  <div class="list" style="max-height:55vh;overflow:auto;margin-top:8px">${up.length?up.map(t=>tmCard(t,{d:1})).join(''):'<p class="empty">Keine kommenden Termine.</p>'}</div>
  <p class="hint" style="margin:0">Excel-Datei (CSV) mit den Spalten Datum, Beginn, Ende, Titel, Ort, Beschreibung, Gruppen. Mehrere Gruppen mit Komma trennen, leer heißt alle. Beim Import werden Termine mit gleichem Datum und Titel übersprungen.${old?` Vergangene Termine: ${old} (im Export enthalten).`:''}</p></div></div>`;
}

/* ----- CSV (Excel, deutsch: Semikolon, UTF-8 mit BOM) ----- */
const TMCOLS=['Datum','Beginn','Ende','Titel','Ort','Beschreibung','Gruppen'];
const csvQ=s=>{s=String(s==null?'':s);return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function tmCsv(L){const de=d=>d?d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4):'';
  return '﻿'+[TMCOLS.join(';')].concat(L.map(t=>[de(t.datum),hm(t.beginn),hm(t.ende),t.title,t.ort||'',t.beschreibung||'',tmGrp(t).length?tmGn(t):''].map(csvQ).join(';'))).join('\r\n')+'\r\n'}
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
  const ok=[],bad=[],dup=[];
  rows.slice(1).forEach((r,i)=>{const d=tmDate(get(r,'Datum')),t=get(r,'Titel').slice(0,120);if(!d||!t){bad.push(i+2);return}
    if(TMS.some(x=>x.datum===d&&x.title.trim().toLowerCase()===t.toLowerCase())||ok.some(x=>x.datum===d&&x.title.toLowerCase()===t.toLowerCase())){dup.push(t);return}
    const gn=get(r,'Gruppen').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean),gids=GROUPS.filter(g=>!g.is_all&&gn.includes(g.name.toLowerCase())).map(g=>g.id);
    ok.push({id:crypto.randomUUID(),datum:d,title:t,beginn:tmTime(get(r,'Beginn')),ende:tmTime(get(r,'Ende')),ort:get(r,'Ort').slice(0,120)||null,beschreibung:get(r,'Beschreibung').slice(0,1000)||null,_g:gids})});
  if(!ok.length){toast(`Nichts zu importieren.${bad.length?' Zeilen ohne Datum oder Titel: '+bad.join(', ')+'.':''}${dup.length?' Schon vorhanden: '+dup.length+'.':''}`);return}
  if(!confirm(`${ok.length} ${ok.length===1?'Termin':'Termine'} importieren?${dup.length?`\n${dup.length} schon vorhanden, werden übersprungen.`:''}${bad.length?`\nZeilen ohne Datum oder Titel werden übersprungen: ${bad.join(', ')}.`:''}`))return;
  await DB.run(sb.from('termine').insert(ok.map(({_g,...x})=>x)));
  const gr=ok.flatMap(x=>x._g.map(g=>({termin_id:x.id,group_id:g})));if(gr.length)await DB.run(sb.from('termin_groups').insert(gr));
  await sync();render();toast(`${ok.length} ${ok.length===1?'Termin':'Termine'} importiert`);
}
document.addEventListener('change',e=>{if(e.target.id==='tm-imp'&&e.target.files[0]){const f=e.target.files[0];e.target.value='';tmImport(f).catch(err=>{fail(err);render()})}});

/* ----- Aktionen ----- */
function tmFill(t,d){['t','d','z1','z2','o','b','pq','po','pm','u','g'].forEach(f=>delete S.draft['tm-'+f]);
  if(t)Object.assign(S.draft,{'tm-t':t.title,'tm-d':t.datum,'tm-z1':hm(t.beginn),'tm-z2':hm(t.ende),'tm-o':t.ort||'','tm-b':t.beschreibung||'','tm-g':tmGrp(t)});else S.draft['tm-d']=d||TODAY}
async function tmAct(a,e,id,v){
  switch(a.dataset.act){
    case 'tmnew':tmFill(null,v);S.modal={tm:'new',back:S.modal&&S.modal.tmlist?1:0};return true;
    case 'tmedit':tmFill(TMS.find(x=>x.id===id));S.modal={tm:id,back:S.modal&&S.modal.tmlist?1:0};return true;
    case 'tmlist':S.modal={tmlist:1};return true;
    case 'tmu':S.draft['tm-u']=a.checked;return true;
    case 'tmgrp':{const s=new Set(S.draft['tm-g']||[]);if(!id)s.clear();else s.has(id)?s.delete(id):s.add(id);S.draft['tm-g']=[...s];return true}
    case 'tmgo':{const d=new Date(v+'T12:00');S.view='meins';S.sel=null;S.mcal={y:d.getFullYear(),m:d.getMonth()};S.mday=v;S.modal=null;return true}
    case 'tmsave':{const g=f=>{const el=$('#tm-'+f);return el?(el.type==='checkbox'?el.checked:el.value.trim()):''};
      const t=g('t'),d=g('d'),z1=g('z1')||null,z2=g('z2')||null,edit=S.modal.tm!=='new'?TMS.find(x=>x.id===S.modal.tm):null;
      if(!t||!d){toast('Bitte Titel und Datum eintragen.');return true}
      if(z1&&z2&&z2<z1){toast('Das Ende liegt vor dem Beginn.');return true}
      const row={title:t.slice(0,120),datum:d,beginn:z1,ende:z2,ort:g('o')||null,beschreibung:g('b')||null};
      let pq='',po=[];if(!edit&&g('u')){pq=g('pq');po=g('po').split('\n').map(s=>s.trim()).filter(Boolean);if(!pq||po.length<2){toast('Bitte eine Frage und mindestens zwei Antworten eintragen.');return true}row.umfrage=pq.slice(0,200);row.multi=!!g('pm')}
      const tid=edit?edit.id:crypto.randomUUID();
      if(edit)await DB.run(sb.from('termine').update(row).eq('id',tid));else await DB.run(sb.from('termine').insert({id:tid,...row}));
      if(po.length)await DB.run(sb.from('termin_options').insert(po.map((tx,i)=>({termin_id:tid,text:tx.slice(0,120),sort:i}))));
      const want=new Set(S.draft['tm-g']||[]),have=new Set(edit?tmGrp(edit):[]);
      const add=[...want].filter(x=>!have.has(x)),rem=[...have].filter(x=>!want.has(x));
      if(rem.length)await DB.run(sb.from('termin_groups').delete().eq('termin_id',tid).in('group_id',rem));
      if(add.length)await DB.run(sb.from('termin_groups').insert(add.map(x=>({termin_id:tid,group_id:x}))));
      const back=S.modal.back;tmFill(null);S.modal=back?{tmlist:1}:null;S.mday=d;const dd=new Date(d+'T12:00');S.mcal={y:dd.getFullYear(),m:dd.getMonth()};
      await sync();toast(edit?'Termin gespeichert':'Termin angelegt');return true}
    case 'tmdel':{const t=TMS.find(x=>x.id===id);if(!t||!confirm(`Termin „${t.title}“ am ${fmt(t.datum)} löschen?`))return true;
      await DB.run(sb.from('termine').delete().eq('id',id));S.modal=S.modal&&S.modal.back?{tmlist:1}:null;await sync();toast('Termin gelöscht');return true}
    case 'tmvote':{const o=TMO.find(z=>z.id===id);if(!o)return true;const t=TMS.find(x=>x.id===o.termin_id),mine=TMV.some(z=>z.option_id===id&&z.user_id===S.user);
      try{if(mine)await DB.run(sb.from('termin_votes').delete().eq('option_id',id).eq('user_id',S.user));
        else{if(t&&!t.multi){const old=TMV.filter(z=>z.termin_id===t.id&&z.user_id===S.user);for(const z of old)await DB.run(sb.from('termin_votes').delete().eq('option_id',z.option_id).eq('user_id',S.user))}
          await DB.run(sb.from('termin_votes').insert({option_id:id,termin_id:o.termin_id,user_id:S.user}))}}catch(err){toast(String(err.message))}
      await sync();return true}
    case 'tmclose':{const t=TMS.find(x=>x.id===id);await DB.run(sb.from('termine').update({closed:!t.closed}).eq('id',id));await sync();return true}
    case 'tmexp':{const L=tmAll(),a2=document.createElement('a');a2.href=URL.createObjectURL(new Blob([tmCsv(L)],{type:'text/csv;charset=utf-8'}));a2.download=`Termine_${TODAY}.csv`;document.body.appendChild(a2);a2.click();setTimeout(()=>{URL.revokeObjectURL(a2.href);a2.remove()},1000);toast(`${L.length} Termine exportiert`);return true}
  }
  return false;
}

/* ---------- M93 Desktop-Dashboard für Projektleiter (nur ab 1000 px) ---------- */
ICON.dash='<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>';
const DK=()=>S.dash||(S.dash={mode:'neu',text:'',meta:{},start:'',due:'',vis:'offen',grp:[],tpl:'',err:'',mine:true});
const dkMeta=k=>{const d=DK();return d.meta[k]||(d.meta[k]={off:'',dir:'vor',own:[],mods:[]})};
const DKMOD={chat:'Chat',rsvp:'Zu-/Absage',shifts:'Dienste',checks:'Checkliste',polls:'Umfrage',feedback:'Rückmeldung'};

/* Eingerückte Liste lesen: erste Zeile = Veranstaltung, jede Einrückung = eine Ebene tiefer */
function dkParse(txt){
  const out=[],st=[],cnt={};
  String(txt||'').replace(/\t/g,'  ').split('\n').forEach(raw=>{
    const t=raw.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/,'').trim().slice(0,200);if(!t)return;
    if(!out.length){out.push({t,lv:0,p:-1,key:''});st.push({w:-1,i:0});return}
    const w=raw.match(/^ */)[0].length;
    while(st.length>1&&st[st.length-1].w>=w)st.pop();
    const par=st[st.length-1],pk=out[par.i].key;
    let key=(pk?pk+'›':'')+t;cnt[key]=(cnt[key]||0)+1;if(cnt[key]>1)key+='#'+cnt[key];
    out.push({t,lv:out[par.i].lv+1,p:par.i,key});st.push({w,i:out.length-1});
  });
  return out;
}
const dkWd=d=>{const z=new Date(d+'T12:00:00');return ['So','Mo','Di','Mi','Do','Fr','Sa'][z.getDay()]+', '+fmt(d)};
function dkDue(rd,m){
  if(m.off===''||m.off==null)return '<span class="hint">ohne Termin</span>';
  if(!rd)return '<span class="hint">Datum folgt</span>';
  const z=new Date(rd+'T12:00:00');z.setDate(z.getDate()+(m.dir==='nach'?1:-1)*Math.abs(Number(m.off)||0));const s=iso(z);
  return `<span class="hint${diff(s)<0?' dkred':''}">${esc(dkWd(s))}</span>`;
}

function dashView(){
  const d=DK();
  const head=`<div class="page-head ovhead"><div><h1>Dashboard</h1></div><div class="ovtools"><div class="seg" role="group" aria-label="Modus"><button data-act="dkmode" data-v="neu" aria-pressed="${d.mode==='neu'}">${ic('plus',18)}Projekterstellung</button><button data-act="dkmode" data-v="blick" aria-pressed="${d.mode==='blick'}">${ic('eye',18)}Projektbeobachtung</button></div></div></div>`;
  const body=!canRoot()?'<div class="card empty">Das Dashboard ist für Admin, Vorstand und Projektleiter.</div>':d.mode==='blick'?dkBlick():dkNeu();
  return `<div class="page"><div class="card empty dkmob">Das Dashboard gibt es nur am PC (Fenster ab 1000 px breit).</div><div class="dkwrap">${head}${body}</div></div>`;
}

/* ----- Modus Projekterstellung ----- */
function dkTplOpts(){
  const act=NODES.filter(x=>!x.parent).sort((a,b)=>a.title.localeCompare(b.title,'de'));
  const arc=ARCHR.filter(r=>canCopyArch(r)||isLead(r));
  const o=x=>`<option value="${x.id}" ${DK().tpl===x.id?'selected':''}>${esc(x.title)}${x.start||x.due?' · '+esc(rangeText0(x)):''}</option>`;
  return `<option value="">Leer beginnen</option>${act.length?`<optgroup label="Laufende Veranstaltungen">${act.map(o).join('')}</optgroup>`:''}${arc.length?`<optgroup label="Archiv">${arc.map(o).join('')}</optgroup>`:''}`;
}
function dkNeu(){
  const d=DK();
  return `<div class="dkgrid">
   <section class="card dkleft">
    <div class="field"><label for="dk-tpl">Vorlage</label><select id="dk-tpl" data-dk="tpl">${dkTplOpts()}</select><span class="hint">Übernimmt die Struktur, die Abstände und die Module. Termine rücken um ein Jahr weiter, Jahreszahlen im Titel auch.</span></div>
    <div class="field"><label for="dk-text">Struktur</label><textarea id="dk-text" rows="18" spellcheck="true" placeholder="Sitzung 2027&#10;  Saal&#10;    Bühne aufbauen&#10;    Tische stellen&#10;  Getränke&#10;    Theke besetzen">${esc(d.text)}</textarea>
    <span class="hint">Erste Zeile ist die Veranstaltung. Mit Tab (oder Leerzeichen) rückst du eine Ebene tiefer ein, mit Umschalt+Tab wieder zurück. Aufzählungszeichen werden entfernt.</span></div>
   </section>
   <section class="card dkright"><h2>Vorschau</h2><div id="dk-prev">${dkPrev()}</div></section></div>`;
}
function dkPrev(){
  const d=DK(),L=dkParse(d.text);
  if(!L.length)return '<p class="empty">Schreib links die Struktur, hier erscheint sie als Tabelle.</p>';
  const rd=d.start||d.due||'';
  const tr=L.map((l,i)=>{const m=dkMeta(l.key),k=esc(l.key);
    const date=i?`<div class="dkoff"><input type="number" min="0" max="3650" inputmode="numeric" data-dk="off" data-k="${k}" value="${esc(m.off)}" placeholder="–" aria-label="Abstand in Tagen"><select data-dk="dir" data-k="${k}" aria-label="Vor oder nach dem Start"><option value="vor" ${m.dir!=='nach'?'selected':''}>Tage vor</option><option value="nach" ${m.dir==='nach'?'selected':''}>Tage nach</option></select>${dkDue(rd,m)}</div>`
      :`<div class="dkoff"><input type="date" data-dk="start" value="${esc(d.start)}" aria-label="Von"><span class="hint">bis</span><input type="date" data-dk="due" value="${esc(d.due)}" aria-label="Bis"></div>`;
    const own=m.own.map(u=>`<button class="dkchip" data-act="dkunown" data-id="${k}" data-v="${u}" title="Entfernen" aria-label="${esc((uid(u)||{}).name||'')} entfernen">${esc(((uid(u)||{}).name||'?').split(' ')[0])} ${ic('x',12)}</button>`).join('')
      +`<select class="dkadd" data-dk="own" data-k="${k}" aria-label="Person hinzufügen"><option value="">+ Person</option>${USERS.filter(u=>!m.own.includes(u.id)).map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select>`;
    const mods=m.mods.filter(mk=>MC[mk]&&MODS.some(z=>z[0]===mk)).map(mk=>{const c=MC[mk];return `<button class="dkchip" data-act="dkmod" data-id="${k}" data-v="${mk}" style="background:${c[0]};color:${c[1]};border-color:${c[2]}" title="Modul entfernen" aria-label="${DKMOD[mk]} entfernen">${DKMOD[mk]} ${ic('x',12)}</button>`}).join('')
      +(MODS.some(([mk])=>!m.mods.includes(mk))?`<select class="dkadd" data-dk="mod" data-k="${k}" aria-label="Modul hinzufügen"><option value="">+ Modul</option>${MODS.filter(([mk])=>!m.mods.includes(mk)).map(([mk])=>`<option value="${mk}">${DKMOD[mk]||mk}</option>`).join('')}</select>`:'');
    return `<tr class="lv${Math.min(l.lv,3)}"><td class="dkt" style="padding-left:${14+l.lv*22}px"><span class="dktype">${typeOf(l.lv)}</span>${esc(l.t)}<div class="dkmods" role="group" aria-label="Module">${mods}</div></td><td>${date}</td><td><div class="dkown">${own}</div></td></tr>`}).join('');
  const n=[0,0,0];L.forEach(l=>n[Math.min(l.lv,2)]++);
  const sum=[n[0]+' Veranstaltung',n[1]?n[1]+(n[1]===1?' Aufgabe':' Aufgaben'):'',n[2]?n[2]+(n[2]===1?' Mikroaufgabe':' Mikroaufgaben'):''].filter(Boolean).join(', ');
  const grp=GROUPS.length?`<div class="field"><span class="lbl">Gruppen mit Zugriff</span><div class="checks">${GROUPS.map(g=>`<label><input type="checkbox" data-dk="grp" data-k="${g.id}" ${d.grp.includes(g.id)?'checked':''}>${esc(g.name)}</label>`).join('')}</div></div>`:'';
  return `<div class="dkroot"><div class="field"><label for="dk-vis">Sichtbarkeit</label><select id="dk-vis" data-dk="vis"><option value="offen" ${d.vis==='offen'?'selected':''}>Offen: alle sehen und bearbeiten</option><option value="geschlossen" ${d.vis==='geschlossen'?'selected':''}>Geschlossen: alle sehen Titel, Inhalt nur Mitglieder</option><option value="geheim" ${d.vis==='geheim'?'selected':''}>Geheim: nur Mitglieder sehen es</option></select></div>${grp}</div>
   <div class="tblwrap"><table class="dtable dkt-table"><thead><tr><th><span class="dkth">Titel und Module</span></th><th><span class="dkth">Termin</span></th><th><span class="dkth">Personen</span></th></tr></thead><tbody>${tr}</tbody></table></div>
   <p class="hint">Personen bei der Veranstaltung werden Mitglieder, sonst Verantwortliche, und bekommen eine Mitteilung. Termine darunter sind Abstände zum Start der Veranstaltung.</p>
   <div class="err" id="dk-err">${esc(d.err)}</div>
   <div class="crow dkfoot"><span class="hint">${esc(sum)}</span><span class="grow"></span><button class="btn" data-act="dkclear">Leeren</button><button class="btn pri" data-act="dkcreate">${ic('plus')}Alles anlegen</button></div>`;
}
function dkRefresh(){const p=$('#dk-prev');if(!p){render();return}const sc=$('#main').scrollTop;p.innerHTML=dkPrev();$('#main').scrollTop=sc}

function dkFromTpl(id){
  const d=DK(),x=node(id);if(!x)return;
  const yr=s=>s.replace(/\b(19|20)(\d\d)\b/g,(m0)=>String(+m0+1));
  const sh=s=>{if(!s)return '';const z=new Date(s+'T00:00:00');z.setFullYear(z.getFullYear()+1);return iso(z)};
  const rs=x.start||x.due,lines=[],meta={};
  const ord=p=>kids(p).filter(c=>!c.del).sort((a,b)=>a.sort-b.sort||String(a.cr).localeCompare(String(b.cr)));
  const walk=(c,lv,pk,cnt)=>{const t=lv?c.title:yr(c.title);lines.push('  '.repeat(lv)+t);
    let key='';if(lv){key=(pk?pk+'›':'')+t;cnt[key]=(cnt[key]||0)+1;if(cnt[key]>1)key+='#'+cnt[key];
      let off=c.off;if(off==null&&rs&&(c.due||c.start))off=Math.round((new Date((c.due||c.start)+'T00:00:00')-new Date(rs+'T00:00:00'))/864e5);
      meta[key]={off:off==null?'':String(Math.abs(off)),dir:off!=null&&off>0?'nach':'vor',own:[],mods:[...c.mods]}}
    else meta['']={off:'',dir:'vor',own:[],mods:[...c.mods]};
    ord(c.id).forEach(k=>walk(k,lv+1,key,cnt))};
  walk(x,0,'',{});
  Object.assign(d,{text:lines.join('\n'),meta,start:x.start&&x.due&&x.start!==x.due?sh(x.start):'',due:sh(x.due||x.start),vis:x.vis||'offen',grp:PGRP.filter(q=>q.project_id===x.id).map(q=>q.group_id),tpl:id,err:''});
  if(!d.due)d.start='';
}

async function dkCreate(){
  const d=DK(),L=dkParse(d.text),er=m=>{d.err=m;const e=$('#dk-err');if(e)e.textContent=m};
  if(!canRoot())return er('Veranstaltungen legen nur Admin, Vorstand und Projektleiter an.');
  if(!L.length)return er('Bitte schreib links mindestens den Titel der Veranstaltung.');
  if(S.busy)return;
  let st=d.start||null,due=d.due||null;
  if(st&&!due)due=st;if(st&&due&&st>due)due=st;if(st===due)st=null;
  const ids=L.map(()=>crypto.randomUUID()),srt={},okMods=new Set(MODS.map(m=>m[0]));
  const rows=L.map((l,i)=>{const m=dkMeta(l.key);
    const off=i&&m.off!==''&&m.off!=null?(m.dir==='nach'?1:-1)*Math.min(3650,Math.abs(Math.round(Number(m.off))||0)):null;
    srt[l.p]=(srt[l.p]||0)+10;
    return {id:ids[i],parent_id:i?ids[l.p]:null,title:l.t,visibility:d.vis,start_date:i?null:st,due_date:i?null:due,due_offset:off,status:'offen',modules:m.mods.filter(z=>okMods.has(z)),sort:i?srt[l.p]:0}});
  S.busy=true;
  try{
    await DB.addProjects([rows[0]]);
    if(rows.length>1)await DB.addProjects(rows.slice(1));
    const mem=[];L.forEach((l,i)=>dkMeta(l.key).own.forEach(u=>{if(uid(u))mem.push({project_id:ids[i],user_id:u,role:i?'verantwortlich':'mitglied'})}));
    await DB.addMembers(mem);
    if(d.grp.length)await DB.run(sb.from('project_groups').insert(d.grp.map(g=>({project_id:ids[0],group_id:g}))));
    await sync();if(await ensureLead(ids[0]))await sync();
  }finally{S.busy=false}
  S.dash=null;openNode(ids[0]);toast(`„${L[0].t}“ angelegt: ${rows.length} ${rows.length===1?'Eintrag':'Einträge'}`);
}

/* ----- Modus Projektbeobachtung ----- */
function dkBlick(){
  const d=DK(),all=NODES.filter(x=>!x.parent&&!x.arch),mineOf=r=>isLead(r)||memberOfRoot(r);
  const R=(d.mine?all.filter(mineOf):all).sort((a,b)=>(a.start||a.due||'9').localeCompare(b.start||b.due||'9'));
  const by=new Map(R.map(r=>[r.id,[]]));NODES.forEach(x=>{if(!x.parent)return;const r=rootOf(x.id);if(r&&by.has(r.id))by.get(r.id).push(x)});
  const OV=[],FR=[];let rsAll=0;
  const st=R.map(r=>{const D=by.get(r.id),lv=D.filter(isLeaf),done=lv.filter(x=>x.status==='erledigt').length;
    const ov=D.filter(x=>x.status!=='erledigt'&&x.due&&diff(x.due)<0),fr=lv.filter(x=>!x.owners.length&&x.status!=='erledigt');
    let rs=0;[r,...D].filter(x=>x.mods.has('rsvp')).forEach(x=>{const ppl=people(x.id);RQS.filter(q=>q.project_id===x.id).forEach(q=>{const ans=new Set(RSVPS.filter(z=>z.query_id===q.id).map(z=>z.user_id));ppl.forEach(u=>{if(!ans.has(u))rs++})})});
    OV.push(...ov);FR.push(...fr);rsAll+=rs;
    return {r,all:lv.length,done,ov:ov.length,fr:fr.length,rs}});
  const tile=(n,l,c)=>`<div class="card dktile${n&&c?' '+c:''}"><b>${n}</b><span>${l}</span></div>`;
  const pct=s=>s.all?Math.round(s.done/s.all*100):0;
  const num=(n,c)=>n?`<span class="pill ${c}">${n}</span>`:'<span class="hint">–</span>';
  const tr=st.map(s=>`<tr data-act="open" data-id="${s.r.id}"><td class="tt">${esc(s.r.title)} <span class="pill">${VISL[s.r.vis]}</span></td><td>${duePill(s.r)}</td><td><div class="dkbar" title="${s.done} von ${s.all} erledigt"><i style="width:${pct(s)}%"></i></div><span class="hint">${s.done}/${s.all}</span></td><td>${num(s.ov,'rot')}</td><td>${num(s.fr,'gelb')}</td><td>${num(s.rs,'blau')}</td><td>${s.r.leads.length?`<span class="avs">${s.r.leads.map(u=>av(u)).join('')}</span>`:'<span class="hint">–</span>'}</td></tr>`).join('');
  const lst=(L,empty)=>L.length?`<div class="list">${L.sort((a,b)=>(a.due||'9').localeCompare(b.due||'9')).slice(0,40).map(x=>row(x)).join('')}</div>`:`<p class="empty">${empty}</p>`;
  return `<div class="crow dkfilter"><label><input type="checkbox" data-dk="mine" ${d.mine?'checked':''}> Nur Veranstaltungen, bei denen ich dabei bin</label></div>
   <div class="dktiles">${tile(R.length,'Veranstaltungen')}${tile(OV.length,'überfällig','rot')}${tile(FR.length,'ohne Verantwortliche','gelb')}${tile(rsAll,'Antworten offen (Zu-/Absagen)','blau')}</div>
   <div class="card tblwrap">${R.length?`<table class="dtable"><thead><tr><th><span class="dkth">Veranstaltung</span></th><th><span class="dkth">Termin</span></th><th><span class="dkth">Fortschritt</span></th><th><span class="dkth">Überfällig</span></th><th><span class="dkth">Unbesetzt</span></th><th><span class="dkth">Antworten offen</span></th><th><span class="dkth">Leitung</span></th></tr></thead><tbody>${tr}</tbody></table>`:'<p class="empty">Keine laufenden Veranstaltungen.</p>'}</div>
   <div class="dkgrid2"><section class="card"><h2>Überfällig <span class="hint">${OV.length}</span></h2>${lst(OV,'Nichts überfällig.')}</section><section class="card"><h2>Ohne Verantwortliche <span class="hint">${FR.length}</span></h2>${lst(FR,'Alles besetzt.')}</section></div>`;
}

/* ----- Aktionen und Eingaben ----- */
async function dashAct(a,e,id,v){
  const d=DK();
  switch(a.dataset.act){
    case 'dkmode':d.mode=v;return true;
    case 'dkmod':{const m=dkMeta(id);m.mods=m.mods.includes(v)?m.mods.filter(z=>z!==v):[...m.mods,v];return true}
    case 'dkunown':{const m=dkMeta(id);m.own=m.own.filter(z=>z!==v);return true}
    case 'dkclear':if(d.text.trim()&&!confirm('Alles im Dashboard leeren?'))return false;S.dash={mode:'neu',text:'',meta:{},start:'',due:'',vis:'offen',grp:[],tpl:'',err:'',mine:d.mine};return true;
    case 'dkcreate':await dkCreate();return true;
  }
  return false;
}
document.addEventListener('change',e=>{
  const t=e.target,k=t.dataset.dk;if(!k)return;const d=DK();
  if(k==='tpl'){if(t.value&&d.text.trim()&&!confirm('Die Struktur links wird durch die Vorlage ersetzt. Weiter?')){t.value=d.tpl;return}
    if(t.value)dkFromTpl(t.value);else d.tpl='';render();return}
  if(k==='mine'){d.mine=t.checked;render();return}
  if(k==='vis'){d.vis=t.value;return}
  if(k==='grp'){d.grp=t.checked?[...new Set([...d.grp,t.dataset.k])]:d.grp.filter(g=>g!==t.dataset.k);return}
  if(k==='start'){d.start=t.value;if(d.start&&d.due&&d.due<d.start)d.due=d.start}
  else if(k==='due')d.due=t.value;
  else{const m=dkMeta(t.dataset.k);if(k==='off')m.off=t.value;else if(k==='dir')m.dir=t.value;else if(k==='own'&&t.value&&!m.own.includes(t.value))m.own.push(t.value);else if(k==='mod'&&t.value&&!m.mods.includes(t.value))m.mods.push(t.value)}
  d.err='';dkRefresh();
});
document.addEventListener('input',e=>{if(e.target.id!=='dk-text')return;DK().text=e.target.value;clearTimeout(dkRefresh.h);dkRefresh.h=setTimeout(dkRefresh,150)});
document.addEventListener('keydown',e=>{
  const t=e.target;if(t.id!=='dk-text')return;
  const v=t.value,s=t.selectionStart,en=t.selectionEnd,ls=v.lastIndexOf('\n',s-1)+1;
  if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey){const ind=v.slice(ls).match(/^[ \t]*/)[0];if(!ind)return;e.preventDefault();t.setRangeText('\n'+ind,s,en,'end')}
  else if(e.key==='Tab'){e.preventDefault();
    let le=v.indexOf('\n',en>s&&v[en-1]==='\n'?en-1:en);if(le<0)le=v.length;
    const blk=v.slice(ls,le).split('\n'),nb=blk.map(l=>e.shiftKey?l.replace(/^( {1,2}|\t)/,''):'  '+l).join('\n');
    t.setRangeText(nb,ls,le,'select');if(s===en){const p=Math.max(ls,s+(nb.length-(le-ls)));t.setSelectionRange(p,p)}}
  else return;
  t.dispatchEvent(new Event('input',{bubbles:true}));
});
VIEWS.dash=dashView;

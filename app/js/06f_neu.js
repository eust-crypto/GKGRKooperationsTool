/* M180 Telefonnummer, M183 Uhrzeiten, (Sammel-Demo 06.12.) */
ICON.phone='<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>';
ICON.wa='<path d="M3.5 20.5l1.3-4A8.5 8.5 0 1112 20.5a8.4 8.4 0 01-4.4-1.2z"/><path d="M9 8.6c0 3 2.4 5.6 5.5 6l1-1.3-1.7-1-1 .7a4 4 0 01-2.2-2.2l.7-1-1-1.7z" fill="currentColor" stroke="none"/>';
const PH_ON=()=>MOD_ON('telefon');
/*M220 Telefon nur Formatprüfung, nur Warnung*/
const phOk=v=>{v=String(v||'').trim();const d=v.replace(/\D/g,'').length;return /^\+?[0-9 ()\/-]+$/.test(v)&&d>=6&&d<=15};
const PH_WARN='Nummer sieht ungewöhnlich aus, bitte prüfen (6 bis 15 Ziffern, erlaubt: + - / ( ) und Leerzeichen).';
const phW=(id,v)=>`<span class="phw" id="${id}-w" role="status"${!String(v||'').trim()||phOk(v)?' hidden':''}>${ic('warn',14)} ${PH_WARN}</span>`;
document.addEventListener('input',e=>{const t=e.target;if(!t||!['phone','ph-k','ph-ask'].includes(t.id))return;const w=document.getElementById(t.id+'-w');if(w)w.hidden=!t.value.trim()||phOk(t.value)});
const phTel=p=>'tel:'+String(p).replace(/[^0-9+]/g,'');
const phWaNr=p=>{let d=String(p).replace(/[^0-9+]/g,'');if(d.startsWith('+'))d=d.slice(1);else if(d.startsWith('00'))d=d.slice(2);else if(d.startsWith('0'))d='49'+d.slice(1);return d};
function phWaText(u){const n=S.sel&&typeof rootOf==='function'?rootOf(S.sel):null;
  if(MOD_ON('wa_vorlage')){const c=(S.modal&&S.modal.phc)||{},pr=c.proj!==undefined?c.proj:(n?n.title:''),L=['GKGR KooperationsTool'];
    if(c.termin)L.push('Termin: '+c.termin);else{if(pr)L.push('Projekt: '+pr);if(c.entry&&c.entry!==pr)L.push('Eintrag: '+c.entry)}
    L.push('Von: '+me().name,'----------------------------',`Hallo ${u.name.split(' ')[0]},`,'');return L.join('\n')}
  return `Hallo ${u.name.split(' ')[0]}, hier ist ${me().name.split(' ')[0]}`+(n?` wegen „${n.title}“`:'')+': '}
/*M198 Kontext beim Tippen auf Kreise: Projekt, Eintrag oder Termin*/
function phCtx(a){const c={},T=el=>{const h=el&&el.querySelector('.tmt,.mkt,b,.t,h3,h2');return h?h.textContent.replace(/\s+/g,' ').trim():''};
  try{const ml=a.closest('.mlrow');if(ml&&typeof mlItems==='function'){const k=(ml.querySelector('.mlit')||{dataset:{}}).dataset.id||'',i=mlItems().find(x=>'mlx:'+x.k===k);
      if(i){if(i.tmid){c.termin=i.t;return c}const r=i.id&&rootOf(i.id);c.proj=r?r.title:'';const ent=a.closest('.poll,.shift,.sh,.trow2,.ownrow');c.entry=ent&&!ent.classList.contains('ownrow')?T(ent)||i.t:i.t;return c}}
    const tc=a.closest('.tmcard');if(tc){c.termin=T(tc);return c}
    const ent=a.closest('.poll,.shift,.sh,.trow2');const x=S.sel&&node(S.sel);if(x){c.proj=rootOf(S.sel).title;c.entry=ent?T(ent):(x.parent?x.title:'')}}catch(err){}
  return c}
const phWa=u=>`https://wa.me/${phWaNr(u.phone)}?text=${encodeURIComponent(phWaText(u))}`;
function phBtns(u){if(!u||!u.phone||u.id===S.user)return '';
  return `<a class="rbtn sm phb" href="${phTel(u.phone)}" title="${esc(u.name)} anrufen" aria-label="${esc(u.name)} anrufen">${ic('phone',18)}</a>${u.phone_wa?`<a class="rbtn sm phb wa" href="${phWa(u)}" target="_blank" rel="noopener" title="WhatsApp an ${esc(u.name)}" aria-label="WhatsApp an ${esc(u.name)}">${ic('wa',18)}</a>`:''}`}
/* Liste beim Tippen auf Mitglieder-Kreise */
function phModal(){const L=S.modal.ph.map(uid).filter(Boolean);
  return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">${S.modal.er?(S.modal.er===1?'Erstellt von':esc(S.modal.er)):L.length===1&&!MOD_ON('eine_person')?esc(L[0].name):L.length===1?'1 Person':`${L.length} Personen`}</h2>
  <div class="list">${L.map(u=>`<div class="trow2 phrow">${av(u.id)}<div class="grow"><div class="t">${esc(u.name)}${u.id===S.user?' <span class="hint">(du)</span>':''}</div><div class="p">${u.phone?esc(u.phone):'keine Nummer'}</div></div>${phBtns(u)}</div>`).join('')}</div>
  <p class="hint" style="margin:8px 0 0">Nummern nur für Vereinsabsprachen nutzen.</p></div></div>`}
/* Einmaliges Fenster für Bestehende */
const PH_HINT='Freiwillig. Alle Vereinsmitglieder in der App sehen sie, nur für Vereinsabsprachen. Du kannst sie jederzeit löschen.';
function phAskModal(){
  return `<div class="scrim"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">
  <h2 id="mt">${ic('phone',20)} Deine Telefonnummer</h2>
  <p style="margin:0 0 10px">Damit dich andere bei Diensten und Absprachen schnell erreichen.</p>
  <div class="field"><label for="ph-ask">Telefon (Handy)</label><input type="text" id="ph-ask" data-in="gen" value="${esc(S.draft['ph-ask']||'')}" maxlength="25" inputmode="tel" autocomplete="tel" placeholder="0171 1234567">${phW('ph-ask',S.draft['ph-ask'])}</div>
  <label class="phwa"><input type="checkbox" id="ph-ask-wa" ${(MOD_ON('wa_aus')?S.draft['ph-ask-wa']===true:S.draft['ph-ask-wa']!==false)?'checked':''}> Über WhatsApp erreichbar</label>
  <p class="hint" style="margin:8px 0 12px">${PH_HINT}</p>
  <div class="crow" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="phsave" data-v="ask">${ic('check',16)}Speichern</button><button class="btn" data-act="phlater">Später</button><button class="btn ghost" data-act="phnever">Nein danke</button></div></div></div>`}
function phNeedAsk(){const p=me();if(!PH_ON()||!p||p.phone||S.modal||S.auth!=='ok'&&S.auth!==undefined&&S.auth!==null)return false;
  const a=p.phone_ask;return !a||(a!=='nie'&&a<=TODAY)}
/* Konto-Abschnitt */
function telSec(){if(!PH_ON())return '';const p=me(),ed=S.gx.has('tog:phed')||!p.phone;
  return `<section class="card" id="telefon"><h2>Telefon</h2>
  ${ed?`<div class="field"><label for="ph-k">Telefon (Handy)</label><input type="text" id="ph-k" data-in="gen" value="${esc(S.draft['ph-k']!==undefined?S.draft['ph-k']:(p.phone||''))}" maxlength="25" inputmode="tel" autocomplete="tel" placeholder="0171 1234567">${phW('ph-k',S.draft['ph-k']!==undefined?S.draft['ph-k']:(p.phone||''))}</div>
  <label class="phwa"><input type="checkbox" id="ph-k-wa" ${p.phone?(p.phone_wa?'checked':''):(MOD_ON('wa_aus')?'':'checked')}> Über WhatsApp erreichbar</label>
  <p class="hint" style="margin:8px 0 10px">${PH_HINT}</p>
  <div class="crow" style="gap:8px">${p.phone?`<button class="btn sm" data-act="xtog" data-id="phed">Abbrechen</button>`:''}<button class="btn sm pri" data-act="phsave" data-v="k">${ic('check',16)}Speichern</button></div>`
  :`<div class="trow2"><div class="grow"><div class="t">${esc(p.phone)}</div><div class="p">${p.phone_wa?'Über WhatsApp erreichbar':'Nur Anrufe'}</div></div><button class="btn sm" data-act="xtog" data-id="phed">Ändern</button><button class="btn sm ghost" data-act="phdel" aria-label="Nummer löschen" title="Nummer löschen">${ic('trash',16)}</button></div>
  <p class="hint" style="margin:6px 0 0">${PH_HINT}</p>`}</section>`}
async function phAct(a,e,id,v){
  switch(a.dataset.act){
    case 'phsave':{const k=v==='ask'?'ph-ask':'ph-k',el=$('#'+k),wa=$('#'+k+'-wa'),n=(el?el.value:'').trim();
      if(!n){toast('Bitte eine Nummer eintragen.');return true}const ok=phOk(n);
      await DB.run(sb.from('profiles').update({phone:n,phone_wa:!!(wa&&wa.checked)}).eq('id',S.user));
      delete S.draft[k];S.gx.delete('tog:phed');if(v==='ask')S.modal=null;await sync();toast(ok?'Nummer gespeichert':'Gespeichert. Bitte Nummer prüfen, sie sieht ungewöhnlich aus.');return true}
    case 'phlater':await DB.run(sb.from('profiles').update({phone_ask:addDays(TODAY,7)}).eq('id',S.user));S.modal=null;await sync();toast('Wir fragen in einer Woche noch einmal.');return true;
    case 'phnever':await DB.run(sb.from('profiles').update({phone_ask:'nie'}).eq('id',S.user));S.modal=null;await sync();toast('In Ordnung. Du kannst sie jederzeit unter Konto eintragen.');return true;
    case 'phdel':if(!confirm('Telefonnummer löschen?'))return true;await DB.run(sb.from('profiles').update({phone:null,phone_wa:false}).eq('id',S.user));await sync();toast('Nummer gelöscht');return true;
  }
  return false}
/* Tipp auf Mitglieder-Kreise: Liste mit Telefon/WhatsApp (überall, wo Kreise stehen) */
document.addEventListener('click',e=>{if(!PH_ON())return;const a=e.target.closest('.av[data-u]');if(!a||a.closest('.topbar,.nav,.side,.tabs,.modal,.resl'))return;
  const box=a.closest('.avs,.ownrow,.chips')||a.parentElement;
  const ids=[...new Set([...box.querySelectorAll('.av[data-u]')].map(x=>x.dataset.u))];
  e.preventDefault();e.stopPropagation();S.modal={ph:ids.length?ids:[a.dataset.u],phc:MOD_ON('wa_vorlage')?phCtx(a):null};render()},true);
/* M183 Uhrzeiten nur 00, 11, 15, 30, 31, 45 */
const UZ_MIN=['00','11','15','30','31','45'];
function enhanceTime(root){if(!root||!MOD_ON('uhrzeit'))return;
  root.querySelectorAll('input[type=time]').forEach(i=>{if(i.dataset.uz)return;i.dataset.uz='1';
    const s=document.createElement('select');s.className='uzsel';s.setAttribute('aria-label',i.getAttribute('aria-label')||'Uhrzeit');
    /*M207 leere Uhrzeitfelder starten bei 15:00 (nur neue Einträge, nicht beim Bearbeiten ohne Uhrzeit)*/
    if(MOD_ON('uhrzeit_15')&&!i.value&&i.id&&!/^rl-/.test(i.id)&&S.draft[i.id]===undefined){i.value='15:00';S.draft[i.id]='15:00';const b=i.closest('.pkb');if(b){b.classList.add('has');const pv=b.querySelector('.pkv');if(pv)pv.textContent='15:00'}}
    const v=(i.value||'').slice(0,5);let opts='<option value="">--:--</option>',hit=!v;
    for(let h=0;h<24;h++)UZ_MIN.forEach(m=>{const t=String(h).padStart(2,'0')+':'+m;if(t===v)hit=true;opts+=`<option${t===v?' selected':''}>${t}</option>`});
    if(!hit)opts+=`<option selected>${v}</option>`;
    s.innerHTML=opts;i.style.display='none';i.after(s);
    s.addEventListener('change',()=>{i.value=s.value;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))});
    
  })}
/* M177 Monate als Kacheln: jede Monatsgruppe in Listen mit Datumsspalte bekommt eine eigene Kachel */
function enhanceMonths(root){if(!root||!MOD_ON('monatskachel'))return;
  const mk=t=>{const k=document.createElement('div');k.className='mkach';if(t){const h=document.createElement('div');h.className='mkh';h.textContent=t;k.appendChild(h)}return k};
  root.querySelectorAll('.zwweg').forEach(w=>{if(w.dataset.mk)return;w.dataset.mk='1';let cur=null;
    [...w.children].forEach(c=>{if(c.classList.contains('zwmon')){cur=mk(c.textContent);w.insertBefore(cur,c);c.remove();return}
      if(!cur){const z=c.querySelector('.zwd[data-d]');cur=mk(z?zwMon(z.dataset.d):'');w.insertBefore(cur,c)}cur.appendChild(c)})});
  root.querySelectorAll('.pjsh').forEach(p=>{/*M213 schon in Monatskachel: nicht erneut einpacken*/if(p.parentElement.dataset.mk||p.parentElement.classList.contains('mkach'))return;const par=p.parentElement;par.dataset.mk='1';let cur=null,lm=null;
    [...par.children].forEach(c=>{const z=c.classList.contains('pjsh')?c.querySelector('.zwd[data-d]'):null;
      if(!z){cur=null;lm=null;return}const m=z.dataset.d.slice(0,7);
      if(m!==lm){lm=m;cur=mk(zwMon(z.dataset.d));par.insertBefore(cur,c)}cur.appendChild(c)})});
  /*M199 Monatskacheln abwechselnd getönt, nach Reihenfolge auf dem Bildschirm*/
  if(MOD_ON('kachel_wechsel'))root.querySelectorAll('.mkach').forEach((k,i)=>k.classList.toggle('alt',i%2===1));
}
/* M184 Teilnahme beim Termin: genau wie Zusage-Abfrage im Projekt (Ja/Vielleicht/Nein, min/max, Hinweis), läuft bis zum Termin */
const tmTQ=t=>MOD_ON('termin_teilnahme')?TMT.find(x=>x.termin_id===t.id):null;
const tmTMine=t=>TMZ.find(z=>z.termin_id===t.id&&z.user_id===S.user);
const tmTOpen=t=>{const q=tmTQ(t);return !!q&&!q.closed&&t.datum>=TODAY&&tmFor(t)&&!tmTMine(t)};
function tmTeil(t){const q=tmTQ(t);if(!q)return '';
  const l=TMZ.filter(z=>z.termin_id===t.id),mine=tmTMine(t),by=a=>l.filter(r=>r.answer===a).map(r=>r.user_id),can=tmFor(t)&&!q.closed&&t.datum>=TODAY&&!NOEXT;
  const items=[['ja','Ja',by('ja')],['vielleicht','Vielleicht',by('vielleicht')],['nein','Nein',by('nein')]];
  let h=`<div class="poll tmteil"><div class="crow"><span class="tpill" title="Teilnahme">${tIc('Zu-/Absage',16)}</span><b class="grow">Teilnahme</b>${TWU()?resHd('z',t.id,l.length):''}</div>`;
  if(q.note)h+=`<p class="qnote">${ic('note',16)}<span>${esc(q.note)}</span></p>`;
  if(TWU())h+=ansRows('tmz',t.id,items,mine,!can,q.max_ja);else
  h+=`<div class="rrow3" role="group" aria-label="Meine Antwort: Teilnahme ${esc(t.title)}">${items.map(([k,tx,ids])=>{const mx=k==='ja'?q.max_ja:null,op=S.gx.has('tog:tz:'+t.id+':'+k);
    return `<div class="rcol k-${k}"><div class="seg"><button data-act="tmz" data-id="${t.id}" data-v="${k}" aria-pressed="${!!mine&&mine.answer===k}" ${can?'':'disabled'} style="display:inline-flex;align-items:center;gap:6px">${MOD_ON('abst_kreise')?akr(k):MOD_ON('rsvpbadge')?'':face(k,20)}${tx}</button></div>${RES_ON()?`<span class="rcnt rcro${ids.length?'':' z'}${MOD_ON('rsvpbadge')?' rb':''}" aria-hidden="true">${ids.length}${mx?`<small>/${mx}</small>`:''}</span>`:`<button class="rcnt${ids.length?'':' z'}${MOD_ON('rsvpbadge')?' rb':''}" data-act="xtog" data-id="tz:${t.id}:${k}" aria-expanded="${op}" aria-label="${tx}: ${ids.length}${mx?' von '+mx:''}. Zeigt, wer es ist." ${mx&&ids.length>mx?'style="background:var(--rot)"':''}>${ids.length}${mx?`<small>/${mx}</small>`:''}</button>`}</div>`}).join('')}</div>`;
  if(TWU()){}else if(RES_ON())h+=resLine('z',t.id,l.length);
  else h+=items.map(([k,tx,ids])=>S.gx.has('tog:tz:'+t.id+':'+k)?`<div class="rcp"><b>${tx}</b><div class="chips" style="margin-top:6px">${names(ids)||'<span class="hint">niemand</span>'}</div></div>`:'').join('');
  return h+'</div>'}
/* M185 Später in Neues: alle Einträge ab 4 Wochen in eigene Gruppe ganz unten (offen, mit Abstand) */
function enhanceLater(root){const sp=root&&root.querySelector('#spaet');if(!sp)return;const lim=sp.dataset.lim,tgt=sp.querySelector('#spaetz');
  const cnt=el=>el.querySelectorAll('.tmpoll,.tmteil').length||el.querySelectorAll('.akl>.trow2').length||1;
  let n=+sp.querySelector('#spaetn').textContent||0;
  root.querySelectorAll('section.card:not(#spaet) .zwweg').forEach(w=>{const sec=w.closest('section');let moved=0;
    [...w.querySelectorAll(':scope>.zwday')].forEach(z=>{const d=z.querySelector('.zwd[data-d]');if(d&&d.dataset.d>=lim){const c=cnt(z);moved+=c;n+=c;
      const prev=z.previousElementSibling;tgt.appendChild(z)}});
    /* verwaiste Monatszeilen entfernen */
    [...w.querySelectorAll(':scope>.zwmon')].forEach(m=>{const nx=m.nextElementSibling;if(!nx||nx.classList.contains('zwmon'))m.remove()});
    if(moved&&sec){const h=sec.querySelector('h2 .hint');if(h){const r=(+h.textContent||0)-moved;if(r<=0&&!w.querySelector('.zwday'))sec.remove();else h.textContent=r}}});
  /* Monatszeilen im Später-Block neu setzen */
  const days=[...tgt.querySelectorAll(':scope>.zwday')].sort((a,b)=>a.querySelector('.zwd').dataset.d.localeCompare(b.querySelector('.zwd').dataset.d));
  tgt.innerHTML='';let lm=null;days.forEach(z=>{const d=z.querySelector('.zwd').dataset.d;if(d.slice(0,7)!==lm){lm=d.slice(0,7);const m=document.createElement('div');m.className='zwmon';m.textContent=zwMon(d);tgt.appendChild(m)}tgt.appendChild(z)});
  sp.querySelector('#spaetn').textContent=n;if(!n)sp.remove();
  /*M189 Helau nur, wenn gar nichts offen ist (auch nichts unter Später)*/
  if(MOD_ON('leer_neues')&&AKT_LEER){const box=root.querySelector('.aktop');
    if(box){if(!box.querySelector('section'))box.innerHTML=AKT_LEER}
    else if(!root.querySelector('.page section.card:not(.nfm)')){const pg=root.querySelector('.page');if(pg)pg.insertAdjacentHTML('beforeend',AKT_LEER)}}}
/* M186 Eine Liste in Neues: Termin-Umfragen als kurze Zeile, Abstimmen im Fenster */
function tmAktItems(){const L=tmOpen();let ts=[...new Set(L.map(x=>x.t))];
  /*M202 Serie in Neues als eine Zeile mit +N weitere*/const SN={};if(MOD_ON('termin_serie'))ts=ts.filter(t=>{if(!t.serie_id)return true;if(SN[t.serie_id]!==undefined){SN[t.serie_id]++;return false}SN[t.serie_id]=0;return true});
  return ts.map(t=>{const more=t.serie_id&&SN[t.serie_id]?` (+${SN[t.serie_id]} weitere)`:'';const my=L.filter(x=>x.t===t),np=my.filter(x=>x.p&&x.p.art!=='besetzung').length,nb=my.filter(x=>x.p&&x.p.art==='besetzung'),tz=my.some(x=>x.z);
    const what=[tz?'Teilnahme':'',np?(np===1?'Umfrage: '+my.find(x=>x.p&&x.p.art!=='besetzung').p.question:np+' Umfragen'):'',nb.length?(nb.length===1?'Besetzung: '+nb[0].p.question:nb.length+' Besetzungen'):''/*M268*/].filter(Boolean).join(' · ');
    return {d:t.datum,h:`<div class="trow2"><span class="tpill tmic" title="Vereinstermin">${ic('tm',18)}</span><button class="grow" data-act="tmak" data-id="${t.id}" style="background:none;border:0;padding:0;text-align:left"><div class="t">${esc(t.title)}${t.beginn?' · '+esc(String(t.beginn).slice(0,5)):''}${more}</div><div class="p">${esc(what)}</div></button></div>`}})}
function tmAkModal(){const t=TMS.find(x=>x.id===S.modal.tmak);if(!t)return '';const L=tmOpen().filter(x=>x.t===t),done=!L.length;
  return `<div class="scrim" data-act="closemodal"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">${esc(t.title)}</h2><div class="erz"><p class="hint">${esc([tmWd(t.datum),tmZeit(t),t.ort||''].filter(Boolean).join(' · '))}</p>${typeof erBtn==='function'?erBtn(t):''}</div>
  ${typeof tmTeil==='function'?tmTeil(t):''}${tmPolls(t).map(q=>tmPoll(t,q)).join('')}
  ${done?'<p class="hint" style="margin:8px 0 0">Alles beantwortet. Danke!</p>':''}</div></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act=tmak]');if(!b)return;e.preventDefault();e.stopPropagation();S.modal={tmak:b.dataset.id};render()},true);

/*M193 Meins: eigene Absage (Nein) bzw. Vielleicht bei Vereinsterminen (Teilnahme oder Umfrage-Option „Nein“/„Vielleicht“)*/
function tmMyStat(t){const z=typeof tmTMine==='function'?tmTMine(t):null;if(z&&z.answer!=='ja')return z.answer;if(z)return MOD_ON('abst_kreise')?'ja':'';
  let r='';tmPolls(t).forEach(q=>TMV.filter(v=>v.poll_id===q.id&&v.user_id===S.user).forEach(v=>{const o=TMO.find(x=>x.id===v.option_id),w=o?String(o.text).trim().toLowerCase():'';
    if(/^nein\b/.test(w)&&!r)r='nein';else if(/^vielleicht\b/.test(w))r=r==='nein'?r:'vielleicht';else if(/^ja\b/.test(w)&&!r)r='ja'}));
  return r==='ja'?(MOD_ON('abst_kreise')?'ja':''):r}

/*M194 Kreis-Symbole: Ja grüner Haken, Vielleicht gelber Strich, Nein rotes X*/
const akr=k=>MOD_ON('ohne_kreise')?'':k==='ja'?`<span class="akr ja" aria-hidden="true">${ic('check',12)}</span>`:k==='nein'?`<span class="akr nein" aria-hidden="true">${ic('x',12)}</span>`:`<span class="akr vl" aria-hidden="true"></span>`;

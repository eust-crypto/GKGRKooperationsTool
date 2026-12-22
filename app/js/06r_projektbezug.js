/* ---------- M274 Projektbezug im Fenster (Schalter projektbezug, kein SQL) ----------
   Fenster zu Dienst, Zu-/Absage, Umfrage, Besetzung: Überschrift = Eintrag, darunter antippbare Projektzeile
   (Veranstaltung › Unterprojekt) mit Kreis der Projektleitung. Bei nur einem Eintrag stehen Name und Datum nur im Kopf. */
const PB_ON=()=>MOD_ON('projektbezug');
const PB_N={shift:'Dienste',rsvp:'Zu-/Absagen',poll:'Umfragen',bes:'Besetzungen'};
/* t: Überschrift, one: genau ein Eintrag (dann im Inhalt nicht wiederholen) */
function pbKopf(m,ids){const x=node(m.n);if(!PB_ON()||!PB_N[m.k])return {t:x.title,one:null};
  const L=(m.k==='shift'?SHIFTS:m.k==='rsvp'?RQS:POLLS).filter(z=>z.project_id===x.id&&ids.has(z.id)),nm=z=>String(m.k==='rsvp'?(rqSer(z)||z.title):z.title||z.question).trim(),N=[...new Set(L.map(nm))];
  return !L.length?{t:x.title,one:null}:{t:N.length===1?N[0]:L.length+' '+PB_N[m.k],one:L.length===1?L[0]:null}}
/* Dienst: Name und Uhrzeit stehen schon im Kopf */
function pbShift(b,s){return b.replace(`<b>${esc(s.title)}</b>`+(s.zeit?' · '+esc(String(s.zeit).replace(/ Uhr$/,'')):''),'')}
function pbZeile(m){const x=node(m.n);if(!PB_ON()||!x)return '';
  const P=PB_N[m.k]?anc(x.id):anc(x.id).slice(0,-1);if(!P.length)return '';
  const z=P[P.length-1],r=P[0],ld=[...new Set(r.leads.length?r.leads:[r.created_by])].filter(uid);
  return `<div class="pbz mneu"><button class="pbp" data-act="open" data-id="${z.id}"${z===x&&PB_N[m.k]?` data-jump="${m.k}"`:''} aria-label="Projekt ${esc(P.map(a=>a.title).join(', '))} öffnen">${ic('folder',18)}<span class="grow"><small>Projekt</small>${esc(P.map(a=>a.title).join(' › '))}</span>${ic('caret',14)}</button>${ld.length?`<button class="erb" data-act="pbleit" data-id="${ld.join(',')}" data-v="${esc(r.title)}" title="Projektleitung: ${esc(ld.map(u=>uid(u).name).join(', '))}" aria-label="Projektleitung ${esc(ld.map(u=>uid(u).name).join(', '))}, Kontakt zeigen"><span class="avs">${ld.slice(0,2).map(u=>`<span class="av c${uid(u).c}" aria-hidden="true">${ini(uid(u).name)}</span>`).join('')}</span>${ld.length>2?`<span>+${ld.length-2}</span>`:''}</button>`:''}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act=pbleit]');if(!b)return;e.preventDefault();e.stopPropagation();
  S.modal={ph:b.dataset.id.split(','),phc:{proj:b.dataset.v},er:'Projektleitung',prev:S.modal||null};render()},true);
/* Projekt öffnen schließt das Fenster, der normale Klick (data-act=open) läuft danach weiter */
document.addEventListener('click',e=>{if(e.target.closest('.pbp'))S.modal=null},true);

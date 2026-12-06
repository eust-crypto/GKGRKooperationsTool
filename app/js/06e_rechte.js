/*M167 Rolle Vorstand entfällt: nicht mehr wählbar*/
if(MOD_ON('vorstand_weg'))delete ROLES.vorstand;
if(MOD_ON('gast_weg'))delete ROLES.gast;/*M173*/

/*M168 Verwalter tragen andere aus einem Dienst aus*/
function kickChips(sid,su){
  return su.map(u=>{const p=uid(u);if(!p)return '';return `<span class="chip">${av(u)}${esc(p.name)}${u===S.user?'':`<button data-act="shkick" data-id="${sid}" data-u="${u}" aria-label="${esc(p.name)} austragen" title="Austragen">${ic('x',14)}</button>`}</span>`}).join('')||'<span class="hint">noch niemand</span>';
}

/*M168 Gruppen: Projektleiter nur eigene, Admin alle*/
const grpMay=g=>!g.is_all&&(RS2()?rOk('gruppen',null,g.created_by):!MOD_ON('rechte_soll')||isAdm()||isVor()||g.created_by===S.user);

/*M169 Rechte-Matrix im Admin-Bereich (zeigt die geltenden Rechte)*/
const RM_ROLES=['Admin','PL','Ver&shy;antw.','Mit&shy;glied','Er&shy;steller'];
const RM_SYM={y:'✓',w:'V',e:'E',b:'B',n:'–'};
const RM_A=[
 ['Veranstaltungen'],
 ['Neue Veranstaltung anlegen','y','y','n','n','n'],
 ['Entwurf sehen, bearbeiten, veröffentlichen','n','n','n','n','y'],
 ['Veranstaltung ändern (Titel, Datum, Module)','y','w','n','n','y'],
 ['Sichtbarkeit, Gruppen, Archiv, Leitung','y','w','n','n','y'],
 ['Beitrittsanfragen annehmen','y','w','n','n','y'],
 ['Löschen, Papierkorb','y','w','n','n','y'],
 ['Aufgaben'],
 ['Unteraufgabe anlegen','y','w','n','n','y'],
 ['Ändern, verschieben, löschen','y','w','n','n','y'],
 ['Andere als verantwortlich eintragen','y','w','n','n','y'],
 ['Selbst übernehmen („Ich übernehme“)','y','y','y','y','y'],
 ['Aufgaben mit Termin'],
 ['Anlegen, ändern, löschen','y','w','n','n','y'],
 ['Abhaken','y','w','y','n','y'],
 ['Checklisten'],
 ['Checkliste oder Punkt anlegen','y','y','y','y','y'],
 ['Punkt abhaken','y','y','y','y','y'],
 ['Haken eines anderen entfernen','y','w','n','n','y'],
 ['Ändern, löschen','y','w','e','e','y'],
 ['Notizen'],
 ['Notiz anlegen','y','y','y','y','y'],
 ['Fremde Notiz ändern oder löschen','y','w','n','n','y'],
 ['Umfragen, Zu- und Absagen, Dienste'],
 ['Anlegen, ändern, schließen, löschen','y','w','n','n','y'],
 ['Abstimmen, zusagen, eintragen','y','y','y','y','y'],
 ['Andere aus einem Dienst austragen','y','w','n','n','y'],
 ['Chat'],
 ['Schreiben, eigene löschen','y','y','y','y','y'],
 ['Fremde Nachricht löschen','y','w','n','n','y'],
 ['Rückmeldung'],
 ['Antworten (anonym)','b','b','b','b','b'],
 ['Ergebnisse sehen','y','w','n','n','y'],
 ['Vereinstermine'],
 ['Termin anlegen','y','y','n','n','–'],
 ['Termin ändern, löschen','y','e','n','n','–'],
 ['Mitglieder und Gruppen'],
 ['Rollen vergeben','y','n','n','n','–'],
 ['Mitglieder freigeben, sperren, löschen','y','n','n','n','–'],
 ['Gruppen anlegen, ändern, Mitglieder zuordnen','y','e','n','n','–'],
 ['Gruppenanfragen, Rechte-Vorschau','y','n','n','n','–'],
];
const RM_B=[
 ['Offen','y','y','y','y','y'],
 ['Geschlossen','y','b','b','b','y'],
 ['Geheim','b','b','b','b','y'],
 ['Entwurf','n','n','n','n','y'],
];
function rmTable(rows,first){
  const c=v=>`<td class="rmx"><i class="rmc ${v==='–'?'n':v}">${RM_SYM[v]||'–'}</i></td>`;
  return `<div class="rmscroll"><table class="rmt"><thead><tr><th class="rma">${first}</th>${RM_ROLES.map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>r.length===1?`<tr class="rmg"><td class="rma">${r[0]}</td><td colspan="5"></td></tr>`:`<tr><td class="rma">${r[0]}</td>${r.slice(1).map(c).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function rmSec(){
  return xsec('adm','rechte','Rechte',null,false,`<div class="mneu"><p class="rmtxt">Nur der Admin darf überall alles. Projektleiter verwalten dort, wo sie Leitung oder verantwortlich sind, und alles darunter. Wer einen Eintrag angelegt hat, verwaltet alles darunter. Mitglieder machen mit und legen Checklisten und Notizen an. Ein verantwortliches Mitglied hakt ab, verwaltet aber nicht.</p>
  <div class="rmleg"><span><i class="rmc y">✓</i>darf</span><span><i class="rmc w">V</i>nur wo verantwortlich</span><span><i class="rmc e">E</i>nur Eigenes</span><span><i class="rmc b">B</i>wenn beteiligt</span><span><i class="rmc n">–</i>darf nicht</span></div>
  <p class="rmtxt">PL = Projektleiter. Verantw. = Mitglied, das als verantwortlich eingetragen ist. Ersteller = wer den Eintrag darüber angelegt hat.</p>
  ${RS2()?rmEdit():rmTable(RM_A,'Aktion')}
  <h3 class="rmh">Sichtbarkeit</h3>
  <p class="rmtxt">Beteiligt ist, wer die Veranstaltung angelegt hat, darin eingetragen ist oder in einer zugeordneten Gruppe ist.${MOD_ON('nur_zugriff')?' Jede Veranstaltung sehen nur Beteiligte, auch der Admin. Entwürfe sieht nur der Ersteller. Gruppen sieht nur, wer drin ist, sie angelegt hat oder eine Veranstaltung damit leitet; der Admin sieht alle.':''}</p>
  ${MOD_ON('nur_zugriff')?'':rmTable(RM_B,'Veranstaltung ist …')}
  <p class="rmtxt" style="margin:8px 0 0">${RS2()?'Die Rechte prüft die Datenbank. Admin und Ersteller sowie graue Zellen sind fest. Änderungen gelten nach „Übernehmen“ sofort für alle.':'Die Rechte prüft die Datenbank. Diese Übersicht zeigt sie an. Ändern geht im Moment nur über ein neues Modul.'}</p></div>`);
}

/*M170 Rechte per Matrix steuern: Tabelle „rechte“ (Aktion × Rolle → Stufe). Spalten Admin und Ersteller fest.*/
// [Schlüssel, Text, Gruppe, Standard {pl,ver,mit}, erlaubte Stufen {pl,ver,mit} oder null = fest, Admin, Ersteller]
const RDEF=[
 ['ver_neu','Neue Veranstaltung anlegen','Veranstaltungen',{pl:'y',ver:'-',mit:'n'},{pl:'yn',mit:'yn'},'y','-'],
 [null,'Entwurf sehen, bearbeiten, veröffentlichen','Veranstaltungen',{pl:'n',ver:'n',mit:'n'},null,'n','y'],
 ['ver_aendern','Veranstaltung ändern (Titel, Datum, Module)','Veranstaltungen',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 [null,'Sichtbarkeit, Gruppen, Archiv, Leitung','Veranstaltungen',{pl:'w',ver:'n',mit:'n'},null,'y','y'],
 [null,'Beitrittsanfragen annehmen','Veranstaltungen',{pl:'w',ver:'n',mit:'n'},null,'y','y'],
 ['ver_loeschen','Veranstaltung löschen, Papierkorb','Veranstaltungen',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['auf_neu','Unteraufgabe anlegen','Aufgaben',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['auf_aendern','Ändern, verschieben, löschen','Aufgaben',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['pers_eintragen','Andere als verantwortlich eintragen','Aufgaben',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 [null,'Selbst übernehmen („Ich übernehme“)','Aufgaben',{pl:'y',ver:'y',mit:'y'},null,'y','y'],
 ['ta_verwalten','Anlegen, ändern, löschen','Aufgaben mit Termin',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['ta_haken','Abhaken','Aufgaben mit Termin',{pl:'w',ver:'w',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['ck_anlegen','Checkliste oder Punkt anlegen','Checklisten',{pl:'y',ver:'w',mit:'y'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['ck_haken','Punkt abhaken','Checklisten',{pl:'y',ver:'w',mit:'y'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['ck_haken_fremd','Haken eines anderen entfernen','Checklisten',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['ck_aendern','Ändern, löschen','Checklisten',{pl:'w',ver:'e',mit:'e'},{pl:'ywen',ver:'wen',mit:'yen'},'y','y'],
 ['notiz_anlegen','Notiz anlegen','Notizen',{pl:'y',ver:'w',mit:'y'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['notiz_fremd','Fremde Notiz ändern oder löschen','Notizen',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['inhalt','Anlegen, ändern, schließen, löschen','Umfragen, Zu- und Absagen, Dienste',{pl:'w',ver:'n',mit:'n'},{pl:'ywen',ver:'wen',mit:'yen'},'y','y'],
 ['mitmachen','Abstimmen, zusagen, eintragen','Umfragen, Zu- und Absagen, Dienste',{pl:'y',ver:'w',mit:'y'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['dienst_austragen','Andere aus einem Dienst austragen','Umfragen, Zu- und Absagen, Dienste',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['chat','Schreiben, eigene löschen','Chat',{pl:'y',ver:'w',mit:'y'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 ['chat_fremd','Fremde Nachricht löschen','Chat',{pl:'w',ver:'n',mit:'n'},{pl:'ywn',ver:'wn',mit:'yn'},'y','y'],
 [null,'Antworten (anonym)','Rückmeldung',{pl:'b',ver:'b',mit:'b'},null,'b','b'],
 [null,'Ergebnisse sehen','Rückmeldung',{pl:'w',ver:'n',mit:'n'},null,'y','y'],
 ['termin_neu','Termin anlegen','Vereinstermine',{pl:'y',ver:'-',mit:'n'},{pl:'yn',mit:'yn'},'y','-'],
 ['termin_aendern','Termin ändern, löschen','Vereinstermine',{pl:'e',ver:'-',mit:'n'},{pl:'yen',mit:'yen'},'y','-'],
 [null,'Rollen vergeben','Mitglieder und Gruppen',{pl:'n',ver:'-',mit:'n'},null,'y','-'],
 [null,'Mitglieder freigeben, sperren, löschen','Mitglieder und Gruppen',{pl:'n',ver:'-',mit:'n'},null,'y','-'],
 ['gruppen','Gruppen anlegen, ändern, Mitglieder zuordnen','Mitglieder und Gruppen',{pl:'e',ver:'-',mit:'n'},{pl:'yen',mit:'yen'},'y','-'],
 [null,'Gruppenanfragen, Rechte-Vorschau','Mitglieder und Gruppen',{pl:'n',ver:'-',mit:'n'},null,'y','-'],
];
const RS2=()=>MOD_ON('rechte_steuern');
const RDK=Object.fromEntries(RDEF.filter(d=>d[0]).map(d=>[d[0],d]));
// gespeicherte Stufe (Tabelle) oder Standard
const rLvl=(k,col)=>{const r=(RECHTE||[]).find(z=>z.aktion===k&&z.rolle===col);return r?r.stufe:(RDK[k]?RDK[k][3][col]:'n')};
// Ersteller eines Eintrags darüber, verantwortlich (Leitung/verantwortlich) darüber
function rUp(pid,f){const nd=i=>node(i)||(TRASH||[]).find(t=>t.id===i);let x=nd(pid),n=0;while(x&&n++<50){if(f(x))return true;x=x.parent?nd(x.parent):null}return false}
function rOk(k,pid,owner){
  if(isAdm())return true;
  const g=isGuest();if(g)return ['mitmachen','chat'].includes(k)&&rLvl(k,'mit')!=='n';
  if(pid&&rUp(pid,x=>x.created_by===S.user))return true;
  const col=role()==='projektleiter'||isVor()?'pl':'mit',resp=!!pid&&rUp(pid,x=>x.owners.includes(S.user)||x.leads.includes(S.user));
  const ev=l=>l==='y'||(l==='w'&&resp)||(l==='e'&&!!owner&&owner===S.user);
  if(ev(rLvl(k,col)))return true;
  if(col==='mit'&&resp){const l=rLvl(k,'ver');if(l==='y'||l==='w'||(l==='e'&&owner===S.user))return true}
  return false;
}
// Matrix zum Antippen
const RCOLS=['pl','ver','mit'];
const RSYM2={y:'✓',w:'V',e:'E',b:'B',n:'–','-':'–'};
function rCell(d,col){const k=d[0],allow=d[4]&&d[4][col];
  const cur=k?((S.rmd&&S.rmd[k+':'+col])||rLvl(k,col)):d[3][col],ch=!!(k&&S.rmd&&(k+':'+col) in S.rmd);
  const sym=col==='ver'&&cur==='w'?'✓':RSYM2[cur]||'–',cls=cur==='-'?'n':col==='ver'&&cur==='w'?'y':cur;
  if(!k||!allow)return `<td class="rmx"><i class="rmc ${cls} fix">${sym}</i></td>`;
  return `<td class="rmx"><button class="rmc ${cls}${ch?' chg':''}" data-act="rmtap" data-id="${k}" data-v="${col}" aria-label="${esc(d[1])}: ${col==='pl'?'Projektleiter':col==='ver'?'Verantwortlich':'Mitglied'} ändern">${sym}</button></td>`}
function rmEdit(){
  let h='',grp='';
  for(const d of RDEF){if(d[2]!==grp){grp=d[2];h+=`<tr class="rmg"><td class="rma">${esc(grp)}</td><td colspan="5"></td></tr>`}
    const fx=v=>`<td class="rmx"><i class="rmc ${v==='-'?'n':v} fix">${RSYM2[v]}</i></td>`;
    h+=`<tr><td class="rma">${esc(d[1])}</td>${fx(d[5])}${RCOLS.map(c=>rCell(d,c)).join('')}${fx(d[6])}</tr>`}
  const n=S.rmd?Object.keys(S.rmd).length:0;
  return `<div class="rmscroll"><table class="rmt"><thead><tr><th class="rma">Aktion</th>${RM_ROLES.map(r=>`<th>${r}</th>`).join('')}</tr></thead><tbody>${h}</tbody></table></div>
  <div class="addrow rmbar">${n?`<button class="btn sm pri" data-act="rmsave">${ic('check',16)}Übernehmen (${n})</button><button class="btn sm" data-act="rmdrop">Verwerfen</button>`:`<span class="rmtxt" style="margin:0">Tippe auf eine Zelle, um sie zu ändern.</span>`}<span class="grow"></span><button class="btn sm ghost" data-act="rmstd">Standard</button><button class="btn sm ghost" data-act="rmlog">${ic('clock',16)}Verlauf</button></div>`}
async function rmSave(){const rows=Object.entries(S.rmd||{}).map(([kc,v])=>{const [k,c]=kc.split(':');return {aktion:k,rolle:c,stufe:v}});if(!rows.length)return;
  await DB.run(sb.from('rechte').upsert(rows,{onConflict:'aktion,rolle'}));S.rmd=null;await sync();toast('Rechte übernommen')}
async function rmLeave(){if(!S.rmd||!Object.keys(S.rmd).length)return;if(confirm('Geänderte Rechte übernehmen?\nOK = übernehmen, Abbrechen = verwerfen'))await rmSave();else S.rmd=null}
window.addEventListener('beforeunload',e=>{if(S.rmd&&Object.keys(S.rmd).length){e.preventDefault();e.returnValue=''}});
async function rmAct(a){const c=a.dataset.act;
  if(c==='rmtap'){const k=a.dataset.id,col=a.dataset.v,d=RDK[k],allow=d[4][col],kc=k+':'+col;const cur=(S.rmd&&S.rmd[kc])||rLvl(k,col);
    const nx=allow[(allow.indexOf(cur)+1)%allow.length];S.rmd=S.rmd||{};if(nx===rLvl(k,col))delete S.rmd[kc];else S.rmd[kc]=nx;if(!Object.keys(S.rmd).length)S.rmd=null;render();return true}
  if(c==='rmdrop'){S.rmd=null;render();return true}
  if(c==='rmstd'){S.rmd={};RDEF.forEach(d=>{if(!d[0]||!d[4])return;RCOLS.forEach(col=>{if(d[4][col]&&rLvl(d[0],col)!==d[3][col])S.rmd[d[0]+':'+col]=d[3][col]})});if(!Object.keys(S.rmd).length){S.rmd=null;toast('Alles steht schon auf Standard.')}else toast('Standard vorgemerkt. Mit „Übernehmen“ speichern.');render();return true}
  if(c==='rmsave'){await rmSave();render();return true}
  if(c==='rmlog'){S.modal={persons:1,rlog:1};S.AUD=null;render();const r=await sb.from('audit_log').select('*').eq('entity','rechte').order('id',{ascending:false}).limit(100);S.AUD=r.error?[]:r.data;render();return true}
  return false}
// Tasten im Projekt (Anlegen/Ändern/Löschen) auf die Matrix abbilden
function rOwnerOf(a){const id=String(a.dataset.id||'');for(const L of [SHIFTS,RQS,CKL,CHECKS,POLLS,PNOTES]){const z=(L||[]).find(q=>String(q.id)===id);if(z)return z.created_by||z.user_id||null}return null}
const RF_INH=new Set(['rqadd','shiftadd','polladd','rqdel','shiftdel','serdel','polldel','rqlimit','rqmv','pollclose','rqclose']);
function rFr(a,k,pid){const c=a.dataset.act,o=rOwnerOf(a);
  if(c==='xtog'){const m=/^n([sqcp]):/.exec(a.dataset.id||'');return m?rOk(m[1]==='c'?'ck_anlegen':'inhalt',pid):true}
  if(c==='create'||c==='newproj')return rOk('auf_neu',pid);
  if(c==='cladd'||c==='ckadd')return rOk('ck_anlegen',pid);
  if(c==='ckdel'||c==='cldel'||c==='lmv')return rOk('ck_aendern',pid,o);
  if(c==='nadd')return rOk('notiz_anlegen',pid);
  if(c==='ndel'||c==='nedit'||c==='nupd')return o===S.user||rOk('notiz_fremd',pid);
  if(RF_INH.has(c))return rOk('inhalt',pid,o);
  return canMng(pid)}

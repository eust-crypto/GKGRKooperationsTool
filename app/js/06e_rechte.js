/*M167 Rolle Vorstand entfällt: nicht mehr wählbar*/
if(MOD_ON('vorstand_weg'))delete ROLES.vorstand;

/*M168 Verwalter tragen andere aus einem Dienst aus*/
function kickChips(sid,su){
  return su.map(u=>{const p=uid(u);if(!p)return '';return `<span class="chip">${av(u)}${esc(p.name)}${u===S.user?'':`<button data-act="shkick" data-id="${sid}" data-u="${u}" aria-label="${esc(p.name)} austragen" title="Austragen">${ic('x',14)}</button>`}</span>`}).join('')||'<span class="hint">noch niemand</span>';
}

/*M168 Gruppen: Projektleiter nur eigene, Admin alle*/
const grpMay=g=>!g.is_all&&(!MOD_ON('rechte_soll')||isAdm()||isVor()||g.created_by===S.user);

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
  ${rmTable(RM_A,'Aktion')}
  <h3 class="rmh">Sichtbarkeit</h3>
  <p class="rmtxt">Beteiligt ist, wer die Veranstaltung angelegt hat, darin eingetragen ist oder in einer zugeordneten Gruppe ist.</p>
  ${rmTable(RM_B,'Veranstaltung ist …')}
  <p class="rmtxt" style="margin:8px 0 0">Die Rechte prüft die Datenbank. Diese Übersicht zeigt sie an. Ändern geht im Moment nur über ein neues Modul.</p></div>`);
}

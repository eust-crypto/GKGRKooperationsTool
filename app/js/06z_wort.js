/* ---------- M300 Kleines Wort über Symboltasten (31.12.2026, kein SQL) ----------
   Jede Taste, die nur ein Symbol zeigt, bekommt ein kurzes Wort darüber (data-wort, Anzeige per CSS ::before).
   aria-label und Text der Taste bleiben unverändert. Regeln in styles.css (Klasse m300 am <html>).
   Ohne Wort bleiben: Zurück/Weiter, Ordnen, Aufklapp-Pfeile, kleine X an Namen, Statistik-Kästchen, Kalendertage, untere Leiste. */
const SW_ACT={closemodal:'Schließen',chnall:'Gelesen',readall:'Gelesen',noteclear:'Leeren',copyurl:'Kopieren',shareurl:'Teilen',printqr:'Drucken',
  introende:'Ende',nupd:'Sichern',nxedit:'Abbruch',perslog:'Verlauf',preview:'Vorschau',recheck:'Prüfen',modpanel:'Ändern',tbmenu:'Ändern',edtog:'Ändern',nedit:'Ändern',tmedit:'Ändern',dkedit:'Ändern',akov:'Ändern',rename:'Name',
  tmlist:'Alle',copy:'Kopieren',hist:'Verlauf',print:'Drucken',share:'Teilen',delproj:'Löschen',akexp:'Excel',
  nohide:'Weg',unhide1:'Zeigen',dzpick:'Einteilen',shkick:'Austragen',tmnew:'Termin',newbc:'Mitteilung'};
const SW_RE=[[/nach oben/i,'Hoch'],[/nach unten/i,'Runter'],[/dunklen Modus/i,'Dunkel'],[/hellen Modus/i,'Hell'],[/Nicht mehr folgen/i,'Folge ich'],[/Wieder folgen/i,'Folgen'],
  [/whatsapp/i,'WhatsApp'],[/anrufen/i,'Anrufen'],[/Spracheingabe|Sprach/i,'Sprechen'],[/Datei|Bild/i,'Datei'],[/Gruppe hinzufügen/i,'Gruppe'],[/austragen/i,'Austragen'],[/bearbeiten|ändern|einstellen/i,'Ändern'],[/löschen|Papierkorb/i,'Löschen'],[/entfernen/i,'Weg'],[/^Hinweis/i,'Hinweis']];
const SW_NO='[data-act=back],[data-act=sortmode],[data-act=calnav],[data-act=mcnav],[data-act=tmst],[data-act=npst],.ckback,.car,.dzx,.akc,.chip *,.cd,[data-sta],[data-nowort],.av,.tzf,#tabs *,#side *,#demobar *';
function swWort(b){
  if(b.matches(SW_NO)||!b.querySelector('svg'))return '';
  const l=(b.getAttribute('aria-label')||b.title||'').trim(),act=b.dataset.act||'';
  if(!b.closest('.jbar')&&act!=='themetog'&&b.textContent.trim()&&!/^\d+$/.test(b.textContent.trim()))return '';/*hat schon Text*/
  if(!l)return '';
  if(b.closest('.jbar,.smis'))return l==='Aufgaben mit Termin'?'Mit Termin':l.split(': ').pop();
  if(b.closest('.secadd')&&/ hinzufügen$/.test(l))return l.replace(/ hinzufügen$/,'');
  if(SW_ACT[act])return SW_ACT[act];
  const r=SW_RE.find(x=>x[0].test(l));return r?r[1]:l.length<13?l:''}
function swMark(){document.querySelectorAll('button,label.btn,label.rbtn,a.btn,a.rbtn,a[aria-label]').forEach(b=>{const w=swWort(b);
  if(w){if(b.dataset.wort!==w)b.dataset.wort=w}else if(b.dataset.wort)delete b.dataset.wort})}
if(MOD_ON('symbol_wort')){document.documentElement.classList.add('m300');
  /*Beobachter läuft vor dem Zeichnen, daher kein Springen; gilt auch für Fenster*/
  new MutationObserver(swMark).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label','title']})}

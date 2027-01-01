/* M252 Rechtliches (Impressum-Link, Datenschutzerklärung), M253 Datenschutz bestätigen, M255 Meine Daten herunterladen */
ICON.download='<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>';
const IMPRESSUM_URL='https://www.karneval-rietberg.de/impressum/';
const DS_VERSION='2026-12-18';/* bei inhaltlicher Änderung erhöhen: dann fragt die App alle einmal neu */
const DS_STAND='18.12.2026';
const DS_TEXT=`
<h3>1. Wer ist verantwortlich?</h3>
<p>Grafschaftler Karnevalsgesellschaft Rietberg e.V., Pater-Walther-Str. 8, 33397 Rietberg, vertreten durch den Vorstand (Präsident Holger Hanhardt). E-Mail: <a href="mailto:info@karneval-rietberg.de">info@karneval-rietberg.de</a>. Weitere Angaben im <a href="${IMPRESSUM_URL}" target="_blank" rel="noopener">Impressum</a>.</p>
<h3>2. Wofür ist die App da?</h3>
<p>Das KooperationsTool ist nur für Mitglieder und Helfer des Vereins. Wir planen damit Veranstaltungen, Dienste, Termine, Trainings und Auftritte und stimmen uns ab. Die App zeigt keine Werbung und gibt keine Daten zu Werbezwecken weiter.</p>
<h3>3. Welche Daten speichern wir?</h3>
<ul>
<li><b>Konto:</b> Name, E-Mail-Adresse, Passwort (nur verschlüsselt), Rolle, Gruppen, Zeitpunkt der Anmeldung und der letzten Aktivität.</li>
<li><b>Freiwillig:</b> Telefonnummer und ob du über WhatsApp erreichbar bist, deine Rolle im Fanfarenzug o. Ä.</li>
<li><b>Vereinsarbeit:</b> Zu- und Absagen, Dienste, Abstimmungen, Checklisten, Notizen, Chat-Nachrichten und Dateien, die du hochlädst. Bei Trainings und Auftritten auch Absagegründe.</li>
<li><b>Mitteilungen:</b> Wenn du Push-Hinweise einschaltest, die technische Adresse deines Geräts für den Versand.</li>
<li><b>Technik:</b> Beim Aufruf verarbeiten die Server kurz deine IP-Adresse und Browserdaten (Server-Protokolle), damit die App sicher läuft.</li>
</ul>
<h3>4. Rechtsgrundlagen</h3>
<ul>
<li>Organisation der Vereinsarbeit und deine Mitgliedschaft: Art. 6 Abs. 1 lit. b DSGVO.</li>
<li>Telefonnummer, WhatsApp-Hinweis und Push-Hinweise: deine Einwilligung, Art. 6 Abs. 1 lit. a DSGVO. Du kannst sie jederzeit im Konto widerrufen (Nummer löschen, Hinweise ausschalten).</li>
<li>Sicherer Betrieb (Server-Protokolle, Schutz vor Missbrauch): berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO.</li>
</ul>
<h3>5. Wer sieht deine Daten?</h3>
<p>Freigegebene Mitglieder sehen deinen Namen und, falls eingetragen, deine Telefonnummer. Veranstaltungen, Termine und Antworten sehen nur die Personen, die dort beteiligt sind. Absagegründe sehen nur du und die Projektleitung. E-Mail-Adressen sehen nur Admins. Admins sehen außerdem, wann du zuletzt aktiv warst${MOD_ON('mitglied_statistik')?' und ob du Push-Hinweise eingeschaltet hast':''}.</p>
<h3>6. Dienstleister</h3>
<p>Wir nutzen Dienstleister, die deine Daten nur in unserem Auftrag verarbeiten (Auftragsverarbeitung, Art. 28 DSGVO):</p>
<ul>
<li><b>Supabase</b> (Datenbank, Anmeldung, Dateien). Server in London (Vereinigtes Königreich), für das ein Angemessenheitsbeschluss der EU gilt.</li>
<li><b>Netlify</b> (Bereitstellung der App-Dateien), Netlify Inc., USA. Grundlage: EU-Standardvertragsklauseln bzw. EU-US Data Privacy Framework.</li>
<li><b>Microsoft 365</b> (Versand von E-Mails, z. B. „Passwort vergessen“), Microsoft Ireland Operations Ltd.</li>
<li><b>Push-Dienst deines Browsers</b> (z. B. Google, Apple, Mozilla) leitet Hinweise an dein Gerät weiter, nur wenn du sie einschaltest.</li>
</ul>
<p>Schriften und Bilder liegen in der App selbst. Beim Öffnen werden keine Daten an Google oder andere Dritte geschickt. Ein Tipp auf „WhatsApp“ öffnet WhatsApp. Für WhatsApp gelten dann dessen eigene Datenschutzregeln.</p>
<h3>7. Speicherung auf deinem Gerät</h3>
<p>Die App speichert auf deinem Gerät nur, was technisch nötig ist: deine Anmeldung und Einstellungen wie hell/dunkel. Es gibt keine Werbe- oder Analyse-Cookies und kein Tracking.</p>
<h3>8. Wie lange speichern wir?</h3>
<ul>
<li>Dein Konto, bis du es löschst oder der Verein es nach deinem Austritt löscht.</li>
<li>Chats, Veranstaltungen, Termine, Trainings und Auftritte samt Antworten werden 1 Jahr nach ihrem Ende automatisch gelöscht.</li>
<li>Hinweise und Protokolle werden nach spätestens 1 Jahr gelöscht.</li>
</ul>
<h3>9. Deine Rechte</h3>
<p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie auf Widerruf deiner Einwilligungen. Vieles geht direkt im Konto: Daten ändern, „Meine Daten herunterladen“, „Mein Konto löschen“. Sonst schreib uns an <a href="mailto:info@karneval-rietberg.de">info@karneval-rietberg.de</a>. Du kannst dich auch bei einer Aufsichtsbehörde beschweren, z. B. bei der Landesbeauftragten für Datenschutz und Informationsfreiheit NRW (ldi.nrw.de).</p>
<h3>10. Kinder und Jugendliche</h3>
<p>Ab 16 Jahren kannst du die App selbst nutzen. Bist du jünger, brauchst du das Einverständnis deiner Eltern.</p>
<p class="hint">Stand: ${DS_STAND}</p>`;
const DS_ON=()=>MOD_ON('datenschutz_ok');
const RECHT_ON=()=>MOD_ON('rechtliches');
/* Links unter Anmeldung/Registrierung */
function rechtLinks(){return RECHT_ON()?`<p class="rlinks"><a href="${IMPRESSUM_URL}" target="_blank" rel="noopener">Impressum</a> · <button type="button" class="lnk" data-act="dsopen">Datenschutz</button></p>`:''}
function dsRegBox(){return DS_ON()?`<details class="dsmore"><summary>Datenschutzerklärung lesen</summary><div class="dstext">${DS_TEXT}</div></details><label class="dsreg"><input type="checkbox" name="dsok" required> <span>Ich habe die Datenschutzerklärung gelesen. Ich bin mindestens 16 Jahre alt oder meine Eltern sind einverstanden.</span></label>`:''}
if(typeof authView==='function'){const _av=authView;authView=function(){
  if(S.auth==='ds')return `<div class="authwrap"><div class="card authcard dscard"><h1>Datenschutz</h1><div class="dstext">${DS_TEXT}</div><button class="btn pri" data-act="dsback">Zurück</button></div></div>`;
  let h=_av();if(!h)return h;
  if(S.auth==='register')h=h.replace('<div class="err" id="auth-msg"',dsRegBox()+'<div class="err" id="auth-msg"');
  const i=h.lastIndexOf('</div></div>');return i<0?h:h.slice(0,i)+rechtLinks()+h.slice(i)}}
/* M253 Bestätigung laden (eigene Zeile in datenschutz_ok) */
const DS_ST={};/* user -> true (bestätigt) | false (offen) */
async function dsLoad(){if(!DS_ON()||!S.user||DS_ST[S.user]!==undefined)return;const u=S.user;DS_ST[u]=true;
  try{const r=await sb.from('datenschutz_ok').select('*').eq('user_id',u);if(r.error){DS_ST[u]=true;return}
    const rows=r.data||[];DS_ST[u]=rows.some(x=>x.version===DS_VERSION);S.dsAm=(rows.find(x=>x.version===DS_VERSION)||{}).am||null;if(!DS_ST[u])render()}catch(e){DS_ST[u]=true}}
if(typeof sync==='function'){const _sync=sync;sync=async function(...a){const r=await _sync.apply(this,a);dsLoad();return r}}
const dsNeed=()=>DS_ON()&&!S.auth&&S.user&&DS_ST[S.user]===false&&me();
function dsAskModal(){return `<div class="scrim"><div class="modal dsask" role="dialog" aria-modal="true" aria-labelledby="mt">
  <h2 id="mt">${ic('lock',20)} Datenschutz in der App</h2>
  <p style="margin:0 0 8px">Die App ist nur für unsere Vereinsarbeit da. Wir speichern deinen Namen, deine E-Mail und deine Antworten, Dienste und Nachrichten. Deine Telefonnummer und Push-Hinweise sind freiwillig.</p>
  <p style="margin:0 0 8px">Chats und vergangene Veranstaltungen löschen wir nach 1 Jahr. Deine Daten kannst du jederzeit im Konto herunterladen oder dein Konto löschen.</p>
  <p class="hint" style="margin:0 0 10px">Unter 16? Dann nutze die App bitte nur mit dem Einverständnis deiner Eltern.</p>
  <details class="dsmore"><summary>Ganze Datenschutzerklärung lesen</summary><div class="dstext">${DS_TEXT}</div></details>
  <div class="crow" style="margin-top:12px"><button class="btn pri" data-act="dsok">${ic('check',16)}Verstanden</button></div></div></div>`}
function dsModal(){return `<div class="scrim" data-act="closemodal"><div class="modal dsm" role="dialog" aria-modal="true" aria-labelledby="mt" style="max-width:640px">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}<h2 id="mt">Datenschutzerklärung</h2><div class="dstext">${DS_TEXT}</div></div></div>`}
if(typeof modal==='function'){const _md=modal;modal=function(){
  if(dsNeed())return dsAskModal();
  if(S.modal&&S.modal.ds)return dsModal();
  return _md()}}
/* Konto-Abschnitt */
function rechtSec(){if(!RECHT_ON()&&!MOD_ON('meine_daten'))return '';
  return `<section class="card" id="recht"><h2>Datenschutz</h2><div class="list">
  ${RECHT_ON()?`<div class="trow2"><div class="grow"><div class="t">Datenschutzerklärung</div><div class="p">${DS_ON()&&S.dsAm?'Bestätigt am '+esc(String(S.dsAm).slice(0,10).split('-').reverse().join('.')):'Was wir speichern und warum'}</div></div><button class="btn sm" data-act="dsopen">Lesen</button></div>
  <div class="trow2"><div class="grow"><div class="t">Impressum</div><div class="p">Auf der Vereinsseite</div></div><a class="btn sm" href="${IMPRESSUM_URL}" target="_blank" rel="noopener">Öffnen</a></div>`:''}
  ${MOD_ON('meine_daten')?`<div class="trow2"><div class="grow"><div class="t">Meine Daten</div><div class="p">Alles über dich als Datei</div></div><button class="btn sm" data-act="mydata">${ic('download',16)}Laden</button></div>`:''}
  </div></section>`}
/* M255 Meine Daten: alle eigenen Zeilen als JSON */
const MD_USER=['profile_emails','group_members','group_requests','join_requests','project_members','rsvps','shift_signups','shift_nos','poll_votes','termin_votes','termin_zusagen','aktiv_antworten','aktiv_gruende','aktiv_mitrolle','messages','project_notes','feedback_done','notifications','push_prefs','push_subscriptions','termin_unfollow',...(MOD_ON('termin_personen')?['termin_personen']:[]),'free_hidden','owner_suggestions'];
const MD_OWN=['projects','termine','aktiv_termine','shifts','polls','rsvp_queries','checklists','checklist_items','termin_polls','termin_teilnahme','termin_aufgaben',...(MOD_ON('einheit')?['termin_todos']:[]),'groups'];
async function myDataExport(){const u=S.user,out={app:'GKGR KooperationsTool',version:APP_VERSION,erstellt:new Date().toISOString(),hinweis:'Alle Daten, die in der App zu deinem Konto gespeichert sind (Art. 15 und 20 DSGVO). Passwort wird nicht gespeichert, nur verschlüsselt.',konto:{},meine_eintraege:{},von_mir_angelegt:{}};
  const get=async(t,c)=>{try{const r=await sb.from(t).select('*').eq(c,u);return r.error?null:(r.data||[])}catch(e){return null}};
  const p=await get('profiles','id');out.konto=Object.assign({},(p&&p[0])||{},{email:S.email||null});
  const ds=await get('datenschutz_ok','user_id');if(ds&&ds.length)out.datenschutz_bestaetigt=ds;
  for(const t of MD_USER){const r=await get(t,t==='profile_emails'?'id':'user_id');if(r&&r.length)out.meine_eintraege[t]=r}
  for(const t of MD_OWN){const r=await get(t,'created_by');if(r&&r.length)out.von_mir_angelegt[t]=r}
  try{out.auf_diesem_geraet={theme:localStorage.getItem('kt-theme'),meins_ansicht:localStorage.getItem('kt-mmode')}}catch(e){}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'}));a.download=`Meine_Daten_KooperationsTool_${TODAY}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
async function rechtAct(a,e,id,v){
  switch(a.dataset.act){
    case 'dsopen':if(S.auth){S.dsBack=S.auth;S.auth='ds'}else S.modal={ds:1};return true;
    case 'dsback':S.auth=S.dsBack||'login';return true;
    case 'dsok':{const u=S.user;const r=await sb.from('datenschutz_ok').insert({user_id:u,version:DS_VERSION});
      if(r&&r.error&&!/duplicate|23505/.test(r.error.message||r.error.code||'')){toast('Speichern ging nicht. Bitte später noch einmal.');return true}
      DS_ST[u]=true;S.dsAm=new Date().toISOString();toast('Danke!');return true}
    case 'mydata':toast('Datei wird erstellt …');await myDataExport();toast('Datei gespeichert');return true;
  }
  return false}

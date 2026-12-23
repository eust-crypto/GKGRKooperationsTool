/* ---------- M275 Textfelder wachsen mit, M276 Zahl am App-Symbol, M277 „Mitteilungen einschalten?“ ---------- */

/* ===== M275 Mehrzeilige Felder wachsen mit dem Text (Schalter textfeld_waechst) ===== */
function tfGrow(t){
  if(!MOD_ON('textfeld_waechst')||!t.offsetParent||t.closest('.dkleft'))return;/*Dashboard-Textliste behält ihre feste Höhe*/
  const up=[];for(let p=t.parentElement;p;p=p.parentElement)if(p.scrollTop)up.push([p,p.scrollTop]);
  t.classList.add('tfg');t.style.height='auto';
  t.style.height=t.scrollHeight+t.offsetHeight-t.clientHeight+'px';
  up.forEach(([p,y])=>{p.scrollTop=y})}
const tfAll=()=>document.querySelectorAll('textarea').forEach(tfGrow);
document.addEventListener('input',e=>{if(e.target.tagName==='TEXTAREA')tfGrow(e.target)});
addEventListener('resize',tfAll);
{const R0=render;render=function(){const r=R0.apply(this,arguments);tfAll();return r}}

/* ===== M276 Zahl am App-Symbol = roter Kreis an Neues (iPhone, PC). Android kennt nur die Markierung durch eine Benachrichtigung ===== */
let abLast=null;
function appBadge(){
  if(!MOD_ON('push_abfragen')||S.auth===undefined)return;
  const n=S.auth||!S.user||!me()?0:(navItems().find(i=>i.id==='today')||{}).b||0;
  if(n===abLast)return;abLast=n;
  try{if(navigator.setAppBadge)(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{})}catch(e){}
  /*alles beantwortet: Sammel-Hinweis von 18 Uhr aus der Leiste nehmen, damit auch auf Android die Markierung verschwindet*/
  if(!n)try{navigator.serviceWorker.getRegistration().then(r=>r&&r.getNotifications({tag:'kt-abfragen'})).then(L=>(L||[]).forEach(x=>x.close())).catch(()=>{})}catch(e){}}
{const R0=render;render=function(){const r=R0.apply(this,arguments);appBadge();return r}}

/* ===== M277 Fenster „Mitteilungen einschalten?“ (Schalter push_fragen) =====
   Für alle, die Push auf diesem Gerät noch nicht erlaubt haben; nach „Später“ alle 4 Wochen, zuletzt am 10.02.2027. Merker je Gerät. */
const PA_BIS='2027-02-10',PA_TAGE=28,paK=()=>'kt-push-frage:'+S.user;
const paIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
/* 'frage' = kann erlaubt werden, 'gesperrt' = im Gerät blockiert, 'ios' = erst auf den Home-Bildschirm, '' = nichts zu tun */
function paStand(){
  if(!VAPID_PUBLIC)return '';
  if('Notification' in window)return Notification.permission==='default'?'frage':Notification.permission==='denied'?'gesperrt':'';
  return paIOS()&&!navigator.standalone?'ios':''}
function paNeed(){
  if(!MOD_ON('push_fragen')||S.auth||!S.user||S.modal||S.pushAsked||S.introShown||S.phAsked||NOEXT||!me()||TODAY>PA_BIS||dsNeed()||(INTRO_ON()&&!introSeen())||!paStand())return false;/*neue Mitglieder: erst Einführung, Frage beim nächsten Öffnen*/
  try{const l=localStorage.getItem(paK());return !l||addDays(l,PA_TAGE)<=TODAY}catch(e){return false}}
const paTest=()=>`<button class="btn" data-pa="test">${ic('bell',16)}Test senden</button>`;
/* Test: echter Weg über den Server (SQL 79 push_test); in der Nachtruhe oder ohne SQL direkt auf dem Gerät anzeigen */
async function paProbe(){
  const h=new Date().getHours();let ok=false;
  if(h>=8&&h<21&&!ppOff().includes('abfr'))try{const r=await sb.rpc('push_test');ok=!r.error&&r.data===true}catch(e){}
  if(ok)return 'Test ist unterwegs. Er kommt leise, schau oben in die Leiste.';
  try{const r=await navigator.serviceWorker.getRegistration();if(!r)throw 0;
    await r.showNotification('Neue Abfragen',{body:'Test: So sieht ein Hinweis aus.',icon:'icon-192.png',badge:'icon-192.png',tag:'kt-abfragen',silent:true});return 'Test wird angezeigt, schau oben in die Leiste.'}
  catch(e){return 'Der Test hat nicht geklappt.'}}
function paModal(){if(S.modal.pask==='ok')return `<div class="scrim"><div class="modal intro pam" role="dialog" aria-modal="true" aria-labelledby="mt">
  <div class="introic">${ic('check',36)}</div><h2 id="mt">Mitteilungen sind an</h2><p>Prüfe gleich, ob ein Hinweis ankommt. Er kommt leise, ohne Ton.</p>
  <div class="introbar">${paTest()}<button class="btn pri" data-pa="fertig">Fertig</button></div></div></div>`;
  const st=paStand(),and=/Android/.test(navigator.userAgent);
  const txt=st==='ios'?`<p>Auf dem iPhone geht das nur, wenn die App auf dem Home-Bildschirm liegt:</p><ol class="pasteps"><li>In Safari unten auf <b>Teilen</b> tippen.</li><li><b>Zum Home-Bildschirm</b> wählen.</li><li>Die App von dort öffnen und Mitteilungen einschalten.</li></ol>`
    :st==='gesperrt'?`<p>Auf diesem Gerät sind Mitteilungen für die App gesperrt. So schaltest du sie frei:</p><ol class="pasteps">${and?'<li>Das App-Symbol lange drücken und <b>App-Info</b> öffnen.</li><li><b>Benachrichtigungen</b> antippen und erlauben.</li>':paIOS()?'<li><b>Einstellungen</b> öffnen, dann <b>Mitteilungen</b>.</li><li>Die App auswählen und <b>Mitteilungen erlauben</b> einschalten.</li>':'<li>Links neben der Adresse auf das Symbol klicken.</li><li><b>Benachrichtigungen</b> erlauben.</li>'}<li>Die App neu öffnen.</li></ol>`
    :`<p>Dann verpasst du nichts:</p><ul class="pasteps"><li>Neue Abfragen, leise und nur einmal am Tag</li><li>Erinnerung an deine Dienste und Termine</li><li>Nachts von 21 bis 8 Uhr ist Ruhe</li></ul>`;
  return `<div class="scrim"><div class="modal intro pam" role="dialog" aria-modal="true" aria-labelledby="mt">
  <div class="introic">${ic('bell',36)}</div><h2 id="mt">Mitteilungen einschalten?</h2>${txt}
  <div class="introbar">${st==='frage'?'<button class="btn ghost" data-pa="spaeter">Später</button><button class="btn pri" data-pa="an">Einschalten</button>':'<span></span><button class="btn pri" data-pa="spaeter">Verstanden</button>'}</div></div></div>`}
function paZu(){try{localStorage.setItem(paK(),TODAY)}catch(e){}S.modal=null;render()}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-pa]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.pa==='test'){b.disabled=true;const t=await paProbe();b.disabled=false;return toast(t)}
  if(b.dataset.pa!=='an')return paZu();
  b.disabled=true;let p='default';try{p=await Notification.requestPermission()}catch(x){}
  const ok=p==='granted'&&await pushSubscribe();
  paZu();if(ok){S.modal={pask:'ok'};return render()}
  toast(p==='granted'?'Das hat nicht geklappt. Bitte versuche es im Konto unter Push-Einstellungen noch einmal.':'Mitteilungen bleiben aus.')},true);
{const M0=modal;modal=function(){return S.modal&&S.modal.pask&&!dsNeed()?paModal():M0.apply(this,arguments)}}
{const R0=render;render=function(){if(paNeed()){S.pushAsked=1;S.modal={pask:1}}return R0.apply(this,arguments)}}

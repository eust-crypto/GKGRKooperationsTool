/* ---------- M257–M262 Alltag: Frage an den Admin, Einführung, Fehlermeldungen, Offline, Tasten (19.12.2026) ----------
   M257 admin_chat: Konto → „Frage an den Admin“. Ein Faden je Mitglied, nur der Admin aus app_meta 'fragen_admin'
        (Bernd) liest alle Fäden (Mitglieder → „Fragen an den Admin“) und antwortet. Push über notifications (SQL 74).
   M258 einfuehrung: 3 Seiten beim ersten Öffnen, einmal je Konto (profiles.einfuehrung_at, SQL 75; zusätzlich je Gerät).
   M260 klare_fehler: technische Meldungen werden zu kurzen deutschen Sätzen.
   M261 offline: letzter Stand bleibt auf dem Gerät (Meins lesbar ohne Netz); Zu-/Absagen (Projekt, Termin,
        Training/Auftritt) ohne Netz merken und automatisch senden, sobald wieder Netz da ist.
   M262 tasten_dunkel: Tasten dunkeln beim Antippen kurz ab.
   M264 nur „Admin“ in Texten für Mitglieder, kein Name.
   M263 anmeldung_neues: wartende Anmeldungen stehen bei Bernd in Neues und zählen im roten Kreis. */

/* ===== M260 Klare Fehlermeldungen ===== */
const offNow=()=>!navigator.onLine||!!window.__DEMO_OFF;
const KF_NET='Keine Verbindung. Bitte prüfe dein Netz und versuch es nochmal.';
const KF_ALLG='Das hat nicht geklappt, bitte nochmal versuchen.';
const KF=[
  [/failed to fetch|networkerror|load failed|network request failed|fetch failed|timed? ?out|err_internet|err_network|offline/i,KF_NET],
  [/jwt|refresh token|not authenticated|auth session missing|invalid claim|session.*expired/i,'Du bist nicht mehr angemeldet. Bitte melde dich neu an.'],
  [/row-level security|permission denied|42501|not allowed|forbidden|unauthori[sz]ed|insufficient privilege/i,'Das darfst du leider nicht.'],
  [/duplicate key|already exists|23505|unique constraint/i,'Das gibt es schon.'],
  [/payload too large|entity too large|exceeded the maximum|maximum allowed size/i,'Die Datei ist zu groß.'],
  [/violates|constraint|null value|syntax error|column|relation|does not exist|pgrst|typeerror|referenceerror|rangeerror|undefined|cannot read|is not a function|unexpected token|invalid input|internal server|bad request|service unavailable|bad gateway|schema cache|could not|\berror\b|exception/i,KF_ALLG]];
const kfTech=m=>KF.some(([r])=>r.test(String(m||'')));
function klar(m){const s=String(m==null?'':m).replace(/^Das hat nicht geklappt:\s*/,'');for(const [r,t] of KF)if(r.test(s))return t;return s||KF_ALLG}
const netErr=e=>offNow()||KF[0][0].test(String((e&&e.message)||e||''));
{const T0=toast;toast=function(m){return T0(MOD_ON('klare_fehler')&&kfTech(m)?klar(m):m)}}
{const F0=fail;fail=function(e){if(!MOD_ON('klare_fehler'))return F0(e);console.error(e);const m=String((e&&e.message)||e||'');toast(netErr(e)?KF_NET:kfTech(m)?klar(m):(m||KF_ALLG))}}

/* ===== M262 Tasten dunkeln beim Antippen ===== */
if(MOD_ON('tasten_dunkel')){document.documentElement.classList.add('m262');
  document.addEventListener('touchstart',()=>{},{passive:true});/*iOS: :active aktivieren*/
  const T='button,a.btn,label.btn,.tmbt,[role=button]';let last=null,tm=0;
  const off=()=>{if(last){const l=last;clearTimeout(tm);tm=setTimeout(()=>l.classList.remove('tapd'),140);last=null}};
  document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest(T);if(!b||b.disabled||b.closest('.scrim')===b)return;last=b;b.classList.add('tapd')},{passive:true});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,off,{passive:true}))}

/* ===== M261 Offline ===== */
const OFF_ON=()=>MOD_ON('offline');
const OFF_T={rsvps:['query_id','user_id'],termin_zusagen:['termin_id','user_id'],aktiv_antworten:['termin_id','user_id'],aktiv_gruende:['termin_id','user_id']};
const OFF_ARR={rsvps:d=>(d.extra=d.extra||{}).rsvps=d.extra.rsvps||[],termin_zusagen:d=>{d.tm=d.tm||[];while(d.tm.length<8)d.tm.push([]);return d.tm[7]},aktiv_antworten:d=>{d.ak=d.ak||[[],[],[],[],[]];return d.ak[1]},aktiv_gruende:d=>{d.ak=d.ak||[[],[],[],[],[]];return d.ak[2]}};
const offK=k=>'kt-off'+k+':'+(S.user||'');
const offGet=(k,u)=>{try{return JSON.parse(localStorage.getItem('kt-off'+k+':'+(u||S.user||''))||'null')}catch(e){return null}};
const offSet=(k,v)=>{try{if(v==null)localStorage.removeItem(offK(k));else localStorage.setItem(offK(k),JSON.stringify(v))}catch(e){}};
const offQ=()=>offGet('q')||[];
const offCache=u=>offGet('',u);
const offLast=()=>{try{return JSON.parse(localStorage.getItem('kt-off-last')||'null')}catch(e){return null}};
// Schreibbefehle für Zu-/Absagen aufzeichnen (Tabelle + Aufrufkette), damit sie später gesendet werden können
const offWrap=(t,b,c)=>new Proxy(b,{get(o,k){if(k==='__off')return c.some(x=>x[0]==='upsert'||x[0]==='delete')?{t,c}:null;const v=o[k];
  if(typeof v!=='function')return v;if(k==='then'||k==='catch'||k==='finally')return v.bind(o);
  return(...a)=>{const r=v.apply(o,a);return r&&typeof r==='object'&&typeof r.then==='function'?offWrap(t,r,c.concat([[k,JSON.parse(JSON.stringify(a))]])):r}}});
const sbFrom0=sb.from.bind(sb);
sb.from=function(t){const b=sbFrom0(t);return OFF_ON()&&OFF_T[t]?offWrap(t,b,[]):b};
function offApplyOp(d,o){const L=OFF_ARR[o.t](d),key=OFF_T[o.t],up=o.c.find(x=>x[0]==='upsert'),del=o.c.some(x=>x[0]==='delete');
  if(up)[].concat(up[1][0]).forEach(r=>{const i=L.findIndex(z=>key.every(k=>z[k]===r[k]));if(i>=0)L[i]={...L[i],...r};else L.push({...r})});
  else if(del){const f=o.c.filter(x=>x[0]==='eq').map(x=>x[1]);for(let i=L.length-1;i>=0;i--)if(f.every(([k,v])=>L[i][k]===v))L.splice(i,1)}}
const offPatch=d=>{const q=offQ();if(!q.length)return d;const c=JSON.parse(JSON.stringify(d));q.forEach(o=>{try{offApplyOp(c,o)}catch(e){}});return c};
function offQueue(o){const q=offQ();q.push({...o,at:Date.now()});offSet('q',q);S.offline=S.offline||Date.now();offBand();toast('Ohne Netz gespeichert. Wird gesendet, sobald du wieder Netz hast.');return null}
{const R0=DB.run.bind(DB);DB.run=async function(p){const o=OFF_ON()&&p&&p.__off;
  if(o&&offNow())return offQueue(o);
  try{return await R0(p)}catch(e){if(o&&netErr(e))return offQueue(o);throw e}}}
// Laden: bei Erfolg Stand auf dem Gerät merken, ohne Netz letzten Stand zeigen
{const L0=DB.load;DB.load=async function(){
  const fromCache=()=>{const c=offCache();if(!c)return null;S.offline=c.t;return offPatch(c.d)};
  if(OFF_ON()&&offNow()){const d=fromCache();if(d)return d}
  try{const d=await L0.call(DB);
    if(OFF_ON()){S.offline=0;const c={...d};delete c.chn;try{localStorage.setItem(offK(''),JSON.stringify({t:Date.now(),d:c}));localStorage.setItem('kt-off-last',JSON.stringify({user:S.user,email:S.email||''}))}catch(e){}
      if(offQ().length){setTimeout(offFlush,60);return offPatch(d)}}
    return d}
  catch(e){if(OFF_ON()&&netErr(e)){const d=fromCache();if(d)return d}throw e}}}
// Start ohne Netz: abgelaufene Anmeldung lässt sich nicht erneuern → mit letztem Konto auf diesem Gerät weiter
{const G0=sb.auth.getSession.bind(sb.auth);sb.auth.getSession=async function(){const r=await G0();
  if(OFF_ON()&&!(r&&r.data&&r.data.session)&&(offNow()||(r&&r.error&&netErr(r.error)))){const l=offLast();if(l&&offCache(l.user))return {data:{session:{user:{id:l.user,email:l.email}}},error:null}}
  return r}}
// Abmelden: Stand und Warteschlange dieses Kontos vom Gerät löschen
{const O0=sb.auth.signOut.bind(sb.auth);sb.auth.signOut=async function(){try{['','q'].forEach(k=>localStorage.removeItem(offK(k)));localStorage.removeItem('kt-off-last')}catch(e){}return O0.apply(null,arguments)}}
let offBusy=false;
async function offFlush(){
  if(offBusy||offNow()||!S.user)return;const q=offQ();if(!q.length)return;offBusy=true;let ok=0,bad=0,rest=[];
  try{for(let i=0;i<q.length;i++){const o=q[i];let b=sbFrom0(o.t);o.c.forEach(([m,a])=>{b=b[m](...a)});
      let r;try{r=await b}catch(e){r={error:e}}
      if(r&&r.error){if(netErr(r.error)){rest=q.slice(i);break}bad++}else ok++}
  }finally{offSet('q',rest);offBusy=false}
  if(ok||bad){S.offline=0;try{await sync()}catch(e){}render();toast(bad?'Einige Antworten ohne Netz ließen sich nicht senden. Bitte prüfe sie.':ok===1?'Deine Antwort ohne Netz ist jetzt gesendet.':'Deine '+ok+' Antworten ohne Netz sind jetzt gesendet.')}
}
addEventListener('online',()=>{if(!OFF_ON()||S.auth)return;setTimeout(async()=>{await offFlush();if(S.offline){try{await sync();S.offline=0}catch(e){}render()}},400)});
addEventListener('offline',()=>{if(OFF_ON()&&!S.auth)offBand()});
function offBand(){let b=document.getElementById('offband');const n=offQ().length,on=OFF_ON()&&!S.auth&&(S.offline||n||offNow());
  if(!on){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='offband';b.setAttribute('role','status');document.body.appendChild(b)}
  const t=S.offline?new Date(S.offline):null,hm=t?String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'):'';
  b.innerHTML=`${ic('warn',14)}<span>${offNow()?'Ohne Netz':'Verbindung …'}${hm?' · Stand '+(iso(t)===TODAY?'':fmt(iso(t))+' ')+hm:''}${n?` · ${n} ${n===1?'Antwort wartet':'Antworten warten'}`:''}</span>`}
{const R0=render;render=function(){const r=R0.apply(this,arguments);if(OFF_ON())offBand();return r}}

/* ===== M258 Einführung beim ersten Start ===== */
const INTRO_ON=()=>MOD_ON('einfuehrung');
const INTRO=[
  {ic:'bell',t:'Helau und willkommen!',p:'Hier läuft alles zusammen, was im Verein ansteht.',l:[['bell','Neues','Was auf deine Antwort wartet: Zu-/Absagen, Dienste, Umfragen.'],['check','Meins','Deine Termine und Dienste auf einen Blick.']]},
  {ic:'check',t:'Ein Tipp genügt',p:'Antworten geht schnell, du musst nichts suchen.',l:[['check','Ja oder Nein','Tippe in Neues einfach auf Ja oder Nein.'],['cal','Aufklappen','In Meins zeigt ein Tipp auf einen Termin alle Details.']]},
  {ic:'msg',t:'Fragen? Einfach melden.',p:'Du bist nicht allein, wenn etwas unklar ist.',l:[['msg','Frage an den Admin','Unter Konto schreibst du dem Admin direkt.'],['bell','Mitteilungen','Schalte unter Konto die Mitteilungen ein, dann verpasst du nichts.']]}];
const introSeen=()=>{const m=me();if(m.einfuehrung_at)return true;try{return !!localStorage.getItem('kt-intro:'+S.user)}catch(e){return false}};
function introModal(){const i=S.modal.intro-1,P=INTRO[i],last=i===INTRO.length-1;
  return `<div class="scrim"><div class="modal intro" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('introende','Überspringen','x',{sm:1,cls:'mclose'})}
  <div class="introic">${ic(P.ic,40)}</div><h2 id="mt">${esc(P.t)}</h2><p class="intp">${esc(P.p)}</p>
  <div class="introl">${P.l.map(([k,t,x])=>`<div class="introz"><span class="tpill">${ic(k,18)}</span><div><b>${esc(t)}</b><span>${esc(x)}</span></div></div>`).join('')}</div>
  <div class="introdots" aria-label="Seite ${i+1} von ${INTRO.length}">${INTRO.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>
  <div class="introbar">${i?`<button class="btn" data-act="introzur">Zurück</button>`:`<button class="btn ghost" data-act="introende">Überspringen</button>`}<button class="btn pri" data-act="${last?'introende':'introweiter'}">${last?'Los geht’s':'Weiter'}</button></div></div></div>`}
function introDone(){const m=me();m.einfuehrung_at=new Date().toISOString();try{localStorage.setItem('kt-intro:'+S.user,'1')}catch(e){}
  try{sb.from('profiles').update({einfuehrung_at:m.einfuehrung_at}).eq('id',S.user).then(()=>{},()=>{})}catch(e){}}
{const R0=render;render=function(){if(INTRO_ON()&&!S.auth&&S.user&&!S.modal&&uid(S.user)&&!introSeen()&&!S.introShown){S.introShown=1;S.modal={intro:1}}return R0.apply(this,arguments)}}

/* ===== M263 Wartende Anmeldungen in Neues (nur Bernd: fragen_admin; solange SQL 74 fehlt: Admins) ===== */
const ANM_ON=()=>MOD_ON('anmeldung_neues');
const anmIch=()=>ANM_ON()&&(AFA?S.user===AFA:isAdm());
function anmAkt(){if(!anmIch()||!PENDING.length)return '';
  return `<section class="card anmsec"><h2>Wartet auf Freigabe <span class="hint">${PENDING.length}</span></h2><div class="list">${PENDING.map(p=>`<button class="trow2 afrow neu" data-act="anmopen"><span class="tpill">${ic('user',18)}</span><span class="grow"><span class="t">${esc(p.name)}</span><span class="p">registriert ${esc(fmtTs(new Date(p.created_at)))}</span></span></button>`).join('')}</div></section>`}
{const N0=navItems;navItems=function(){const a=N0();if(anmIch()&&PENDING.length){const t=a.find(i=>i.id==='today');if(t)t.b=(t.b||0)+PENDING.length}return a}}

/* ===== M257 Frage an den Admin ===== */
let AF=[],AFA=null;
const AF_ON=()=>MOD_ON('admin_chat');
const afIsAdm=()=>!!AFA&&S.user===AFA;
{const L0=DB.load;DB.load=async function(){
  const p=AF_ON()&&!offNow()?Promise.all([sb.from('app_meta').select('*').eq('key','fragen_admin'),sb.from('admin_fragen').select('*').order('created_at')].map(x=>x.then(r=>r,()=>({error:1})))):null;
  const d=await L0.call(DB);
  if(p){const [m,f]=await p;d.afa=m.error||!m.data||!m.data[0]?null:m.data[0].value;d.af=f.error||!f.data?[]:f.data}
  return d}}
{const A0=apply;apply=function(d){A0(d);if('afa' in d){AFA=d.afa||null;AF=d.af||[]}/*ohne Netz: alten Stand behalten*/}}
const afNeu=r=>r.sender_id!==S.user&&!r.read_at;
function afThreads(){const by={};AF.forEach(r=>{(by[r.user_id]=by[r.user_id]||[]).push(r)});
  return Object.entries(by).filter(([u])=>u!==AFA).map(([u,L])=>({u,L,n:L.filter(afNeu).length,last:L[L.length-1]})).sort((a,b)=>(b.n>0)-(a.n>0)||String(b.last.created_at).localeCompare(String(a.last.created_at)))}
const afUnread=()=>!AF_ON()||!AFA?0:afIsAdm()?afThreads().filter(t=>t.n).length:AF.filter(r=>r.user_id===S.user&&afNeu(r)).length;
{const N0=navItems;navItems=function(){const a=N0(),n=afUnread();if(n){const t=a.find(i=>i.id==='today');if(t)t.b=(t.b||0)+n}return a}}
const afName=u=>((uid(u)||{}).name||'Unbekannt');
// Konto: Taste für Mitglieder
function afKonto(){if(!AF_ON()||!AFA||afIsAdm())return '';const n=afUnread(),L=AF.filter(r=>r.user_id===S.user);
  return `<section class="card afk"><h2>Frage an den Admin</h2><div class="afhint">Frage, Idee oder Fehler? Schreib dem Admin direkt. Nur der Admin liest mit.</div>
  <button class="btn pri afbtn" data-act="afopen" data-id="${S.user}">${ic('msg',16)}${L.length?'Zum Chat':'Frage stellen'}${n?` <span class="badge">${n}</span>`:''}</button></section>`}
// Mitglieder: Liste aller Fäden (nur Bernd)
function afAdminSec(){if(!AF_ON()||!afIsAdm())return '';const T=afThreads(),n=T.filter(t=>t.n).length;
  return `<section class="card afadm"><h2>Fragen an den Admin <span class="hint">${T.length}</span>${n?` <span class="pill rot">${n} neu</span>`:''}</h2>${T.length?`<div class="list">${T.map(afRow).join('')}</div>`:'<p class="empty">Noch keine Fragen.</p>'}<p class="hint" style="margin:8px 0 0">Nachrichten werden nach einem Jahr gelöscht.</p></section>`}
const afRow=t=>`<button class="trow2 afrow${t.n?' neu':''}" data-act="afopen" data-id="${t.u}">${av(t.u)}<span class="grow"><span class="t">${esc(afName(t.u))}${t.n?` <span class="pill rot">${t.n}</span>`:''}</span><span class="p">${t.last.sender_id===S.user?'Du: ':''}${esc(String(t.last.body).slice(0,80))}</span><span class="p">${esc(fmtTs(new Date(t.last.created_at)))}</span></span></button>`;
// Neues: neue Fragen (Bernd) bzw. neue Antwort (Mitglied)
function afAkt(){if(!AF_ON()||!AFA)return '';
  if(afIsAdm()){const T=afThreads().filter(t=>t.n);return T.length?`<section class="card afadm"><h2>Neue Fragen <span class="hint">${T.length}</span></h2><div class="list">${T.map(afRow).join('')}</div></section>`:''}
  const L=AF.filter(r=>r.user_id===S.user&&afNeu(r));if(!L.length)return '';const m=L[L.length-1];
  return `<section class="card"><h2>Antwort vom Admin <span class="hint">${L.length}</span></h2><div class="list"><button class="trow2 afrow neu" data-act="afopen" data-id="${S.user}"><span class="tpill">${ic('msg',18)}</span><span class="grow"><span class="t">Admin</span><span class="p">${esc(String(m.body).slice(0,90))}</span><span class="p">${esc(fmtTs(new Date(m.created_at)))}</span></span></button></div></section>`}
function afModal(){const u=S.modal.af,L=AF.filter(r=>r.user_id===u),A=afIsAdm();
  return `<div class="scrim" data-act="closemodal"><div class="modal afm" role="dialog" aria-modal="true" aria-labelledby="mt">${ib('closemodal','Schließen','x',{sm:1,cls:'mclose'})}
  <h2 id="mt">${A?esc(afName(u)):'Frage an den Admin'}</h2><p class="hint" style="margin:0 0 8px">${A?'Nur du siehst diesen Chat.':'Nur der Admin liest mit.'} Nachrichten werden nach einem Jahr gelöscht.</p>
  <div class="chat-log aflog" id="aflog">${L.length?L.map(m=>{const mine=m.sender_id===S.user;return `<div class="msg ${mine?'me':''}">${av(m.sender_id)}<div class="bub"><div class="h">${mine?'':`<b>${A?esc(afName(m.sender_id)):'Admin'}</b> · `}${fmtTs(new Date(m.created_at))}</div><p>${esc(m.body)}</p></div></div>`}).join(''):`<p class="empty">${A?'Noch keine Nachrichten.':'Schreib deine Frage. Du bekommst eine Mitteilung, wenn die Antwort da ist.'}</p>`}</div>
  <div class="compose"><label for="af-msg" class="lbl" style="margin:0">${A?'Antwort':'Nachricht'}</label><textarea id="af-msg" data-in="gen" rows="2" maxlength="2000" placeholder="${A?'Antwort schreiben …':'Was möchtest du wissen?'}">${esc(S.draft['af-msg']||'')}</textarea>
  <div class="chatbar">${MOD_ON('frage_loeschen')&&L.length?`<button class="btn ghost edel" data-act="afdel" data-id="${u}" ${S.busy?'disabled':''}>${ic('trash',16)}Löschen</button>`:''}<span class="grow"></span><button class="btn pri" data-act="afsend" data-id="${u}" ${S.busy?'disabled':''}>${ic('send',16)}Senden</button></div></div></div></div>`}
{const M0=modal;modal=function(){if(S.modal&&S.modal.intro&&INTRO_ON())return introModal();if(S.modal&&S.modal.af&&AF_ON())return afModal();return M0.apply(this,arguments)}}
async function afLoad(){const r=await sb.from('admin_fragen').select('*').order('created_at');if(!r.error&&r.data)AF=r.data}
async function afRead(u){const L=AF.filter(r=>r.user_id===u&&afNeu(r));if(!L.length)return;L.forEach(r=>{r.read_at=new Date().toISOString()});try{await sb.rpc('fragen_gelesen',{p_user:u})}catch(e){}}
function afScroll(){setTimeout(()=>{const l=document.getElementById('aflog');if(l)l.scrollTop=l.scrollHeight},0)}
// Realtime (aus subscribe in 09_start)
function afRt(m){if(!AF_ON()||!m||AF.some(x=>x.id===m.id))return;if(!(m.user_id===S.user||afIsAdm()))return;AF.push(m);
  if(S.modal&&S.modal.af===m.user_id){afRead(m.user_id);render();afScroll()}else render()}
function afRtDel(o){/*M295 andere Seite hat gelöscht: Realtime liefert nur die id*/if(!AF_ON()||!o||!AF.some(x=>x.id===o.id))return;AF=AF.filter(x=>x.id!==o.id);clearTimeout(afRtDel.t);afRtDel.t=setTimeout(()=>render(),150)}
// Aktionen (aus act(), default-Zweig)
async function alAct(a,e,id){
  switch(a.dataset.act){
    case 'introweiter':S.modal={intro:Math.min(INTRO.length,S.modal.intro+1)};return true;
    case 'introzur':S.modal={intro:Math.max(1,S.modal.intro-1)};return true;
    case 'introende':introDone();S.modal=null;return true;
    case 'anmopen':S.view='admin';S.sel=null;setTimeout(()=>{const w=document.getElementById('wfrei');if(w)w.scrollIntoView({block:'start'})},0);return true;/*M263*/
    case 'afopen':if(!AF_ON())return false;S.modal={af:id};await afRead(id);render();afScroll();return true;
    case 'afdel':{/*M295 ganzer Verlauf, bei beiden weg*/if(!MOD_ON('frage_loeschen'))return false;
      if(!confirm(afIsAdm()?`Den ganzen Chat mit ${afName(id)} löschen? Er ist dann bei euch beiden endgültig weg.`:'Den ganzen Chat mit dem Admin löschen? Er ist dann bei euch beiden endgültig weg.'))return true;
      S.busy=true;render();
      try{const r=await sb.rpc('fragen_loeschen',{p_user:id});if(r.error)throw r.error;AF=AF.filter(x=>x.user_id!==id);S.draft['af-msg']='';S.modal=null;toast('Chat gelöscht')}
      catch(err){fail(err)}finally{S.busy=false}
      render();return true}
    case 'afsend':{const el=$('#af-msg'),t=(el?el.value:S.draft['af-msg']||'').trim();if(!t){toast('Bitte schreib zuerst etwas.');return true}
      S.busy=true;render();
      try{const r=await sb.from('admin_fragen').insert({user_id:id,sender_id:S.user,body:t.slice(0,2000)});if(r.error)throw r.error;S.draft['af-msg']='';await afLoad();toast('Gesendet')}
      catch(err){fail(err)}finally{S.busy=false}
      render();afScroll();return true}
  }
  return false}

/* ---------- Zustand ---------- */
const S={auth:'loading',user:null,view:'today',sel:null,open:new Set(),cal:{y:new Date().getFullYear(),m:new Date().getMonth()},mcal:{y:new Date().getFullYear(),m:new Date().getMonth()},mday:null,day:TODAY,mineAll:false,draft:{},att:null,modal:null,err:'',busy:false,lastSel:null,gx:new Set(),xshow:new Set(),secOrd:{},xm:new Map(),AUD:null};

/* ---------- Hilfsfunktionen Baum ---------- */
function node(id){return NMAP.get(id)}
const kids=id=>ALL.filter(x=>x.parent===id);
const depth=id=>{let d=0,x=node(id);while(x&&x.parent){d++;x=node(x.parent)}return d};
const TYPE=['Veranstaltung','Aufgabe','Mikroaufgabe'];
const typeOf=d=>TYPE[d]||'Unteraufgabe (Ebene '+(d+1)+')';
const anc=id=>{const r=[];let x=node(id);while(x){r.unshift(x);x=x.parent?node(x.parent):null}return r};
const rootOf=id=>anc(id)[0];
const leaves=id=>{const k=kids(id);return k.length?k.flatMap(c=>leaves(c.id)):[node(id)]};
const progress=id=>{const l=leaves(id);return {done:l.filter(x=>x.status==='erledigt').length,all:l.length}};
const pathText=id=>anc(id).slice(0,-1).map(x=>x.title).join(' › ');
const people=id=>{const s=new Set();anc(id).forEach(x=>{x.owners.forEach(o=>s.add(o));x.members.forEach(o=>s.add(o))});return s};
const isLeaf=x=>kids(x.id).length===0;
const SL={offen:'Offen',arbeit:'In Arbeit',erledigt:'Erledigt'};

const plusH=t=>{if(!t)return '';const a=t.split(':').map(Number);return a[0]>=23?'23:59':String(a[0]+1).padStart(2,'0')+':'+String(a[1]).padStart(2,'0')};
function timeText(x){return x.st&&x.et?x.st+'–'+x.et+' Uhr':x.st?'ab '+x.st+' Uhr':x.et?'bis '+x.et+' Uhr':''}
function rangeText(x){const b=rangeText0(x),tt=(x.start||x.due)?timeText(x):'';return tt?b+', '+tt:b}
function rangeText0(x){
  const s=x.start,e=x.due;
  if(!s&&!e)return 'ohne Termin';
  if(!s||!e||s===e)return fmt(e||s);
  const [y1,m1,d1]=s.split('-'),[y2,m2,d2]=e.split('-');
  if(y1===y2&&m1===m2)return (+d1)+'.–'+(+d2)+'. '+MS[m1-1]+(y1!=='2026'?' '+y1:'');
  return fmt(s)+' – '+fmt(e);
}
const hits=(x,day)=>{const s=x.start||x.due,e=x.due||x.start;return s&&e&&s<=day&&day<=e};
function duePill(x){
  if(!x.due&&!x.start)return '<span class="pill">ohne Termin</span>';
  const rg=x.start&&x.due&&x.start!==x.due;
  if(x.status==='erledigt')return `<span class="pill gut">${rangeText(x)}</span>`;
  const d=diff(x.due||x.start);
  /*M149 ruhig*/if(MOD_ON('weniger')){if(rg&&diff(x.start)<=0&&d>=0)return `<span class="pill">bis ${fmt(x.due)}</span>`;if(d===0)return '<span class="pill gelb">heute</span>';if(d>0&&d<=3)return `<span class="pill gelb">in ${d} ${d===1?'Tag':'Tagen'}</span>`;return `<span class="pill">${rg&&d>0?rangeText(x):fmt(x.due||x.start)}</span>`}
  if(d<0)return `<span class="pill rot">überfällig, ${fmt(x.due||x.start)}</span>`;
  if(rg&&diff(x.start)<=0)return `<span class="pill blau">läuft bis ${fmt(x.due)}</span>`;
  if(d===0)return '<span class="pill rot">heute</span>';
  if(rg)return `<span class="pill${d<=7?' gelb':''}">${rangeText(x)}</span>`;
  if(d<=7)return `<span class="pill gelb">in ${d} ${d===1?'Tag':'Tagen'}</span>`;
  return `<span class="pill">${fmt(x.due)}</span>`;
}
function toastUndo(m,fn){const t=$('#toast');t.innerHTML=esc(m)+' <button data-act="undo" style="margin-left:10px;background:var(--gelb);color:#231f20;border:0;border-radius:6px;padding:2px 10px;font-weight:700">Rückgängig</button>';S.undo=fn;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>{t.style.display='none';S.undo=null},8000)}
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',3200)}
const me=()=>uid(S.user)||{name:'',admin:false,role:'mitglied'};
const role=()=>me().role||'mitglied';
const isAdm=()=>role()==='admin',isVor=()=>role()==='vorstand'&&!MOD_ON('vorstand_weg')/*M167*/,isGuest=()=>role()==='gast'&&!MOD_ON('gast_weg')/*M173*/;
const isPLG=()=>MOD_ON('pl_gruppen')&&role()==='projektleiter';
const canRoot=()=>typeof RS2==='function'&&RS2()?rOk('ver_neu'):['admin','projektleiter'].includes(role())||isVor();
const ROLES={admin:'Admin',vorstand:'Vorstand',projektleiter:'Projektleiter',mitglied:'Mitglied',gast:'Gast'};
const VISL={offen:'Offen',geschlossen:'Geschlossen',geheim:'Geheim'};
const pub=x=>{const r=x&&rootOf(x.id);return !!r&&r.vis!=='geheim'};
const isLead=r=>!!r&&(r.leads.includes(S.user)||r.created_by===S.user||isAdm());
const roFor=id=>{const r=node(id)&&rootOf(id);return isGuest()||!r||!!r.arch};
const memberOfRoot=r=>!!r&&(r.created_by===S.user||ALL.some(x=>rootOf(x.id)===r&&(x.owners.includes(S.user)||x.members.includes(S.user))));
const EVC=['#254aa5','#ed1c24','#b89b00','#3B6D11','#534AB7','#0F6E56','#D85A30','#993556'];
let _evk=null,_evm=null;
function evColor(id){const r=rootOf(id);if(!r)return EVC[0];
  if(_evk!==ALL){_evk=ALL;_evm=new Map();ALL.filter(x=>!x.parent).sort((a,b)=>String(a.cr).localeCompare(String(b.cr))||String(a.id).localeCompare(String(b.id))).forEach((x,i)=>_evm.set(x.id,EVC[i%EVC.length]))}
  return _evm.get(r.id)||EVC[0]}
const MC={rsvp:['#E6F1FB','#0C447C','#254aa5'],shifts:['#FEF6B8','#5c4c00','#fee41b'],checks:['#EAF3DE','#27500A','#3B6D11'],polls:['#EEEDFE','#3C3489','#534AB7'],chat:['#F1EFE8','#444441','#5F5E5A'],feedback:['#FDEBDD','#6B3A0E','#D9822B'],kids:['#FCE4E5','#7a1015','#ed1c24'],ttasks:['#DFF4F1','#0B4F47','#14897A']};
const MODKEY={chat:'chat',rsvp:'rsvp',shift:'shifts',check:'checks',poll:'polls',fb:'feedback',tt:'ttasks'};
const modHead=m=>{const c=MC[m];return c?` data-mk="${m}" style="background:${c[0]};color:${c[1]};border-left:6px solid ${c[2]}"`:''};
const RELEASE_MODS=/*RELEASE*/{chat:1,rsvp:1,shifts:1,checks:1,polls:1,feedback:1,notes:1,suggest:1,move:1,heute:1,uebersicht:1,wischen:1,syncstatus:1,design:1,glas:1,konto:1,hidicon:1,chatpos:1,meinsschicht:1,desktopmobil:1,sprache:1,fbaus:1,admineinkl:1,initialen:1,symbolegross:1,kopffix:1,zeile:1,korbleer:1,mittleer:1,rsvpzahl:1,checklinks:1,antwortfarbe:1,dienstzeit:1,tasten:1,doppelung:1,kompakt:1,chipsrechts:1,chatzeile:1,kopfkomp:1,ohneerkl:1,zeile3:1,schichtkomp:1,umfragekomp:1,neuzu:1,kopfschlank:1,tabsicon:1,notizkomp:1,gruss:1,nfmliste:1,kacheln:1,typgruppen:1,schichtdatum:1,symbolsprache:1,meinsanim:1,mitgliedetails:1,zeilenform:1,baldzeile:1,tiefenlink:1,umbenennung:1,leiste_voll:1,schicht_leer:1,chat_wa:1,farbleiste:1,baum_abstand:1,letzte_aktivitaet:1,db_speicher:1,mitglieder_buttons:1,github_export:1,meins_schmal:1,sprung_genau:1,leer_kurz:1,neuprojekt_zeile:1,pfad_ueberlapp:1,admin_breite:1,dunkel_aufgaben:1,beteiligung_linien:1,projekt_kompakt:1,chat_eingabe:1,aufgaben_kompakt:1,zusage_kompakt:1,loeschen_bearbeiten:1,zoom_sperre:1,rand_abschnitt:1,papierkorb_dunkel:1,ruhiger:1,mitglied_einzeilig:1,kacheln_leiste:1,gruppe_ein_stift:1,desktop_ansicht:1,spaeter_titel:1,backup:1,dashboard:1,kacheln_weg:1,pl_gruppen:1,symbole_stift:1,teilen_fix:1,schicht_serie:1,rsvp_serie:1,rsvp_minmax:1,aktuell_gruppe:1,serie_aktuell:1,beteiligung_nein:1,meins_kalender:1,meins_eigene:1,kal_design:1,nfm_unten:1,kal_beteiligung:1,schicht_teilen:1,termin_erben:1,mitglied_rechte:1,tablabels:1,nobaum:1,projkopf:1,leerweg:1,aktsym:1,sprung:1,einst1:1,secorder:1,symbole:1,tasten12:1,pickertasten:1,rsvpbadge:1,eskalation_ohne_admin:1,notizje:1,vereinskalender:1,sprungoben:1,meinsliste:1,termintaste:1,termindopplung:1,symbolgleich:1,zugweg:1,baumdesign:1,aktuellstil:1,projektstil:1,kontostil:1,hilfe_mitglied:1,info_link:1,hilfe_leitung:1,pw_vergessen:1,mitteilung_taste:1,spanne:1,meinsleitung:1,termine_live:1,zugang:1,entwurf:1,passwort_vergessen:1,umfrage_loeschen:1,weniger:1,anwesenheit_termin:1,testrolle:1,aktuell_ruhig:1,meins_kal_breite:1,meins_antwort:1,anfrage_fenster:1,ttasks:1,fenster_ruhig:1,zeitraum_eigen:1,feste_rechte:1,anfrage_1h:1,entwurf_privat:1,tt_datum:1,stift_direkt:1,fb_einklappen:1,hilfe_mitglied_279:1,vorstand_weg:1,rechte_soll:1,rechte_matrix:1,rechte_steuern:1,fenster_einheit:1,nur_zugriff:1,grp_expander:1,immer_baum:1,ruhig:1,gast_weg:1,termin_ohne:1,monatskachel:1,neues:1,telefon:1,termin_statt:1,uhrzeit:1,termin_teilnahme:1,spaeter_gruppe:1,eine_liste:1,vergangen_weg:1,meins_ruhig:1,leer_neues:1,abgesagt_grau:1,abst_kreise:1,ohne_kreise:1,termin_blau:1,grau_strich:1,eine_person:1,wa_vorlage:1,kachel_wechsel:1,neues_grau:1,zaehler_oben:1,teilnehmerliste:1,termin_serie:1,teilnahme_wie_umfrage:1,pl_alle_gruppen:1,dash_bearbeiten:1,elferrat_info:1,uhrzeit_15:1,konto_symbol:1,elferrat_alle:1,meins_icon:1,projekte_icon:1,monatskachel_fix:1,chat_neues:1,mitglied_suche:1,elferrat_aus:1,termin_tasten:1,termin_taste_neues:1,mitglied_karte:1,telefon_warnung:1,termin_schritte:1,termin_schritte_v2:1,termin_recht:1,projekt_schritte:1,termin_farbe:1,anw_minmax:1,tasten_modern:1,felder_kompakt:1,datum_nebeneinander:1,anlegen_unten:1,ohne_erklaerung:1,beschreibung_leer:1,balken_fest:1,start_heute:1,aktiv_termin:1,aktiv_feinschliff:1,ak_meins_auf:1,ak_texte_kurz:1,meins_vor:1,start_meins:1,projekte_pl:1,gruppen_weg:1,admin_chat:1,einfuehrung:1,ladezeit:1,klare_fehler:1,offline:1,tasten_dunkel:1,anmeldung_neues:1,schriften_lokal:1,rechtliches:1,datenschutz_ok:1,wa_aus:1,meine_daten:1,loeschfrist:1,admin_name_weg:1,ak_eingeklappt:1,ak_export_symbol:1,besetzung:1,meins_symbol_gross:1,besetzung_schritt:1,direkt_zuordnen:1,termin_ersteller:1,projektbezug:1,textfeld_waechst:1,push_abfragen:1,push_fragen:1,zaehler_symbol:1,ak_frist:1,mitglied_statistik:1,meins_lauf:1,bewegung:1,einheit:1,termin_ohne_aufgaben:1,fenster_schmal:1,gruppe_frist:1,tasten_eckig:1,tasten_text:1,chat_dunkel:1,beschriftung_mittig:1,frage_loeschen:1,symbol_ohne_linie:1,farbe_bedeutung:1,karten_flach:1,module_linie:1,symbol_wort:1,verantwortlich_oben:1,termin_personen:1,entfernen_nachfrage:1,termine_zu:1}/*END*/;
const MOD_ON=k=>!!RELEASE_MODS[k];
/*M174 Gruppenauswahl eingeklappt: Kopfzeile mit Auswahl, Antippen klappt auf*/
const grpExp=(act,open,lbl,sum,body)=>`<div class="field gxp"><button type="button" class="gxh" data-act="${act}" aria-expanded="${open}"><span class="lbl">${lbl}</span><span class="gxs">${esc(sum)}</span><span class="car ${open?'open':''}">${ic('caret',16)}</span></button>${open?`<div class="gxb"><input type="text" enterkeyhint="search" class="gxq" id="gx-q" data-in="gen" value="${esc(S.draft['gx-q']||'')}" placeholder="Gruppe suchen …" aria-label="Gruppe suchen" autocomplete="off">${body}</div>`:''}</div>`;
/*M174 Suche: blendet Einträge mit data-gn aus, die nicht passen*/
const gxHit=n=>{const q=(S.draft['gx-q']||'').trim().toLowerCase();return !q||String(n).toLowerCase().includes(q)};
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('gxq'))return;const b=e.target.closest('.gxb');if(!b)return;const q=e.target.value.trim().toLowerCase();b.querySelectorAll('[data-gn]').forEach(el=>{el.hidden=!!q&&!el.dataset.gn.toLowerCase().includes(q)})});
/*M120 Symbole je Abschnitt*/const SECIC={rsvp:'users',shift:'clock',shifts:'clock',check:'checks',checks:'checks',poll:'list',polls:'list',chat:'msg',notes:'note',kids:'folder',fb:'smile',feedback:'smile',tt:'calclock',ttasks:'calclock'};
/*M121 Farbe je Abschnitt*/const SECMC={rsvp:'rsvp',shift:'shifts',shifts:'shifts',check:'checks',checks:'checks',poll:'polls',polls:'polls',chat:'chat',fb:'feedback',feedback:'feedback',kids:'kids',notes:'notes',tt:'ttasks',ttasks:'ttasks'};
const NOTEC=['#F3EFE6','#5B4A2E','#A08C67'];
const secSty=k=>{if(!MOD_ON('tasten12'))return '';const c=SECMC[k]==='notes'?NOTEC:MC[SECMC[k]];return c?` style="background:${c[0]};color:${c[1]};border-color:${c[2]};--mc:${c[2]}"`:''};
const RSN=()=>MOD_ON('einheit')?'Teilnahme':MOD_ON('symbole')?'Anwesenheit':'Zu- und Absagen';
const MODS=[['chat','Chat'],['rsvp',RSN()],['shifts','Schichtplan'],['checks','Checklisten'],['polls','Umfragen'],['ttasks','Aufgaben mit Termin'],['feedback','Rückmeldung']].filter(m=>MOD_ON(m[0]));
const modCount=(id,m)=>m==='ttasks'?TTASKS.filter(r=>r.project_id===id).length:m==='rsvp'?RSVPS.filter(r=>r.project_id===id).length:m==='shifts'?SHIFTS.filter(r=>r.project_id===id).length:m==='checks'?CKL.filter(r=>r.project_id===id).length:m==='polls'?POLLS.filter(r=>r.project_id===id&&r.art!=='besetzung').length:m==='besetzung'?POLLS.filter(r=>r.project_id===id&&r.art==='besetzung').length:m==='feedback'?((FB.sums.find(s=>s.project_id===id)||{}).answered||0):(MSGS[id]===undefined?1:MSGS[id].length);
const isDown=iso=>iso?Math.max(0,30-Math.floor((Date.now()-new Date(iso))/864e5)):0;
const unread=()=>MOD_ON('aktuell_ruhig')?0:NOTES.filter(x=>x.to===S.user&&!x.read).length;


/* ---------- UX 2.45: Einfach-Modus, Sync-Status ---------- */
const SYNC={n:0,err:false,ok:0};
function syncChip(){const off=typeof navigator!=='undefined'&&navigator.onLine===false;
  const t=off?'Offline, Änderungen warten':SYNC.n>0?'Wird gesendet …':SYNC.err?'Fehler beim Speichern':SYNC.ok&&Date.now()-SYNC.ok<3e5?'Gespeichert':'Verbunden';
  const c=off?'off':SYNC.n>0?'wait':SYNC.err?'err':'ok';
  document.querySelectorAll('.syncchip').forEach(el=>{el.textContent='';el.title=t;el.setAttribute('aria-label',t);el.className='syncchip '+c;el.setAttribute('role','status')})}
const syncHTML=()=>'<span class="syncchip ok" role="status" title="Verbunden" aria-label="Verbunden"></span>';

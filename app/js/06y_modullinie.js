/* ---------- M299 Module und Projektkopf mit Linie (30.12.2026, kein SQL) ----------
   Kein Kasten mehr: Zeile mit Symbol, Name und Stand, darunter Linie. Kein Pfeil, Antippen klappt auf, offen = kräftige Linie. Nur Projektseite, nicht Admin (id „adm“).
   Regeln in styles.css (Klasse m299 am <html>), Wort über dem Projektkopf in 05_module.js. */
const ML_KEYS=['notes','chat','kids','rsvp','shift','poll','bes','check','tt','fb','det'];
/* Stand rechts in der Zeile */
function mlStand(id,key,badge){
  const b=String(badge||''),n=+b||0,z=(e,m)=>n?`${n} ${n===1?e:m}`:'';
  const von=t=>/^\d+\/\d+$/.test(b)?b.replace('/',' von ')+' '+t:b;
  const s={notes:()=>z('Notiz','Notizen'),chat:()=>z('Nachricht','Nachrichten'),poll:()=>z('Umfrage','Umfragen'),bes:()=>z('Abfrage','Abfragen'),
    kids:()=>{const k=kids(id).length;return k?`${k} ${k===1?'Eintrag':'Einträge'}`:''},
    rsvp:()=>RQS.some(q=>q.project_id===id)?b.replace(/^(\d+) ja$/,(m,a)=>+a===1?'1 Zusage':a+' Zusagen'):'',
    shift:()=>von('besetzt'),check:()=>von('erledigt'),tt:()=>von('erledigt'),
    fb:()=>b==='neu'?'Deine Antwort fehlt noch':von('geantwortet')||'Ergebnis',det:()=>'Zeitraum und Personen'}[key]();
  return s||'Noch leer'}
if(MOD_ON('module_linie')){document.documentElement.classList.add('m299');
  const X0=xsec;xsec=function(id,key,title,badge,open,body){
    if(!ML_KEYS.includes(key))return X0.apply(this,arguments);
    if(key==='kids')body=body.replace(/<span class="hint">\d+ Eintr(ag|äge)<\/span>/,'<span class="grow"></span>');/*Anzahl steht schon in der Zeile (Punkte)*/
    const h=X0(id,key,title,key==='kids'?badge:'',open,body);
    return h.replace('<section class="card xs">','<section class="card xs ml">').replace(/<span class="car[^"]*">.*?<\/span>/,'')
      .replace(`<span class="gt">${title}</span>`,`<span class="gt">${title}</span>${key==='kids'&&badge?'':`<span class="mls">${mlStand(id,key,badge)}</span>`}`)}}

// Screenshots für die Hilfe (app/hilfe/img/*.jpg) aus der Demo: Mitglied Anna, Projektleiterin Petra (Präfix pl_), Handy 390 px, Dashboard 1280 px.
// Aufruf über build_hilfe.py (baut vorher die Demo). Einzelne Bilder: node tests/hilfe_shots.js name1,name2
const {chromium}=require('playwright');const path=require('path');
const OUT=process.env.HILFE_OUT||path.resolve(__dirname,'../app/hilfe/img'),DEMO='file://'+path.resolve(__dirname,'../_build/demo/index.html');
const ANNA='00000000-0000-4000-8000-000000000004',PETRA='00000000-0000-4000-8000-000000000003';
const LINK='https://gkgrkooperationstool.netlify.app/';
let fehler=0;
(async()=>{const b=await chromium.launch(),only=process.argv[2]?process.argv[2].split(','):null;
 const page=async(theme='light',who=ANNA,w=390,h=780)=>{const p=await b.newPage({locale:'de-DE',timezoneId:'Europe/Berlin',viewport:{width:w,height:h},deviceScaleFactor:w>900?1.5:2});p.setDefaultTimeout(4000);p.on('pageerror',e=>{fehler++;console.log('JS-Fehler',e.message)});
  await p.addInitScript(()=>{try{for(let i=1;i<8;i++)localStorage.setItem('kt-intro:00000000-0000-4000-8000-00000000000'+i,'1')}catch(e){}});/*M258 Einführung überspringen*/
  await p.goto(DEMO);await p.waitForTimeout(600);await p.selectOption('#demorole',who);await p.waitForTimeout(400);
  const ds=p.locator('button:has-text("Verstanden")');if(await ds.count()){await ds.first().click();await p.waitForTimeout(400)}/*Datenschutz-Hinweis*/
  await p.evaluate(()=>{S.phAsked=1;S.pushAsked=1;S.modal=null;/*Rechte wie live (Stand 01.01.2027)*/const LV=[['termin_neu','mit','y'],['termin_aendern','mit','e'],['termin_aendern','pl','y'],['gruppen','pl','y'],['ver_loeschen','pl','y'],['ta_verwalten','pl','y']];RECHTE=(RECHTE||[]).filter(r=>!LV.some(l=>l[0]===r.aktion&&l[1]===r.rolle)).concat(LV.map(l=>({aktion:l[0],rolle:l[1],stufe:l[2]})));render()});
  await p.addStyleTag({content:'#demobar,#toast{display:none!important}*{animation:none!important;transition:none!important}'});await p.evaluate(t=>{document.documentElement.dataset.theme=t},theme);return p};
 const go=async(p,v,sel=null)=>{await p.evaluate(([v,sel])=>{S.view=v;S.sel=sel;S.ed=null;S.modal=null;S.modp=null;S.tbm=null;window.scrollTo(0,0);render()},[v,sel]);await p.waitForTimeout(400)};
 const shot=async(p,name,loc,o={})=>{if(only&&!only.includes(name))return;const f=path.join(OUT,name+'.jpg');await p.mouse.move(0,0);
  await p.evaluate(l=>{const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode())if(/^\s*file:\/\//.test(n.nodeValue))n.nodeValue=l},LINK);/*Demo-Pfad nicht zeigen*/
  if(loc){if(await loc.evaluate(e=>!e.closest('.modal')&&(e.matches('section.card,.bsed,.qform,.stack')&&getComputedStyle(e).paddingLeft==='0px')))await loc.evaluate(e=>{e.style.setProperty('padding','10px 12px','important');e.style.setProperty('margin','0','important');e.style.background=getComputedStyle(document.body).backgroundColor==='rgba(0, 0, 0, 0)'?'#e4e6ea':''});
   if(!o.leiste)await p.evaluate(()=>document.querySelectorAll('#tabs,#top').forEach(x=>x.style.visibility='hidden'));if(o.kopf)await p.evaluate(()=>document.querySelector('#top').style.visibility='');
   await loc.scrollIntoViewIfNeeded();await p.waitForTimeout(120);const bb=await loc.boundingBox();
   if(o.max&&bb.height>o.max){await loc.evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-10));await p.waitForTimeout(120);const c=await loc.boundingBox();await p.screenshot({path:f,type:'jpeg',quality:74,clip:{x:c.x,y:c.y,width:c.width,height:Math.min(o.max,780-c.y)}})}
   else await loc.screenshot({path:f,type:'jpeg',quality:74});
   await p.evaluate(()=>document.querySelectorAll('#tabs,#top').forEach(x=>x.style.visibility=''))}
  else await p.screenshot({path:f,type:'jpeg',quality:74});console.log('ok',name)};
 const sec=(p,t)=>p.locator('section.card').filter({has:p.locator(`h2:has-text("${t}"), .gt:has-text("${t}"), button:has-text("${t}")`)}).first();
 const mod=(p,jump)=>p.locator(`[data-act="xtog"][data-id="${jump}"]`).first().locator('xpath=ancestor::section[1]');
 const click=async(p,s)=>{await (s.includes('[')||s.startsWith('#')?p.locator(s):p.locator(`button:has-text("${s}")`)).first().click();await p.waitForTimeout(400)};
 const box=p=>p.locator('#modal .modal').first();
 const fill=async(p,o)=>{for(const [k,v] of Object.entries(o)){const l=p.locator('#'+k);if(await l.count())await l.first().fill(String(v));else{fehler++;console.log('FEHLT Feld',k)}}};
 const teil=async(n,fn)=>{try{await fn()}catch(e){fehler++;console.log('FEHLER',n,e.message.split('\n')[0])}};

 const anna=async()=>{let p=await page();
  for(const a of ['login','register']){await p.evaluate(a=>{S.auth=a;render()},a);await p.waitForTimeout(250);await shot(p,'anmelden_'+a)}
  await p.close();p=await page();
  await teil('neues',async()=>{await go(p,'today');await shot(p,'aktuell');await shot(p,'bestaetigen',sec(p,'Bitte bestätigen'));await shot(p,'aktuell_anfragen',sec(p,'Offen für dich'),{max:560});await shot(p,'nachrichten',sec(p,'Neue Nachrichten'));
   await p.evaluate(()=>{document.querySelector('#main').style.visibility='hidden'});await shot(p,'leiste',p.locator('#tabs'),{leiste:1});await p.evaluate(()=>{document.querySelector('#main').style.visibility=''});await shot(p,'kopf',p.locator('#top'),{leiste:1})});
  await teil('fenster',async()=>{await go(p,'today');await p.locator('text=Frühstück: Teilnahme').first().click();await p.waitForTimeout(400);await shot(p,'fenster',box(p))});
  await teil('training',async()=>{await go(p,'today');await click(p,'[data-act="akopen"]');await click(p,'#modal [data-v="nein"]');await fill(p,{'ak-gr':'Spätschicht'});await shot(p,'training',box(p))});
  await teil('projekt',async()=>{await go(p,'projects');await shot(p,'projekte');await go(p,'projects','p2');await shot(p,'projekt')});
  await teil('module',async()=>{await go(p,'projects','p5');await shot(p,'besetzung',mod(p,'bes:p5'),{max:600});await shot(p,'umfragen',mod(p,'poll:p5'));await click(p,'[data-id="chat:p5"][data-act="xtog"]');await shot(p,'chat',mod(p,'chat:p5'));
   await go(p,'projects','p2');await shot(p,'zusagen',mod(p,'rsvp:p2'),{max:420});await shot(p,'checklisten',mod(p,'check:p2'));await shot(p,'termin_aufgaben',mod(p,'tt:p2'));await click(p,'[data-id="notes:p2"][data-act="xtog"]');await shot(p,'notizen',mod(p,'notes:p2'));
   await go(p,'projects','p12');await shot(p,'rueckmeldung',sec(p,'Rückmeldung'))});
  await teil('meins',async()=>{await go(p,'meins');await shot(p,'meins_liste');await click(p,'button[data-act="xtog"]:has-text("Jahreshauptversammlung")');await p.evaluate(()=>{document.querySelectorAll('.mlrow.op').forEach(e=>{if(e.innerText.includes('Jahreshaupt'))window.scrollBy(0,e.getBoundingClientRect().top-100)})});await p.waitForTimeout(300);await shot(p,'termin');
   await go(p,'meins');await click(p,'Kalender');await shot(p,'meins_kalender')});
  await teil('konto',async()=>{await go(p,'konto');await shot(p,'konto');await click(p,'Frage stellen');await shot(p,'frage_admin',box(p));await go(p,'konto');await click(p,'Push-Einstellungen');await shot(p,'push',sec(p,'Push-Einstellungen'));await shot(p,'daten',sec(p,'Datenschutz'))});
  await p.close();p=await page('dark');await go(p,'today');await shot(p,'dunkel')};

 const petra=async()=>{const p=await page('light',PETRA);
  const np=async(o,d)=>{await p.evaluate(([o,d])=>{if(o.ed)npEdit(o.ed);else npOpen('');Object.assign(S.draft,d||{});S.modal.st=o.st;render()},[o,d]);await p.waitForTimeout(350)};
  const V={'np-t':'Kinderkarneval 2027','np-b':'Nachmittag für Familien im Vereinsheim'};
  await teil('neu',async()=>{await go(p,'projects');await np({st:0},V);await shot(p,'pl_neu_was',box(p));
   await p.evaluate(()=>{S.draft['np-g']=['g1'];S.modal.st=2;render()});await p.waitForTimeout(300);await shot(p,'pl_neu_wer',box(p));
   await p.evaluate(()=>{S.draft['np-m']=['rsvp','polls','besetzung'];S.modal.st=3;render()});await p.waitForTimeout(300);await shot(p,'pl_neu_module',box(p))});
  await teil('kopf',async()=>{await go(p,'projects','p1');await shot(p,'pl_projekt');await click(p,'[data-act="xtog"][data-id="kids:p1"]');await shot(p,'pl_aufgaben',mod(p,'kids:p1'),{max:640});const w=p.locator('[data-act="copy"][data-id="p1"]').first().locator('xpath=..');await shot(p,'pl_werkzeug',w);
   await np({ed:'p1',st:2});await shot(p,'pl_bearbeiten',box(p));await go(p,'projects','p40');await shot(p,'pl_entwurf')});
  await teil('formulare',async()=>{await go(p,'projects','p2');await click(p,'Neue Teilnahme');const f=p.locator('button:has-text("Teilnahme anlegen")').first().locator('xpath=ancestor::*[contains(@class,"card") or contains(@class,"qform") or contains(@class,"stack")][1]');await shot(p,'pl_teilnahme',f);
   await go(p,'projects','p5');await click(p,'Neue Umfrage');await shot(p,'pl_umfrage',mod(p,'poll:p5'))});
  await teil('besetzung',async()=>{await go(p,'projects','p6');await go(p,'projects','p5');await click(p,'Neue Besetzung');await p.evaluate(()=>{const k='bs-p5';Object.assign(S.draft,{'be-dt-p5':addDays(TODAY,3),[k+'-q']:'Wer hilft an der Theke?',[k+'-e0']:'Theke',[k+'-mn0']:'2',[k+'-mx0']:'3',[k+'-z0']:1,[k+'-v0']:'18:00',[k+'-b0']:'00:00',[k+'-d0']:'120',[k+'-e1']:'Kasse',[k+'-mn1']:'1',[k+'-mx1']:'2'});render()});await p.waitForTimeout(300);
   await shot(p,'pl_besetzung',p.locator('.bsed').first());await go(p,'projects','p5');await click(p,'[data-act="dzpick"][data-id="ods1"]');await p.locator('#modal label:has-text("Anna")').first().click();await p.waitForTimeout(200);await shot(p,'pl_einteilen',box(p));await p.evaluate(()=>{S.modal=null;render()});});
  await teil('rueck',async()=>{await np({ed:'p12',st:4});await click(p,'#modal button:has-text("Fragen der")');await shot(p,'pl_fragen',box(p))});
  await teil('kopie',async()=>{await go(p,'projects','p1');await p.evaluate(()=>{S.modal={copy:'p1'};render()});await p.waitForTimeout(300);await shot(p,'pl_kopieren',box(p));});
  await teil('termin',async()=>{await go(p,'today');await click(p,'[data-act="tmnew"]');await p.evaluate(()=>{Object.assign(S.draft,{'tm-t':'Stammtisch','tm-d':addDays(TODAY,7),'tm-z1':'20:00','tm-z2':'23:00'});render()});await p.waitForTimeout(300);await shot(p,'pl_termin1',box(p));
   await p.evaluate(()=>{S.draft['tm-st']=2;render()});await p.waitForTimeout(300);await fill(p,{'tm-o':'Gaststätte Zur Post'});await click(p,'#modal button:has-text("Für wen")');await p.evaluate(()=>{S.draft['tm-g']=['g1'];S.draft['tm-u']=['00000000-0000-4000-8000-000000000005'];render()});await p.waitForTimeout(300);await shot(p,'pl_termin2',box(p));
   await p.evaluate(()=>{S.draft['tm-st']=3;render()});await p.waitForTimeout(300);await shot(p,'pl_termin3',box(p))});
  await teil('training',async()=>{await go(p,'today');await click(p,'[data-act="tmnew"]');await click(p,'#modal [data-v="training"]');await p.evaluate(()=>{Object.assign(S.draft,{'ak-d':addDays(TODAY,7),'ak-z1':'19:00','ak-z2':'21:00'});akFrSet();render()});await p.waitForTimeout(300);await shot(p,'pl_training',box(p));
   await go(p,'today');await click(p,'[data-act="akopen"]');for(const x of ['ja','offen']){const g=p.locator('#modal .k-'+x+' .akgh');if(x==='ja'){await g.click();await p.waitForTimeout(300)}}await shot(p,'pl_training_liste',box(p));
   await go(p,'akstat');await shot(p,'pl_statistik')});
  await teil('absage',async()=>{await go(p,'today');await shot(p,'pl_absage',sec(p,'Absagen'))})};

 const dash=async()=>{const p=await page('light',PETRA,1280,800);
  const dk=async o=>{await p.evaluate(o=>{S.view='dash';S.sel=null;S.modal=null;Object.assign(DK(),o);render()},o);await p.waitForTimeout(400)};
  await teil('dash',async()=>{await dk({mode:'neu',text:'Adventssingen 2027\n  Theke\n    Glühwein\n    Kasse\n  Garderobe\n  Werbung\n    Plakate'});await p.evaluate(()=>{const t=document.querySelector('#main textarea');if(t)t.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(400);await shot(p,'pl_dash_neu');
   await dk({mode:'blick'});await shot(p,'pl_dash_blick');await dk({mode:'tm'});await p.evaluate(()=>document.querySelectorAll('[data-wort="Sprechen"]').forEach(b=>b.dataset.wort='Löschen'));await shot(p,'pl_dash_termine');await dk({mode:'grp'});await p.locator('.grpc,.trow2,.field,div').filter({hasText:/^Fanfarenzug/}).locator('[data-wort="Ändern"]').first().click();await p.waitForTimeout(400);await shot(p,'pl_gruppen');
   await dk({mode:'blick'});await p.locator('[data-act="dkwiz"]').nth(1).click();await p.waitForTimeout(500);await shot(p,'pl_dash_wiz')})};
 await Promise.all([teil('anna',anna),teil('petra',petra),teil('dash',dash)]);
 await b.close();if(fehler){console.log(fehler+' Fehler');process.exitCode=1}})();

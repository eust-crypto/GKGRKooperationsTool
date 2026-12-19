// Screenshots für die Hilfe (app/hilfe/img/*.jpg) aus der Demo, Rolle Mitglied Anna, Handy 390 px.
// Aufruf über build_hilfe.py (baut vorher die Demo).
const {chromium}=require('playwright');const path=require('path');
const OUT=path.resolve(__dirname,'../app/hilfe/img'),DEMO='file://'+path.resolve(__dirname,'../_build/demo/index.html');
const ANNA='00000000-0000-4000-8000-000000000004',PETRA='00000000-0000-4000-8000-000000000003';
(async()=>{const b=await chromium.launch(),only=process.argv[2]?process.argv[2].split(','):null;
 const page=async(theme='light',who=ANNA)=>{const p=await b.newPage({viewport:{width:390,height:780},deviceScaleFactor:2});p.on('pageerror',e=>console.log('JS-Fehler',e.message));
  await p.addInitScript(()=>{try{for(let i=1;i<8;i++)localStorage.setItem('kt-intro:00000000-0000-4000-8000-00000000000'+i,'1')}catch(e){}});/*M258 Einführung überspringen*/
  await p.goto(DEMO);await p.waitForTimeout(600);await p.selectOption('#demorole',who);await p.waitForTimeout(400);
  await p.evaluate(()=>{S.phAsked=1;S.modal=null;render()});await p.addStyleTag({content:'#demobar{display:none!important}'});await p.evaluate(t=>{document.documentElement.dataset.theme=t},theme);return p};
 const go=async(p,v,sel=null,extra)=>{await p.evaluate(([v,sel])=>{S.view=v;S.sel=sel;S.ed=null;S.modal=null;S.modp=null;S.tbm=null;window.scrollTo(0,0);render()},[v,sel]);await p.waitForTimeout(250);if(extra)await extra(p);await p.waitForTimeout(200)};
 const shot=async(p,name,loc,keep)=>{if(only&&!only.includes(name))return;const f=path.join(OUT,name+'.jpg');
  if(loc){if(!keep)await p.addStyleTag({content:'#tabs{visibility:hidden!important}'});await loc.scrollIntoViewIfNeeded();await loc.screenshot({path:f,type:'jpeg',quality:72});await p.addStyleTag({content:'#tabs{visibility:visible!important}'})}
  else await p.screenshot({path:f,type:'jpeg',quality:72});console.log('ok',name)};
 const sec=(p,t)=>p.locator('section.card').filter({has:p.locator(`h2:has-text("${t}"), .gt:has-text("${t}"), button:has-text("${t}")`)}).first();
 const click=async(p,t)=>{await p.locator(`button:has-text("${t}")`).first().click();await p.waitForTimeout(300)};

 let p=await page();
 // Anmeldung
 for(const a of ['login','register']){await p.evaluate(a=>{S.auth=a;render()},a);await p.waitForTimeout(250);await shot(p,'anmelden_'+a)}
 await p.evaluate(()=>{S.auth='ok';render()});await p.close();p=await page();
 // Aktuell
 await go(p,'today');await shot(p,'aktuell');
 await shot(p,'aktuell_anfragen',sec(p,'Offen für dich'));
 await shot(p,'aktuell_verantwortung',(await sec(p,'Projektverantwortung').count())?sec(p,'Projektverantwortung'):p.locator('#spaet'));
 await go(p,'today',null,async p=>{await p.locator('text=Frühstück: Teilnahme').first().click();await p.waitForTimeout(400)});await shot(p,'fenster');
 await p.evaluate(()=>{S.modal=null;render()});
 await shot(p,'leiste',p.locator('#tabs'),1);await shot(p,'kopf',p.locator('#top'));
 // Projekte
 await go(p,'projects');await shot(p,'projekte');
 await go(p,'projects','p1');await shot(p,'projekt');
 await go(p,'projects','p5');await shot(p,'dienste',sec(p,'Schichtplan'));await shot(p,'umfragen',sec(p,'Umfragen'));
 await go(p,'projects','p5',async p=>{await sec(p,'Chat').locator('button').first().click()});await shot(p,'chat',sec(p,'Chat'));
 await go(p,'projects','p2');await shot(p,'zusagen',sec(p,'Anwesenheit'));await shot(p,'checklisten',sec(p,'Checklisten'));
 await shot(p,'termin_aufgaben',sec(p,'Aufgaben mit Termin'));
 await go(p,'projects','p2',async p=>{await sec(p,'Notizen').locator('button').first().click()});await shot(p,'notizen',sec(p,'Notizen'));
 await go(p,'projects','p12');await shot(p,'rueckmeldung',sec(p,'Rückmeldung'));
 // Meins
 await go(p,'meins');await shot(p,'meins_liste');
 await go(p,'meins',null,async p=>{await click(p,'Kalender')});await shot(p,'meins_kalender');
 await go(p,'meins',null,async p=>{await click(p,'Liste');await p.locator('button[data-act="xtog"]:has-text("Jahreshauptversammlung")').first().click();await p.waitForTimeout(300)});await shot(p,'termin',p.locator('.tmsub').first().locator('xpath=../..'));
 // Konto
 await go(p,'konto');await shot(p,'konto');
 await go(p,'konto',null,async p=>{await click(p,'Push-Einstellungen')});await shot(p,'push',sec(p,'Push-Einstellungen'));
 await p.close();
 p=await page('dark');await go(p,'today');await shot(p,'dunkel');
 // Projektleitung (Petra), Bilder mit Präfix pl_
 p=await page('light',PETRA);
 const set=async o=>{await p.evaluate(o=>{Object.assign(S,o);render()},o);await p.waitForTimeout(350)};
 const fld=t=>p.locator('.field').filter({has:p.locator('.lbl',{hasText:new RegExp('^'+t,'i')})}).first();
 await go(p,'projects');await set({modal:{parent:''}});await shot(p,'pl_neu',p.locator('#modal .modal, #modal > *').first());
 await go(p,'projects','p1');await set({tbm:'p1'});await shot(p,'pl_menue');
 await go(p,'projects','p1');await set({modp:'p1'});
 if(await fld('Mitglieder dürfen').count())await shot(p,'pl_rechte',fld('Mitglieder dürfen'));/*seit M170 nicht mehr da*/
 await shot(p,'pl_einstellungen',p.locator('.field').filter({has:p.locator('.lbl',{hasText:/mit Zugriff/i})}).first().locator('xpath=..'));
 await go(p,'projects','p12');await set({modp:'p12'});await shot(p,'pl_fragen',fld('Fragen der'));
 await go(p,'projects','p1',async p=>{await sec(p,'Aufgaben').locator('button').first().click()});await shot(p,'pl_aufgaben',sec(p,'Aufgaben'));
 await go(p,'projects','p5',async p=>{await click(p,'Neuer Dienst')});await shot(p,'pl_dienst',sec(p,'Schichtplan'));
 await go(p,'projects','p2',async p=>{await click(p,'Neue Abfrage')});await shot(p,'pl_abfrage',sec(p,'Anwesenheit'));
 await go(p,'projects','p5',async p=>{await click(p,'Neue Umfrage')});await shot(p,'pl_umfrage',sec(p,'Umfragen'));
 await go(p,'today');await p.locator('[data-act="tmnew"]').first().click();await p.waitForTimeout(400);await shot(p,'pl_termin');
 await go(p,'admin');await shot(p,'pl_gruppen');
 await go(p,'projects','__arch');await shot(p,'pl_archiv');
 await go(p,'projects','p1');await set({modal:{copy:'p1'}});await shot(p,'pl_kopieren');
 // Dashboard am PC (1280 px)
 p=await b.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1.5});await p.goto(DEMO);await p.waitForTimeout(600);await p.selectOption('#demorole',PETRA);await p.waitForTimeout(400);
 await p.evaluate(()=>{S.phAsked=1;S.modal=null;render()});await p.addStyleTag({content:'#demobar{display:none!important}'});
 const dk=async o=>{await p.evaluate(o=>{S.view='dash';S.sel=null;S.modal=null;const d=DK();Object.assign(d,o);render()},o);await p.waitForTimeout(400)};
 await dk({mode:'neu',text:'Adventssingen 2027\n  Theke\n    Glühwein\n    Kasse\n  Garderobe\n  Werbung\n    Plakate'});await p.evaluate(()=>{const t=document.querySelector('#main textarea');if(t)t.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(400);await shot(p,'pl_dash_neu');
 await dk({mode:'blick'});await shot(p,'pl_dash_blick');
 await dk({mode:'blick'});const w=p.locator('[data-act="dkwiz"]').nth(1);if(await w.count()){await w.click();await p.waitForTimeout(500);await shot(p,'pl_dash_wiz')}
 await b.close()})();

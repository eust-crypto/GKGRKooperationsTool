// Screenshots für die Hilfe (app/hilfe/img/*.jpg) aus der Demo, Rolle Mitglied Anna, Handy 390 px.
// Aufruf über build_hilfe.py (baut vorher die Demo).
const {chromium}=require('playwright');const path=require('path');
const OUT=path.resolve(__dirname,'../app/hilfe/img'),DEMO='file://'+path.resolve(__dirname,'../_build/demo/index.html');
const ANNA='00000000-0000-4000-8000-000000000004';
(async()=>{const b=await chromium.launch(),only=process.argv[2]?process.argv[2].split(','):null;
 const page=async(theme='light')=>{const p=await b.newPage({viewport:{width:390,height:780},deviceScaleFactor:2});p.on('pageerror',e=>console.log('JS-Fehler',e.message));
  await p.goto(DEMO);await p.waitForTimeout(600);await p.selectOption('#demorole',ANNA);await p.waitForTimeout(400);
  await p.addStyleTag({content:'#demobar{display:none!important}'});await p.evaluate(t=>{document.documentElement.dataset.theme=t},theme);return p};
 const go=async(p,v,sel=null,extra)=>{await p.evaluate(([v,sel])=>{S.view=v;S.sel=sel;S.ed=null;window.scrollTo(0,0);render()},[v,sel]);await p.waitForTimeout(250);if(extra)await extra(p);await p.waitForTimeout(200)};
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
 await shot(p,'aktuell_anfragen',sec(p,'Offene Anfragen'));
 await shot(p,'aktuell_verantwortung',sec(p,'Projektverantwortung'));
 await shot(p,'leiste',p.locator('#tabs'),1);await shot(p,'kopf',p.locator('#top'));
 // Projekte
 await go(p,'projects');await shot(p,'projekte');
 await go(p,'projects','p1');await shot(p,'projekt');
 await go(p,'projects','p5');await shot(p,'dienste',sec(p,'Schichtplan'));await shot(p,'umfragen',sec(p,'Umfragen'));
 await go(p,'projects','p5',async p=>{await sec(p,'Chat').locator('button').first().click()});await shot(p,'chat',sec(p,'Chat'));
 await go(p,'projects','p2');await shot(p,'zusagen',sec(p,'Anwesenheit'));await shot(p,'checklisten',sec(p,'Checklisten'));
 await go(p,'projects','p2',async p=>{await sec(p,'Notizen').locator('button').first().click()});await shot(p,'notizen',sec(p,'Notizen'));
 await go(p,'projects','p12');await shot(p,'rueckmeldung',sec(p,'Rückmeldung'));
 await go(p,'projects','p5',async p=>{await p.locator('section.dhead button[data-act="edit"], section.dhead [aria-label*="earbeiten"]').first().click()});await shot(p,'projekt_details');
 await go(p,'projects','p5',async p=>{await p.evaluate(()=>{S.modp='p5';render()})});await shot(p,'folgen',p.locator('.field').filter({has:p.locator('button[data-act="follow"]')}).first());
 // Meins
 await go(p,'meins');await shot(p,'meins_liste');
 await go(p,'meins',null,async p=>{await click(p,'Kalender')});await shot(p,'meins_kalender');
 await go(p,'meins',null,async p=>{await click(p,'Liste');await p.locator('button[data-act="xtog"]:has-text("Jahreshauptversammlung")').first().click();await p.waitForTimeout(300)});await shot(p,'termin',p.locator('.tmsub').first().locator('xpath=../..'));
 // Konto
 await go(p,'konto');await shot(p,'konto');
 await go(p,'konto',null,async p=>{await click(p,'Push-Einstellungen')});await shot(p,'push',sec(p,'Push-Einstellungen'));
 await p.close();
 p=await page('dark');await go(p,'today');await shot(p,'dunkel');
 await b.close()})();

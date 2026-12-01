(function(){
const TODAY=new Date();const iso=n=>{const d=new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ts=(n,h)=>new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+n,h||9,0).toISOString();
const U={bernd:'00000000-0000-4000-8000-000000000001',vera:'00000000-0000-4000-8000-000000000002',petra:'00000000-0000-4000-8000-000000000003',anna:'00000000-0000-4000-8000-000000000004',max:'00000000-0000-4000-8000-000000000005',gerd:'00000000-0000-4000-8000-000000000006'};
const P=(id,parent,root,title,o)=>Object.assign({id,parent_id:parent,root_id:root,title,description:'',notes:'',status:'offen',start_date:null,due_date:null,start_time:null,end_time:null,wish:'',feedback_questions:['Das Projekt selbst','Die Zusammenarbeit','Hat es Spaß gemacht?','Organisation und Absprachen'],created_by:U.petra,created_at:ts(-30),visibility:'offen',archived_at:null,deleted_at:null,sort:0,modules:[]},o||{});
const DATA={
 app_meta:[{key:'schema_version',value:'2.19.0'}],
 profiles:[
  {last_active:ts(0,21),id:U.bernd,name:'Bernd Beispiel',status:'active',role:'admin',is_admin:true,created_at:ts(-60)},
  {last_active:ts(0,9),id:U.vera,name:'Vera Vorstand',status:'active',role:'vorstand',is_admin:false,created_at:ts(-60)},
  {last_active:ts(-1,18),id:U.petra,name:'Petra Projektleiterin',status:'active',role:'projektleiter',is_admin:false,created_at:ts(-50)},
  {last_active:ts(-3),id:U.anna,name:'Anna Mitglied',status:'active',role:'mitglied',is_admin:false,created_at:ts(-40)},
  {last_active:ts(-12),id:U.max,name:'Max Mitglied',status:'active',role:'mitglied',is_admin:false,created_at:ts(-40)},
  {id:U.gerd,name:'Gerd Gast',status:'active',role:'gast',gast_bis:iso(60),is_admin:false,created_at:ts(-10)},
  {id:'00000000-0000-4000-8000-000000000007',name:'Nina Neu',status:'pending',role:'mitglied',is_admin:false,group_wish:['g1','g2'],created_at:ts(-1)}],
 profile_emails:[],
 projects:[
  P('p1',null,'p1','11.11. Session',{start_date:iso(3),due_date:iso(5),status:'arbeit',modules:['chat'],created_at:ts(-40)}),
  P('p2','p1','p1','Frühstück',{due_date:iso(2),status:'arbeit',modules:['rsvp','checks','chat'],created_at:ts(-39)}),
  P('p3','p1','p1','Saal dekorieren',{start_date:iso(2),due_date:iso(3),modules:['chat'],created_at:ts(-38)}),
  P('p4','p3','p1','Tischdeko basteln',{due_date:iso(1),created_at:ts(-37)}),
  P('p5','p1','p1','Getränke und Theke',{due_date:iso(3),status:'offen',modules:['shifts','polls','chat'],created_at:ts(-36)}),
  P('p13','p1','p1','Plakate aufhängen',{due_date:iso(-2),status:'offen',created_at:ts(-30)}),
  P('p14','p1','p1','Kostüme sammeln',{status:'offen',created_at:ts(-30)}),
  P('p15','p1','p1','Saalmiete überweisen',{due_date:iso(-1),status:'erledigt',created_at:ts(-30)}),
  P('p16',null,'p16','Adventsmarkt-Stand',{start_date:iso(4),due_date:iso(6),status:'offen',created_at:ts(-10)}),
  P('p6',null,'p6','Rosenmontagszug',{start_date:iso(95),due_date:iso(97),created_at:ts(-20)}),
  P('p7','p6','p6','Wagen bauen',{due_date:iso(80),created_at:ts(-19)}),
  P('p8',null,'p8','Garde-Training',{start_date:iso(20),due_date:iso(20),visibility:'geschlossen',created_at:ts(-15)}),
  P('p9',null,'p9','Vorstandsklausur',{start_date:iso(30),due_date:iso(30),visibility:'geheim',created_by:U.vera,created_at:ts(-14)}),
  P('p10',null,'p10','Sommerfest 2026',{start_date:iso(-120),due_date:iso(-120),status:'erledigt',archived_at:ts(-90),created_at:ts(-200)}),
  P('p11','p10','p10','Bierwagen',{status:'erledigt',created_at:ts(-199)}),
  P('p12',null,'p12','Weihnachtsfeier',{start_date:iso(-12),due_date:iso(-12),status:'erledigt',modules:['chat','feedback'],feedback_sent_at:ts(-10),created_at:ts(-60)})],
 project_members:[
  {project_id:'p1',user_id:U.petra,role:'leitung',added_at:ts(-40)},{project_id:'p1',user_id:U.gerd,role:'mitglied',added_at:ts(-9)},{project_id:'p1',user_id:U.anna,role:'mitglied',added_at:ts(-39)},
  {project_id:'p2',user_id:U.anna,role:'verantwortlich',added_at:ts(-38)},
  {project_id:'p13',user_id:U.anna,role:'verantwortlich',added_at:ts(-30)},{project_id:'p14',user_id:U.anna,role:'verantwortlich',added_at:ts(-30)},{project_id:'p16',user_id:U.anna,role:'verantwortlich',added_at:ts(-10)},{project_id:'p15',user_id:U.anna,role:'verantwortlich',added_at:ts(-30)},
  {project_id:'p5',user_id:U.max,role:'verantwortlich',added_at:ts(-35)},
  {project_id:'p4',user_id:U.max,role:'verantwortlich',added_at:ts(-35)},
  {project_id:'p6',user_id:U.petra,role:'leitung',added_at:ts(-20)},
  {project_id:'p8',user_id:U.petra,role:'leitung',added_at:ts(-15)},{project_id:'p8',user_id:U.max,role:'mitglied',added_at:ts(-14)},
  {project_id:'p9',user_id:U.vera,role:'leitung',added_at:ts(-14)},
  {project_id:'p10',user_id:U.petra,role:'leitung',added_at:ts(-200)},
  {project_id:'p12',user_id:U.petra,role:'leitung',added_at:ts(-60)},{project_id:'p12',user_id:U.anna,role:'verantwortlich',added_at:ts(-59)},{project_id:'p12',user_id:U.max,role:'verantwortlich',added_at:ts(-59)}],
 feedback_done:[{project_id:'p12',user_id:U.petra},{project_id:'p12',user_id:U.max}],feedback_answers:[{id:1,project_id:'p12',comment:'Tolle Stimmung, das Essen war super!'},{id:2,project_id:'p12',comment:'Der Saal war etwas laut.'}],feedback_ratings:[[1,[3,3,3,2]],[2,[2,3,3,1]]].flatMap(([aid,rs])=>['Das Projekt selbst','Die Zusammenarbeit','Hat es Spaß gemacht?','Organisation und Absprachen'].map((q,i)=>({answer_id:aid,question:q,rating:rs[i]}))),
 groups:[{id:'g0',name:'Alle',is_all:true},{id:'g1',name:'Garde',registrable:true},{id:'g2',name:'Technik',registrable:true}],
 group_members:[{group_id:'g1',user_id:U.anna}],group_requests:[{group_id:'g2',user_id:U.anna,created_at:ts(-1)}],project_groups:[{project_id:'p6',group_id:'g0'},{project_id:'p1',group_id:'g1'}],join_requests:[],
 rsvp_queries:[{id:'q1',project_id:'p2',title:'Frühstück: Teilnahme',note:'Bitte bis Freitag antworten, damit wir Brötchen bestellen können.',max_ja:1,sort:1,created_by:U.petra,created_at:ts(-3)},{id:'q2',project_id:'p2',title:'Aufbau am Vortag',sort:2,created_by:U.max,created_at:ts(-3,10)}],
 rsvps:[{query_id:'q1',project_id:'p2',user_id:U.petra,answer:'ja',updated_at:ts(-1)},{query_id:'q1',project_id:'p2',user_id:U.max,answer:'vielleicht',updated_at:ts(-1)}],
 shifts:[{id:'s1',project_id:'p5',created_by:U.petra,title:'Aufbau Theke',note:'Treffpunkt Hintereingang, Arbeitshandschuhe mitbringen.',datum:iso(4),zeit:'16:00–18:00 Uhr',slots:3,created_at:ts(-5)},{id:'s2',project_id:'p5',title:'Ausschank früh',datum:iso(5),zeit:'19:00–21:00 Uhr',slots:2,created_at:ts(-5)}],
 shift_nos:[],free_hidden:[],push_prefs:[],owner_suggestions:[],
 shift_signups:[{shift_id:'s1',user_id:U.max,created_at:ts(-4)},{shift_id:'s2',user_id:U.petra,created_at:ts(-4)},{shift_id:'s2',user_id:U.max,created_at:ts(-4)}],
 checklists:[{id:'l1',project_id:'p2',title:'Einkauf',sort:1,created_by:U.anna,created_at:ts(-3)},{id:'l2',project_id:'p2',title:'Aufbau',sort:2,created_by:U.max,created_at:ts(-3,10)}],
 checklist_items:[{id:'c1',project_id:'p2',list_id:'l1',text:'Brötchen bestellen',done:true,done_by:U.anna,done_at:ts(-1),sort:1,created_at:ts(-3)},{id:'c2',project_id:'p2',list_id:'l2',text:'Kaffeemaschine holen',done:false,sort:2,created_at:ts(-3)},{id:'c3',project_id:'p2',list_id:'l1',text:'Marmelade und Aufschnitt kaufen',done:false,sort:3,created_at:ts(-3)}],
 polls:[{id:'q1',project_id:'p5',question:'Welches Fass nehmen wir?',multi:false,closed:false,created_by:U.max,created_at:ts(-3)}],
 poll_options:[{id:'o1',poll_id:'q1',text:'Pils',sort:0},{id:'o2',poll_id:'q1',text:'Kölsch',sort:1},{id:'o3',poll_id:'q1',text:'Alkoholfrei',sort:2}],
 poll_votes:[{option_id:'o2',poll_id:'q1',user_id:U.petra},{option_id:'o2',poll_id:'q1',user_id:U.max}],
 termine:[{id:'t1',title:'Jahreshauptversammlung',datum:iso(6),beginn:'19:30',ende:'22:00',ort:'Vereinsheim',beschreibung:'Tagesordnung kommt per Mitteilung. Danach gemütliches Beisammensein.',created_by:U.vera,created_at:ts(-5)},
  {id:'t2',title:'Stammtisch',datum:iso(1),beginn:'20:00',ende:null,ort:'Gaststätte Zur Post',beschreibung:null,created_by:U.petra,created_at:ts(-4)},
  {id:'t3',title:'Ordensfest der Garde',datum:iso(13),beginn:'18:00',ende:'23:00',ort:'Bürgerhaus',beschreibung:'Weiße Handschuhe mitbringen.',created_by:U.petra,created_at:ts(-3)},
  {id:'t4',title:'Helau-Frühschoppen',datum:iso(22),beginn:'11:00',ende:'14:00',ort:'Marktplatz',beschreibung:null,created_by:U.bernd,created_at:ts(-2)}],
 termin_groups:[{termin_id:'t3',group_id:'g1'}],termin_unfollow:[],
 termin_polls:[{id:'tp1',termin_id:'t1',question:'Isst du danach mit?',multi:false,closed:false,sort:0,created_by:U.vera,created_at:ts(-5)},{id:'tp2',termin_id:'t1',question:'Brauchst du eine Mitfahrgelegenheit?',multi:false,closed:false,sort:1,created_by:U.vera,created_at:ts(-5)},{id:'tp3',termin_id:'t3',question:'Wer hilft beim Aufbau?',multi:true,closed:false,sort:0,created_by:U.petra,created_at:ts(-3)}],
 termin_options:[{id:'to1',poll_id:'tp1',termin_id:'t1',text:'Ja',sort:0},{id:'to2',poll_id:'tp1',termin_id:'t1',text:'Nein',sort:1},{id:'to5',poll_id:'tp2',termin_id:'t1',text:'Ja, bitte',sort:0},{id:'to6',poll_id:'tp2',termin_id:'t1',text:'Nein',sort:1},{id:'to7',poll_id:'tp2',termin_id:'t1',text:'Ich kann jemanden mitnehmen',sort:2},{id:'to3',poll_id:'tp3',termin_id:'t3',text:'Freitag',sort:0},{id:'to4',poll_id:'tp3',termin_id:'t3',text:'Samstag früh',sort:1}],
 termin_votes:[{option_id:'to1',poll_id:'tp1',termin_id:'t1',user_id:U.petra},{option_id:'to1',poll_id:'tp1',termin_id:'t1',user_id:U.vera},{option_id:'to2',poll_id:'tp1',termin_id:'t1',user_id:U.max},{option_id:'to7',poll_id:'tp2',termin_id:'t1',user_id:U.vera}],
 messages:[{id:'m1',project_id:'p1',user_id:U.petra,body:'Willkommen zur Session! Hier koordinieren wir alles.',created_at:ts(-2,10)},{id:'m2',project_id:'p2',user_id:U.anna,body:'Ich bin ab 8 Uhr da.',created_at:ts(-1,18)},{id:'m3',project_id:'p5',user_id:U.max,body:'Die Fässer kommen am Freitag.',created_at:ts(-1,12)}],
 notifications:[],audit_log:[],project_notes:[{id:'n1',project_id:'p2',user_id:U.anna,body:'Bäckerei bestellt bis Donnerstag, Tel. 0123 456',created_at:ts(-2)},{id:'n2',project_id:'p2',user_id:U.max,body:'Kaffeemaschine steht im Keller.',created_at:ts(-1)}]};
DATA.profiles.filter(p=>p.role!=='gast'&&p.status==='active').forEach(p=>DATA.group_members.push({group_id:'g0',user_id:p.id}));
DATA.group_members.push({group_id:'g1',user_id:U.anna},{group_id:'g1',user_id:U.max});
const fbPeople=root=>{const ids=new Set(DATA.project_members.filter(m=>DATA.projects.some(p=>p.id===m.project_id&&p.root_id===root)&&['leitung','verantwortlich'].includes(m.role)).map(m=>m.user_id));
 DATA.shift_signups.forEach(z=>{const sh=DATA.shifts.find(h=>h.id===z.shift_id);if(sh&&DATA.projects.some(p=>p.id===sh.project_id&&p.root_id===root))ids.add(z.user_id)});
 DATA.rsvps.forEach(z=>{if(z.answer==='ja'&&DATA.projects.some(p=>p.id===z.project_id&&p.root_id===root))ids.add(z.user_id)});return [...ids]};
const fbInvite=r=>{if(!r.parent_id&&r.status==='erledigt'&&(r.modules||[]).includes('feedback')&&!r.feedback_sent_at){r.feedback_sent_at=new Date().toISOString();fbPeople(r.id).forEach(u=>DATA.notifications.push({id:Date.now()+Math.random(),user_id:u,project_id:r.id,kind:'rueckmeldung',text:'Wie war „'+r.title+'“? Bitte gib kurz eine anonyme Rückmeldung (ein Fingertipp).',read:false,created_at:new Date().toISOString()}))}};
let N=100;const cur=()=>window.__U||U.anna;
const me=()=>DATA.profiles.find(p=>p.id===cur());
const rootOf=id=>{const p=DATA.projects.find(x=>x.id===id);return p?DATA.projects.find(x=>x.id===p.root_id)||p:null};
function canView(user,pid){const pr=DATA.profiles.find(p=>p.id===user);if(!pr||pr.status!=='active')return false;const r=rootOf(pid);if(!r)return false;
 if(r.published_at===null)return r.created_by===user||['admin','vorstand'].includes(pr.role)||DATA.project_members.some(m=>m.user_id===user&&m.project_id===r.id&&m.role==='leitung');
 if(r.created_by===user&&pr.role!=='gast')return true;
 if(DATA.project_members.some(m=>m.user_id===user&&(DATA.projects.find(x=>x.id===m.project_id)||{}).root_id===r.id))return true;
 if(pr.role!=='gast'&&DATA.project_groups.some(g=>g.project_id===r.id&&DATA.group_members.some(m=>m.group_id===g.group_id&&m.user_id===user)))return true;
 if(pr.role==='gast')return false;if(r.visibility==='offen')return true;if(r.visibility==='geschlossen'&&pr.role==='vorstand')return true;return false}
const vis=pid=>canView(cur(),pid);
const BYPROJ=new Set(['rsvp_queries','checklists','project_notes','rsvps','shifts','checklist_items','polls','messages','project_members','project_groups','join_requests']);
const D1=86400000,dadd=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*D1).toISOString().slice(0,10),ddiff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/D1);
function derive(){DATA.projects.forEach(p=>{if(!p.parent_id){p.due_offset=null;return}const r=DATA.projects.find(x=>x.id===p.root_id),ref=r&&(r.start_date||r.due_date),own=p.due_date||p.start_date;
 if(p.due_offset==null&&ref&&own)p.due_offset=ddiff(own,ref);
 if(p.due_offset!=null&&ref){p.due_date=dadd(ref,p.due_offset);p.start_date=null}})}
function tmVis(t){const p=me();if(!p||p.status!=='active')return false;if(['admin','vorstand'].includes(p.role)||t.created_by===p.id)return true;const gs=DATA.termin_groups.filter(g=>g.termin_id===t.id).map(g=>g.group_id);if(!gs.length)return p.role!=='gast';return gs.some(g=>DATA.group_members.some(m=>m.group_id===g&&m.user_id===p.id))}
function visible(table,r){
 if(table==='projects')return vis(r.id)&&!(false);
 if(table==='project_members'||table==='project_groups'||table==='rsvps'||table==='shifts'||table==='checklist_items'||table==='polls'||table==='messages'||table==='project_notes'||table==='checklists'||table==='rsvp_queries')return vis(r.project_id);
 if(table==='shift_signups'||table==='shift_nos'){const s=DATA.shifts.find(x=>x.id===r.shift_id);return s&&vis(s.project_id)}
 if(table==='poll_options'||table==='poll_votes'){const q=DATA.polls.find(x=>x.id===(r.poll_id));return q&&vis(q.project_id)}
 if(table==='termine')return tmVis(r);
 if(table==='termin_groups'||table==='termin_polls'||table==='termin_options'||table==='termin_votes'){const t=DATA.termine.find(x=>x.id===r.termin_id);return t&&tmVis(t)}
 if(table==='notifications'||table==='free_hidden'||table==='push_prefs'||table==='termin_unfollow')return r.user_id===cur();
 if(table==='group_requests')return r.user_id===cur()||me().role==='admin';
 return true}
function B(table){DATA[table]=DATA[table]||[];const f=[];const b={_op:'select',_o:[],_l:null,_s:false,_ret:false,
 select(){if(b._op!=='select')b._ret=true;return b},order(k,o){b._o.push([k,!(o&&o.ascending===false)]);return b},limit(n){b._l=n;return b},
 eq(k,v){f.push(r=>r[k]===v);return b},in(k,a){f.push(r=>a.includes(r[k]));return b},contains(k,a){f.push(r=>[].concat(r[k]||[]).some(x=>a.includes(x))&&a.every(x=>(r[k]||[]).includes(x)));return b},
 single(){b._s=true;return b},insert(r){b._op='insert';b._r=r;return b},update(r){b._op='update';b._r=r;return b},delete(){b._op='delete';return b},upsert(r,o){b._op='upsert';b._r=r;b._u=o;return b},
 then(res,rej){return Promise.resolve(run()).then(res,rej)}};
 const m=r=>f.every(g=>g(r));
 const defaults=(r)=>{const id=r.id||('x'+(++N)+'-'+Math.random().toString(36).slice(2,6));const base={id,created_at:new Date().toISOString(),...(['shifts','polls','rsvp_queries','checklists','project_notes'].includes(table)?{created_by:cur()}:{})};
  if(table==='projects'){Object.assign(base,{description:'',notes:'',status:'offen',wish:'',created_by:cur(),sort:0,visibility:'offen',archived_at:null,deleted_at:null,modules:[],start_date:null,due_date:null});if(!r.parent_id)base.published_at=null}
  if(table==='messages')base.user_id=cur();if(table==='termine')base.created_by=cur();if(table==='termin_polls'){base.created_by=cur();base.closed=false;base.multi=false}if(table==='polls'){base.created_by=cur();base.closed=false;base.multi=false}
  if(table==='checklist_items'){base.done=false}if(table==='join_requests'){base.user_id=cur();base.status='offen'}
  if(table==='project_members')base.added_at=new Date().toISOString();
  return Object.assign(base,r)};
 function sel(){let T=DATA[table].filter(r=>visible(table,r)&&m(r));
  b._o.slice().reverse().forEach(([k,asc])=>{T=T.slice().sort((a,c)=>(a[k]>c[k]?1:a[k]<c[k]?-1:0)*(asc?1:-1))});if(b._l)T=T.slice(0,b._l);return T}
 function run(){const T=DATA[table];
  if(table==='project_stubs'){const out=DATA.projects.filter(p=>!p.parent_id&&p.visibility==='geschlossen'&&p.published_at!==null&&!p.deleted_at&&!vis(p.id)).map(p=>({id:p.id,title:p.title,start_date:p.start_date,due_date:p.due_date,visibility:p.visibility,leitung:DATA.project_members.filter(x=>x.project_id===p.id&&x.role==='leitung').map(x=>(DATA.profiles.find(q=>q.id===x.user_id)||{}).name),my_request:(DATA.join_requests.find(j=>j.project_id===p.id&&j.user_id===cur())||{}).status||null}));return {data:out,error:null}}
  if(b._op==='select'){if(table==='projects')derive();const d=sel();return {data:b._s?d[0]:d,error:null}}
  if(b._op==='insert'){const raw=[].concat(b._r);if(table==='projects'&&raw.length>1&&raw.some(r=>'visibility' in r)&&raw.some(r=>!('visibility' in r)))return {data:null,error:{message:'null value in column "visibility" of relation "projects" violates not-null constraint'}};const rows=raw.map(defaults);
   if(table==='shift_signups'){const s=DATA.shifts.find(x=>x.id===rows[0].shift_id);if(T.filter(z=>z.shift_id===s.id).length>=s.slots)return {error:{message:'Diese Schicht ist schon voll besetzt.'}}}
   if(table==='shift_signups')rows.forEach(r=>{DATA.shift_nos=DATA.shift_nos.filter(z=>!(z.shift_id===r.shift_id&&z.user_id===r.user_id))});
   if(table==='shift_nos')rows.forEach(r=>{DATA.shift_signups=DATA.shift_signups.filter(z=>!(z.shift_id===r.shift_id&&z.user_id===r.user_id))});
   rows.forEach(r=>{if(table==='projects'){const par=r.parent_id?T.find(x=>x.id===r.parent_id):null;r.root_id=par?par.root_id:r.id}T.push(r)});if(table==='projects')derive();
   return {data:b._s?rows[0]:rows,error:null}}
  if(b._op==='upsert'){[].concat(b._r).forEach(r=>{const key=table==='rsvps'?z=>z.query_id===r.query_id&&z.user_id===r.user_id:table==='project_members'?z=>z.project_id===r.project_id&&z.user_id===r.user_id:table==='push_prefs'?z=>z.user_id===r.user_id:null;const k=key?T.findIndex(key):-1;if(k>=0){if(!(b._u&&b._u.ignoreDuplicates))T[k]={...T[k],...r}}else T.push(defaults(r))});return {error:null}}
  if(b._op==='update'){T.forEach(r=>{if(m(r)){const clr=table==='projects'&&'due_offset' in b._r&&b._r.due_offset==null&&r.due_offset!=null&&!('due_date' in b._r);Object.assign(r,b._r);if(clr){r.due_date=null;r.start_date=null}if(table==='projects')fbInvite(r);if(table==='checklist_items'&&'done' in b._r){r.done_by=b._r.done?cur():null;r.done_at=b._r.done?new Date().toISOString():null}if(table==='projects'&&'modules' in b._r){const have=x=>({rsvp:DATA.rsvps.some(q=>q.project_id===r.id),shifts:DATA.shifts.some(q=>q.project_id===r.id),checks:DATA.checklist_items.some(q=>q.project_id===r.id),polls:DATA.polls.some(q=>q.project_id===r.id),chat:DATA.messages.some(q=>q.project_id===r.id)})[x]}}});if(table==='projects')derive();return {error:null}}
  if(b._op==='delete'){const del=T.filter(m);DATA[table]=T.filter(r=>!m(r));if(table==='termine')del.forEach(d=>['termin_groups','termin_polls','termin_options','termin_votes','termin_unfollow'].forEach(k=>{DATA[k]=DATA[k].filter(x=>x.termin_id!==d.id)}));if(table==='termin_polls')del.forEach(d=>['termin_options','termin_votes'].forEach(k=>{DATA[k]=DATA[k].filter(x=>x.poll_id!==d.id)}));if(table==='projects'){del.forEach(d=>{DATA.project_members=DATA.project_members.filter(x=>x.project_id!==d.id)})}return {error:null}}
  return {error:null}}
 return b}
window.__fake={auth:{getSession:async()=>({data:{session:{user:{id:cur(),email:'demo@gkgr.de'}}}}),onAuthStateChange(){},signOut:async()=>({}),signInWithPassword:async()=>({data:{session:{}}}),signUp:async()=>({}),resetPasswordForEmail:async()=>({}),updateUser:async()=>({})},
 channel(){const c={on(){return c},subscribe(){return c}};return c},removeAllChannels:async()=>{},from:B,
 rpc:async(n,a)=>{if(n==='publish_project'){const r=DATA.projects.find(x=>x.id===a.p_id);if(r&&r.published_at===null)r.published_at=new Date().toISOString();return {data:true,error:null}}if(n==='db_groesse')return {data:{gesamt:23400000,tabellen:[{name:'notifications',bytes:6200000},{name:'projects',bytes:2100000},{name:'chat_messages',bytes:1500000},{name:'profiles',bytes:90000}]},error:null};if(n==='request_group'){if(!DATA.group_requests.some(r=>r.group_id===a.p_group&&r.user_id===cur()))DATA.group_requests.push({group_id:a.p_group,user_id:cur(),created_at:new Date().toISOString()});return {data:null,error:null}}
  if(n==='leave_group'){DATA.group_members=DATA.group_members.filter(m=>!(m.group_id===a.p_group&&m.user_id===cur()));return {data:null,error:null}}
  if(n==='answer_group_request'){const g=DATA.groups.find(x=>x.id===a.p_group);DATA.group_requests=DATA.group_requests.filter(r=>!(r.group_id===a.p_group&&r.user_id===a.p_user));if(a.p_ok)DATA.group_members.push({group_id:a.p_group,user_id:a.p_user});DATA.notifications.push({id:'gq'+Date.now(),user_id:a.p_user,kind:'mitteilung',title:'Gruppenanfrage '+(a.p_ok?'bestätigt':'abgelehnt'),text:(a.p_ok?'Du bist jetzt in der Gruppe „':'Deine Anfrage für die Gruppe „')+(g?g.name:'')+(a.p_ok?'“.':'“ wurde abgelehnt.'),sender_id:cur(),created_at:new Date().toISOString(),read:false});return {data:null,error:null}}
  if(n==='suggest_owners'){let c=0;a.p_rows.forEach(r=>{if(DATA.project_members.some(m=>m.project_id===r.project_id&&m.user_id===r.user_id))return;if(DATA.owner_suggestions.some(z=>z.project_id===r.project_id&&z.user_id===r.user_id))return;DATA.owner_suggestions.push({project_id:r.project_id,user_id:r.user_id,from_title:r.from_title,created_by:cur()});c++});[...new Set(a.p_rows.map(r=>r.user_id))].forEach(u=>DATA.notifications.push({id:Date.now()+Math.random(),user_id:u,project_id:a.p_rows.find(r=>r.user_id===u).project_id,kind:'zuordnung',text:'Vorschlag: Du warst im Vorjahr verantwortlich.',read:false,created_at:new Date().toISOString()}));return {data:c,error:null}}if(n==='answer_owner_suggestion'){DATA.owner_suggestions=DATA.owner_suggestions.filter(z=>!(z.project_id===a.p_project&&z.user_id===cur()));if(a.p_accept&&!DATA.project_members.some(m=>m.project_id===a.p_project&&m.user_id===cur()))DATA.project_members.push({project_id:a.p_project,user_id:cur(),role:'verantwortlich',added_at:new Date().toISOString()});return {data:'ok',error:null}}if(n==='move_project'){const x=DATA.projects.find(p=>p.id===a.p_id),t=DATA.projects.find(p=>p.id===a.p_parent);if(!x||!t||!x.parent_id)return {data:null,error:{message:'Eintrag nicht gefunden'}};const rootOf=p=>{while(p.parent_id)p=DATA.projects.find(z=>z.id===p.parent_id);return p};if(rootOf(x).id!==rootOf(t).id)return {data:null,error:{message:'Verschieben geht nur innerhalb derselben Veranstaltung'}};const dep=p=>{let d=0;while(p.parent_id){p=DATA.projects.find(z=>z.id===p.parent_id);d++}return d};const ds=id=>[id,...DATA.projects.filter(z=>z.parent_id===id&&!z.deleted_at).flatMap(z=>ds(z.id))];const ids=ds(x.id);if(ids.includes(t.id))return {data:null,error:{message:'Ein Eintrag lässt sich nicht in sich selbst verschieben'}};const h=Math.max(...ids.map(i=>dep(DATA.projects.find(z=>z.id===i))))-dep(x);if(dep(t)+1+h>2)return {data:null,error:{message:'Zu tief: Es sind höchstens drei Ebenen erlaubt'}};x.parent_id=t.id;x.sort=Math.max(0,...DATA.projects.filter(z=>z.parent_id===t.id).map(z=>z.sort||0))+10;return {data:'ok',error:null}}if(n==='delete_own_account'){DATA.profiles=DATA.profiles.filter(p=>p.id!==cur());return {data:null,error:null}}if(n==='delete_member'){const me=DATA.profiles.find(p=>p.id===cur()),t=DATA.profiles.find(p=>p.id===a.target);if(!t)return {data:null,error:{message:'Mitglied nicht gefunden'}};if(a.target===cur())return {data:null,error:{message:'Das eigene Konto lässt sich hier nicht löschen'}};if(t.role==='admin'&&me.role!=='admin')return {data:null,error:{message:'Einen Admin darf nur ein Admin löschen'}};DATA.profiles=DATA.profiles.filter(p=>p.id!==a.target);['group_members','project_members','rsvps','shift_signups','poll_votes','messages','feedback_done'].forEach(k=>{if(DATA[k])DATA[k]=DATA[k].filter(r=>r.user_id!==a.target)});DATA.projects.forEach(p=>{if(p.created_by===a.target)p.created_by=cur()});return {data:null,error:null}}if(n==='registration_groups')return {data:DATA.groups.filter(g=>g.registrable&&!g.is_all).map(g=>({id:g.id,name:g.name})),error:null};if(n==='feedback_load'){const me=DATA.profiles.find(p=>p.id===cur()),roots=DATA.projects.filter(p=>!p.parent_id&&!p.deleted_at&&p.feedback_sent_at);const mine=roots.filter(p=>fbPeople(p.id).includes(cur())).map(p=>({project_id:p.id,done:DATA.feedback_done.some(d=>d.project_id===p.id&&d.user_id===cur())}));const isL=p=>me.role==='admin'||p.created_by===cur()||DATA.project_members.some(m=>m.project_id===p.id&&m.user_id===cur()&&m.role==='leitung');const sums=roots.filter(p=>isL(p)||(me.role!=='gast'&&canView(cur(),p.id)&&DATA.feedback_answers.some(x=>x.project_id===p.id))).map(p=>{const ids=DATA.feedback_answers.filter(x=>x.project_id===p.id).map(x=>x.id),L=isL(p);const qq=p.feedback_questions.map(q=>{const rs=DATA.feedback_ratings.filter(r=>r.question===q&&ids.includes(r.answer_id)),t=rs.length,c=v=>rs.filter(r=>r.rating===v).length,f=v=>L?c(v):(t?Math.round(100*c(v)/t):0);return {q,gut:f(3),egal:f(2),schlecht:f(1)}});return L?{project_id:p.id,lead:true,invited:fbPeople(p.id).length,answered:DATA.feedback_done.filter(d=>d.project_id===p.id).length,q:qq,comments:DATA.feedback_answers.filter(x=>x.project_id===p.id&&x.comment).map(x=>x.comment)}:{project_id:p.id,lead:false,q:qq}});return {data:{mine,sums},error:null}}if(n==='give_feedback'){if(DATA.feedback_done.some(d=>d.project_id===a.p&&d.user_id===cur()))return {data:null,error:{message:'Du hast schon geantwortet.'}};const id=Date.now();DATA.feedback_done.push({project_id:a.p,user_id:cur()});DATA.feedback_answers.push({id,project_id:a.p,comment:(a.c||'').trim()||null});a.r.forEach(x=>DATA.feedback_ratings.push({answer_id:id,question:x.q,rating:x.r}));return {data:null,error:null}}if(n==='send_broadcast'){const ids=new Set(DATA.group_members.filter(m=>a.p_groups.includes(m.group_id)&&m.user_id!==cur()).map(m=>m.user_id));ids.forEach(u=>DATA.notifications.push({id:Date.now()+Math.random(),user_id:u,project_id:null,kind:'mitteilung',text:a.p_body,title:a.p_title,sender_id:cur(),read:false,created_at:new Date().toISOString()}));return {data:ids.size,error:null}}if(n==='rights_preview'){const out=[];DATA.projects.filter(p=>!p.parent_id&&!p.deleted_at).forEach(p=>{const ok=canView(a.target,p.id);const lvl=ok?'sieht Inhalt':(p.visibility==='geschlossen'?'sieht nur Titel':'unsichtbar');
   if(p.visibility==='geheim'&&!vis(p.id)){out.push({root_id:p.id,title:'(geheim)',visibility:p.visibility,level:lvl,sees_content:ok})}else out.push({root_id:p.id,title:p.title,visibility:p.visibility,level:lvl,sees_content:ok})});return {data:out,error:null}}return {data:null,error:null}},
 storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:''}}),upload:async()=>({})})}};
window.supabase={createClient:()=>window.__fake};
window.__DEMO={users:[['Admin',U.bernd,'Bernd Beispiel'],['Vorstand',U.vera,'Vera Vorstand'],['Projektleiterin',U.petra,'Petra Projektleiterin'],['Mitglied',U.anna,'Anna Mitglied'],['Gast',U.gerd,'Gerd Gast']],start:U.anna};
window.__U=U.anna;
})();

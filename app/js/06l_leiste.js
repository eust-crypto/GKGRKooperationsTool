/* ---------- M240–M244 Leiste und Formulare ruhiger (18.12.2026) ----------
   M240 ak_texte_kurz: neue Termine (Termin, Training, Auftritt) nicht in der Vergangenheit (Datum min=heute + Prüfung beim Speichern).
   M241 meins_vor: Meins vor Projekte. M242 start_meins: Start in Meins, wenn Neues leer ist.
   M243 projekte_pl: Reiter Projekte nur für Admin/Projektleiter oder Mitglieder mit mindestens einem Projekt.
   M244 gruppen_weg: Reiter Gruppen (Projektleiter) entfällt. */
{const N0=navItems;navItems=function(){let a=N0();
  if(MOD_ON('gruppen_weg'))a=a.filter(i=>!(i.id==='admin'&&i.t==='Gruppen'));
  if(MOD_ON('projekte_pl')&&!(isAdm()||role()==='projektleiter')&&!NODES.some(x=>!x.parent))a=a.filter(i=>i.id!=='projects');
  if(MOD_ON('meins_vor')){const p=a.findIndex(i=>i.id==='projects'),m=a.findIndex(i=>i.id==='meins');if(p>=0&&m>p){const [x]=a.splice(m,1);a.splice(p,0,x)}}
  return a}}
// M240: Datum neuer Termine nicht vor heute
const kvNeu=()=>MOD_ON('ak_texte_kurz')&&S.modal&&(S.modal.tm==='new'||S.modal.akf==='new');
{const F0=tmForm;tmForm=function(){const h=F0();return kvNeu()?h.replace('id="tm-d" data-in="gen"',`id="tm-d" data-in="gen" min="${TODAY}"`):h}}
{const F0=akForm;akForm=function(){const h=F0();return kvNeu()?h.replace('id="ak-d" data-in="gen"',`id="ak-d" data-in="gen" min="${TODAY}"`):h}}
const kvAlt=p=>{if(!kvNeu())return false;const el=$('#'+p+'-d'),d=el?el.value:String(S.draft[p+'-d']||'');if(d&&d<TODAY){toast('Der Tag liegt in der Vergangenheit. Bitte heute oder später wählen.');return true}return false};
{const E0=tmStErr;tmStErr=function(){return E0()||(kvNeu()&&String(S.draft['tm-d']||'')<TODAY&&S.draft['tm-d']?'Der Tag liegt in der Vergangenheit. Bitte heute oder später wählen.':'')}}
{const T0=tmAct;tmAct=async function(a,e,id,v){if(a.dataset.act==='tmsave'&&kvAlt('tm'))return true;return T0(a,e,id,v)}}
{const A0=akAct;akAct=async function(a,e,id,v){if(a.dataset.act==='aksave'&&kvAlt('ak'))return true;return A0(a,e,id,v)}}
// M242: Start in Meins, wenn unter Neues nichts steht (nur einmal nach dem Anmelden)
let kvSync=false;{const Y0=sync;sync=async function(){const r=await Y0.apply(this,arguments);kvSync=true;return r}}
{const R0=render;let done=false;render=function(){if(!done&&kvSync&&MOD_ON('start_meins')&&!S.auth&&S.user&&S.view==='today'){done=true;const n=navItems().find(i=>i.id==='today');if(n&&!n.b)S.view='meins'}return R0.apply(this,arguments)}}

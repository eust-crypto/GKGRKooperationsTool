/* ---------- M206 Elferrat-Kleiderordnung beim Termin (Schalter elferrat_info, SQL 69) ----------
   Ist die Gruppe „Elferrat“ bei „Für wen?“ gewählt, erscheint im Termin-Formular „Kleiderordnung“:
   Zivil / Ornat / Schild (Einfachwahl, optional) plus freier Hinweis. Angezeigt als „Elferratsinfo“
   nur für Elferratsmitglieder. Sichtschutz liegt in der DB (Tabelle termin_elferrat, RLS). */
let TME=[];
const ELF_ON=()=>MOD_ON('elferrat_info')&&!MOD_ON('elferrat_aus')/*M216 vorerst unsichtbar, Daten bleiben*/&&TM_ON();
const ELF_K=[['zivil','Zivil'],['ornat','Ornat'],['schild','Schild']];
const elfGrp=()=>GROUPS.find(g=>String(g.name||'').trim().toLowerCase()==='elferrat');
const isElf=()=>{const g=elfGrp();return !!g&&GMEM.some(m=>m.group_id===g.id&&m.user_id===S.user)};
const tmElf=t=>TME.find(x=>x.termin_id===t.id);
// M210: Elferrat gewählt ODER „Alle“ (keine Gruppe, Elferrat mitgemeint)
const elfSel=()=>{const g=elfGrp();if(!g)return false;const s=S.draft['tm-g']||[];return s.includes(g.id)||(MOD_ON('elferrat_alle')&&!s.length&&!(S.draft['tm-u']||[]).length)};
{const L0=DB.load;DB.load=async function(){const p=ELF_ON()?sb.from('termin_elferrat').select('*').then(x=>x,()=>({error:1})):null;/*M259*/const d=await L0.call(DB);
  if(p){const r=await p;d.tme=r.error||!r.data?[]:r.data}
  return d}}
{const A0=apply;apply=function(d){A0(d);TME=d.tme||[]}}

// Anzeige im Termin: nur für Elferratsmitglieder
function tmElfInfo(t){
  if(!ELF_ON()||!isElf())return '';const x=tmElf(t);if(!x||(!x.kleidung&&!x.notiz))return '';
  const k=(ELF_K.find(z=>z[0]===x.kleidung)||[])[1];
  return `<div class="tmelf"><span class="tmelfh">Elferratsinfo</span>${k?`<b>Kleiderordnung: ${esc(k)}</b>`:''}${x.notiz?`<span>${esc(x.notiz)}</span>`:''}</div>`;
}
// Formular: nur wenn Elferrat gewählt ist
function tmElfForm(){
  if(!ELF_ON())return '';if(!elfSel())return '';const alle=!(S.draft['tm-g']||[]).length;
  const k=S.draft['tm-elk']||'',n=S.draft['tm-eln']!==undefined?S.draft['tm-eln']:'';
  return `<div class="field tmelff${alle?'':''}"><span class="lbl">Kleiderordnung Elferrat (optional)</span>
  <div class="tmg" role="group" aria-label="Kleiderordnung">${ELF_K.map(([v,l])=>`<button class="tmchip${k===v?' on':''}" data-act="tmelk" data-v="${v}" aria-pressed="${k===v}">${l}</button>`).join('')}</div>
  <input type="text" id="tm-eln" data-in="gen" maxlength="300" value="${esc(n)}" placeholder="Ergänzung, z. B. Orden anlegen" aria-label="Ergänzung zur Kleiderordnung" style="margin-top:8px">
  <span class="hint">${alle?'Bei „Alle“ ist der Elferrat dabei. ':''}Nur der Elferrat sieht das.</span></div>`;
}
function tmElfFill(t){delete S.draft['tm-elk'];delete S.draft['tm-eln'];if(!t||!ELF_ON())return;const x=tmElf(t);if(x){S.draft['tm-elk']=x.kleidung||'';S.draft['tm-eln']=x.notiz||''}}
// Speichern je Termin (auch bei Serien), nach dem Speichern der Gruppen
async function tmElfSave(tid){
  if(!ELF_ON())return;const on=elfSel();
  const el=$('#tm-eln'),notiz=(el?el.value.trim():String(S.draft['tm-eln']||'').trim()).slice(0,300)||null,kleidung=S.draft['tm-elk']||null,old=TME.find(x=>x.termin_id===tid);
  if(on&&(kleidung||notiz))await DB.run(sb.from('termin_elferrat').upsert({termin_id:tid,kleidung,notiz,updated_by:S.user,updated_at:new Date().toISOString()}));
  else if(old)await DB.run(sb.from('termin_elferrat').delete().eq('termin_id',tid));
}
function tmElfAct(a,id,v){if(a.dataset.act!=='tmelk')return false;const el=$('#tm-eln');if(el)S.draft['tm-eln']=el.value;S.draft['tm-elk']=S.draft['tm-elk']===v?'':v;return true}

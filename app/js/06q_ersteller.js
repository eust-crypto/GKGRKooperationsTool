/* ---------- M273 Ersteller im Termin-Fenster (Schalter termin_ersteller, kein SQL) ----------
   Kreis mit Initialen in jedem geöffneten Termin (Neues, Meins, Training/Auftritt). Antippen zeigt Name und Telefon
   (ohne E-Mail), Schließen führt zurück zum Termin. Nicht in der zugeklappten Meins-Zeile. */
const erP=t=>MOD_ON('termin_ersteller')&&t&&t.created_by?uid(t.created_by):null;
function erBtn(t){const p=erP(t);if(!p)return '';
  return `<button class="erb mneu" data-act="ersteller" data-id="${p.id}" data-v="${esc(t.title||(typeof akTit==='function'&&t.typ?akTit(t):''))}" title="Erstellt von ${esc(p.name)}" aria-label="Erstellt von ${esc(p.name)}, Kontakt zeigen"><span>Von</span><span class="av c${p.c}" aria-hidden="true">${ini(p.name)}</span></button>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act=ersteller]');if(!b)return;e.preventDefault();e.stopPropagation();
  S.modal={ph:[b.dataset.id],phc:{termin:b.dataset.v},er:1,prev:S.modal||null};render()},true);

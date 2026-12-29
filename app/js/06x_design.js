/* ---------- M292, M294, M296–M298 Ruhigeres Design (29.12.2026, kein SQL) ----------
   M292 Chat im Dunkelmodus lesbar · M294 Beschriftung mittig · M296 reine Symboltasten ohne Linie
   M297 Farbe nur mit Bedeutung (Abschnitte neutral) · M298 flache Karten. Regeln stehen in styles.css je Klasse am <html>. */
for(const [k,c] of [['chat_dunkel','m292'],['beschriftung_mittig','m294'],['symbol_ohne_linie','m296'],['farbe_bedeutung','m297'],['karten_flach','m298']])if(MOD_ON(k))document.documentElement.classList.add(c);
/*M297 Abschnittsfarben neutral, Rot/Grün/Gelb/Blau bleiben für Zustände*/
if(MOD_ON('farbe_bedeutung')){const N=['transparent','var(--text)','var(--mn)'];Object.keys(MC).forEach(k=>{MC[k]=N});NOTEC.splice(0,3,...N)}
/*M296 Tasten ohne Text bekommen .ico (per CSS nicht erkennbar)*/
function markIco(){if(!MOD_ON('symbol_ohne_linie'))return;document.querySelectorAll('#main .btn,#modal .btn,#top .btn').forEach(b=>b.classList.toggle('ico',!b.textContent.trim()&&!!b.querySelector('svg')))}
{const R0=render;render=function(){const r=R0.apply(this,arguments);markIco();return r}}

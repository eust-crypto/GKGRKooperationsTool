/*M225 Termin-Felder farblich mit ihrer Taste verbunden, M227 Schiebeschalter und moderne x-Tasten (nur CSS-Schalter am <html>)*/
if(MOD_ON('termin_farbe'))document.documentElement.classList.add('m225');
if(MOD_ON('felder_kompakt'))document.documentElement.classList.add('m228');
if(MOD_ON('datum_nebeneinander'))document.documentElement.classList.add('m229');
if(MOD_ON('ohne_erklaerung'))document.documentElement.classList.add('m231');
if(MOD_ON('tasten_modern'))document.documentElement.classList.add('m227');
if(MOD_ON('tasten_eckig'))document.documentElement.classList.add('m291');
if(MOD_ON('tasten_text'))document.documentElement.classList.add('m293');

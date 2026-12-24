/* ---------- M284 Sanfte Bewegungen (24.12.2026, Schalter bewegung, kein SQL) ----------
   render() baut die Seite jedes Mal neu. Deshalb merkt sich diese Datei vorher den alten Stand, vergleicht danach und
   bewegt nur, was sich geändert hat. Verschwundene Teile (gelöscht, zugeklappt) sind die alten Elemente selbst: Sie werden
   kurz wieder eingehängt und schrumpfen weg. „Bewegung reduzieren“ am Gerät schaltet alles ab.
   1 Antwort-Tasten · 2 Neues und Zähler · 3 Expander · 4 Schritt-Fenster · 5 Reiterwechsel · 6 Löschen · 7 Kalender */
const BEW=()=>MOD_ON('bewegung')&&!!Element.prototype.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
const BW={ghosts:[],base:null};
const bwEase='cubic-bezier(.2,.8,.2,1)',BW_ROW='.trow2,.mlrow,.poll,.shift,.ckrow,.edrow,.note-i,.msg,.shgrp,.list>*,.chips>.chip',BW_ANS='.ans,.rcol .seg button,.akb,.akmb,.opt';
const bwK=b=>b.dataset.act+'|'+(b.dataset.id||'')+'|'+(b.dataset.v||'');
function bwRows(root){const M=new Map();const l=root.querySelectorAll(BW_ROW);if(l.length>500)return M;
  l.forEach(e=>{if(e.closest('.bwg'))return;const i=e.matches('[data-id]')?e:e.querySelector('[data-id]');if(!i)return;
    const id=i.dataset.act==='edtog'?i.dataset.id.split(':')[1]:i.dataset.id;let k=e.classList[0]+'|'+id,n=1;while(M.has(k))k=e.classList[0]+'|'+id+'#'+n++;M.set(k,{e,h:e.offsetHeight})});return M}
function bwTogs(){const M=new Map();document.querySelectorAll('#main [aria-expanded][data-act],#modal [aria-expanded][data-act]').forEach(b=>{if(b.closest('.bwg'))return;const k=bwK(b);if(!M.has(k))M.set(k,{b,on:b.getAttribute('aria-expanded')==='true',p:b.parentElement,n:b.parentElement.childElementCount})});return M}
function bwBadges(){const M=new Map();document.querySelectorAll('#tabs button,#side .nav button').forEach(b=>{const g=b.querySelector('.badge');M.set((b.closest('#tabs')?'t':'s')+b.dataset.id,g?+g.textContent||0:0)});return M}
function bwStep(){const p=document.querySelector('#modal .tmv2p');return p?{n:p.querySelectorAll('.on').length,f:(document.querySelector('#modal .modal')||{}).className.replace(/ (anim|still)/g,'')}:null}
function bwAns(){const M=new Map();document.querySelectorAll('#main [aria-pressed],#modal [aria-pressed]').forEach(b=>{if(!b.matches(BW_ANS)||b.closest('.bwg'))return;const c=getComputedStyle(b),i=b.querySelector(':scope>i');M.set(bwK(b),{on:b.getAttribute('aria-pressed')==='true',bg:c.backgroundColor,co:c.color,bo:c.borderTopColor,w:i?i.style.width:null})});return M}
function bwSnap(){const m=$('#main');return {at:S.view+'|'+(S.sel||''),view:S.view,modal:!!document.querySelector('#modal .modal'),rows:bwRows(m),togs:bwTogs(),bad:bwBadges(),step:bwStep(),ans:bwAns(),
  done:new Set([...m.querySelectorAll('.anfdone')].map(e=>{const i=e.matches('[data-id]')?e:e.querySelector('[data-id]');return i?i.dataset.id+'|'+(i.dataset.v||''):''})),cal:S.mcal.y*12+S.mcal.m}}

/* altes Element an seiner Stelle schrumpfen lassen */
function bwShrink(e,h,put){if(!h)return;const g={e,put};
  e.classList.add('bwg');e.inert=true;e.setAttribute('aria-hidden','true');e.removeAttribute('id');e.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  if(!put(e))return;BW.ghosts.push(g);const c=getComputedStyle(e),gap=parseFloat(getComputedStyle(e.parentElement).rowGap)||0;
  const a=e.animate([{height:h+'px',opacity:1,paddingTop:c.paddingTop,paddingBottom:c.paddingBottom,marginTop:c.marginTop,marginBottom:c.marginBottom},{opacity:0,offset:.6},
    {height:0,opacity:0,paddingTop:0,paddingBottom:0,marginTop:0,marginBottom:-gap+'px'}],{duration:280,easing:bwEase,fill:'forwards'});
  a.onfinish=()=>{BW.ghosts=BW.ghosts.filter(x=>x!==g);e.remove()}}
function bwGrow(l){l.forEach(e=>{const h=e.offsetHeight;if(!h)return;const c=getComputedStyle(e);e.style.overflow='hidden';
  const a=e.animate([{height:0,opacity:0,paddingTop:0,paddingBottom:0},{height:h+'px',opacity:1,paddingTop:c.paddingTop,paddingBottom:c.paddingBottom}],{duration:260,easing:bwEase});a.onfinish=a.oncancel=()=>{e.style.overflow=''}})}

/* 3 Expander: Inhalt zu einer Kopfzeile, o = Stand mit offenem, z = mit geschlossenem Inhalt */
function bwBody(o,z){const s=o.b.closest('.mlrow');if(s&&o.b.classList.contains('mlit'))return [...s.children].filter(x=>x.classList.contains('mlx'));
  const d=o.n-z.n;if(d<1||d>4)return [];const l=[];let x=o.b.nextElementSibling;while(x&&l.length<d){l.push(x);x=x.nextElementSibling}return l}
function bwTog(p,n){let ch=0;const L=[];n.forEach((t,k)=>{const o=p.get(k);if(o&&o.on!==t.on){ch++;L.push([o,t])}});if(ch>3)return ch;
  L.forEach(([o,t])=>{const car=t.b.querySelector('.car svg');if(car)car.animate([{rotate:t.on?'-90deg':'90deg'},{rotate:'0deg'}],{duration:220,easing:bwEase});
    if(t.on)bwGrow(bwBody(t,o));
    else{const anchor=()=>{const b=bwTogs().get(bwK(t.b));return b&&!b.on?(b.b.classList.contains('mlit')?b.b.closest('.mlr'):b.b):null};
      const hs=bwBody(o,t).map(e=>[e,o.hs&&o.hs.get(e)||0]);hs.reverse().forEach(([e,h])=>bwShrink(e,h,x=>{const a=anchor();if(!a)return false;a.after(x);return true}))}});
  return ch}
/* 6 Löschen (und 2: beantwortet und weg): Zeile schrumpft, die Liste rückt nach */
function bwGone(p,n){const gone=[...p].filter(([k])=>!n.has(k)),neu=[...n.keys()].filter(k=>!p.has(k)).length;if(!gone.length||gone.length>12||(neu&&S.view!=='today'))return;
  const G=new Set(gone.map(([,r])=>r.e)),out=gone.filter(([,r])=>{let q=r.e.parentElement;while(q){if(G.has(q))return false;q=q.parentElement}return true});if(out.length>6)return;
  const keys=[...p.keys()];
  out.forEach(([k,r])=>{const i=keys.indexOf(k),ok=j=>keys[j]&&!r.e.contains(p.get(keys[j]).e)&&!p.get(keys[j]).e.contains(r.e)&&r.e.classList[0]===p.get(keys[j]).e.classList[0];
    const bef=[],aft=[];for(let j=i-1;j>=0;j--)if(ok(j))bef.push(keys[j]);for(let j=i+1;j<keys.length;j++)if(ok(j))aft.push(keys[j]);
    /* zuerst Nachbarn aus derselben Liste, sonst der nächste davor oder danach */
    const same=q=>p.get(q).e.parentElement===r.e.parentElement,ord=[...bef.filter(same).slice(0,3).map(q=>[q,1]),...aft.filter(same).slice(0,3).map(q=>[q,0]),...bef.slice(0,2).map(q=>[q,1]),...aft.slice(0,2).map(q=>[q,0])];
    bwShrink(r.e,r.h,x=>{const M=bwRows($('#main'));for(const [q,af] of ord){const t=M.get(q);if(t){af?t.e.after(x):t.e.before(x);return true}}return false})})}
/* 2 Zähler zählt sichtbar herunter */
function bwBadge(p,n,hold){n.forEach((v,k)=>{const o=p.get(k);if(o===undefined||o===v)return;const b=document.querySelector((k[0]==='t'?'#tabs':'#side .nav')+` button[data-id="${k.slice(1)}"]`);if(!b)return;
    let g=b.querySelector('.badge');if(v>o){if(!hold&&g)g.animate([{scale:.5},{scale:1.25,offset:.6},{scale:1}],{duration:320,easing:'ease-out'});return}
    if(!g){g=document.createElement('span');g.className='badge';(b.querySelector('.tic')||b).appendChild(g)}
    g.textContent=o;if(hold)return;/*Fenster noch offen: Zähler erst beim Schließen herunterzählen*/
    const st=Math.min(o-v,6),dt=Math.max(90,Math.min(220,600/st));let i=0;
    const tick=()=>{if(!g.isConnected)return;i++;const x=i>=st?v:Math.round(o-(o-v)*i/st);
      if(!x){const a=g.animate([{scale:1,opacity:1},{scale:.2,opacity:0}],{duration:220,easing:'ease-in',fill:'forwards'});a.onfinish=()=>g.remove();return}
      g.textContent=x;g.animate([{scale:1.35},{scale:1}],{duration:180,easing:'ease-out'});if(i<st)setTimeout(tick,dt)};
    setTimeout(tick,260)})}
/* 1 Antwort-Tasten: Farbe läuft weich um, die gewählte Taste federt kurz */
function bwAnsw(p,n){document.querySelectorAll('#main [aria-pressed],#modal [aria-pressed]').forEach(b=>{if(!b.matches(BW_ANS)||b.closest('.bwg'))return;const k=bwK(b),o=p.get(k),q=n.get(k);if(!o||!q)return;
    if(o.on!==q.on){b.animate([{backgroundColor:o.bg,color:o.co,borderColor:o.bo},{backgroundColor:q.bg,color:q.co,borderColor:q.bo}],{duration:320,easing:'ease-out'});
      if(q.on)b.animate([{scale:.96},{scale:1.035,offset:.45},{scale:1}],{duration:340,easing:'ease-out'})}
    const i=b.querySelector(':scope>i');if(i&&o.w!==null&&o.w!==i.style.width)i.animate([{width:o.w},{width:i.style.width}],{duration:420,easing:bwEase})})}
/* 4 Schritt-Fenster: Inhalt gleitet in Laufrichtung, der Balken füllt sich */
function bwSteps(o,n){if(!o||!n||o.n===n.n||o.f!==n.f)return;const m=document.querySelector('#modal .modal'),h=m&&m.querySelector('.tmv2h');if(!h)return;const vor=n.n>o.n,x=vor?'36px':'-36px';
  [h.querySelector('.tmv2q'),...[...m.children].filter(c=>h.compareDocumentPosition(c)&4&&!c.matches('.tmv2f,.tmv2dl'))].forEach(c=>c&&c.animate([{opacity:0,transform:`translateX(${x})`},{opacity:1,transform:'none'}],{duration:300,easing:bwEase}));
  [...h.querySelectorAll('.tmv2p button')].slice(Math.min(o.n,n.n),Math.max(o.n,n.n)).forEach(b=>{const i=document.createElement('i');i.className='bwfill';b.classList.add('bwbar');b.appendChild(i);
    i.animate([{scale:vor?'0 1':'1 1'},{scale:vor?'1 1':'0 1'}],{duration:380,easing:bwEase,fill:'forwards'}).onfinish=()=>{i.remove();b.classList.remove('bwbar')}})}
/* 5 Reiterwechsel: kurz einblenden, auch über ein zweites Zeichnen hinweg */
function bwFade(){const pg=$('#main').firstElementChild;if(pg)pg.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'}).currentTime=performance.now()-BW.fade}
/* 7 Kalender: neuer Monat gleitet herein, Heute-Kreis und Punkte erscheinen */
function bwCal(d){const c=$('#mlfcal');if(!c||!d)return;const g=c.querySelector('.calgrid');
  g.querySelectorAll('.day .dn').forEach(e=>e.animate([{opacity:0,translate:(d>0?18:-18)+'px 0'},{opacity:1,translate:'0 0'}],{duration:240,easing:bwEase}));
  const t=g.querySelector('.day.today .dn');if(t)t.animate([{scale:.4},{scale:1.15,offset:.7},{scale:1}],{duration:380,delay:80,easing:'ease-out',fill:'backwards'});
  g.querySelectorAll('.day .dot').forEach((e,i)=>e.animate([{opacity:0,scale:0},{opacity:1,scale:1}],{duration:240,delay:120+i*14,easing:bwEase,fill:'backwards'}))}
{const P0=mlfPaint;mlfPaint=function(full){const o=BW.cal;P0(full);const n=S.mcal.y*12+S.mcal.m;BW.cal=n;if(full&&BEW()&&o!==undefined)bwCal(n-o)}}

{const R0=render;render=function(){
  if(!BEW()||S.auth||!$('#main').firstElementChild){BW.base=BW.last=null;return R0.apply(this,arguments)}
  const p=bwSnap(),l=BW.last||{};p.at=l.at;p.view=l.view;p.cal=BW.cal;/*S ist hier schon der neue Stand*/p.togs.forEach(t=>{if(t.on){t.hs=new Map();[...t.p.children,...(t.b.closest('.mlrow')||t.p).children].forEach(x=>t.hs.set(x,x.offsetHeight))}});
  const r=R0.apply(this,arguments);if(S.auth)return r;
  try{BW.ghosts=BW.ghosts.filter(g=>g.put(g.e));/*zweites Zeichnen kurz danach: Bewegung läuft weiter*/
    const n=bwSnap();BW.last={at:n.at,view:n.view};if(!p.modal&&n.modal)BW.base=p;
    /* Was hinter einem Fenster passiert, wird erst beim Schließen gezeigt */
    const b=!n.modal&&BW.base&&BW.base.at===n.at?BW.base:p,same=p.at===n.at;if(!n.modal)BW.base=null;
    const hold=n.modal&&BW.base;bwBadge(hold?BW.base.bad:b.bad,n.bad,!!hold);
    if(p.view&&p.view!==n.view){BW.fade=performance.now();bwFade()}/*5*/
    else if(same){if(performance.now()-(BW.fade||-1e3)<200)bwFade();const ch=bwTog(p.togs,n.togs);bwAnsw(p.ans,n.ans);
      if(!n.modal){if(!ch)bwGone(b.rows,n.rows);
        $('#main').querySelectorAll('.anfdone').forEach(e=>{const i=e.matches('[data-id]')?e:e.querySelector('[data-id]');if(!i||b.done.has(i.dataset.id+'|'+(i.dataset.v||'')))return;
          const o=getComputedStyle(e).opacity;e.animate([{opacity:1,scale:1},{opacity:.15,scale:.97,offset:.5},{opacity:o,scale:1}],{duration:620,easing:'ease-in-out'})})}}
    if(same||n.modal)bwSteps(p.step,n.step);
    if(p.view===n.view&&p.cal!==undefined&&p.cal!==n.cal)bwCal(n.cal-p.cal);BW.cal=n.cal
  }catch(e){console.warn('Bewegung',e)}
  return r}}

/* M283-Nachtrag: über den Kalender wischen wechselt den Monat, die Liste läuft zum Monatsanfang */
{let w=null;const G=()=>document.querySelector('#mlfcal .calgrid');
  const back=()=>{const g=G();if(!g)return;const x=g.style.transform;g.style.transform='';if(x&&BEW())g.animate([{transform:x},{transform:'none'}],{duration:180,easing:bwEase})};
  document.addEventListener('touchstart',e=>{w=null;if(e.touches.length!==1||!mlfHere()||!e.target.closest||!e.target.closest('#mlfcal'))return;const t=e.touches[0];w={x:t.clientX,y:t.clientY,q:0}},{passive:true});
  document.addEventListener('touchmove',e=>{if(!w)return;const t=e.touches[0],dx=t.clientX-w.x,dy=t.clientY-w.y;if(e.touches.length>1||(!w.q&&Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx))){w=null;back();return}
    if(Math.abs(dx)>10)w.q=1;const g=G();if(w.q&&g)g.style.transform=`translateX(${Math.max(-60,Math.min(60,dx*.45))}px)`},{passive:true});
  document.addEventListener('touchcancel',()=>{if(w){w=null;back()}},{passive:true});
  document.addEventListener('touchend',e=>{if(!w)return;const dx=e.changedTouches[0].clientX-w.x,q=w.q;w=null;if(!q)return;if(e.cancelable)e.preventDefault();/*kein Tipp auf einen Tag*/
    if(Math.abs(dx)<45){back();return}const g=G();if(g)g.style.transform='';const b=document.querySelector(`#mlfcal [data-act=mcnav][data-v="${dx<0?1:-1}"]`);if(b)b.click()},{passive:false})}

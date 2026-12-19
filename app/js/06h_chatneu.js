/* ---------- M214 Projektchat unter Neues (Schalter chat_neues) ----------
   Neue Chat-Nachrichten anderer aus Projekten, die du siehst (letzte 7 Tage), stehen in Neues
   im Abschnitt „Neue Nachrichten“, je Projekt eine Zeile. Gelesen, sobald du das Projekt öffnest
   oder „Alle gelesen“ tippst (merkt sich dieses Gerät). Kein Push, zählt nicht im roten Kreis.
   Wer was sehen darf, regelt die DB (RLS auf messages), wie beim Chat selbst. */
let CHN=[];
const CHN_ON=()=>MOD_ON('chat_neues')&&MOD_ON('chat');
const CHN_KEY='kt-chatseen',CHN_TAGE=7;
const chnSeen=()=>{try{return JSON.parse(localStorage.getItem(CHN_KEY)||'{}')}catch(e){return {}}};
function chnMark(pids){const s=chnSeen(),t=new Date().toISOString();[].concat(pids).forEach(p=>{s[p]=t});try{localStorage.setItem(CHN_KEY,JSON.stringify(s))}catch(e){}}
{const L0=DB.load;DB.load=async function(){const p=CHN_ON()?sb.from('messages').select('*').gte('created_at',new Date(Date.now()-CHN_TAGE*864e5).toISOString()).order('created_at',{ascending:false}).limit(300).then(x=>x,()=>({error:1})):null;/*M259*/const d=await L0.call(DB);
  if(p){const r=await p;d.chn=r.error||!r.data?[]:r.data}
  return d}}
{const A0=apply;apply=function(d){A0(d);CHN=d.chn||[]}}
// Neue Nachrichten je Projekt, neueste zuerst
function chnList(){
  if(!CHN_ON())return [];const s=chnSeen(),by={},T=x=>Date.parse(x.created_at);
  CHN.forEach(m=>{if(m.user_id===S.user||!node(m.project_id))return;if(s[m.project_id]&&T(m)<=Date.parse(s[m.project_id]))return;(by[m.project_id]=by[m.project_id]||[]).push(m)});
  return Object.entries(by).map(([pid,L])=>({pid,L:L.sort((a,b)=>T(b)-T(a))})).sort((a,b)=>T(b.L[0])-T(a.L[0]));
}
function chnSec(){
  const L=chnList();if(!L.length)return '';
  return `<section class="card chnsec mneu"><div class="crow" style="margin-bottom:8px"><h2 class="grow" style="margin:0">Neue Nachrichten <span class="hint">${L.length}</span></h2>${ib('chnall','Alle als gelesen markieren','checks',{sm:1})}</div><div class="list">${L.map(({pid,L:ms})=>{
    const m=ms[0],u=uid(m.user_id),wer=((u||{}).name||'Jemand').split(' ')[0],txt=m.body||(m.file_name?'Datei: '+m.file_name:''),pt=pathText(pid);
    return `<div class="trow2"><span class="tpill" title="Chat">${ic('msg',18)}</span><button class="grow" data-act="open" data-jump="chat" data-id="${pid}" style="background:none;border:0;padding:0;text-align:left;min-width:0"><div class="t">${esc(node(pid).title)}${ms.length>1?` <span class="hint">· ${ms.length} neue</span>`:''}</div><div class="p">${esc(wer)}: ${esc(txt.slice(0,90))}</div><div class="p">${esc(fmtTs(new Date(m.created_at)))}${pt?' · '+esc(pt):''}</div></button></div>`}).join('')}</div></section>`;
}
// Aktion „Alle gelesen“ (aus act() aufgerufen)
function chnAct(a){if(a.dataset.act!=='chnall')return false;chnMark(chnList().map(x=>x.pid));render();return true}
// Projekt geöffnet = gelesen
{const R0=render;render=function(){if(CHN_ON()&&S.view==='projects'&&S.sel&&CHN.some(m=>m.project_id===S.sel))chnMark(S.sel);return R0.apply(this,arguments)}}
// Realtime: neue Nachricht sofort in Neues
function chnRt(m){if(!CHN_ON()||!m||CHN.some(x=>x.id===m.id))return;CHN.unshift(m);if(S.view==='today'&&m.user_id!==S.user)render()}

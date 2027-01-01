/* ---------- Start und Live-Updates ---------- */
let refreshTimer;
function softRefresh(){
  clearTimeout(refreshTimer);
  refreshTimer=setTimeout(async()=>{
    if(S.auth)return;
    try{await sync();render()}catch(_){}
  },250);
}
function subscribe(){
  sb.removeAllChannels();
  sb.channel('kt')
   .on('postgres_changes',{event:'*',schema:'public',table:'projects'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'project_members'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'profiles'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'groups'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'group_members'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'project_groups'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'join_requests'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'rsvps'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'shifts'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'shift_signups'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'checklist_items'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'checklists'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'shift_nos'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'free_hidden'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'push_prefs'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'owner_suggestions'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'rsvp_queries'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'project_notes'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_aufgaben'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'polls'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'poll_options'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'poll_votes'},softRefresh)
   .on('postgres_changes',{event:'*',schema:'public',table:'termine'},()=>{if(MOD_ON('termine_live'))softRefresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_groups'},()=>{if(MOD_ON('termine_live'))softRefresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_personen'},()=>{if(MOD_ON('termine_live')&&MOD_ON('termin_personen'))softRefresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_polls'},()=>{if(MOD_ON('termine_live'))softRefresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_options'},()=>{if(MOD_ON('termine_live'))softRefresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_votes'},()=>{if(MOD_ON('termine_live'))softRefresh()})
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_todos'},()=>{if(MOD_ON('termine_live'))softRefresh()})/*M286*/
   .on('postgres_changes',{event:'*',schema:'public',table:'termin_unfollow'},()=>{if(MOD_ON('termine_live'))softRefresh()})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'admin_fragen'},p=>{if(typeof afRt==='function')afRt(p.new)})/*M257*/
   .on('postgres_changes',{event:'DELETE',schema:'public',table:'admin_fragen'},p=>{if(typeof afRtDel==='function')afRtDel(p.old)})/*M295*/
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},p=>{const pid=p.new.project_id;if(MSGS[pid]!==undefined)ensureMsgs(pid,true);if(typeof chnRt==='function')chnRt(p.new)/*M214*/})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'user_id=eq.'+S.user},p=>{if(p.new.kind==='umfrage'&&MOD_ON('push_abfragen'))return;/*M276 Sammel-Hinweis kommt nur als leiser Push*/toast(p.new.title||p.new.text);softRefresh();try{if(document.hidden&&'Notification' in window&&Notification.permission==='granted')navigator.serviceWorker.ready.then(r=>r.showNotification('KooperationsTool',{body:p.new.text,icon:'icon-192.png',tag:'kt-'+p.new.id}))}catch(_){}})
   .subscribe();
}
function runDaily(){
  try{const d=TODAY;if(localStorage.getItem('kt_jobs')===d+S.user)return;
    sb.rpc('daily_jobs').then(r=>{if(!r.error)try{localStorage.setItem('kt_jobs',d+S.user)}catch(_){}})}catch(_){}
}
async function enter(){
  try{
    const r=await sb.auth.getSession();
    const session=r.data&&r.data.session;
    if(S.auth==='recover')return;
    if(!session){S.auth='login';render();return}
    S.user=session.user.id;S.email=session.user.email||'';
    setTimeout(()=>pushSubscribe(),2500);
    await sync();
    if(S.auth==='recover')return;
    const m=uid(S.user);
    if(!m)S.auth='noprofile';
    else if(!SCHEMA||vcmp(SCHEMA,SCHEMA_NEEDED)<0)S.auth='schema';
    else if(!MOD_ON('gast_weg')&&m.role==='gast'&&m.gast_bis&&m.gast_bis<TODAY)S.auth='expired';
    else if(m.status==='pending')S.auth='pending';
    else if(m.status==='blocked')S.auth='blocked';
    else{S.auth=null;subscribe();runDaily()}
  }catch(err){S.err=String(err.message||err);S.auth='error'}
  render();
}
sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY'){S.auth='recover';setTimeout(render,0)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!S.auth)softRefresh()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
enter();

(function(){const r=DB.run.bind(DB);DB.run=async function(p){SYNC.n++;SYNC.err=false;syncChip();try{const v=await r(p);SYNC.ok=Date.now();return v}catch(e){SYNC.err=true;throw e}finally{SYNC.n--;syncChip()}};
  const u=DB.updateProject&&DB.updateProject.bind(DB);if(u)DB.updateProject=async function(){SYNC.n++;SYNC.err=false;syncChip();try{const v=await u.apply(null,arguments);SYNC.ok=Date.now();return v}catch(e){SYNC.err=true;throw e}finally{SYNC.n--;syncChip()}};
  addEventListener('online',syncChip);addEventListener('offline',syncChip)})();

/*M66*/function touchActive(){try{if(MOD_ON('mitglied_statistik')&&document.hidden)return;/*M282: nur geöffnet zählt*/if(S.user&&!NOEXT)sb.from('profiles').update({last_active:new Date().toISOString()}).eq('id',S.user).then(()=>{},()=>{})}catch(e){}}
setInterval(touchActive,600000);setTimeout(touchActive,4000);
/*M282: auch zählen, wenn die App aus dem Hintergrund wieder geöffnet wird*/document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!S.auth&&MOD_ON('mitglied_statistik'))touchActive()});

/*M83 Zoom sperren*/
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
let _lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-_lt<350&&e.cancelable&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))e.preventDefault();_lt=n},{passive:false});
document.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});

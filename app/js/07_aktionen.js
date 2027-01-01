/* ---------- Aktionen ---------- */
window.addEventListener('popstate',e=>{
  if(S.auth||!S.user)return;
  if(S.modal){S.modal=(S.modal.res||S.modal.er)&&S.modal.prev||null;try{history.pushState({hk:S.hk},'',location.pathname)}catch(x){}render();return}
  const hk=e.state&&e.state.hk;if(!hk)return;
  const i=hk.indexOf('|');S.view=hk.slice(0,i);S.sel=hk.slice(i+1)||null;S.hk=hk;S.att=null;render();
});
function openNode(id){S.view='projects';S.sel=id;anc(id).forEach(x=>S.open.add(x.id));$('#main').scrollTop=0;S.att=null}
const NEXT={offen:'arbeit',arbeit:'erledigt',erledigt:'offen'};
const RO_ACTS=new Set(['cycle','status','mv','own','unown','unlead','unmem','rename','follow','ckadd','shiftadd','polladd','mklead','modbtn']);
const roMsg=()=>isGuest()?'Als Gast kannst du hier lesen, chatten, zu- oder absagen und abstimmen.':'Archivierte Projekte sind nur lesbar.';
async function loadAud(q){
  S.AUD=null;render();
  const r=await q;if(r.error){S.AUD=[];render();throw r.error}
  S.AUD=r.data;render();
}
/*M302 Nachfrage vor dem Entfernen aus Gruppe oder Projekt*/
function rmFrage(k,id,z){if(!MOD_ON('entfernen_nachfrage'))return true;
  const g=GROUPS.find(q=>q.id===(k==='gmdel'?id:z)),x=node(id),ich=z===S.user,wer=ich?'Dich selbst':(uid(z)||{name:'Diese Person'}).name,pt=x?`„${x.title}“`:'diesem Projekt';
  return confirm(k==='gmdel'?`${wer} aus der Gruppe „${g?g.name:''}“ entfernen?\n\nDer Zugriff, der nur über diese Gruppe besteht, geht verloren.`
    :k==='pgdel'?`Gruppe „${g?g.name:''}“ aus ${pt} entfernen?\n\nIhre Mitglieder verlieren den Zugriff, den sie nur über diese Gruppe hatten.`
    :k==='unmem'?`${wer} aus ${pt} entfernen?\n\nDer Zugriff als Einzelperson geht verloren.`
    :`${wer} als verantwortliche Person bei ${pt} entfernen?`)}
async function act(a,e){
  const id=a.dataset.id,v=a.dataset.v;
  if(a.dataset.tip&&MOD_ON('symbole'))toast(a.dataset.tip);
  if(a.closest('.tbmenu'))S.tbm=null;
  if(a.dataset.edk){if(!S.ed)S.ed=new Set();S.ed.has(a.dataset.edk)?S.ed.delete(a.dataset.edk):S.ed.add(a.dataset.edk)}
  if(RO_ACTS.has(a.dataset.act)&&id&&node(id)&&roFor(id)){toast(roMsg());return}
  if(typeof chnAct==='function'&&chnAct(a))return;/*M214*/
  if(typeof rmAct==='function'&&/^rm(tap|drop|std|save|log)$/.test(a.dataset.act||'')&&await rmAct(a))return;
  if(S.rmd&&['sel','nav','back','open','mcnav','day','mday'].includes(a.dataset.act)&&typeof rmLeave==='function')await rmLeave();
  if(RON()){const g=rightsGate(a);if(g){toast(g);return}
    if(S.rdraft&&Object.keys(S.rdraft).length&&['sel','nav','back','open','modpanel','note','mcnav','day','mday'].includes(a.dataset.act)&&!(a.dataset.act==='modpanel'&&S.modp!==id))await rightsLeave()}
  if((a.dataset.act==='cycle'||a.dataset.act==='status')&&id&&node(id)&&!canStatus(node(id))){toast('Den Status ändern nur die Verantwortlichen dieses Eintrags und die Leitung.');return}
  switch(a.dataset.act){
   case 'share':await doShare(id);return;
   case 'shrep':S.draft[a.id]=a.checked;break;
   case 'tbmenu':S.tbm=S.tbm===id?null:id;break;
   case 'tsort':{const t=S.tsort||(S.tsort={k:'d',d:1});if(t.k===id)t.d=-t.d;else{t.k=id;t.d=1}break}
   case 'trole':{S.trole=S.trole==='mitglied'?null:'mitglied';await sync();if(S.sel&&!node(S.sel))S.sel=null;if(S.view==='admin'&&!(isAdm()||isVor()||isPLG()))S.view='today';toast(S.trole?'Testansicht: Mitglied':'Ansicht: Admin');break}/*M151*/
   case 'nav':S.view=id;if(a.dataset.sel)S.sel=a.dataset.sel;break;
   case 'grpreq':{const r=await sb.rpc('request_group',{p_group:id});if(r.error){toast(r.error.message);return}await sync();toast('Anfrage an den Admin gesendet.');break}
   case 'grpreqdel':await DB.run(sb.from('group_requests').delete().eq('group_id',id).eq('user_id',S.user));await sync();break;
   case 'grpleave':{const g=GROUPS.find(q=>q.id===id);if(!g||!confirm(`Aus der Gruppe „${g.name}“ austreten? Du verlierst den Zugriff, den du nur über diese Gruppe hattest.`))return;const r=await sb.rpc('leave_group',{p_group:id});if(r.error){toast(r.error.message);return}await sync();toast('Du bist ausgetreten.');break}
   case 'grpok':case 'grpno':{const r=await sb.rpc('answer_group_request',{p_group:id,p_user:a.dataset.u,p_ok:a.dataset.act==='grpok'});if(r.error){toast(r.error.message);return}await sync();toast(a.dataset.act==='grpok'?'Bestätigt.':'Abgelehnt.');break}
   case 'themetog':{const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('kt-theme',t)}catch(e){}break}
   case 'sel':S.sel=id;anc(id).forEach(x=>S.open.add(x.id));S.att=null;break;
   case 'tog':S.open.has(id)?S.open.delete(id):S.open.add(id);break;
   case 'dbreload':DBG=null;break;
   case 'edtog':{if(!S.ed)S.ed=new Set();S.ed.has(id)?S.ed.delete(id):S.ed.add(id);break}
   case 'msort':S.msort=v;break;
   case 'todogo':{e.stopPropagation();const m=todoMap(),dn=(x,d)=>d>50?null:m.has(x.id)?x.id:(NODES.filter(c=>c.parent===x.id).sort((a,b)=>(a.sort||0)-(b.sort||0)).map(c=>dn(c,d+1)).find(Boolean)||null);
     const t=node(id)&&dn(node(id),0);if(!t)break;openNode(t);const j=m.get(t);if(j){S.xm.set(j+':'+t,true);S.jump=j+':'+t}break}
   case 'anf':S.modal={anf:{n:id,k:a.dataset.k,v:a.dataset.v||''}};S.xm.set((a.dataset.k==='poll'?'poll':a.dataset.k)+':'+id,true);break;/*M155*/
   case 'open':openNode(id);if(a.dataset.jump){S.xm.set(a.dataset.jump+':'+id,true);S.jump=a.dataset.jump+':'+id}break;
   case 'gtog':S.gx.has(id)?S.gx.delete(id):S.gx.add(id);break;
   case 'shnote':{const v=($('#shn-'+id).value||'').trim()||null;await DB.run(sb.from('shifts').update({note:v}).eq('id',id));delete S.draft['shn-'+id];S.gx.delete('tog:shn:'+id);await sync();toast(v?'Hinweis gespeichert':'Hinweis entfernt');break}
   case 'secjump':{const pid=id.slice(id.indexOf(':')+1);if(MOD_ON('sprungoben')){const o=(S.secOrd[pid]||[]).filter(k=>k!==id);o.unshift(id);S.secOrd[pid]=o}else Object.keys(XOP).forEach(k=>{if(k!==id&&k.endsWith(':'+pid))S.xm.set(k,false)})}S.xm.set(id,true);S.jump=id;break;
   case 'secshow':S.xshow.add(id);if(MOD_ON('sprungoben')){const pid=id.slice(id.indexOf(':')+1),o=(S.secOrd[pid]||[]).filter(k=>k!==id);o.unshift(id);S.secOrd[pid]=o}if(MOD_ON('leerweg')&&id.startsWith('rsvp:'))S.gx.add('tog:nq:'+id.slice(5));if(id.startsWith('tt:'))S.gx.add('tog:nt:'+id.slice(3));S.xm.set(id,true);S.jump=id;break;
   case 'xtog':{if(id in XOP)S.xm.set(id,!XOP[id]);else{const kk='tog:'+id;S.gx.has(kk)?S.gx.delete(kk):S.gx.add(kk)}break}
   case 'rsvp':{const q=RQS.find(z=>z.id===id);if(!q)return;if(q.closed){toast('Diese Abfrage ist geschlossen.');return}const mine=RSVPS.find(r=>r.query_id===id&&r.user_id===S.user);
     if(mine&&mine.answer===v)await DB.run(sb.from('rsvps').delete().eq('query_id',id).eq('user_id',S.user));
     else await DB.run(sb.from('rsvps').upsert({query_id:id,project_id:q.project_id,user_id:S.user,answer:v,updated_at:new Date().toISOString()},{onConflict:'query_id,user_id'}));
     await sync();break}
   case 'rsalltog':S.rsall=a.checked?id:null;break;
   case 'shiftall':{const ids=id.split(','),u=S.user;let ok=0,full=0;
     for(const i of ids){const s=SHIFTS.find(z=>z.id===i);if(!s||SIGNUPS.some(z=>z.shift_id===i&&z.user_id===u))continue;
       try{if(v==='ja'){if(NOS.some(z=>z.shift_id===i&&z.user_id===u))await DB.run(sb.from('shift_nos').delete().eq('shift_id',i).eq('user_id',u));await DB.run(sb.from('shift_signups').insert({shift_id:i,user_id:u}))}
         else if(!NOS.some(z=>z.shift_id===i&&z.user_id===u))await DB.run(sb.from('shift_nos').insert({shift_id:i,user_id:u}));ok++}catch(err){if(/voll/i.test(String(err.message)))full++;else{toast(String(err.message));break}}}
     S.rsall=null;await sync();if(ids.length>1||full)toast(`${ok} Termine: ${v==='ja'?'eingetragen':'Nein'}${full?` · ${full} schon voll`:''}`);break}
   case 'rsvpall':{const ids=id.split(','),now=new Date().toISOString(),rows=ids.map(i=>RQS.find(z=>z.id===i)).filter(Boolean).map(q=>({query_id:q.id,project_id:q.project_id,user_id:S.user,answer:v,updated_at:now}));if(!rows.length)return;
     await DB.run(sb.from('rsvps').upsert(rows,{onConflict:'query_id,user_id'}));S.rsall=null;await sync();toast(`${rows.length} Termine: ${({ja:'Ja',vielleicht:'Vielleicht',nein:'Nein'})[v]}`);break}
   case 'rqadd':{const t=($('#rq-t-'+id).value||'').trim();if(!t){toast('Bitte eine Überschrift eingeben.');return}
     const mx=RQS.filter(z=>z.project_id===id).reduce((m,z)=>Math.max(m,z.sort),0);
     let ts=[t];if(MOD_ON('rsvp_serie')&&$('#rq-r-'+id)&&$('#rq-r-'+id).checked){const da=$('#rq-d-'+id).value,un=$('#rq-u-'+id).value;
       if(!da||!un){toast('Bitte „ab“ und „bis“ wählen.');return}if(un<da){toast('„bis“ liegt vor „ab“.');return}if(t.length>100){toast('Die Überschrift ist für eine Serie zu lang (höchstens 100 Zeichen).');return}
       let wd=[0,1,2,3,4,5,6].filter(i=>$('#rq-w'+i+'-'+id)&&$('#rq-w'+i+'-'+id).checked);if(!wd.length)wd=[new Date(da+'T12:00').getDay()];
       const WD=['So','Mo','Di','Mi','Do','Fr','Sa'];ts=[];for(let z=new Date(da+'T12:00');iso(z)<=un&&ts.length<100;z.setDate(z.getDate()+1))if(wd.includes(z.getDay()))ts.push(RQT()?{t,d:iso(z)}:`${t} · ${WD[z.getDay()]}., ${String(z.getDate()).padStart(2,'0')}.${String(z.getMonth()+1).padStart(2,'0')}.${z.getFullYear()!==new Date().getFullYear()?z.getFullYear():''}`);
       if(!ts.length){toast('Im Zeitraum liegt kein passender Wochentag.');return}}
     const pn=s=>{const n=parseInt(s);return n>0?n:null},mj=pn($('#rq-j-'+id)&&$('#rq-j-'+id).value),mn=pn($('#rq-n-'+id)&&$('#rq-n-'+id).value);const mi=MOD_ON('rsvp_minmax')?pn($('#rq-m-'+id)&&$('#rq-m-'+id).value):undefined;if(mi&&mj&&mi>mj){toast('Die Mindestzahl ist größer als die Höchstzahl.');return}
     const rz=RQT()&&$('#rq-z-'+id)?$('#rq-z-'+id).value||null:null,rd=RQT()&&$('#rq-dt-'+id)?$('#rq-dt-'+id).value||null:null;
     await DB.run(sb.from('rsvp_queries').insert(ts.map((tt,i)=>({project_id:id,title:typeof tt==='object'?tt.t:tt,...(RQT()?{datum:typeof tt==='object'?tt.d:rd,zeit:rz}:{}),sort:mx+1+i,created_by:S.user,max_ja:mj,max_nein:mn,...(mi!==undefined?{min_ja:mi}:{}),...(MOD_ON('notizje')?{note:($('#rq-h-'+id)&&$('#rq-h-'+id).value.trim())||null}:{})}))));['rq-t-','rq-dt-','rq-z-','rq-h-','rq-j-','rq-n-','rq-m-','rq-r-','rq-d-','rq-u-','rq-w0-','rq-w1-','rq-w2-','rq-w3-','rq-w4-','rq-w5-','rq-w6-'].forEach(k=>delete S.draft[k+id]);S.gx.delete('tog:nq:'+id);await sync();toast(ts.length>1?ts.length+' Abfragen angelegt':'Abfrage angelegt');break}
   case 'rqlimit':{const pn=s=>{const n=parseInt(s);return n>0?n:null};
     const tdt=RQT()&&$('#rl-dt-'+id)?{datum:$('#rl-dt-'+id).value||null,zeit:$('#rl-z-'+id).value||null}:{};
     if(MOD_ON('rsvp_minmax')){const mi=pn($('#rl-m-'+id).value),ma=pn($('#rl-j-'+id).value);if(mi&&ma&&mi>ma){toast('Die Mindestzahl ist größer als die Höchstzahl.');return}
       await DB.run(sb.from('rsvp_queries').update({...tdt,min_ja:mi,max_ja:ma,max_nein:null,...(MOD_ON('notizje')&&$('#rl-h-'+id)?{note:$('#rl-h-'+id).value.trim()||null}:{})}).eq('id',id))}
     else await DB.run(sb.from('rsvp_queries').update({...tdt,max_ja:pn($('#rl-j-'+id).value),max_nein:pn($('#rl-n-'+id).value)}).eq('id',id));
     delete S.draft['rl-j-'+id];delete S.draft['rl-h-'+id];delete S.draft['rl-n-'+id];delete S.draft['rl-m-'+id];delete S.draft['rl-dt-'+id];delete S.draft['rl-z-'+id];S.gx.delete('tog:rl:'+id);await sync();toast(RQT()?'Gespeichert':'Anzahl gespeichert');break}
   case 'rqmv':{const q=RQS.find(z=>z.id===id);if(!q)break;
     const sib=RQS.filter(z=>z.project_id===q.project_id).sort((a,b)=>a.sort-b.sort||String(a.created_at).localeCompare(String(b.created_at))),i=sib.findIndex(z=>z.id===id),j=i+(+v);
     if(j<0||j>=sib.length)break;[sib[i],sib[j]]=[sib[j],sib[i]];
     const ch=sib.map((z,k)=>({z,s:(k+1)*10})).filter(o=>o.z.sort!==o.s);
     ch.forEach(o=>{o.z.sort=o.s});render();
     for(const o of ch)await DB.run(sb.from('rsvp_queries').update({sort:o.s}).eq('id',o.z.id));
     break}
   case 'lmv':{const K={shift:[SHIFTS,'shifts',SRT.shift,z=>z.project_id===(SHIFTS.find(s=>s.id===id)||{}).project_id],poll:[POLLS,'polls',SRT.poll,z=>z.project_id===(POLLS.find(s=>s.id===id)||{}).project_id],ckl:[CKL,'checklists',SRT.ckl,z=>z.project_id===(CKL.find(s=>s.id===id)||{}).project_id],cki:[CHECKS,'checklist_items',SRT.cki,z=>z.list_id===(CHECKS.find(s=>s.id===id)||{}).list_id]}[a.dataset.k];
     if(!K)break;const sib=K[0].filter(K[3]).sort(K[2]),i=sib.findIndex(z=>z.id===id),j=i+(+v);if(i<0||j<0||j>=sib.length)break;
     [sib[i],sib[j]]=[sib[j],sib[i]];const ch=sib.map((z,k)=>({z,s:(k+1)*10})).filter(o=>(o.z.sort||0)!==o.s);
     ch.forEach(o=>{o.z.sort=o.s});render();
     for(const o of ch)await DB.run(sb.from(K[1]).update({sort:o.s}).eq('id',o.z.id));
     break}
   case 'rqdel':{const q=RQS.find(z=>z.id===id),n=RSVPS.filter(r=>r.query_id===id).length;if(!confirm(`Abfrage „${q?q.title:''}“ mit ${n} ${n===1?'Antwort':'Antworten'} löschen?`))return;await DB.run(sb.from('rsvp_queries').delete().eq('id',id));await sync();toast('Abfrage gelöscht');break}
   case 'shiftadd':{const da=$('#sh-d-'+id).value,ti=$('#sh-t-'+id).value.trim(),z1=$('#sh-z1-'+id).value,z2=$('#sh-z2-'+id).value,ze=z1&&z2?`${z1}–${z2} Uhr`:z1?`ab ${z1} Uhr`:z2?`bis ${z2} Uhr`:'',n=Math.max(1,Math.min(100,parseInt($('#sh-n-'+id).value)||1));
     if(!ti){toast('Bitte einen Dienst benennen.');return}
     if(!da){toast('Bitte ein Datum wählen.');return}
     let ds=[da];const rep=MOD_ON('schicht_serie')&&$('#sh-r-'+id)&&$('#sh-r-'+id).checked;
     if(rep){const un=$('#sh-u-'+id).value;if(!un){toast('Bitte „bis“ wählen.');return}if(un<da){toast('„bis“ liegt vor dem ersten Termin.');return}
       let wd=[0,1,2,3,4,5,6].filter(i=>$('#sh-w'+i+'-'+id)&&$('#sh-w'+i+'-'+id).checked);if(!wd.length)wd=[new Date(da+'T12:00').getDay()];
       ds=[];for(let z=new Date(da+'T12:00');iso(z)<=un&&ds.length<100;z.setDate(z.getDate()+1))if(wd.includes(z.getDay()))ds.push(iso(z));
       if(!ds.length){toast('Im Zeitraum liegt kein passender Wochentag.');return}
       if(ds.length>=100)toast('Höchstens 100 Termine auf einmal, der Rest wurde nicht angelegt.')}
     const s0=SHIFTS.filter(s=>s.project_id===id).reduce((m,s)=>Math.max(m,s.sort||0),0);
     let zs=[ze];if(MOD_ON('schicht_teilen')&&$('#sh-a-'+id)&&$('#sh-a-'+id).checked){const L=shSplit(z1,z2,parseInt($('#sh-l-'+id).value)||60);if(!L){toast('Zum Aufteilen bitte Beginn und Ende eintragen.');return}zs=L.map(z=>`${z[0]}–${z[1]} Uhr`)}
     let rows=[];ds.forEach(d=>zs.forEach(z=>rows.push({project_id:id,title:ti,datum:d,zeit:z,slots:n})));if(rows.length>200){rows=rows.slice(0,200);toast('Höchstens 200 Dienste auf einmal, der Rest wurde nicht angelegt.')}
     const shH=MOD_ON('notizje')&&$('#sh-h-'+id)?$('#sh-h-'+id).value.trim()||null:undefined;await DB.run(sb.from('shifts').insert(rows.map((r,i)=>({...r,sort:s0+10*(i+1),...(shH!==undefined?{note:shH}:{})}))));['sh-t-','sh-h-','sh-d-','sh-z1-','sh-z2-','sh-n-','sh-r-','sh-a-','sh-l-','sh-u-','sh-w0-','sh-w1-','sh-w2-','sh-w3-','sh-w4-','sh-w5-','sh-w6-'].forEach(p=>delete S.draft[p+id]);await sync();if(rows.length>1)toast(rows.length+' Dienste angelegt');break}
   case 'shiftjoin':try{await DB.run(sb.from('shift_signups').insert({shift_id:id,user_id:S.user}))}catch(err){toast(/voll/i.test(String(err.message))?'Diese Schicht ist schon voll.':String(err.message))}await sync();break;
   case 'shiftno':{const mine=NOS.some(z=>z.shift_id===id&&z.user_id===S.user);
     if(mine)await DB.run(sb.from('shift_nos').delete().eq('shift_id',id).eq('user_id',S.user));else await DB.run(sb.from('shift_nos').insert({shift_id:id,user_id:S.user}));await sync();break}
   case 'shkick':{const p=uid(a.dataset.u);if(!confirm(`${p?p.name:'Diese Person'} aus dem Dienst austragen?`))return;await DB.run(sb.from('shift_signups').delete().eq('shift_id',id).eq('user_id',a.dataset.u));await sync();toast('Ausgetragen');break}/*M168*/
   case 'shiftleave':await DB.run(sb.from('shift_signups').delete().eq('shift_id',id).eq('user_id',S.user));await sync();break;
   case 'serdel':{const t=a.dataset.t,rt=rootOf(id),lead=isLead(rt);
     if(v==='shift'){const L=SHIFTS.filter(s=>s.project_id===id&&s.title.trim()===t&&(canEdit({created_by:s.created_by})||lead)),n=SIGNUPS.filter(z=>L.some(s=>s.id===z.shift_id)).length;
       if(!L.length)return;if(!confirm(`Serie „${t}“ mit ${L.length} Terminen${n?' und '+n+' Eintragungen':''} löschen?`))return;
       await DB.run(sb.from('shifts').delete().in('id',L.map(s=>s.id)));await sync();toast(L.length+' Termine gelöscht');break}
     const L=RQS.filter(q=>q.project_id===id&&rqSer(q)===t&&(q.created_by===S.user||isAdm()||lead)),n=RSVPS.filter(r=>L.some(q=>q.id===r.query_id)).length;
     if(!L.length)return;if(!confirm(`Serie „${t}“ mit ${L.length} Abfragen${n?' und '+n+' Antworten':''} löschen?`))return;
     await DB.run(sb.from('rsvp_queries').delete().in('id',L.map(q=>q.id)));await sync();toast(L.length+' Abfragen gelöscht');break}
   case 'shiftdel':if(!confirm('Diesen Dienst mit allen Eintragungen löschen?'))return;await DB.run(sb.from('shifts').delete().eq('id',id));await sync();break;
   case 'ckadd':{const tx=$('#ck-'+id).value.trim();if(!tx)return;const l=CKL.find(z=>z.id===id);if(!l)return;const mx=CHECKS.filter(c=>c.list_id===id).reduce((m,c)=>Math.max(m,c.sort),0);
     await DB.run(sb.from('checklist_items').insert({project_id:l.project_id,list_id:id,text:tx,sort:mx+1}));delete S.draft['ck-'+id];await sync();setTimeout(()=>{const el=$('#ck-'+id);if(el)el.focus()},0);break}
   /*M156 Aufgaben mit Termin*/
   case 'ttsave':{const tid=a.dataset.v||'',f=tid||'n'+id,g=k=>{const el=$('#tt-'+k+'-'+f);return el?el.value:''};
     const t=g('t').trim(),d=g('d')||null,n=g('n').trim();
     if(!t){toast('Bitte eine Aufgabe eingeben.');return}
     if(tid)await DB.run(sb.from('termin_aufgaben').update({title:t,datum:d,note:n}).eq('id',tid));
     else await DB.run(sb.from('termin_aufgaben').insert({project_id:id,title:t,datum:d,note:n,created_by:S.user}));
     ['t','d','n'].forEach(k=>delete S.draft['tt-'+k+'-'+f]);if(tid)S.ttEd=null;else S.gx.delete('tog:nt:'+id);await sync();toast(tid?'Gespeichert':'Aufgabe angelegt');break}
   case 'ttedit':S.ttEd=id;S.gx.add('tog:ttx:'+id);break;
   case 'ttcancel':S.ttEd=null;['t','d','n'].forEach(k=>delete S.draft['tt-'+k+'-'+id]);break;
   case 'ttdel':{const t=TTASKS.find(z=>z.id===id);if(!confirm(`Aufgabe „${t?t.title:''}“ löschen?`))return;await DB.run(sb.from('termin_aufgaben').delete().eq('id',id));await sync();toast('Aufgabe gelöscht');break}
   case 'ttnote':{const v=($('#tt-nn-'+id)||{}).value;if(v===undefined)break;await DB.run(sb.from('termin_aufgaben').update({note:v.trim()}).eq('id',id));delete S.draft['tt-nn-'+id];await sync();toast('Notiz gespeichert');break}
   case 'cladd':{const t=($('#cl-t-'+id).value||'').trim(),os=($('#cl-o-'+id).value||'').split('\n').map(z=>z.trim()).filter(Boolean);
     if(!t){toast('Bitte eine Bezeichnung eingeben.');return}
     const lid=crypto.randomUUID(),mx=CKL.filter(z=>z.project_id===id).reduce((m,z)=>Math.max(m,z.sort),0);
     await DB.run(sb.from('checklists').insert({id:lid,project_id:id,title:t,sort:mx+1,created_by:S.user}));
     if(os.length)await DB.run(sb.from('checklist_items').insert(os.map((tx,i)=>({project_id:id,list_id:lid,text:tx,sort:i+1}))));
     ['cl-t-','cl-o-'].forEach(p=>delete S.draft[p+id]);S.gx.delete('tog:nc:'+id);await sync();toast('Checkliste angelegt');break}
   case 'cldel':{const l=CKL.find(z=>z.id===id),n=CHECKS.filter(c=>c.list_id===id).length;if(!confirm(`Checkliste „${l?l.title:''}“ mit ${n} ${n===1?'Punkt':'Punkten'} löschen?`))return;await DB.run(sb.from('checklists').delete().eq('id',id));await sync();toast('Checkliste gelöscht');break}
   case 'ckdel':await DB.run(sb.from('checklist_items').delete().eq('id',id));await sync();break;
   case 'polladd':{const q=$('#pl-q-'+id).value.trim(),os=$('#pl-o-'+id).value.split('\n').map(s=>s.trim()).filter(Boolean),m=$('#pl-m-'+id).checked;
     if(!q||os.length<2){toast('Bitte eine Frage und mindestens zwei Antworten eintragen.');return}
     const pid=crypto.randomUUID();
     await DB.run(sb.from('polls').insert({id:pid,project_id:id,question:q,multi:m,sort:POLLS.filter(s=>s.project_id===id).reduce((m,s)=>Math.min(m,s.sort||0),0)-10}));
     await DB.run(sb.from('poll_options').insert(os.map((tx,i)=>({poll_id:pid,text:tx,sort:i}))));
     ['pl-q-','pl-o-','pl-m-'].forEach(p=>delete S.draft[p+id]);S.gx.delete('tog:np:'+id);await sync();toast('Umfrage gestartet');break}
   case 'vote':{const o=OPTS.find(z=>z.id===id),mine=VOTES.some(z=>z.option_id===id&&z.user_id===S.user);
     try{if(mine)await DB.run(sb.from('poll_votes').delete().eq('option_id',id).eq('user_id',S.user));else await DB.run(sb.from('poll_votes').insert({option_id:id,poll_id:o.poll_id,user_id:S.user}))}catch(err){toast(String(err.message))}
     await sync();break}
   case 'rqclose':{const q=RQS.find(z=>z.id===id);if(!q)break;await DB.run(sb.from('rsvp_queries').update({closed:!q.closed}).eq('id',id));await sync();toast(q.closed?'Wieder geöffnet':'Geschlossen');break}
   case 'pollclose':{const q=POLLS.find(z=>z.id===id);await DB.run(sb.from('polls').update({closed:!q.closed}).eq('id',id));await sync();break}
   case 'polldel':{const q=POLLS.find(z=>z.id===id),n=new Set(VOTES.filter(v=>v.poll_id===id).map(v=>v.user_id)).size;if(!confirm(q?`Umfrage „${q.question}“ mit ${n} ${n===1?'Stimme':'Stimmen'} löschen?`:'Diese Umfrage löschen?'))return;}await DB.run(sb.from('polls').delete().eq('id',id));await sync();break;
   case 'pushperm':if('Notification' in window){await Notification.requestPermission();if(await pushSubscribe())toast('Hinweise sind aktiv, auch wenn die App geschlossen ist.')}break;
   case 'back':S.sel=null;break;
   case 'esc':S.view='projects';S.sel=ESC;break;
   case 'cycle':{const x=node(id);await DB.updateProject(id,{status:NEXT[x.status]});await sync();break}
   case 'status':{const x=node(id);if(x.status!==v){await DB.updateProject(id,{status:v});await sync()}break}
   case 'own':{const x=node(id);if(!x.parent){if(!x.leads.includes(S.user)){await DB.removeMember(id,S.user);await DB.addMembers([{project_id:id,user_id:S.user,role:'leitung'}])}await sync();toast(`Du bist jetzt verantwortlich für „${x.title}“`);break}
     const r=await DB.setOwner(id,S.user);await sync();
     if(r==='leitung')toast('Du bist für diese Veranstaltung bereits verantwortlich. Lege darunter Aufgaben an und übernimm diese.');
     else if(!(node(id)||{owners:[]}).owners.includes(S.user))toast('Das Eintragen hat nicht geklappt. Bitte die Seite neu laden und noch einmal versuchen.');
     else toast(`„${x.title}“ gehört jetzt dir`);break}
   case 'unown':case 'unmem':if(!rmFrage(a.dataset.act,id,a.dataset.u))return;await DB.removeMember(id,a.dataset.u);await sync();break;
   case 'print':doPrint(id);break
   case 'copyurl':{const u=appUrl();try{await navigator.clipboard.writeText(u);toast('Link kopiert.')}catch(e){const t=document.createElement('textarea');t.value=u;document.body.appendChild(t);t.select();try{document.execCommand('copy');toast('Link kopiert.')}catch(e2){toast(u)}t.remove()}break}
   case 'shareurl':{const u=appUrl();try{if(navigator.share){await navigator.share({title:'GKGR KooperationsTool',text:'Unsere Vereins-App:',url:u});break}}catch(e){if(e&&e.name==='AbortError')break}window.open('https://wa.me/?text='+encodeURIComponent('Unsere Vereins-App: '+u),'_blank');break}
   case 'printqr':{const u=appUrl();doPrint(null,`<h1>GKGR KooperationsTool</h1><p style="font-size:14pt;margin:6px 0 16px">Unsere Vereins-App. QR-Code mit der Handy-Kamera scannen.</p><div style="width:9cm;height:9cm">${qrSvg(u).replace('<svg','<svg style="width:100%;height:100%"')}</div><p style="font-size:12pt;word-break:break-all;margin-top:12px">${esc(u)}</p><p style="margin-top:14px">Android (Chrome): Menü, „App installieren“ oder „Zum Startbildschirm hinzufügen“. iPhone (Safari): Teilen, „Zum Home-Bildschirm“. Danach anmelden oder registrieren, ein Admin schaltet neue Konten frei.</p>`);break}
   case 'fbrate':S.fbr=S.fbr||{};(S.fbr[id]=S.fbr[id]||{})[+a.dataset.i]=+a.dataset.v;break
   case 'fbsend':{const x=node(id),R=(S.fbr&&S.fbr[id])||{},qs=x.fbq||[];if(!qs.length||qs.some((q,i)=>!R[i])){toast('Bitte alle Fragen beantworten.');break}
     await DB.run(sb.rpc('give_feedback',{p:id,r:qs.map((q,i)=>({q,r:R[i]})),c:S.draft['fbc-'+id]||''}));delete S.fbr[id];delete S.draft['fbc-'+id];S.xm.set('fb:'+id,true);await sync();toast('Danke für deine Rückmeldung.');break}
   case 'fbqadd':{const x=node(id),qs=x.fbq||[],q=(a.dataset.q||S.draft['fbn-'+id]||'').trim();if(!q)break;
     if(qs.includes(q)){toast('Diese Frage gibt es schon.');break}if(qs.length>=8){toast('Höchstens 8 Fragen.');break}
     await DB.updateProject(id,{feedback_questions:[...qs,q]});delete S.draft['fbn-'+id];await sync();break}
   case 'fbqdel':{const x=node(id),qs=x.fbq||[];if(qs.length<=1){toast('Mindestens eine Frage ist nötig.');break}
     await DB.updateProject(id,{feedback_questions:qs.filter((_,i)=>i!==+a.dataset.i)});await sync();break}
   case 'undo':{const f=S.undo;S.undo=null;$('#toast').style.display='none';if(f){await f();await sync()}break}
   case 'delproj':{const x=node(id),p=x.parent;await DB.trashProject(id,true);S.sel=p||TRSH;await sync();toastUndo(`„${x.title}“ im Papierkorb`,async()=>{await DB.trashProject(id,false);S.sel=id});break}
   case 'send':{
     if(S.busy)return;
     const ta=$('#msg'),text=ta.value.trim();
     if(!text&&!S.att)return;
     S.busy=true;render();
     try{await DB.send(id,text,S.att);S.draft[id]='';S.att=null;MSGS[id]=await DB.messages(id);toast('Gesendet')}
     finally{S.busy=false}
     break}
   case 'msgdel':{if(!confirm('Diese Nachricht löschen?'))return;const pid=a.dataset.p,m=(MSGS[pid]||[]).find(z=>String(z.id)===id);
     await DB.run(sb.from('messages').delete().eq('id',id));
     if(m&&m.file_path)sb.storage.from('chat-files').remove([m.file_path]).catch(()=>{});
     MSGS[pid]=await DB.messages(pid);toast('Nachricht gelöscht');break}
   case 'dl':{const u=await DB.fileUrl(a.dataset.path,a.dataset.name);location.href=u;return}
   case 'rmatt':S.att=null;break;
   case 'mf':S.mf=v;break;
   case 'nohide':await DB.run(sb.from('free_hidden').insert({project_id:id,user_id:S.user}));await sync();toast(`Ausgeblendet. In der Aufgabe oder unten in ${MOD_ON('neues')?'Neues':'Aktuell'} wieder einblendbar.`);break
   case 'sugy':{const r=await sb.rpc('answer_owner_suggestion',{p_project:id,p_accept:true});if(r.error)throw r.error;await sync();toast('Du bist jetzt verantwortlich.');break}
   case 'sugn':{const r=await sb.rpc('answer_owner_suggestion',{p_project:id,p_accept:false});if(r.error)throw r.error;await sync();toast('Vorschlag abgelehnt.');break}
   case 'domove':{const sel=$('#mv-to-'+id);if(!sel||!sel.value)return;const r=await sb.rpc('move_project',{p_id:id,p_parent:sel.value});if(r.error){toast(r.error.message);return}await sync();S.modp=null;toast('Verschoben.');break}
   case 'unhide1':await DB.run(sb.from('free_hidden').delete().eq('user_id',S.user).eq('project_id',id));await sync();toast('Wieder eingeblendet.');break
   case 'unhide':await DB.run(sb.from('free_hidden').delete().eq('user_id',S.user));await sync();break
   case 'mineflt':S.mineAll=v==='1';break;
   case 'mcnav':{let {y,m}=S.mcal;m+=+v;if(m<0){m=11;y--}if(m>11){m=0;y++}S.mcal={y,m};if(MLF()&&S.view==='meins'){S.mday=null;ML.go=mlfYm(y,m)}/*M283*/break}
   case 'mctoday':{const d=new Date();S.mcal={y:d.getFullYear(),m:d.getMonth()};S.mday=TODAY;if(MLF())ML.go=TODAY;/*M283*/break}
   case 'mlmode':S.mmode=v==='kal'?'kal':'liste';S._mlIn=0;try{localStorage.setItem('kt-mmode',S.mmode)}catch(e){}if(MLF())ML.on=0;/*M283*/else if(S.mmode==='kal'){const d=new Date();S.mcal={y:d.getFullYear(),m:d.getMonth()};S.mday=null}break;
   case 'mday':if(MLF()&&S.view==='meins'){S.mday=ML.go=v;break}/*M283*/S.mday=S.mday===v?null:v;break
   case 'calnav':{let {y,m}=S.cal;m+=+v;if(m<0){m=11;y--}if(m>11){m=0;y++}S.cal={y,m};break}
   case 'caltoday':{const d=new Date();S.cal={y:d.getFullYear(),m:d.getMonth()};S.day=TODAY;break}
   case 'day':{if(S.rs&&!S.re&&v===S.rs){S.rs=null;S.re=null}else if(!S.rs||S.re){S.rs=v;S.re=null}else{S.re=S.rs<v?v:S.rs;S.rs=S.rs<v?S.rs:v}S.day=S.rs;break}
   case 'calclr':S.rs=null;S.re=null;S.day=null;break;
   case 'calnew':if(typeof NP_ON==='function'&&NP_ON()){npOpen('',{start:S.rs,due:S.re||S.rs});break}/*M224*/S.modal={parent:'',pre:{start:S.rs,due:S.re||S.rs}};S.err='';break;
   case 'note':{const x=NOTES.find(n=>String(n.id)===id);if(!x.read){x.read=true;DB.markRead([x.id]).catch(()=>{})}if(x.node&&node(x.node))openNode(x.node);else if(x.kind==='eskalation'){S.view='projects';S.sel=ESC}break}
   case 'notedel':{await DB.delNote(id);NOTES=NOTES.filter(n=>String(n.id)!==String(id));break}
   case 'noteclear':{const n=NOTES.filter(x=>x.to===S.user&&x.read).length;if(!confirm(`${n} gelesene ${n===1?'Mitteilung':'Mitteilungen'} löschen?`))return;await DB.delRead();NOTES=NOTES.filter(x=>!(x.to===S.user&&x.read));break}
   case 'readall':NOTES.forEach(x=>{x.read=true});await DB.markAllRead();break;
   case 'approve':{const p=uid(id),row=a.closest('.trow2'),gs=row?[...row.querySelectorAll('[data-wg]:checked')].map(c=>c.dataset.wg):[];
     await DB.setStatus(id,'active');
     if(gs.length)await DB.run(sb.from('group_members').upsert(gs.map(g=>({group_id:g,user_id:id})),{onConflict:'group_id,user_id',ignoreDuplicates:true}));
     if((p.group_wish||[]).length)await sb.from('profiles').update({group_wish:[]}).eq('id',id);
     await sync();toast(`${p.name} ist freigegeben`);break}
   case 'mv':{const x=node(id),sib=kids(x.parent).slice(),i=sib.findIndex(z=>z.id===id),j=i+(+v);
     if(j<0||j>=sib.length)return;[sib[i],sib[j]]=[sib[j],sib[i]];
     const ch=sib.map((z,k)=>({z,s:(k+1)*10})).filter(o=>o.z.sort!==o.s);
     ch.forEach(o=>{o.z.sort=o.s});ALL.sort((a,b)=>(a.sort-b.sort)||0);
     await Promise.all(ch.map(o=>DB.updateProject(o.z.id,{sort:o.s})));await sync();break}
   case 'follow':{const x=node(id);if(x.members.includes(S.user)&&x.lead!==S.user){await DB.removeMember(id,S.user);toast('Du folgst nicht mehr')}
     else if(!x.owners.includes(S.user)&&x.lead!==S.user){await DB.addMembers([{project_id:id,user_id:S.user,role:'mitglied'}]);toast(`Du folgst „${x.title}“`)}
     await sync();break}
   case 'delself':{const w=prompt('Mein Konto endgültig löschen?\n\nGelöscht werden dein Konto, deine Zusagen, Schichten, Stimmen, Gruppen und deine Chat-Nachrichten. Das lässt sich nicht rückgängig machen.\n\nTippe zur Bestätigung „Helau“ ein:');
     if(w===null)break;if(w.trim().toLowerCase()!=='helau'){toast('Nicht bestätigt. Dein Konto wurde nicht gelöscht.');break}
     await DB.run(sb.rpc('delete_own_account'));try{await sb.removeAllChannels();await sb.auth.signOut()}catch(e){}location.reload();return}
   case 'deluser':{const p=uid(id);if(!p)break;
     if(!confirm(`„${p.name}“ endgültig löschen?\n\nGelöscht werden Konto, E-Mail, Zusagen, Schichten, Stimmen, Gruppen und Chat-Nachrichten dieser Person. Von ihr angelegte Veranstaltungen bleiben und gehören danach dir.\n\nDas lässt sich nicht rückgängig machen.`))break;
     await DB.run(sb.rpc('delete_member',{target:id}));await sync();render();toast(`${p.name} wurde gelöscht`);break}
   case 'reject':{const p=uid(id);await DB.setStatus(id,'blocked');await sync();toast(`${p.name} ist gesperrt`);break}
   case 'copy':S.modal={copy:id};break;
   case 'docopy':{
     const title=$('#cp-title').value.trim();
     if(!title){$('#cp-err').textContent='Bitte gib einen Titel ein.';return}
     const par=$('#cp-parent').value||null,mode=$('#cp-dates').value,withNotes=!!($('#cp-notes')&&$('#cp-notes').checked),withShifts=$('#cp-shifts').checked;
     const sh=d=>{if(!d||mode==='none')return null;if(mode==='keep')return d;const z=new Date(d+'T00:00:00');z.setFullYear(z.getFullYear()+1);return iso(z)};
     const rows=[],map={},x0=node(id);
     const walk=(src,pid,top,i)=>{const x=node(src),nid=crypto.randomUUID();
       map[src]=nid;rows.push({id:nid,parent_id:pid,title:top?title:x.title,description:x.desc,wish:x.wish,...(top||x.off==null?{start_date:sh(x.start),due_date:sh(x.due)}:{}),...(!top&&x.own?{own_range:true}:{}),...(!top&&!x.own&&x.off!=null&&mode!=='none'?{due_offset:x.off}:{}),status:'offen',modules:[...x.mods],sort:top?Math.floor(Date.now()/1000):i*10,});
       kids(src).forEach((c,k)=>walk(c.id,nid,false,k+1));return nid};
     const top=walk(id,par,true,0);
     if(!par)rows.forEach(r=>{r.visibility=x0.vis});
     await DB.addProjects(rows);
     const own=$('#cp-own'),sgn=[];
     if(own&&own.checked&&!NOEXT){const rt=node(id).title;Object.keys(map).forEach(src=>{const sx=node(src);if(!sx)return;sx.owners.forEach(u=>{if(USERS.some(z=>z.id===u))sgn.push({project_id:map[src],user_id:u,from_title:rt})})})}
     if(sgn.length){const rr=await sb.rpc('suggest_owners',{p_rows:sgn});if(rr.error)toast('Vorschläge nicht gespeichert: '+rr.error.message)}
     if(withShifts&&!NOEXT){const sr=SHIFTS.filter(s=>map[s.project_id]).map(s=>({project_id:map[s.project_id],title:s.title,zeit:s.zeit,slots:s.slots,sort:s.sort||0}));if(sr.length)await DB.run(sb.from('shifts').insert(sr))}
     if(withNotes&&!NOEXT){const nr=PNOTES.filter(n=>map[n.project_id]).map(n=>({project_id:map[n.project_id],user_id:S.user,body:n.body}));if(nr.length)await DB.run(sb.from('project_notes').insert(nr))}
     await sync();
     S.modal=null;openNode(top);toast(`Kopie angelegt: ${rows.length} ${rows.length===1?'Eintrag':'Einträge'}`);break}
   case 'nadd':{const el=$('#nn-'+id),b=el?el.value.trim():'';if(!b){toast('Bitte einen Text eingeben.');return}
     await DB.run(sb.from('project_notes').insert({project_id:id,user_id:S.user,body:b}));delete S.draft['n:'+id];await sync();toast('Notiz gespeichert');break}
   case 'nedit':S.nedit=id;break;
   case 'nxedit':S.nedit=null;break;
   case 'nupd':{const el=$('#ne-'+id),b=el?el.value.trim():'';if(!b){toast('Die Notiz darf nicht leer sein.');return}
     await DB.run(sb.from('project_notes').update({body:b}).eq('id',id).select());delete S.draft['ne:'+id];S.nedit=null;await sync();toast('Notiz geändert');break}
   case 'ndel':{const n=PNOTES.find(z=>String(z.id)===id);await DB.run(sb.from('project_notes').delete().eq('id',id).select());await sync();if(n)toastUndo('Notiz gelöscht',async()=>{await DB.run(sb.from('project_notes').insert({project_id:n.project_id,user_id:n.user_id,body:n.body}))});else toast('Notiz gelöscht');break}
   case 'newbc':S.modal={bc:1,sel:[]};break;
   case 'dobc':{const m=S.modal,t=$('#bc-title').value.trim(),b=$('#bc-text').value.trim();m.title=t;m.text=b;const er=x=>{$('#bc-err').textContent=x};
     if(!m.sel.length)return er('Bitte mindestens eine Gruppe wählen.');if(!t)return er('Bitte einen Betreff eingeben.');if(!b)return er('Bitte einen Text eingeben.');
     const r=await sb.rpc('send_broadcast',{p_groups:m.sel,p_title:t,p_body:b});if(r.error)return er(r.error.message);S.modal=null;toast(r.data===1?'An 1 Person gesendet':'An '+r.data+' Personen gesendet');break}
   case 'rename':S.modal={rename:id};break;
   /*M164 Titel im Stift-Fenster*/case 'ttlsave':{const el=$('#ttl-'+id),t=el?el.value.trim():'';if(!t){toast('Der Titel darf nicht leer sein.');return}await DB.updateProject(id,{title:t});delete S.draft['ttl-'+id];await sync();toast('Titel gespeichert');break}
   case 'dorename':{const t=$('#rn-title').value.trim();if(!t){$('#rn-err').textContent='Der Titel darf nicht leer sein.';return}await DB.updateProject(id,{title:t});await sync();S.modal=null;toast('Umbenannt');break}
   case 'newproj':if(typeof NP_ON==='function'&&NP_ON()){npOpen(id||'');break}/*M224*/S.modal={parent:id||''};S.err='';break;
   case 'res':S.modal={res:{id,k:v},prev:S.modal,phc:(resData(v,id)||{}).c||null};break;/*M201*/
   case 'closemodal':if(e.target!==a&&a.classList.contains('scrim'))return;S.modal=S.modal&&(S.modal.res||S.modal.er)&&S.modal.prev||null;break;
   case 'create':{
     const multi=($('#np-multi')?$('#np-multi').value:'').split('\n').map(z=>z.replace(/^\s*(?:[-*•–]|\d+[.)])\s*/,'').trim()).filter(Boolean);
     const t=$('#np-title').value.trim()||multi.shift()||'';
     if(!t){$('#np-err').textContent='Bitte gib einen Titel ein.';$('#np-title').focus();return}
     const par=$('#np-parent').value||null;
     if(multi.length&&!par){$('#np-err').textContent='Die Zeilen unter „Weitere Einträge“ gehen nur unter einem bestehenden Eintrag. Wähle oben „Gehört zu“ oder lösche den Text.';return}
     if(!par&&!canRoot()){$('#np-err').textContent='Bitte wähle aus, wozu der Eintrag gehört. Veranstaltungen legen nur Admin, Vorstand und Projektleiter an.';return}
     let st=$('#np-start').value||null,due=$('#np-due').value||null;
     if(st&&!due)due=st;
     if(st&&due&&st>due){due=st;toast('„Bis“ lag vor „Von“ und wurde auf „Von“ gesetzt.')}
     if(st===due)st=null;
     const offN=$('#np-offn')?$('#np-offn').value:'',off=par&&offN!==''?($('#np-offd').value==='nach'?1:-1)*Math.min(3650,Math.abs(Number(offN)||0)):null;
     if(par){st=null;due=null}
     const own=!!(par&&MOD_ON('zeitraum_eigen')&&$('input[name="np-omode"]:checked')&&$('input[name="np-omode"]:checked').value==='eigen');/*M158*/
     if(own){st=$('#np-ostart').value||null;due=$('#np-odue').value||null;if(st&&due&&st>due){due=st;toast('Ende lag vor Beginn und wurde auf Beginn gesetzt.')}}
     const sel=USERS.filter(u=>{const e=$('#np-u-'+u.id);return e&&e.checked}).map(u=>u.id);
     const vis=!par&&$('#np-vis')?$('#np-vis').value:null;
     let sort0=par?kids(par).reduce((m,z)=>Math.max(m,z.sort),0)+10:0,p=null;
     for(const tt of [t,...multi]){
       const q=await DB.addProject({title:tt,parent_id:par,...(vis?{visibility:vis}:{}),start_date:st,due_date:due,...(own?{own_range:true}:par&&off!==null?{due_offset:off}:{}),sort:sort0});
       sort0+=10;if(!p)p=q;
       await DB.addMembers(sel.map(u=>({project_id:q.id,user_id:u,role:par?'verantwortlich':'mitglied'})))}
     await sync();if(!par&&await ensureLead(p.id))await sync();
     S.modal=null;openNode(multi.length?par:p.id);toast(multi.length?`${multi.length+1} Einträge angelegt`:`„${t}“ angelegt`+(!par&&MOD_ON('entwurf')?' – noch als Entwurf. Veröffentliche es, wenn es fertig ist.':''));break}
   case 'auth':S.auth=v;if(v==='register'&&!REGG.length){try{const r=await sb.rpc('registration_groups');if(!r.error&&Array.isArray(r.data))REGG=r.data}catch(e){}}break;
   case 'logout':await sb.auth.signOut();await sb.removeAllChannels();NODES=[];NOTES=[];PROFILES=[];USERS=[];Object.keys(MSGS).forEach(k=>delete MSGS[k]);S.user=null;S.sel=null;S.view='home';S.auth='login';break;
   case 'recheck':S.auth='loading';render();await enter();return;
   case 'rset':{if(!S.rdraft)S.rdraft={};const d=S.rdraft[id]||(S.rdraft[id]={}),x=node(id),cur=(x&&x.mr)||{},k=a.dataset.k,nv=v===''?null:v==='true';d[k]=nv;
     if(Object.keys(d).every(q=>(d[q]===null?!(q in cur):cur[q]===d[q])))delete S.rdraft[id];break}
   case 'rsave':await rightsSave(id);break;
   case 'rdrop':delete S.rdraft[id];break;
   case 'bcgx':{const m=S.modal;if(m&&m.bc){m.title=$('#bc-title').value;m.text=$('#bc-text').value;m.gx=!m.gx;S.draft['gx-q']=''}break}/*M174*/
   case 'modpanel':if(typeof NP_ON==='function'&&NP_ON()){S.modp=null;npEdit(id);break}/*M224*/S.modp=S.modp===id?null:id;S.gx.delete('tog:fbq:'+id);/*M165*/break;
   case 'modbtn':{const x=node(id),m=a.dataset.m,set=new Set(x.mods);
     let on=false;
     if(set.has(m)){if(modCount(id,m)>0){toast(m==='rsvp'?'Es haben sich schon Personen eingetragen. Das Modul kann nicht abgeschaltet werden.':'Dieses Modul enthält schon Einträge und kann nicht abgeschaltet werden.');break}set.delete(m)}else{set.add(m);on=true}
     await DB.updateProject(id,{modules:[...set]});
     if(m==='rsvp'){
       if(on&&MOD_ON('leerweg')){S.xshow.add('rsvp:'+id);S.xm.set('rsvp:'+id,true);S.gx.add('tog:nq:'+id);S.jump='rsvp:'+id}
       if(on&&!MOD_ON('leerweg')&&!RQS.some(z=>z.project_id===id))await DB.run(sb.from('rsvp_queries').insert({project_id:id,title:'Ich mach mit',sort:1,created_by:S.user}));
       if(!on)await DB.run(sb.from('rsvp_queries').delete().eq('project_id',id));
     }
     await sync();break}
   case 'stubopen':S.view='projects';S.sel='stub:'+id;break;
   case 'jrnew':{const el=$('#jr-note'),note=el?el.value.trim():'';await DB.run(sb.from('join_requests').insert({project_id:id,note}));delete S.draft['jr-note'];await sync();toast('Anfrage gesendet. Die Verantwortlichen bekommen eine Mitteilung.');break}
   case 'jrdel':await DB.run(sb.from('join_requests').delete().eq('project_id',id).eq('user_id',S.user).eq('status','offen'));await sync();toast('Anfrage zurückgezogen');break;
   case 'jrok':case 'jrno':{const r=JREQ.find(q=>q.id===id),ok=a.dataset.act==='jrok';
     await DB.run(sb.from('join_requests').update({status:ok?'angenommen':'abgelehnt',decided_by:S.user}).eq('id',id));await sync();toast(ok?`${(uid(r.user_id)||{name:'Die Person'}).name} hat jetzt Zugriff`:'Anfrage abgelehnt');break}
   case 'vis':{const x=node(id);if(x.vis===v)break;
     if(v==='geheim'&&!confirm('Geheim: Nur Personen mit Zugriff sehen, dass es dieses Projekt gibt. Admins sehen den Inhalt nur, wenn sie selbst Zugriff haben. Fortfahren?'))return;
     if(x.vis==='geheim'&&!confirm('Das Projekt wird für alle sichtbar bzw. als geschlossenes Projekt angezeigt. Fortfahren?'))return;
     await DB.updateProject(id,{visibility:v});await sync();const nl=await ensureLead(id);if(nl)await sync();toast('Sichtbarkeit: '+VISL[v]+(nl?'. Du bist jetzt verantwortlich, denn geschlossene und geheime Veranstaltungen brauchen eine verantwortliche Person.':''));break}
   case 'pgdel':if(!rmFrage('pgdel',id,a.dataset.g))return;await DB.run(sb.from('project_groups').delete().eq('project_id',id).eq('group_id',a.dataset.g));await sync();break;
   /*M146*/case 'publish':{const x=node(id);if(!x||!confirm(`„${x.title}“ veröffentlichen? Danach sehen es alle, die es sehen dürfen, und bekommen eine Mitteilung.`))return;await DB.run(sb.rpc('publish_project',{p_id:id}));await sync();const h=new Date().getHours();toast('Veröffentlicht. '+(h>=21||h<8?'Die Mitteilungen gehen um 8 Uhr raus.':'Die Mitglieder bekommen jetzt eine Mitteilung.'));break}
   case 'unlead':{const x=node(id);if(x.vis!=='offen'&&x.leads.length<=1){toast('Geschlossene und geheime Veranstaltungen brauchen mindestens eine verantwortliche Person.');break}
     if(!rmFrage('unlead',id,a.dataset.u))return;await DB.removeMember(id,a.dataset.u);await sync();break}
   case 'mklead':{const x=node(id),p=uid(a.dataset.u);if(!confirm(`${p.name} zur Leitung machen? Die Leitung verwaltet Mitglieder, Sichtbarkeit, Beitrittsanfragen und Archiv.`))return;
     await DB.removeMember(id,a.dataset.u);await DB.addMembers([{project_id:id,user_id:a.dataset.u,role:'leitung'}]);await sync();toast(`${p.name} leitet jetzt mit`);break}
   case 'archive':{const x=node(id);await DB.updateProject(id,{archived_at:new Date().toISOString()});await sync();S.sel=id;toastUndo(`„${x.title}“ archiviert, nur noch lesbar`,async()=>{await DB.updateProject(id,{archived_at:null})});break}
   case 'unarchive':await DB.updateProject(id,{archived_at:null});await sync();toast('Aus dem Archiv geholt');break;
   case 'restore':await DB.trashProject(id,false);await sync();toast('Wiederhergestellt');break;
   case 'sortmode':S.sortmode=!S.sortmode;break;
   case 'purgeall':{const L=TRASH.filter(trashOK);if(!L.length)break;if(!confirm(`${L.length} Einträge endgültig löschen? Das kann nicht rückgängig gemacht werden.`))return;for(const x of L)await DB.deleteProject(x.id);await sync();toast('Papierkorb geleert');break}
   case 'archdelall':{const L=ARCHR.filter(r=>isAdm()||isLead(r));if(!L.length)break;if(!confirm(`${L.length} archivierte Veranstaltungen endgültig löschen? Das kann nicht rückgängig gemacht werden.`))return;for(const x of L)await DB.deleteProject(x.id);await sync();toast('Archiv geleert');break}
   case 'archdel':{const x=ARCHR.find(q=>q.id===id);if(!x||!confirm(`„${x.title}“ endgültig löschen? Das kann nicht rückgängig gemacht werden.`))return;await DB.deleteProject(id);await sync();toast('Endgültig gelöscht');break}
   case 'purge':{const x=TRASH.find(q=>q.id===id);if(!confirm(`„${x.title}“ endgültig löschen? Das kann nicht rückgängig gemacht werden.`))return;await DB.deleteProject(id);await sync();toast('Endgültig gelöscht');break}
   case 'changelog':if(!isAdm())break;S.modal={log:1};break;
   case 'export':exportJSON();toast('Export gespeichert');return;
   case 'hist':{S.modal={hist:id};const ids=descIds(id).slice(0,200);await loadAud(sb.from('audit_log').select('*').in('project_id',ids).order('id',{ascending:false}).limit(100));return}
   case 'perslog':{S.modal={persons:1};await loadAud(sb.from('audit_log').select('*').eq('entity','person').order('id',{ascending:false}).limit(100));return}
   case 'revert':{const r=(S.AUD||[]).find(q=>String(q.id)===id);if(!r||!r.old||!r.new)return;
     const KEYS=['title','description','status','start_date','due_date','start_time','end_time','notes','rsvp','visibility','archived_at','deleted_at'];
     const patch={};KEYS.forEach(k=>{if(JSON.stringify(r.old[k])!==JSON.stringify(r.new[k]))patch[k]=r.old[k]});
     if(!Object.keys(patch).length){toast('Nichts zurückzusetzen');return}
     if(!confirm('Diese Änderung zurücksetzen ('+Object.keys(patch).join(', ')+')?'))return;
     await DB.updateProject(r.project_id,patch);await sync();toast('Zurückgesetzt');
     await loadAud(sb.from('audit_log').select('*').in('project_id',descIds(S.modal.hist).slice(0,200)).order('id',{ascending:false}).limit(100));return}
   case 'preview':{S.modal={prev:id,rows:null};render();const r=await sb.rpc('rights_preview',{target:id});if(r.error){S.modal=null;throw r.error}S.modal={prev:id,rows:r.data};break}
   case 'grpadd':{const el=$('#grp-new'),n=el?el.value.trim():'';if(!n){toast('Bitte einen Gruppennamen eingeben.');return}
     const ak=$('#grp-new-ak');await DB.run(sb.from('groups').insert(ak&&ak.checked?{name:n,aktiv:true}:{name:n}));/*M236*/delete S.draft['grp-new'];await sync();toast('Gruppe angelegt');break}
   case 'grpdel':{const g=GROUPS.find(q=>q.id===id);if(!confirm(`Gruppe „${g.name}“ löschen? Mitglieder verlieren den Zugriff, den sie nur über diese Gruppe hatten.`))return;await DB.run(sb.from('groups').delete().eq('id',id));await sync();break}
   case 'gmdel':if(!rmFrage('gmdel',id,a.dataset.u))return;await DB.run(sb.from('group_members').delete().eq('group_id',id).eq('user_id',a.dataset.u));await sync();break;
   default:if(typeof dashAct==='function'&&await dashAct(a,e,id,v))break;if(typeof tmAct==='function'&&await tmAct(a,e,id,v))break;if(typeof npAct==='function'&&await npAct(a,e,id,v))break;if(typeof phAct==='function'&&await phAct(a,e,id,v))break;if(typeof akAct==='function'&&await akAct(a,e,id,v))break;/*M236*/if(typeof dzAct==='function'&&await dzAct(a,e,id,v))break;/*M269*/if(typeof alAct==='function'&&await alAct(a,e,id,v))break;/*M257–M262*/if(typeof rechtAct==='function'&&await rechtAct(a,e,id,v))break;/*M252*/if(typeof besAct==='function'&&await besAct(a,e,id,v))break;/*M268*/return;
  }
  render();
}
document.addEventListener('click',e=>{const mi=e.target.closest('[data-mic]');if(mi){voiceToggle(mi.dataset.mic);return}
  const avt=e.target.closest('.av');if(avt&&!avt.closest('.chip,.oa,button')){const was=avt.classList.contains('open');document.querySelectorAll('.av.open').forEach(x=>x.classList.remove('open'));if(!was)avt.classList.add('open');return}
  const ch=e.target.closest('.chip.ini,.oa');if(ch&&!e.target.closest('button,[data-act]')){ch.classList.toggle('open');return}
  const a=e.target.closest('[data-act]');if(!a)return;act(a,e).catch(err=>{S.busy=false;fail(err);render()})});
document.addEventListener('change',async e=>{
  const t=e.target,k=t.dataset.chg;if(!k)return;
  try{
    if(RON()&&RCHG[k]&&t.dataset.id&&node(t.dataset.id)&&!mayR(t.dataset.id,RCHG[k])){toast(rMsg(RCHG[k]));await sync();render();return}
    if(['due','start','off','omode','notes','addowner','addlead','addmem','modtog'].includes(k)&&t.dataset.id&&node(t.dataset.id)&&roFor(t.dataset.id)){toast(roMsg());await sync();render();return}
    if(k==='due'||k==='start'){
      const x=node(t.dataset.id);let s=x.start,d=x.due;
      if(k==='start')s=t.value||null;else d=t.value||null;
      if(s&&!d&&!x.own)d=s;
      if(s&&d&&s>d){if(k==='start')d=s;else s=d;toast(x.own?'Zeitraum angepasst: Beginn liegt nicht nach Ende':'Zeitraum angepasst: „Von“ liegt nicht nach „Bis“')}
      await DB.updateProject(x.id,{start_date:s,due_date:d});await sync();render();
    }
    else if(k==='omode'){/*M158*/
      const x=node(t.dataset.id),own=t.value==='eigen';if(!x||own===!!x.own)return;
      await DB.updateProject(x.id,own?{own_range:true,due_offset:null}:{own_range:false,start_date:null});await sync();render();
      toast(own?'Eigener Zeitraum: das Datum bleibt jetzt fest':'Abstand: der Termin wandert mit der Veranstaltung');
    }
    else if(k==='npomode'){const own=t.value==='eigen';['np-own-f','np-own-h'].forEach(i=>{const e=$('#'+i);if(e)e.hidden=!own});['np-abst-f','np-abst-h'].forEach(i=>{const e=$('#'+i);if(e)e.hidden=own})}
    else if(k==='off'){
      const x=node(t.dataset.id),n=$('#offn').value,d=$('#offd').value;
      const v=n===''?null:(d==='nach'?1:-1)*Math.min(3650,Math.abs(Math.round(Number(n))||0));
      await DB.updateProject(x.id,{due_offset:v});await sync();render();
    }
    else if(k==='nppar'){const f=$('#np-multi-f');if(f){f.hidden=!t.value;if(!t.value&&$('#np-multi'))$('#np-multi').value=''}const of=$('#np-off-f'),df=$('#np-dt-f');if(of)of.hidden=!t.value;if(df)df.hidden=!!t.value;const dh=$('#np-dt-h');if(dh)dh.hidden=!!t.value;if(MOD_ON('termin_erben')&&t.value&&$('#np-offn')){const o=inhOff(t.value);$('#np-offn').value=o==null?'':Math.abs(o);$('#np-offd').value=o!=null&&o>=0?'nach':'vor'}}
    else if(k==='npfill'){const to=$('#'+t.dataset.to);if(to&&t.value&&!to.value)to.value=t.dataset.h?plusH(t.value):t.value}
    else if(k==='bcgrp'){const m=S.modal;if(m&&m.bc){m.title=$('#bc-title').value;m.text=$('#bc-text').value;m.sel=t.checked?[...new Set([...m.sel,t.dataset.id])]:m.sel.filter(x=>x!==t.dataset.id);if(MOD_ON('grp_expander')){const s=$('.gxp .gxs');if(s){const nm=GROUPS.filter(g=>m.sel.includes(g.id)).map(g=>g.name);s.textContent=nm.length?nm.join(', '):'noch keine gewählt'}}}return}
    else if(k==='notes'){const id=t.dataset.id;await DB.updateProject(id,{notes:t.value});await sync();delete S.draft['n:'+id];toast('Notizen gespeichert')}
    else if(k==='addowner'&&t.value){const r=await DB.setOwner(t.dataset.id,t.value);if(r==='leitung')toast('Diese Person leitet die Veranstaltung schon.');await sync();render()}
    else if(k==='addlead'&&t.value){await DB.removeMember(t.dataset.id,t.value);await DB.addMembers([{project_id:t.dataset.id,user_id:t.value,role:'leitung'}]);await sync();render()}
    else if(k==='addmem'&&t.value){await DB.addMembers([{project_id:t.dataset.id,user_id:t.value,role:'mitglied'}]);await sync();render()}
    else if(k==='modtog'){const x=node(t.dataset.id),m=t.dataset.m,set=new Set(x.mods);
      if(t.checked)set.add(m);else{if(modCount(x.id,m)>0){toast('Dieses Modul enthält schon Einträge und kann nicht abgeschaltet werden.');await sync();render();return}set.delete(m)}
      await DB.updateProject(x.id,{modules:[...set]});await sync();render()}
    else if(k==='ttdone'){try{await DB.run(sb.from('termin_aufgaben').update({done:t.checked}).eq('id',t.dataset.id))}catch(err){toast('Abhaken dürfen die Verantwortlichen dieser Ebene.')}await sync();if(t.checked)toast('Erledigt. Helau!');render();return}
    else if(k==='cktog'){try{await DB.run(sb.from('checklist_items').update({done:t.checked}).eq('id',t.dataset.id))}catch(err){toast(/gesetzt/i.test(String(err.message))?'Den Haken darf nur entfernen, wer ihn gesetzt hat.':String(err.message))}await sync();render();const pid=(CHECKS.find(c=>c.id===t.dataset.id)||{}).project_id;if(pid&&MSGS[pid]!==undefined)ensureMsgs(pid,true)}
    else if(k==='role'){const p=uid(t.dataset.id),r=t.value;
      if(r==='admin'&&!confirm(`${p.name} zum Admin machen? Admins verwalten Rollen und Technik. Projektinhalte sehen sie nur, wenn sie Mitglied sind.`)){await sync();render();return}
      const patch={role:r};if(r==='gast'&&!p.gast_bis)patch.gast_bis=addDays(TODAY,30);
      await DB.run(sb.from('profiles').update(patch).eq('id',p.id));await sync();render();toast(`${p.name}: ${ROLES[r]}`+(r==='gast'?' (Zugang 30 Tage, Datum änderbar)':''))}
    else if(k==='gastbis'){await DB.run(sb.from('profiles').update({gast_bis:t.value||null}).eq('id',t.dataset.id));await sync();render();toast('Ablaufdatum gespeichert')}
    else if(k==='addgroup'&&t.value){await DB.run(sb.from('project_groups').insert({project_id:t.dataset.id,group_id:t.value}));await sync();render()}
    else if(k==='pushpref'){const g=t.dataset.v,off=new Set(ppOff());if(t.checked)off.delete(g);else off.add(g);await DB.run(sb.from('push_prefs').upsert({user_id:S.user,off:[...off],updated_at:new Date().toISOString()}));await sync();render()}
    else if(k==='grpreg'){await DB.run(sb.from('groups').update({registrable:t.checked}).eq('id',t.dataset.id));await sync();render()}
    else if(k==='mgadd'&&t.value){S.gx.delete('tog:mg:'+t.dataset.u);await DB.run(sb.from('group_members').insert({group_id:t.value,user_id:t.dataset.u}));await sync();render();toast('Gruppe hinzugefügt')}/*M219*/
    else if(k==='gmadd'&&t.value){await DB.run(sb.from('group_members').insert({group_id:t.dataset.id,user_id:t.value}));await sync();render()}
    else if(k==='file'&&t.files[0]){const f=t.files[0],img=f.type.startsWith('image/');
      if(f.size>20*1024*1024){toast('Die Datei ist größer als 20 MB.');return}
      S.att={file:f,name:f.name,kind:img?'img':'file'};render()}
  }catch(err){fail(err);render()}
});
document.addEventListener('input',e=>{const k=e.target.dataset.in;if(k==='draft')S.draft[e.target.dataset.id]=e.target.value;else if(k==='note')S.draft['n:'+e.target.dataset.id]=e.target.value;else if(k==='gen')S.draft[e.target.id]=e.target.type==='checkbox'?e.target.checked:e.target.value});
document.addEventListener('keydown',e=>{
  if(e.target.id==='msg'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();const b=document.querySelector('[data-act="send"]');if(b)b.click()}
  if(e.target.id==='cp-title'&&e.key==='Enter'){e.preventDefault();const b=document.querySelector('[data-act="docopy"]');if(b)b.click()}
  if(e.target.id==='rn-title'&&e.key==='Enter'){e.preventDefault();const b=document.querySelector('[data-act="dorename"]');if(b)b.click()}
  if(e.target.id&&e.target.id.startsWith('ck-')&&e.key==='Enter'){e.preventDefault();const b=document.querySelector('[data-act="ckadd"][data-id="'+e.target.id.slice(3)+'"]');if(b)b.click()}
  if(e.key==='Escape'&&S.modal){S.modal=(S.modal.res||S.modal.er)&&S.modal.prev||null;render()}
});


/* ---------- 2.45: Wischen = erledigt ---------- */
async function quickDone(id){const x=node(id);if(!x||x.status==='erledigt'||!canStatus(x))return;const prev=x.status;
  await DB.updateProject(id,{status:'erledigt'});await sync();render();
  toastUndo('Erledigt: '+x.title,async()=>{await DB.updateProject(id,{status:prev})})}
(function(){let sx=0,sy=0,row=null;const m=document.getElementById('main');if(!m)return;
  m.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY;row=e.target.closest&&e.target.closest('.trow2')},{passive:true});
  m.addEventListener('touchend',e=>{if(!row)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=Math.abs(t.clientY-sy);const d=row.querySelector('button.dot[data-act="cycle"]');row=null;
    if(d&&dx>90&&dy<40)quickDone(d.dataset.id)},{passive:true})})();

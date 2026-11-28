/* ---------- Anmeldung ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-pwtog]');if(!b)return;const f=b.closest('form');if(!f)return;
  const show=b.getAttribute('aria-pressed')!=='true';
  f.querySelectorAll('input[name^="password"]').forEach(i=>{i.type=show?'text':'password'});
  f.querySelectorAll('[data-pwtog]').forEach(x=>{x.setAttribute('aria-pressed',String(show));x.textContent=show?'Verbergen':'Anzeigen';x.setAttribute('aria-label',show?'Passwort verbergen':'Passwort anzeigen')})});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target.dataset.form;if(!f)return;
  const fd=new FormData(e.target),say=m=>{const el=$('#auth-msg');if(el)el.textContent=m};
  const btn=e.target.querySelector('[type=submit]');btn.disabled=true;say('');
  try{
    if(f==='login'){
      const r=await sb.auth.signInWithPassword({email:fd.get('email').trim(),password:fd.get('password')});
      if(r.error)throw r.error;
      S.auth='loading';render();await enter();
    }else if(f==='register'){
      if(fd.get('password')!==fd.get('password2')){say('Die beiden Passwörter stimmen nicht überein.');btn.disabled=false;return}
      const r=await sb.auth.signUp({email:fd.get('email').trim(),password:fd.get('password'),options:{data:{name:fd.get('name').trim(),groups:fd.getAll('grp')}}});
      if(r.error)throw r.error;
      if(r.data.session){S.auth='loading';render();await enter()}else{S.auth='mail';render()}
    }else if(f==='forgot'){
      const r=await sb.auth.resetPasswordForEmail(fd.get('email').trim(),{redirectTo:location.origin+location.pathname});
      if(r.error)throw r.error;
      say('Wenn die Adresse bekannt ist, kommt gleich eine E-Mail mit einem Link.');
    }else if(f==='recover'){
      if(fd.get('password')!==fd.get('password2')){say('Die beiden Passwörter stimmen nicht überein.');btn.disabled=false;return}
      const r=await sb.auth.updateUser({password:fd.get('password')});
      if(r.error)throw r.error;
      history.replaceState(null,'',location.pathname);S.auth='loading';render();await enter();
    }
  }catch(err){
    const m=String(err.message||err);
    say(/Invalid login/i.test(m)?'E-Mail oder Passwort stimmt nicht.':/already registered/i.test(m)?'Diese E-Mail ist schon registriert. Bitte melde dich an.':/Email not confirmed/i.test(m)?'Bitte bestätige zuerst deine E-Mail-Adresse.':m);
    btn.disabled=false;
  }
});


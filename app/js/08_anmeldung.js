/* ---------- Anmeldung ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-pwtog]');if(!b)return;const f=b.closest('form');if(!f)return;
  const show=b.getAttribute('aria-pressed')!=='true';
  f.querySelectorAll('input[name^="password"]').forEach(i=>{i.type=show?'text':'password'});
  f.querySelectorAll('[data-pwtog]').forEach(x=>{x.setAttribute('aria-pressed',String(show));x.textContent=show?'Verbergen':'Anzeigen';x.setAttribute('aria-label',show?'Passwort verbergen':'Passwort anzeigen')})});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target.dataset.form;if(!f)return;
  const fd=new FormData(e.target),say=m=>{const el=e.target.querySelector('.fmsg')||$('#auth-msg');if(el)el.textContent=m};
  const btn=e.target.querySelector('[type=submit]');btn.disabled=true;say('');
  try{
    if(f==='login'){
      const r=await sb.auth.signInWithPassword({email:fd.get('email').trim(),password:fd.get('password')});
      if(r.error)throw r.error;
      S.auth='loading';render();await enter();
    }else if(f==='register'){
      if(fd.get('password')!==fd.get('password2')){say('Die beiden Passwörter stimmen nicht überein.');btn.disabled=false;return}
      const ph=String(fd.get('phone')||'').trim();if(ph&&typeof phOk==='function'&&!phOk(ph)){say('Bitte eine gültige Telefonnummer eintragen oder das Feld leer lassen.');btn.disabled=false;return}/*M180*/
      const r=await sb.auth.signUp({email:fd.get('email').trim(),password:fd.get('password'),options:{data:{name:fd.get('name').trim(),groups:fd.getAll('grp'),...(ph?{phone:ph,phone_wa:!!fd.get('phone_wa')}:{})}}});
      if(r.error)throw r.error;
      if(r.data.session){S.auth='loading';render();await enter()}else{S.auth='mail';render()}
    }else if(f==='forgot'){
      const r=await sb.auth.resetPasswordForEmail(fd.get('email').trim(),{redirectTo:location.origin+location.pathname});
      if(r.error)throw r.error;
      say('Wenn die Adresse bekannt ist, kommt gleich eine E-Mail mit einem Link. Sieh auch im Spam-Ordner nach.');
    }else if(f==='recover'){
      if(fd.get('password')!==fd.get('password2')){say('Die beiden Passwörter stimmen nicht überein.');btn.disabled=false;return}
      const r=await sb.auth.updateUser({password:fd.get('password')});
      if(r.error)throw r.error;
      history.replaceState(null,'',location.pathname);S.auth='loading';render();await enter();
    }else if(f==='kpw'||f==='kmail'){
      const pwm=f==='kpw',t=v=>pwm?String(v||''):String(v||'').trim(),a=t(fd.get(pwm?'password':'email')),b=t(fd.get(pwm?'password2':'email2'));
      if(a!==b){say(pwm?'Die beiden Passwörter stimmen nicht überein.':'Die beiden Adressen stimmen nicht überein.');btn.disabled=false;return}
      if(!pwm&&a.toLowerCase()===String(S.email||'').toLowerCase()){say('Das ist schon deine Adresse.');btn.disabled=false;return}
      const r=await sb.auth.updateUser(pwm?{password:a}:{email:a});
      if(r.error)throw r.error;
      if(!pwm){const u=r.data&&r.data.user;if(u&&u.email&&u.email.toLowerCase()!==a.toLowerCase()){say('Die Änderung braucht eine Bestätigung per Mail. Bitte melde dich beim Admin.');btn.disabled=false;return}S.email=a}
      ['zd-password','zd-password2','zd-email','zd-email2'].forEach(k=>delete S.draft[k]);S.gx.delete('tog:zd:'+(pwm?'pw':'mail'));
      S.zdOk=pwm?'Passwort geändert.':'E-Mail geändert. Melde dich künftig mit der neuen Adresse an.';render();setTimeout(()=>{S.zdOk='';if(S.view==='konto')render()},6000);
    }
  }catch(err){
    const m=String(err.message||err);
    say(/Invalid login/i.test(m)?'E-Mail oder Passwort stimmt nicht.':/already registered/i.test(m)?'Diese E-Mail ist schon registriert. Bitte melde dich an.':/Email not confirmed/i.test(m)?'Bitte bestätige zuerst deine E-Mail-Adresse.':/same.*password|different from the old/i.test(m)?'Das neue Passwort muss sich vom alten unterscheiden.':/already been registered|already registered|email_exists/i.test(m)?'Diese E-Mail wird schon von einem anderen Konto benutzt.':/weak|at least/i.test(m)?'Das Passwort ist zu kurz (mindestens 8 Zeichen).':/invalid.*email|validate email/i.test(m)?'Diese E-Mail-Adresse ist ungültig.':m);
    btn.disabled=false;
  }
});


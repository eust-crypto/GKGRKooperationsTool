-- 49 (M145): E-Mail-Änderung im Konto -> Adresse in profile_emails nachziehen (Admin-Ansicht). Idempotent.
create or replace function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is distinct from old.email then
    insert into public.profile_emails (id, email) values (new.id, new.email)
      on conflict (id) do update set email = excluded.email;
  end if;
  return new;
exception when foreign_key_violation then
  return new; -- noch kein Profil
end $$;
revoke all on function public.sync_profile_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.sync_profile_email();

-- einmalig angleichen
update public.profile_emails pe set email = u.email
  from auth.users u where u.id = pe.id and pe.email is distinct from u.email;

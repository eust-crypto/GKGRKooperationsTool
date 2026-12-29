-- 84_fragen_loeschen.sql  (M295 Frage an den Admin löschen, idempotent, ohne DROP; braucht 74)
-- Mitglied (eigener Faden) und Admin (jeder Faden) löschen den ganzen Verlauf, er ist bei beiden endgültig weg.
-- Die zugehörigen Mitteilungen enthalten den Textanfang und werden mit gelöscht.
-- Entwurf vom 29.12.2026, NICHT live. VOR der neuen App-Version ausführen.

create or replace function public.fragen_loeschen(p_user uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare n int; adm uuid := public.fragen_admin();
begin
  if auth.uid() is null or p_user is null or (auth.uid() <> p_user and auth.uid() is distinct from adm) then
    raise exception 'Das darfst du nicht.';
  end if;
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active') then
    raise exception 'Das darfst du nicht.';
  end if;
  delete from public.admin_fragen where user_id = p_user;
  get diagnostics n = row_count;
  delete from public.notifications
   where kind = 'nachricht' and project_id is null
     and ((user_id = p_user and sender_id = adm and title = 'Antwort vom Admin')
       or (user_id = adm and sender_id = p_user and title like 'Frage von %'));
  return n;
end $$;
revoke all on function public.fragen_loeschen(uuid) from public, anon;
grant execute on function public.fragen_loeschen(uuid) to authenticated;

notify pgrst, 'reload schema';

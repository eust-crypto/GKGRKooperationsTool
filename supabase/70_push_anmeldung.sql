-- M235 Push bei neuer Anmeldung (2.97.0+, nur SQL, keine App-Änderung)
-- Meldet sich jemand neu an (Profil mit status 'pending'), bekommt Bernd (Admin) eine Mitteilung.
-- Der vorhandene Trigger push_bei_mitteilung schickt daraus den Push (Nachtruhe 21–8 Uhr gilt,
-- push_gate drosselt nicht, weil project_id leer ist → ein Push je Mitglied).
-- Idempotent.

create or replace function public.notify_neue_anmeldung() returns trigger
language plpgsql security definer set search_path = public as $$
declare empf uuid := 'a0b95bba-2107-4a2f-a723-8bd54a47fd4c';  -- Bernd Eusterbrock
begin
  if new.status = 'pending' and exists (select 1 from public.profiles where id = empf and status = 'active') then
    insert into public.notifications (user_id, project_id, kind, title, text)
    values (empf, null, 'beitritt', 'Neue Anmeldung',
            coalesce(new.name, 'Jemand') || ' wartet auf Freigabe.');
  end if;
  return new;
end $$;

revoke all on function public.notify_neue_anmeldung() from public, anon, authenticated;

drop trigger if exists push_neue_anmeldung on public.profiles;
create trigger push_neue_anmeldung after insert on public.profiles
  for each row execute function public.notify_neue_anmeldung();

-- KooperationsTool 2.30.0, Skript 25: Gruppenwunsch bei der Registrierung
-- Voraussetzung: Skript 24 ist ausgeführt.
-- Admin markiert Gruppen als "bei Registrierung wählbar". Bewerber wählen Wunsch-Gruppen,
-- Admin oder Vorstand prüfen und übernehmen sie bei der Freigabe.

alter table public.groups   add column if not exists registrable boolean not null default false;
alter table public.profiles add column if not exists group_wish uuid[] not null default '{}';

-- Neue Konten: Wunschgruppen aus den Registrierungsdaten übernehmen (nur wählbare Gruppen)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean; wish uuid[] := '{}';
begin
  select not exists (select 1 from public.profiles where is_admin) into first_user;
  begin
    select coalesce(array_agg(g.id), '{}') into wish
      from public.groups g
     where g.registrable and not coalesce(g.is_all, false)
       and g.id::text in (select jsonb_array_elements_text(
             case when jsonb_typeof(new.raw_user_meta_data->'groups') = 'array'
                  then new.raw_user_meta_data->'groups' else '[]'::jsonb end));
  exception when others then wish := '{}';
  end;
  insert into public.profiles (id, name, status, is_admin, role, group_wish)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)),
    case when first_user then 'active' else 'pending' end,
    first_user,
    case when first_user then 'admin' else 'mitglied' end,
    wish
  );
  insert into public.profile_emails (id, email) values (new.id, new.email);
  return new;
end $$;

-- Liste der wählbaren Gruppen, auch ohne Anmeldung (nur Id und Name)
create or replace function public.registration_groups() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name), '[]'::jsonb)
    from public.groups where registrable and not coalesce(is_all, false)
$$;
revoke all on function public.registration_groups() from public;
grant execute on function public.registration_groups() to anon, authenticated;

update public.app_meta set value = '2.15.0' where key = 'schema_version';

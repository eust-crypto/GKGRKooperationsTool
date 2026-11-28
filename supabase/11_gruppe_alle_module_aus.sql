-- Version 2.2.0: Gruppe „Alle“ (automatisch) + neue Einträge starten ohne Module
-- Voraussetzung: 09 und 10 sind gelaufen. Kann mehrfach ausgeführt werden.

-- 1) Neue Einträge: alle Module aus (auch Chat). Bestehende Einträge bleiben unverändert.
alter table public.projects alter column modules set default '{}';

-- 2) Gruppe „Alle“: enthält alle aktiven Personen außer Gästen, wird automatisch gepflegt
alter table public.groups add column if not exists is_all boolean not null default false;
create unique index if not exists groups_one_all on public.groups ((true)) where is_all;

create or replace function public.refresh_all_group() returns void
language plpgsql security definer set search_path = public as $$
declare gid uuid;
begin
  perform set_config('kt.sync', '1', true);
  select id into gid from public.groups where is_all limit 1;
  if gid is null then
    insert into public.groups(name, is_all) values ('Alle', true) returning id into gid;
  end if;
  insert into public.group_members(group_id, user_id)
    select gid, p.id from public.profiles p where p.status = 'active' and p.role <> 'gast'
    on conflict do nothing;
  delete from public.group_members gm where gm.group_id = gid
    and not exists (select 1 from public.profiles p where p.id = gm.user_id and p.status = 'active' and p.role <> 'gast');
  perform set_config('kt.sync', '', true);
end $$;

create or replace function public.trg_refresh_all() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_all_group();
  return null;
end $$;
drop trigger if exists z_refresh_all on public.profiles;
create trigger z_refresh_all after insert or delete or update of role, status on public.profiles
  for each statement execute function public.trg_refresh_all();

-- Schutz: „Alle“ lässt sich nicht von Hand ändern, umbenennen oder löschen
create or replace function public.guard_all_group() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'groups' then
    if tg_op = 'DELETE' and old.is_all then
      raise exception 'Die Gruppe „Alle“ wird automatisch gepflegt und kann nicht gelöscht werden.';
    elsif tg_op = 'UPDATE' and (old.is_all or new.is_all) and (new.name <> old.name or new.is_all <> old.is_all) then
      raise exception 'Die Gruppe „Alle“ kann nicht geändert werden.';
    elsif tg_op = 'INSERT' and new.is_all and exists (select 1 from public.groups where is_all) then
      raise exception 'Die Gruppe „Alle“ gibt es schon.';
    end if;
  else
    if coalesce(current_setting('kt.sync', true), '') <> '1'
       and exists (select 1 from public.groups g where g.is_all and g.id = coalesce(new.group_id, old.group_id)) then
      raise exception 'Die Mitglieder der Gruppe „Alle“ werden automatisch gepflegt.';
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists g_guard_all on public.groups;
create trigger g_guard_all before insert or update or delete on public.groups
  for each row execute function public.guard_all_group();
drop trigger if exists gm_guard_all on public.group_members;
create trigger gm_guard_all before insert or update or delete on public.group_members
  for each row execute function public.guard_all_group();

-- Gleichnamige, von Hand angelegte Gruppe „Alle“ zur automatischen Gruppe machen
update public.groups set is_all = true
 where id = (select id from public.groups where lower(trim(name)) = 'alle' and not is_all
             and not exists (select 1 from public.groups where is_all) order by created_at limit 1);
select public.refresh_all_group();

update public.app_meta set value = '2.2.0' where key = 'schema_version';

-- Nur Trigger und Datenbank dürfen die Funktionen aufrufen, nicht die App-Schnittstelle (RPC)
revoke execute on function public.refresh_all_group(), public.trg_refresh_all(), public.guard_all_group()
  from public, anon, authenticated;

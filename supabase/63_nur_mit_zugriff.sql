-- 63_nur_mit_zugriff.sql  (M172 Sichtbarkeit nur mit Zugriff, idempotent, setzt 61 und 62 voraus)
-- 1 Offen/Geschlossen/Geheim entfällt: jede Veranstaltung ist „geheim“, also nur für Ersteller,
--   Verantwortliche, eingetragene Personen und Mitglieder zugeordneter Gruppen sichtbar.
--   Auch der Admin sieht nur, wo er beteiligt ist. Ein Trigger hält neue und geänderte Zeilen auf „geheim“.
-- 2 Veranstaltungen ohne Leitung bekommen den Ersteller als Leitung.
-- 3 Gruppen sieht nur, wer drin ist, sie angelegt hat, eine Veranstaltung mit dieser Gruppe leitet,
--   oder der Admin. Die Mitgliederliste sehen nur Admin, Gruppenmitglieder und wer sie angelegt hat.
--   Fremde Gruppen (auch zum Beitreten) bleiben unsichtbar.

-- 1 Alles auf geheim
update public.projects set visibility = 'geheim' where visibility <> 'geheim';
alter table public.projects alter column visibility set default 'geheim';

create or replace function public.vis_geheim() returns trigger
language plpgsql set search_path = public as $$
begin
  new.visibility := 'geheim';
  return new;
end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'projects_vis_geheim') then
    create trigger projects_vis_geheim before insert or update of visibility on public.projects
      for each row execute function public.vis_geheim();
  end if;
end $$;

-- 2 Leitung ergänzen, wo keine ist
insert into public.project_members (project_id, user_id, role)
select p.id, p.created_by, 'leitung'
  from public.projects p join public.profiles pr on pr.id = p.created_by
 where p.parent_id is null and p.deleted_at is null and pr.status = 'active'
   and not exists (select 1 from public.project_members m where m.project_id = p.id and m.role = 'leitung')
on conflict do nothing;

-- 3 Gruppen nur für Beteiligte
create or replace function public.sees_group(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and (
    public.is_admin()
    or exists (select 1 from public.group_members m where m.group_id = g and m.user_id = auth.uid())
    or exists (select 1 from public.groups x where x.id = g
               and (x.created_by = auth.uid() or x.is_all))
    or exists (select 1 from public.project_groups pg
                 join public.project_members pm on pm.project_id = pg.project_id
                where pg.group_id = g and pm.user_id = auth.uid() and pm.role = 'leitung'))
$$;
revoke all on function public.sees_group(uuid) from anon, public;
grant execute on function public.sees_group(uuid) to authenticated;

-- Mitgliederliste nur für Admin, Gruppenmitglieder und wer die Gruppe angelegt hat
create or replace function public.sees_group_list(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and (
    public.is_admin()
    or exists (select 1 from public.group_members m where m.group_id = g and m.user_id = auth.uid())
    or exists (select 1 from public.groups x where x.id = g and x.created_by = auth.uid()))
$$;
revoke all on function public.sees_group_list(uuid) from anon, public;
grant execute on function public.sees_group_list(uuid) to authenticated;

alter policy groups_select on public.groups using (public.sees_group(id));
alter policy gmembers_select on public.group_members
  using (user_id = auth.uid() or public.sees_group_list(group_id));

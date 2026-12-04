-- 61_vorstand_weg.sql  (M167 Rolle Vorstand entfällt, idempotent)
-- 1 Der Admin sieht alle geschlossenen Veranstaltungen (geheime nur, wenn beteiligt; Entwürfe nur der Ersteller).
-- 2 Vorstände, die irgendwo Leitung sind, werden Projektleiter; alle anderen Vorstände werden Mitglieder.
-- 3 Die Rolle „vorstand“ ist danach nicht mehr erlaubt.
--   Die Funktionen nennen 'vorstand' teils noch in Listen; das ist harmlos, weil es die Rolle nicht mehr gibt.

create or replace function public.can_view_u(uid uuid, pid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare pr record; r uuid; rp record;
begin
  select p.role, p.status, p.gast_bis into pr from public.profiles p where p.id = uid;
  if not found or pr.status <> 'active' then return false; end if;
  if pr.role = 'gast' and pr.gast_bis is not null
     and pr.gast_bis < (now() at time zone 'Europe/Berlin')::date then return false; end if;
  select p.root_id into r from public.projects p where p.id = pid;
  if r is null then return false; end if;
  select p.visibility, p.created_by, p.published_at into rp from public.projects p where p.id = r;
  -- M146/M162: Entwurf nur für den Ersteller
  if rp.published_at is null then
    return rp.created_by = uid and pr.role <> 'gast';
  end if;
  if rp.created_by = uid and pr.role <> 'gast' then return true; end if;
  if exists (select 1 from public.project_members m join public.projects x on x.id = m.project_id
             where m.user_id = uid and x.root_id = r) then return true; end if;
  if pr.role <> 'gast' and exists (select 1 from public.project_groups g
                                   join public.group_members gm on gm.group_id = g.group_id
                                   where g.project_id = r and gm.user_id = uid) then return true; end if;
  if pr.role = 'gast' then return false; end if;
  if rp.visibility = 'offen' then return true; end if;
  if rp.visibility = 'geschlossen' and pr.role in ('admin','vorstand') then return true; end if; -- M167
  return false;
end $$;

-- 2 Rollen umstellen (Trigger guard_profile greift ohne angemeldeten Benutzer nicht)
update public.profiles p set role = 'projektleiter'
 where p.role = 'vorstand'
   and exists (select 1 from public.project_members m where m.user_id = p.id and m.role = 'leitung');
update public.profiles set role = 'mitglied' where role = 'vorstand';

-- 3 Rolle nicht mehr erlaubt
-- (live am 03.12.2026 als zusätzliche Bedingung angelegt; die alte profiles_role_check bleibt stehen)
alter table public.profiles drop constraint if exists profiles_role_ohne_vorstand;
alter table public.profiles add constraint profiles_role_ohne_vorstand
  check (role = any (array['admin','projektleiter','mitglied','gast']));

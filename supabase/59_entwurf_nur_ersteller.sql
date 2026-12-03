-- 59_entwurf_nur_ersteller.sql  (M162, idempotent)
-- Einen Entwurf (published_at is null) sieht nur der Ersteller.
-- Admin, Vorstand und Projektleitung sehen ihn erst nach dem Veröffentlichen.
-- Veröffentlichen darf nur der Ersteller.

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
  if rp.visibility = 'geschlossen' and pr.role = 'vorstand' then return true; end if;
  return false;
end $$;

create or replace function public.publish_project(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare r record; me uuid := auth.uid(); actor text;
begin
  select * into r from public.projects where id = p_id and parent_id is null;
  if not found then raise exception 'Projekt nicht gefunden'; end if;
  if r.published_at is not null then return false; end if;
  if r.created_by is distinct from me then
    raise exception 'Nur der Ersteller kann das Projekt veröffentlichen.';
  end if;
  perform set_config('kt.publish', '1', true);
  update public.projects set published_at = now() where id = p_id;
  select name into actor from public.profiles where id = me;
  insert into public.notifications (user_id, project_id, kind, title, text)
  select p.id, p_id, 'mitteilung', 'Neues Projekt',
         coalesce(actor, 'Jemand') || ' hat „' || r.title || '“ veröffentlicht.'
  from public.profiles p
  where p.status = 'active' and p.id <> me and public.can_view_u(p.id, p_id);
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct on (m.user_id, m.project_id) m.user_id, m.project_id, 'zuordnung',
         coalesce(actor, 'Jemand') || ' hat dich bei „' || x.title || '“ eingetragen.'
  from public.project_members m join public.projects x on x.id = m.project_id
  where x.root_id = p_id and m.role = 'verantwortlich' and m.user_id <> me and x.deleted_at is null;
  return true;
end $$;
grant execute on function public.publish_project(uuid) to authenticated;

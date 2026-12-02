-- 56 (M157): Feste Rechte. Idempotent. Ersetzt die Schalter aus 44 (member_rights wird ignoriert).
-- Alles verwalten (anlegen, ändern, löschen, verschieben) darf, wer auf dieser Ebene oder darüber
--   * Admin ist (überall),
--   * als Vorstand/Projektleiter Leitung oder verantwortlich ist,
--   * den Eintrag angelegt hat (nicht Gast).
-- Mitglieder: Checklisten, Checklistenpunkte und Notizen anlegen; Eigenes ändern und löschen.
-- Mitmachen (Haken, Eintragen, Antworten, Abstimmen, Chat) bleibt unberührt.

alter table public.checklist_items add column if not exists created_by uuid
  references public.profiles(id) on delete set null default auth.uid();

create or replace function public.may_manage(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select pid is null or auth.uid() is null or public.my_role() = 'admin' or (
    public.my_role() <> 'gast' and exists (
      with recursive up as (
        select id, parent_id, created_by from public.projects where id = pid
        union all
        select p.id, p.parent_id, p.created_by from public.projects p join up on p.id = up.parent_id)
      select 1 from up
      where up.created_by = auth.uid()
         or (public.my_role() in ('vorstand','projektleiter') and exists (
              select 1 from public.project_members m
              where m.project_id = up.id and m.user_id = auth.uid() and m.role in ('leitung','verantwortlich')))))
$$;

-- Alte Schalter-Prüfung läuft jetzt auf die feste Regel
create or replace function public.right_ok(pid uuid, k text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.may_manage(pid)
$$;

-- Inhalte. TG_ARGV = Spalten, deren Änderung als Mitmachen zählt.
create or replace function public.guard_rights() returns trigger
language plpgsql security definer set search_path = public as $$
declare ign text[] := coalesce(tg_argv::text[], '{}'); r jsonb; mine boolean; open_add boolean;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then
    return coalesce(new, old);
  end if;
  r := to_jsonb(coalesce(new, old));
  open_add := tg_table_name in ('checklists','checklist_items','project_notes') and public.my_role() <> 'gast';
  mine := open_add and auth.uid()::text = coalesce(r ->> 'created_by', r ->> 'user_id');
  if tg_op = 'INSERT' then
    if not (open_add or public.may_manage(new.project_id)) then
      raise exception 'Anlegen dürfen hier nur die Verantwortlichen';
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if not (mine or public.may_manage(old.project_id)) then
      raise exception 'Löschen dürfen hier nur die Verantwortlichen';
    end if;
    return old;
  else
    if (to_jsonb(new) - ign) is distinct from (to_jsonb(old) - ign)
       and not (mine or public.may_manage(new.project_id)) then
      raise exception 'Ändern dürfen hier nur die Verantwortlichen';
    end if;
    return new;
  end if;
end $$;

do $$
declare t text; a text;
begin
  foreach t in array array['shifts','rsvp_queries','checklists','checklist_items','polls','project_notes'] loop
    if to_regclass('public.' || t) is not null then
      a := case when t = 'checklist_items' then '''done'',''done_by'',''done_at''' else '' end;
      execute format('drop trigger if exists trg_guard_rights on public.%I', t);
      execute format('create trigger trg_guard_rights before insert or update or delete on public.%I
                      for each row execute function public.guard_rights(%s)', t, a);
    end if;
  end loop;
end $$;

-- Projekte: Unteraufgabe anlegen, Papierkorb, Inhalt ändern
create or replace function public.guard_rights_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then return new; end if;
  if tg_op = 'INSERT' then
    if new.parent_id is not null and not public.may_manage(new.parent_id) then
      raise exception 'Unteraufgaben legen nur die Verantwortlichen an';
    end if;
    return new;
  end if;
  if new.member_rights is distinct from old.member_rights then new.member_rights := old.member_rights; end if;
  if new.deleted_at is distinct from old.deleted_at and not public.may_manage(old.id) then
    raise exception 'Löschen dürfen hier nur die Verantwortlichen';
  end if;
  foreach c in array array['title','description','start_date','due_date','due_offset','start_time','end_time','notes','modules','wish','parent_id','feedback_questions'] loop
    if (to_jsonb(new) -> c) is distinct from (to_jsonb(old) -> c) then
      if not public.may_manage(old.id) then raise exception 'Ändern dürfen hier nur die Verantwortlichen'; end if;
      exit;
    end if;
  end loop;
  return new;
end $$;

-- guard_project (52): Umbenennen und Papierkorb nach derselben Regel
create or replace function public.guard_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare lead boolean;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then return new; end if;
  if (select r.archived_at from public.projects r where r.id = old.root_id) is not null
     and new.archived_at is not distinct from old.archived_at
     and new.deleted_at is not distinct from old.deleted_at then
    raise exception 'Archivierte Projekte sind nur lesbar';
  end if;
  lead := public.is_leitung(old.root_id);
  if new.title is distinct from old.title and not public.may_manage(old.id) then
    raise exception 'Umbenennen dürfen nur die Verantwortlichen';
  end if;
  if old.parent_id is null then
    if (new.visibility is distinct from old.visibility or new.archived_at is distinct from old.archived_at)
       and not lead then
      raise exception 'Sichtbarkeit und Archiv ändert nur die Leitung';
    end if;
  else
    if new.visibility is distinct from old.visibility then new.visibility := old.visibility; end if;
    if new.archived_at is distinct from old.archived_at then new.archived_at := old.archived_at; end if;
  end if;
  if new.deleted_at is distinct from old.deleted_at and not public.may_manage(old.id) then
    raise exception 'Löschen und Wiederherstellen dürfen nur die Verantwortlichen';
  end if;
  return new;
end $$;

-- Endgültig löschen
drop policy if exists projects_delete on public.projects;
create policy projects_delete on public.projects for delete to authenticated
  using (public.can_view(id) and public.may_manage(id));

-- Eigene Checklistenpunkte löschen (RLS; Trigger prüft den Rest)
drop policy if exists checks_delete on public.checklist_items;
create policy checks_delete on public.checklist_items for delete to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.may_manage(project_id)));

-- Verschieben: auf Quelle und Ziel verwalten dürfen
create or replace function public.move_project(p_id uuid, p_parent uuid) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); x public.projects; t public.projects; r public.projects;
        t_depth int; h int; sib int;
begin
  select * into x from public.projects where id = p_id and deleted_at is null;
  select * into t from public.projects where id = p_parent and deleted_at is null;
  if x.id is null or t.id is null then raise exception 'Eintrag nicht gefunden'; end if;
  if x.parent_id is null then raise exception 'Eine Veranstaltung lässt sich nicht verschieben'; end if;
  if x.root_id is distinct from t.root_id then raise exception 'Verschieben geht nur innerhalb derselben Veranstaltung'; end if;
  select * into r from public.projects where id = x.root_id;
  if r.archived_at is not null then raise exception 'Die Veranstaltung ist archiviert'; end if;
  if not (public.may_manage(x.id) and public.may_manage(t.id)) then
    raise exception 'Verschieben dürfen nur die Verantwortlichen';
  end if;
  if x.parent_id = t.id then return 'schon dort'; end if;
  if exists (with recursive d as (select id from public.projects where id = x.id union all
                                 select c.id from public.projects c join d on c.parent_id = d.id)
             select 1 from d where id = t.id) then
    raise exception 'Ein Eintrag lässt sich nicht in sich selbst verschieben';
  end if;
  with recursive up as (select id, parent_id, 0 as lvl from public.projects where id = t.id
                        union all select p.id, p.parent_id, up.lvl + 1 from public.projects p join up on p.id = up.parent_id)
  select max(lvl) into t_depth from up;
  with recursive d as (select id, 0 as lvl from public.projects where id = x.id and deleted_at is null
                       union all select c.id, d.lvl + 1 from public.projects c join d on c.parent_id = d.id where c.deleted_at is null)
  select max(lvl) into h from d;
  if t_depth + 1 + h > 2 then raise exception 'Zu tief: Es sind höchstens drei Ebenen erlaubt'; end if;
  select coalesce(max(sort), 0) + 10 into sib from public.projects where parent_id = t.id;
  perform set_config('kt.move', '1', true);
  update public.projects set parent_id = t.id, sort = sib where id = x.id;
  return 'ok';
end $$;
revoke all on function public.move_project(uuid, uuid) from public, anon;
grant execute on function public.move_project(uuid, uuid) to authenticated;

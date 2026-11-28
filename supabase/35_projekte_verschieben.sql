-- Version 2.41.0: Projekte per Zahnrad im Baum verschieben (ganzer Zweig, nur innerhalb derselben Veranstaltung).
-- Erlaubt: Admin, Vorstand und Projektleitung der Veranstaltung. Maximal drei Ebenen (Veranstaltung, Aufgabe, Mikroaufgabe).
create or replace function public.set_root_id() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.parent_id is distinct from old.parent_id
     and coalesce(current_setting('kt.move', true), '') <> '1' then
    raise exception 'Projekte können nicht verschoben werden';
  end if;
  if new.parent_id is null then new.root_id := new.id;
  else select root_id into new.root_id from public.projects where id = new.parent_id; end if;
  return new;
end $$;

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
  if not (public.my_role() in ('admin','vorstand')
          or exists (select 1 from public.project_members where project_id = r.id and user_id = me and role = 'leitung')
          or r.created_by = me) then
    raise exception 'Nur Admin, Vorstand und Projektleitung dürfen verschieben';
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

-- 44 (M111): Mitgliederrechte je Projekt. Idempotent.
-- projects.member_rights = {"add":bool,"del":bool,"edit":bool}; fehlender Schlüssel = wie darüber, ganz oben = erlaubt.
-- Immer erlaubt: Admin, Vorstand, Leitung der Veranstaltung, Ersteller dieses Eintrags oder eines Eintrags darüber.
-- Einstellen: oben Leitung/Vorstand/Admin, bei Unteraufgaben nur deren Ersteller (und Admin).

alter table public.projects add column if not exists member_rights jsonb;

create or replace function public.right_priv(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is null
    or public.my_role() in ('admin','vorstand')
    or public.is_leitung((select root_id from public.projects where id = pid))
    or exists (
      with recursive up as (
        select id, parent_id, created_by from public.projects where id = pid
        union all
        select p.id, p.parent_id, p.created_by from public.projects p join up on p.id = up.parent_id)
      select 1 from up where created_by = auth.uid())
$$;

create or replace function public.right_ok(pid uuid, k text) returns boolean
language sql stable security definer set search_path = public as $$
  select pid is null or public.right_priv(pid) or coalesce((
      with recursive up as (
        select id, parent_id, member_rights, 0 as lvl from public.projects where id = pid
        union all
        select p.id, p.parent_id, p.member_rights, up.lvl + 1 from public.projects p join up on p.id = up.parent_id)
      select (member_rights ->> k)::boolean from up
      where member_rights ? k order by lvl limit 1), true)
$$;

-- Inhalte: Dienste, Abfragen, Checklisten, Punkte, Umfragen, Notizen
-- TG_ARGV = Spalten, deren Änderung als Mitmachen zählt (z. B. Haken setzen) und nicht als „Ändern“.
create or replace function public.guard_rights() returns trigger
language plpgsql security definer set search_path = public as $$
declare ign text[] := coalesce(tg_argv::text[], '{}');
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then
    return coalesce(new, old);
  end if;
  if tg_op = 'INSERT' then
    if not public.right_ok(new.project_id, 'add') then raise exception 'Hinzufügen ist hier nicht freigegeben'; end if;
    return new;
  elsif tg_op = 'DELETE' then
    if not public.right_ok(old.project_id, 'del') then raise exception 'Löschen ist hier nicht freigegeben'; end if;
    return old;
  else
    if (to_jsonb(new) - ign) is distinct from (to_jsonb(old) - ign)
       and not public.right_ok(new.project_id, 'edit') then
      raise exception 'Ändern ist hier nicht freigegeben';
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

-- Projekte selbst: Unteraufgabe anlegen, löschen (Papierkorb), Inhalt ändern, Rechte einstellen
create or replace function public.guard_rights_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then return new; end if;
  if tg_op = 'INSERT' then
    if new.parent_id is not null and not public.right_ok(new.parent_id, 'add') then
      raise exception 'Hinzufügen ist hier nicht freigegeben';
    end if;
    return new;
  end if;
  if new.member_rights is distinct from old.member_rights and not (
       public.my_role() = 'admin'
       or (old.parent_id is null and (public.my_role() = 'vorstand' or public.is_leitung(old.id)))
       or (old.parent_id is not null and old.created_by = auth.uid())) then
    raise exception 'Die Rechte stellt nur der Ersteller ein';
  end if;
  if new.deleted_at is distinct from old.deleted_at and not public.right_ok(old.id, 'del') then
    raise exception 'Löschen ist hier nicht freigegeben';
  end if;
  foreach c in array array['title','description','start_date','due_date','due_offset','start_time','end_time','notes','modules','wish','parent_id','feedback_questions'] loop
    if (to_jsonb(new) -> c) is distinct from (to_jsonb(old) -> c) then
      if not public.right_ok(old.id, 'edit') then raise exception 'Ändern ist hier nicht freigegeben'; end if;
      exit;
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists trg_guard_rights_project on public.projects;
create trigger trg_guard_rights_project before insert or update on public.projects
  for each row execute function public.guard_rights_project();

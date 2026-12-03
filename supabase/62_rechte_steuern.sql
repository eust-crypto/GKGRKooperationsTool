-- 62_rechte_steuern.sql  (M170 Rechte per Matrix steuern, idempotent, setzt 60 und 61 voraus)
-- Tabelle public.rechte: je Aktion und Rolle (pl = Projektleiter, ver = verantwortliches Mitglied, mit = Mitglied)
-- eine Stufe: y = darf, w = nur wo verantwortlich, e = nur Eigenes, n = darf nicht.
-- Admin darf immer alles, der Ersteller eines Eintrags darüber verwaltet immer alles darunter (fest).
-- Alle Prüfungen lesen über public.recht(aktion, projekt, eigentümer) aus dieser Tabelle.
-- Ändern darf nur der Admin; jede Änderung steht im Verlauf (audit_log, entity 'rechte').

create table if not exists public.rechte (
  aktion text not null,
  rolle text not null check (rolle in ('pl','ver','mit')),
  stufe text not null check (stufe in ('y','w','e','n')),
  primary key (aktion, rolle));
alter table public.rechte enable row level security;
drop policy if exists rechte_select on public.rechte;
create policy rechte_select on public.rechte for select using (public.is_active());
drop policy if exists rechte_write on public.rechte;
create policy rechte_write on public.rechte for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.rechte to authenticated;

-- Standard = Stand nach M168
insert into public.rechte (aktion, rolle, stufe) values
 ('ver_neu','pl','y'),('ver_neu','mit','n'),
 ('ver_aendern','pl','w'),('ver_aendern','ver','n'),('ver_aendern','mit','n'),
 ('ver_loeschen','pl','w'),('ver_loeschen','ver','n'),('ver_loeschen','mit','n'),
 ('auf_neu','pl','w'),('auf_neu','ver','n'),('auf_neu','mit','n'),
 ('auf_aendern','pl','w'),('auf_aendern','ver','n'),('auf_aendern','mit','n'),
 ('pers_eintragen','pl','w'),('pers_eintragen','ver','n'),('pers_eintragen','mit','n'),
 ('ta_verwalten','pl','w'),('ta_verwalten','ver','n'),('ta_verwalten','mit','n'),
 ('ta_haken','pl','w'),('ta_haken','ver','w'),('ta_haken','mit','n'),
 ('ck_anlegen','pl','y'),('ck_anlegen','ver','w'),('ck_anlegen','mit','y'),
 ('ck_haken','pl','y'),('ck_haken','ver','w'),('ck_haken','mit','y'),
 ('ck_haken_fremd','pl','w'),('ck_haken_fremd','ver','n'),('ck_haken_fremd','mit','n'),
 ('ck_aendern','pl','w'),('ck_aendern','ver','e'),('ck_aendern','mit','e'),
 ('notiz_anlegen','pl','y'),('notiz_anlegen','ver','w'),('notiz_anlegen','mit','y'),
 ('notiz_fremd','pl','w'),('notiz_fremd','ver','n'),('notiz_fremd','mit','n'),
 ('inhalt','pl','w'),('inhalt','ver','n'),('inhalt','mit','n'),
 ('mitmachen','pl','y'),('mitmachen','ver','w'),('mitmachen','mit','y'),
 ('dienst_austragen','pl','w'),('dienst_austragen','ver','n'),('dienst_austragen','mit','n'),
 ('chat','pl','y'),('chat','ver','w'),('chat','mit','y'),
 ('chat_fremd','pl','w'),('chat_fremd','ver','n'),('chat_fremd','mit','n'),
 ('termin_neu','pl','y'),('termin_neu','mit','n'),
 ('termin_aendern','pl','e'),('termin_aendern','mit','n'),
 ('gruppen','pl','e'),('gruppen','mit','n')
on conflict (aktion, rolle) do nothing;

-- Verlauf
create or replace function public.rechte_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (user_id, action, entity, summary, old, new)
  values (auth.uid(), tg_op, 'rechte',
          'Recht „' || coalesce(new.aktion, old.aktion) || '“ für ' ||
          case coalesce(new.rolle, old.rolle) when 'pl' then 'Projektleiter' when 'ver' then 'Verantwortliche' else 'Mitglieder' end ||
          ': ' || coalesce(old.stufe, '–') || ' → ' || coalesce(new.stufe, '–'),
          case when tg_op <> 'INSERT' then to_jsonb(old) end, case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
drop trigger if exists rechte_log on public.rechte;
create trigger rechte_log after insert or update or delete on public.rechte
  for each row execute function public.rechte_log();

-- Kernprüfung
create or replace function public.recht(k text, pid uuid default null, owner uuid default null) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); r text := public.my_role(); col text; lv text; lvv text; resp boolean := false;
begin
  if me is null then return true; end if;              -- Datenbank-Jobs
  if r is null then return false; end if;
  if r = 'admin' then return true; end if;
  if r = 'gast' then
    if k not in ('mitmachen','chat') then return false; end if;
    select stufe into lv from public.rechte where aktion = k and rolle = 'mit';
    return coalesce(lv, 'n') <> 'n';
  end if;
  if pid is not null and exists (select 1 from public.project_chain(pid) c join public.projects p on p.id = c.id
                                 where p.created_by = me) then return true; end if;
  col := case when r in ('projektleiter','vorstand') then 'pl' else 'mit' end;
  if pid is not null then
    resp := exists (select 1 from public.project_chain(pid) c join public.project_members m on m.project_id = c.id
                    where m.user_id = me and m.role in ('leitung','verantwortlich'));
  end if;
  select stufe into lv from public.rechte where aktion = k and rolle = col;
  if lv = 'y' or (lv = 'w' and resp) or (lv = 'e' and owner = me) then return true; end if;
  if col = 'mit' and resp then
    select stufe into lvv from public.rechte where aktion = k and rolle = 'ver';
    if lvv in ('y','w') or (lvv = 'e' and owner = me) then return true; end if;
  end if;
  return false;
end $$;
create or replace function public.recht_mng(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.recht(case when (select parent_id from public.projects where id = pid) is null then 'ver_aendern' else 'auf_aendern' end, pid)
$$;
create or replace function public.recht_del(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.recht(case when (select parent_id from public.projects where id = pid) is null then 'ver_loeschen' else 'auf_aendern' end, pid)
$$;

-- Veranstaltungen und Aufgaben
drop policy if exists projects_insert on public.projects;
create policy projects_insert on public.projects for insert
  with check (created_by = auth.uid() and (
    (parent_id is null and public.recht('ver_neu')) or (parent_id is not null and public.can_edit(parent_id))));
drop policy if exists projects_delete on public.projects;
create policy projects_delete on public.projects for delete using (public.can_view(id) and public.recht_del(id));
CREATE OR REPLACE FUNCTION public.guard_rights_project()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c text;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then return new; end if;
  if tg_op = 'INSERT' then
    if new.parent_id is not null and not public.recht('auf_neu', new.parent_id) then
      raise exception 'Unteraufgaben legen nur die Verantwortlichen an';
    end if;
    return new;
  end if;
  if new.member_rights is distinct from old.member_rights then new.member_rights := old.member_rights; end if;
  if new.deleted_at is distinct from old.deleted_at and not public.recht_del(old.id) then
    raise exception 'Löschen dürfen hier nur die Verantwortlichen';
  end if;
  foreach c in array array['title','description','start_date','due_date','due_offset','start_time','end_time','notes','modules','wish','parent_id','feedback_questions'] loop
    if (to_jsonb(new) -> c) is distinct from (to_jsonb(old) -> c) then
      if not public.recht_mng(old.id) then raise exception 'Ändern dürfen hier nur die Verantwortlichen'; end if;
      exit;
    end if;
  end loop;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.guard_project()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare lead boolean;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then return new; end if;
  if (select r.archived_at from public.projects r where r.id = old.root_id) is not null
     and new.archived_at is not distinct from old.archived_at
     and new.deleted_at is not distinct from old.deleted_at then
    raise exception 'Archivierte Projekte sind nur lesbar';
  end if;
  lead := public.is_leitung(old.root_id);
  if new.title is distinct from old.title and not public.recht_mng(old.id) then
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
  if new.deleted_at is distinct from old.deleted_at and not public.recht_del(old.id) then
    raise exception 'Löschen und Wiederherstellen dürfen nur die Verantwortlichen';
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.move_project(p_id uuid, p_parent uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  if not (public.recht('auf_aendern', x.id) and public.recht_mng(t.id)) then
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
end $function$;

-- Personen eintragen (sich selbst darf jeder)
create or replace function public.member_ok(pid uuid, r text, target uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_edit(pid) and (
    public.is_leitung((select root_id from public.projects where id = pid))
    or (r <> 'leitung' and (public.recht('pers_eintragen', pid) or target = auth.uid())))
$$;

-- Aufgaben mit Termin
create or replace function public.ta_mgr(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_edit(pid) and public.recht('ta_verwalten', pid)
$$;
drop policy if exists ta_update on public.termin_aufgaben;
create policy ta_update on public.termin_aufgaben for update
  using (public.ta_mgr(project_id) or (public.can_interact(project_id) and public.recht('ta_haken', project_id)))
  with check (public.ta_mgr(project_id) or (public.can_interact(project_id) and public.recht('ta_haken', project_id)));

-- Checklisten, Notizen, Umfragen, Abfragen, Dienste (Trigger guard_rights)
create or replace function public.guard_rights() returns trigger
language plpgsql security definer set search_path = public as $$
declare ign text[] := coalesce(tg_argv::text[], '{}'); r jsonb; owner uuid; pid uuid; k_add text; k_mod text; ok boolean;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then
    return coalesce(new, old);
  end if;
  r := to_jsonb(coalesce(new, old));
  pid := (r ->> 'project_id')::uuid;
  owner := coalesce(r ->> 'created_by', r ->> 'user_id')::uuid;
  k_add := case when tg_table_name in ('checklists','checklist_items') then 'ck_anlegen'
                when tg_table_name = 'project_notes' then 'notiz_anlegen' else 'inhalt' end;
  k_mod := case when tg_table_name in ('checklists','checklist_items') then 'ck_aendern'
                when tg_table_name = 'project_notes' then 'notiz_fremd' else 'inhalt' end;
  if tg_op = 'INSERT' then
    if not public.recht(k_add, pid, auth.uid()) then
      raise exception 'Anlegen ist für dich hier nicht freigegeben';
    end if;
    return new;
  end if;
  ok := (tg_table_name = 'project_notes' and owner = auth.uid()) or public.recht(k_mod, pid, owner);
  if tg_op = 'DELETE' then
    if not ok then raise exception 'Löschen ist für dich hier nicht freigegeben'; end if;
    return old;
  end if;
  if (to_jsonb(new) - ign) is distinct from (to_jsonb(old) - ign) and not ok then
    raise exception 'Ändern ist für dich hier nicht freigegeben';
  end if;
  return new;
end $$;

drop policy if exists checks_update on public.checklist_items;
create policy checks_update on public.checklist_items for update
  using (public.can_interact(project_id) and public.recht('ck_haken', project_id))
  with check (public.can_interact(project_id) and public.recht('ck_haken', project_id));
create or replace function public.checklist_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.list_id is not null then new.list_id := old.list_id; end if;
  new.project_id := old.project_id;
  if new.done and not old.done then
    new.done_by := auth.uid(); new.done_at := now();
  elsif old.done and not new.done then
    if old.done_by is distinct from auth.uid() and not public.recht('ck_haken_fremd', old.project_id) then
      raise exception 'Den Haken darf nur entfernen, wer ihn gesetzt hat.';
    end if;
    new.done_by := null; new.done_at := null;
  elsif new.done and old.done then
    new.done_by := old.done_by; new.done_at := old.done_at;
  end if;
  return new;
end $$;

drop policy if exists pnotes_update on public.project_notes;
create policy pnotes_update on public.project_notes for update
  using (public.can_interact(project_id) and (user_id = auth.uid() or public.recht('notiz_fremd', project_id)))
  with check (public.can_interact(project_id) and (user_id = auth.uid() or public.recht('notiz_fremd', project_id)));
drop policy if exists pnotes_delete on public.project_notes;
create policy pnotes_delete on public.project_notes for delete
  using (public.can_view(project_id) and (user_id = auth.uid() or public.recht('notiz_fremd', project_id)));

drop policy if exists popt_insert on public.poll_options;
create policy popt_insert on public.poll_options for insert
  with check (exists (select 1 from public.polls p where p.id = poll_options.poll_id
              and public.can_edit(p.project_id) and public.recht('inhalt', p.project_id, p.created_by)));

-- Mitmachen
drop policy if exists rsvps_write on public.rsvps;
create policy rsvps_write on public.rsvps for all
  using (user_id = auth.uid() and public.can_interact(project_id) and public.recht('mitmachen', project_id)
         and exists (select 1 from public.rsvp_queries q where q.id = rsvps.query_id and not q.closed))
  with check (user_id = auth.uid() and public.can_interact(project_id) and public.recht('mitmachen', project_id)
         and exists (select 1 from public.rsvp_queries q where q.id = rsvps.query_id and q.project_id = rsvps.project_id and not q.closed));
drop policy if exists pvote_insert on public.poll_votes;
create policy pvote_insert on public.poll_votes for insert
  with check (user_id = auth.uid() and exists (select 1 from public.polls p
              where p.id = poll_votes.poll_id and public.can_interact(p.project_id) and public.recht('mitmachen', p.project_id)));
drop policy if exists signups_insert on public.shift_signups;
create policy signups_insert on public.shift_signups for insert
  with check (user_id = auth.uid() and exists (select 1 from public.shifts s
              where s.id = shift_signups.shift_id and public.can_interact(s.project_id) and public.recht('mitmachen', s.project_id)));
drop policy if exists nos_insert on public.shift_nos;
create policy nos_insert on public.shift_nos for insert
  with check (user_id = auth.uid() and exists (select 1 from public.shifts s
              where s.id = shift_nos.shift_id and public.can_interact(s.project_id) and public.recht('mitmachen', s.project_id)));
drop policy if exists signups_delete on public.shift_signups;
create policy signups_delete on public.shift_signups for delete
  using (user_id = auth.uid() or exists (select 1 from public.shifts s
         where s.id = shift_signups.shift_id and public.can_edit(s.project_id) and public.recht('dienst_austragen', s.project_id)));

-- Chat
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert
  with check (user_id = auth.uid() and public.can_interact(project_id) and public.recht('chat', project_id));
drop policy if exists messages_delete on public.messages;
create policy messages_delete on public.messages for delete
  using (user_id = auth.uid() or (public.can_view(project_id) and public.recht('chat_fremd', project_id)));

-- Vereinstermine
drop policy if exists termine_insert on public.termine;
create policy termine_insert on public.termine for insert
  with check (created_by = auth.uid() and public.recht('termin_neu'));
create or replace function public.termin_edit(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.recht('termin_aendern', null, (select x.created_by from public.termine x where x.id = t))
$$;

-- Gruppen
drop policy if exists groups_insert on public.groups;
create policy groups_insert on public.groups for insert
  with check (created_by = auth.uid() and public.recht('gruppen', null, auth.uid()));
drop policy if exists groups_update on public.groups;
create policy groups_update on public.groups for update
  using (public.recht('gruppen', null, created_by)) with check (public.recht('gruppen', null, created_by));
drop policy if exists groups_delete on public.groups;
create policy groups_delete on public.groups for delete using (public.recht('gruppen', null, created_by));
drop policy if exists gmembers_write on public.group_members;
create policy gmembers_write on public.group_members for all
  using (public.recht('gruppen', null, (select g.created_by from public.groups g where g.id = group_members.group_id)))
  with check (public.recht('gruppen', null, (select g.created_by from public.groups g where g.id = group_members.group_id)));

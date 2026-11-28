-- Version 2.6.0: Mehrere Checklisten je Eintrag, jede mit Bezeichnung (wie Umfragen)
create table if not exists public.checklists (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title      text not null check (length(trim(title)) > 0 and length(title) <= 120),
  sort       int not null default 0,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists checklists_project on public.checklists (project_id, sort);
alter table public.checklists enable row level security;

alter table public.checklist_items add column if not exists list_id uuid references public.checklists(id) on delete cascade;

-- Bisherige Punkte: eine Liste „Checkliste“ je Eintrag
insert into public.checklists (project_id, title, created_by)
select distinct project_id, 'Checkliste', null::uuid from public.checklist_items i
where list_id is null
  and not exists (select 1 from public.checklists c where c.project_id = i.project_id);
update public.checklist_items i set list_id = (select c.id from public.checklists c where c.project_id = i.project_id order by c.created_at limit 1)
where list_id is null;
alter table public.checklist_items alter column list_id set not null;
create index if not exists checklist_items_list on public.checklist_items (list_id, sort);

drop policy if exists cl_select on public.checklists;
drop policy if exists cl_insert on public.checklists;
drop policy if exists cl_update on public.checklists;
drop policy if exists cl_delete on public.checklists;
create policy cl_select on public.checklists for select to authenticated using (public.can_view(project_id));
create policy cl_insert on public.checklists for insert to authenticated
  with check (created_by = auth.uid() and public.can_edit(project_id));
create policy cl_update on public.checklists for update to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'))
  with check (public.can_edit(project_id));
create policy cl_delete on public.checklists for delete to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'));

-- Punkte: Liste muss zum selben Eintrag gehören
drop policy if exists checks_insert on public.checklist_items;
create policy checks_insert on public.checklist_items for insert to authenticated
  with check (public.can_edit(project_id)
              and exists (select 1 from public.checklists c where c.id = list_id and c.project_id = checklist_items.project_id));

-- Projekt und Liste eines Punkts bleiben unveränderlich
create or replace function public.checklist_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare lt text;
begin
  new.project_id := old.project_id;
  if old.list_id is not null then new.list_id := old.list_id; end if;
  if new.done and not old.done then
    new.done_by := auth.uid();
    new.done_at := now();
    if exists (select 1 from public.projects p where p.id = new.project_id and 'chat' = any(p.modules)) then
      select title into lt from public.checklists where id = new.list_id;
      insert into public.messages (project_id, user_id, body)
      values (new.project_id, auth.uid(), 'hat in der Checkliste „' || coalesce(lt,'Checkliste') || '“ den Punkt „' || new.text || '“ abgehakt.');
    end if;
  elsif old.done and not new.done then
    if old.done_by is distinct from auth.uid() then
      raise exception 'Den Haken darf nur entfernen, wer ihn gesetzt hat.';
    end if;
    new.done_by := null;
    new.done_at := null;
  elsif new.done and old.done then
    new.done_by := old.done_by;
    new.done_at := old.done_at;
  end if;
  return new;
end $$;

-- Modul „Checkliste“ lässt sich nicht abschalten, solange eine Liste existiert
create or replace function public.guard_modules() returns trigger
language plpgsql security definer set search_path = public as $$
declare m text; filled boolean;
begin
  foreach m in array old.modules loop
    if not (m = any(new.modules)) then
      filled := case m
        when 'rsvp'   then exists (select 1 from public.rsvps where project_id = old.id)
        when 'shifts' then exists (select 1 from public.shifts where project_id = old.id)
        when 'checks' then exists (select 1 from public.checklists where project_id = old.id)
        when 'polls'  then exists (select 1 from public.polls where project_id = old.id)
        when 'chat'   then exists (select 1 from public.messages where project_id = old.id)
        else false end;
      if filled then
        raise exception 'Das Modul „%“ enthält schon Einträge und kann nicht abgeschaltet werden.', m;
      end if;
    end if;
  end loop;
  return new;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.checklists;
exception when duplicate_object then null; end $$;

-- Komplett-Backup: neue Tabellen aufnehmen
create or replace function public.backup_all() returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb := '{}'::jsonb; t text; j jsonb;
begin
  foreach t in array array['profiles','profile_emails','projects','project_members','messages','notifications',
      'rsvps','shifts','shift_signups','checklists','checklist_items','polls','poll_options','poll_votes','project_notes',
      'groups','group_members','project_groups','join_requests','audit_log','app_meta']
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    res := res || jsonb_build_object(t, j);
  end loop;
  return jsonb_build_object('version', '2.6.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.6.0' where key = 'schema_version';

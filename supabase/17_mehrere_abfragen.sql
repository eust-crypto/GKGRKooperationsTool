-- Version 2.7.0: Mehrere Zu-/Absage-Abfragen je Eintrag, jede mit Überschrift
create table if not exists public.rsvp_queries (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title      text not null check (length(trim(title)) > 0 and length(title) <= 120),
  sort       int not null default 0,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists rsvp_queries_project on public.rsvp_queries (project_id, sort);
alter table public.rsvp_queries enable row level security;

alter table public.rsvps add column if not exists query_id uuid references public.rsvp_queries(id) on delete cascade;

-- Bisherige Antworten (und Einträge mit eingeschaltetem Modul): eine Abfrage „Zu- und Absagen“ je Eintrag
insert into public.rsvp_queries (project_id, title, created_by)
select p.id, 'Zu- und Absagen', null::uuid from public.projects p
where ('rsvp' = any (p.modules) or exists (select 1 from public.rsvps r where r.project_id = p.id))
  and not exists (select 1 from public.rsvp_queries q where q.project_id = p.id);
update public.rsvps r set query_id = (select q.id from public.rsvp_queries q where q.project_id = r.project_id order by q.created_at limit 1)
where query_id is null;
alter table public.rsvps alter column query_id set not null;
alter table public.rsvps drop constraint if exists rsvps_pkey;
alter table public.rsvps add primary key (query_id, user_id);
create index if not exists rsvps_project on public.rsvps (project_id);

drop policy if exists rq_select on public.rsvp_queries;
drop policy if exists rq_insert on public.rsvp_queries;
drop policy if exists rq_update on public.rsvp_queries;
drop policy if exists rq_delete on public.rsvp_queries;
create policy rq_select on public.rsvp_queries for select to authenticated using (public.can_view(project_id));
create policy rq_insert on public.rsvp_queries for insert to authenticated
  with check (created_by = auth.uid() and public.can_edit(project_id));
create policy rq_update on public.rsvp_queries for update to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'))
  with check (public.can_edit(project_id));
create policy rq_delete on public.rsvp_queries for delete to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'));

-- Antworten: nur die eigenen, und die Abfrage muss zum selben Eintrag gehören
drop policy if exists rsvps_write on public.rsvps;
create policy rsvps_write on public.rsvps for all to authenticated
  using (user_id = auth.uid() and public.can_interact(project_id))
  with check (user_id = auth.uid() and public.can_interact(project_id)
              and exists (select 1 from public.rsvp_queries q where q.id = query_id and q.project_id = rsvps.project_id));

-- Modul „Zu- und Absagen“ lässt sich nicht abschalten, solange eine Abfrage existiert
create or replace function public.guard_modules() returns trigger
language plpgsql security definer set search_path = public as $$
declare m text; filled boolean;
begin
  foreach m in array old.modules loop
    if not (m = any(new.modules)) then
      filled := case m
        when 'rsvp'   then exists (select 1 from public.rsvp_queries where project_id = old.id)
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
  alter publication supabase_realtime add table public.rsvp_queries;
exception when duplicate_object then null; end $$;

create or replace function public.backup_all() returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb := '{}'::jsonb; t text; j jsonb;
begin
  foreach t in array array['profiles','profile_emails','projects','project_members','messages','notifications',
      'rsvp_queries','rsvps','shifts','shift_signups','checklists','checklist_items','polls','poll_options','poll_votes','project_notes',
      'groups','group_members','project_groups','join_requests','audit_log','app_meta']
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    res := res || jsonb_build_object(t, j);
  end loop;
  return jsonb_build_object('version', '2.7.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.7.0' where key = 'schema_version';

-- Version 2.8.0: Bei Schichtdiensten zusätzlich „Nein“ (kann nicht)
create table if not exists public.shift_nos (
  shift_id   uuid not null references public.shifts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (shift_id, user_id)
);
alter table public.shift_nos enable row level security;
drop policy if exists nos_select on public.shift_nos;
drop policy if exists nos_insert on public.shift_nos;
drop policy if exists nos_delete on public.shift_nos;
create policy nos_select on public.shift_nos for select to authenticated
  using (exists (select 1 from public.shifts s where s.id = shift_id and public.can_view(s.project_id)));
create policy nos_insert on public.shift_nos for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.shifts s where s.id = shift_id and public.can_interact(s.project_id)));
create policy nos_delete on public.shift_nos for delete to authenticated
  using (user_id = auth.uid());

-- Eintragen und „Nein“ schließen sich aus
create or replace function public.shift_no_exclusive() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'shift_signups' then
    delete from public.shift_nos where shift_id = new.shift_id and user_id = new.user_id;
  else
    delete from public.shift_signups where shift_id = new.shift_id and user_id = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists shift_no_excl on public.shift_signups;
create trigger shift_no_excl after insert on public.shift_signups
  for each row execute function public.shift_no_exclusive();
drop trigger if exists shift_no_excl on public.shift_nos;
create trigger shift_no_excl after insert on public.shift_nos
  for each row execute function public.shift_no_exclusive();

do $$ begin
  alter publication supabase_realtime add table public.shift_nos;
exception when duplicate_object then null; end $$;

create or replace function public.backup_all() returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb := '{}'::jsonb; t text; j jsonb;
begin
  foreach t in array array['profiles','profile_emails','projects','project_members','messages','notifications',
      'rsvp_queries','rsvps','shifts','shift_signups','shift_nos','checklists','checklist_items','polls','poll_options','poll_votes','project_notes',
      'groups','group_members','project_groups','join_requests','audit_log','app_meta']
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    res := res || jsonb_build_object(t, j);
  end loop;
  return jsonb_build_object('version', '2.8.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.8.0' where key = 'schema_version';

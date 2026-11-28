-- Version 2.16.0: „Nichts für mich“ – frei gebliebene Einträge für sich ausblenden (geräteübergreifend)
create table if not exists public.free_hidden (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
alter table public.free_hidden enable row level security;
drop policy if exists fh_select on public.free_hidden;
drop policy if exists fh_insert on public.free_hidden;
drop policy if exists fh_delete on public.free_hidden;
create policy fh_select on public.free_hidden for select to authenticated using (user_id = auth.uid());
create policy fh_insert on public.free_hidden for insert to authenticated
  with check (user_id = auth.uid() and public.can_view(project_id));
create policy fh_delete on public.free_hidden for delete to authenticated using (user_id = auth.uid());

do $$ begin
  alter publication supabase_realtime add table public.free_hidden;
exception when duplicate_object then null; end $$;

create or replace function public.backup_all() returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb := '{}'::jsonb; t text; j jsonb;
begin
  foreach t in array array['profiles','profile_emails','projects','project_members','messages','notifications',
      'rsvp_queries','rsvps','shifts','shift_signups','shift_nos','checklists','checklist_items','polls','poll_options','poll_votes','project_notes',
      'free_hidden','groups','group_members','project_groups','join_requests','audit_log','app_meta']
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    res := res || jsonb_build_object(t, j);
  end loop;
  return jsonb_build_object('version', '2.9.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.9.0' where key = 'schema_version';

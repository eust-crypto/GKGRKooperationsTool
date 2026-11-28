-- Version 2.19.0: Geschlossene und geheime Veranstaltungen ohne Verantwortliche bekommen eine verantwortliche Person.
-- Reihenfolge: Ersteller (falls aktiv), sonst der älteste aktive Admin.
insert into public.project_members (project_id, user_id, role)
select p.id,
       coalesce(
         (select c.id from public.profiles c where c.id = p.created_by and c.status = 'active' and c.role <> 'gast'),
         (select a.id from public.profiles a where a.role = 'admin' and a.status = 'active' order by a.created_at limit 1)),
       'leitung'
from public.projects p
where p.parent_id is null and p.deleted_at is null
  and p.visibility in ('geschlossen','geheim')
  and not exists (select 1 from public.project_members m where m.project_id = p.id and m.role = 'leitung')
  and coalesce(
         (select c.id from public.profiles c where c.id = p.created_by and c.status = 'active' and c.role <> 'gast'),
         (select a.id from public.profiles a where a.role = 'admin' and a.status = 'active' order by a.created_at limit 1)) is not null
on conflict (project_id, user_id) do update set role = 'leitung';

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
  return jsonb_build_object('version', '2.11.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.11.0' where key = 'schema_version';

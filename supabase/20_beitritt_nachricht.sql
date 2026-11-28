-- Version 2.17.0: Die Nachricht einer Beitrittsanfrage kommt in der Mitteilung an die Leitung an.
-- Falls es keine Leitung gibt, werden Admins und Vorstand benachrichtigt.
create or replace function public.join_request_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare pt text; who text; n integer; msg text;
begin
  select title into pt from public.projects where id = new.project_id;
  select name into who from public.profiles where id = new.user_id;
  msg := coalesce(who, 'Jemand') || ' möchte „' || coalesce(pt, '') || '“ beitreten.';
  if length(trim(coalesce(new.note, ''))) > 0 then
    msg := msg || ' Nachricht: „' || trim(new.note) || '“';
  end if;
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct u, new.project_id, 'beitritt', msg
  from (select m.user_id as u from public.project_members m
          where m.project_id = new.project_id and m.role = 'leitung'
        union select p.created_by from public.projects p where p.id = new.project_id and p.created_by is not null) q
  where u <> new.user_id;
  get diagnostics n = row_count;
  if n = 0 then
    insert into public.notifications (user_id, project_id, kind, text)
    select pr.id, new.project_id, 'beitritt', msg
    from public.profiles pr
    where pr.role in ('admin','vorstand') and pr.status = 'active' and pr.id <> new.user_id;
  end if;
  return new;
end $$;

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
  return jsonb_build_object('version', '2.10.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.10.0' where key = 'schema_version';

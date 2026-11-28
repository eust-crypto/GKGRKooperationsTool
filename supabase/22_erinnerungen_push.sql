-- Version 2.21.0: Erinnerungen vor Schichten und Grundlage für Push-Hinweise aufs Handy.

-- Neue Art von Mitteilung
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('nachricht','zuordnung','status','faellig','eskalation','umfrage','beitritt','mitteilung','erinnerung'));

-- Push-Abos der Geräte (jede Person verwaltet nur ihre eigenen)
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists ps_select on public.push_subscriptions;
drop policy if exists ps_insert on public.push_subscriptions;
drop policy if exists ps_update on public.push_subscriptions;
drop policy if exists ps_delete on public.push_subscriptions;
create policy ps_select on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy ps_insert on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
create policy ps_update on public.push_subscriptions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ps_delete on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

-- Merker, damit niemand doppelt erinnert wird
create table if not exists public.shift_reminders (
  shift_id uuid not null references public.shifts(id) on delete cascade,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  day      date not null,
  primary key (shift_id, user_id, day)
);
alter table public.shift_reminders enable row level security;

-- Erinnerung am Vortag an alle, die sich für einen Dienst eingetragen haben.
-- Datum des Dienstes: Beginn (sonst Ende) des Eintrags, sonst der Veranstaltung.
create or replace function public.send_shift_reminders() returns integer
language plpgsql security definer set search_path = public as $$
declare tomorrow date := (now() at time zone 'Europe/Berlin')::date + 1; n integer;
begin
  with due as (
    select s.id as shift_id, s.title as stitle, s.zeit, z.user_id, p.id as pid, r.title as rtitle
    from public.shifts s
    join public.projects p on p.id = s.project_id
    join public.projects r on r.id = p.root_id
    join public.shift_signups z on z.shift_id = s.id
    join public.profiles pr on pr.id = z.user_id and pr.status = 'active'
    where p.deleted_at is null and r.deleted_at is null and r.archived_at is null
      and coalesce(p.start_date, p.due_date, r.start_date, r.due_date) = tomorrow
  ), ins as (
    insert into public.shift_reminders (shift_id, user_id, day)
    select shift_id, user_id, tomorrow from due
    on conflict do nothing
    returning shift_id, user_id
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select d.user_id, d.pid, 'erinnerung',
         'Erinnerung: Morgen bist du eingetragen für „' || d.stitle || '“'
         || case when coalesce(d.zeit, '') <> '' then ' (' || d.zeit || ')' else '' end
         || ' bei „' || d.rtitle || '“.'
  from due d join ins i on i.shift_id = d.shift_id and i.user_id = d.user_id;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.send_shift_reminders() from public, anon, authenticated;

-- Täglich um 15:00 UTC (16 oder 17 Uhr deutscher Zeit). Braucht die Erweiterung pg_cron (bei Supabase vorhanden).
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('schicht-erinnerungen') where exists (select 1 from cron.job where jobname = 'schicht-erinnerungen');
  perform cron.schedule('schicht-erinnerungen', '0 15 * * *', 'select public.send_shift_reminders()');
exception when others then
  raise notice 'pg_cron nicht verfügbar (%): Erinnerungen bitte unter Database, Extensions aktivieren und Skript erneut ausführen.', sqlerrm;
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
  return jsonb_build_object('version', '2.12.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.12.0' where key = 'schema_version';

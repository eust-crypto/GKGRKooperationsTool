-- Version 2.39.0: Erinnerung 1 Tag vor Beginn auch für abgehakte Checklistenpunkte.
-- (Dienste werden schon seit 22_erinnerungen_push.sql erinnert.) Es kommt eine normale Mitteilung (mit Push, sofern
-- nicht in den Push-Einstellungen abgewählt). Pro Person und Eintrag eine Mitteilung pro Tag, auch bei mehreren Punkten.
-- Datum: Beginn (sonst Ende) des Eintrags, sonst der Veranstaltung.
create table if not exists public.checklist_reminders (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  day        date not null,
  primary key (project_id, user_id, day)
);
alter table public.checklist_reminders enable row level security;

create or replace function public.send_checklist_reminders() returns integer
language plpgsql security definer set search_path = public as $$
declare tomorrow date := (now() at time zone 'Europe/Berlin')::date + 1; n integer;
begin
  with due as (
    select c.project_id as pid, c.done_by as user_id, count(*) as cnt, min(r.title) as rtitle, min(p.title) as ptitle
    from public.checklist_items c
    join public.projects p on p.id = c.project_id
    join public.projects r on r.id = p.root_id
    join public.profiles pr on pr.id = c.done_by and pr.status = 'active'
    where c.done and c.done_by is not null
      and p.deleted_at is null and r.deleted_at is null and r.archived_at is null
      and coalesce(p.start_date, p.due_date, r.start_date, r.due_date) = tomorrow
    group by c.project_id, c.done_by
  ), ins as (
    insert into public.checklist_reminders (project_id, user_id, day)
    select pid, user_id, tomorrow from due
    on conflict do nothing
    returning project_id, user_id
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select d.user_id, d.pid, 'erinnerung',
         'Erinnerung: Morgen ist „' || d.ptitle || '“'
         || case when d.rtitle <> d.ptitle then ' (' || d.rtitle || ')' else '' end
         || '. Du hast ' || case when d.cnt = 1 then 'einen Punkt' else d.cnt || ' Punkte' end || ' der Checkliste übernommen.'
  from due d join ins i on i.project_id = d.pid and i.user_id = d.user_id;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.send_checklist_reminders() from public, anon, authenticated;

do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('checklisten-erinnerungen') where exists (select 1 from cron.job where jobname = 'checklisten-erinnerungen');
  perform cron.schedule('checklisten-erinnerungen', '0 15 * * *', 'select public.send_checklist_reminders()');
exception when others then
  raise notice 'pg_cron nicht verfügbar (%): bitte unter Database, Extensions aktivieren und Skript erneut ausführen.', sqlerrm;
end $$;

-- 50_projekt_entwurf.sql  (M146, idempotent)
-- 1) Neue Veranstaltungen sind Entwurf (published_at is null), bis der Ersteller veröffentlicht.
--    Entwurf sehen nur Ersteller, Projektleitung (leitung), Vorstand und Admin.
--    Aus Entwürfen entstehen keine Mitteilungen.
-- 2) publish_project(p_id): veröffentlicht, schickt „Neues Projekt“ an alle, die es sehen dürfen,
--    und die Zuweisungen an die Verantwortlichen.
-- 3) Push-Nachtruhe 21–8 Uhr (Europe/Berlin) für alle Pushs: send-push legt nachts in push_queue ab,
--    push_flush() schickt um 8 Uhr nach (pg_cron, stündlich geprüft). Braucht neue send-push-Version.

-- ---------- 1) Spalte ----------
alter table public.projects add column if not exists published_at timestamptz;
-- Bestehende Projekte gelten als veröffentlicht (nur beim ersten Lauf, solange noch kein Default gesetzt ist).
do $$ begin
  if not exists (select 1 from information_schema.columns
                 where table_schema='public' and table_name='projects' and column_name='published_at'
                   and column_default is not null) then
    update public.projects set published_at = coalesce(created_at, now()) where published_at is null;
    -- Unteraufgaben sind immer „veröffentlicht“; maßgeblich ist die Veranstaltung (root).
    alter table public.projects alter column published_at set default now();
  end if;
end $$;

-- Neue Veranstaltung (oberste Ebene) startet als Entwurf; Unteraufgaben behalten den Default.
create or replace function public.projects_draft_default() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.parent_id is null then new.published_at := null; end if;
  return new;
end $$;
drop trigger if exists projects_draft_default on public.projects;
create trigger projects_draft_default before insert on public.projects
  for each row execute function public.projects_draft_default();

-- Veröffentlichen nur über publish_project (nicht per Update vom Client), und nie zurück auf Entwurf.
create or replace function public.guard_published() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.published_at is distinct from old.published_at
     and coalesce(current_setting('kt.publish', true), '') <> '1' then
    new.published_at := old.published_at;
  end if;
  return new;
end $$;
drop trigger if exists guard_published on public.projects;
create trigger guard_published before update on public.projects
  for each row execute function public.guard_published();

create or replace function public.is_draft(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects p join public.projects r on r.id = p.root_id
                 where p.id = pid and r.published_at is null)
$$;

-- ---------- Sichtbarkeit (can_view_u aus 09 + Entwurf-Regel) ----------
create or replace function public.can_view_u(uid uuid, pid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare pr record; r uuid; rp record;
begin
  select p.role, p.status, p.gast_bis into pr from public.profiles p where p.id = uid;
  if not found or pr.status <> 'active' then return false; end if;
  if pr.role = 'gast' and pr.gast_bis is not null
     and pr.gast_bis < (now() at time zone 'Europe/Berlin')::date then return false; end if;
  select p.root_id into r from public.projects p where p.id = pid;
  if r is null then return false; end if;
  select p.visibility, p.created_by, p.published_at into rp from public.projects p where p.id = r;
  -- M146: Entwurf
  if rp.published_at is null then
    return (rp.created_by = uid and pr.role <> 'gast')
        or pr.role in ('admin','vorstand')
        or exists (select 1 from public.project_members m
                   where m.project_id = r and m.user_id = uid and m.role = 'leitung');
  end if;
  if rp.created_by = uid and pr.role <> 'gast' then return true; end if;
  if exists (select 1 from public.project_members m join public.projects x on x.id = m.project_id
             where m.user_id = uid and x.root_id = r) then return true; end if;
  if pr.role <> 'gast' and exists (select 1 from public.project_groups g
                                   join public.group_members gm on gm.group_id = g.group_id
                                   where g.project_id = r and gm.user_id = uid) then return true; end if;
  if pr.role = 'gast' then return false; end if;
  if rp.visibility = 'offen' then return true; end if;
  if rp.visibility = 'geschlossen' and pr.role = 'vorstand' then return true; end if;
  return false;
end $$;

-- Vorschau geschlossener Projekte (aus 09) ohne Entwürfe
create or replace view public.project_stubs as
select p.id, p.title, p.start_date, p.due_date, p.start_time, p.end_time, p.visibility, p.status,
       coalesce((select array_agg(pr.name order by pr.name)
                 from public.project_members m join public.profiles pr on pr.id = m.user_id
                 where m.project_id = p.id and m.role = 'leitung'), '{}') as leitung,
       (select j.status from public.join_requests j
         where j.project_id = p.id and j.user_id = auth.uid() order by j.created_at desc limit 1) as my_request
from public.projects p
where p.parent_id is null and p.visibility = 'geschlossen'
  and p.deleted_at is null and p.archived_at is null and p.published_at is not null
  and coalesce(public.my_role(), 'gast') <> 'gast';
revoke all on public.project_stubs from anon, public;
grant select on public.project_stubs to authenticated;

-- ---------- Keine Mitteilungen aus Entwürfen ----------
create or replace function public.notif_skip_draft() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.project_id is not null and public.is_draft(new.project_id) then return null; end if;
  return new;
end $$;
drop trigger if exists notif_skip_draft on public.notifications;
create trigger notif_skip_draft before insert on public.notifications
  for each row execute function public.notif_skip_draft();

-- ---------- 2) Veröffentlichen ----------
create or replace function public.publish_project(p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare r record; me uuid := auth.uid(); actor text; myrole text;
begin
  select * into r from public.projects where id = p_id and parent_id is null;
  if not found then raise exception 'Projekt nicht gefunden'; end if;
  if r.published_at is not null then return false; end if;
  select role into myrole from public.profiles where id = me and status = 'active';
  if not (r.created_by = me or myrole = 'admin') then
    raise exception 'Nur der Ersteller kann das Projekt veröffentlichen.';
  end if;
  perform set_config('kt.publish', '1', true);
  update public.projects set published_at = now() where id = p_id;
  select name into actor from public.profiles where id = me;
  -- „Neues Projekt“ an alle, die es jetzt sehen dürfen (ohne Gäste ohne Zugang, ohne mich)
  insert into public.notifications (user_id, project_id, kind, title, text)
  select p.id, p_id, 'mitteilung', 'Neues Projekt',
         coalesce(actor, 'Jemand') || ' hat „' || r.title || '“ veröffentlicht.'
  from public.profiles p
  where p.status = 'active' and p.id <> me and public.can_view_u(p.id, p_id);
  -- Zuweisungen, die im Entwurf unterdrückt wurden
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct on (m.user_id, m.project_id) m.user_id, m.project_id, 'zuordnung',
         coalesce(actor, 'Jemand') || ' hat dich bei „' || x.title || '“ eingetragen.'
  from public.project_members m join public.projects x on x.id = m.project_id
  where x.root_id = p_id and m.role = 'verantwortlich' and m.user_id <> me and x.deleted_at is null;
  return true;
end $$;
grant execute on function public.publish_project(uuid) to authenticated;

-- ---------- 3) Push-Nachtruhe ----------
create table if not exists public.push_queue (
  notification_id bigint primary key references public.notifications(id) on delete cascade,
  queued_at timestamptz not null default now()
);
alter table public.push_queue enable row level security;  -- nur service_role (Edge Function) und Cron

-- Schickt die nachts gesammelten Pushs mit derselben URL und demselben Secret wie der Push-Trigger.
-- Quelle: Trigger-Funktion public.push_bei_mitteilung (net.http_post) oder ein Database Webhook
-- (supabase_functions.http_request). So steht das Secret nie im Repo.
create or replace function public.push_flush() returns integer
language plpgsql security definer set search_path = public as $$
declare a text[]; src text; url text; sec text; hdr jsonb; n record; c int := 0; h int;
begin
  h := extract(hour from now() at time zone 'Europe/Berlin');
  if h < 8 or h >= 21 then return 0; end if;
  if not exists (select 1 from public.push_queue) then return 0; end if;
  select prosrc into src from pg_proc where proname = 'push_bei_mitteilung' limit 1;
  if src is not null then
    url := substring(src from 'url\s*:=\s*''([^'']+)''');
    sec := substring(src from '''x-webhook-secret''\s*,\s*''([^'']*)''');
    hdr := jsonb_build_object('Content-Type','application/json','x-webhook-secret', sec);
  else
    select string_to_array(encode(t.tgargs, 'escape'), '\000') into a
    from pg_trigger t join pg_proc f on f.oid = t.tgfoid
    where t.tgrelid = 'public.notifications'::regclass and f.proname = 'http_request' and not t.tgisinternal
    limit 1;
    if a is not null then url := a[1]; hdr := coalesce(nullif(a[3], '')::jsonb, '{}'::jsonb); end if;
  end if;
  if url is null then raise notice 'Kein Push-Trigger auf notifications gefunden'; return 0; end if;
  for n in select x.* from public.push_queue q join public.notifications x on x.id = q.notification_id
           order by q.queued_at loop
    perform net.http_post(url := url,
      body := jsonb_build_object('record', to_jsonb(n), 'flush', true),
      headers := hdr);
    delete from public.push_queue where notification_id = n.id;
    c := c + 1;
  end loop;
  return c;
end $$;
revoke all on function public.push_flush() from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('push-nachtruhe') where exists (select 1 from cron.job where jobname = 'push-nachtruhe');
  -- stündlich zur vollen Stunde; push_flush() tut nachts nichts, um 8 Uhr (Berlin) schickt es alles nach
  perform cron.schedule('push-nachtruhe', '0 * * * *', 'select public.push_flush()');
end $$;

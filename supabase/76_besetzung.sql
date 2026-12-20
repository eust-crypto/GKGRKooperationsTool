-- M268 Besetzung: eigener Abfragetyp in Projekt und +Termin. Entwurf 20.12.2026, NICHT live.
-- Daten liegen in den Umfrage-Tabellen: polls/termin_polls.art = 'besetzung', Plätze = Optionen mit min_n/max_n.
-- Nur einmal melden: Besetzungen sind immer multi=false, die vorhandenen Trigger (poll_vote_guard,
-- termin_vote_guard) ersetzen dann die alte Meldung durch die neue. Über max_n geht es trotzdem (kein Limit in der DB).
-- Erinnerung: fehlt bei einem Platz die Mindestzahl, bekommt die Projektleitung (role 'leitung' am Hauptprojekt)
-- um 18 Uhr eine Mitteilung (kind 'erinnerung' -> Push über send-push, Nachtruhe 21-8 gilt dort ohnehin).
-- Zeitraum: ab 7 Tage vor dem Datum (Eintrag, sonst Hauptprojekt) täglich; ohne Datum einmal pro Woche (montags).
-- Termine haben keine Projektleitung -> Erinnerung an die Person, die den Termin angelegt hat (Bernd 20.12.). Idempotent.

alter table public.polls         add column if not exists art text not null default 'umfrage';
alter table public.termin_polls  add column if not exists art text not null default 'umfrage';
alter table public.poll_options   add column if not exists min_n integer;
alter table public.poll_options   add column if not exists max_n integer;
alter table public.termin_options add column if not exists min_n integer;
alter table public.termin_options add column if not exists max_n integer;

do $$ begin
  alter table public.polls add constraint polls_art_check check (art in ('umfrage','besetzung'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.termin_polls add constraint termin_polls_art_check check (art in ('umfrage','besetzung'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.poll_options add constraint poll_options_minmax_check check ((min_n is null or min_n >= 0) and (max_n is null or max_n >= 1) and (min_n is null or max_n is null or max_n >= min_n));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.termin_options add constraint termin_options_minmax_check check ((min_n is null or min_n >= 0) and (max_n is null or max_n >= 1) and (min_n is null or max_n is null or max_n >= min_n));
exception when duplicate_object then null; end $$;

-- Besetzung ist immer Einzelauswahl
create or replace function public.besetzung_einzeln() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.art = 'besetzung' then new.multi := false; end if;
  return new;
end $$;
drop trigger if exists besetzung_einzeln on public.polls;
create trigger besetzung_einzeln before insert or update on public.polls for each row execute function public.besetzung_einzeln();
drop trigger if exists besetzung_einzeln on public.termin_polls;
create trigger besetzung_einzeln before insert or update on public.termin_polls for each row execute function public.besetzung_einzeln();

-- Täglich 18 Uhr (Berlin): fehlende Mindestzahl an die Projektleitung melden
create or replace function public.besetzung_erinnern() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; n2 integer; heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  with offen as (
    select q.id as poll_id, q.question, q.project_id, coalesce(pr.root_id, pr.id) as root_id,
           coalesce(pr.start_date, pr.due_date, r.start_date, r.due_date) as datum,
           string_agg(o.text || ' (' || coalesce(c.n,0) || ' von ' || o.min_n || ')', ', ' order by o.sort) as fehlt
    from public.polls q
    join public.projects pr on pr.id = q.project_id
    left join public.projects r on r.id = coalesce(pr.root_id, pr.id)
    join public.poll_options o on o.poll_id = q.id and o.min_n is not null
    left join lateral (select count(*)::int as n from public.poll_votes v where v.option_id = o.id) c on true
    where q.art = 'besetzung' and not q.closed and pr.deleted_at is null and pr.archived_at is null
      and coalesce(c.n,0) < o.min_n
    group by q.id, q.question, q.project_id, pr.root_id, pr.id, pr.start_date, pr.due_date, r.start_date, r.due_date
  ), faellig as (
    select * from offen
    where (datum is not null and datum >= heute and datum <= heute + 7)
       or (datum is null and extract(isodow from heute) = 1)
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct m.user_id, f.project_id, 'erinnerung',
         'Besetzung „' || f.question || '“: Mindestzahl fehlt bei ' || f.fehlt || '.'
  from faellig f
  join public.project_members m on m.project_id = f.root_id and m.role = 'leitung'
  join public.profiles p on p.id = m.user_id and p.status = 'active';
  get diagnostics n = row_count;

  -- Termine: an den Ersteller, ab 7 Tage vor dem Termin
  with offen as (
    select q.id as poll_id, q.question, t.title, t.created_by,
           string_agg(o.text || ' (' || coalesce(c.n,0) || ' von ' || o.min_n || ')', ', ' order by o.sort) as fehlt
    from public.termin_polls q
    join public.termine t on t.id = q.termin_id
    join public.termin_options o on o.poll_id = q.id and o.min_n is not null
    left join lateral (select count(*)::int as n from public.termin_votes v where v.option_id = o.id) c on true
    where q.art = 'besetzung' and not q.closed and t.datum >= heute and t.datum <= heute + 7
      and coalesce(c.n,0) < o.min_n
    group by q.id, q.question, t.title, t.created_by
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select f.created_by, null, 'erinnerung',
         'Besetzung „' || f.question || '“ (' || f.title || '): Mindestzahl fehlt bei ' || f.fehlt || '.'
  from offen f
  join public.profiles p on p.id = f.created_by and p.status = 'active';
  get diagnostics n2 = row_count;
  return n + coalesce(n2,0);
end $$;
revoke all on function public.besetzung_erinnern() from public, anon, authenticated;

-- 18 Uhr Berlin = 17 Uhr UTC im Winter, 16 Uhr UTC im Sommer: stündlich 16 und 17 UTC prüfen und nur um 18 Uhr Berlin laufen
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('besetzung-erinnerung') where exists (select 1 from cron.job where jobname = 'besetzung-erinnerung');
  perform cron.schedule('besetzung-erinnerung', '0 16,17 * * *',
    $c$select public.besetzung_erinnern() where extract(hour from now() at time zone 'Europe/Berlin') = 18$c$);
exception when others then
  raise notice 'pg_cron nicht verfügbar (%).', sqlerrm;
end $$;

notify pgrst, 'reload schema';

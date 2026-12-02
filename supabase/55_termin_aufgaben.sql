-- 55_termin_aufgaben.sql  (M156, Version 2.76.0)
-- Aufgaben mit Termin: Titel, Datum, Notiz und Haken „erledigt“, ohne Personen und ohne Unteraufgaben,
-- als Projektmodul je Ebene (Modul-Key 'ttasks').
-- Rechte: Anlegen, Ändern, Abhaken, Löschen = Ersteller oder Verantwortliche der Ebene, Leitung, Vorstand, Admin.
-- Mitteilungen (täglich 16 Uhr): Vortag nicht erledigt -> Erinnerung an die Verantwortlichen der Ebene
--         (ohne Verantwortliche an die Leitung); Fälligkeitstag nicht erledigt -> Eskalation nach oben an die
--         Verantwortlichen der Ebene darüber und die Leitung. Nachtruhe und 1-Stunden-Bremse gelten über send-push.
-- Idempotent.

-- Modul-Key 'ttasks' für projects.modules erlauben
alter table public.projects drop constraint if exists projects_modules_check;
alter table public.projects add constraint projects_modules_check
  check (modules <@ array['chat','rsvp','shifts','checks','polls','feedback','ttasks']);

create table if not exists public.termin_aufgaben (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200),
  note text not null default '' check (length(note) <= 2000),
  datum date,
  done boolean not null default false,
  done_by uuid references public.profiles(id) on delete set null,
  done_at timestamptz,
  sort int not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  erinnert_am date,
  eskaliert_am date
);
create index if not exists termin_aufgaben_project on public.termin_aufgaben(project_id);
alter table public.termin_aufgaben enable row level security;

-- Wer darf verwalten (anlegen, Titel/Datum/Personen ändern, löschen)?
create or replace function public.ta_mgr(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_edit(pid) and (
    public.my_role() in ('admin','vorstand')
    or public.is_owner(pid)
    or exists (select 1 from public.projects p where p.id = pid and p.created_by = auth.uid())
    or public.is_leitung((select p.root_id from public.projects p where p.id = pid)))
$$;
revoke all on function public.ta_mgr(uuid) from public, anon;
grant execute on function public.ta_mgr(uuid) to authenticated;

drop policy if exists ta_select on public.termin_aufgaben;
drop policy if exists ta_insert on public.termin_aufgaben;
drop policy if exists ta_update on public.termin_aufgaben;
drop policy if exists ta_delete on public.termin_aufgaben;
create policy ta_select on public.termin_aufgaben for select to authenticated using (public.can_view(project_id));
create policy ta_insert on public.termin_aufgaben for insert to authenticated
  with check (created_by = auth.uid() and public.ta_mgr(project_id));
create policy ta_update on public.termin_aufgaben for update to authenticated
  using (public.ta_mgr(project_id)) with check (public.ta_mgr(project_id));
create policy ta_delete on public.termin_aufgaben for delete to authenticated
  using (public.ta_mgr(project_id));

-- Projekt und Ersteller bleiben; wer abhakt und wann, setzt die Datenbank
create or replace function public.ta_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;  -- Cron/Service
  if new.project_id <> old.project_id or new.created_by is distinct from old.created_by
     or new.created_at <> old.created_at then
    raise exception 'Projekt und Ersteller bleiben unverändert';
  end if;
  if new.done and not old.done then new.done_by := auth.uid(); new.done_at := now();
  elsif not new.done then new.done_by := null; new.done_at := null;
  else new.done_by := old.done_by; new.done_at := old.done_at; end if;
  if new.datum is distinct from old.datum then new.erinnert_am := null; new.eskaliert_am := null; end if;
  return new;
end $$;
drop trigger if exists ta_guard on public.termin_aufgaben;
create trigger ta_guard before update on public.termin_aufgaben for each row execute function public.ta_guard();

-- Realtime
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='termin_aufgaben') then
    alter publication supabase_realtime add table public.termin_aufgaben;
  end if;
end $$;

-- Täglicher Lauf
create or replace function public.termin_aufgaben_notify() returns integer
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Europe/Berlin')::date; n1 int; n2 int;
begin
  -- Vortag, nicht erledigt: Erinnerung an die Verantwortlichen der Ebene (ohne Verantwortliche: Leitung)
  with due as (
    update public.termin_aufgaben t set erinnert_am = today
    from public.projects p join public.projects r on r.id = p.root_id
    where p.id = t.project_id and not t.done and t.datum = today + 1 and t.erinnert_am is null
      and p.deleted_at is null and r.deleted_at is null and r.archived_at is null
    returning t.id, t.project_id, t.title
  ), rc as (
    select d.id, m.user_id as uid from due d
      join public.project_members m on m.project_id = d.project_id and m.role = 'verantwortlich'
    union
    select d.id, m.user_id from due d cross join lateral public.project_chain(d.project_id) c
      join public.project_members m on m.project_id = c.id and m.role = 'leitung'
     where not exists (select 1 from public.project_members v where v.project_id = d.project_id and v.role = 'verantwortlich')
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select rc.uid, d.project_id, 'erinnerung', 'Erinnerung: „' || d.title || '“ ist morgen fällig und noch nicht erledigt.'
  from rc join due d on d.id = rc.id
  join public.profiles pr on pr.id = rc.uid and pr.status = 'active'
  where public.can_view_u(rc.uid, d.project_id);
  get diagnostics n1 = row_count;

  -- Fälligkeitstag, nicht erledigt: Eskalation nach oben (Verantwortliche der Ebene darüber und Leitung)
  with esc as (
    update public.termin_aufgaben t set eskaliert_am = today
    from public.projects p join public.projects r on r.id = p.root_id
    where p.id = t.project_id and not t.done and t.datum = today and t.eskaliert_am is null
      and p.deleted_at is null and r.deleted_at is null and r.archived_at is null
    returning t.id, t.project_id, t.title, p.parent_id
  ), rc as (
    select e.id, m.user_id as uid from esc e
      join public.project_members m on m.project_id = e.parent_id and m.role = 'verantwortlich'
    union
    select e.id, m.user_id from esc e cross join lateral public.project_chain(e.project_id) c
      join public.project_members m on m.project_id = c.id and m.role = 'leitung'
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select rc.uid, e.project_id, 'eskalation',
         'Eskalation: „' || e.title || '“ ist heute fällig und noch nicht erledigt.'
  from rc join esc e on e.id = rc.id
  join public.profiles pr on pr.id = rc.uid and pr.status = 'active'
  where public.can_view_u(rc.uid, e.project_id);
  get diagnostics n2 = row_count;
  return n1 + n2;
end $$;
revoke all on function public.termin_aufgaben_notify() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from cron.job where jobname = 'termin-aufgaben') then
    perform cron.unschedule('termin-aufgaben');
  end if;
  perform cron.schedule('termin-aufgaben', '0 15 * * *', 'select public.termin_aufgaben_notify()');
end $$;

-- Modul nicht abschaltbar, solange es Einträge hat
create or replace function public.guard_modules() returns trigger
language plpgsql security definer set search_path = public as $$
declare m text; filled boolean;
begin
  foreach m in array old.modules loop
    if not (m = any(new.modules)) then
      filled := case m
        when 'rsvp'     then exists (select 1 from public.rsvp_queries where project_id = old.id)
        when 'shifts'   then exists (select 1 from public.shifts where project_id = old.id)
        when 'checks'   then exists (select 1 from public.checklists where project_id = old.id)
        when 'polls'    then exists (select 1 from public.polls where project_id = old.id)
        when 'chat'     then exists (select 1 from public.messages where project_id = old.id)
        when 'feedback' then exists (select 1 from public.feedback_answers where project_id = old.id)
        when 'ttasks'   then exists (select 1 from public.termin_aufgaben where project_id = old.id)
        else false end;
      if filled then
        raise exception 'Das Modul „%“ enthält schon Einträge und kann nicht abgeschaltet werden.', m;
      end if;
    end if;
  end loop;
  return new;
end $$;

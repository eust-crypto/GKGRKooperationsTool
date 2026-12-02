-- 55_termin_aufgaben.sql  (M156, Version 2.76.0)
-- Terminierte Aufgaben: einfache Aufgabe mit Datum, Notiz, Personen und Status
-- (offen/arbeit/erledigt), ohne Unteraufgaben, als Projektmodul je Ebene (Modul-Key 'ttasks').
-- Rechte: Anlegen/Ändern/Löschen = Ersteller oder Verantwortliche der Ebene, Leitung, Vorstand, Admin.
--         Status und Notiz zusätzlich die zugeordneten Personen; „Ich übernehme“ für alle, die mitarbeiten dürfen.
-- Mitteilungen (täglich 16 Uhr): Vortag nicht erledigt -> Erinnerung an die Personen;
--         eine Woche vorher noch frei -> Eskalation an Verantwortliche der Ebene und Leitung.
--         Nachtruhe und 1-Stunden-Bremse gelten über send-push.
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
  status text not null default 'offen' check (status in ('offen','arbeit','erledigt')),
  owners uuid[] not null default '{}',
  sort int not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  done_at timestamptz,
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
  using (public.can_edit(project_id)) with check (public.can_edit(project_id));
create policy ta_delete on public.termin_aufgaben for delete to authenticated
  using (public.ta_mgr(project_id));

-- Ohne Verwaltungsrecht: nur Status/Notiz (als zugeordnete Person) und sich selbst ein- oder austragen
create or replace function public.ta_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); mgr boolean;
begin
  if me is null then return new; end if;  -- Cron/Service
  if new.project_id <> old.project_id or new.created_by is distinct from old.created_by
     or new.created_at <> old.created_at then
    raise exception 'Projekt und Ersteller bleiben unverändert';
  end if;
  if new.status = 'erledigt' and old.status <> 'erledigt' then new.done_at := now();
  elsif new.status <> 'erledigt' then new.done_at := null; end if;
  if new.datum is distinct from old.datum then new.erinnert_am := null; new.eskaliert_am := null; end if;
  mgr := public.ta_mgr(new.project_id);
  if mgr then return new; end if;
  if new.title <> old.title or new.datum is distinct from old.datum or new.sort <> old.sort then
    raise exception 'Titel und Datum ändern nur Ersteller, Verantwortliche oder Leitung';
  end if;
  if new.owners is distinct from old.owners then
    -- nur die eigene Person darf dazukommen oder gehen
    if exists (select unnest(new.owners) except select unnest(old.owners) except select me)
       or exists (select unnest(old.owners) except select unnest(new.owners) except select me) then
      raise exception 'Du kannst nur dich selbst eintragen oder austragen';
    end if;
  end if;
  if (new.status <> old.status or new.note <> old.note) and not (me = any(old.owners) or me = any(new.owners)) then
    raise exception 'Status und Notiz ändern nur die zugeordneten Personen';
  end if;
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
  -- Vortag, nicht erledigt, zugeordnet: Erinnerung an die Personen
  with due as (
    update public.termin_aufgaben t set erinnert_am = today
    from public.projects p join public.projects r on r.id = p.root_id
    where p.id = t.project_id and t.status <> 'erledigt' and t.datum = today + 1
      and cardinality(t.owners) > 0 and t.erinnert_am is null
      and p.deleted_at is null and r.deleted_at is null and r.archived_at is null
    returning t.id, t.project_id, t.title, t.owners
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct u, d.project_id, 'erinnerung', 'Erinnerung: „' || d.title || '“ ist morgen fällig und noch nicht erledigt.'
  from due d cross join lateral unnest(d.owners) u
  join public.profiles pr on pr.id = u and pr.status = 'active'
  where public.can_view_u(u, d.project_id);
  get diagnostics n1 = row_count;

  -- Eine Woche vorher (oder später angelegt) noch frei: Eskalation an Verantwortliche der Ebene und Leitung
  with esc as (
    update public.termin_aufgaben t set eskaliert_am = today
    from public.projects p join public.projects r on r.id = p.root_id
    where p.id = t.project_id and t.status <> 'erledigt' and t.datum is not null
      and t.datum - today between 0 and 7 and cardinality(t.owners) = 0 and t.eskaliert_am is null
      and p.deleted_at is null and r.deleted_at is null and r.archived_at is null
    returning t.id, t.project_id, t.title, t.datum, t.created_by
  ), rc as (
    select e.id, m.user_id as uid from esc e join public.project_members m on m.project_id = e.project_id and m.role = 'verantwortlich'
    union
    select e.id, m.user_id from esc e cross join lateral public.project_chain(e.project_id) c
      join public.project_members m on m.project_id = c.id and m.role = 'leitung'
    union
    select e.id, e.created_by from esc e where e.created_by is not null
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select rc.uid, e.project_id, 'eskalation',
         'Eskalation: „' || e.title || '“ ist am ' || to_char(e.datum, 'DD.MM.') || ' fällig und noch niemandem zugeordnet.'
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

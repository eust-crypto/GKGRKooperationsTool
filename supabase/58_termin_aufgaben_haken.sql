-- 58_termin_aufgaben_haken.sql  (M156b, Version 2.77.0)
-- Aufgaben mit Termin ohne Personen: nur noch Haken „erledigt“ (wer, wann).
-- Abhaken, Anlegen, Ändern, Löschen: Ersteller oder Verantwortliche der Ebene, Leitung, Vorstand, Admin (ta_mgr).
-- Täglich 16 Uhr: Vortag nicht erledigt -> Erinnerung an die Verantwortlichen der Ebene (ohne Verantwortliche: Leitung);
--                 Fälligkeitstag nicht erledigt -> Eskalation nach oben (Verantwortliche der Ebene darüber und Leitung).
-- Setzt 55_termin_aufgaben.sql voraus. Idempotent. Erst zusammen mit App 2.77.0 ausführen (alte App schreibt owners/status).

alter table public.termin_aufgaben add column if not exists done boolean not null default false;
alter table public.termin_aufgaben add column if not exists done_by uuid references public.profiles(id) on delete set null;

do $$ begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='termin_aufgaben' and column_name='status') then
    update public.termin_aufgaben set done = true where status = 'erledigt';
    alter table public.termin_aufgaben drop column status;
  end if;
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='termin_aufgaben' and column_name='owners') then
    alter table public.termin_aufgaben drop column owners;
  end if;
end $$;

drop policy if exists ta_update on public.termin_aufgaben;
create policy ta_update on public.termin_aufgaben for update to authenticated
  using (public.ta_mgr(project_id)) with check (public.ta_mgr(project_id));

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

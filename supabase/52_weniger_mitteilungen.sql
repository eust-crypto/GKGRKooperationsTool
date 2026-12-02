-- 52_weniger_mitteilungen.sql  (M149, idempotent)
-- 1) Keine Mitteilungen (und damit keine Pushs) mehr für Status, Fällig-Erinnerung und neue Umfrage.
-- 2) Statt Eskalation: eine Tagesübersicht pro Tag nur an die Projektleitung
--    (Aufgaben ohne Verantwortliche, überfällige Aufgaben, freie Dienstplätze der nächsten 7 Tage).
-- 3) Alte Mitteilungen der Arten status, faellig, umfrage, eskalation werden einmalig gelöscht.
-- 4) Zu-/Absagen können geschlossen werden (rsvp_queries.closed); geschlossen = keine Antworten mehr.
-- 5) Erledigt/Schließen: Verantwortliche des Eintrags und Projektleitung.
-- 6) Löschen: Admin, Vorstand, Projektleiter, Leitung der Veranstaltung, Ersteller der Veranstaltung
--    oder des einzelnen Elements. Umfragen bleiben bei 51 (M148).

-- ---------- 1) Trigger-Funktionen still legen ----------
create or replace function public.notify_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  return new;  -- M149: keine Status-Mitteilungen mehr
end $$;

create or replace function public.notify_poll() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  return new;  -- M149: neue Umfragen zeigt das Warndreieck, keine Mitteilung mehr
end $$;

-- ---------- 2) Täglicher Job: nur noch Tagesübersicht an die Leitung ----------
create or replace function public.daily_jobs_notify() returns void
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Europe/Berlin')::date;
  r record; n int; parts text[];
begin
  for r in
    with roots as (
      select rt.id from public.projects rt
      where rt.parent_id is null and rt.deleted_at is null and rt.archived_at is null
        and rt.published_at is not null and rt.visibility <> 'geheim'
    ),
    lead as (
      select m.user_id as uid, m.project_id as rid from public.project_members m
        join roots on roots.id = m.project_id where m.role = 'leitung'
      union
      select rt.created_by, rt.id from public.projects rt join roots on roots.id = rt.id
        where rt.created_by is not null
    ),
    leaf as (
      select p.id, p.root_id, p.due_date,
             not exists (select 1 from public.project_members m
                         where m.project_id = p.id and m.role = 'verantwortlich') as unowned
      from public.projects p join roots on roots.id = p.root_id
      where p.parent_id is not null and p.status <> 'erledigt' and p.due_date is not null
        and p.deleted_at is null
        and not exists (select 1 from public.projects c where c.parent_id = p.id and c.deleted_at is null)
    ),
    frei as (
      select p.root_id, sum(greatest(s.slots - (select count(*) from public.shift_signups z where z.shift_id = s.id), 0)) as plaetze
      from public.shifts s join public.projects p on p.id = s.project_id join roots on roots.id = p.root_id
      where p.deleted_at is null and s.datum between today and today + 7
      group by p.root_id
    )
    select l.uid,
      (select count(*) from leaf where leaf.root_id in (select rid from lead x where x.uid = l.uid)
          and leaf.unowned and (leaf.due_date - today) < 7) as unowned,
      (select count(*) from leaf where leaf.root_id in (select rid from lead x where x.uid = l.uid)
          and (leaf.due_date - today) < 0) as late,
      (select coalesce(sum(f.plaetze), 0) from frei f where f.root_id in (select rid from lead x where x.uid = l.uid)) as plaetze
    from (select distinct uid from lead) l
    join public.profiles pr on pr.id = l.uid and pr.status = 'active' and pr.role <> 'gast'
  loop
    parts := '{}';
    if r.unowned > 0 then parts := parts || (r.unowned || case when r.unowned = 1 then ' Aufgabe ohne Verantwortliche' else ' Aufgaben ohne Verantwortliche' end); end if;
    if r.late > 0 then parts := parts || (r.late || ' überfällig'); end if;
    if r.plaetze > 0 then parts := parts || (r.plaetze || case when r.plaetze = 1 then ' Dienstplatz frei (7 Tage)' else ' Dienstplätze frei (7 Tage)' end); end if;
    continue when cardinality(parts) = 0;
    insert into public.job_log(kind, ref, day) values ('esc', r.uid, today) on conflict do nothing;
    get diagnostics n = row_count;
    if n = 1 then
      insert into public.notifications (user_id, project_id, kind, text)
      values (r.uid, null, 'eskalation', 'Tagesübersicht: ' || array_to_string(parts, ', ') || '.');
    end if;
  end loop;
  delete from public.job_log where day < today - 30;
end $$;

-- ---------- 3) Alte Mitteilungen entfernen ----------
delete from public.notifications where kind in ('status','faellig','umfrage')
   or (kind = 'eskalation' and text like 'Eskalation:%');

-- ---------- 4) Zu-/Absagen schließen ----------
alter table public.rsvp_queries add column if not exists closed boolean not null default false;

drop policy if exists rsvps_write on public.rsvps;
create policy rsvps_write on public.rsvps for all to authenticated
  using (user_id = auth.uid() and public.can_interact(project_id)
         and exists (select 1 from public.rsvp_queries q where q.id = rsvps.query_id and not q.closed))
  with check (user_id = auth.uid() and public.can_interact(project_id)
         and exists (select 1 from public.rsvp_queries q
                     where q.id = rsvps.query_id and q.project_id = rsvps.project_id and not q.closed));

-- ---------- 6) Hilfsfunktionen ----------
create or replace function public.may_delete(pid uuid, creator uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_edit(pid) and (
    public.my_role() in ('admin','vorstand','projektleiter')
    or creator = auth.uid()
    or public.is_leitung((select p.root_id from public.projects p where p.id = pid)))
$$;

create or replace function public.is_owner(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.project_members m
                 where m.project_id = pid and m.user_id = auth.uid() and m.role = 'verantwortlich')
$$;

-- Projekte: Papierkorb und endgültig löschen
create or replace function public.guard_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare lead boolean;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then return new; end if;
  if (select r.archived_at from public.projects r where r.id = old.root_id) is not null
     and new.archived_at is not distinct from old.archived_at
     and new.deleted_at is not distinct from old.deleted_at then
    raise exception 'Archivierte Projekte sind nur lesbar';
  end if;
  lead := public.is_leitung(old.root_id);
  if new.title is distinct from old.title and not (public.my_role() = 'admin' or old.created_by = auth.uid() or lead) then
    raise exception 'Umbenennen darf nur der Ersteller, die Leitung oder ein Admin';
  end if;
  if old.parent_id is null then
    if (new.visibility is distinct from old.visibility or new.archived_at is distinct from old.archived_at)
       and not lead then
      raise exception 'Sichtbarkeit und Archiv ändert nur die Leitung';
    end if;
  else
    if new.visibility is distinct from old.visibility then new.visibility := old.visibility; end if;
    if new.archived_at is distinct from old.archived_at then new.archived_at := old.archived_at; end if;
  end if;
  if new.deleted_at is distinct from old.deleted_at
     and not (lead or old.created_by = auth.uid()
              or (public.my_role() in ('admin','vorstand','projektleiter') and public.can_view(old.id))) then
    raise exception 'Löschen und Wiederherstellen dürfen Admin, Vorstand, Projektleitung und der Ersteller';
  end if;
  return new;
end $$;

drop policy if exists projects_delete on public.projects;
create policy projects_delete on public.projects for delete to authenticated
  using (public.can_view(id) and public.my_role() <> 'gast' and (
    public.my_role() in ('admin','vorstand','projektleiter')
    or created_by = auth.uid() or public.is_leitung(root_id)));

-- Dienste
drop policy if exists shifts_update on public.shifts;
create policy shifts_update on public.shifts for update to authenticated
  using (public.may_delete(project_id, created_by)) with check (public.can_edit(project_id));
drop policy if exists shifts_delete on public.shifts;
create policy shifts_delete on public.shifts for delete to authenticated
  using (public.may_delete(project_id, created_by));

-- Checklisten und Punkte
drop policy if exists cl_update on public.checklists;
create policy cl_update on public.checklists for update to authenticated
  using (public.may_delete(project_id, created_by)) with check (public.can_edit(project_id));
drop policy if exists cl_delete on public.checklists;
create policy cl_delete on public.checklists for delete to authenticated
  using (public.may_delete(project_id, created_by));
drop policy if exists checks_delete on public.checklist_items;
create policy checks_delete on public.checklist_items for delete to authenticated
  using (public.may_delete(project_id, (select l.created_by from public.checklists l where l.id = checklist_items.list_id)));

-- Zu-/Absage-Abfragen: Löschen wie oben, Schließen zusätzlich Verantwortliche
drop policy if exists rq_update on public.rsvp_queries;
create policy rq_update on public.rsvp_queries for update to authenticated
  using (public.may_delete(project_id, created_by) or (public.can_edit(project_id) and public.is_owner(project_id)))
  with check (public.can_edit(project_id));
drop policy if exists rq_delete on public.rsvp_queries;
create policy rq_delete on public.rsvp_queries for delete to authenticated
  using (public.may_delete(project_id, created_by));

-- Notizen
drop policy if exists pnotes_delete on public.project_notes;
create policy pnotes_delete on public.project_notes for delete to authenticated
  using (public.can_view(project_id) and (user_id = auth.uid() or public.may_delete(project_id, user_id)));

-- Umfragen (51 bleibt): Schließen zusätzlich für Verantwortliche des Eintrags
drop policy if exists polls_update on public.polls;
create policy polls_update on public.polls for update to authenticated
  using (public.can_edit(project_id) and (
    created_by = auth.uid()
    or public.my_role() in ('admin','vorstand')
    or public.is_owner(project_id)
    or public.is_leitung((select p.root_id from public.projects p where p.id = polls.project_id))))
  with check (public.can_edit(project_id));

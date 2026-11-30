-- 47 (M124): Tägliche Eskalation nicht mehr an alle Admins, sondern nur an die
-- Leitung des Projekts (ganze Kette bis zur Veranstaltung) und die Verantwortlichen
-- der betroffenen Aufgabe. Ohne Leitung und Verantwortliche meldet niemand.
-- Ersetzt nur daily_jobs_notify(), Erinnerungsteil unverändert. Idempotent.

create or replace function public.daily_jobs_notify() returns void
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Europe/Berlin')::date;
  r record; n int; k text;
begin
  -- Erinnerungen: 3 Tage und 1 Tag vor Fälligkeit, an das Team der Aufgabe (nur aktive, nicht archivierte)
  for r in
    select p.id, p.title, p.due_date, (p.due_date - today) as d
    from public.projects p join public.projects rt on rt.id = p.root_id
    where p.status <> 'erledigt' and p.due_date is not null
      and p.deleted_at is null and rt.deleted_at is null and rt.archived_at is null
      and (p.due_date - today) in (3, 1)
      and not exists (select 1 from public.projects c where c.parent_id = p.id)
  loop
    k := 'rem' || r.d;
    insert into public.job_log(kind, ref, day) values (k, r.id, today) on conflict do nothing;
    get diagnostics n = row_count;
    if n = 1 then
      insert into public.notifications (user_id, project_id, kind, text)
      select distinct m.user_id, r.id, 'faellig',
             'Erinnerung: „' || r.title || '“ ist ' ||
             case r.d when 1 then 'morgen' else 'in 3 Tagen' end || ' fällig.'
      from public.project_members m
      join public.profiles pr on pr.id = m.user_id and pr.status = 'active'
      where m.project_id in (select c.id from public.project_chain(r.id) c)
        and not m.muted;
    end if;
  end loop;

  -- Eskalation (M124): nur Leitung der Projektkette und Verantwortliche der Aufgabe, keine Admins pauschal
  for r in
    with leaf as (
      select p.id, p.due_date,
             not exists (select 1 from public.project_members m
                         where m.project_id = p.id and m.role = 'verantwortlich') as unowned
      from public.projects p join public.projects rt on rt.id = p.root_id
      where p.status <> 'erledigt' and p.due_date is not null
        and p.deleted_at is null and rt.deleted_at is null and rt.archived_at is null
        and rt.visibility <> 'geheim'
        and not exists (select 1 from public.projects c where c.parent_id = p.id)
        and ((p.due_date - today) <= 0
             or ((p.due_date - today) < 7
                 and not exists (select 1 from public.project_members m
                                 where m.project_id = p.id and m.role = 'verantwortlich')))
    ),
    rcpt as (
      select m.user_id as uid, l.id as lid
        from leaf l
        cross join lateral public.project_chain(l.id) c
        join public.project_members m on m.project_id = c.id and m.role = 'leitung'
      union
      select m.user_id, l.id
        from leaf l join public.project_members m on m.project_id = l.id and m.role = 'verantwortlich'
    )
    select rc.uid,
           count(distinct l.id) as total,
           count(distinct l.id) filter (where l.unowned) as unowned,
           count(distinct l.id) filter (where (l.due_date - today) <= 0) as late
    from rcpt rc
    join leaf l on l.id = rc.lid
    join public.profiles pr on pr.id = rc.uid and pr.status = 'active'
    where public.can_view_u(rc.uid, l.id)
    group by rc.uid
  loop
    insert into public.job_log(kind, ref, day) values ('esc', r.uid, today) on conflict do nothing;
    get diagnostics n = row_count;
    if n = 1 then
      insert into public.notifications (user_id, project_id, kind, text)
      values (r.uid, null, 'eskalation',
              'Eskalation: ' || r.total || case when r.total = 1 then ' Aufgabe braucht' else ' Aufgaben brauchen' end ||
              ' Aufmerksamkeit (' || r.unowned || ' unbesetzt, ' || r.late || ' fällig oder überfällig).');
    end if;
  end loop;

  delete from public.job_log where day < today - 30;
end $$;
revoke all on function public.daily_jobs_notify() from public, anon, authenticated;

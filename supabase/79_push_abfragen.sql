-- 79_push_abfragen.sql  (M276 Leiser Push für neue Abfragen)
-- Täglich 18 Uhr (Berlin) höchstens ein Hinweis je Person: „Du hast 3 offene Abfragen.“
-- Nur an Personen mit eingeschaltetem Push, für die seit gestern 18 Uhr eine Abfrage dazukam, die noch offen ist
-- (selbst angelegte zählen nicht als neu). Gezählt werden alle offenen Abfragen, wie unter Neues:
-- Zu-/Absagen, Dienste, Umfragen, Besetzungen, Termin-Teilnahme und -Umfragen, Training/Auftritt.
-- Mitteilungsart 'umfrage' (seit M149 frei); send-push schickt sie leise. Voraussetzung: send-push neu veröffentlicht. Idempotent.

-- Offene Abfragen einer Person; Serien zählen einmal (neu = neuester Eintrag der Serie)
create or replace function public.offene_abfragen(p_user uuid)
returns table (art text, ref text, seit timestamptz, von uuid)
language sql stable security definer set search_path = public as $$
  with recursive h as (select (now() at time zone 'Europe/Berlin')::date as heute),
  baum as (
    select r.id, r.id as root, r.published_at as pub, r.modules,
           exists (select 1 from public.project_groups g join public.group_members m on m.group_id = g.group_id
                   where g.project_id = r.id and m.user_id = p_user)
           or exists (select 1 from public.project_members m where m.project_id = r.id and m.user_id = p_user) as dabei
    from public.projects r, h
    where r.parent_id is null and r.deleted_at is null and r.archived_at is null and r.published_at is not null
      and r.status <> 'erledigt' and (r.due_date is null or r.due_date > h.heute - 2)
    union all
    select p.id, b.root, b.pub, p.modules,
           b.dabei or exists (select 1 from public.project_members m where m.project_id = p.id and m.user_id = p_user)
    from baum b join public.projects p on p.parent_id = b.id, h
    where p.deleted_at is null and p.archived_at is null
      and p.status <> 'erledigt' and (p.due_date is null or p.due_date > h.heute - 2)
  ), x as (select * from baum where dabei),
  t as (
    select t.* from public.termine t, h
    where t.datum >= h.heute and public.termin_for(t.id, p_user)
      and not exists (select 1 from public.termin_unfollow f where f.termin_id = t.id and f.user_id = p_user)
  ), roh as (
    select 'rsvp' as art, x.id || '|' || case when q.datum is null then q.id::text else q.title end as ref,
           greatest(q.created_at, x.pub) as seit, q.created_by as von
    from x join public.rsvp_queries q on q.project_id = x.id, h
    where 'rsvp' = any (x.modules) and not q.closed and (q.datum is null or q.datum >= h.heute)
      and not exists (select 1 from public.rsvps a where a.query_id = q.id and a.user_id = p_user)
    union all
    select 'dienst', x.id || '|' || trim(s.title), greatest(s.created_at, x.pub), s.created_by
    from x join public.shifts s on s.project_id = x.id, h
    where 'shifts' = any (x.modules) and (s.datum is null or s.datum >= h.heute)
      and (select count(*) from public.shift_signups z where z.shift_id = s.id) < s.slots
      and not exists (select 1 from public.shift_signups z where z.shift_id = s.id and z.user_id = p_user)
      and not exists (select 1 from public.shift_nos z where z.shift_id = s.id and z.user_id = p_user)
    union all
    select 'umfrage', q.id::text, greatest(q.created_at, x.pub), q.created_by
    from x join public.polls q on q.project_id = x.id
    where (case when q.art = 'besetzung' then 'besetzung' else 'polls' end) = any (x.modules) and not q.closed
      and not exists (select 1 from public.poll_votes v where v.poll_id = q.id and v.user_id = p_user)
    union all
    select 'teilnahme', t.id::text, q.created_at, t.created_by
    from t join public.termin_teilnahme q on q.termin_id = t.id
    where not q.closed and not exists (select 1 from public.termin_zusagen a where a.termin_id = t.id and a.user_id = p_user)
    union all
    select 'termin', q.id::text, q.created_at, t.created_by
    from t join public.termin_polls q on q.termin_id = t.id
    where not q.closed and not exists (select 1 from public.termin_votes v where v.poll_id = q.id and v.user_id = p_user)
    union all
    select 'aktiv', a.id::text, a.created_at, a.created_by
    from public.aktiv_termine a join public.group_members m on m.group_id = a.group_id and m.user_id = p_user, h
    where a.datum >= h.heute and now() < public.aktiv_start(a.id) - interval '2 hours'
      and (a.serie_id is null or a.datum <= h.heute + 14)
      and not exists (select 1 from public.aktiv_antworten z where z.termin_id = a.id and z.user_id = p_user)
  )
  select roh.art, roh.ref, max(roh.seit), (array_agg(roh.von order by roh.seit desc))[1] from roh group by 1, 2
$$;
revoke all on function public.offene_abfragen(uuid) from public, anon, authenticated;

create or replace function public.abfragen_melden() returns integer
language plpgsql security definer set search_path = public as $$
declare
  ab timestamptz := (((now() at time zone 'Europe/Berlin')::date - 1) + time '18:00') at time zone 'Europe/Berlin';
  n integer;
begin
  insert into public.notifications (user_id, project_id, kind, title, text)
  select p.id, null, 'umfrage', 'Neue Abfragen',
         'Du hast ' || o.n || case when o.n = 1 then ' offene Abfrage.' else ' offene Abfragen.' end
  from public.profiles p
  cross join lateral (select count(*) as n, bool_or(a.seit > ab and a.von is distinct from p.id) as neu
                      from public.offene_abfragen(p.id) a) o
  where p.status = 'active' and o.neu
    and exists (select 1 from public.push_subscriptions s where s.user_id = p.id);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.abfragen_melden() from public, anon, authenticated;

-- „Test senden“ (M277): Hinweis an sich selbst, höchstens einer pro Minute. false = nichts geschickt
create or replace function public.push_test() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not exists (select 1 from public.push_subscriptions where user_id = auth.uid())
     or exists (select 1 from public.notifications where user_id = auth.uid() and kind = 'umfrage' and title = 'Test'
                and created_at > now() - interval '1 minute') then return false; end if;
  insert into public.notifications (user_id, project_id, kind, title, text)
  values (auth.uid(), null, 'umfrage', 'Test', 'So sieht ein Hinweis aus.');
  return true;
end $$;
revoke all on function public.push_test() from public, anon;
grant execute on function public.push_test() to authenticated;

-- 16 und 17 Uhr UTC, damit es im Sommer und Winter genau 18 Uhr in Berlin ist (gleicher Name überschreibt)
select cron.schedule('abfragen-melden', '0 16,17 * * *',
  $c$select public.abfragen_melden() where extract(hour from now() at time zone 'Europe/Berlin') = 18$c$);

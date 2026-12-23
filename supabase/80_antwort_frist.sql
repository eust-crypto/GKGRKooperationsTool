-- 80_antwort_frist.sql  (M280 Antwort-Frist bei Training und Auftritt, idempotent, ohne DROP; braucht 71 und 79)
--   aktiv_termine.frist_min  Antwort-Frist in Minuten vor Beginn (Standard 120 = wie bisher 2 Stunden)
-- Mitglieder stimmen bis zur Frist ab (PL jederzeit). Erinnerung 2 Std. vor Fristende an alle ohne Antwort,
-- in der Nachtruhe (21–8 Uhr) stattdessen um 20 Uhr am Abend davor.
-- VOR der neuen App-Version ausführen (die App schreibt frist_min).

alter table public.aktiv_termine add column if not exists frist_min integer not null default 120;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'aktiv_termine_frist_min_check') then
    alter table public.aktiv_termine add constraint aktiv_termine_frist_min_check check (frist_min between 0 and 86400);
  end if;
end $$;

-- Ende der Abstimmung als Zeitpunkt (Uhrzeiten gelten in Berlin)
create or replace function public.aktiv_frist(t uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  select (a.datum + a.beginn - make_interval(mins => a.frist_min)) at time zone 'Europe/Berlin' from public.aktiv_termine a where a.id = t
$$;
revoke all on function public.aktiv_frist(uuid) from anon, public;
grant execute on function public.aktiv_frist(uuid) to authenticated;

alter policy aka_write on public.aktiv_antworten
  using (public.aktiv_pl(public.aktiv_gid(termin_id))
         or (user_id = auth.uid() and now() < public.aktiv_frist(termin_id)))
  with check (public.aktiv_pl(public.aktiv_gid(termin_id))
         or (user_id = auth.uid() and status in ('ja','nein') and public.aktiv_mitglied(public.aktiv_gid(termin_id))
             and now() < public.aktiv_frist(termin_id)));
alter policy akg_write on public.aktiv_gruende
  using (public.aktiv_pl(public.aktiv_gid(termin_id))
         or (user_id = auth.uid() and now() < public.aktiv_frist(termin_id)))
  with check (public.aktiv_pl(public.aktiv_gid(termin_id))
         or (user_id = auth.uid() and now() < public.aktiv_frist(termin_id)));

-- Zeitpunkt der Erinnerung: 2 Std. vor Fristende, nachts 20 Uhr am Abend davor
create or replace function public.aktiv_erinnerung_um(p_datum date, p_beginn time, p_min integer) returns timestamptz
language plpgsql stable set search_path = public as $$
declare r timestamp := p_datum + p_beginn - make_interval(mins => p_min + 120); h int := extract(hour from r);
begin
  if h >= 21 then r := date_trunc('day', r) + interval '20 hours';
  elsif h < 8 then r := date_trunc('day', r) - interval '4 hours'; -- 20 Uhr am Vortag
  end if;
  return r at time zone 'Europe/Berlin';
end $$;
create or replace function public.aktiv_erinnerung_zeit(t uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  select public.aktiv_erinnerung_um(a.datum, a.beginn, a.frist_min) from public.aktiv_termine a where a.id = t
$$;
revoke all on function public.aktiv_erinnerung_um(date, time, integer), public.aktiv_erinnerung_zeit(uuid) from public, anon, authenticated;

-- Termin oder Frist nach hinten verschoben: neu erinnern, wenn der neue Zeitpunkt noch kommt
create or replace function public.aktiv_erinnert_neu() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.datum, new.beginn, new.frist_min) is distinct from (old.datum, old.beginn, old.frist_min)
     and public.aktiv_erinnerung_um(new.datum, new.beginn, new.frist_min) > now() then new.erinnert_at := null; end if;
  return new;
end $$;
revoke all on function public.aktiv_erinnert_neu() from public, anon, authenticated;
create or replace trigger aktiv_erinnert_neu before update of datum, beginn, frist_min on public.aktiv_termine
  for each row execute function public.aktiv_erinnert_neu();

-- „heute“, „morgen“ oder „am Do., 07.01.“
create or replace function public.aktiv_tag(d date) returns text
language sql stable set search_path = public as $$
  select case d - (now() at time zone 'Europe/Berlin')::date when 0 then 'heute' when 1 then 'morgen'
    else 'am ' || (array['So.','Mo.','Di.','Mi.','Do.','Fr.','Sa.'])[extract(dow from d)::int + 1] || ', ' || to_char(d, 'DD.MM.') end
$$;
revoke all on function public.aktiv_tag(date) from public, anon, authenticated;

create or replace function public.aktiv_erinnern() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  with due as (
    update public.aktiv_termine a set erinnert_at = now()
    where a.erinnert_at is null
      and now() >= public.aktiv_erinnerung_zeit(a.id)
      and now() < public.aktiv_frist(a.id)
    returning a.id, a.group_id, a.typ, a.titel, a.datum, a.beginn, a.datum + a.beginn - make_interval(mins => a.frist_min) as frist
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select m.user_id, null, 'erinnerung',
         'Bitte zu- oder absagen: ' || coalesce(d.titel, case d.typ when 'auftritt' then 'Auftritt' else 'Training' end)
         || ' ' || public.aktiv_tag(d.datum) || ' um ' || to_char(d.beginn, 'HH24:MI') || ' Uhr. Antwort möglich bis '
         || regexp_replace(public.aktiv_tag(d.frist::date), '^am ', '') || ', ' || to_char(d.frist, 'HH24:MI') || ' Uhr.'
  from due d join public.group_members m on m.group_id = d.group_id
  join public.profiles p on p.id = m.user_id and p.status = 'active'
  where not exists (select 1 from public.aktiv_antworten x where x.termin_id = d.id and x.user_id = m.user_id);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.aktiv_erinnern() from public, anon, authenticated;

-- Leiser Push „Neue Abfragen“ (SQL 79): Training/Auftritt nur, solange die Frist läuft; sonst unverändert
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
    where a.datum >= h.heute and now() < public.aktiv_frist(a.id)
      and (a.serie_id is null or a.datum <= h.heute + 14)
      and not exists (select 1 from public.aktiv_antworten z where z.termin_id = a.id and z.user_id = p_user)
  )
  select roh.art, roh.ref, max(roh.seit), (array_agg(roh.von order by roh.seit desc))[1] from roh group by 1, 2
$$;
revoke all on function public.offene_abfragen(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';

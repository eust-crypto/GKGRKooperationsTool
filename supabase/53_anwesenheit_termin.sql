-- 53_anwesenheit_termin.sql  (M150, idempotent)
-- Anwesenheits-Abfragen bekommen ein eigenes Datum und eine Beginn-Uhrzeit (beide optional).
-- Ohne Datum gilt wie bisher der Termin des Projekts. Das Datum darf vor dem Projekt liegen (Vorgespräche).
-- Lesen/Schreiben laufen über die bestehenden Richtlinien von rsvp_queries. Keine neuen Pushs.
alter table public.rsvp_queries add column if not exists datum date;
alter table public.rsvp_queries add column if not exists zeit text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'rsvp_queries_zeit_chk') then
    alter table public.rsvp_queries add constraint rsvp_queries_zeit_chk check (zeit is null or zeit ~ '^[0-2][0-9]:[0-5][0-9]$');
  end if;
end $$;

-- Alte Serien: Datum stand im Titel („Überschrift · Mi., 14.01.“ oder „… · Mi., 14.01.2027“).
-- Einmalig ins Datumsfeld übernehmen und aus dem Titel entfernen.
with s as (
  select id,
         substring(title from '^(.*) · (?:Mo|Di|Mi|Do|Fr|Sa|So)\., \d\d\.\d\d\.(?:\d{4})?$') as t,
         substring(title from ' · (?:Mo|Di|Mi|Do|Fr|Sa|So)\., (\d\d)\.\d\d\.(?:\d{4})?$')::int as d,
         substring(title from ' · (?:Mo|Di|Mi|Do|Fr|Sa|So)\., \d\d\.(\d\d)\.(?:\d{4})?$')::int as m,
         substring(title from ' · (?:Mo|Di|Mi|Do|Fr|Sa|So)\., \d\d\.\d\d\.(\d{4})$')::int as y,
         created_at
  from public.rsvp_queries
  where datum is null and title ~ ' · (Mo|Di|Mi|Do|Fr|Sa|So)\., \d\d\.\d\d\.(\d{4})?$'
), z as (
  select id, t,
         case when y is not null then make_date(y, m, d)
              when make_date(extract(year from created_at)::int, m, d) < (created_at::date - 180)
                then make_date(extract(year from created_at)::int + 1, m, d)
              else make_date(extract(year from created_at)::int, m, d) end as dt
  from s
)
update public.rsvp_queries q set datum = z.dt, title = z.t from z where q.id = z.id;

notify pgrst, 'reload schema';

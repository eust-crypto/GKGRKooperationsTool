-- 83_gruppe_frist.sql  (M290 Antwort-Frist je Gruppe, idempotent, ohne DROP; braucht 71 und 80)
--   groups.aktiv_frist_min  Vorgabe für „Antwort bis“ in Minuten vor Beginn (Standard 120 = 2 Stunden)
-- Nur Vorbelegung für neue Trainings und Auftritte, schon angelegte Termine behalten aktiv_termine.frist_min.
-- VOR der neuen App-Version ausführen (die App schreibt aktiv_frist_min).

alter table public.groups add column if not exists aktiv_frist_min integer not null default 120;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'groups_aktiv_frist_min_check') then
    alter table public.groups add constraint groups_aktiv_frist_min_check check (aktiv_frist_min between 0 and 86400);
  end if;
end $$;

notify pgrst, 'reload schema';

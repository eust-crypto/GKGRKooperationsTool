-- KooperationsTool 2.37.0, Skript 30: Reihenfolge für Schichtpläne und Umfragen
-- Voraussetzung: Skript 29 ist ausgeführt.
-- Dienste (Schichtplan) und Umfragen bekommen eine Sortierspalte, damit sie wie Aufgaben verschoben werden können.
-- Die bisherige Reihenfolge bleibt erhalten: Dienste nach Anlage (älteste zuerst), Umfragen neueste zuerst.

alter table public.shifts add column if not exists sort int not null default 0;
alter table public.polls  add column if not exists sort int not null default 0;

update public.shifts s set sort = x.rn * 10
  from (select id, row_number() over (partition by project_id order by created_at asc) rn from public.shifts) x
 where x.id = s.id and s.sort = 0;
update public.polls p set sort = x.rn * 10
  from (select id, row_number() over (partition by project_id order by created_at desc) rn from public.polls) x
 where x.id = p.id and p.sort = 0;

update public.app_meta set value = '2.19.0' where key = 'schema_version';

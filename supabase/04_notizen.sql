-- ============================================================
-- Änderung: Notizfeld für jeden Eintrag (Veranstaltung, Aufgabe, Mikroaufgabe, ...).
-- Im SQL Editor ausführen, BEVOR die neue App hochgeladen wird. Vorhandene Daten bleiben unverändert.
-- ============================================================
alter table public.projects add column if not exists notes text not null default '';

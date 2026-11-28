-- KooperationsTool, Skript 8: Der Ersteller einer Veranstaltung wird nicht mehr automatisch Leitung.
-- Bestehende Leitungen bleiben erhalten. Wer Mitteilungen will, nutzt den Knopf "Folgen".
drop trigger if exists projects_after_insert on public.projects;

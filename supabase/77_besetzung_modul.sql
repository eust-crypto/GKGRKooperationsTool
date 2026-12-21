-- 77 Besetzung als Projekt-Modul erlauben (Fix zu 3.3.0 / M268, 21.12.2026)
-- SQL 76 hat 'besetzung' nicht in projects_modules_check aufgenommen → „Neue Veranstaltung“
-- mit Modul Besetzung scheiterte (violates check constraint). Idempotent.
alter table public.projects drop constraint if exists projects_modules_check;
alter table public.projects add constraint projects_modules_check
  check (modules <@ array['chat','rsvp','shifts','checks','polls','feedback','ttasks','besetzung']);

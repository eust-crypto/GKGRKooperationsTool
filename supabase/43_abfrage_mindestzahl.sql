-- 43 (M100): Zu-/Absage-Abfragen bekommen eine Mindestzahl an Zusagen. Idempotent.
-- max_nein bleibt als Spalte bestehen (die App setzt sie beim Speichern auf leer), damit nichts verloren geht.
alter table public.rsvp_queries add column if not exists min_ja int check (min_ja is null or min_ja > 0);

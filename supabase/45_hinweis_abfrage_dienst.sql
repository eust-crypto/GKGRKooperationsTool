-- 45 (M125): Hinweis vom Ersteller je Anwesenheits-Abfrage und je Dienst. Idempotent.
-- Lesen/Schreiben laufen über die bestehenden Richtlinien von rsvp_queries und shifts.
alter table public.rsvp_queries add column if not exists note text check (note is null or char_length(note) <= 300);
alter table public.shifts       add column if not exists note text check (note is null or char_length(note) <= 300);
notify pgrst, 'reload schema';

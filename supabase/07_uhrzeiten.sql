-- KooperationsTool, Skript 7: optionale Start- und Endzeit je Eintrag.
alter table public.projects
  add column if not exists start_time time,
  add column if not exists end_time time;

-- M202 Termin-Wiederholung: Termine einer Serie gehören über serie_id zusammen (idempotent)
alter table public.termine add column if not exists serie_id uuid;
create index if not exists termine_serie_idx on public.termine(serie_id) where serie_id is not null;
notify pgrst, 'reload schema';

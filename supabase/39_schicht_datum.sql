-- 2.48: Dienste bekommen genau ein Datum (Beginn/Ende stehen in der Spalte zeit)
alter table public.shifts add column if not exists datum date;

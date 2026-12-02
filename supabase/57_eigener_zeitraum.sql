-- Version 2.76.0 (M158): Unterprojekte können statt eines Abstands zur Veranstaltung einen eigenen Zeitraum haben
-- (Beginn und Ende als festes Datum, beide optional). Ein eigener Zeitraum wandert nicht mit, wenn die Veranstaltung
-- verschoben wird. Bestehende Unterprojekte bleiben beim Abstand. Idempotent.
alter table public.projects add column if not exists own_range boolean not null default false;

create or replace function public.derive_due_date() returns trigger
language plpgsql security definer set search_path = public as $$
declare ref date; own date;
begin
  if new.parent_id is null then new.due_offset := null; new.own_range := false; return new; end if;
  if new.own_range then new.due_offset := null; return new; end if;           -- M158: eigener Zeitraum, nichts umrechnen
  select coalesce(start_date, due_date) into ref from public.projects where id = new.root_id;
  own := coalesce(new.due_date, new.start_date);
  if tg_op = 'UPDATE' and old.own_range and not new.own_range then           -- zurück auf Abstand: Ende als Abstand übernehmen
    new.start_date := null;
    if ref is not null and new.due_date is not null and new.due_offset is null then new.due_offset := new.due_date - ref; end if;
  elsif tg_op = 'UPDATE' and new.due_offset is null and old.due_offset is not null
     and new.due_date is not distinct from old.due_date and new.start_date is not distinct from old.start_date then
    new.due_date := null; new.start_date := null; return new;                -- Abstand bewusst gelöscht
  elsif tg_op = 'UPDATE' and new.due_offset is not distinct from old.due_offset
     and (new.due_date is distinct from old.due_date or new.start_date is distinct from old.start_date) and ref is not null and own is not null then
    new.due_offset := own - ref;                                              -- altes Datum geschrieben: in Abstand umrechnen
  elsif tg_op = 'INSERT' and new.due_offset is null and ref is not null and own is not null then
    new.due_offset := own - ref;
  end if;
  if new.due_offset is not null and ref is not null then
    new.due_date := ref + new.due_offset; new.start_date := null;
  end if;
  return new;
end $$;

create or replace function public.rederive_children() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.parent_id is null and (new.start_date is distinct from old.start_date or new.due_date is distinct from old.due_date) then
    update public.projects c
       set due_offset = coalesce(c.due_offset, coalesce(c.due_date, c.start_date) - coalesce(new.start_date, new.due_date))
     where c.root_id = new.id and c.parent_id is not null and not c.own_range
       and (c.due_offset is not null or c.due_date is not null or c.start_date is not null);
  end if;
  return null;
end $$;

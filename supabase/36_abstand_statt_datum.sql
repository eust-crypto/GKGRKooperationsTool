-- Version 2.42.0: Unteraufgaben (ab Ebene 2) haben kein eigenes Datum mehr, sondern einen Abstand in Tagen
-- zum Starttermin der Veranstaltung (negativ = vorher). due_date wird daraus berechnet und bleibt so überall nutzbar
-- (Kalender, Eskalation, Erinnerungen). Ändert sich der Starttermin der Veranstaltung, ziehen alle Unteraufgaben mit.
alter table public.projects add column if not exists due_offset integer;

create or replace function public.derive_due_date() returns trigger
language plpgsql security definer set search_path = public as $$
declare ref date; own date;
begin
  if new.parent_id is null then new.due_offset := null; return new; end if;
  select coalesce(start_date, due_date) into ref from public.projects where id = new.root_id;
  own := coalesce(new.due_date, new.start_date);
  if tg_op = 'UPDATE' and new.due_offset is null and old.due_offset is not null
     and new.due_date is not distinct from old.due_date and new.start_date is not distinct from old.start_date then
    new.due_date := null; new.start_date := null; return new;                -- Abstand bewusst gelöscht
  end if;
  if tg_op = 'UPDATE' and new.due_offset is not distinct from old.due_offset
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
drop trigger if exists a_z_derive_dates on public.projects;
create trigger a_z_derive_dates before insert or update on public.projects
  for each row execute function public.derive_due_date();

create or replace function public.rederive_children() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.parent_id is null and (new.start_date is distinct from old.start_date or new.due_date is distinct from old.due_date) then
    update public.projects c
       set due_offset = coalesce(c.due_offset, coalesce(c.due_date, c.start_date) - coalesce(new.start_date, new.due_date))
     where c.root_id = new.id and c.parent_id is not null
       and (c.due_offset is not null or c.due_date is not null or c.start_date is not null);
  end if;
  return null;
end $$;
drop trigger if exists z_rederive_children on public.projects;
create trigger z_rederive_children after update on public.projects
  for each row execute function public.rederive_children();

-- Bestand: vorhandene Daten in Abstände umrechnen
update public.projects p
   set due_offset = coalesce(p.due_date, p.start_date) - coalesce(r.start_date, r.due_date)
  from public.projects r
 where r.id = p.root_id and p.parent_id is not null and p.due_offset is null
   and coalesce(p.due_date, p.start_date) is not null and coalesce(r.start_date, r.due_date) is not null;

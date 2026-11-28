-- Version 2.43.0: Projekte haben keine Uhrzeiten mehr. Vorhandene Start- und Endzeiten werden gelöscht,
-- ein Trigger hält die Spalten leer (auch für ältere App-Stände).
create or replace function public.clear_project_times() returns trigger
language plpgsql as $$
begin
  new.start_time := null; new.end_time := null; return new;
end $$;
drop trigger if exists a_z_clear_times on public.projects;
create trigger a_z_clear_times before insert or update on public.projects
  for each row execute function public.clear_project_times();
update public.projects set start_time = null, end_time = null where start_time is not null or end_time is not null;

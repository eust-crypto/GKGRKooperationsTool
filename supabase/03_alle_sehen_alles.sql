-- ============================================================
-- Änderung: Alle freigegebenen Mitglieder sehen alle Projekte, Chats und Dateien.
-- Umbenennen und Löschen dürfen Admins und die Person, die den Eintrag angelegt hat.
-- Mitteilungen bekommen weiterhin nur die Personen, die im Projekt eingetragen sind.
-- Im SQL Editor ausführen. Vorhandene Daten bleiben unverändert.
-- ============================================================

-- Zugriff = freigegebenes Mitglied (gilt für Projekte, Zuordnungen, Chat und Dateien)
create or replace function public.has_access(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active()
$$;

-- Umbenennen nur für Admins oder den Ersteller (Status, Termine und Zuordnungen bleiben für alle änderbar)
create function public.guard_project() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and new.title is distinct from old.title
     and not (public.is_admin() or old.created_by = auth.uid()) then
    raise exception 'Nur Admins oder die Person, die den Eintrag angelegt hat, dürfen ihn umbenennen';
  end if;
  return new;
end $$;

create trigger guard_project_update
  before update on public.projects
  for each row execute function public.guard_project();

-- Version 2.3.0: Status eines Eintrags ändern nur Verantwortliche des Eintrags, Leitung der Veranstaltung und Admin
-- Voraussetzung: 09 bis 11 sind gelaufen. Kann mehrfach ausgeführt werden.
create or replace function public.guard_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare lead boolean;
begin
  if auth.uid() is null then return new; end if;
  if (select r.archived_at from public.projects r where r.id = old.root_id) is not null
     and new.archived_at is not distinct from old.archived_at
     and new.deleted_at is not distinct from old.deleted_at then
    raise exception 'Archivierte Projekte sind nur lesbar';
  end if;
  lead := public.is_leitung(old.root_id);
  if new.status is distinct from old.status and not (
       lead or (public.my_role() <> 'gast' and exists (
         select 1 from public.project_members m
         where m.project_id = old.id and m.user_id = auth.uid() and m.role = 'verantwortlich'))) then
    raise exception 'Den Status ändern nur die Verantwortlichen dieses Eintrags und die Leitung';
  end if;
  if new.title is distinct from old.title and not (public.my_role() = 'admin' or old.created_by = auth.uid() or lead) then
    raise exception 'Umbenennen darf nur der Ersteller, die Leitung oder ein Admin';
  end if;
  if old.parent_id is null then
    if (new.visibility is distinct from old.visibility or new.archived_at is distinct from old.archived_at)
       and not lead then
      raise exception 'Sichtbarkeit und Archiv ändert nur die Leitung';
    end if;
  else
    if new.visibility is distinct from old.visibility then new.visibility := old.visibility; end if;
    if new.archived_at is distinct from old.archived_at then new.archived_at := old.archived_at; end if;
  end if;
  if new.deleted_at is distinct from old.deleted_at
     and not (lead or old.created_by = auth.uid() or public.my_role() = 'admin') then
    raise exception 'Löschen und Wiederherstellen darf nur Ersteller, Leitung oder Admin';
  end if;
  return new;
end $$;
update public.app_meta set value = '2.3.0' where key = 'schema_version';

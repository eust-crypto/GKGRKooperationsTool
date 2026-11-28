-- KooperationsTool 2.32.0, Skript 27: Mitglieder löschen (Admin und Vorstand)
-- Voraussetzung: Skript 26 ist ausgeführt.
-- Löscht Konto, E-Mail, Zuordnungen, Zusagen, Schichten, Stimmen, Gruppenzugehörigkeit,
-- Hinweise und Chat-Nachrichten der Person. Von ihr angelegte Veranstaltungen bleiben erhalten
-- und gehören danach der Person, die löscht. Admins darf nur ein Admin löschen, der letzte Admin
-- und das eigene Konto sind geschützt.

create or replace function public.guard_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare lead boolean;
begin
  if auth.uid() is null or current_setting('app.member_delete', true) = '1' then return new; end if;
  if (select r.archived_at from public.projects r where r.id = old.root_id) is not null
     and new.archived_at is not distinct from old.archived_at
     and new.deleted_at is not distinct from old.deleted_at then
    raise exception 'Archivierte Projekte sind nur lesbar';
  end if;
  lead := public.is_leitung(old.root_id);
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

create or replace function public.delete_member(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me text := public.my_role(); tr text;
begin
  if auth.uid() is null or me is null or me not in ('admin','vorstand') then
    raise exception 'Mitglieder löschen darf nur ein Admin oder Vorstand';
  end if;
  if target = auth.uid() then
    raise exception 'Das eigene Konto lässt sich hier nicht löschen';
  end if;
  select role into tr from public.profiles where id = target;
  if not found then raise exception 'Mitglied nicht gefunden'; end if;
  if tr = 'admin' and me <> 'admin' then
    raise exception 'Einen Admin darf nur ein Admin löschen';
  end if;
  if tr = 'admin' and not exists (select 1 from public.profiles x
       where x.id <> target and x.role = 'admin' and x.status = 'active') then
    raise exception 'Es muss mindestens ein aktiver Admin bleiben';
  end if;
  perform set_config('app.member_delete', '1', true);
  perform set_config('kt.sync', '1', true);
  update public.projects set created_by = auth.uid() where created_by = target;
  delete from public.messages where user_id = target;
  delete from auth.users where id = target;
end $$;
revoke all on function public.delete_member(uuid) from public, anon;
grant execute on function public.delete_member(uuid) to authenticated;

update public.app_meta set value = '2.17.0' where key = 'schema_version';

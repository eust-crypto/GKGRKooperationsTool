-- 60_rechte_soll.sql  (M168 Rechte nach Matrix, idempotent)
-- Setzt die Rechte-Matrix (Soll) vom 03.12.2026 um:
--  1 Andere als verantwortlich/Mitglied eintragen: nur Verwalter (may_manage) oder Leitung; sich selbst darf jeder.
--  2 Aufgaben mit Termin anlegen/ändern/löschen: nur may_manage. Verantwortliche der Ebene dürfen nur abhaken.
--  3 Fremde Notizen ändern: auch Verwalter.
--  4 Andere aus einem Dienst austragen: auch Verwalter.
--  5 Fremde Chat-Nachrichten löschen: auch Verwalter.
--  6 Antwortmöglichkeiten einer Umfrage: alle, die die Umfrage verwalten.
--  7 Checklisten-Haken eines anderen entfernen: auch Verwalter.
--  8 Gruppen: Projektleiter verwalten nur selbst angelegte Gruppen (neue Spalte groups.created_by).

-- 1 Personen eintragen
create or replace function public.member_ok(pid uuid, r text, target uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_edit(pid) and (
    public.is_leitung((select root_id from public.projects where id = pid))
    or (r <> 'leitung' and (public.may_manage(pid) or target = auth.uid())))
$$;

-- 2 Aufgaben mit Termin
create or replace function public.ta_mgr(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_edit(pid) and public.may_manage(pid)
$$;
drop policy if exists ta_update on public.termin_aufgaben;
create policy ta_update on public.termin_aufgaben for update
  using (public.ta_mgr(project_id) or (public.can_interact(project_id) and public.is_owner(project_id)))
  with check (public.ta_mgr(project_id) or (public.can_interact(project_id) and public.is_owner(project_id)));
create or replace function public.ta_guard_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.ta_mgr(old.project_id) then return new; end if;
  -- Verantwortliche der Ebene: nur den Haken setzen oder entfernen
  if (to_jsonb(new) - array['done','done_by','done_at','updated_at']) is distinct from
     (to_jsonb(old) - array['done','done_by','done_at','updated_at']) then
    raise exception 'Ändern dürfen hier nur die Verantwortlichen darüber. Du kannst nur abhaken.';
  end if;
  return new;
end $$;
drop trigger if exists ta_guard_owner on public.termin_aufgaben;
create trigger ta_guard_owner before update on public.termin_aufgaben
  for each row execute function public.ta_guard_owner();

-- 3 Notizen
drop policy if exists pnotes_update on public.project_notes;
create policy pnotes_update on public.project_notes for update
  using (public.can_interact(project_id) and (user_id = auth.uid() or public.may_manage(project_id)))
  with check (public.can_interact(project_id) and (user_id = auth.uid() or public.may_manage(project_id)));

-- 4 Dienste
drop policy if exists signups_delete on public.shift_signups;
create policy signups_delete on public.shift_signups for delete
  using (user_id = auth.uid() or exists (select 1 from public.shifts s
         where s.id = shift_signups.shift_id and public.can_edit(s.project_id) and public.may_manage(s.project_id)));

-- 5 Chat
drop policy if exists messages_delete on public.messages;
create policy messages_delete on public.messages for delete
  using (user_id = auth.uid() or (public.can_view(project_id) and public.may_manage(project_id)));

-- 6 Umfrage-Antworten
drop policy if exists popt_insert on public.poll_options;
create policy popt_insert on public.poll_options for insert
  with check (exists (select 1 from public.polls p where p.id = poll_options.poll_id
              and public.can_edit(p.project_id) and (p.created_by = auth.uid() or public.may_manage(p.project_id))));

-- 7 Checklisten-Haken
create or replace function public.checklist_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.list_id is not null then new.list_id := old.list_id; end if;
  new.project_id := old.project_id;
  if new.done and not old.done then
    new.done_by := auth.uid(); new.done_at := now();
  elsif old.done and not new.done then
    if old.done_by is distinct from auth.uid() and not public.may_manage(old.project_id) then
      raise exception 'Den Haken darf nur entfernen, wer ihn gesetzt hat.';
    end if;
    new.done_by := null; new.done_at := null;
  elsif new.done and old.done then
    new.done_by := old.done_by; new.done_at := old.done_at;
  end if;
  return new;
end $$;

-- 8 Gruppen
alter table public.groups add column if not exists created_by uuid default auth.uid()
  references public.profiles(id) on delete set null;
drop policy if exists groups_write on public.groups;
drop policy if exists groups_insert on public.groups;
drop policy if exists groups_update on public.groups;
drop policy if exists groups_delete on public.groups;
create policy groups_insert on public.groups for insert
  with check (public.my_role() in ('admin','vorstand','projektleiter') and created_by = auth.uid());
create policy groups_update on public.groups for update
  using (public.my_role() in ('admin','vorstand') or (public.my_role() = 'projektleiter' and created_by = auth.uid()))
  with check (public.my_role() in ('admin','vorstand') or (public.my_role() = 'projektleiter' and created_by = auth.uid()));
create policy groups_delete on public.groups for delete
  using (public.my_role() in ('admin','vorstand') or (public.my_role() = 'projektleiter' and created_by = auth.uid()));
drop policy if exists gmembers_write on public.group_members;
create policy gmembers_write on public.group_members for all
  using (public.my_role() in ('admin','vorstand') or (public.my_role() = 'projektleiter' and exists (
         select 1 from public.groups g where g.id = group_members.group_id and g.created_by = auth.uid())))
  with check (public.my_role() in ('admin','vorstand') or (public.my_role() = 'projektleiter' and exists (
         select 1 from public.groups g where g.id = group_members.group_id and g.created_by = auth.uid())));

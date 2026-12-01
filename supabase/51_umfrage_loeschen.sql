-- 51 (M148): Projekt-Umfragen löschen, schließen, sortieren
-- dürfen Ersteller, Projektleitung der Veranstaltung, Vorstand und Admin.
-- Stimmen und Antworten werden per ON DELETE CASCADE mitgelöscht. Idempotent.

drop policy if exists polls_update on public.polls;
create policy polls_update on public.polls for update to authenticated
  using (public.can_edit(project_id) and (
    created_by = auth.uid()
    or public.my_role() in ('admin','vorstand')
    or public.is_leitung((select p.root_id from public.projects p where p.id = polls.project_id))))
  with check (public.can_edit(project_id));

drop policy if exists polls_delete on public.polls;
create policy polls_delete on public.polls for delete to authenticated
  using (public.can_edit(project_id) and (
    created_by = auth.uid()
    or public.my_role() in ('admin','vorstand')
    or public.is_leitung((select p.root_id from public.projects p where p.id = polls.project_id))));

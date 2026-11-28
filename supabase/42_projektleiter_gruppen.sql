-- 42 (M95): Projektleiter dürfen Gruppen anlegen, ändern, löschen und Mitglieder zuordnen – wie Admin und Vorstand.
-- Idempotent: ersetzt nur die beiden Schreib-Policies. Die Schutzregeln für die Gruppe „Alle“ (Trigger aus 11) bleiben.
drop policy if exists groups_write on public.groups;
create policy groups_write on public.groups for all to authenticated
  using (public.my_role() in ('admin','vorstand','projektleiter'))
  with check (public.my_role() in ('admin','vorstand','projektleiter'));

drop policy if exists gmembers_write on public.group_members;
create policy gmembers_write on public.group_members for all to authenticated
  using (public.my_role() in ('admin','vorstand','projektleiter'))
  with check (public.my_role() in ('admin','vorstand','projektleiter'));

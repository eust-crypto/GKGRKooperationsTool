-- 68_pl_alle_gruppen.sql  (M204 PL sehen alle Gruppen, idempotent, setzt 63 voraus)
-- Projektleiter sehen alle Gruppen wie der Admin: Namen (Auswahl bei Termin, Projekt, Veranstaltung)
-- und Mitgliederlisten. Bearbeiten bleibt nach Rechte-Matrix. Mitglieder unverändert.

create or replace function public.is_pl() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'projektleiter' and status = 'active')
$$;
revoke all on function public.is_pl() from anon, public;
grant execute on function public.is_pl() to authenticated;

create or replace function public.sees_group(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and (
    public.is_admin() or public.is_pl()
    or exists (select 1 from public.group_members m where m.group_id = g and m.user_id = auth.uid())
    or exists (select 1 from public.groups x where x.id = g
               and (x.created_by = auth.uid() or x.is_all))
    or exists (select 1 from public.project_groups pg
                 join public.project_members pm on pm.project_id = pg.project_id
                where pg.group_id = g and pm.user_id = auth.uid() and pm.role = 'leitung'))
$$;

create or replace function public.sees_group_list(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and (
    public.is_admin() or public.is_pl()
    or exists (select 1 from public.group_members m where m.group_id = g and m.user_id = auth.uid())
    or exists (select 1 from public.groups x where x.id = g and x.created_by = auth.uid()))
$$;

-- M173 Rolle Gast entfällt (2.84.0)
-- Rollen nur noch admin, projektleiter, mitglied. Spalte gast_bis bleibt, wird nicht mehr genutzt.
-- Zusätzliche Bedingung, nur anlegen, wenn sie fehlt (idempotent, kein DROP).
do $$ begin
  if exists (select 1 from public.profiles where role not in ('admin','projektleiter','mitglied')) then
    raise exception 'Es gibt noch Konten mit anderer Rolle (z. B. gast). Bitte erst umstellen.';
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_ohne_gast') then
    alter table public.profiles add constraint profiles_role_ohne_gast
      check (role = any (array['admin','projektleiter','mitglied']));
  end if;
end $$;
notify pgrst, 'reload schema';

-- 85 (M303): Termine auch für einzelne Personen, gemischt mit Gruppen. ENTWURF, noch nicht live.
-- Vor der App-Version ausführen. Idempotent, ohne DROP. Voraussetzung: SQL 46, 62, 66.
-- termin_personen        einzeln gewählte Personen je Termin
-- termine.nur_auswahl    true = nur gewählte Gruppen/Personen. Verhindert, dass ein Termin für alle sichtbar wird,
--                        wenn die letzte gewählte Gruppe oder das letzte gewählte Konto gelöscht wird.

create table if not exists public.termin_personen (
  termin_id uuid not null references public.termine(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  primary key (termin_id, user_id)
);
create index if not exists termin_personen_user on public.termin_personen (user_id);
alter table public.termin_personen enable row level security;
revoke all on public.termin_personen from anon;
grant select, insert, update, delete on public.termin_personen to authenticated;

alter table public.termine add column if not exists nur_auswahl boolean not null default false;
-- Vorhandene Termine bleiben unverändert; die App setzt das Feld beim Speichern.

-- Ist der Termin für diese Person bestimmt? Gilt damit auch für Umfragen, Teilnahme, Besetzung,
-- Einteilen, Erinnerung am Vortag und Push, die alle termin_for() benutzen.
create or replace function public.termin_for(t uuid, u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = u and p.status = 'active' and p.role <> 'gast')
     and (
       exists (select 1 from public.termin_personen x where x.termin_id = t and x.user_id = u)
       or exists (select 1 from public.termin_groups g join public.group_members m on m.group_id = g.group_id
                  where g.termin_id = t and m.user_id = u)
       or (    not exists (select 1 from public.termin_groups   g where g.termin_id = t)
           and not exists (select 1 from public.termin_personen x where x.termin_id = t)
           and not coalesce((select z.nur_auswahl from public.termine z where z.id = t), false))
     )
$$;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='termin_personen' and policyname='tpers_select') then
    create policy tpers_select on public.termin_personen for select to authenticated using (public.termin_sees(termin_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='termin_personen' and policyname='tpers_write') then
    create policy tpers_write on public.termin_personen for all to authenticated
      using (public.termin_edit(termin_id)) with check (public.termin_edit(termin_id));
  end if;
  if exists (select 1 from pg_publication where pubname='supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='termin_personen') then
    alter publication supabase_realtime add table public.termin_personen;
  end if;
end $$;

notify pgrst, 'reload schema';

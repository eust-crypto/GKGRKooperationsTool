-- 69_elferrat_info.sql  (M206 Elferrat-Kleiderordnung, idempotent, ohne DROP)
-- Zusatz zum Vereinstermin, nur für die Gruppe „Elferrat“: Kleiderordnung (Zivil, Ornat, Schild,
-- Einfachwahl, optional) und ein freier Hinweis. Eigene Tabelle, damit der Sichtschutz in der
-- Datenbank greift: Andere Gruppen am selben Termin sehen den Termin, aber diese Zeile nicht.
-- Lesen: Elferratsmitglieder, die den Termin sehen, und wer den Termin bearbeiten darf (für das Formular).
-- Schreiben: wer den Termin bearbeiten darf (termin_edit).

create table if not exists public.termin_elferrat (
  termin_id  uuid primary key references public.termine(id) on delete cascade,
  kleidung   text check (kleidung is null or kleidung in ('zivil','ornat','schild')),
  notiz      text check (notiz is null or char_length(notiz) <= 300),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);
alter table public.termin_elferrat enable row level security;
grant select, insert, update, delete on public.termin_elferrat to authenticated;

-- Gehört der angemeldete Nutzer zur Gruppe „Elferrat“? (Name ohne Groß/Klein, aktive Nutzer)
create or replace function public.is_elferrat() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
     and exists (select 1 from public.group_members m join public.groups g on g.id = m.group_id
                 where m.user_id = auth.uid() and lower(trim(g.name)) = 'elferrat')
$$;
revoke all on function public.is_elferrat() from anon, public;
grant execute on function public.is_elferrat() to authenticated;

do $$ begin if not exists (select 1 from pg_policies where tablename='termin_elferrat' and policyname='telf_select') then
create policy telf_select on public.termin_elferrat for select to authenticated
  using (public.termin_sees(termin_id) and (public.is_elferrat() or public.termin_edit(termin_id)));
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename='termin_elferrat' and policyname='telf_write') then
create policy telf_write on public.termin_elferrat for all to authenticated
  using (public.termin_edit(termin_id)) with check (public.termin_edit(termin_id));
end if; end $$;

-- Realtime wie die übrigen Termin-Tabellen (RLS gilt auch dort)
do $$ begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='termin_elferrat') then
    alter publication supabase_realtime add table public.termin_elferrat;
  end if;
end $$;

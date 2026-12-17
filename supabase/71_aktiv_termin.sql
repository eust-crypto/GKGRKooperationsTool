-- 71_aktiv_termin.sql  (M236 AktivTermin: Training/Auftritt, idempotent, ohne DROP)
-- Eigene Tabellen neben den Vereinsterminen (die bleiben unberührt):
--   groups.aktiv            Eigenschaft der Gruppe („AktivTermin“)
--   aktiv_rollen            Instrumente/Rollen je Gruppe (legt die Projektleitung an)
--   aktiv_mitrolle          Instrument je Mitglied (wählt das Mitglied im Konto)
--   aktiv_termine           Training oder Auftritt für genau eine Aktiv-Gruppe
--   aktiv_antworten         ja / nein (entschuldigt) / unent (unentschuldigt, nur PL)
--   aktiv_gruende           Grund einer Absage: lesen nur die Person selbst, PL der Gruppe, Admin
-- Regeln: Abstimmen bis 2 Std. vor Beginn (PL jederzeit). Erinnerung 4 Std. vor Beginn an alle ohne Antwort,
-- fällt sie in die Nachtruhe (21–8 Uhr), kommt sie um 20 Uhr am Abend davor.

alter table public.groups add column if not exists aktiv boolean not null default false;

-- PL einer Aktiv-Gruppe: Admin oder aktiver Projektleiter, der Mitglied der Gruppe ist
create or replace function public.aktiv_pl(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or (public.is_pl() and exists (select 1 from public.group_members m where m.group_id = g and m.user_id = auth.uid()))
$$;
revoke all on function public.aktiv_pl(uuid) from anon, public;
grant execute on function public.aktiv_pl(uuid) to authenticated;

create or replace function public.aktiv_mitglied(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and exists (select 1 from public.group_members m where m.group_id = g and m.user_id = auth.uid())
$$;
revoke all on function public.aktiv_mitglied(uuid) from anon, public;
grant execute on function public.aktiv_mitglied(uuid) to authenticated;

create table if not exists public.aktiv_rollen (
  id       uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 40),
  sort     integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.aktiv_mitrolle (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  rolle_id uuid not null references public.aktiv_rollen(id) on delete cascade,
  primary key (group_id, user_id)
);
create table if not exists public.aktiv_termine (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups(id) on delete cascade,
  typ        text not null default 'training' check (typ in ('training','auftritt')),
  titel      text check (titel is null or char_length(titel) <= 120),
  datum      date not null,
  beginn     time not null,
  ende       time,
  ort        text check (ort is null or char_length(ort) <= 120),
  hinweis    text check (hinweis is null or char_length(hinweis) <= 500),
  erinnert_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists aktiv_termine_datum on public.aktiv_termine (datum);
-- M236b Serie (nur Training): gleiche serie_id, jeder Termin einzeln löschbar
alter table public.aktiv_termine add column if not exists serie_id uuid;
create index if not exists aktiv_termine_serie on public.aktiv_termine (serie_id);
create table if not exists public.aktiv_antworten (
  termin_id  uuid not null references public.aktiv_termine(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  status     text not null check (status in ('ja','nein','unent')),
  set_by     uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (termin_id, user_id)
);
create table if not exists public.aktiv_gruende (
  termin_id uuid not null references public.aktiv_termine(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  grund     text not null check (char_length(grund) between 1 and 200),
  primary key (termin_id, user_id)
);

do $$ declare t text; begin
  foreach t in array array['aktiv_rollen','aktiv_mitrolle','aktiv_termine','aktiv_antworten','aktiv_gruende'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- Termin der Gruppe: Beginn als Zeitpunkt in Berlin
create or replace function public.aktiv_start(t uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  select (a.datum + a.beginn) at time zone 'Europe/Berlin' from public.aktiv_termine a where a.id = t
$$;
create or replace function public.aktiv_gid(t uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select group_id from public.aktiv_termine where id = t
$$;
revoke all on function public.aktiv_start(uuid), public.aktiv_gid(uuid) from anon, public;
grant execute on function public.aktiv_start(uuid), public.aktiv_gid(uuid) to authenticated;

-- Richtlinien
do $$ begin
  if not exists (select 1 from pg_policies where tablename='aktiv_rollen' and policyname='akr_select') then
    create policy akr_select on public.aktiv_rollen for select to authenticated using (public.aktiv_mitglied(group_id) or public.aktiv_pl(group_id));
  end if;
  if not exists (select 1 from pg_policies where tablename='aktiv_rollen' and policyname='akr_write') then
    create policy akr_write on public.aktiv_rollen for all to authenticated using (public.aktiv_pl(group_id)) with check (public.aktiv_pl(group_id));
  end if;
  if not exists (select 1 from pg_policies where tablename='aktiv_mitrolle' and policyname='akm_select') then
    create policy akm_select on public.aktiv_mitrolle for select to authenticated using (public.aktiv_mitglied(group_id) or public.aktiv_pl(group_id));
  end if;
  if not exists (select 1 from pg_policies where tablename='aktiv_mitrolle' and policyname='akm_write') then
    create policy akm_write on public.aktiv_mitrolle for all to authenticated
      using (user_id = auth.uid() or public.aktiv_pl(group_id))
      with check ((user_id = auth.uid() and public.aktiv_mitglied(group_id)) or public.aktiv_pl(group_id));
  end if;
  if not exists (select 1 from pg_policies where tablename='aktiv_termine' and policyname='akt_select') then
    create policy akt_select on public.aktiv_termine for select to authenticated using (public.aktiv_mitglied(group_id) or public.aktiv_pl(group_id) or created_by = auth.uid());
  end if;
  -- Anlegen: Admin oder Projektleiter, der Mitglied der Aktiv-Gruppe ist
  if not exists (select 1 from pg_policies where tablename='aktiv_termine' and policyname='akt_insert') then
    create policy akt_insert on public.aktiv_termine for insert to authenticated
      with check (public.aktiv_mitglied(group_id) and (public.is_admin() or public.is_pl())
                  and exists (select 1 from public.groups g where g.id = group_id and g.aktiv));
  end if;
  if not exists (select 1 from pg_policies where tablename='aktiv_termine' and policyname='akt_change') then
    create policy akt_change on public.aktiv_termine for update to authenticated
      using (created_by = auth.uid() or public.aktiv_pl(group_id)) with check (created_by = auth.uid() or public.aktiv_pl(group_id));
  end if;
  if not exists (select 1 from pg_policies where tablename='aktiv_termine' and policyname='akt_delete') then
    create policy akt_delete on public.aktiv_termine for delete to authenticated using (created_by = auth.uid() or public.aktiv_pl(group_id));
  end if;
  -- Antworten: alle Mitglieder sehen die Namensliste
  if not exists (select 1 from pg_policies where tablename='aktiv_antworten' and policyname='aka_select') then
    create policy aka_select on public.aktiv_antworten for select to authenticated
      using (public.aktiv_mitglied(public.aktiv_gid(termin_id)) or public.aktiv_pl(public.aktiv_gid(termin_id)));
  end if;
  -- Selbst: nur ja/nein und nur bis 2 Std. vor Beginn. PL: alles, jederzeit.
  if not exists (select 1 from pg_policies where tablename='aktiv_antworten' and policyname='aka_write') then
    create policy aka_write on public.aktiv_antworten for all to authenticated
      using (public.aktiv_pl(public.aktiv_gid(termin_id))
             or (user_id = auth.uid() and now() < public.aktiv_start(termin_id) - interval '2 hours'))
      with check (public.aktiv_pl(public.aktiv_gid(termin_id))
             or (user_id = auth.uid() and status in ('ja','nein') and public.aktiv_mitglied(public.aktiv_gid(termin_id))
                 and now() < public.aktiv_start(termin_id) - interval '2 hours'));
  end if;
  -- Gründe: nur die Person selbst, PL der Gruppe, Admin
  if not exists (select 1 from pg_policies where tablename='aktiv_gruende' and policyname='akg_select') then
    create policy akg_select on public.aktiv_gruende for select to authenticated
      using (user_id = auth.uid() or public.aktiv_pl(public.aktiv_gid(termin_id)));
  end if;
  if not exists (select 1 from pg_policies where tablename='aktiv_gruende' and policyname='akg_write') then
    create policy akg_write on public.aktiv_gruende for all to authenticated
      using (public.aktiv_pl(public.aktiv_gid(termin_id))
             or (user_id = auth.uid() and now() < public.aktiv_start(termin_id) - interval '2 hours'))
      with check (public.aktiv_pl(public.aktiv_gid(termin_id))
             or (user_id = auth.uid() and now() < public.aktiv_start(termin_id) - interval '2 hours'));
  end if;
end $$;

-- Erinnerung 4 Std. vor Beginn an alle Gruppenmitglieder ohne Antwort.
-- Fällt der Zeitpunkt in die Nachtruhe (21–8 Uhr Berlin), geht sie um 20 Uhr am Abend davor raus.
create or replace function public.aktiv_erinnerung_zeit(t uuid) returns timestamptz
language plpgsql stable security definer set search_path = public as $$
declare s timestamptz := public.aktiv_start(t); r timestamp; h int;
begin
  r := (s - interval '4 hours') at time zone 'Europe/Berlin'; h := extract(hour from r);
  if h >= 21 then r := date_trunc('day', r) + interval '20 hours';
  elsif h < 8 then r := date_trunc('day', r) - interval '4 hours'; -- 20 Uhr am Vortag
  end if;
  return r at time zone 'Europe/Berlin';
end $$;
revoke all on function public.aktiv_erinnerung_zeit(uuid) from public, anon, authenticated;

create or replace function public.aktiv_erinnern() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  with due as (
    update public.aktiv_termine a set erinnert_at = now()
    where a.erinnert_at is null
      and now() >= public.aktiv_erinnerung_zeit(a.id)
      and now() < public.aktiv_start(a.id) - interval '2 hours'
    returning a.id, a.group_id, a.typ, a.titel, a.datum, a.beginn
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select m.user_id, null, 'erinnerung',
         'Bitte zu- oder absagen: ' || coalesce(d.titel, case d.typ when 'auftritt' then 'Auftritt' else 'Training' end)
         || case when d.datum = (now() at time zone 'Europe/Berlin')::date then ' heute' else ' morgen' end || ' um ' || to_char(d.beginn, 'HH24:MI') || ' Uhr.'
  from due d join public.group_members m on m.group_id = d.group_id
  join public.profiles p on p.id = m.user_id and p.status = 'active'
  where not exists (select 1 from public.aktiv_antworten x where x.termin_id = d.id and x.user_id = m.user_id);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.aktiv_erinnern() from public, anon, authenticated;

-- Alle 15 Minuten prüfen
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('aktiv-erinnerung') where exists (select 1 from cron.job where jobname = 'aktiv-erinnerung');
  perform cron.schedule('aktiv-erinnerung', '*/15 * * * *', 'select public.aktiv_erinnern()');
exception when others then
  raise notice 'pg_cron nicht verfügbar (%).', sqlerrm;
end $$;

do $$ declare t text; begin
  foreach t in array array['aktiv_termine','aktiv_antworten','aktiv_rollen','aktiv_mitrolle'] loop
    if exists (select 1 from pg_publication where pubname='supabase_realtime')
       and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

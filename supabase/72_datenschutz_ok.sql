-- M253 Datenschutz bestätigen (KooperationsTool, Release offen)
-- Speichert, wer die Datenschutzerklärung (Version = Datum) gelesen hat.
-- Bisherige Mitglieder bestätigen einmal per Fenster „Verstanden“, neue schon beim Registrieren (Haken, Metadaten ds_ok).
-- Idempotent, ohne DROP.
create table if not exists public.datenschutz_ok (
  user_id uuid not null references auth.users(id) on delete cascade,
  version text not null,
  am timestamptz not null default now(),
  primary key (user_id, version)
);
alter table public.datenschutz_ok enable row level security;
grant select, insert on public.datenschutz_ok to authenticated;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='datenschutz_ok' and policyname='dsok_select') then
    create policy dsok_select on public.datenschutz_ok for select to authenticated
      using (user_id = auth.uid() or public.my_role() = 'admin');
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='datenschutz_ok' and policyname='dsok_insert') then
    create policy dsok_insert on public.datenschutz_ok for insert to authenticated
      with check (user_id = auth.uid());
  end if;
end $$;

-- Registrierung: Haken aus den Metadaten übernehmen (läuft nach handle_new_user)
create or replace function public.datenschutz_bei_registrierung() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text := nullif(trim(coalesce(new.raw_user_meta_data->>'ds_ok','')), '');
begin
  if v is not null and length(v) <= 20 then
    insert into public.datenschutz_ok (user_id, version) values (new.id, v) on conflict do nothing;
  end if;
  return new;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'zz_datenschutz_ok' and tgrelid = 'auth.users'::regclass) then
    create trigger zz_datenschutz_ok after insert on auth.users
      for each row execute function public.datenschutz_bei_registrierung();
  end if;
end $$;

notify pgrst, 'reload schema';

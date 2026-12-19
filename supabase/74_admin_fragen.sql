-- M257 Frage an den Admin (Chat Mitglied ↔ Bernd)
-- Jedes Mitglied hat genau einen Gesprächsfaden mit dem Admin (user_id = Mitglied).
-- Nur der hinterlegte Admin (app_meta 'fragen_admin', Bernd) liest alle Fäden und antwortet.
-- Push: neue Frage → Bernd, Antwort → Mitglied, über notifications (kind 'nachricht', Gruppe „Chat“).
--   Nachtruhe 21–8 Uhr gilt automatisch (send-push + push_flush).
--   Bremse: solange eine ungelesene Mitteilung aus demselben Faden jünger als 1 Stunde ist, kein weiterer Push.
-- Löschung: Nachrichten älter als 1 Jahr löscht pg_cron täglich (03:30 UTC).
-- Idempotent. Entwurf vom 19.12.2026, NICHT live.

create table if not exists public.admin_fragen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,   -- Faden: das Mitglied
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists admin_fragen_user_idx on public.admin_fragen (user_id, created_at);
create index if not exists admin_fragen_alt_idx on public.admin_fragen (created_at);

-- Wer antwortet: Bernd (wie in SQL 70)
insert into public.app_meta (key, value) values ('fragen_admin', 'a0b95bba-2107-4a2f-a723-8bd54a47fd4c')
  on conflict (key) do nothing;

create or replace function public.fragen_admin() returns uuid
language sql stable security definer set search_path = public as $$
  select nullif(value, '')::uuid from public.app_meta where key = 'fragen_admin'
$$;
grant execute on function public.fragen_admin() to authenticated;

alter table public.admin_fragen enable row level security;

drop policy if exists af_select on public.admin_fragen;
create policy af_select on public.admin_fragen for select to authenticated
  using (user_id = auth.uid() or auth.uid() = public.fragen_admin());

drop policy if exists af_insert on public.admin_fragen;
create policy af_insert on public.admin_fragen for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active')
    and (
      (user_id = auth.uid() and auth.uid() is distinct from public.fragen_admin())   -- Mitglied fragt
      or auth.uid() = public.fragen_admin()                                          -- Bernd antwortet
    )
  );
-- Kein update/delete für Clients: gelesen setzt die Funktion unten, löschen der Cron-Job.

create or replace function public.fragen_gelesen(p_user uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or (auth.uid() <> p_user and auth.uid() is distinct from public.fragen_admin()) then
    raise exception 'Das darfst du nicht.';
  end if;
  update public.admin_fragen set read_at = now()
   where user_id = p_user and sender_id <> auth.uid() and read_at is null;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.fragen_gelesen(uuid) from public, anon;
grant execute on function public.fragen_gelesen(uuid) to authenticated;

-- Push über notifications
create or replace function public.notify_admin_frage() returns trigger
language plpgsql security definer set search_path = public as $$
declare adm uuid := public.fragen_admin(); empf uuid; wer text;
begin
  if adm is null then return new; end if;
  empf := case when new.sender_id = adm then new.user_id else adm end;
  if empf = new.sender_id then return new; end if;
  -- Bremse: noch ungelesene Mitteilung aus diesem Faden aus der letzten Stunde → kein weiterer Push
  if exists (select 1 from public.notifications
              where user_id = empf and kind = 'nachricht' and project_id is null
                and sender_id = new.sender_id and not read and created_at > now() - interval '1 hour') then
    return new;
  end if;
  select coalesce(name, 'Jemand') into wer from public.profiles where id = new.sender_id;
  insert into public.notifications (user_id, project_id, kind, title, text, sender_id)
  values (empf, null, 'nachricht',
          case when new.sender_id = adm then 'Antwort vom Admin' else 'Frage von ' || wer end,
          left(new.body, 140), new.sender_id);
  return new;
end $$;
revoke all on function public.notify_admin_frage() from public, anon, authenticated;

drop trigger if exists push_admin_frage on public.admin_fragen;
create trigger push_admin_frage after insert on public.admin_fragen
  for each row execute function public.notify_admin_frage();

-- Löschung nach einem Jahr
create or replace function public.fragen_aufraeumen() returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.admin_fragen where created_at < now() - interval '1 year';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.fragen_aufraeumen() from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('fragen-loeschen') where exists (select 1 from cron.job where jobname = 'fragen-loeschen');
  perform cron.schedule('fragen-loeschen', '30 3 * * *', 'select public.fragen_aufraeumen()');
exception when others then
  raise notice 'pg_cron nicht verfügbar (%).', sqlerrm;
end $$;

do $$ begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='admin_fragen') then
    alter publication supabase_realtime add table public.admin_fragen;
  end if;
end $$;

notify pgrst, 'reload schema';

-- Version 2.38.0: Push-Einstellungen – jede Person wählt, welche Arten von Hinweisen aufs Handy kommen.
-- Gespeichert wird, was ABGEWÄHLT ist (leer = alles an). Die Liste unter „Mitteilungen“ bleibt immer vollständig.
create table if not exists public.push_prefs (
  user_id    uuid primary key references public.profiles(id) on delete cascade default auth.uid(),
  off        text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.push_prefs enable row level security;
drop policy if exists pp_select on public.push_prefs;
drop policy if exists pp_insert on public.push_prefs;
drop policy if exists pp_update on public.push_prefs;
drop policy if exists pp_delete on public.push_prefs;
create policy pp_select on public.push_prefs for select to authenticated using (user_id = auth.uid());
create policy pp_insert on public.push_prefs for insert to authenticated with check (user_id = auth.uid());
create policy pp_update on public.push_prefs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy pp_delete on public.push_prefs for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.push_prefs to authenticated;
revoke all on public.push_prefs from anon;

do $$ begin
  alter publication supabase_realtime add table public.push_prefs;
exception when duplicate_object then null; end $$;

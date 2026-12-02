-- 54_push_bremse.sql  (M152, Version 2.74.0)
-- Pro Person und Veranstaltung höchstens 1 Push pro Stunde.
-- Die Edge Function send-push fragt vor dem Senden push_gate(); weitere Pushs in der Stunde werden verworfen
-- (die Mitteilung selbst bleibt gespeichert). Gilt auch für die Nachtruhe-Nachsendung um 8 Uhr.
-- Idempotent.

create table if not exists public.push_sent (
  user_id uuid not null references public.profiles(id) on delete cascade,
  root_id uuid not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, root_id)
);
alter table public.push_sent enable row level security;  -- nur service_role (Edge Function)

-- true = Push darf raus (und wird vermerkt), false = in dieser Stunde schon gepusht.
-- Mitteilungen ohne Projekt (z. B. Vorstands-Mitteilung) laufen immer durch.
create or replace function public.push_gate(p_user uuid, p_project uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare r uuid; ok boolean;
begin
  if p_user is null or p_project is null then return true; end if;
  with recursive up as (
    select id, parent_id from public.projects where id = p_project
    union all
    select p.id, p.parent_id from public.projects p join up on p.id = up.parent_id
  ) select id into r from up where parent_id is null limit 1;
  if r is null then return true; end if;
  insert into public.push_sent as s (user_id, root_id, sent_at) values (p_user, r, now())
  on conflict (user_id, root_id) do update set sent_at = now()
    where s.sent_at < now() - interval '1 hour'
  returning true into ok;
  return coalesce(ok, false);
end $$;
revoke all on function public.push_gate(uuid, uuid) from public, anon, authenticated;
grant execute on function public.push_gate(uuid, uuid) to service_role;

-- Aufräumen: alte Einträge bringen nichts mehr
delete from public.push_sent where sent_at < now() - interval '1 day';

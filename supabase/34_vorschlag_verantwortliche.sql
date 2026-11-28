-- Version 2.40.0: Beim Kopieren eines Projekts können die bisherigen Verantwortlichen als Vorschlag übernommen werden.
-- Die vorgeschlagene Person bekommt eine Mitteilung und bestätigt (oder lehnt ab). Erst mit der Zusage wird sie Verantwortliche.
create table if not exists public.owner_suggestions (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  from_title text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
alter table public.owner_suggestions enable row level security;
drop policy if exists os_select on public.owner_suggestions;
drop policy if exists os_delete on public.owner_suggestions;
create policy os_select on public.owner_suggestions for select to authenticated
  using (user_id = auth.uid() or public.can_edit(project_id));
create policy os_delete on public.owner_suggestions for delete to authenticated
  using (user_id = auth.uid() or public.can_edit(project_id));
grant select, delete on public.owner_suggestions to authenticated;
revoke all on public.owner_suggestions from anon;

-- Vorschläge anlegen: p_rows = [{"project_id":…, "user_id":…, "from_title":"Ordensfest"}]
create or replace function public.suggest_owners(p_rows jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  for r in select (x->>'project_id')::uuid pid, (x->>'user_id')::uuid uid, x->>'from_title' ft from jsonb_array_elements(p_rows) x loop
    continue when not public.can_edit(r.pid);
    continue when not exists (select 1 from public.profiles where id = r.uid and status = 'active');
    continue when exists (select 1 from public.project_members where project_id = r.pid and user_id = r.uid and role in ('verantwortlich','leitung'));
    insert into public.owner_suggestions (project_id, user_id, from_title) values (r.pid, r.uid, r.ft) on conflict do nothing;
    if found then n := n + 1; end if;
  end loop;
  -- eine Mitteilung pro Person (nicht pro Aufgabe)
  insert into public.notifications (user_id, project_id, kind, text)
  select s.user_id, min(s.project_id::text)::uuid, 'zuordnung',
         case when count(*) = 1
           then 'Vorschlag: Du warst im Vorjahr bei „' || coalesce(min(s.from_title), '?') || '“ verantwortlich. Möchtest du „' || min(p.title) || '“ wieder übernehmen? Antworte unter Meins, Offene Anfragen.'
           else 'Vorschlag: Du warst im Vorjahr bei „' || coalesce(min(s.from_title), '?') || '“ verantwortlich. Für ' || count(*) || ' Aufgaben wirst du wieder vorgeschlagen. Antworte unter Meins, Offene Anfragen.' end
  from public.owner_suggestions s join public.projects p on p.id = s.project_id
  where s.created_by = auth.uid() and s.created_at > now() - interval '1 minute'
  group by s.user_id;
  return n;
end $$;
revoke all on function public.suggest_owners(jsonb) from public, anon;
grant execute on function public.suggest_owners(jsonb) to authenticated;

-- Antwort der vorgeschlagenen Person
create or replace function public.answer_owner_suggestion(p_project uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.owner_suggestions where project_id = p_project and user_id = me) then return 'kein Vorschlag'; end if;
  delete from public.owner_suggestions where project_id = p_project and user_id = me;
  if not p_accept then return 'abgelehnt'; end if;
  if exists (select 1 from public.project_members where project_id = p_project and user_id = me and role = 'leitung') then return 'leitung'; end if;
  delete from public.project_members where project_id = p_project and user_id = me and role = 'mitglied';
  insert into public.project_members (project_id, user_id, role) values (p_project, me, 'verantwortlich') on conflict (project_id, user_id) do nothing;
  return 'ok';
end $$;
revoke all on function public.answer_owner_suggestion(uuid, boolean) from public, anon;
grant execute on function public.answer_owner_suggestion(uuid, boolean) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.owner_suggestions;
exception when duplicate_object then null; end $$;

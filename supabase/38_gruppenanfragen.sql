-- KooperationsTool 2.45.0, Skript 38: Gruppen im Konto (Anfragen, Austreten)
-- Voraussetzung: Skript 25 und 28 sind ausgeführt.
-- Mitglieder fragen den Beitritt zu einer Gruppe an, Admins bestätigen oder lehnen ab.
-- Austreten geht direkt. Die Gruppe "Alle" ist ausgenommen.

create table if not exists public.group_requests (
  group_id   uuid not null references public.groups(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
alter table public.group_requests enable row level security;

drop policy if exists greq_select on public.group_requests;
create policy greq_select on public.group_requests for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists greq_insert on public.group_requests;
create policy greq_insert on public.group_requests for insert to authenticated
  with check (user_id = auth.uid() and public.is_active());
drop policy if exists greq_delete on public.group_requests;
create policy greq_delete on public.group_requests for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Antwort durch Admin: Mitglied aufnehmen oder ablehnen, Rückmeldung als Mitteilung
create or replace function public.answer_group_request(p_group uuid, p_user uuid, p_ok boolean)
returns void language plpgsql security definer set search_path = public as $$
declare gname text;
begin
  if not public.is_admin() then raise exception 'Nur Admins dürfen Gruppenanfragen beantworten.'; end if;
  select name into gname from public.groups where id = p_group;
  if gname is null then raise exception 'Gruppe nicht gefunden.'; end if;
  if not exists (select 1 from public.group_requests where group_id = p_group and user_id = p_user) then return; end if;
  if p_ok then
    insert into public.group_members (group_id, user_id) values (p_group, p_user) on conflict do nothing;
  end if;
  delete from public.group_requests where group_id = p_group and user_id = p_user;
  insert into public.notifications (user_id, kind, title, text, sender_id)
  values (p_user, 'mitteilung', 'Gruppenanfrage ' || case when p_ok then 'bestätigt' else 'abgelehnt' end,
          case when p_ok then 'Du bist jetzt in der Gruppe „' || gname || '“.' else 'Deine Anfrage für die Gruppe „' || gname || '“ wurde abgelehnt.' end,
          auth.uid());
end $$;
grant execute on function public.answer_group_request(uuid, uuid, boolean) to authenticated;

-- Austreten: nur die eigene Mitgliedschaft, nicht aus "Alle"
create or replace function public.leave_group(p_group uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce((select is_all from public.groups where id = p_group), false) then
    raise exception 'Aus der Gruppe „Alle“ kann man nicht austreten.';
  end if;
  delete from public.group_members where group_id = p_group and user_id = auth.uid();
end $$;
grant execute on function public.leave_group(uuid) to authenticated;

-- Anfrage stellen (prüft Aktivität und Gruppe, keine Anfrage für Mitglieder)
create or replace function public.request_group(p_group uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_active() then raise exception 'Konto nicht aktiv.'; end if;
  if coalesce((select is_all from public.groups where id = p_group), true) then
    raise exception 'Für diese Gruppe ist keine Anfrage nötig.';
  end if;
  if exists (select 1 from public.group_members where group_id = p_group and user_id = auth.uid()) then return; end if;
  insert into public.group_requests (group_id, user_id) values (p_group, auth.uid()) on conflict do nothing;
end $$;
grant execute on function public.request_group(uuid) to authenticated;

select count(*) as gruppenanfragen from public.group_requests;

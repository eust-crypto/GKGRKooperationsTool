-- Version 2.4.0: Freie Mitteilungen an Gruppen (Admin, Vorstand, Projektleiter)
alter table public.notifications add column if not exists title text;
alter table public.notifications add column if not exists sender_id uuid references public.profiles(id) on delete set null;

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('nachricht','zuordnung','status','faellig','eskalation','umfrage','beitritt','mitteilung'));

create or replace function public.send_broadcast(p_groups uuid[], p_title text, p_body text)
returns integer
language plpgsql security definer set search_path = public as $$
declare t text := trim(coalesce(p_title,'')); b text := trim(coalesce(p_body,'')); n integer;
begin
  if public.my_role() is null or public.my_role() not in ('admin','vorstand','projektleiter') then
    raise exception 'Keine Berechtigung für Mitteilungen';
  end if;
  if t = '' or length(t) > 120 then raise exception 'Betreff fehlt oder ist zu lang (max. 120 Zeichen)'; end if;
  if b = '' or length(b) > 2000 then raise exception 'Text fehlt oder ist zu lang (max. 2000 Zeichen)'; end if;
  if p_groups is null or cardinality(p_groups) = 0 then raise exception 'Bitte mindestens eine Gruppe wählen'; end if;
  insert into public.notifications (user_id, project_id, kind, text, title, sender_id)
  select distinct gm.user_id, null::uuid, 'mitteilung', b, t, auth.uid()
  from public.group_members gm
  join public.profiles p on p.id = gm.user_id and p.status = 'active'
  where gm.group_id = any (p_groups) and gm.user_id <> auth.uid();
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.send_broadcast(uuid[], text, text) from public, anon;
grant execute on function public.send_broadcast(uuid[], text, text) to authenticated;

update public.app_meta set value = '2.4.0' where key = 'schema_version';

-- ============================================================
-- KooperationsTool 2.1.0, Skript 10: Module je Projekt ein- und ausschalten
-- (Chat, Zu- und Absagen, Schichtplan, Checkliste, Umfragen).
-- Voraussetzung: Skript 09 wurde ausgeführt.
-- Im Supabase SQL Editor ausführen. Danach die App 2.1.0 (ZIP) bei Netlify hochladen.
-- Mehrfaches Ausführen ist unschädlich.
-- ============================================================

alter table public.projects
  add column if not exists modules text[] not null default '{chat}';
alter table public.projects drop constraint if exists projects_modules_check;
alter table public.projects add constraint projects_modules_check
  check (modules <@ array['chat','rsvp','shifts','checks','polls']);

-- Einmalige Übernahme: bestehende Einträge behalten alle Module, die sie bisher sahen.
-- Zu- und Absagen bleiben nur an, wenn sie schon eingeschaltet waren.
do $$
begin
  if not exists (select 1 from public.app_meta where key = 'schema_version' and value >= '2.1.0') then
    update public.projects
       set modules = array['chat','shifts','checks','polls']
                     || case when rsvp then array['rsvp'] else array[]::text[] end;
  end if;
end $$;

-- Altes Feld rsvp bleibt als Spiegel von modules erhalten
create or replace function public.sync_modules() returns trigger
language plpgsql as $$
begin
  new.rsvp := ('rsvp' = any(new.modules));
  return new;
end $$;
drop trigger if exists a_sync_modules on public.projects;
create trigger a_sync_modules before insert or update of modules on public.projects
  for each row execute function public.sync_modules();

-- Ein Modul mit Einträgen kann nicht abgeschaltet werden
create or replace function public.guard_modules() returns trigger
language plpgsql security definer set search_path = public as $$
declare m text; filled boolean;
begin
  foreach m in array old.modules loop
    if not (m = any(new.modules)) then
      filled := case m
        when 'rsvp'   then exists (select 1 from public.rsvps where project_id = old.id)
        when 'shifts' then exists (select 1 from public.shifts where project_id = old.id)
        when 'checks' then exists (select 1 from public.checklist_items where project_id = old.id)
        when 'polls'  then exists (select 1 from public.polls where project_id = old.id)
        when 'chat'   then exists (select 1 from public.messages where project_id = old.id)
        else false end;
      if filled then
        raise exception 'Das Modul „%“ enthält schon Einträge und kann nicht abgeschaltet werden.', m;
      end if;
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists guard_modules on public.projects;
create trigger guard_modules before update of modules on public.projects
  for each row execute function public.guard_modules();

-- Abhaken schreibt nur eine Chat-Nachricht, wenn das Chat-Modul eingeschaltet ist
create or replace function public.checklist_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.done and not old.done then
    new.done_by := auth.uid();
    new.done_at := now();
    if exists (select 1 from public.projects p where p.id = new.project_id and 'chat' = any(p.modules)) then
      insert into public.messages (project_id, user_id, body)
      values (new.project_id, auth.uid(), 'hat in der Checkliste „' || new.text || '“ abgehakt.');
    end if;
  elsif old.done and not new.done then
    if old.done_by is distinct from auth.uid() then
      raise exception 'Den Haken darf nur entfernen, wer ihn gesetzt hat.';
    end if;
    new.done_by := null;
    new.done_at := null;
  elsif new.done and old.done then
    new.done_by := old.done_by;
    new.done_at := old.done_at;
  end if;
  return new;
end $$;

insert into public.app_meta (key, value) values ('schema_version', '2.1.0')
  on conflict (key) do update set value = excluded.value;

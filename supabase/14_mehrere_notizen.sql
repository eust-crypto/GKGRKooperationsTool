-- Version 2.5.0: Mehrere Notizen je Eintrag. Ändern/Löschen nur der Ersteller; Löschen zusätzlich Admin und Vorstand.
create table if not exists public.project_notes (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid references public.profiles(id) on delete set null,
  body       text not null check (length(trim(body)) > 0 and length(body) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
create index if not exists project_notes_project on public.project_notes (project_id, created_at);
alter table public.project_notes enable row level security;

drop policy if exists pnotes_select on public.project_notes;
drop policy if exists pnotes_insert on public.project_notes;
drop policy if exists pnotes_update on public.project_notes;
drop policy if exists pnotes_delete on public.project_notes;
create policy pnotes_select on public.project_notes for select to authenticated
  using (public.can_view(project_id));
create policy pnotes_insert on public.project_notes for insert to authenticated
  with check (user_id = auth.uid() and public.can_interact(project_id));
create policy pnotes_update on public.project_notes for update to authenticated
  using (user_id = auth.uid() and public.can_interact(project_id))
  with check (user_id = auth.uid());
create policy pnotes_delete on public.project_notes for delete to authenticated
  using (public.can_view(project_id)
         and (user_id = auth.uid() or public.my_role() in ('admin','vorstand')));

-- Projekt und Ersteller bleiben unveränderlich; Bearbeitungszeit setzen
create or replace function public.pnotes_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  new.project_id := old.project_id;
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  if new.body is distinct from old.body then new.updated_at := now(); end if;
  return new;
end $$;
drop trigger if exists pnotes_guard on public.project_notes;
create trigger pnotes_guard before update on public.project_notes
  for each row execute function public.pnotes_guard();

-- Bisheriges Einzel-Notizfeld als erste Notiz übernehmen (Ersteller unbekannt: nur Admin/Vorstand können sie löschen)
insert into public.project_notes (project_id, user_id, body)
select id, null, trim(notes) from public.projects
where length(trim(coalesce(notes,''))) > 0
  and not exists (select 1 from public.project_notes n where n.project_id = projects.id);
update public.projects set notes = '' where notes <> '' and exists (select 1 from public.project_notes n where n.project_id = projects.id and n.user_id is null);

do $$ begin
  alter publication supabase_realtime add table public.project_notes;
exception when duplicate_object then null; end $$;

update public.app_meta set value = '2.5.0' where key = 'schema_version';

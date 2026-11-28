-- ============================================================
-- KooperationsTool GKGR: Datenbank-Schema
-- Einmal im Supabase SQL-Editor ausführen (New query, einfügen, Run).
-- Der erste Nutzer, der sich registriert, wird automatisch Admin.
-- Alle weiteren bleiben "pending", bis ein Admin sie freigibt.
-- ============================================================

-- ---------- Profile ----------
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null default '',
  email      text,
  status     text not null default 'pending' check (status in ('pending','active','blocked')),
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean;
begin
  select not exists (select 1 from public.profiles where is_admin) into first_user;
  insert into public.profiles (id, name, email, status, is_admin)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)),
    new.email,
    case when first_user then 'active' else 'pending' end,
    first_user
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin and status = 'active' from public.profiles where id = auth.uid()), false)
$$;

create function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'active' from public.profiles where id = auth.uid()), false)
$$;

-- Normale Nutzer dürfen Status und Admin-Recht nicht selbst ändern.
create function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.status is distinct from old.status or new.is_admin is distinct from old.is_admin) then
    raise exception 'Status und Admin-Recht darf nur ein Admin ändern';
  end if;
  return new;
end $$;

create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile();

-- ---------- Projekte (Veranstaltung > Aufgabe > Mikroaufgabe > ...) ----------
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  parent_id   uuid references public.projects(id) on delete cascade,
  title       text not null check (length(trim(title)) > 0),
  description text not null default '',
  status      text not null default 'offen' check (status in ('offen','arbeit','erledigt')),
  start_date  date,
  due_date    date,
  wish        text not null default '',          -- Vorschlag aus der Mikroaufgaben-Liste
  sort        int  not null default 0,
  created_by  uuid default auth.uid() references public.profiles(id),
  created_at  timestamptz not null default now(),
  check (start_date is null or due_date is null or start_date <= due_date)
);
create index on public.projects (parent_id, sort);

-- Rolle: leitung (nur oberste Ebene), mitglied (oberste Ebene), verantwortlich (jede Ebene)
create table public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  role       text not null default 'mitglied' check (role in ('leitung','mitglied','verantwortlich')),
  muted      boolean not null default false,
  added_at   timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index on public.project_members (user_id);

-- ---------- Chat ----------
create table public.messages (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id),
  body       text not null default '',
  file_path  text,
  file_name  text,
  file_size  bigint,
  file_mime  text,
  created_at timestamptz not null default now(),
  check (length(body) > 0 or file_path is not null)
);
create index on public.messages (project_id, created_at);

-- ---------- Mitteilungen ----------
create table public.notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  kind       text not null check (kind in ('nachricht','zuordnung','status','faellig')),
  text       text not null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, read, created_at desc);

-- ---------- Hilfsfunktionen für Zugriff ----------
-- Alle Projekte vom Projekt selbst bis zur Veranstaltung (oberste Ebene).
create function public.project_chain(pid uuid) returns table (id uuid)
language sql stable security definer set search_path = public as $$
  with recursive up as (
    select p.id, p.parent_id from public.projects p where p.id = pid
    union all
    select p.id, p.parent_id from public.projects p join up on p.id = up.parent_id
  )
  select up.id from up
$$;

-- Zugriff: freigegeben und (Admin oder Mitglied/Verantwortlicher im Projekt oder in einem übergeordneten).
create function public.has_access(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and (
    public.is_admin() or exists (
      select 1 from public.project_members m
      where m.user_id = auth.uid()
        and m.project_id in (select c.id from public.project_chain(pid) c)
    )
  )
$$;

-- ---------- Trigger: Ersteller wird Leitung, Mitteilungen ----------
create function public.projects_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.parent_id is null and new.created_by is not null then
    insert into public.project_members (project_id, user_id, role)
    values (new.id, new.created_by, 'leitung')
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger projects_after_insert after insert on public.projects
  for each row execute function public.projects_after_insert();

create function public.notify_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare pt text; sender text;
begin
  select title into pt from public.projects where id = new.project_id;
  select name into sender from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct m.user_id, new.project_id, 'nachricht',
         sender || ' in „' || pt || '“: ' || left(coalesce(nullif(new.body,''), 'hat eine Datei geteilt.'), 140)
  from public.project_members m
  join public.profiles p on p.id = m.user_id and p.status = 'active'
  where m.project_id in (select c.id from public.project_chain(new.project_id) c)
    and m.user_id <> new.user_id
    and not m.muted;
  return new;
end $$;
create trigger notify_message after insert on public.messages
  for each row execute function public.notify_message();

create function public.notify_member() returns trigger
language plpgsql security definer set search_path = public as $$
declare pt text; actor text;
begin
  if new.user_id is distinct from auth.uid() then
    select title into pt from public.projects where id = new.project_id;
    select name into actor from public.profiles where id = auth.uid();
    insert into public.notifications (user_id, project_id, kind, text)
    values (new.user_id, new.project_id, 'zuordnung',
            coalesce(actor, 'Jemand') || ' hat dich bei „' || pt || '“ eingetragen.');
  end if;
  return new;
end $$;
create trigger notify_member after insert on public.project_members
  for each row execute function public.notify_member();

create function public.notify_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor text; label text;
begin
  select name into actor from public.profiles where id = auth.uid();
  label := case new.status when 'offen' then 'Offen' when 'arbeit' then 'In Arbeit' else 'Erledigt' end;
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct m.user_id, new.id, 'status',
         coalesce(actor, 'Jemand') || ' hat „' || new.title || '“ auf „' || label || '“ gesetzt.'
  from public.project_members m
  join public.profiles p on p.id = m.user_id and p.status = 'active'
  where m.project_id in (select c.id from public.project_chain(new.id) c)
    and m.user_id is distinct from auth.uid()
    and not m.muted;
  return new;
end $$;
create trigger notify_status after update of status on public.projects
  for each row when (old.status is distinct from new.status)
  execute function public.notify_status();

-- ---------- Zugriffsregeln (Row Level Security) ----------
alter table public.profiles        enable row level security;
alter table public.projects        enable row level security;
alter table public.project_members enable row level security;
alter table public.messages        enable row level security;
alter table public.notifications   enable row level security;

revoke all on all tables in schema public from anon;

-- Profile: jeder sieht sich selbst; freigegebene Nutzer sehen andere freigegebene; Admins sehen alle.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or (public.is_active() and (status = 'active' or public.is_admin())));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin());

-- Projekte: alle freigegebenen Mitglieder dürfen anlegen und bearbeiten (nur im eigenen Bereich).
create policy projects_select on public.projects for select to authenticated
  using (created_by = auth.uid() or public.has_access(id));
create policy projects_insert on public.projects for insert to authenticated
  with check (public.is_active() and created_by = auth.uid()
              and (parent_id is null or public.has_access(parent_id)));
create policy projects_update on public.projects for update to authenticated
  using (public.has_access(id)) with check (public.has_access(id));
create policy projects_delete on public.projects for delete to authenticated
  using (public.is_admin() or created_by = auth.uid());

-- Zuordnungen: jeder mit Zugriff darf Personen zuordnen und entfernen.
create policy members_select on public.project_members for select to authenticated
  using (user_id = auth.uid() or public.has_access(project_id));
create policy members_insert on public.project_members for insert to authenticated
  with check (public.has_access(project_id));
create policy members_update on public.project_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy members_delete on public.project_members for delete to authenticated
  using (user_id = auth.uid() or public.has_access(project_id));

-- Chat
create policy messages_select on public.messages for select to authenticated
  using (public.has_access(project_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (user_id = auth.uid() and public.has_access(project_id));
create policy messages_delete on public.messages for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Mitteilungen: nur die eigenen
create policy notes_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notes_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notes_delete on public.notifications for delete to authenticated
  using (user_id = auth.uid());

-- ---------- Dateien im Chat (privater Speicher, max. 20 MB) ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-files', 'chat-files', false, 20971520)
on conflict (id) do nothing;

-- Dateipfad: <projekt-id>/<zufall>-<dateiname>
create policy chatfiles_select on storage.objects for select to authenticated
  using (bucket_id = 'chat-files' and public.has_access(((storage.foldername(name))[1])::uuid));
create policy chatfiles_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-files' and public.has_access(((storage.foldername(name))[1])::uuid));
create policy chatfiles_delete on storage.objects for delete to authenticated
  using (bucket_id = 'chat-files' and owner = auth.uid());

-- ---------- Live-Updates (Chat, Mitteilungen) ----------
alter publication supabase_realtime add table public.messages, public.notifications, public.projects, public.project_members;

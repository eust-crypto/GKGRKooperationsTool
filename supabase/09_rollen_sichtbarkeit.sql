-- ============================================================
-- KooperationsTool 2.0.0, Skript 9: Rollen, Sichtbarkeit, Gruppen, Beitrittsanfragen,
-- Gäste, Archiv, Papierkorb, Änderungsverlauf, Datenschutz, Backup.
-- Im Supabase SQL Editor ausführen (New query, einfügen, Run).
-- DANACH sofort die App 2.0 (ZIP) bei Netlify hochladen: die alte App 1.x
-- funktioniert nach diesem Skript nur noch eingeschränkt.
-- Vorher empfohlen: Backup (Table Editor > Export oder Supabase-Backup).
-- Das Skript kann gefahrlos mehrfach ausgeführt werden.
-- ============================================================

-- ---------- Version der Datenbank ----------
create table if not exists public.app_meta (
  key   text primary key,
  value text not null
);
alter table public.app_meta enable row level security;
revoke all on public.app_meta from anon;
drop policy if exists app_meta_select on public.app_meta;
create policy app_meta_select on public.app_meta for select to authenticated using (true);
insert into public.app_meta (key, value) values ('schema_version', '2.0.0')
  on conflict (key) do update set value = excluded.value;

-- ---------- Profile: Rolle, Gast-Ablauf, E-Mail getrennt ----------
alter table public.profiles
  add column if not exists role text not null default 'mitglied',
  add column if not exists gast_bis date;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('admin','vorstand','projektleiter','mitglied','gast'));
update public.profiles set role = 'admin' where is_admin and role <> 'admin';

-- E-Mail-Adressen sehen nur Admins (eigene Tabelle statt Spalte in profiles)
create table if not exists public.profile_emails (
  id    uuid primary key references public.profiles(id) on delete cascade,
  email text
);
do $$ begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'email') then
    insert into public.profile_emails (id, email)
      select id, email from public.profiles on conflict (id) do nothing;
    alter table public.profiles drop column email;
  end if;
end $$;
alter table public.profile_emails enable row level security;
revoke all on public.profile_emails from anon;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean;
begin
  select not exists (select 1 from public.profiles where is_admin) into first_user;
  insert into public.profiles (id, name, status, is_admin, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)),
    case when first_user then 'active' else 'pending' end,
    first_user,
    case when first_user then 'admin' else 'mitglied' end
  );
  insert into public.profile_emails (id, email) values (new.id, new.email);
  return new;
end $$;

-- ---------- Rollen-Hilfsfunktionen ----------
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select case
           when p.status <> 'active' then null
           when p.role = 'gast' and p.gast_bis is not null and p.gast_bis < (now() at time zone 'Europe/Berlin')::date then null
           else p.role end
  from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.is_active() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() is not null, false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create or replace function public.is_vorstand() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'vorstand', false)
$$;

drop policy if exists profile_emails_select on public.profile_emails;
create policy profile_emails_select on public.profile_emails for select to authenticated
  using (public.is_admin());

-- Rolle und is_admin bleiben synchron
create or replace function public.sync_role() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.role = 'admin' then new.is_admin := true;
    elsif new.is_admin then new.role := 'admin'; end if;
  else
    if new.role is distinct from old.role then new.is_admin := (new.role = 'admin');
    elsif new.is_admin is distinct from old.is_admin then
      new.role := case when new.is_admin then 'admin' else 'mitglied' end;
    end if;
  end if;
  if new.role <> 'gast' then new.gast_bis := null; end if;
  return new;
end $$;
drop trigger if exists a_sync_role on public.profiles;
create trigger a_sync_role before insert or update on public.profiles
  for each row execute function public.sync_role();

-- Wer darf was am Profil ändern?
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare me text := public.my_role();
begin
  if auth.uid() is not null then
    if me = 'admin' then
      null;
    elsif new.role is distinct from old.role or new.is_admin is distinct from old.is_admin
          or new.gast_bis is distinct from old.gast_bis then
      raise exception 'Rollen darf nur ein Admin ändern';
    elsif new.status is distinct from old.status then
      if not (me = 'vorstand' and old.role <> 'admin' and old.id <> auth.uid()
              and new.status in ('active','blocked','pending')) then
        raise exception 'Freigeben oder Sperren darf nur Admin oder Vorstand';
      end if;
    end if;
  end if;
  -- der letzte aktive Admin bleibt immer erhalten
  if old.role = 'admin' and old.status = 'active' and (new.role <> 'admin' or new.status <> 'active')
     and not exists (select 1 from public.profiles x where x.id <> old.id and x.role = 'admin' and x.status = 'active') then
    raise exception 'Es muss mindestens ein aktiver Admin bleiben';
  end if;
  return new;
end $$;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid()
         or (public.is_active() and (status = 'active' or public.my_role() in ('admin','vorstand'))));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.my_role() in ('admin','vorstand'))
  with check (id = auth.uid() or public.my_role() in ('admin','vorstand'));

-- ---------- Projekte: Sichtbarkeit, Archiv, Papierkorb ----------
alter table public.projects
  add column if not exists visibility text not null default 'offen',
  add column if not exists archived_at timestamptz,
  add column if not exists deleted_at timestamptz,
  add column if not exists root_id uuid;
alter table public.projects drop constraint if exists projects_visibility_check;
alter table public.projects add constraint projects_visibility_check
  check (visibility in ('offen','geschlossen','geheim'));

-- root_id: oberste Ebene des Baums (schnell für alle Rechte-Prüfungen)
with recursive t as (
  select id, id as root from public.projects where parent_id is null
  union all
  select p.id, t.root from public.projects p join t on p.parent_id = t.id
)
update public.projects p set root_id = t.root from t where p.id = t.id and p.root_id is distinct from t.root;

create or replace function public.set_root_id() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.parent_id is distinct from old.parent_id then
    raise exception 'Projekte können nicht verschoben werden';
  end if;
  if new.parent_id is null then new.root_id := new.id;
  else select root_id into new.root_id from public.projects where id = new.parent_id; end if;
  return new;
end $$;
drop trigger if exists a_set_root_id on public.projects;
create trigger a_set_root_id before insert or update of parent_id on public.projects
  for each row execute function public.set_root_id();
create index if not exists projects_root_idx on public.projects (root_id);

-- ---------- Gruppen ----------
create table if not exists public.groups (
  id   uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);
create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  primary key (group_id, user_id)
);
create table if not exists public.project_groups (
  project_id uuid not null references public.projects(id) on delete cascade,
  group_id   uuid not null references public.groups(id) on delete cascade,
  primary key (project_id, group_id)
);

-- ---------- Rechte-Funktionen ----------
-- Absichtlich VOLATILE (nicht stable): so sieht die Prüfung auch Zeilen, die im selben Befehl
-- gerade angelegt wurden (z. B. beim Kopieren ganzer Bäume).
-- Darf Nutzer uid das Projekt pid (und seinen ganzen Baum) sehen?
create or replace function public.can_view_u(uid uuid, pid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare pr record; r uuid; rp record;
begin
  select p.role, p.status, p.gast_bis into pr from public.profiles p where p.id = uid;
  if not found or pr.status <> 'active' then return false; end if;
  if pr.role = 'gast' and pr.gast_bis is not null
     and pr.gast_bis < (now() at time zone 'Europe/Berlin')::date then return false; end if;
  select p.root_id into r from public.projects p where p.id = pid;
  if r is null then return false; end if;
  select p.visibility, p.created_by into rp from public.projects p where p.id = r;
  if rp.created_by = uid and pr.role <> 'gast' then return true; end if;
  if exists (select 1 from public.project_members m join public.projects x on x.id = m.project_id
             where m.user_id = uid and x.root_id = r) then return true; end if;
  if pr.role <> 'gast' and exists (select 1 from public.project_groups g
                                   join public.group_members gm on gm.group_id = g.group_id
                                   where g.project_id = r and gm.user_id = uid) then return true; end if;
  if pr.role = 'gast' then return false; end if;
  if rp.visibility = 'offen' then return true; end if;
  if rp.visibility = 'geschlossen' and pr.role = 'vorstand' then return true; end if;
  return false;
end $$;

create or replace function public.can_view(pid uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_view_u(auth.uid(), pid)
$$;

create or replace function public.root_state(pid uuid) returns text
language sql security definer set search_path = public as $$
  select case when r.deleted_at is not null or p.deleted_at is not null then 'deleted'
              when r.archived_at is not null then 'archived' else 'ok' end
  from public.projects p join public.projects r on r.id = p.root_id where p.id = pid
$$;

-- Mitmachen (Chat, Zusagen, Abstimmen, Abhaken): sehen dürfen und nicht archiviert/gelöscht
create or replace function public.can_interact(pid uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_view(pid) and public.root_state(pid) = 'ok'
$$;

-- Bearbeiten (Aufgaben anlegen, ändern, Personen eintragen): wie mitmachen, aber nicht als Gast
create or replace function public.can_edit(pid uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_interact(pid) and public.my_role() <> 'gast'
$$;

-- Leitung der Veranstaltung: Leitungs-Eintrag, Ersteller oder Admin mit Zugriff
create or replace function public.is_leitung(root uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_view(root) and public.my_role() <> 'gast' and (
    exists (select 1 from public.project_members m
            where m.project_id = root and m.user_id = auth.uid() and m.role = 'leitung')
    or exists (select 1 from public.projects p where p.id = root and p.created_by = auth.uid())
    or public.my_role() = 'admin')
$$;

create or replace function public.root_vis(pid uuid) returns text
language sql security definer set search_path = public as $$
  select r.visibility from public.projects p join public.projects r on r.id = p.root_id where p.id = pid
$$;

-- Zuordnungen verwalten: Leitung alles; sonst keine Leitung, in offenen Projekten alles, sonst nur Verantwortliche
create or replace function public.member_ok(pid uuid, r text, target uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_edit(pid) and (
    public.is_leitung((select root_id from public.projects where id = pid))
    or (r <> 'leitung' and (public.root_vis(pid) = 'offen'
        or (r = 'verantwortlich' and public.can_view_u(target, pid)))))
$$;

-- Alte Funktion bleibt für Kompatibilität
create or replace function public.has_access(pid uuid) returns boolean
language sql security definer set search_path = public as $$
  select public.can_view(pid)
$$;

-- Schutz beim Ändern von Projekten
create or replace function public.guard_project() returns trigger
language plpgsql security definer set search_path = public as $$
declare lead boolean;
begin
  if auth.uid() is null then return new; end if;
  if (select r.archived_at from public.projects r where r.id = old.root_id) is not null
     and new.archived_at is not distinct from old.archived_at
     and new.deleted_at is not distinct from old.deleted_at then
    raise exception 'Archivierte Projekte sind nur lesbar';
  end if;
  lead := public.is_leitung(old.root_id);
  if new.title is distinct from old.title and not (public.my_role() = 'admin' or old.created_by = auth.uid() or lead) then
    raise exception 'Umbenennen darf nur der Ersteller, die Leitung oder ein Admin';
  end if;
  if old.parent_id is null then
    if (new.visibility is distinct from old.visibility or new.archived_at is distinct from old.archived_at)
       and not lead then
      raise exception 'Sichtbarkeit und Archiv ändert nur die Leitung';
    end if;
  else
    if new.visibility is distinct from old.visibility then new.visibility := old.visibility; end if;
    if new.archived_at is distinct from old.archived_at then new.archived_at := old.archived_at; end if;
  end if;
  if new.deleted_at is distinct from old.deleted_at
     and not (lead or old.created_by = auth.uid() or public.my_role() = 'admin') then
    raise exception 'Löschen und Wiederherstellen darf nur Ersteller, Leitung oder Admin';
  end if;
  return new;
end $$;
drop trigger if exists guard_project_update on public.projects;
create trigger guard_project_update before update on public.projects
  for each row execute function public.guard_project();

-- ---------- Beitrittsanfragen ----------
create table if not exists public.join_requests (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  note       text not null default '',
  status     text not null default 'offen' check (status in ('offen','angenommen','abgelehnt')),
  decided_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists join_requests_open on public.join_requests (project_id, user_id) where status = 'offen';

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('nachricht','zuordnung','status','faellig','eskalation','umfrage','beitritt'));

create or replace function public.join_request_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare pt text; who text;
begin
  select title into pt from public.projects where id = new.project_id;
  select name into who from public.profiles where id = new.user_id;
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct u, new.project_id, 'beitritt',
         coalesce(who, 'Jemand') || ' möchte „' || coalesce(pt, '') || '“ beitreten.'
  from (select m.user_id as u from public.project_members m
          where m.project_id = new.project_id and m.role = 'leitung'
        union select p.created_by from public.projects p where p.id = new.project_id and p.created_by is not null) q
  where u <> new.user_id;
  return new;
end $$;
drop trigger if exists join_request_after_insert on public.join_requests;
create trigger join_request_after_insert after insert on public.join_requests
  for each row execute function public.join_request_after_insert();

create or replace function public.join_request_after_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare pt text;
begin
  if old.status = 'offen' and new.status <> 'offen' then
    select title into pt from public.projects where id = new.project_id;
    if new.status = 'angenommen' then
      insert into public.project_members (project_id, user_id, role)
      values (new.project_id, new.user_id, 'mitglied') on conflict do nothing;
    end if;
    insert into public.notifications (user_id, project_id, kind, text)
    values (new.user_id, case when new.status = 'angenommen' then new.project_id end, 'beitritt',
            case when new.status = 'angenommen'
                 then 'Du bist jetzt Mitglied bei „' || coalesce(pt, '') || '“.'
                 else 'Deine Anfrage für „' || coalesce(pt, '') || '“ wurde abgelehnt.' end);
  end if;
  return new;
end $$;
drop trigger if exists join_request_after_update on public.join_requests;
create trigger join_request_after_update after update on public.join_requests
  for each row execute function public.join_request_after_update();

create or replace function public.join_request_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare pr public.projects;
begin
  select * into pr from public.projects where id = new.project_id;
  if pr.id is null or pr.parent_id is not null or pr.visibility <> 'geschlossen' then
    raise exception 'Für dieses Projekt ist keine Anfrage möglich';
  end if;
  if public.my_role() is null or public.my_role() = 'gast' then
    raise exception 'Gäste können keine Beitrittsanfrage stellen';
  end if;
  if public.can_view_u(new.user_id, new.project_id) and not public.is_vorstand() then
    raise exception 'Du bist bereits beteiligt';
  end if;
  new.status := 'offen';
  return new;
end $$;
drop trigger if exists join_request_guard on public.join_requests;
create trigger join_request_guard before insert on public.join_requests
  for each row execute function public.join_request_guard();

-- Vorschau geschlossener Projekte: Titel, Zeitraum, Leitung (ohne Inhalt)
create or replace view public.project_stubs as
select p.id, p.title, p.start_date, p.due_date, p.start_time, p.end_time, p.visibility, p.status,
       coalesce((select array_agg(pr.name order by pr.name)
                 from public.project_members m join public.profiles pr on pr.id = m.user_id
                 where m.project_id = p.id and m.role = 'leitung'), '{}') as leitung,
       (select j.status from public.join_requests j
         where j.project_id = p.id and j.user_id = auth.uid() order by j.created_at desc limit 1) as my_request
from public.projects p
where p.parent_id is null and p.visibility = 'geschlossen'
  and p.deleted_at is null and p.archived_at is null
  and coalesce(public.my_role(), 'gast') <> 'gast';
revoke all on public.project_stubs from anon, public;
grant select on public.project_stubs to authenticated;

-- ---------- Änderungsverlauf ----------
create table if not exists public.audit_log (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  user_id    uuid,
  action     text not null,
  project_id uuid,
  entity     text not null,
  summary    text not null default '',
  old        jsonb,
  new        jsonb
);
create index if not exists audit_log_project on public.audit_log (project_id, at desc);
alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select to authenticated
  using ((project_id is null and public.my_role() in ('admin','vorstand'))
         or (project_id is not null and public.can_view(project_id)));

create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; pid uuid; summ text; who uuid := auth.uid(); nm text;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
  if tg_table_name = 'projects' then
    if tg_op = 'UPDATE' and (o - 'sort' - 'root_id') = (n - 'sort' - 'root_id') then return null; end if;
    pid := coalesce((n->>'id')::uuid, (o->>'id')::uuid);
    nm := coalesce(n->>'title', o->>'title');
    summ := case tg_op when 'INSERT' then 'angelegt' when 'DELETE' then 'endgültig gelöscht'
            else case when (o->>'deleted_at') is distinct from (n->>'deleted_at')
                      then case when n->>'deleted_at' is null then 'wiederhergestellt' else 'in den Papierkorb' end
                      when (o->>'archived_at') is distinct from (n->>'archived_at')
                      then case when n->>'archived_at' is null then 'aus dem Archiv geholt' else 'archiviert' end
                      when (o->>'visibility') is distinct from (n->>'visibility') then 'Sichtbarkeit geändert'
                      else 'geändert' end end;
    summ := '„' || nm || '“ ' || summ;
    insert into public.audit_log (user_id, action, project_id, entity, summary, old, new)
    values (who, tg_op, pid, 'projekt', summ, o, n);
  elsif tg_table_name = 'project_members' then
    pid := coalesce((n->>'project_id')::uuid, (o->>'project_id')::uuid);
    select name into nm from public.profiles where id = coalesce((n->>'user_id')::uuid, (o->>'user_id')::uuid);
    summ := coalesce(nm, '?') || ' (' || coalesce(n->>'role', o->>'role') || ') ' ||
            case tg_op when 'INSERT' then 'eingetragen' when 'DELETE' then 'entfernt' else 'geändert' end ||
            case when who is null then ' [Datenbank]' else '' end;
    if tg_op = 'UPDATE' and (o->>'role') is not distinct from (n->>'role') then return null; end if;
    insert into public.audit_log (user_id, action, project_id, entity, summary, old, new)
    values (who, tg_op, pid, 'zuordnung', summ, o, n);
  elsif tg_table_name = 'profiles' then
    if tg_op = 'UPDATE' and (o->>'role') is not distinct from (n->>'role')
       and (o->>'status') is not distinct from (n->>'status')
       and (o->>'gast_bis') is not distinct from (n->>'gast_bis') then return null; end if;
    insert into public.audit_log (user_id, action, project_id, entity, summary, old, new)
    values (who, tg_op, null, 'person',
            coalesce(n->>'name', o->>'name') || ': Rolle ' || coalesce(n->>'role', '-') || ', Status ' || coalesce(n->>'status', '-') ||
            case when who is null then ' [Datenbank]' else '' end, o, n);
  end if;
  return null;
end $$;
drop trigger if exists audit_projects on public.projects;
create trigger audit_projects after insert or update or delete on public.projects
  for each row execute function public.audit_trigger();
drop trigger if exists audit_members on public.project_members;
create trigger audit_members after insert or update or delete on public.project_members
  for each row execute function public.audit_trigger();
drop trigger if exists audit_profiles on public.profiles;
create trigger audit_profiles after insert or update or delete on public.profiles
  for each row execute function public.audit_trigger();

-- ---------- Zugriffsregeln neu aufbauen ----------
alter table public.groups          enable row level security;
alter table public.group_members   enable row level security;
alter table public.project_groups  enable row level security;
alter table public.join_requests   enable row level security;
revoke all on public.groups, public.group_members, public.project_groups, public.join_requests from anon;

-- alle bisherigen Regeln dieser Tabellen entfernen (Namen egal)
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies
           where (schemaname = 'public' and tablename in (
                    'projects','project_members','messages','rsvps','shifts','shift_signups',
                    'checklist_items','polls','poll_options','poll_votes',
                    'groups','group_members','project_groups','join_requests'))
              or (schemaname = 'storage' and tablename = 'objects' and policyname like 'chatfiles%')
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Projekte
create policy projects_select on public.projects for select to authenticated
  using (public.can_view(id) or (created_by = auth.uid() and created_at = now()));
create policy projects_insert on public.projects for insert to authenticated
  with check (created_by = auth.uid() and (
      (parent_id is null and public.my_role() in ('admin','vorstand','projektleiter'))
      or (parent_id is not null and public.can_edit(parent_id))));
create policy projects_update on public.projects for update to authenticated
  using (public.can_edit(id) or (public.can_view(id) and public.is_leitung(root_id)))
  with check (public.can_view(id));
create policy projects_delete on public.projects for delete to authenticated
  using (public.can_view(id) and (public.my_role() = 'admin' or created_by = auth.uid() or public.is_leitung(root_id)));

-- Zuordnungen
create policy members_select on public.project_members for select to authenticated
  using (user_id = auth.uid() or public.can_view(project_id));
create policy members_insert on public.project_members for insert to authenticated
  with check (public.member_ok(project_id, role, user_id));
create policy members_update on public.project_members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy members_delete on public.project_members for delete to authenticated
  using (user_id = auth.uid() or public.member_ok(project_id, role, user_id));

-- Chat
create policy messages_select on public.messages for select to authenticated
  using (public.can_view(project_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (user_id = auth.uid() and public.can_interact(project_id));
create policy messages_delete on public.messages for delete to authenticated
  using (user_id = auth.uid() or (public.my_role() = 'admin' and public.can_view(project_id)));

-- Zu-/Absagen
create policy rsvps_select on public.rsvps for select to authenticated using (public.can_view(project_id));
create policy rsvps_write on public.rsvps for all to authenticated
  using (user_id = auth.uid() and public.can_interact(project_id))
  with check (user_id = auth.uid() and public.can_interact(project_id));

-- Schichten
create policy shifts_select on public.shifts for select to authenticated using (public.can_view(project_id));
create policy shifts_insert on public.shifts for insert to authenticated
  with check (created_by = auth.uid() and public.can_edit(project_id));
create policy shifts_update on public.shifts for update to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'))
  with check (public.can_edit(project_id));
create policy shifts_delete on public.shifts for delete to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'));
create policy signups_select on public.shift_signups for select to authenticated
  using (exists (select 1 from public.shifts s where s.id = shift_id and public.can_view(s.project_id)));
create policy signups_insert on public.shift_signups for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.shifts s where s.id = shift_id and public.can_interact(s.project_id)));
create policy signups_delete on public.shift_signups for delete to authenticated
  using (user_id = auth.uid()
         or (public.my_role() = 'admin'
             and exists (select 1 from public.shifts s where s.id = shift_id and public.can_view(s.project_id))));

-- Checklisten (Gäste dürfen abhaken, aber nicht anlegen)
create policy checks_select on public.checklist_items for select to authenticated using (public.can_view(project_id));
create policy checks_insert on public.checklist_items for insert to authenticated with check (public.can_edit(project_id));
create policy checks_update on public.checklist_items for update to authenticated
  using (public.can_interact(project_id)) with check (public.can_interact(project_id));
create policy checks_delete on public.checklist_items for delete to authenticated using (public.can_edit(project_id));

-- Umfragen (Gäste dürfen abstimmen)
create policy polls_select on public.polls for select to authenticated using (public.can_view(project_id));
create policy polls_insert on public.polls for insert to authenticated
  with check (created_by = auth.uid() and public.can_edit(project_id));
create policy polls_update on public.polls for update to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'))
  with check (public.can_edit(project_id));
create policy polls_delete on public.polls for delete to authenticated
  using (public.can_edit(project_id) and (created_by = auth.uid() or public.my_role() = 'admin'));
create policy popt_select on public.poll_options for select to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id and public.can_view(p.project_id)));
create policy popt_insert on public.poll_options for insert to authenticated
  with check (exists (select 1 from public.polls p where p.id = poll_id and p.created_by = auth.uid()
                      and public.can_edit(p.project_id)));
create policy pvote_select on public.poll_votes for select to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id and public.can_view(p.project_id)));
create policy pvote_insert on public.poll_votes for insert to authenticated
  with check (user_id = auth.uid()
              and exists (select 1 from public.polls p where p.id = poll_id and public.can_interact(p.project_id)));
create policy pvote_delete on public.poll_votes for delete to authenticated
  using (user_id = auth.uid()
         and exists (select 1 from public.polls p where p.id = poll_id and not p.closed and public.can_interact(p.project_id)));

-- Gruppen: alle sehen, Admin und Vorstand verwalten
create policy groups_select on public.groups for select to authenticated using (public.is_active());
create policy groups_write on public.groups for all to authenticated
  using (public.my_role() in ('admin','vorstand')) with check (public.my_role() in ('admin','vorstand'));
create policy gmembers_select on public.group_members for select to authenticated using (public.is_active());
create policy gmembers_write on public.group_members for all to authenticated
  using (public.my_role() in ('admin','vorstand')) with check (public.my_role() in ('admin','vorstand'));
create policy pgroups_select on public.project_groups for select to authenticated using (public.can_view(project_id));
create policy pgroups_write on public.project_groups for all to authenticated
  using (public.is_leitung(project_id)) with check (public.is_leitung(project_id));

-- Beitrittsanfragen
create policy jr_select on public.join_requests for select to authenticated
  using (user_id = auth.uid() or public.is_leitung(project_id));
create policy jr_insert on public.join_requests for insert to authenticated
  with check (user_id = auth.uid());
create policy jr_update on public.join_requests for update to authenticated
  using (public.is_leitung(project_id)) with check (public.is_leitung(project_id));
create policy jr_delete on public.join_requests for delete to authenticated
  using (user_id = auth.uid() and status = 'offen');

-- Dateien im Chat
create policy chatfiles_select on storage.objects for select to authenticated
  using (bucket_id = 'chat-files' and public.can_view(((storage.foldername(name))[1])::uuid));
create policy chatfiles_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-files' and public.can_interact(((storage.foldername(name))[1])::uuid));
create policy chatfiles_delete on storage.objects for delete to authenticated
  using (bucket_id = 'chat-files' and public.can_view(((storage.foldername(name))[1])::uuid)
         and (owner = auth.uid() or public.my_role() = 'admin'));

-- Live-Updates für neue Tabellen
do $$
declare t text;
begin
  foreach t in array array['groups','group_members','project_groups','join_requests']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- Rechte-Vorschau für Admins ----------
create or replace function public.rights_preview(target uuid)
returns table (root_id uuid, title text, visibility text, level text, sees_content boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if public.my_role() <> 'admin' then raise exception 'Nur für Admins'; end if;
  return query
  select p.id,
         case when p.visibility = 'geheim' and not public.can_view(p.id) then '(geheimes Projekt)' else p.title end,
         p.visibility,
         case
           when p.created_by = target then 'Ersteller'
           when exists (select 1 from public.project_members m where m.project_id = p.id and m.user_id = target and m.role = 'leitung') then 'Leitung'
           when exists (select 1 from public.project_members m join public.projects x on x.id = m.project_id
                        where x.root_id = p.id and m.user_id = target) then 'Mitglied'
           when exists (select 1 from public.project_groups g join public.group_members gm on gm.group_id = g.group_id
                        where g.project_id = p.id and gm.user_id = target) then 'über Gruppe'
           when public.can_view_u(target, p.id) then case p.visibility when 'offen' then 'sieht alles (offen)' else 'sieht alles (Vorstand)' end
           when p.visibility = 'geschlossen' then 'nur Titel, kann anfragen'
           else 'unsichtbar' end,
         public.can_view_u(target, p.id)
  from public.projects p
  where p.parent_id is null and p.deleted_at is null
  order by p.title;
end $$;
revoke all on function public.rights_preview(uuid) from public, anon;
grant execute on function public.rights_preview(uuid) to authenticated;

-- ---------- Komplett-Backup (nur im SQL Editor aufrufen: select public.backup_all();) ----------
create or replace function public.backup_all() returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb := '{}'::jsonb; t text; j jsonb;
begin
  foreach t in array array['profiles','profile_emails','projects','project_members','messages','notifications',
      'rsvps','shifts','shift_signups','checklist_items','polls','poll_options','poll_votes',
      'groups','group_members','project_groups','join_requests','audit_log','app_meta']
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    res := res || jsonb_build_object(t, j);
  end loop;
  return jsonb_build_object('version', '2.0.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

-- ---------- Papierkorb und Archiv: automatisch aufräumen, Erinnerungen ----------
create or replace function public.daily_jobs_notify() returns void
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Europe/Berlin')::date;
  r record; n int; k text;
begin
  -- Erinnerungen: 3 Tage und 1 Tag vor Fälligkeit, an das Team der Aufgabe (nur aktive, nicht archivierte)
  for r in
    select p.id, p.title, p.due_date, (p.due_date - today) as d
    from public.projects p join public.projects rt on rt.id = p.root_id
    where p.status <> 'erledigt' and p.due_date is not null
      and p.deleted_at is null and rt.deleted_at is null and rt.archived_at is null
      and (p.due_date - today) in (3, 1)
      and not exists (select 1 from public.projects c where c.parent_id = p.id)
  loop
    k := 'rem' || r.d;
    insert into public.job_log(kind, ref, day) values (k, r.id, today) on conflict do nothing;
    get diagnostics n = row_count;
    if n = 1 then
      insert into public.notifications (user_id, project_id, kind, text)
      select distinct m.user_id, r.id, 'faellig',
             'Erinnerung: „' || r.title || '“ ist ' ||
             case r.d when 1 then 'morgen' else 'in 3 Tagen' end || ' fällig.'
      from public.project_members m
      join public.profiles pr on pr.id = m.user_id and pr.status = 'active'
      where m.project_id in (select c.id from public.project_chain(r.id) c)
        and not m.muted;
    end if;
  end loop;

  -- Eskalation: Admins und Leitung, nur für Aufgaben, die sie auch sehen dürfen (geheime nie ohne Mitgliedschaft)
  for r in
    with leaf as (
      select p.id, p.due_date, p.root_id as root,
             not exists (select 1 from public.project_members m
                         where m.project_id = p.id and m.role = 'verantwortlich') as unowned
      from public.projects p join public.projects rt on rt.id = p.root_id
      where p.status <> 'erledigt' and p.due_date is not null
        and p.deleted_at is null and rt.deleted_at is null and rt.archived_at is null
        and rt.visibility <> 'geheim'
        and not exists (select 1 from public.projects c where c.parent_id = p.id)
        and ((p.due_date - today) <= 0
             or ((p.due_date - today) < 7
                 and not exists (select 1 from public.project_members m
                                 where m.project_id = p.id and m.role = 'verantwortlich')))
    ),
    rcpt as (
      select pr.id as uid, null::uuid as root from public.profiles pr
        where pr.status = 'active' and pr.role = 'admin'
      union
      select m.user_id, m.project_id from public.project_members m
        join public.profiles pr on pr.id = m.user_id and pr.status = 'active'
        where m.role = 'leitung'
    )
    select rc.uid,
           count(distinct l.id) as total,
           count(distinct l.id) filter (where l.unowned) as unowned,
           count(distinct l.id) filter (where (l.due_date - today) <= 0) as late
    from rcpt rc join leaf l on (rc.root is null or rc.root = l.root)
    where public.can_view_u(rc.uid, l.id)
    group by rc.uid
  loop
    insert into public.job_log(kind, ref, day) values ('esc', r.uid, today) on conflict do nothing;
    get diagnostics n = row_count;
    if n = 1 then
      insert into public.notifications (user_id, project_id, kind, text)
      values (r.uid, null, 'eskalation',
              'Eskalation: ' || r.total || case when r.total = 1 then ' Aufgabe braucht' else ' Aufgaben brauchen' end ||
              ' Aufmerksamkeit (' || r.unowned || ' unbesetzt, ' || r.late || ' fällig oder überfällig).');
    end if;
  end loop;

  delete from public.job_log where day < today - 30;
end $$;
revoke all on function public.daily_jobs_notify() from public, anon, authenticated;

create or replace function public.daily_jobs() returns void
language plpgsql security definer set search_path = public as $$
begin
  -- archivierte Projekte nach 2 Jahren in den Papierkorb
  update public.projects set deleted_at = now()
   where parent_id is null and archived_at is not null and deleted_at is null
     and archived_at < now() - interval '2 years';
  -- Papierkorb nach 30 Tagen endgültig leeren
  delete from public.projects where deleted_at is not null and deleted_at < now() - interval '30 days';
  -- abgelaufene Gäste sperren nichts, sie verlieren nur den Zugriff (siehe my_role); Verlauf 1 Jahr
  delete from public.audit_log where at < now() - interval '1 year';
  perform public.daily_jobs_notify();
end $$;
revoke all on function public.daily_jobs() from public, anon;
grant execute on function public.daily_jobs() to authenticated;

-- Fertig. Kontrolle: select * from public.app_meta;

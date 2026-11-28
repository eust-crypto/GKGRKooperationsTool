-- KooperationsTool, Skript 5: Zu-/Absagen, Schichtplan, Checklisten, Umfragen,
-- Erinnerungen und Eskalation. Im Supabase SQL Editor einmal ausführen.
-- Das Skript kann gefahrlos mehrfach laufen.

-- ---------- Mitteilungsarten erweitern ----------
do $$
declare c text;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.notifications'::regclass and contype = 'c'
             and pg_get_constraintdef(oid) like '%kind%'
  loop
    execute format('alter table public.notifications drop constraint %I', c);
  end loop;
end $$;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('nachricht','zuordnung','status','faellig','eskalation','umfrage'));

-- ---------- Zu- und Absagen ----------
alter table public.projects add column if not exists rsvp boolean not null default false;

create table if not exists public.rsvps (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  answer     text not null check (answer in ('ja','nein','vielleicht')),
  updated_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- ---------- Schichtplan ----------
create table if not exists public.shifts (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title      text not null check (length(trim(title)) > 0),
  zeit       text not null default '',
  slots      int  not null default 1 check (slots between 1 and 100),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.shift_signups (
  shift_id uuid not null references public.shifts(id) on delete cascade,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (shift_id, user_id)
);

create or replace function public.check_shift_capacity() returns trigger
language plpgsql security definer set search_path = public as $$
declare cap int; used int;
begin
  select slots into cap from public.shifts where id = new.shift_id for update;
  select count(*) into used from public.shift_signups where shift_id = new.shift_id;
  if used >= cap then
    raise exception 'Diese Schicht ist schon voll besetzt.';
  end if;
  return new;
end $$;
drop trigger if exists check_shift_capacity on public.shift_signups;
create trigger check_shift_capacity before insert on public.shift_signups
  for each row execute function public.check_shift_capacity();

-- ---------- Checklisten ----------
create table if not exists public.checklist_items (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  text       text not null check (length(trim(text)) > 0),
  done       boolean not null default false,
  sort       int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Umfragen ----------
create table if not exists public.polls (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  question   text not null check (length(trim(question)) > 0),
  multi      boolean not null default false,
  closed     boolean not null default false,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.poll_options (
  id      uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  text    text not null check (length(trim(text)) > 0),
  sort    int not null default 0
);
create table if not exists public.poll_votes (
  option_id uuid not null references public.poll_options(id) on delete cascade,
  poll_id   uuid not null references public.polls(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (option_id, user_id)
);

-- Bei Einzelauswahl ersetzt eine neue Stimme die alte; geschlossene Umfragen nehmen keine Stimmen an.
create or replace function public.poll_vote_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.polls;
begin
  select * into p from public.polls where id = new.poll_id;
  if p.closed then raise exception 'Diese Umfrage ist geschlossen.'; end if;
  if not p.multi then
    delete from public.poll_votes where poll_id = new.poll_id and user_id = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists poll_vote_guard on public.poll_votes;
create trigger poll_vote_guard before insert on public.poll_votes
  for each row execute function public.poll_vote_guard();

-- Neue Umfrage: Team der Ebene bekommt eine Mitteilung
create or replace function public.notify_poll() returns trigger
language plpgsql security definer set search_path = public as $$
declare actor text; ptitle text;
begin
  select name into actor from public.profiles where id = new.created_by;
  select title into ptitle from public.projects where id = new.project_id;
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct m.user_id, new.project_id, 'umfrage',
         coalesce(actor, 'Jemand') || ' hat in „' || coalesce(ptitle, '') || '“ eine Umfrage gestartet: ' || new.question
  from public.project_members m
  join public.profiles p on p.id = m.user_id and p.status = 'active'
  where m.project_id in (select c.id from public.project_chain(new.project_id) c)
    and m.user_id is distinct from new.created_by
    and not m.muted;
  return new;
end $$;
drop trigger if exists notify_poll on public.polls;
create trigger notify_poll after insert on public.polls
  for each row execute function public.notify_poll();

-- ---------- Zugriffsregeln ----------
alter table public.rsvps           enable row level security;
alter table public.shifts          enable row level security;
alter table public.shift_signups   enable row level security;
alter table public.checklist_items enable row level security;
alter table public.polls           enable row level security;
alter table public.poll_options    enable row level security;
alter table public.poll_votes      enable row level security;
revoke all on public.rsvps, public.shifts, public.shift_signups, public.checklist_items,
              public.polls, public.poll_options, public.poll_votes from anon;

do $$ begin
  -- Zu-/Absagen: alle sehen, jeder ändert nur die eigene Antwort
  drop policy if exists rsvps_select on public.rsvps;
  drop policy if exists rsvps_write  on public.rsvps;
  create policy rsvps_select on public.rsvps for select to authenticated using (public.is_active());
  create policy rsvps_write  on public.rsvps for all to authenticated
    using (user_id = auth.uid() and public.is_active())
    with check (user_id = auth.uid() and public.is_active());

  -- Schichten: alle sehen und legen an; ändern oder löschen Ersteller und Admins
  drop policy if exists shifts_select on public.shifts;
  drop policy if exists shifts_insert on public.shifts;
  drop policy if exists shifts_update on public.shifts;
  drop policy if exists shifts_delete on public.shifts;
  create policy shifts_select on public.shifts for select to authenticated using (public.is_active());
  create policy shifts_insert on public.shifts for insert to authenticated
    with check (public.is_active() and created_by = auth.uid());
  create policy shifts_update on public.shifts for update to authenticated
    using (created_by = auth.uid() or public.is_admin()) with check (created_by = auth.uid() or public.is_admin());
  create policy shifts_delete on public.shifts for delete to authenticated
    using (created_by = auth.uid() or public.is_admin());

  drop policy if exists signups_select on public.shift_signups;
  drop policy if exists signups_insert on public.shift_signups;
  drop policy if exists signups_delete on public.shift_signups;
  create policy signups_select on public.shift_signups for select to authenticated using (public.is_active());
  create policy signups_insert on public.shift_signups for insert to authenticated
    with check (user_id = auth.uid() and public.is_active());
  create policy signups_delete on public.shift_signups for delete to authenticated
    using (user_id = auth.uid() or public.is_admin());

  -- Checklisten: alle freigegebenen Mitglieder
  drop policy if exists checks_all on public.checklist_items;
  create policy checks_all on public.checklist_items for all to authenticated
    using (public.is_active()) with check (public.is_active());

  -- Umfragen
  drop policy if exists polls_select on public.polls;
  drop policy if exists polls_insert on public.polls;
  drop policy if exists polls_update on public.polls;
  drop policy if exists polls_delete on public.polls;
  create policy polls_select on public.polls for select to authenticated using (public.is_active());
  create policy polls_insert on public.polls for insert to authenticated
    with check (public.is_active() and created_by = auth.uid());
  create policy polls_update on public.polls for update to authenticated
    using (created_by = auth.uid() or public.is_admin()) with check (created_by = auth.uid() or public.is_admin());
  create policy polls_delete on public.polls for delete to authenticated
    using (created_by = auth.uid() or public.is_admin());

  drop policy if exists popt_select on public.poll_options;
  drop policy if exists popt_insert on public.poll_options;
  create policy popt_select on public.poll_options for select to authenticated using (public.is_active());
  create policy popt_insert on public.poll_options for insert to authenticated
    with check (exists (select 1 from public.polls p where p.id = poll_id and p.created_by = auth.uid()));

  drop policy if exists pvote_select on public.poll_votes;
  drop policy if exists pvote_insert on public.poll_votes;
  drop policy if exists pvote_delete on public.poll_votes;
  create policy pvote_select on public.poll_votes for select to authenticated using (public.is_active());
  create policy pvote_insert on public.poll_votes for insert to authenticated
    with check (user_id = auth.uid() and public.is_active());
  create policy pvote_delete on public.poll_votes for delete to authenticated
    using (user_id = auth.uid()
           and exists (select 1 from public.polls p where p.id = poll_id and not p.closed));
end $$;

-- ---------- Live-Updates ----------
do $$
declare t text;
begin
  foreach t in array array['rsvps','shifts','shift_signups','checklist_items','polls','poll_options','poll_votes']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- Tägliche Aufgaben: Erinnerungen und Eskalation ----------
create table if not exists public.job_log (
  kind text not null,
  ref  uuid not null,
  day  date not null,
  primary key (kind, ref, day)
);
alter table public.job_log enable row level security;
revoke all on public.job_log from anon, authenticated;

create or replace function public.daily_jobs() returns void
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Europe/Berlin')::date;
  r record; n int; k text; days int;
begin
  -- Erinnerungen: 3 Tage und 1 Tag vor Fälligkeit, an das Team der Aufgabe
  for r in
    select p.id, p.title, p.due_date, (p.due_date - today) as d
    from public.projects p
    where p.status <> 'erledigt' and p.due_date is not null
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

  -- Eskalation: Admins und Leitung der Veranstaltung, einmal pro Tag gesammelt
  for r in
    with leaf as (
      select p.id, p.due_date,
             (select c.id from public.project_chain(p.id) c
                join public.projects pp on pp.id = c.id where pp.parent_id is null) as root,
             not exists (select 1 from public.project_members m
                         where m.project_id = p.id and m.role = 'verantwortlich') as unowned
      from public.projects p
      where p.status <> 'erledigt' and p.due_date is not null
        and not exists (select 1 from public.projects c where c.parent_id = p.id)
        and ((p.due_date - today) <= 0
             or ((p.due_date - today) < 7
                 and not exists (select 1 from public.project_members m
                                 where m.project_id = p.id and m.role = 'verantwortlich')))
    ),
    rcpt as (
      select pr.id as uid, null::uuid as root from public.profiles pr
        where pr.status = 'active' and pr.is_admin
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

revoke all on function public.daily_jobs() from public, anon;
grant execute on function public.daily_jobs() to authenticated;

-- Täglich um 07:00 Uhr (Winterzeit) automatisch, wenn pg_cron verfügbar ist.
-- Ohne pg_cron läuft dieselbe Funktion beim ersten App-Start des Tages.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname = 'kt-taeglich';
  perform cron.schedule('kt-taeglich', '0 6 * * *', 'select public.daily_jobs()');
exception when others then
  raise notice 'pg_cron nicht aktiv (%). Die App startet die Tagesjobs beim Öffnen.', sqlerrm;
end $$;

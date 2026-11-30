-- 46 (M126): Vereinskalender. Termine ohne Unterprojekte, für alle oder für Gruppen,
-- optional mit beliebig vielen Umfragen, Push-Erinnerung am Vortag. Idempotent.

create table if not exists public.termine (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(trim(title)) > 0 and char_length(title) <= 120),
  datum        date not null,
  beginn       time,
  ende         time,
  ort          text check (ort is null or char_length(ort) <= 120),
  beschreibung text check (beschreibung is null or char_length(beschreibung) <= 1000),
  created_by   uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists termine_datum on public.termine (datum);
-- Keine Zeile = für alle aktiven Mitglieder (ohne Gäste)
create table if not exists public.termin_groups (
  termin_id uuid not null references public.termine(id) on delete cascade,
  group_id  uuid not null references public.groups(id) on delete cascade,
  primary key (termin_id, group_id)
);
create table if not exists public.termin_polls (
  id         uuid primary key default gen_random_uuid(),
  termin_id  uuid not null references public.termine(id) on delete cascade,
  question   text not null check (length(trim(question)) > 0 and char_length(question) <= 200),
  multi      boolean not null default false,
  closed     boolean not null default false,
  sort       int not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.termin_options (
  id        uuid primary key default gen_random_uuid(),
  poll_id   uuid not null references public.termin_polls(id) on delete cascade,
  termin_id uuid not null references public.termine(id) on delete cascade,
  text      text not null check (length(trim(text)) > 0 and char_length(text) <= 120),
  sort      int not null default 0
);
create table if not exists public.termin_votes (
  option_id  uuid not null references public.termin_options(id) on delete cascade,
  poll_id    uuid not null references public.termin_polls(id) on delete cascade,
  termin_id  uuid not null references public.termine(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (option_id, user_id)
);
-- Entfolgen (privat): nur die Person selbst sieht ihre Zeile. Keine Aktuell-Hinweise, keine Erinnerung.
create table if not exists public.termin_unfollow (
  termin_id  uuid not null references public.termine(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (termin_id, user_id)
);
create table if not exists public.termin_reminders (
  termin_id uuid not null references public.termine(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  primary key (termin_id, user_id)
);

-- Ist der Termin für diese Person bestimmt?
create or replace function public.termin_for(t uuid, u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when not exists (select 1 from public.termin_groups g where g.termin_id = t)
      then exists (select 1 from public.profiles p where p.id = u and p.status = 'active' and p.role <> 'gast')
    else exists (select 1 from public.termin_groups g join public.group_members m on m.group_id = g.group_id
                 where g.termin_id = t and m.user_id = u)
  end
$$;
create or replace function public.termin_sees(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and (public.my_role() in ('admin','vorstand')
    or exists (select 1 from public.termine x where x.id = t and x.created_by = auth.uid())
    or public.termin_for(t, auth.uid()))
$$;
-- Anlegen: Admin, Vorstand, Projektleiter. Ändern/Löschen: Ersteller, Admin, Vorstand.
create or replace function public.termin_edit(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() in ('admin','vorstand')
    or (public.my_role() = 'projektleiter' and exists (select 1 from public.termine x where x.id = t and x.created_by = auth.uid()))
$$;

alter table public.termine        enable row level security;
alter table public.termin_groups  enable row level security;
alter table public.termin_polls  enable row level security;
alter table public.termin_options enable row level security;
alter table public.termin_votes   enable row level security;
alter table public.termin_reminders enable row level security;
alter table public.termin_unfollow enable row level security;
revoke all on public.termine, public.termin_groups, public.termin_polls, public.termin_options, public.termin_votes, public.termin_reminders, public.termin_unfollow from anon;

drop policy if exists termine_select on public.termine;
drop policy if exists termine_insert on public.termine;
drop policy if exists termine_update on public.termine;
drop policy if exists termine_delete on public.termine;
create policy termine_select on public.termine for select to authenticated using (public.termin_sees(id));
create policy termine_insert on public.termine for insert to authenticated
  with check (public.my_role() in ('admin','vorstand','projektleiter') and created_by = auth.uid());
create policy termine_update on public.termine for update to authenticated using (public.termin_edit(id)) with check (public.termin_edit(id));
create policy termine_delete on public.termine for delete to authenticated using (public.termin_edit(id));

drop policy if exists tgroups_select on public.termin_groups;
drop policy if exists tgroups_write  on public.termin_groups;
create policy tgroups_select on public.termin_groups for select to authenticated using (public.termin_sees(termin_id));
create policy tgroups_write  on public.termin_groups for all to authenticated using (public.termin_edit(termin_id)) with check (public.termin_edit(termin_id));

drop policy if exists tpolls_select on public.termin_polls;
drop policy if exists tpolls_write  on public.termin_polls;
create policy tpolls_select on public.termin_polls for select to authenticated using (public.termin_sees(termin_id));
create policy tpolls_write  on public.termin_polls for all to authenticated using (public.termin_edit(termin_id)) with check (public.termin_edit(termin_id));

drop policy if exists toptions_select on public.termin_options;
drop policy if exists toptions_write  on public.termin_options;
create policy toptions_select on public.termin_options for select to authenticated using (public.termin_sees(termin_id));
create policy toptions_write  on public.termin_options for all to authenticated using (public.termin_edit(termin_id)) with check (public.termin_edit(termin_id));

drop policy if exists tvotes_select on public.termin_votes;
drop policy if exists tvotes_insert on public.termin_votes;
drop policy if exists tvotes_delete on public.termin_votes;
create policy tvotes_select on public.termin_votes for select to authenticated using (public.termin_sees(termin_id));
create policy tvotes_insert on public.termin_votes for insert to authenticated
  with check (user_id = auth.uid() and public.termin_for(termin_id, auth.uid())
    and exists (select 1 from public.termin_polls q where q.id = poll_id and q.termin_id = termin_votes.termin_id and not q.closed)
    and exists (select 1 from public.termin_options o where o.id = option_id and o.poll_id = termin_votes.poll_id));
create policy tvotes_delete on public.termin_votes for delete to authenticated using (user_id = auth.uid());

drop policy if exists tunfollow_own on public.termin_unfollow;
create policy tunfollow_own on public.termin_unfollow for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.termin_sees(termin_id));

-- Bei Einzelauswahl ersetzt eine neue Stimme die alte.
create or replace function public.termin_vote_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not (select multi from public.termin_polls where id = new.poll_id) then
    delete from public.termin_votes where poll_id = new.poll_id and user_id = new.user_id and option_id <> new.option_id;
  end if;
  return new;
end $$;
drop trigger if exists termin_vote_guard on public.termin_votes;
create trigger termin_vote_guard before insert on public.termin_votes for each row execute function public.termin_vote_guard();

-- Push-Erinnerung am Vortag an alle, für die der Termin bestimmt ist (über notifications -> send-push).
create or replace function public.send_termin_reminders() returns integer
language plpgsql security definer set search_path = public as $$
declare tomorrow date := (now() at time zone 'Europe/Berlin')::date + 1; n integer;
begin
  with due as (
    select t.id as tid, t.title, t.beginn, t.ort, p.id as uid
    from public.termine t join public.profiles p on p.status = 'active'
    where t.datum = tomorrow and public.termin_for(t.id, p.id)
      and not exists (select 1 from public.termin_unfollow f where f.termin_id = t.id and f.user_id = p.id)
  ), ins as (
    insert into public.termin_reminders (termin_id, user_id) select tid, uid from due
    on conflict do nothing returning termin_id, user_id
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select d.uid, null, 'erinnerung',
         'Morgen: „' || d.title || '“'
         || case when d.beginn is not null then ' um ' || to_char(d.beginn, 'HH24:MI') || ' Uhr' else '' end
         || case when coalesce(d.ort, '') <> '' then ', ' || d.ort else '' end || '.'
  from due d join ins i on i.termin_id = d.tid and i.user_id = d.uid;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.send_termin_reminders() from public, anon, authenticated;

-- Täglich um 17:00 UTC (18 Uhr Winterzeit, 19 Uhr Sommerzeit).
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('termin-erinnerungen') where exists (select 1 from cron.job where jobname = 'termin-erinnerungen');
  perform cron.schedule('termin-erinnerungen', '0 17 * * *', 'select public.send_termin_reminders()');
exception when others then
  raise notice 'pg_cron nicht verfügbar (%).', sqlerrm;
end $$;

-- Realtime für die neuen Tabellen
do $$ declare t text; begin
  foreach t in array array['termine','termin_groups','termin_polls','termin_options','termin_votes'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then null; end;
  end loop;
end $$;

notify pgrst, 'reload schema';

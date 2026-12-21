-- 78_direkt_zuordnen.sql  (M269 Direkt zuordnen, Version 3.5.0, live 21.12.2026)
-- Projektleitung (bei Terminen: Ersteller) teilt Personen direkt in Dienste und Besetzungs-Plätze ein.
-- Die Person bekommt eine Mitteilung (Push über send-push, Nachtruhe und push_gate gelten) und bestätigt in Neues.
-- Bis zur Bestätigung: Zeile mit bestaetigt=false, hält den Platz (Max/Plätze), zählt nicht für Min.
-- „Kann nicht“ (oder späteres Austragen) löscht die Zeile; die einteilende Person bekommt eine Absage in Neues.
-- Art: 'dienst' (ref = shifts.id), 'bes' (ref = poll_options.id), 'tbes' (ref = termin_options.id). Idempotent.

alter table public.shift_signups add column if not exists bestaetigt boolean not null default true;
alter table public.shift_signups add column if not exists eingeteilt_von uuid references public.profiles(id) on delete set null;
alter table public.poll_votes    add column if not exists bestaetigt boolean not null default true;
alter table public.poll_votes    add column if not exists eingeteilt_von uuid references public.profiles(id) on delete set null;
alter table public.termin_votes  add column if not exists bestaetigt boolean not null default true;
alter table public.termin_votes  add column if not exists eingeteilt_von uuid references public.profiles(id) on delete set null;

-- Absagen an die einteilende Person (sie sieht sie in Neues, bis sie „Gesehen“ tippt)
create table if not exists public.zuordnung_absagen (
  id         uuid primary key default gen_random_uuid(),
  an_user    uuid not null references public.profiles(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  art        text not null check (art in ('dienst','bes','tbes')),
  ref_id     uuid,
  titel      text not null default '',
  project_id uuid references public.projects(id) on delete cascade,
  termin_id  uuid references public.termine(id) on delete cascade,
  grund      text check (grund is null or char_length(grund) <= 200),
  spaeter    boolean not null default false,
  gesehen    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists zuordnung_absagen_an on public.zuordnung_absagen (an_user, gesehen);
alter table public.zuordnung_absagen enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zuordnung_absagen' and policyname = 'zabs_select') then
    create policy zabs_select on public.zuordnung_absagen for select to authenticated using (an_user = auth.uid());
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zuordnung_absagen' and policyname = 'zabs_update') then
    create policy zabs_update on public.zuordnung_absagen for update to authenticated using (an_user = auth.uid()) with check (an_user = auth.uid());
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'zuordnung_absagen' and policyname = 'zabs_delete') then
    create policy zabs_delete on public.zuordnung_absagen for delete to authenticated using (an_user = auth.uid());
  end if;
end $$;
-- Insert nur über die Funktionen unten (security definer)

-- Hauptprojekt eines Eintrags
create or replace function public.dz_root(pid uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select coalesce(root_id, id) from public.projects where id = pid
$$;

-- Darf die angemeldete Person für diesen Eintrag einteilen?
create or replace function public.dz_darf(p_art text, p_ref uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case p_art
    when 'dienst' then public.is_leitung(public.dz_root((select project_id from public.shifts where id = p_ref)))
    when 'bes'    then public.is_leitung(public.dz_root((select q.project_id from public.poll_options o join public.polls q on q.id = o.poll_id where o.id = p_ref)))
    when 'tbes'   then public.is_active() and (public.my_role() = 'admin'
                       or exists (select 1 from public.termin_options o join public.termine t on t.id = o.termin_id
                                  where o.id = p_ref and t.created_by = auth.uid()))
    else false end
$$;

-- Darf diese Person eingeteilt werden? Nur aktive Mitglieder aus den Gruppen des Projekts/Termins
-- (beim Projekt zusätzlich alle, die im Projekt eingetragen sind).
create or replace function public.dz_waehlbar(p_art text, p_ref uuid, p_user uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r uuid; t uuid;
begin
  if not exists (select 1 from public.profiles where id = p_user and status = 'active') then return false; end if;
  if p_art = 'tbes' then
    select termin_id into t from public.termin_options where id = p_ref;
    return public.termin_for(t, p_user);
  end if;
  if p_art = 'dienst' then select public.dz_root(project_id) into r from public.shifts where id = p_ref;
  else select public.dz_root(q.project_id) into r from public.poll_options o join public.polls q on q.id = o.poll_id where o.id = p_ref; end if;
  return exists (select 1 from public.project_groups pg join public.group_members gm on gm.group_id = pg.group_id
                 where pg.project_id = r and gm.user_id = p_user)
      or exists (select 1 from public.project_members m join public.projects p on p.id = m.project_id
                 where coalesce(p.root_id, p.id) = r and m.user_id = p_user);
end $$;

-- Beschreibung für Mitteilungen: Titel, Projekt-ID, Termin-ID
create or replace function public.dz_info(p_art text, p_ref uuid, out titel text, out pid uuid, out tid uuid)
language plpgsql stable security definer set search_path = public as $$
begin
  if p_art = 'dienst' then
    select 'Dienst „' || s.title || '“' || coalesce(' am ' || to_char(s.datum, 'DD.MM.'), ''), s.project_id, null
      into titel, pid, tid from public.shifts s where s.id = p_ref;
  elsif p_art = 'bes' then
    select '„' || o.text || '“ (' || q.question || ')', q.project_id, null
      into titel, pid, tid from public.poll_options o join public.polls q on q.id = o.poll_id where o.id = p_ref;
  else
    select '„' || o.text || '“ (' || t.title || ', ' || to_char(t.datum, 'DD.MM.') || ')', null, t.id
      into titel, pid, tid from public.termin_options o join public.termine t on t.id = o.termin_id where o.id = p_ref;
  end if;
end $$;

-- Einteilen: legt unbestätigte Zeilen an und schickt eine Mitteilung (-> Push)
create or replace function public.zuordnen(p_art text, p_ref uuid, p_users uuid[]) returns integer
language plpgsql security definer set search_path = public as $$
declare u uuid; n integer := 0; i record; ich text; o record;
begin
  if not public.dz_darf(p_art, p_ref) then raise exception 'Nur die Projektleitung kann Personen einteilen.'; end if;
  select * into i from public.dz_info(p_art, p_ref);
  select name into ich from public.profiles where id = auth.uid();
  foreach u in array coalesce(p_users, '{}') loop
    if u = auth.uid() then continue; end if;
    if not public.dz_waehlbar(p_art, p_ref, u) then raise exception 'Diese Person gehört nicht zu den Gruppen des Eintrags.'; end if;
    if p_art = 'dienst' then
      if exists (select 1 from public.shift_signups where shift_id = p_ref and user_id = u) then continue; end if;
      insert into public.shift_signups (shift_id, user_id, bestaetigt, eingeteilt_von) values (p_ref, u, false, auth.uid());
      delete from public.shift_nos where shift_id = p_ref and user_id = u;
    elsif p_art = 'bes' then
      select * into o from public.poll_options where id = p_ref;
      if exists (select 1 from public.poll_votes where poll_id = o.poll_id and user_id = u) then continue; end if;
      insert into public.poll_votes (option_id, poll_id, user_id, bestaetigt, eingeteilt_von) values (p_ref, o.poll_id, u, false, auth.uid());
    else
      select * into o from public.termin_options where id = p_ref;
      if exists (select 1 from public.termin_votes where poll_id = o.poll_id and user_id = u) then continue; end if;
      insert into public.termin_votes (option_id, poll_id, termin_id, user_id, bestaetigt, eingeteilt_von) values (p_ref, o.poll_id, o.termin_id, u, false, auth.uid());
    end if;
    insert into public.notifications (user_id, project_id, kind, text)
      values (u, i.pid, 'zuordnung', coalesce(ich, 'Die Projektleitung') || ' hat dich eingeteilt: ' || i.titel || ', bitte in Neues bestätigen.');
    n := n + 1;
  end loop;
  return n;
end $$;

-- Projektleitung nimmt eine noch unbestätigte Einteilung zurück
create or replace function public.zuordnung_entfernen(p_art text, p_ref uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.dz_darf(p_art, p_ref) then raise exception 'Nur die Projektleitung kann Einteilungen zurücknehmen.'; end if;
  if p_art = 'dienst' then delete from public.shift_signups where shift_id = p_ref and user_id = p_user and not bestaetigt;
  elsif p_art = 'bes' then delete from public.poll_votes where option_id = p_ref and user_id = p_user and not bestaetigt;
  else delete from public.termin_votes where option_id = p_ref and user_id = p_user and not bestaetigt; end if;
end $$;

-- Antwort der eingeteilten Person: ja = bestätigen, nein = austragen (Grund freiwillig)
create or replace function public.zuordnung_antwort(p_art text, p_ref uuid, p_ja boolean, p_grund text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_ja then
    if p_art = 'dienst' then update public.shift_signups set bestaetigt = true where shift_id = p_ref and user_id = auth.uid();
    elsif p_art = 'bes' then update public.poll_votes set bestaetigt = true where option_id = p_ref and user_id = auth.uid();
    else update public.termin_votes set bestaetigt = true where option_id = p_ref and user_id = auth.uid(); end if;
    return;
  end if;
  perform set_config('kt.grund', left(coalesce(trim(p_grund), ''), 200), true);
  if p_art = 'dienst' then delete from public.shift_signups where shift_id = p_ref and user_id = auth.uid();
  elsif p_art = 'bes' then delete from public.poll_votes where option_id = p_ref and user_id = auth.uid();
  else delete from public.termin_votes where option_id = p_ref and user_id = auth.uid(); end if;
  perform set_config('kt.grund', '', true);
end $$;

-- Austragen einer eingeteilten Person durch sie selbst (auch später): Absage an die einteilende Person
create or replace function public.dz_abgesagt() returns trigger
language plpgsql security definer set search_path = public as $$
declare a text; r uuid; i record; wer text; g text;
begin
  if old.eingeteilt_von is null or old.eingeteilt_von = old.user_id or auth.uid() is distinct from old.user_id then return old; end if;
  if TG_TABLE_NAME = 'shift_signups' then a := 'dienst'; r := old.shift_id;
  elsif TG_TABLE_NAME = 'poll_votes' then a := 'bes'; r := old.option_id;
  else a := 'tbes'; r := old.option_id; end if;
  if a = 'bes' then
    if not exists (select 1 from public.polls q join public.poll_options o on o.poll_id = q.id where o.id = r and q.art = 'besetzung') then return old; end if;
  end if;
  select * into i from public.dz_info(a, r);
  select name into wer from public.profiles where id = old.user_id;
  g := nullif(current_setting('kt.grund', true), '');
  insert into public.zuordnung_absagen (an_user, user_id, art, ref_id, titel, project_id, termin_id, grund, spaeter)
    values (old.eingeteilt_von, old.user_id, a, r, coalesce(i.titel, ''), i.pid, i.tid, g, old.bestaetigt);
  insert into public.notifications (user_id, project_id, kind, text)
    values (old.eingeteilt_von, i.pid, 'zuordnung',
            coalesce(wer, 'Jemand') || case when old.bestaetigt then ' hat sich ausgetragen: ' else ' kann nicht: ' end || coalesce(i.titel, ''));
  return old;
exception when foreign_key_violation then return old;  -- Eintrag wird gerade ganz gelöscht
end $$;
create or replace trigger dz_abgesagt after delete on public.shift_signups for each row execute function public.dz_abgesagt();
create or replace trigger dz_abgesagt after delete on public.poll_votes for each row execute function public.dz_abgesagt();
create or replace trigger dz_abgesagt after delete on public.termin_votes for each row execute function public.dz_abgesagt();

revoke all on function public.zuordnen(text, uuid, uuid[]) from public, anon;
revoke all on function public.zuordnung_entfernen(text, uuid, uuid) from public, anon;
revoke all on function public.zuordnung_antwort(text, uuid, boolean, text) from public, anon;
grant execute on function public.zuordnen(text, uuid, uuid[]) to authenticated;
grant execute on function public.zuordnung_entfernen(text, uuid, uuid) to authenticated;
grant execute on function public.zuordnung_antwort(text, uuid, boolean, text) to authenticated;

-- Erinnerung am Vortag 18 Uhr: noch nicht bestätigte Einteilungen an die eingeteilte Person
create or replace function public.zuordnung_erinnern() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; morgen date := (now() at time zone 'Europe/Berlin')::date + 1;
begin
  with offen as (
    select z.user_id, s.project_id as pid, 'Dienst „' || s.title || '“' as titel
    from public.shift_signups z join public.shifts s on s.id = z.shift_id
    join public.projects p on p.id = s.project_id left join public.projects r on r.id = coalesce(p.root_id, p.id)
    where not z.bestaetigt and coalesce(s.datum, p.start_date, p.due_date, r.start_date, r.due_date) = morgen
    union all
    select v.user_id, q.project_id, '„' || o.text || '“ (' || q.question || ')'
    from public.poll_votes v join public.poll_options o on o.id = v.option_id join public.polls q on q.id = v.poll_id
    join public.projects p on p.id = q.project_id left join public.projects r on r.id = coalesce(p.root_id, p.id)
    where not v.bestaetigt and not q.closed and coalesce(p.start_date, p.due_date, r.start_date, r.due_date) = morgen
    union all
    select v.user_id, null, '„' || o.text || '“ (' || t.title || ')'
    from public.termin_votes v join public.termin_options o on o.id = v.option_id join public.termine t on t.id = v.termin_id
    where not v.bestaetigt and t.datum = morgen
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select f.user_id, f.pid, 'erinnerung', 'Bitte bestätigen, ob du morgen kannst: ' || f.titel || '.'
  from offen f join public.profiles p on p.id = f.user_id and p.status = 'active';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.zuordnung_erinnern() from public, anon, authenticated;

do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('zuordnung-erinnerung') where exists (select 1 from cron.job where jobname = 'zuordnung-erinnerung');
  perform cron.schedule('zuordnung-erinnerung', '0 16,17 * * *',
    $c$select public.zuordnung_erinnern() where extract(hour from now() at time zone 'Europe/Berlin') = 18$c$);
exception when others then
  raise notice 'pg_cron nicht verfügbar (%).', sqlerrm;
end $$;

-- Besetzung: Mindestzahl zählt nur bestätigte Meldungen (besetzung_erinnern aus SQL 76 angepasst)
create or replace function public.besetzung_erinnern() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; n2 integer; heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  with offen as (
    select q.id as poll_id, q.question, q.project_id, coalesce(pr.root_id, pr.id) as root_id,
           coalesce(pr.start_date, pr.due_date, r.start_date, r.due_date) as datum,
           string_agg(o.text || ' (' || coalesce(c.n,0) || ' von ' || o.min_n || ')', ', ' order by o.sort) as fehlt
    from public.polls q
    join public.projects pr on pr.id = q.project_id
    left join public.projects r on r.id = coalesce(pr.root_id, pr.id)
    join public.poll_options o on o.poll_id = q.id and o.min_n is not null
    left join lateral (select count(*)::int as n from public.poll_votes v where v.option_id = o.id and v.bestaetigt) c on true
    where q.art = 'besetzung' and not q.closed and pr.deleted_at is null and pr.archived_at is null
      and coalesce(c.n,0) < o.min_n
    group by q.id, q.question, q.project_id, pr.root_id, pr.id, pr.start_date, pr.due_date, r.start_date, r.due_date
  ), faellig as (
    select * from offen where datum = heute + 1
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select distinct m.user_id, f.project_id, 'erinnerung',
         'Besetzung „' || f.question || '“: Mindestzahl fehlt bei ' || f.fehlt || '.'
  from faellig f
  join public.project_members m on m.project_id = f.root_id and m.role = 'leitung'
  join public.profiles p on p.id = m.user_id and p.status = 'active';
  get diagnostics n = row_count;

  with offen as (
    select q.id as poll_id, q.question, t.title, t.created_by,
           string_agg(o.text || ' (' || coalesce(c.n,0) || ' von ' || o.min_n || ')', ', ' order by o.sort) as fehlt
    from public.termin_polls q
    join public.termine t on t.id = q.termin_id
    join public.termin_options o on o.poll_id = q.id and o.min_n is not null
    left join lateral (select count(*)::int as n from public.termin_votes v where v.option_id = o.id and v.bestaetigt) c on true
    where q.art = 'besetzung' and not q.closed and t.datum = heute + 1
      and coalesce(c.n,0) < o.min_n
    group by q.id, q.question, t.title, t.created_by
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select f.created_by, null, 'erinnerung',
         'Besetzung „' || f.question || '“ (' || f.title || '): Mindestzahl fehlt bei ' || f.fehlt || '.'
  from offen f
  join public.profiles p on p.id = f.created_by and p.status = 'active';
  get diagnostics n2 = row_count;
  return n + coalesce(n2,0);
end $$;
revoke all on function public.besetzung_erinnern() from public, anon, authenticated;

notify pgrst, 'reload schema';

-- 82_einheit.sql  (M286 Ein Formular: Besetzung, Teilnahme, Aufgaben) – ENTWURF 25.12.2026, NICHT live
-- Vor der App-Version ausführen. Idempotent. Voraussetzung: SQL 55, 76, 78, 80.
-- 1) Besetzung mit Uhrzeit je Platz, Tag (Projekt), Hinweis und „Mehrere Plätze pro Person“ (multi)
-- 2) Aufgaben am Termin (termin_todos): sieht, ändert und hakt ab, wer den Termin angelegt hat oder ändern darf
-- 3) Vorhandene Dienste (shifts) werden zu Besetzungen, die alten Zeilen danach gelöscht; „Nein“-Antworten auf Dienste entfallen

-- ---------- 1) Besetzung ----------
alter table public.poll_options   add column if not exists von text;
alter table public.poll_options   add column if not exists bis text;
alter table public.termin_options add column if not exists von text;
alter table public.termin_options add column if not exists bis text;
alter table public.polls          add column if not exists datum date;
alter table public.polls          add column if not exists note text;
alter table public.termin_polls   add column if not exists note text;
do $$ declare t text; begin
  foreach t in array array['poll_options','termin_options'] loop
    if not exists (select 1 from pg_constraint where conname = t || '_zeit_check') then
      execute format('alter table public.%I add constraint %I check ((von is null or von ~ ''^[0-2][0-9]:[0-5][0-9]$'') and (bis is null or bis ~ ''^[0-2][0-9]:[0-5][0-9]$''))', t, t || '_zeit_check');
    end if;
  end loop;
  foreach t in array array['polls','termin_polls'] loop
    if not exists (select 1 from pg_constraint where conname = t || '_note_check') then
      execute format('alter table public.%I add constraint %I check (note is null or char_length(note) <= 300)', t, t || '_note_check');
    end if;
  end loop;
end $$;

-- Bisher erzwang der Trigger „nur ein Platz je Person“; jetzt entscheidet multi (Voreinstellung bleibt: ein Platz)
create or replace function public.besetzung_einzeln() returns trigger
language plpgsql set search_path = public as $$
begin
  return new;
end $$;

create or replace function public.bes_zeit(v text, b text) returns text
language sql immutable set search_path = public as $$
  select case when v is null then '' else ' ' || v || coalesce('–' || b, '') end
$$;

-- Erinnerungen, Einteilen und leiser Push: mit Uhrzeit und eigenem Tag
create or replace function public.besetzung_erinnern() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; n2 integer; heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  with offen as (
    select q.id as poll_id, q.question, q.project_id, coalesce(pr.root_id, pr.id) as root_id,
           coalesce(q.datum, pr.start_date, pr.due_date, r.start_date, r.due_date) as datum,
           string_agg(o.text || public.bes_zeit(o.von, o.bis) || ' (' || coalesce(c.n,0) || ' von ' || o.min_n || ')', ', ' order by o.sort) as fehlt
    from public.polls q
    join public.projects pr on pr.id = q.project_id
    left join public.projects r on r.id = coalesce(pr.root_id, pr.id)
    join public.poll_options o on o.poll_id = q.id and o.min_n is not null
    left join lateral (select count(*)::int as n from public.poll_votes v where v.option_id = o.id and v.bestaetigt) c on true
    where q.art = 'besetzung' and not q.closed and pr.deleted_at is null and pr.archived_at is null
      and coalesce(c.n,0) < o.min_n
    group by q.id, q.question, q.project_id, q.datum, pr.root_id, pr.id, pr.start_date, pr.due_date, r.start_date, r.due_date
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
           string_agg(o.text || public.bes_zeit(o.von, o.bis) || ' (' || coalesce(c.n,0) || ' von ' || o.min_n || ')', ', ' order by o.sort) as fehlt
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
    select v.user_id, q.project_id, '„' || o.text || public.bes_zeit(o.von, o.bis) || '“ (' || q.question || ')'
    from public.poll_votes v join public.poll_options o on o.id = v.option_id join public.polls q on q.id = v.poll_id
    join public.projects p on p.id = q.project_id left join public.projects r on r.id = coalesce(p.root_id, p.id)
    where not v.bestaetigt and not q.closed and coalesce(q.datum, p.start_date, p.due_date, r.start_date, r.due_date) = morgen
    union all
    select v.user_id, null, '„' || o.text || public.bes_zeit(o.von, o.bis) || '“ (' || t.title || ')'
    from public.termin_votes v join public.termin_options o on o.id = v.option_id join public.termine t on t.id = v.termin_id
    where not v.bestaetigt and t.datum = morgen
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select f.user_id, f.pid, 'erinnerung', 'Bitte bestätigen, ob du morgen kannst: ' || f.titel || '.'
  from offen f join public.profiles p on p.id = f.user_id and p.status = 'active';
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.dz_info(p_art text, p_ref uuid, out titel text, out pid uuid, out tid uuid)
language plpgsql stable security definer set search_path = public as $$
begin
  if p_art = 'dienst' then
    select 'Dienst „' || s.title || '“' || coalesce(' am ' || to_char(s.datum, 'DD.MM.'), ''), s.project_id, null
      into titel, pid, tid from public.shifts s where s.id = p_ref;
  elsif p_art = 'bes' then
    select '„' || o.text || public.bes_zeit(o.von, o.bis) || '“ (' || q.question || coalesce(', ' || to_char(q.datum, 'DD.MM.'), '') || ')', q.project_id, null
      into titel, pid, tid from public.poll_options o join public.polls q on q.id = o.poll_id where o.id = p_ref;
  else
    select '„' || o.text || public.bes_zeit(o.von, o.bis) || '“ (' || t.title || ', ' || to_char(t.datum, 'DD.MM.') || ')', null, t.id
      into titel, pid, tid from public.termin_options o join public.termine t on t.id = o.termin_id where o.id = p_ref;
  end if;
end $$;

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
      if exists (select 1 from public.poll_votes where poll_id = o.poll_id and user_id = u
                 and (option_id = p_ref or not (select q.multi from public.polls q where q.id = o.poll_id))) then continue; end if;
      insert into public.poll_votes (option_id, poll_id, user_id, bestaetigt, eingeteilt_von) values (p_ref, o.poll_id, u, false, auth.uid());
    else
      select * into o from public.termin_options where id = p_ref;
      if exists (select 1 from public.termin_votes where poll_id = o.poll_id and user_id = u
                 and (option_id = p_ref or not (select q.multi from public.termin_polls q where q.id = o.poll_id))) then continue; end if;
      insert into public.termin_votes (option_id, poll_id, termin_id, user_id, bestaetigt, eingeteilt_von) values (p_ref, o.poll_id, o.termin_id, u, false, auth.uid());
    end if;
    insert into public.notifications (user_id, project_id, kind, text)
      values (u, i.pid, 'zuordnung', coalesce(ich, 'Die Projektleitung') || ' hat dich eingeteilt: ' || i.titel || ', bitte in Neues bestätigen.');
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.offene_abfragen(p_user uuid)
returns table (art text, ref text, seit timestamptz, von uuid)
language sql stable security definer set search_path = public as $$
  with recursive h as (select (now() at time zone 'Europe/Berlin')::date as heute),
  baum as (
    select r.id, r.id as root, r.published_at as pub, r.modules,
           exists (select 1 from public.project_groups g join public.group_members m on m.group_id = g.group_id
                   where g.project_id = r.id and m.user_id = p_user)
           or exists (select 1 from public.project_members m where m.project_id = r.id and m.user_id = p_user) as dabei
    from public.projects r, h
    where r.parent_id is null and r.deleted_at is null and r.archived_at is null and r.published_at is not null
      and r.status <> 'erledigt' and (r.due_date is null or r.due_date > h.heute - 2)
    union all
    select p.id, b.root, b.pub, p.modules,
           b.dabei or exists (select 1 from public.project_members m where m.project_id = p.id and m.user_id = p_user)
    from baum b join public.projects p on p.parent_id = b.id, h
    where p.deleted_at is null and p.archived_at is null
      and p.status <> 'erledigt' and (p.due_date is null or p.due_date > h.heute - 2)
  ), x as (select * from baum where dabei),
  t as (
    select t.* from public.termine t, h
    where t.datum >= h.heute and public.termin_for(t.id, p_user)
      and not exists (select 1 from public.termin_unfollow f where f.termin_id = t.id and f.user_id = p_user)
  ), roh as (
    select 'rsvp' as art, x.id || '|' || case when q.datum is null then q.id::text else q.title end as ref,
           greatest(q.created_at, x.pub) as seit, q.created_by as von
    from x join public.rsvp_queries q on q.project_id = x.id, h
    where 'rsvp' = any (x.modules) and not q.closed and (q.datum is null or q.datum >= h.heute)
      and not exists (select 1 from public.rsvps a where a.query_id = q.id and a.user_id = p_user)
    union all
    select 'dienst', x.id || '|' || trim(s.title), greatest(s.created_at, x.pub), s.created_by
    from x join public.shifts s on s.project_id = x.id, h
    where 'shifts' = any (x.modules) and (s.datum is null or s.datum >= h.heute)
      and (select count(*) from public.shift_signups z where z.shift_id = s.id) < s.slots
      and not exists (select 1 from public.shift_signups z where z.shift_id = s.id and z.user_id = p_user)
      and not exists (select 1 from public.shift_nos z where z.shift_id = s.id and z.user_id = p_user)
    union all
    select 'umfrage', case when q.datum is null then q.id::text else x.id || '|' || trim(q.question) end, greatest(q.created_at, x.pub), q.created_by
    from x join public.polls q on q.project_id = x.id, h
    where (q.datum is null or q.datum >= h.heute) and (case when q.art = 'besetzung' then 'besetzung' else 'polls' end) = any (x.modules) and not q.closed
      and not exists (select 1 from public.poll_votes v where v.poll_id = q.id and v.user_id = p_user)
    union all
    select 'teilnahme', t.id::text, q.created_at, t.created_by
    from t join public.termin_teilnahme q on q.termin_id = t.id
    where not q.closed and not exists (select 1 from public.termin_zusagen a where a.termin_id = t.id and a.user_id = p_user)
    union all
    select 'termin', q.id::text, q.created_at, t.created_by
    from t join public.termin_polls q on q.termin_id = t.id
    where not q.closed and not exists (select 1 from public.termin_votes v where v.poll_id = q.id and v.user_id = p_user)
    union all
    select 'aktiv', a.id::text, a.created_at, a.created_by
    from public.aktiv_termine a join public.group_members m on m.group_id = a.group_id and m.user_id = p_user, h
    where a.datum >= h.heute and now() < public.aktiv_frist(a.id)
      and (a.serie_id is null or a.datum <= h.heute + 14)
      and not exists (select 1 from public.aktiv_antworten z where z.termin_id = a.id and z.user_id = p_user)
  )
  select roh.art, roh.ref, max(roh.seit), (array_agg(roh.von order by roh.seit desc))[1] from roh group by 1, 2
$$;

-- ---------- 2) Aufgaben am Termin ----------
create table if not exists public.termin_todos (
  id          uuid primary key default gen_random_uuid(),
  termin_id   uuid not null references public.termine(id) on delete cascade,
  title       text not null check (length(trim(title)) > 0 and length(title) <= 200),
  datum       date not null,
  done        boolean not null default false,
  done_by     uuid references public.profiles(id) on delete set null,
  done_at     timestamptz,
  erinnert_am date,
  sort        int not null default 0,
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
-- Punkte zum Abhaken je Aufgabe: [{"t":"Getränke","d":false}, …]
alter table public.termin_todos add column if not exists punkte jsonb not null default '[]'::jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'termin_todos_punkte_check') then
    alter table public.termin_todos add constraint termin_todos_punkte_check
      check (case when jsonb_typeof(punkte) = 'array' then jsonb_array_length(punkte) <= 100 and length(punkte::text) <= 30000 else false end);
  end if;
end $$;
create index if not exists termin_todos_termin on public.termin_todos (termin_id);
alter table public.termin_todos enable row level security;
grant select, insert, update, delete on public.termin_todos to authenticated;

create or replace function public.todo_darf(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_active() and (public.termin_edit(t)
    or exists (select 1 from public.termine x where x.id = t and x.created_by = auth.uid()))
$$;
revoke all on function public.todo_darf(uuid) from public, anon;
grant execute on function public.todo_darf(uuid) to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'termin_todos' and policyname = 'ttodo_all') then
    create policy ttodo_all on public.termin_todos for all to authenticated
      using (public.todo_darf(termin_id)) with check (public.todo_darf(termin_id));
  end if;
end $$;

-- Wer abhakt und wann, setzt die Datenbank; Termin und Ersteller bleiben
create or replace function public.todo_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then new.created_by := auth.uid(); return new; end if;
  new.termin_id := old.termin_id; new.created_by := old.created_by; new.created_at := old.created_at;
  if new.done and not old.done then new.done_by := auth.uid(); new.done_at := now();
  elsif not new.done then new.done_by := null; new.done_at := null; end if;
  if new.datum is distinct from old.datum then new.erinnert_am := null; end if;
  return new;
end $$;
create or replace trigger todo_guard before insert or update on public.termin_todos for each row execute function public.todo_guard();

-- Am Vortag um 18 Uhr: offene Aufgabe an die Person, die den Termin angelegt hat (einmal)
create or replace function public.termin_todos_erinnern() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer; heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  with due as (
    update public.termin_todos z set erinnert_am = heute from public.termine t
    where t.id = z.termin_id and not z.done and z.datum = heute + 1 and z.erinnert_am is null
    returning z.title, t.title as termin, t.created_by
  )
  insert into public.notifications (user_id, project_id, kind, text)
  select d.created_by, null, 'erinnerung', 'Erinnerung: „' || d.title || '“ (' || d.termin || ') ist morgen fällig und noch nicht erledigt.'
  from due d join public.profiles p on p.id = d.created_by and p.status = 'active';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.termin_todos_erinnern() from public, anon, authenticated;
do $$ begin
  perform cron.schedule('termin-todos', '0 16,17 * * *',
    $c$select public.termin_todos_erinnern() where extract(hour from now() at time zone 'Europe/Berlin') = 18$c$);
exception when others then raise notice 'pg_cron nicht verfügbar (%).', sqlerrm; end $$;
do $$ begin
  alter publication supabase_realtime add table public.termin_todos;
exception when others then null; end $$;

-- ---------- 3) Dienste werden Besetzungen (je Dienst ein Platz, Höchstzahl = Plätze) ----------
do $$ declare s record; pid uuid; oid uuid; begin
  for s in select * from public.shifts loop
    insert into public.polls (project_id, question, multi, art, datum, note, created_by, created_at)
      values (s.project_id, left(s.title, 200), false, 'besetzung', s.datum, s.note, s.created_by, s.created_at) returning id into pid;
    insert into public.poll_options (poll_id, text, max_n, von, bis, sort)
      values (pid, left(s.title, 120), s.slots, substring(s.zeit from '^(?:ab )?(\d\d:\d\d)'), substring(s.zeit from '\d\d:\d\d\s*–\s*(\d\d:\d\d)'), 0) returning id into oid;
    insert into public.poll_votes (option_id, poll_id, user_id, created_at, bestaetigt, eingeteilt_von)
      select oid, pid, z.user_id, z.created_at, z.bestaetigt, z.eingeteilt_von from public.shift_signups z where z.shift_id = s.id;
    update public.projects set modules = array_append(modules, 'besetzung') where id = s.project_id and not ('besetzung' = any (modules));
    delete from public.shifts where id = s.id;
  end loop;
end $$;

notify pgrst, 'reload schema';

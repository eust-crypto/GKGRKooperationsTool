-- ============================================================
-- KooperationsTool 2.27.0, Skript 23: Rückmeldung nach der Veranstaltung
-- Neues Modul „Rückmeldung“ (je Veranstaltung ein- und ausschaltbar).
-- Wird die Veranstaltung auf „Erledigt“ gesetzt, bekommen alle Beteiligten
-- eine Mitteilung mit der Bitte um eine kurze, anonyme Rückmeldung (gut, egal, schlecht, optional Text).
-- Beteiligte: Verantwortliche (Leitung und Aufgaben), Eingetragene in Diensten, Zusagen (Ja) bei Abfragen.
-- Anonym: Die Antworten werden ohne Namen gespeichert. Gespeichert wird nur, DASS jemand geantwortet hat.
-- Im Supabase SQL Editor ausführen. Danach die App 2.27.0 (ZIP) bei Netlify hochladen.
-- Mehrfaches Ausführen ist unschädlich.
-- ============================================================

-- 1. Modul und Mitteilungsart
alter table public.projects drop constraint if exists projects_modules_check;
alter table public.projects add constraint projects_modules_check
  check (modules <@ array['chat','rsvp','shifts','checks','polls','feedback']);

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('nachricht','zuordnung','status','faellig','eskalation','umfrage','beitritt','mitteilung','erinnerung','rueckmeldung'));

-- Merker: Einladung wurde schon verschickt (es gibt sie nur einmal je Veranstaltung)
alter table public.projects add column if not exists feedback_sent_at timestamptz;

-- 2. Tabellen
-- Wer schon geantwortet hat (damit niemand doppelt antwortet). Ohne Bezug zur Antwort.
create table if not exists public.feedback_done (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  primary key (project_id, user_id)
);
-- Die Antworten selbst: ohne Namen, nur mit Datum
create table if not exists public.feedback_answers (
  id         bigint generated always as identity primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  rating     smallint not null check (rating between 1 and 3),   -- 3 gut, 2 egal, 1 schlecht
  comment    text,
  given_on   date not null default current_date
);
create index if not exists feedback_answers_project on public.feedback_answers (project_id);

alter table public.feedback_done enable row level security;
alter table public.feedback_answers enable row level security;
drop policy if exists fbd_select on public.feedback_done;
create policy fbd_select on public.feedback_done for select to authenticated using (user_id = auth.uid());
-- feedback_answers: bewusst keine Policy. Zugriff nur über die Funktionen unten.
revoke all on public.feedback_answers from anon, authenticated;
revoke insert, update, delete on public.feedback_done from anon, authenticated;

-- 3. Beteiligte einer Veranstaltung
create or replace function public.feedback_people(root uuid)
returns table(user_id uuid)
language sql stable security definer set search_path = public as $$
  select distinct t.u from (
    select m.user_id as u from public.project_members m
      join public.projects p on p.id = m.project_id
     where p.root_id = root and p.deleted_at is null and m.role in ('leitung','verantwortlich')
    union
    select s.user_id from public.shift_signups s
      join public.shifts h on h.id = s.shift_id
      join public.projects p on p.id = h.project_id
     where p.root_id = root and p.deleted_at is null
    union
    select r.user_id from public.rsvps r
      join public.projects p on p.id = r.project_id
     where p.root_id = root and p.deleted_at is null and r.answer = 'ja'
  ) t
  join public.profiles pr on pr.id = t.u and pr.status = 'active'
$$;
revoke all on function public.feedback_people(uuid) from public, anon, authenticated;

-- 4. Einladung beim Abschluss der Veranstaltung (oder wenn das Modul danach eingeschaltet wird)
create or replace function public.feedback_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.parent_id is null and new.status = 'erledigt' and 'feedback' = any(new.modules)
     and new.feedback_sent_at is null and new.deleted_at is null
     and (old.status is distinct from new.status or old.modules is distinct from new.modules) then
    new.feedback_sent_at := now();
    insert into public.notifications (user_id, project_id, kind, text)
    select f.user_id, new.id, 'rueckmeldung',
           'Wie war „' || new.title || '“? Bitte gib kurz eine anonyme Rückmeldung (ein Fingertipp).'
    from public.feedback_people(new.id) f;
  end if;
  return new;
end $$;
drop trigger if exists b_feedback_invite on public.projects;
create trigger b_feedback_invite before update of status, modules on public.projects
  for each row execute function public.feedback_invite();

-- 5. Antworten abgeben (einmal je Person)
create or replace function public.give_feedback(p uuid, r int, c text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet.'; end if;
  if r is null or r < 1 or r > 3 then raise exception 'Ungültige Bewertung.'; end if;
  if not exists (select 1 from public.projects where id = p and parent_id is null
                 and feedback_sent_at is not null and deleted_at is null) then
    raise exception 'Für diese Veranstaltung gibt es keine Rückmeldung.';
  end if;
  if not exists (select 1 from public.feedback_people(p) f where f.user_id = auth.uid()) then
    raise exception 'Die Rückmeldung ist nur für Beteiligte.';
  end if;
  begin
    insert into public.feedback_done (project_id, user_id) values (p, auth.uid());
  exception when unique_violation then
    raise exception 'Du hast schon geantwortet.';
  end;
  insert into public.feedback_answers (project_id, rating, comment)
  values (p, r, nullif(left(btrim(coalesce(c, '')), 500), ''));
end $$;
revoke all on function public.give_feedback(uuid, int, text) from public, anon;
grant execute on function public.give_feedback(uuid, int, text) to authenticated;

-- 6. Für die App: eigene offene Einladungen und (nur für Leitung) die Auswertung ohne Namen
create or replace function public.feedback_load() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'mine', coalesce((
      select jsonb_agg(jsonb_build_object(
               'project_id', p.id,
               'done', exists (select 1 from public.feedback_done d where d.project_id = p.id and d.user_id = auth.uid())))
        from public.projects p
       where p.parent_id is null and p.feedback_sent_at is not null and p.deleted_at is null
         and exists (select 1 from public.feedback_people(p.id) f where f.user_id = auth.uid())
    ), '[]'::jsonb),
    'sums', coalesce((
      select jsonb_agg(jsonb_build_object(
               'project_id', p.id,
               'gut',      (select count(*) from public.feedback_answers a where a.project_id = p.id and a.rating = 3),
               'egal',     (select count(*) from public.feedback_answers a where a.project_id = p.id and a.rating = 2),
               'schlecht', (select count(*) from public.feedback_answers a where a.project_id = p.id and a.rating = 1),
               'invited',  (select count(*) from public.feedback_people(p.id)),
               'answered', (select count(*) from public.feedback_done d where d.project_id = p.id),
               'comments', coalesce((select jsonb_agg(a.comment order by md5(a.id::text))
                                       from public.feedback_answers a
                                      where a.project_id = p.id and a.comment is not null), '[]'::jsonb)))
        from public.projects p
       where p.parent_id is null and p.feedback_sent_at is not null and p.deleted_at is null
         and public.is_leitung(p.id)
    ), '[]'::jsonb))
$$;
revoke all on function public.feedback_load() from public, anon;
grant execute on function public.feedback_load() to authenticated;

-- 7. Modul „Rückmeldung“ lässt sich nicht abschalten, sobald Antworten vorliegen
create or replace function public.guard_modules() returns trigger
language plpgsql security definer set search_path = public as $$
declare m text; filled boolean;
begin
  foreach m in array old.modules loop
    if not (m = any(new.modules)) then
      filled := case m
        when 'rsvp'     then exists (select 1 from public.rsvp_queries where project_id = old.id)
        when 'shifts'   then exists (select 1 from public.shifts where project_id = old.id)
        when 'checks'   then exists (select 1 from public.checklists where project_id = old.id)
        when 'polls'    then exists (select 1 from public.polls where project_id = old.id)
        when 'chat'     then exists (select 1 from public.messages where project_id = old.id)
        when 'feedback' then exists (select 1 from public.feedback_answers where project_id = old.id)
        else false end;
      if filled then
        raise exception 'Das Modul „%“ enthält schon Einträge und kann nicht abgeschaltet werden.', m;
      end if;
    end if;
  end loop;
  return new;
end $$;

-- 8. Komplett-Backup um die neuen Tabellen erweitern
create or replace function public.backup_all() returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb := '{}'::jsonb; t text; j jsonb;
begin
  foreach t in array array['profiles','profile_emails','projects','project_members','messages','notifications',
      'rsvp_queries','rsvps','shifts','shift_signups','shift_nos','checklists','checklist_items','polls','poll_options','poll_votes','project_notes',
      'free_hidden','groups','group_members','project_groups','join_requests','audit_log','app_meta',
      'feedback_done','feedback_answers']
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    res := res || jsonb_build_object(t, j);
  end loop;
  return jsonb_build_object('version', '2.13.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.13.0' where key = 'schema_version';

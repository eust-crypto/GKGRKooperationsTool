-- ============================================================
-- KooperationsTool 2.28.0, Skript 24: Rückmeldung mit mehreren Fragen
-- Voraussetzung: Skript 23 wurde ausgeführt.
-- Die Leitung wählt je Veranstaltung die Fragen aus (Standard: Projekt, Zusammenarbeit, Spaß, Organisation)
-- und kann eigene ergänzen. Jede Frage wird mit gut, egal oder schlecht beantwortet, dazu ein freier Text.
-- Die Fragen lassen sich nur ändern, solange die Einladung noch nicht verschickt ist.
-- Im Supabase SQL Editor ausführen. Danach die App 2.28.0 (ZIP) bei Netlify hochladen.
-- Mehrfaches Ausführen ist unschädlich.
-- ============================================================

-- 1. Fragen je Veranstaltung
alter table public.projects add column if not exists feedback_questions text[] not null
  default array['Das Projekt selbst','Die Zusammenarbeit','Hat es Spaß gemacht?','Organisation und Absprachen'];

create or replace function public.feedback_questions_guard() returns trigger
language plpgsql as $$
begin
  if old.feedback_sent_at is not null then
    raise exception 'Die Fragen lassen sich nicht mehr ändern, die Einladung ist schon verschickt.';
  end if;
  if cardinality(new.feedback_questions) < 1 then raise exception 'Mindestens eine Frage ist nötig.'; end if;
  if cardinality(new.feedback_questions) > 8 then raise exception 'Höchstens 8 Fragen.'; end if;
  if exists (select 1 from unnest(new.feedback_questions) q where char_length(btrim(q)) = 0 or char_length(q) > 100) then
    raise exception 'Jede Frage braucht 1 bis 100 Zeichen.';
  end if;
  if (select count(distinct btrim(q)) from unnest(new.feedback_questions) q) <> cardinality(new.feedback_questions) then
    raise exception 'Jede Frage darf nur einmal vorkommen.';
  end if;
  return new;
end $$;
drop trigger if exists c_feedback_questions_guard on public.projects;
create trigger c_feedback_questions_guard before update of feedback_questions on public.projects
  for each row when (old.feedback_questions is distinct from new.feedback_questions)
  execute function public.feedback_questions_guard();

-- 2. Bewertungen je Frage (ohne Namen). Eine Abgabe = ein Eintrag in feedback_answers (mit Text) + eine Zeile je Frage.
alter table public.feedback_answers alter column rating drop not null;
create table if not exists public.feedback_ratings (
  answer_id bigint   not null references public.feedback_answers(id) on delete cascade,
  question  text     not null,
  rating    smallint not null check (rating between 1 and 3),   -- 3 gut, 2 egal, 1 schlecht
  primary key (answer_id, question)
);
alter table public.feedback_ratings enable row level security;
revoke all on public.feedback_ratings from anon, authenticated;

-- 3. Abgeben: r ist eine Liste wie [{"q":"Frage","r":3}, ...] und muss genau die Fragen der Veranstaltung enthalten
drop function if exists public.give_feedback(uuid, int, text);
create or replace function public.give_feedback(p uuid, r jsonb, c text default null)
returns void language plpgsql security definer set search_path = public as $$
declare qs text[]; aid bigint; it jsonb;
begin
  if auth.uid() is null then raise exception 'Nicht angemeldet.'; end if;
  select feedback_questions into qs from public.projects
   where id = p and parent_id is null and feedback_sent_at is not null and deleted_at is null;
  if qs is null then raise exception 'Für diese Veranstaltung gibt es keine Rückmeldung.'; end if;
  if not exists (select 1 from public.feedback_people(p) f where f.user_id = auth.uid()) then
    raise exception 'Die Rückmeldung ist nur für Beteiligte.';
  end if;
  if jsonb_typeof(r) <> 'array' or jsonb_array_length(r) <> cardinality(qs) then
    raise exception 'Bitte alle Fragen beantworten.';
  end if;
  for it in select * from jsonb_array_elements(r) loop
    if not ((it->>'q') = any(qs)) or (it->>'r') is null or (it->>'r')::int not between 1 and 3 then
      raise exception 'Ungültige Antwort.';
    end if;
  end loop;
  if (select count(distinct x->>'q') from jsonb_array_elements(r) x) <> cardinality(qs) then
    raise exception 'Bitte alle Fragen beantworten.';
  end if;
  begin
    insert into public.feedback_done (project_id, user_id) values (p, auth.uid());
  exception when unique_violation then
    raise exception 'Du hast schon geantwortet.';
  end;
  insert into public.feedback_answers (project_id, comment)
  values (p, nullif(left(btrim(coalesce(c, '')), 500), '')) returning id into aid;
  insert into public.feedback_ratings (answer_id, question, rating)
  select aid, x->>'q', (x->>'r')::smallint from jsonb_array_elements(r) x;
end $$;
revoke all on function public.give_feedback(uuid, jsonb, text) from public, anon;
grant execute on function public.give_feedback(uuid, jsonb, text) to authenticated;

-- 4. Für die App: Auswertung je Frage, ohne Namen (nur für die Leitung)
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
               'invited',  (select count(*) from public.feedback_people(p.id)),
               'answered', (select count(*) from public.feedback_done d where d.project_id = p.id),
               'q', coalesce((
                  select jsonb_agg(s.x order by s.n) from (
                    select qq.n, jsonb_build_object('q', qq.q,
                             'gut',      count(r.rating) filter (where r.rating = 3),
                             'egal',     count(r.rating) filter (where r.rating = 2),
                             'schlecht', count(r.rating) filter (where r.rating = 1)) as x
                      from unnest(p.feedback_questions) with ordinality as qq(q, n)
                      left join public.feedback_ratings r
                        on r.question = qq.q
                       and r.answer_id in (select a.id from public.feedback_answers a where a.project_id = p.id)
                     group by qq.n, qq.q) s), '[]'::jsonb),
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

-- 5. Modul lässt sich nicht abschalten, sobald Antworten vorliegen (unverändert, zur Sicherheit)
-- 6. Backup um die neue Tabelle erweitern
create or replace function public.backup_all() returns jsonb
language plpgsql security definer set search_path = public as $$
declare res jsonb := '{}'::jsonb; t text; j jsonb;
begin
  foreach t in array array['profiles','profile_emails','projects','project_members','messages','notifications',
      'rsvp_queries','rsvps','shifts','shift_signups','shift_nos','checklists','checklist_items','polls','poll_options','poll_votes','project_notes',
      'free_hidden','groups','group_members','project_groups','join_requests','audit_log','app_meta',
      'feedback_done','feedback_answers','feedback_ratings']
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into j;
    res := res || jsonb_build_object(t, j);
  end loop;
  return jsonb_build_object('version', '2.14.0', 'created', now(), 'tables', res);
end $$;
revoke all on function public.backup_all() from public, anon, authenticated;

update public.app_meta set value = '2.14.0' where key = 'schema_version';

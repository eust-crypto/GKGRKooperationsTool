-- KooperationsTool 2.31.0, Skript 26: Rückmeldungs-Ergebnis für alle (außer Gäste), nur als Prozent
-- Voraussetzung: Skript 25 ist ausgeführt.
-- Alle, die das Projekt sehen dürfen (außer Gäste), sehen das Ergebnis je Frage nur als Prozentwert.
-- Anzahl der Antworten und die Anmerkungen (Kommentare) sehen weiterhin nur die Verantwortlichen.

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
      select jsonb_agg(
               case when public.is_leitung(p.id) then
                 jsonb_build_object(
                   'project_id', p.id,
                   'lead', true,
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
                                          where a.project_id = p.id and a.comment is not null), '[]'::jsonb))
               else
                 jsonb_build_object(
                   'project_id', p.id,
                   'lead', false,
                   'q', coalesce((
                      select jsonb_agg(s.x order by s.n) from (
                        select qq.n, jsonb_build_object('q', qq.q,
                                 'gut',      coalesce(round(100.0 * count(r.rating) filter (where r.rating = 3) / nullif(count(r.rating), 0)), 0),
                                 'egal',     coalesce(round(100.0 * count(r.rating) filter (where r.rating = 2) / nullif(count(r.rating), 0)), 0),
                                 'schlecht', coalesce(round(100.0 * count(r.rating) filter (where r.rating = 1) / nullif(count(r.rating), 0)), 0)) as x
                          from unnest(p.feedback_questions) with ordinality as qq(q, n)
                          left join public.feedback_ratings r
                            on r.question = qq.q
                           and r.answer_id in (select a.id from public.feedback_answers a where a.project_id = p.id)
                         group by qq.n, qq.q) s), '[]'::jsonb))
               end)
        from public.projects p
       where p.parent_id is null and p.feedback_sent_at is not null and p.deleted_at is null
         and (public.is_leitung(p.id)
              or (public.my_role() <> 'gast' and public.can_view(p.id)
                  and exists (select 1 from public.feedback_answers a where a.project_id = p.id)))
    ), '[]'::jsonb))
$$;
revoke all on function public.feedback_load() from public, anon;
grant execute on function public.feedback_load() to authenticated;

update public.app_meta set value = '2.16.0' where key = 'schema_version';

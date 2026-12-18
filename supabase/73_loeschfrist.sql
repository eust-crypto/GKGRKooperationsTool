-- M256 Löschfrist 1 Jahr (KooperationsTool, Release offen)
-- Täglich 03:30 UTC löscht public.loeschfrist_1jahr():
--  * Veranstaltungen (oberste Ebene) mit Datum, deren Ende (Bis, sonst Start) über 1 Jahr zurückliegt,
--    sowie Veranstaltungen, die seit über 1 Jahr im Papierkorb oder Archiv liegen. Unterprojekte, Chats,
--    Zusagen, Dienste usw. hängen per ON DELETE CASCADE daran. Veranstaltungen ganz ohne Datum bleiben.
--  * Chat-Nachrichten älter als 1 Jahr (auch in laufenden Veranstaltungen).
--  * Vereinstermine sowie Trainings/Auftritte (AktivTermin), deren Datum über 1 Jahr zurückliegt.
--  * Mitteilungen, Push-Protokoll, Verlauf (audit_log) und Job-Protokoll älter als 1 Jahr.
-- Dateien im Speicher (chat-files) löscht die Datenbank nicht selbst; Stand 18.12.2026 liegen dort 0 Dateien.
-- public.loeschfrist_vorschau() zeigt vorher, was betroffen wäre (nur zählen).
-- Idempotent, ohne DROP.

create or replace function public.loeschfrist_projekte() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from public.projects
   where parent_id is null
     and (
       coalesce(due_date, start_date) < current_date - interval '1 year'
       or deleted_at  < now() - interval '1 year'
       or archived_at < now() - interval '1 year'
     )
$$;

create or replace function public.loeschfrist_vorschau() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'veranstaltungen', (select count(*) from public.loeschfrist_projekte()),
    'veranstaltungen_titel', (select coalesce(jsonb_agg(p.title order by p.title), '[]') from public.projects p where p.id in (select public.loeschfrist_projekte())),
    'chat_nachrichten', (select count(*) from public.messages where created_at < now() - interval '1 year'),
    'termine', (select count(*) from public.termine where datum < current_date - interval '1 year'),
    'aktiv_termine', (select count(*) from public.aktiv_termine where datum < current_date - interval '1 year'),
    'mitteilungen', (select count(*) from public.notifications where created_at < now() - interval '1 year'),
    'verlauf', (select count(*) from public.audit_log where at < now() - interval '1 year')
  )
$$;

create or replace function public.loeschfrist_1jahr() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb := public.loeschfrist_vorschau();
begin
  perform set_config('kt.sync', '1', true);          -- keine Aktualisierungswelle an alle Geräte
  perform set_config('app.member_delete', '1', true);
  delete from public.messages      where created_at < now() - interval '1 year';
  delete from public.projects      where id in (select public.loeschfrist_projekte());
  delete from public.termine       where datum < current_date - interval '1 year';
  delete from public.aktiv_termine where datum < current_date - interval '1 year';
  delete from public.notifications where created_at < now() - interval '1 year';
  delete from public.push_sent     where sent_at < now() - interval '1 year';
  delete from public.job_log       where day < current_date - interval '1 year';
  delete from public.audit_log     where at < now() - interval '1 year';
  return v;
end $$;

revoke all on function public.loeschfrist_1jahr()    from public, anon, authenticated;
revoke all on function public.loeschfrist_projekte() from public, anon, authenticated;
revoke all on function public.loeschfrist_vorschau() from public, anon, authenticated;

-- täglich 03:30 UTC (cron.schedule mit gleichem Namen ersetzt den Job)
select cron.schedule('loeschfrist', '30 3 * * *', $$select public.loeschfrist_1jahr()$$);

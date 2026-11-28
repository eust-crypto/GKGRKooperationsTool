-- KooperationsTool 2.33.0, Skript 29: eigenes Konto löschen und optionale Anzahl bei Zu-/Absagen
-- Voraussetzung: Skript 27 ist ausgeführt.

-- 1. Optionale Anzahl je Abfrage (leer = keine Begrenzung). Eintragen bleibt auch danach möglich.
alter table public.rsvp_queries add column if not exists max_ja   int check (max_ja   is null or max_ja   > 0);
alter table public.rsvp_queries add column if not exists max_nein int check (max_nein is null or max_nein > 0);

-- 2. Eigenes Konto löschen. Gelöscht werden Konto, E-Mail, Zuordnungen, Zusagen, Schichten, Stimmen,
--    Gruppen, Hinweise und Chat-Nachrichten. Selbst angelegte Veranstaltungen bleiben und gehen an einen Admin.
create or replace function public.delete_own_account() returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); mr text; adm uuid;
begin
  if me is null then raise exception 'Nicht angemeldet'; end if;
  select role into mr from public.profiles where id = me;
  if not found then raise exception 'Konto nicht gefunden'; end if;
  select id into adm from public.profiles
   where role = 'admin' and status = 'active' and id <> me order by created_at limit 1;
  if adm is null then
    raise exception 'Du bist der einzige Admin. Ernenne zuerst einen weiteren Admin.';
  end if;
  perform set_config('app.member_delete', '1', true);
  perform set_config('kt.sync', '1', true);
  update public.projects set created_by = adm where created_by = me;
  delete from public.messages where user_id = me;
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

update public.app_meta set value = '2.18.0' where key = 'schema_version';

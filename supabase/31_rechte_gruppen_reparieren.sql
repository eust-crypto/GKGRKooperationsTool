-- Reparatur: „permission denied for table project_groups“ beim Hinzufügen von Gruppen zu einem Projekt.
-- Stellt die Tabellenrechte für angemeldete Nutzer wieder her. Wer was darf, regeln weiterhin
-- die Zugriffsregeln (RLS). Kann beliebig oft ausgeführt werden; keine Datenänderung, keine neue Version.
do $$
declare t text;
begin
  foreach t in array array['groups','group_members','project_groups','join_requests','project_members','free_hidden']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format('revoke all on public.%I from anon', t);
    end if;
  end loop;
end $$;
grant usage on schema public to authenticated;

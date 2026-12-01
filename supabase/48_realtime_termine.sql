-- M144 Termine live: Vereinstermine und Termin-Abfragen per Realtime (idempotent)
do $$
declare t text;
begin
  foreach t in array array['termine','termin_groups','termin_polls','termin_options','termin_votes','termin_unfollow']
  loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

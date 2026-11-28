create or replace function public.db_groesse() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from public.profiles where id=auth.uid() and is_admin) then raise exception 'nur Admin'; end if;
  return jsonb_build_object('gesamt',pg_database_size(current_database()),
   'tabellen',(select coalesce(jsonb_agg(jsonb_build_object('name',c.relname,'bytes',pg_total_relation_size(c.oid)) order by pg_total_relation_size(c.oid) desc),'[]'::jsonb) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'));
end $$;
revoke all on function public.db_groesse() from public, anon;
grant execute on function public.db_groesse() to authenticated;

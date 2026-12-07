-- M184 Teilnahme beim Termin (2.84.0)
-- Ohne DROP (Supabase-MCP fragt bei DROP nach). Idempotent über if not exists.
-- Eine Teilnahme-Abfrage je Termin (Ja/Vielleicht/Nein, Mindest-/Höchstzahl, Hinweis), läuft bis zum Termin.
create table if not exists public.termin_teilnahme (
  termin_id  uuid primary key references public.termine(id) on delete cascade,
  min_ja     int check (min_ja is null or min_ja > 0),
  max_ja     int check (max_ja is null or max_ja > 0),
  note       text check (note is null or length(note) <= 300),
  closed     boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create table if not exists public.termin_zusagen (
  termin_id  uuid not null references public.termin_teilnahme(termin_id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  answer     text not null check (answer in ('ja','vielleicht','nein')),
  updated_at timestamptz not null default now(),
  primary key (termin_id, user_id)
);
alter table public.termin_teilnahme enable row level security;
alter table public.termin_zusagen   enable row level security;
grant select, insert, update, delete on public.termin_teilnahme, public.termin_zusagen to authenticated;

do $$ begin if not exists (select 1 from pg_policies where tablename='termin_teilnahme' and policyname='tteil_select') then
create policy tteil_select on public.termin_teilnahme for select to authenticated using (public.termin_sees(termin_id));
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename='termin_teilnahme' and policyname='tteil_write') then
create policy tteil_write  on public.termin_teilnahme for all to authenticated using (public.termin_edit(termin_id)) with check (public.termin_edit(termin_id));
end if; end $$;

do $$ begin if not exists (select 1 from pg_policies where tablename='termin_zusagen' and policyname='tzus_select') then
create policy tzus_select on public.termin_zusagen for select to authenticated using (public.termin_sees(termin_id));
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename='termin_zusagen' and policyname='tzus_insert') then
create policy tzus_insert on public.termin_zusagen for insert to authenticated
  with check (user_id = auth.uid() and public.termin_for(termin_id, auth.uid())
    and exists (select 1 from public.termin_teilnahme q join public.termine t on t.id = q.termin_id
                where q.termin_id = termin_zusagen.termin_id and not q.closed and t.datum >= current_date));
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename='termin_zusagen' and policyname='tzus_update') then
create policy tzus_update on public.termin_zusagen for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.termin_teilnahme q join public.termine t on t.id = q.termin_id
                where q.termin_id = termin_zusagen.termin_id and not q.closed and t.datum >= current_date));
end if; end $$;
do $$ begin if not exists (select 1 from pg_policies where tablename='termin_zusagen' and policyname='tzus_delete') then
create policy tzus_delete on public.termin_zusagen for delete to authenticated using (user_id = auth.uid());
end if; end $$;

do $$ declare t text; begin
  foreach t in array array['termin_teilnahme','termin_zusagen'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then null; end;
  end loop;
end $$;

notify pgrst, 'reload schema';

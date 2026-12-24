-- M282 Statistik unter Mitglieder: Zugriffe pro Tag und Monat, Push an/aus je Mitglied. Idempotent.
-- ENTWURF 24.12.2026, NICHT live.
-- Zugriff = verschiedene Mitglieder, die die App an dem Tag (bzw. in dem Monat) geöffnet haben, Berliner Zeit.
-- Gespeichert werden nur Summen. Ob jemand heute schon gezählt ist, ergibt sich aus dem alten Wert von profiles.last_active.
create table if not exists public.app_zugriffe (
  art text not null check (art in ('tag','monat')),
  ab date not null,
  n integer not null default 0,
  primary key (art, ab)
);
alter table public.app_zugriffe enable row level security;  -- keine Policy: Zugriff nur über die Funktionen unten
revoke all on public.app_zugriffe from anon, authenticated;

create or replace function public.zugriff_zaehlen() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  heute date := (now() at time zone 'Europe/Berlin')::date;
  alt date := (old.last_active at time zone 'Europe/Berlin')::date;
begin
  if new.last_active is null or new.status <> 'active' then return null; end if;
  if alt is null or alt < heute then
    insert into public.app_zugriffe values ('tag', heute, 1)
      on conflict (art, ab) do update set n = app_zugriffe.n + 1;
  end if;
  if alt is null or alt < date_trunc('month', heute)::date then
    insert into public.app_zugriffe values ('monat', date_trunc('month', heute)::date, 1)
      on conflict (art, ab) do update set n = app_zugriffe.n + 1;
  end if;
  return null;
end $$;
revoke all on function public.zugriff_zaehlen() from public, anon, authenticated;

create or replace trigger zugriff_zaehlen after update of last_active on public.profiles
  for each row execute function public.zugriff_zaehlen();

-- Startwerte: wer heute bzw. in diesem Monat schon aktiv war, steht in last_active
insert into public.app_zugriffe
  select 'tag', h.d, count(*) from (select (now() at time zone 'Europe/Berlin')::date d) h, public.profiles p
  where p.status = 'active' and (p.last_active at time zone 'Europe/Berlin')::date = h.d group by h.d
  union all
  select 'monat', date_trunc('month', h.d)::date, count(*) from (select (now() at time zone 'Europe/Berlin')::date d) h, public.profiles p
  where p.status = 'active' and (p.last_active at time zone 'Europe/Berlin')::date >= date_trunc('month', h.d)::date group by h.d
on conflict (art, ab) do nothing;

create or replace function public.mitglieder_statistik() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  if not public.is_admin() then raise exception 'nur Admin'; end if;
  return jsonb_build_object(
    'seit', coalesce((select min(ab) from public.app_zugriffe where art = 'tag'), heute),
    'tage', coalesce((select jsonb_agg(jsonb_build_object('ab', ab, 'n', n) order by ab) from public.app_zugriffe where art = 'tag' and ab > heute - 30), '[]'::jsonb),
    'monate', coalesce((select jsonb_agg(jsonb_build_object('ab', ab, 'n', n) order by ab) from public.app_zugriffe where art = 'monat' and ab > heute - interval '12 months'), '[]'::jsonb),
    'push', coalesce((select jsonb_agg(distinct user_id) from public.push_subscriptions), '[]'::jsonb));
end $$;
revoke all on function public.mitglieder_statistik() from public, anon;
grant execute on function public.mitglieder_statistik() to authenticated;

notify pgrst, 'reload schema';

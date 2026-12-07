-- M180 Telefonnummer im Konto (2.84.0)
-- Freiwillig. Alle aktiven Mitglieder sehen sie (profiles_select erlaubt das schon).
-- phone_ask: Datum (Später, +7 Tage) oder 'nie' (Nein danke) für das einmalige Fenster.
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists phone_wa boolean not null default false;
alter table public.profiles add column if not exists phone_ask text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_phone_format') then
    alter table public.profiles add constraint profiles_phone_format
      check (phone is null or phone ~ '^[0-9+/ -]{6,20}$');
  end if;
end $$;

-- Registrierung übernimmt Telefon und WhatsApp-Haken aus den Metadaten
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first_user boolean; wish uuid[] := '{}'; ph text;
begin
  select not exists (select 1 from public.profiles where is_admin) into first_user;
  begin
    select coalesce(array_agg(g.id), '{}') into wish
      from public.groups g
     where g.registrable and not coalesce(g.is_all, false)
       and g.id::text in (select jsonb_array_elements_text(
             case when jsonb_typeof(new.raw_user_meta_data->'groups') = 'array'
                  then new.raw_user_meta_data->'groups' else '[]'::jsonb end));
  exception when others then wish := '{}';
  end;
  ph := nullif(trim(coalesce(new.raw_user_meta_data->>'phone','')), '');
  if ph is not null and ph !~ '^[0-9+/ -]{6,20}$' then ph := null; end if;
  insert into public.profiles (id, name, status, is_admin, role, group_wish, phone, phone_wa)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(new.email,'@',1)),
    case when first_user then 'active' else 'pending' end,
    first_user,
    case when first_user then 'admin' else 'mitglied' end,
    wish,
    ph,
    ph is not null and coalesce((new.raw_user_meta_data->>'phone_wa')::boolean, false)
  );
  insert into public.profile_emails (id, email) values (new.id, new.email);
  return new;
end $$;

notify pgrst, 'reload schema';

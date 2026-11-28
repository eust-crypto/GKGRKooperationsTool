-- KooperationsTool: Gruppen des Vereins anlegen (Daten-Skript, keine Schemaänderung)
-- Voraussetzung: Skript 25 ist ausgeführt (Spalte "registrable").
-- Legt die Gruppen an, falls es sie noch nicht gibt (Groß-/Kleinschreibung und Leerzeichen am Rand egal),
-- und macht alle bei der Registrierung wählbar. Mehrfaches Ausführen ist unschädlich.

do $$
declare n text;
begin
  foreach n in array array[
    'Turmfalken',
    'Prinzengarde',
    'Grafspatzen',
    'Giebelstürmer',
    'Mini-Prinzengarde',
    'Rietifunken',
    'Jugendvorstand',
    'Jugendelferrat',
    'Kinderelferrat',
    'Jugend des Fanfarenzugs',
    'Kleiner Rat',
    'Küken',
    'Mini-Entchen',
    'AKAPS',
    'Emshüpfer',
    'Schlossgeister',
    'Prinzenclub'
  ] loop
    if exists (select 1 from public.groups where lower(trim(name)) = lower(n) and not coalesce(is_all, false)) then
      update public.groups set registrable = true
       where lower(trim(name)) = lower(n) and not coalesce(is_all, false);
    else
      insert into public.groups (name, registrable) values (n, true);
    end if;
  end loop;
end $$;

select name, registrable from public.groups order by name;

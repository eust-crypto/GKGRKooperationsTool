-- M258 Einführung beim ersten Start: merkt sich je Konto, dass die 3 Seiten gesehen wurden.
-- Leer = Einführung kommt beim nächsten Öffnen (gilt damit auch für alle bestehenden Mitglieder einmal).
-- Jeder setzt den Wert nur im eigenen Profil (wie last_active). Idempotent. Entwurf 19.12.2026, NICHT live.
alter table public.profiles add column if not exists einfuehrung_at timestamptz;
notify pgrst, 'reload schema';

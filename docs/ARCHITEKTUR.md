# Architektur & Datenbank

## Datenmodell (public)
Kern: `projects` (Baum über `parent`; Wurzel = Veranstaltung; Felder u. a. title, status offen/arbeit/erledigt, start, due, owners, mods, vis, arch, root_id), `project_members`, `profiles` (role, status active/pending/blocked, last_active), `profile_emails`.
Module je Projekt: `messages`, `rsvp_queries`/`rsvps`, `shifts`/`shift_signups`/`shift_nos`/`shift_reminders`, `checklists`/`checklist_items`/`checklist_reminders`, `polls`/`poll_options`/`poll_votes`, `project_notes`, Rückmeldung `feedback_*`.
Gruppen/Zugang: `groups`, `group_members`, `project_groups`, `join_requests`, `group_requests`, `owner_suggestions`, `free_hidden`.
System: `notifications`, `push_subscriptions`, `push_prefs`, `audit_log`, `job_log`, `app_meta`.

## Wichtige Funktionen (RPC/Trigger)
Rechte: `is_admin, is_vorstand, is_leitung, my_role, has_access, can_view, can_edit, can_interact, member_ok`. Wächter: `guard_project, guard_profile, guard_modules, checklist_guard, poll_vote_guard, join_request_guard, check_shift_capacity`. Aktionen: `move_project, request_group, leave_group, delete_member, delete_own_account, give_feedback, feedback_*, suggest_owners, answer_owner_suggestion, send_broadcast`. Jobs: `daily_jobs, daily_jobs_notify, send_shift_reminders, send_checklist_reminders` (pg_cron, 15:00 UTC). Admin: `db_groesse()` (Speicherbelegung), `backup_all()` (Komplett-Backup als JSON, nur Service/SQL-Editor).

## SQL-Reihenfolge
`supabase/01…41_*.sql` der Reihe nach, jede idempotent. `01_schema` + `02_startdaten` + `03_…` sind die Basis, `09_rollen_sichtbarkeit.sql` ist der große Rechte-Umbau. Alle Dateien bis 41 sind auf der Live-DB ausgeführt. Schema-Version in `app_meta` (`schema_version`).

## Edge Function
`supabase/functions/send-push`: Web-Push per Webhook. Secrets in Supabase: `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `WEBHOOK_SECRET`.

## Demo-Backend
`demo_backend.js` ersetzt den Supabase-Client durch ein Fake mit Beispieldaten (Rollen wählbar). Neue RPCs/Tabellen müssen dort ergänzt werden, sonst fehlen sie in der Demo.

## Einrichtung neu aufsetzen
Siehe `docs/EINRICHTUNG_UND_CHANGELOG.md` (Supabase, Netlify, Auth-URLs, erster Admin, Push).

## GitHub-Anbindung (M69)
Leeres Repo anlegen, Inhalt dieses Ordners als erster Commit; `_build/` und `*.zip` in `.gitignore`. Danach mit Claude Code im Repo arbeiten (CLAUDE.md wird automatisch geladen). Supabase-Änderungen weiter nur nach Bestätigung auf die Live-DB.

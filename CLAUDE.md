# GKGR KooperationsTool – Projektanweisungen für Claude Code

Deutsche Mehrbenutzer-PWA für den Karnevalsverein GKGR (Grafschafter Karnevalsgesellschaft). Koordiniert parallele Projekte: Veranstaltung → Aufgabe → Mikroaufgabe. Entwickler/Auftraggeber: Bernd (Lehrer, ehrenamtlich). Antworten kurz, auf Deutsch, Handy zuerst.

## Stack
- Vanilla-JS PWA, kein Framework, kein Bundler. `app/index.html`, `app/styles.css`, `app/js/00…09_*.js` (alphabetisch geladen, alles globaler Scope), `app/sw.js` (Service Worker, Cache `kt-vNNN`), `app/supabase.js` (Client-Lib).
- Backend: Supabase (EU-Projekt `ttcykxjftfjejvrlhyxv`): Postgres + RLS + RPCs, Auth (E-Mail), Realtime, Edge Function `send-push` (Web-Push), pg_cron für tägliche Jobs.
- Hosting: Netlify (statisch, Ordner `app/`).
- Farben: gelb #fee41b, rot #ed1c24, blau #254aa5, dunkel #231f20. Hell- und Dunkelmodus.

## Befehle
- Demo bauen (Fake-Backend `demo_backend.js` mit Beispieldaten, eine HTML-Datei): `python3 build_demo.py` → `_build/demo/index.html`; mit `--neu` werden Elemente mit Klasse `mneu` hellblau markiert (Bernd: Neues in Demos hellblau)
- Hilfe-Seiten (M132): `python3 build_hilfe.py` → Screenshots aus der Demo (Mitglied Anna, Projektleiterin Petra mit Präfix pl_) nach `app/hilfe/img/`, Einzeldateien `_build/hilfe/GKGR_Hilfe_<Rolle>.html`; Rollen-Seiten `app/hilfe/<rolle>.html`
- Release-ZIP: `python3 make_release.py [--ohne chat,polls]` → `KooperationsTool_X.Y.Z.zip` (enthält nur `app/`)
- Modulregister: `python3 modul.py` (Liste) · `python3 modul.py neu key "Stichwort" "Beschreibung"` · `python3 modul.py release X.Y.Z`
- Tests (Playwright, Chrome): `NODE_PATH=$(npm root -g) node tests/sweep.js` (Seitendurchlauf), `tests/m21.js` (Breitentest). Demo-Rolle über `#demorole` (IDs `00000000-0000-4000-8000-00000000000N`: 1 Admin Bernd, 2 Vorstand Vera, 3 Projektleiterin Petra, 4 Mitglied Anna, 6 Gast Gerd).

## Arbeitsweise (verbindlich, Bernds Regeln)
1. **Änderungen heißen Module**: durchlaufende Nummer (M01…), Stichwort, Erstelldatum, Release-Version. Neue Wünsche nur **merken** (`modul.py neu`) und kurz zurückmelden – **bauen erst auf Anforderung**.
2. „Erstellen" allein ist mehrdeutig: erst fragen **Demo oder ZIP**, dann **welche Module** mitkommen. Nicht übernommene Module bleiben offen.
3. **Demo** nur auf Wunsch „Demo". **Seitenweises Testen nur bei Befehl „Prüfen"**; Funde als Module melden.
4. **SQL auf der Live-DB nur nach ausdrücklicher Bestätigung.** Jede Schema-Änderung als neue Datei `supabase/NN_stichwort.sql` (idempotent), im ZIP/README erwähnen.
5. Release-Ablauf: in `modules.json` `included=true` für die gewählten Module, `APP_VERSION` + Eintrag vorn in `CHANGELOG` (`app/js/02_daten.js`), Cache-Name in `app/sw.js` erhöhen, Abschnitt an `docs/EINRICHTUNG_UND_CHANGELOG.md` anhängen, `make_release.py`, dann `modul.py release X.Y.Z`.
6. Texte der Oberfläche deutsch, kurz, du-Form. Mobile Ansicht (360–390 px) ist Hauptziel; ab 1000 px gibt es eine Desktop-Ansicht (M90), Handy bleibt unverändert. Zoom ist gesperrt (M83).
7. Kein Secret ins Repo: nur der öffentliche Supabase-Anon-Key steht im Client. Service-Role-, VAPID-Private- und Webhook-Secret liegen in Supabase-Secrets.

## Code-Landkarte
- `02_daten.js`: Konfig (`SB_URL`), `APP_VERSION`, `CHANGELOG`, DB-Zugriff `DB.*`, `sync()` lädt alles in die Globals (`NODES, USERS, GROUPS, MSGS, SHIFTS, POLLS, CHECKS, NOTES, …`).
- `03_zustand.js`: Zustand `S` (view, sel, xm, gx, ed, …), Modul-Schalter `/*RELEASE*/{…}/*END*/`, Hilfen (`node, anc, rootOf, leaves, duePill, rangeText, MC`-Farben).
- `04_ansichten.js`: `side/tabs/topbar/navItems`, Projekte (Baum), Kacheln, Aktuell, Tabellenansicht (M90).
- `05_module.js`: Modul-Abschnitte je Projekt (Chat, Zu-/Absagen, Dienste, Checklisten, Abfragen, Notizen, Rückmeldung …), `xsec()`.
- `06_verwaltung.js`: `render()`, Mitglieder/Gruppen/Admin, Kalender, `VIEWS`, `enhance*`-Nachbearbeitung.
- `07_aktionen.js`: zentraler Klick-Handler `act(a,e)` (switch über `data-act`).
- `08_anmeldung.js`, `09_start.js`: Login/Registrierung, Start, Realtime, Zoom-Sperre, `touchActive()`.
- Rechte/Rollen: admin, vorstand, leitung (Projektleiter), mitglied, gast; Sichtbarkeit pro Veranstaltung (offen/geschlossen/geheim) + Gruppen. Durchsetzung in RLS/Funktionen (`can_view`, `can_edit`, `can_interact`, `has_access`, `guard_*`), die UI blendet nur aus.

## Bekannte Fallen
- CSS besteht aus vielen angehängten Blöcken (`/*M…*/`), spätere Regeln überschreiben frühere; viele `@media (min-width:0px)`-Blöcke erzwingen die Handy-Ansicht, `@media (min-width:99999px)` sind stillgelegte alte Desktop-Regeln. Neue Desktop-Regeln nur im M90-Block (`min-width:1000px`).
- `overflow-wrap:anywhere` nicht verwenden (Buchstabe-pro-Zeile-Fehler, M91); `break-word` plus Wrap-Regeln.
- Löschen liegt unter dem Stift (Bearbeiten), siehe `enhanceDelete()` / `DELS` (M82).
- Nicht auf echtem Gerät verifiziert: Zoom-Gesten, echter `db_groesse()`-Aufruf, `last_active`-Logging, einige M82-Fälle.

## Offene Module
Siehe `docs/MODULE.md` (Spalte „offen"): M92 Automatische Sicherung (täglich JSON-Backup in der DB, Ringspeicher 14 Tage; Grundlage: `public.backup_all()` existiert schon, noch kein Zeitplan/Tabelle; pg_cron wird für Erinnerungen schon genutzt).

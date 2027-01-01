# KooperationsTool GKGR: Einrichtung

Reihenfolge einhalten. Gesamtdauer ca. 20 Minuten.

## 1. Datenbank einrichten (Supabase)
1. Im Supabase-Dashboard links **SQL Editor → New query** öffnen.
2. Den Inhalt von `01_schema.sql` einfügen und **Run** klicken. Meldung: "Success".

## 2. Anmeldung einstellen (Supabase)
1. **Authentication → Sign In / Providers → Email**: eingeschaltet lassen.
2. **Confirm email**: für den Test ausschalten, vor dem Echtbetrieb wieder einschalten.

## 3. App ins Netz stellen (Netlify)
1. Auf app.netlify.com ein kostenloses Konto anlegen.
2. **Add new site → Deploy manually**. Den Ordner `app` (oder die ZIP-Datei) auf die Fläche ziehen.
3. Netlify zeigt einen Link wie `https://zufallsname.netlify.app`. Optional unter **Site configuration → Change site name** einen eigenen Namen vergeben.

## 4. Link in Supabase eintragen
**Authentication → URL Configuration**: bei **Site URL** den Netlify-Link einfügen und speichern.
Ohne diesen Schritt führen E-Mail-Links (Passwort zurücksetzen, Bestätigung) ins Leere.

## 5. Erste Anmeldung
1. Den Netlify-Link öffnen, **Neu registrieren**. Wer sich als Erste/r registriert, wird automatisch Admin.
2. Danach `02_startdaten.sql` im SQL Editor ausführen: Es legt Veranstaltungen, Aufgaben und Mikroaufgaben aus der Liste an.
3. Weitere Personen registrieren sich selbst. Der Admin gibt sie unter **Mitglieder** frei.

## Sichtbarkeit
Nach `01_schema.sql` und `02_startdaten.sql` zusätzlich `03_alle_sehen_alles.sql` ausführen: Dann sehen alle freigegebenen Mitglieder alle Projekte. Umbenennen und Löschen dürfen Admins und die Person, die den Eintrag angelegt hat. Mitteilungen bekommen nur die eingetragenen Personen.

## Auf dem Handy installieren
- Android (Chrome): Menü → "App installieren".
- iPhone (Safari): Teilen → "Zum Home-Bildschirm".

## Hinweise
- Gelöschte Einträge entfernen ihre Chat-Nachrichten, hochgeladene Dateien bleiben im Speicher liegen.
- Push-Nachrichten aufs gesperrte Handy sind noch nicht eingebaut. Mitteilungen erscheinen in der App, live, solange sie geöffnet ist.

## Skript 05: Zu-/Absagen, Dienste, Checklisten, Umfragen, Erinnerungen, Eskalation
Im Supabase SQL Editor `supabase/05_erweiterungen.sql` einmal ausführen. Danach die neue ZIP bei Netlify hochladen.
Erinnerungen (3 Tage und 1 Tag vorher) und die tägliche Eskalation laufen über `daily_jobs()`:
automatisch um 07:00 per pg_cron, sonst beim ersten App-Start des Tages. Push aufs gesperrte Handy ist nicht enthalten.

## Version 2.0.0: Rollen, Sichtbarkeit, Gruppen, Archiv, Papierkorb, Verlauf
**Reihenfolge ist wichtig:**
1. **Sicherung**: Supabase Dashboard → Database → Backups prüfen oder im Table Editor die Tabellen `projects`, `project_members`, `profiles` als CSV exportieren.
2. Im SQL Editor `supabase/09_rollen_sichtbarkeit.sql` ausführen (einmal, mehrfach ausführen schadet nicht). Meldung: "Success".
3. **Sofort danach** `KooperationsTool_2.0.0.zip` bei Netlify hochladen. Die alte App 1.x läuft nach Schritt 2 nur noch eingeschränkt.
4. Rollback: In Netlify unter **Deploys** die alte Version öffnen und **Publish deploy** wählen (die Datenbank bleibt auf 2.0).

Was sich ändert:
- **Rollen**: Admin, Vorstand, Projektleiter, Mitglied, Gast. Bestehende Admins bleiben Admin, alle anderen werden Mitglied. Rollen vergibt der Admin unter **Mitglieder**.
- **Veranstaltungen anlegen** dürfen nur Admin, Vorstand und Projektleiter. Aufgaben darunter alle mit Zugriff.
- **Sichtbarkeit je Veranstaltung** (in der Veranstaltung unter "Zugriff und Sichtbarkeit"): offen, geschlossen, geheim. Bestehende Veranstaltungen sind offen.
- **Admins sehen geschlossene und geheime Inhalte nur als Mitglied.** Notfallzugang: Der Admin trägt sich im Supabase Table Editor in `project_members` ein (project_id, user_id, role = mitglied). Das erscheint im Änderungsverlauf als "[Datenbank]".
- **Gäste** mit Ablaufdatum sehen nur eingeladene Projekte, dürfen chatten, zu-/absagen, abstimmen, Schichten und Checklisten nutzen, aber nichts anlegen oder ändern.
- **Archiv**: Leitung verschiebt Veranstaltungen ins Archiv (nur lesbar, als Vorlage kopierbar für Admins und Projektleiter, die Mitglied waren). Nach 2 Jahren landen sie im Papierkorb.
- **Papierkorb**: Löschen verschiebt in den Papierkorb, 30 Tage wiederherstellbar, dann automatisch endgültig gelöscht.
- **Verlauf** je Eintrag mit "Zurücksetzen". Aufbewahrung 1 Jahr.
- **E-Mail-Adressen** sieht nur noch der Admin.
- **Vollsicherung**: im SQL Editor `select public.backup_all();` ausführen und das Ergebnis speichern.
- Version und Datenbank-Version stehen im Seitenmenü unten und unter Mitglieder. Passt die Datenbank nicht zur App, erscheint ein Hinweis statt der Oberfläche.

## Version 2.1.0 – Module je Eintrag

Neu: Am Zahnrad („Module“) im Eintrag lassen sich Chat, Zu- und Absagen, Schichtplan, Checkliste und Umfragen einzeln ein- und ausschalten. Ein Modul, das schon Einträge enthält, bleibt eingeschaltet (App und Datenbank sperren das). Abgeschaltete Module sind ausgeblendet. Neue Einträge starten nur mit dem Chat; bestehende behalten ihre Module.

Einspielen:
1. Backup erstellen.
2. `supabase/09_rollen_sichtbarkeit.sql` muss schon gelaufen sein.
3. `supabase/10_module.sql` im SQL-Editor ausführen.
4. Sofort danach `KooperationsTool_2.1.0.zip` bei Netlify hochladen.

## Version 2.2.0 – Gruppe „Alle“, Module standardmäßig aus

- Neue Gruppe „Alle“: enthält automatisch alle aktiven Personen außer Gästen (Rollen-/Statuswechsel werden nachgeführt). Sie lässt sich wie jede Gruppe unter „Zugriff und Sichtbarkeit“ zuweisen, aber nicht löschen oder von Hand ändern.
- Neue Einträge starten ohne Module, auch ohne Chat. Bestehende Einträge bleiben unverändert.

Einspielen: Backup, `supabase/11_gruppe_alle_module_aus.sql` ausführen (09 und 10 müssen gelaufen sein), danach sofort `KooperationsTool_2.2.0.zip` bei Netlify hochladen.

## Version 2.2.1 – Offene Einträge

„Meine Einträge“ zeigt oben den Absatz „Offene Einträge“: unbeantwortete Zu-/Absagen, offene Umfragen und Schichtpläne, in denen du noch nicht eingetragen bist (und noch Plätze frei sind). Nur Einträge, bei denen du Mitglied bist oder deren Veranstaltung einer deiner Gruppen zugewiesen ist. Nur App-Update, keine SQL-Datei nötig.

## Version 2.3.0 – Status nur durch Verantwortliche

Den Status eines Eintrags ändern nur seine eingetragenen Verantwortlichen sowie die Leitung der Veranstaltung und Admins (App und Datenbank). Im Kalender lässt sich der Status nicht mehr ändern, dort ist der Punkt nur noch eine Anzeige.

Einspielen: Backup, `supabase/12_status_rechte.sql` ausführen, danach sofort `KooperationsTool_2.3.0.zip` bei Netlify hochladen.

## Version 2.4.0 – Farben und Zahnrad

- Jede Veranstaltung bekommt automatisch eine eigene Farbe (feste Palette aus 8 Farben, nach Anlagedatum vergeben, bleibt dauerhaft gleich). Sie erscheint als Streifen und Punkt auf der Detailseite, als Punkt im Baum, als Rand im Kalender und bei „Offene Einträge“ und „Meine Antworten“.
- Module haben eigene Farben: Zu-/Absagen blau, Schichtplan gelb, Checkliste grün, Umfragen violett, Chat grau.
- Das Zahnrad sitzt unten rechts im Kopf der Detailseite. Ein Tipp blendet die Modulauswahl ein, Module mit Einträgen sind gesperrt (Schloss).

Nur App-Update, keine SQL-Datei nötig. Voraussetzung: 12_status_rechte.sql ist gelaufen.

## Version 2.5.0 – Zurück-Geste

Die App merkt sich jede Ansicht (Menüpunkt und gewählten Eintrag) im Browser-Verlauf. Die Zurück-Geste von Android (Wisch vom Rand nach innen) und die Zurück-Taste gehen dadurch einen Schritt zurück, statt die App zu schließen. Ist ein Fenster offen (z. B. Kopieren), schließt der erste Schritt zurück nur das Fenster. Nur App-Update, keine SQL-Datei nötig.

## Version 2.6.0 – Feinschliff Formulare
- Uhrzeitfelder und Kästchen ohne Farbe (neutral weiß/grau).
- Enddatum wird auf das Startdatum gesetzt, wenn es leer ist; Endzeit = Startzeit + 1 Stunde, wenn leer (max. 23:59). Gilt im Formular „Neu“ (sofort beim Ausfüllen) und beim Bearbeiten.
- Geschlossene Projekte erscheinen im Baum nur mit Schloss-Symbol, ohne Farbänderung und ohne „gesperrt“-Plakette.
- Nur Client-Änderung, kein neues SQL (Schema bleibt 2.3.0).

## Version 2.6.1
- Übersicht: Zeilen unter „Geschlossene Projekte“ ohne graue Button-Hintergrundfarbe.

## Version 2.7.0 – Mitteilungen an Gruppen
- Admin, Vorstand und Projektleiter: unter „Mitteilungen“ → „Neue Mitteilung“. Eine oder mehrere Gruppen ankreuzen, Betreff und Text eingeben, senden.
- Empfänger sind alle aktiven Mitglieder der gewählten Gruppen (ohne den Absender). Sie sehen die Nachricht unter Mitteilungen (mit Absender) und im Zähler der Übersicht.
- **SQL:** `supabase/13_mitteilungen.sql` im Supabase SQL-Editor ausführen (Schema 2.4.0). Danach App-ZIP bei Netlify hochladen.
- Push auf das Gerät folgt in 2.8.0.

## Version 2.8.0 – Mehrere Notizen je Eintrag
- Statt eines gemeinsamen Notizfelds gibt es eine Liste von Notizen, jeweils mit Ersteller und Zeit.
- Neue Notiz: Textfeld unten in der Liste, „Notiz hinzufügen“. Alle, die den Eintrag sehen, lesen mit.
- Bearbeiten nur der Ersteller. Löschen: Ersteller sowie Admin und Vorstand.
- Bisherige Notizen werden beim SQL als „Frühere Notiz“ übernommen (kein Ersteller: nur Admin/Vorstand können löschen).
- „Notizen mitkopieren“ beim Kopieren kopiert die Notizen (Ersteller = kopierende Person).
- **SQL:** `supabase/14_mehrere_notizen.sql` ausführen (Schema 2.5.0), danach ZIP hochladen.
- Push folgt in 2.9.0.

## Version 2.8.1
- „Zugriff und Sichtbarkeit“ (Sichtbarkeit, Gruppen mit Zugriff, Beitrittsanfragen, Archiv) liegt jetzt hinter dem Zahnrad, unter den Modulen. Offene Beitrittsanfragen zeigt eine rote Zahl am Zahnrad (für die Leitung).
- Archivierte Veranstaltungen: Die Leitung behält das Zahnrad, um sie aus dem Archiv zu holen.
- Layout: Datums- und Uhrzeitfelder laufen nicht mehr über den Kartenrand.
- Nur Client, kein neues SQL.

## Version 2.9.0 – Mehrere Checklisten
- Je Eintrag beliebig viele Checklisten mit eigener Bezeichnung, wie bei Umfragen: „Neue Checkliste“ (Bezeichnung, optional Punkte, einer pro Zeile).
- Jede Liste zeigt ihren Stand (erledigt/Punkte) und hat ein eigenes Eingabefeld für neue Punkte.
- Liste löschen: Ersteller der Liste und Admin (löscht auch ihre Punkte).
- Bisherige Punkte stehen nach dem SQL in einer Liste „Checkliste“ (Ersteller unbekannt, löschen nur Admin).
- (ab 2.9.2 schreibt Abhaken nichts mehr in den Chat)
- **SQL:** `supabase/15_mehrere_checklisten.sql` ausführen (Schema 2.6.0), danach ZIP hochladen. Das Backup enthält jetzt auch Notizen und Listen.
- Push folgt in 3.0.0.

## Version 2.9.1
- Checklisten: Unter jedem abgehakten Punkt steht „Abgehakt von <Name> · Zeit“ (bei Altdaten ohne Angabe: „Person unbekannt“).
- Nur Client, kein neues SQL.

## Version 2.9.2
- Abhaken in Checklisten schreibt keine Chat-Nachricht mehr. Wer wann abgehakt hat, steht direkt am Punkt.
- **SQL:** `supabase/16_abhaken_ohne_chat.sql` ausführen (Schema bleibt 2.6.0), danach ZIP hochladen.

## Version 2.9.3
- Zu- und Absagen: „Noch keine Antwort“ listet nur Mitglieder der Gruppen auf, die Zugriff auf die Veranstaltung haben (Gruppen mit Zugriff, Zahnrad). Direkt eingetragene Personen ohne Gruppe erscheinen dort nicht, ihre Antworten zählen aber weiter bei Zu-/Abgesagt.
- Nur Client, kein neues SQL.

## Version 2.10.0 – Mehrere Zu-/Absage-Abfragen
- Je Eintrag beliebig viele Abfragen, jede mit eigener Überschrift (z. B. „Anreise“, „Essen“): „Neue Abfrage“ unter „Zu- und Absagen“.
- Jede Abfrage hat Ich komme / Vielleicht / Ich komme nicht, die Listen der Antworten und „Noch keine Antwort“ (nur Gruppen mit Zugriff).
- „Offene Einträge“ führt jede unbeantwortete Abfrage einzeln auf, „Meine Einträge“ zeigt die Überschrift zur Antwort.
- Abfrage löschen: Ersteller und Admin (löscht auch die Antworten).
- Bisherige Antworten stehen nach dem SQL in der Abfrage „Zu- und Absagen“ (Ersteller unbekannt, löschen nur Admin). Das gilt auch für Einträge mit eingeschaltetem Modul ohne Antworten.
- **SQL:** `supabase/17_mehrere_abfragen.sql` ausführen (Schema 2.7.0), danach ZIP hochladen.

## Version 2.10.1 – Passwort bei Registrierung
- Registrierung und „Neues Passwort“: Passwort zweimal eingeben. Stimmen die Eingaben nicht überein, kommt eine Meldung.
- Neben den Passwortfeldern gibt es „Anzeigen / Verbergen“ (auch bei der Anmeldung).
- E-Mail- und Passwortfelder sehen jetzt wie die übrigen Felder aus.
- Nur Client, kein neues SQL.

## Version 2.10.2
- Erklärtexte unter den Überschriften Projekte, Meine Einträge, Kalender und Mitteilungen entfernt. Der Satz unter „Offene Einträge“ bleibt.
- Nur Client, kein neues SQL.

## Version 2.10.3
- Erklärtext unter „Offene Einträge“ (Meine Einträge) entfernt. Nur Client, kein neues SQL.

## Version 2.11.0
- Mitteilungen löschen: Papierkorb-Knopf je Mitteilung, dazu „Gelesene löschen“. Jeder löscht nur seine eigenen (Datenbankregel gab es schon).
- Zu- und Absagen: Zugesagt / Vielleicht / Abgesagt / Noch keine Antwort zeigen zuerst nur die Anzahl; die Namen erscheinen beim Antippen.
- Notizen: Erklärtext entfernt.
- Übersicht: „Neue Veranstaltung“ auch im Bereich „Veranstaltungen“ (für Admin, Vorstand, Projektleiter). Der Knopf „Neues Projekt“ oben blieb.
- Nur Client, kein neues SQL.

## Version 2.12.0
- Schichtdienste: neben „Eintragen“ gibt es „Nein“ (kann nicht). Eintragen und Nein schließen sich aus; der Nein-Knopf verschwindet, solange man eingetragen ist. Die Zahl der Neins steht unter dem Dienst, die Namen erscheinen beim Antippen.
- „Offene Einträge“: wer bei allen freien Diensten Nein gesagt hat, bekommt dort keine Aufforderung mehr. „Meine Einträge“ zeigt die Neins unter „Meine Antworten“.
- Meine Einträge: Offene Einträge und Meine Antworten sind standardmäßig eingeklappt.
- **SQL:** `supabase/18_schicht_nein.sql` ausführen (Schema 2.8.0), danach ZIP hochladen.


## Version 2.12.1

Schichtplan: Die Anzahl im Abschnittskopf (z. B. 3/5) hat keinen farbigen Hintergrund mehr. Reine App-Änderung, kein SQL nötig.


## Version 2.12.2

Zahlenfelder (z. B. Plätze beim Schichtdienst) haben jetzt einen weißen statt dunklen Hintergrund. Kein SQL nötig.


## Version 2.13.0

Anpassung für neue Android-Versionen (Android 15/targetSdk 35, Edge-to-Edge): `viewport-fit=cover` mit Safe-Area-Abständen (Statusleiste, Gestenleiste, Notch) für Kopfzeile, Tab-Leiste, Hinweis und Dialoge; maskierbare App-Icons (`icon-maskable-*.png`); Manifest mit `id`, `orientation`, `categories`. Reine App-Änderung, kein SQL. Hinweis: Eine PWA hat kein eigenes targetSdk, das bestimmt der Browser (Chrome/WebAPK). Das Icon wird erst nach Neuinstallation der App aktualisiert.


## Version 2.14.0

Eintragsseite aufgeräumt: Im Kopf sind nur Titel und Status sichtbar; Beschreibung, Fortschritt, Zeitraum, Verantwortliche und Mitglieder stehen im zugeklappten Abschnitt „Details“. Notizen und Aufgaben (bzw. Mikro-/Unteraufgaben) sind eigene Abschnitte, standardmäßig zugeklappt, mit Anzahl im Kopf. Reine App-Änderung, kein SQL.


## Version 2.14.1

Details und Chat sind eigene, zugeklappte Abschnitte (Chat zeigt die Anzahl der Nachrichten). Der Erklärtext beim Status ist entfernt. Kein SQL.


## Version 2.14.2

Details: Fortschrittsbalken („x von y Teilaufgaben erledigt“) entfernt. Im Aufgaben-Abschnitt zeigt der Kopf statt der Gesamtzahl drei Kreise mit Anzahl: leer = offen, halb = in Arbeit, voll = erledigt. Kein SQL.


## Version 2.14.3

Übersicht: „Meine offenen Aufgaben“, „Eskalation“, „In den nächsten 7 Tagen fällig“ und „Neue Mitteilungen“ sind einzeilig, mit rundem Zahlen-Symbol in der jeweiligen Farbe. Kein SQL.


## Version 2.14.4

Übersicht: „Neues Projekt“ und „Neue Veranstaltung“ entfernt; neue Projekte werden auf der Seite „Projekte“ angelegt. Kein SQL.


## Version 2.14.5

Übersicht: Die vier Status-Zähler stehen horizontal nebeneinander (Handy: zwei mal zwei). Kein SQL.


## Version 2.14.6

Übersicht: „Als Nächstes für mich“ und „Hier fehlt noch jemand“ werden ausgeblendet, wenn sie leer sind; ist nur eines gefüllt, nimmt es die volle Breite. Kein SQL.


## Version 2.14.7

Übersicht: Die Status-Zähler erscheinen nur noch, wenn ihre Anzahl größer als 0 ist; sind alle 0, entfällt die Zeile. Kein SQL.


## Version 2.14.8

Übersicht: „In den nächsten 7 Tagen fällig“ zählt nur eigene Aufgaben mit Fälligkeit in 1 bis 7 Tagen. Heute fällige und überfällige Aufgaben stehen bei „Eskalation“, dadurch keine Überschneidung. Kein SQL.


## Version 2.14.9

Übersicht: Kacheln „Meine offenen Aufgaben“, „Eskalation“ und „Neue Mitteilungen“ entfernt. Eskalierte Einträge stehen unter „Als Nächstes für mich“ mit rotem Warndreieck (auch am Gruppenkopf). Die Eskalationsliste bleibt unter Projekte erreichbar. Kein SQL.


## Version 2.14.10

Übersicht: Kachel „In den nächsten 7 Tagen fällig“ entfernt. Kein SQL.


## Version 2.14.11

Übersicht: „Geschlossene Projekte“ liegt in der Seitenspalte (gleiche Einrückung und Breite wie die anderen Karten). Untertitel „GKGR · Session 2026/27“ im Kopf der Seitenleiste entfernt. Kein SQL.


## Version 2.15.0

Neue Struktur der Oberfläche. Reine App-Änderung, kein SQL.

- Navigation: Übersicht, Projekte, Meins, Mitteilungen (plus Mitglieder für Admin/Vorstand). Das Zahlen-Abzeichen bei „Meins“ zählt die eigenen eskalierten Aufgaben.
- „Meins“ ersetzt „Meine Aufgaben“, „Meine Einträge“ und die Eskalationsansicht: Filter Eskaliert (Warndreieck), Offen, Bald fällig, Erledigt; darunter der Abschnitt „Antworten“ (offene Einträge und eigene Antworten).
- Kalender: Umschalter „Übersicht | Kalender“. Tag antippen markiert ihn, ein zweiter Tag markiert den Zeitraum; „Projekt anlegen“ öffnet den Dialog mit ausgefülltem Von/Bis.
- „Geschlossene Projekte“ nicht mehr auf der Übersicht (im Projektbaum weiterhin mit Schloss).
- Eintragsseite: Kopf, Aufgaben, Module, Chat, Notizen, Details, Zugriff.


## Version 2.15.1

Übersicht, „Hier fehlt noch jemand“: neuer Knopf „Nichts für mich“ neben „Ich übernehme“. Der Eintrag wird dir danach nicht mehr angezeigt. Die Auswahl wird auf dem jeweiligen Gerät gespeichert (Browser-Speicher, pro Person); unter den Karten gibt es „Wieder einblenden“. Kein SQL.


## Version 2.16.0

„Nichts für mich“ (Übersicht, „Hier fehlt noch jemand“) wird jetzt in der Datenbank gespeichert und gilt auf allen Geräten.

- **SQL:** `supabase/19_nichts_fuer_mich.sql` ausführen (Schema 2.9.0), danach ZIP hochladen. Neue Tabelle `free_hidden` (jeder sieht und ändert nur seine eigenen Zeilen), Backup enthält sie.
- Auf einem Gerät nach 2.15.1 lokal Ausgeblendetes erscheint wieder und kann neu ausgeblendet werden.


## Version 2.16.1

Meins: Der Filter „Bald fällig“ entfällt; die Fälligkeiten der nächsten 7 Tage stehen als eigene Gruppe in „Offen“. „Meine Aufgaben“ (blau) und „Antworten“ (grün) sind farblich getrennt. Kein SQL.


## Version 2.16.2

Meins: Abschnitt „Antworten“ umbenannt in „Beteiligung“, „Offene Einträge“ in „Offene Anfragen“. Kein SQL.


## Version 2.16.3

Zu- und Absagen: Beim Einschalten des Moduls entsteht automatisch die Abfrage „Ich mach mit“ (nur wenn noch keine Abfrage existiert). Beim Abschalten werden die Abfragen entfernt, solange noch niemand geantwortet hat. Haben sich Personen eingetragen, bleibt das Modul eingeschaltet. Kein SQL.


## Version 2.16.4

Meins, Beteiligung: „Offene Anfragen“ und „Meine Antworten“ blenden Einträge aus, deren Projekt (oder übergeordnete Veranstaltung) abgeschlossen ist oder deren Enddatum 2 oder mehr Tage zurückliegt. Kein SQL.

## Version 2.16.5

Projektkopf: Verantwortliche stehen direkt unter dem Titel; ist niemand eingetragen, erscheint die Taste „Ich übernehme“. Kein SQL.

## Version 2.16.6

Fehler behoben: „Meine Antworten“ blendete Einträge aus geheimen Projekten aus. Jetzt werden sie angezeigt. Kein SQL.

## Version 2.17.0

Zahnrad: Module und Zugriff/Sichtbarkeit in einem Block. Beitrittsanfragen: Nachricht der Person steht in der Mitteilung an die Leitung. **SQL: `20_beitritt_nachricht.sql` ausführen.**

## Version 2.17.1

Geschlossene und geheime Veranstaltungen bekommen automatisch eine Leitung (die handelnde Person), falls keine existiert. Kein SQL.

## Version 2.18.0

Rollenmodell vereinfacht: Veranstaltungen haben nur Verantwortliche (vorher Leitung). Mitglieder-Liste entfällt; Zugriff über Gruppen und Einzelpersonen im Zahnrad. Kein SQL.

## Version 2.18.1

Auswahllisten (Personen, Gruppen, Elternprojekt) mit Textfilter ab 6 Einträgen. Kein SQL.

## Version 2.19.0

Dunkelmodus (Umschalter Auto/Hell/Dunkel), Rückgängig statt Rückfrage (Projekt in Papierkorb, Notiz löschen, Archivieren), automatische Korrektur von Datum und Uhrzeit. **SQL: `21_verantwortliche_ergaenzen.sql` ausführen** (ergänzt Verantwortliche bei bestehenden geschlossenen/geheimen Veranstaltungen).

## Version 2.20.0

Mehrere Einträge auf einmal anlegen (Zeilenliste im Dialog „Hinzufügen“); Drucken-Taste am Ende jeder Veranstaltung/Aufgabe (Aufgabenbaum, Schichtplan, Checklisten, Zu-/Absagen). Kein SQL.

## Version 2.21.0

**1. SQL:** `22_erinnerungen_push.sql` im Supabase SQL Editor ausführen. Das legt die Erinnerung am Vortag (täglich 15:00 UTC über pg_cron) und die Tabelle für Push-Abos an. Erscheint die Meldung „pg_cron nicht verfügbar“, unter Database → Extensions `pg_cron` einschalten und das Skript noch einmal ausführen.

**2. Push-Hinweise aufs Handy (optional, einmalige Einrichtung):**
1. Schlüssel erzeugen (Terminal am eigenen Rechner): `npx web-push generate-vapid-keys`. Du bekommst einen öffentlichen und einen privaten Schlüssel.
2. Den **öffentlichen** Schlüssel trägt der Entwickler in `js/02_daten.js` (`const VAPID_PUBLIC='…';`) ein; ab 2.23.1 ist er schon enthalten. ZIP zu Netlify hochladen.
   Webhook: Supabase → Integrations → Database Webhooks (alternativ per SQL mit `pg_net`).
3. Supabase CLI: `supabase functions deploy send-push --no-verify-jwt` (Ordner `supabase/functions/send-push`).
4. Geheimnisse setzen: `supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:deine@mail.de WEBHOOK_SECRET=ein-langes-zufallswort`.
5. Supabase → Database → Webhooks → neu: Tabelle `notifications`, Ereignis `Insert`, Typ „Supabase Edge Functions“, Funktion `send-push`, zusätzlicher Header `x-webhook-secret` mit dem Zufallswort von Schritt 4.
6. In der App unter Mitteilungen „Hinweise auf dem Gerät erlauben“ tippen. Ohne Schritt 2 bleibt alles wie bisher.

Hinweis iPhone: Push funktioniert nur, wenn die App zum Home-Bildschirm hinzugefügt ist.

## Version 2.21.1

Die App ist jetzt auf mehrere Dateien aufgeteilt: `index.html`, `styles.css` und `js/01_…09_*.js`. Beim Hochladen zu Netlify das ganze ZIP-Verzeichnis verwenden (alle Dateien und der Ordner `js`). Kein SQL.

## Version 2.21.2

Dunkelmodus wieder entfernt. Kein SQL.

## Version 2.22.0

Details (Zeitraum, Verantwortliche, Mitteilungen) stehen im Zahnrad-Block. Gäste sehen sie weiter als Bereich Details. Kein SQL.

## Version 2.22.1

Notizen stehen oberhalb der Aufgaben. Kein SQL.

## Version 2.23.0

Meins: „Mein Kalender“ mit allen Einträgen, an denen man beteiligt ist (Aufgaben, Dienste, Zusagen, Umfragen). Kein SQL.


## Version 2.23.1

Der öffentliche VAPID-Schlüssel steht jetzt fest in `js/02_daten.js`. Bei künftigen Versionen bleibt er erhalten. Kein SQL nötig.


## Version 2.24.0

Neue Taste **Teilen** neben „Drucken“ (am Ende jeder Veranstaltung und Aufgabe). Sie erzeugt aus der Druckansicht einen formatierten Text (WhatsApp-Fettschrift, Häkchen, Dienste mit Plätzen) und öffnet das Teilen-Menü des Handys. Wo das nicht geht (PC), öffnet sich WhatsApp Web mit dem Text. Kein SQL nötig.


## Version 2.24.1

Drucken, Teilen, Kopieren, Umbenennen, In den Papierkorb und Verlauf sind jetzt runde Symbol-Tasten. Der Name steht als Tooltip und für Screenreader an der Taste. Kein SQL nötig.


## Version 2.25.0

Mehr Symbol-Tasten statt Text: Notizen (Stift, Haken, X), Mitteilungen (Doppelhaken, Mülleimer), Dialoge (X in der Ecke statt „Abbrechen“ und „Schließen“), Zurück (Pfeil), Verlauf der Personen (Uhr), Rechte-Vorschau (Auge) und Status prüfen (Kreispfeil). Jede Taste hat einen Namen als Tooltip und für Screenreader. Kein SQL nötig.


## Version 2.26.0

Die Zeile „Eskalation“ im Projektbaum entfällt. Stattdessen trägt jedes Projekt, jede Aufgabe und jede Mikroaufgabe, die eskaliert ist oder eine eskalierte Aufgabe enthält, ein gelbes Warnzeichen: im Projektbaum, in den Aufgabenlisten, am Titel und in den Karten der Übersicht. Eskaliert heißt: überfällig, heute fällig oder unbesetzt und in weniger als 7 Tagen fällig. Die Liste „Eskaliert“ unter Meins bleibt. Kein SQL nötig.


## Version 2.27.0

Neues Modul **Rückmeldung** (Zahnrad, nur bei Veranstaltungen, standardmäßig aus).

**Reihenfolge:** Zuerst im Supabase SQL Editor `supabase/23_rueckmeldung.sql` ausführen, danach die ZIP bei Netlify hochladen. Ohne das Skript zeigt die App den Hinweis „Datenbank nicht auf dem Stand“.

**Ablauf:** Wird die Veranstaltung auf „Erledigt“ gesetzt, bekommen alle Beteiligten eine Mitteilung (bei eingerichtetem Push auch aufs Handy). Beteiligte sind Verantwortliche (Leitung und Aufgaben), Eingetragene in Diensten und Personen mit Zusage „Ja“ bei einer Abfrage. Sie antworten mit Smiley (gut, egal, schlecht) und optionalem Text. Die Einladung gibt es nur einmal je Veranstaltung. Wird das Modul erst nach dem Abschluss eingeschaltet, geht sie in diesem Moment raus.

**Anonym:** Die Antworten werden ohne Namen gespeichert. Getrennt davon steht nur, dass eine Person geantwortet hat. Die Verantwortlichen sehen die Zahlen und die Texte ohne Namen. Ein Datenbank-Admin kann in Supabase technisch beide Tabellen sehen, aber es gibt keinen Verweis von einer Antwort auf eine Person.

Sobald Antworten vorliegen, lässt sich das Modul nicht mehr abschalten.


## Version 2.28.0

Rückmeldung mit mehreren Fragen.

**Reihenfolge:** Im Supabase SQL Editor zuerst `23_rueckmeldung.sql` (falls noch nicht geschehen), dann `24_rueckmeldung_fragen.sql` ausführen, danach die ZIP bei Netlify hochladen.

Standardfragen: „Das Projekt selbst“, „Die Zusammenarbeit“, „Hat es Spaß gemacht?“, „Organisation und Absprachen“. Jede wird mit Gut, Egal oder Schlecht beantwortet, dazu gibt es das Feld „Weitere Anmerkungen“. Die Leitung entfernt Fragen, holt Standardfragen zurück und ergänzt eigene (höchstens 8, je höchstens 100 Zeichen). Das geht nur, solange die Einladung noch nicht verschickt ist. Die Auswertung zeigt je Frage die Verteilung und die Anmerkungen ohne Namen.


## Version 2.28.1

Der Hinweis „Datenbank nicht auf dem Stand“ nennt jetzt die Skripte, die in deiner Datenbank wirklich fehlen (vorher stand dort immer Skript 09). Kein SQL nötig.


## Version 2.28.2

Die Auswahl der Rückmeldungs-Fragen steht jetzt im Zahnrad-Block („Details, Module, Zugriff und Sichtbarkeit“) direkt unter den Modulen, sobald das Modul „Rückmeldung“ eingeschaltet ist. Der Abschnitt „Rückmeldung“ in der Veranstaltung zeigt nur noch das Antwortformular und die Auswertung. Kein SQL nötig.


## Version 2.28.3

Fehler behoben: „Projekt kopieren“ als neue Veranstaltung (oberste Ebene) scheiterte mit „null value in column visibility of relation projects violates not-null constraint“. Beim gemeinsamen Anlegen mehrerer Zeilen füllt die Datenbank fehlende Felder mit leer statt mit dem Standardwert. Jetzt tragen alle kopierten Zeilen die Sichtbarkeit. Kein SQL nötig.


## Version 2.28.4

Der Versionsverlauf („Was ist neu?“) ist nur noch für Admins sichtbar und aufrufbar. Alle anderen sehen nur die Versionsnummer. Kein SQL nötig.

## Version 2.29.0
- Mitteilungen: neuer Bereich „App weitergeben“ mit QR-Code zur App-Adresse (nicht für Gäste).
- Buttons: Link kopieren, Link teilen (WhatsApp usw.), QR-Code drucken (mit Installationsanleitung für Android und iPhone).
- Kein SQL nötig. Der QR-Code zeigt die Adresse, unter der die App gerade geöffnet ist (also deine Netlify-Adresse).

## Version 2.30.0 (neu: SQL 25)
- Registrierung mit Gruppenwunsch. Voraussetzung: **supabase/25_gruppenwunsch.sql** im SQL Editor ausführen (nach Skript 24).
- Mitglieder → Gruppen: Haken „Bei Registrierung wählbar“ pro Gruppe (Admin und Vorstand). Nur diese Gruppen sehen Bewerber.
- Bewerber können mehrere Gruppen ankreuzen (optional).
- Wartet auf Freigabe: Der Wunsch steht als Häkchen am Eintrag. „Freigeben“ übernimmt die angehakten Gruppen, einzelne lassen sich vorher abwählen.

## Version 2.31.0 (neu: SQL 26)
- Rückmeldung: Das Ergebnis je Frage sehen alle, die den Eintrag sehen dürfen, außer Gäste. Angezeigt wird nur der Prozentwert je Smiley.
- Anzahl der Antworten und die Anmerkungen (Kommentare) sehen weiterhin nur die Verantwortlichen.
- Voraussetzung: **supabase/26_ergebnis_fuer_alle.sql** im SQL Editor ausführen (nach Skript 25). Für Nicht-Verantwortliche rechnet die Datenbank die Prozente selbst, es gehen keine Anzahlen an ihr Gerät.

## Version 2.32.0 (neu: SQL 27)
- Mitglieder löschen: Admin und Vorstand finden unter Mitglieder bei Wartenden, Aktiven und Gesperrten ein Papierkorb-Symbol (mit Rückfrage).
- Gelöscht werden Konto samt E-Mail, Zuordnungen, Zusagen, Schichten, Stimmen, Gruppenzugehörigkeit, Hinweise und Chat-Nachrichten.
- Von der Person angelegte Veranstaltungen bleiben erhalten und gehören danach der löschenden Person.
- Admins löscht nur ein Admin. Das eigene Konto und der letzte aktive Admin sind geschützt.
- Voraussetzung: **supabase/27_mitglied_loeschen.sql** im SQL Editor ausführen (nach Skript 26).

## Version 2.32.1
- „Neues Projekt anlegen“: Das Feld „Weitere Einträge“ erscheint nur noch, wenn unter „Gehört zu“ ein bestehender Eintrag gewählt ist. Bei einer neuen Veranstaltung (oberste Ebene) ist es ausgeblendet. Kein SQL nötig.

## Version 2.32.2
- Übersicht „Hier fehlt noch jemand“: Veranstaltungen ohne Unteraufgaben (sie haben eine Leitung) werden nicht mehr als unbesetzt angezeigt. Gilt auch für Eskalation und die Kennzeichnung „unbesetzt“. Kein SQL nötig.

## Version 2.33.0 (neu: SQL 29)
- Eigenes Konto löschen: Meins, ganz unten, „Mein Konto löschen“. Zur Bestätigung wird „Helau“ eingetippt. Gelöscht werden Konto, Zusagen, Schichten, Stimmen, Gruppen und Chat-Nachrichten. Selbst angelegte Veranstaltungen bleiben und gehen an einen Admin. Der einzige Admin kann sich nicht löschen.
- Zu- und Absagen: Der Ersteller (und Admin) kann je Abfrage optional eine Höchstanzahl für Zusagen und für Absagen angeben (beim Anlegen oder später über das Stift-Symbol). Angezeigt wird „3 von 5“, bei Erreichen „Anzahl erreicht“, danach „über der Anzahl“. Eintragen bleibt immer möglich.
- Voraussetzung: **supabase/29_konto_loeschen_limit.sql** im SQL Editor ausführen (nach Skript 27).

## Version 2.34.0
- Zu- und Absagen: Ergebnisse als Kreise (Zugesagt, Vielleicht, Abgesagt, Noch keine Antwort) mit Anzahl. Bei gesetzter Anzahl zeigt der Ring den Füllstand. Ein Klick auf den Kreis zeigt die Namen. Kein SQL nötig.

## Version 2.34.1
- Zu- und Absagen: Kreise kleiner, sie passen auch auf dem Handy in eine Zeile. Kein SQL nötig.

## Version 2.34.2
- Zu- und Absagen: Kreise auf 60 Prozent verkleinert. Antwortknöpfe heißen „Ja“, „Vielleicht“ und „Nein“. Kein SQL nötig.

## Version 2.34.3
- Beteiligung: „Zusage: Ja“ und „Absage: Nein“ statt „Ich komme“. Kein SQL nötig.

## Version 2.34.4
- Übersicht und Kalender: Der Umschalter sitzt in beiden Ansichten an derselben Stelle oben rechts und springt nicht mehr. Kein SQL nötig.

## Version 2.35.0
- Meins, ganz unten: „Offene Anfragen“ als Kreise (Zu-/Absagen, Umfragen, Schichten) mit der Anzahl. Ein Klick auf den Kreis klappt die Liste auf, ein Klick auf einen Eintrag öffnet ihn. Es zählt dasselbe wie in der Liste „Offene Anfragen“. Kein SQL nötig.

## Version 2.35.1
- Meins: Kreise für offene Anfragen wieder entfernt. Der Menüpunkt „Meins“ zeigt ein rotes „?“, solange Anfragen von dir offen sind (Zu-/Absagen, Umfragen, Schichten). Eskalierte Aufgaben zeigen dort weiterhin ihre Anzahl. Kein SQL nötig.

## Version 2.36.0
- Zu- und Absagen: Die Abfragen lassen sich wie die Aufgaben mit Pfeilen nach oben und unten verschieben (Ersteller und Admin, sobald es mehr als eine Abfrage gibt). Kein SQL nötig.

## Version 2.37.0 (neu: SQL 30)
- Dienste im Schichtplan, Umfragen, Checklisten und die Punkte in den Checklisten lassen sich wie Aufgaben mit Pfeilen verschieben (sobald es mehr als einen Eintrag gibt).
- Dienste, Umfragen und Listen: Ersteller und Admin. Punkte in Checklisten: alle, die mitarbeiten dürfen.
- Voraussetzung: **supabase/30_reihenfolge.sql** im SQL Editor ausführen (nach Skript 29). Die bisherige Reihenfolge bleibt erhalten.

## 2.37.1 – „Nichts für mich“ in der Aufgabe
Taste in jeder Aufgabe (nicht für Gäste) blendet sie in der eigenen Übersicht aus; „Doch für mich“ blendet sie wieder ein. Nutzt die vorhandene Tabelle `free_hidden`, kein SQL nötig.

## 2.37.2 – Smileys bei Meine Antworten
Zu-/Absagen unter Meins zeigen Smileys (Ja lachend grün, Nein traurig rot, Vielleicht neutral gelb). Kein SQL nötig.

## 2.37.3 – Smileys bei der Abstimmung
Antwort-Tasten mit Smileys, Ergebniskreise in derselben Zeile rechtsbündig. Kein SQL nötig.

## 2.38.0 – Push-Einstellungen
Unter Mitteilungen gibt es den Bereich „Push-Einstellungen“ mit vier Schaltern (Chat; Zuordnung und Status; Fällig und Eskaliert; Umfragen, Dienst-Erinnerungen, Vereinsmitteilungen). Gespeichert wird in `push_prefs` (nur Abgewähltes). 
1. `supabase/32_push_einstellungen.sql` im SQL Editor ausführen.
2. Die Funktion `supabase/functions/send-push/index.ts` neu bereitstellen (Edge Functions → send-push → Code ersetzen → Deploy). Ohne diesen Schritt werden die Schalter gespeichert, aber beim Versand ignoriert.

## 2.39.0 – Erinnerung am Vortag auch für Checklisten
`supabase/33_erinnerung_checkliste.sql` ausführen (legt Funktion und täglichen Job um 15:00 UTC an, braucht pg_cron wie SQL 22). Wer einen Punkt abgehakt hat, bekommt 1 Tag vor Beginn eine Mitteilung (Push über send-push, Art „Umfragen, Dienst-Erinnerungen …“). Meins zeigt zusätzlich „Morgen für dich“.

## 2.39.1 – Neuaufbau
Gleicher Funktionsumfang wie 2.39.0; Cache-Version angehoben, damit Handys die neue App laden. Kein SQL.

## 2.43.0 – Keine Uhrzeiten bei Projekten

Projekte, Aufgaben und Veranstaltungen haben nur noch Datum (Veranstaltung) bzw. Abstand (Unteraufgaben), keine Uhrzeiten mehr. Die Felder „Beginn“ und „Ende“ entfallen überall, auch beim Kopieren. Die Zeit eines Dienstes im Schichtplan bleibt ein eigener Text.

**SQL:** `supabase/37_keine_uhrzeiten.sql` einmal ausführen: Alle Start- und Endzeiten werden gelöscht, ein Trigger hält sie leer.

## 2.42.0 – Abstand statt Datum bei Unteraufgaben

Nur die **Veranstaltung** hat echte Termine (Von/Bis). Alle Einträge darunter (Aufgaben, Mikroaufgaben) haben stattdessen einen **Abstand in Tagen** zum Start der Veranstaltung (vor oder nach, 0 = am Starttag). Das Fälligkeitsdatum wird daraus berechnet und erscheint weiter in Kalender, Eskalation und Erinnerungen. Verschiebt man die Veranstaltung, ziehen alle Unteraufgaben mit. Uhrzeiten (Beginn/Ende) bleiben pro Eintrag. Beim Kopieren bleiben die Abstände erhalten.

**Bestand:** vorhandene Fälligkeiten werden per SQL automatisch in Abstände umgerechnet (ein Von/Bis-Zeitraum einer Unteraufgabe wird dabei auf das Bis-Datum reduziert). Hat eine Veranstaltung noch kein Datum, bleiben die Daten der Unteraufgaben zunächst fest und werden umgerechnet, sobald die Veranstaltung ein Datum bekommt.

**SQL:** `supabase/36_abstand_statt_datum.sql` einmal ausführen (Spalte `due_offset`, zwei Trigger, Umrechnung). Ältere App-Stände, die noch ein Datum schreiben, werden von der Datenbank automatisch in einen Abstand umgerechnet.

## 2.41.4 – Meins zeigt Aufgaben mit Unteraufgaben

Auch der Bereich **Meins, Meine Aufgaben** (Filter Eskaliert, Offen, Erledigt) zeigt jetzt Aufgaben mit eigenen Unteraufgaben. Kein SQL nötig.

## 2.41.3 – Eigene Aufgaben mit Unteraufgaben sichtbar

Unter **Aufgaben** und „Als Nächstes für mich“ standen bisher nur Aufgaben ohne eigene Unterpunkte. Wer für eine Aufgabe verantwortlich ist, die selbst Unteraufgaben hat (z. B. Haustürverkauf mit Bollerwagen), sah sie dort nicht. Jetzt erscheinen alle eigenen Aufgaben. Kein SQL nötig.

## 2.41.2 – Schicht-Absagen nicht unter Meins

Unter Meins (Zu-/Absagen und Dienste) erscheinen bei Schichtplänen nur noch eigene Eintragungen, nicht mehr „Nein“. Das Nein selbst bleibt im Schichtplan erhalten. Kein SQL nötig.

## 2.41.1 – Überschriften links bündig

Bei Checklisten, Umfragen und Diensten stehen die Titel der Liste jetzt linksbündig (vorher mittig zwischen Pfeilen und Zähler). Kein SQL nötig.

## 2.41.0 – Projekte verschieben

Im **Zahnrad** eines Eintrags (nicht der Veranstaltung selbst) gibt es **Verschieben nach**. Der ganze Zweig zieht mit allem darunter um (Checklisten, Dienste, Notizen, Chat, Verantwortliche). Nur innerhalb derselben Veranstaltung, nur für Admin, Vorstand und Projektleitung, und höchstens bis zur dritten Ebene (Veranstaltung, Aufgabe, Mikroaufgabe). Zu tiefe Ziele werden nicht angeboten. Die automatische Abflachung bestehender tiefer Einträge ist weiter nur vorgemerkt.

**SQL:** `supabase/35_projekte_verschieben.sql` einmal ausführen (Trigger angepasst, Funktion `move_project`).

## 2.40.0 – Verantwortliche des Vorjahrs vorschlagen

Beim **Kopieren** eines Projekts gibt es die Option „Bisherige Verantwortliche vorschlagen (sie müssen zusagen)“ (standardmäßig an, nur sichtbar, wenn im Original jemand verantwortlich ist). Die Kopie bleibt zunächst ohne Verantwortliche. Jede vorgeschlagene Person erhält eine Mitteilung (mit Push, Kategorie „Zuordnung und Status“) und einen Eintrag unter **Meins, Offene Anfragen** („Vorschlag“). In der Aufgabe erscheint ein Hinweis mit **Ja, übernehmen** / **Nein danke**. Erst mit der Zusage wird die Person verantwortlich. Wer die Aufgabe bearbeiten darf, sieht, wer vorgeschlagen ist.

**SQL:** `supabase/34_vorschlag_verantwortliche.sql` einmal im SQL Editor ausführen (Tabelle `owner_suggestions`, Funktionen `suggest_owners` und `answer_owner_suggestion`). Ohne SQL funktioniert das Kopieren weiter, nur ohne Vorschläge.

## 2.39.2 – Freie Aufgaben bei „Offene Anfragen“
Meins → Offene Anfragen listet zusätzlich Aufgaben ohne Verantwortliche aus eigenen Veranstaltungen (Kennzeichnung „Frei“). Kein SQL.

## 2.44.0 – Module
Alle Funktionen stehen in `modules.json` (Chat, Zu-/Absagen, Schichtplan, Checklisten, Umfragen, Rückmeldung, Notizen kopieren, Verantwortliche vorschlagen, Projekte verschieben). Beim Erstellen einer neuen Version wird pro Modul gefragt, ob es mitkommt; `python3 make_release.py --ohne chat,polls` baut das ZIP ohne diese Module (Schalter in `app/js/03_zustand.js`). Keine SQL-Änderung.

## 2.47.0 – Module M36–M49 (kein SQL nötig)
Kompakter in der Höhe, Erklärtexte entfernt, Sortiermodus, Typ-Chips rechts, Chat-Leiste eine Zeile, Tab-Leiste nur Icons, Kopfzeile scrollt mit.

## 2.46.0 – Module M18–M35 (kein SQL nötig)
Desktop wie Handy, Kopfzeile fixiert, Spracheingabe, Initialen, Zu-/Absage-Kreise, Dienstzeit per Uhr, Papierkorb/Archiv leeren, Admin einklappbar, einheitliche Tasten u. a. Details im Änderungsverlauf der App.

## 2.45.0 – UX-Paket (SQL 38 nötig, bereits ausgeführt)
Heute-Startseite, Übersicht ohne persönliche Liste, Wischen = erledigt, Speicher-Status, Zahnrad „Einstellungen“. Keine SQL-Änderung.

`supabase/38_gruppenanfragen.sql` (noch nicht ausgeführt): Tabelle group_requests, Funktionen request_group, leave_group, answer_group_request. Lokal getestet.

## 2.48.0
Module M50–M65 (siehe CHANGELOG). Datenbank: supabase/39_schicht_datum.sql ausgeführt.

## 2.49.0
M66–M68. Datenbank: supabase/40_letzte_aktivitaet.sql und 41_db_groesse.sql ausgeführt.

## 2.50.0
M70–M76 (siehe CHANGELOG). Kein SQL nötig.

## 2.51.0
M77. Kein SQL nötig.

## 2.52.0
M78–M89 (siehe CHANGELOG). Kein neues SQL.

## 2.53.0
M91. Kein SQL nötig.

## 2.54.0
M90 Desktop-Ansicht. Kein SQL nötig.

## 2.55.0
M93 Desktop-Dashboard (Projekterstellung, Assistent, Projektbeobachtung). Kein SQL nötig.

## 2.56.0
M94–M100 (siehe CHANGELOG). Datenbank: supabase/42_projektleiter_gruppen.sql und 43_abfrage_mindestzahl.sql.

## 2.56.1
M101 (Aktuell: Zu-/Absagen auch über Gruppen). Kein SQL nötig.

## 2.56.2
M102 (Serien in Aktuell: nächster Termin, Antwort für alle; Dienste wie Abfragen). Kein SQL nötig.

## 2.57.0
M103 (Beteiligung: Absagen eingeklappt), M104 (Meins mit Kalender). Kein SQL nötig.

## 2.57.1
M105 (Meins-Kalender nur eigene Projekte), M106 (Kalender modern), M107 (Nichts für mich unten, Helau-Meldung). Kein SQL nötig.

## 2.57.2
M108 (Kalender: eigene Dienste und Zusagen immer). Kein SQL nötig.

## 2.58.0
M109 (Dienste: Zeitraum aufteilen), M110 (Unteraufgaben übernehmen den Termin darüber). Kein SQL nötig.

## 2.59.0
M111 (Mitgliederrechte je Projekt). Datenbank: supabase/44_mitglied_rechte.sql im SQL Editor ausführen (vor oder mit dem Hochladen).

## 2.60.0
M112–M120 (Bedienung: Tableiste beschriftet, Projektkopf, Stift-Menü, Sprungleiste, leere Abschnitte ausblenden, Reihenfolge, Symbole, „Anwesenheit“ statt Zu-/Absagen ohne Vorgabe-Abfrage, Zuordnen mit Suche). Kein SQL nötig.

## 2.61.0
M121 (Symboltasten größer, in Abschnittsfarbe). Kein SQL nötig.

## 2.62.0
M122 (Datum/Zeit als Symboltasten), M123 (Anwesenheit: Zahl als Kreis, ohne Emojis). Kein SQL nötig.

## 2.63.0
M125 (Hinweis je Anwesenheits-Abfrage und je Dienst). Datenbank: zuerst supabase/45_hinweis_abfrage_dienst.sql im SQL Editor ausführen, dann App hochladen.

## 2.64.0
M126 (Vereinskalender), M127 (Sprungleiste: Gewähltes direkt darunter), M128 (Meins: Liste/Kalender mit aufklappbaren Einträgen). Datenbank: zuerst supabase/46_vereinskalender.sql im SQL Editor ausführen, dann App hochladen.

## 2.65.0
M129 (Meins: Termin-Taste oben), M130 (Termin ohne Dopplung), M131 (Symboltasten einheitlich). Kein SQL nötig.

## 2.66.0
M132 und M134 (Hilfe-Seiten für Mitglieder und Projektleiter unter hilfe/), M137 (Meins: Datumsspalte), M138 (Projektbaum neu), M139 (Aktuell nach Tagen), M140 (Projektseite: Kopf mit Datum und Fortschritt, Dienste mit Datum), M141 (Konto und Mitglieder aufgeräumt). Kein SQL nötig.

## 2.67.0
M124 (Eskalation nur an Leitung der Projektkette und Verantwortliche der Aufgabe, nicht mehr an alle Admins), M133 (Konto: Link „Info“ zur Hilfe je Rolle), M135 (Taste „Passwort vergessen“ entfernt: Supabase verschickt ohne eigenen SMTP-Server keine Mails an Mitglieder; Hinweis „Melde dich beim Admin“), M136 („Neue Mitteilung“ in Aktuell immer sichtbar). Service-Worker-Cache `kt-v149`.

**SQL:** `supabase/47_eskalation_ohne_admin.sql` (ersetzt `daily_jobs_notify()`, idempotent) im SQL Editor ausführen.

## 2.68.0
M142 (Datumsspalte mit Spanne in Projektbaum, Projektkopf und Meins; Meins zeigt den Eintrag an jedem Tag der Spanne). M143 (Meins zeigt eigene Projektleitung). M144 (Vereinstermine live, Realtime). Service-Worker-Cache `kt-v151`. Datenbank: `supabase/48_realtime_termine.sql` ausführen (idempotent).


## 2.69.0
M145 (Konto: Karte „Zugangsdaten“, E-Mail und Passwort selbst ändern, jeweils zweimal eingeben, ohne Bestätigungsmail, da die Mail-Bestätigung in Supabase aus ist). Service-Worker-Cache `kt-v152`. Datenbank: `supabase/49_email_aendern.sql` ausführen (idempotent, Trigger gleicht die Adresse in der Admin-Liste an).


## 2.70.0
M146 (Projekt-Entwurf: neue Veranstaltungen bleiben Entwurf bis „Veröffentlichen“ durch den Ersteller; Entwurf sehen nur Ersteller, Projektleitung, Vorstand, Admin; keine Mitteilungen aus Entwürfen; beim Veröffentlichen „Neues Projekt“ an alle Berechtigten plus Zuweisungen. Push-Nachtruhe 21–8 Uhr für alle Pushs, Nachholen um 8 Uhr). Service-Worker-Cache `kt-v153`.

**SQL:** `supabase/50_projekt_entwurf.sql` ausführen (idempotent; bestehende Projekte gelten als veröffentlicht; legt `push_queue` und den stündlichen Job `push-nachtruhe` an, braucht pg_cron und pg_net).
**Edge Function:** `supabase/functions/send-push/index.ts` neu bereitstellen (Nachtruhe). Ohne neue Version wird nachts weiter sofort gepusht.


## 2.71.0
M148 (Projekt-Umfragen löschen, schließen und sortieren dürfen Ersteller, Projektleitung, Vorstand und Admin; Rückfrage nennt die Stimmenzahl). Service-Worker-Cache `kt-v154`.

**SQL:** `supabase/51_umfrage_loeschen.sql` ausführen (idempotent, erweitert die Policies `polls_update` und `polls_delete`).


## 2.72.0
M149 (Weniger Mitteilungen: keine Mitteilung und kein Push mehr für Status, Fällig-Erinnerung, neue Umfrage und Eskalation. Warndreieck nur dort, wo ich etwas tun muss (fällig und verantwortlich, Leitung bei unbesetzt/überfällig, offene Umfrage, offene Zu-/Absage, „wieder übernehmen?“), wandert hoch bis zur Kachel, Antippen springt zum Element. Tagesübersicht einmal täglich nur an die Projektleitung. Zu-/Absagen schließen durch Verantwortliche und Leitung. Löschen: Admin, Vorstand, Projektleiter, Leitung und Ersteller. Mitteilungen-Karte ausgeblendet, wenn leer; „Neue Mitteilung“ als Plus in Aktuell. Termin-Pille „in X Tagen“ erst ab 3 Tagen). Service-Worker-Cache `kt-v155`.

**SQL:** `supabase/52_weniger_mitteilungen.sql` ausführen (idempotent; legt `rsvp_queries.closed` an, löscht alte Status-/Fällig-/Umfrage-Mitteilungen, ersetzt `daily_jobs_notify()`, `notify_status()`, `notify_poll()`, `guard_project()` und mehrere Lösch-Policies). Vorher `51_umfrage_loeschen.sql`, falls noch nicht geschehen.


## 2.73.0
M150 (Anwesenheit mit eigenem Datum und Beginn, auch vor dem Projekttermin, z. B. Vorgespräche; erscheint in Aktuell und Meins am eigenen Tag; aufgeklappte Einträge in Meins mit Innenabstand). M151 (Test-Rolle: Admins schalten unten im Reiter zwischen Admin- und Mitglied-Ansicht um; nur Oberfläche, Datenbank-Rolle und Gruppen bleiben; nach Neuladen wieder Admin). Service-Worker-Cache `kt-v156`.

**SQL:** `supabase/53_anwesenheit_termin.sql` vorher ausführen (idempotent).


## 2.74.0
M152 (Aktuell ruhiger: Mitteilungen-Karte in Aktuell für alle Rollen weg, die Zahl am Reiter zählt nur offene Anfragen; Mitteilungen werden weiter gespeichert und gepusht, Vorstands-Mitteilungen kommen nur noch per Push. Offene Anfragen nur als Text ohne Tasten und ohne „Für alle offenen Termine“, Antippen springt ins Projekt. Push-Bremse: pro Person und Veranstaltung höchstens 1 Push pro Stunde, auch beim Nachsenden um 8 Uhr). Service-Worker-Cache `kt-v157`.

**SQL:** `supabase/54_push_bremse.sql` ausführen (idempotent, legt `push_sent` und `push_gate()` an).
**Edge Function:** `supabase/functions/send-push/index.ts` neu bereitstellen (Push-Bremse). Ohne SQL 54 schickt die neue Version weiter alles.


## 2.75.0
M147 (Passwort vergessen: Taste bei der Anmeldung wieder da, Link per E-Mail über eigenes SMTP Office 365, Admin-Hinweis entfernt, Hilfe Mitglied angepasst). M153 (Meins-Kalender: aufgeklappter Eintrag ragt nicht mehr links über den Rand). M154 (Meins: eigene Antwort als eigene fette Zeile bei Umfrage, Dienst und Anwesenheit, grüner Haken). M155 (Aktuell: offene Anfrage öffnet nur diesen Eintrag in einem Fenster, Schließen nur über X oder Taste; Umfragen im Meins-Aufklappkasten mit mehr Luft links). Service-Worker-Cache `kt-v158`.

**SQL:** keins. **Supabase:** Für M147 müssen eigenes SMTP, Site-URL/Redirect-URL (Netlify-App) und die Vorlage „Reset Password“ eingerichtet sein (am 02.12.2026 erledigt).


## 2.76.0
M156 (Projektmodul „Aufgaben mit Termin“, Key `ttasks`: Titel, Datum, Notiz, Personen, Status, keine Unteraufgaben; Meins, Aktuell ab 3 Tagen, Warndreieck; Cron `termin-aufgaben` 15 Uhr UTC: Erinnerung am Vortag an die Personen, Eskalation 1 Woche vorher an Verantwortliche/Leitung, wenn frei). M157 (Feste Rechte statt Schalter „Mitglieder dürfen“). M158 (Unterprojekte mit eigenem Zeitraum, Spalte `projects.own_range`). M159 (Anfrage-Fenster ruhiger). Service-Worker-Cache `kt-v159`.

**SQL:** `supabase/55_termin_aufgaben.sql`, `56_feste_rechte.sql`, `57_eigener_zeitraum.sql` ausführen (alle idempotent, unabhängig voneinander).


## 2.77.0
M156b (Aufgaben mit Termin ohne Personen: nur Haken „erledigt“ mit Name und Zeit; Abhaken/Anlegen/Ändern/Löschen durch Ersteller, Verantwortliche der Ebene, Leitung, Vorstand, Admin; nicht mehr in Aktuell, nur in Meins bei den Verantwortlichen der Ebene, Warndreieck nur bei ihnen; Erinnerung am Vortag an die Verantwortlichen, am Fälligkeitstag Eskalation an die Ebene darüber und die Leitung). Service-Worker-Cache `kt-v160`.

**SQL:** `supabase/58_termin_aufgaben_haken.sql` zusammen mit dem Netlify-Upload ausführen (idempotent; überführt „erledigt“ in den Haken und entfernt die Spalten `status` und `owners`, die App 2.76.0 schreibt danach nicht mehr).


## 2.78.0
M161 (Anfrage-Fenster aus „Offene Anfragen“ zeigt das Datum des Eintrags; beantwortete offene Anfragen bleiben noch 1 Stunde in Aktuell mit Antwort und grünem Haken, die Reiter-Zahl zählt sie sofort nicht mehr). Service-Worker-Cache `kt-v161`.

**SQL:** keins.


## 2.79.0
M162 (Entwurf sieht nur der Ersteller, auch nicht Admin, Vorstand oder eingetragene Projektleitung; veröffentlichen nur der Ersteller). M163 (Aufgaben mit Termin rein nach Datum, erledigte bleiben in der Reihe). M164 (Stift öffnet direkt das Fenster Details/Module/Zugriff/Sichtbarkeit mit Titelfeld; Von und Bis in einer Zeile; Drucken, Teilen, Kopieren, Verlauf, Papierkorb rechtsbündig am Fuß; „Reihenfolge ändern“ rechts in der Reihe der Plus-Tasten; „Nichts für mich“ auf der Projektseite entfernt; ohne Bearbeitungsrecht kein Stift). M165 (Fragen der Rückmeldung im Fenster eingeklappt).

**SQL:** `supabase/59_entwurf_nur_ersteller.sql` ausführen (idempotent; `can_view_u` und `publish_project`).


## 2.80.0
M167 (Rolle Vorstand entfällt: nicht mehr wählbar; Vorstände mit Leitung werden Projektleiter, alle anderen Mitglieder; Sonderrechte nur noch Admin; Admin sieht alle geschlossenen Veranstaltungen). M168 (Rechte nach Matrix: andere als verantwortlich eintragen, fremde Notizen ändern, andere aus Diensten austragen, fremde Chat-Nachrichten löschen, Antwortmöglichkeiten ergänzen und fremde Checklisten-Haken entfernen dürfen Admin, Projektleiter wo verantwortlich und Ersteller darüber; verantwortliche Mitglieder haken Aufgaben mit Termin nur ab; Projektleiter verwalten nur selbst angelegte Gruppen). M169 (Rechte-Übersicht im Admin-Bereich unter Mitglieder → Rechte). M170 (Rechte per Antippen ändern: Tabelle `rechte`, Funktion `recht()`, Übernehmen, Verwerfen, Standard, Verlauf; Admin und Ersteller fest). Service-Worker-Cache `kt-v163`.

**SQL:** `supabase/60_rechte_soll.sql`, `61_vorstand_weg.sql`, `62_rechte_steuern.sql` in dieser Reihenfolge ausführen (idempotent). 61 stellt die Rollen der Vorstände um.


## 2.81.0
M171 (Anfrage-Fenster aus Aktuell einheitlich: Kopf mit Art, Titel, Pfad und Datum fest, „Schließen“ fest unten, nur der Inhalt scrollt; Knöpfe im Fenster ohne Unschärfe, behebt den grauen Schleier über Serien mit vielen Terminen auf Android-Chrome; bei Serien keine Datumszeile, gleiche Daten nur einmal). M166 (Mitglieder-Hilfe auf Stand 2.80.0). Service-Worker-Cache `kt-v164`.

**SQL:** keins.


## 2.82.0
M172 (Nur mit Zugriff: Sichtbarkeit Offen/Geschlossen/Geheim entfällt, alle Veranstaltungen sind „geheim“, auch der Admin sieht nur, wo er beteiligt ist; keine Schloss-Einträge und Beitrittsanfragen; Gruppen sieht nur, wer drin ist, sie angelegt hat oder eine Veranstaltung damit leitet (nur Name), die Mitgliederliste nur Admin, Gruppenmitglieder und Ersteller; „Weitere Gruppen“ im Konto entfällt; Gruppe „Alle“ nicht mehr zuordenbar). Service-Worker-Cache `kt-v165`.

**SQL:** `supabase/63_nur_mit_zugriff.sql` ausführen (idempotent). Stellt alle Veranstaltungen auf „geheim“ und ergänzt fehlende Leitung (Ersteller).


## 2.83.0
M174 (Gruppenauswahl eingeklappt: Termin-Fenster „Für wen?“ und neue Mitteilung „An Gruppen“ als Expander mit Auswahl in der Kopfzeile und Suchfeld). Service-Worker-Cache `kt-v166`.

**SQL:** keins.


## 2.84.0
M173 (Rolle Gast entfällt). M176 (Termin ohne Vorgaben: Ort ohne Platzhalter, in Meins nur der Ort). M177 (Monate als Kacheln in Listen mit Datumsspalte). M178 (Projekte immer als Baum). M179 (Reiter „Aktuell“ heißt „Neues“, Glocke). M180 (Telefonnummer freiwillig: Registrierung, einmaliges Fenster, Konto-Abschnitt, WhatsApp-Haken; Tipp auf Mitglieder-Kreise zeigt Liste mit Anrufen/WhatsApp). M181 (Termin statt Mitteilung: „+ Termin“ in Neues, Datum leer, Mitteilungen und Termin-Tasten in Meins entfallen). M182 (Ruhige Farben, Hintergrund #e4e6ea/#141518, Hauptknöpfe einfarbig blau). M183 (Uhrzeiten nur Minuten 00, 11, 15, 30, 31, 45). M184 (Teilnahme beim Termin wie Zu-/Absage im Projekt, läuft bis zum Termin). M185 (Später: Einträge ab 4 Wochen ganz unten). M186 (Eine Liste „Offen für dich“ in Neues, Termin-Umfragen als Zeile mit Fenster). M187 (Vergangene Zu-/Absagen verschwinden aus Neues). Hilfe Mitglied/Leitung angepasst. Service-Worker-Cache `kt-v167`.

**SQL:** `supabase/64_gast_weg.sql`, `65_telefon.sql`, `66_termin_teilnahme.sql` in dieser Reihenfolge ausführen (idempotent). 65 ersetzt `handle_new_user` (übernimmt Telefon aus der Registrierung).


## 2.85.0
M188 (Meins pulsiert nicht mehr). M189 („Helau“ in Neues wieder, „Später“ nur mit Einträgen). M191 (Ja/Vielleicht/Nein: Zähler oben rechts an der Taste). M192 (Personenliste mit einer Person: Überschrift „1 Person“). M193 (Abgelehntes in Meins bleibt sichtbar und ist grau: Zusagen, Dienste, Umfragen, Teilnahme, Vereinstermine). M194/M195 (Kreise bei Antworten erst eingeführt, dann wieder ganz entfernt; Erledigtes nie grau). M196 (Termin-Symbol blau). M197 (Abgelehntes schräg durchgestrichen). M198 (WhatsApp-Vorlage mit Kopf: GKGR KooperationsTool, Projekt/Termin, Eintrag, Von, Trennlinie, „Hallo Name,“). M199 (Monatskacheln abwechselnd hellblau). M200 (Neues: nach „Nein“ eine Stunde grau durchgestrichen). Hilfe Mitglied angepasst. Service-Worker-Cache `kt-v168`.

**SQL:** keins.


## 2.86.0
M201 (Antwort-Fenster überall: Tasten nur zum Antworten, Zähler nur Anzeige; eigene Zeile „Ergebnis: N Antworten · Namen ›“ unter Umfragen, Termin-Umfragen, Zu-/Absagen, Termin-Teilnahme und Diensten öffnet ein Fenster mit Balken, Namen nach Antwort, Telefon/Anruf/WhatsApp; Dienst-Austragen für die Leitung im Fenster). Hilfe Mitglied angepasst. Service-Worker-Cache `kt-v170`.

**SQL:** keins.


## 2.87.0
M202 (Termin-Wiederholung: beim neuen Termin Wochentage und Bis-Datum, ein eigener Termin je Treffer mit gemeinsamer `serie_id`, in Neues als eine Zeile „+N weitere“, „Ganze Serie“ löschen). Hilfe Projektleitung angepasst. Service-Worker-Cache `kt-v171`.

**SQL:** `supabase/67_termin_serie.sql` ausführen (idempotent, neue Spalte `termine.serie_id`).


## 2.88.0
M203 (Teilnahme wie Umfrage: Ja/Vielleicht/Nein bei Zu-/Absagen und Termin-Teilnahme als Zeilen mit Balken und Zahl rechts, eigene Antwort umrandet, Nein rot; Gesamtzahl oben rechts im Kopf öffnet das Antwort-Fenster, die Zeile „Ergebnis … Namen ›“ entfällt, auch bei Projekt- und Termin-Umfragen). Service-Worker-Cache `kt-v172`.

**SQL:** keins.


## 2.89.0
M204 (Projektleiter sehen alle Gruppen wie der Admin: Gruppenauswahl bei Terminen, Projekten und Veranstaltungen, Mitgliederlisten, Konto „Weitere Gruppen“, Gruppen-Seite; Bearbeiten weiter nach Rechte-Matrix; Mitglieder unverändert). Service-Worker-Cache `kt-v173`.

**SQL:** `supabase/68_pl_alle_gruppen.sql` ausführen (idempotent, neue Funktion `is_pl()`, `sees_group` und `sees_group_list` um Projektleiter erweitert).


## 2.90.0
M205 (Dashboard bearbeiten: neuer Reiter „Termine“ als Tabelle mit „+ Termin“, Stift und Löschen je Zeile, bei Serien Wahl „Nur diesen“ oder „Ganze Serie“, „Vergangene zeigen“, Excel-Export/Import; Projektbeobachtung mit „+ Veranstaltung“, Stift öffnet die Veranstaltung im Bearbeiten-Modus, Papierkorb mit Rückgängig; Rechte nach Rechte-Matrix; Handy unverändert). Service-Worker-Cache `kt-v174`.

**SQL:** keins.


## 2.91.0
M206 (Elferrat-Kleiderordnung: beim Termin mit Gruppe Elferrat Einfachwahl Zivil/Ornat/Schild, optional, plus Ergänzung bis 300 Zeichen; Anzeige „Elferratsinfo“ nur für Elferratsmitglieder, Sichtschutz in der DB), M207 (leere Uhrzeitfelder bei neuen Einträgen auf 15:00, Beginn und Ende; „--:--“ bleibt wählbar, Bearbeiten ohne Uhrzeit bleibt leer), M208 (Reiter Konto mit Symbol einer Person). Service-Worker-Cache `kt-v175`.

**SQL:** `supabase/69_elferrat_info.sql` ausführen (idempotent, neue Tabelle `termin_elferrat`, Funktion `is_elferrat()`, RLS).


## 2.92.0
M210 (Kleiderordnung Elferrat auch bei Termin für „Alle“; Anzeige weiter nur für Elferratsmitglieder), M211 (Reiter Meins in der unteren Leiste mit Kalender-Symbol), M212 (Reiter Projekte in der unteren Leiste mit Liste und Zahnrad; Desktop-Seitenleiste unverändert). Service-Worker-Cache `kt-v176`.

**SQL:** keins (Sichtschutz aus SQL 69 deckt Termine ohne Gruppe schon ab).


## 2.92.1
M213 (Monatskachel doppelt: bei mehreren Diensten im selben Monat wurden die Monatskacheln in der Projektansicht ineinander verschachtelt, eine Ebene pro Dienst; Fehler in `enhanceMonths()` behoben).

**SQL:** keins.


## 2.93.0
M214 (Projektchat unter Neues: Abschnitt „Neue Nachrichten“, neue Nachrichten anderer der letzten 7 Tage je Projekt, Antippen öffnet das Projekt mit Chat, Haken „Alle gelesen“; gelesen wird je Gerät gemerkt (localStorage), zählt nicht im roten Kreis, kein Push; neue Datei `js/06h_chatneu.js`), M215 (Suchfeld in Aktive Mitglieder, Name und Gruppe, filtert beim Tippen), M216 (Elferrat-Kleiderordnung vorerst ausgeblendet, Tabelle `termin_elferrat` und Daten bleiben), M217 (im Termin-Fenster Umfrage und Teilnahme als große Tasten mit Symbol und Unterschrift), M218 („+ Termin“ in Neues als Taste mit Symbol). Hilfe Mitglied/Leitung ergänzt. Service-Worker-Cache `kt-v178`.

**SQL:** keins.


## 2.94.0
M219 (Mitgliederkarte aufgeräumt: „0 offene Aufgaben“ weg; Auge, Sperren, Papierkorb hinter dem Stift; Gruppen als Etiketten unter dem Namen mit „+“ zum Hinzufügen, bei offenem Stift mit x zum Entfernen; Rolle und letzte Aktivität direkt sichtbar), M220 (Telefonnummer nur auf Format prüfen: Ziffern, +, Leerzeichen, -, /, Klammern, 6–15 Ziffern; Hinweis beim Tippen unter dem Feld, Speichern bleibt möglich, auch bei der Registrierung; Feld bis 25 Zeichen). Hilfe Mitglied ergänzt. Service-Worker-Cache `kt-v179`.

**SQL:** keins.


## 2.95.0
M221 (+ Termin und Termin bearbeiten in drei Schritten: Was & wann, Wo & für wen, Abfragen; Zusammenfassung, beim Bearbeiten Speichern in jedem Schritt), M222 (moderne Variante: Blatt von unten, Fortschrittsbalken, Frage als Überschrift, große Taste unten; Min/Max nebeneinander, Erklärtexte weg, Zurück gleich groß), M223 (Termin-Recht für Mitglieder: „+ Termin“ richtet sich nach dem Recht „Termin anlegen“ der Rechte-Matrix statt „Veranstaltung anlegen“; Terminliste mit Excel bleibt bei „Veranstaltung anlegen“).

**SQL:** keins.


## 2.96.0
M224 (Neues Projekt in Schritten wie + Termin: Was, Wann, Wer mit Gruppen, Module als Kacheln, danach je Modul ein Einrichtungs-Schritt mit den vorhandenen Formularen; das Projekt wird mit „Anlegen, weiter“ als Entwurf angelegt; gleiches Blatt für Aufgaben und Mikroaufgaben; der Stift öffnet das Blatt mit Was, Wann, Wer, Module, Mehr; neue Datei `js/06i_projschritte.js`), M225 (Termin: Umfrage-Taste blau, Umfrage- und Teilnahme-Feld blau umrandet), M226 (Anwesenheit im Projekt: Min/Max nebeneinander), M227 (Schiebeschalter statt Häkchen, runde Haken mit Aufploppen in Checklisten, x-Tasten rund mit Bewegung), M228 (Zahlenfelder kompakt, Beschriftung mittig), M229 (Von/Bis nebeneinander), M230 (Anlegen-Taste beim Dienst unten), M231 (Erklärtexte in Formularen weg, Anlegen-Tasten blau). Neue Datei `js/06j_modern.js`. Service-Worker-Cache `kt-v181`.

**SQL:** keins.


## 2.96.1
M232 (Fix zu M224: Neues Projekt ohne Beschreibung schlug live fehl, weil `description` leer als null gesendet wurde; jetzt leerer Text). Service-Worker-Cache `kt-v182`.

**SQL:** keins.


## 2.97.0
M233 (Schritt-Blätter: Balken beim neuen Projekt fest mit 4 Teilen, Modul-Schritte als „+n“; Blatt fährt nur beim ersten Öffnen ein, Scrollstelle bleibt beim Neuzeichnen, gilt auch für + Termin), M234 (heutiges Datum als Start bei Neues Projekt „Von“ und bei + Termin). Service-Worker-Cache `kt-v183`.

**SQL:** keins.


## 2.98.0
M236 (AktivTermin: Training und Auftritt für Gruppen mit der Eigenschaft „AktivTermin“; Einstieg über „+ Termin“ mit Kacheln Termin/Training/Auftritt, nur für Admin und Projektleiter einer solchen Gruppe; Haken „AktivTermin“ beim Anlegen der Gruppe und unter dem Stift, dort auch Instrumente/Rollen; Mitglieder wählen ihr Instrument im Konto; Zusage oder Absage mit Pflicht-Grund bis 2 Stunden vor Beginn, Gründe sehen nur Admin und Projektleiter der Gruppe; Projektleitung trägt für andere ein, auch entschuldigt oder unentschuldigt; Training als Serie mit Wochentagen und Bis, einzelne Termine oder „Serie ab hier“ löschbar; Einträge in Neues unter „Offen für dich“, Serien nur 2 Wochen; Meins mit Zählern und „i“; Statistik als Dashboard-Reiter und über das Konto, Prozent je Termin, sortierbar, nach Instrument gruppierbar, Excel-Export nur für die Projektleitung; Erinnerung per Push 4 Stunden vorher an alle ohne Antwort, Nachtruhe 21–8 Uhr verschiebt auf 20 Uhr am Vorabend). Neue Datei `js/06k_aktiv.js`. Service-Worker-Cache `kt-v184`.

**SQL:** `supabase/71_aktiv_termin.sql` (Spalte `groups.aktiv`, Tabellen `aktiv_rollen`, `aktiv_mitrolle`, `aktiv_termine`, `aktiv_antworten`, `aktiv_gruende`, RLS, Funktion `aktiv_erinnern()`, pg_cron-Job `aktiv-erinnerung` alle 15 Minuten).


## 2.98.1
M238 (AktivTermin Feinschliff: Training und Auftritt öffnen im gleichen Blatt wie „+ Termin“, kein Flackern beim Wechsel der Art; „+N weitere“ bei Training-Serien in Neues ist eine Taste und klappt die späteren Termine auf; „Instrument“ heißt überall „Rolle“; Statistik-Chip „Nach Rolle“ in einer Zeile mit Training und Auftritt). Service-Worker-Cache `kt-v185`.

**SQL:** keins.


## 2.99.0
M239 (Meins: Training und Auftritt wie andere Termine mit „›“ aufklappbar, ohne Daumen-Zähler und „i“; aufgeklappt Gruppe, Hinweis, Antwortfrist und Taste zur Abstimmung; Symbol mittig neben dem Text; Monatskachel im System-Dunkelmodus nicht mehr hell), M240 (Formular ruhiger: „Für welche Gruppe?“, Gruppen-Hinweis, Abstimm-Erklärung und „(optional)“ weg; neue Termine, Trainings und Auftritte nicht in der Vergangenheit), M241 (Meins vor Projekte), M242 (Start in Meins, wenn Neues leer ist), M243 (Reiter Projekte nur für Admin/Projektleiter oder Mitglieder mit Projekt), M244 (Reiter Gruppen weg). Neue Datei `js/06l_leiste.js`. Service-Worker-Cache `kt-v186`.

**SQL:** keins.


## 3.0.0
M257 (Frage an den Admin: Konto → „Frage stellen“, Chat Mitglied ↔ Bernd, Bernd sieht alle Chats unter Mitglieder und neue Fragen in Neues, Push in beide Richtungen mit Nachtruhe und Bremse 1 Push/Stunde je Chat, Löschung nach einem Jahr), M258 (Einführung beim ersten Start, 3 Seiten, einmal je Konto, auch für bestehende Mitglieder), M259 (alle Daten werden gleichzeitig geladen statt in etwa 11 Runden nacheinander; Service Worker liefert die App nach 4 s ohne Netzantwort aus dem Speicher), M260 (klare Fehlermeldungen statt Technikdeutsch), M261 (Offline: letzter Stand bleibt auf dem Gerät, Meins ohne Netz lesbar, Zu-/Absagen werden ohne Netz gemerkt und später automatisch gesendet, gelbes Band „Ohne Netz“), M262 (Tasten dunkeln beim Antippen kurz ab), M263 (wartende Anmeldungen stehen bei Bernd in Neues und zählen im roten Kreis). Service-Worker-Cache `kt-v187`.

**SQL:** `supabase/74_admin_fragen.sql` (Tabelle `admin_fragen`, `app_meta` 'fragen_admin', RLS, `fragen_gelesen()`, Push-Trigger, pg_cron 'fragen-loeschen') und `supabase/75_einfuehrung.sql` (`profiles.einfuehrung_at`). Ohne SQL 74 bleibt „Frage an den Admin“ unsichtbar und M263 gilt für alle Admins; ohne SQL 75 merkt sich nur das Gerät die gesehene Einführung.


## 3.1.0
M251 (Schriften lokal in `app/fonts/`, keine Verbindung zu Google Fonts), M252 (Datenschutzerklärung der App und Link zum Impressum der Vereinsseite auf Anmeldeseite und im Konto), M253 (Pflicht-Haken bei der Registrierung: Datenschutz gelesen, 16 Jahre oder Eltern einverstanden; bisherige Mitglieder sehen einmal das Fenster „Verstanden“, Datum gespeichert), M254 (WhatsApp-Haken nicht mehr vorangekreuzt), M255 (Konto → Meine Daten als JSON-Datei, Art. 15/20 DSGVO), M256 (Löschfrist 1 Jahr: Chats, vergangene Projekte und Termine werden täglich 1 Jahr nach Ende gelöscht), M264 (Frage an den Admin und Einführung nennen für Mitglieder nur „Admin“, keinen Namen). Neue Datei `js/06m_recht.js`. Service-Worker-Cache `kt-v188`.

**SQL:** `supabase/72_datenschutz_ok.sql` (Tabelle `datenschutz_ok`, Trigger auf `auth.users` übernimmt den Registrierungs-Haken) und `supabase/73_loeschfrist.sql` (Funktion `loeschfrist_1jahr()`, pg_cron 'loeschfrist' täglich 03:30 UTC). Ohne SQL 72 erscheint kein „Verstanden“-Fenster; ohne SQL 73 wird nichts automatisch gelöscht.


## 3.2.0
M265 (Training/Auftritt-Fenster: nur die eigene Abstimmung mit Grund und „Antworten bis“ ist offen; Zugesagt, Abgesagt, Unentschuldigt und Noch offen sind immer eingeklappt, ohne Rollen-Zeile darunter, einheitlicher Pfeil, leere Abschnitte ohne Pfeil; Namen und Rollen erst beim Aufklappen), M266 (Statistik Training/Auftritt: Excel-Export als Symbol in der Zeile mit Von und Bis). Service-Worker-Cache `kt-v189`.

**SQL:** keins.


## 3.3.0
M268 (Besetzung: neuer Abfragetyp in Projekten (Modul „Besetzung“) und im „+ Termin“-Fenster (dritte Kachel neben Umfrage und Teilnahme). Plätze stehen untereinander, je Platz Min und Max; jede Person meldet sich nur für einen Platz, kein Nein; über Max geht es trotzdem, die Überschreiter stehen rot; fehlende Mindestzahl als „noch N fehlen“, Leitung sieht einen Hinweis. Besetzungen erscheinen in Neues und Meins. Ersatz für `crypto.randomUUID` ohne sichere Verbindung/alte Browser). Neue Datei `js/06o_besetzung.js`. Service-Worker-Cache `kt-v190`.

**SQL:** `supabase/76_besetzung.sql` (Spalten `art` an `polls`/`termin_polls`, `min_n`/`max_n` an `poll_options`/`termin_options`, Besetzung immer Einzelauswahl, `besetzung_erinnern()` + pg_cron 'besetzung-erinnerung': am Vortag 18 Uhr an die Projektleitung bzw. den Termin-Ersteller). Ohne SQL 76 lässt sich keine Besetzung anlegen.

### Nachtrag 21.12.2026: SQL 77
`supabase/77_besetzung_modul.sql` erlaubt das Projekt-Modul „besetzung“ (fehlte in SQL 76, „Neue Veranstaltung“ mit Besetzung scheiterte). Live ausgeführt 21.12. Keine App-Änderung.


## 3.4.0
M267 (Meins und Neues: Symbol größer im Kreis (48 px, Symbol 28 px), Datum, Symbol und Titel oben bündig; in Meins der Aufklapp-Pfeil mittig unter dem Symbol; lange Titel in Neues mit Silbentrennung). Nur CSS. Service-Worker-Cache `kt-v191`.

**SQL:** keins.


## 3.4.1
M270 (Besetzung-Schritt: „Neue Veranstaltung“ zeigt im Schritt „Welche Plätze sind zu besetzen?“ das Formular „Neue Besetzung“ (war leer); „Anlegen, weiter“ gegen Doppeltipp gesperrt, vorher entstanden Kopien). Service-Worker-Cache `kt-v192`.

**SQL:** keins (SQL 77 ist seit 21.12. live und muss in neuen Installationen nach SQL 76 laufen).
## 3.5.0
M269 (Direkt zuordnen: Projektleitung (bei Terminen: wer den Termin angelegt hat, oder Admin) teilt bei Diensten und Besetzungs-Plätzen (Projekt und „+ Termin“) über „+ Person“ Mitglieder aus den Gruppen des Eintrags direkt ein. Die Person bekommt eine Mitteilung (Push, Nachtruhe und 1-Stunden-Regel gelten) und bestätigt in Neues mit „Passt“ oder „Kann nicht“ (Grund freiwillig, sieht nur die einteilende Person). Bis dahin steht sie unter „Wartet auf Bestätigung“, hält den Platz frei und zählt nicht für die Mindestzahl. Absagen und späteres Austragen stehen bei der einteilenden Person in Neues bis „Gesehen“. Beides zählt im roten Kreis. Unbestätigte Einteilungen werden am Vortag um 18 Uhr erinnert). Neue Datei `js/06p_zuordnen.js`. Service-Worker-Cache `kt-v193`.

**SQL:** `supabase/78_direkt_zuordnen.sql` (Spalten `bestaetigt`/`eingeteilt_von` an `shift_signups`, `poll_votes`, `termin_votes`; Tabelle `zuordnung_absagen`; Funktionen `zuordnen()`, `zuordnung_entfernen()`, `zuordnung_antwort()`; Trigger `dz_abgesagt`; `zuordnung_erinnern()` + pg_cron 'zuordnung-erinnerung'; `besetzung_erinnern()` zählt nur bestätigte). Ohne SQL 78 fehlt das Einteilen.

## 3.6.0
M273 (Ersteller im Termin-Fenster: „Von“ mit Initialen-Kreis im geöffneten Termin unter Neues, in Meins und bei Training/Auftritt; Antippen zeigt Name und Telefon ohne E-Mail, Schließen führt zurück zum Termin). Neue Datei `js/06q_ersteller.js`. Service-Worker-Cache `kt-v194`.

**SQL:** keins.

## 3.7.0
M274 (Projektbezug im Fenster: bei Dienst, Zu-/Absage, Umfrage und Besetzung steht ganz oben die Projektzeile „Veranstaltung › Unterprojekt“, einzeilig, lange Namen mit „…“; Antippen öffnet das Projekt, der Kreis zeigt Name und Telefon der Projektleitung. Überschrift ist der Eintrag, Name und Datum stehen bei einem einzelnen Eintrag nur einmal). Neue Datei `js/06r_projektbezug.js`. Service-Worker-Cache `kt-v195`.

**SQL:** keins.

## 3.8.0
M275 (alle mehrzeiligen Textfelder wachsen mit dem Text; Chat bis 40 % der Bildschirmhöhe), M276 (täglich 18 Uhr ein gebündelter, leiser Push „Du hast N offene Abfragen“, nur an Personen mit Push und neuer offener Abfrage seit gestern 18 Uhr; Zahl am App-Symbol auf iPhone und PC wie im roten Kreis an Neues; eigener Schalter „Neue Abfragen“ in den Push-Einstellungen), M277 (Fenster „Mitteilungen einschalten?“ für alle ohne Push, nach „Später“ alle 4 Wochen, zuletzt am 10.02.2027; „Test senden“ dort und in den Push-Einstellungen), M278 (Antwort-Zähler mit Balken-Symbol). Neue Datei `js/06s_hinweise.js`. Service-Worker-Cache `kt-v196`.

**Edge Function:** zuerst `supabase/functions/send-push` neu veröffentlichen (JWT-Prüfung aus), sonst kommt der Hinweis mit Ton.

**SQL:** `supabase/79_push_abfragen.sql` (`offene_abfragen()`, `abfragen_melden()` + pg_cron 'abfragen-melden', `push_test()`). Ohne SQL 79 fehlt der 18-Uhr-Hinweis, der Test zeigt sich nur auf dem Gerät.

## 3.9.0
M280 (Antwort-Frist bei Training und Auftritt: Feld „Antwort bis“ mit Datum und Uhrzeit beim Anlegen und Bearbeiten, vorbelegt 2 Stunden vor Beginn; bei Serien und beim Verschieben bleibt der Abstand zum Beginn gleich. Erinnerung 2 Stunden vor Fristende an alle ohne Antwort, in der Nachtruhe um 20 Uhr am Vorabend). Service-Worker-Cache `kt-v197`.

**SQL:** `supabase/80_antwort_frist.sql` (`aktiv_termine.frist_min`, `aktiv_frist()`, Erinnerung und Rechte) **vor** der neuen App-Version ausführen, sonst lassen sich Training und Auftritt nicht speichern.

## 3.10.0
M282 (Statistik unter Mitglieder, nur Admin: Zugriffe pro Tag und Monat als verschiedene Mitglieder, gespeichert werden nur Summen; Glocke für Push an/aus an jeder Mitgliederkarte; „Verlauf und Sicherung“ aufklappbar; Datenschutzerklärung nennt den Push-Status). M283 mit M279 (Meins als durchlaufende Liste über alle Monate, Start beim gewählten Tag, Vergangenes grau; Kopf mit Umschalter und Kalender bleiben oben, Kalender läuft mit; Tag, Monat, „Heute“ oder Wischen lassen die Liste sanft dorthin laufen). M284 (sanfte Bewegungen bei Antworten, Neues und Zähler, Expandern, Schritt-Fenstern, Reiterwechsel, Löschen und Kalender; aus bei „Bewegung reduzieren“). Neue Dateien `js/06t_meinslauf.js`, `js/06u_statistik.js`, `js/06v_bewegung.js`. Service-Worker-Cache `kt-v198`.

**SQL:** `supabase/81_statistik.sql` (Tabelle `app_zugriffe`, Trigger `zugriff_zaehlen`, Funktion `mitglieder_statistik()`). Ohne SQL 81 bleibt die Statistik leer und die Glocken fehlen, sonst läuft alles.

## 3.11.0
M286 (Ein Formular: Dienste und Schichten gehören zur Besetzung, je Platz mit Uhrzeit und Aufteilen in Schichten, „Mehrere Plätze pro Person“, im Projekt mit Tag und Wiederholen; Anwesenheit heißt überall Teilnahme; gleiche Formulare unter „+ Termin“ und im Projekt; neue Kachel „Aufgaben“ unter „+ Termin“ mit Datum und Punkten zum Abhaken, sichtbar nur für Ersteller und Admins, Erinnerung am Vortag um 18 Uhr). Neue Datei `js/06w_einheit.js`. Service-Worker-Cache `kt-v199`.

**SQL:** `supabase/82_einheit.sql` direkt **vor** der neuen App-Version ausführen, sonst lassen sich Besetzung mit Uhrzeit und Aufgaben nicht speichern. Das Skript wandelt vorhandene Dienste in Besetzungen um und löscht danach die alten Zeilen; „Nein“-Antworten auf Dienste entfallen.

## 3.11.1
Nachtrag zu M286: In Schritt 3 von „+ Termin“ steht auch das Umfrage-Formular direkt unter den Kacheln. Von jeder Art (Umfrage, Teilnahme, Besetzung, Aufgaben) gibt es höchstens ein leeres Formular, die Kachel springt sonst zum offenen; ebenso „+ Platz“ und „+ Punkt“, auch im Projekt. Die Kachel „Umfrage“ ist beim Bearbeiten nur noch blau, wenn es eine Umfrage gibt. Demo-Markierung für Neues im Dunkelmodus dunkelblau. Service-Worker-Cache `kt-v200`.

**SQL:** keins (3.11.0 braucht `supabase/82_einheit.sql`).

## 3.12.0
M288 (Kachel „Aufgaben“ unter „+ Termin“ entfällt; vorhandene Aufgaben an Terminen bleiben in Meins und beim Bearbeiten des Termins änderbar, im Projekt bleibt das Modul Aufgaben). M271 (Schritt-Fenster für Termin, Training, Auftritt und Projekt ab 1000 px Breite mittig und 40 % breit, 480 bis 720 px, Höhe nach Inhalt). Service-Worker-Cache `kt-v201`.

**SQL:** keins.

## 3.13.0
M290 (Antwort-Frist je Gruppe: unter dem Haken „AktivTermin“ einer Gruppe steht die Auswahl „Antwort bis“, 1 Stunde bis 7 Tage vor Beginn, Standard 2 Stunden. Der Wert ist die Vorgabe für neue Trainings und Auftritte; schon angelegte Termine behalten ihre Frist, von Hand geänderte Fristen bleiben beim Gruppenwechsel stehen). Service-Worker-Cache `kt-v202`.

**SQL:** `supabase/83_gruppe_frist.sql` (`groups.aktiv_frist_min`) **vor** der neuen App-Version ausführen, sonst lässt sich der Wert nicht speichern.

## 3.14.0
M291 (Tasten als Linie statt runder Kästen, durchgängig). M292 (Chat und Symbole im Dunkelmodus lesbar). M293 (Tasten in Papierkorb und Archiv ohne Textumbruch). M294 („Wiederholen“ und „Verantwortlich“ mittig ausgerichtet). M295 („Frage an den Admin“: Mitglied und Admin löschen den ganzen Verlauf mit einer Taste, er ist bei beiden weg). M296 (reine Symbole ohne Linie). M297 (Farbe nur mit Bedeutung). M298 (flache Karten). Neue Datei `js/06x_design.js`. Service-Worker-Cache `kt-v203`.

**SQL:** `supabase/84_fragen_loeschen.sql` (Funktion `fragen_loeschen`) **vor** der neuen App-Version ausführen, sonst lässt sich eine Frage nicht löschen.

## 3.15.0
M299 (Projektseite: Module und Projektkopf ohne Kasten, nur Linie darunter. Jedes Modul ist eine Zeile mit Symbol, Name und Stand, ohne Pfeil; Antippen klappt auf, die Linie ist dann kräftig blau. Über dem Projektkopf steht klein „Projekt“ bzw. die Ebene). Neue Datei `js/06y_modullinie.js`. Service-Worker-Cache `kt-v204`.

**SQL:** keins.

## 3.16.0
M300 (kleines Wort über Tasten, die nur ein Symbol zeigen, in der ganzen App; ohne Wort bleiben Zurück/Weiter, Monatspfeile, Ordnen, Expander und die kleinen X an Namen. Linie unter dem Projektkopf dicker, Linien unter den Modulen nur bis zur Mitte). M301 (Projektkopf: Initialen der Verantwortlichen rechts oben neben „Projekt“ bzw. „Aufgabe“). Neue Datei `js/06z_wort.js`. Service-Worker-Cache `kt-v205`.

**SQL:** keins.

## 3.17.0
M302 (Personen und Gruppen aus Gruppen oder Projekten entfernen nur mit Nachfrage). M303 (bei „+ Termin“ unter „Für wen?“ Gruppen und einzelne Personen mischbar; Excel-Liste mit Spalte „Personen“). Service-Worker-Cache `kt-v206`.

**SQL:** `supabase/85_termin_personen.sql` vor der App-Version ausführen. Ohne das Skript läuft die App weiter, blendet die Personenauswahl aber aus.

## 3.18.0
M285 (Fenster „Termine“: Termine zugeklappt, Hinweistext weg, Export und Import als Symboltasten). Hilfe Mitglied und Projektleitung neu geschrieben, alle Bilder neu aus der Demo, Training und Auftritt eingebaut. Dazu in `docs/praesentation/`: PowerPoint für Projektleiter und Kinofassung als HTML (nicht Teil der App). Service-Worker-Cache `kt-v207`.

**SQL:** keins.

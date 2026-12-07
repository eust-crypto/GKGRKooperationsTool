/* ---------- Supabase ---------- */
const SB_URL='https://ttcykxjftfjejvrlhyxv.supabase.co';
// Öffentlicher VAPID-Schlüssel für Push-Hinweise (siehe README, Abschnitt Version 2.21.0). Leer = Push aus.
const VAPID_PUBLIC='BBjz4k1ArbtM0rGDuxn9_e2n7Ayi0HVbfxkPGtdb5NAv3QYv4Q_v_9vnotxg4uZxHQJbqIx2EuGgsBXYiOSuonc';
const SB_KEY='sb_publishable_VbN12qCnsXfyVkW-oSrr5g_A2H_eB0e';
const sb=window.supabase.createClient(SB_URL,SB_KEY);
const APP_VERSION='2.85.0';
const SCHEMA_NEEDED='2.19.0';
const SCHEMA_SCRIPTS=[['2.13.0','23_rueckmeldung.sql'],['2.14.0','24_rueckmeldung_fragen.sql'],['2.15.0','25_gruppenwunsch.sql'],['2.16.0','26_ergebnis_fuer_alle.sql'],['2.17.0','27_mitglied_loeschen.sql'],['2.18.0','29_konto_loeschen_limit.sql'],['2.19.0','30_reihenfolge.sql']];
const schemaHint=()=>{const v=SCHEMA||'0',l=SCHEMA_SCRIPTS.filter(s=>vcmp(v,s[0])<0).map(s=>`<b>${s[1]}</b>`);return (vcmp(v,'2.12.0')<0?'alle fehlenden Skripte der Reihe nach (siehe README), zuletzt ':l.length>1?'der Reihe nach ':'')+l.join(' und danach ')};
const vcmp=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0};
const CHANGELOG=[['2.85.0','Meins zeigt Abgelehntes (Nein bei Zusage, Dienst, Umfrage, Teilnahme) grau und schräg durchgestrichen, so kannst du umstimmen; keine Kreise mehr bei Antworten, Erledigtes bleibt normal. Termin-Symbol blau, Monatskacheln abwechselnd hellblau, Meins pulsiert nicht mehr. Neues: „Helau“ erscheint wieder, wenn nichts offen ist; nach einem Nein ist die Anfrage eine Stunde grau durchgestrichen. Ja/Vielleicht/Nein mit Zähler oben rechts, „Vielleicht“ nicht mehr abgeschnitten. WhatsApp-Nachrichten mit Kopf (Projekt oder Termin, Eintrag, von wem), Personenliste mit einer Person zeigt „1 Person“ (M188–M200).'],['2.84.0','Der Reiter „Aktuell“ heißt jetzt „Neues“ (Glocke). Dort steht alles Offene in einer Liste „Offen für dich“ nach Datum, jeder Monat als Kachel, was erst in 4 Wochen ansteht unter „Später“, vergangene Anfragen verschwinden. Neue Vereinstermine legst du in Neues mit „+ Termin“ an (Mitteilungen entfallen), auf Wunsch mit Teilnahme-Abfrage wie im Projekt. Im Konto kannst du freiwillig deine Telefonnummer eintragen; Tipp auf die Kreise mit Buchstaben zeigt Anrufen und WhatsApp. Uhrzeiten nur noch 00, 11, 15, 30, 31, 45. Ruhigere Farben, Projekte immer als Baum, Rolle Gast entfällt (M173, M176–M187).'],['2.83.0','Die Gruppenauswahl beim Termin („Für wen?“) und bei einer neuen Mitteilung („An Gruppen“) ist eingeklappt. Die Zeile zeigt deine Auswahl, Antippen klappt sie auf. Oben findest du ein Suchfeld für die Gruppen (M174).'],['2.82.0','Die Auswahl Offen, Geschlossen, Geheim entfällt: Jede Veranstaltung sehen nur Personen mit Zugriff (Ersteller, Verantwortliche, eingetragene Personen und Mitglieder zugeordneter Gruppen), auch der Admin nur dort, wo er beteiligt ist. Gesperrte Einträge und Beitrittsanfragen gibt es nicht mehr. Gruppen sieht nur, wer drin ist oder sie angelegt hat; der Admin sieht alle (M172, SQL 63).'],['2.81.0','Fenster aus Aktuell einheitlich: oben Art (Dienst, Zu-/Absage, Umfrage …), Titel, Pfad und Datum fest, „Schließen“ bleibt unten, nur der Inhalt scrollt. Behebt den grauen Schleier bei Serien mit vielen Terminen auf Android. Bei Serien keine lange Datumszeile mehr, gleiche Daten nur einmal (M171). Mitglieder-Hilfe auf aktuellem Stand (M166).'],['2.80.0','Die Rolle Vorstand entfällt; ihre Sonderrechte hat nur noch der Admin, der jetzt alle geschlossenen Veranstaltungen sieht (M167, SQL 61). Rechte nach der neuen Rechte-Matrix: andere eintragen, fremde Notizen ändern, andere aus Diensten austragen, fremde Nachrichten löschen und fremde Haken entfernen dürfen die Verantwortlichen darüber; verantwortliche Mitglieder haken Aufgaben mit Termin nur ab; Projektleiter verwalten eigene Gruppen (M168, SQL 60). Rechte-Übersicht im Admin-Bereich unter Mitglieder (M169), dort per Antippen änderbar mit Übernehmen, Standard und Verlauf (M170, SQL 62).'],['2.79.0','Entwürfe sieht nur noch der Ersteller (M162, SQL 59). Aufgaben mit Termin stehen rein nach Datum, erledigte bleiben an ihrem Platz (M163). Der Stift öffnet sofort das Fenster mit Titel, Zeitraum (Von und Bis in einer Zeile), Modulen und Zugriff; Drucken, Teilen, Kopieren, Verlauf und Papierkorb stehen am Fuß des Projekts, „Reihenfolge ändern“ rechts bei den Plus-Tasten (M164). Die Fragen der Rückmeldung sind im Fenster eingeklappt (M165).'],['2.78.0','M161: Das Fenster einer offenen Anfrage zeigt jetzt das Datum des Eintrags. Hast du geantwortet, bleibt die Anfrage noch eine Stunde in Aktuell stehen, mit deiner Antwort und grünem Haken.'],['2.77.0','M156b: Aufgaben mit Termin ohne Personen, nur noch mit Haken für erledigt (wer und wann steht darunter). Abhaken dürfen die Verantwortlichen der Ebene, dazu Leitung, Vorstand und Admin. Die Aufgaben stehen nur in Meins bei den Verantwortlichen der Ebene, überfällig mit Warndreieck; nicht mehr in Aktuell. Push am Vortag, wenn nicht erledigt; am Fälligkeitstag Eskalation an die Ebene darüber und die Leitung. Datenbank: supabase/58_termin_aufgaben_haken.sql.'],['2.76.0','M156: Neues Projektmodul „Aufgaben mit Termin“ (Symbol Kalender mit Uhr): Aufgabe mit Datum, Notiz und einer oder mehreren Personen, Status offen, in Arbeit oder erledigt. Frei bis jemand übernimmt. Steht in Meins, ab 3 Tagen vorher in Aktuell und am Warndreieck. Push am Vortag, wenn nicht erledigt; Eskalation eine Woche vorher, wenn noch frei. M157: Feste Rechte: Mitglieder legen nur Checklisten, Punkte und Notizen an und ändern oder löschen nur Eigenes. Alles andere dürfen der Admin überall sowie Vorstand und Projektleiter dort, wo sie Leitung oder verantwortlich sind, und wer den Eintrag angelegt hat. Die Schalter „Mitglieder dürfen“ entfallen. M158: Unterprojekte wahlweise mit Abstand zur Veranstaltung oder eigenem Zeitraum (Beginn und Ende fest), der beim Verschieben der Veranstaltung stehen bleibt. M159: Das Anfrage-Fenster schließt du nur noch mit „Schließen“; bei Diensten keine Nein-Liste, kein Löschen im Fenster. Datenbank: supabase/55, 56 und 57 ausführen.'],['2.75.0','M147: „Passwort vergessen“ ist zurück. Du bekommst einen Link per E-Mail und vergibst dein neues Passwort selbst. M153: Im Meins-Kalender ragen aufgeklappte Einträge nicht mehr über den Rand. M154: In Meins steht deine Antwort fett in einer eigenen Zeile (Umfrage-Wahl, „Eingetragen“ beim Dienst, Ja/Vielleicht bei der Anwesenheit), mit grünem Haken. M155: Ein Tipp auf eine offene Anfrage in Aktuell öffnet nur diesen Eintrag in einem Fenster. Du stimmst dort ab und schließt es mit X oder „Schließen“, Aktuell bleibt offen.'],['2.74.0','Ruhigeres Aktuell: Die Mitteilungen-Liste ist weg, oben stehen nur noch die offenen Anfragen. Dort gibt es keine Tasten mehr, nur Text: Antippen öffnet das Projekt an der richtigen Stelle, eingetragen und geantwortet wird dort. Pro Veranstaltung kommt höchstens ein Push pro Stunde.'],['2.73.0','Anwesenheit mit eigenem Datum und Beginn, auch vor dem Projekttermin (z. B. Vorgespräche). Sie steht in Aktuell und Meins am eigenen Tag. Aufgeklappte Einträge in Meins haben Innenabstand. Admins können unten im Reiter zum Testen auf die Mitglied-Ansicht umschalten, Rolle und Gruppen bleiben dabei gleich.'],['2.72.0','Ruhigere App: Keine Mitteilungen mehr für Status, Fälligkeit und neue Umfragen. Stattdessen zeigt ein Warndreieck, wo du etwas tun musst, bis hoch zur Veranstaltung. Antippen führt hin. Die Projektleitung bekommt einmal am Tag eine kurze Übersicht. Zu-/Absagen lassen sich schließen. Leere Mitteilungen sind ausgeblendet, neue Mitteilungen gibt es über das Plus in Aktuell.'],['2.71.0','Umfragen im Projekt können jetzt auch Projektleitung und Vorstand schließen und löschen, nicht nur wer sie angelegt hat. Vor dem Löschen siehst du, wie viele Stimmen verloren gehen.'],['2.70.0','Neue Projekte starten als Entwurf. Den Entwurf sehen nur Ersteller, Projektleitung, Vorstand und Admin, und es gehen noch keine Mitteilungen raus. Mit „Veröffentlichen“ bekommen alle, die das Projekt sehen dürfen, eine Mitteilung. Nachtruhe: Zwischen 21 und 8 Uhr kommen keine Hinweise aufs Handy, sie werden um 8 Uhr nachgeholt.'],
 ['2.69.0','Konto: neue Karte „Zugangsdaten“. Dort änderst du deine E-Mail-Adresse und dein Passwort selbst, jeweils zweimal eingeben. Die neue Adresse gilt sofort für die Anmeldung.'],['2.68.0','Datumsspalte mit Spanne: Hat ein Projekt ein Enddatum, steht in Projektbaum, Projektkopf und Meins der Start oben, darunter eine feine Linie mit der Anzahl Tage und das Ende. In Meins erscheint der Eintrag an jedem Tag der Spanne (Tag 2 von 3 …). Meins zeigt auch Projekte, die du leitest. Vereinstermine, Termin-Abfragen und Stimmen erscheinen sofort bei allen (SQL 48).'],['2.67.0','Konto: Link „Info“ öffnet die Hilfe passend zur Rolle. Aktuell: „Neue Mitteilung“ steht für Admin, Vorstand und Projektleitung immer da. Anmeldung: Taste „Passwort vergessen“ entfernt, stattdessen Hinweis „Melde dich beim Admin“. Eskalation geht nur noch an die Leitung des Projekts und die Verantwortlichen der Aufgabe, nicht mehr an alle Admins (SQL 47).'],['2.66.0','Neuer Stil: Meins, Aktuell und Projektseite mit Datumsspalte (Tageszahl groß links); Häkchen in einer Flucht. Projektbaum nach Datum mit Farbstreifen, Fortschrittsbalken und Baumlinien, Vergangenes unten, Archiv und Papierkorb klein. Projektkopf mit Datum und Fortschritt, Dienste mit Datum. Konto und Mitglieder aufgeräumt. Neu: Hilfe-Seiten für Mitglieder und Projektleiter (hilfe/mitglied.html, hilfe/leitung.html). Kein SQL nötig.'],['2.65.0','Meins: Taste „Neuer Termin“ oben neben Liste/Kalender (für Admin, Vorstand, Projektleiter), „Alle Termine, Export und Import“ im Formular. Aufgeklappter Vereinstermin ohne doppelte Angaben. Alle Symboltasten einheitlich gestaltet. Kein SQL nötig.'],['2.64.0','Vereinskalender: Termine für den Verein (mit Zielgruppe, optionalen Umfragen, Erinnerung am Vortag, Entfolgen, CSV-Export und -Import). Meins neu: oben Liste oder Kalender, alle Termine chronologisch nach Tagen, „Ohne Termin“ oben, Überfälliges rot, Erledigtes mit Häkchen; Einträge klappen den Inhalt aus dem Projekt auf, der Pfeil führt ins Projekt. Sprungleiste: der gewählte Abschnitt steht direkt darunter, vorher geöffnete rutschen nach unten. Datenbank: supabase/46_vereinskalender.sql vorher ausführen.'],['2.63.0','Hinweis je Anwesenheits-Abfrage und je Dienst: wer anlegt, kann einen kurzen Hinweis dazuschreiben (z. B. Treffpunkt), alle sehen ihn unter dem Titel. Datenbank: supabase/45_hinweis_abfrage_dienst.sql vorher ausführen.'],['2.62.0','Datum und Uhrzeit überall als Symboltasten, die den Wähler öffnen (Kalender; Uhr mit Pfeil rechts = Beginn, Pfeil links = Ende), gleich breit; beim neuen Dienst in einer Zeile über dem Namen. Anwesenheit: Ja/Vielleicht/Nein ohne Emojis, Anzahl als kleiner Kreis in der Taste. Kein SQL nötig.'],['2.61.0','Symboltasten größer und mit mehr Abstand; überall in der Farbe ihres Abschnitts (Sprungleiste, Hinzufügen, Abschnittskopf, Modul-Schalter); „Hinzufügen:“-Text entfällt. Kein SQL nötig.'],['2.60.0','Bedienung aufgeräumt: Tableiste immer beschriftet; „Neues Projekt“ rechts neben der Überschrift, Baum-Knopf auf dem Handy weg; Projektkopf mit Zurück-Pfeil im Pfad und kompaktem Status; ein Stift-Menü für Module, Zugriff, „Nichts für mich“, Drucken, Teilen usw.; Sprungleiste mit Symbolen zu den Abschnitten (öffnet nur den gewählten); leere Abschnitte ausgeblendet, stattdessen „Hinzufügen“; feste Reihenfolge (Anwesenheit, Dienste, Umfragen, Checklisten, Chat, Notizen, Aufgaben); einheitliche Symbole; „Zu- und Absagen“ heißen jetzt „Anwesenheit“, ohne automatische Abfrage „Ich mach mit“; Personen zuordnen beim Anlegen nur für Projektleiter und höher, mit Suche; Meins ohne leere Bereiche; weniger Rand auf dem Handy. Kein SQL nötig.'],['2.59.0','Mitgliederrechte je Projekt: Im Zahnrad legst du fest, ob Mitglieder hinzufügen, löschen und ändern dürfen. Das gilt nach unten weiter; Unteraufgaben kann ihr Ersteller abweichend einstellen. Ersteller, Leitung, Vorstand und Admin dürfen immer. Änderungen gelten erst nach „Übernehmen“. Datenbank: supabase/44_mitglied_rechte.sql.'],['2.58.0','Dienste: Zeitraum aufteilen. Beginn, Ende und Dauer je Dienst in 15-Minuten-Schritten wählen, die Restzeit geht an den letzten Dienst; auch mit Wiederholen. Vor der Platzzahl steht jetzt „Anzahl“. Neue Unteraufgaben übernehmen den Termin des Eintrags darüber als Vorgabe. Kein SQL nötig.'],['2.57.2','Mein Kalender: eingetragene Dienste und deine Ja/Vielleicht-Antworten erscheinen immer, auch aus Projekten, in denen du nicht Mitglied bist. Kein SQL nötig.'],['2.57.1','Mein Kalender zeigt nur Einträge aus deinen Projekten; Kalender moderner, Einträge darunter größer (Titel, Datum/Uhrzeit, Trennstrich). Aktuell: „Nichts für mich“ eingeklappt weiter unten; ist nichts offen, kommt ein „Helau!“. Kein SQL nötig.'],['2.57.0','Meins: oben „Mein Kalender“ mit Kreis und Zahl je Tag (Aufgaben, Dienste, Ja/Vielleicht), Tag antippen zeigt die Einträge. Beteiligung: Nein-Antworten (Zu-/Absagen und Dienste) eingeklappt unter „Abgesagt“. Kein SQL nötig.'],['2.56.2','Aktuell: bei Serien (Zu-/Absagen und Dienste) steht der nächste Termin mit „+N weitere“; Häkchen „Für alle offenen Termine“ beantwortet alle auf einmal. Offene Dienste erscheinen in Aktuell mit Eintragen/Nein; im Schichtplan „Für alle freien Termine eintragen“. Kein SQL nötig.'],['2.56.1','Aktuell: offene Zu-/Absagen erscheinen auch, wenn man nur über eine Gruppe (z. B. Elferrat) Zugriff hat. Kein SQL nötig.'],['2.56.0','Kacheln-Ansicht entfernt; Projektleiter und Vorstand verwalten Gruppen (Menü „Gruppen“ und Dashboard); Projekt-Symbole unter einem Stift (rechts); Teilen funktioniert wieder; Dienste und Zu-/Absagen als Serie (Wochentage ab/bis, unter einer Überschrift, ganze Serie löschbar, in Aktuell als eine Anfrage); Abfragen mit Mindest- und Höchstzahl Zusagen, ein Stift zum Bearbeiten. SQL 42 und 43 nötig.'],['2.55.0','Desktop-Dashboard für Admin, Vorstand und Projektleiter: Projekterstellung als eingerückte Liste mit Vorschau (Termine, Personen, Module, Sichtbarkeit, Gruppen), Vorlage aus bestehendem Projekt (+1 Jahr), danach Assistent zum Einrichten der Module je Eintrag; Projektbeobachtung mit Fortschritt, Überfälligem, Unbesetztem und offenen Zu-/Absagen'],['2.54.0','Desktop: eigene Büro-Ansicht ab 1000 px (Seitenleiste, zweispaltig, sortierbare Tabelle); Handy unverändert'],['2.53.0','Aktuell/Meins: Titel in Aufgabenzeilen nicht mehr gequetscht, Datum und Initialen rutschen bei wenig Platz darunter'],['2.52.0','Projekt-Seite, Chat-Eingabe, Aufgaben und Zu-/Absagen kompakter; Löschen unter Bearbeiten (Stift); Zoom gesperrt; Überlauf behoben; Papierkorb im Dunkelmodus lesbar; ruhigere Rahmen und Badges; Mitglieder einzeilig; Kacheln mit Neues Projekt; Gruppen: ein Stift je Gruppe'],['2.51.0','Beteiligung: Trennlinien zwischen Gruppen und Einträgen, Symbol nur im Gruppenkopf'],['2.50.0','Meins und Mitglieder passen auf die Handybreite; Sprung aus Aktuelles genau zur Abfrage; leere Listen kurz; Neues Projekt in einer Zeile; Pfad im Projekt-Kopf frei; lesbare Abschnittsfarben im Dunkelmodus'],['2.49.0','Mitglieder: letzte Aktivität mit Sortierung; Admin: Datenbank-Speicher; Mitglieder-Tasten vereinheitlicht'],['2.48.0','Name „GKGR KooperationsTool“; Nichts-für-mich-Liste; Projekte als Kacheln; Beteiligung nach Typ mit Symbol, Datum, Titel; Schicht mit einem Datum und Von/Bis; einheitliche Symbole; Meins pulsiert bei heute fällig; Mitglieder-Details einklappbar; Sprung zur passenden Stelle; Chat wie WhatsApp; Werkzeugleiste bricht um; Farbleisten angepasst; Abstand vor Archiv/Papierkorb'],['2.47.0','Kompakter: enger in der Höhe, Projektkopf, Zu-/Absage, Schichtplan, Umfragen und Notizen kompakter; Erklärtexte entfernt; Pfeile zum Sortieren nur im Sortiermodus; Typ-Chips rechts; Chat-Leiste in einer Zeile; Tab-Leiste nur Icons (Text beim gewählten Reiter); Sync-Punkt; Kopfzeile scrollt mit; Begrüßung in einer Zeile; Meine Schichten nicht mehr doppelt. Kein SQL nötig.'],['2.46.0','Desktop wie Handy-Ansicht, Kopfzeile fixiert; Spracheingabe für Notizen und Chat; nur Initialen (Name beim Antippen); Zu-/Absage mit Zahl-Kreis und farbiger Antwort; Dienstzeit per Uhr; Papierkorb und Archiv leeren; Admin-Bereiche einklappbar; einheitliche Tasten, größere Symbole; Chat unter Notizen; Schichten unter Beteiligung; Auge-Symbol für ausgeblendete Einträge; Rückmeldung nur bei erledigten Projekten; leere Mitteilungen ausgeblendet. Kein SQL nötig.'],['2.45.0','Modernes Design mit Glas-Stil, Dunkelmodus und Hell/Dunkel-Taste oben rechts; Projekte nur noch als Baum; Abmelden und „Angemeldet als“ im Konto. Konto statt Mitteilungen: Gruppen ansehen, austreten, Beitritt anfragen (Admin bestätigt, SQL 38); Mitteilungen stehen in Aktuell; Konto löschen als letzter Punkt im Konto; Übersicht entfällt, Projekte mit Umschalter Baum/Karten/Kalender; neue Startseite Aktuell zum Mitmachen (offene Anfragen mit Direktknöpfen, freie Aufgaben); eigene Aufgaben und Schichten stehen in Meins; Übersicht entfällt (Projekte mit Baum, Karten, Kalender); Wischen nach rechts = erledigt; Speicher-Status (Gespeichert / Wird gesendet / Offline).'],['2.44.0','Modul-Register: alle Funktionen (auch Notizen kopieren, Verantwortliche vorschlagen, Projekte verschieben) sind einheitlich Module; ein ZIP kann mit oder ohne einzelne Module gebaut werden.'],
 ['2.43.0','Projekte haben keine Uhrzeiten (Beginn/Ende) mehr: Die Felder entfallen beim Anlegen und Bearbeiten, in Listen, Kalender und beim Kopieren. Vorhandene Uhrzeiten werden in der Datenbank gelöscht. Dienstzeiten in Schichtplänen bleiben. SQL 37 nötig.'],
['2.42.0','Termine: Unteraufgaben (ab Ebene 2) haben kein eigenes Datum mehr, sondern einen Abstand in Tagen zum Start der Veranstaltung (vor oder nach). Das Fälligkeitsdatum wird daraus berechnet; verschiebt sich die Veranstaltung, ziehen alle Unteraufgaben mit. Vorhandene Termine werden automatisch in Abstände umgerechnet. Beim Kopieren bleiben die Abstände erhalten. SQL 36 nötig.'],
['2.41.4','Meins: Der Bereich „Meine Aufgaben“ (Offen, Erledigt, Eskaliert) zeigt jetzt ebenfalls Aufgaben, die selbst Unteraufgaben haben (Haustürverkauf). In 2.41.3 war nur „Aufgaben“ und „Als Nächstes“ behoben. Kein SQL nötig.'],
['2.41.3','Aufgaben: Aufgaben, für die du verantwortlich bist, erscheinen jetzt auch dann unter „Aufgaben“ und „Als Nächstes für mich“, wenn sie selbst Unteraufgaben haben (vorher fehlten sie, z. B. Haustürverkauf mit Bollerwagen). Kein SQL nötig.'],
['2.41.2','Meins: Absagen („Nein“) bei Schichtplänen werden unter Meins nicht mehr aufgelistet. Eigene Eintragungen bleiben sichtbar. Kein SQL nötig.'],
['2.41.1','Checklisten, Umfragen und Dienste: Die Überschrift der Liste steht jetzt links bündig statt mittig. Kein SQL nötig.'],
['2.41.0','Verschieben: Im Zahnrad eines Eintrags gibt es „Verschieben nach“. Der ganze Zweig mit allem darunter zieht um, nur innerhalb derselben Veranstaltung und höchstens bis zur dritten Ebene. Erlaubt für Admin, Vorstand und Projektleitung. SQL 35 nötig.'],
['2.40.0','Projekt kopieren: Neue Option „Bisherige Verantwortliche vorschlagen“. Wer im Original verantwortlich war, bekommt eine Mitteilung und einen Eintrag unter Meins, Offene Anfragen, und kann mit einem Tipp zusagen oder ablehnen. Erst mit der Zusage wird die Person verantwortlich. In der Aufgabe sehen Berechtigte, wer vorgeschlagen ist. SQL 34 nötig.'],
['2.39.2','Meins: „Offene Anfragen“ zeigt jetzt auch freie Aufgaben (ohne Verantwortliche) aus Veranstaltungen, an denen du beteiligt bist oder die du angelegt hast, mit der Kennzeichnung „Frei“. Mit „Nichts für mich“ ausgeblendete Aufgaben fehlen dort. Das rote „?“ an Meins zählt weiterhin nur Zu-/Absagen, Umfragen und Dienste. Kein SQL nötig.'],
 ['2.39.1','Neuaufbau der App-Dateien. Der Zwischenspeicher des Handys wird beim nächsten Öffnen erneuert (Cache-Version angehoben). Kein SQL nötig.'],
 ['2.39.0','Erinnerung 1 Tag vor Beginn: Wer einen Checklistenpunkt abgehakt hat, bekommt am Vortag eine Mitteilung (mit Push; Dienste wurden schon erinnert). Unter Meins zeigt der Bereich „Morgen für dich“, was morgen für dich ansteht (eingetragene Dienste, abgehakte Punkte). Braucht SQL 33.'],
 ['2.38.0','Mitteilungen: Neuer Bereich „Push-Einstellungen“. Jede Person wählt, welche Hinweise aufs Handy kommen: Chat-Nachrichten, Zuordnung und Status, Fällig und Eskaliert, Umfragen/Dienst-Erinnerungen/Vereinsmitteilungen. Die Liste unter Mitteilungen bleibt vollständig. Braucht SQL 32 und die neu bereitgestellte Funktion send-push.'],
 ['2.37.3','Zu- und Absagen: Die Antwort-Tasten Ja, Vielleicht und Nein haben jetzt ebenfalls Smileys. Das Ergebnis (Kreise) steht in derselben Zeile rechtsbündig; auf schmalen Bildschirmen rutscht es darunter. Kein SQL nötig.'],
 ['2.37.2','Meins → Meine Antworten: Bei Zu- und Absagen steht statt der Beschriftung ein Smiley: grün und lachend für Ja, rot und traurig für Nein, gelb und neutral für Vielleicht. Kein SQL nötig.'],
 ['2.37.1','Aufgaben: In jeder Aufgabe gibt es jetzt die Taste „Nichts für mich“. Die Aufgabe verschwindet dann aus deiner Übersicht („Als Nächstes für mich“ und „Hier fehlt noch jemand“); in Projekten und im Kalender bleibt sie sichtbar. Mit „Doch für mich“ an der Aufgabe wird sie wieder eingeblendet. Kein SQL nötig.'],
 ['2.37.0','Reihenfolge verschiebbar: Dienste im Schichtplan, Umfragen, Checklisten und die Punkte in den Checklisten lassen sich wie die Aufgaben mit Pfeilen nach oben und unten verschieben. Dienste, Umfragen und Listen dürfen Ersteller und Admin verschieben, die Punkte alle, die in der Checkliste mitarbeiten dürfen. Neu: SQL 30_reihenfolge.sql.'],
 ['2.36.0','Zu- und Absagen: Die einzelnen Abfragen lassen sich wie die Aufgaben mit den Pfeilen nach oben und unten verschieben (für Ersteller und Admin). Kein SQL nötig.'],
 ['2.35.1','Meins: Die Kreise für offene Anfragen sind wieder entfernt. Stattdessen zeigt der Menüpunkt „Meins“ ein rotes „?“, solange Anfragen von dir offen sind (Zu-/Absagen, Umfragen, Schichten). Gibt es eskalierte Aufgaben, steht dort weiterhin deren Anzahl. Kein SQL nötig.'],
 ['2.35.0','Meins: Unten steht neu „Offene Anfragen“ als Kreise (Zu-/Absagen, Umfragen, Schichten) mit der Anzahl, auf die noch niemand von dir geantwortet hat. Ein Klick auf den Kreis klappt die Liste auf, ein Klick auf einen Eintrag öffnet ihn. Kein SQL nötig.'],
 ['2.34.4','Übersicht: Der Umschalter zwischen Übersicht und Kalender sitzt in beiden Ansichten an derselben Stelle oben rechts und springt nicht mehr. Kein SQL nötig.'],
 ['2.34.3','Beteiligung: In der Liste steht jetzt „Zusage: Ja“ und „Absage: Nein“. Kein SQL nötig.'],
 ['2.34.2','Zu- und Absagen: Kreise auf 60 Prozent verkleinert. Die Antwortknöpfe heißen jetzt „Ja“, „Vielleicht“ und „Nein“. Kein SQL nötig.'],
 ['2.34.1','Zu- und Absagen: Die Kreise sind kleiner und passen auch auf dem Handy in eine Zeile.'],
 ['2.34.0','Zu- und Absagen: Die Ergebnisse werden als Kreise dargestellt (Zugesagt, Vielleicht, Abgesagt, Noch keine Antwort). Der Ring zeigt bei gesetzter Anzahl, wie voll es ist. Ein Klick auf den Kreis zeigt die Namen. Kein SQL nötig.'],
 ['2.33.0','Mitglieder können ihr Konto selbst löschen (Meins, ganz unten). Zur Bestätigung muss „Helau“ eingetippt werden. Gelöscht werden Konto, Zusagen, Schichten, Stimmen, Gruppen und Chat-Nachrichten, eigene Veranstaltungen bleiben und gehen an einen Admin. Der einzige Admin kann sich nicht löschen. Außerdem: Bei Zu-/Absagen kann der Ersteller optional eine Höchstanzahl für Zusagen und für Absagen angeben. Nach Überschreiten kann man sich trotzdem eintragen, es erscheint nur ein Hinweis. Neu: SQL 29_konto_loeschen_limit.sql.'],
 ['2.32.2','Übersicht „Hier fehlt noch jemand“: Veranstaltungen ohne Unteraufgaben wurden als unbesetzt angezeigt, obwohl sie eine Leitung haben. Jetzt erscheinen dort nur noch Aufgaben und Mikroaufgaben ohne Verantwortliche. Gleiches gilt für die Eskalation und die Kennzeichnung „unbesetzt“. Kein SQL nötig.'],
 ['2.32.1','„Neues Projekt anlegen“: Das Feld „Weitere Einträge“ erscheint nur noch, wenn unter „Gehört zu“ ein bestehender Eintrag gewählt ist. Bisher wurde dort eingetragener Text (etwa eine Beschreibung) bei einer neuen Veranstaltung als Fehler abgewiesen. Kein SQL nötig.'],
 ['2.32.0','Mitglieder löschen: Admin und Vorstand können Konten bei Aktiven, Wartenden und Gesperrten endgültig löschen (Papierkorb-Symbol, mit Rückfrage). Gelöscht werden Konto, E-Mail, Zuordnungen, Zusagen, Schichten, Stimmen, Gruppen und Chat-Nachrichten der Person. Von ihr angelegte Veranstaltungen bleiben und gehören danach der löschenden Person. Admins löscht nur ein Admin, eigenes Konto und letzter Admin sind geschützt. Neu: SQL 27_mitglied_loeschen.sql.'],
 ['2.31.0','Rückmeldung: Das Ergebnis je Frage sehen jetzt alle, die den Eintrag sehen dürfen (außer Gäste), nur als Prozentwert. Anzahl der Antworten und Anmerkungen bleiben bei den Verantwortlichen. Neu: SQL 26_ergebnis_fuer_alle.sql.'],
 ['2.30.0','Registrierung mit Gruppenwunsch: Admin und Vorstand markieren unter Mitglieder bei einer Gruppe „Bei Registrierung wählbar“. Bewerber können dort mehrere Gruppen ankreuzen (optional). Bei „Wartet auf Freigabe“ stehen die Wünsche als Häkchen, die beim Freigeben übernommen werden (einzeln abwählbar). Neu: SQL 25_gruppenwunsch.sql.'],
 ['2.29.0','Mitteilungen: Neuer Bereich „App weitergeben“ mit QR-Code zur App-Adresse, dazu Link kopieren, teilen und QR-Code drucken (mit Installationsanleitung). Nicht für Gäste. Kein SQL nötig.'],
 ['2.28.4','Der Versionsverlauf („Was ist neu?“) ist nur noch für Admins sichtbar. Alle anderen sehen nur die Versionsnummer. Kein SQL nötig.'],
 ['2.28.3','Fehler behoben: „Projekt kopieren“ als neue Veranstaltung scheiterte mit „null value in column visibility“. Kein SQL nötig.'],
 ['2.28.2','Rückmeldung: Die Auswahl der Fragen steht jetzt im Zahnrad-Block unter den Modulen (Details, Module, Zugriff und Sichtbarkeit). Der Abschnitt „Rückmeldung“ zeigt nur noch das Antwortformular und die Auswertung. Kein SQL nötig.'],
 ['2.28.1','Der Hinweis „Datenbank nicht auf dem Stand“ nennt jetzt die Skripte, die wirklich fehlen (statt immer 09). Kein SQL nötig.'],
 ['2.28.0','Rückmeldung mit mehreren Fragen: Standard sind „Das Projekt selbst“, „Die Zusammenarbeit“, „Hat es Spaß gemacht?“ und „Organisation und Absprachen“. Die Leitung wählt aus, ergänzt eigene Fragen (bis zum Versand der Einladung) und sieht die Auswertung je Frage ohne Namen. Dazu ein Feld „Weitere Anmerkungen“. SQL nötig: Skript 24_rueckmeldung_fragen.sql.'],
 ['2.27.0','Neues Modul „Rückmeldung“ (Zahnrad, nur bei Veranstaltungen). Wird die Veranstaltung auf „Erledigt“ gesetzt, bekommen alle Beteiligten (Verantwortliche, Eingetragene in Diensten, Zusagen mit Ja) eine Mitteilung und können mit Smiley (gut, egal, schlecht) und optionalem Text anonym antworten. Die Verantwortlichen sehen die Auswertung ohne Namen. SQL nötig: Skript 23_rueckmeldung.sql.'],
 ['2.26.0','Die Zeile „Eskalation“ im Projektbaum entfällt. Stattdessen trägt jedes Projekt, jede Aufgabe und jede Mikroaufgabe, die eskaliert ist oder eine eskalierte Aufgabe enthält, ein gelbes Warnzeichen, durchgehend bis zur betroffenen Aufgabe (Baum, Aufgabenlisten, Titel, Übersicht). Kein SQL nötig.'],
 ['2.25.0','Mehr Symbol-Tasten statt Text: Notizen (Stift, Haken, X), Mitteilungen (Doppelhaken, Mülleimer), Dialoge (X in der Ecke statt „Abbrechen“/„Schließen“), Zurück (Pfeil), Verlauf (Uhr), Rechte-Vorschau (Auge), Status prüfen (Kreispfeil). Kein SQL nötig.'],
 ['2.24.1','Drucken, Teilen, Kopieren, Umbenennen, Papierkorb und Verlauf sind jetzt runde Symbol-Tasten (beim Gedrückthalten bzw. Darüberfahren erscheint der Name). Kein SQL nötig.'],
 ['2.24.0','Neue Taste „Teilen“ neben „Drucken“: Die Liste wird als Text an WhatsApp oder eine andere App übergeben (Teilen-Menü des Handys, am PC WhatsApp-Link). Kein SQL nötig.'],
 ['2.23.1','Der öffentliche Push-Schlüssel ist jetzt in der App eingetragen. Das manuelle Eintragen vor dem Hochladen entfällt. Kein SQL nötig.'],
 ['2.23.0','Meins: Neuer Bereich „Mein Kalender“ mit allen Einträgen, an denen du beteiligt bist (Aufgaben, Dienste, Zusagen, Umfragen). Tag antippen zeigt die Einträge. Kein SQL nötig.'],
 ['2.22.1','Notizen stehen jetzt oberhalb der Aufgaben. Kein SQL nötig.'],
 ['2.22.0','Die Details (Zeitraum, Verantwortliche, Mitteilungen) stehen jetzt im Zahnrad-Block statt als eigener Bereich unten. Gäste und Personen ohne Zahnrad sehen sie weiter als Bereich „Details“. Kein SQL nötig.'],
 ['2.21.2','Dunkelmodus wieder entfernt. Kein SQL nötig.'],
 ['2.21.1','Interne Aufräumarbeit: Die App besteht jetzt aus mehreren Dateien (Stil und Programmteile getrennt). Für Nutzer ändert sich nichts. Kein SQL nötig.'],
 ['2.21.0','Erinnerung am Vortag an alle, die sich für einen Dienst eingetragen haben (täglich automatisch). Push-Hinweise aufs Handy auch bei geschlossener App, sobald der Admin sie einrichtet (siehe README). SQL-Skript 22 ausführen.'],
 ['2.20.0','Mehrere Einträge auf einmal anlegen (Liste einfügen, eine Zeile pro Eintrag). Drucken: Taste „Drucken“ am Ende jeder Veranstaltung oder Aufgabe mit Unterpunkten, Schichtplan, Checklisten und Zu-/Absagen. Kein SQL nötig.'],
 ['2.19.0','Dunkelmodus (Auto, Hell, Dunkel; Umschalter oben bzw. in der Seitenleiste). Rückgängig-Meldung statt Rückfrage beim Löschen von Projekten und Notizen sowie beim Archivieren. Zeiträume und Uhrzeiten werden bei falscher Reihenfolge automatisch korrigiert. Verantwortliche für bestehende geschlossene und geheime Veranstaltungen werden per SQL ergänzt (SQL-Skript 21).'],
 ['2.18.1','Auswahllisten für Personen, Gruppen und Elternprojekte (ab 6 Einträgen) lassen sich durch Tippen filtern. Kein SQL nötig.'],
 ['2.18.0','Rollenmodell vereinfacht: Bei Veranstaltungen gibt es nur noch Verantwortliche (vorher Leitung). Die Mitglieder-Liste im Details-Bereich entfällt. Den Zugriff legen die Verantwortlichen im Zahnrad fest: Gruppen und Einzelpersonen. Geschlossene und geheime Veranstaltungen behalten immer mindestens eine verantwortliche Person. Kein SQL nötig.'],
 ['2.17.1','Geschlossene und geheime Veranstaltungen haben immer eine Leitung: Beim Umstellen der Sichtbarkeit oder beim Anlegen wird, falls noch keine Leitung existiert, die handelnde Person (Admin, Vorstand, Projektleiter) automatisch Leitung. Kein SQL nötig.'],
 ['2.17.0','Zahnrad: Module sowie Zugriff und Sichtbarkeit stehen jetzt in einem gemeinsamen Block. Beitrittsanfragen: Die Nachricht der anfragenden Person steht jetzt in der Mitteilung an die Leitung (ohne Leitung an Admins und Vorstand). Dafür SQL-Skript 20_beitritt_nachricht.sql ausführen.'],
 ['2.16.6','Fehler behoben: „Meine Antworten“ (Meins, Beteiligung) zeigt jetzt auch Eintragungen, Zusagen und Abstimmungen aus geheimen Projekten. Kein SQL nötig.'],
 ['2.16.5','Projektkopf: Die Verantwortlichen stehen jetzt direkt unter dem Titel. Ist niemand eingetragen, gibt es dort die Taste „Ich übernehme“. Kein SQL nötig.'],
 ['2.16.4','Meins, Beteiligung: Einträge von abgeschlossenen Projekten und von Projekten, deren Enddatum mehr als 2 Tage zurückliegt, werden bei „Offene Anfragen“ und „Meine Antworten“ nicht mehr angezeigt. Kein SQL nötig.'],
 ['2.16.3','Zu- und Absagen: Beim Einschalten entsteht automatisch die Abfrage „Ich mach mit“. Beim Abschalten werden die Abfragen entfernt, solange sich noch niemand eingetragen hat; sobald jemand geantwortet hat, bleibt das Modul eingeschaltet. Kein SQL nötig.'],
 ['2.16.2','Meins: Der Abschnitt „Antworten“ heißt jetzt „Beteiligung“, „Offene Einträge“ heißt „Offene Anfragen“. Kein SQL nötig.'],
 ['2.16.1','Meins: „Bald fällig“ ist im Filter „Offen“ enthalten (eigene Gruppe „Bald fällig (7 Tage)“). Meine Aufgaben (blau) und Antworten (grün) sind farblich getrennt. Kein SQL nötig.'],
 ['2.16.0','„Nichts für mich“ wird jetzt in der Datenbank gespeichert und gilt auf allen deinen Geräten. Neues SQL-Skript 19_nichts_fuer_mich.sql (Datenbank-Stand 2.9.0).'],
 ['2.15.1','Übersicht: Bei „Hier fehlt noch jemand“ gibt es neben „Ich übernehme“ den Knopf „Nichts für mich“. Der Eintrag wird dir dann nicht mehr angezeigt; unten lässt er sich wieder einblenden.'],
 ['2.15.0','Neue Struktur: Navigation nur noch Übersicht, Projekte, Meins, Mitteilungen. „Meins“ vereint Meine Aufgaben, Meine Einträge und Eskalation (Filter Eskaliert, Offen, Bald fällig, Erledigt; darunter Antworten). Kalender als Umschalter in der Übersicht: Tage oder Zeitraum markieren und direkt ein Projekt anlegen. Geschlossene Projekte nicht mehr auf der Übersicht. Eintragsseite: Aufgaben, Module, Chat, Notizen, Details. Kein SQL nötig.'],
 ['2.14.11','Übersicht: „Geschlossene Projekte“ steht jetzt in der Spalte der Seite (gleiche Einrückung und Breite wie die übrigen Karten). Der Untertitel „GKGR · Session 2026/27“ unter dem Namen ist entfernt. Kein SQL nötig.'],
 ['2.14.10','Übersicht: Die Kachel „In den nächsten 7 Tagen fällig“ ist entfernt. Kein SQL nötig.'],
 ['2.14.9','Übersicht: Kacheln „Meine offenen Aufgaben“, „Eskalation“ und „Neue Mitteilungen“ entfernt. Eskalierte Einträge (heute fällig oder überfällig) tragen unter „Als Nächstes für mich“ ein rotes Warndreieck. Die Eskalationsliste bleibt unter Projekte erreichbar. Kein SQL nötig.'],
 ['2.14.8','Übersicht: „In den nächsten 7 Tagen fällig“ zählt nur noch deine eigenen Aufgaben, die in 1 bis 7 Tagen fällig sind. Heute fällige und überfällige stehen bei „Eskalation“, so gibt es keine Doppelung. Kein SQL nötig.'],
 ['2.14.7','Übersicht: Die Status-Zähler (Meine offenen Aufgaben, Eskalation, fällig, Mitteilungen) erscheinen nur noch, wenn es Elemente dazu gibt. Kein SQL nötig.'],
 ['2.14.6','Übersicht: „Als Nächstes für mich“ und „Hier fehlt noch jemand“ werden ausgeblendet, wenn sie keine Inhalte haben. Kein SQL nötig.'],
 ['2.14.5','Übersicht: Die vier Status-Zähler stehen horizontal nebeneinander (auf dem Handy zwei mal zwei). Kein SQL nötig.'],
 ['2.14.4','Übersicht: Die Knöpfe „Neues Projekt“ und „Neue Veranstaltung“ sind entfernt. Neue Projekte legst du auf der Seite „Projekte“ an. Kein SQL nötig.'],
 ['2.14.3','Übersicht: „Meine offenen Aufgaben“, „Eskalation“ usw. sind jetzt einzeilig mit rundem Zahlen-Symbol statt großer Kacheln. Kein SQL nötig.'],
 ['2.14.2','Details: Fortschrittsbalken entfernt. Aufgaben-Abschnitt zeigt statt der Gesamtzahl drei Kreise (leer = offen, halb = in Arbeit, voll = erledigt) mit der jeweiligen Anzahl. Kein SQL nötig.'],
 ['2.14.1','Details und Chat sind eigene, zugeklappte Abschnitte (Chat mit Anzahl der Nachrichten). Der Erklärtext beim Status ist entfernt. Kein SQL nötig.'],
 ['2.14.0','Eintragsseite aufgeräumt: Im Kopf sind nur Titel und Status sichtbar, der Rest steckt im aufklappbaren „Details“. Aufgaben und Notizen sind eigene, zugeklappte Abschnitte mit Anzahl. Kein SQL nötig.'],
 ['2.13.0','Für neue Android-Versionen (15/16, targetSdk 35, Edge-to-Edge): Safe-Area-Abstände für Statusleiste, Navigationsleiste und Notch, maskierbares App-Icon, erweitertes Manifest. Kein SQL nötig.'],
 ['2.12.2','Zahlenfelder (z. B. Plätze beim Schichtdienst) haben einen weißen statt dunklen Hintergrund. Kein SQL nötig.'],
 ['2.12.1','Schichtplan: die Anzahl (z. B. 3/5) im Kopf hat keinen Hintergrund mehr. Kein SQL nötig.'],
 ['2.12.0','Schichtdienste: neben „Eintragen“ gibt es „Nein“. Meine Einträge: alle Gruppen sind standardmäßig eingeklappt (auch die offenen Einträge). Braucht SQL 18.'],
 ['2.11.0','Mitteilungen lassen sich löschen (einzeln oder alle gelesenen). Zu- und Absagen zeigen zuerst nur die Anzahl, die Namen erscheinen beim Antippen. Erklärtext bei den Notizen entfernt. Neue Veranstaltung auch direkt im Bereich „Veranstaltungen“ der Übersicht.'],
 ['2.10.3','Erklärtext unter „Offene Einträge“ entfernt.'],
 ['2.10.2','Erklärtexte unter den Überschriften Projekte, Meine Einträge, Kalender und Mitteilungen entfernt.'],
 ['2.10.1','Registrierung und neues Passwort: Passwort zweimal eingeben, mit „Anzeigen“ lässt sich die Eingabe sichtbar machen (auch bei der Anmeldung).'],
 ['2.10.0','Zu- und Absagen: mehrere Abfragen je Eintrag, jede mit eigener Überschrift (z. B. Anreise, Essen). Bisherige Antworten stehen in der Abfrage „Zu- und Absagen“. Braucht SQL 17.'],
 ['2.9.3','Zu- und Absagen: „Noch keine Antwort“ nennt nur Mitglieder der Gruppen, die Zugriff auf die Veranstaltung haben.'],
 ['2.9.2','Abhaken in der Checkliste schreibt keine Nachricht mehr in den Chat. Wer wann abgehakt hat, steht direkt am Punkt. Braucht SQL 16.'],
 ['2.9.1','Checklisten: Unter jedem abgehakten Punkt steht deutlich, wer ihn wann abgehakt hat.'],
 ['2.9.0','Mehrere Checklisten je Eintrag, jede mit eigener Bezeichnung (wie bei Umfragen). Bisherige Punkte stehen in einer Liste „Checkliste“. Braucht SQL 15.'],
 ['2.8.1','„Zugriff und Sichtbarkeit“ steckt jetzt hinter dem Zahnrad, zusammen mit den Modulen. Offene Beitrittsanfragen zeigt eine Zahl am Zahnrad.'],
 ['2.8.0','Mehrere Notizen je Eintrag, jeweils mit Ersteller und Zeit. Ändern und Löschen nur der Ersteller; Admin und Vorstand dürfen zusätzlich löschen. Braucht SQL 14.'],
 ['2.7.0','Neu: Admin, Vorstand und Projektleiter können unter „Mitteilungen“ eine freie Nachricht mit Betreff und Text an eine oder mehrere Gruppen schicken. Braucht SQL 13.'],
 ['2.6.1','Geschlossene Projekte in der Übersicht ohne graue Schaltflächenfarbe.'],
 ['2.6.0','Enddatum wird automatisch auf das Startdatum gesetzt, die Endzeit auf eine Stunde nach dem Beginn, wenn sie leer sind. Uhrzeitfelder und Kästchen ohne Farbe. Geschlossene Projekte zeigen im Baum nur ein Schloss.'],
 ['2.5.0','Zurück-Geste und Zurück-Taste von Android und Browser gehen jetzt einen Schritt in der App zurück (Detailansicht, Liste, Übersicht), statt die App zu schließen.'],
 ['2.4.0','Farben: jede Veranstaltung bekommt automatisch ihre eigene Farbe (Detailseite, Baum, Kalender, Offene Einträge). Die Module haben eigene Farben. Das Zahnrad unten rechts im Kopf öffnet die Modulauswahl.'],
 ['2.3.0','Den Status eines Eintrags ändern nur noch seine Verantwortlichen sowie Leitung und Admin. Im Kalender lässt sich der Status nicht mehr ändern.'],
 ['2.2.1','Meine Einträge: neuer Absatz „Offene Einträge“ mit unbeantworteten Zu-/Absagen, Umfragen und Schichtplänen.'],
 ['2.2.0','Neue Gruppe „Alle“: enthält automatisch alle aktiven Mitglieder außer Gästen und lässt sich bei „Zugriff“ wie jede Gruppe zuweisen. Neue Einträge starten ohne Module (auch ohne Chat).'],
 ['2.1.0','Module je Eintrag mit dem Zahnrad ein- und ausschalten: Chat, Zu- und Absagen, Schichtplan, Checkliste, Umfragen. Ein Modul mit Einträgen lässt sich nicht abschalten. Neue Einträge starten nur mit dem Chat.'],
 ['2.0.0','Rollen (Admin, Vorstand, Projektleiter, Mitglied, Gast), Sichtbarkeit offen / geschlossen / geheim, Gruppen, Beitrittsanfragen, Gäste mit Ablaufdatum, Archiv, Papierkorb, Änderungsverlauf mit Zurücksetzen, Rechte-Vorschau, Datenexport. E-Mail-Adressen sehen nur noch Admins.'],
 ['1.x','Veranstaltungen, Aufgaben und Mikroaufgaben, Chat mit Dateien, Zu- und Absagen, Schichtplan, Checklisten, Umfragen, Eskalation, Meine Einträge, Erinnerungen, Mitteilungen im Browser.']];
let PROFILES=[],USERS=[],PENDING=[],BLOCKED=[],NODES=[],ALL=[],TRASH=[],ARCHR=[],NMAP=new Map(),NOTES=[];
let GREQ=[],PP=null,REGG=[],GROUPS=[],GMEM=[],PGRP=[],JREQ=[],STUBS=[],SCHEMA=null,RAW=null;
let RECHTE=null,TTASKS=[],RSVPS=[],SHIFTS=[],SIGNUPS=[],CHECKS=[],CKL=[],RQS=[],NOS=[],POLLS=[],OPTS=[],VOTES=[],PNOTES=[],HID=[],SUGG=[],NOEXT=false,FB={mine:[],sums:[]};
const MSGS={};
const hue=id=>{let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))>>>0;return h%6};
const uid=id=>PROFILES.find(u=>u.id===id);
const ini=n=>(n||'?').split(' ').filter(Boolean).map(x=>x[0]).join('').slice(0,2).toUpperCase();
const av=id=>{const u=uid(id);return u?`<span class="av c${u.c}" title="${esc(u.name)}"${MOD_ON('telefon')?` data-u="${u.id}"`:''}>${ini(u.name)}</span>`:''};
const byName=(a,b)=>a.name.localeCompare(b.name,'de');

const DB={
  async load(){
    const q=await Promise.all([
      sb.from('profiles').select('*'),
      sb.from('projects').select('*').order('sort').order('created_at'),
      sb.from('project_members').select('*'),
      sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(200)]);
    q.forEach(r=>{if(r.error)throw r.error});
    const myp=q[0].data.find(p=>p.id===S.user);
    const g2=await Promise.all([
      sb.from('app_meta').select('*'),
      sb.from('groups').select('*'),sb.from('group_members').select('*'),sb.from('project_groups').select('*'),
      sb.from('join_requests').select('*'),sb.from('project_stubs').select('*'),
      (myp&&myp.role==='admin')?sb.from('profile_emails').select('*'):Promise.resolve({data:[]})]);
    const gd=i=>g2[i].error||!g2[i].data?[]:g2[i].data;
    const meta=gd(0).find(m=>m.key==='schema_version');
    const emails={};gd(6).forEach(r=>{emails[r.id]=r.email});
    const ex=await Promise.all(['rsvps','shifts','shift_signups','checklist_items','polls','poll_options','poll_votes','project_notes','checklists','rsvp_queries','shift_nos','free_hidden'].map(n=>sb.from(n).select('*').then(r=>r)));
    const g=i=>ex[i].error?[]:ex[i].data;
    const fbr=await sb.rpc('feedback_load');
    const ppr=await sb.from('push_prefs').select('*');
    const sgr=await sb.from('owner_suggestions').select('*');
    const grr=await sb.from('group_requests').select('*');
    const ttr=MOD_ON('ttasks')?await sb.from('termin_aufgaben').select('*'):null;/*M156*/
    const rcr=MOD_ON('rechte_steuern')?await sb.from('rechte').select('*'):null;/*M170*/
    return {profiles:q[0].data,projects:q[1].data,members:q[2].data,notes:q[3].data,
      schema:meta?meta.value:null,emails,groups:gd(1),gmem:gd(2),pgrp:gd(3),jreq:gd(4),stubs:gd(5),
      extra:{no:ex.some(r=>r.error),rsvps:g(0),shifts:g(1),signups:g(2),checks:g(3),polls:g(4),opts:g(5),votes:g(6),pnotes:g(7),lists:g(8),rqs:g(9),nos:g(10),hid:g(11),pp:ppr.error?null:ppr.data,sg:sgr.error?[]:sgr.data,gr:grr&&!grr.error&&grr.data?grr.data:[],tt:ttr&&!ttr.error&&ttr.data?ttr.data:[],rechte:rcr&&!rcr.error&&rcr.data?rcr.data:null,fb:fbr&&!fbr.error?fbr.data:null}};
  },
  async run(p){const r=await p;if(r.error)throw r.error;return r.data},
  async addProject(row){const r=await sb.from('projects').insert(row).select().single();if(r.error)throw r.error;return r.data},
  async updateProject(id,patch){const r=await sb.from('projects').update(patch).eq('id',id);if(r.error)throw r.error},
  async addProjects(rows){const r=await sb.from('projects').insert(rows);if(r.error)throw r.error},
  async deleteProject(id){const r=await sb.from('projects').delete().eq('id',id);if(r.error)throw r.error},
  async trashProject(id,on){await DB.updateProject(id,{deleted_at:on?new Date().toISOString():null})},
  async addMembers(rows){if(!rows.length)return;const r=await sb.from('project_members').upsert(rows,{onConflict:'project_id,user_id',ignoreDuplicates:true});if(r.error)throw r.error},
  async setOwner(pid,u){
    const x=node(pid);
    if(x.owners.includes(u))return 'schon';
    if(x.lead===u)return 'leitung';
    if(x.members.includes(u))await DB.removeMember(pid,u);
    await DB.addMembers([{project_id:pid,user_id:u,role:'verantwortlich'}]);
    return 'ok';
  },
  async removeMember(pid,u){const r=await sb.from('project_members').delete().eq('project_id',pid).eq('user_id',u);if(r.error)throw r.error},
  async setStatus(id,status){const r=await sb.from('profiles').update({status}).eq('id',id);if(r.error)throw r.error},
  async markRead(ids){const r=await sb.from('notifications').update({read:true}).in('id',ids);if(r.error)throw r.error},
  async delNote(id){const r=await sb.from('notifications').delete().eq('id',id).eq('user_id',S.user);if(r.error)throw r.error},
  async delRead(){const r=await sb.from('notifications').delete().eq('user_id',S.user).eq('read',true);if(r.error)throw r.error},
  async markAllRead(){const r=await sb.from('notifications').update({read:true}).eq('user_id',S.user).eq('read',false);if(r.error)throw r.error},
  async messages(pid){
    const r=await sb.from('messages').select('*').eq('project_id',pid).order('created_at');
    if(r.error)throw r.error;
    const out=r.data.map(m=>({...m,t:new Date(m.created_at)}));
    await Promise.all(out.filter(m=>m.file_path&&(m.file_mime||'').startsWith('image/')).map(async m=>{
      const s=await sb.storage.from('chat-files').createSignedUrl(m.file_path,3600);
      m.url=s.data&&s.data.signedUrl;
    }));
    return out;
  },
  async send(pid,body,att){
    let f={};
    if(att){
      const safe=att.name.replace(/[^\w.\-]+/g,'_');
      const path=pid+'/'+crypto.randomUUID()+'-'+safe;
      const up=await sb.storage.from('chat-files').upload(path,att.file,{contentType:att.file.type||'application/octet-stream'});
      if(up.error)throw up.error;
      f={file_path:path,file_name:att.name,file_size:att.file.size,file_mime:att.file.type||null};
    }
    const r=await sb.from('messages').insert({project_id:pid,body,...f});
    if(r.error)throw r.error;
  },
  async fileUrl(path,name){const s=await sb.storage.from('chat-files').createSignedUrl(path,300,{download:name});if(s.error)throw s.error;return s.data.signedUrl}
};

function apply(d){
  RAW=d;SCHEMA=d.schema||null;
  PROFILES=d.profiles.map(p=>({...p,c:hue(p.id),email:(d.emails||{})[p.id]||'',admin:p.role==='admin'&&p.status==='active'}));
  /*M151 Test-Rolle: Admin sieht die App wie ein Mitglied (nur Oberfläche, DB-Rolle bleibt)*/
  {const mp=PROFILES.find(p=>p.id===S.user);S.realAdm=!!(MOD_ON('testrolle')&&mp&&mp.admin);if(!S.realAdm)S.trole=null;else if(S.trole==='mitglied'){mp.role='mitglied';mp.admin=false}}
  USERS=PROFILES.filter(p=>p.status==='active').sort(byName);
  PENDING=PROFILES.filter(p=>p.status==='pending').sort(byName);
  BLOCKED=PROFILES.filter(p=>p.status==='blocked').sort(byName);
  const byId=new Map(d.projects.map(p=>[p.id,p]));
  const isDel=p=>{let x=p,n=0;while(x&&n++<50){if(x.deleted_at)return true;x=x.parent_id?byId.get(x.parent_id):null}return false};
  const mk=p=>{
    const ms=d.members.filter(m=>m.project_id===p.id),rt=byId.get(p.root_id||p.id)||p;
    const leads=ms.filter(m=>m.role==='leitung').map(m=>m.user_id);
    return {id:p.id,parent:p.parent_id,title:p.title,desc:p.description||'',notes:p.notes||'',status:p.status,sort:p.sort||0,start:p.start_date,due:p.due_date,off:p.due_offset,own:MOD_ON('zeitraum_eigen')&&!!p.parent_id&&!!p.own_range,mr:p.member_rights||null,st:'',et:'',wish:p.wish||'',rsvp:!!p.rsvp,created_by:p.created_by,cr:p.created_at||'',
      rt:rt.id,vis:rt.visibility||'offen',draft:MOD_ON('entwurf')&&rt.published_at===null,arch:rt.archived_at||null,own_arch:p.archived_at||null,del:p.deleted_at||null,
      owners:ms.filter(m=>m.role==='verantwortlich').sort((a,b)=>String(a.added_at).localeCompare(String(b.added_at))).map(m=>m.user_id),
      members:ms.filter(m=>m.role!=='verantwortlich').map(m=>m.user_id),
      fbq:p.feedback_questions||[],mods:new Set(p.modules||[]),rsvp:(p.modules||[]).includes('rsvp'),
      leads,lead:leads[0]||null};
  };
  ALL=d.projects.filter(p=>!isDel(p)).map(mk);
  NMAP=new Map(ALL.map(x=>[x.id,x]));
  NODES=ALL.filter(x=>!x.arch);
  ARCHR=ALL.filter(x=>!x.parent&&x.arch).sort((a,b)=>String(b.arch).localeCompare(String(a.arch)));
  TRASH=d.projects.filter(p=>p.deleted_at&&!(p.parent_id&&byId.get(p.parent_id)&&isDel(byId.get(p.parent_id)))).map(mk).sort((a,b)=>String(b.del).localeCompare(String(a.del)));
  STUBS=MOD_ON('nur_zugriff')?[]:(d.stubs||[]).filter(z=>!NMAP.has(z.id));/*M172 keine Schloss-Einträge*/
  GROUPS=(d.groups||[]).slice().sort((a,b)=>a.name.localeCompare(b.name,'de'));GMEM=d.gmem||[];PGRP=d.pgrp||[];JREQ=d.jreq||[];
  NOTES=d.notes.map(n=>({id:n.id,to:n.user_id,node:n.project_id,kind:n.kind,text:n.text,title:n.title||'',from:n.sender_id||null,t:new Date(n.created_at),read:n.read}));
  const e=d.extra||{};NOEXT=!!e.no;RSVPS=e.rsvps||[];SHIFTS=e.shifts||[];SIGNUPS=e.signups||[];CHECKS=e.checks||[];CKL=e.lists||[];RQS=e.rqs||[];NOS=e.nos||[];HID=e.hid||[];PP=e.pp||null;SUGG=e.sg||[];GREQ=e.gr||[];TTASKS=e.tt||[];RECHTE=e.rechte;FB=e.fb||{mine:[],sums:[]};POLLS=e.polls||[];OPTS=e.opts||[];VOTES=e.votes||[];PNOTES=(e.pnotes||[]).slice().sort((a,b)=>String(a.created_at)<String(b.created_at)?-1:1);
  if(S.trole==='mitglied')testHide();
}
/*M151 Im Mitglied-Test alles ausblenden, was ein Mitglied laut can_view_u nicht sähe; geschlossene werden zu Vorschau-Einträgen*/
function testHide(){
  const sees=r=>r.draft?r.created_by===S.user:seesRoot(S.user,r);
  const gone=new Set(ALL.filter(x=>!x.parent&&!sees(x)).map(x=>x.id));if(!gone.size)return;
  const ok=x=>!gone.has((rootOf(x.id)||x).id);
  ALL.filter(x=>!x.parent&&gone.has(x.id)&&x.vis==='geschlossen'&&!MOD_ON('nur_zugriff')&&!x.draft&&!x.arch).forEach(r=>STUBS.push({id:r.id,title:r.title,start_date:r.start,due_date:r.due,visibility:r.vis,leitung:r.leads.map(u=>(uid(u)||{}).name).filter(Boolean),my_request:(JREQ.find(j=>j.project_id===r.id&&j.user_id===S.user)||{}).status||null}));
  const keep=new Set(ALL.filter(ok).map(x=>x.id));
  ALL=ALL.filter(x=>keep.has(x.id));NMAP=new Map(ALL.map(x=>[x.id,x]));NODES=ALL.filter(x=>!x.arch);ARCHR=ARCHR.filter(x=>keep.has(x.id));TRASH=TRASH.filter(x=>!gone.has(x.rt));
  NOTES=NOTES.filter(n=>!n.node||keep.has(n.node));
  const pf=a=>(a||[]).filter(z=>!z||!z.project_id||keep.has(z.project_id));
  RSVPS=pf(RSVPS);SHIFTS=pf(SHIFTS);CHECKS=pf(CHECKS);CKL=pf(CKL);RQS=pf(RQS);POLLS=pf(POLLS);PNOTES=pf(PNOTES);SUGG=pf(SUGG);TTASKS=pf(TTASKS);
}
async function sync(){apply(await DB.load())}
const loadingMsgs={};
async function ensureMsgs(pid,force){
  if(!pid||loadingMsgs[pid]||(MSGS[pid]&&!force))return;
  loadingMsgs[pid]=1;
  try{MSGS[pid]=await DB.messages(pid)}catch(e){fail(e);MSGS[pid]=MSGS[pid]||[]}
  delete loadingMsgs[pid];render();
}
function fail(e){console.error(e);toast('Das hat nicht geklappt: '+((e&&e.message)||e))}


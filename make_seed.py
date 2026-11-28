import uuid
def t(title,kids=(),wish='',due=None,start=None,desc=''):
    return dict(title=title,kids=list(kids),wish=wish,due=due,start=start,desc=desc)
W=lambda n:'Vorschlag aus der Liste: '+n
L=lambda *xs:[t(x) for x in xs]

EV=[]
EV.append(t('11.11. Sessionseröffnung',due='2026-11-11',desc='Rund um den 11.11. auf dem Marktplatz.',kids=[
 t('Frühstück',[t('Frühstücksplanung (21,50 €) für 100 Personen')]),
 t('Rathaus und Umzugsstrecke',L('Umzugsstrecke (Baustelle) klären','Abstimmung mit der Polizei')),
 t('Technik und Beschallung',[t('Beschallung (Mikrofon, Hintergrundmusik)',wish=W('Ireneus Lach')),t('Rednerpult aus der Scheune holen'),t('DJ Niklas')]),
 t('Bierwagen und Theken',L('Bierwagen: ein paar Kisten (Anschluss im Schacht)','Abwasser klären','Getränke bestellen','Thekenteam einteilen','Preislisten erstellen')),
 t('Dekoration',L('Blomberg Dekoration (Logo, Sticker, Girlanden, Wimpelketten)','Plakate der kommenden GKGR-Veranstaltungen (Ordensfest, Traditionsnachmittag, Apfelsinenaktion, Adventssingen, Mitglied werden)')),
 t('Essen und Toiletten',L('Essenwagen mit Angebot: 2 Griller im Namen des Vereins','Toilettenwagen bestellen')),
 t('Fan-Shop',L('Sessionssticker: Verkauf vor Ort','Verkaufsstellen bestücken')),
]))
EV.append(t('Ordensfest',due='2026-11-14',desc='Wochenende nach dem 11.11.',kids=[
 t('Technik und Präsentation',L('PowerPoint-Präsentation','Rednerpult (Kasperhalterung)','DJ Niklas')),
 t('Gestaltung Bühne, Cultura und Foyer',L('Sofa, Tischchen, Helau-Buchstaben, Fahnen','Große Ballons aus der Scheune','Stehtische im Foyer')),
 t('Gäste',L('Sitzplätze für Ehrengäste und Torträger reservieren')),
 t('Getränke und Essen',L('Getränke','Team Jassmeier buchen (Aufbau der Theken abstimmen)','Pizza-Wagen?','Aschenbecher','Toilettenreinigung mit Johannes abstimmen')),
 t('Programm',[t('Künstler buchen'),t('Foto-Termin Garden / Jugend abstimmen'),t('Film',wish=W('Friedel Pauleickhoff')),t('Fotobox ist bestellt',wish=W('Johannes Wiethoff'))]),
 t('Verkauf vor Ort',L('Fan-Shop','Helfer für Verkauf, Garderobe, Eintritt')),
 t('Abbau'),
]))
EV.append(t('Besuch in Dahlen',due='2026-11-30',desc='November 2026, genauer Termin offen.',kids=L('Zimmer in der DJH und im Jugendheim reservieren','Bus bei Klesener (Kerstin) bestellen','Getränke für die Fahrt bestellen','Frühstück im Jugendheim organisieren'),wish=W('Nicole Roer')))
EV.append(t('Weihnachtsmarkt',due='2026-12-31',wish=W('Gremium'),desc='Dezember 2026, genauer Termin offen.'))
EV.append(t('Adventssingen',due='2026-12-31',wish=W('Gremium'),desc='Dezember 2026, genauer Termin offen.',kids=[t('Verkauf vor Ort (Fan-Shop)'),t('Helfer für Verkauf, Garderobe, Eintritt'),t('Abbau')]))
EV.append(t('Heiligabend',due='2026-12-24',kids=L('Helau to GO','Kneipensitzung')))
EV.append(t('WHAP',wish=W('Kerstin Lütkebohle')))
EV.append(t('Haussammlung',wish=W('Kai H. / Sven Schlüter')))
EV.append(t('Sitzungswochenende',wish=W('T. Hildebrandt'),kids=[
 t('Aufgaben im Sitzungsgremium und im Ablauf',L('Sitzungsgremium','Auf- und Abbau')),
 t('Besuch auswärtiger Sitzungen',L('Besuch der Vereine: Wiedenbrück, NK erste Sitzung, Schöning, Neuenkirchen, Mastholte (rollierend)','Außenminister: Teilnahme','Busse koordinieren und bestellen'),wish=W('Marie Frenser')),
]))
EV.append(t('Karnevalsmesse',due='2027-01-30',desc='Samstag vor der Kindersitzung. Termin aus dem Kalender abgeleitet, bitte prüfen.',wish=W('Manuel Kaiser'),kids=L('Messe und Messintention im Pfarrbüro bestellen','Karnevalistisches Altargesteck auf Kosten der GKGR bestellen','Blumen für die Organistin bestellen','Fürbitten frühzeitig an das Prinzenpaar senden, wenn gewünscht','Messdiener aus der Karnevalsjugend rekrutieren')))
EV.append(t('Kindersitzung',due='2027-01-31',desc='Sonntag vor Altweiber. Termin aus dem Kalender abgeleitet, bitte prüfen.',wish=W('T. Hildebrandt, Jugendelferrat'),kids=[
 t('Aufgaben im Sitzungsgremium und im Ablauf',L('Sitzungsgremium','Auf- und Abbau')),
 t('Besuche in Pflegeheimen und Institutionen',wish=W('Heiko Thieme')),
 t('Außenminister: Teilnahme'),
]))
EV.append(t('Straßenkarneval',start='2027-02-04',due='2027-02-09',wish=W('R. Breimann'),desc='Projektplan. Zeitraum Altweiber bis Rosendienstag, bitte prüfen.',kids=[
 t('Fan-Shop vor Ort',L('Fanshop-Artikel hinbringen, inklusive Wechselgeld','Zur Nacht bleiben die Artikel im abgeschlossenen Stand, Geld und SumUp nimmt der Standbetreiber an','Beleuchtung im Fanshop klären','EC-Cash/SumUp bereitstellen (eigener Fanshop oder in Absprache das GKGR-SumUp), inklusive WLAN-Zugang','Nach Karneval alles zurückbauen')),
 t('Genehmigungen und Verträge',L('Schankgenehmigungen für Getränkewagen','Stromversorgung abstimmen und prüfen (Elektro Kerkemeier), angemeldete Standbetreiber melden','Absperrungen organisieren und Umsetzung prüfen','Weitere Infrastruktur: Hydranten, Bauzäune, Hütten','Durchfahrtsgenehmigungen für Beschicker')),
 t('Toiletten und Stände',L('Toilettenwagen organisieren','Übersicht über Toiletten und Stände erstellen','Foto-Dokumentation aller Stände, Toiletten und wichtiger Infrastruktur','Anliegerinformation verfassen und verteilen')),
 t('Schmückteam',L('Personal zusammentrommeln, Material und Leitern besorgen','Fahnen und Wimpelketten aufhängen','Banner aufhängen','WC-Schilder anbringen','Toilettenschilder aufhängen')),
 t('Umzug',L('Begleitung Umzug','Stickerverkauf','Kisten liefern','Podiumswagen aufbauen')),
]))
EV.append(t('Altweiber',due='2027-02-04',desc='Donnerstag vor Rosenmontag. Termin aus dem Kalender abgeleitet, bitte prüfen.',wish=W('Melanie Breimann'),kids=L('Zuganmeldungen und Kommunikation mit den Teilnehmern','Zugzusammenstellung','Moderatoren und Moderationsmappe','Bändchen und Ausgabe','Zugbegleitung')))
EV.append(t('Stickerverkauf',wish=W('Thomas Otto'),desc='Altweiber und Rosenmontag.',kids=L('Vorbereitung und Organisation: Mikroaufgaben, Kisten, Schilder, Wechselgeld, Abrechnung','Neue Kisten für Rosensonntag und Rosenmontag','Stickerverkauf Altweiber und Rosenmontag','Zugbegleitung')))
EV.append(t('Zelt',wish=W('Zelt-Team'),kids=L('Organisation','Aufbau','Abbau','Koordination')))
EV.append(t('Rosensamstag',due='2027-02-06',desc='Termin aus dem Kalender abgeleitet, bitte prüfen.',kids=[
 t('Abschlussessen Elferrat organisieren'),t('Bonbons packen und verteilen'),t('Wagenbesichtigung „Elferrat“ planen und durchführen'),
 t('NEU: attraktiver Kirmes- und Budentag mit Kinderprogramm (Grafschaftler-Schritte oder Zelt?)')]))
EV.append(t('Rosensonntag',due='2027-02-07',desc='Termin aus dem Kalender abgeleitet, bitte prüfen.',kids=L('Essen (Varensell oder woanders)','Kaffeetrinken: Organisation und Planung','NEU: Kinder-Zelt-Programm mit Kaffeetrinken','Umzug durch die Stadt')))
EV.append(t('Rosenmontag',due='2027-02-08',desc='Termin aus dem Kalender abgeleitet, bitte prüfen.',kids=[
 t('Vorbereitung Umzug',[t('Teilnahmebedingungen überarbeiten und bereitstellen',wish=W('Markus')),t('Motivationsschreiben an die Teilnehmer',wish=W('Peter')),t('Einladung der Teilnehmer des Rosenmontagsumzugs')]),
 t('Wurfmaterial',[t('Wurfmaterial aussuchen und ordern'),t('Gruppen und Schulklassen abfragen'),t('Mischen und verteilen')],wish=W('Klümpken-Chef')),
 t('Orga Abschluss Scheune: Getränke'),t('Elferratswagen'),t('Begleitung Kinderumzug'),t('Stickerverkauf Altweiber und Rosenmontag'),
 t('Zugleitung',L('Wagenbauertreffen organisieren (4 Montage vor Karneval)','Wagenbesichtigung „Zugleitung und Moderation“ planen','Aufstellung für den Rosenmontagsumzug planen','Westerwieherstraße mit der Aufstellung beschriften','Aufstellung des Rosenmontagsumzugs organisieren','Durchführung und Auflösung des Umzugs organisieren')),
]))
EV.append(t('Rosendienstag',due='2027-02-09',desc='Termin aus dem Kalender abgeleitet, bitte prüfen.',kids=[
 t('Abbau Podiumswagen und Reste'),t('Nacharbeiten: Fahnen, Stadtschmuck und Banner abnehmen (Schmückteam)'),
 t('NEU: Konzept ändern? Portemonnaie auswaschen …'),t('Berichterstattung'),t('Schlüsselrückgabe')]))
EV.append(t('Jubiläen und Einladungen',wish=W('Schriftführerin'),kids=[
 t('Außenminister: Teilnahme'),t('Geschenke und Anschreiben'),
 t('Westenholz: 33 Jahre',due='2027-05-08'),t('KG Helü: 75 Jahre',due='2027-05-08')]))
EV.append(t('Sommerfest 2027',desc='Termin 2027 offen.',kids=[
 t('Unterhaltung',L('Hüpfburg','Die perfekte Minute','Menschenkicker','Spieleparcours','Kinderschminken','Rietberger Jäger','Bullenreiten','DJ und Licht')),
 t('Verpflegung',L('Bierwagen / Getränke bestellen','Waffeln und Kaffee, 14 bis 16 Uhr','Slush','Essenswagen bestellen, 16 bis 21 Uhr','Longdrinkbar bestellen','Betrieb Essenswagen und Bierwagen, Listen erstellen und führen','Eis zum Verschenken')),
 t('Infrastruktur und Utensilien',L('Toilettenwagen bestellen','Eistruhe für Wassereis','4 Sonnensegel','Schläuche, Verbinder, Kabelbrücken','Bierzeltgarnituren, Sonnenschirme, Stehtische, Aschenbecher bestellen','Deko, Vasen, Blumen','Großer Tisch mit Sonnenschirm und 1 Tisch für Kinderschminken','Kleine Fahnen','Fahnen, Fahnenstangen, Helau-Buchstaben','Wegweiser, Parkschilder, Toilettenschilder','Fahrradständer')),
 t('Sonstiges',L('Eichenprozessionsspinner vorab prüfen','Werbung und Presse','Siegerpreis','Blumen und Präsente (Peuckmanns)')),
]))
EV.append(t('Bürger- und Vereinetag',start='2027-09-11',due='2027-09-12',wish=W('Nadine Lindemann'),desc='2. Wochenende im September. Termin aus dem Kalender abgeleitet, bitte prüfen.',kids=L('Wer präsentiert sich wie?','Was wollen wir darstellen, präsentieren, darbieten? (Visitenkarte!)','Aufbau und Abbau','Equipment')))
EV.append(t('Grafschaftslauf',start='2027-09-25',due='2027-09-26',desc='Letztes Wochenende im September. Termin aus dem Kalender abgeleitet, bitte prüfen.',kids=[t('Organisation der Helfer',wish=W('Josef Junkerkalefeld'))],wish=W('Josef Junkerkalefeld')))
EV.append(t('Bierwagen-Dienste',desc='Rieti-Sonntag, Kürbis-Sonntag, Hänky Pänky.',kids=L('Stellplatz und Anmeldung bei der Stadt','Getränke bestellen','Team-Organisation: Wer hilft in welchen Schichten?')))
EV.append(t('Scheune und Wagenbau',wish=W('Dirk Körkemeier / Ludger Peitz'),desc='Termine für Wagen- und Bühnenbau folgen.',kids=[
 t('Projekte',L('Bühnenanhänger aufräumen','Elferratswagen in Stand setzen','Präsidiumswagen reinigen und ausbessern','Präsidiumswagen mit Epoxid behandeln','Neues Bühnenbild Aula','Toilettenschilder Stadt','Unterstützung beim Plotten','Helau-Buchstaben ausbessern','Material beschaffen')),
 t('Bollerwagenverleih',L('Organisation Bollerwagenverleih')),
 t('Sitzungen',L('Aufbau Sitzungen','Abbau Sitzungen')),
 t('Scheune',L('Scheune aufräumen','Ordnung organisieren','Entsorgung von Materialien, Resten und Müll')),
]))
EV.append(t('Oktoberfest',due='2027-10-02',desc='Terminvorschlag 2027. Eventuell Samstag nach der Mitgliederversammlung.',wish=W('MH / JS')))
EV.append(t('Traditionsnachmittag',wish=W('Manuel Kaiser / Gerd Muhle'),desc='Termin wird individuell festgelegt.',kids=[
 t('Terminierung und Themenauswahl'),t('Anmeldungen annehmen und koordinieren'),t('Archivmaterial sichten und zusammenstellen'),t('Wortbeiträge organisieren'),
 t('Tische und Stühle stellen'),t('Kaffee und Kuchen kaufen und servieren',wish=W('HF')),t('Würstchen grillen'),t('Aufräumen')]))
EV.append(t('Ressorts und Gruppen',kids=[
 t("KOM'MA",[t('Social Media Team: Team erweitern (Video: Sequenzen aufnehmen, schneiden, Edits/Canva)'),t('Testimonial/Moderator vor der Kamera'),t('Contentgenerierung: Ideen, Anregungen, Trends'),t('Kurier-Team: komplett vakant'),t('Fotografie: weitere Unterstützung bei Veranstaltungen'),t('Sponsoring-Team: komplett vakant (Homepage, LED-Leinwand, Kurier, Ausstattung Garden)'),t('Merch / Fan-Shop: neues Team',wish=W('Anna Sudahl, Marius Schaak?'))]),
 t('Schriftführung',[t('KI-Systematik und Organisation'),t('Teams-Organisation für die Zukunft'),t('GEMA-Neuordnung',wish=W('Johann Hagenkort'))]),
 t('Allgemein',[t('Schmück-Wart: Bestellung und Verwahrung',wish=W('Marco Rüschkamp')),t('Tischdecken: Bestellung und Verwahrung'),t('POS-Material: Beach Flags, Mash-Banner, Roll-Ups, Wimpelketten')]),
]))

def q(s): return "'"+s.replace("'","''")+"'"
rows=[]; cnt=[0]
def walk(n,parent,sort):
    i=str(uuid.uuid4())
    d=lambda x:q(x) if x else 'null'
    rows.append(f"({q(i)},{q(parent) if parent else 'null'},{q(n['title'])},{q(n['desc'])},{q(n['wish'])},{d(n['start'])},{d(n['due'])},{sort})")
    cnt[0]+=1
    for k,c in enumerate(n['kids']): walk(c,i,(k+1)*10)
for k,e in enumerate(EV): walk(e,None,(k+1)*10)
sql="""-- ============================================================
-- Startdaten aus der Mikroaufgaben-Liste 2026/27
-- Erst NACH 01_schema.sql ausführen, und zwar nach der eigenen Registrierung (Admin).
-- Die Einträge gehören keiner Person. Admins sehen alles; Mitglieder sehen einen Bereich,
-- sobald sie dort als Mitglied oder Verantwortliche eingetragen sind.
-- Namen aus der Liste stehen als Vorschlag im Feld "wish".
-- ============================================================
insert into public.projects (id, parent_id, title, description, wish, start_date, due_date, sort) values
"""+",\n".join(rows)+";\n"
open('supabase/02_startdaten.sql','w',encoding='utf-8').write(sql)
print(cnt[0],'Einträge,',len(EV),'Veranstaltungen')

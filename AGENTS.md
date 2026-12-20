# AGENTS.md — vaste werkinstructies voor Digiles.eu

Deze instructies gelden voor alle AI-assistenten en programmeeragents die in deze repository werken. Lees ze vóór het maken of wijzigen van een les, oefening, website of koppeling.

## 1. Digiles.eu

- Digiles.eu is een onderwijswebsite voor digitale vaardigheden, onder andere voor ISK-studenten. Maak interfaces duidelijk, toegankelijk, eenvoudig Nederlandstalig en geschikt voor gebruik op schoollaptops.
- Behoud de bestaande klassieke vormgeving, menuopbouw, Markdown-lessen, lesviewers, QR-codes, taalkeuze en verwijzingen naar Xerte. Volg de structuur en metadata uit `README.md`, `config.json` en bestaande lessen.
- Behoud de aftekenlijst, de instellingen voor verborgen lessen en archief, de makersvermelding (Rik Santegoets en Waldo van Hemert) en CC BY-NC-SA-licentie van het oorspronkelijke lesmateriaal.
- Behoud de bestaande aaPanel-deployment en bescherming tegen indexering. Verander bestaande lessen of serverinstellingen niet onnodig. Een verborgen menu-item of noindex is geen toegangsbeveiliging.
- Gebruik bij voorkeur de bestaande statische HTML/CSS/JavaScript- en Markdown-structuur. Voeg alleen voor noodzakelijke serverfuncties PHP toe; geen lokale leerlingdatabase of nieuwe bouwketen zonder overleg.

## 2. Standaard voor interactieve oefeningen met resultaten

Wanneer een nieuwe digitale oefening, toets of game resultaten moet registreren, gebruik dan de centrale Digiles-resultatenkoppeling naar Microsoft 365. Bouw niet voor iedere oefening een aparte webhook, database of Microsoft-integratie.

- Standaard resultatenregistratie: vraag uitsluitend de laatste vier cijfers van het studentnummer (precies vier ASCII-cijfers als **tekst**, inclusief voorloopnullen) en het laptopnummer (positief geheel getal). Vraag nooit het volledige studentnummer voor deze koppeling en stuur geen naam, klas of andere identificerende gegevens naar de resultaten-API of Excel.
- Voor een certificaat mag een oefening aan het begin de naam en klas vragen. Gebruik beide uitsluitend tijdelijk in het browsergeheugen om het certificaat/een PDF lokaal in de browser te genereren. Verstuur deze velden niet naar de VPS, Microsoft 365-resultatenkoppeling, externe PDF-diensten of analytics; bewaar ze niet in browseropslag of serverlogs. De student kan het certificaat zelf downloaden of opslaan. Maak een certificaat niet afhankelijk van het succesvol versturen van naam of klas.
- De vier cijfers en het laptopnummer zijn mogelijk herleidbaar, niet altijd uniek en geen authenticatiebewijs. Gebruik passende toegangscontrole voor verifieerbare toetsresultaten. De huidige Digiles-beheerder koos bewust voor laagdrempelige, niet-geauthenticeerde oefenregistratie (geen lescode); buitenstaanders kunnen daardoor geldige ogende scores indienen. Dit is geen beveiligde toetsomgeving. Voeg desgevraagd een centrale lescode of schoolauthenticatie toe; maak die keuze per school expliciet.
- Gebruik een stabiele, unieke oefening-ID en een unieke poging-ID. Voeg bij iedere nieuwe oefening met resultatenregistratie de oefening-ID toe aan `results-registry/exercises.json` in dezelfde commit. De private relay leest dit niet-geheime register automatisch bij ieder verzoek via een read-only bind mount; de PHP-gebruiker kan het geheime configuratiebestand niet lezen. Pas de secretconfiguratie niet per oefening aan. Geef per afgeronde oefening de relevante score, maximale score, fouten, duur en eventueel voltooiingsstatus door. Gebruik de server voor de ontvangsttijd en valideer invoer.
- Maak de gebruiker duidelijk of het resultaat is bevestigd, in behandeling of niet verzonden. Een HTTP 202 betekent alleen dat het verzoek is geaccepteerd, niet dat de gegevens daadwerkelijk in Excel of een List zijn opgeslagen. Bouw geen schijnbevestiging.
- Voorkom dubbele inzendingen waar mogelijk. Houd rekening met netwerkproblemen en dubbele klikken. Resultaten die niet verzonden zijn mogen alleen tijdelijk in het geheugen blijven; maak geen permanente wachtrij op de VPS of in de browser.
- Scores die alleen in de browser worden berekend zijn door de gebruiker te beïnvloeden; presenteer die niet als betrouwbaar beveiligde toetsresultaten.

## 3. Centrale Microsoft 365-integratie

Geïnstalleerde architectuur (20 december 2026; productie op digiles.eu is actief):

```text
Oefening (HTML/JavaScript)
    -> Digiles PHP-resultatenendpoint op dezelfde website (HTTPS)
    -> private systemd-relay via Unix-socket (afzonderlijke service-identiteit)
    -> Power Automate (server-to-server HTTPS)
    -> Microsoft Lists / SharePoint of Excel Online in het schoolaccount
```

Gedeelde interface, geïnstalleerd op de VPS en in deze repository. De Microsoft-bestemming is getest met fictieve gegevens en na uitdrukkelijke toestemming actief:

- `/js/digiles-results.js`: herbruikbare JavaScript-client zonder geheimen.
- `/api/results.php`: gedeeld PHP-endpoint voor validatie en beveiligde doorgifte.
- De huidige bestemming is `Digiles-resultaten.xlsx` (OneDrive voor Bedrijven), tabel `Tabel1`, flow `Digiles - resultaten naar Excel`. Voor een andere installatie: gebruik een eigen, goedgekeurde Excel-tabel of Microsoft List/SharePoint.

Voorbeeld van het geïmplementeerde contract (uitsluitend fictieve gegevens):

```js
await DigilesResults.submit({
  exerciseId: "kaasjacht",
  attemptId: crypto.randomUUID(),
  studentNumberLast4: "0042",
  laptopNumber: 7,
  score: 95,
  maxScore: 100,
  mistakes: 2,
  durationSeconds: 45
});
```

- Controleer bij iedere integratiewijziging of de gedeelde client, het endpoint en de ontvangende flow al bestaan en overeenkomen. Hergebruik de werkelijke interface; pas dit document aan als de definitieve interface afwijkt.
- De volledige route PHP → private Unix-socketrelay → Microsoft 365 → Excel is getest. Na het hernoemen van het bestand naar `Digiles-resultaten.xlsx` en verwijderen van de testguard is de eindtest ook geslaagd (HTTP 202, flow-run Succeeded, fictieve rij met `0007` en laptop 12 daadwerkelijk in Excel). Productie is daarna ingeschakeld. De flow heeft Secure inputs/outputs waar beschikbaar; Excel is niet gedeeld. De VPS valideert strikt, beperkt verzoekgrootte en frequentie en bewaart geen leerlingresultaten. De beheerder heeft de resterende risico's van anonieme oefeninzendingen aanvaard. Zie `scripts/digiles-results.md`.
- Gebruik alleen de daadwerkelijk beschikbare licenties, connectoren en machtigingen van het schoolaccount. Omzeil geen DLP-, tenant-, authenticatie- of licentiebeperkingen. Gebruik een webhook met instelling Anyone uitsluitend indien schoolbeleid en risico's dat toestaan; de volledige webhook-URL is een geheim en de webhook biedt op zichzelf geen betrouwbare identificatie van een student.
- Valideer server-side alle gegevens, typen, lengtes en toegestane oefening-ID's; beperk verzoekgrootte en frequentie en bescherm tegen misbruik, vervalsing, replay en waar toepasselijk CSRF. Gebruik passende toegangscontrole voor betrouwbare toetsen; CORS, Origin, registratielijst en een verborgen URL zijn geen authenticatie. Zonder lescode is uitsluitend laagdrempelige, niet-verifieerbare oefenregistratie toegestaan na expliciete toestemming van de beheerder. Controleer TLS-certificaten, beperk uitgaande bestemmingen tot vooraf geconfigureerde Microsoft-endpoints en stel time-outs in.
- Vraag expliciete toestemming voordat een werkelijke flow wordt aangezet, er echte gegevens worden opgeslagen of een productie-integratie wordt geactiveerd. Controleer eerst of de verwerking en bestemming binnen het schoolbeleid zijn toegestaan.

## 4. Secrets en serverconfiguratie

Digiles.eu draait op een VPS met Nginx en PHP; deze repository is openbaar. Sla nooit echte API-sleutels, wachtwoorden, bearer-tokens, client secrets, ondertekende URL's of volledige webhook-URL's op in de repository.

- Bewaar geheimen uitsluitend server-side, buiten de publieke Nginx-documentroot en buiten iedere Git-checkout. Gebruik per dienst en zo nodig per website afzonderlijke, minimaal bevoegde credentials. De afgeschermde map `/etc/digiles/secrets/` is op de VPS aangemaakt (root-only). Microsoft-configuratie staat in `microsoft365.json` (0600), geladen door systemd Credentials voor de aparte relayservice. De gedeelde PHP-FPM-gebruiker heeft aantoonbaar geen leesrechten. Gebruik `/usr/local/sbin/digiles-configure-m365` in de serverterminal voor onzichtbare invoer; deze helper laat verzending altijd uit. Voor andere diensten: richt een afzonderlijke, minimaal bevoegde integratie in zonder de gedeelde PHP-gebruiker toegang tot alle secrets te geven.
- Zorg dat alleen de beheerder en de afzonderlijke relayservice toegang tot de Microsoft-webhook hebben; PHP-FPM mag uitsluitend met de Unix-socket communiceren; gebruik geen wereldleesbare rechten. Controleer ook PHP open_basedir, deployment en Nginx-configuratie voordat een locatie wordt gekozen. Geef andere websites op dezelfde VPS geen onnodige toegang.
- Lees geheimen alleen vanuit de serverconfiguratie. Geef nooit geheimen door aan HTML, JavaScript, CSS, browseropslag, URL-parameters, foutmeldingen, responses, logs, screenshots, chatberichten of GitHub.
- Gebruik veilige configuratienamen, bijvoorbeeld `DIGILES_M365_WEBHOOK_URL`. Een eventueel `.env.example` bevat uitsluitend placeholders; echte configuratiebestanden en lokale secrets horen in passende ignore-regels én buiten de webroot. Een .gitignore alleen is geen beveiliging.
- Laat de beheerder ontbrekende geheimen rechtstreeks op de VPS instellen via een veilige methode, zonder deze in de chat, shellgeschiedenis of openbaar gedeelde instructies te plaatsen. Toon of lees geheime waarden niet uit in de chat; rapporteer alleen of de configuratie aanwezig is.
- Bij ontbrekende configuratie: geef een neutrale foutmelding, gebruik geen hardcoded fallback en doe geen echte verzending. Bij mogelijke blootstelling: stop de verwerking en meld dat het betreffende geheim vervangen of ingetrokken moet worden, zonder de waarde te herhalen.

## 5. Privacy: geen permanente studentgegevens op de VPS

- Verwerk leerlinggegevens op de VPS uitsluitend tijdelijk voor validatie en onmiddellijke doorgifte naar de goedgekeurde Microsoft 365-bestemming.
- Geen leerlinggegevens in lokale databases, bestanden, CSV's, caches, persistente sessies, tijdelijke uploadbestanden, permanente queues, back-ups, e-mailspools, Nginx/PHP-access- of errorlogs, analytics, debug-output of URL-querystrings. Controleer ook de feitelijke serverinstellingen en foutpaden.
- Bewaar leerlinggegevens evenmin permanent in localStorage, IndexedDB, cookies of vergelijkbare browseropslag. Gebruik tijdelijke browserstate waar nodig. Deel studentgegevens nooit met ongerelateerde diensten.
- Gebruik HTTPS voor alle gegevensoverdracht. Log alleen minimale technische, niet tot studenten herleidbare statusinformatie. Beperk toegang tot de resultaten in Microsoft 365 tot bevoegde personen.
- Beschouw de laatste vier cijfers, het laptopnummer en de combinatie daarvan als mogelijk herleidbare persoonsgegevens. Beperk gegevens tot wat nodig is. Technische beschikbaarheid van een connector is geen bewijs dat een verwerking is toegestaan.

## 6. Werkwijze en controle

- Test alleen met fictieve gegevens, bijvoorbeeld studentnummer-laatste-vier `0042` en laptop 7; gebruik een nieuwe UUID als poging-ID. Gebruik geen echte leerlingrecords in testbestanden, screenshots, commits, chat of meldingen.
- Controleer bij een integratie aparte tests voor geldige en ongeldige invoer, ontbrekende configuratie, geweigerde toegang, fouten, time-outs en dubbele inzendingen. Controleer in Microsoft 365 of de fictieve rij werkelijk op de beoogde bestemming is verschenen; verwar acceptatie niet met opslag.
- Gebruik voor geautomatiseerde tests bij voorkeur mocks, zodat tests niet onbedoeld echte flows activeren of gegevens opslaan.
- Vraag toestemming vóór een daadwerkelijke testverzending die een flow activeert of gegevens opslaat. Installeer geen productieconfiguratie of secrets zonder toestemming.
- Werk gericht; wijzig geen ongerelateerde bestanden. Test de bestaande websitefunctionaliteit bij wijzigingen. Vermeld in de oplevering wat gebouwd, getest en nog niet bevestigd is, welke serverconfiguratie nodig is en of deployment gevolgen heeft.
- Als een vereiste koppeling nog ontbreekt of niet veilig en volgens schoolbeleid gerealiseerd kan worden, meld dat expliciet. Kies in overleg een toegestaan alternatief; beloof geen werking die niet is bewezen.


## 7. AI-installatie-instructies voor andere scholen (Microsoft 365 + VPS)

Deze sectie is een werkinstructie voor een agent die Digiles op een **andere school of eigen server** installeert. Vraag naar de toegestane gegevens, eigen domeinnaam, webroot, serverbeheersysteem en Microsoft 365-schoolaccount. Hergebruik nooit het account, Excel-bestand, webhook, token, serverconfiguratie of andere geheimen van een bestaande schoolinstallatie. Iedere school moet een eigen bestemming, eigen flow, eigen webhook en eigen geïsoleerde serverconfiguratie krijgen. Werk de domein- en padinstellingen van de scripts expliciet bij voor de nieuwe installatie (zie hieronder). Laat verzending standaard uit en vraag expliciete toestemming vóór een fictieve test/activering/opslag.

### 7.1 Onderzoek het echte schoolaccount

1. Open in het schoolaccount Power Automate en inspecteer de werkelijke licenties, beschikbare triggers, connectoren, verbindingen, eigen OneDrive/SharePoint-rechten en eventuele DLP/tenantbeperkingen. Rapporteer geobserveerde mogelijkheden, niet alleen algemene Microsoft-documentatie.
2. Onderzoek of 'When an HTTP request is received' beschikbaar en gelicentieerd is, en of deze de noodzakelijke server-to-server-authenticatie toestaat. Gebruik geen Premium-trial of extra machtiging zonder toestemming. Als dit niet mogelijk is, zoek in de accountomgeving naar Microsoft Teams-trigger 'When a Teams webhook request is received'. Deze trigger in combinatie met Excel Online (Business) werkte op de oorspronkelijke school. Dit bewijst niet dat dit bij iedere school kan of onder iedere licentie is toegestaan.
3. Bespreek de authenticatiekeuze. Authenticeer via de tenant als de school dit ondersteunt. Gebruik 'Anyone' alleen met expliciete toestemming, indien het schoolbeleid dit toestaat: de ondertekende URL is een geheim, géén leerlingauthenticatie. Een publiek inzendendpoint kan vervalste scores krijgen. Beveilig reguliere toetsen met passende authenticatie; anonieme oefenregistratie vereist expliciet akkoord met het resterende risico. Stop bij verboden connectoren of beleid; omzeil niets.
4. Als Excel niet beschikbaar/toegestaan is, onderzoek Lists/SharePoint 'Create item' met de werkelijke eigen rechten; configureer dan passende velden en toestemming. Geen opslag op de VPS als tijdelijke fallback.

### 7.2 Excel in OneDrive voor Bedrijven maken

Maak in het eigen schoolaccount een nieuw bestand `Digiles-resultaten.xlsx` in Mijn bestanden. Maak een Excel-tabel (Invoegen → Tabel, 'Mijn tabel bevat kopteksten') met naam `Tabel1`. Kolommen en typen:

| Kolom | Bronveld | Type |
| --- | --- | --- |
| PogingID | attemptId | tekst (UUID) |
| Oefening | exerciseId | tekst |
| StudentnummerLaatste4 | studentNumberLast4 | **tekst**, behoud voorloopnullen |
| Laptopnummer | laptopNumber | geheel getal |
| Score | score | geheel getal |
| Maximum | maxScore | geheel getal |
| Fouten | mistakes | geheel getal |
| TijdSec | durationSeconds | geheel getal |
| OntvangenUTC | receivedAt | UTC-tijd als ISO 8601 tekst |

Zorg dat geen naam, klas of volledig studentnummer in deze tabel komt. Controleer 'Toegang beheren': alleen bevoegde medewerkers mogen het bestand zien. Laat het niet openbaar delen. Voor bestaande tabellen met oude kolommen: behoud bestaande data en formules; vraag toestemming voor eventueel wissen. De historische kolom `Studentcode` in de oorspronkelijke installatie is geen onderdeel van het nieuwe contract.

### 7.3 Power Automate-flow maken

- Maak een cloudstroom, bijvoorbeeld `Digiles - resultaten naar Excel`, met trigger **When a Teams webhook request is received**. Gebruik uitsluitend een werkelijk beschikbare en door de school toegestane authenticatieoptie. De oorspronkelijke relay stuurt een Teams Adaptive Card; gebruik bij een andere trigger de body die bij die trigger past.
- Voeg **Data Operations → Parse JSON** toe (actie intern `Parse_JSON`). Voor de Teams-trigger: zet Content via fx (Expression) op:
  `json(triggerBody()?['attachments']?[0]?['content']?['body']?[0]?['text'])`
- Gebruik het JSON-schema hieronder als schema (types, alle negen velden verplicht, geen extra velden). Geen `pattern`/`patternProperties` in Parse JSON: in de oorspronkelijke schoolomgeving weigerde Microsoft dit bij gebruik van een OpenApiConnection. De VPS valideert de patronen, ranges en toegestane oefening server-side.
```json
{
  "type": "object",
  "properties": {
    "exerciseId": {
      "type": "string"
    },
    "attemptId": {
      "type": "string"
    },
    "studentNumberLast4": {
      "type": "string"
    },
    "laptopNumber": {
      "type": "integer"
    },
    "score": {
      "type": "integer"
    },
    "maxScore": {
      "type": "integer"
    },
    "mistakes": {
      "type": "integer"
    },
    "durationSeconds": {
      "type": "integer"
    },
    "receivedAt": {
      "type": "string"
    }
  },
  "required": [
    "exerciseId",
    "attemptId",
    "studentNumberLast4",
    "laptopNumber",
    "score",
    "maxScore",
    "mistakes",
    "durationSeconds",
    "receivedAt"
  ],
  "additionalProperties": false
}
```
- Voeg **Excel Online (Business) → Add a row into a table** toe. Kies Location = OneDrive for Business, Document Library = Documenten (of lokale naam), selecteer het eigen bestand en Tabel1. Koppel elk veld volgens bovenstaande tabel aan dynamische content van Parse JSON, bijvoorbeeld `body('Parse_JSON')?['studentNumberLast4']`; gebruik geen vaste voorbeeldwaarden. Behoud Excel-formules.
- Zet bij trigger en Excel-actie Secure inputs en Secure outputs aan waar beschikbaar; bij Parse JSON Secure inputs (de interface gaf aan dat dit ook outputs beveiligt). Controleer foutmeldingen en Flow checker. Beperk inzage in uitvoergeschiedenis.
- Sla op en laat de flow uit totdat toestemming voor een gecontroleerde test is gegeven. Kopieer de webhook-URL uitsluitend naar de afgeschermde serverconfiguratie, zonder deze in de chat, screenshots, Git, browsercode of logs te tonen. De eigenaar kan de URL rechtstreeks invoeren via een onzichtbare, lokale terminalprompt. Waarschuwing HTTP 202 betekent alleen acceptatie: controleer altijd de run én de rij.

### 7.4 VPS installeren (aaPanel of generiek Nginx/PHP/systemd)

Gebruik de bestaande `api/results.php`, `js/digiles-results.js`, `results-registry/exercises.json`, `scripts/digiles-results-relay.py` en `scripts/digiles-results.service`. Lees [de uitgebreide installatiehandleiding](scripts/digiles-results.md) voor de concrete root-only configuratie, service-installatie, aaPanel-vhost-include en het algemene equivalent. Voer geen root-code direct vanuit een door PHP of leerlingen schrijfbare webroot uit.

1. In aaPanel: configureer de eigen website met HTTPS, Nginx, een ondersteunde PHP-versie met cURL (de geteste school gebruikt PHP 8.4). Controleer PHP-FPM-gebruiker/groep, webroot, PHP-cURL en open_basedir. aaPanel heeft vaak `/www/wwwroot/<eigen-domein>`, gebruiker/groep `www` en een PHP-FPM-socket onder `/tmp/`; ontdek werkelijke waarden. Gebruik Website → domein → Config of bestaande per-site Nginx-include. Geen aaPanel? Inspecteer de eigen Nginx siteconfiguratie en php-fpm-pool; typische Linux-paden kunnen anders zijn. Maak een aparte per-site PHP-FPM-groep waar mogelijk.
2. Pas site-specifieke waarden van de repo aan voor de eigen host: in PHP de exacte toegestane HTTPS-Origin, in de Python-relay de groep met socketrecht en in het systemd unit de webroot/registry bind mount en diezelfde groep. Houd PHP, relay en systemd socketpad gelijk. Bij meerdere installaties op één server: afzonderlijke service-identiteit, socketmap, credentialbestand, registry en PHP-groep; geen gedeelde webhook of global credential.
3. Plaats de root-owned relaycode in `/opt/digiles-results/relay.py` en het aangepaste unitbestand in `/etc/systemd/system/`. De private map `/etc/digiles/secrets/` is 0700, het JSON-credentialbestand root:root 0600 met `enabled:false`. Laad dit uitsluitend in de aparte service via `LoadCredential`. PHP mag het bestand niet lezen. Laat de eigenaar onzichtbaar de echte webhook rechtstreeks instellen; commando's in de handleiding tonen geen geheimen.
4. Voeg voor het resultatenendpoint een **exacte** Nginx-locatie toe: limiet 4 KiB, bodybuffer 8 KiB, tijdelijke verwerking in RAM, niet loggen in de normale site-/analyticslogs, doorsturen naar de werkelijke php-fpm-socket. Weiger path-info varianten. Controleer WAF, PHP-, reverse proxy- en analyticsloginstellingen; zet geen schoolbeveiliging uit en neem bij incompatibiliteit geen echte gegevens in. Test met `nginx -t`, reload alleen na succesvolle controle. Zie de concrete aaPanel-snippet in de handleiding.
5. Activeer de systemd-service, maar laat de instelling `enabled:false`; controleer service/socket, bestandsrechten, TLS, PHP-syntaxis, GET 405, ongeldige POST, te grote body 413 en POST 503 zolang verzending uitstaat. De registry moet root-owned, niet schrijfbaar voor de webserver en geldig JSON zijn.
6. Vraag expliciete toestemming voor een **enkele fictieve** end-to-endtest. Schakel tijdelijk alleen de vooraf afgesproken fictieve payload in (bijvoorbeeld guard in relay of afgeschermde testomgeving); start de flow, verzend via de echte HTTPS/PHP-route, controleer HTTP-status, runhistorie (Succeeded) én de daadwerkelijke rij in het nieuwe Excelbestand inclusief voorloopnullen. Zet de relay weer uit. Test ongeldige/extra velden, ongeregistreerde oefening, netwerkfout en dubbele inzendingen zonder echte gegevens. Bij HTTP 429: wacht op de Microsoft-limiet, niet herhaaldelijk bestoken en geen licentie-/quotabeperkingen omzeilen.
7. Alleen na schoolbeleidcheck, privacycontrole, geslaagde ketentest en toestemming: configureer de productieflow zonder testguard, zet de server-credentialinstelling atomair op `enabled:true`, herstart de aparte relay, bevestig actieve flow en service. Houd bij echte gebruikssituaties rekening met misbruik, Excel-concurrentie/quotabeperkingen, onzekere aflevering en ontbrekende unieke leerlingidentiteit.
8. Voor elke nieuwe oefening: registreer ID, laad dezelfde JavaScript-client, gebruik uitsluitend de afgesproken velden en hergebruik één poging-UUID bij een retry. Bouw geen aparte webhook. Een leerling kan het certificaat lokaal downloaden; het lesresultaat gaat los daarvan naar de eigen Microsoft 365-bestemming.

### 7.5 Overdracht aan de beheerder

Vermeld concreet welke licentie/trigger/connectors daadwerkelijk beschikbaar bleken, waar het bestand in OneDrive staat, of de flow en service aan of uit staan, welke fictieve test in Excel gecontroleerd werd, wie toegang heeft, welke beperkingen bestaan en hoe de beheerder verzending direct uitschakelt/een webhook vernieuwt. Verstrek nooit de beveiligde URL of credentials. Documenteer het eigen domein, relevante niet-geheime paden, naam van flow en bestand, en werk deze instructies bij. Als iets niet mogelijk is zonder ICT-machtiging of schoolbeleid te schenden, stop en leg uit welke toegestane alternatieven mogelijk zijn.

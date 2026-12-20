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
- De vier cijfers en het laptopnummer zijn mogelijk herleidbaar, niet altijd uniek en geen authenticatiebewijs. Zorg voor passende toegangscontrole voordat de publieke koppeling wordt ingeschakeld.
- Gebruik een stabiele, unieke oefening-ID en een unieke poging-ID. Voeg bij iedere nieuwe oefening met resultatenregistratie de oefening-ID toe aan `results-registry/exercises.json` in dezelfde commit. De private relay leest dit niet-geheime register automatisch bij ieder verzoek via een read-only bind mount; de PHP-gebruiker kan het geheime configuratiebestand niet lezen. Pas de secretconfiguratie niet per oefening aan. Geef per afgeronde oefening de relevante score, maximale score, fouten, duur en eventueel voltooiingsstatus door. Gebruik de server voor de ontvangsttijd en valideer invoer.
- Maak de gebruiker duidelijk of het resultaat is bevestigd, in behandeling of niet verzonden. Een HTTP 202 betekent alleen dat het verzoek is geaccepteerd, niet dat de gegevens daadwerkelijk in Excel of een List zijn opgeslagen. Bouw geen schijnbevestiging.
- Voorkom dubbele inzendingen waar mogelijk. Houd rekening met netwerkproblemen en dubbele klikken. Resultaten die niet verzonden zijn mogen alleen tijdelijk in het geheugen blijven; maak geen permanente wachtrij op de VPS of in de browser.
- Scores die alleen in de browser worden berekend zijn door de gebruiker te beïnvloeden; presenteer die niet als betrouwbaar beveiligde toetsresultaten.

## 3. Centrale Microsoft 365-integratie

Geïnstalleerde architectuur (20 december 2026; verzending staat uit):

```text
Oefening (HTML/JavaScript)
    -> Digiles PHP-resultatenendpoint op dezelfde website (HTTPS)
    -> private systemd-relay via Unix-socket (afzonderlijke service-identiteit)
    -> Power Automate (server-to-server HTTPS)
    -> Microsoft Lists / SharePoint of Excel Online in het schoolaccount
```

Gedeelde interface, geïnstalleerd op de VPS en in deze repository. De Microsoft-bestemming is nog niet operationeel:

- `/js/digiles-results.js`: herbruikbare JavaScript-client zonder geheimen.
- `/api/results.php`: gedeeld PHP-endpoint voor validatie en beveiligde doorgifte.
- Gebruik bij voorkeur Microsoft Lists / SharePoint indien beschikbaar en toegestaan, anders een goedgekeurde Excel Online-tabel.

Voorbeeld van het geïmplementeerde voorlopige contract (uitsluitend fictieve gegevens):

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
- De eerdere proef met de Teams-webhooktrigger van Power Automate en Excel Online is geslaagd met fictieve gegevens. De proefstroom is daarna uitgezet. De lokale VPS-verbinding van PHP naar de geïsoleerde relay is inmiddels getest (HTTP 503 zoals bedoeld zolang de configuratie uitstaat). Een eenmalige, door de beheerder goedgekeurde fictieve HTTPS-test vanaf de VPS naar de Teams-webhook is geslaagd: alle acht velden zijn daadwerkelijk in `Digiles-testresultaten.xlsx` opgeslagen. De testflow is daarna weer uitgezet en de publieke relay bleef uit. De productieflow, Microsoft List, authenticatie en live doorgifte door de publieke relay zijn nog niet getest. Zie `scripts/digiles-results.md`.
- Gebruik alleen de daadwerkelijk beschikbare licenties, connectoren en machtigingen van het schoolaccount. Omzeil geen DLP-, tenant-, authenticatie- of licentiebeperkingen. Gebruik een webhook met instelling Anyone uitsluitend indien schoolbeleid en risico's dat toestaan; de volledige webhook-URL is een geheim en de webhook biedt op zichzelf geen betrouwbare identificatie van een student.
- Valideer server-side alle gegevens, typen, lengtes en toegestane oefening-ID's; beperk verzoekgrootte en frequentie en bescherm tegen misbruik, vervalsing, replay en waar toepasselijk CSRF. Gebruik passende toegangscontrole; CORS of een verborgen URL is geen authenticatie. Controleer TLS-certificaten, beperk uitgaande bestemmingen tot vooraf geconfigureerde Microsoft-endpoints en stel time-outs in.
- Vraag expliciete toestemming voordat een werkelijke flow wordt aangezet, er echte gegevens worden opgeslagen of een productie-integratie wordt geactiveerd. Controleer eerst of de verwerking en bestemming binnen het schoolbeleid zijn toegestaan.

## 4. Secrets en serverconfiguratie

Digiles.eu draait op een VPS met Nginx en PHP; deze repository is openbaar. Sla nooit echte API-sleutels, wachtwoorden, bearer-tokens, client secrets, ondertekende URL's of volledige webhook-URL's op in de repository.

- Bewaar geheimen uitsluitend server-side, buiten de publieke Nginx-documentroot en buiten iedere Git-checkout. Gebruik per dienst en zo nodig per website afzonderlijke, minimaal bevoegde credentials. De afgeschermde map `/etc/digiles/secrets/` is op de VPS aangemaakt (root-only). Microsoft-configuratie staat in `microsoft365.json` (0600), geladen door systemd Credentials voor de aparte relayservice. De gedeelde PHP-FPM-gebruiker heeft aantoonbaar geen leesrechten. Gebruik `/usr/local/sbin/digiles-configure-m365` in de serverterminal voor onzichtbare invoer; deze helper laat verzending altijd uit. Voor andere diensten: richt een afzonderlijke, minimaal bevoegde integratie in zonder de gedeelde PHP-gebruiker toegang tot alle secrets te geven.
- Zorg dat alleen de beheerder en de benodigde PHP-FPM-service-identiteit toegang hebben; gebruik geen wereldleesbare rechten. Controleer ook PHP open_basedir, deployment en Nginx-configuratie voordat een locatie wordt gekozen. Geef andere websites op dezelfde VPS geen onnodige toegang.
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

- Test alleen met fictieve gegevens, bijvoorbeeld TEST-0001. Gebruik geen echte leerlingrecords in testbestanden, screenshots, commits, chat of meldingen.
- Controleer bij een integratie aparte tests voor geldige en ongeldige invoer, ontbrekende configuratie, geweigerde toegang, fouten, time-outs en dubbele inzendingen. Controleer in Microsoft 365 of de fictieve rij werkelijk op de beoogde bestemming is verschenen; verwar acceptatie niet met opslag.
- Gebruik voor geautomatiseerde tests bij voorkeur mocks, zodat tests niet onbedoeld echte flows activeren of gegevens opslaan.
- Vraag toestemming vóór een daadwerkelijke testverzending die een flow activeert of gegevens opslaat. Installeer geen productieconfiguratie of secrets zonder toestemming.
- Werk gericht; wijzig geen ongerelateerde bestanden. Test de bestaande websitefunctionaliteit bij wijzigingen. Vermeld in de oplevering wat gebouwd, getest en nog niet bevestigd is, welke serverconfiguratie nodig is en of deployment gevolgen heeft.
- Als een vereiste koppeling nog ontbreekt of niet veilig en volgens schoolbeleid gerealiseerd kan worden, meld dat expliciet. Kies in overleg een toegestaan alternatief; beloof geen werking die niet is bewezen.

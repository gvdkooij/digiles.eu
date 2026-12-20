# Digiles resultatenkoppeling

De gedeelde browserclient staat in `/js/digiles-results.js`; het PHP-endpoint in `/api/results.php`. Het PHP-endpoint gebruikt een lokale Unix-socket en bereikt Microsoft nooit rechtstreeks. De private Python-relay draait als een aparte systemd-service, met een root-beheerd configuratiebestand via systemd Credentials.

**Standaard uitgeschakeld.** De technische installatie vormt nog geen toestemming voor leerlinggegevens. Laat de schoolbestemming, gegevensverwerking, toegangscontrole, WAF-/loginstellingen en Power Automate-veldtoewijzing eerst controleren. Voer alleen met expliciete toestemming een fictieve test uit. Een 202 is acceptatie, geen gegarandeerde opslag.

## Configuratie buiten Git en webroot

`/etc/digiles/secrets/microsoft365.json` (root:root, 0600; bovenliggende private map 0700):
```json
{"enabled":false,"webhookUrl":"","allowedExercises":[]}
```

Voer de echte webhook-URL uitsluitend rechtstreeks in op de server met de geïnstalleerde root-only helper `/usr/local/sbin/digiles-configure-m365`. De invoer van de URL is onzichtbaar; de helper bewaart de configuratie atomair met rechten 0600 en laat verzending altijd uitgeschakeld. Plaats geen echte secrets in Git, chat of shellgeschiedenis. Na goedgekeurde configuratie en controles moet de relay worden herstart om de configuratie te laden. Laat enabled op false totdat toestemming is gegeven en relevante beveiliging is gecontroleerd.

Het private servicebestand is `/etc/systemd/system/digiles-results.service`; de root-beheerde uitvoerbare code is `/opt/digiles-results/relay.py`. De repo bevat alleen broncode en het unit-template. Werk de private installatie bewust bij bij wijzigingen; voer nooit root-code rechtstreeks uit vanuit de PHP-schrijfbare webroot.

De Teams-webhook krijgt een Adaptive Card met JSON in de eerste TextBlock. De ontvangende flow moet de velden daaruit parsen en valideren, poging-ID's uniek behandelen en resultaten in een afgeschermde Microsoft List of Excel-tabel opslaan. Test dat de rij echt is opgeslagen. De relay beperkt inzendingen en houdt recente poging-ID's tijdelijk in RAM, maar de publieke site identificeert studenten niet betrouwbaar. Voor productie is passende toegangscontrole noodzakelijk. Het nieuwe contract accepteert alleen vier laatste studentnummercijfers als tekst en een positief geheel laptopnummer als identificatievelden. Naam en klas worden uitsluitend lokaal in tijdelijk browsergeheugen gebruikt om een certificaat te genereren; nooit doorsturen naar de resultaten-API of Excel. De cijfers en het laptopnummer zijn geen authenticatie.

## Installatiecontrole (20 december 2026)

- Service is actief, webhook geconfigureerd, normale verzending uitgeschakeld.
- PHP 8.4 syntax OK; gewone PHP-gebruiker kan het geheime configuratiebestand niet lezen.
- PHP-cURL via Unix-socket: HTTP 503, cURL-foutcode 0; HTTPS-endpoint: HTTP 503; GET: HTTP 405.
- Fictieve tests naar Microsoft uitgevoerd (zie hieronder). Productieauthenticatie, WAF-/logconfiguratie en beleid moeten voor live gebruik afdoende gecontroleerd zijn.

## Client

```js
await DigilesResults.submit({exerciseId:"kaasjacht",attemptId:crypto.randomUUID(),
  studentNumberLast4:"0042",laptopNumber:7,score:95,maxScore:100,mistakes:2,durationSeconds:45});
```

## Oefeningen registreren

Voeg bij een nieuwe resultatenoefening haar unieke ID toe aan `results-registry/exercises.json` in dezelfde GitHub-commit. De private relay leest dit niet-geheime register via een read-only bind mount bij elk verzoek. Het register moet een regulier root-owned bestand zijn dat niet door groep of anderen schrijfbaar is. Ontbrekend of ongeldig register betekent weigering. De oude `allowedExercises`-waarde in de geheime configuratie wordt niet meer gebruikt voor de selectie van oefeningen; de webhook-URL hoeft niet per oefening gewijzigd te worden. Het register is geen authenticatie.

## Werkelijke Microsoft 365-proef

Op 20 december is na toestemming een aparte eenmalige HTTPS-test vanuit de VPS uitgevoerd met een fictieve poging. Microsoft antwoordde HTTP 202; Power Automate-run `Succeeded` na twee seconden. In `Digiles-testresultaten.xlsx` verscheen de rij met acht velden, waaronder TEST-0002, kaasjacht, 87/100, 3 fouten, 39 seconden en UTC-ontvangsttijd. De testflow is uitgezet en de publieke relay bleef disabled. De flow heeft een testguard die alleen de gekozen fictieve poging verwerkt. Voor productie moeten toegangscontrole, beleid en flowvalidatie afzonderlijk worden ingericht. Een live endpoint-naar-M365-test is inmiddels ook succesvol uitgevoerd: zie hieronder.

## Nieuwe identificatievelden (besluit beheerder)

- `studentNumberLast4`: exact vier ASCII-cijfers als tekst; behoud voorloopnullen, bijvoorbeeld de fictieve waarde `0042`. Excel-kolom `StudentnummerLaatste4` als tekst.
- `laptopNumber`: positief geheel getal, technisch toegestaan 1–9999. Excel-kolom `Laptopnummer`.
- Naam en klas uitsluitend lokaal voor certificaatgeneratie. Geen transmissie of blijvende browseropslag. De student kiest zelf waar een lokaal gedownload certificaat wordt bewaard.
- Het oudere testresultaat met `studentCode` blijft historisch bewijs. De Microsoft-testflow en tabel zijn aangepast aan dit contract en de nieuwe kolommen zijn succesvol getest. Geen productieactivatie zonder toegangscontrole, schoolbeleid en toestemming. De laatste vier cijfers en het laptopnummer kunnen samenvallen; ze zijn geen bewezen unieke identiteit.

## Volledige ketentest 20 december 2026

Een tijdelijk afgeschermde test waarbij uitsluitend de vooraf vastgelegde fictieve payload geaccepteerd werd, heeft via het HTTPS-endpoint, PHP, private Unix-socketrelay en Teams-webhook in `Digiles-testresultaten.xlsx` een rij opgeslagen. HTTP 202; Power Automate-run geslaagd in twee seconden. Excel toont `0042` (voorloopnullen behouden), laptop 7, kaasjacht, 87/100, 3 fouten en 39 seconden. De testguard in Power Automate is nog beperkt tot die fictieve poging. Na de test zijn de relay en flow uitgeschakeld; geen echte leerlinggegevens verwerkt. De test is geen bewijs van productieauthenticatie of schoolbeleid.

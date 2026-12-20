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

De Teams-webhook krijgt een Adaptive Card met JSON in de eerste TextBlock. De ontvangende flow moet de velden daaruit parsen en valideren, poging-ID's uniek behandelen en resultaten in een afgeschermde Microsoft List of Excel-tabel opslaan. Test dat de rij echt is opgeslagen. De relay beperkt inzendingen en houdt recente poging-ID's tijdelijk in RAM, maar de publieke site identificeert studenten niet betrouwbaar. Voor productie is passende toegangscontrole noodzakelijk. Geen persoonlijke namen of klasgegevens worden door dit voorlopige contract geaccepteerd.

## Installatiecontrole (20 december 2026)

- Service is actief, maar heeft geen webhook en accepteert geen gegevens voor verzending.
- PHP 8.4 syntax OK; gewone PHP-gebruiker kan het geheime configuratiebestand niet lezen.
- PHP-cURL via Unix-socket: HTTP 503, cURL-foutcode 0; HTTPS-endpoint: HTTP 503; GET: HTTP 405.
- Geen testresultaten naar Microsoft verzonden. De definitieve flow, studentauthenticatie en opslag moeten nog goedgekeurd en getest worden. Verifieer ook de WAF- en logconfiguratie voor daadwerkelijk gebruik.

## Client

```js
await DigilesResults.submit({exerciseId:"kaasjacht",attemptId:crypto.randomUUID(),
  studentCode:"TEST-0001",score:95,maxScore:100,mistakes:2,durationSeconds:45});
```

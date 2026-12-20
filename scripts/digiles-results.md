# Digiles resultatenkoppeling — installatie- en beheerhandleiding

Lees ook [AGENTS.md](../AGENTS.md), met de volledige Microsoft 365-/Power Automate-wijze, Excel-kolommen, het JSON-schema, privacyregels en agentinstructies. Deze handleiding is bedoeld voor installaties op een eigen schoolaccount en eigen VPS. De huidige Digiles-installatie is op 20 december 2026 fictief end-to-end getest en met toestemming in productie genomen. **Nieuwe installaties beginnen altijd uitgeschakeld.** De technische mogelijkheid vormt geen toestemming om persoonsgegevens te verwerken.

## 1. Architectuur en gegevenscontract

```text
Oefening in browser → HTTPS POST /api/results.php → private Unix-socket
→ root-beheerde Python/systemd-relay → Teams-webhook Power Automate
→ Parse JSON → Excel Online (Business), eigen school-OneDrive
```

- `js/digiles-results.js`: browserclient, expliciete allowlist, geen secrets, geen permanente studentgegevens.
- `api/results.php`: gedeeld PHP-endpoint, geeft alleen neutrale status terug; gebruikt cURL naar lokale socket.
- `results-registry/exercises.json`: root-owned bestand met toegestane oefening-ID's, read-only bind mount voor relay. Herlaadt per request.
- `scripts/digiles-results-relay.py`: valideert exact acht clientvelden, voegt ontvangen UTC-tijd toe, verzendt via TLS met time-out naar een toegestane Microsoft-host. Geen redirects, geen permanente queue, geen fouttrace met geheime URL.
- `scripts/digiles-results.service`: systemd-template met DynamicUser, credentials en beperkte toegang tot de webroot.

Voorbeeld met uitsluitend fictieve gegevens:

```js
await DigilesResults.submit({exerciseId:"kaasjacht",attemptId:crypto.randomUUID(),
  studentNumberLast4:"0042",laptopNumber:7,score:95,maxScore:100,mistakes:2,durationSeconds:45});
```

Naam en klas ten behoeve van een certificaat uitsluitend tijdelijk in het browsergeheugen gebruiken. Geen volledige studentnummers. De laatste vier cijfers en het laptopnummer zijn mogelijk herleidbaar, niet altijd uniek en geen authenticatiebewijs. Geen permanente opslag van studentgegevens in browser of VPS.

De relay verpakt de JSON-output met `receivedAt` in een Adaptive Card:

```json
{
  "type": "message",
  "attachments": [{
    "contentType": "application/vnd.microsoft.card.adaptive",
    "contentUrl": null,
    "content": {
      "type": "AdaptiveCard",
      "version": "1.2",
      "body": [{
        "type": "TextBlock",
        "text": "{\"exerciseId\":\"kaasjacht\",\"attemptId\":\"9cf32801-138b-4ab7-a12d-595e224e1bf0\",\"studentNumberLast4\":\"0042\",\"laptopNumber\":7,\"score\":95,\"maxScore\":100,\"mistakes\":2,\"durationSeconds\":45,\"receivedAt\":\"2026-12-20T12:00:00Z\"}"
      }]
    }
  }]
}
```

Power Automate Teams-trigger: Content van Parse JSON via fx =
`json(triggerBody()?['attachments']?[0]?['content']?['body']?[0]?['text'])`.
Gebruik tabel `Tabel1` van `Digiles-resultaten.xlsx` in eigen OneDrive. Zie AGENTS.md voor schema en negen kolomtoewijzingen. Microsoft wees `pattern` in deze Parse JSON-actie af; de server valideert regex en waardebereiken, de flow controleert typen en verplichte velden. Veilige invoer/uitvoer in de uitvoergeschiedenis inschakelen. Als schoolbeleid of licentie deze trigger niet toestaat: stop of onderzoek een toegestane route, bijvoorbeeld Lists/SharePoint.

## 2. Bestaande VPS en schoolomgeving inventariseren

- Verifieer eerst tenant, rechten, beleid en kosten/connectoren in het echte schoolaccount. Gebruik geen bestaande Digiles-webhook van een andere school. Verifieer dat de ontvanger uitsluitend het eigen schoolaccount is.
- Zorg voor Linux met systemd (met ondersteuning voor `DynamicUser` en `LoadCredential`), Python 3 (standaardbibliotheek), Nginx, PHP-FPM met cURL, DNS en werkend HTTPS-certificaat. Controleer beschikbare versies, FPM-socket, gebruiker/groep, Nginx-root en siteconfiguratie; installeer ontbrekende onderdelen alleen met toestemming.
- Bij **aaPanel**: Website → selecteer eigen website → controleer PHP-versie, SSL en Config. Gebruik uitsluitend bekende beheerrechten voor Terminal; de geteste omgeving heeft PHP 8.4 en de Nginx-vhost onder `/www/server/panel/vhost/nginx/`. PHP-FPM draait met groep `www` en de socket is `/tmp/php-cgi-84.sock`. Dit zijn voorbeelden, geen universele aaPanel-instellingen.
- Bij **regulier Linux/Nginx**: vind de Nginx-vhost via de beheerconfiguratie (bijvoorbeeld `/etc/nginx/sites-available/` en `sites-enabled/` of `conf.d/`), en de php-fpm-poolconfiguratie voor het domein. Ubuntu/Debian gebruikt vaak `www-data`, en een socket onder `/run/php/`; verifieer de concrete pool. Op andere distributies of managed hosting kunnen paden/gebruikers verschillen. Zonder root/systemd: niet blind dit isolatiemodel installeren; kies met beheerder een equivalent afgeschermd proces of een toegestane andere hostingoplossing.

## 3. Site-specifieke aanpassingen (zonder secrets)

De repo bevat standaard de waarden van de oorspronkelijk geteste broninstallatie. Pas ze op een andere school **bewust en consistent** aan alvorens te deployen:

| Onderdeel | Wat aan eigen installatie aanpassen |
| --- | --- |
| `api/results.php` | `HTTP_ORIGIN`: exacte eigen HTTPS-domein, geen wildcard. `CURLOPT_UNIX_SOCKET_PATH` indien eigen socketpad vereist. |
| `scripts/digiles-results-relay.py` | `grp.getgrnam("www")`: echte site-specifieke PHP-FPM-groep. `SOCKET` en `REGISTRY` indien gescheiden installatiepaden. Host-allowlist voor Microsoft strikt behouden; verifieer eigen officiële Microsoft-endpoint, nooit willekeurige externe hosts toelaten. |
| `scripts/digiles-results.service` | `SupplementaryGroups` dezelfde groep; `RuntimeDirectory`, `LoadCredential`, `ExecStart`, `BindReadOnlyPaths`, `InaccessiblePaths` afstemmen op de lokale directorystructuur. Webroot niet schrijfbaar voor de relay; alleen registry als read-only mount. |
| `results-registry/exercises.json` | Registreer alleen de eigen oefeningen, stabiele ID's. Geen secrets of gegevens. |

Per school een eigen, minimaal bevoegde service. Als meerdere scholen of sites één VPS delen: afzonderlijke groepen, PHP-FPM-pools, runtime-socketdirectories, credentialpaden, services en registries. De oorspronkelijke aaPanel-host gebruikt een gedeelde PHP-FPM-groep; die groep kan de Microsoft-webhook niet lezen maar leden met sockettoegang kunnen wel resultaten inzenden. Voor sterke site-isolatie een eigen PHP-FPM-groep gebruiken. Gebruik nooit de webhook of resultaten van een ander account.

## 4. Root-only relay en systemd installeren

Voorbeeld op de oorspronkelijk geteste directorystructuur. Begin in een gecontroleerde checkout van de repo, inspecteer de broncode en het unitbestand, pas ze aan volgens paragraaf 3. Pas de volgende commando's alleen toe op een **nieuwe** installatie; overschrijf bestaande services/configuratie niet zonder bevestiging. Gebruik `sudo` waar vereist (aaPanel Terminal kan al root zijn).

```sh
# Private directory: alleen beheerder; code nooit uitvoeren uit een PHP-schrijfbare webroot.
sudo install -d -o root -g root -m 0755 /opt/digiles-results
sudo install -d -o root -g root -m 0700 /etc/digiles/secrets
sudo install -o root -g root -m 0644 scripts/digiles-results-relay.py /opt/digiles-results/relay.py
sudo install -o root -g root -m 0644 scripts/digiles-results.service /etc/systemd/system/digiles-results.service
# Controleer dat de juiste registry op het werkelijke webroot-pad staat.
# Alleen voor het oorspronkelijke aaPanel-pad (aanpassen voor eigen installatie):
sudo chown root:root /www/wwwroot/digiles.eu/results-registry/exercises.json
sudo chmod 0644 /www/wwwroot/digiles.eu/results-registry/exercises.json
```

De service-template beperkt het bestandssysteem, gebruikt een dynamische eigen procesidentiteit, bind-mount het register als read-only en maakt een socket waarvan alleen de relay en de juiste PHP-groep gebruik mogen maken. Controleer dat de registry na deployment root-owned en niet door groep/anderen wijzigbaar blijft; Git-updates/deployscripts kunnen de eigenaar wijzigen. Controleer PHP `open_basedir`, cURL en de socketmachtiging in de echte FPM-pool; `php -l api/results.php` (juiste PHP-binary, bij aaPanel vaak `/www/server/php/84/bin/php`).

### 4.1 Geheime webhook veilig invoeren

Op de oorspronkelijke VPS is `/usr/local/sbin/digiles-configure-m365` geïnstalleerd: root-only invoerhelper, onzichtbare invoer, atomair schrijven en verzending altijd uit. Andere schoolinstallaties moeten zelf hun **eigen** secret instellen. Gebruik de helper indien lokaal geverifieerd; als deze ontbreekt kan de beheerder rechtstreeks de volgende root-only code uitvoeren. De invoer is onzichtbaar; er wordt geen webhook afgedrukt of in commando-/shellgeschiedenis opgeslagen. Gebruik geen `cat` van de configuratie, en plak geen echte URL in een chat of code.

```sh
sudo python3 - <<'PY'
import getpass, json, os, pathlib, tempfile, urllib.parse
p = pathlib.Path("/etc/digiles/secrets/microsoft365.json")
if p.exists():
    raise SystemExit("Bestaande configuratie: vraag eerst toestemming voor vervanging.")
if p.parent.stat().st_uid != 0 or (p.parent.stat().st_mode & 0o777) != 0o700:
    raise SystemExit("De geheime map moet root-only 0700 zijn.")
url = getpass.getpass("Plak de eigen Microsoft-webhook-URL (onzichtbaar): ").strip()
try:
    u = urllib.parse.urlsplit(url)
    valid = (u.scheme == "https" and
             (u.hostname or "").endswith((".api.powerplatform.com", ".logic.azure.com")) and
             u.port in (None, 443) and not u.username and not u.password and
             not u.fragment and bool(u.path and u.query))
except ValueError:
    valid = False
if not valid:
    raise SystemExit("URL afgewezen: controleer officiële Microsoft-bestemming, HTTPS en volledige ondertekening.")
fd, tmp = tempfile.mkstemp(prefix=".m365-", dir=p.parent)
try:
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump({"enabled": False, "webhookUrl": url}, f)
        f.flush()
        os.fsync(f.fileno())
    os.chmod(tmp, 0o600)
    os.replace(tmp, p)
finally:
    if os.path.exists(tmp):
        os.unlink(tmp)
print("Microsoft-configuratie aanwezig; verzending UIT.")
PY
sudo systemctl daemon-reload
sudo systemctl enable --now digiles-results.service
sudo systemctl is-active digiles-results.service
```

Het verwachte configuratieformaat is uitsluitend ter illustratie:
```json
{"enabled":false,"webhookUrl":""}
```
De URL wordt door systemd `LoadCredential` ingelezen. Controleer `stat` (root:root 0600; private map 0700) en bevestig dat PHP-FPM-gebruiker het bestand niet kan lezen (bijv. `sudo -u www test ! -r /etc/digiles/secrets/microsoft365.json` in de aaPanel-omgeving). Controleer service en socket zonder de credential te tonen. Voor rotatie: eerst verzending deactiveren; nieuwe URL alleen via onzichtbare invoer / geverifieerde helper, herstart na toestemming en opnieuw fictief testen. Bij vermoeden van lek: stel de stroom uit, vervang of trek de URL in binnen Microsoft 365.

## 5. Nginx voor privacy en begrensde verzoeken

De geteste aaPanel-installatie heeft in de eigen serverblock een include:
`/www/server/panel/vhost/nginx/extension/digiles.eu/*.conf`.
Daar is een eigen bestand `digiles-results.conf` geplaatst; beperk de wijziging tot deze route. Op andere aaPanel-versies kan de locatie verschillen; inspecteer het echte serverblock. Als die include niet bestaat, plaats de volgende locatie binnen het eigen domein-serverblock via aaPanel Website → Config, niet op http/global-niveau. Controleer dat Nginx-reloads door aaPanel/Git-deployment de wijziging behouden.

```nginx
# Voorbeeld aaPanel PHP 8.4: de socket moet overeenkomen met de echte PHP-FPM-pool.
location = /api/results.php {
    client_max_body_size 4k;
    client_body_buffer_size 8k;
    client_body_in_single_buffer on;
    client_body_timeout 10s;
    fastcgi_request_buffering on;
    # Geen per-inzendingmetadata in gewone site- en analytics-accesslogs.
    access_log off;
    try_files $uri =404;
    fastcgi_pass unix:/tmp/php-cgi-84.sock;
    fastcgi_index index.php;
    include fastcgi.conf;
    include pathinfo.conf;
}
# Voorkom verwerking via PHP PATH_INFO-alternatieven.
location ^~ /api/results.php/ {
    access_log off;
    return 404;
}
```

Bij **generieke Nginx/PHP-FPM** pas je de socket en include aan volgens de eigen bestaande PHP-configuratie; bijvoorbeeld als de eigen pool daadwerkelijk op `/run/php/php8.4-fpm.sock` luistert en de distro een `fastcgi.conf` heeft:

```nginx
location = /api/results.php {
    client_max_body_size 4k;
    client_body_buffer_size 8k;
    client_body_in_single_buffer on;
    client_body_timeout 10s;
    fastcgi_request_buffering on;
    access_log off;
    try_files $uri =404;
    include fastcgi.conf;
    fastcgi_pass unix:/run/php/php8.4-fpm.sock;
}
location ^~ /api/results.php/ {
    access_log off;
    return 404;
}
```

Controleer dat de FastCGI-config het correcte `SCRIPT_FILENAME` en HTTPS doorgeeft. Gebruik de werkelijk geïnstalleerde config: sommige distros hebben `fastcgi_params` en vereisen expliciete SCRIPT_FILENAME, andere gebruiken snippets. Kopieer niet blind de voorbeeldsocket. Verzwak geen TLS, WAF of schoolbeveiliging: controleer of reverse proxy, WAF, PHP/FPM, debug-, fout- en analyticslagen de requestbody/headers bewaren. Registreer geen persoonsgegevens of secrets in logbestanden. Gebruikte requests zijn klein en gaan in geheugenbuffer; controleer ook foutpaden en body-tempdirs met een fictieve marker, niet met echte leerlinggegevens. Indien WAF/beleid vereiste data tijdelijk of permanent logt: stop en regel een toegestane, privacybewuste configuratie.

Test configuratie en herlaad alleen bij succes:
```sh
# aaPanel (controleer binair pad):
sudo /www/server/nginx/sbin/nginx -t
sudo /www/server/nginx/sbin/nginx -s reload
# Generiek, als via systemd beheerd:
sudo nginx -t
sudo systemctl reload nginx
```

Bewaar een veilige back-up van bestaande configuratie vóór wijziging (zonder secrets of leerlingdata) en herstel bij een fout. In de geteste live-installatie gaf GET 405, disabled geldig POST 503, een body >4 KiB 413, `/api/results.php/extra` 404. De normale site blijft ongewijzigd.

## 6. End-to-endtest en activering

Controleer eerst Excel-bestand, tabelnaam, exclusieve toegang, juiste veldmapping en flow-checker. Maak geen productiegegevens aan zonder toestemming. Vraag toestemming voor één fictieve test (bijvoorbeeld studentnummer-laatste-vier `0042`, laptop 7, willekeurige UUID). Verzeker dat de publieke route gedurende de test alleen de exact overeengekomen fictieve payload doorlaat (tijdelijke testguard in private relay, vooraf opgeslagen onder root-beheer; herstel broncode direct na test) of gebruik een geïsoleerde testomgeving. De stroom kan tijdens die test alleen de vooraf afgesproken gegevens wegschrijven. Bereik HTTPS via de werkelijke site/PHP-route met TLS-certificaatcontrole, dus niet met `curl -k`. De browserclient kan niet rechtstreeks de ondertekende Microsoft-URL lezen.

Controleer:
1. Ongeldig nummer, onbekende oefening, extra naam/klas, ontbrekend veld, onjuiste typen en score buiten bereik worden geweigerd.
2. Geldige fictieve POST geeft HTTP 202; controleer Power Automate-run **Succeeded** én de daadwerkelijke rij in Excel, voorloopnullen intact, correcte score/tijd.
3. Bij storing/HTTP 429 niet agressief herhalen; een 202 is geen bevestiging van Excel-opslag. Een retry gebruikt dezelfde poging-ID; deduplicatie is beperkt tot recent geheugen (10 minuten, verdwijnt op restart). Excel heeft geen duurzame unieke constraint op poging-ID. Gebruik dit niet als betrouwbaar beveiligd toets- of cijferregistratiesysteem.
4. Zet relay uit, herstel tijdelijke guard. Alleen na expliciete toestemming voor productie, juiste schoolpolicy en gevalideerde flow: verwijder uitsluitend testguard uit de flow (behoud schema/servervalidatie), voer de definitieve fictieve test uit en controleer Excel opnieuw. Zorg dat student- en andere toegangseisen zijn besloten; een public write-only endpoint zonder lescode is nog steeds vatbaar voor valse gegevens en misbruik.

### 6.1 Productie in- of uitschakelen

Dit voorbeeld wijzigt alleen de `enabled`-vlag, toont geen geheimen en schrijft atomair met behoud van 0600. Voer het **pas na expliciete toestemming** uit en kies `True` of `False`. Bij nood: eerst `sudo systemctl stop digiles-results.service`, zet de flow uit in Power Automate, daarna ook `enabled:false`. Houd de webhook geheim. Is de flow uit, dan mag ook de relay niet actief verzenden.

```sh
sudo python3 - <<'PY'
import json, os, pathlib, tempfile
p = pathlib.Path("/etc/digiles/secrets/microsoft365.json")
assert p.stat().st_uid == 0 and (p.stat().st_mode & 0o777) == 0o600
cfg = json.loads(p.read_bytes())
assert bool(cfg.get("webhookUrl"))
cfg["enabled"] = False  # True uitsluitend voor goedgekeurde productie
fd, tmp = tempfile.mkstemp(prefix=".m365-", dir=p.parent)
try:
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(cfg, f)
        f.flush()
        os.fsync(f.fileno())
    os.chmod(tmp, 0o600)
    os.replace(tmp, p)
finally:
    if os.path.exists(tmp):
        os.unlink(tmp)
print("Verzending ingeschakeld:", cfg["enabled"])
PY
sudo systemctl restart digiles-results.service
sudo systemctl is-active digiles-results.service
```

Controleer in Power Automate status On/Off, geen echte leerlingrecords in screenshots of tests. Een POST met {} hoort na activatie HTTP 400 te krijgen. Op een actieve installatie enkel door de eigenaar goedgekeurde fictieve tests uitvoeren als feitelijke opslag gecontroleerd moet worden.

## 7. Nieuwe oefeningen registreren

Voeg bij een nieuwe resultatenoefening haar unieke ID toe aan `results-registry/exercises.json` in dezelfde GitHub-commit. Controleer na deployment dat het root-owned bestand geldig is en door de read-only mount wordt gelezen. De registry is geen authenticatie. De legacy waarde `allowedExercises` in een oudere geheime configuratie wordt niet meer gebruikt. De webhook hoeft **nooit per oefening** te worden aangepast. In nieuwe oefeningen is de instructie 'volg AGENTS.md en gebruik de centrale Digiles-resultatenkoppeling' voldoende voor een AI-agent; controleer wel de uitgevoerde integratie.

## 8. Resultaat van de oorspronkelijke installatie (20 december 2026)

- Power Automate-flow: `Digiles - resultaten naar Excel`, status On. Teams-webhooktrigger, instelling Anyone, Parse JSON met de negen velden, Excel Online Business Add a row into a table. Excelbestand: `Digiles-resultaten.xlsx`, tabel `Tabel1`, OneDrive voor Bedrijven. Bij Toegang beheren stond dat het bestand met niemand gedeeld was en de eigenaar was de enige persoon.
- Initiële proef met oud studentcodecontract was geslaagd en is behouden als historie. Daarna fictieve volledige ketentest met 0042, laptop 7. Na het hernoemen en aanpassen van de flow is de echte productieconfiguratie getest met fictieve 0007, laptop 12, kaasjacht, 76/100, 4 fouten, 52 seconden. HTTP 202; de run stond op Succeeded in 2 seconden en de rij was zichtbaar in het hernoemde Excelbestand, voorloopnullen intact.
- De productie-relay is na het testen permanent aangezet op uitdrukkelijk verzoek van de eigenaar, actief; ongeldige lege payload bleef HTTP 400. Een extra naam, volledig nummer en onbekende oefening zijn geweigerd. Geheime config 0600 root-only, geen echte URL in Git en geen permanente resultaatopslag op VPS. Nginx-exacte locatie met 4 KiB max, 8 KiB buffer en geen gewone per-inzending accesslog ingesteld; `nginx -t` en reload geslaagd. De aangetroffen WAF-include was niet actief; dit is niet gewijzigd. Controleer WAF/logsettings opnieuw bij serverwijzigingen.
- De eigenaar bevestigde schoolbeleid voor kortstondige verwerking en koos bewust **geen lescode voorlopig**, ook na waarschuwing over vervalste scores. Alleen gebruiken voor laagdrempelige, niet-geauthenticeerde oefenregistratie; voor een beveiligde toets moet authenticatie en betrouwbare scoreberekening worden toegevoegd. Een lescode kan later centraal worden ingevoerd. Microsoft kan vertragen of limiteren (in designer is tijdelijk 429 waargenomen; de werkelijke end-to-endrun slaagde). Browserresultaten zijn manipuleerbaar, de 202-status is geen opslagbevestiging.
- De koppeling is klaar om door geregistreerde oefeningen te worden gebruikt. Iedere oefening moet daadwerkelijk de JavaScript-client aanroepen en in de registry staan. Nieuwe of andere schoolinstallaties staan niet automatisch aan.

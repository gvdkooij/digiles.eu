# Digiles.eu — klassieke basis
Deze ontwikkelversie is gebaseerd op het openbare lesmenu van https://digiles.nu/lessen/ (inventarisatie 18 december 2026).
De site werkt zonder database, PHP, npm-build of API. De aaPanel-webhook hoeft niet te veranderen.

## Herkomst, makers en licentie

Het oorspronkelijke lesmateriaal van Digiles is gemaakt door **Rik Santegoets en Waldo van Hemert**.

- **Oorspronkelijke website:** [digiles.nu/lessen](https://digiles.nu/lessen/)
- **Licentie van het oorspronkelijke lesmateriaal:** [Creative Commons Naamsvermelding – NietCommercieel – GelijkDelen (CC BY-NC-SA)](https://creativecommons.org/share-your-work/cclicenses/)

Digiles.eu is een bewerkte versie van dat lesmateriaal. Bij gebruik, aanpassing en verspreiding van het materiaal moeten de oorspronkelijke makers en bron worden vermeld; commercieel gebruik is niet toegestaan en bewerkingen moeten onder dezelfde licentie worden gedeeld.

De vermelding betreft het lesmateriaal van Digiles. Extern lesmateriaal, logo's, afbeeldingen en andere onderdelen van derden kunnen eigen licentievoorwaarden hebben. Raadpleeg daarvoor de betreffende bron.

## Menu beheren
- `index.html` is de ingang; `test-lesontwerp/lesontwerp.html` is de viewer voor samengevoegde lessen. Het bestaande `lesontwerp.html` blijft beschikbaar voor het oorspronkelijke formaat.
- `config.json` bevat de sitekop, het menuontwerp (voorlopig alleen `klassiek`), opties voor leerdoelen en docentenhandleidingen en uitgesloten mappen.
- Iedere zichtbare submap krijgt een `map.md`. De mapstructuur is leidend; het menu leest Nginx-maplijsten bij het openen van een map.
- Lesbestanden eindigen op `.md`. Titels en volgorde staan in de Markdown-kop.
- Externe links worden rechtstreeks geopend. Een samengevoegde les heeft bovenaan de menugegevens en daarna de volledige lesinhoud onder `<!-- lesinhoud -->`. Het menu koppelt automatisch aan ditzelfde bestand.
- De QR-code, taalkeuze, vormgeving en lesfunctionaliteit van de bestaande lesviewer zijn behouden.
- Kleur kan een bestaande OneDrive-kleurnaam zijn of twee hexadecimale kleuren, gescheiden door een komma.
- `afbeelding: assets/menu/naam.png` voor een bijpassend lokaal pictogram of `icoon: book-open` voor een Lucide-pictogram. Lokale iconen staan in `assets/menu`.

Voorbeeld `map.md`:

```markdown
# Digitaal Zelfstandig werken

volgorde: 10
kleur: blauw
icoon: cloud
```

Voorbeeld les:

```markdown
# Mappen aanmaken

module: Digitaal Zelfstandig werken
volgorde: 10
kleur: blauw
icoon: book-open

## Wat ga je leren?
icoon: boek

Je leert een map aanmaken in OneDrive.

## Moeilijke woorden
icoon: gesprek

| Woord | Betekenis |
| --- | --- |
| Map | Een plek om bestanden te bewaren. |

## De opdracht
icoon: potlood

Maak een map.
```

Voor een Xerte-les: voeg `link: https://...` toe in de kop; voor een handleiding `handleiding: https://...`.
Met `zichtbaar: nee` kan een map of les ook buiten het archief worden verborgen.
Met `aftekenlijst: nee` blijft een les zichtbaar in het menu, maar wordt deze weggelaten uit de automatisch gegenereerde aftekenlijst. Zet deze instelling in de kop met menugegevens, vóór de eerste sectie. Gebruik dit in `map.md` om een hele map inclusief onderliggende lessen uit de aftekenlijst te houden. Zonder deze instelling worden zichtbare lessen standaard opgenomen.

## Les aanpassen
Open het juiste `.md`-bestand direct in de betreffende map onder `lessen/`. Boven `<!-- lesinhoud -->` staan de menugegevens en eventuele samenvatting voor de tegel; eronder staan de lestitel, routes, opdrachten, video's en andere lesinhoud. Laat de scheidingsregel staan. Externe onderdelen blijven gewone `link:`-verwijzingen. Oude testviewerlinks met alleen een bestandsnaam worden automatisch naar het juiste samengevoegde bestand geleid via `test-lesontwerp/leskoppelingen.json`.

## Archief
`lessen/archief/` bevat de vorige Markdown-lessen inclusief hun oorspronkelijke mappen en bijbehorende media. Ook de oude versies van lessen die in het originele menu staan, zijn daar bewaard, zodat uitgewerkte inhoud niet verloren gaat. Verplaats een map (inclusief media) terug naar `lessen/` om deze te activeren; bij een gelijknamige map voeg je de gewenste afzonderlijke bestanden samen. Controleer relatieve links na verplaatsing. Extra zelfstandige HTML-bestanden staan in `lessen/archief/extra-bestanden/`; zet die zo nodig op hun oorspronkelijke locatie terug.
Het archief is **alleen verborgen in het menu**, geen toegangsbeveiliging: directe URL's blijven bereikbaar, evenals de openbare GitHub-repository. De oude HTML-menuversie en oorspronkelijke zipbestanden staan in de volledige back-upbranch.

## Hosting en indexering
De bestaande aaPanel-deployment en Nginx-configuratie zijn niet aangepast. Voor de automatische menuopbouw is de bestaande `autoindex on;` voor `/lessen/` en de submappen nodig. Een standaard Python HTTP-server volstaat lokaal:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Zonder geldige maplijst geeft het menu een duidelijke melding.
De bestaande robots-meta is uitgebreid naar beide HTML-ingangen; `robots.txt` vraagt crawlers weg te blijven. Voor alle bestandstypen, ook Markdown, voeg desgewenst op de server `add_header X-Robots-Tag "noindex, nofollow, noarchive" always;` toe aan de toepasselijke Nginx-location(s). Robots-instellingen zijn geen garantie tegen indexering; gebruik authenticatie als toegang daadwerkelijk beperkt moet zijn. De bestaande serverauthenticatie is niet gewijzigd.

## Inventarisatie
7 hoofdcategorieën, 10 submappen, 71 directe lesbestanden (59 onderdelen en 12 losse lessen), 71 startlinks en 68 docentenhandleidingen. Titels, volgorde en links komen uit het originele openbare menu. 69 actieve onderdelen bevatten nu hun volledige Markdown-lesinhoud in dezelfde lesmap; 2 externe onderwerpkiezers verwijzen rechtstreeks door.

## Terugzetten
`backup-2026-12-18` verwijst naar de oorspronkelijke main-commit `58be609feaa3abbf0c146b19bc796712ba2bea91`. De nieuwe versie staat op `herbouw-klassiek`; merge pas na goedkeuring. Behoud de webhook gericht op main.

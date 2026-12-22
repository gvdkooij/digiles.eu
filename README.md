# digiles.eu

De broncode van de website digiles.eu: lesmateriaal digitale vaardigheden voor leerlingen, met een overzichtspagina, een lessjabloon en een aftekenlijst.

## Wat het doet

- **Overzicht van lessen** (`index.html`, "Digiva Lesmateriaal"): een startpagina met tegels per module en per les. De lesinhoud wordt opgehaald van `digiles.nu/lessen/`, dus er is een internetverbinding nodig.
- **Lesweergave** (`lesontwerp.html`, "Klikstap"): de pagina waarmee één les wordt getoond, met navigatie door de onderdelen van de les (zoals "Wat ga je leren?" en "Moeilijke woorden").
- **Aftekenlijst** (`aftekenlijst.html`): een aftekenlijst digitale vaardigheden als PDF om te downloaden en te bekijken. Voor een hele klas kan één printbestand worden gemaakt met een lijst voor elk laptopnummer van 1 t/m 26.
- **Leskaarten** (`leskaarten/`): korte kaartteksten per les of submap (`kaarten.js`) met bijbehorende afbeeldingen (`reeks-1.webp` t/m `reeks-6.webp`).

## De lessen

Onder `lessen/` staan 132 Markdown-bestanden: de lessen zelf en korte beschrijvingen (`map.md`) van elke map. Elke les heeft vooraan gegevens zoals de module, de volgorde, een kleur en een icoon, en daarna de lesinhoud met onderdelen als "Wat ga je leren?" en "Moeilijke woorden".

Onderwerpen zijn onder andere:

- **Basisvaardigheden:** Google, internet gebruiken, muis gebruiken, toetsenbord gebruiken
- **Artificiële intelligentie:** nep of echt, chatten met AI, antwoorden van AI
- **Digitale veiligheid:** AVG, nepnieuws, phishing, multi-factor-authenticatie
- **Engineering:** 3D-ontwerpen en 3D-printen, programmeren met een micro:bit, JavaScript en Python, werken met een lasercutter en snijplotter
- **Programma's:** Canva, e-mail, Excel, PowerPoint en Word
- **Overig:** module 0 (digitaal zelfstandig werken), typeles, video bewerken, virtual reality, werken met Microsoft Paint, computers hacken, denken als een computer, oefenen met Nederlands (Oefenen.nl) en projecten

## Voor wie

Voor leerlingen die digitale basisvaardigheden oefenen en voor docenten die bijhouden welke lessen een leerling heeft afgetekend. De huisstijl (paars, logo) is die van ROC Mondriaan.

## Gebruik

Er is niets te installeren: dit is een statische website van HTML-, Markdown- en afbeeldingsbestanden. Plaats de bestanden op een webserver (er zit een `.htaccess` bij) of open `index.html` in een browser. Let op: de lesinhoud wordt opgehaald van `digiles.nu/lessen/`, dus zonder verbinding met die site is het overzicht leeg.

## Belangrijkste bestanden

| Bestand of map | Wat het is |
| --- | --- |
| `index.html` | Startpagina met tegels per module en les ("Digiva Lesmateriaal") |
| `lesontwerp.html` | Sjabloon voor het tonen van één les ("Klikstap") |
| `aftekenlijst.html` | Aftekenlijst digitale vaardigheden, als PDF te downloaden of per klas af te drukken |
| `lessen/` | Alle lessen in Markdown, ingedeeld per onderwerp |
| `leskaarten/` | Korte kaartteksten (`kaarten.js`) en afbeeldingen per les |
| `404.html`, `502.html` | Foutpagina's van de website |
| `Digiles-mappen.zip`, `digiles.eu.zip` | Zip-archieven van (delen van) het lesmateriaal |
| `README.md` | Deze beschrijving |

## Let op

De standaardbranch van deze repository heet `main-oud`. Dezelfde weergavepagina's (`index.html`, `lesontwerp.html` en `aftekenlijst.html`) staan ook in de repository `digiles`, zonder de lesbestanden.

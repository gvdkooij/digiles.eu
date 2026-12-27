# Woordenschat bewerken

Open in GitHub het bestand in `sets` dat bij de les hoort. De titel staat achter één hekje. Elk Nederlands begrip begint met twee hekjes. Bewaar het bestand als UTF-8. Schrijf gewone letters en tekens, zonder HTML-codes.

## Voorbeeld van één kaart

```md
## De muis

Afbeelding: kaart-1

nl: Met de muis beweeg je de aanwijzer op het scherm.

ar: باستخدام الفأرة تحرّك المؤشر على الشاشة.

uk: Мишею ви переміщуєте вказівник на екрані.

zh: 用鼠标移动屏幕上的指针。
```

Laat de Nederlandse regel staan. Een vervolgregel begint met vier spaties. De overige talen zijn optioneel. Je kunt per kaart een vertaling toevoegen of verbeteren. Taalcodes zijn bijvoorbeeld ar, en, fa, fr, uk, pl, pt, so, es, ti, tr en zh. De lezer ondersteunt ook andere tweelettercodes. Arabisch en Perzisch worden van rechts naar links getoond. Het Nederlandse begrip blijft Nederlands.

Bij een ontbrekende vertaling vraagt de pagina na taalkeuze alleen de Nederlandse uitleg en het talenpaar op bij MyMemory. Voer geen privégegevens in. Als de dienst niet beschikbaar is, blijft de Nederlandse uitleg zichtbaar.

De originele afbeeldingen staan per set als geoptimaliseerde WebP-kopieën in een JSON-bestand in `beelden`. Houd de afbeeldingscode bij het juiste begrip wanneer je de volgorde wijzigt. Voor een nieuwe afbeelding kun je ook een eigen bestand gebruiken, bijvoorbeeld `Afbeelding: /assets/woorden/muis.webp`.

De les verwijst naar `/woordenschat/index.html?set=bestandsnaam` zonder .md. Gebruik voor nieuwe bestandsnamen kleine letters a-z, cijfers en koppeltekens. Behoud de bron, makers en licentie.

## Eenmalige import van de oorspronkelijke elf doeltalen

De bronwebsite vertaalt Nederlandse uitleg bij het openen via MyMemory. De opgeslagen vertalingen zijn machinevertalingen van die dienst en kunnen afwijken van oudere antwoorden. Controleer ze voordat je ze als voorbeeld gebruikt. Perzisch is een toevoeging van Digiles.eu en valt buiten deze import.

De GitHub-actie in `.github/workflows/woordenschat.yml` vult van 28 december 2026 tot en met 30 april 2027 ontbrekende regels aan met `scripts/woordenschat_import.py`. De actie slaat bestaande taalregels over. Pas bij wijzigingen aan de Nederlandse uitleg ook de bijbehorende vertalingen aan, of verwijder die regels om ze tijdens de import opnieuw te laten maken. Bekijk de resterende hoeveelheid in het logboek van de actie. Schakel de actie uit zodra er geen openstaande vertalingen meer zijn.

De lezer gebruikt eerst de opgeslagen vertaling in de Markdown. Bij ontbrekende regels bewaart de browser geslaagde vertalingen voor dezelfde Nederlandse uitleg en taal lokaal, als de browser dat toestaat.

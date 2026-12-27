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

Laat de Nederlandse regel staan. Een vervolgregel begint met vier spaties. Voeg onder de Nederlandse uitleg de vertalingen toe. Je kunt per kaart een vertaling toevoegen of verbeteren. Taalcodes zijn bijvoorbeeld ar, en, fa, fr, uk, pl, pt, so, es, ti, tr en zh. De lezer ondersteunt ook andere tweelettercodes. Arabisch en Perzisch worden van rechts naar links getoond. Het Nederlandse begrip blijft Nederlands.

De lezer haalt alle vertalingen uit dit Markdown-bestand. De Nederlandse uitleg blijft in beeld. Als een vertaling ontbreekt, ziet de student een melding. Bij wijzigingen in de Nederlandse uitleg moet je dus ook de vertalingen bijwerken.

## Herkomst en controle

De eerste 63 vertalingen komen van MyMemory. De overige uitleg is automatisch vertaald met NLLB-200 distilled 600M en deels gecorrigeerd met AI. De vertalingen zijn niet door moedertaalsprekers gecontroleerd. Behoud de Nederlandse begrippen en controleer vooral de betekenis van vaktermen, cijfers en sneltoetsen.

## Afbeeldingen en leskoppeling

De originele afbeeldingen staan per set als geoptimaliseerde WebP-kopieën in een JSON-bestand in `beelden`. Houd de afbeeldingscode bij het juiste begrip wanneer je de volgorde wijzigt. Voor een nieuwe afbeelding kun je ook een eigen bestand gebruiken, bijvoorbeeld `Afbeelding: /assets/woorden/muis.webp`.

De les verwijst naar `/woordenschat/index.html?set=bestandsnaam` zonder .md. Gebruik voor nieuwe bestandsnamen kleine letters a-z, cijfers en koppeltekens. Behoud de bron, makers en licentie.

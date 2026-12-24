# Programmeer de robot

Update datum: 14-03-2026

## Wat is het doel van de les?

In deze les stappen leerlingen in de wereld van computationeel denken. Ze leren dat een computer (of robot) niet zelf kan nadenken; hij doet precies wat jij zegt. Dit is de fundamentele basis voor programmeren en het schrijven van effectieve prompts voor AI-modellen. Het doel is om een route te plannen en obstakels te overwinnen door een logische reeks commando's achter elkaar te zetten.

## De intro: De Pindakaas-uitdaging

Start de les met een (YouTube) video over de "Exact Instructions Challenge" (bijvoorbeeld: een boterham met pindakaas smeren).

- Waarom? In deze filmpjes volgen vaders of leraren de instructies van kinderen letterlijk op. Als een kind zegt "doe de pindakaas op het brood", legt de vader de dichte pot op de boterham.
- De les: Het is hilarisch, maar het laat perfect zien waar het in deze les om gaat: precisie. Een computer begrijpt geen "bedoeling", alleen opdrachten.

## De Commando's (zie afbeelding)

De robot begrijpt vijf specifieke commando's:

1. Vooruit: De robot gaat één stap recht naar voren.

2. Links: De robot draait 90 graden naar links (hij verplaatst nog niet!).

3. Rechts: De robot draait 90 graden naar rechts (hij verplaatst nog niet!).

4. Pak op: De robot pakt een object op dat op zijn vakje ligt.

5. Open: De robot opent een deur of kist die direct voor hem staat.

## Instructie voor de uitvoering

Stap 1: De route bekijken

Laat de leerlingen eerst goed naar het speelveld (de route) kijken. Waar liggen obstakels? Waar ligt het voorwerp dat ze moeten pakken?

Stap 2: Het script schrijven

Laat leerlingen hun commando’s invoeren en op 'Start' drukken.

Tip: Laat leerlingen van route 1 in tweetallen werken. Zo leren ze van elkaar en kunnen ze samen de problemen oplossen.

Stap 3: Testen en 'Debuggen'

Als de robot tegen een muur loopt of de verkeerde kant op draait, noemen we dat een bug. De leerling moet de fout zoeken en de volgorde van de commando's aanpassen.

## Wat zijn de meest voorkomende problemen?

| Probleem | Oorzaak | Oplossing |
| --- | --- | --- |
| Robot draait maar loopt niet. | De robot voert alleen 'Links' of 'Rechts' uit. | Leg uit dat draaien en lopen twee aparte acties zijn. Na het draaien moet er altijd een 'Vooruit' volgen. |
| Robot mist het voorwerp. | 'Pak op' wordt te vroeg of te laat gegeven. | De robot moet exact op hetzelfde vakje staan als het voorwerp om het te kunnen pakken. |
| Robot botst tegen obstakel. | De leerling vergeet een draai of telt de stappen verkeerd. | Laat de leerling met de vinger over het scherm de stappen één voor één tellen. |

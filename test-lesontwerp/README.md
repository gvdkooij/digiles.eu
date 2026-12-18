# Lesviewer Digiles

Lesinhoud staat in de betreffende `.md` onder `lessen/`, na de regel `<!-- lesinhoud -->`. Voorbeeld: `lesontwerp.html?les=lessen/basisvaardigheden/muis-gebruiken/klikken-en-dubbel-klikken-met-een-touchpad.md#page1`. Oude links met een losse bestandsnaam blijven werken via `leskoppelingen.json`; er zijn geen dubbele lesbestanden in deze map.

## Markdown-formaat

- Eerste regel: `# Lestitel`.
- Optionele metadata vóór de eerste `##`: `afbeelding:`, `startbeeld: achtergrond` (volledig beeld in plaats van losse illustratie), `alt:`, `navigatie: menu` of `volgorde`, `hulp:`, `bron:`, `makers:`, `licentie:`.
- Elke `##` is een zelfstandig scherm of een externe link. Metadata direct eronder: `pagina:` (uniek, bijvoorbeeld `page2`), `type:` (`tekst`, `tabs`, `video`, `link`, `embed`), `menu:` (optionele afwijkende knopnaam), `icoon:`, `url:`. `titel:` kan de koptekst van de pagina aanpassen.
- Bij `type: tabs` begint elk tabblad met `### Route 1` of een andere naam. Het aantal routes is vrij. De introductie vóór de eerste tab is gedeelde tekst.
- Ondersteunde Markdown: alinea's, koppen, vet/cursief, afbeeldingen, links, lijsten, citaten, eenvoudige tabellen, codeblokken. Ruwe HTML wordt niet uitgevoerd.
- `type: link` opent de URL in een nieuw tabblad. `type: video` accepteert onder meer Vimeo, YouTube en MP4/WebM. `type: embed` toont een externe pagina in een iframe als de externe site dit toestaat. Er is een link als alternatief. De viewer bevat geen ingebouwde kopie van externe oefenspellen of vocabulaire-apps.
- `navigatie: menu` volgt de Xerte-voorbeelden: Home keert terug naar het startscherm, vorige/volgende zijn uitgeschakeld. Bij `volgorde` werken de pijlen tussen interne schermen.
- Het lesbestand wordt bij elke volledige paginalaad opnieuw opgehaald. De parameter `?les=lessen/.../naam.md` verwijst naar de actieve les. Oude bestandsnamen werken via de koppeltabel; archief- en ongeldige paden worden geweigerd.
- De lespagina heeft een noindex-meta. Een niet-gelinkte test-URL is niet privé of een toegangsbeveiliging.
- Bronmateriaal is aangepast voor Digiles, met bron- en licentievermelding in de hulpdialoog en Markdown-metadata. De testviewer gebruikt het bestaande Mondriaan-logo.

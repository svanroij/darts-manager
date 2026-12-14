# Darts Manager 1.0

Een Nederlandstalige, mobiele webapp voor één darts-toernooi op één apparaat. De app gebruikt geen account, server of externe ontwikkeltool. Toernooi-informatie wordt in de browser van dat apparaat opgeslagen.

## Starten op je computer

Open deze map in Terminal en start een eenvoudige lokale webserver:

```sh
python3 -m http.server 8000
```

Open daarna `http://localhost:8000`. Je kunt de bestanden ook direct openen, maar via een webserver werken opslaan, offline gebruik en installeren betrouwbaarder.

## Delen en installeren op een telefoon

Om de app met vrienden te delen of op een telefoon te installeren, moeten de bestanden op een webserver staan die via **HTTPS** bereikbaar is. Daarvoor is een hostingplek nodig; de app zelf heeft geen betaalde dienst of backend nodig. Na publicatie open je de HTTPS-link op de telefoon en kies je:

- **iPhone:** open de link in Safari, tik op Delen en kies *Zet op beginscherm*.
- **Android:** open de link in Chrome en kies *Installeren* of *Toevoegen aan startscherm*.

De service worker bewaart de appbestanden voor offline gebruik nadat de app één keer online is geopend. Een toernooi staat alleen in de lokale browseropslag van het apparaat waarop het is aangemaakt. Delen van de link deelt dus niet de uitslagen tussen telefoons.

## Wat zit erin

- Poule van 3 tot 6 spelers met automatisch ingeplande round-robinwedstrijden.
- Best of 5, 7 of 9 voor de poule en afzonderlijke keuzes voor halve finales en finale.
- Ranglijst met legs voor, legs tegen en legsaldo; sortering op legsaldo, onderling resultaat en daarna meeste gewonnen legs.
- Wedstrijden kunnen niet gelijk eindigen. Scores blijven achteraf aanpasbaar.
- Automatische schrijversvoorstellen, met handmatige wijziging per wedstrijd.
- Finales zijn optioneel. Bij 3 spelers is er een finale tussen plek 1 en 2; bij 4–6 spelers spelen plek 1 tegen 4 en plek 2 tegen 3.
- Automatisch lokaal opslaan.

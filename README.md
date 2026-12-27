# Sternenentdecker

Eine Web-App auf Deutsch, die zeigt, was am eigenen Beobachtungsort wann und wo am Himmel zu sehen ist: Planeten, Sternbilder, Galaxien, Nebel und Sternhaufen, mit Wolkenvorhersage, Himmelskarte, Aufsuchkarten und Tagebuch.

Die App braucht keine Anmeldung. Orte, Ausrüstung und Notizen bleiben im Speicher des Browsers.

## Aufbau

Reines HTML, CSS und JavaScript ohne Bauschritt. Zum Ausprobieren im Ordner `python3 -m http.server` starten und `http://localhost:8000` öffnen. GPS und Bewegungssensoren brauchen `https` oder `localhost`.

- `rechnen.js`: Astronomie, `daten.js`, `objekte.js`, `hintergrund.js`: Sterne, Objekte, Texte
- `app.js`: Oberfläche, Himmelskarte, Wolken, `plan.js`: Planung, `info.js`: Infobox, `kompass.js`: Kompass darin, `suchen.js`: Aufsuchkarte, `filter.js`: Filter für Ziele
- `orte.js`, `fotos.js`: Orte und Einrichtung, `ausruestung.js`, `geraete.js`: Ausrüstung, `blickfeld.js`: Okulare vergleichen, `wolkenkarte.js`: Wolkenkarte, `grundkarte.json`: Küsten, Grenzen, Flüsse und Orte dafür, `tagebuch.js`: Notizen
- `bewegung.js`: Karte folgt dem Handy, `teleskop.js`: Handy auf dem Rohr zeigt den Weg zum Ziel, `zurueck.js`: Zurück-Geste, `stand.js`: zuletzt geöffnete Stelle, `sicherung.js`: Sicherung, `zaehler.js`: Besucherzähler (GoatCounter, zählt nur auf der veröffentlichten Seite)
- `rundgang.js`: Rundgang durch die App, `hilfe.js`: häufige Fragen und Begriffe, `melden.js`: Fehler und Vorschläge melden. Ändert sich eine Funktion, gehören die Texte dort mit angepasst.

Die Wolkenbilder erzeugt `werkzeug/wolkenbilder.py`. GitHub führt es alle drei Stunden aus (`.github/workflows/wolkenbilder.yml`) und legt das Ergebnis in den Zweig `wolkenbilder`.

Fremde Bestandteile und Lizenzen stehen in [LIZENZEN.md](LIZENZEN.md).

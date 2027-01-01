# Sternenentdecker

Eine Web-App auf Deutsch, die zeigt, was am eigenen Beobachtungsort wann und wo am Himmel zu sehen ist: Planeten, Sternbilder, Galaxien, Nebel und Sternhaufen, mit Wolkenvorhersage, Himmelskarte, Aufsuchkarten und Tagebuch.

Die App braucht keine Anmeldung. Orte, Ausrüstung und Notizen bleiben im Speicher des Browsers.

## Aufbau

Reines HTML, CSS und JavaScript ohne Bauschritt. Zum Ausprobieren im Ordner `python3 -m http.server` starten und `http://localhost:8000` öffnen. GPS und Bewegungssensoren brauchen `https` oder `localhost`.

- `rechnen.js`: Astronomie, `bahnen.js`: Bahnen der ISS und der Kometen, `daten.js`, `objekte.js`, `hintergrund.js`: Sterne, Objekte, kurze Texte, `ausfuehrlich.js`: Zusatztexte für die ausführlichen Infos
- `app.js`: Oberfläche, Himmelskarte, Wolken, `plan.js`: Planung, `termine.js`: ISS und Kometen unter „Termine“, `kalender.js`: Termine in den Kalender übernehmen, `info.js`: Infobox, `kompass.js`: Kompass darin, `sonne.js`: Tagansicht für die Sonne, `suchen.js`: Aufsuchkarte, `filter.js`: Filter für Ziele
- `skizzen.js`: Okularskizzen der Glanzstücke und Lupe für Planeten, `jupiter.js`: Jupiters Monde, Schatten und Großer Roter Fleck (dessen Länge etwa einmal im Jahr nachprüfen), `mond.js`, `mondziele.js`: Mondkarte, `milchstrasse.js`: Raster der Milchstraße, erzeugt mit `werkzeug/milchstrasse.py`
- `sw.js`, `offline.js`: App ohne Internet öffnen
- `orte.js`, `fotos.js`: Orte und Einrichtung, `abfahren.js`: Dachkante mit Kamera und Lagesensoren abfahren, `ausruestung.js`, `geraete.js`: Ausrüstung, `blickfeld.js`: Okulare vergleichen, `foto.js`: Fotografieren mit beliebiger Optik, Sensor und Nachführung, `wolkenkarte.js`: Wolkenkarte, `grundkarte.json`: Küsten, Grenzen, Flüsse und Orte dafür, `tagebuch.js`: Notizen
- `bewegung.js`: Karte folgt dem Handy, `teleskop.js`: Handy auf dem Rohr zeigt den Weg zum Ziel, `zurueck.js`: Zurück-Geste, `stand.js`: zuletzt geöffnete Stelle, `sicherung.js`: Sicherung, `zaehler.js`: Besucherzähler (GoatCounter, zählt nur auf der veröffentlichten Seite)
- `rundgang.js`: Rundgang durch die App, `hilfe.js`: häufige Fragen und Begriffe, `melden.js`: Fehler und Vorschläge melden. Ändert sich eine Funktion, gehören die Texte dort mit angepasst.

Die Wolkenbilder erzeugt `werkzeug/wolkenbilder.py`. GitHub führt es alle drei Stunden aus (`.github/workflows/wolkenbilder.yml`) und legt das Ergebnis in den Zweig `wolkenbilder`.

Die Bahnen der ISS und heller Kometen holt `werkzeug/bahndaten.py`. GitHub führt es zweimal am Tag aus (`.github/workflows/bahndaten.yml`) und legt `iss.json` und `kometen.json` in den Zweig `bahndaten`.

Bei jeder neuen Version die Nummer hinter `?v=` in `index.html` mit ändern (Gestaltung und alle Programmdateien). Sonst zeigt der Browser nach dem Update bis zu zehn Minuten lang alte Dateien zur neuen Seite. Dieselbe Nummer steht oben in `sw.js`, dazu gehört dort jede neue Datei in die Liste. Ein Test prüft beides.

## Tests

Bei jedem Pull Request prüft GitHub die ganze App (`.github/workflows/tests.yml`). Auf dem eigenen Rechner geht es so, mit Node 22 und Python 3:

```
cd tests
npm ci
npx playwright install chromium
npx playwright test
```

- `fehler.spec.js`: ein Test für jeden Fehler, der einmal in der App steckte. Wer einen Fehler behebt, ergänzt hier zuerst einen Test, der ihn zeigt.
- `app.spec.js`: alle Bereiche der App, `sonne.spec.js`: Tagansicht und Sonne, `teleskope.spec.js`: mehrere Teleskope, `rechnen.spec.js`: Zeiten und Positionen gegen unabhängig berechnete Werte
- `bahnen.spec.js`: ISS und Kometen gegen unabhängig berechnete Werte, Kalenderdatei
- `katalog.spec.js`: jedes Objekt gegen OpenNGC und den Sternkatalog, auch neue. Bewusste Abweichungen stehen dort oben mit Grund.

Uhrzeit, Ort und Wetter sind in den Tests nachgestellt. Echte Handys, Sensoren und Teleskope ersetzen sie nicht.

Fremde Bestandteile und Lizenzen stehen in [LIZENZEN.md](LIZENZEN.md).

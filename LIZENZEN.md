# Fremde Bestandteile

| Bestandteil | Dateien | Lizenz |
| --- | --- | --- |
| [Astronomy Engine](https://github.com/cosinekitty/astronomy), Don Cross | `astronomy.browser.min.js` | MIT, Text am Anfang der Datei |
| [d3-celestial](https://github.com/ofrohn/d3-celestial) 0.7.35, Olaf Frohn | Sterne und Linien in `daten.js`, `sterne8.json`, Milchstraße in `milchstrasse.js` | BSD-3-Clause, Text unten |
| [GeoNames](https://www.geonames.org/), Postleitzahlen für DE, AT, CH, LU | `ortsliste.json` und Orte in `grundkarte.json`, gekürzt und gerundet | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de) |
| [Natural Earth](https://www.naturalearthdata.com/) | `grundkarte.json`, vereinfacht | gemeinfrei |
| [NASA's Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720), CGI Moon Kit (LRO, LROC WAC und LOLA) | `bilder/mond.webp`, `bilder/mondhoehen.webp`, verkleinert und zugeschnitten | [gemeinfrei](https://science.nasa.gov/svs/svs-faq) |
| [Gazetteer of Planetary Nomenclature](https://planetarynames.wr.usgs.gov/), IAU/USGS | Orte in `mondziele.js`, gerundet | gemeinfrei |
| Josefin Sans, Nunito Sans | `schrift/` | SIL Open Font License 1.1, Texte in `schrift/` |

Die Wolkenvorhersage stammt vom Deutschen Wetterdienst und wird über [Open-Meteo](https://open-meteo.com/) abgerufen ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), auf einzelne Werte gekürzt), bei einem Ausfall über [Bright Sky](https://brightsky.dev/). Die Bilder der Wolkenkarte entstehen aus den [offenen Daten](https://opendata.dwd.de/) des Deutschen Wetterdienstes ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), umgerechnet und verkleinert). Open-Meteo ist nur für nicht-kommerzielle Nutzung kostenlos, also ohne Werbung und Abos.

Die Bahn der ISS stammt aus den öffentlichen Bahndaten der NASA, die Bahnen der Kometen von [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) (beide gemeinfrei). Welche Kometen hell sind und wie hell, kommt von der [Comet Observation Database (COBS)](https://cobs.si/) des Observatoriums Črni Vrh, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de). `kometen.json` im Zweig `bahndaten` ist daraus ausgewählt und umgerechnet und steht deshalb unter derselben Lizenz. Sie erlaubt keine kommerzielle Nutzung.

Positionen, Helligkeiten und Größen der Nebel, Haufen und Galaxien sind mit [OpenNGC](https://github.com/mattiaverga/OpenNGC) von Mattia Verga abgeglichen ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de)).

Das aktuelle Sonnenbild lädt die Tagansicht direkt von [NASA/SDO](https://sdo.gsfc.nasa.gov/data/rules.php) und den Wissenschaftsteams von AIA, EVE und HMI (frei für nicht-kommerzielle Nutzung, mit Quellenangabe). Die Liste der Sonnenflecken kommt vom [Space Weather Prediction Center der NOAA](https://www.swpc.noaa.gov/). Beides ist nicht Teil des Repos.

## d3-celestial

```
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

"""Rechnet die Umrisse der Milchstraße aus d3-celestial (data/mw.json, fünf Helligkeitsstufen) in ein Raster um.
Aufruf: python werkzeug/milchstrasse.py mw.json milchstrasse.js
Raster: 1,5° je Feld, Rektaszension 0 bis 358,5°, Deklination -90 bis 90°, Werte 0 (dunkel) bis 15, gleiche Werte zusammengefasst."""
import json, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d

NACH_GAL = np.array([[-.0548755604, -.8734370902, -.4838350155], [.4941094279, -.4448296300, .7469822445], [-.8676661490, -.1980763734, .4559837762]])
def galaktisch(ra, de):
    a, d = np.radians(ra), np.radians(de)
    v = NACH_GAL @ np.array([np.cos(d) * np.cos(a), np.cos(d) * np.sin(a), np.sin(d)])
    return np.degrees(np.arctan2(v[1], v[0])) % 360, np.degrees(np.arcsin(np.clip(v[2], -1, 1)))

# Fein abtasten, denn die Umrisse sind schmaler als ein Feld
F = 3
ra, de = np.meshgrid(np.arange(240 * F) * 1.5 / F, np.linspace(-90, 90, 120 * F + 1))
l, b = galaktisch(ra.ravel(), de.ravel())
summe = np.zeros(l.size)
for stufe in json.load(open(sys.argv[1]))['features']:
    # Von einem galaktischen Pol aus gezählt: ungerade viele Umrisse gekreuzt heißt innen
    ordnung = np.argsort(l); ls, bs = l[ordnung], b[ordnung]; innen = np.zeros(l.size, bool)
    for flaeche in stufe['geometry']['coordinates']:
        for ring in flaeche:
            r = np.array(ring + [ring[0]]); x, y = galaktisch(r[:, 0], r[:, 1])
            for x0, y0, x1, y1 in zip(x[:-1], y[:-1], x[1:], y[1:]):
                d = (x1 - x0 + 180) % 360 - 180
                if d == 0: continue
                if d < 0: x0, y0, y1, d = x1, y1, y0, -d
                for um in (0, -360):
                    i, j = np.searchsorted(ls, [x0 + um, x0 + um + d])
                    if j > i: innen[i:j] ^= bs[i:j] > y0 + (y1 - y0) * (ls[i:j] - x0 - um) / d
    summe[ordnung] += innen
g = summe.reshape(ra.shape)
# Weichzeichnen: entlang der Rektaszension je nach Deklination breiter
s = 3.6
for i, dek in enumerate(de[:, 0]): g[i] = gaussian_filter1d(g[i], min(60, s / max(.04, np.cos(np.radians(dek)))), mode='wrap')
g = gaussian_filter1d(g, s, axis=0, mode='nearest')[::F, ::F]
w = np.round(np.clip(g / 4, 0, 1) ** .75 * 15).astype(int).ravel()
teile, i = [], 0
while i < len(w):
    j = i
    while j < len(w) and w[j] == w[i]: j += 1
    teile.append(chr(97 + w[i]) + (str(j - i) if j - i > 1 else '')); i = j
open(sys.argv[2], 'w').write('// Helligkeit der Milchstraße als Raster, erzeugt mit werkzeug/milchstrasse.py aus d3-celestial (Lizenz siehe LIZENZEN.md).\n// Buchstabe a bis p = 0 bis 15, danach die Anzahl gleicher Felder\nconst MILCHSTRASSE=\'' + ''.join(teile) + "';\n")
if len(sys.argv) > 3:
    from PIL import Image
    Image.fromarray((w.reshape(121, 240)[::-1, ::-1] * 17).astype('uint8')).resize((960, 484)).save(sys.argv[3])

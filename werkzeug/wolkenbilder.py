"""Macht aus der Wolkenvorhersage des Deutschen Wetterdienstes kleine Graustufenbilder für die Wolkenkarte.

Aufruf: python werkzeug/wolkenbilder.py <Zielordner>
Liegt im Zielordner schon ein aktueller Stand, wird nur Neues geladen.
"""
import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

import eccodes
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

QUELLE = "https://opendata.dwd.de/weather/nwp/v1/m"
# grenzen: West, Süd, Ost, Nord. schritt: Grad je Bildpunkt (Länge, Breite). loch: ab diesem Abstand in Grad fehlen Daten.
MODELLE = {
    "d2": {"pfad": "icon-d2", "ende": 48, "grenzen": (-3.9, 43.2, 20.4, 58.1), "schritt": (0.03, 0.02), "loch": 0.05},
    "eu": {"pfad": "icon-eu", "ende": 120, "grenzen": (-16.0, 32.0, 38.0, 65.0), "schritt": (0.09, 0.06), "loch": 0.15},
}


def hole(url):
    for versuch in range(4):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read()
        except OSError:
            if versuch == 3:
                raise
            time.sleep(5 * (versuch + 1))


def werte(daten):
    h = eccodes.codes_new_from_message(daten)
    try:
        eccodes.codes_set(h, "missingValue", 1e20)
        w = eccodes.codes_get_values(h)
    finally:
        eccodes.codes_release(h)
    return np.where(w > 1e19, np.nan, w)


def verzeichnis(url):
    return re.findall(r'href="([^"./][^"]*)"', hole(url).decode())


def neuester_lauf(m):
    """Der jüngste Lauf, der bis zum Ende der Vorhersage vollständig ist."""
    basis = f"{QUELLE}/{m['pfad']}/p/CLCT/r/"
    for lauf in sorted(verzeichnis(basis), reverse=True):
        dateien = [d for d in verzeichnis(f"{basis}{lauf}s/") if d.endswith("H00M.grib2")]
        if f"PT{m['ende']:03d}H00M.grib2" in dateien:
            return lauf.strip("/"), sorted(dateien)
    raise RuntimeError(f"Kein vollständiger Lauf für {m['pfad']}")


def abbildung(m, lauf):
    """Ordnet jedem Bildpunkt die drei nächsten Modellzellen zu."""
    lat, lon = (werte(hole(gitter(m, lauf, feld))) for feld in ("CLAT", "CLON"))
    west, sued, ost, nord = m["grenzen"]
    dx, dy = m["schritt"]
    x = np.arange(west + dx / 2, ost, dx)
    y = np.arange(nord - dy / 2, sued, -dy)
    gx, gy = np.meshgrid(x, y)
    raum = lambda a, o: np.column_stack([np.cos(np.radians(a)) * np.cos(np.radians(o)), np.cos(np.radians(a)) * np.sin(np.radians(o)), np.sin(np.radians(a))])
    abstand, zelle = cKDTree(raum(lat, lon)).query(raum(gy.ravel(), gx.ravel()), k=3, workers=-1)
    gewicht = 1 / np.maximum(abstand, 1e-9)
    gewicht /= gewicht.sum(axis=1, keepdims=True)
    fehlt = abstand[:, 0] > np.radians(m["loch"])
    return zelle, gewicht, fehlt, gx.shape


def gitter(m, lauf, feld):
    ordner = f"{QUELLE}/{m['pfad']}/p/{feld}/r/{lauf}/"
    while True:
        inhalt = verzeichnis(ordner)
        if not inhalt:
            raise RuntimeError(f"Keine Gitterdaten in {ordner}")
        ordner += inhalt[0]
        if ordner.endswith(".grib2"):
            return ordner


def fuellung(ziel, eu, m, form):
    """Liefert zu einer Stunde das grobe Europabild im Ausschnitt des feinen Modells."""
    west, sued, ost, nord = eu["grenzen"]
    gesucht = (m["grenzen"][0], m["grenzen"][3] - form[0] * m["schritt"][1], m["grenzen"][0] + form[1] * m["schritt"][0], m["grenzen"][3])

    def lies(marke):
        datei = ziel / "eu" / f"{marke}.webp"
        if not datei.exists():
            return None
        b = Image.open(datei).convert("L")
        fx, fy = b.width / (ost - west), b.height / (nord - sued)
        kasten = ((gesucht[0] - west) * fx, (nord - gesucht[3]) * fy, (gesucht[2] - west) * fx, (nord - gesucht[1]) * fy)
        return np.asarray(b.resize((form[1], form[0]), Image.Resampling.BILINEAR, box=kasten))

    return lies


def baue(name, m, ziel, alt, eu=None):
    lauf, dateien = neuester_lauf(m)
    if alt and alt["lauf"] == lauf and all((ziel / name / f"{s}.webp").exists() for s in alt["stunden"]):
        print(name, lauf, "ist schon da")
        return alt
    beginn = datetime.strptime(lauf.replace("%3A", ":"), "%Y-%m-%dT%H:%M").replace(tzinfo=timezone.utc)
    zelle, gewicht, fehlt, form = abbildung(m, lauf)
    ordner = ziel / name
    ordner.mkdir(parents=True, exist_ok=True)
    grob = fuellung(ziel, eu, m, form) if eu else lambda marke: None

    def bild(datei):
        stunde = beginn + timedelta(hours=int(datei[2:5]))
        w = werte(hole(f"{QUELLE}/{m['pfad']}/p/CLCT/r/{lauf}/s/{datei}"))
        b = (w[zelle] * gewicht).sum(axis=1)
        marke = stunde.strftime("%Y%m%d%H")
        b = np.clip(np.nan_to_num(b) * 2.55, 0, 255).round().astype(np.uint8).reshape(form)
        # Am Rand des feinen Modells springt das Europamodell ein
        rand, luecke = grob(marke), (fehlt | ~np.isfinite(w[zelle]).all(axis=1)).reshape(form)
        b = np.where(luecke, 0 if rand is None else rand, b).astype(np.uint8)
        Image.fromarray(b).convert("RGB").save(ordner / f"{marke}.webp", quality=55, method=6)
        return marke

    with ThreadPoolExecutor(4) as pool:
        stunden = sorted(pool.map(bild, dateien))
    for rest in ordner.glob("*.webp"):
        if rest.stem not in stunden:
            rest.unlink()
    print(name, lauf, len(stunden), "Bilder", sum(f.stat().st_size for f in ordner.glob("*.webp")) // 1024, "KB")
    west, _, _, nord = m["grenzen"]
    grenzen = [west, round(nord - form[0] * m["schritt"][1], 4), round(west + form[1] * m["schritt"][0], 4), nord]
    return {"lauf": lauf, "beginn": int(beginn.timestamp()), "grenzen": grenzen, "stunden": stunden}


def main():
    ziel = Path(sys.argv[1])
    ziel.mkdir(parents=True, exist_ok=True)
    index = ziel / "stand.json"
    alt = json.loads(index.read_text()) if index.exists() else {}
    eu = baue("eu", MODELLE["eu"], ziel, alt.get("eu"))
    neu = {"d2": baue("d2", MODELLE["d2"], ziel, alt.get("d2"), eu), "eu": eu}
    index.write_text(json.dumps(neu, separators=(",", ":")))


if __name__ == "__main__":
    main()

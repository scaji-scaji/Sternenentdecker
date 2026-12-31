"""Holt die Bahn der ISS und die Bahnen heller Kometen und legt sie als kleine Dateien für die Website ab.

Aufruf: python werkzeug/bahndaten.py ZIELORDNER [--probe]
ISS: Bahnvorhersage der NASA für 15 Tage, https://www.nasa.gov/spot-the-station (gemeinfrei).
Kometen: Small-Body Database und Horizons des JPL der NASA, https://ssd-api.jpl.nasa.gov.
Fällt eine Quelle aus, bleibt die bisherige Datei liegen und die Aufgabe endet mit einem Fehler.
--probe schreibt zusätzlich die Dateien und Vergleichsorte von Horizons ins Protokoll. Damit entstehen die Werte für tests/bahnen.spec.js.
"""
import json
import math
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ISS = "https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt"
SBDB = "https://ssd-api.jpl.nasa.gov/sbdb_query.api"
HORIZONS = "https://ssd.jpl.nasa.gov/api/horizons.api"
SCHRITT = 480  # Sekunden zwischen zwei Stützstellen der ISS. Mit acht Stützstellen weicht die Website davon höchstens rund 0,2 km ab.
MAG = 12.0  # so hell muss ein Komet in den nächsten Wochen laut Vorhersage werden
TAGE = 45
HOECHSTENS = 15
MU = 0.01720209895**2  # Sonne, AE³/Tag²


def hole(url, versuche=4):
    for i in range(versuche):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return r.read().decode()
        except OSError:
            if i == versuche - 1:
                raise
            time.sleep(5 * 2**i)


# ---- ISS ----
def lies_oem(text):
    """Zeilen der Bahnvorhersage: Zeit, Ort in km, Geschwindigkeit in km/s. Bezug ist J2000 mit der Erde in der Mitte."""
    if "EME2000" not in text or "UTC" not in text:
        raise ValueError("Unerwartetes Bezugssystem in der Bahnvorhersage der ISS")
    zeilen = {}
    for z in text.splitlines():
        p = z.split()
        if len(p) == 7 and p[0][:2] == "20" and "T" in p[0]:
            zeilen[datetime.fromisoformat(p[0]).replace(tzinfo=timezone.utc).timestamp()] = [float(x) for x in p[1:]]
    if len(zeilen) < 100:
        raise ValueError("Die Bahnvorhersage der ISS ist unvollständig")
    return sorted(zeilen.items())


def raster(zeilen, schritt=SCHRITT):
    """Gleichmäßige Stützstellen. Rund um Bahnmanöver stehen die Zeilen enger, deshalb wird dazwischen interpoliert (kubisch nach Hermite)."""
    orte, i, t = [], 0, zeilen[0][0]
    while t <= zeilen[-1][0]:
        while i < len(zeilen) - 2 and zeilen[i + 1][0] <= t:
            i += 1
        (a, p), (b, q) = zeilen[i], zeilen[i + 1]
        h, s = b - a, (t - a) / (b - a)
        if h > 600:
            raise ValueError("Lücke in der Bahnvorhersage der ISS")
        f = (2 * s**3 - 3 * s**2 + 1, (s**3 - 2 * s**2 + s) * h, 3 * s**2 - 2 * s**3, (s**3 - s**2) * h)
        orte += [round((f[0] * p[k] + f[1] * p[k + 3] + f[2] * q[k] + f[3] * q[k + 3]) * 10) for k in range(3)]
        t += schritt
    return {"von": int(zeilen[0][0]), "schritt": schritt, "p": orte}


# ---- Kometen ----
def ort(e, q, i, om, w, tp, jd):
    """Ort in der Ekliptik (J2000) in AE. Universelle Variable, gilt für Ellipse, Parabel und Hyperbel. Dieselbe Rechnung steht in bahnen.js."""
    t, a = jd - tp, (1 - e) / q

    def stumpff(z):
        if abs(z) < 1e-3:
            return 0.5 - z / 24 + z * z / 720, 1 / 6 - z / 120 + z * z / 5040
        r = math.sqrt(abs(z))
        return ((1 - math.cos(r)) / z, (r - math.sin(r)) / r**3) if z > 0 else ((math.cosh(r) - 1) / -z, (math.sinh(r) - r) / r**3)

    ziel, k = math.sqrt(MU) * abs(t), lambda x: q * x + e * x**3 * stumpff(a * x * x)[1]
    lo, hi = 0.0, 1.0
    while k(hi) < ziel:
        hi *= 2
    for _ in range(80):
        m = (lo + hi) / 2
        lo, hi = (m, hi) if k(m) < ziel else (lo, m)
    x = math.copysign(lo, t)
    c, s = stumpff(a * x * x)
    p, r = q - x * x * c, (t - x**3 * s / math.sqrt(MU)) * math.sqrt(MU * (1 + e) / q)
    i, om, w = (math.radians(v) for v in (i, om, w))
    P = (math.cos(w) * math.cos(om) - math.sin(w) * math.cos(i) * math.sin(om), math.cos(w) * math.sin(om) + math.sin(w) * math.cos(i) * math.cos(om), math.sin(w) * math.sin(i))
    Q = (-math.sin(w) * math.cos(om) - math.cos(w) * math.cos(i) * math.sin(om), -math.sin(w) * math.sin(om) + math.cos(w) * math.cos(i) * math.cos(om), math.cos(w) * math.sin(i))
    return [p * u + r * v for u, v in zip(P, Q)]


def erde(jd):
    """Ort der Erde auf rund 0,01 Grad, reicht für die Helligkeit."""
    n = jd - 2451545
    g = math.radians(357.528 + 0.9856003 * n)
    l = math.radians(280.460 + 0.9856474 * n + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g) - 0.0000382 * n)
    r = 1.00014 - 0.01671 * math.cos(g) - 0.00014 * math.cos(2 * g)
    return [-r * math.cos(l), -r * math.sin(l), 0]


def helligkeit(bahn, m1, k1, jd):
    o = ort(*bahn, jd)
    return m1 + 5 * math.log10(math.dist(o, erde(jd))) + k1 * math.log10(math.hypot(*o))


julianisch = lambda d: d.timestamp() / 86400 + 2440587.5


def horizons(name, **mehr):
    felder = {"format": "json", "COMMAND": f"'DES={name};CAP;NOFRAG'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'", "CSV_FORMAT": "'YES'"}
    felder |= {k: f"'{v}'" for k, v in mehr.items()}
    time.sleep(1)  # eine Anfrage nach der anderen, wie vom JPL gewünscht
    text = json.loads(hole(HORIZONS + "?" + urllib.parse.urlencode(felder)))
    if "$$SOE" not in text.get("result", ""):
        raise ValueError(f"Horizons kennt {name} nicht: {str(text)[:300]}")
    return [[x.strip() for x in z.split(",")] for z in text["result"].split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()]


def kometen(jetzt, probe):
    felder = ["full_name", "pdes", "e", "q", "i", "om", "w", "tp", "M1", "K1"]
    roh = json.loads(hole(SBDB + "?" + urllib.parse.urlencode({"fields": ",".join(felder), "sb-kind": "c"})))
    if len(roh.get("data", [])) < 1000:
        raise ValueError("Die Kometenliste des JPL ist unvollständig")
    tag, auswahl = julianisch(jetzt), []
    for zeile in roh["data"]:
        k = dict(zip(roh["fields"], zeile))
        if any(k[f] is None for f in felder):
            continue
        bahn = [float(k[f]) for f in ("e", "q", "i", "om", "w", "tp")]
        # Vor langer Zeit einmal beobachtete Kometen ohne Wiederkehr sind weit weg und fallen über die Helligkeit heraus
        try:
            hell = min(helligkeit(bahn, float(k["M1"]), float(k["K1"]), tag + d) for d in range(0, TAGE + 1, 5))
        except (ValueError, OverflowError, ZeroDivisionError):
            continue
        if hell <= MAG:
            auswahl.append((hell, k))
    auswahl.sort(key=lambda x: x[0])
    liste, vergleich = [], []
    tage = [(jetzt + timedelta(days=d)).strftime("%Y-%m-%d") for d in (10, 11)]
    for hell, k in auswahl[:HOECHSTENS]:
        try:
            z = horizons(k["pdes"], EPHEM_TYPE="ELEMENTS", CENTER="500@10", REF_PLANE="ECLIPTIC", OUT_UNITS="AU-D", TP_TYPE="ABSOLUTE", START_TIME=tage[0], STOP_TIME=tage[1], STEP_SIZE="1d")[0]
        except ValueError as f:  # zum Beispiel ein zerbrochener Komet ohne eigene Bahn
            print("Ausgelassen:", f)
            continue
        # Spalten: JDTDB, Datum, EC, QR, IN, OM, W, Tp, N, MA, TA, A, AD, PR
        e, q, i, om, w, tp = (float(x) for x in z[2:8])
        liste.append({"id": k["pdes"], "name": " ".join(k["full_name"].split()), "e": e, "q": q, "i": i, "om": om, "w": w, "tp": tp, "m": float(k["M1"]), "k": float(k["K1"])})
        print(f"{liste[-1]['name']}: bis {hell:.1f} mag")
        if probe:
            z = horizons(k["pdes"], EPHEM_TYPE="OBSERVER", CENTER="500@399", QUANTITIES="1,9,20", ANG_FORMAT="DEG", EXTRA_PREC="YES", START_TIME=tage[0], STOP_TIME=(jetzt + timedelta(days=35)).strftime("%Y-%m-%d"), STEP_SIZE="8d")
            vergleich.append([k["pdes"], *z])
    if probe:
        print("VERGLEICH", json.dumps(vergleich))
    return {"kometen": liste}


def main():
    ziel, probe = Path(sys.argv[1]), "--probe" in sys.argv
    ziel.mkdir(parents=True, exist_ok=True)
    jetzt, fehler = datetime.now(timezone.utc), 0
    for name, baue in (("iss", lambda: raster(lies_oem(hole(ISS)))), ("kometen", lambda: kometen(jetzt, probe))):
        try:
            d = {"stand": int(jetzt.timestamp()), **baue()}
        except (OSError, ValueError, KeyError) as f:
            fehler += 1
            print(f"::warning::{name}: {type(f).__name__}: {f}")
            continue
        text = json.dumps(d, separators=(",", ":"), ensure_ascii=False)
        (ziel / f"{name}.json").write_text(text)
        print(f"{name}.json: {len(text) // 1024} KB")
        if probe and name == "kometen":
            print("DATEI", text)
    sys.exit(1 if fehler else 0)


if __name__ == "__main__":
    main()

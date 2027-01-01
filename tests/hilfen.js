// Gemeinsames für alle Tests: feste Uhrzeit, ein erfundener Ort, nachgestelltes Wetter.
// Kein Test spricht mit einem echten Dienst. Jeder Fehler im Browser lässt den Test scheitern.
const zlib = require('zlib');
const { test: basis, expect } = require('@playwright/test');

const VOR = 'sternenentdecker.';
// Kassel, frei erfundener Garten
const ORT = {
  id: 'ort-test', name: 'Testgarten', lat: 51.32, lon: 9.5, ort: 'Kassel', umgebung: 'haeuser', himmel: 'dorf',
  h: [10, 10, 10, 10, 10, 10, 10, 10], lampe: null, geschaetzt: false, notiz: '', fotos: {},
};
const MIT_ORT = { orte: { [ORT.id]: ORT }, ort: ORT.id };
const STUNDE = 3600e3;
const BAHNEN = { iss: require('./daten/iss.json'), kometen: require('./daten/kometen.json') };

// Vorhersage mit festem Wert, damit die Texte vorhersehbar sind. Statt einer Zahl geht auch eine Funktion der Stunde.
const WETTER = { gesamt: 30, tief: 10, mittel: 10, hoch: 25, temp: 8, tau: 2, boe: 10 };
function openMeteo(url, jetzt, w) {
  const q = new URL(url).searchParams, start = Math.floor(jetzt / 864e5) * 864e5 - 864e5;
  const time = Array.from({ length: 9 * 24 }, (_, i) => (start + i * STUNDE) / 1000), reihe = v => time.map((_, i) => typeof v === 'function' ? v(i) : v);
  const einer = { hourly: { time, cloud_cover: reihe(w.gesamt), cloud_cover_low: reihe(w.tief), cloud_cover_mid: reihe(w.mittel), cloud_cover_high: reihe(w.hoch), temperature_2m: reihe(w.temp), dew_point_2m: reihe(w.tau), wind_gusts_10m: reihe(w.boe) } };
  const n = q.get('latitude').split(',').length;
  return n > 1 ? Array.from({ length: n }, () => einer) : einer;
}
function brightSky(jetzt, w) {
  const start = Math.floor(jetzt / 864e5) * 864e5 - 864e5;
  return { weather: Array.from({ length: 10 * 24 }, (_, i) => ({ timestamp: new Date(start + i * STUNDE).toISOString(), cloud_cover: w.gesamt, temperature: w.temp, dew_point: w.tau, wind_gust_speed: w.boe })) };
}
// Fleckenliste der NOAA: zwei Gruppen von gestern, eine ohne Flecken und eine ältere
function flecken(jetzt) {
  const tag = n => new Date(jetzt - n * 864e5).toISOString().slice(0, 10), g = (n, region, latitude, longitude, area, number_spots) => ({ observed_date: tag(n), region, latitude, longitude, area, number_spots });
  return [g(1, 4597, -9, 24, 90, 3), g(1, 4598, 17, 4, 20, 4), g(1, 4596, 4, -32, null, null), g(2, 4590, 5, 10, 300, 9)];
}
// Einfarbig graues Bild für die Wolkenkarte
function graubild(b, h, wert) {
  const teil = (typ, daten) => { const k = Buffer.concat([Buffer.from(typ), daten]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(daten.length); c.writeUInt32BE(zlib.crc32(k)); return Buffer.concat([l, k, c]); };
  const kopf = Buffer.alloc(13); kopf.writeUInt32BE(b, 0); kopf.writeUInt32BE(h, 4); kopf[8] = 8;
  const zeile = Buffer.concat([Buffer.from([0]), Buffer.alloc(b, wert)]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), teil('IHDR', kopf), teil('IDAT', zlib.deflateSync(Buffer.concat(Array(h).fill(zeile)))), teil('IEND', Buffer.alloc(0))]);
}

const test = basis.extend({
  // oeffne({jetzt, daten, wetter, dienste}) startet die App. daten: Inhalt des Speichers, dienste: 'da' | 'ersatz' | 'weg'
  app: async ({ page, baseURL }, use) => {
    const fehler = [], welt = { jetzt: Date.parse('2026-12-28T17:30Z'), wetter: WETTER, dienste: 'da', wolkenbilder: false, abfragen: [] };
    page.on('pageerror', e => fehler.push('Fehler im Programm: ' + (e.stack || e.message)));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fehler.push('Konsole: ' + m.text()); });
    page.on('response', r => { if (r.url().startsWith(baseURL) && r.status() >= 400) fehler.push('Datei fehlt: ' + r.url()); });
    await page.route(u => u.origin !== new URL(baseURL).origin && /^https?:$/.test(u.protocol), route => {
      const url = route.request().url(), { host, pathname } = new URL(url); welt.abfragen.push(url);
      if (host === 'api.open-meteo.com') return welt.dienste === 'da' ? route.fulfill({ json: openMeteo(url, welt.jetzt, welt.wetter) }) : route.fulfill({ status: 429, body: '' });
      if (host === 'api.brightsky.dev') return welt.dienste !== 'weg' ? route.fulfill({ json: brightSky(welt.jetzt, welt.wetter) }) : route.fulfill({ status: 503, body: '' });
      if (host === 'sdo.gsfc.nasa.gov') return welt.dienste === 'da' ? route.fulfill({ body: graubild(64, 64, 200), contentType: 'image/png' }) : route.fulfill({ status: 503, body: '' });
      if (host === 'services.swpc.noaa.gov') return welt.dienste === 'da' ? route.fulfill({ json: welt.flecken ?? flecken(welt.jetzt), headers: { 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 503, body: '' });
      if (host === 'raw.githubusercontent.com') {
        // Bahnen der ISS und der Kometen vom 31.12.2026, siehe werkzeug/bahndaten.py. bahnen: false stellt einen Ausfall nach.
        const bahn = pathname.match(/\/bahndaten\/(iss|kometen)\.json$/)?.[1];
        if (bahn) return welt.bahnen === false ? route.fulfill({ status: 404, body: '' }) : route.fulfill({ json: welt.bahnen?.[bahn] ?? BAHNEN[bahn], headers: { 'access-control-allow-origin': '*' } });
        if (!welt.wolkenbilder) return route.fulfill({ status: 404, body: '' });
        if (pathname.endsWith('stand.json')) {
          const start = Math.floor(welt.jetzt / STUNDE) * STUNDE, stunden = Array.from({ length: 48 }, (_, i) => new Date(start + (i - 3) * STUNDE).toISOString().slice(0, 13).replace(/\D/g, ''));
          return route.fulfill({ json: { d2: { beginn: start / 1000 - 3 * 3600, lauf: 'test', grenzen: [0, 45, 18, 56], stunden } }, headers: { 'access-control-allow-origin': '*' } });
        }
        return route.fulfill({ body: graubild(90, 55, 128), contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } });
      }
      fehler.push('Unerwarteter Abruf: ' + url); return route.abort();
    });
    let laeuft = false;
    const app = {
      welt, fehler,
      async oeffne({ jetzt, daten = MIT_ORT, ...rest } = {}) {
        if (jetzt) welt.jetzt = Date.parse(jetzt);
        Object.assign(welt, rest);
        if (laeuft) await page.clock.setSystemTime(welt.jetzt); else await page.clock.install({ time: welt.jetzt });
        laeuft = true;
        // Erst eine leere Seite unter derselben Adresse, dort den Speicher füllen, dann die App
        await page.route('**/leer', r => r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html>' }));
        await page.goto('/leer');
        await page.evaluate(([vor, d]) => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(vor + k, JSON.stringify(v)); }, [VOR, daten]);
        await page.goto('/index.html');
        await expect(page.locator('#naechte button')).toHaveCount(30);
      },
      bereich: a => page.locator(`#tabs [data-a=${a}]`).click(),
      gespeichert: k => page.evaluate(n => JSON.parse(localStorage.getItem(n)), VOR + k),
      infobox: id => page.evaluate(i => Infobox.oeffne(i), id),
    };
    await use(app);
    expect(fehler, 'Fehler im Browser').toEqual([]);
  },
});

module.exports = { BAHNEN, test, expect, ORT, MIT_ORT, WETTER, VOR, graubild };

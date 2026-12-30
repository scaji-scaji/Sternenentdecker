// Okularskizzen, Milchstraße, Mondkarte und Jupiter-Ereignisse (Version 2.0)
const { test, expect, ORT, MIT_ORT } = require('./hilfen');
const UT = t => Date.parse(t + 'Z'), MINUTE = 60000;
const KAPUTT = /undefined|NaN|\[object|Infinity|null/;

test.describe('Okularskizzen', () => {
  test('Glanzstücke und Planeten haben heile Skizzen, Planeten eine Lupe', async ({ app, page }) => {
    await app.oeffne();
    const l = await page.evaluate(() => [...Skizzen.alle(), 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].map(id => { Infobox.oeffne(id, 0); const f = document.querySelector('#infobox figure'); return { id, html: f?.outerHTML || '', paar: !!f?.classList.contains('paar') }; }));
    expect(l.length).toBe(25);
    for (const { id, html, paar } of l) {
      expect(html, id).toContain('<svg'); expect(html, id).not.toMatch(KAPUTT);
      expect(paar, id).toBe(!/^M\d/.test(id));
    }
  });
  test('Saturns Ringe öffnen sich wie berechnet', async ({ app, page }) => {
    await app.oeffne();
    // Unabhängiger Wert aus der Astronomy Engine (Neigung der Ringe zur Erde)
    for (const t of ['2026-12-28T20:00', '2028-11-01T20:00', '2032-12-01T20:00']) {
      const [a, b] = await page.evaluate(t => [Skizzen.haltung('Saturn', t).neigung, A.Illumination('Saturn', new Date(t)).ring_tilt], UT(t));
      expect(Math.abs(Math.abs(a) - Math.abs(b)), t).toBeLessThan(.3);
    }
  });
});

test.describe('Milchstraße', () => {
  test('Das Raster passt zu bekannten Stellen am Himmel', async ({ app, page }) => {
    await app.oeffne();
    const w = await page.evaluate(() => {
      const l = [...MILCHSTRASSE.matchAll(/([a-p])(\d*)/g)].flatMap(q => Array(+q[2] || 1).fill(q[1].charCodeAt(0) - 97)), bei = (ra, de) => l[Math.round((de + 90) / 1.5) * 240 + Math.round(ra / 1.5) % 240];
      return { felder: l.length, schuetze: bei(271, -28), schwan: bei(306, 40), fuhrmann: bei(86, 29), nordpol: bei(192.9, 27.1), suedpol: bei(12.9, -27.1), grosserBaer: bei(165, 57) };
    });
    expect(w.felder).toBe(240 * 121);
    expect([w.nordpol, w.suedpol, w.grosserBaer]).toEqual([0, 0, 0]);
    expect(w.schwan).toBeGreaterThan(w.fuhrmann); expect(w.schuetze).toBeGreaterThan(w.fuhrmann); expect(w.fuhrmann).toBeGreaterThan(0);
  });
  for (const [wann, jetzt, modus] of [['Nachts liegt sie auf der Karte', '2026-08-12T21:30Z', 'nacht'], ['Am Tag fehlt sie', '2026-08-12T11:00Z', 'tag']]) test(wann, async ({ app, page }) => {
    await app.oeffne({ jetzt });
    await page.locator(`#modus [data-modus=${modus}]`).click();
    await page.evaluate(() => { window.gemalt = 0; const alt = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (b, ...r) { if (b instanceof HTMLCanvasElement && !b.isConnected && this.canvas.id === 'karte') gemalt++; return alt.call(this, b, ...r); }; });
    await app.bereich('himmel');
    await page.waitForTimeout(500);
    const n = await page.evaluate(() => gemalt);
    modus === 'nacht' ? expect(n).toBeGreaterThan(0) : expect(n).toBe(0);
  });
});

test.describe('Jupiter', () => {
  test('Schatten und Großer Roter Fleck stimmen mit veröffentlichten Zeiten überein', async ({ app, page }) => {
    await app.oeffne();
    // Quelle: occult.alokm.com, abgerufen am 30.12.2026, von indischer Zeit in UT umgerechnet (Fleck am 29.12.2026)
    const r = await page.evaluate(([a, b, c]) => {
      const M = 60000, erste = (von, bis, f) => { for (let t = von; t < bis; t += M) if (f(jupiterlage(t))) return t; };
      const eu = x => x.monde[1].schatten, beginn = erste(a, b, eu);
      return { beginn, ende: erste(beginn, beginn + 5 * 36e5, x => !eu(x)), fleck: erste(c, c + 2 * 36e5, x => x.fleck >= 0 && x.fleck < 30) };
    }, [UT('2026-12-28T12:00'), UT('2026-12-31T00:00'), UT('2026-12-29T19:15')]);
    const minuten = (t, s) => { const [h, m] = s.split(':'); return Math.abs((t / MINUTE) % 1440 - h * 60 - m); };
    expect(minuten(r.beginn, '14:02')).toBeLessThan(4);
    expect(minuten(r.ende, '16:56')).toBeLessThan(4);
    expect(minuten(r.fleck, '20:13')).toBeLessThan(8);
  });
  test('Unter „Termine“ stehen nur Zeiten, zu denen Jupiter am Ort frei steht, und führen zum Himmel', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('termine');
    const feld = page.locator('#jupiterTermine');
    await expect(feld).toContainText('Großer Roter Fleck');
    expect(await feld.innerText()).not.toMatch(KAPUTT);
    const l = await page.evaluate(() => Array.from({ length: 30 }, (_, n) => jupiterNacht(n)).flat().map(e => ({ alt: e.alt, sonne: hor(matrix(e.t), koerper('Sun', e.t))[1] })));
    expect(l.length).toBeGreaterThan(10);
    for (const e of l) { expect(e.alt).toBeGreaterThan(9); expect(e.sonne).toBeLessThan(0); }
    await feld.locator('.ev summary').first().click();
    await feld.locator('[data-jup]').first().click();
    await expect(page.locator('#vHimmel')).toBeVisible();
  });
});

test.describe('Mondkarte', () => {
  // Länge und Breite aus dem Namensverzeichnis des USGS für die IAU, abgerufen am 30.12.2026. Kraterpaare und Gebirge: Mitte, von Hand geprüft.
  const USGS = { langrenus: [61, -8.9], petavius: [60.8, -25.4], endymion: [56.5, 53.6], cleomedes: [55.5, 27.6], messier: [47.7, -1.9], fracastorius: [33.1, -21.4], posidonius: [30, 31.9], maurolycus: [13.9, -41.8], cassini: [4.6, 40.3], piton: [-.9, 40.7], arzachel: [-1.9, -18.3], archimedes: [-4, 29.7], langewand: [-7.7, -21.7], pico: [-8.9, 45.8], plato: [-9.4, 51.6], tycho: [-11.2, -43.3], eratosthenes: [-11.3, 14.5], clavius: [-14.7, -58.6], kopernikus: [-20.1, 9.6], bullialdus: [-22.3, -20.7], iridum: [-31.7, 45], kepler: [-38, 8.1], gassendi: [-40, -17.6], schickard: [-55.1, -44.4], pythagoras: [-63, 63.7], grimaldi: [-68.4, -5.4], crisium: [59.1, 16.2], altai: [23.1, -24.3], alpental: [3.6, 49.2], apollo11: [23.5, .7], aristarch: [-47.5, 23.7], atlas: [44.4, 46.7], aristoteles: [17.3, 50.2], theophilus: [26.3, -11.5], ptolemaeus: [-1.8, -9.2] };
  const HALBMOND = '2027-01-15T18:00Z';
  test('Krater liegen, wo das amtliche Verzeichnis sie nennt', async ({ app, page }) => {
    await app.oeffne();
    const l = await page.evaluate(() => MONDZIELE);
    expect(new Set(l.map(z => z[5])).size).toBe(38);
    const paar = ['aristarch', 'atlas', 'aristoteles', 'theophilus', 'ptolemaeus'];
    for (const [id, [lon, lat]] of Object.entries(USGS)) {
      const z = l.find(q => q[5] === id), erlaubt = paar.includes(id) ? 3.5 : .15;
      expect(Math.abs(z[1] - lon), id).toBeLessThan(erlaubt); expect(Math.abs(z[3] - lat), id).toBeLessThan(erlaubt);
    }
  });
  test('Mondmitte und Licht stimmen mit der Astronomy Engine überein', async ({ app, page }) => {
    await app.oeffne();
    for (const t of ['2026-12-28T22:00', '2027-01-15T18:00', '2027-06-10T21:00']) {
      const r = await page.evaluate(t => { const L = Mond.stellung(t), l = A.Libration(new Date(t)), g = 180 / Math.PI, [x, y, z] = L.zu, s = L.sonne; return { lon: Math.atan2(y, x) * g - l.elon, lat: Math.asin(z) * g - l.elat, hell: (1 + L.zu.reduce((a, v, i) => a + v * s[i], 0)) / 2 - A.Illumination('Moon', new Date(t)).phase_fraction }; }, UT(t));
      // Vom Ort aus gesehen verschiebt sich die Mitte um bis zu ein Grad
      expect(Math.abs(r.lon), t).toBeLessThan(1.5); expect(Math.abs(r.lat), t).toBeLessThan(1.5); expect(Math.abs(r.hell), t).toBeLessThan(.02);
    }
  });
  test('Krater antippen, abhaken, behalten und sichern', async ({ app, page }) => {
    await app.oeffne({ jetzt: HALBMOND });
    await app.infobox('Moon');
    await page.locator('#infoMond').click();
    await expect(page.locator('#mondkarte')).toBeVisible();
    await expect(page.locator('#mLaden')).toBeHidden();
    await page.locator('#mListe [data-mond]').first().click();
    const name = await page.locator('#mInfo h3').textContent();
    expect(await page.locator('#mondkarte').innerText()).not.toMatch(KAPUTT);
    // Auch nach dem Vergrößern bleibt die Auswahl, und das Ziel ist im Bild
    await page.locator('#mPlus').click(); await page.locator('#mPlus').click();
    await expect(page.locator('#mInfo h3')).toHaveText(name);
    await expect(page.locator('#mMarken circle.an')).toHaveCount(1);
    await page.locator('#mGesehen').click();
    const da = await app.gespeichert('mond');
    expect(Object.values(da)).toEqual(['2027-01-15']);
    await page.reload();
    expect((await page.evaluate(() => Mond.anzahl()))).toEqual([1, 38]);
    const laden = page.waitForEvent('download');
    await page.evaluate(() => document.getElementById('sichern').click());
    const datei = await (await laden).path();
    expect(JSON.parse(require('fs').readFileSync(datei, 'utf8')).mond).toEqual(da);
  });
  test('Tippen auf das Bild wählt, was dort liegt', async ({ app, page }) => {
    await app.oeffne({ jetzt: HALBMOND });
    await page.evaluate(() => Mond.oeffne(0));
    await expect(page.locator('#mLaden')).toBeHidden();
    const k = page.locator('#mMarken circle.lohnt').first(), r = await k.boundingBox();
    await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    await expect(page.locator('#mInfo h3')).toBeVisible();
    await expect(page.locator('#mMarken circle.an')).toHaveCount(1);
  });
  test('Alle 30 Nächte lassen sich durchblättern, ohne Überbreite', async ({ app, page }) => {
    await app.oeffne();
    await page.evaluate(() => Mond.oeffne(0));
    for (let n = 0; n < 29; n++) {
      expect(await page.locator('#mondkarte').innerText(), 'Nacht ' + n).not.toMatch(KAPUTT);
      await page.locator('#mNach').click();
    }
    await expect(page.locator('#mNach')).toBeDisabled();
    expect(await page.evaluate(() => { const r = document.querySelector('#mondkarte .rolle'); return r.scrollWidth - r.clientWidth; })).toBeLessThanOrEqual(0);
  });
  test('Ohne Mondbild bleiben die Ziele antippbar', async ({ app, page }) => {
    await page.route('**/bilder/mond.webp', r => r.abort());
    await app.oeffne({ jetzt: HALBMOND });
    await page.evaluate(() => Mond.oeffne(0));
    await expect(page.locator('#mLaden')).toContainText('nicht laden');
    await page.locator('#mListe [data-mond]').first().click();
    await expect(page.locator('#mInfo h3')).toBeVisible();
  });
});

// Dachkante abfahren: nachgestelltes Handy mit Kamera, Kompass und Drehsensor
const { test, expect, ORT, MIT_ORT } = require('./hilfen');

// Häuserzeile: Giebel im Südosten, Lücke im Westen, sonst sanft gewellt
const hoehe = az => { const d = Math.abs(az - 135); return d < 30 ? 38 - d * 0.6 : az > 255 && az < 290 ? 4 : 16 + 5 * Math.sin(az * Math.PI / 60); };
const ENTWURF = { ...ORT, id: 'ort-neu', name: 'Neuer Hof', h: Array(8).fill(15), neu: true, behalten: true, selbst: Array(8).fill(false), auge: Array(8).fill(0.5), schritt: 2 };

// phone.az und phone.h sagen, wohin die Rückseite zeigt. Der Drehsensor zählt ab einer beliebigen Richtung.
async function handy(page, { kamera = true, kompass = true } = {}) {
  await page.evaluate(([kamera, kompass]) => {
    window.phone = { az: 0, h: -80 };
    const melde = (typ, alpha, absolute) => dispatchEvent(new DeviceOrientationEvent(typ, { alpha: ((alpha % 360) + 360) % 360, beta: 90 + phone.h, gamma: 0, absolute }));
    window.sensor = () => { const a = Bewegung.missweisung(51.32, 9.5) - phone.az; if (kompass) melde('deviceorientationabsolute', a, true); melde('deviceorientation', a + 77, false); };
    setInterval(sensor, 40);
    const l = document.createElement('canvas'); l.width = 960; l.height = 1280;
    window.spuren = [];
    navigator.mediaDevices.getUserMedia = async () => {
      if (!kamera) throw new DOMException('', 'NotAllowedError');
      const x = l.getContext('2d'); setInterval(() => { x.fillStyle = '#6fa6c4'; x.fillRect(0, 0, 960, 1280); x.fillStyle = '#754'; x.fillRect(0, 640, 960, 640); }, 100);
      const s = l.captureStream(10); spuren.push(...s.getTracks()); return s;
    };
  }, [kamera, kompass]);
}
async function bisLos(app, page, wahl) {
  await app.oeffne({ daten: { ...MIT_ORT, entwurfOrt: { ...ENTWURF, ...wahl?.entwurf } } });
  await handy(page, wahl);
  await app.bereich('einrichten');
  await page.locator('#b_liste [data-bereich=orte]').click();
  await page.locator('[data-weiter]').click();
  await page.locator('#eInhalt [data-abfahren]').click();
}
// Schwenkt von Grad zu Grad entlang der Kante, bei jedem Bild ein Stück
const schwenke = (page, von, bis, f = hoehe) => page.evaluate(([von, bis, tab]) => new Promise(ok => {
  let az = von; const n = () => { if (az > bis) { ok(); return; } phone.az = az; phone.h = tab[((az % 360) + 360) % 360]; sensor(); az += 1; requestAnimationFrame(n); }; n();
}), [von, bis, Array.from({ length: 360 }, (_, i) => f(i))]);
const los = async page => {
  await expect(page.locator('#kTitel')).toHaveText('Ziele auf eine Dachkante');
  await page.evaluate(h => { phone.az = 0; phone.h = h; }, hoehe(0));
  await expect(page.locator('#kOrt')).toHaveText(/^Norden, 1[5-7]° hoch$/);
  await page.locator('#kPause').click();
};

test('Einmal rundherum ergibt die echte Dachkante und acht Fotos', async ({ app, page }) => {
  await bisLos(app, page); await los(page);
  await schwenke(page, 0, 368);
  await expect(page.locator('#abfahren')).toBeHidden();
  await expect(page.locator('#eTitel')).toHaveText('Passt der Rundblick?');
  await expect.poll(async () => Object.keys((await app.gespeichert('entwurfOrt')).fotos).length).toBe(8);
  const d = await app.gespeichert('entwurfOrt');
  expect(d.kontur).toHaveLength(240);
  // Der Giebel darf von der Glättung höchstens leicht gekappt werden
  const daneben = d.kontur.map((h, j) => [j * 1.5, Math.abs(h - hoehe(j * 1.5))]).filter(([az]) => ![105, 165, 255, 290].some(k => Math.abs(k - az) < 5));
  expect(Math.max(...daneben.map(x => x[1]))).toBeLessThan(2.5);
  expect(d.h[3]).toBeGreaterThan(35); expect(d.selbst.every(Boolean)).toBe(true);
  // Kamera aus, Himmelskarte unberührt
  expect(await page.evaluate(() => spuren.every(t => t.readyState === 'ended') && !document.documentElement.classList.contains('folgt'))).toBe(true);

  for (let i = 0; i < 3; i++) await page.locator('#eWeiter').click();
  await expect(page.locator('#ortName')).toHaveText('Neuer Hof');
  const o = (await app.gespeichert('orte'))['ort-neu'];
  expect(o.geschaetzt).toBe(false); expect(o.kontur).toEqual(d.kontur);
  // Die App rechnet damit, auch nach dem nächsten Start
  await page.reload();
  await expect.poll(() => page.evaluate(() => [horizont(135) > 35, horizont(272) < 6, horizont(359.9) > 14])).toEqual([true, true, true]);
  await app.bereich('himmel');
});

test('Zurückfahren überschreibt, und ein Teil allein lässt den Rest geschätzt', async ({ app, page }) => {
  await bisLos(app, page); await los(page);
  await schwenke(page, 0, 100, () => 60);
  await page.evaluate(() => { phone.az = 0; });
  await page.locator('#kPause').click();
  await expect(page.locator('#kTitel')).toHaveText('Angehalten');
  await page.evaluate(() => { phone.h = 20; });
  await expect(page.locator('#kOrt')).toHaveText('Norden, 20° hoch');
  await page.locator('#kPause').click();
  await schwenke(page, 0, 100, () => 20);
  await page.locator('#kFertig').click();
  await expect(page.locator('#eInhalt')).toContainText('Noch nicht abgefahren: Norden, Südosten, Süden, Südwesten, Westen, Nordwesten.');
  const d = await app.gespeichert('entwurfOrt');
  expect(d.kontur[30]).toBeCloseTo(20, 0); expect(d.kontur[120]).toBeCloseTo(15, 0);
  expect(d.selbst).toEqual([false, true, true, false, false, false, false, false]);
});

test('Rundblick drehen und eine Richtung von Hand ändern', async ({ app, page }) => {
  const kontur = Array.from({ length: 240 }, (_, j) => j === 90 ? 40 : 10);
  await app.oeffne({ daten: { ...MIT_ORT, entwurfOrt: { ...ENTWURF, kontur, h: [10, 10, 10, 40, 10, 10, 10, 10], schritt: 11 } } });
  await app.bereich('einrichten');
  await page.locator('#b_liste [data-bereich=orte]').click();
  await page.locator('[data-weiter]').click();
  await page.locator('[data-drehen="3"]').click();
  expect((await app.gespeichert('entwurfOrt')).kontur.indexOf(40)).toBe(92);
  await page.locator('[data-zu="3"]').click();
  await page.locator('#eInhalt [data-hoehe="20"]').click();
  await page.locator('#eWeiter').click();
  const d = await app.gespeichert('entwurfOrt');
  expect(d.kontur[90]).toBe(20); expect(d.kontur[0]).toBe(10); expect(d.h[3]).toBe(20);
});

test('Gesperrte Kamera wird erklärt, von Hand geht es weiter', async ({ app, page }) => {
  await bisLos(app, page, { kamera: false });
  await expect(page.locator('#kTitel')).toHaveText('Die Kamera ist gesperrt');
  await page.locator('#kZu').click();
  await page.locator('#eInhalt [data-vonhand]').click();
  await expect(page.locator('#eTitel')).toHaveText('Norden (1 von 8)');
});

test('Ohne Kompass wird nichts Geratenes aufgezeichnet', async ({ app, page }) => {
  await bisLos(app, page, { kompass: false });
  await expect(page.locator('#kTitel')).toHaveText('Dieses Handy meldet keine Himmelsrichtung', { timeout: 10000 });
  await expect(page.locator('#kPause')).toBeHidden();
});

test('Abbrechen und die Zurück-Geste schalten die Kamera aus und ändern nichts', async ({ app, page }) => {
  await bisLos(app, page); await los(page);
  await schwenke(page, 0, 60);
  await page.goBack();
  await expect(page.locator('#abfahren')).toBeHidden();
  await expect(page.locator('#eTitel')).toHaveText('Was verdeckt den Himmel?');
  await expect.poll(() => page.evaluate(() => spuren.every(t => t.readyState === 'ended'))).toBe(true);
  expect((await app.gespeichert('entwurfOrt')).kontur ?? null).toBe(null);
});

test('Beschädigte Kontur wird verworfen, der Ort bleibt', async ({ app, page }) => {
  await app.oeffne({ daten: { orte: { [ORT.id]: { ...ORT, kontur: [1, null, 'x'] } }, ort: ORT.id } });
  await expect(page.locator('#ortName')).toHaveText('Testgarten');
  expect(await page.evaluate(() => [umriss.kontur, Math.round(horizont(0))])).toEqual([null, 10]);
});

test('Ohne Touchscreen führt die Einrichtung direkt zu den Höhen von Hand', async ({ browser, baseURL }) => {
  const k = await browser.newContext({ baseURL, isMobile: false, hasTouch: false }), page = await k.newPage();
  await page.route(u => u.origin !== new URL(baseURL).origin, r => r.abort());
  await page.goto('/index.html');
  await page.evaluate(e => localStorage.setItem('sternenentdecker.entwurfOrt', JSON.stringify(e)), ENTWURF);
  await page.reload();
  await page.locator('#tabs [data-a=einrichten]').click();
  await page.locator('#b_liste [data-bereich=orte]').click();
  await page.locator('[data-weiter]').click();
  await expect(page.locator('#eInhalt [data-abfahren]')).toBeHidden();
  await expect(page.locator('.ohneKamera')).toBeVisible();
  await expect(page.locator('#eInhalt [data-vonhand]')).toBeVisible();
  await k.close();
});

test('Aus einer zittrigen Messung werden gerade Kanten und eine senkrechte Wand', async ({ app, page }) => {
  await app.oeffne();
  const r = await page.evaluate(() => {
    // Haus mit 35° bis 120°, daneben ein Giebel, sonst flach. Die Wand ist beim Abfahren über 4,5° verschliffen.
    const echt = az => az < 60 ? 12 : az < 120 ? 35 : az < 160 ? 12 : az < 180 ? 12 + (az - 160) * .7 : az < 200 ? 26 - (az - 180) * .7 : 12;
    const roh = Array.from({ length: 240 }, (_, j) => (echt(j * 1.5 - 1.5) + echt(j * 1.5) + echt((j * 1.5 + 1.5) % 360)) / 3 + .8 * Math.sin(j * 1.9) + .5 * Math.sin(j * .8));
    const g = glaette(roh), daneben = g.k.map((h, j) => Math.abs(h - echt(j * 1.5))).filter((_, j) => ![40, 80].some(w => Math.abs(j - w) <= 1));
    umriss = { ...umriss, kontur: roh };
    return { ecken: g.ecken.length, waende: [...g.wand].map(q => q * 1.5), daneben: Math.max(...daneben), haus: horizont(90), davor: horizont(125) };
  });
  expect(r.ecken).toBeLessThan(18);
  expect(r.waende).toHaveLength(2);
  expect(Math.abs(r.waende[0] - 60)).toBeLessThanOrEqual(3); expect(Math.abs(r.waende[1] - 120)).toBeLessThanOrEqual(3);
  expect(r.daneben).toBeLessThan(3);
  expect(Math.abs(r.haus - 35)).toBeLessThan(1.5); expect(Math.abs(r.davor - 12)).toBeLessThan(2);
});

test('Jede Messung ergibt eine brauchbare Kante und eine Karte ohne Fehler', async ({ app, page }) => {
  await app.oeffne(); await app.bereich('himmel');
  const schlecht = await page.evaluate(() => {
    let s = 7; const zufall = () => (s = s * 16807 % 2147483647) / 2147483647, reihen = [Array(240).fill(0), Array(240).fill(85), Array.from({ length: 240 }, (_, j) => j % 2 * 60), Array.from({ length: 240 }, (_, j) => j < 120 ? 5 : 50), Array.from({ length: 240 }, (_, j) => j === 0 ? 40 : 3)];
    for (let n = 0; n < 60; n++) { let h = 20; reihen.push(Array.from({ length: 240 }, () => h = zufall() < .04 ? zufall() * 80 : Math.max(0, Math.min(85, h + (zufall() - .5) * 4)))); }
    const cx = document.createElement('canvas').getContext('2d'), alt = umriss, r = [];
    reihen.forEach((k, i) => { const g = glaette(k); if (g.k.length !== 240 || !g.k.every(h => Number.isFinite(h) && h >= 0 && h < 90)) r.push(i); umriss = { ...alt, kontur: k }; for (const b of [0, 100, 200, 300]) haeuserzeile(cx, v => [v[0] * 100, v[2] * 100], b, false); });
    umriss = alt; return r;
  });
  expect(schlecht).toEqual([]);
});

// Zählt eine halbe Sekunde lang, wie oft die Karte mit welcher Farbe füllt
const sammle = page => page.evaluate(async () => {
  const P = CanvasRenderingContext2D.prototype, fill = P.fill, f = {};
  P.fill = function (...a) { f[this.fillStyle] = (f[this.fillStyle] || 0) + 1; return fill.apply(this, a); };
  await new Promise(r => setTimeout(r, 500)); P.fill = fill; return f;
});

test.describe('Häuser bei „Handy folgen“', () => {
  const KONTUR = Array.from({ length: 240 }, (_, j) => j < 80 ? 40 : 10);
  // Zeigt nach Osten und sammelt, mit welchen Farben die Karte Flächen füllt: Fensterrahmen und Laub gibt es nur bei Hindernissen
  const folge = async (app, page, ort, vorher = async () => {}) => {
    await app.oeffne({ daten: { orte: { [ORT.id]: { ...ORT, ...ort } }, ort: ORT.id } }); await app.bereich('himmel'); await vorher();
    await page.evaluate(() => {
      window.phone = { az: 90, h: 20 };
      setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: ((Bewegung.missweisung(platz.lat, platz.lon) - phone.az) % 360 + 360) % 360, beta: 90 + phone.h, gamma: 0, absolute: true })), 50);
    });
    await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible(); await expect(page.locator('#bOrt')).toHaveText('Osten, 20° hoch');
    const farben = await sammle(page);
    expect(Object.keys(farben).length).toBeGreaterThan(1);
    return { fenster: farben['#8d918a'] > 0, laub: farben['#0f2a20'] > 0 };
  };
  test('Ein abgefahrener Ort zeigt seine Häuser', async ({ app, page }) => { expect(await folge(app, page, { kontur: KONTUR, geschaetzt: true })).toEqual({ fenster: true, laub: false }); });
  test('Von Hand eingetragene Höhen zählen auch, mit Bäumen als Bäume', async ({ app, page }) => { expect(await folge(app, page, { umgebung: 'baeume' })).toEqual({ fenster: false, laub: true }); });
  test('Ohne gemessene Höhen bleibt die Landschaft', async ({ app, page }) => { expect(await folge(app, page, { geschaetzt: true })).toEqual({ fenster: false, laub: false }); });
  test('Sind „Hindernisse“ ausgeschaltet, bleibt die Landschaft', async ({ app, page }) => { expect(await folge(app, page, { kontur: KONTUR }, () => page.locator('#durch').click())).toEqual({ fenster: false, laub: false }); });
  test('Ein Ziel hinter dem Haus wird als verdeckt gemeldet', async ({ app, page }) => {
    await folge(app, page, { kontur: Array(240).fill(80) }, () => page.evaluate(() => App.zeige(0, Date.now(), 'Saturn')));
    await expect(page.locator('#bWeg')).toContainText('gerade verdeckt');
  });
});

test('Die Sonnenwarnung bei „Handy folgen“ bleibt auch vor einem Haus sichtbar', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2026-12-30T11:20Z', daten: { orte: { [ORT.id]: { ...ORT, kontur: Array(240).fill(60) } }, ort: ORT.id } }); await app.bereich('himmel');
  await page.evaluate(() => { const [az, h] = hor(matrix(Date.now()), koerper('Sun', Date.now())); setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: ((Bewegung.missweisung(platz.lat, platz.lon) - az) % 360 + 360) % 360, beta: 90 + h, gamma: 0, absolute: true })), 50); });
  await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible(); await expect(page.locator('#bOrt')).toContainText('Süden');
  // In der Bildmitte steht die gelbe Sonnenscheibe, nicht die Hauswand
  await expect.poll(() => page.evaluate(() => { const c = document.getElementById('karte'), d = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return d[0] > 200 && d[1] > 180; })).toBe(true);
});

test('Beim Blick zum Zenit stehen auch die Häuser im Rücken da', async ({ app, page }) => {
  await app.oeffne({ daten: { orte: { [ORT.id]: { ...ORT, kontur: Array(240).fill(50) } }, ort: ORT.id } }); await app.bereich('himmel');
  // Ein Bild zeichnen und merken, in welchen Himmelsrichtungen Fenster stehen: rund um die Bildmitte darf keine große Lücke sein
  await page.waitForTimeout(3500);
  const luecke = await page.evaluate(async () => {
    const P = CanvasRenderingContext2D.prototype, moveTo = P.moveTo, fill = P.fill, cv = document.getElementById('karte'), v = []; let p = [0, 0];
    P.moveTo = function (...a) { p = a; return moveTo.apply(this, a); }; P.fill = function (...a) { if (this.fillStyle === '#8d918a') v.push(Math.atan2(p[0] - cv.clientWidth / 2, p[1] - cv.clientHeight / 2) / RAD); return fill.apply(this, a); };
    document.querySelectorAll('#richtung button')[8].click(); await new Promise(r => setTimeout(r, 500)); P.moveTo = moveTo; P.fill = fill; v.sort((a, b) => a - b); return Math.max(...v.map((w, i) => i + 1 < v.length ? v[i + 1] - w : v[0] + 360 - w));
  });
  expect(luecke).toBeLessThan(40);
});

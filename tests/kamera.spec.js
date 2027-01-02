// Kamerabild hinter dem Himmel bei „Handy folgen“, mit nachgestellter Kamera und Lage
const { test, expect, ORT } = require('./hilfen');

async function handy(page, { kamera = true } = {}) {
  await page.evaluate(kamera => {
    window.phone = { az: 185, h: 35 }; window.spuren = [];
    setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: ((Bewegung.missweisung(platz.lat, platz.lon) - phone.az) % 360 + 360) % 360, beta: 90 + phone.h, gamma: 0, absolute: true })), 50);
    const l = document.createElement('canvas'); l.width = 960; l.height = 1280; const x = l.getContext('2d'); setInterval(() => { x.fillStyle = '#00ff00'; x.fillRect(0, 0, 960, 1280); }, 60);
    navigator.mediaDevices.getUserMedia = async () => { if (!kamera) throw new DOMException('', 'NotAllowedError'); const s = l.captureStream(15); spuren.push(...s.getTracks()); return s; };
  }, kamera);
  await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible();
}
const offen = page => page.evaluate(() => spuren.filter(t => t.readyState === 'live').length);
// Alle auf die Karte geschriebenen Texte eines Augenblicks
const texte = page => page.evaluate(async () => { const P = CanvasRenderingContext2D.prototype, alt = P.fillText, l = new Set(); P.fillText = function (...a) { l.add(a[0]); return alt.apply(this, a); }; await new Promise(r => setTimeout(r, 400)); P.fillText = alt; return [...l]; });
const START = { jetzt: '2026-12-30T17:20Z' };

test('Die Kamera liegt an jedem Ort hinter dem Himmel und geht mit „Handy folgen“ wieder aus', async ({ app, page }) => {
  await app.oeffne({ ...START, daten: { orte: { [ORT.id]: { ...ORT, geschaetzt: true } }, ort: ORT.id } }); await app.bereich('himmel');
  await expect(page.locator('#bKamera')).toBeHidden();
  await handy(page);
  await expect(page.locator('#himmelKamera')).toBeHidden();
  await page.locator('#bKamera').click();
  await expect(page.locator('#himmelKamera')).toBeVisible(); await expect(page.locator('#bKamera')).toHaveAttribute('aria-pressed', 'true');
  // Das grüne Kamerabild scheint durch den Himmel, auch unten, wo sonst Häuser oder Landschaft stehen. Es ist auf der Karte selbst gezeichnet.
  const punkte = () => page.evaluate(() => { const c = document.getElementById('karte'), x = c.getContext('2d'); return [.2, .6, .9].map(y => [...x.getImageData(5, c.height * y, 1, 1).data]); });
  await expect.poll(async () => (await punkte()).every(([r, g, b, a]) => a === 255 && g > 90 && g > r + 40 && g > b + 40)).toBe(true);
  // Bei Rotlicht bleibt die Karte durchsichtig, das Video dahinter wird rot gefärbt
  await page.evaluate(() => document.documentElement.classList.add('rot')); await expect.poll(async () => (await punkte()).every(([, , , a]) => a > 60 && a < 220)).toBe(true);
  await page.evaluate(() => document.documentElement.classList.remove('rot'));
  await page.locator('#bEnde').click();
  await expect(page.locator('#himmelKamera')).toBeHidden(); expect(await offen(page)).toBe(0);
  expect(await page.evaluate(() => { const c = document.getElementById('karte'); return new Promise(r => setTimeout(() => r(c.getContext('2d').getImageData(5, 5, 1, 1).data[3]), 300)); })).toBe(255);
  // Beim nächsten Mal ist sie gleich an
  await page.locator('#folgen').click(); await expect(page.locator('#himmelKamera')).toBeVisible();
  await page.locator('#bKamera').click(); await expect(page.locator('#himmelKamera')).toBeHidden(); expect(await offen(page)).toBe(0);
  expect(await app.gespeichert('kamera')).toBe(false);
});

test('Die Zielbahn mit Uhrzeiten gibt es nur bei gewähltem Ziel', async ({ app, page }) => {
  await app.oeffne(START); await app.bereich('himmel'); await handy(page); await page.locator('#bKamera').click(); await expect(page.locator('#himmelKamera')).toBeVisible();
  const uhrzeiten = async () => (await texte(page)).filter(t => /^\d+ Uhr$/.test(t));
  expect(await uhrzeiten()).toEqual([]);
  await page.locator('#bEnde').click();
  const [az, h] = await page.evaluate(() => { App.zeige(0, Date.now(), 'Saturn'); return hor(matrix(Date.now()), koerper('Saturn', Date.now())); });
  await page.evaluate(([az, h]) => { phone.az = az; phone.h = h; }, [az, h]);
  await page.locator('#folgen').click(); await expect(page.locator('#himmelKamera')).toBeVisible(); await expect(page.locator('#bWeg')).toHaveText('');
  expect((await uhrzeiten()).length).toBeGreaterThan(1);
  // Die Häuser am eingerichteten Ort zählen hier nicht, Verdecktes zeigt das Kamerabild
  await page.evaluate(() => { umriss = { ...umriss, h: Array(8).fill(80) }; });
  await page.waitForTimeout(300); await expect(page.locator('#bWeg')).toHaveText('');
});

test('Himmel und Kamerabild haben denselben Maßstab', async ({ app, page }) => {
  await app.oeffne(START); await app.bereich('himmel'); await handy(page);
  await page.evaluate(() => { const [az, h] = hor(matrix(Date.now()), koerper('Saturn', Date.now())); App.zeige(0, Date.now(), 'Saturn'); phone.az = az; phone.h = h - 15; });
  if (await page.locator('#bLeiste').isHidden()) await page.locator('#folgen').click();
  await page.locator('#bKamera').click(); await expect(page.locator('#himmelKamera')).toBeVisible();
  await expect(page.locator('#bWeg')).toHaveText(/noch 15° nach oben/);
  // Kreis um das Ziel: 15° über der Mitte liegt es im Kamerabild bei Brennweite * tan(15°)
  const [ist, soll] = await page.evaluate(async () => {
    const P = CanvasRenderingContext2D.prototype, arc = P.arc, v = document.getElementById('himmelKamera'), c = document.getElementById('karte'); let y = null;
    P.arc = function (...a) { if (a[2] === 19) y = a[1]; return arc.apply(this, a); }; await new Promise(r => setTimeout(r, 400)); P.arc = arc;
    return [c.clientHeight / 2 - y, 25 / 43.27 * Math.hypot(960, 1280) * Math.max(v.clientWidth / 960, v.clientHeight / 1280) * Math.tan(15 * RAD)];
  });
  expect(Math.abs(ist - soll)).toBeLessThan(12);
});

test('Eine gesperrte Kamera wird erklärt, die Karte bleibt', async ({ app, page }) => {
  await app.oeffne(START); await app.bereich('himmel'); await handy(page, { kamera: false }); await page.locator('#bKamera').click();
  await expect(page.locator('#bZustand')).toContainText('Die Kamera ist gesperrt'); await expect(page.locator('#himmelKamera')).toBeHidden();
  await expect(page.locator('#bKamera')).toHaveAttribute('aria-pressed', 'false');
});

test('Im Hintergrund ist die Kamera aus, danach wieder an', async ({ app, page }) => {
  await app.oeffne(START); await app.bereich('himmel'); await handy(page); await page.locator('#bKamera').click(); await expect(page.locator('#himmelKamera')).toBeVisible();
  const verdecke = zu => page.evaluate(zu => { Object.defineProperty(document, 'hidden', { value: zu, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, zu);
  await verdecke(true); expect(await offen(page)).toBe(0);
  await verdecke(false); await expect(page.locator('#himmelKamera')).toBeVisible(); expect(await offen(page)).toBe(1);
});

// Gemeldet am 2.1.2027: Beim Schwenken wanderte der Mond langsamer als das Zimmer, weil die Kamera 1,2-mal so stark vergrößert wie angenommen
test.describe('Maßstab des Kamerabildes (behoben in Version 2.4.4)', () => {
  // Ein Zimmer aus zufälligen Flecken, aufgenommen mit 1,2-facher Brennweite. hell: false ist ein fast schwarzes Bild mit Rauschen.
  const zimmer = async (page, hell = true) => {
    await page.evaluate(hell => {
      window.phone = { az: 185, h: 5 }; const enu = (az, h) => [Math.sin(az * RAD) * Math.cos(h * RAD), Math.cos(az * RAD) * Math.cos(h * RAD), Math.sin(h * RAD)];
      setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: ((Bewegung.missweisung(platz.lat, platz.lon) - phone.az) % 360 + 360) % 360, beta: 90 + phone.h, gamma: 0, absolute: true })), 20);
      let n = 7; const zufall = () => (n = n * 16807 % 2147483647) / 2147483647, flecken = Array.from({ length: 500 }, () => [enu(135 + zufall() * 100, -45 + zufall() * 100), 15 + zufall() * 60, 40 + Math.floor(zufall() * 200)]);
      const l = document.createElement('canvas'); l.width = 960; l.height = 1280; const x = l.getContext('2d'), f = 1.2 * 25 / 43.27 * Math.hypot(960, 1280), mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      setInterval(() => {
        x.fillStyle = hell ? '#777' : '#020202'; x.fillRect(0, 0, 960, 1280); const a = phone.az * RAD, h = phone.h * RAD, c = enu(phone.az, phone.h), re = [Math.cos(a), -Math.sin(a), 0], ob = [-Math.sin(h) * Math.sin(a), -Math.sin(h) * Math.cos(a), Math.cos(h)];
        if (!hell) { for (let i = 0; i < 200; i++) { x.fillStyle = '#0a0a0a'; x.fillRect(zufall() * 960, zufall() * 1280, 8, 8); } return; }
        for (const [v, r, g] of flecken) { const t = mal(v, c); if (t < .3) continue; x.fillStyle = `rgb(${g},${g},${g})`; x.beginPath(); x.arc(480 + f * mal(v, re) / t, 640 - f * mal(v, ob) / t, r, 0, 7); x.fill(); }
      }, 40);
      navigator.mediaDevices.getUserMedia = async () => l.captureStream(25);
    }, hell);
    await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible();
    await page.locator('#bKamera').click(); await expect(page.locator('#himmelKamera')).toBeVisible();
  };
  // Sieben kurze Schwenks um 9°, dazwischen anhalten
  const schwenke = async page => { for (const z of [194, 185, 194, 185, 194, 185, 194, 185]) { await page.evaluate(z => { phone.az = z; }, z); await page.waitForTimeout(700); } };
  const mass = page => page.evaluate(() => App.passung());
  test('Die App misst ihn beim Schwenken und merkt ihn sich', async ({ app, page }) => {
    await app.oeffne(START); await app.bereich('himmel'); await zimmer(page); expect(await mass(page)).toBe(1); await schwenke(page);
    await expect.poll(() => mass(page)).toBeGreaterThan(1.16); expect(await mass(page)).toBeLessThan(1.24);
    expect(await app.gespeichert('kameraPassung')).toBeCloseTo(await mass(page), 5);
    await page.locator('#bPruefen').click(); await expect(page.locator('#rpWerte')).toContainText(/1,(1[6-9]|2[0-4]), gemessen/);
  });
  test('Ein dunkles Bild verstellt ihn nicht', async ({ app, page }) => {
    await app.oeffne(START); await app.bereich('himmel'); await zimmer(page, false); await schwenke(page); expect(await mass(page)).toBe(1);
  });
  test('Von Hand angeglichen bleibt er, bis man zurücksetzt', async ({ app, page }) => {
    await app.oeffne({ ...START, daten: { orte: { [ORT.id]: ORT }, ort: ORT.id, kameraPassung: 1.4, kameraHand: true } }); await app.bereich('himmel'); await zimmer(page); await schwenke(page); expect(await mass(page)).toBe(1.4);
    await page.locator('#bPruefen').click(); await page.locator('#rpZurueck').click(); await page.locator('#rpZu').click(); await schwenke(page);
    await expect.poll(() => mass(page)).toBeLessThan(1.24); expect(await mass(page)).toBeGreaterThan(1.16);
  });
});

// Gemeldet am 2.1.2027: „Maßstab der Kamera 1,00, noch nicht gemessen“ und „Kamerabild 8 ms alt“ trotz Schwenkens
test('Ohne anzuhalten misst die App Maßstab und Verspätung des Kamerabildes (behoben in Version 2.4.5)', async ({ app, page }) => {
  await app.oeffne(START); await app.bereich('himmel');
  // Das Handy pendelt um 20° zur Seite. Das Kamerabild ist 90 ms alt und 1,2-mal so stark vergrößert, der Browser nennt keine brauchbare Aufnahmezeit.
  await page.evaluate(() => {
    const enu = (az, h) => [Math.sin(az * RAD) * Math.cos(h * RAD), Math.cos(az * RAD) * Math.cos(h * RAD), Math.sin(h * RAD)], mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    window.lage = t => 185 + 20 * Math.sin(t / 667);
    const melde = (art, t, d, absolute) => { const e = new DeviceOrientationEvent(art, { alpha: ((Bewegung.missweisung(platz.lat, platz.lon) - lage(t) + d) % 360 + 360) % 360, beta: 95, gamma: 0, absolute }); Object.defineProperty(e, 'timeStamp', { value: t }); dispatchEvent(e); };
    setInterval(() => { const t = performance.now(); melde('deviceorientation', t, 77, false); melde('deviceorientationabsolute', t, 0, true); }, 16);
    let n = 7; const zufall = () => (n = n * 16807 % 2147483647) / 2147483647, flecken = Array.from({ length: 500 }, () => [enu(135 + zufall() * 100, -45 + zufall() * 100), 8 + zufall() * 30, 40 + Math.floor(zufall() * 200)]);
    const l = document.createElement('canvas'); l.width = 480; l.height = 640; const x = l.getContext('2d'), f = 1.2 * 25 / 43.27 * 800;
    setInterval(() => { const az = lage(performance.now() - 90), c = enu(az, 5), re = enu(az + 90, 0), ob = enu(az, 95); x.fillStyle = '#777'; x.fillRect(0, 0, 480, 640);
      for (const [v, r, g] of flecken) { const t = mal(v, c); if (t < .3) continue; x.fillStyle = `rgb(${g},${g},${g})`; x.beginPath(); x.arc(240 + f * mal(v, re) / t, 320 - f * mal(v, ob) / t, r, 0, 7); x.fill(); } }, 33);
    navigator.mediaDevices.getUserMedia = async () => l.captureStream(30);
    // Im Test läuft eine nachgestellte Uhr, alle Zeiten müssen von ihr kommen
    const P = HTMLVideoElement.prototype, alt = P.requestVideoFrameCallback; P.requestVideoFrameCallback = function (f) { return alt.call(this, () => f(performance.now(), {})); };
  });
  await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible(); await page.locator('#bKamera').click(); await expect(page.locator('#himmelKamera')).toBeVisible();
  await expect.poll(() => page.evaluate(() => App.passung()), { timeout: 25000 }).toBeGreaterThan(1.15);
  await expect.poll(() => app.gespeichert('kameraVerzug'), { timeout: 25000 }).toBeGreaterThan(60); 
  // Die ersten Werte dürfen streuen, mit jeder weiteren Messung wird es genauer
  await page.waitForTimeout(4000); await expect.poll(() => page.evaluate(() => Math.abs(App.passung() - 1.2)), { timeout: 15000 }).toBeLessThan(.05);
  const verzug = await app.gespeichert('kameraVerzug');
  // 90 ms plus bis zu drei Bilder, die der Prüfrechner für das Kamerabild selbst braucht
  expect(verzug).toBeGreaterThan(60); expect(verzug).toBeLessThan(200);
  await page.locator('#bPruefen').click(); await expect(page.locator('#rpWerte')).toContainText('ausgeglichen'); await expect(page.locator('#rpWerte')).toContainText(', gemessen');
});

// Gemeldet am 2.1.2027: Die Objekte ruckelten beim Bewegen noch gegen das Kamerabild
test('Schwankende Zeitangaben lassen den Himmel nicht ruckeln (behoben in Version 2.4.6)', async ({ app, page }) => {
  await app.oeffne(START); await app.bereich('himmel');
  // Schwenk mit 40° je Sekunde. Kamerabilder kommen bis zu 15 ms, Lagemeldungen bis zu 8 ms zu spät, beide auf 0,1° gerundet und unregelmäßig.
  const fehler = await page.evaluate(async () => {
    let n = 7; const zufall = () => (n = n * 16807 % 2147483647) / 2147483647, lage = t => 120 + .04 * t, warte = () => new Promise(r => setTimeout(r, 0));
    let t = 0, rueckruf = null; performance.now = () => t;
    const melde = (art, d, absolute) => { const e = new DeviceOrientationEvent(art, { alpha: Math.round((((Bewegung.missweisung(platz.lat, platz.lon) - lage(t) + d) % 360 + 360) % 360) * 10) / 10, beta: 95, gamma: 0, absolute }); Object.defineProperty(e, 'timeStamp', { value: t + zufall() * 8 }); dispatchEvent(e); };
    HTMLVideoElement.prototype.requestVideoFrameCallback = function (f) { rueckruf = f; return 1; };
    const l = document.createElement('canvas'); l.width = 480; l.height = 640; l.getContext('2d').fillRect(0, 0, 480, 640); navigator.mediaDevices.getUserMedia = async () => l.captureStream(5);
    const takt = setInterval(() => { melde('deviceorientation', 77, false); melde('deviceorientationabsolute', 0, true); }, 20);
    document.getElementById('folgen').click(); while (!Bewegung.an()) await new Promise(r => setTimeout(r, 30));
    document.getElementById('bKamera').click(); while (!rueckruf) await new Promise(r => setTimeout(r, 30)); clearInterval(takt);
    const l2 = [], blicke = App.blicke; let wahr = 0; App.blicke = (...a) => { blicke(...a); if (a[1]) l2.push((App.stand().az - lage(wahr) + 540) % 360 - 180); };
    for (let i = 1; i <= 150; i++) { for (let k = 0; k < 2; k++) { t = i * 33 + k * 16; melde('deviceorientation', 77, false); melde('deviceorientationabsolute', 0, true); }
      wahr = i * 33 - 60; const f = rueckruf; f(t, { captureTime: wahr + zufall() * 15, mediaTime: (i * 33) / 1000 }); if (i % 30 === 0) await warte(); }
    App.blicke = blicke; return l2.slice(60);
  });
  expect(fehler.length).toBeGreaterThan(50);
  const mitte = fehler.reduce((a, b) => a + b) / fehler.length;
  // Ein fester Versatz ruckelt nicht, es zählt die Streuung
  expect(Math.sqrt(fehler.reduce((s, x) => s + (x - mitte) ** 2, 0) / fehler.length)).toBeLessThan(0.08);
});

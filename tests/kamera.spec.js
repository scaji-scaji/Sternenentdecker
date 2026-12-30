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
  // Die Karte ist durchscheinend, auch unten, wo sonst Häuser oder Landschaft stehen
  await expect.poll(() => page.evaluate(() => { const c = document.getElementById('karte'), x = c.getContext('2d'); return [.2, .6, .9].map(y => x.getImageData(5, c.height * y, 1, 1).data[3]).every(a => a > 60 && a < 220); })).toBe(true);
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

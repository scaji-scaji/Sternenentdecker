// Prüft die Astronomie gegen Werte, die mit PyEphem unabhängig von der App berechnet wurden (Kassel, 51,32° N, 9,5° O).
const { test, expect } = require('./hilfen');
const MIN = 60e3;

// [Zeitpunkt, Sonnenuntergang, Sonnenaufgang]. Die Umstellungen auf Sommer- und Winterzeit sind mit dabei.
const NAECHTE = [
  ['2026-03-28T11:00Z', '2026-03-28T17:48Z', '2026-03-29T05:04Z'],
  ['2026-08-12T10:00Z', '2026-08-12T18:50Z', '2026-08-13T04:04Z'],
  ['2026-10-24T10:00Z', '2026-10-24T16:11Z', '2026-10-25T06:02Z'],
  ['2026-12-28T11:00Z', '2026-12-28T15:20Z', '2026-12-29T07:26Z'],
  ['2027-06-21T10:00Z', '2027-06-21T19:42Z', '2027-06-22T03:05Z'],
];
for (const [jetzt, unter, auf] of NAECHTE) test(`Sonnenuntergang und Sonnenaufgang ab ${jetzt.slice(0, 10)}`, async ({ app, page }) => {
  await app.oeffne({ jetzt });
  const n = await page.evaluate(() => { const { su, sa } = nacht(0); return { su, sa }; });
  expect(Math.abs(n.su - Date.parse(unter)) / MIN).toBeLessThan(3);
  expect(Math.abs(n.sa - Date.parse(auf)) / MIN).toBeLessThan(3);
});

test('Mondaufgang und Monduntergang', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2026-12-28T11:00Z' });
  const n = await page.evaluate(() => { const { mondAuf } = nacht(0); return mondAuf; });
  expect(Math.abs(n - Date.parse('2026-12-28T21:26Z')) / MIN).toBeLessThan(3);
});

test('Mond und Planeten stehen an der richtigen Stelle', async ({ app, page }) => {
  await app.oeffne();
  for (const [zeit, id, az, hoehe] of [
    ['2026-12-28T21:00Z', 'Moon', 77.59, -4.72], ['2026-12-28T21:00Z', 'Mars', 75.09, 2.15], ['2026-12-28T21:00Z', 'Jupiter', 83.51, 12.16],
    ['2026-12-28T21:00Z', 'Saturn', 240.4, 22.75], ['2027-08-02T22:00Z', 'Venus', 340.43, -17.28], ['2027-08-02T22:00Z', 'Saturn', 80.13, 2.76],
  ]) {
    const h = await page.evaluate(([t, b]) => hor(matrix(t), koerper(b, t)), [Date.parse(zeit), id]);
    expect(Math.abs(h[0] - az), `${id}, Richtung`).toBeLessThan(0.1);
    expect(Math.abs(h[1] - hoehe), `${id}, Höhe`).toBeLessThan(0.1);
  }
});

test('Jede der 30 Nächte beginnt mittags, auch über die Zeitumstellung', async ({ app, page }) => {
  for (const jetzt of ['2026-03-15T12:00Z', '2026-10-10T12:00Z']) {
    await app.oeffne({ jetzt });
    const l = await page.evaluate(() => Array.from({ length: 30 }, (_, n) => teile(mittag(n), { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })));
    expect(new Set(l).size).toBe(30);
    for (const t of l) expect(t).toMatch(/12:00$/);
  }
});

test('Bis 8 Uhr früh zählt noch die laufende Nacht', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2026-12-29T06:30Z' });
  await expect(page.locator('#datum')).toHaveText('Montag, 28. Dezember');
  await app.oeffne({ jetzt: '2026-12-29T07:30Z' });
  await expect(page.locator('#datum')).toHaveText('Dienstag, 29. Dezember');
});

test('Angezeigte Zeiten liegen über Hindernissen und im Dunkeln', async ({ app, page }) => {
  await app.oeffne();
  const l = await page.evaluate(() => {
    const schlecht = [];
    for (const n of [0, 7, 14, 29]) for (const o of ALLE) {
      const N = nacht(n), r = pruefe(o, N, 'ganz'); if (!r) continue;
      const m = matrix(r.best.t), h = hor(m, o.v3 || koerper(o.koerper, r.best.t)), s = hor(m, koerper('Sun', r.best.t))[1];
      if (h[1] <= horizont(h[0]) || s > -1 || r.best.t < N.von || r.best.t > N.bis || !(r.punkte > 0)) schlecht.push(o.id + ' in Nacht ' + n);
      if (!r.zeiten.some(q => r.best.t >= q[0] && r.best.t <= q[1])) schlecht.push(o.id + ': beste Zeit außerhalb der sichtbaren Zeit, Nacht ' + n);
    }
    return schlecht;
  });
  expect(l).toEqual([]);
});

test.describe('Handy in einer anderen Zeitzone', () => {
  test.use({ timezoneId: 'America/New_York' });
  test('Die Zeiten bleiben deutsche Zeit', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-28T11:00Z' });
    await expect(page.locator('#datum')).toHaveText('Montag, 28. Dezember');
    await expect(page.locator('.fakten span').filter({ hasText: 'Sonnenuntergang' })).toHaveText(/16:(19|2[012])/);
  });
});

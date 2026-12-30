// Ohne Internet: sw.js legt die App auf dem Gerät ab. Nur hier darf der Service Worker laufen.
const fs = require('fs'), path = require('path');
const { test, expect } = require('./hilfen');
const APP = path.resolve(process.env.APP_ORDNER || path.join(__dirname, '..'));
const lies = d => fs.readFileSync(path.join(APP, d), 'utf8');

test('sw.js kennt die Version und jede Datei der App', () => {
  const sw = lies('sw.js'), seite = lies('index.html');
  const liste = n => JSON.parse(sw.match(new RegExp(`const ${n}=(\\[.*?\\]);`))[1].replaceAll("'", '"'));
  const version = seite.match(/id="neues">.*?<b>Version ([\d.]+)<\/b>/s)[1];
  expect(sw).toContain(`VERSION='${version}'`);
  const geladen = [...seite.matchAll(/(?:src|href)="([\w./-]+)\?v=/g)].map(m => m[1]);
  expect(liste('PROGRAMM').sort()).toEqual(geladen.sort());
  for (const d of [...liste('PROGRAMM'), ...liste('DAZU')]) expect(fs.existsSync(path.join(APP, d)), d).toBe(true);
  // Auch Bilder und Schriften, die erst Programm oder Gestaltung nachladen. symbol-180 braucht nur das iPhone beim Ablegen auf dem Startbildschirm.
  const mehr = [...(lies('stil.css') + lies('mond.js') + seite).matchAll(/(?:bilder|schrift)\/[\w-]+\.(?:webp|png|svg|woff2)/g)].map(m => m[0]);
  expect([...new Set(mehr)].filter(d => d !== 'bilder/symbol-180.png' && !liste('DAZU').includes(d))).toEqual([]);
});

test.describe('Mit Service Worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('Nach dem ersten Öffnen geht die App ohne Internet, mit Karte und Mondbild', async ({ app, page, context }) => {
    await app.oeffne();
    await expect(page.locator('#offlineStand')).toHaveText(/^Bereit/, { timeout: 20000 });
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#naechte button')).toHaveCount(30);
    await app.bereich('himmel');
    await expect(page.locator('#karte')).toBeVisible();
    await page.evaluate(() => Mond.oeffne(0));
    await expect(page.locator('#mLaden')).toBeHidden();
    expect(await page.evaluate(() => document.fonts.load('600 20px "Josefin Sans"').then(f => f.length))).toBeGreaterThan(0);
  });
});

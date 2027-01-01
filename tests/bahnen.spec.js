// ISS, Kometen und Kalender (Version 2.3)
const fs = require('fs');
const { test, expect, MIT_ORT, ORT, BAHNEN, VOR } = require('./hilfen');
const HORIZONS = require('./daten/horizons.json'), ISS = require('./daten/iss-vergleich.json');
const UT = t => Date.parse(t + 'Z'), KAPUTT = /undefined|NaN|\[object|Infinity|null/;
const drehe = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const mitHorizont = h => ({ orte: { [ORT.id]: { ...ORT, h } }, ort: ORT.id });

test.describe('ISS', () => {
  test('Überflüge stimmen mit einer unabhängigen Rechnung überein', async ({ app, page }) => {
    // Vergleichswerte: Bahnvorhersage der NASA, mit Astropy für den Testgarten umgerechnet, ab 10° Höhe
    await app.oeffne({ daten: mitHorizont(Array(8).fill(0)) });
    await page.waitForFunction(() => BAHN.iss);
    const l = await page.evaluate(() => Array.from({ length: 15 }, (_, n) => issNacht(n)).flat().map(p => ({ von: p.von, hoch: p.hoch, bis: p.bis, frei: p.frei })));
    const soll = ISS.filter(x => x.von * 1000 > UT('2026-12-28T17:30'));
    expect(l.length).toBe(soll.length);
    l.forEach((p, i) => {
      const s = soll[i];
      for (const [a, b] of [[p.von.t, s.von], [p.hoch.t, s.hoch], [p.bis.t, s.bis]]) expect(Math.abs(a / 1000 - b)).toBeLessThanOrEqual(10);
      expect(Math.abs(p.hoch.alt - s.alt)).toBeLessThan(.3); expect(drehe(p.hoch.az, s.az)).toBeLessThan(.5); expect(Math.abs(p.hoch.d - s.d)).toBeLessThan(5);
      expect(p.frei).toBe(true);
    });
  });
  test('Steht unter „Termine“, führt zum Himmel und in den Kalender', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('termine');
    const eins = page.locator('#issTermine .ev').first();
    await expect(eins).toContainText('05:55 Uhr');
    await eins.locator('summary').click();
    expect(await page.locator('#issTermine').innerText()).not.toMatch(KAPUTT);
    await expect(eins.locator('p')).toContainText('Süden');
    const [d] = await Promise.all([page.waitForEvent('download'), eins.getByRole('button', { name: 'In den Kalender' }).click()]);
    expect(d.suggestedFilename()).toBe('iss-ueberflug.ics');
    const ics = fs.readFileSync(await d.path(), 'utf8');
    expect(ics).toContain('DTSTART:20261229T0455'); expect(ics).toContain('TRIGGER:-PT10M'); expect(ics).not.toMatch(KAPUTT);
    expect(ics).not.toContain(ORT.name); expect(ics).not.toContain('51.32');
    await eins.getByRole('button', { name: 'Am Himmel zeigen' }).click();
    await expect(page.locator('#vHimmel')).toBeVisible();
    await expect(page.locator('#uhr')).toHaveText('05:55 Uhr');
  });
  test('Hohe Häuser verdecken den Überflug', async ({ app, page }) => {
    await app.oeffne({ daten: mitHorizont(Array(8).fill(60)) });
    await app.bereich('termine');
    await expect(page.locator('#issTermine')).toContainText('An deinem Ort verdeckt');
    await expect(page.locator('#issTermine > .kasten .ev')).toHaveCount(0);
    await expect(page.locator('#verlauf')).not.toContainText('ISS');
  });
  test('Ohne Internet, mit kaputten und mit abgelaufenen Daten bleibt die App heil', async ({ app, page }) => {
    await app.oeffne({ bahnen: false });
    await app.bereich('termine');
    await expect(page.locator('#issTermine')).toContainText('gerade nicht erreichbar');
    await app.oeffne({ bahnen: { iss: { ...BAHNEN.iss, p: [1, 2, 'x'] }, kometen: { stand: 1798759693, kometen: [{ name: '<img src=x>' }, { name: '2P/Encke', e: 'x' }, null] } } });
    await app.bereich('termine');
    await expect(page.locator('#issTermine')).toContainText('gerade nicht erreichbar');
    await expect(page.locator('#kometTermine')).toContainText('kein Komet hell genug');
    await app.oeffne({ jetzt: '2027-02-08T17:30Z', bahnen: undefined });
    await app.bereich('termine');
    await expect(page.locator('#issTermine')).toContainText('abgelaufen');
  });
});

test.describe('Kometen', () => {
  test('Orte stimmen mit JPL Horizons überein', async ({ app, page }) => {
    await app.oeffne();
    await page.waitForFunction(() => BAHN.kometen);
    for (const [id, ...zeilen] of HORIZONS) for (const [zeit, ra, dec, delta] of zeilen) {
      const w = await page.evaluate(([id, t, ra, dec]) => { const o = kometOrt(BAHN.kometen.filter(k => k.id === id).map(kometId)[0], t, true); return { d: o.d, weit: winkel(o.v, vek(ra, dec)) * 60 }; }, [id, UT(new Date(zeit + ' UTC').toISOString().slice(0, 19)), +ra, +dec]);
      expect(w.weit, id + ' ' + zeit).toBeLessThan(1); // Bogenminuten
      expect(Math.abs(w.d - delta), id + ' ' + zeit).toBeLessThan(.0005);
    }
  });
  test('Ellipse, Parabel und Hyperbel gehen glatt ineinander über', async ({ app, page }) => {
    await app.oeffne();
    const [a, b, c, r] = await page.evaluate(() => { const k = { q: .8, i: 40, om: 100, w: 30, tp: 2461400 }; return [...[1 - 1e-7, 1, 1 + 1e-7].map(e => kometBahn({ ...k, e }, 2461480)), Math.hypot(...kometBahn({ ...k, e: 1 }, 2461400))]; });
    for (let i = 0; i < 3; i++) { expect(Math.abs(a[i] - b[i])).toBeLessThan(1e-5); expect(Math.abs(c[i] - b[i])).toBeLessThan(1e-5); }
    expect(r).toBeCloseTo(.8, 9);
  });
  test('Encke ist im Dezember noch zu schwach und Ende Januar ein Ziel', async ({ app, page }) => {
    await app.oeffne();
    await page.waitForFunction(() => BAHN.kometen);
    await expect(page.locator('#arten [data-k=kometen]')).toHaveCount(0);
    await app.infobox('komet:2P/Encke');
    await expect(page.locator('#infoInhalt')).toContainText('Zurzeit zu schwach');
    expect(await page.locator('#infoInhalt').innerText()).not.toMatch(KAPUTT);
    await app.oeffne({ jetzt: '2027-01-28T16:30Z', daten: { ...mitHorizont(Array(8).fill(0)), infos: 'lang' } });
    await page.locator('#arten [data-k=kometen]').click();
    const z = page.locator('#liste .eintrag');
    await expect(z).toHaveCount(1); await expect(z).toContainText('Komet Encke');
    await z.click();
    const info = page.locator('#infoInhalt');
    await expect(info).toContainText('10. Februar 2027'); await expect(info).toContainText('rund 3,3 Jahre'); await expect(info).toContainText('Wassermann');
    expect(await info.innerText()).not.toMatch(KAPUTT);
    await page.locator('#infoSuchen').click();
    await expect(page.locator('#sTitel')).toContainText('Start:');
    for (let i = 0; i < 9 && await page.locator('#sTitel').innerText() !== 'Im Okular'; i++) { expect(await page.locator('#sInhalt').innerText()).not.toMatch(KAPUTT); await page.locator('#sWeiter').click(); }
    await expect(page.locator('#sTitel')).toHaveText('Im Okular');
  });
  test('Stehen unter „Termine“ und auf der Karte', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2027-01-28T16:30Z', daten: mitHorizont(Array(8).fill(0)) });
    await app.bereich('termine');
    const k = page.locator('#kometTermine .ev');
    await expect(k).toHaveCount(1); await k.locator('summary').click();
    expect(await k.innerText()).not.toMatch(KAPUTT); await expect(k).toContainText('nur grob vorhersagen');
    await k.getByRole('button', { name: 'Am Himmel zeigen' }).click();
    await expect(page.locator('#blick')).toContainText('Komet Encke');
  });
  test('Notizen zu einem Kometen überleben, wenn seine Bahndaten verschwinden', async ({ app, page }) => {
    const e = { obj: 'komet:C/2020 F3 (NEOWISE)', tag: '2026-07-12', gesehen: true, text: 'Schweif!', ort: 'Garten', neu: 1 };
    await app.oeffne({ daten: { ...MIT_ORT, tagebuch: { e1: e } } });
    await page.evaluate(() => Tagebuch.abhaken('M42'));
    expect((await app.gespeichert('tagebuch')).e1).toMatchObject(e);
    await app.bereich('planen'); await page.locator('[data-teil=tagebuch]').click();
    await page.locator('#planTagebuch [data-info^=komet]').click();
    await expect(page.locator('#infoInhalt')).toContainText('Komet C/2020 F3 (NEOWISE)'); await expect(page.locator('#infoInhalt')).toContainText('Schweif!');
  });
});

test('Kalender: ganztägige Termine, Sonderzeichen und lange Zeilen', async ({ app, page }) => {
  await app.oeffne();
  const [a, b] = await page.evaluate(() => [Kalender.datei({ t: Date.UTC(2027, 11, 31, 23, 30), titel: 'Größe, Höhe; \\ und\nmehr', text: 'ä'.repeat(200), ganztags: true }), Kalender.datei({ t: Date.UTC(2027, 0, 5, 18), titel: 'x', text: 'y' })]);
  expect(a).toContain('DTSTART;VALUE=DATE:20280101\r\nDTEND;VALUE=DATE:20280102'); expect(a).toContain('SUMMARY:Größe\\, Höhe\\; \\\\ und\\nmehr'); expect(a).not.toContain('VALARM');
  for (const z of a.split('\r\n')) expect(Buffer.byteLength(z)).toBeLessThanOrEqual(75);
  expect(a.replace(/\r\n /g, '')).toContain('ä'.repeat(200));
  expect(b).toContain('DTSTART:20270105T180000Z\r\nDTEND:20270105T183000Z'); expect(b).toContain('TRIGGER:-PT60M');
});

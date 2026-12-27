// Sonne am Tag. Vergleichswerte mit PyEphem berechnet.
const { test, expect, ORT, MIT_ORT, WETTER } = require('./hilfen');
const KAPUTT = /undefined|\bNaN\b|\[object|Invalid Date|Infinity|\bnull\b|\{(klein|mittel|hoch|zoeller)\}/;
const GERAET = { beispiel: null, aktiv: 't', teleskope: [{ id: 't', name: '', typ: 'dobson', d: 200, f: 1200 }], okulare: [{ id: 'a', bau: 'Plössl', mm: 25, feld: 50 }, { id: 'b', bau: 'Plössl', mm: 10, feld: 50 }], barlows: [], filter: [], fern: [], sucher: [], sonst: [] };
const MIT_FILTER = { ...MIT_ORT, ausruestung: { ...GERAET, filter: [{ id: 's', art: 'sonne', farbe: null }] } };
const minuten = (a, b) => Math.abs(a - Date.parse(b)) / 6e4;

test('Auf- und Untergang, Höchststand und Größe der Sonne stimmen', async ({ app, page }) => {
  for (const [tag, auf, hoch, unter, hoehe] of [
    ['2026-12-28', '2026-12-28T07:26:35Z', '2026-12-28T11:23:30Z', '2026-12-28T15:20:32Z', 15.4],
    ['2027-06-21', '2027-06-21T03:05:37Z', '2027-06-21T11:23:46Z', '2027-06-21T19:41:54Z', 62.1],
  ]) {
    await app.oeffne({ jetzt: tag + 'T10:00Z' });
    const S = await page.evaluate(() => sonnentag(0));
    expect(minuten(S.sa, auf)).toBeLessThan(2);
    expect(minuten(S.su, unter)).toBeLessThan(2);
    expect(minuten(S.hoch.t, hoch)).toBeLessThan(4);
    expect(Math.abs(S.hoch.alt - hoehe)).toBeLessThan(0.1);
  }
  await app.infobox('Sun');
  await expect(page.locator('#infoInhalt')).toContainText('31,5 Bogenminuten');
});

test('Die freie Zeit richtet sich nach den Hindernissen', async ({ app, page }) => {
  // Nur im Süden (157,5° bis 202,5°) liegt der Horizont niedrig genug
  const orte = h => ({ ...MIT_ORT, orte: { [ORT.id]: { ...ORT, h } } });
  await app.oeffne({ jetzt: '2026-12-28T10:00Z', daten: orte([40, 40, 40, 40, 5, 40, 40, 40]) });
  const S = await page.evaluate(() => sonnentag(0));
  expect(S.zeiten).toHaveLength(1);
  for (const x of S.s.filter(x => x.frei)) { expect(x.az).toBeGreaterThan(157); expect(x.az).toBeLessThan(203); }
  await expect(page.locator('#sonne summary')).toContainText('Heute frei von');
  await app.oeffne({ jetzt: '2026-12-28T10:00Z', daten: orte(Array(8).fill(40)) });
  await expect(page.locator('#sonne summary')).toContainText('immer hinter Hindernissen');
  await app.infobox('Sun');
  await expect(page.locator('#infoInhalt')).toContainText('an diesem Ort nicht');
  await expect(page.locator('#infoInhalt')).not.toContainText(KAPUTT);
});

test('Am Tag steht die Zeile oben, abends unten und für morgen, früh um 7 für heute', async ({ app, page }) => {
  const oben = () => page.evaluate(() => !!(document.getElementById('sonne').compareDocumentPosition(document.getElementById('liste')) & Node.DOCUMENT_POSITION_FOLLOWING));
  await app.oeffne({ jetzt: '2027-06-21T10:00Z' });
  await expect(page.locator('#sonne summary')).toContainText('Heute frei');
  expect(await oben()).toBe(true);
  await app.oeffne({ jetzt: '2027-06-21T21:00Z' });
  await expect(page.locator('#sonne summary')).toContainText('Morgen frei');
  expect(await oben()).toBe(false);
  await app.oeffne({ jetzt: '2027-06-21T05:00Z' });
  await expect(page.locator('#sonne summary')).toContainText('Heute frei');
  // Eine andere Nacht wählen zeigt deren Tag
  await page.locator('#naechte [data-n="3"]').click();
  await expect(page.locator('#sonne summary')).toContainText('23. Juni frei');
});

test('Wolken zählen nur, solange die Sonne frei steht', async ({ app, page }) => {
  // Nachts dicht, von 6 bis 18 Uhr UTC klar
  await app.oeffne({ jetzt: '2027-03-20T05:00Z', wetter: { ...WETTER, gesamt: i => i % 24 >= 6 && i % 24 <= 18 ? 10 : 100 } });
  await expect(page.locator('#sonne .r')).toContainText('10 %');
  await page.locator('#sonne summary').click();
  await expect(page.locator('#sonne .innen')).toContainText('Schau nie ohne Sonnenfilter');
  expect(await page.locator('#sonne').innerText()).not.toMatch(KAPUTT);
});

test('Die klarste Lücke umfasst zwei volle Stunden', async ({ app, page }) => {
  // Klar sind nur die Werte für 10 und 11 Uhr UTC, also 12 bis 14 Uhr Sommerzeit
  await app.oeffne({ jetzt: '2027-06-21T05:00Z', wetter: { ...WETTER, gesamt: i => [10, 11].includes(i % 24) ? 0 : 90 } });
  await app.infobox('Sun');
  await expect(page.locator('#infoInhalt')).toContainText('klarer von 12 bis 14 Uhr');
});

test('Ohne Sonnenfilter gibt es Warnung und kein Okular, mit Filter die Anleitung', async ({ app, page }) => {
  const text = page.locator('#infoInhalt');
  // Andere Filter zählen nicht
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...MIT_ORT, infos: 'lang', ausruestung: { ...GERAET, filter: [{ id: 'g', art: 'grau', farbe: null }] } } });
  await page.locator('#sonne summary').click();
  await page.locator('#sonne [data-info=Sun]').click();
  await expect(text).toContainText('Nur mit Sonnenfilter');
  await expect(text).not.toContainText('-mm-');
  await expect(text).not.toContainText('Das nimmst du dazu');
  await expect(text.locator('.mehrtext')).toHaveCount(2);
  expect(await text.innerText()).not.toMatch(KAPUTT);
  await page.locator('#sonneFilter').click();
  await expect(page.locator('#gInhalt [data-w=sonne]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#gInhalt')).toContainText('OD 3,8');
  await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('Sonnenfilter für die Öffnung');
  await app.infobox('Sun');
  await expect(text).toContainText('Nur mit Sonnenfilter');
  await expect(text).toContainText('Deck den Sucher ab');
  await expect(text).toContainText('25-mm-Plössl (48×) für die ganze Sonne');
  await expect(text.locator('figure svg')).toHaveCount(1);
  expect(await text.innerText()).not.toMatch(KAPUTT);
});

test('Der Sonnenfilter wird nie für andere Ziele empfohlen', async ({ app, page }) => {
  await app.oeffne({ daten: MIT_FILTER });
  const l = await page.evaluate(() => ALLE.filter(o => werkzeug(o).some(x => /Sonnenfilter/.test(x[1]))).map(o => o.id));
  expect(l).toEqual([]);
});

test('Suche findet die Sonne, in Nachtlisten und Planung steht sie nicht', async ({ app, page }) => {
  await app.oeffne();
  await page.locator('#sucheAuf').click();
  await expect(page.locator('#qListe')).not.toContainText('nur mit Sonnenfilter');
  for (const s of ['Sonne', 'sonnenfleck']) {
    await page.locator('#qText').fill(s);
    await expect(page.locator('#qListe [data-info=Sun]'), s).toHaveCount(1);
  }
  await page.locator('#qListe [data-info=Sun]').click();
  await expect(page.locator('#infoName')).toHaveText('Sonne');
  await expect(page.locator('[data-tb=favorit]')).toHaveCount(0);
  await expect(page.locator('#infobox .fuss')).toBeHidden();
  // Danach zeigt ein anderes Ziel seine Knöpfe wieder
  await app.infobox('M42');
  await expect(page.locator('#infobox .fuss')).toBeVisible();
  expect(await page.evaluate(() => ALLE.some(o => o.id === 'Sun'))).toBe(false);
});

test('Tagebuch: die Sonne zählt für heute, auch früh am Morgen', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T05:00Z' });
  await app.infobox('Sun');
  await page.locator('[data-tb=gesehen]').click();
  await expect(page.locator('[data-tb=gesehen]')).toHaveText('✓ Gesehen');
  await expect(page.locator('#infoInhalt [data-eintrag]')).toContainText('21. Juni 2027');
  await page.reload();
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await app.bereich('planen');
  await page.locator('[data-teil=tagebuch]').click();
  await expect(page.locator('#planTagebuch h2')).toHaveText('Tag: 21. Juni 2027');
  await expect(page.locator('#planTagebuch')).toContainText('1 von');
  await page.locator('#planTagebuch [data-info=Sun]').click();
  await expect(page.locator('#infoName')).toHaveText('Sonne');
});

test('Sonnenfinsternis am 2. August 2027 mit Beginn, Mitte und Ende', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-07-10T10:00Z', daten: MIT_FILTER });
  const f = await page.evaluate(() => sonnenfinsternis(Date.now()));
  expect(minuten(f.von, '2027-08-02T08:11:10Z')).toBeLessThan(1.5);
  expect(minuten(f.t, '2027-08-02T09:09:30Z')).toBeLessThan(1.5);
  expect(minuten(f.bis, '2027-08-02T10:09:50Z')).toBeLessThan(1.5);
  expect(Math.abs(f.teil - 0.401)).toBeLessThan(0.01);
  await app.bereich('termine');
  const e = page.locator('#spaeter .ev').filter({ hasText: 'Sonnenfinsternis' });
  await e.locator('summary').click();
  await expect(e).toContainText(/Beginn 10:1\d Uhr, Mitte 11:(09|10) Uhr, Ende 12:(09|10|11) Uhr/);
  await e.locator('[data-info=Sun]').click();
  await expect(page.locator('#infoInhalt h3').first()).toBeVisible();
  await expect(page.locator('#infoInhalt')).toContainText('Partielle Sonnenfinsternis am Mo., 2. Aug.');
  // Am Tag selbst steht sie auch unter „Heute“
  await app.oeffne({ jetzt: '2027-08-02T07:00Z', daten: MIT_FILTER });
  await expect(page.locator('#sonne summary')).toContainText('Finsternis');
});

test('Eine Sonnenfinsternis bleibt am Tag selbst stehen, bis sie vorbei ist', async ({ app, page }) => {
  // Ende in Kassel laut PyEphem um 12:10 Uhr
  for (const [jetzt, da] of [['06:00', 1], ['09:00', 1], ['09:30', 1], ['10:05', 1], ['10:20', 0]]) {
    await app.oeffne({ jetzt: `2027-08-02T${jetzt}Z` });
    await app.bereich('termine');
    await expect(page.locator('#spaeter .ev').first()).toBeVisible();
    await expect(page.locator('#spaeter .ev').filter({ hasText: 'Sonnenfinsternis' }).filter({ hasText: /^2\. Aug/ }), jetzt + ' UTC').toHaveCount(da);
  }
});

test('Die Zeile ist sofort da, auch wenn die Wolken noch gespeichert sind und nichts nachgeladen wird', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z' });
  await expect(page.locator('#sonne .r')).toContainText('30 %');
  const vorher = app.welt.abfragen.length;
  await page.reload();
  await expect(page.locator('#sonne .r')).toContainText('30 %');
  expect(app.welt.abfragen.length).toBe(vorher);
});

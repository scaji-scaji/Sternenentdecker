// Fotografieren: ohne Kamera unsichtbar, mit Kamera Ausrüstung, Zeile am Objekt und Filter
const { test, expect, MIT_ORT } = require('./hilfen');
const KAMERA = { id: 'k1', name: 'Testkamera', sensor: 'mft', mp: 16, ausloesen: 'app' };
const GERAET = {
  beispiel: null, aktiv: 't1', teleskope: [{ id: 't1', name: '', typ: 'dobson', d: 200, f: 1200 }], okulare: [{ id: 'o1', bau: 'Plössl', mm: 25, feld: 50 }],
  kameras: [KAMERA], objektive: [{ id: 'l1', name: '', f: 20, n: 1.7 }, { id: 'l2', name: '', f: 40, bis: 150, n: 4, nbis: 5.6 }], stative: [{ id: 's1', name: '', art: 'klein' }],
};
const mit = (g = {}, rest = {}) => ({ ...MIT_ORT, ausruestung: { ...GERAET, ...g }, ...rest });
const plan = (page, id, t = '2026-12-28T21:00Z') => page.evaluate(([i, t]) => { const p = Foto.plan(ALLE.find(o => o.id === i), Date.parse(t)); return { ...p, lage: p.lage?.hoch }; }, [id, t]);

test('Ohne Kamera, ohne Objektiv oder mit altem Speicherstand bleibt alles wie bisher', async ({ app, page }) => {
  const alt = { ...GERAET }; delete alt.kameras; delete alt.objektive; delete alt.stative;
  for (const g of [alt, { ...GERAET, objektive: [] }, { ...GERAET, kameras: [] }]) {
    // Auch ein Kamerafilter, der noch gespeichert ist, blendet dann nichts aus
    await app.oeffne({ daten: { ...MIT_ORT, ausruestung: g, filter: { arten: [], mag: 'foto', ri: [], neu: false } } });
    await expect(page.locator('#liste .eintrag').first()).toBeVisible();
    await expect(page.locator('.fotozeile, .gesetzt')).toHaveCount(0);
    await page.locator('#filterAuf').click();
    await expect(page.locator('#xHell button')).toHaveText(['Bloßes Auge', 'Fernglas', 'Teleskop']);
    await expect(page.locator('#xHell [aria-pressed=true]')).toHaveText('Teleskop');
    await app.infobox('M42');
    await expect(page.locator('#infoFoto')).toHaveCount(0);
  }
});

test('Kamera, Objektiv und Stativ eintragen, ändern und zwischen Kameras wechseln', async ({ app, page }) => {
  await app.oeffne();
  await app.bereich('einrichten');
  await page.locator('#b_liste [data-bereich=geraete]').click();
  const neu = async (art, felder, wahl = []) => {
    await page.locator('#geraetNeu').click();
    await page.locator(`#gInhalt [data-art=${art}]`).click();
    for (const w of wahl) await page.locator(`#gInhalt [data-w=${w}]`).click();
    for (const [k, v] of Object.entries(felder)) await page.locator('#g_' + k).fill(v);
    await page.locator('#gSpeichern').click();
  };
  await neu('kameras', { mp: '16' }, ['app']);
  await expect(page.locator('#geraetMeldung')).toContainText('Trage jetzt noch ein Objektiv ein');
  await expect(page.locator('#geraete')).toContainText('Noch kein Objektiv eingetragen');
  await neu('objektive', { f: '40', n: '4', bis: '30' });
  await expect(page.locator('#gFehler')).toContainText('größer');
  await page.locator('#g_bis').fill('150'); await page.locator('#g_nbis').fill('5,6');
  await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('40-150 mm f/4-5,6');
  await expect(page.locator('#geraete')).toContainText('Bei 150 mm: 6,6° × 5° Himmel, Sterne bleiben bis 2 s Punkte');
  await neu('objektive', { f: '20', n: '1,7' });
  await expect(page.locator('#geraete')).toContainText('47° × 36° Himmel, Sterne bleiben bis 9 s Punkte');
  await neu('stative', {}, ['klein']);
  await neu('kameras', { mp: '24', name: 'Zweite' }, ['voll']);
  await expect(page.locator('#geraete [data-k=kameras][aria-pressed=true]')).toHaveCount(1);
  await expect(page.locator('#geraete')).toContainText('Bei 150 mm: 14° × 9,1° Himmel');
  await page.locator('#geraete [data-k=kameras][aria-pressed=false]').click();
  await expect(page.locator('#geraete')).toContainText('Bei 150 mm: 6,6° × 5° Himmel');
  const g = await app.gespeichert('ausruestung');
  expect(g.objektive).toMatchObject([{ f: 20, n: 1.7 }, { f: 40, bis: 150, n: 4, nbis: 5.6 }]);
  await page.reload();
  await app.infobox('M42');
  await expect(page.locator('#infoFoto')).toBeVisible();
});

test('Belichtung nach der NPF-Regel, Mond nach der Vollmondregel', async ({ app, page }) => {
  await app.oeffne({ daten: mit() });
  // (35 × Blende + 30 × Bildpunkt in µm) / Brennweite: 16 Megapixel auf 17,3 × 13 mm sind 3,75 µm
  const npf = await page.evaluate(() => [Foto.npf(Foto.kamera(), 20, 2), Foto.npf(Foto.kamera(), 150, 5.6)]);
  expect(npf[0]).toBeCloseTo(9.12, 1); expect(npf[1]).toBeCloseTo(2.06, 1);
  expect(await plan(page, 'Ori')).toMatchObject({ note: 'gut', f: 20, n: 2, s: 9, iso: 1600, lage: true });
  expect(await plan(page, 'M42')).toMatchObject({ note: 'gut', f: 150, n: 5.6, s: 2 });
  // Vollmond: 1/200 s bei ISO 200 und Blende 11, also rund 1/400 s bei Blende 8. Halbmond viermal so lang.
  expect(await plan(page, 'Moon', '2026-12-24T01:30Z')).toMatchObject({ f: 150, n: 8, s: 1 / 400, iso: 200 });
  expect(await plan(page, 'Moon', '2026-12-31T00:00Z')).toMatchObject({ s: 1 / 100 });
  for (const id of ['M57', 'M33', 'Albireo', 'Mars', 'Venus', 'M13']) expect((await plan(page, id)).note, id).toBe('nein');
});

test('Jedes Objekt hat einen sinnvollen Satz, auch die Venus und kleine helle Nebel', async ({ app, page }) => {
  await app.oeffne({ daten: mit() });
  expect((await plan(page, 'Venus')).satz).toBe('Mit deinen Objektiven bleibt sie ein Lichtpunkt. Schau sie lieber im Teleskop an.');
  expect((await plan(page, 'Mars')).satz).toBe('Mit deinen Objektiven bleibt er ein Lichtpunkt. Schau ihn lieber im Teleskop an.');
  // Der Ringnebel ist hell, aber winzig, die Dreiecksgalaxie groß, aber blass
  expect((await plan(page, 'M57')).satz).toMatch(/^Zu klein/); expect((await plan(page, 'M33')).satz).toMatch(/^Zu blass/);
  const falsch = await page.evaluate(() => ALLE.filter(o => o !== SONNE).filter(o => { const p = Foto.plan(o, Date.parse('2026-12-28T21:00Z')); return !p || !/^[A-ZÄÖÜ].{15,160}\.$/.test(p.satz) || p.note !== 'nein' && !(p.s > 0 && p.f > 0 && p.n > 0); }).map(o => o.id));
  expect(falsch).toEqual([]);
});

test('Mit anderen Objektiven ändern sich die Ziele', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ objektive: [{ id: 'l', name: '', f: 20, n: 1.7 }] }) });
  for (const [id, note] of [['Ori', 'gut'], ['Moon', 'nein'], ['Jupiter', 'nein'], ['M45', 'nein']]) expect((await plan(page, id)).note, id).toBe(note);
  await app.oeffne({ daten: mit({ objektive: [{ id: 'l', name: '', f: 600, n: 6.3 }] }) });
  for (const [id, note] of [['Ori', 'nein'], ['Moon', 'gut'], ['M42', 'gut']]) expect((await plan(page, id)).note, id).toBe(note);
});

test('Zeile am Objekt zeigt Ausschnitt mit Sternen, Werte und führt zur Hilfe', async ({ app, page }) => {
  await app.oeffne({ daten: mit() });
  for (const id of ['M42', 'Ori', 'Moon', 'M31', 'Jupiter', 'M45']) {
    await app.infobox(id);
    const z = page.locator('#infoFoto');
    await expect(z.locator('figure')).toHaveCount(0);
    await z.locator('summary').click();
    await expect(z.locator('figure figcaption')).toContainText('Bildausschnitt mit');
    if (id === 'Moon') await expect(z.locator('figure svg svg > g')).toHaveCount(1);
    else await expect.poll(() => z.locator('figure circle').count(), id).toBeGreaterThan(id === 'Jupiter' ? 8 : 15);
    expect(await z.innerHTML(), id).not.toMatch(/NaN|undefined|null|Infinity/);
  }
  // Das Ziel steht in der Bildmitte und Osten ist links wie am Himmel: Alnitak links von Mintaka
  const links = await page.evaluate(() => { const t = pruefe(ALLE.find(o => o.id === 'Ori'), nacht(0), 'ganz').best.t, m = matrix(t); return [[85.19, -1.94], [83, -0.3]].map(c => hor(m, vek(...c))[0]); });
  expect(links[0]).toBeLessThan(links[1]);
  await page.locator('#infoFoto .link').click();
  await expect(page.locator('#hInhalt details[open]')).toHaveCount(1);
  await expect(page.locator('#hInhalt details[open] summary')).toHaveText('Wie stelle ich scharf und löse aus?');
});

test('Hinweis zum kleinen Stativ nur bei langer Brennweite und ohne festes Stativ', async ({ app, page }) => {
  const text = async id => { await app.infobox(id); return page.locator('#infoFoto').textContent(); };
  await app.oeffne({ daten: mit() });
  expect(await text('M42')).toContain('kleines Stativ wackelt'); expect(await text('Ori')).not.toContain('Stativ');
  await app.oeffne({ daten: mit({ stative: [{ id: 'a', name: '', art: 'klein' }, { id: 'b', name: '', art: 'fest' }] }) });
  expect(await text('M42')).not.toContain('Stativ');
});

test('Filter „Kamera“ zeigt genau die lohnenden Ziele und bleibt gespeichert', async ({ app, page }) => {
  await app.oeffne({ daten: mit() });
  await page.locator('#nlGanz').click();
  await page.locator('#filterAuf').click();
  await page.locator('#xHell button', { hasText: 'Kamera' }).click();
  await page.locator('#xZeigen').click();
  const pruefen = async () => {
    await expect(page.locator('.gesetzt')).toContainText('Kamera');
    for (const b of await page.locator('#liste [data-mehr]').all()) await page.locator('#liste [data-mehr]').first().click();
    const [ist, soll] = [await page.locator('#liste .eintrag').evaluateAll(l => l.map(b => b.dataset.id).sort()), await page.evaluate(() => ALLE.map(o => pruefe(o, nacht(0), 'ganz')).filter(r => r && Foto.plan(r.o, r.best.t).note !== 'nein').map(r => r.o.id).sort())];
    expect(ist).toEqual(soll); expect(ist).toContain('Ori'); expect(ist).not.toContain('M57');
    await expect(page.locator('#liste .fotozeile')).toHaveCount(ist.length);
  };
  await pruefen();
  await page.reload();
  await page.locator('#nlGanz').click();
  await pruefen();
});

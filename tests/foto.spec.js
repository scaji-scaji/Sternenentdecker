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

// ---- Version 2.2: Nachführung und Smart-Teleskope ----
const NACHF = { nachfuehrung: [{ id: 'n1', name: '', guiding: 'ohne' }] }, SEESTAR = { smart: [{ id: 'x1', modell: 's50' }] };

test('Mit Nachführung zählen lange Belichtungen und blasse Ziele', async ({ app, page }) => {
  await app.oeffne({ daten: mit(NACHF) });
  // 71 Bogenminuten sind bei 150 mm rund 830 Bildpunkte
  expect(await plan(page, 'M33')).toMatchObject({ note: 'gut', f: 150, s: 60, iso: 800, gesamt: '2 bis 4 Stunden', bilder: '120 bis 240, später überlagern' });
  expect(await plan(page, 'Ori')).toMatchObject({ note: 'gut', f: 20, n: 2.8, s: 120 });
  // Der Mond bleibt kurz belichtet, der Ringnebel zu klein
  expect(await plan(page, 'Moon', '2026-12-24T01:30Z')).toMatchObject({ s: 1 / 400 });
  expect((await plan(page, 'M57')).note).toBe('nein');
  await app.infobox('M42');
  await page.locator('#infoFoto summary').click();
  await expect(page.locator('#infoFoto')).toContainText('1 Minute');
  await expect(page.locator('#infoFoto')).not.toContainText('Stativ');
  await app.oeffne({ daten: mit({ ...NACHF, objektive: [{ id: 'l', name: '', f: 20, n: 1.7 }] }, { orte: { [MIT_ORT.ort]: { ...MIT_ORT.orte[MIT_ORT.ort], himmel: 'hell' } } }) });
  expect((await plan(page, 'Ori')).s, 'heller Ort').toBe(60);
});

test('Bildfeld der Smart-Teleskope stimmt mit den Angaben des Herstellers', async ({ app, page }) => {
  await app.oeffne();
  const felder = await page.evaluate(() => Object.fromEntries(Object.entries(SMART).map(([k, m]) => [k, Math.hypot(...Foto.winkelfeld(m, m.f))])));
  // Diagonale in Grad laut Vergleich von ZWO
  for (const [k, soll] of Object.entries({ s50: 1.46, s30: 2.46, s30pro: 4.6, s50pro: 2.8 })) expect(Math.abs(felder[k] - soll), k).toBeLessThan(.05);
});

test('Seestar ohne Kamera: Zeit, Filter und Ausschnitt', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ kameras: [], objektive: [], ...SEESTAR }) });
  for (const [id, note, filter] of [['M51', 'gut', 'aus'], ['M27', 'geht', 'ein (Nebelfilter)'], ['M57', 'geht', 'ein (Nebelfilter)'], ['M31', 'geht', 'aus'], ['M78', 'geht', 'aus']]) expect(await plan(page, id), id).toMatchObject({ note, filter });
  for (const id of ['Ori', 'Mars', 'Albireo', 'NGC7662']) expect((await plan(page, id)).note, id).toBe('nein');
  expect((await plan(page, 'M31')).satz).toContain('Mosaik');
  for (const id of ['M51', 'Moon', 'M13', 'Jupiter']) {
    await app.infobox(id);
    await page.locator('#infoFoto summary').click();
    await expect(page.locator('#infoFoto figcaption')).toContainText('Bildausschnitt mit Seestar S50: 0,7° × 1,3°');
    // Das Mondbild steckt als langer Zeichensalat im Bild, der zählt nicht mit
    expect((await page.locator('#infoFoto').innerHTML()).replace(/data:[^"]+/g, ''), id).not.toMatch(/NaN|undefined|null|Infinity|f\//);
  }
  await expect(page.locator('#fotoWahl')).toHaveCount(0);
});

test('Kamera und Seestar: das lohnendere zuerst, umschalten geht', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ ...NACHF, ...SEESTAR }) });
  await app.infobox('Ori');
  await expect(page.locator('#infoFoto summary')).toContainText('lohnt sich, 20 mm');
  await app.infobox('M51');
  await expect(page.locator('#infoFoto summary')).toContainText('lohnt sich, Seestar S50');
  await page.locator('#infoFoto summary').click();
  await expect(page.locator('#fotoWahl button')).toHaveText(['Seestar S50', 'Testkamera']);
  await page.locator('#fotoWahl button').nth(1).click();
  await expect(page.locator('#infoFoto summary')).toContainText('geht, 150 mm');
  await expect(page.locator('#infoFoto figcaption')).toContainText('150 mm');
  await expect(page.locator('#fotoWahl [aria-pressed=true]')).toHaveText('Testkamera');
});

test('Nachführung und Seestar eintragen, sie bleiben gespeichert', async ({ app, page }) => {
  await app.oeffne();
  await app.bereich('einrichten');
  await page.locator('#b_liste [data-bereich=geraete]').click();
  await page.locator('#geraetNeu').click(); await page.locator('#gInhalt [data-art=nachfuehrung]').click(); await page.locator('#gSpeichern').click();
  await page.locator('#geraetNeu').click(); await page.locator('#gInhalt [data-art=smart]').click(); await page.locator('#gInhalt [data-w=s30pro]').click(); await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('Seestar S30 Pro');
  await page.reload();
  await app.infobox('M42');
  await expect(page.locator('#infoFoto summary')).toContainText('Seestar S30 Pro');
});

test('Jeder Satz passt zum Objekt, auch bei langer Belichtung', async ({ app, page }) => {
  for (const g of [NACHF, { kameras: [], objektive: [], ...SEESTAR }]) {
    await app.oeffne({ daten: mit(g) });
    const falsch = await page.evaluate(() => ALLE.filter(o => o !== SONNE).filter(o => { const p = Foto.plan(o, Date.parse('2026-12-28T21:00Z')); return !p || !/^[A-ZÄÖÜ].{15,220}\.$/.test(p.satz) || p.note !== 'nein' && !(p.f > 0) || /undefined|NaN/.test(JSON.stringify(p)); }).map(o => o.id));
    expect(falsch).toEqual([]);
    // Nur wo Nebel zum Haufen gehört, braucht es Stunden
    expect((await plan(page, 'M45')).gesamt).toBe('2 bis 4 Stunden'); expect((await plan(page, 'M35')).gesamt).toBe('30 bis 60 Minuten');
  }
});

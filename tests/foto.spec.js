// Fotografieren: ohne Kamera unsichtbar, mit Kamera Ausrüstung, Zeile am Objekt und Filter
const { test, expect, MIT_ORT } = require('./hilfen');
const KAMERA = { id: 'k1', name: 'Testkamera', art: 'kamera', optik: 'objektive', sensor: 'mft', mp: 16, halt: 'klein', nebel: 'nein', ausloesen: 'app' };
const GERAET = {
  beispiel: null, aktiv: 't1', teleskope: [{ id: 't1', name: '', typ: 'dobson', d: 200, f: 1200 }], okulare: [{ id: 'o1', bau: 'Plössl', mm: 25, feld: 50 }],
  foto: [KAMERA], objektive: [{ id: 'l1', name: '', f: 20, n: 1.7 }, { id: 'l2', name: '', f: 40, bis: 150, n: 4, nbis: 5.6 }],
};
const SMART = { id: 'x1', name: 'Smart 250', art: 'smart', optik: 'fest', f: 250, n: 5, sensor: 'eigen', b: 5.57, h: 3.13, mp: 2.07, halt: 'nach', max: 10, nebel: 'ja', ausloesen: 'selbst' };
const NACHF = { foto: [{ ...KAMERA, halt: 'nach' }] }, NUR_SMART = { foto: [SMART], objektive: [] };
const mit = (g = {}, rest = {}) => ({ ...MIT_ORT, ausruestung: { ...GERAET, ...g }, ...rest });
const plan = (page, id, t = '2026-12-28T21:00Z') => page.evaluate(([i, t]) => { const p = Foto.plan(ALLE.find(o => o.id === i), Date.parse(t)); return { ...p, lage: p.lage?.hoch }; }, [id, t]);

test('Ohne Kamera, ohne Objektiv oder mit altem Speicherstand bleibt alles wie bisher', async ({ app, page }) => {
  const alt = { ...GERAET }; delete alt.foto; delete alt.objektive;
  for (const g of [alt, { ...GERAET, objektive: [] }, { ...GERAET, foto: [] }, { ...GERAET, foto: [{ ...KAMERA, optik: 't:weg' }] }]) {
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

const seite = async (app, page) => { await app.bereich('einrichten'); await page.locator('#b_liste [data-bereich=geraete]').click(); };
const neu = async (page, art, felder = {}, wahl = []) => {
  await page.locator('#geraetNeu').click();
  await page.locator(`#gInhalt [data-art=${art}]`).click();
  for (const w of wahl) await page.locator(`#gInhalt [data-w="${w}"]`).click();
  for (const [k, v] of Object.entries(felder)) await page.locator('#g_' + k).fill(v);
  await page.locator('#gSpeichern').click();
};

test('Kamera und Objektive eintragen, sie bleiben gespeichert', async ({ app, page }) => {
  await app.oeffne(); await seite(app, page);
  await neu(page, 'kamera', { mp: '16' }, ['app']);
  await expect(page.locator('#geraetMeldung')).toContainText('Trage jetzt noch ein Objektiv ein');
  await expect(page.locator('#geraete')).toContainText('Noch kein Objektiv eingetragen');
  await neu(page, 'objektive', { f: '40', n: '4', bis: '30' });
  await expect(page.locator('#gFehler')).toContainText('größer');
  await page.locator('#g_bis').fill('150'); await page.locator('#g_nbis').fill('5,6');
  await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('40-150 mm f/4-5,6');
  await expect(page.locator('#geraete')).toContainText('Bei 150 mm: 6,6° × 5° Himmel, Sterne bleiben bis 2 s Punkte');
  await neu(page, 'objektive', { f: '20', n: '1,7' });
  await expect(page.locator('#geraete')).toContainText('47° × 36° Himmel, Sterne bleiben bis 9 s Punkte');
  const g = await app.gespeichert('ausruestung');
  expect(g.objektive).toMatchObject([{ f: 20, n: 1.7 }, { f: 40, bis: 150, n: 4, nbis: 5.6 }]);
  expect(g.foto).toMatchObject([{ art: 'kamera', optik: 'objektive', mp: 16, ausloesen: 'app' }]); expect(g.foto[0].vorlage).toBeUndefined();
  await page.reload();
  await app.infobox('M42');
  await expect(page.locator('#infoFoto')).toBeVisible();
});

test('Vorlagen füllen das Formular, alles bleibt änderbar', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ foto: [], objektive: [] }) }); await seite(app, page);
  // Seestar aus der Vorlage, danach die längste Belichtung geändert
  await neu(page, 'smart', { max: '20' }, ['s30pro']);
  await expect(page.locator('#geraete')).toContainText('Seestar S30 Pro');
  // Ein Gerät, das die App nicht kennt, mit eigenem Sensor. Falsche Werte fallen auf.
  await neu(page, 'smart', { name: 'Eigenes', f: '400', n: '5', b: '1', h: '6,3', mp: '8,3' }, ['anderes']);
  await expect(page.locator('#gFehler')).toContainText('Breite des Sensors');
  await page.locator('#g_b').fill('11,2'); await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('400 mm, f/5, Sensor 11,2 × 6,3 mm, 1,6° × 0,9° Himmel, folgt den Sternen');
  // Kamera am eigenen Teleskop: Brennweite und Blende kommen von dort
  await page.locator('#geraetNeu').click(); await page.locator('#gInhalt [data-art=kamera]').click(); await page.locator('#gInhalt [data-w="t:t1"]').click(); await page.locator('#g_mp').fill('16');
  await expect(page.locator('#gVorschau')).toContainText('0,8° × 0,6° Himmel');
  await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('Kamera am Dobson');
  const g = await app.gespeichert('ausruestung');
  expect(g.foto).toMatchObject([{ name: 'Seestar S30 Pro', f: 160, max: 20 }, { name: 'Eigenes', b: 11.2 }, { optik: 't:t1' }]); expect(g.foto[1].max).toBeUndefined();
  await page.reload();
  expect(await page.evaluate(() => geraet.foto.length)).toBe(3);
  await seite(app, page);
  // Wieder öffnen zeigt die Werte, Entfernen klappt
  await page.locator('#geraete .geraet', { hasText: 'Eigenes' }).getByRole('button').click();
  await expect(page.locator('#g_b')).toHaveValue('11,2'); await expect(page.locator('#gInhalt [data-n=vorlage]')).toHaveCount(0);
  await page.locator('#gWeg').click(); await page.locator('#gWeg').click();
  await expect(page.locator('#geraete')).not.toContainText('Eigenes');
});

test('Belichtung nach der NPF-Regel, Mond nach der Vollmondregel', async ({ app, page }) => {
  await app.oeffne({ daten: mit() });
  // (35 × Blende + 30 × Bildpunkt in µm) / Brennweite: 16 Megapixel auf 17,3 × 13 mm sind 3,75 µm
  const npf = await page.evaluate(() => [20, 150].map((f, i) => Foto.npf(Foto.bau(geraet.foto[0]), f, [2, 5.6][i])));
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
  await app.oeffne({ daten: mit({ foto: [{ ...KAMERA, halt: 'stativ' }] }) });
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

// ---- Nachführung, Smart-Teleskope und Kamera am Teleskop ----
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
  const felder = await page.evaluate(() => Object.fromEntries(['s50', 's30', 's30pro', 's50pro'].map(k => { const v = VORLAGEN[k][1]; return [k, Math.hypot(...Foto.winkelfeld(Foto.bau(v), v.f))]; })));
  // Diagonale in Grad laut Vergleich von ZWO
  for (const [k, soll] of Object.entries({ s50: 1.46, s30: 2.46, s30pro: 4.6, s50pro: 2.8 })) expect(Math.abs(felder[k] - soll), k).toBeLessThan(.05);
});

test('Smart-Teleskop ohne Kamera: Zeit, Filter und Ausschnitt', async ({ app, page }) => {
  await app.oeffne({ daten: mit(NUR_SMART) });
  for (const [id, note, filter] of [['M51', 'gut', 'aus'], ['M27', 'geht', 'ein (Nebelfilter)'], ['M57', 'geht', 'ein (Nebelfilter)'], ['M31', 'geht', 'aus'], ['M78', 'geht', 'aus']]) expect(await plan(page, id), id).toMatchObject({ note, filter });
  for (const id of ['Ori', 'Mars', 'Albireo', 'NGC7662']) expect((await plan(page, id)).note, id).toBe('nein');
  expect((await plan(page, 'M31')).satz).toContain('Mosaik');
  for (const id of ['M51', 'Moon', 'M13', 'Jupiter']) {
    await app.infobox(id);
    await page.locator('#infoFoto summary').click();
    await expect(page.locator('#infoFoto figcaption')).toContainText('Bildausschnitt mit „Smart 250“: 0,7° × 1,3°');
    // Das Mondbild steckt als langer Zeichensalat im Bild, der zählt nicht mit
    expect((await page.locator('#infoFoto').innerHTML()).replace(/data:[^"]+/g, ''), id).not.toMatch(/NaN|undefined|null|Infinity|f\//);
  }
  await expect(page.locator('#fotoWahl')).toHaveCount(0);
});

test('Kamera und Smart-Teleskop: das lohnendere zuerst, umschalten geht', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ foto: [NACHF.foto[0], SMART] }) });
  await app.infobox('Ori');
  await expect(page.locator('#infoFoto summary')).toContainText('lohnt sich, 20 mm');
  await app.infobox('M51');
  await expect(page.locator('#infoFoto summary')).toContainText('lohnt sich, Smart 250');
  await page.locator('#infoFoto summary').click();
  await expect(page.locator('#fotoWahl button')).toHaveText(['Smart 250', 'Testkamera']);
  await page.locator('#fotoWahl button').nth(1).click();
  await expect(page.locator('#infoFoto summary')).toContainText('geht, 150 mm');
  await expect(page.locator('#infoFoto figcaption')).toContainText('150 mm');
  await expect(page.locator('#fotoWahl [aria-pressed=true]')).toHaveText('Testkamera');
});

const HANDY = { foto: [{ id: 'h1', name: '', art: 'handy', optik: 'okular', sensor: 'voll', kb: 25, mp: 12, halt: 'stativ', nebel: 'nein', ausloesen: 'selbst' }], objektive: [], okulare: [20, 12.5, 6].map(mm => ({ id: 'o' + mm, bau: 'Plössl', mm, feld: 50 })) };
const AM_TELESKOP = { foto: [{ ...KAMERA, optik: 't:t1', halt: 'stativ' }] };
test('Kamera am Teleskop ohne Nachführung: Mond ja, Nebel nein', async ({ app, page }) => {
  await app.oeffne({ daten: mit(AM_TELESKOP) });
  // 1200 mm und 3,75 µm sind 0,64 Bogensekunden je Bildpunkt, Blende 6 am Teleskop ist fest
  const mond = await plan(page, 'Moon', '2026-12-24T01:30Z'); expect(mond).toMatchObject({ note: 'gut', f: 1200, n: 6 });
  expect(+mond.satz.match(/rund (\d+)/)[1]).toBeGreaterThan(2800);
  for (const id of ['M42', 'M45', 'M31', 'Ori', 'Mars', 'Porrima']) expect((await plan(page, id)).note, id).toBe('nein');
  expect(await plan(page, 'Jupiter')).toMatchObject({ note: 'geht', video: true }); expect((await plan(page, 'Albireo')).satz).toContain('rund 55 Bildpunkte');
  await app.infobox('Jupiter'); await page.locator('#infoFoto summary').click(); await expect(page.locator('#infoFoto')).toContainText('Video, 1 bis 2 Minuten');
});

test('Eigene längste Belichtung gilt, ein heller Ort begrenzt sie', async ({ app, page }) => {
  const foto = [{ ...KAMERA, halt: 'nach', max: 240 }];
  await app.oeffne({ daten: mit({ foto }) });
  expect((await plan(page, 'M33')).s).toBe(240);
  await app.oeffne({ daten: mit({ foto }, { orte: { [MIT_ORT.ort]: { ...MIT_ORT.orte[MIT_ORT.ort], himmel: 'hell' } } }) });
  expect((await plan(page, 'M33')).s).toBe(60);
});

// i zählt die Stunden ab 0 Uhr UTC am Vortag, klar ist nur von a bis b am 28.12.
const klarVon = (a, b) => ({ gesamt: i => i - 24 >= a && i - 24 < b ? 10 : 90, tief: i => i - 24 >= a && i - 24 < b ? 0 : 90, mittel: 0, hoch: 0, temp: 8, tau: 2, boe: 10 });

test('Klare Zeit wird mit der nötigen Belichtung verglichen', async ({ app, page }) => {
  const zeile = async id => { await app.infobox(id); await page.locator('#infoFoto summary').click(); return page.locator('#infoFoto').innerText(); };
  // Drei klare Stunden reichen für den Orionnebel
  await app.oeffne({ daten: mit(NACHF), wetter: klarVon(20, 23) });
  await expect(page.locator('#nlKlar')).toBeVisible();
  expect(await zeile('M42')).toMatch(/Klare Zeit\s+3 Stunden, das reicht/);
  await app.oeffne({ daten: mit(NACHF), wetter: klarVon(20, 22) });
  await expect(page.locator('#nlKlar')).toBeVisible();
  expect(await page.evaluate(() => App.klarFuer(nacht(0), pruefe(ALLE.find(o => o.id === 'M42'), nacht(0), 'ganz').lage))).toEqual({ bekannt: true, min: 120 });
  await app.oeffne({ daten: mit(NACHF), wetter: { ...klarVon(0, 0), gesamt: 95, tief: 95 } });
  await expect(page.locator('#nlText')).toBeAttached();
  await expect.poll(() => zeile('M42').catch(() => '')).toMatch(/Klare Zeit\s+in dieser Nacht wohl keine/);
  // Ohne Vorhersage behauptet die App nichts über Wolken
  await app.oeffne({ daten: mit(NACHF), dienste: 'weg' });
  expect(await zeile('M42')).toMatch(/Zu sehen\s+[\d,]+ Stunden, Wolken noch offen/);
});

test('Kleine Kamera an den drei besten Fotozielen, in trüben Nächten keine', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ foto: [NACHF.foto[0], SMART] }), wetter: klarVon(20, 23) });
  await expect(page.locator('#nlKlar')).toBeVisible();
  await expect(page.locator('#liste .eintrag:has(.kam)')).toHaveCount(3);
  await expect(page.locator('#liste .fotozeile')).toHaveCount(3);
  // Jedes markierte Ziel lohnt sich und bekommt mindestens die Hälfte seiner Zeit
  const daten = await page.locator('#liste .eintrag:has(.kam)').evaluateAll(l => l.map(e => { const p = Foto.fuer(pruefe(ALLE.find(o => o.id === e.dataset.id), nacht(0), 'ganz'), nacht(0)); return [p.p.note, p.z.min >= (p.p.min?.[0] ?? 20) / 2]; }));
  for (const [note, genug] of daten) { expect(note).not.toBe('nein'); expect(genug).toBe(true); }
  await page.locator('#highlightAuf').click(); await expect(page.locator('#hiFoto')).toBeVisible(); await page.locator('#hiZu').click();
  await app.oeffne({ daten: mit(NACHF), wetter: { ...klarVon(0, 0), gesamt: 95, tief: 95 } });
  await expect(page.locator('#naechte')).toContainText('trüb');
  await expect(page.locator('#liste .kam')).toHaveCount(0);
  // Ohne Fotoausrüstung gibt es weder Kamera noch Erklärung
  await app.oeffne();
  await expect(page.locator('#liste em').first()).toBeVisible(); await expect(page.locator('.kam')).toHaveCount(0);
  await page.locator('#highlightAuf').click(); await expect(page.locator('#hiFoto')).toBeHidden();
});

test('Jeder Satz passt zum Objekt, auch bei langer Belichtung', async ({ app, page }) => {
  for (const g of [NACHF, NUR_SMART, AM_TELESKOP, { foto: [{ ...KAMERA, optik: 't:t1', halt: 'nach' }] }, HANDY]) {
    await app.oeffne({ daten: mit(g) });
    const falsch = await page.evaluate(() => ALLE.filter(o => o !== SONNE).filter(o => { const p = Foto.plan(o, Date.parse('2026-12-28T21:00Z')); return !p || !/^[A-ZÄÖÜ].{15,220}\.$/.test(p.satz) || p.note !== 'nein' && !(p.f > 0) || /undefined|NaN/.test(JSON.stringify(p)); }).map(o => o.id));
    expect(falsch).toEqual([]);
    // Nur wo Nebel zum Haufen gehört, braucht es Stunden
    if (g === AM_TELESKOP || g === HANDY) continue;
    expect((await plan(page, 'M45')).gesamt).toBe('2 bis 4 Stunden'); expect((await plan(page, 'M35')).gesamt).toBe('30 bis 60 Minuten');
  }
});

test('Handy am Okular: Okular, Größe und Ziele', async ({ app, page }) => {
  await app.oeffne({ daten: mit(HANDY) });
  const okular = (id, t = '2026-12-28T21:00Z') => page.evaluate(([i, t]) => Foto.plan(ALLE.find(o => o.id === i), Date.parse(t)).w?.o.mm, [id, t]);
  // 60-fach mit 25 mm Kleinbild sind 1500 mm: 43,27 mm Diagonale im Format 4:3 mit 12 Megapixeln ergeben 1,19 Bogensekunden je Bildpunkt
  const mond = await plan(page, 'Moon', '2026-12-24T01:30Z'); expect(mond).toMatchObject({ note: 'gut', f: 1500 }); expect(mond.satz).toMatch(/^Der ganze Mond passt ins Bild und wird rund 1[67]\d0 Bildpunkte/);
  expect(await okular('Moon')).toBe(20); expect(await okular('Jupiter')).toBe(12.5);
  expect((await plan(page, 'Jupiter')).satz).toMatch(/rund (55|60|65) Bildpunkte/);
  expect((await plan(page, 'Albireo')).note).toBe('geht'); expect((await plan(page, 'M42')).note).toBe('geht');
  for (const id of ['Ori', 'M31', 'M13', 'Uranus', 'Mercury', 'M57', 'Porrima']) expect((await plan(page, id)).note, id).toBe('nein');
  await app.infobox('Moon');
  await page.locator('#infoFoto summary').click();
  await expect(page.locator('#infoFoto figcaption')).toHaveText('Runder Blick durchs Okular: 0,8°');
  await expect(page.locator('#infoFoto #fotoRund')).toHaveCount(1);
  expect((await page.locator('#infoFoto').innerHTML()).replace(/data:[^"]+/g, '')).not.toMatch(/NaN|undefined|null|Infinity|f\//);
  await page.locator('#infoFoto .link').click();
  await expect(page.locator('#hInhalt details[open] summary')).toHaveText('Wie fotografiere ich mit dem Handy am Teleskop?');
});

test('Handy am Okular eintragen, nur zwei Werte nötig', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ foto: [], objektive: [] }) }); await seite(app, page);
  await neu(page, 'handy', { kb: '5' });
  await expect(page.locator('#gFehler')).toContainText('Brennweite');
  await page.locator('#g_kb').fill('24'); await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('an deinem 8-Zoll-Dobson, 24 mm, 12 Megapixel');
  await page.reload();
  await expect(page.locator('#liste .fotozeile').first()).toContainText('Handy am Okular, 25-mm-Plössl');
  expect((await app.gespeichert('ausruestung')).foto).toMatchObject([{ art: 'handy', kb: 24, mp: 12 }]);
});

test('Auswahl beim Hinzufügen: zwei Gruppen ohne Oberbegriff dazwischen, Überschriften passen', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ foto: [KAMERA, SMART, HANDY.foto[0]] }) }); await seite(app, page);
  // Kamera, Handy und Smart-Teleskop haben je eine eigene Überschrift
  expect((await page.locator('#geraete h2').allInnerTexts()).slice(-4)).toEqual(['Kamera', 'Objektive', 'Handy am Okular', 'Smart-Teleskop']);
  await page.locator('#geraetNeu').click();
  await expect(page.locator('#gInhalt [aria-label="Zum Fotografieren"] button')).toHaveText(['Kamera', 'Objektiv', 'Handy am Okular', 'Smart-Teleskop']);
  for (const [art, felder] of [['kamera', 'Optik'], ['objektive', 'Lichtstärke'], ['handy', 'Hauptkamera'], ['smart', 'Modell']]) {
    await page.locator(`#gInhalt [data-art=${art}]`).click();
    await expect(page.locator('#gInhalt [data-art][aria-pressed=true]')).toHaveAttribute('data-art', art); await expect(page.locator('#gInhalt')).toContainText(felder);
  }
  await page.locator('#gZu').click();
  await page.locator('#geraete [data-k=foto]').nth(2).click(); await expect(page.locator('#gTitel')).toHaveText('Smart-Teleskop ändern');
});

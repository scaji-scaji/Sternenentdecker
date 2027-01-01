// Mehrere Teleskope in der Ausrüstung: umschalten, Sucher und Sonnenfilter zuordnen
const { test, expect, MIT_ORT } = require('./hilfen');
const DOBSON = { id: 'a', name: 'Großer', typ: 'dobson', d: 200, f: 1200 }, REISE = { id: 'b', name: 'Reise', typ: 'refraktor', d: 80, f: 400 };
const FILTER = { id: 's', art: 'sonne', farbe: null }, SUCHER = { id: 'x', art: 'aufrecht', v: 6, d: 30 };
const mit = (x = {}) => ({ ...MIT_ORT, ausruestung: { beispiel: null, aktiv: 'a', teleskope: [DOBSON, REISE], okulare: [{ id: 'o1', bau: 'Plössl', mm: 25, feld: 50 }, { id: 'o2', bau: 'Plössl', mm: 10, feld: 50 }], barlows: [], filter: [], fern: [], sucher: [], sonst: [], ...x } });
const ausruestung = async (app, page) => { await app.bereich('einrichten'); await page.locator('#b_liste [data-bereich=geraete]').click(); };

test('Beim Ziel umschalten: Skizze und Okular passen sofort, die Stelle bleibt, es gilt überall', async ({ app, page }) => {
  await app.oeffne({ daten: mit() }); await app.infobox('M31');
  const text = page.locator('#infoInhalt'), knopf = page.locator('#infoInhalt [data-mit=b]');
  await expect(text).toContainText('25-mm-Plössl (48×)'); await expect(page.locator('#infoInhalt [data-mit=a]')).toHaveAttribute('aria-pressed', 'true');
  await knopf.scrollIntoViewIfNeeded(); await page.locator('#infobox .rolle').evaluate(r => r.scrollTop = 150);
  await knopf.click();
  await expect(text).toContainText('25-mm-Plössl (16×)'); await expect(text).toContainText('16-fach vergrößert');
  await expect(knopf).toHaveAttribute('aria-pressed', 'true'); await expect(knopf).toBeFocused();
  expect(await page.locator('#infobox .rolle').evaluate(r => r.scrollTop)).toBe(150);
  expect((await app.gespeichert('ausruestung')).aktiv).toBe('b');
  // Auch bei Sternbildern, dort genau einmal
  await app.infobox('Ori'); await expect(page.locator('#infoInhalt [data-mit]')).toHaveCount(2);
  await page.locator('#infoZu').click(); await ausruestung(app, page);
  await expect(page.locator('#geraete [data-nutze=b]')).toHaveText('Wird benutzt'); await expect(page.locator('#geraete')).toContainText('Vergrößerungen an „Reise“');
});

test('Mit einem Teleskop bleibt alles wie gewohnt', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ teleskope: [DOBSON], filter: [FILTER], sucher: [SUCHER] }) }); await app.infobox('M31');
  await expect(page.locator('#infoInhalt')).toContainText('Das siehst du in deinem 8-Zoll-Dobson'); await expect(page.locator('#infoInhalt [data-mit]')).toHaveCount(0);
  await app.infobox('Sun'); await expect(page.locator('#infoInhalt')).toContainText('Das siehst du: 8-Zoll-Dobson mit Filter'); await expect(page.locator('[data-filterzu]')).toHaveCount(0);
  await page.locator('#infoZu').click(); await ausruestung(app, page);
  for (const id of ['s', 'x']) { await page.locator(`#geraete [data-id=${id}]`).click(); await expect(page.locator('#gInhalt [data-n=tel]')).toHaveCount(0); await page.locator('#gZu').click(); }
});

test('Kommt ein zweites Teleskop dazu, bleiben Sucher und Sonnenfilter beim ersten', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ teleskope: [DOBSON], filter: [FILTER, { id: 'u', art: 'uhc', farbe: null }], sucher: [SUCHER] }) }); await ausruestung(app, page);
  await page.locator('#geraetNeu').click(); await page.locator('#gInhalt [data-art=teleskope]').click();
  await page.locator('#g_d').fill('80'); await page.locator('#g_f').fill('400'); await page.locator('#gSpeichern').click();
  const g = await app.gespeichert('ausruestung');
  expect(g.aktiv).toBe('a'); expect(g.sucher[0].tel).toBe('a'); expect(g.filter.map(f => f.tel)).toEqual(['a', undefined]);
  await expect(page.locator('#geraete')).toContainText('passt auf „Großer“');
});

test('Im Formular: Der Sonnenfilter verlangt ein Teleskop, der Sucher darf an jedem sitzen', async ({ app, page }) => {
  await app.oeffne({ daten: mit() }); await ausruestung(app, page);
  const neu = async art => { await page.locator('#geraetNeu').click(); await page.locator(`#gInhalt [data-art=${art}]`).click(); };
  await neu('filter'); await expect(page.locator('#gInhalt [data-n=tel]')).toHaveCount(0);
  await page.locator('#gInhalt [data-w=sonne]').click(); await page.locator('#gSpeichern').click();
  await expect(page.locator('#gFehler')).toContainText('Bitte wähle das Teleskop');
  await page.locator('#gInhalt [data-n=tel][data-w=b]').click(); await page.locator('#gSpeichern').click();
  await neu('sucher'); await expect(page.locator('#gInhalt [data-n=tel][data-w=""]')).toHaveAttribute('aria-pressed', 'true'); await page.locator('#gSpeichern').click();
  const g = await app.gespeichert('ausruestung'); expect(g.filter[0].tel).toBe('b'); expect('tel' in g.sucher[0]).toBe(false);
  // Nach dem Neuladen ist alles noch da
  await page.reload(); expect(await page.evaluate(() => [geraet.filter[0].tel, geraet.sucher.length])).toEqual(['b', 1]);
});

test('Wird das Teleskop entfernt, fragt die App beim Sonnenfilter neu und rechnet mit dem anderen', async ({ app, page }) => {
  await app.oeffne({ daten: mit({ filter: [{ ...FILTER, tel: 'a' }], sucher: [{ ...SUCHER, tel: 'a' }] }) }); await ausruestung(app, page);
  await page.locator('#geraete [data-k=teleskope][data-id=a]').click(); await page.locator('#gWeg').click(); await page.locator('#gWeg').click();
  await expect(page.locator('#geraetMeldung')).toContainText('Gerechnet wird jetzt mit „Reise“.'); await expect(page.locator('#geraete')).toContainText('das Teleskop wählen, auf das er passt');
  expect(await page.evaluate(() => sonnenGeraet())).toBe(null);
  await app.infobox('Sun'); await page.locator('#infoInhalt [data-filterzu=b]').click();
  await expect(page.locator('#infoInhalt')).toContainText('Das siehst du: 3-Zoll-Refraktor mit Filter');
});

test('Zwei Sonnenfilter: Beide Teleskope stehen zur Wahl, jedes mit seinen Vergrößerungen', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...mit({ filter: [{ ...FILTER, tel: 'a' }, { ...FILTER, id: 's2', tel: 'b' }] }), modus: 'tag' } });
  await app.infobox('Sun'); const text = page.locator('#infoInhalt');
  await expect(text).toContainText('Das siehst du: Großer mit Filter'); await expect(text).toContainText('25-mm-Plössl (48×)');
  await text.locator('[data-womit="f:b"]').click();
  await expect(text).toContainText('Das siehst du: Reise mit Filter'); await expect(text).toContainText('25-mm-Plössl (16×)');
  expect((await app.gespeichert('ausruestung')).aktiv).toBe('a');
});

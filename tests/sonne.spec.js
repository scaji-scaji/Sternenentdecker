// Tagansicht und Sonne. Vergleichswerte mit PyEphem berechnet.
const { test, expect, ORT, MIT_ORT, WETTER } = require('./hilfen');
const KAPUTT = /undefined|\bNaN\b|\[object|Invalid Date|Infinity|\bnull\b|\{(klein|mittel|hoch|zoeller)\}/;
const GERAET = { beispiel: null, aktiv: 't', teleskope: [{ id: 't', name: '', typ: 'dobson', d: 200, f: 1200 }], okulare: [{ id: 'a', bau: 'Plössl', mm: 25, feld: 50 }, { id: 'b', bau: 'Plössl', mm: 10, feld: 50 }], barlows: [], filter: [], fern: [], sucher: [], sonst: [] };
const MIT_FILTER = { ...MIT_ORT, ausruestung: { ...GERAET, filter: [{ id: 's', art: 'sonne', farbe: null }] } };
const TAG = { ...MIT_ORT, modus: 'tag' };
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
  const orte = h => ({ ...TAG, orte: { [ORT.id]: { ...ORT, h } } });
  await app.oeffne({ jetzt: '2026-12-28T10:00Z', daten: orte([40, 40, 40, 40, 5, 40, 40, 40]) });
  const S = await page.evaluate(() => sonnentag(0));
  expect(S.zeiten).toHaveLength(1);
  for (const x of S.s.filter(x => x.frei)) { expect(x.az).toBeGreaterThan(157); expect(x.az).toBeLessThan(203); }
  await expect(page.locator('#tagHeute h1')).toContainText('Heute Sonne von');
  await app.oeffne({ jetzt: '2026-12-28T10:00Z', daten: orte(Array(8).fill(40)) });
  await expect(page.locator('#tagHeute h1')).toContainText('immer hinter Hindernissen');
  await app.infobox('Sun');
  await expect(page.locator('#infoInhalt')).toContainText('an diesem Ort nicht');
  await expect(page.locator('#infoInhalt')).not.toContainText(KAPUTT);
});

test('Abends geht es um morgen, früh um 7 um heute, und ein anderer Tag lässt sich wählen', async ({ app, page }) => {
  const h1 = page.locator('#tagHeute h1');
  await app.oeffne({ jetzt: '2027-06-21T21:00Z', daten: TAG });
  await expect(h1).toContainText('Morgen Sonne von');
  await expect(page.locator('#datum')).toContainText('22. Juni');
  await app.oeffne({ jetzt: '2027-06-21T05:00Z', daten: TAG });
  await expect(h1).toContainText('Heute Sonne von');
  await page.locator('#tagWahl [data-d="3"]').click();
  await expect(h1).toContainText('24. Juni Sonne von');
  await expect(page.locator('#tagWahl [data-d="3"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#tagUnten [data-info=Sun]').click();
  await expect(page.locator('#infoInhalt')).toContainText('24. Juni von');
});

test('Der Schalter macht die App hell und bleibt nach dem Neuladen', async ({ app, page }) => {
  const hell = () => page.evaluate(() => { const c = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number); return (c[0] + c[1] + c[2]) / 3; });
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...MIT_ORT, rot: true } });
  await expect(page.locator('#modus [data-modus=nacht]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tagHeute')).toBeHidden();
  await page.locator('#modus [data-modus=tag]').click();
  expect(await hell()).toBeGreaterThan(200);
  // Rotlicht ist aus, die Knöpfe dafür fehlen
  await expect(page.locator('html')).not.toHaveClass(/rot/);
  await expect(page.locator('[data-rot]:visible')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#modus [data-modus=tag]')).toHaveAttribute('aria-pressed', 'true');
  expect(await hell()).toBeGreaterThan(200);
  // Zurück in der Nacht ist auch das Rotlicht wieder an
  await page.locator('#modus [data-modus=nacht]').click();
  expect(await hell()).toBeLessThan(60);
  await expect(page.locator('html')).toHaveClass(/rot/);
  await expect(page.locator('#liste')).toBeVisible();
});

test('Am Tag zeigt jeder Bereich nur die Sonne, gut lesbar und ohne Überbreite', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...MIT_FILTER, modus: 'tag', infos: 'lang' } });
  const pruefe = async wo => {
    expect(await page.locator('body').innerText(), wo).not.toMatch(KAPUTT);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), wo).toBeLessThanOrEqual(0);
    // Kontrast aller sichtbaren Texte vor ihrem Hintergrund, mindestens 4,5
    expect(await page.evaluate(() => {
      const zahl = c => (c.match(/[\d.]+/g) || []).map(Number), hell = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
      const schlecht = [], w = document.createTreeWalker(document.querySelector('dialog[open]') || document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || !e.checkVisibility() || e.closest('svg,script,style,:disabled')) continue;
        let b = e, g; while (b && ((g = zahl(getComputedStyle(b).backgroundColor))[3] === 0)) b = b.parentElement;
        const a = hell(zahl(getComputedStyle(e).color).slice(0, 3)), h = hell((b ? g : [255, 255, 255]).slice(0, 3)), k = (Math.max(a, h) + .05) / (Math.min(a, h) + .05);
        if (k < 4.5) schlecht.push(w.currentNode.data.trim().slice(0, 30) + ' ' + k.toFixed(1));
      }
      return schlecht;
    }), wo).toEqual([]);
  };
  await pruefe('heute');
  for (const x of ['#liste', '#naechte', '#sucheAuf']) await expect(page.locator(x), x).toBeHidden();
  await expect(page.locator('#tagUnten')).toContainText('Deck den Sucher ab');
  await app.bereich('himmel'); await pruefe('himmel');
  for (const x of ['#folgen', '#teleskopAuf']) await expect(page.locator(x), x).toBeHidden();
  await expect(page.locator('#blick')).toContainText('Sonne: Süd');
  await app.bereich('planen'); await pruefe('planen');
  await expect(page.locator('#vPlanen > :visible')).toHaveCount(1);
  await expect(page.locator('#tagPlanen .tagzeile')).toHaveCount(8);
  await page.locator('#tagPlanen .tagzeile').nth(2).click();
  await expect(page.locator('#tagHeute h1')).toContainText('23. Juni');
  await app.bereich('termine'); await pruefe('termine');
  await expect(page.locator('#highlights')).toBeHidden();
  await app.bereich('einrichten'); await pruefe('einrichten');
  await app.infobox('Sun'); await pruefe('infobox');
});

test('Himmel am Tag: Regler von Aufgang bis Untergang, Tage blättern, Tippen auf die Sonne', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: TAG });
  await app.bereich('himmel');
  await expect(page.locator('#hDatum')).toContainText('21. Juni');
  await expect(page.locator('#vorher')).toBeDisabled();
  const stelle = v => page.locator('#zeit').evaluate((e, v) => { e.value = e[v]; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await stelle('min');
  await expect(page.locator('#blick')).toContainText('Sonne: unter dem Horizont');
  await stelle('max');
  await expect(page.locator('#uhr')).toContainText('21:');
  await page.locator('#nachher').click();
  await expect(page.locator('#hDatum')).toContainText('22. Juni');
  // Beim Blättern steht die Sonne in der Mitte der Karte
  const k = await page.locator('#karte').boundingBox();
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.mouse.click(k.x + k.width / 2, k.y + k.height / 2);
  await expect(page.locator('#infoName')).toHaveText('Sonne');
});

test('Nach Sonnenuntergang erinnert ein Hinweis an die Nacht, umgeschaltet wird nicht von selbst', async ({ app, page }) => {
  const hinweis = page.locator('#abendHinweis');
  // Sonnenuntergang in Kassel um 19:42 UTC, Aufgang um 3:06 UTC
  for (const [t, da] of [['21T19:30', 0], ['21T19:50', 1], ['21T23:30', 1], ['22T02:50', 1], ['22T03:20', 0]]) {
    await app.oeffne({ jetzt: `2027-06-${t}Z`, daten: TAG });
    await expect(page.locator('html')).toHaveClass(/tag/);
    await expect(hinweis, t).toBeVisible({ visible: !!da });
  }
  await app.oeffne({ jetzt: '2027-06-21T19:50Z', daten: TAG });
  await app.bereich('termine');
  await hinweis.locator('button').click();
  await expect(page.locator('html')).not.toHaveClass(/tag/);
  await expect(page.locator('#liste')).toBeVisible();
  await expect(hinweis).toBeHidden();
});

test('Der Rundgang läuft in der Nachtansicht und kehrt danach zum Tag zurück', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: TAG });
  await page.evaluate(() => Rundgang.starte());
  await expect(page.locator('html')).not.toHaveClass(/tag/);
  await page.evaluate(() => Rundgang.beende());
  await expect(page.locator('html')).toHaveClass(/tag/);
});

test('Sonnentagebuch steht unter „Planen“ in der Tagansicht', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: TAG });
  await app.bereich('planen');
  await expect(page.locator('#tagPlanen')).toContainText('Noch keine Einträge');
  await page.locator('#tagPlanen [data-info=Sun]').click();
  await page.locator('[data-tb=gesehen]').click();
  await page.evaluate(() => document.querySelector('#infobox').close());
  await expect(page.locator('#tagPlanen .notizen')).toContainText('21. Juni');
  await expect(page.locator('#tagPlanen')).not.toContainText('Noch keine Einträge');
});

test('Die Tagansicht geht auch ohne Ort und im hohen Norden', async ({ app, page }) => {
  for (const daten of [{ modus: 'tag' }, ...[ORT.lat, 70].map(lat => ({ ...TAG, orte: { [ORT.id]: { ...ORT, lat } } }))]) for (const jetzt of ['2026-12-21T11:00Z', '2027-06-21T11:00Z']) {
    await app.oeffne({ jetzt, daten });
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    for (const a of ['heute', 'himmel', 'planen', 'termine']) {
      await app.bereich(a);
      expect(await page.locator('body').innerText(), a + jetzt).not.toMatch(KAPUTT);
    }
  }
});

test('Termine am Tag: die nächsten Finsternisse, die am Ort zu sehen sind', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: TAG });
  await app.bereich('termine');
  const l = page.locator('#tagTermine .ev');
  await expect(l).toHaveCount(4);
  await expect(l.nth(0)).toContainText('2. Aug.');
  await expect(l.nth(1)).toContainText('1. Juni');
  await expect(l.nth(1)).toContainText('2030');
});

test('Wolken zählen nur, solange die Sonne frei steht', async ({ app, page }) => {
  // Nachts dicht, von 6 bis 18 Uhr UTC klar
  await app.oeffne({ jetzt: '2027-03-20T05:00Z', daten: TAG, wetter: { ...WETTER, gesamt: i => i % 24 >= 6 && i % 24 <= 18 ? 10 : 100 } });
  await expect(page.locator('#tagHeute .kacheln')).toContainText('10 %');
  await expect(page.locator('#tagUnten')).toContainText('Schau nie ohne Sonnenfilter');
  expect(await page.locator('#tagHeute').innerText()).not.toMatch(KAPUTT);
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
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...TAG, infos: 'lang', ausruestung: { ...GERAET, filter: [{ id: 'g', art: 'grau', farbe: null }] } } });
  await page.locator('#tagUnten [data-info=Sun]').click();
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
  // Am Tag selbst steht sie in der Tagansicht unter „Heute“
  await app.oeffne({ jetzt: '2027-08-02T07:00Z', daten: { ...MIT_FILTER, modus: 'tag' } });
  await expect(page.locator('#tagHeute .warnung').first()).toContainText('finsternis');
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

test('Die Tagansicht ist sofort da, auch wenn die Wolken noch gespeichert sind und nichts nachgeladen wird', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: TAG });
  await expect(page.locator('#tagHeute .kacheln')).toContainText('30 %');
  // Bild und Fleckenliste der Sonne lädt die App bei jedem Öffnen, das Wetter nicht
  const wetter = () => app.welt.abfragen.filter(u => !/nasa|noaa/.test(u)).length, vorher = wetter();
  await page.reload();
  await expect(page.locator('#tagHeute .kacheln')).toContainText('30 %');
  expect(wetter()).toBe(vorher);
});

const LUNT = { id: 's1', name: '', art: 'ha', d: 40, f: 400 };

test('Ein Sonnenteleskop lässt sich eintragen und zählt nur in der Tagansicht', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...TAG, infos: 'lang', ausruestung: GERAET } });
  await expect(page.locator('#tagUnten')).not.toContainText('Vor jedem Blick');
  await page.locator('#tagUnten [data-teleskopneu]').click();
  await expect(page.locator('#gInhalt [data-w=ha]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#gSpeichern').click();
  await expect(page.locator('#gFehler')).toContainText('Öffnung');
  await page.locator('#g_name').fill('Mein H-Alpha');
  await page.locator('#g_d').fill('40'); await page.locator('#g_f').fill('400');
  await page.locator('#gSpeichern').click();
  await expect(page.locator('#geraete')).toContainText('H-Alpha, 40 mm Öffnung, 400 mm Brennweite');
  // Für die Nacht rechnet die App weiter mit dem anderen Teleskop
  expect(await page.evaluate(() => [teleskopName(), OKULAR.klein[0]])).toEqual(['8-Zoll-Dobson', 48]);
  await page.reload();
  await app.bereich('heute');
  await expect(page.locator('#tagUnten')).toContainText('Blockfilter');
  await page.locator('#tagUnten [data-info=Sun]').click();
  const text = page.locator('#infoInhalt');
  await expect(text).toContainText('Das siehst du: Mein H-Alpha');
  await expect(text).toContainText('Protuberanzen');
  await expect(text).toContainText('25-mm-Plössl (16×) für die ganze Sonne, 10-mm-Plössl (40×) für Protuberanzen');
  await expect(text).toContainText('fest eingebaut');
  await expect(text).not.toContainText('Deck den Sucher ab');
  expect(await text.innerText()).not.toMatch(KAPUTT);
});

test('Mit Filter und Sonnenteleskop wählt man, womit man beobachtet', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...TAG, ausruestung: { ...MIT_FILTER.ausruestung, sonnenteleskope: [LUNT, { ...LUNT, id: 's2', name: 'K', art: 'kalzium' }] } } });
  const womit = page.locator('#tagUnten [data-womit]');
  await expect(womit).toHaveText(['8-Zoll-Dobson mit Filter', 'Sonnenteleskop 40 mm', 'K']);
  await womit.nth(0).click();
  await expect(page.locator('#tagUnten')).toContainText('Deck den Sucher ab');
  await app.infobox('Sun');
  await expect(page.locator('#infoInhalt')).toContainText('25-mm-Plössl (48×)');
  await page.locator('#infoInhalt [data-womit=s1]').click();
  await expect(page.locator('#infoInhalt')).toContainText('Filamente');
  await page.locator('#infoInhalt [data-womit=s2]').click();
  await expect(page.locator('#infoInhalt')).toContainText('violette Scheibe');
  await expect(page.locator('#infoInhalt figure')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#tagUnten [data-womit=s2]')).toHaveAttribute('aria-pressed', 'true');
});

test('Sonnenflecken: Bild, Zählung und Lage der Gruppen', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2026-12-27T21:05Z', daten: TAG, flecken: [
    { observed_date: '2026-12-27', region: 4597, latitude: -9, longitude: 24, area: 90, number_spots: 3 },
    { observed_date: '2026-12-27', region: 4600, latitude: 6, longitude: 58, area: 60, number_spots: 1 },
    { observed_date: '2026-12-27', region: 4594, latitude: 13, longitude: -75, area: null, number_spots: null },
    { observed_date: '2026-12-26', region: 4590, latitude: 0, longitude: 0, area: 500, number_spots: 20 }] });
  await expect(page.locator('#fleckenText')).toHaveText('2 Fleckengruppen mit zusammen 4 Flecken, gezählt am 27. Dezember. Die größte ist Nummer 4597, ihre Flecken sind zusammen so groß wie etwa 2 Erdscheiben.');
  await expect(page.locator('#sonnenbild')).toBeVisible();
  // Lage im echten Bild vom 27.12.2026, 20:30 UTC, ausgemessen (1024 Punkte breit)
  const k = await page.locator('#fleckenMarken circle').evaluateAll(l => l.map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]));
  for (const [i, [x, y]] of [[296, 572], [94, 447]].entries()) expect(Math.hypot(k[i][0] - x, k[i][1] - y)).toBeLessThan(20);
  await page.locator('#markenAn').click();
  await expect(page.locator('#fleckenMarken circle')).toHaveCount(0);
  await app.infobox('Sun');
  await expect(page.locator('#infoInhalt')).toContainText('2 Fleckengruppen');
  // Weder Lage noch Ort gehen an NASA oder NOAA, und das Bild wird nicht dauernd neu geladen
  const nasa = () => app.welt.abfragen.filter(u => /nasa|noaa/.test(u));
  expect(nasa()).toHaveLength(2);
  expect(nasa().join()).not.toMatch(/[?&](lat|lon)/);
  await page.evaluate(() => document.querySelector('#infobox').close());
  await app.bereich('planen'); await app.bereich('heute');
  expect(nasa()).toHaveLength(2);
});

test('Sonnenflecken: ohne Flecken, ohne Netz und in der Nacht', async ({ app, page }) => {
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: TAG, flecken: [{ observed_date: '2027-06-10', region: 1, latitude: 0, longitude: 0, area: 5, number_spots: 1 }] });
  await expect(page.locator('#fleckenText')).toContainText('keine Fleckengruppen');
  await expect(page.locator('#markenAn')).toBeHidden();
  await app.oeffne({ daten: TAG, dienste: 'weg' });
  await expect(page.locator('#fleckenText')).toHaveText('Das Bild ist gerade nicht erreichbar. Die Fleckenliste ist gerade nicht erreichbar.');
  await expect(page.locator('#fleckenBild')).toBeHidden();
  app.welt.abfragen.length = 0;
  await app.oeffne({ daten: MIT_ORT, dienste: 'da' });
  await expect(page.locator('#flecken')).toBeHidden();
  expect(app.welt.abfragen.filter(u => /nasa|noaa/.test(u))).toEqual([]);
});

// Geht durch alle Bereiche der App und benutzt sie so, wie man es am Handy tut.
const fs = require('fs'), path = require('path');
const { test, expect, ORT, MIT_ORT, WETTER } = require('./hilfen');
const APP = path.resolve(process.env.APP_ORDNER || path.join(__dirname, '..'));
// Platzhalter und Rechenfehler, die nie in einem Text stehen dürfen
const KAPUTT = /undefined|\bNaN\b|\[object|Invalid Date|Infinity|\bnull\b|\{(klein|mittel|hoch|zoeller)\}/;
const heil = async (ort, was) => expect(await ort.innerText(), was).not.toMatch(KAPUTT);

test.describe('Erstes Öffnen', () => {
  test('Ort suchen, Teleskop wählen und den ganzen Rundgang gehen', async ({ app, page }) => {
    await app.oeffne({ daten: {} });
    await expect(page.locator('#einrichtung')).toBeVisible();
    await page.locator('#eSuche').fill('34117');
    await page.locator('#eTreffer .treffer').first().click();
    await expect(page.locator('#ortName')).toHaveText(/Kassel/);
    await page.locator('#erstListe .treffer').filter({ hasText: 'Dobson, 6 Zoll' }).click();
    await expect(page.locator('#rTitel')).toHaveText('Kurz umsehen?');
    const titel = [];
    for (let i = 0; i < 40 && await page.locator('#rundgang').isVisible(); i++) {
      const t = await page.locator('#rTitel').textContent(); titel.push(t);
      const ende = await page.locator('#rWeiter').textContent() === 'Fertig';
      await page.locator('#rWeiter').click();
      if (ende) break;
      await expect(page.locator('#rTitel')).not.toHaveText(t);
    }
    expect(titel.length).toBeGreaterThan(10);
    await expect(page.locator('#rundgang')).toBeHidden();
    await expect(page.locator('#vHeute')).toBeVisible();
    await page.reload();
    await expect(page.locator('#ortName')).toHaveText(/Kassel/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('Einen Ort ausführlich einrichten', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('einrichten');
    await page.locator('#b_liste [data-bereich=orte]').click();
    await page.locator('#ortNeu').click();
    await page.locator('#eSuche').fill('51.5, 10.2');
    await page.locator('#eTreffer .treffer').click();
    const weiter = page.locator('#eWeiter');
    await weiter.click();
    await weiter.click();
    await expect(page.locator('#eFehlt')).toContainText('einen Namen');
    await page.locator('#eName').fill('Feldweg');
    await page.locator('[data-umgebung=feld]').click();
    await page.locator('[data-himmel=dunkel]').click();
    await weiter.click();
    await page.locator('#eInhalt [data-vonhand]').click();
    for (const h of [5, 10, 20, 30, 45, 20, 10, 5]) { await page.locator(`#eInhalt [data-hoehe="${h}"]`).click(); await weiter.click(); }
    await weiter.click();
    await page.locator('#eInhalt [data-lampe="2"]').click();
    await weiter.click();
    await weiter.click();
    await expect(page.locator('#ortName')).toHaveText('Feldweg');
    const o = Object.values(await app.gespeichert('orte')).find(p => p.name === 'Feldweg');
    expect(o).toMatchObject({ h: [5, 10, 20, 30, 45, 20, 10, 5], lampe: 90, umgebung: 'feld', himmel: 'dunkel', lat: 51.5, lon: 10.2 });
  });
});

test.describe('Heute', () => {
  test('Alle 30 Nächte lassen sich öffnen', async ({ app, page }) => {
    await app.oeffne();
    for (let n = 0; n < 30; n++) {
      await page.locator(`#naechte [data-n="${n}"]`).evaluate(b => b.click());
      await expect(page.locator(`#naechte [data-n="${n}"]`)).toHaveAttribute('aria-pressed', 'true');
      expect(await page.locator('#liste .eintrag').count(), 'Nacht ' + n).toBeGreaterThan(0);
      await heil(page.locator('#vHeute'), 'Nacht ' + n);
    }
    await page.locator('#zuHeute').click();
    await expect(page.locator('#datum')).toHaveText('Montag, 28. Dezember');
  });

  const eintraege = page => page.locator('#liste .eintrag').evaluateAll(l => l.map(b => b.dataset.id));
  // Tippt auf die Spalte einer vollen Stunde, 24 bis 32 steht für die Stunden nach Mitternacht
  const waehle = async (page, stunde) => {
    const i = await page.evaluate(h => { const N = nacht(App.nachtNr()); return Math.round((N.mt + (h - 12) * STD - Math.ceil(N.von / STD) * STD) / STD); }, stunde);
    await page.locator('#nlBild span').nth(i).click();
  };
  // 28. Dezember, 20 bis 24 Uhr klar, sonst bedeckt. Stunde 0 der Vorhersage ist der 27. um 0 Uhr UTC
  const LUECKE = { ...WETTER, tief: 95, gesamt: i => i >= 43 && i <= 46 ? 5 : 95 };

  test('Die Liste läuft vom Abend zum Morgen und zeigt aufgeklappt alle Ziele', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-28T12:00Z' });
    await expect(page.locator('#liste .abschnitt')).toHaveText([/Am Abend/, /Mitten in der Nacht/, /Gegen Morgen/]);
    while (await page.locator('#liste .weitere').count()) await page.locator('#liste .weitere').first().click();
    const [ids, soll] = [await eintraege(page), await page.evaluate(() => ALLE.map(o => pruefe(o, nacht(0), 'ganz')).filter(Boolean).sort((a, b) => b.punkte - a.punkte).map(r => [r.o.id, r.best.t]))];
    expect([...ids].sort()).toEqual(soll.map(x => x[0]).sort());
    const zeit = ids.map(id => soll.find(x => x[0] === id)[1]);
    expect(zeit).toEqual([...zeit].sort((a, b) => a - b));
    expect(new Set(await page.locator('#liste .eintrag:has(em)').evaluateAll(l => l.map(b => b.dataset.id)))).toEqual(new Set(soll.slice(0, 3).map(x => x[0])));
  });

  test('Klare Zeit: Nacht, Überschrift, Liste und Infobox passen zusammen', async ({ app, page }) => {
    await app.oeffne({ wetter: LUECKE });
    await expect(page.locator('#titel')).toHaveText('Klar von etwa 20 bis 0 Uhr');
    await expect(page.locator('#naechte button').first()).toContainText('20 bis 0');
    await expect(page.locator('#naechte button').nth(1)).toContainText('trüb');
    await expect(page.locator('#nlKlar')).toHaveAttribute('aria-pressed', 'true');
    for (const t of await page.locator('#liste .eintrag strong').allTextContents()) expect(t).toMatch(/^2[0-3]:|^00:00/);
    // Die Plejaden sind schon vorher zu sehen
    await page.locator('#liste [data-id=M45]').click();
    await expect(page.locator('#infobox')).toContainText('Beste Zeit');
    await page.locator('#infoZu').click();
    const klar = await eintraege(page);
    await page.locator('#nlGanz').click();
    expect(await eintraege(page)).not.toEqual(klar);
    await page.locator('#naechte button').nth(1).click();
    await expect(page.locator('#titel')).toContainText('zu viele Wolken');
    await expect(page.locator('#nlKlar')).toBeHidden();
  });

  // Klar von 19 bis 21 und von 1 bis 5 Uhr, dazwischen nur kurz um 23 Uhr
  const ZWEI = { ...WETTER, gesamt: i => [42, 43, 46, 48, 49, 50, 51].includes(i) ? 49 : 50 };
  const rahmen = page => page.locator('#nlBild span').evaluateAll(l => l.filter(s => s.classList.contains('klar')).map(s => s.querySelector('b').textContent + (s.classList.contains('erste') ? '[' : '') + (s.classList.contains('letzte') ? ']' : '')));
  test('Mehrere klare Phasen: Überschrift, Nachtkarte, Rahmen, Liste und Infobox zählen alle', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-28T15:00Z', wetter: ZWEI });
    await expect(page.locator('#titel')).toHaveText('Klar von etwa 19 bis 21 und 1 bis 5 Uhr');
    await expect(page.locator('#kurzKlar')).toHaveText('Außerdem kurz klar gegen 23 Uhr.');
    await expect(page.locator('#naechte button').first()).toContainText('2× klar');
    expect(await rahmen(page)).toEqual(['19[', '20]', '1[', '2', '3', '4]']);
    // Genau die übrigen Stunden sind abgedunkelt
    expect(await page.locator('#nlBild span.matt').count()).toBe(await page.locator('#nlBild span').count() - 6);
    for (const k of await page.locator('#liste [data-mehr]').count() ? [0, 1, 2] : []) { const m = page.locator(`#liste [data-mehr="${k}"]`); if (await m.count()) await m.click(); }
    const zeiten = await page.locator('#liste .eintrag strong').allTextContents(), abend = zeiten.filter(t => /^(19:|20:|21:00)/.test(t)), morgen = zeiten.filter(t => /^(0[1-4]:|05:00)/.test(t));
    expect(abend.length).toBeGreaterThan(3);
    expect(morgen.length).toBeGreaterThan(3);
    expect(abend.length + morgen.length).toBe(zeiten.length);
    // Die Infobox nennt dieselbe Zeit wie die Liste
    for (const eintrag of [page.locator('#liste .eintrag').first(), page.locator('#liste .eintrag').last()]) {
      const zeit = await eintrag.locator('strong').textContent();
      await eintrag.click();
      await expect(page.locator('#infobox')).toContainText(zeit + ' Uhr');
      await page.locator('#infoZu').click();
    }
    await page.locator('#nlGanz').click();
    expect(await rahmen(page)).toEqual([]);
    await expect(page.locator('#nlBild span.matt')).toHaveCount(0);
    await page.locator('#nlKlar').click();
    expect(await rahmen(page)).toHaveLength(6);
    await waehle(page, 20);
    expect(await rahmen(page)).toEqual([]);
  });
  test('Mehrere klare Phasen in der laufenden Nacht: Eine Phase zählt, bis sie vorbei ist', async ({ app, page }) => {
    // 20:50 Uhr: Die erste Phase läuft noch bis 21 Uhr
    await app.oeffne({ jetzt: '2026-12-28T19:50Z', wetter: ZWEI });
    await expect(page.locator('#titel')).toHaveText('Klar bis etwa 21 und von 1 bis 5 Uhr');
    await app.oeffne({ jetzt: '2026-12-28T20:10Z', wetter: ZWEI });
    await expect(page.locator('#titel')).toHaveText('Klar von etwa 1 bis 5 Uhr');
    await app.oeffne({ jetzt: '2026-12-28T23:10Z', wetter: ZWEI });
    await expect(page.locator('#kurzKlar')).toBeHidden();
  });
  test('Nur einzelne klare Stunden: trüb mit Hinweis, ohne Rahmen und ohne „Wenn es klar ist“', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-28T15:00Z', wetter: { ...WETTER, tief: 95, gesamt: i => [43, 47].includes(i) ? 5 : 95 } });
    await expect(page.locator('#titel')).toContainText('zu viele Wolken');
    await expect(page.locator('#kurzKlar')).toHaveText('Kurz klar gegen 20 und 0 Uhr.');
    await expect(page.locator('#nlKlar')).toBeHidden();
    expect(await rahmen(page)).toEqual([]);
  });

  test('In der laufenden Nacht zählt nur die klare Zeit, die noch kommt', async ({ app, page }) => {
    // Es ist 23:30 Uhr, klar war es am frühen Abend und wird es wieder von 3 bis 6 Uhr
    await app.oeffne({ jetzt: '2026-12-28T22:30Z', wetter: { ...WETTER, gesamt: i => (i >= 40 && i <= 45) || (i >= 50 && i <= 52) ? 5 : 95 } });
    await expect(page.locator('#titel')).toHaveText('Klar von etwa 3 bis 6 Uhr');
  });

  test('Uhrzeit wählen: nur was dann zu sehen ist, mit Richtung, und die Wahl bleibt', async ({ app, page }) => {
    await app.oeffne();
    await waehle(page, 21);
    await expect(page.locator('#nlText')).toHaveText('21:00 Uhr');
    if (await page.locator('.weitere').count()) await page.locator('.weitere').click();
    const pruefen = () => page.evaluate(() => {
      const N = nacht(App.nachtNr()), t = N.mt + 9 * STD, da = o => pruefe(o, N, () => [t, t]), l = [...document.querySelectorAll('#liste .eintrag')];
      const bis = r => r.zeiten.find(q => t >= q[0] && t <= q[1])[1];
      return { falsch: l.filter(b => { const r = da(objekt(b.dataset.id)); return !r || RICHTUNGEN[Math.round(r.best.az / 45) % 8] !== b.querySelector('strong').textContent || !b.textContent.includes('noch bis ' + uhr(bis(r))); }).map(b => b.dataset.id),
        fehlt: ALLE.filter(o => { const r = da(o); return r && bis(r) >= t + 15 * MIN && !l.some(b => b.dataset.id === o.id); }).map(o => o.id) };
    });
    expect(await pruefen()).toEqual({ falsch: [], fehlt: [] });
    await page.locator('#liste .eintrag').last().click();
    await expect(page.locator('#infobox')).toContainText('Gewählte Zeit');
    await page.locator('#infoZu').click();
    await page.locator('#naechte button').nth(5).click();
    await expect(page.locator('#nlText')).toHaveText('21:00 Uhr');
    if (await page.locator('.weitere').count()) await page.locator('.weitere').click();
    expect(await pruefen()).toEqual({ falsch: [], fehlt: [] });
    await page.reload();
    await expect(page.locator('#nlText')).toHaveText('21:00 Uhr');
    await waehle(page, 17);
    await expect(page.locator('#liste')).toContainText('zu hell');
  });

  test('Ein Ziel, das zur gewählten Uhrzeit nicht zu sehen ist, behält in der Infobox seine beste Zeit', async ({ app, page }) => {
    await app.oeffne();
    await waehle(page, 19);
    await app.infobox('Jupiter');
    await expect(page.locator('#infobox')).toContainText('Beste Zeit');
    await expect(page.locator('#infobox')).not.toContainText('nicht zu sehen');
  });

  test('„Jetzt“ läuft mit der Uhr weiter', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-28T19:30Z' });
    await page.locator('#nlJetztAn').click();
    await expect(page.locator('#nlText')).toHaveText('Jetzt, 20:30 Uhr');
    await page.clock.runFor(21 * 60e3);
    await expect(page.locator('#nlText')).toHaveText(/^Jetzt, 20:5\d Uhr$/);
    await page.locator('#naechte button').nth(1).click();
    await expect(page.locator('#nlJetztAn')).toBeHidden();
    await expect(page.locator('#nlText')).toHaveText(/^20:5\d Uhr$/);
  });

  test('Die Stunden reagieren auf Tippen, Wischen und Tastatur, senkrechtes Wischen wählt nichts', async ({ app, page }) => {
    await app.oeffne();
    const feld = page.locator('#nlBild'), text = page.locator('#nlText');
    await feld.scrollIntoViewIfNeeded();
    const b = await feld.boundingBox(), n = await page.locator('#nlBild span').count(), x = i => b.x + b.width * (i + .5) / n, y = b.y + b.height / 2;
    // Sonnenuntergang in Kassel gegen 16:20 Uhr, die erste Spalte ist 17 Uhr
    await expect(page.locator('#nlBild b').first()).toHaveText('17');
    const cdp = await page.context().newCDPSession(page), finger = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y]) => ({ x, y })) });
    await finger('touchStart', [x(3), y]);
    for (let k = 1; k <= 6; k++) await finger('touchMove', [x(3), y - 15 * k]);
    await finger('touchEnd');
    await expect(text).toBeEmpty();
    // Erst ausrollen lassen, sonst hält das Tippen nur die Seite an
    await page.waitForTimeout(700);
    await page.evaluate(() => new Promise(r => { let vor = scrollY, ruhig = 0; const w = setInterval(() => { ruhig = scrollY === vor ? ruhig + 1 : 0; vor = scrollY; if (ruhig >= 5) { clearInterval(w); r(); } }, 60); }));
    // In die Mitte rücken: Rollte die Seite weiter als sonst, läge die Leiste unter dem festen Kopf, und das Tippen träfe diesen
    await feld.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const c = await feld.boundingBox(), y2 = c.y + c.height / 2;
    await page.touchscreen.tap(x(4), y2);
    await expect(text).toHaveText('21:00 Uhr');
    await finger('touchStart', [x(4), y2]);
    for (let k = 5; k <= 7; k++) await finger('touchMove', [x(k), y2]);
    await finger('touchEnd');
    await expect(text).toHaveText('00:00 Uhr');
    await expect(page.locator('#nlBild .an b')).toHaveText('0');
    await page.locator('#nlZeit').press('ArrowRight');
    await expect(text).toHaveText('01:00 Uhr');
  });

  test('„So entstehen die Highlights“ erklärt die Auswahl, und die genannten Regeln stimmen mit der Bewertung überein', async ({ app, page }) => {
    await app.oeffne();
    await page.locator('#highlightAuf').click();
    const info = page.locator('#highlightInfo');
    await expect(info).toBeVisible();
    await heil(info);
    await page.locator('#hiZu').click();
    await expect(info).toBeHidden();
    await page.locator('#highlightAuf').click();
    await page.goBack();
    await expect(info).toBeHidden();
    // Ändert sich die Bewertung, müssen Overlay und Hilfe mit angepasst werden
    const regeln = await page.evaluate(() => {
      const note = id => ALLE.find(o => o.id === id).reiz, ort = platz.himmel;
      const punkte = himmel => { platz.himmel = himmel; const r = pruefe(ALLE.find(o => o.id === 'M33'), nacht(10), 'ganz').punkte; platz.himmel = ort; return r; };
      const hoch = ALLE.filter(o => o.koerper).map(o => pruefe(o, nacht(0), 'ganz')).filter(Boolean).flatMap(r => r.kurve).filter(k => k.alt >= 50 && !beiLampe(k.az, k.alt));
      return { noten: ['Jupiter', 'Saturn', 'M42', 'M31'].map(note), max: Math.max(...ALLE.map(o => o.reiz)), hell: punkte('hell') < punkte('dorf'), dunkel: punkte('dunkel') > punkte('dorf'), hoch: hoch.length > 0 && hoch.every(k => k.w === 1) };
    });
    expect(regeln).toEqual({ noten: [10, 10, 10, 9], max: 10, hell: true, dunkel: true, hoch: true });
  });

  test('Filter schränkt ein, bleibt gespeichert und lässt sich aufheben', async ({ app, page }) => {
    // Gespeichert ist noch ein Filter aus Version 1.21 mit Mindesthöhe
    await app.oeffne({ jetzt: '2026-12-28T12:00Z', daten: { ...MIT_ORT, filter: { arten: [], mag: null, ri: [], hoehe: 60 } } });
    const alle = await eintraege(page);
    await page.locator('#arten [data-k=haufen]').click();
    await page.locator('#filterAuf').click();
    await page.locator('#xRichtung [data-k="4"]').click();
    await page.locator('#xZeigen').click();
    const pruefen = async () => {
      const arten = await page.locator('#liste .eintrag').evaluateAll(l => l.map(b => ALLE.find(o => o.id === b.dataset.id).kat));
      expect(arten.length).toBeGreaterThan(0);
      expect(new Set(arten)).toEqual(new Set(['haufen']));
      for (const t of await page.locator('#liste .art').allTextContents()) expect(t).toContain('Süden');
    };
    await pruefen();
    await page.reload();
    await expect(page.locator('#arten [data-weg]')).toHaveText('Süden ×');
    await expect(page.locator('#arten [data-k=haufen]')).toHaveAttribute('aria-pressed', 'true');
    await pruefen();
    await waehle(page, 21);
    for (const t of await page.locator('#liste .eintrag strong').allTextContents()) expect(t).toBe('S');
    await page.locator('#nlGanz').click();
    await page.locator('#arten [data-weg]').click();
    await page.locator('#arten [data-k=haufen]').click();
    expect(await eintraege(page)).toEqual(alle);
  });

  test('„Noch nicht gesehen“ blendet abgehakte Ziele aus', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, tagebuch: { e1: { obj: 'M45', tag: '2026-12-20', gesehen: true, text: '', ort: '', neu: 1 }, e2: { obj: 'M31', tag: '2026-12-20', gesehen: false, text: 'Nur eine Notiz', ort: '', neu: 2 } } } });
    await expect(page.locator('#liste [data-id=M45]')).toContainText('gesehen');
    await page.locator('#filterAuf').click();
    await page.locator('#xNeu').check();
    await page.locator('#xZeigen').click();
    await expect(page.locator('#liste [data-id=M45]')).toHaveCount(0);
    await expect(page.locator('#liste [data-id=M31]')).toHaveCount(1);
    await expect(page.locator('#arten [data-weg]')).toHaveText('Noch nicht gesehen ×');
  });

  test('Rotlicht bleibt eingeschaltet', async ({ app, page }) => {
    await app.oeffne();
    await page.locator('.kopf [data-rot]').click();
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/rot/);
  });
});

test.describe('Wolken', () => {
  test('Vorhersage von Open-Meteo erscheint, die Lage geht nur gerundet hinaus', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, orte: { [ORT.id]: { ...ORT, lat: 51.3234, lon: 9.5432 } } } });
    await expect(page.locator('#titel')).toHaveText('Klar bis zum Morgen');
    expect(await page.evaluate(() => Math.round(App.wolkenNacht(nacht(0)).m))).toBe(30);
    await expect(page.locator('#wetterinfo')).toContainText('Open-Meteo');
    for (const url of app.welt.abfragen) expect(url).not.toMatch(/51\.32|9\.54/);
  });
  test('Fällt Open-Meteo aus, springt Bright Sky ein', async ({ app, page }) => {
    await app.oeffne({ dienste: 'ersatz' });
    await expect(page.locator('#wetterinfo')).toContainText('Bright Sky');
    await expect(page.locator('#titel')).toHaveText('Klar bis zum Morgen');
    expect(await page.evaluate(() => Math.round(App.wolkenNacht(nacht(0)).m))).toBe(30);
  });
  test('Ohne Vorhersage bleibt die App benutzbar', async ({ app, page }) => {
    await app.oeffne({ dienste: 'weg' });
    await expect(page.locator('#wetterinfo')).toContainText('nicht erreichbar');
    await expect(page.locator('#titel')).toContainText('nicht erreichbar');
    expect(await page.locator('#liste .eintrag').count()).toBeGreaterThan(0);
  });
  test('Dichte Wolken, hohe Schleier, Tau und Wind werden genannt', async ({ app, page }) => {
    await app.oeffne({ wetter: { ...WETTER, gesamt: 95, tief: 95 } });
    await expect(page.locator('#titel')).toContainText('zu viele Wolken');
    await app.oeffne({ wetter: { ...WETTER, gesamt: 80, tief: 0, mittel: 5, hoch: 80, tau: 7 } });
    await expect(page.locator('#titel')).toHaveText('Meist nur dünne, hohe Wolken');
    await expect(page.locator('#tau')).toContainText('Tau');
    await app.oeffne({ wetter: { ...WETTER, boe: 45 } });
    await expect(page.locator('#tau')).toContainText('45 km/h');
  });
  test('„Mehr zu dieser Nacht“ zeigt nur, was oben noch nicht steht', async ({ app, page }) => {
    await app.oeffne({ wetter: { ...WETTER, gesamt: 95, hoch: 5, mittel: 50, tief: 95 } });
    await expect(page.locator('#lichtTitel')).toHaveText('Mehr zu dieser Nacht');
    const zeilen = page.locator('#verlauf p');
    await expect(zeilen).toHaveCount(3);
    await expect(zeilen.nth(0)).toHaveText(/^SonneUntergang 16:\d\d, Aufgang 08:\d\d$/);
    await expect(zeilen.nth(1)).toHaveText(/^Mond\S.*(Auf|Unter)gang \d\d:\d\d/);
    await expect(zeilen.nth(2)).toHaveText('ISSÜberflug ab 05:55');
    await expect(page.locator('#tau')).toBeHidden();
    const schichten = page.locator('#schichten'), bild = page.locator('#schichtBild');
    await expect(bild).toBeHidden();
    await schichten.locator('summary').click();
    await expect(bild).toBeVisible();
    await expect(page.locator('#schichtNamen span')).toHaveText(['Hoch', 'Mittel', 'Tief']);
    // Jede Spalte zeigt hoch, mittel und tief in den Farben der Wolkenkarte
    const soll = await page.evaluate(() => [5, 50, 95].map(w => { const i = document.body.appendChild(document.createElement('i')); i.style.background = App.wolkenfarbe(w); const f = getComputedStyle(i).backgroundColor; i.remove(); return f; }));
    for (const spalte of await bild.locator('span').evaluateAll(l => l.map(s => [...s.querySelectorAll('i')].map(i => getComputedStyle(i).backgroundColor)))) expect(spalte).toEqual(soll);
    // Bleibt beim Wechsel der Nacht offen
    await page.locator('#naechte button').nth(1).click();
    await expect(bild).toBeVisible();
  });
  test('Wolken nach Höhe: gleiche Spalten, Rahmen und gewählte Stunde wie oben', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-28T15:00Z', wetter: { ...WETTER, gesamt: i => [42, 43, 48, 49, 50].includes(i) ? 5 : 95 } });
    await page.locator('#schichten summary').click();
    const spalten = id => page.locator(id + ' > span').evaluateAll(l => l.map(s => { const r = s.getBoundingClientRect(); return [s.className, s.querySelector('b').textContent, Math.round(r.left), Math.round(r.width)]; }));
    for (const width of [412, 360]) {
      await page.setViewportSize({ width, height: 915 });
      const oben = await spalten('#nlBild');
      expect(oben.filter(s => s[0].includes('klar'))).toHaveLength(5);
      expect(await spalten('#schichtBild')).toEqual(oben);
    }
    await page.locator('#nlBild > span').nth(4).click();
    expect((await spalten('#schichtBild')).filter(s => s[0] === 'an').map(s => s[1])).toEqual(['21']);
    expect(await spalten('#schichtBild')).toEqual(await spalten('#nlBild'));
  });
  test('Ohne Vorhersage gibt es weder Wolken nach Höhe noch die Wolkenkarte', async ({ app, page }) => {
    await app.oeffne({ dienste: 'weg' });
    await expect(page.locator('#verlauf p')).toHaveCount(3);
    for (const id of ['#schichten', '#wolkenAuf', '#tau']) await expect(page.locator(id)).toBeHidden();
  });
  for (const [name, fein, quelle] of [['mit den feinen Bildern', true, 'Deutscher Wetterdienst'], ['mit dem Ersatz von Open-Meteo', false, 'Vereinfachte Karte']])
    test(`Wolkenkarte ${name}`, async ({ app, page }) => {
      await app.oeffne({ wolkenbilder: fein });
      await page.locator('#wolkenAuf').click();
      await expect(page.locator('#wInhalt')).toBeVisible();
      await expect(page.locator('#wQuelle')).toContainText(quelle);
      await expect(page.locator('#wHier')).toContainText(fein ? '50 % Wolken' : '30 % Wolken');
      await page.locator('#wNah').click();
      await page.locator('#wZeit').fill('4');
      await expect(page.locator('#wHier')).toContainText('% Wolken');
    });
});

test('Jedes Objekt lässt sich öffnen und hat vollständige Texte', async ({ app, page }) => {
  await app.oeffne();
  const l = await page.evaluate(quelle => {
    const kaputt = new RegExp(quelle), schlecht = [];
    for (const o of ALLE) for (const n of [0, 15]) {
      Infobox.oeffne(o.id, n);
      const x = document.getElementById('infoInhalt'), t = x.innerText;
      if (kaputt.test(t) || kaputt.test(x.innerHTML.replace(/fill="none"/g, ''))) schlecht.push(o.id + ': Platzhalter oder Rechenfehler im Text');
      if (document.getElementById('infoName').textContent !== o.name) schlecht.push(o.id + ': falscher Name');
      if (!o.bild && !x.querySelector('figure svg')) schlecht.push(o.id + ': Skizze fehlt');
      if (o.bild && !/Ziele für dein Teleskop/.test(t)) schlecht.push(o.id + ': keine Ziele im Sternbild');
      for (const h of x.querySelectorAll('h3')) if (h.textContent === 'Hintergrund' && !(h.nextElementSibling.textContent.length > 20)) schlecht.push(o.id + ': Hintergrund fehlt');
    }
    return schlecht;
  }, KAPUTT.source);
  expect(l).toEqual([]);
});

test.describe('Kurze und ausführliche Infos', () => {
  test('Der Schalter unter „Einrichten“ wirkt in der Infobox und bleibt gespeichert', async ({ app, page }) => {
    const text = page.locator('#infoInhalt'), zusatz = page.locator('#infoInhalt .mehrtext');
    await app.oeffne();
    await app.infobox('M42');
    await expect(zusatz).toHaveCount(0);
    const kurz = await text.innerText();
    await page.locator('#infoZu').click();
    await app.bereich('einrichten');
    await expect(page.locator('[data-infos=kurz]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-infos=lang]').click();
    await expect(page.locator('[data-infos=lang]')).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await app.bereich('einrichten');
    await expect(page.locator('[data-infos=lang]')).toHaveAttribute('aria-pressed', 'true');
    await app.infobox('M42');
    await expect(zusatz).toHaveCount(2);
    await expect(text).toContainText('Fischmaul');
    await page.locator('#infoZu').click();
    await page.locator('[data-infos=kurz]').click();
    await app.infobox('M42');
    await expect(zusatz).toHaveCount(0);
    expect(await text.innerText()).toBe(kurz);
  });

  test('Texte nennen eine empfohlene Vergrößerung passend zur Öffnung, kein bestimmtes Okular', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, infos: 'lang' } });
    const mitOkular = await page.evaluate(() => ALLE.flatMap(o => { Infobox.oeffne(o.id); return [...document.querySelectorAll('#infoInhalt > p, #infoInhalt .ansehen p')].filter(p => /-mm-|okular bei/.test(p.textContent)).map(p => o.id + ': ' + p.textContent); }));
    expect(mitOkular).toEqual([]);
    await app.infobox('M42');
    await expect(page.locator('#infoInhalt')).toContainText('Geh dann auf etwa 200-fach');
    await expect(page.locator('#infoInhalt dl').first()).toContainText('-mm-Plössl');
    expect(await page.evaluate(() => { teleskop().d = 114; return satz('{klein} {mittel} {hoch}'); })).toBe('20 60 110');
  });

  test('Jedes Objekt hat zwei eigene, heile Zusatztexte', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, infos: 'lang' } });
    const l = await page.evaluate(quelle => {
      const kaputt = new RegExp(quelle), schlecht = [], schon = new Map();
      for (const id of Object.keys(MEHR)) if (!ALLE.some(o => o.id === id)) schlecht.push(id + ': Text ohne Objekt');
      for (const o of ALLE) {
        if (o.komet) continue; // Texte entstehen aus den Bahndaten, siehe bahnen.spec.js
        Infobox.oeffne(o.id);
        const p = [...document.querySelectorAll('#infoInhalt .mehrtext')].map(x => x.textContent);
        if (p.length !== 2) schlecht.push(o.id + ': ' + p.length + ' Zusatztexte');
        const kurz = [...document.querySelectorAll('#infoInhalt p:not(.mehrtext)')].map(x => x.textContent).join(' ');
        for (const t of p) {
          if (t.length < 80 || kaputt.test(t) || /[{}]/.test(t)) schlecht.push(o.id + ': ' + t);
          for (const s of t.split(/(?<=[.?!]) /)) {
            if (s.length > 40 && kurz.includes(s)) schlecht.push(o.id + ': wiederholt den kurzen Text: ' + s);
            if (s.length > 40 && schon.has(s)) schlecht.push(o.id + ' und ' + schon.get(s) + ': gleicher Satz: ' + s);
            schon.set(s, o.id);
          }
        }
      }
      return schlecht;
    }, KAPUTT.source);
    expect(l).toEqual([]);
  });
});

test.describe('Himmel', () => {
  test('Karte zeichnet, Uhrzeit und Nacht lassen sich ändern', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('himmel');
    const bild = () => page.locator('#karte').evaluate(c => c.toDataURL());
    await expect.poll(async () => (await bild()).length).toBeGreaterThan(20000);
    const vorher = await bild();
    await page.locator('#zeit').fill('600');
    await expect.poll(bild).not.toBe(vorher);
    await page.locator('#nachher').click();
    await expect(page.locator('#hDatum')).toHaveText('Dienstag, 29. Dezember');
    for (const r of ['N', 'O', 'S', 'W']) { await page.locator('#richtung button').filter({ hasText: new RegExp(`^${r}$`) }).click(); await heil(page.locator('#vHimmel')); }
  });

  test('„Am Himmel zeigen“ stellt das Ziel in die Mitte', async ({ app, page }) => {
    await app.oeffne();
    await app.infobox('M45');
    await page.locator('#infoHimmel').click();
    await expect(page.locator('#blick')).toContainText('Plejaden');
    await expect(page.locator('#kartenInfo')).toContainText('Infos: Plejaden');
    const fern = await page.evaluate(() => { const s = App.stand(), h = hor(matrix(s.t ?? Date.now()), ALLE.find(o => o.id === 'M45').v3); return Math.abs((h[0] - s.az + 540) % 360 - 180); });
    expect(fern).toBeLessThan(1);
  });

  test('„Handy folgen“ nimmt die Richtung des Handys an', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('himmel');
    // Handy aufrecht, Rückseite nach Osten, 30° über dem Horizont
    await page.evaluate(() => { window.sensor = setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 270, beta: 120, gamma: 0, absolute: true })), 50); });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await expect(page.locator('#bOrt')).toHaveText('Osten, 30° hoch');
    await page.evaluate(() => clearInterval(sensor));
    await page.locator('#bEnde').click();
    await expect(page.locator('#bLeiste')).toBeHidden();
  });

  const minuten = t => { const [h, m] = t.match(/\d+/g).map(Number); return ((h + 12) % 24) * 60 + m; };
  // Ablauf bis zur Dunkelheit: Die Uhr des Browsers steht, damit jeder Moment genau prüfbar ist
  const amNachmittag = async (app, page, rest = {}) => {
    await app.oeffne({ jetzt: '2026-12-28T15:00:00+01:00', ...rest });
    await page.clock.pauseAt(new Date(app.welt.jetzt + 60e3));
    return page.evaluate(() => uhr(nacht(0).dunkelVon ?? nacht(0).s.reduce((a, b) => b.sonne < a.sonne ? b : a).t) + ' Uhr');
  };
  const blick = page => page.evaluate(() => { const s = App.stand(); return [s.az, s.hoehe]; });

  test('„Himmel“ läuft am Tag in 2,5 Sekunden bis zur Dunkelheit ab, und zwar jedes Mal', async ({ app, page }) => {
    const dunkel = await amNachmittag(app, page), vorher = await blick(page);
    await app.bereich('himmel');
    await expect(page.locator('#uhr')).toHaveText('15:01 Uhr');
    await page.clock.runFor(1200);
    const mitte = minuten(await page.locator('#uhr').textContent());
    expect(mitte).toBeGreaterThan(minuten('15:20')); expect(mitte).toBeLessThan(minuten(dunkel));
    await page.clock.runFor(1500);
    await expect(page.locator('#uhr')).toHaveText(dunkel);
    await page.clock.runFor(2000);
    await expect(page.locator('#uhr')).toHaveText(dunkel);
    expect(await blick(page)).toEqual(vorher);
    // Auch beim nächsten Wechsel geht es wieder bei der jetzigen Uhrzeit los
    await app.bereich('heute'); await app.bereich('himmel');
    await expect(page.locator('#uhr')).toHaveText('15:01 Uhr');
    await page.clock.runFor(5000);
    await expect(page.locator('#uhr')).toHaveText(dunkel);
    expect(await blick(page)).toEqual(vorher);
  });

  test('Antippen überspringt den Ablauf und wählt dabei nichts aus', async ({ app, page }) => {
    const dunkel = await amNachmittag(app, page), vorher = await blick(page);
    await app.bereich('himmel');
    await page.clock.runFor(800);
    // Genau dort tippen, wo danach Saturn steht
    const [x, y] = await page.evaluate(() => {
      const s = App.stand(), t = nacht(0).dunkelVon, [az, h] = hor(matrix(t), koerper('Saturn', t)), r = document.getElementById('karte').getBoundingClientRect(), S = r.height / 1.5;
      const v = (a, b) => [Math.sin(a * RAD) * Math.cos(b * RAD), Math.cos(a * RAD) * Math.cos(b * RAD), Math.sin(b * RAD)], mal = (p, q) => p.reduce((k, w, i) => k + w * q[i], 0);
      const e = v(az, h), f = 2 / (1 + mal(e, v(s.az, s.hoehe)));
      return [r.x + r.width / 2 + S * f * mal(e, v(s.az + 90, 0)), r.y + r.height / 2 - S * f * mal(e, v(s.az, s.hoehe + 90))];
    });
    await page.mouse.click(x, y);
    await page.clock.runFor(100);
    await expect(page.locator('#uhr')).toHaveText(dunkel);
    await expect(page.locator('#kartenInfo')).toBeHidden();
    expect(await blick(page)).toEqual(vorher);
    await page.mouse.click(x, y);
    await expect(page.locator('#kartenInfo')).toContainText('Saturn');
  });

  test('Schließt man die App mitten im Ablauf, beginnt er danach neu und endet bei Dunkelheit', async ({ app, page }) => {
    const dunkel = await amNachmittag(app, page), vorher = await blick(page);
    await app.bereich('himmel');
    await page.clock.runFor(700);
    await page.reload();
    await page.clock.runFor(5000);
    await expect(page.locator('#uhr')).toHaveText(dunkel);
    expect(await blick(page)).toEqual(vorher);
  });

  test('Kein Ablauf bei gezeigter Uhrzeit und bei reduzierter Bewegung', async ({ app, page }) => {
    await amNachmittag(app, page);
    await page.evaluate(() => App.zeige(0, nacht(0).mt + 11 * 36e5, 'Saturn'));
    await page.clock.runFor(1000);
    await expect(page.locator('#uhr')).toHaveText('23:00 Uhr');
    // Lädt die App dort neu, bleibt die Uhrzeit des Ziels stehen
    await page.reload(); await page.clock.runFor(1000);
    await expect(page.locator('#uhr')).toHaveText('23:00 Uhr');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const dunkel = await amNachmittag(app, page);
    await app.bereich('himmel');
    await page.clock.runFor(50);
    await expect(page.locator('#uhr')).toHaveText(dunkel);
  });

  test('Im Dunkeln zeigt „Himmel“ bei jedem Wechsel die jetzige Uhrzeit, ohne Ablauf', async ({ app, page }) => {
    for (const [jetzt, zeit] of [['2026-12-28T20:10:00+01:00', '20:11 Uhr'], ['2026-12-29T03:00:00+01:00', '03:01 Uhr']]) {
      await amNachmittag(app, page, { jetzt });
      await app.bereich('himmel'); await page.clock.runFor(100);
      await expect(page.locator('#uhr')).toHaveText(zeit);
      await page.locator('#zeit').focus(); await page.locator('#zeit').press('Home'); await page.clock.runFor(100);
      await expect(page.locator('#uhr')).not.toHaveText(zeit);
      await app.bereich('heute'); await app.bereich('himmel'); await page.clock.runFor(100);
      await expect(page.locator('#uhr')).toHaveText(zeit);
      await page.clock.runFor(1500);
      await expect(page.locator('#uhr')).toHaveText(zeit);
      await expect(page.locator('#jetzt')).toBeHidden();
    }
  });

  test('Ablauf auch in hellen Sommernächten im Norden und mit Rotlicht', async ({ app, page }) => {
    const dunkel = await amNachmittag(app, page, { jetzt: '2027-06-21T14:00:00+02:00', daten: { orte: { [ORT.id]: { ...ORT, lat: 60, umgebung: 'baeume' } }, ort: ORT.id, rot: true } });
    expect(await page.evaluate(() => nacht(0).dunkelVon)).toBeUndefined();
    await app.bereich('himmel');
    for (let i = 0; i < 9; i++) await page.clock.runFor(500);
    await expect(page.locator('#uhr')).toHaveText(dunkel);
  });

  // Zieht am Zeitband und hält am Ende kurz an, damit kein Schwung entsteht
  const ziehe = async (page, weite) => {
    const b = await page.locator('#zeitband').boundingBox(), y = b.y + b.height / 2, x = b.x + b.width / 2 - weite / 2;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + weite / 2, y); await page.mouse.move(x + weite, y);
    await page.evaluate(() => new Promise(r => { const t = performance.now(), w = () => performance.now() - t > 150 ? r() : setTimeout(w, 20); w(); }));
    await page.mouse.up();
  };

  test('Das Zeitband verstellt die Uhrzeit auf die Minute und bleibt in der Nacht', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-29T20:10:00+01:00' });
    await app.bereich('himmel');
    await expect(page.locator('#uhr')).toHaveText('20:10 Uhr');
    await expect(page.locator('#jetzt')).toBeHidden();
    await ziehe(page, -7);
    await expect(page.locator('#uhr')).toHaveText('20:17 Uhr');
    await ziehe(page, -120);
    await expect(page.locator('#uhr')).toHaveText('22:17 Uhr');
    for (let i = 0; i < 5; i++) await ziehe(page, -380);
    const [von, bis] = await page.evaluate(() => { const N = nacht(0); return [uhr(N.von), uhr(N.bis)]; });
    await expect(page.locator('#uhr')).toHaveText(bis + ' Uhr');
    for (let i = 0; i < 5; i++) await ziehe(page, 380);
    await expect(page.locator('#uhr')).toHaveText(von + ' Uhr');
    await page.locator('#jetzt').click();
    await expect.poll(async () => minuten(await page.locator('#uhr').textContent()) - minuten('20:10')).toBeLessThan(2);
    await expect(page.locator('#jetzt')).toBeHidden();
  });

  test('Zeitband bei „Handy folgen“: verstellte Zeit bleibt stehen, Ausrichten geht erst wieder bei „Jetzt“', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-29T20:10:00+01:00' });
    await app.bereich('himmel');
    // Das Handy zeigt genau auf Saturn
    await page.evaluate(() => {
      const [az, h] = hor(matrix(Date.now()), koerper('Saturn', Date.now())), alpha = ((Bewegung.missweisung(platz.lat, platz.lon) - az) % 360 + 360) % 360;
      window.sensor = setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha, beta: 90 + h, gamma: 0, absolute: true })), 50);
    });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await expect(page.locator('#bAusrichten')).toBeVisible();
    await expect(page.locator('#bJetzt')).toBeHidden();
    const richtung = await page.locator('#bOrt').textContent();
    const oben = (await page.locator('#zeitband').boundingBox()).y;
    await ziehe(page, -120);
    await expect(page.locator('#bUhr')).toHaveText(/^22:1\d Uhr$/);
    await expect(page.locator('#bAusrichten')).toBeHidden();
    expect(Math.abs((await page.locator('#zeitband').boundingBox()).y - oben), 'Das Band darf beim Ziehen nicht springen').toBeLessThan(2);
    // Die mitlaufende Uhr stellt alle zehn Sekunden nach und darf die gewählte Zeit nicht überschreiben
    const gewaehlt = await page.locator('#bUhr').textContent();
    await page.evaluate(() => App.uhrStellen());
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await expect(page.locator('#bUhr')).toHaveText(gewaehlt);
    await expect(page.locator('#bOrt')).toHaveText(richtung);
    await page.locator('#bJetzt').click();
    await expect(page.locator('#bJetzt')).toBeHidden();
    await expect(page.locator('#bAusrichten')).toBeVisible();
    await page.locator('#bEnde').click();
    await expect(page.locator('#himmelFeld > #zeitband')).toBeVisible();
    await expect(page.locator('#uhr')).toHaveText(/^20:1\d Uhr$/);
  });

  test('Verstellte Zeit bei „Handy folgen“: die Sonnenwarnung bleibt an der echten Sonne', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-29T12:30:00+01:00' });
    await app.bereich('himmel');
    await page.evaluate(() => {
      const c = CanvasRenderingContext2D.prototype, alt = c.fillText; window.warnung = [];
      c.fillText = function (t, x, y) { if (/^Sonne/.test(t)) warnung.push([t, Math.round(x), Math.round(y)]); return alt.call(this, t, x, y); };
      const [az, h] = hor(matrix(Date.now()), koerper('Sun', Date.now())), alpha = ((Bewegung.missweisung(platz.lat, platz.lon) - az) % 360 + 360) % 360;
      window.sensor = setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha, beta: 90 + h, gamma: 0, absolute: true })), 50);
    });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await expect.poll(() => page.evaluate(() => warnung.at(-1)?.[0])).toBe('Sonne: nicht hineinschauen');
    const vorher = await page.evaluate(() => warnung.at(-1));
    await ziehe(page, -360);
    await expect(page.locator('#bUhr')).toHaveText(/^18:3\d Uhr$/);
    await expect.poll(() => page.evaluate(() => warnung.at(-1)[0])).toBe('Sonne jetzt: nicht hineinschauen');
    const nachher = await page.evaluate(() => warnung.at(-1));
    expect(Math.abs(nachher[1] - vorher[1])).toBeLessThan(15);
    expect(Math.abs(nachher[2] - vorher[2])).toBeLessThan(15);
  });

  test('Ohne Sensoren erklärt die App, was zu tun ist', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('himmel');
    await page.locator('#folgen').click();
    await expect(page.locator('#bewegHilfe')).toBeVisible({ timeout: 10000 });
  });
});

test('Aufsuchkarte: jeder Schritt für jedes sichtbare Ziel', async ({ app, page }) => {
  test.setTimeout(120000);
  await app.oeffne();
  const l = await page.evaluate(async quelle => {
    const kaputt = new RegExp(quelle), $ = i => document.getElementById(i), schlecht = []; let zahl = 0;
    for (const o of ALLE) {
      if (o.bild || !pruefe(o, nacht(0), 'abend')) continue;
      await Suchen.oeffne(o.id, 0); zahl++;
      for (let i = 0; i < 12; i++) {
        if (kaputt.test($('sInhalt').innerHTML) || !$('sInhalt').querySelector('svg')) schlecht.push(o.id + ', Schritt ' + (i + 1));
        const ende = $('sWeiter').textContent === 'Fertig'; $('sWeiter').click(); if (ende) break;
      }
      if ($('suchkarte').open) { schlecht.push(o.id + ': endet nicht'); $('suchkarte').close(); }
    }
    return { schlecht, zahl };
  }, KAPUTT.source);
  expect(l.schlecht).toEqual([]);
  expect(l.zahl).toBeGreaterThan(30);
});

test.describe('Planen', () => {
  test('Favorit merken, Abendplan ansehen, wieder entfernen', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('planen');
    await page.locator('#favoriten [data-zu=empf]').click();
    for (const i of [0, 1, 2]) await page.locator('#empfehlung input').nth(i).check();
    await expect(page.locator('#zielFertig')).toHaveText('Meine Ziele (3)');
    await page.locator('#zielFertig').click();
    const ziele = page.locator('#favoriten .ziel');
    await expect(ziele).toHaveCount(3);
    await expect(page.locator('#zielZahl')).toHaveText('3 Ziele');
    await ziele.first().locator('summary').click();
    await expect(ziele.first().locator('ol button').first()).toBeVisible();
    await heil(page.locator('#planFavoriten'));
    // Ein anderer Zeitraum rechnet neu, das aufgeklappte Ziel bleibt offen
    await page.locator('#planTage').selectOption('14');
    await expect(ziele.first()).toHaveAttribute('open', '');
    expect((await app.gespeichert('plan')).tage).toBe(14);
    await page.locator('[data-teil=abend]').click();
    expect(await page.locator('#ablauf .lauf li').count()).toBeGreaterThan(0);
    for (let n = 0; n < 14; n++) {
      await page.locator(`#planNaechte [data-n="${n}"]`).click();
      await expect(page.locator(`#planNaechte [data-n="${n}"]`)).toHaveAttribute('aria-pressed', 'true');
      await heil(page.locator('#planAbend'), 'Nacht ' + n);
    }
    await page.locator('#vergleich summary').click();
    await page.locator('#tafel [data-z="1"]').first().click();
    await expect(page.locator('#nachtName')).toHaveText('Dienstag, 29. Dezember');
    await heil(page.locator('#planAbend'));
    await page.locator('#ablauf .stelle').first().click();
    await expect(page.locator('#vHimmel')).toBeVisible();
    await app.bereich('planen');
    await page.locator('#tFav').click();
    await ziele.first().locator('[data-weg]').click();
    await expect(ziele).toHaveCount(2);
    await page.locator('#toast button').click();
    await expect(ziele).toHaveCount(3);
  });

  test('Zeitraum: Balken begrenzt die ganze Planung, „Heute“ bleibt', async ({ app, page }) => {
    const plan = { ids: ['M42', 'M31', 'M45', 'Jupiter'], tage: 7 }, von = page.locator('#zVon'), bis = page.locator('#zBis'), text = page.locator('#zText');
    await app.oeffne({ daten: { ...MIT_ORT, plan } });
    const heute = await page.locator('#liste').innerText();
    await app.bereich('planen');
    await expect(page.locator('#zielZeit')).toContainText('ab der Dämmerung bis 01:00');
    await page.locator('#zielZeit button').click();
    await page.locator('#planNaechte [data-n="1"]').click();
    // Frühestens, wenn die Sonne 6° unter dem Horizont steht
    const sonne = await page.evaluate(() => { const N = nacht(1), t = N.mt + document.getElementById('zVon').min * 6e4; return [t, t - 6e5].map(x => N.s.find(s => s.t === x).sonne); });
    expect(sonne[0]).toBeLessThan(-6);
    expect(sonne[1]).toBeGreaterThanOrEqual(-6);
    // 20:00 bis 22:30, in Minuten nach 12 Uhr mittags
    await von.fill('480');
    await bis.fill('630');
    await expect(text).toHaveText('20:00 bis 22:30');
    const minuten = t => { const [h, m] = t.split(':').map(Number); return (h + 12) % 24 * 60 + m; };
    const passt = async l => { const z = await l.allTextContents(); expect(z.length).toBeGreaterThan(0); for (const t of z) { expect(minuten(t), t).toBeGreaterThanOrEqual(480); expect(minuten(t), t).toBeLessThanOrEqual(630); } };
    await passt(page.locator('#ablauf time'));
    await page.locator('#tFav').click();
    await expect(page.locator('#zielZeit')).toContainText('20:00 bis 22:30');
    await passt(page.locator('#favoriten time'));
    // Auch die Infobox rechnet von hier aus mit dem Zeitraum
    await page.locator('#favoriten .ziel').nth(1).locator('summary').click();
    await page.locator('#favoriten .ziel').nth(1).locator('[data-info]').click();
    const beste = (await page.locator('#infoInhalt dl').last().innerText()).match(/(\d\d:\d\d) Uhr/)[1];
    expect(minuten(beste)).toBeLessThanOrEqual(630);
    expect(minuten(beste)).toBeGreaterThanOrEqual(480);
    await page.locator('#infoZu').click();
    await page.locator('#zielNeu').click();
    await passt(page.locator('#empfehlung .r b'));
    // Mindestens eine Stunde, bleibt gespeichert
    await app.bereich('planen');
    await page.locator('[data-teil=abend]').first().click();
    await von.fill('620');
    await expect(text).toHaveText('21:30 bis 22:30');
    await page.reload();
    await app.bereich('planen');
    await expect(page.locator('#planTagebuch')).toBeHidden();
    expect((await app.gespeichert('plan')).zeit).toEqual({ von: 570, bis: 630 });
    // Ganz außen: ab der Dämmerung bis zum Morgen
    await page.locator('#vPlanen .reiter [data-teil=abend]').click();
    await von.fill(await von.getAttribute('min'));
    await bis.fill(await bis.getAttribute('max'));
    expect((await app.gespeichert('plan')).zeit).toEqual({ von: null, bis: null });
    await app.bereich('heute');
    expect(await page.locator('#liste').innerText()).toBe(heute);
  });

  test('Zeitraum am Winterabend passt sich im Sommer der Dämmerung an', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2027-06-20T19:30Z', daten: { ...MIT_ORT, plan: { ids: ['M13', 'M57'], tage: 7, zeit: { von: 360, bis: 540 } } } });
    await app.bereich('planen');
    await page.locator('#zielZeit button').click();
    const [a, b] = (await page.locator('#zText').textContent()).split(' bis ');
    expect(a > '22:00' && a < '23:00', a).toBe(true);
    expect((+b.slice(0, 2) * 60 + +b.slice(3) - (+a.slice(0, 2) * 60 + +a.slice(3)) + 1440) % 1440).toBe(60);
    await expect(page.locator('#ablauf .stelle').first()).toBeVisible();
  });

  test('Der Balken lässt sich mit dem Finger ziehen', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, plan: { ids: ['M42'], tage: 7 } } });
    await app.bereich('planen');
    await page.locator('#zielZeit button').click();
    const r = await page.locator('#zeitraum .schiene').boundingBox(), i = await page.locator('#zeitraum .schiene i').boundingBox(), y = r.y + 22;
    const vorher = await page.locator('#zText').textContent();
    await page.mouse.move(i.x, y); await page.mouse.down(); await page.mouse.move(i.x + 60, y, { steps: 5 }); await page.mouse.up();
    const mitte = await page.locator('#zText').textContent();
    expect(mitte.slice(0, 5)).not.toBe(vorher.slice(0, 5));
    expect(mitte.slice(-5)).toBe('01:00');
    await page.mouse.move(i.x + i.width, y); await page.mouse.down(); await page.mouse.move(i.x + i.width + 50, y, { steps: 5 }); await page.mouse.up();
    const nachher = await page.locator('#zText').textContent();
    expect(nachher.slice(0, 5)).toBe(mitte.slice(0, 5));
    expect(nachher.slice(-5)).not.toBe('01:00');
  });

  test('Ziele hinzufügen: Art, Suche und der Weg zurück', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('planen');
    await page.locator('#favoriten [data-zu=empf]').click();
    await expect(page.locator('#vPlanen h1:visible')).toHaveText('Ziele hinzufügen');
    for (const k of await page.locator('#planFilter button').evaluateAll(l => l.map(b => b.dataset.k))) {
      await page.locator(`#planFilter [data-k=${k}]`).click();
      const zeilen = page.locator(k === 'empf' ? '#empfehlung label' : '#auswahl label');
      await expect(zeilen.first(), k).toBeVisible();
      if (!['empf', 'alle', 'ereignisse'].includes(k)) expect(await zeilen.locator('input').evaluateAll(l => [...new Set(l.map(i => ALLE.find(o => o.id === i.dataset.id).kat))])).toEqual([k]);
      await heil(page.locator('#planEmpfehlung'), k);
    }
    // Die Suche geht durch alle Arten, egal welche gerade gewählt ist
    await page.locator('#planFilter [data-k=nebel]').click();
    await page.locator('#suche').fill('Andromeda');
    await page.locator('#auswahl label').filter({ hasText: 'Andromedagalaxie' }).locator('input').check();
    expect((await app.gespeichert('plan')).ids).toEqual(['M31']);
    // Zurück führt erst zu den Zielen, dann zu „Heute“. Auch ein Tipp auf „Planen“ führt zu den Zielen.
    await expect.poll(() => page.evaluate(() => history.state?.tiefe)).toBe(2);
    await page.evaluate(() => history.back());
    await expect(page.locator('#favoriten .ziel')).toHaveCount(1);
    await page.locator('#zielNeu').click();
    await app.bereich('planen');
    await expect(page.locator('#planFavoriten')).toBeVisible();
    await expect.poll(() => page.evaluate(() => history.state?.tiefe)).toBe(1);
    await page.evaluate(() => history.back());
    await expect(page.locator('#vHeute')).toBeVisible();
  });

  test('„Merken“ in der Infobox bringt ein Ziel zu „Meine Ziele“', async ({ app, page }) => {
    await app.oeffne();
    await app.infobox('M42');
    await page.locator('[data-tb=favorit]').click();
    await expect(page.locator('[data-tb=favorit]')).toHaveText('★ Gemerkt');
    await page.locator('#infoZu').click();
    await app.bereich('planen');
    await expect(page.locator('#favoriten .ziel')).toContainText('Orionnebel');
  });

  test('Tagebuch: abhaken, Notiz schreiben, wiederfinden, löschen', async ({ app, page }) => {
    await app.oeffne();
    await app.infobox('M42');
    await page.locator('[data-tb=gesehen]').click();
    await expect(page.locator('[data-tb=gesehen]')).toHaveText('✓ Gesehen');
    await page.locator('[data-tb=notiz]').click();
    await page.locator('#tText').fill('Trapez klar getrennt <b>');
    await page.locator('#tSpeichern').click();
    await page.reload();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await app.bereich('planen');
    await page.locator('[data-teil=tagebuch]').click();
    await expect(page.locator('#planTagebuch')).toContainText('Trapez klar getrennt <b>');
    await expect(page.locator('#planTagebuch')).toContainText('1 von');
    await page.locator('#planTagebuch [data-info=M42]').first().click();
    await page.locator('#infoInhalt [data-eintrag]').first().click();
    await page.locator('#tWeg').click();
    await page.locator('#tWeg').click();
    await expect(page.locator('#infoInhalt [data-eintrag]')).toHaveCount(1);
  });
});

test('Termine: jeder Termin hat einen heilen Text und führt weiter', async ({ app, page }) => {
  for (const jetzt of ['2026-12-28T17:30Z', '2027-04-10T17:30Z', '2027-08-01T17:30Z']) {
    await app.oeffne({ jetzt });
    await app.bereich('termine');
    await expect(page.locator('#highlights .ev').first()).toBeVisible();
    await heil(page.locator('#vTermine'), jetzt);
    // Jeder Termin lässt sich aufklappen, die nahen führen weiter, die Mondphasen auch
    for (const e of await page.locator('#vTermine .ev').all()) await e.evaluate(d => { d.open = true; });
    await heil(page.locator('#vTermine'), jetzt);
    expect(await page.locator('.phasen button').count()).toBeGreaterThan(2);
    await page.locator('#highlights .ev [data-i]').first().click();
    await expect(page.locator('#vTermine')).toBeHidden();
    await app.bereich('termine');
    await page.locator('.phasen button').nth(1).click();
    await expect(page.locator('#vHeute')).toBeVisible();
  }
});

test.describe('Einrichten', () => {
  test('Okular hinzufügen ändert die Tipps, falsche Werte werden abgelehnt', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('einrichten');
    await page.locator('[data-bereich=geraete]').click();
    await page.locator('#geraetNeu').click();
    await page.locator('#g_mm').fill('500');
    await page.locator('#gSpeichern').click();
    await expect(page.locator('#gFehler')).toContainText('zwischen 1 und 80');
    await page.locator('#g_mm').fill('32');
    await page.locator('#gSpeichern').click();
    await expect(page.locator('#geraete')).toContainText('32 mm Plössl');
    await page.reload();
    await app.infobox('M45');
    await expect(page.locator('#infoInhalt')).toContainText('32-mm-Plössl');
  });

  test('Okulare vergleichen', async ({ app, page }) => {
    await app.oeffne();
    await app.infobox('M31');
    await page.locator('#infoFeld').click();
    await expect(page.locator('#fWerte')).toContainText('Vergrößerung');
    await page.locator('#fMm').fill('32');
    await page.locator('#fProbe').click();
    await expect(page.locator('#fWege [aria-pressed=true]')).toContainText('32 mm (Probe)');
    await heil(page.locator('#blickfeld'));
  });

  test('Sicherung speichern und auf einem leeren Gerät einlesen', async ({ app, page }) => {
    const plan = { ids: ['M31', 'M42'], tage: 14 }, tagebuch = { e1: { obj: 'M42', tag: '2026-12-20', gesehen: true, text: 'Schön', ort: 'Testgarten', neu: 1 } };
    await app.oeffne({ daten: { ...MIT_ORT, plan, tagebuch, infos: 'lang' } });
    await app.bereich('einrichten');
    await page.locator('[data-bereich=sicherung]').click();
    const [datei] = await Promise.all([page.waitForEvent('download'), page.locator('#sichern').click()]);
    const pfad = await datei.path();
    await app.oeffne({ daten: { orte: { x: { ...ORT, id: 'x', name: 'Anderer Ort' } }, ort: 'x' } });
    await app.bereich('einrichten');
    await page.locator('[data-bereich=sicherung]').click();
    await page.locator('#einlesen').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"kein":"Sicherung"}') });
    await expect(page.locator('#sicherungStand')).toContainText('keine Sicherung');
    await page.locator('#einlesen').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: fs.readFileSync(pfad) });
    await expect(page.locator('#ortName')).toHaveText('Testgarten');
    expect(await app.gespeichert('plan')).toEqual(plan);
    expect(await app.gespeichert('infos')).toBe('lang');
    expect(await app.gespeichert('tagebuch')).toEqual(tagebuch);
    expect(Object.keys(await app.gespeichert('orte')).sort()).toEqual([ORT.id, 'x'].sort());
  });

  test('Hilfe findet Begriffe', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('einrichten');
    await page.locator('[data-bereich=hilfe]').click();
    await page.locator('[data-hilfe=begriffe]').first().click();
    await page.locator('#hSuche').fill('Barlow');
    await expect(page.locator('#hInhalt dt').first()).toContainText('Barlow');
    await page.locator('#hSuche').fill('');
    await heil(page.locator('#hilfefeld'));
  });

  test('Meldung öffnet das Formular mit dem Text, ohne den Ort zu verraten', async ({ app, page }) => {
    await app.oeffne();
    await page.evaluate(() => { window.open = u => { window.ziel = String(u); }; });
    await app.bereich('einrichten');
    await page.locator('#vEinrichten [data-melden=fehler]').click();
    await page.locator('#mFormular').click();
    await expect(page.locator('#mFehler')).not.toBeEmpty();
    await page.locator('#mText').fill('Der Knopf tut nichts');
    for (const [knopf, adresse] of [['#mFormular', 'https://docs.google.com/forms/'], ['#mGithub', 'https://github.com/scaji-scaji/Sternenentdecker/issues/new']]) {
      await page.locator(knopf).click();
      const u = await page.evaluate(() => window.ziel);
      expect(u.startsWith(adresse)).toBe(true);
      expect(decodeURIComponent(u.replace(/\+/g, ' '))).toContain('Der Knopf tut nichts');
      expect(decodeURIComponent(u)).not.toMatch(/Testgarten|51[.,]32/);
    }
  });
});

test('Zurück schließt erst das Fenster und führt dann zu „Heute“', async ({ app, page }) => {
  await app.oeffne();
  await app.bereich('planen');
  await page.locator('#sucheAuf').click();
  await expect(page.locator('#suchfeld')).toBeVisible();
  await expect.poll(() => page.evaluate(() => history.state?.tiefe)).toBe(2);
  await page.evaluate(() => history.back());
  await expect(page.locator('#suchfeld')).toBeHidden();
  await expect(page.locator('#vPlanen')).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(page.locator('#vHeute')).toBeVisible();
});

test('Einrichten: Übersicht zeigt den Stand, jede Seite öffnet sich, Zurück führt über die Übersicht', async ({ app, page }) => {
  await app.oeffne();
  await app.bereich('einrichten');
  await expect(page.locator('#uOrt')).toHaveText('Testgarten');
  await expect(page.locator('#uGeraete')).toHaveText('Noch nichts eingetragen');
  const seiten = await page.locator('#b_liste [data-bereich]').evaluateAll(l => l.map(b => b.dataset.bereich));
  expect(seiten.length).toBe(await page.locator('#vEinrichten .seite').count());
  for (const s of seiten) {
    await page.locator(`#b_liste [data-bereich=${s}]`).click();
    await expect(page.locator('#vEinrichten h1:visible')).toHaveCount(1);
    await heil(page.locator('#b_' + s), s);
    await page.locator(`#b_${s} .hoch`).click();
    await expect(page.locator('#b_liste')).toBeVisible();
  }
  await page.locator('#b_liste [data-bereich=sicherung]').click();
  await expect.poll(() => page.evaluate(() => history.state?.tiefe)).toBe(2);
  // Die Seite bleibt beim erneuten Öffnen der App stehen
  await expect.poll(async () => (await app.gespeichert('stand'))?.bereich).toBe('sicherung');
  await page.reload();
  await expect(page.locator('#b_sicherung')).toBeVisible();
  await app.bereich('einrichten');
  await expect(page.locator('#b_liste')).toBeVisible();
  await page.locator('#b_liste [data-bereich=neues]').click();
  await expect.poll(() => page.evaluate(() => history.state?.tiefe)).toBe(2);
  await page.evaluate(() => history.back());
  await expect(page.locator('#b_liste')).toBeVisible();
  await expect.poll(() => page.evaluate(() => history.state?.tiefe)).toBe(1);
  await page.evaluate(() => history.back());
  await expect(page.locator('#vHeute')).toBeVisible();
});

test.describe('Ortsname oben', () => {
  const ZWEI = { orte: { [ORT.id]: ORT, 'ort-zwei': { ...ORT, id: 'ort-zwei', name: 'Zweitgarten', lat: 48.14, lon: 11.58, h: Array(8).fill(25) } }, ort: ORT.id };
  const hier = (page, latitude, longitude) => page.context().grantPermissions(['geolocation']).then(() => page.context().setGeolocation({ latitude, longitude }));
  const orte = async app => Object.values(await app.gespeichert('orte'));

  test('Gespeicherter Ort ist mit zwei Tipps gewählt, ohne den Bereich zu verlassen', async ({ app, page }) => {
    await app.oeffne({ daten: ZWEI });
    for (const a of ['heute', 'himmel', 'planen', 'termine']) {
      await app.bereich(a);
      const ziel = await page.locator('#ortName').textContent() === 'Testgarten' ? 'Zweitgarten' : 'Testgarten';
      await page.locator('#ortKnopf').click();
      await expect(page.locator('#oListe [aria-pressed=true]')).toHaveCount(1);
      await expect(page.locator('#oListe [aria-pressed=true]')).not.toContainText(ziel);
      await page.locator('#oListe button').filter({ hasText: ziel }).click();
      await expect(page.locator('#ortswahl')).toBeHidden();
      await expect(page.locator('#ortName')).toHaveText(ziel);
      expect(await page.evaluate(() => App.aktuell())).toBe(a);
    }
    await page.reload();
    await expect(page.locator('#ortName')).toHaveText('Testgarten');
  });

  test('Reihenfolge: Orte, aktueller Standort, neuer Ort. Zurück und ein Tipp daneben schließen die Auswahl', async ({ app, page }) => {
    await app.oeffne({ daten: ZWEI });
    await page.locator('#ortKnopf').click();
    await expect(page.locator('#oListe b')).toHaveText(['Testgarten', 'Zweitgarten', 'Aktuellen Standort nutzen', 'Einen neuen Ort einrichten']);
    // Das Fenster ist nur so hoch wie nötig, ein Haken steht allein am gewählten Ort
    expect(await page.locator('#ortswahl').evaluate(d => d.getBoundingClientRect().bottom - d.querySelector('#oNeu').getBoundingClientRect().bottom)).toBeLessThan(60);
    expect(await page.locator('#oListe [data-ort]').evaluateAll(l => l.map(b => getComputedStyle(b, '::after').content !== 'none'))).toEqual([true, false]);
    await expect.poll(() => page.evaluate(() => history.state?.tiefe)).toBe(1);
    await page.evaluate(() => history.back());
    await expect(page.locator('#ortswahl')).toBeHidden();
    await page.locator('#ortKnopf').click();
    await page.mouse.click(200, 40);
    await expect(page.locator('#ortswahl')).toBeHidden();
    await expect(page.locator('#vHeute')).toBeVisible();
    await expect(page.locator('#ortName')).toHaveText('Testgarten');
  });

  test('Aktueller Standort gilt drei Tage und ersetzt den vorigen', async ({ app, page }) => {
    await app.oeffne();
    for (const [lat, lon] of [[52.52, 13.4], [50.94, 6.96]]) {
      // Nachgestellt statt über setGeolocation, weil der Browser eine echte Ortung eine Minute lang wiederverwendet
      await page.evaluate(([latitude, longitude]) => { navigator.geolocation.getCurrentPosition = ja => ja({ coords: { latitude, longitude } }); }, [lat, lon]);
      await page.locator('#ortKnopf').click();
      await page.locator('#oGps').click();
      await expect(page.locator('#ortswahl')).toBeHidden();
      await expect(page.locator('#ortName')).not.toHaveText('Testgarten');
      const l = await orte(app);
      expect(l.length).toBe(2);
      expect(l[1]).toMatchObject({ lat, lon });
      expect(l[1].bis - app.welt.jetzt).toBeGreaterThan(2.9 * 864e5);
    }
    await expect(page.locator('#vHeute')).toBeVisible();
  });

  test.describe('Aktueller Standort neben einem gespeicherten Ort', () => {
    const GENAU = { orte: { [ORT.id]: ORT, 'ort-zwei': { ...ZWEI.orte['ort-zwei'], lat: 48.14012, lon: 11.58034 } }, ort: ORT.id };
    // 0,00001 Grad nach Norden sind rund 1,1 m
    const neben = async (app, page, daten, latitude, longitude, accuracy = 10) => {
      await app.oeffne({ daten });
      await page.evaluate(c => { navigator.geolocation.getCurrentPosition = ja => ja({ coords: c }); }, { latitude, longitude, accuracy });
      await page.locator('#ortKnopf').click();
      await page.locator('#oGps').click();
    };
    test('Bis 50 m fragt die App, bei „Ja“ gilt der gespeicherte Ort mit seinen Hindernissen', async ({ app, page }) => {
      await neben(app, page, GENAU, 48.14048, 11.58034); // 40 m
      await expect(page.locator('#oFrage')).toHaveText('Bist du gerade hier?');
      await expect(page.locator('#oListe b')).toHaveText(['Ja, bei „Zweitgarten“', 'Nein, ich bin woanders']);
      await expect(page.locator('#ortName')).toHaveText('Testgarten');
      await page.locator('[data-ja]').click();
      await expect(page.locator('#ortName')).toHaveText('Zweitgarten');
      expect((await orte(app)).length).toBe(2);
    });
    test('Bei „Nein“ gilt der aktuelle Standort ohne die gespeicherten Häuser', async ({ app, page }) => {
      await neben(app, page, GENAU, 48.14048, 11.58034);
      await page.locator('#oNein').click();
      await expect(page.locator('#ortswahl')).toBeHidden();
      await expect(page.locator('#ortName')).not.toHaveText(/garten/);
      const l = await orte(app);
      expect(l[1]).toMatchObject(GENAU.orte['ort-zwei']);
      expect(l[2]).toMatchObject({ lat: 48.14048, lon: 11.58034, h: Array(8).fill(10) });
    });
    test('Liegen zwei Orte dicht beieinander, stehen beide zur Wahl, der nähere zuerst', async ({ app, page }) => {
      const zwei = GENAU.orte['ort-zwei'];
      await neben(app, page, { ...GENAU, orte: { ...GENAU.orte, hinten: { ...zwei, id: 'hinten', name: 'Hinterhof', lat: 48.14038 } } }, 48.14042, 11.58034);
      await expect(page.locator('[data-ja] b')).toHaveText(['Ja, bei „Hinterhof“', 'Ja, bei „Zweitgarten“']);
      await page.locator('[data-ja="ort-zwei"]').click();
      await expect(page.locator('#ortName')).toHaveText('Zweitgarten');
    });
    test('Ab 50 m gilt der aktuelle Standort ohne fremde Dachkante', async ({ app, page }) => {
      await neben(app, page, GENAU, 48.14067, 11.58034); // 61 m
      await expect(page.locator('#ortswahl')).toBeHidden();
      await expect(page.locator('#ortName')).not.toHaveText(/garten/);
      const l = await orte(app);
      expect(l.length).toBe(3);
      expect(l[2].h).toEqual(Array(8).fill(10));
    });
    test('Bei grob gespeicherter Lage sucht die App weiter und merkt sich nach dem „Ja“ die genaue', async ({ app, page }) => {
      await neben(app, page, ZWEI, 48.14312, 11.58234);
      await page.locator('[data-ja]').click();
      await expect(page.locator('#ortName')).toHaveText('Zweitgarten');
      expect((await orte(app))[1]).toMatchObject({ lat: 48.14312, lon: 11.58234, h: Array(8).fill(25) });
      await page.locator('#ortKnopf').click();
      await page.locator('#oListe [data-ort="ort-test"]').click();
      await page.locator('#ortKnopf').click();
      await page.locator('#oGps').click();
      await page.locator('[data-ja]').click();
      await expect(page.locator('#ortName')).toHaveText('Zweitgarten');
    });
    test('Wer nicht dort ist, bekommt den aktuellen Standort, der gespeicherte Ort bleibt unverändert', async ({ app, page }) => {
      await neben(app, page, ZWEI, 48.14312, 11.58234);
      await page.locator('#oNein').click();
      await expect(page.locator('#ortswahl')).toBeHidden();
      const l = await orte(app);
      expect(l[1]).toMatchObject({ lat: 48.14, lon: 11.58 });
      expect(l[2]).toMatchObject({ lat: 48.14312, lon: 11.58234 });
    });
    test('Bei ungenauer Ortung sucht die App weiter, ohne die gespeicherte Lage zu verschlechtern', async ({ app, page }) => {
      await neben(app, page, GENAU, 48.14147, 11.58034, 400); // 150 m daneben
      await page.locator('[data-ja]').click();
      await expect(page.locator('#ortName')).toHaveText('Zweitgarten');
      expect((await orte(app))[1]).toMatchObject({ lat: 48.14012, lon: 11.58034 });
      await neben(app, page, ZWEI, 48.14312, 11.58234, 400);
      await page.locator('[data-ja]').click();
      await expect(page.locator('#ortName')).toHaveText('Zweitgarten');
      expect((await orte(app))[1]).toMatchObject({ lat: 48.14, lon: 11.58 });
    });
  });

  test('Ohne gespeicherten Ort bleibt der aktuelle Standort dauerhaft', async ({ app, page }) => {
    await app.oeffne({ daten: {} });
    await page.locator('#eZu').click();
    await hier(page, 52.52, 13.4);
    await page.locator('#ortKnopf').click();
    await page.locator('#oGps').click();
    await expect(page.locator('#ortswahl')).toBeHidden();
    const l = await orte(app);
    expect(l.length).toBe(1);
    expect(l[0].bis).toBeUndefined();
  });

  test('Gesperrte Ortung wird erklärt, der Ort bleibt', async ({ app, page }) => {
    await app.oeffne();
    await page.evaluate(() => { navigator.geolocation.getCurrentPosition = (ja, nein) => nein({ code: 1 }); });
    await page.locator('#ortKnopf').click();
    await page.locator('#oGps').click();
    await expect(page.locator('#oStand')).toContainText('gesperrt');
    await expect(page.locator('#oGps')).toBeEnabled();
    await expect(page.locator('#ortName')).toHaveText('Testgarten');
  });

  test('Wer die Auswahl während der Ortung schließt, behält seinen Ort', async ({ app, page }) => {
    await app.oeffne();
    await page.evaluate(() => { navigator.geolocation.getCurrentPosition = ja => { window.gefunden = () => ja({ coords: { latitude: 52.52, longitude: 13.4 } }); }; });
    await page.locator('#ortKnopf').click();
    await page.locator('#oGps').click();
    await page.locator('#oZu').click();
    await page.evaluate(async () => { window.gefunden(); await fetch('ortsliste.json').then(r => r.json()); });
    await page.waitForTimeout(500);
    await expect(page.locator('#ortName')).toHaveText('Testgarten');
    expect((await orte(app)).length).toBe(1);
  });

  test('Erst „Einen neuen Ort einrichten“ führt zu „Einrichten“, eine angefangene Einrichtung bleibt erhalten', async ({ app, page }) => {
    await app.oeffne();
    await page.locator('#ortKnopf').click();
    await page.locator('#oNeu').click();
    await expect(page.locator('#eTitel')).toHaveText('Wo beobachtest du?');
    await page.locator('#eSuche').fill('51.5, 10.2');
    await page.locator('#eTreffer .treffer').click();
    await page.locator('#eZu').click();
    await expect(page.locator('#b_orte')).toBeVisible();
    await app.bereich('heute');
    await page.locator('#ortKnopf').click();
    await page.locator('#oNeu').click();
    await expect(page.locator('[data-weiter]')).toBeVisible();
    await expect(page.locator('#einrichtung')).toBeHidden();
    expect((await app.gespeichert('entwurfOrt')).lat).toBe(51.5);
  });

  test('Viele Orte und lange Namen passen auf kleine Handys', async ({ app, page }) => {
    const viele = Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['ort-' + i, { ...ORT, id: 'ort-' + i, name: 'Sehr langer Name für einen Garten Nummer ' + i }]));
    await app.oeffne({ daten: { orte: viele, ort: 'ort-3' } });
    await page.setViewportSize({ width: 320, height: 600 });
    await page.locator('#ortKnopf').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await page.locator('#ortswahl .rolle').evaluate(r => r.scrollWidth - r.clientWidth)).toBeLessThanOrEqual(0);
    await page.locator('#oNeu').scrollIntoViewIfNeeded();
    await expect(page.locator('#oNeu')).toBeInViewport();
    await expect(page.locator('#oZu')).toBeInViewport();
  });
});

test('Kaputter Speicher legt die App nicht lahm', async ({ app, page }) => {
  await app.oeffne({ daten: { ...MIT_ORT, plan: { ids: 'x' }, tagebuch: { a: 5 }, ausruestung: { teleskope: [] }, filter: 7, stand: { zeit: 1, app: {} }, wetter: { ort: 1 } } });
  await expect(page.locator('#ortName')).toHaveText('Testgarten');
  for (const a of ['himmel', 'planen', 'termine', 'einrichten', 'heute']) await app.bereich(a);
});

test('Änderungsliste in der App und CHANGELOG.md nennen dieselbe Version', async () => {
  const changelog = fs.readFileSync(path.join(APP, 'CHANGELOG.md'), 'utf8').match(/^## (Version [\d.]+)/m)[1];
  const seite = fs.readFileSync(path.join(APP, 'index.html'), 'utf8').match(/id="neues">.*?<b>(Version [\d.]+)<\/b>/s)[1];
  expect(seite).toBe(changelog);
});

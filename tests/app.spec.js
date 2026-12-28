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

  test('Sortierung: „Highlights“ zuerst, „Nach Uhrzeit“ zeigt alle Ziele, auch mit Filter und nach dem Neuladen', async ({ app, page }) => {
    await app.oeffne();
    const ids = () => page.locator('#liste .eintrag').evaluateAll(l => l.map(b => b.dataset.id)), wahl = page.locator('#sortierung');
    const zeiten = async () => { const l = await ids(); return page.evaluate(l => { const N = nacht(App.nachtNr()); return l.map(id => pruefe(ALLE.find(o => o.id === id), N, 'ganz').best.t); }, l); };
    const alle = () => page.evaluate(() => Filter.wende(ALLE.map(o => pruefe(o, nacht(App.nachtNr()), 'ganz')).filter(Boolean)).length);
    const nachUhrzeit = async () => {
      const t = await zeiten();
      expect(t).toEqual([...t].sort((a, b) => a - b));
      expect(t.length).toBe(await alle());
      await expect(page.locator('#mehr')).toBeHidden();
    };
    await expect(wahl).toHaveValue('beste');
    const highlights = await ids();
    expect(highlights.length).toBeLessThanOrEqual(12);
    await expect(page.locator('#mehr')).toHaveText(`Alle ${await alle()} anzeigen`);
    await wahl.selectOption('zeit');
    await nachUhrzeit();
    await page.locator('#filterAuf').click();
    await page.locator('#xArten [data-k=haufen]').click();
    await page.locator('#xZeigen').click();
    await nachUhrzeit();
    await page.reload();
    await expect(wahl).toHaveValue('zeit');
    await nachUhrzeit();
    await page.locator('[data-filterweg]').click();
    await wahl.selectOption('beste');
    expect(await ids()).toEqual(highlights);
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
    await page.locator('#sortierung').selectOption('zeit');
    await expect(page.locator('#highlightAuf')).toBeHidden();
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
    await app.oeffne();
    await page.locator('#mehr').click();
    const alle = await page.locator('#liste .eintrag').count();
    await page.locator('#filterAuf').click();
    await page.locator('#xArten [data-k=haufen]').click();
    await page.locator('#xRichtung [data-k="4"]').click();
    await page.locator('#xZeigen').click();
    const arten = await page.locator('#liste .eintrag').evaluateAll(l => l.map(b => ALLE.find(o => o.id === b.dataset.id).kat));
    expect(arten.length).toBeGreaterThan(0);
    expect(arten.length).toBeLessThan(alle);
    expect(new Set(arten)).toEqual(new Set(['haufen']));
    for (const t of await page.locator('#liste .art').allTextContents()) expect(t).toContain('Süden');
    await page.reload();
    await expect(page.locator('#filterAuf')).toHaveText('Filter (2)');
    await page.locator('[data-filterweg]').click();
    await expect(page.locator('#filterAuf')).toHaveText('Filter');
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
    await expect(page.locator('#lage')).toContainText('30 %');
    await expect(page.locator('#wetterinfo')).toContainText('Open-Meteo');
    for (const url of app.welt.abfragen) expect(url).not.toMatch(/51\.32|9\.54/);
  });
  test('Fällt Open-Meteo aus, springt Bright Sky ein', async ({ app, page }) => {
    await app.oeffne({ dienste: 'ersatz' });
    await expect(page.locator('#wetterinfo')).toContainText('Bright Sky');
    await expect(page.locator('#lage')).toContainText('30 %');
  });
  test('Ohne Vorhersage bleibt die App benutzbar', async ({ app, page }) => {
    await app.oeffne({ dienste: 'weg' });
    await expect(page.locator('#wetterinfo')).toContainText('nicht erreichbar');
    await expect(page.locator('#lage')).toContainText('nicht erreichbar');
    expect(await page.locator('#liste .eintrag').count()).toBeGreaterThan(0);
  });
  test('Dichte Wolken, hohe Schleier, Tau und Wind werden genannt', async ({ app, page }) => {
    await app.oeffne({ wetter: { ...WETTER, gesamt: 95, tief: 95 } });
    await expect(page.locator('#titel')).toContainText('zu viele Wolken');
    await app.oeffne({ wetter: { ...WETTER, gesamt: 80, tief: 0, mittel: 5, hoch: 80, tau: 7 } });
    await expect(page.locator('#lage')).toContainText('hohe, meist dünne Wolken');
    await expect(page.locator('#verlauf .hinweis')).toContainText('Tau');
    await app.oeffne({ wetter: { ...WETTER, boe: 45 } });
    await expect(page.locator('#verlauf .hinweis')).toContainText('45 km/h');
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
    await page.locator('[data-melden=fehler]').click();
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
  // Der Ortsname oben führt direkt zu den Orten
  await page.locator('#ortKnopf').click();
  await expect(page.locator('#b_orte')).toBeVisible();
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

// Ein Test für jeden Fehler, der einmal in der App steckte, damit er nicht zurückkommt.
// Neue Fehler hier ergänzen: erst den Test schreiben und scheitern sehen, dann den Fehler beheben.
const { test, expect, ORT, MIT_ORT, WETTER, graubild } = require('./hilfen');

test.describe('Behoben in Version 1.15.1', () => {
  for (const [name, art, termin] of [
    ['Sonnenfinsternis am 12. August 2026', 'Partielle Sonnenfinsternis', '2026-08-12T18:13Z'],
    ['Mondfinsternis am 31. Dezember 2028', 'Totale Mondfinsternis', '2028-12-31T16:52Z'],
  ]) test(`${name} bleibt bis zum Termin unter „Termine“ stehen`, async ({ app, page }) => {
    const [, jahr] = /^(\d{4})/.exec(termin), tag = +termin.slice(8, 10);
    for (const vorher of [45, 31, 30, 29, 20, 7, 1]) {
      await app.oeffne({ jetzt: new Date(Date.parse(termin) - vorher * 864e5).toISOString() });
      await app.bereich('termine');
      const eintrag = page.locator('#vTermine .ev').filter({ hasText: art }).filter({ hasText: jahr }).filter({ hasText: new RegExp('^' + tag + '\\.') });
      await expect(eintrag, `${vorher} Tage vorher`).toHaveCount(1);
    }
  });

  test('Bei M36 und M38 führen Karte und Pfeil zu M36, nicht auf die leere Stelle dazwischen', async ({ app, page }) => {
    await app.oeffne();
    const abstand = await page.evaluate(() => winkel(ALLE.find(o => o.id === 'M36').v3, vek(84.084, 34.135)));
    expect(abstand).toBeLessThan(0.1);
  });

  test('Mehr als 60 Favoriten sind nach dem nächsten Öffnen noch da', async ({ app, page }) => {
    await app.oeffne();
    const ids = await page.evaluate(() => { const l = ALLE.slice(0, 75).map(o => o.id); l.forEach(id => Plan.schalte(id)); return l; });
    await page.reload();
    await app.bereich('planen');
    await expect(page.locator('#favoriten .ziel')).toHaveCount(ids.length);
    // Auch nach einer Änderung darf im Speicher nichts fehlen
    await page.locator('#favoriten summary').first().click();
    await page.locator('#favoriten [data-weg]').first().click();
    expect((await app.gespeichert('plan')).ids).toEqual(ids.slice(1));
  });

  test('Die Suche findet andere Namen, Schreibweisen und helle Sterne', async ({ app, page }) => {
    await app.oeffne();
    await page.locator('#sucheAuf').click();
    for (const [eingabe, treffer] of [
      ['Messier 13', 'Herkuleshaufen'], ['M 13', 'Herkuleshaufen'], ['m13', 'Herkuleshaufen'], ['Großer Wagen', 'Großer Bär'],
      ['NGC 884', 'Doppelhaufen im Perseus'], ['ngc869', 'Doppelhaufen im Perseus'], ['Sirius', 'Großer Hund'], ['Siebengestirn', 'Plejaden'],
    ]) {
      await page.locator('#qText').fill(eingabe);
      await expect(page.locator('#qListe b').filter({ hasText: treffer }), `Suche nach „${eingabe}“`).toHaveCount(1);
    }
    // „M1“ darf nicht M13 oder M101 mitbringen
    await page.locator('#qText').fill('M1');
    await expect(page.locator('#qListe b')).toHaveText(['Krebsnebel']);
  });

  test('Der Überblick nennt die dunklen Stunden vor dem Mondaufgang', async ({ app, page }) => {
    // Mond zu rund 70 % beleuchtet, Aufgang in Kassel laut PyEphem um 22:26 Uhr
    await app.oeffne({ jetzt: '2026-12-28T17:30Z' });
    await expect(page.locator('#lage')).toContainText(/stört ab 22:[2-4]0/);
  });

  test('Der Überblick nennt die dunklen Stunden nach dem Monduntergang', async ({ app, page }) => {
    // Mond zu rund 38 % beleuchtet, Untergang in Kassel laut PyEphem um 0:16 Uhr
    await app.oeffne({ jetzt: '2027-01-14T17:30Z' });
    await expect(page.locator('#lage')).toContainText(/stört bis 00:[1-3]0/);
  });

  test('Große oder blasse Planetarische Nebel heißen nicht „klein, aber hell“', async ({ app, page }) => {
    await app.oeffne();
    const nebel = await page.evaluate(() => OBJEKTE.filter(o => o.art === 'Planetarischer Nebel').map(o => ({ id: o.id, mag: o.mag, groesse: HINTER[o.id][0][0] })));
    expect(nebel.length).toBeGreaterThan(5);
    for (const n of nebel.filter(n => n.groesse > 2 || n.mag > 9.5)) {
      await app.infobox(n.id);
      await expect(page.locator('#infoInhalt'), n.id).not.toContainText(/Klein, aber hell/i);
    }
  });

  test('Beim Blick zum Zenit steht dort keine Himmelsrichtung', async ({ app, page }) => {
    await app.oeffne();
    await app.bereich('himmel');
    await page.locator('#richtung button').filter({ hasText: /^O$/ }).click();
    await expect(page.locator('#blick')).toContainText('Blick nach Osten');
    await page.locator('#richtung').getByText('Zenit').click();
    await expect(page.locator('#blick')).toContainText('Blick nach oben');
    await expect(page.locator('#blick')).not.toContainText(/Norden|Osten|Süden|Westen/);
  });

  test('Eine Lampe zwischen zwei Himmelsrichtungen erscheint in der Auswahl', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, orte: { [ORT.id]: { ...ORT, lampe: 100 } } } });
    await app.bereich('einrichten');
    await page.locator('#b_liste [data-bereich=orte]').click();
    await expect(page.locator('#lampeFest')).toHaveText('Osten');
    await page.locator('#hoehenAendern').click();
    await expect(page.locator('#lampe')).toHaveValue('90');
    // Speichern ohne Änderung an der Lampe behält den genauen Winkel
    await page.locator('#hoehenSpeichern').click();
    expect((await app.gespeichert('orte'))[ORT.id].lampe).toBe(100);
  });
});

test.describe('Behoben in Version 1.16.1', () => {
  // Chrome ab Android 14 zeigt bei accept="image/*" nur die Galerie. Die Kamera kommt nur mit capture.
  test('Beim Einrichten lassen sich Fotos aufnehmen und auswählen', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, entwurfOrt: { ...ORT, neu: true, behalten: true, selbst: Array(8).fill(false), auge: Array(8).fill(0.5), schritt: 3 } } });
    await app.bereich('einrichten');
    await page.locator('#b_liste [data-bereich=orte]').click();
    await page.locator('[data-weiter]').click();
    await expect(page.getByText('Norden (1 von 8)')).toBeVisible();
    const foto = { name: 'foto.png', mimeType: 'image/png', buffer: graubild(90, 120, 128) };
    const waehle = async knopf => { const [auswahl] = await Promise.all([page.waitForEvent('filechooser'), page.getByText(knopf, { exact: true }).click()]); await auswahl.setFiles(foto); };

    await expect(page.locator('#eKamera')).toHaveAttribute('capture', 'environment');
    await expect(page.locator('#eDatei')).not.toHaveAttribute('capture');
    await waehle('Foto aufnehmen');
    await expect(page.locator('#eFoto img')).toBeVisible();
    await expect.poll(async () => (await app.gespeichert('entwurfOrt')).fotos[0]).toBeTruthy();
    const erstes = (await app.gespeichert('entwurfOrt')).fotos[0];

    // Auch ein vorhandenes Foto lässt sich auf beiden Wegen ersetzen
    await expect(page.locator('#eKamera')).toHaveAttribute('capture', 'environment');
    await waehle('Anderes auswählen');
    await expect.poll(async () => (await app.gespeichert('entwurfOrt')).fotos[0]).not.toBe(erstes);
    await expect(page.getByText('Neu aufnehmen', { exact: true })).toBeVisible();
  });
});

test.describe('Behoben in Version 1.18', () => {
  test('Unter „Meine Ziele“ stehen alle Pfeile untereinander, auch bei gerade nicht sichtbaren Zielen', async ({ app, page }) => {
    // M22 steht im Winter nur am Tag über dem Horizont
    await app.oeffne({ daten: { ...MIT_ORT, plan: { ids: ['M42', 'M22'], tage: 7 } } });
    await app.bereich('planen');
    await expect(page.locator('#favoriten .ziel').nth(1)).toContainText('nicht zu sehen');
    // Der Pfeil belegt die letzte Spalte.
    const spalten = await page.locator('#favoriten summary').evaluateAll(l => l.map(s => getComputedStyle(s, '::after').gridColumnStart));
    expect(spalten).toEqual(['-2', '-2']);
  });

  test('„Heute“ und der Abendplan nennen für jede Nacht dieselben Wolken', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, plan: { ids: ['M42'], tage: 7 } }, wetter: { ...WETTER, gesamt: i => (i * 13) % 101 } });
    const prozent = l => l.map(b => b.textContent.match(/\d+ %/)?.[0]).slice(0, 7);
    const heute = [];
    for (let n = 0; n < 7; n++) {
      await page.locator('#naechte button').nth(n).click();
      heute.push(await page.evaluate(n => { const w = App.wolkenNacht(nacht(n)); return w ? Math.round(w.m) + ' %' : undefined; }, n));
    }
    await page.locator('#zuHeute').click();
    expect(heute.filter(Boolean).length).toBeGreaterThan(5);
    await app.bereich('planen');
    await page.locator('[data-teil=abend]').click();
    expect(await page.locator('#tafel thead button').evaluateAll(prozent)).toEqual(heute);
  });
});

test.describe('Behoben in Version 1.19', () => {
  const termin = page => page.locator('#spaeter .ev').filter({ hasText: 'Sonnenfinsternis' }).filter({ hasText: /^2\. Aug/ });
  test('Eine totale Sonnenfinsternis heißt nicht „partiell“', async ({ app, page }) => {
    // Tarifa in Südspanien liegt am 2. August 2027 in der Zone der Totalität
    await app.oeffne({ jetzt: '2027-07-20T10:00Z', daten: { ...MIT_ORT, orte: { [ORT.id]: { ...ORT, lat: 36.01, lon: -5.6 } } } });
    await app.bereich('termine');
    await expect(termin(page)).toContainText('Totale Sonnenfinsternis');
  });
});

test.describe('Behoben in Version 1.19.1', () => {
  test('Nach einem Update mischt der Browser keine alten Dateien mit der neuen Seite', async ({ app, page }) => {
    // Jede Version braucht eigene Adressen für Programm und Gestaltung, sonst kommen sie bis zu zehn Minuten lang aus dem Zwischenspeicher
    await app.oeffne();
    const [version, dateien] = await page.evaluate(() => [document.querySelector('#neues b').textContent.replace('Version ', ''), [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e => e.getAttribute('src') || e.getAttribute('href'))]);
    expect(dateien.length).toBeGreaterThan(25);
    expect(dateien.filter(d => !d.endsWith('?v=' + version))).toEqual([]);
  });
  test('Ein Ziel unter „Planen“ bleibt aufgeklappt, wenn die Liste direkt nach dem Tippen neu gezeichnet wird', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, plan: { ids: ['M42', 'M31'], tage: 7 } } });
    await app.bereich('planen');
    const ziel = page.locator('#favoriten [data-ziel=M42]'), tippenUndZeichnen = () => page.evaluate(() => {
      document.querySelector('#favoriten [data-ziel=M42] summary').click();
      document.getElementById('planTage').dispatchEvent(new Event('change'));
    });
    await tippenUndZeichnen();
    await expect(ziel).toHaveAttribute('open', '');
    await tippenUndZeichnen();
    await expect(ziel).not.toHaveAttribute('open', '');
  });
});

test.describe('Behoben in Version 1.20', () => {
  for (const [wann, filter] of [['Ohne Filter', null], ['Mit Filter', { arten: ['planeten', 'haufen', 'galaxien'], mag: null, ri: [] }]])
    test(`${wann} verdrängen späte Ziele keine guten vom Abend`, async ({ app, page }) => {
      await app.oeffne({ jetzt: '2026-12-27T12:00Z', daten: { ...MIT_ORT, ...(filter && { filter }) } });
      let spaet = 0;
      for (let n = 0; n < 30; n++) {
        await page.locator('#naechte button').nth(n).click();
        const liste = await page.locator('#liste .eintrag').evaluateAll(l => l.map(b => b.dataset.id));
        // Erwartet: aus jedem Abschnitt der Nacht die vier besten, dann nach Uhrzeit
        const soll = await page.evaluate(() => {
          const N = nacht(App.nachtNr()), l = Filter.wende(ALLE.map(o => pruefe(o, N, 'ganz')).filter(Boolean).sort((a, b) => b.punkte - a.punkte)), h = r => (r.best.t - N.mt) / STD;
          const teile = [l.filter(r => h(r) < 10), l.filter(r => h(r) >= 10 && h(r) < 14), l.filter(r => h(r) >= 14)];
          return { ids: teile.flatMap(t => t.slice(0, 4).sort((a, b) => a.best.t - b.best.t).map(r => r.o.id)), spaet: teile[2].length };
        });
        expect(liste, `Nacht ${n}`).toEqual(soll.ids);
        spaet += soll.spaet;
      }
      expect(spaet).toBeGreaterThan(0);
    });
});

test.describe('Behoben in Version 1.23', () => {
  const farben = (page, wo) => page.locator(wo).evaluateAll(l => l.map(i => getComputedStyle(i).backgroundColor));
  const licht = f => f.match(/\d+/g).slice(0, 3).reduce((s, x) => s + +x, 0);
  test('Wolkenbalken: hell ist klar, dunkel ist bewölkt, überall wie auf der Wolkenkarte', async ({ app, page }) => {
    const bild = async (gesamt, rot) => {
      await app.oeffne({ daten: { ...MIT_ORT, rot }, wetter: { ...WETTER, gesamt } });
      const karte = await farben(page, '#wLegende i'), f = { mini: await farben(page, '#naechte button:first-child .mini i'), oben: await farben(page, '#nlBild i') };
      expect(karte).toHaveLength(10);
      for (const [k, l] of Object.entries(f)) { expect(l.length, k).toBeGreaterThan(3); expect(new Set(l), k).toEqual(new Set([karte[gesamt === 5 ? 0 : 9]])); }
      return licht(f.oben[0]);
    };
    for (const rot of [false, true]) expect(await bild(5, rot)).toBeGreaterThan(await bild(95, rot));
  });
  test('Oben am Wolkenbalken steht, welche Farbe klar und welche bewölkt bedeutet', async ({ app, page }) => {
    await app.oeffne();
    const legende = page.locator('#nlWolken');
    await expect(legende).toHaveText('klarbewölkt');
    await expect(legende).toBeVisible();
    await page.locator('#modus [data-modus=tag]').click();
    await expect(page.locator('#tagHeute .wolkenlegende')).toBeVisible();
    await page.locator('#modus [data-modus=nacht]').click();
    // Ohne Vorhersage gibt es keinen Balken und keine Legende
    await page.locator('#naechte button').nth(20).click();
    await expect(legende).toBeHidden();
    await expect(page.locator('#nlLegende')).toContainText('Mond');
  });
});

test.describe('Ergänzt in Version 1.23.1', () => {
  test('Vor den Reihen stehen „Wolken“ und „Licht“, auf gleicher Höhe, und die Legende beginnt unter den Spalten', async ({ app, page }) => {
    await app.oeffne();
    for (const width of [1280, 412, 360]) {
      await page.setViewportSize({ width, height: 800 });
      const m = await page.evaluate(() => {
        const r = s => document.querySelector(s).getBoundingClientRect(), mitte = b => b.top + b.height / 2;
        const [wolken, licht] = document.querySelectorAll('#nlNamen span');
        return { namen: [wolken.textContent, licht.textContent],
          schief: [mitte(wolken.getBoundingClientRect()) - mitte(r('#nlBild i')), mitte(licht.getBoundingClientRect()) - mitte(r('#nlBild em'))].map(Math.abs),
          legende: Math.abs(r('#nlWolken').left - r('#nlBild').left), ueberstand: document.documentElement.scrollWidth - innerWidth };
      });
      expect(m.namen).toEqual(['Wolken', 'Licht']);
      for (const s of m.schief) expect(s, width + ' px').toBeLessThan(2);
      expect(m.legende, width + ' px').toBeLessThan(2);
      expect(m.ueberstand, width + ' px').toBeLessThanOrEqual(0);
    }
  });
  test('Die Legende zum Mond nutzt dieselben Farben und passt mit den Wolken in eine Zeile', async ({ app, page }) => {
    await app.oeffne();
    const stil = (wo, was) => page.locator(wo).first().evaluate((i, was) => getComputedStyle(i)[was], was);
    for (const was of ['backgroundColor', 'opacity']) expect(await stil('#nlMond', was)).toBe(await stil('#nlBild s', was));
    expect(await stil('#nlDaemmerung', 'backgroundColor')).toBe(await stil('#nlBild u', 'backgroundColor'));
    for (const width of [412, 360]) {
      await page.setViewportSize({ width, height: 800 });
      const oben = await page.locator('#nlLegende p').evaluateAll(l => l.map(p => Math.round(p.getBoundingClientRect().top)));
      expect(new Set(oben).size, width + ' px').toBe(1);
      // Keine Uhrzeit ragt aus ihrer Spalte, auch nicht in den langen Winternächten
      expect(await page.locator('#nlBild b').evaluateAll(l => l.filter(b => b.scrollWidth > b.clientWidth).length), width + ' px').toBe(0);
    }
  });
});

test.describe('Himmelsrichtung bei „Handy folgen“', () => {
  // Nachgestelltes iPhone: alpha zählt ab einer beliebigen Richtung (hier 100° neben Norden), der Kompass hinkt um 300 ms hinterher.
  // kurs ist die magnetische Richtung, in die Oberkante und Rückseite zeigen.
  const iphone = async page => {
    await page.evaluate(() => {
      window.phone = { kurs: 90, beta: 100 }; const alt = [];
      setInterval(() => {
        alt.push(phone.kurs); if (alt.length > 6) alt.shift();
        const e = new DeviceOrientationEvent('deviceorientation', { alpha: ((100 - phone.kurs) % 360 + 360) % 360, beta: phone.beta, gamma: 0, absolute: false });
        Object.defineProperties(e, { webkitCompassHeading: { value: alt[0] }, webkitCompassAccuracy: { value: 10 } }); dispatchEvent(e);
      }, 50);
    });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
  };
  const az = page => page.evaluate(() => App.stand().az), mw = page => page.evaluate(() => Bewegung.missweisung(platz.lat, platz.lon));
  test('Ein aufrecht gestartetes iPhone nennt keine geratene Richtung', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel'); await iphone(page);
    await expect(page.locator('#bOrt')).toHaveText('10° hoch');
    await expect(page.locator('#bZustand')).toContainText('flach und ruhig');
    await expect(page.locator('#bAusrichten')).toBeHidden();
    await page.evaluate(() => { phone.beta = 20; });
    await expect(page.locator('#bZustand')).toHaveText('');
    await page.evaluate(() => { phone.beta = 100; });
    await expect(page.locator('#bOrt')).toHaveText('Osten, 10° hoch');
    expect(Math.abs(await az(page) - 90 - await mw(page))).toBeLessThan(1.5);
  });
  test('Drehen beim Anheben des iPhones verfälscht die Richtung nicht', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel'); await iphone(page);
    await page.evaluate(() => { phone.beta = 20; });
    await expect(page.locator('#bZustand')).toHaveText('');
    await page.waitForTimeout(1500);
    // In einer Sekunde um 90° nach rechts drehen und dabei aufrichten
    await page.evaluate(() => new Promise(fertig => { let i = 0; const n = setInterval(() => { phone.kurs += 4.5; phone.beta += 4; if (++i === 20) { clearInterval(n); fertig(); } }, 50); }));
    await expect(page.locator('#bOrt')).toHaveText('Süden, 10° hoch');
    await expect.poll(async () => Math.abs(await az(page) - 180 - await mw(page))).toBeLessThan(2);
  });
  test('Ein Magnet in der Hülle verfälscht die Richtung beim Heben eines Android-Handys nicht', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    // Flach stimmt der Kompass, gehoben liegt er bis zu 50° daneben. Der Drehsensor zählt ab einer beliebigen Richtung.
    await page.evaluate(() => {
      window.phone = { alpha: 270, beta: 10 };
      const melde = (art, alpha, absolute) => dispatchEvent(new DeviceOrientationEvent(art, { alpha: (alpha + 360) % 360, beta: phone.beta, gamma: 2, absolute }));
      setInterval(() => { melde('deviceorientationabsolute', phone.alpha + 50 * Math.sin(phone.beta * RAD) - 50 * Math.sin(10 * RAD), true); melde('deviceorientation', phone.alpha + 123, false); }, 50);
    });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await page.waitForTimeout(1000);
    const daneben = () => page.evaluate(() => { const v = Bewegung.achsen(phone.alpha, phone.beta, 2, 0).c, a = Math.atan2(v[0], v[1]) / RAD + Bewegung.missweisung(platz.lat, platz.lon); return Math.abs((App.stand().az - a + 540) % 360 - 180); });
    for (const beta of [100, 135, 160]) {
      await page.evaluate(b => { phone.beta = b; }, beta);
      await expect(page.locator('#bOrt')).toHaveText(`Osten, ${beta - 90}° hoch`);
      await expect.poll(daneben, `Handy um ${beta}° gekippt`).toBeLessThan(2);
    }
    await page.evaluate(() => { phone.beta = 100; });
    await page.waitForTimeout(700);
    await page.locator('#bPruefen').click();
    await expect(page.locator('#rpWerte')).toContainText(/bis \d\d° daneben/);
  });
  test('Nach dem Ausrichten auf einen Stern verstellt ein falscher Kompass die Karte nicht mehr', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    // Der Kompass liegt je nach Drehung bis zu 45° daneben. az und beta sind die wahre Lage des Handys.
    await page.evaluate(() => {
      App.zeige(0, Date.now(), 'Saturn'); window.phone = { az: 170, beta: 10 };
      const melde = (art, alpha, absolute) => dispatchEvent(new DeviceOrientationEvent(art, { alpha: (alpha % 360 + 360) % 360, beta: phone.beta, gamma: 0, absolute }));
      setInterval(() => { const w = Bewegung.missweisung(platz.lat, platz.lon) - phone.az; melde('deviceorientationabsolute', w + 45 * Math.sin(phone.az * RAD + 1), true); melde('deviceorientation', w + 77, false); }, 50);
    });
    const daneben = () => page.evaluate(() => Math.abs((App.stand().az - phone.az + 540) % 360 - 180));
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await page.waitForTimeout(1000);
    await page.evaluate(() => { const h = hor(matrix(Date.now()), koerper('Saturn', Date.now())); phone.az = h[0]; phone.beta = 90 + h[1]; });
    await expect.poll(daneben).toBeGreaterThan(20);
    await page.waitForTimeout(500);
    await page.locator('#bAusrichten').click();
    await expect(page.locator('#bZustand')).toHaveText('Ausgerichtet auf Saturn.');
    await expect.poll(daneben).toBeLessThan(2);
    // Umdrehen, flach und ruhig halten, wieder heben
    await page.evaluate(() => { phone.az += 170; phone.beta = 10; });
    await page.waitForTimeout(2000);
    await page.evaluate(() => { phone.beta = 130; });
    await page.waitForTimeout(700);
    expect(await daneben()).toBeLessThan(2);
    // Zurückgesetzt gilt wieder der Kompass
    await page.locator('#bPruefen').click();
    await expect(page.locator('#rpWerte')).toContainText('auf Saturn, vor 0 min, Kompass außen vor');
    await page.locator('#rpZurueck').click();
    await expect.poll(daneben).toBeGreaterThan(10);
  });
  test('Nach einer Pause mit dunklem Bildschirm gilt die alte Ausrichtung nicht mehr', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    // Rückseite nach Osten. Nach der Pause zählt der Drehsensor ab einer anderen Richtung.
    await page.evaluate(() => {
      window.phone = { beta: 10, start: 77 };
      const melde = (art, alpha, absolute) => dispatchEvent(new DeviceOrientationEvent(art, { alpha: alpha % 360, beta: phone.beta, gamma: 0, absolute }));
      setInterval(() => { melde('deviceorientationabsolute', 270, true); melde('deviceorientation', 270 + phone.start, false); }, 50);
    });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await page.waitForTimeout(1000);
    await page.evaluate(() => { phone.beta = 120; });
    await expect(page.locator('#bOrt')).toHaveText('Osten, 30° hoch');
    await page.evaluate(() => {
      const schalte = v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
      schalte(true); phone.start = 200; schalte(false);
    });
    await expect(page.locator('#bZustand')).toContainText('Nach der Pause');
    await expect(page.locator('#bOrt')).toHaveText('Osten, 30° hoch');
  });
  test('Über den Zenit hinweg läuft die Karte ruhig weiter, und keine Himmelsrichtung springt um', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    // Von 82° über den Zenit bis 82° auf der Gegenseite. Der Sensor zählt dort von 180 auf -180 um.
    await page.evaluate(() => {
      window.kipp = 172; window.bilder = [];
      const blicke = App.blicke; App.blicke = b => { bilder.push(b); blicke(b); };
      setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 320, beta: kipp > 180 ? kipp - 360 : kipp, gamma: 0, absolute: true })), 25);
    });
    await page.locator('#folgen').click();
    await expect(page.locator('#bOrt')).toHaveText('Fast genau über dir, 82° hoch');
    const texte = await page.evaluate(async () => {
      const l = []; bilder = [];
      while (kipp < 188) { kipp += 0.5; await new Promise(r => setTimeout(r, 50)); l.push(document.getElementById('bOrt').textContent); }
      return l.filter(t => !t.startsWith('Fast genau über dir'));
    });
    expect(texte).toEqual([]);
    // Größte Drehung zwischen zwei Bildern, für die Bildmitte und die Oberkante
    const sprung = await page.evaluate(() => Math.max(...bilder.slice(1).flatMap((b, i) => ['c', 'ob'].map(k => winkel(b[k], bilder[i][k])))));
    expect(sprung).toBeLessThan(3);
  });
  test('Wischen verstellt nur die Seite, sonst dreht sich die Richtung nahe dem Zenit um', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    // Rückseite nach Osten, 75° über dem Horizont
    await page.evaluate(() => { setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 270, beta: 165, gamma: 0, absolute: true })), 50); });
    await page.locator('#folgen').click();
    await expect(page.locator('#bOrt')).toHaveText('Osten, 75° hoch');
    await page.mouse.move(200, 300); await page.mouse.down(); await page.mouse.move(200, 560, { steps: 8 }); await page.mouse.up();
    await page.waitForTimeout(300);
    await expect(page.locator('#bOrt')).toHaveText('Osten, 75° hoch');
  });
  test('Eine verstellte Karte ist erkennbar und lässt sich zurücksetzen', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    await page.evaluate(() => { window.neigung = 120; setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 270, beta: neigung, gamma: 0, absolute: true })), 50); });
    await page.locator('#folgen').click();
    await expect(page.locator('#bOrt')).toHaveText('Osten, 30° hoch');
    await page.evaluate(() => Bewegung.schiebe(40, 0));
    await expect(page.locator('#bZustand')).toHaveText('Karte um 40° nach rechts verstellt.');
    await page.locator('#bPruefen').click();
    await expect(page.locator('#rpWerte')).toContainText('Halte das Handy flach');
    await page.evaluate(() => { neigung = 20; });
    await expect(page.locator('#rpWerte')).toContainText('90° (magnetisch)');
    await page.evaluate(() => { neigung = 120; });
    await page.locator('#rpZurueck').click();
    await page.locator('#rpZu').click();
    await expect(page.locator('#bZustand')).toHaveText('');
    await expect(page.locator('#bOrt')).toHaveText('Osten, 30° hoch');
  });
});

test.describe('Boden bei „Handy folgen“', () => {
  // Gemeldet am 29.12.2026: Zwischen 1° unter und 1° über dem Horizont waren Himmel und Boden vertauscht
  test('Der Boden bleibt unten, auch wenn die Kamera genau zum Horizont zeigt', async ({ app, page }) => {
    // Die Landschaft steht nur an Orten ohne gemessene Höhen
    await app.oeffne({ daten: { orte: { [ORT.id]: { ...ORT, geschaetzt: true } }, ort: ORT.id } }); await app.bereich('himmel');
    await page.evaluate(() => { window.sensor = setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 180, beta: 90, gamma: 0, absolute: true })), 50); });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await expect(page.locator('#bOrt')).toHaveText('Süden, 0° hoch');
    const falsch = await page.evaluate(async () => {
      const cv = document.getElementById('karte'), cx = cv.getContext('2d'), raf = window.requestAnimationFrame, schlecht = [];
      // Sensor anhalten und das letzte angeforderte Bild abwarten, danach jedes Bild sofort zeichnen
      clearInterval(window.sensor); for (let i = 0; i < 5; i++) await new Promise(r => raf(r));
      window.requestAnimationFrame = f => { f(0); return 0; };
      // Der Himmel wird zum Prüfen knallrot, dann hebt sich der Boden sicher ab
      for (const n of ['--himmel1', '--himmel2']) document.documentElement.style.setProperty(n, '#ff0000');
      // Anteil Boden in einer Bildzeile. Einzelne Sterne und Linien dürfen stören.
      const anteil = y => { const d = cx.getImageData(0, Math.round(y * cv.height), cv.width, 1).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] < 80; return n / cv.width; };
      for (const az of [0, 100.3, 180, 271.7]) for (let i = -60; i <= 60; i += .5) for (const roll of [0, 3]) {
        const h = i / 10 + (i % 3) / 1000, a = az * RAD, b = h * RAD, r = roll * RAD;
        const c = [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)], re0 = [Math.cos(a), -Math.sin(a), 0], ob0 = [-Math.sin(b) * Math.sin(a), -Math.sin(b) * Math.cos(a), Math.cos(b)];
        App.blicke({ c, re: re0.map((v, k) => v * Math.cos(r) + ob0[k] * Math.sin(r)), ob: ob0.map((v, k) => v * Math.cos(r) - re0[k] * Math.sin(r)) });
        if (anteil(.1) > .05 || anteil(.75) < .95) schlecht.push([az, h, roll, anteil(.1), anteil(.75)]);
      }
      window.requestAnimationFrame = raf; return schlecht;
    });
    expect(falsch).toEqual([]);
  });
});

test.describe('Ausrichten am Tag', () => {
  // Aufgefallen am 29.12.2026: Neben der Sonne bot die Karte „Auf Merkur ausrichten“ an
  // Das Handy zeigt genau auf ein Objekt
  const folge = async (app, page, jetzt, id, wahl) => {
    await app.oeffne({ jetzt }); await app.bereich('himmel');
    if (wahl) await page.evaluate(i => App.zeige(0, Date.now(), i), wahl);
    const hoehe = await page.evaluate(i => {
      const [az, h] = hor(matrix(Date.now()), koerper(i, Date.now())), alpha = ((Bewegung.missweisung(platz.lat, platz.lon) - az) % 360 + 360) % 360;
      setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha, beta: 90 + h, gamma: 0, absolute: true })), 50); return Math.round(h);
    }, id);
    expect(hoehe).toBeGreaterThan(5);
    await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible(); await expect(page.locator('#bOrt')).toContainText(hoehe + '° hoch');
  };
  test('Neben der Sonne wird nichts zum Ausrichten angeboten', async ({ app, page }) => {
    await folge(app, page, '2026-12-29T10:20Z', 'Mercury');
    await expect(page.locator('#bAusrichten')).toBeHidden();
  });
  test('Auch ein gewählter Planet lässt sich am Tag nicht anpeilen', async ({ app, page }) => {
    await folge(app, page, '2026-12-29T10:20Z', 'Mercury', 'Mercury');
    await expect(page.locator('#bAusrichten')).toBeHidden();
  });
  test('Der Mond bleibt am Tag möglich', async ({ app, page }) => {
    await folge(app, page, '2026-12-29T08:30Z', 'Moon');
    await expect(page.locator('#bAusrichten')).toHaveText('Auf Mond ausrichten');
  });
  test('Nachts bleiben die Planeten möglich', async ({ app, page }) => {
    await folge(app, page, '2026-12-29T18:30Z', 'Saturn');
    await expect(page.locator('#bAusrichten')).toHaveText('Auf Saturn ausrichten');
  });
});

test.describe('Behoben in Version 1.31.1', () => {
  // Wie auf dem Handy: Um 9 Uhr öffnet die App wieder dort, wo sie vorher mit gewähltem Neptun offen war
  const mitNeptun = async (app, page, ansicht) => {
    const jetzt = Date.parse('2026-12-30T09:08:00+01:00'), mt = Date.parse('2026-12-30T12:00:00+01:00');
    await app.oeffne({ jetzt: '2026-12-30T09:08:00+01:00', daten: { ...MIT_ORT, stand: { zeit: jetzt - 60e3, app: { ansicht, modus: 'nacht', d: 0, mt, t: mt + 4.5 * 36e5, az: 220, hoehe: 40, wahl: 'Neptune', roll: 0 } } } });
    return page.evaluate(() => uhr(nacht(0).dunkelVon) + ' Uhr');
  };
  test('Der Ablauf bis zur Dunkelheit kommt auch mit gewähltem Objekt', async ({ app, page }) => {
    const dunkel = await mitNeptun(app, page, 'heute');
    await app.bereich('himmel');
    await expect(page.locator('#uhr')).toHaveText(dunkel);
    await expect(page.locator('#kartenInfo')).toContainText('Neptun');
  });
  test('Der Ablauf kommt auch, wenn sich die App direkt bei „Himmel“ öffnet', async ({ app, page }) => {
    const dunkel = await mitNeptun(app, page, 'himmel');
    await expect(page.locator('#uhr')).toHaveText(dunkel);
  });
  test('Am Tag beginnt die Stundenskala bei der jetzigen Uhrzeit', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-30T13:05:00+01:00' });
    await page.clock.pauseAt(new Date('2026-12-30T13:06:00+01:00'));
    await app.bereich('himmel');
    await page.clock.runFor(5000);
    const regler = page.locator('#zeit');
    await regler.focus(); await regler.press('Home'); await page.clock.runFor(100);
    await expect(page.locator('#uhr')).toHaveText('13:06 Uhr');
    await regler.press('End'); await page.clock.runFor(100);
    await expect(page.locator('#uhr')).toHaveText(await page.evaluate(() => uhr(nacht(0).bis)) + ' Uhr');
    await page.locator('#jetzt').click(); await page.clock.runFor(100);
    await expect(page.locator('#uhr')).toHaveText('13:06 Uhr');
    // Morgen beginnt die Skala wie gewohnt bei Sonnenuntergang
    await page.locator('#nachher').click(); await page.clock.runFor(100);
    await expect(page.locator('#uhr')).toHaveText(await page.evaluate(() => uhr(nacht(1).von)) + ' Uhr');
  });
});

test.describe('Behoben in Version 1.34.1: Karte schwarz nach „Handy folgen“', () => {
  const hoehe = page => page.evaluate(() => App.stand().hoehe);
  test('Lädt die App bei „Handy folgen“ mit flach liegendem Handy neu, zeigt die Karte wieder den Himmel', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2026-12-30T12:44:00+01:00' });
    await app.bereich('himmel');
    await page.evaluate(() => { window.sensor = setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 180, beta: 10, gamma: 0, absolute: true })), 50); });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    // Der Blick geht jetzt in den Boden
    await page.clock.runFor(1000);
    await page.evaluate(() => window.Stand.sichern()); await page.clock.runFor(300);
    await page.reload();
    await expect(page.locator('#vHimmel')).toBeVisible();
    await page.clock.runFor(5000);
    expect(await hoehe(page)).toBeGreaterThanOrEqual(34);
  });
  test('Auch ein schon gespeicherter Blick in den Boden wird beim Öffnen berichtigt', async ({ app, page }) => {
    const jetzt = '2026-12-30T12:44:00+01:00', mt = Date.parse('2026-12-30T12:00:00+01:00');
    await app.oeffne({ jetzt, daten: { ...MIT_ORT, stand: { zeit: Date.parse(jetzt) - 60e3, app: { ansicht: 'himmel', modus: 'nacht', d: 0, mt, t: null, az: 183, hoehe: -80, wahl: null, roll: 0 } } } });
    await page.clock.runFor(5000);
    expect(await hoehe(page)).toBeGreaterThanOrEqual(34);
    // In der Kartenmitte ist Himmel, nicht die Farbe des Bodens
    const [mitte, boden] = await page.evaluate(() => { const c = document.getElementById('karte'), d = c.getContext('2d').getImageData(c.width >> 1, c.height >> 2, 1, 1).data; return ['#' + [...d].slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''), getComputedStyle(document.documentElement).getPropertyValue('--boden').trim()]; });
    expect(mitte).not.toBe(boden);
  });
});

test.describe('Ohne Touchscreen', () => {
  test.use({ isMobile: false, hasTouch: false });
  test('gibt es nur „Foto auswählen“, denn die Kamera lässt sich dort nicht öffnen', async ({ app, page }) => {
    await app.oeffne({ daten: { ...MIT_ORT, entwurfOrt: { ...ORT, neu: true, behalten: true, selbst: Array(8).fill(false), auge: Array(8).fill(0.5), schritt: 3 } } });
    await app.bereich('einrichten');
    await page.locator('#b_liste [data-bereich=orte]').click();
    await page.locator('[data-weiter]').click();
    await expect(page.getByText('Foto auswählen', { exact: true })).toBeVisible();
    await expect(page.getByText('Foto aufnehmen', { exact: true })).toBeHidden();
  });
});

test.describe('Behoben in Version 2.0', () => {
  test('Skizzen leuchten bei Rotlicht rot, nicht gelb', async ({ app, page }) => {
    await app.oeffne();
    await page.evaluate(() => document.querySelector('[data-rot]').click());
    // Helle Fläche mitten im Bildfeld, wie der Kern eines Kugelhaufens oder der Mond
    await page.evaluate(() => { Infobox.oeffne('M13', 0); document.querySelector('#infobox figure svg').insertAdjacentHTML('beforeend', '<circle r="60" fill="#fff"/>'); });
    const bild = (await page.locator('#infobox figure svg').first().screenshot()).toString('base64');
    const [r, g, b] = await page.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [...x.getImageData(i.width / 2, i.height / 2, 1, 1).data]; }, bild);
    expect(r).toBeGreaterThan(120);
    expect(g).toBeLessThan(r / 2.5); expect(b).toBeLessThan(r / 2.5);
  });
  test('Der Datenschutztext sagt, wann die Karte bei Open-Meteo nachfragt', async ({ app, page }) => {
    await app.oeffne();
    const t = await page.locator('p.klein', { hasText: 'keine Cookies' }).textContent();
    // „Nur wenn sie fehlen“ stand hinter dem Sonnenbild und bezog sich damit auf das Falsche
    expect(t.split('. ').find(s => s.includes('fragt die Karte bei Open-Meteo'))).toContain('Bilder der Wolkenkarte');
  });
});

test.describe('Behoben in Version 2.0.1', () => {
  test('Der eigene Standort wird auf wenige Meter genau gespeichert, nicht auf 100 m gerundet', async ({ app, page }) => {
    await app.oeffne();
    await page.evaluate(() => { navigator.geolocation.getCurrentPosition = ja => ja({ coords: { latitude: 50.941278, longitude: 6.958281, accuracy: 8 } }); });
    await page.locator('#ortKnopf').click();
    await page.locator('#oGps').click();
    await expect(page.locator('#ortswahl')).toBeHidden();
    const l = Object.values(await app.gespeichert('orte'));
    expect(l[1]).toMatchObject({ lat: 50.94128, lon: 6.95828 });
  });
});

test('Tagansicht kennt den Sonnenfilter auch, wenn die Ausrüstung spät geladen wird', async ({ app, page }) => {
  // geraete.js kommt erst, wenn die Wetterdaten schon gezeichnet sind
  await page.route('**/geraete.js*', async r => { await new Promise(f => setTimeout(f, 1500)); await r.continue(); });
  await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...MIT_ORT, modus: 'tag', ausruestung: { beispiel: null, aktiv: 't', teleskope: [{ id: 't', name: '', typ: 'dobson', d: 200, f: 1200 }], okulare: [{ id: 'a', bau: 'Plössl', mm: 25, feld: 50 }], barlows: [], filter: [{ id: 's', art: 'sonne', farbe: null }], fern: [], sucher: [], sonst: [] } } });
  await expect(page.locator('#tagUnten')).toContainText('Deck den Sucher ab');
});

test('Kleine Kamera erscheint auch, wenn die Ausrüstung spät geladen wird', async ({ app, page }) => {
  await page.route('**/geraete.js*', async r => { await new Promise(f => setTimeout(f, 1500)); await r.continue(); });
  await app.oeffne({ daten: { ...MIT_ORT, ausruestung: { beispiel: null, aktiv: 't', teleskope: [{ id: 't', name: '', typ: 'dobson', d: 200, f: 1200 }], okulare: [{ id: 'a', bau: 'Plössl', mm: 25, feld: 50 }], objektive: [{ id: 'l', name: '', f: 135, n: 2.8 }], foto: [{ id: 'k', name: '', art: 'kamera', optik: 'objektive', sensor: 'apsc', mp: 24, halt: 'nach', nebel: 'nein', ausloesen: 'app' }] } } });
  await expect(page.locator('#liste .kam')).toHaveCount(3);
});

// Bis 2.2.1 rechnete die App beim Zoomokular mit einem einzigen Eigengesichtsfeld. Bei der längsten Brennweite war das Bildfeld dadurch zu groß.
const einrichten = async (app, page) => { await app.bereich('einrichten'); await page.locator('#b_liste [data-bereich=geraete]').click(); await page.locator('#geraetNeu').click(); };
test('Zoomokular: Das Eigengesichtsfeld schrumpft zur längsten Brennweite hin', async ({ app, page }) => {
  await app.oeffne({ daten: MIT_ORT }); await einrichten(app, page);
  await page.locator('#gInhalt [data-w=Zoom]').click();
  await expect(page.locator('#g_feld')).toHaveValue('60'); await expect(page.locator('#g_feldBis')).toHaveValue('40');
  // Vertauscht eingetragen: Brennweiten und Felder werden zusammen getauscht
  for (const [n, v] of [['mm', '24'], ['feld', '48'], ['bis', '8'], ['feldBis', '68']]) await page.locator('#g_' + n).fill(v);
  await page.locator('#gSpeichern').click();
  const l = await page.evaluate(() => wege({ f: 1200, d: 200 }, { okulare: geraet.okulare, barlows: [] }).map(w => [Math.round(w.v), +(w.feld * w.v / 60).toFixed(2)]));
  expect(l).toEqual([[50, 48], [75, 58], [150, 68]]);
  // Alte Einträge ohne zweiten Wert gelten weiter
  expect(await page.evaluate(() => okularFeld({ bau: 'Zoom', mm: 8, bis: 24, feld: 50 }, 24))).toBe(50);
});

test('Okular: Jede Art ist wählbar, trägt ihr Gesichtsfeld ein und bleibt gespeichert', async ({ app, page }) => {
  await app.oeffne({ daten: MIT_ORT }); await einrichten(app, page);
  const arten = await page.locator('#gInhalt [data-n=bau]').evaluateAll(l => l.map(b => b.dataset.w));
  expect([...arten].sort()).toEqual(await page.evaluate(() => Object.keys(BAUART).sort()));
  const breit = await page.locator('#gInhalt [data-n=bau]').evaluateAll(l => l.filter(b => b.scrollWidth > b.clientWidth + 1).length); expect(breit).toBe(0);
  const soll = { 'Plössl': '50', Ortho: '43', Kellner: '40', Huygens: '35', Ramsden: '35', Planeten: '58', Weitwinkel: '68', Ultraweitwinkel: '82', Extremweitwinkel: '100', Zoom: '60', Andere: '50' };
  for (const a of arten) { await page.locator(`#gInhalt [data-w="${a}"]`).click(); await expect(page.locator('#g_feld')).toHaveValue(soll[a]); }
  // Ein selbst eingetragener Wert bleibt beim Wechsel stehen
  await page.locator('#g_feld').fill('72'); await page.locator('#gInhalt [data-w=Weitwinkel]').click(); await expect(page.locator('#g_feld')).toHaveValue('72');
  const heil = await page.evaluate(() => Object.keys(BAUART).filter(b => !lesAusruestung({ ...AUSRUESTUNG_START, okulare: [{ id: 'x', bau: b, mm: 10, feld: 50 }] })?.okulare.length)); expect(heil).toEqual([]);
});

test.describe('Jupitermonde (behoben in Version 2.2.3)', () => {
  // Am 4.1.2027 um 02:00 Uhr stehen drei Monde dicht bei Jupiter. Zwei davon sind unsichtbar.
  const NACHT = Date.parse('2027-01-04T01:00Z'), zeige = (page, t) => page.evaluate(q => { document.body.insertAdjacentHTML('beforeend', `<div id="probe" style="width:340px">${App.jupitermonde(q)}</div>`); const d = document.getElementById('probe'), r = { punkte: [...d.querySelectorAll('[data-mond]')].map(c => c.dataset.mond), text: d.textContent, namen: [...d.querySelectorAll('text')].map(e => { const b = e.getBBox(); return [e.textContent, b.x, b.x + b.width, b.y, b.y + b.height]; }) }; d.remove(); return r; }, t);
  const beruehrt = l => l.some((a, i) => a[1] < 0 || a[2] > 340 || l.slice(i + 1).some(b => a[1] < b[2] && b[1] < a[2] && a[3] < b[4] && b[3] < a[4]));

  test('Die Namen liegen nie übereinander', async ({ app, page }) => {
    await app.oeffne();
    const schlecht = [];
    for (let i = 0; i < 300; i++) { const t = NACHT + i * 7 * 3600e3, { namen } = await zeige(page, t); if (beruehrt(namen)) schlecht.push(new Date(t).toISOString()); }
    expect(schlecht).toEqual([]);
  });

  test('Monde hinter Jupiter und in seinem Schatten werden nicht als sichtbar gezeigt', async ({ app, page }) => {
    await app.oeffne();
    // Vergleichswerte aus PyEphem 4 (x nach Osten, in Halbmessern): Europa hinter der Scheibe, Ganymed im Schatten
    const lage = await page.evaluate(t => jupiterlage(t).monde.map(m => [m.name, m.x, m.verdeckt]), NACHT);
    for (const [i, [name, x, weg]] of [['Io', -1.16, false], ['Europa', -.1, true], ['Ganymed', -1.74, true], ['Kallisto', -15.08, false]].entries()) {
      expect(lage[i][0]).toBe(name); expect(Math.abs(lage[i][1] - x), name).toBeLessThan(.1); expect(lage[i][2], name).toBe(weg);
    }
    const r = await zeige(page, NACHT);
    expect(r.punkte).toEqual(['Kallisto', 'Io']);
    expect(r.text).toContain('Gerade nicht zu sehen: Europa (hinter Jupiter) und Ganymed (im Schatten von Jupiter).');
    // Am 11.1. zieht Io vor der Scheibe vorbei
    expect((await zeige(page, Date.parse('2027-01-11T01:00Z'))).text).toContain('kaum zu erkennen: Io.');
  });

  test('Osten steht rechts, in der Reihenfolge der Rektaszension', async ({ app, page }) => {
    await app.oeffne();
    // PyEphem 4 für den 9.1.2027, 02:00 Uhr: Ganymed westlich, Io, Europa und Kallisto östlich
    expect((await zeige(page, Date.parse('2027-01-09T01:00Z'))).punkte).toEqual(['Ganymed', 'Io', 'Europa', 'Kallisto']);
  });

  test('Der Bildausschnitt beim Fotografieren zeigt nur die sichtbaren Monde', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2027-01-03T22:00Z', daten: { ...MIT_ORT, ausruestung: { beispiel: null, aktiv: 't', teleskope: [{ id: 't', name: '', typ: 'dobson', d: 200, f: 1200 }], okulare: [{ id: 'a', bau: 'Plössl', mm: 12.5, feld: 50 }], objektive: [], foto: [{ id: 'k', name: '', art: 'kamera', optik: 't:t', sensor: 'apsc', mp: 24, halt: 'nach', nebel: 'nein', ausloesen: 'app' }] } } });
    await page.evaluate(t => { const o = objekt('Jupiter'); document.body.insertAdjacentHTML('beforeend', Foto.block(o, t, 0)); Foto.starte(o, t, 0); document.getElementById('infoFoto').open = true; }, NACHT);
    await expect(page.locator('#infoFoto figure g circle[r=".8"]')).toHaveCount(2);
  });
});

test.describe('Mehrere Teleskope (behoben in Version 2.4)', () => {
  const DOBSON = { id: 'a', name: '', typ: 'dobson', d: 200, f: 1200 }, REFRAKTOR = { id: 'b', name: 'Reise', typ: 'refraktor', d: 80, f: 400 }, NEWTON = { id: 'c', name: '', typ: 'newton', d: 114, f: 900 };
  const mit = x => ({ ...MIT_ORT, ausruestung: { beispiel: null, aktiv: 'a', teleskope: [DOBSON, REFRAKTOR, NEWTON], okulare: [{ id: 'o1', bau: 'Plössl', mm: 25, feld: 50 }, { id: 'o2', bau: 'Plössl', mm: 10, feld: 50 }], barlows: [], filter: [], fern: [], sucher: [], sonst: [], ...x } });

  test('Okulare vergleichen wählt nach dem Wechsel von Teleskop und Ziel das passende Okular vor', async ({ app, page }) => {
    await app.oeffne({ daten: mit() }); await app.infobox('M31'); await page.locator('#infoFeld').click();
    await page.locator('#fTel [data-tel=b]').click(); await page.locator('#fObjekt').selectOption('M45');
    await expect(page.locator('#fWege [aria-pressed=true]')).toHaveText('25 mm · 16×');
  });

  test('Ein Teleskop ohne Namen heißt überall gleich', async ({ app, page }) => {
    await app.oeffne({ daten: mit({ aktiv: 'c' }) }); await app.infobox('M31'); await page.locator('#infoFeld').click();
    await expect(page.locator('#fTeleskop')).toHaveText('4,5-Zoll-Newton'); await expect(page.locator('#fTel [data-tel=c]')).toHaveText('4,5-Zoll-Newton');
  });

  test('Der Sonnenfilter gilt nicht für jedes Teleskop: Ohne Zuordnung keine Anleitung', async ({ app, page }) => {
    await app.oeffne({ jetzt: '2027-06-21T10:00Z', daten: { ...mit({ filter: [{ id: 's', art: 'sonne', farbe: null }] }), modus: 'tag' } });
    await expect(page.locator('#tagUnten')).toContainText('Auf welches Teleskop passt dein Sonnenfilter?'); await expect(page.locator('#tagUnten')).not.toContainText('Vor jedem Blick');
    await page.locator('#tagUnten [data-filterzu=b]').click(); await expect(page.locator('#tagUnten')).toContainText('Vor jedem Blick');
    // Das benutzte Teleskop ist weiter der Dobson, die Sonne gibt es nur am Refraktor
    await app.infobox('Sun'); await expect(page.locator('#infoInhalt')).toContainText('Das siehst du: Reise mit Filter'); await expect(page.locator('#infoInhalt')).toContainText('25-mm-Plössl (16×)');
  });

  test('Die Aufsuchkarte nimmt den Sucher des benutzten Teleskops', async ({ app, page }) => {
    await app.oeffne({ daten: mit({ aktiv: 'b', sucher: [{ id: 'x', art: 'gerade', v: 8, d: 50, tel: 'a' }, { id: 'y', art: 'aufrecht', v: 6, d: 30, tel: 'b' }] }) });
    const text = page.locator('#sInhalt'); await page.evaluate(() => Suchen.oeffne('M31', 0)); await expect(text).toContainText('Gerechnet mit Sucher 6×30');
    await page.locator('#suchkarte [data-zu]').click(); await page.evaluate(() => { Geraete.nutze('c'); Suchen.oeffne('M31', 0); });
    await expect(text).toContainText('einem üblichen Sucher 8×50');
  });
});

test.describe('Wolkenkarte: Link zu Kachelmannwetter (behoben in Version 2.4.1)', () => {
  const link = page => page.locator('#wolkenkarte a', { hasText: 'Mit Kachelmannwetter vergleichen' });
  const pruefe = async page => { await expect(link(page)).toHaveCount(1); await expect(link(page)).toBeVisible(); await expect(link(page)).toHaveAttribute('href', /^https:\/\/kachelmannwetter\.com\//); };

  test('Er steht bei heute Nacht und in späteren Nächten ohne feine Bilder', async ({ app, page }) => {
    await app.oeffne({ wolkenbilder: true }); await page.locator('#wolkenAuf').click();
    await expect(page.locator('#wQuelle')).toContainText('Raster rund 2 km'); await pruefe(page);
    await page.locator('#wZu').click(); await page.locator('#naechte button').nth(4).click(); await page.locator('#wolkenAuf').click();
    await expect(page.locator('#wNacht')).toContainText('Nacht vom'); await expect(page.locator('#wQuelle')).toContainText('Vereinfachte Karte'); await pruefe(page);
  });

  test('Er steht auch da, wenn die Karte nicht erreichbar ist', async ({ app, page }) => {
    await app.oeffne(); app.welt.dienste = 'weg'; await page.locator('#wolkenAuf').click();
    await expect(page.locator('#wStatus')).toContainText('nicht erreichbar'); await pruefe(page);
  });
});

test.describe('„Handy folgen“ zieht nicht nach (behoben in Version 2.4.2)', () => {
  // Gemeldet am 2.1.2027: Beim Schwenken liefen die Himmelsobjekte dem Handy ein Stück hinterher
  const start = async (app, page) => {
    await app.oeffne(); await app.bereich('himmel');
    // Jede Meldung zählt als 16 ms, egal wie schnell der Prüfrechner ist.
    // melde() schickt die Lage so, wie es Android tut: Drehsensor und Kompass kurz nacheinander. Die Rückseite zeigt nach az, 40° hoch.
    await page.evaluate(() => {
      window.phone = { az: 100, h: 40, t: 1000 };
      window.melde = () => { const a = Bewegung.missweisung(platz.lat, platz.lon) - phone.az, m = (art, alpha, absolute) => { const e = new DeviceOrientationEvent(art, { alpha: (alpha % 360 + 360) % 360, beta: 90 + phone.h, gamma: 0, absolute }); Object.defineProperty(e, 'timeStamp', { value: phone.t }); dispatchEvent(e); }; phone.t += 16; m('deviceorientation', a + 77, false); m('deviceorientationabsolute', a, true); };
      window.daneben = () => Math.abs((App.stand().az - phone.az + 540) % 360 - 180);
      window.sensor = setInterval(melde, 16);
    });
    await page.locator('#folgen').click();
    await expect(page.locator('#bLeiste')).toBeVisible();
    await expect.poll(() => page.evaluate(() => daneben())).toBeLessThan(0.1);
  };
  for (const tempo of [5, 15, 40]) test(`Bei einem Schwenk mit ${tempo}° je Sekunde liegt die Karte höchstens 0,2° zurück`, async ({ app, page }) => {
    await start(app, page);
    // In den ersten 1,5 Sekunden darf der Kompass die Richtung noch nachstellen
    await page.waitForTimeout(1700);
    const l = await page.evaluate(async tempo => {
      clearInterval(sensor); const l = [], blicke = App.blicke; App.blicke = (...a) => { blicke(...a); l.push(daneben()); };
      for (let i = 0; i < 60; i++) { phone.az += tempo * 0.016; melde(); await new Promise(r => requestAnimationFrame(r)); }
      App.blicke = blicke; return l.slice(15);
    }, tempo);
    expect(l.length).toBeGreaterThan(30);
    expect(Math.max(...l)).toBeLessThan(0.2);
  });
  test('Eine neue Lage ist schon im nächsten Bild zu sehen', async ({ app, page }) => {
    await start(app, page);
    const gezeichnet = await page.evaluate(async () => {
      clearInterval(sensor); const bild = () => new Promise(r => requestAnimationFrame(r)); for (let i = 0; i < 5; i++) await bild();
      // Jedes Zeichnen der Karte beginnt mit setTransform
      const cx = document.getElementById('karte').getContext('2d'), alt = cx.setTransform; let n = 0; cx.setTransform = function (...a) { n++; return alt.apply(this, a); };
      phone.az += 10; melde(); await bild(); const r = n; delete cx.setTransform; return r;
    });
    expect(gezeichnet).toBe(1);
  });
  test('In der ruhigen Hand zittert das Bild nicht', async ({ app, page }) => {
    await start(app, page);
    const streuung = l => Math.sqrt(l.reduce((s, x) => s + x * x, 0) / l.length);
    const { roh, karte } = await page.evaluate(async () => {
      clearInterval(sensor); const az = phone.az, roh = [], karte = [], blicke = App.blicke; App.blicke = (...a) => { blicke(...a); karte.push(App.stand().az - az); };
      // Gleichmäßig wiederholbares Zittern bis 0,1°
      let z = 1; await new Promise(fertig => { let i = 0; const n = setInterval(() => { z = z * 16807 % 2147483647; const d = (z / 2147483647 - 0.5) * 0.2; roh.push(d); phone.az = az + d; melde(); if (++i === 90) { clearInterval(n); fertig(); } }, 16); });
      App.blicke = blicke; return { roh, karte };
    });
    expect(streuung(karte.slice(5))).toBeLessThan(streuung(roh) * 0.75);
  });
});

test.describe('Der Himmel bleibt gegen die Umgebung stehen (behoben in Version 2.4.3)', () => {
  // Gemeldet am 2.1.2027 mit drei Bildern: Das Zimmer drehte sich um 17°, der Mond nur um 10°, kurz darauf war es umgekehrt
  test('Ein gestörter Kompass zieht die Karte nach dem Schwenken nicht mit, auch ohne Abgleich', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    // Aufrecht gehalten, nie flach. Der Kompass macht jede Drehung nur zur Hälfte mit, der Drehsensor stimmt.
    await page.evaluate(() => {
      window.phone = { az: 180 };
      const melde = (art, alpha, absolute) => dispatchEvent(new DeviceOrientationEvent(art, { alpha: (alpha % 360 + 360) % 360, beta: 92, gamma: 0, absolute }));
      setInterval(() => { const w = Bewegung.missweisung(platz.lat, platz.lon); melde('deviceorientationabsolute', w - 180 - (phone.az - 180) / 2, true); melde('deviceorientation', w - phone.az + 77, false); }, 30);
    });
    await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible(); await page.waitForTimeout(2000);
    const daneben = () => page.evaluate(() => Math.abs((App.stand().az - phone.az + 540) % 360 - 180));
    expect(await daneben()).toBeLessThan(1);
    for (const az of [197, 175]) {
      await page.evaluate(z => new Promise(fertig => { const n = setInterval(() => { phone.az += Math.sign(z - phone.az); if (phone.az === z) { clearInterval(n); fertig(); } }, 30); }), az);
      await page.waitForTimeout(2000);
      expect(await daneben(), `nach dem Schwenk auf ${az}°`).toBeLessThan(1);
    }
  });
  test('Mit Kamera zeigt die Karte die Lage vom Augenblick der Aufnahme', async ({ app, page }) => {
    await app.oeffne(); await app.bereich('himmel');
    // Jedes Kamerabild ist 150 ms alt. Das Handy schwenkt mit 40° je Sekunde.
    await page.evaluate(() => {
      window.lage = t => 180 + 0.04 * (t - beginn); window.beginn = performance.now();
      const melde = (art, t, d, absolute) => { const e = new DeviceOrientationEvent(art, { alpha: ((Bewegung.missweisung(platz.lat, platz.lon) - lage(t) + d) % 360 + 360) % 360, beta: 92, gamma: 0, absolute }); Object.defineProperty(e, 'timeStamp', { value: t }); dispatchEvent(e); };
      setInterval(() => { const t = performance.now(); melde('deviceorientation', t, 77, false); melde('deviceorientationabsolute', t, 0, true); }, 16);
      const l = document.createElement('canvas'); l.width = 960; l.height = 1280; l.getContext('2d').fillRect(0, 0, 960, 1280); navigator.mediaDevices.getUserMedia = async () => l.captureStream(5);
      HTMLVideoElement.prototype.requestVideoFrameCallback = function (f) { return setTimeout(() => { const t = performance.now(); window.aufnahme = t - 150; f(t, { captureTime: aufnahme }); }, 33); };
    });
    await page.locator('#folgen').click(); await expect(page.locator('#bLeiste')).toBeVisible();
    await page.locator('#bKamera').click(); await expect(page.locator('#himmelKamera')).toBeVisible(); await page.waitForTimeout(600);
    const l = await page.evaluate(async () => {
      const l = [], blicke = App.blicke; App.blicke = (...a) => { blicke(...a); l.push((App.stand().az - lage(window.aufnahme ?? performance.now() - 150) + 540) % 360 - 180); };
      await new Promise(r => setTimeout(r, 1500)); App.blicke = blicke; return l;
    });
    expect(l.length).toBeGreaterThan(8);
    // Der Kompass wird beim Start mit gelesen und ist eine Meldung älter, das ist ein fester Versatz unter 1°
    expect(Math.max(...l.map(Math.abs))).toBeLessThan(1.5);
    await page.locator('#bPruefen').click(); await expect(page.locator('#rpWerte')).toContainText(/1[45]\d ms alt, ausgeglichen/);
  });
});

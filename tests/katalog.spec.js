// Gleicht jedes Objekt aus objekte.js mit einem Katalog ab, auch alle künftigen.
// Galaxien, Nebel und Haufen: OpenNGC (https://github.com/mattiaverga/OpenNGC, CC BY-SA 4.0). Er wird beim Testen
// geladen und liegt nicht im Repository. Sterne: sterne8.json, das aus einer anderen Quelle stammt als objekte.js.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const { test, expect } = require('@playwright/test');

const STAND = 'd839b002484f4de9b3c3ead060df2bf12bc1e072';
const DATEIEN = {
  'NGC.csv': 'e78523ee0cf278d6e6baa74ea967b2e128f5a4567912d7be56620f860b93f63c',
  'addendum.csv': 'c93f983dda6780b76b7b2e9271a856a892627710148a982ee98101a54c642fdd',
};
const APP = path.resolve(process.env.APP_ORDNER || path.join(__dirname, '..'));

// ---- Bewusste Abweichungen, jeweils mit Grund. Hier nur eintragen, was mit einer zweiten Quelle geprüft ist. ----
// Kennung in der App -> Kennung im Katalog
const ANDERER_NAME = { M102: 'NGC5866', NGC2244: 'NGC2239' };
// Ziel ist die Mitte zwischen zwei Objekten, die gemeinsam ins Bildfeld passen
const MITTE = { M65: ['NGC3623', 'NGC3627'], NGC869: ['NGC869', 'NGC884'] };
// Helligkeit laut App, wo OpenNGC mehr als 0,8 mag abweicht. Ändert sich der Wert in der App, schlägt der Test wieder an.
const HELLIGKEIT = {
  M10: 6.6, M14: 7.6, M106: 8.3, // in OpenNGC falsch, bei der Prüfung am 27.12.2026 festgestellt
  M17: 6, M20: 6.3, M26: 8, NGC6543: 8.1, NGC1502: 6, // Quellen uneinig: OpenNGC führt für M17, M20 und M26 unter „B“ genau den Wert der App. NGC 1502: 6,0 laut Wikipedia
  NGC2261: 9, // veränderlich, 9,0 laut Wikipedia. OpenNGC nennt 11,85
};
// Größe: M16 meint in der App den Haufen, im Katalog den ganzen Adlernebel. M65 und NGC 869 umfassen zwei Objekte.
const GROESSE = ['M16', 'M65', 'NGC869'];
// Weder im Katalog noch ein einzelner Stern
const OHNE_KATALOG = { Cr399: 'Sternmuster ohne NGC-Nummer' };
// Art in der App -> Arten im Katalog
const ARTEN = {
  Galaxie: ['G'], Galaxiengruppe: ['G'], Galaxienhaufen: ['G'], 'Planetarischer Nebel': ['PN'], Kugelsternhaufen: ['GCl'],
  'Offener Sternhaufen': ['OCl', 'Cl+N', 'Neb'], 'Zwei Sternhaufen': ['OCl', 'Cl+N'], Gasnebel: ['Neb', 'HII', 'Cl+N', 'EmN'],
  Reflexionsnebel: ['RfN', 'Neb', 'Cl+N'], Supernovarest: ['SNR'], Sternwolke: ['*Ass'], Sterngruppe: ['Other', '*Ass'], Doppelstern: ['**'],
};

// ---- Laden ----
const lade = (dateien, namen) => { const c = vm.createContext({}); for (const f of dateien) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), c, { filename: f }); return vm.runInContext(`({${namen}})`, c); };
const { OBJEKTE, HINTER, HINTER_BILD, BILD_DOBSON, BILD_NAH, BILDER, FIGUREN, AUCH } = lade(['daten.js', 'objekte.js', 'hintergrund.js'], 'OBJEKTE,HINTER,HINTER_BILD,BILD_DOBSON,BILD_NAH,BILDER,FIGUREN,AUCH');
const STERNE8 = JSON.parse(fs.readFileSync(path.join(APP, 'sterne8.json'), 'utf8')).s;
const istStern = o => /stern$|riese$/.test(o.art) && o.id !== 'M40';

async function hole(name, summe) {
  const ziel = path.join(__dirname, '.katalog', name), passt = t => crypto.createHash('sha256').update(t).digest('hex') === summe;
  if (fs.existsSync(ziel)) { const t = fs.readFileSync(ziel); if (passt(t)) return t.toString(); }
  let grund;
  for (let i = 0; i < 4; i++) {
    if (i) await new Promise(r => setTimeout(r, 2000 * 2 ** i));
    try {
      const r = await fetch(`https://raw.githubusercontent.com/mattiaverga/OpenNGC/${STAND}/database_files/${name}`, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw Error('HTTP ' + r.status);
      const t = Buffer.from(await r.arrayBuffer()); if (!passt(t)) throw Error('Prüfsumme stimmt nicht');
      fs.mkdirSync(path.dirname(ziel), { recursive: true }); fs.writeFileSync(ziel, t); return t.toString();
    } catch (e) { grund = e; }
  }
  throw Error(`Der Katalog OpenNGC ließ sich nicht laden (${name}: ${grund.message}). Das liegt nicht an der App, bitte den Test noch einmal starten.`);
}
const grad = s => { const [a, b, c] = s.replace(/^[+-]/, '').split(':').map(Number); return (s[0] === '-' ? -1 : 1) * (a + b / 60 + c / 3600); };
let katalog, messier;
async function ladeKatalog() {
  if (katalog) return;
  katalog = new Map(); messier = new Map();
  for (const [name, summe] of Object.entries(DATEIEN)) {
    const [kopf, ...zeilen] = (await hole(name, summe)).trim().split('\n').map(z => z.split(';'));
    for (const z of zeilen) {
      const x = Object.fromEntries(kopf.map((k, i) => [k, z[i]])); if (x.Type === 'Dup' || !x.RA) continue;
      const wert = k => x[k] ? +x[k] : null, e = { name: x.Name, art: x.Type, ra: grad(x.RA) * 15, dec: grad(x.Dec), v: wert('V-Mag'), b: wert('B-Mag'), groesse: wert('MajAx') };
      katalog.set(x.Name.replace(/^(NGC|IC)0+/, '$1'), e); if (x.M) messier.set('M' + +x.M, e);
    }
  }
}
const suche = id => messier.get(id) || katalog.get(id);
const R = Math.PI / 180;
// Abstand in Bogenminuten
const abstand = (a, b) => 120 / R * Math.asin(Math.sqrt(Math.sin((a.dec - b.dec) * R / 2) ** 2 + Math.cos(a.dec * R) * Math.cos(b.dec * R) * Math.sin((a.ra - b.ra) * R / 2) ** 2));
// Alle Abweichungen sammeln, damit man sie auf einen Blick sieht
const keine = l => expect(l, l.join('\n')).toEqual([]);

test.describe('Abgleich mit dem Katalog', () => {
  test.beforeAll(ladeKatalog);
  const eintrag = o => suche(ANDERER_NAME[o.id] || o.id);
  const himmel = OBJEKTE.filter(o => !istStern(o) && !OHNE_KATALOG[o.id]);

  test('Jedes Objekt steht im Katalog', () => {
    keine(himmel.filter(o => !eintrag(o)).map(o => `${o.id} steht nicht in OpenNGC. Stimmt die Kennung? Sonst mit Grund unter OHNE_KATALOG eintragen.`));
  });

  test('Positionen stimmen', () => {
    const l = [];
    for (const o of himmel) {
      if (MITTE[o.id]) { for (const n of MITTE[o.id]) { const d = abstand(o, suche(n)); if (d > 20) l.push(`${o.id}: ${n} liegt ${d.toFixed(1)}′ neben dem Ziel und damit außerhalb des Bildfelds`); } continue; }
      const k = eintrag(o); if (!k) continue;
      // Kompakte Objekte haben eine klare Mitte. Bei Haufen und großen Nebeln unterscheiden sich die Kataloge etwas.
      const genau = /Galaxie$|Kugel|Planetarisch|Supernova/.test(o.art), grenze = genau ? 1.5 : Math.max(5, (HINTER[o.id]?.[0]?.[0] || 0) / 10), d = abstand(o, k);
      if (d > grenze) l.push(`${o.id}: ${d.toFixed(1)}′ neben der Position im Katalog (${k.ra.toFixed(2)}, ${k.dec.toFixed(2)}), erlaubt sind ${grenze}′`);
    }
    keine(l);
  });

  test('Helligkeiten stimmen', () => {
    const l = [];
    for (const o of himmel) {
      if (o.id in HELLIGKEIT) { if (o.mag !== HELLIGKEIT[o.id]) l.push(`${o.id}: ${o.mag} mag, als geprüft eingetragen ist ${HELLIGKEIT[o.id]}`); continue; }
      const k = eintrag(o), m = k && (k.v ?? k.b); if (m == null) continue;
      if (!(Math.abs(o.mag - m) <= 0.8)) l.push(`${o.id}: ${o.mag} mag, im Katalog ${m}`);
    }
    keine(l);
  });

  test('Größen passen in etwa', () => {
    const l = [];
    for (const o of himmel) {
      const k = eintrag(o), g = HINTER[o.id]?.[0]; if (!k?.groesse || !Array.isArray(g) || GROESSE.includes(o.id)) continue;
      // Die Kataloge messen Haufen sehr verschieden. Gefunden werden sollen Zahlendreher und falsche Einheiten.
      const q = g[0] / k.groesse; if (q > 3.5 || q < 1 / 3.5) l.push(`${o.id}: ${g[0]}′, im Katalog ${k.groesse}′`);
    }
    keine(l);
  });

  test('Die Art stimmt', () => {
    keine(himmel.filter(o => eintrag(o) && !ARTEN[o.art]?.includes(eintrag(o).art)).map(o => `${o.id}: „${o.art}“, im Katalog ${eintrag(o).art}`));
  });
});

test('Sterne: Position und Helligkeit passen zum Sternkatalog', () => {
  const l = [];
  for (const o of OBJEKTE.filter(istStern)) {
    let licht = 0;
    for (let i = 0; i < STERNE8.length; i += 4) if (abstand(o, { ra: STERNE8[i] / 1000, dec: STERNE8[i + 1] / 1000 }) < 1.5) licht += 10 ** (-0.4 * STERNE8[i + 2] / 10);
    const m = -2.5 * Math.log10(licht);
    if (!licht) l.push(`${o.id}: an dieser Stelle steht kein Stern`); else if (Math.abs(o.mag - m) > 0.4) l.push(`${o.id}: ${o.mag} mag, im Sternkatalog ${m.toFixed(1)}`);
  }
  keine(l);
});

test('Jedes Objekt ist vollständig und in sich stimmig', () => {
  const l = [], ids = new Set();
  for (const o of OBJEKTE) {
    const f = t => l.push(`${o.id}: ${t}`), h = HINTER[o.id], stern = /stern$|riese$/.test(o.art);
    if (ids.has(o.id)) f('steht doppelt in der Liste'); ids.add(o.id);
    if (!(o.ra >= 0 && o.ra < 360 && o.dec > -39 && o.dec <= 90)) f('Position fehlt oder steigt bei uns nie über den Horizont');
    if (!Number.isFinite(o.mag)) f('Helligkeit fehlt');
    if (!['galaxien', 'nebel', 'haufen'].includes(o.kat)) f('unbekannte Gruppe ' + o.kat);
    if (![0, 1, 2].includes(o.licht) || !(o.reiz >= 1 && o.reiz <= 10) || !['klein', 'mittel', 'hoch'].includes(o.v)) f('licht, reiz oder v ist ungültig');
    if (!o.name || !(o.t?.length > 20)) f('Name oder Beschreibung fehlt');
    if (!h || !h[1] || !(h[2]?.length > 20)) { f('Hintergrund fehlt in hintergrund.js'); continue; }
    if (stern !== !Array.isArray(h[0])) f('Größe passt nicht zur Art: Sterne haben einen Abstand, alles andere Länge und Breite');
    // Der Text „8′ × 6′“ oder „34″ Abstand“ und die Zahlen für die Skizze müssen dasselbe sagen
    const zahlen = o.gr?.match(/\d+(,\d+)?(?=[′″])/g)?.map(x => +x.replace(',', '.')), soll = Array.isArray(h[0]) ? h[0] : [h[0]];
    if (zahlen && !['M65', 'NGC869'].includes(o.id) && Math.abs(zahlen[0] - soll[0]) > Math.max(0.1, soll[0] * 0.1)) f(`Größe als Text „${o.gr}“, für die Skizze ${soll[0]}`);
    if (o.gr?.includes('″') !== (stern && !!h[0]) && o.gr) f('Einheit der Größe passt nicht zur Art');
  }
  for (const id of Object.keys(HINTER)) if (!ids.has(id)) l.push(`${id}: Hintergrund ohne Objekt`);
  keine(l);
});

test('Jedes Sternbild hat alle Texte, und Verweise führen zu etwas', () => {
  const l = [], figuren = new Set(FIGUREN.map(f => f.id)), ids = new Set(OBJEKTE.map(o => o.id));
  for (const id of Object.keys(BILDER)) {
    if (!figuren.has(id)) l.push(`${id}: Linien fehlen`);
    if (!HINTER_BILD[id]) l.push(`${id}: Hintergrund fehlt`);
    if (!BILD_DOBSON[id]) l.push(`${id}: Text zum Teleskop fehlt`);
  }
  for (const [id, nah] of Object.entries(BILD_NAH)) for (const n of nah) if (!ids.has(n)) l.push(`${id}: Nachbarziel ${n} gibt es nicht`);
  for (const id of Object.keys(AUCH || {})) if (!ids.has(id) && !BILDER[id]) l.push(`Weiterer Name für ${id}: Objekt gibt es nicht`);
  keine(l);
});

// Legt die App auf dem Gerät ab, damit sie auch ohne Internet öffnet. Wolken, Sonnenbild und Zähler laufen daran vorbei.
// Bei jeder neuen Version die Nummer hier mit ändern, neue Dateien in die Liste aufnehmen. Ein Test prüft beides.
const VERSION='2.4.4',LAGER='sternenentdecker-'+VERSION,SEITE='./index.html';
const PROGRAMM=['stil.css','astronomy.browser.min.js','daten.js','milchstrasse.js','objekte.js','hintergrund.js','ausfuehrlich.js','rechnen.js','bahnen.js','kalender.js','jupiter.js','mondziele.js','ausruestung.js','app.js','foto.js','filter.js','fotos.js','tagebuch.js','suchen.js','kompass.js','skizzen.js','mond.js','info.js','termine.js','sonne.js','plan.js','blickfeld.js','wolkenkarte.js','abfahren.js','orte.js','geraete.js','bewegung.js','teleskop.js','hilfe.js','melden.js','rundgang.js','stand.js','zurueck.js','sicherung.js','zaehler.js','offline.js'];
// Die große Ortsliste kommt erst dazu, wenn man sie einmal gebraucht hat
const DAZU=['sterne8.json','grundkarte.json','bilder/mond.webp','bilder/mondhoehen.webp','manifest.webmanifest','bilder/symbol.svg','bilder/symbol-192.png','schrift/josefin-sans-600.woff2','schrift/nunito-sans-400.woff2','schrift/nunito-sans-600.woff2','schrift/nunito-sans-700.woff2'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 // Kommt noch die Seite der alten Version aus einem Zwischenspeicher, bricht die Einrichtung ab. Der Browser versucht es später wieder.
 const seite=await fetch(SEITE,{cache:'reload'});if(!seite.ok||!(await seite.clone().text()).includes('stil.css?v='+VERSION+'"'))throw Error('Seite und Version passen nicht zusammen');
 const lager=await caches.open(LAGER);await lager.addAll([...PROGRAMM.map(d=>d+'?v='+VERSION),...DAZU].map(u=>new Request(u,{cache:'reload'})));await lager.put(SEITE,seite);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('sternenentdecker-')&&k!==LAGER)await caches.delete(k);await self.clients.claim()})()));
// Die Seite kommt aus dem Netz, damit neue Versionen sofort da sind. Nach vier Sekunden ohne Antwort hilft die abgelegte.
async function seite(anfrage){const netz=fetch(anfrage),ablauf=new Promise(ok=>setTimeout(ok,4000));netz.catch(()=>{});
 const r=await Promise.race([netz.catch(()=>null),ablauf]);if(r?.ok)return r;return await caches.match(SEITE)||netz}
async function datei(anfrage){const da=await caches.match(anfrage);if(da)return da;const r=await fetch(anfrage);if(r.ok&&new URL(anfrage.url).pathname.endsWith('/ortsliste.json')){const k=r.clone();caches.open(LAGER).then(l=>l.put(anfrage,k)).catch(()=>{})}return r}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),wurzel=new URL('./',self.location).pathname;if(e.request.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(wurzel))return;
 if(e.request.mode==='navigate'){if([wurzel,wurzel+'index.html'].includes(u.pathname))e.respondWith(seite(e.request))}else e.respondWith(datei(e.request))});

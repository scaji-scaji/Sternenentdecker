// Ohne Internet nutzbar: sw.js legt die Dateien der App auf dem Gerät ab. Hier wird es angemeldet und unter „Einrichten“ der Stand gezeigt.
{
const $=i=>document.getElementById(i),zeige=t=>{$('offlineStand').textContent=t};
if('serviceWorker'in navigator&&window.isSecureContext){zeige('Die App wird gerade auf diesem Gerät abgelegt.');
 const fertig=()=>zeige('Bereit: Die App öffnet auf diesem Gerät auch ohne Internet.');
 navigator.serviceWorker.ready.then(fertig);
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const n=r.installing;if(n&&!r.active)n.addEventListener('statechange',()=>{if(n.state==='redundant')zeige('Das hat noch nicht geklappt. Öffne die App später noch einmal mit Empfang.')})}).catch(()=>zeige('Das hat noch nicht geklappt. Öffne die App später noch einmal mit Empfang.'));
}else zeige('Dein Browser kann die App nicht ohne Internet öffnen.');
}

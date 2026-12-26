// Kompass in der Infobox: Ein Pfeil zeigt, wohin man sich für das Objekt drehen muss. Oben auf der Rose ist die Richtung, in die das Handy zeigt.
// Der Sensor läuft nur, solange die Infobox offen ist. Ohne Sensor bleiben Himmelsrichtung und Höhe als Text stehen.
{
const $=i=>document.getElementById(i),dlg=$('infobox'),EREIGNISSE=['deviceorientationabsolute','deviceorientation'];
const STIMMT=5,DANEBEN=9,STEIL=80;// Grad
// Das iPhone gibt den Kompass erst nach einem Tipp auf einen Knopf frei. Andere Browser kennen die Abfrage auch, liefern aber meist ohne sie.
// Deshalb erscheint der Knopf erst, wenn von selbst nichts ankommt.
const fragbar=typeof window.DeviceOrientationEvent?.requestPermission==='function',mobil=matchMedia('(pointer:coarse)').matches&&'DeviceOrientationEvent'in window;
let gefragt=false,stumm=false,ziel=null,kurs=null,absolut=false,versatzNord=null,da=false,bildNr=0,uhrNr=0,warteNr=0;
const diff=(a,b)=>((a-b)%360+540)%360-180;

// Wo steht das Objekt? Ist es gerade zu sehen, gilt der Augenblick, sonst die beste Zeit der gewählten Nacht.
function finde(o,n,r){if(!r)return null;const t=Date.now(),jetzt=n===0&&r.zeiten.some(q=>t>=q[0]&&t<=q[1]);
 if(!jetzt)return r.best.t<t?null:{az:r.best.az,h:r.best.alt,wann:(n?datum(r.best.t)+', ':'um ')+uhr(r.best.t)+' Uhr'};
 const[az,h]=hor(matrix(t),o.v3||koerper(o.koerper,t));return{az,h,wann:'jetzt'}}

const P=(a,r)=>(Math.sin(a*RAD)*r).toFixed(1)+' '+(-Math.cos(a*RAD)*r).toFixed(1);
const ROSE='<svg viewBox="-58 -58 116 116" aria-hidden="true"><circle r="50" fill="var(--feld)" stroke="var(--linie)" stroke-width="1.5"/><g id="kRose">'
 +Array.from({length:24},(_,i)=>i%6?`<path d="M${P(i*15,47)}L${P(i*15,i%3?44:41)}"/>`:'').join('')+['N','O','S','W'].map((b,i)=>`<g transform="translate(${P(i*90,39)})"><text>${b}</text></g>`).join('')
 +'</g><path d="M-5.5 -57L5.5 -57L0 -48Z" fill="var(--ink)"/><path id="kPfeil" d="M0 -29L11 -9L3.5 -12L3.5 20L-3.5 20L-3.5 -12L-11 -9Z"/></svg>';
function block(o,n,r){const x=finde(o,n,r);ziel=x&&{o,n,r,...x};if(!x)return'';
 return`<div id="kompass" class="${mobil&&!stumm?'':'ohne'}">${ROSE}<div><b id="kRichtung"></b><span id="kHoehe"></span><span id="kWeg"></span><button type="button" id="kAn" hidden>Kompass einschalten</button></div></div>`}
function schreibe(){$('kRichtung').textContent=richtung(ziel.az);$('kHoehe').textContent=Math.round(ziel.h)+'° hoch, '+ziel.wann}

// ---- Sensor ----
function lage(e){if(e.alpha==null||e.beta==null||e.gamma==null||!ziel)return;const abs=e.type==='deviceorientationabsolute'||e.absolute===true;if(absolut&&!abs)return;
 if(abs&&!absolut){absolut=true;kurs=null}if(!abs){const neu=Bewegung.peile(e,versatzNord);if(versatzNord==null)kurs=null;versatzNord=neu}
 if(!abs&&versatzNord==null){if(Number.isFinite(e.webkitCompassHeading)){$('kAn').hidden=true;$('kWeg').textContent='Halte das Handy kurz flach.'}return}
 // Flach gehalten zählt die Oberkante, aufrecht die Rückseite. Dazwischen zeigen beide in dieselbe Richtung.
 const{c,ob}=Bewegung.achsen(e.alpha-(versatzNord??0),e.beta,e.gamma,screen.orientation?.angle??0),x=c[0]+(c[2]<0?ob[0]:0),y=c[1]+(c[2]<0?ob[1]:0);if(Math.hypot(x,y)<.15)return;
 const neu=Math.atan2(x,y)/RAD+Bewegung.missweisung(platz.lat,platz.lon);if(kurs==null)kurs=neu;else{const d=diff(neu,kurs);kurs+=d*Math.min(1,.12+Math.abs(d)/60)}
 clearTimeout(warteNr);stumm=false;$('kAn').hidden=true;$('kompass').classList.remove('ohne');bildNr||=requestAnimationFrame(zeichne)}
function zeichne(){bildNr=0;if(!ziel||kurs==null||!$('kompass'))return;const d=diff(ziel.az,kurs),weit=Math.abs(d);da=weit<(da?DANEBEN:STIMMT);
 $('kRose').setAttribute('transform',`rotate(${(-kurs).toFixed(1)})`);for(const t of $('kRose').querySelectorAll('text'))t.setAttribute('transform',`rotate(${kurs.toFixed(1)})`);
 $('kPfeil').setAttribute('transform',`rotate(${d.toFixed(1)})`);const k=$('kompass'),steil=ziel.h>STEIL;k.classList.add('laeuft');k.classList.toggle('da',da&&!steil);k.classList.toggle('steil',steil);
 const text=steil?'Fast genau über dir':da?'Richtung stimmt':weit>165?'Dreh dich um':'Noch '+Math.max(5,Math.round(weit/5)*5)+'° nach '+(d>0?'rechts':'links');if($('kWeg').textContent!==text)$('kWeg').textContent=text}

function lausche(){for(const n of EREIGNISSE)addEventListener(n,lage);clearTimeout(warteNr);warteNr=setTimeout(nichts,gefragt?2500:1000)}
// Es kommt nichts Brauchbares an: erst nach der Erlaubnis fragen, sonst verschwindet die leere Rose
function nichts(){if(kurs!=null||versatzNord!=null||!$('kompass')||$('kWeg').textContent)return;if(fragbar&&!gefragt){$('kAn').hidden=false;return}
 stumm=true;$('kompass').classList.add('ohne')}
function stopp(){for(const n of EREIGNISSE)removeEventListener(n,lage);clearTimeout(warteNr);clearInterval(uhrNr);cancelAnimationFrame(bildNr);bildNr=0;ziel=null;kurs=versatzNord=null;absolut=da=false}
// Nach jedem Aufbau der Infobox aufrufen, block() hat das Ziel dann schon gesetzt
function starte(){const z=ziel;stopp();ziel=z;if(!z)return;schreibe();if(mobil)lausche();
 uhrNr=setInterval(()=>{const x=finde(ziel.o,ziel.n,ziel.r);if(!x)return;Object.assign(ziel,x);schreibe();if(kurs!=null)zeichne()},20000);
 const an=$('kAn');an.onclick=async()=>{let ok=false;try{ok=await DeviceOrientationEvent.requestPermission()==='granted'}catch{}
  if(!an.isConnected||!ziel)return;an.hidden=true;gefragt=true;if(ok)lausche();else{stumm=true;$('kompass').classList.add('ohne');$('kWeg').textContent='Der Kompass ist gesperrt. Schließe die Seite ganz und öffne sie neu, dann kannst du ihn erlauben.'}}}
dlg.addEventListener('close',()=>{if(!dlg.open)stopp()});
window.Kompass={block,starte};
}

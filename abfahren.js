// Dachkante abfahren: Das Kamerabild zeigt, worauf das Fadenkreuz steht, die Lagesensoren messen Richtung und Höhe.
// Die Höhe kommt aus der Schwerkraft, die Himmelsrichtung wie bei „Handy folgen“ aus dem Kompass und dem Drehsensor.
{
const $=i=>document.getElementById(i),dlg=$('abfahren'),video=$('kVideo'),bild=$('kLinie');
// Zustände: start (Sensoren und Kamera), flach (Kompass abgleichen), bereit, laeuft, pause, fehler
let zustand='zu',kontur=[],alt=null,letzter=null,fotos=[],strom=null,antwort=null,brauchtFoto=null,schnell=0,lauf=0,zeit=0,geklappt=false;
const TIEF=-8,STEIL=80;// Darunter hängt das Handy herunter, darüber ist die Himmelsrichtung unsicher
const menge=()=>kontur.filter(x=>x!=null).length;
const setz=(z,titel,text)=>{zustand=z;$('kTitel').textContent=titel;$('kText').textContent=text;knoepfe()};
function knoepfe(){const p=$('kPause'),n=menge();p.hidden=!['bereit','laeuft','pause'].includes(zustand);p.textContent={bereit:'Los',laeuft:'Anhalten',pause:'Weiter'}[zustand]||'';p.classList.toggle('haupt',zustand!=='laeuft');$('kFertig').hidden=!n;$('kBalken').hidden=!n;$('kBalken').value=n/PUNKTE*100}
// Brennweite in Bildpunkten: Hauptkamera bei rund 25 mm auf Kleinbild, bezogen auf die Diagonale des Kamerabilds
const brenn=(b,h)=>25/43.27*Math.hypot(b,h);
const enu=(az,h)=>[Math.sin(az*RAD)*Math.cos(h*RAD),Math.cos(az*RAD)*Math.cos(h*RAD),Math.sin(h*RAD)],mal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

async function starte({ort,sichtbar=null,foto=()=>true}={}){const nr=++lauf;schluss(null);kontur=Array(PUNKTE).fill(null);alt=sichtbar;fotos=[];letzter=null;schnell=0;brauchtFoto=foto;geklappt=false;zeit=Date.now();$('kOrt').textContent='';bild.getContext('2d').clearRect(0,0,bild.width,bild.height);
 setz('start','Einen Moment …','Erlaube der App die Kamera, wenn dein Handy danach fragt.');dlg.showModal();const p=new Promise(r=>antwort=r);
 // Erst die Sensoren: Das iPhone verlangt, dass seine Frage direkt auf den Tipp folgt
 if(!await Bewegung.messe(lage,ort)){if(nr===lauf&&dlg.open)dlg.close();return p}
 if(nr!==lauf||!dlg.open)return p;
 let s=null;try{s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}}})}
 catch(x){if(nr===lauf&&dlg.open){Bewegung.stopp();setz('fehler',x?.name==='NotAllowedError'?'Die Kamera ist gesperrt':'Die Kamera lässt sich nicht öffnen',x?.name==='NotAllowedError'?'Erlaube sie in den Einstellungen des Browsers für diese Seite. Du kannst die Höhen auch von Hand eintragen.':'Vielleicht benutzt sie gerade eine andere App. Du kannst die Höhen auch von Hand eintragen.')}return p}
 if(nr!==lauf||!dlg.open){s.getTracks().forEach(t=>t.stop());return p}
 strom=s;video.srcObject=s;video.play().catch(()=>{});zeit=Date.now();setz('flach','Leg das Handy kurz flach auf die Hand','Halte es ruhig, dann findet es die Himmelsrichtung.');return p}

// Jede neue Lage: c zeigt aus der Rückseite heraus, re und ob sind rechts und oben im Bild
function lage({c,re,ob}){if(!strom)return;const az=(Math.atan2(c[0],c[1])/RAD+360)%360,h=Math.asin(Math.max(-1,Math.min(1,c[2])))/RAD;
 if(zustand==='flach'){const k=Bewegung.kompassStand();if(k==='gut'){navigator.vibrate?.(60);setz('bereit','Ziele auf eine Dachkante','Tippe auf „Los“ und dreh dich dann langsam nach rechts. Wo nichts im Weg steht, folgst du dem Horizont.')}
  else if(k==='keine'&&Date.now()-zeit>4000){halt();setz('fehler','Dieses Handy meldet keine Himmelsrichtung','Trage die Höhen bitte von Hand ein.');return}}
 const da=zustand!=='flach'&&zustand!=='start';$('kOrt').textContent=da&&h>TIEF?h>STEIL?'Fast genau über dir':richtung(az)+', '+Math.round(h)+'° hoch':'';
 if(zustand==='laeuft')nimm(az,h);if(zustand==='zu')return;zeichne(c,re,ob,da)}
function nimm(az,h){const t=Date.now();if(h<TIEF||h>STEIL){letzter=null;$('kTitel').textContent=h<TIEF?'Heb das Handy wieder an':'Das ist zu steil';$('kText').textContent=h<TIEF?'Ziele auf die Dachkante, dann geht es weiter.':'Über 80° lässt sich die Richtung nicht messen.';return}
 if(letzter){const d=abstand(az,letzter.az),dt=Math.max(1,t-letzter.t);
  // Nach einer Lücke in den Messwerten nicht quer über den Himmel verbinden
  if(dt>1000&&d>5)letzter=null;else{if(d/dt*1000>45)schnell=t;zieheKontur(kontur,[letzter.az,letzter.h],[az,h])}}
 letzter={az,h,t};knipse(az,h);knoepfe();
 if(menge()===PUNKTE){navigator.vibrate?.([80,60,80]);fertig();return}
 const l=luecke(az);$('kTitel').textContent=t-schnell<1200?'Etwas langsamer':l<6?'Folge der Dachkante':'Noch '+Math.round(l)+'° nach rechts bis zur Lücke';$('kText').textContent=l<6?'Danebengeraten? Fahr einfach ein Stück zurück.':'Dort fehlt noch ein Stück.'}
// Wie weit ist es nach rechts bis zur nächsten Stelle, die noch fehlt?
function luecke(az){const a=Math.ceil(az/STUFE);for(let q=0;q<PUNKTE;q++)if(kontur[(a+q)%PUNKTE]==null)return q*STUFE;return 0}
// In jeder der acht Himmelsrichtungen ein Foto. auge: Lage der Augenhöhe im Bild, sie liegt oft unter dem Bildrand
function knipse(az,h){const i=Math.round(az/45)%8,b=video.videoWidth,k=video.videoHeight;if(!b||abstand(az,i*45)>2||fotos.some(f=>f.i===i)||!brauchtFoto(i))return;
 const f={i,auge:.5+Math.tan(h*RAD)*brenn(b,k)/k,blob:null};fotos.push(f);const l=document.createElement('canvas');l.width=b;l.height=k;l.getContext('2d').drawImage(video,0,0);f.da=new Promise(r=>l.toBlob(x=>{f.blob=x;r()},'image/jpeg',.85))}

function zeichne(c,re,ob,da){const W=dlg.clientWidth,H=dlg.clientHeight,q=Math.min(2,devicePixelRatio||1);if(bild.width!==Math.round(W*q)||bild.height!==Math.round(H*q)){bild.width=Math.round(W*q);bild.height=Math.round(H*q)}
 const x=bild.getContext('2d'),stil=getComputedStyle(document.documentElement),akz=stil.getPropertyValue('--akzent'),b=video.videoWidth||3,h=video.videoHeight||4,f=brenn(b,h)*Math.max(W/b,H/h);x.setTransform(q,0,0,q,0,0);x.clearRect(0,0,W,H);if(!da)return;
 const linie=(k,farbe,dick,strich)=>{x.beginPath();let vor=false;for(let j=0;j<=PUNKTE;j++){const y=k[j%PUNKTE],v=y==null?null:enu(j*STUFE,y),t=v?mal(v,c):0;if(t<.3){vor=false;continue}const p=[W/2+mal(v,re)/t*f,H/2-mal(v,ob)/t*f];vor?x.lineTo(...p):x.moveTo(...p);vor=true}x.strokeStyle=farbe;x.lineWidth=dick;x.lineJoin='round';x.setLineDash(strich);x.stroke();x.setLineDash([])};
 if(alt)linie(alt,'rgba(255,255,255,.75)',2,[6,6]);linie(kontur,akz,4,[]);
 x.beginPath();x.arc(W/2,H/2,20,0,7);for(const[a,e]of[[1,0],[-1,0],[0,1],[0,-1]]){x.moveTo(W/2+a*8,H/2+e*8);x.lineTo(W/2+a*34,H/2+e*34)}x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=5;x.stroke();x.strokeStyle=zustand==='laeuft'?akz:'#fff';x.lineWidth=2.5;x.stroke()}

function halt(){strom?.getTracks().forEach(t=>t.stop());strom=null;video.srcObject=null;Bewegung.stopp()}
function schluss(r){const a=antwort;antwort=null;zustand='zu';halt();a?.(r)}
async function fertig(){if(geklappt||!menge())return;geklappt=true;zustand='zu';const l=fotos;await Promise.all(l.map(f=>f.da));const r={kontur,fotos:l.filter(f=>f.blob)};schluss(r);dlg.close()}
function pausiere(){letzter=null;setz('pause','Angehalten','Ziele wieder auf die Kante und tippe auf „Weiter“.')}
$('kPause').onclick=()=>{if(zustand==='laeuft'){pausiere();return}letzter=null;setz('laeuft','Folge der Dachkante','Danebengeraten? Fahr einfach ein Stück zurück.')};
$('kFertig').onclick=fertig;$('kZu').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>{if(!dlg.open)schluss(null)});
// Nach einer Unterbrechung ist die Himmelsrichtung verloren und muss neu abgeglichen werden
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['bereit','laeuft','pause'].includes(zustand)){letzter=null;zeit=Date.now();setz('flach','Leg das Handy noch einmal flach auf die Hand','Nach der Pause muss es die Himmelsrichtung neu finden. Dein Stand bleibt erhalten.')}});
window.Abfahren={starte};
}

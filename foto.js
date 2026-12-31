// Fotografieren: ob sich ein Ziel mit der eingetragenen Kamera lohnt, welcher Ausschnitt ins Bild passt und womit man anfängt.
// Ohne Kamera und Objektiv zeigt die App nichts davon. Gerechnet wird ohne Nachführung, also mit einem festen Stativ.
{
const {esc}=App;
const kamera=()=>geraet.kameras.find(k=>k.id===geraet.aktivKamera)||geraet.kameras[0]||null,an=()=>!!kamera()&&geraet.objektive.length>0;
const breite=k=>SENSOR[k.sensor][1],hoehe=k=>SENSOR[k.sensor][2],pixel=k=>Math.sqrt(breite(k)*hoehe(k)/k.mp);// Pixelabstand in Mikrometern
// NPF-Regel: So viele Sekunden bleiben Sterne Punkte. Gilt am Himmelsäquator, näher am Pol ginge etwas mehr.
const npf=(k,f,n)=>(35*n+30*pixel(k))/f;
const winkelfeld=(k,f)=>[breite(k),hoehe(k)].map(s=>2*Math.atan(s/2/f)/RAD);
const minuten=(k,f)=>Math.min(...winkelfeld(k,f))*60;// kurze Bildseite in Bogenminuten
const punkte=(k,f)=>f*Math.tan(RAD/60)/pixel(k)*1000;// Bildpunkte je Bogenminute
// Alle Einstellungen [Brennweite, Blende]: bei einem Zoom das kurze und das lange Ende
const enden=()=>geraet.objektive.flatMap(o=>o.bis?[[o.f,o.n],[o.bis,o.nbis??o.n]]:[[o.f,o.n]]);
const dauer=s=>s>=3?Math.floor(s)+' Sekunden':s>=2?'1 bis 2 Sekunden':s>=1?'1 Sekunde':'1/'+Math.round(1/s)+' Sekunde',kurz=s=>dauer(s).replace(/ Sekunden?$/,' s').replace(' bis ','–');
const STUFEN=[1,2,4,8,15,30,60,80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000],stufe=s=>s>=1?Math.floor(s):1/STUFEN.reduce((a,b)=>Math.abs(Math.log(b*s))<Math.abs(Math.log(a*s))?b:a);

// Was von einem Ziel auf dem Bild zu erwarten ist
const ERWARTE={M42:'Der helle Kern und die rötliche Farbe kommen heraus, die schwachen Ausläufer kaum.',M31:'Der helle Kern und ein Oval ringsum werden sichtbar, die Spiralarme eher nicht.',M8:'Bei klarem Blick tief nach Süden erscheint ein rötlicher Fleck.',
 M45:'Die hellen Sterne funkeln weiß bis bläulich. Die blauen Nebel darum bleiben meist unsichtbar.',NGC869:'Beide Haufen stehen nebeneinander im Bild, dazu viele Sterne der Milchstraße.',M44:'Ein lockerer Haufen aus vielen hellen Sternen, dazwischen einige orange.',
 M35:'Der Haufen steht als dichtes Sternfeld im Bild.',M37:'Ein dichtes Häufchen aus vielen feinen Sternen.',M11:'Ein dichtes Häufchen aus vielen feinen Sternen.',M41:'Ein heller Haufen. Er steht tief, warte auf klare Luft.',M34:'Eine lockere Gruppe heller Sterne.',M39:'Ein lockeres Dreieck aus hellen Sternen.',Cr399:'Die Kleiderbügel-Form ist auf dem Bild sofort zu erkennen.',
 M47:'Ein grober, heller Haufen. Der blassere M46 steht gut ein Grad daneben.',M46:'Ein blasses Sternfeld, der hellere M47 steht gut ein Grad daneben.',M48:'Eine lockere, eher blasse Sterngruppe.',M24:'Eine helle, dicht mit Sternen gefüllte Wolke der Milchstraße. Sie steht tief im Süden.',
 M25:'Ein lockerer Haufen vor der Milchstraße, tief im Süden.',M23:'Ein blasser Haufen vor der Milchstraße, tief im Süden.'};
const punkt=sie=>`Mit deinen Objektiven bleibt ${sie?'sie':'er'} ein Lichtpunkt. Schau ${sie?'sie':'ihn'} lieber im Teleskop an.`;
const erwarte=o=>ERWARTE[o.id]||(/Kugel/.test(o.art)?'Er erscheint als kleiner, runder Lichtfleck.':/haufen|muster/i.test(o.art)?'Die Sterne stehen als kleine Gruppe im Bild.':o.kat==='galaxien'?'Vor allem der helle Kern wird sichtbar.':'Der hellste Teil des Nebels wird sichtbar.');

// Blick der Kamera auf eine Stelle am Himmel, oben ist zum Zenit. Liefert Abstände von der Bildmitte in Vielfachen der Brennweite.
function blick(ziel,m){const e=([az,alt])=>[Math.cos(alt*RAD)*Math.sin(az*RAD),Math.cos(alt*RAD)*Math.cos(az*RAD),Math.sin(alt*RAD)],[az,alt]=ziel,c=e(ziel),r=[Math.cos(az*RAD),-Math.sin(az*RAD),0],u=[-Math.sin(alt*RAD)*Math.sin(az*RAD),-Math.sin(alt*RAD)*Math.cos(az*RAD),Math.cos(alt*RAD)],p=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 return v=>{const q=e(hor(m,v)),z=p(q,c);return z>.2?[p(q,r)/z,p(q,u)/z]:null}}
const figur=id=>FIGUREN.find(f=>f.id===id),ort=(o,t)=>o.v3||norm(koerper(o.koerper,t));
// Passt das Sternbild ins Bild? anteil 1 heißt gerade so. Gewählt wird quer oder hochkant, was besser passt.
function lageImBild(o,t,k,f){const m=matrix(t),l=figur(o.id).l.flat().map(c=>vek(...c)).map(blick(hor(m,o.v3),m)).filter(Boolean),xs=l.map(p=>p[0]),ys=l.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),B=breite(k)/f,H=hoehe(k)/f,quer=Math.max((b-a)/B,(d-c)/H),hoch=Math.max((b-a)/H,(d-c)/B);
 return{hoch:hoch<quer,anteil:Math.min(quer,hoch),mx:(a+b)/2,my:(c+d)/2}}

// Ergebnis: note 'gut' | 'geht' | 'nein', satz, und außer bei 'nein' Brennweite f, Blende n, Zeit s, iso, bilder
function plan(o,t){if(!an()||o===SONNE)return null;const k=kamera(),alle=enden(),nein=satz=>({note:'nein',satz});
 const[lang,nLang]=alle.reduce((a,b)=>b[0]>a[0]||b[0]===a[0]&&b[1]<a[1]?b:a);
 if(o.bild){const l=alle.map(([f,n])=>({f,n,lage:lageImBild(o,t,k,f)})),passt=l.filter(x=>x.lage.anteil<=.95),x=passt.length?passt.reduce((a,b)=>b.n<a.n||b.n===a.n&&b.f>a.f?b:a):l.reduce((a,b)=>b.f<a.f||b.f===a.f&&b.n<a.n?b:a);
  if(x.lage.anteil>1.6)return nein('Das Sternbild ist für deine Objektive zu groß. Dafür brauchst du eine kürzere Brennweite.');
  const n=Math.max(2,x.n),s=stufe(npf(k,x.f,n));return{note:passt.length?'gut':'geht',satz:passt.length?'Das ganze Sternbild passt '+(x.lage.hoch?'hochkant':'quer')+' ins Bild.':x.lage.anteil<=1?'Das Sternbild füllt das Bild '+(x.lage.hoch?'hochkant':'quer')+' fast ganz aus, richte die Kamera genau aus.':'Das Sternbild ist etwas größer als das Bild, du bekommst nur einen Teil davon.',f:x.f,n,s,iso:1600,bilder:'20 bis 30, später überlagern',lage:x.lage}}
 const g=Infobox.groesse(o,t)?.[0]||0;
 if(o.id==='Moon'){const px=Math.round(g*punkte(k,lang)/10)*10,h=A.Illumination('Moon',A.MakeTime(new Date(t))).phase_fraction,n=Math.max(8,nLang);
  if(px<150)return nein('Er wird nur rund '+px+' Bildpunkte groß. Für Einzelheiten brauchst du mehr Brennweite.');
  // Faustregel für den Vollmond: Blende 11 und als Zeit 1/ISO. Bei schmalerem Mond ist die Fläche dunkler, deshalb länger.
  const regel=h>.9?11:h>.65?8:h>.3?5.6:4;return{note:'gut',satz:'Er wird rund '+px+' Bildpunkte groß. '+(h>.97?'Bei Vollmond siehst du die dunklen Meere und helle Strahlen, aber kaum Krater.':px<300?'Die dunklen Meere sind zu erkennen, Krater kaum.':'Die dunklen Meere und große Krater sind zu erkennen.'),f:lang,n,s:stufe(1/200*(n/regel)**2),iso:200,bilder:'einige, das schärfste behalten'}}
 if(o.id==='Jupiter')return punkte(k,lang)<6?nein(punkt()):{note:'geht',satz:'Er bleibt ein heller Punkt, daneben erscheinen seine großen Monde. Wolkenbänder zeigt nur das Teleskop.',f:lang,n:nLang,s:stufe(Math.min(1,npf(k,lang,nLang)/2)),iso:800,bilder:'einige, das schärfste behalten'};
 if(o.koerper)return nein(punkt(o.id==='Venus'));
 if(/stern$/.test(o.art))return nein('Die Sterne stehen für deine Objektive zu dicht beieinander. Im Teleskop siehst du sie getrennt.');
 if(/riese$/.test(o.art))return nein('Auf dem Foto ist er nur ein Punkt unter vielen. Im Teleskop fällt seine Farbe mehr auf.');
 // Längste Brennweite, bei der noch Platz um das Ziel bleibt
 const l=alle.filter(([f])=>g<=minuten(k,f)*.8),[f,n]=l.length?l.reduce((a,b)=>b[0]>a[0]||b[0]===a[0]&&b[1]<a[1]?b:a):alle.reduce((a,b)=>b[0]<a[0]?b:a);
 if(g<minuten(k,f)*.08)return nein('Zu klein für deine Objektive. Im Teleskop siehst du mehr davon.');
 if(o.licht===2||o.mag>6)return nein('Zu blass für kurze Belichtungen. Dafür müsste die Kamera minutenlang den Sternen folgen.');
 return{note:o.licht===0?'gut':'geht',satz:erwarte(o),f,n,s:stufe(npf(k,f,n)),iso:3200,bilder:'100 oder mehr, später überlagern'}}

// Lage der langen Achse, von Norden über Osten gemessen (OpenNGC). Was hier fehlt, wird rund gezeichnet.
const ACHSE={M31:35};
let sterneDa=false;
function ausschnitt(o,t,p){const k=kamera(),m=matrix(t),v0=ort(o,t),P=blick(hor(m,v0),m),q=p.lage||{hoch:false,mx:0,my:0},[bs,hs]=(q.hoch?[hoehe(k),breite(k)]:[breite(k),hoehe(k)]).map(x=>x/p.f),b=q.hoch?165:260,sk=b/bs,h=hs*sk,xy=v=>{const e=P(v);return e&&[(e[0]-q.mx)*sk+b/2,h/2-(e[1]-q.my)*sk]},M=xy(v0),bm=RAD/60*sk;
 // So weit ist Norden im Bild gegen oben gedreht
 const N=xy(norm(v0.map((x,i)=>x+(i===2?.003:0)))),nord=Math.atan2(N[0]-M[0],M[1]-N[1])/RAD,fein=p.f>=60&&sterneDa,grenze=fein?8:6;
 const sterne=fein?Suchen.imUmkreis(v0,Math.min(40,Math.atan(Math.hypot(bs,hs)/2)/RAD+1),grenze):STERNE.map(s=>[vek(s[0],s[1]),s[2]]);let g='';
 if(o.bild)g+=figur(o.id).l.map(l=>`<polyline points="${l.map(c=>xy(vek(...c))).filter(Boolean).map(c=>c.map(x=>x.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--leise)" opacity=".55"/>`).join('');
 else if(['nebel','galaxien'].includes(o.kat)||o.id==='M24'){const[x,y]=Infobox.groesse(o,t),a=ACHSE[o.id],[l,s]=(a==null?[Math.sqrt(x*y),Math.sqrt(x*y)]:[x,y]).map(w=>w/2*bm);
  g+=`<defs><radialGradient id="fotoLicht"><stop offset="0" stop-color="var(--mond)" stop-opacity=".85"/><stop offset=".3" stop-color="var(--akzent)" stop-opacity=".4"/><stop offset="1" stop-color="var(--akzent)" stop-opacity="0"/></radialGradient></defs><ellipse cx="${M[0].toFixed(1)}" cy="${M[1].toFixed(1)}" rx="${s.toFixed(1)}" ry="${l.toFixed(1)}" transform="rotate(${(nord-(a||0)).toFixed(1)} ${M[0].toFixed(1)} ${M[1].toFixed(1)})" fill="url(#fotoLicht)"/>`}
 if(o.id==='Moon'){// Mond.skizze zeichnet für ein Teleskop mit Zenitspiegel seitenverkehrt, die Kamera spiegelt nicht
  g+=`<g transform="translate(${M[0].toFixed(1)} ${M[1].toFixed(1)}) rotate(${nord.toFixed(1)}) scale(-1 1)">${Mond.skizze(t,Infobox.groesse(o,t)[0]/2*bm,{typ:'refraktor'},'')}</g>`}
 else for(const[v,mag]of sterne){if(mag>grenze)continue;const c=xy(v);if(c&&c[0]>-3&&c[1]>-3&&c[0]<b+3&&c[1]<h+3)g+=`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.max(.5,(grenze+1-mag)*.4).toFixed(2)}" fill="var(--ink)"/>`}
 if(o.id==='Jupiter')g+=`<g transform="translate(${M[0].toFixed(1)} ${M[1].toFixed(1)}) rotate(${nord.toFixed(1)})">${monde(t).map(([x,y])=>`<circle cx="${(-x*sk).toFixed(1)}" cy="${(-y*sk).toFixed(1)}" r=".8" fill="var(--ink)"/>`).join('')}<circle r="2" fill="var(--mond)"/></g>`;
 const feld=winkelfeld(k,p.f);if(q.hoch)feld.reverse();
 return`<figure class="foto"><svg viewBox="-1.5 -1.5 ${b+3} ${(h+3).toFixed(1)}" style="max-width:${b}px" role="img" aria-label="Bildausschnitt mit ${zahl(p.f)} mm Brennweite"><rect x="-.75" y="-.75" width="${b+1.5}" height="${(h+1.5).toFixed(1)}" rx="3" fill="#02080b" stroke="var(--leise)" stroke-width="1.5"/><svg width="${b}" height="${h.toFixed(1)}">${g}</svg></svg><figcaption>Bildausschnitt mit ${zahl(p.f)} mm: ${feld.map(w=>zahl(w,w<10?1:0)).join('° × ')}°</figcaption></figure>`}
// Jupiters Monde: Abstand nach Osten und Norden in Radiant
function monde(t){const j=A.GeoVector('Jupiter',A.MakeTime(new Date(t)),true),d=Math.hypot(j.x,j.y,j.z),J=[j.x/d,j.y/d,j.z/d],O=norm([-J[1],J[0],0]),N=[J[1]*O[2]-J[2]*O[1],J[2]*O[0]-J[0]*O[2],J[0]*O[1]-J[1]*O[0]],l=A.JupiterMoons(A.MakeTime(new Date(t-d*499005)));
 return[l.io,l.europa,l.ganymede,l.callisto].map(s=>[O,N].map(a=>(s.x*a[0]+s.y*a[1]+s.z*a[2])/d))}

const WORT={gut:'lohnt sich',geht:'geht',nein:'lohnt kaum'},FRAGE='Wie stelle ich scharf und löse aus?';
const wackelt=p=>p.f*36/breite(kamera())>=135&&geraet.stative.some(s=>s.art==='klein')&&!geraet.stative.some(s=>s.art==='fest');
// Die Zeile „Fotografieren“ in der Infobox, leer ohne Kamera. Der Ausschnitt wird erst beim Aufklappen gezeichnet.
function block(o,t){const p=plan(o,t);if(!p)return'';
 return`<details id="infoFoto"><summary><b>Fotografieren</b><span class="r">${WORT[p.note]}${p.f?', '+zahl(p.f)+' mm':''}</span></summary>${p.f?'<div id="fotoBild"></div>':''}<p>${esc(p.satz)}</p>${p.f?`<dl><dt>Belichtung</dt><dd>${dauer(p.s)}</dd><dt>Blende</dt><dd>f/${zahl(p.n)}</dd><dt>ISO</dt><dd>${p.iso}</dd><dt>Bilder</dt><dd>${p.bilder}</dd></dl>${wackelt(p)?`<p class="klein">Dein kleines Stativ wackelt bei ${zahl(p.f)} mm leicht. Stell es auf festen Boden und löse ${kamera().ausloesen==='app'?'aus der Ferne':'mit dem Selbstauslöser'} aus.</p>`:''}<button type="button" class="link" data-hilfe="fragen" data-frage="${FRAGE}">So stellst du scharf und löst aus</button>`:''}</details>`}
function starte(o,t){const d=document.getElementById('infoFoto'),bild=document.getElementById('fotoBild');if(!bild)return;const p=plan(o,t);
 d.ontoggle=async()=>{if(!d.open||bild.firstChild)return;const male=()=>bild.innerHTML=ausschnitt(o,t,p);male();if(p.f<60||o.id==='Moon'||sterneDa)return;try{await Suchen.holeSterne();sterneDa=true;if(bild.isConnected)male()}catch{}}}
window.Foto={an,kamera,plan,block,starte,npf,winkelfeld,lohnt:(o,t)=>{const p=plan(o,t);return!!p&&p.note!=='nein'},kurz:(o,t)=>{const p=plan(o,t);return p?.f?'Foto: '+zahl(p.f)+' mm, '+kurz(p.s):''}};
}

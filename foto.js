// Fotografieren: ob sich ein Ziel mit der eingetragenen Kamera lohnt, welcher Ausschnitt ins Bild passt und womit man anfängt.
// Ohne Kamera mit Objektiv und ohne Smart-Teleskop zeigt die App nichts davon. Ohne Nachführung gilt ein festes Stativ.
{
const {esc}=App;
const kamera=()=>geraet.kameras.find(k=>k.id===geraet.aktivKamera)||geraet.kameras[0]||null,mitKamera=()=>!!kamera()&&geraet.objektive.length>0,an=()=>mitKamera()||geraet.smart.length>0,nachfuehrung=()=>geraet.nachfuehrung[0]||null;
// k ist eine Kamera aus der Ausrüstung oder ein Eintrag aus SMART mit eigenem Sensor
const breite=k=>k.b??SENSOR[k.sensor][1],hoehe=k=>k.h??SENSOR[k.sensor][2],pixel=k=>Math.sqrt(breite(k)*hoehe(k)/k.mp);// Pixelabstand in Mikrometern
// NPF-Regel: So viele Sekunden bleiben Sterne Punkte. Gilt am Himmelsäquator, näher am Pol ginge etwas mehr.
const npf=(k,f,n)=>(35*n+30*pixel(k))/f;
const winkelfeld=(k,f)=>[breite(k),hoehe(k)].map(s=>2*Math.atan(s/2/f)/RAD);
const minuten=(k,f)=>Math.min(...winkelfeld(k,f))*60;// kurze Bildseite in Bogenminuten
const punkte=(k,f)=>f*Math.tan(RAD/60)/pixel(k)*1000;// Bildpunkte je Bogenminute
// Alle Einstellungen [Brennweite, Blende]: bei einem Zoom das kurze und das lange Ende
const enden=()=>geraet.objektive.flatMap(o=>o.bis?[[o.f,o.n],[o.bis,o.nbis??o.n]]:[[o.f,o.n]]);
const dauer=s=>s>=60?zahl(s/60)+(s===60?' Minute':' Minuten'):s>=3?Math.floor(s)+' Sekunden':s>=2?'1 bis 2 Sekunden':s>=1?'1 Sekunde':'1/'+Math.round(1/s)+' Sekunde',kurz=s=>dauer(s).replace(/ Sekunden?$/,' s').replace(/ Minuten?$/,' min').replace(' bis ','–');
const STUFEN=[1,2,4,8,15,30,60,80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000],stufe=s=>s>=1?Math.floor(s):1/STUFEN.reduce((a,b)=>Math.abs(Math.log(b*s))<Math.abs(Math.log(a*s))?b:a);

// Was von einem Ziel auf dem Bild zu erwarten ist
const ERWARTE={M42:'Der helle Kern und die rötliche Farbe kommen heraus, die schwachen Ausläufer kaum.',M31:'Der helle Kern und ein Oval ringsum werden sichtbar, die Spiralarme eher nicht.',M8:'Bei klarem Blick tief nach Süden erscheint ein rötlicher Fleck.',
 M45:'Die hellen Sterne funkeln weiß bis bläulich. Die blauen Nebel darum bleiben meist unsichtbar.',NGC869:'Beide Haufen stehen nebeneinander im Bild, dazu viele Sterne der Milchstraße.',M44:'Ein lockerer Haufen aus vielen hellen Sternen, dazwischen einige orange.',
 M35:'Der Haufen steht als dichtes Sternfeld im Bild.',M37:'Ein dichtes Häufchen aus vielen feinen Sternen.',M11:'Ein dichtes Häufchen aus vielen feinen Sternen.',M41:'Ein heller Haufen. Er steht tief, warte auf klare Luft.',M34:'Eine lockere Gruppe heller Sterne.',M39:'Ein lockeres Dreieck aus hellen Sternen.',Cr399:'Die Kleiderbügel-Form ist auf dem Bild sofort zu erkennen.',
 M47:'Ein grober, heller Haufen. Der blassere M46 steht gut ein Grad daneben.',M46:'Ein blasses Sternfeld, der hellere M47 steht gut ein Grad daneben.',M48:'Eine lockere, eher blasse Sterngruppe.',M24:'Eine helle, dicht mit Sternen gefüllte Wolke der Milchstraße. Sie steht tief im Süden.',
 M25:'Ein lockerer Haufen vor der Milchstraße, tief im Süden.',M23:'Ein blasser Haufen vor der Milchstraße, tief im Süden.'};
// Mit Nachführung oder Smart-Teleskop: Stunden statt Sekunden, deshalb eigene Sätze
const ERWARTE_LANG={M31:'Kern, Staubbänder und der kleine Begleiter M32 werden sichtbar.',M33:'Die Spiralarme mit einigen rosa Nebelflecken werden sichtbar.',M81:'Der helle Kern und zarte Spiralarme werden sichtbar.',M82:'Der schmale Lichtstrich zeigt dunkle Risse in der Mitte.',M51:'Die Spiralarme und die kleine Begleiterin werden sichtbar.',M101:'Die weiten, blassen Spiralarme werden sichtbar.',M104:'Das dunkle Staubband vor dem hellen Kern wird sichtbar.',M64:'Das dunkle Staubband neben dem Kern wird sichtbar.',M65:'M65 und M66 kommen zusammen aufs Bild.',M87:'M87 ist ein rundes Leuchten, ringsum stehen weitere kleine Galaxien.',
 M42:'Die Nebelflügel und die rötliche Farbe kommen heraus. Der Kern wird leicht zu hell, mach auch einige kürzere Aufnahmen.',M8:'Der rote Nebel und das dunkle Band darin werden sichtbar. Er steht tief im Süden.',M17:'Der helle Balken mit dem Haken wird sichtbar. Er steht tief im Süden.',M20:'Ein roter Nebel mit dunklen Bahnen, daneben ein blauer. Er steht tief im Süden.',M1:'Der ovale Nebel zeigt erste rötliche Fasern.',M27:'Die Hantelform wird sichtbar, innen blaugrün und außen rötlich.',M57:'Der Ring mit seinen Farben ist zu erkennen, bleibt aber klein.',M97:'Die runde Scheibe mit den zwei dunklen Augen wird sichtbar.',M78:'Zwei Sterne in einem bläulichen Nebel, daneben dunkle Staubwolken.',
 M45:'Um die hellen Sterne erscheinen zarte blaue Nebel.',M16:'Rund um den Haufen wird der rote Adlernebel sichtbar.',NGC2264:'Rund um den Haufen erscheint zarter roter Nebel.',M36:'M36 steht in der Mitte, M38 gut zwei Grad daneben.',M73:'Eine kleine Gruppe aus vier Sternen, mehr ist dort nicht.'};
// Einzelheiten nennt der Satz nur, wenn das Ziel dafür groß genug abgebildet wird
const erwarteLang=(o,px)=>(px>=80||['M57','M73'].includes(o.id))&&ERWARTE_LANG[o.id]||(/Kugel/.test(o.art)&&(px<150||o.mag>8)?'Er bleibt ein kleiner, runder Lichtfleck mit hellem Kern.':'')||(o.kat==='haufen'&&!/Kugel/.test(o.art)?ERWARTE[o.id]||'Der Haufen hebt sich als Sterngruppe vom Himmel ab.':px<250?'Das Ziel bleibt klein im Bild, '+(/Kugel/.test(o.art)?'am Rand sind aber einzelne Sterne zu erkennen.':o.kat==='nebel'?'Farbe und Umriss sind aber zu erkennen.':'Kern und Umriss sind aber zu erkennen.'):/Kugel/.test(o.art)?'Der Rand löst sich in viele einzelne Sterne auf.':o.kat==='nebel'?'Umriss und Farbe des Nebels werden sichtbar.':'Der helle Kern und das schwächere Leuchten ringsum werden sichtbar.');
// Gesamte Belichtung in Minuten: Haufen kommen schnell, blasse Ziele brauchen lange
const IM_NEBEL=['M45','M16','NGC2264'],gesamt=o=>IM_NEBEL.includes(o.id)?[120,240]:o.id==='M42'?[60,120]:o.kat==='haufen'?[30,60]:[[30,60],[60,120],[120,240]][o.licht],spanne=([a,b])=>b<=60?a+' bis '+b+' Minuten':zahl(a/60)+' bis '+zahl(b/60)+' Stunden';
// Einzelbild mit Nachführung ohne Guiding: je länger die Brennweite, desto eher zeigen sich Fehler. In hellen Orten begrenzt der Himmel.
const nachgefuehrt=f=>Math.min(platz.himmel==='hell'?60:120,nachfuehrung().guiding==='mit'?120:f<=35?120:f<=85?90:f<=200?60:f<=300?30:15);
const punkt=sie=>`Mit deinen Objektiven bleibt ${sie?'sie':'er'} ein Lichtpunkt. Schau ${sie?'sie':'ihn'} lieber im Teleskop an.`;
const erwarte=o=>ERWARTE[o.id]||(/Kugel/.test(o.art)?'Er erscheint als kleiner, runder Lichtfleck.':/haufen|muster/i.test(o.art)?'Die Sterne stehen als kleine Gruppe im Bild.':o.kat==='galaxien'?'Vor allem der helle Kern wird sichtbar.':'Der hellste Teil des Nebels wird sichtbar.');

// Blick der Kamera auf eine Stelle am Himmel, oben ist zum Zenit. Liefert Abstände von der Bildmitte in Vielfachen der Brennweite.
function blick(ziel,m){const e=([az,alt])=>[Math.cos(alt*RAD)*Math.sin(az*RAD),Math.cos(alt*RAD)*Math.cos(az*RAD),Math.sin(alt*RAD)],[az,alt]=ziel,c=e(ziel),r=[Math.cos(az*RAD),-Math.sin(az*RAD),0],u=[-Math.sin(alt*RAD)*Math.sin(az*RAD),-Math.sin(alt*RAD)*Math.cos(az*RAD),Math.cos(alt*RAD)],p=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 return v=>{const q=e(hor(m,v)),z=p(q,c);return z>.2?[p(q,r)/z,p(q,u)/z]:null}}
const figur=id=>FIGUREN.find(f=>f.id===id),ort=(o,t)=>o.v3||norm(koerper(o.koerper,t));
// Passt das Sternbild ins Bild? anteil 1 heißt gerade so. Gewählt wird quer oder hochkant, was besser passt.
function lageImBild(o,t,k,f){const m=matrix(t),l=figur(o.id).l.flat().map(c=>vek(...c)).map(blick(hor(m,o.v3),m)).filter(Boolean),xs=l.map(p=>p[0]),ys=l.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),B=breite(k)/f,H=hoehe(k)/f,quer=Math.max((b-a)/B,(d-c)/H),hoch=Math.max((b-a)/H,(d-c)/B);
 return{hoch:hoch<quer,anteil:Math.min(quer,hoch),mx:(a+b)/2,my:(c+d)/2}}

const DICHT='Auf dem Foto verschmelzen die Sterne fast. Im Teleskop siehst du sie schöner getrennt.',EINZELN='Auf dem Foto ist er nur ein Punkt unter vielen. Im Teleskop fällt seine Farbe mehr auf.',ZU_KLEIN='Zu klein für deine Objektive. Im Teleskop siehst du mehr davon.';
// Ergebnis: note 'gut' | 'geht' | 'nein', satz, und außer bei 'nein' Brennweite f, Blende n, Zeit s, iso, bilder
function kameraPlan(o,t){const k=kamera(),alle=enden(),N=nachfuehrung(),nein=satz=>({note:'nein',satz});
 const[lang,nLang]=alle.reduce((a,b)=>b[0]>a[0]||b[0]===a[0]&&b[1]<a[1]?b:a);
 if(o.bild){const l=alle.map(([f,n])=>({f,n,lage:lageImBild(o,t,k,f)})),passt=l.filter(x=>x.lage.anteil<=.95),x=passt.length?passt.reduce((a,b)=>b.n<a.n||b.n===a.n&&b.f>a.f?b:a):l.reduce((a,b)=>b.f<a.f||b.f===a.f&&b.n<a.n?b:a);
  if(x.lage.anteil>1.6)return nein('Das Sternbild ist für deine Objektive zu groß. Dafür brauchst du eine kürzere Brennweite.');
  const n=Math.max(N?2.8:2,x.n),s=N?nachgefuehrt(x.f):stufe(npf(k,x.f,n));return{note:passt.length?'gut':'geht',satz:passt.length?'Das ganze Sternbild passt '+(x.lage.hoch?'hochkant':'quer')+' ins Bild.':x.lage.anteil<=1?'Das Sternbild füllt das Bild '+(x.lage.hoch?'hochkant':'quer')+' fast ganz aus, richte die Kamera genau aus.':'Das Sternbild ist etwas größer als das Bild, du bekommst nur einen Teil davon.',f:x.f,n,s,iso:N?800:1600,bilder:'20 bis 30, später überlagern',lage:x.lage}}
 const g=Infobox.groesse(o,t)?.[0]||0;
 if(o.id==='Moon'){const px=Math.round(g*punkte(k,lang)/10)*10,h=A.Illumination('Moon',A.MakeTime(new Date(t))).phase_fraction,n=Math.max(8,nLang);
  if(px<150)return nein('Er wird nur rund '+px+' Bildpunkte groß. Für Einzelheiten brauchst du mehr Brennweite.');
  // Faustregel für den Vollmond: Blende 11 und als Zeit 1/ISO. Bei schmalerem Mond ist die Fläche dunkler, deshalb länger.
  const regel=h>.9?11:h>.65?8:h>.3?5.6:4;return{note:'gut',satz:'Er wird rund '+px+' Bildpunkte groß. '+(h>.97?'Bei Vollmond siehst du die dunklen Meere und helle Strahlen, aber kaum Krater.':px<300?'Die dunklen Meere sind zu erkennen, Krater kaum.':'Die dunklen Meere und große Krater sind zu erkennen.'),f:lang,n,s:stufe(1/200*(n/regel)**2),iso:200,bilder:'einige, das schärfste behalten'}}
 if(o.id==='Jupiter')return punkte(k,lang)<6?nein(punkt()):{note:'geht',satz:'Er bleibt ein heller Punkt, daneben erscheinen seine großen Monde. Wolkenbänder zeigt nur das Teleskop.',f:lang,n:nLang,s:stufe(Math.min(1,npf(k,lang,nLang)/2)),iso:800,bilder:'einige, das schärfste behalten'};
 if(o.koerper)return nein(punkt(o.id==='Venus'));
 if(/stern$/.test(o.art))return nein(DICHT);
 if(/riese$/.test(o.art))return nein(EINZELN);
 // Längste Brennweite, bei der noch Platz um das Ziel bleibt
 const l=alle.filter(([f])=>g<=minuten(k,f)*.8),[f,n]=l.length?l.reduce((a,b)=>b[0]>a[0]||b[0]===a[0]&&b[1]<a[1]?b:a):alle.reduce((a,b)=>b[0]<a[0]?b:a);
 if(N){const px=g*punkte(k,f);if(px<30)return nein(ZU_KLEIN);const s=nachgefuehrt(f),z=gesamt(o),[a,b]=z.map(m=>Math.round(m*60/s));
  return{note:px>=250?'gut':'geht',satz:erwarteLang(o,px),f,n,s,iso:800,bilder:a+' bis '+b+', später überlagern',gesamt:spanne(z)}}
 if(g<minuten(k,f)*.08)return nein(ZU_KLEIN);
 if(o.licht===2||o.mag>6)return nein('Zu blass für kurze Belichtungen. Dafür müsste die Kamera minutenlang den Sternen folgen.');
 return{note:o.licht===0?'gut':'geht',satz:erwarte(o),f,n,s:stufe(npf(k,f,n)),iso:3200,bilder:'100 oder mehr, später überlagern'}}

// Smart-Teleskope wählen Blende und ISO selbst. Dafür zählen Filter und gesamte Zeit.
function smartPlan(x,o,t){const k={...SMART[x.modell],id:x.id},nein=satz=>({note:'nein',satz}),f=k.f,g=Infobox.groesse(o,t)?.[0]||0,px=g*punkte(k,f);
 if(o.bild)return nein('Ein Sternbild ist für das Seestar viel zu groß.');
 if(o.id==='Moon')return{note:'gut',satz:'Er wird rund '+Math.round(px/10)*10+' Bildpunkte groß.'+(g>minuten(k,f)?' Er passt nicht ganz ins Bild.':''),f,auto:true};
 if(o.id==='Jupiter')return{note:'geht',satz:'Er bleibt ein kleiner, heller Fleck, daneben erscheinen seine großen Monde.',f,auto:true};
 if(o.koerper)return nein(o.id==='Venus'?'Sie bleibt im Seestar winzig. Schau sie lieber im Teleskop an.':'Er bleibt im Seestar winzig. Schau ihn lieber im Teleskop an.');
 if(/stern$/.test(o.art))return nein(DICHT);if(/riese$/.test(o.art))return nein(EINZELN);
 if(px<30)return nein('Zu klein für das Seestar. Im Teleskop siehst du mehr davon.');
 const passt=g<=Math.max(...winkelfeld(k,f))*60;
 return{note:passt&&px>=250?'gut':'geht',satz:(passt?'':'Größer als das Bild, mit dem Mosaik bekommst du mehr davon. ')+erwarteLang(o,px).replace(' Der Kern wird leicht zu hell, mach auch einige kürzere Aufnahmen.',' Der helle Kern überstrahlt leicht.'),f,filter:o.id==='M42'?'aus, bei hellem Himmel ein':['Gasnebel','Planetarischer Nebel','Supernovarest'].includes(o.art)||['M16','NGC2264'].includes(o.id)?'ein (Nebelfilter)':'aus',gesamt:spanne(gesamt(o))}}
// Alle Geräte für ein Ziel, das lohnendste zuerst. Bei Gleichstand gewinnt, was das Ziel größer zeigt, ohne es abzuschneiden.
const RANG={gut:0,geht:1,nein:2};
function plaene(o,t){if(!an()||o===SONNE)return[];const g=o.bild?0:Infobox.groesse(o,t)?.[0]||0,l=[];
 if(mitKamera())l.push({...kameraPlan(o,t),wer:'kamera',name:kamera().name||'Kamera',k:kamera()});
 for(const x of geraet.smart)l.push({...smartPlan(x,o,t),wer:x.id,name:'Seestar '+SMART[x.modell].name,k:SMART[x.modell],smart:true});
 return l.sort((a,b)=>RANG[a.note]-RANG[b.note]||(a.f&&b.f&&g?punkte(b.k,b.f)-punkte(a.k,a.f):0))}
const plan=(o,t)=>plaene(o,t)[0]||null;

// Lage der langen Achse, von Norden über Osten gemessen (OpenNGC). Was hier fehlt, wird rund gezeichnet.
const ACHSE={M31:35};
let sterneDa=false;
function ausschnitt(o,t,p){const k=p.k,m=matrix(t),v0=ort(o,t),P=blick(hor(m,v0),m),q=p.lage||{hoch:!!p.smart,mx:0,my:0},[bs,hs]=(q.hoch?[hoehe(k),breite(k)]:[breite(k),hoehe(k)]).map(x=>x/p.f),b=q.hoch?165:260,sk=b/bs,h=hs*sk,xy=v=>{const e=P(v);return e&&[(e[0]-q.mx)*sk+b/2,h/2-(e[1]-q.my)*sk]},M=xy(v0),bm=RAD/60*sk;
 // So weit ist Norden im Bild gegen oben gedreht
 const N=xy(norm(v0.map((x,i)=>x+(i===2?.003:0)))),nord=Math.atan2(N[0]-M[0],M[1]-N[1])/RAD,fein=p.f>=60&&sterneDa,grenze=fein?8:6;
 const sterne=fein?Suchen.imUmkreis(v0,Math.min(40,Math.atan(Math.hypot(bs,hs)/2)/RAD+1),grenze):STERNE.map(s=>[vek(s[0],s[1]),s[2]]);let g='';
 if(o.bild)g+=figur(o.id).l.map(l=>`<polyline points="${l.map(c=>xy(vek(...c))).filter(Boolean).map(c=>c.map(x=>x.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--leise)" opacity=".55"/>`).join('');
 else if(['nebel','galaxien'].includes(o.kat)||o.id==='M24'){const[x,y]=Infobox.groesse(o,t),a=ACHSE[o.id],[l,s]=(a==null?[Math.sqrt(x*y),Math.sqrt(x*y)]:[x,y]).map(w=>w/2*bm);
  g+=`<defs><radialGradient id="fotoLicht"><stop offset="0" stop-color="var(--mond)" stop-opacity=".85"/><stop offset=".3" stop-color="var(--akzent)" stop-opacity=".4"/><stop offset="1" stop-color="var(--akzent)" stop-opacity="0"/></radialGradient></defs><ellipse cx="${M[0].toFixed(1)}" cy="${M[1].toFixed(1)}" rx="${s.toFixed(1)}" ry="${l.toFixed(1)}" transform="rotate(${(nord-(a||0)).toFixed(1)} ${M[0].toFixed(1)} ${M[1].toFixed(1)})" fill="url(#fotoLicht)"/>`}
 // Im engen Bild fehlen die schwachen Sterne eines Haufens, dort zeigt ein gestrichelter Kreis seine Größe
 const kreis=!o.bild&&o.kat==='haufen'&&o.id!=='M24'&&minuten(k,p.f)<180;if(kreis)g+=`<circle cx="${M[0].toFixed(1)}" cy="${M[1].toFixed(1)}" r="${(Infobox.groesse(o,t)[0]/2*bm).toFixed(1)}" fill="none" stroke="var(--akzent)" stroke-dasharray="3 3" opacity=".8"/>`;
 if(o.id==='Moon'){// Mond.skizze zeichnet für ein Teleskop mit Zenitspiegel seitenverkehrt, die Kamera spiegelt nicht
  g+=`<g transform="translate(${M[0].toFixed(1)} ${M[1].toFixed(1)}) rotate(${nord.toFixed(1)}) scale(-1 1)">${Mond.skizze(t,Infobox.groesse(o,t)[0]/2*bm,{typ:'refraktor'},'')}</g>`}
 else for(const[v,mag]of sterne){if(mag>grenze)continue;const c=xy(v);if(c&&c[0]>-3&&c[1]>-3&&c[0]<b+3&&c[1]<h+3)g+=`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.max(.5,(grenze+1-mag)*.4).toFixed(2)}" fill="var(--ink)"/>`}
 if(o.id==='Jupiter')g+=`<g transform="translate(${M[0].toFixed(1)} ${M[1].toFixed(1)}) rotate(${nord.toFixed(1)})">${monde(t).map(([x,y])=>`<circle cx="${(-x*sk).toFixed(1)}" cy="${(-y*sk).toFixed(1)}" r=".8" fill="var(--ink)"/>`).join('')}<circle r="2" fill="var(--mond)"/></g>`;
 const feld=winkelfeld(k,p.f);if(q.hoch)feld.reverse();
 return`<figure class="foto"><svg viewBox="-1.5 -1.5 ${b+3} ${(h+3).toFixed(1)}" style="max-width:${b}px" role="img" aria-label="Bildausschnitt mit ${zahl(p.f)} mm Brennweite"><rect x="-.75" y="-.75" width="${b+1.5}" height="${(h+1.5).toFixed(1)}" rx="3" fill="#02080b" stroke="var(--leise)" stroke-width="1.5"/><svg width="${b}" height="${h.toFixed(1)}">${g}</svg></svg><figcaption>Bildausschnitt mit ${p.smart?esc(p.name):zahl(p.f)+' mm'}: ${feld.map(w=>zahl(w,w<10?1:0)).join('° × ')}°${kreis?'. Gestrichelt: Größe des Haufens':''}</figcaption></figure>`}
// Jupiters Monde: Abstand nach Osten und Norden in Radiant
function monde(t){const j=A.GeoVector('Jupiter',A.MakeTime(new Date(t)),true),d=Math.hypot(j.x,j.y,j.z),J=[j.x/d,j.y/d,j.z/d],O=norm([-J[1],J[0],0]),N=[J[1]*O[2]-J[2]*O[1],J[2]*O[0]-J[0]*O[2],J[0]*O[1]-J[1]*O[0]],l=A.JupiterMoons(A.MakeTime(new Date(t-d*499005)));
 return[l.io,l.europa,l.ganymede,l.callisto].map(s=>[O,N].map(a=>(s.x*a[0]+s.y*a[1]+s.z*a[2])/d))}

const WORT={gut:'lohnt sich',geht:'geht',nein:'lohnt kaum'},FRAGE='Wie stelle ich scharf und löse aus?';
const wackelt=p=>!p.smart&&!nachfuehrung()&&p.f*36/breite(kamera())>=135&&geraet.stative.some(s=>s.art==='klein')&&!geraet.stative.some(s=>s.art==='fest');
const WER=p=>p.smart?esc(p.name):p.f?zahl(p.f)+' mm':'';
function werte(p){if(!p.f)return'';const z=p.auto?[['Belichtung','stellt das Seestar selbst ein']]:p.smart?[['Einzelbild','10 Sekunden, im EQ-Modus auch 20 bis 30'],['Gesamtzeit',p.gesamt],['Filter',p.filter]]:[['Belichtung',dauer(p.s)],['Blende','f/'+zahl(p.n)],['ISO',p.iso],['Bilder',p.bilder],...(p.gesamt?[['Gesamtzeit',p.gesamt]]:[])];
 return`<dl>${z.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${wackelt(p)?`<p class="klein">Dein kleines Stativ wackelt bei ${zahl(p.f)} mm leicht. Stell es auf festen Boden und löse ${kamera().ausloesen==='app'?'aus der Ferne':'mit dem Selbstauslöser'} aus.</p>`:''}${p.smart?'':`<button type="button" class="link" data-hilfe="fragen" data-frage="${FRAGE}">So stellst du scharf und löst aus</button>`}`}
const inhalt=p=>`${p.f?'<div id="fotoBild"></div>':''}<p>${esc(p.satz)}</p>${werte(p)}`;
// Die Zeile „Fotografieren“ in der Infobox, leer ohne Fotoausrüstung. Mit mehreren Geräten steht das lohnendste zuerst.
function block(o,t){const l=plaene(o,t),p=l[0];if(!p)return'';
 return`<details id="infoFoto"><summary><b>Fotografieren</b><span class="r">${WORT[p.note]}${p.f?', '+WER(p):''}</span></summary>${l.length>1?`<div class="wahl" id="fotoWahl" role="group" aria-label="Womit fotografierst du?">${l.map((x,i)=>`<button type="button" data-nr="${i}" aria-pressed="${!i}">${esc(x.name)}</button>`).join('')}</div>`:''}<div id="fotoInhalt">${inhalt(p)}</div></details>`}
// Der Ausschnitt wird erst beim Aufklappen gezeichnet
function starte(o,t){const d=document.getElementById('infoFoto'),wahl=document.getElementById('fotoWahl');if(!d)return;const l=plaene(o,t);let p=l[0];
 const zeichne=async()=>{const bild=document.getElementById('fotoBild');if(!d.open||!bild||bild.firstChild)return;const dies=p,male=()=>bild.innerHTML=ausschnitt(o,t,dies);male();if(dies.f<60||o.id==='Moon'||sterneDa)return;try{await Suchen.holeSterne();sterneDa=true;if(bild.isConnected)male()}catch{}};
 d.ontoggle=zeichne;if(wahl)wahl.onclick=e=>{const{nr}=e.target.dataset;if(nr==null)return;p=l[+nr];for(const b of wahl.children)b.setAttribute('aria-pressed',b===e.target);document.getElementById('fotoInhalt').innerHTML=inhalt(p);d.querySelector('.r').textContent=WORT[p.note]+(p.f?', '+(p.smart?p.name:zahl(p.f)+' mm'):'');zeichne()}}
window.Foto={an,kamera,nachfuehrung,nachgefuehrt,plan,plaene,block,starte,npf,winkelfeld,lohnt:(o,t)=>{const p=plan(o,t);return!!p&&p.note!=='nein'},kurz:(o,t)=>{const p=plan(o,t);return p?.f?'Foto: '+(p.smart?p.name+(p.gesamt?', '+p.gesamt:''):zahl(p.f)+' mm, '+kurz(p.s)+(p.gesamt?', '+p.gesamt+' gesamt':'')):''}};
}

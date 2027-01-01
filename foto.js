// Fotografieren: ob sich ein Ziel mit der eingetragenen Fotoausrüstung lohnt, welcher Ausschnitt ins Bild passt, womit man anfängt und ob die klare Zeit reicht.
// Gerechnet wird nur mit Optik, Sensor und Nachführung, nie mit einem bestimmten Gerät. Ohne Fotoausrüstung zeigt die App nichts davon.
{
const {esc}=App;
// Alle Einstellungen [Brennweite, Blende]: bei einem Zoom das kurze und das lange Ende
const linsen=()=>geraet.objektive.flatMap(o=>o.bis?[[o.f,o.n],[o.bis,o.nbis??o.n]]:[[o.f,o.n]]);
// Aus dem Eintrag die Größen zum Rechnen. null: Objektiv oder Teleskop fehlt noch.
function bau(x){if(x.art==='handy'){const T=teleskop(),alle=wege(T),gut=alle.filter(w=>w.v<=Math.min(2*T.d,300)),l=gut.length?gut:alle;
  // Kleinbild-Brennweiten beziehen sich auf die Diagonale von 43,3 mm, Handybilder haben das Format 4:3
  return l.length?{id:x.id,name:name(x),b:34.6,h:26,mp:x.mp,alle:l.map(w=>[w.v*x.kb,0]),handy:x.kb,T,okulare:l}:null}
 const T=x.optik.startsWith('t:')&&geraet.teleskope.find(q=>'t:'+q.id===x.optik),alle=x.optik==='objektive'?linsen():x.optik==='fest'?[[x.f,x.n]]:T?[[T.f,T.f/T.d]]:[];if(!alle.length)return null;
 const[b,h]=x.sensor==='eigen'?[Math.max(x.b,x.h),Math.min(x.b,x.h)]:SENSOR[x.sensor].slice(1);
 return{id:x.id,name:name(x),b,h,mp:x.mp,alle,linsen:x.optik==='objektive',auto:x.art==='smart',folgt:x.art==='smart'||x.halt==='nach',max:x.max,nebel:x.nebel==='ja',klein:x.halt==='klein'&&x.optik==='objektive',app:x.ausloesen==='app'}}
const name=x=>{const T=geraet.teleskope.find(q=>'t:'+q.id===x.optik);return x.name||(x.art==='smart'?'Smart-Teleskop':x.art==='handy'?'Handy am Okular':T?'Kamera am '+(T.name||TELESKOPTYP[T.typ]):'Kamera')};
const alleGeraete=()=>geraet.foto.map(bau).filter(Boolean),an=()=>alleGeraete().length>0;
const breite=k=>k.b,hoehe=k=>k.h,pixel=k=>Math.sqrt(k.b*k.h/k.mp);// Pixelabstand in Mikrometern
// NPF-Regel: So viele Sekunden bleiben Sterne Punkte. Gilt am Himmelsäquator, näher am Pol ginge etwas mehr.
const npf=(k,f,n)=>(35*n+30*pixel(k))/f;
const winkelfeld=(k,f)=>[breite(k),hoehe(k)].map(s=>2*Math.atan(s/2/f)/RAD);
const minuten=(k,f)=>Math.min(...winkelfeld(k,f))*60;// kurze Bildseite in Bogenminuten
const punkte=(k,f)=>f*Math.tan(RAD/60)/pixel(k)*1000;// Bildpunkte je Bogenminute
const dauer=s=>s>=60?zahl(s/60)+(s===60?' Minute':' Minuten'):s>=3?Math.floor(s)+' Sekunden':s>=2?'1 bis 2 Sekunden':s>=1?'1 Sekunde':'1/'+Math.round(1/s)+' Sekunde',kurz=s=>dauer(s).replace(/ Sekunden?$/,' s').replace(/ Minuten?$/,' min').replace(' bis ','–');
const STUFEN=[1,2,4,8,15,30,60,80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000],stufe=s=>s>=1?Math.floor(s):1/STUFEN.reduce((a,b)=>Math.abs(Math.log(b*s))<Math.abs(Math.log(a*s))?b:a);

// Was von einem Ziel auf dem Bild zu erwarten ist
const ERWARTE={M42:'Der helle Kern und die rötliche Farbe kommen heraus, die schwachen Ausläufer kaum.',M31:'Der helle Kern und ein Oval ringsum werden sichtbar, die Spiralarme eher nicht.',M8:'Bei klarem Blick tief nach Süden erscheint ein rötlicher Fleck.',
 M45:'Die hellen Sterne funkeln weiß bis bläulich. Die blauen Nebel darum bleiben meist unsichtbar.',NGC869:'Beide Haufen stehen nebeneinander im Bild, dazu viele Sterne der Milchstraße.',M44:'Ein lockerer Haufen aus vielen hellen Sternen, dazwischen einige orange.',
 M35:'Der Haufen steht als dichtes Sternfeld im Bild.',M37:'Ein dichtes Häufchen aus vielen feinen Sternen.',M11:'Ein dichtes Häufchen aus vielen feinen Sternen.',M41:'Ein heller Haufen. Er steht tief, warte auf klare Luft.',M34:'Eine lockere Gruppe heller Sterne.',M39:'Ein lockeres Dreieck aus hellen Sternen.',Cr399:'Die Kleiderbügel-Form ist auf dem Bild sofort zu erkennen.',
 M47:'Ein grober, heller Haufen. Der blassere M46 steht gut ein Grad daneben.',M46:'Ein blasses Sternfeld, der hellere M47 steht gut ein Grad daneben.',M48:'Eine lockere, eher blasse Sterngruppe.',M24:'Eine helle, dicht mit Sternen gefüllte Wolke der Milchstraße. Sie steht tief im Süden.',
 M25:'Ein lockerer Haufen vor der Milchstraße, tief im Süden.',M23:'Ein blasser Haufen vor der Milchstraße, tief im Süden.',
 NGC7000:'Unter dunklem Himmel zeichnet sich ein schwacher, rötlicher Fleck neben Deneb ab.',NGC752:'Ein großer, lockerer Haufen aus vielen gleich hellen Sternen.',NGC2244:'Die sechs hellen Sterne sind klar zu sehen, der Rosettennebel darum nur als Hauch.',NGC2232:'Eine weite Gruppe heller Sterne, sie fällt vor dem Himmel kaum auf.'};
// Mit Nachführung oder Smart-Teleskop: Stunden statt Sekunden, deshalb eigene Sätze
const ERWARTE_LANG={NGC2244:'Um die Sterne erscheint der rote Kranz des Rosettennebels.',NGC7000:'Die Umrisse des Kontinents und die dunkle Bucht am „Golf von Mexiko“ werden sichtbar.',NGC2024:'Das dunkle Band und die orange Farbe werden sichtbar. Achte auf Lichtreflexe von Alnitak.',NGC6960:'Ein bläulich roter Faden zieht sich am Stern 52 Cygni vorbei.',NGC6992:'Viele feine Fäden in Rot und Blaugrün werden sichtbar.',NGC7293:'Der Ring in Rot und Blaugrün mit seinem dunkleren Inneren wird sichtbar.',NGC6888:'Ein rötliches Oval mit feinen Fasern wird sichtbar.',NGC7023:'Der blaue Schein um den Stern und die dunklen Staubwolken ringsum werden sichtbar.',NGC1977:'Bläulicher Staub mit den dunklen Bahnen des „Läufers“ wird sichtbar.',NGC891:'Der helle Strich mit dem dunklen Staubband wird sichtbar.',NGC4565:'Die lange Nadel mit dem dunklen Staubband wird sichtbar.',M31:'Kern, Staubbänder und der kleine Begleiter M32 werden sichtbar.',M33:'Die Spiralarme mit einigen rosa Nebelflecken werden sichtbar.',M81:'Der helle Kern und zarte Spiralarme werden sichtbar.',M82:'Der schmale Lichtstrich zeigt dunkle Risse in der Mitte.',M51:'Die Spiralarme und die kleine Begleiterin werden sichtbar.',M101:'Die weiten, blassen Spiralarme werden sichtbar.',M104:'Das dunkle Staubband vor dem hellen Kern wird sichtbar.',M64:'Das dunkle Staubband neben dem Kern wird sichtbar.',M65:'M65 und M66 kommen zusammen aufs Bild.',M87:'M87 ist ein rundes Leuchten, ringsum stehen weitere kleine Galaxien.',
 M42:'Die Nebelflügel und die rötliche Farbe kommen heraus. Der Kern wird leicht zu hell, mach auch einige kürzere Aufnahmen.',M8:'Der rote Nebel und das dunkle Band darin werden sichtbar. Er steht tief im Süden.',M17:'Der helle Balken mit dem Haken wird sichtbar. Er steht tief im Süden.',M20:'Ein roter Nebel mit dunklen Bahnen, daneben ein blauer. Er steht tief im Süden.',M1:'Der ovale Nebel zeigt erste rötliche Fasern.',M27:'Die Hantelform wird sichtbar, innen blaugrün und außen rötlich.',M57:'Der Ring mit seinen Farben ist zu erkennen, bleibt aber klein.',M97:'Die runde Scheibe mit den zwei dunklen Augen wird sichtbar.',M78:'Zwei Sterne in einem bläulichen Nebel, daneben dunkle Staubwolken.',
 M45:'Um die hellen Sterne erscheinen zarte blaue Nebel.',M16:'Rund um den Haufen wird der rote Adlernebel sichtbar.',NGC2264:'Rund um den Haufen erscheint zarter roter Nebel.',M36:'M36 steht in der Mitte, M38 gut zwei Grad daneben.',M73:'Eine kleine Gruppe aus vier Sternen, mehr ist dort nicht.'};
// Einzelheiten nennt der Satz nur, wenn das Ziel dafür groß genug abgebildet wird
const erwarteLang=(o,px)=>(px>=80||['M57','M73'].includes(o.id))&&ERWARTE_LANG[o.id]||(/Kugel/.test(o.art)&&(px<150||o.mag>8&&px<400)?'Er bleibt ein kleiner, runder Lichtfleck mit hellem Kern.':'')||(o.kat==='haufen'&&!/Kugel/.test(o.art)?ERWARTE[o.id]||'Der Haufen hebt sich als Sterngruppe vom Himmel ab.':px<250?'Das Ziel bleibt klein im Bild, '+(/Kugel/.test(o.art)?'am Rand sind aber einzelne Sterne zu erkennen.':o.kat==='nebel'?'Farbe und Umriss sind aber zu erkennen.':'Kern und Umriss sind aber zu erkennen.'):/Kugel/.test(o.art)?'Der Rand löst sich in viele einzelne Sterne auf.':o.kat==='nebel'?'Umriss und Farbe des Nebels werden sichtbar.':'Der helle Kern und das schwächere Leuchten ringsum werden sichtbar.');
// Gesamte Belichtung in Minuten: Haufen kommen schnell, blasse Ziele brauchen lange
const IM_NEBEL=['M45','M16','NGC2264','NGC2244'],gesamt=o=>IM_NEBEL.includes(o.id)?[120,240]:o.id==='M42'?[60,120]:o.kat==='haufen'?[30,60]:[[30,60],[60,120],[120,240]][o.licht],spanne=([a,b])=>b<=60?a+' bis '+b+' Minuten':zahl(a/60)+' bis '+zahl(b/60)+' Stunden';
// Einzelbild mit Nachführung: die eingetragene längste Zeit, sonst je länger die Brennweite, desto kürzer. In hellen Orten begrenzt der Himmel.
const nachgefuehrt=(k,f)=>Math.min(platz.himmel==='hell'?60:600,k.max??(k.auto?10:f<=35?120:f<=85?90:f<=200?60:f<=300?30:15));
const punkt=(k,sie)=>`${k.linsen?'Mit deinen Objektiven':'Mit dieser Ausrüstung'} bleibt ${sie?'sie':'er'} ein Lichtpunkt. Schau ${sie?'sie':'ihn'} lieber im Teleskop an.`;
const erwarte=o=>ERWARTE[o.id]||(o.komet?'Der Kopf des Kometen erscheint als kleiner Lichtfleck.':/Kugel/.test(o.art)?'Er erscheint als kleiner, runder Lichtfleck.':/haufen|muster/i.test(o.art)?'Die Sterne stehen als kleine Gruppe im Bild.':o.kat==='galaxien'?'Vor allem der helle Kern wird sichtbar.':'Der hellste Teil des Nebels wird sichtbar.');

// Blick der Kamera auf eine Stelle am Himmel, oben ist zum Zenit. Liefert Abstände von der Bildmitte in Vielfachen der Brennweite.
function blick(ziel,m){const e=([az,alt])=>[Math.cos(alt*RAD)*Math.sin(az*RAD),Math.cos(alt*RAD)*Math.cos(az*RAD),Math.sin(alt*RAD)],[az,alt]=ziel,c=e(ziel),r=[Math.cos(az*RAD),-Math.sin(az*RAD),0],u=[-Math.sin(alt*RAD)*Math.sin(az*RAD),-Math.sin(alt*RAD)*Math.cos(az*RAD),Math.cos(alt*RAD)],p=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 return v=>{const q=e(hor(m,v)),z=p(q,c);return z>.2?[p(q,r)/z,p(q,u)/z]:null}}
const figur=id=>FIGUREN.find(f=>f.id===id),ort=(o,t)=>o.v3||norm(koerper(o.koerper,t));
// Passt das Sternbild ins Bild? anteil 1 heißt gerade so. Gewählt wird quer oder hochkant, was besser passt.
function lageImBild(o,t,k,f){const m=matrix(t),l=figur(o.id).l.flat().map(c=>vek(...c)).map(blick(hor(m,o.v3),m)).filter(Boolean),xs=l.map(p=>p[0]),ys=l.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),B=breite(k)/f,H=hoehe(k)/f,quer=Math.max((b-a)/B,(d-c)/H),hoch=Math.max((b-a)/H,(d-c)/B);
 return{hoch:hoch<quer,anteil:Math.min(quer,hoch),mx:(a+b)/2,my:(c+d)/2}}

const DICHT='Auf dem Foto verschmelzen die Sterne fast. Im Teleskop siehst du sie schöner getrennt.',EINZELN='Auf dem Foto ist er nur ein Punkt unter vielen. Im Teleskop fällt seine Farbe mehr auf.',zuKlein=k=>`Zu klein für ${k.linsen?'deine Objektive':'diese Ausrüstung'}. ${k.linsen||k.auto?'Im Teleskop':'Mit dem Okular'} siehst du mehr davon.`;
// Ergebnis: note 'gut' | 'geht' | 'nein', satz, und außer bei 'nein' Brennweite f, Blende n, Zeit s, iso, bilder
function einPlan(k,o,t){const alle=k.alle,N=k.folgt,nein=satz=>({note:'nein',satz});
 const[lang,nLang]=alle.reduce((a,b)=>b[0]>a[0]||b[0]===a[0]&&b[1]<a[1]?b:a);
 if(o.bild){const l=alle.map(([f,n])=>({f,n,lage:lageImBild(o,t,k,f)})),passt=l.filter(x=>x.lage.anteil<=.95),x=passt.length?passt.reduce((a,b)=>b.n<a.n||b.n===a.n&&b.f>a.f?b:a):l.reduce((a,b)=>b.f<a.f||b.f===a.f&&b.n<a.n?b:a);
  if(x.lage.anteil>1.6)return nein(k.linsen?'Das Sternbild ist für deine Objektive zu groß. Dafür brauchst du eine kürzere Brennweite.':'Ein Sternbild ist für diese Ausrüstung viel zu groß.');
  const n=k.linsen?Math.max(N?2.8:2,x.n):x.n,s=N?nachgefuehrt(k,x.f):stufe(npf(k,x.f,n));return{note:passt.length?'gut':'geht',satz:passt.length?'Das ganze Sternbild passt '+(x.lage.hoch?'hochkant':'quer')+' ins Bild.':x.lage.anteil<=1?'Das Sternbild füllt das Bild '+(x.lage.hoch?'hochkant':'quer')+' fast ganz aus, richte die Kamera genau aus.':'Das Sternbild ist etwas größer als das Bild, du bekommst nur einen Teil davon.',f:x.f,n,s,iso:N?800:1600,bilder:'20 bis 30, später überlagern',lage:x.lage,...(k.auto?{min:[15,30],gesamt:'15 bis 30 Minuten'}:{})}}
 const g=o.komet?15:Infobox.groesse(o,t)?.[0]||0;
 if(o.id==='Moon'){const px=Math.round(g*punkte(k,lang)/10)*10,h=A.Illumination('Moon',A.MakeTime(new Date(t))).phase_fraction,n=k.linsen?Math.max(8,nLang):nLang;
  if(px<150)return nein('Er wird nur rund '+px+' Bildpunkte groß. Für Einzelheiten brauchst du mehr Brennweite.');
  // Faustregel für den Vollmond: Blende 11 und als Zeit 1/ISO. Bei schmalerem Mond ist die Fläche dunkler, deshalb länger.
  const regel=h>.9?11:h>.65?8:h>.3?5.6:4;return{note:'gut',satz:'Er wird rund '+px+' Bildpunkte groß. '+(h>.97?'Bei Vollmond siehst du die dunklen Meere und helle Strahlen, aber kaum Krater.':px<300?'Die dunklen Meere sind zu erkennen, Krater kaum.':'Die dunklen Meere und '+(px<1200?'große':'viele')+' Krater sind zu erkennen.')+(g>minuten(k,lang)?' Er passt nicht ganz ins Bild.':''),f:lang,n,s:stufe(1/200*(n/regel)**2),iso:200,bilder:'einige, das schärfste behalten'}}
 // Planeten ab 40 Bildpunkten lohnen ein kurzes Video, sonst zeigt Jupiter wenigstens seine Monde
 if(istPlanet(o)){const px=g*punkte(k,lang),sie=o.id==='Venus';if(px>=40&&!k.auto)return{note:px>=100?'gut':'geht',satz:(sie?'Sie':'Er')+' wird rund '+Math.round(px/5)*5+' Bildpunkte groß. Nimm ein kurzes Video auf und überlagere später die schärfsten Bilder.',f:lang,n:nLang,video:true};
  return o.id==='Jupiter'&&punkte(k,lang)>=6?{note:'geht',satz:'Er bleibt ein heller Punkt, daneben erscheinen seine großen Monde. Wolkenbänder zeigt nur das Teleskop.',f:lang,n:nLang,s:stufe(Math.min(1,npf(k,lang,nLang)/2)),iso:800,bilder:'einige, das schärfste behalten'}:nein(punkt(k,sie))}
 if(/stern$/.test(o.art)){const px=g*punkte(k,lang);return px>=15&&(N||o.mag<=6)?{note:'geht',satz:'Beide Sterne stehen getrennt im Bild, rund '+Math.round(px/5)*5+' Bildpunkte auseinander.',f:lang,n:nLang,s:stufe(Math.min(1,npf(k,lang,nLang)/2)),iso:800,bilder:'einige, das schärfste behalten'}:nein(DICHT)}
 if(/riese$/.test(o.art))return nein(EINZELN);
 // Längste Brennweite, bei der noch Platz um das Ziel bleibt
 const l=alle.filter(([f])=>g<=minuten(k,f)*.8),[f,n]=l.length?l.reduce((a,b)=>b[0]>a[0]||b[0]===a[0]&&b[1]<a[1]?b:a):alle.reduce((a,b)=>b[0]<a[0]?b:a);
 if(N){const px=g*punkte(k,f);if(px<30)return nein(zuKlein(k));const s=nachgefuehrt(k,f),z=gesamt(o),[a,b]=z.map(m=>Math.round(m*60/s)),passt=g<=Math.max(...winkelfeld(k,f))*60,emission=['Gasnebel','Planetarischer Nebel','Supernovarest'].includes(o.art)||['M16','NGC2264','NGC2244'].includes(o.id),satz=erwarteLang(o,px);
  return{note:passt&&px>=250?'gut':'geht',satz:(passt?'':'Größer als das Bild, mit einem Mosaik bekommst du mehr davon. ')+(o.komet?'Er wandert langsam vor den Sternen, überlagere die Bilder deshalb auf seinen Kopf. ':'')+(k.auto?satz.replace(' Der Kern wird leicht zu hell, mach auch einige kürzere Aufnahmen.',' Der helle Kern überstrahlt leicht.'):satz),f,n,s,iso:800,bilder:a+' bis '+b+', später überlagern',min:z,gesamt:spanne(z),...(k.nebel?{filter:o.id==='M42'?'aus, bei hellem Himmel ein':emission?'ein (Nebelfilter)':'aus'}:{})}}
 if(g<minuten(k,f)*.08)return nein(zuKlein(k));
 if(npf(k,f,n)<.5)return nein('Ohne Nachführung bleiben bei dieser Brennweite nur Bruchteile einer Sekunde. Das reicht für dieses Ziel nicht.');
 if(o.licht===2||o.mag>6)return nein('Zu blass für kurze Belichtungen. Dafür müsste die Kamera minutenlang den Sternen folgen.');
 return{note:o.licht===0?'gut':'geht',satz:erwarte(o),f,n,s:stufe(npf(k,f,n)),iso:3200,bilder:'100 oder mehr, später überlagern'}}

// Handy am Okular: Die App sucht das passende Okular aus. Belichtet wird automatisch, ohne Nachführung bleiben nur helle Ziele.
function handyPlan(k,o,t){const g=o.bild?0:Infobox.groesse(o,t)?.[0]||0,l=k.okulare,weit=l.reduce((a,w)=>w.feld>a.feld?w:a),nein=satz=>({note:'nein',satz}),px=w=>g*punkte(k,w.v*k.handy),mit=(w,note,satz,rest)=>({note,satz,f:w.v*k.handy,w,...rest}),rund=(x,s)=>Math.round(x/s)*s;
 if(o.bild)return nein('Ein Sternbild ist dafür viel zu groß. Versuch es ohne Teleskop, mit dem Handy im Nachtmodus auf einem Stativ.');
 // Für den Mond die höchste Vergrößerung, bei der er ganz hineinpasst
 if(o.id==='Moon'){const ganz=l.filter(w=>!w.b&&w.feld>=g*1.1),w=ganz.length?ganz.reduce((a,b)=>b.v>a.v?b:a):weit;return mit(w,'gut',(ganz.length?'Der ganze Mond passt ins Bild':'Der Mond ist etwas größer als das Bild, nimm ihn in Teilen auf. Er wird')+(ganz.length?' und wird':'')+' rund '+rund(px(w),10)+' Bildpunkte groß. '+(A.Illumination('Moon',A.MakeTime(new Date(t))).phase_fraction>.97?'Bei Vollmond siehst du die dunklen Meere und helle Strahlen, aber kaum Krater.':'Die dunklen Meere und viele Krater sind zu erkennen.'))}
 const w=naechster(l,k.T.d*.5),p=px(w);
 if(istPlanet(o)){const satz={Jupiter:'Er wird rund '+rund(p,5)+' Bildpunkte groß. Mit ruhiger Luft sind zwei Wolkenbänder zu ahnen.',Saturn:'Er bleibt klein, seine Ringe sind aber als Oval zu erkennen.',Venus:'Ihre Phase ist zu erkennen, wie bei einem winzigen Mond.',Mars:'Er wird eine kleine, orange Scheibe ohne viele Einzelheiten.'}[o.id];
  return satz&&p>=20?mit(w,'geht',satz+' Nimm ein kurzes Video auf und überlagere später die schärfsten Bilder.',{video:true}):nein((o.id==='Venus'?'Sie':'Er')+' bleibt auf dem Handy ein Lichtpunkt. Schau '+(o.id==='Venus'?'sie':'ihn')+' lieber direkt durchs Okular an.')}
 if(/stern$/.test(o.art))return p>=15&&o.mag<=4.5?mit(w,'geht','Beide Sterne stehen getrennt im Bild, rund '+rund(p,5)+' Bildpunkte auseinander.'):nein(DICHT);
 if(/riese$/.test(o.art))return nein(EINZELN);
 if(o.id==='M42')return mit(weit,'geht','Nur der helle Kern mit seinen Sternen kommt aufs Bild, die Nebelflügel bleiben blass.',{nacht:true});
 return nein('Zu blass für das Handy. Mit dem Auge am Okular siehst du mehr davon.')}
// Alle Geräte für ein Ziel, das lohnendste zuerst. Bei Gleichstand gewinnt, was das Ziel größer zeigt.
const RANG={gut:0,geht:1,nein:2};
function plaene(o,t){if(o===SONNE)return[];const g=o.bild?0:o.komet?15:Infobox.groesse(o,t)?.[0]||0;
 return alleGeraete().map(k=>({...(k.handy?handyPlan:einPlan)(k,o,t),k,name:k.name})).sort((a,b)=>RANG[a.note]-RANG[b.note]||(a.f&&b.f&&g?punkte(b.k,b.f)-punkte(a.k,a.f):0))}
const plan=(o,t)=>plaene(o,t)[0]||null;

// ---- Klare Zeit ----
// Reicht die Zeit, in der das Ziel zu sehen und der Himmel klar ist? r stammt aus pruefe(), z = {min, bekannt}
const zeit=(r,N)=>App.klarFuer(N,r?.lage||[]),stunden=m=>m<60?m+' Minuten':m<90?'1 Stunde':zahl(Math.floor(m/30)/2)+' Stunden',std=s=>s.replace(' bis ','–').replace(/ Stunden?/,'\u00a0Std.').replace(/ Minuten?/,'\u00a0min');
// Punkte für die Foto-Highlights: Note des Ziels, Eignung des Geräts und Anteil der nötigen Zeit. Unter der Hälfte zählt es nicht.
function fuer(r,N){const z=zeit(r,N);let best=null;for(const p of plaene(r.o,r.best.t)){if(p.note==='nein')continue;const teil=Math.min(1,z.min/(p.min?.[0]??20)),s=teil<.5?0:r.punkte*(p.note==='gut'?1:.5)*teil;if(!best||s>best.s)best={s,p,z}}return best}
const besondere=(l,N)=>new Set(an()?l.map(r=>({id:r.o.id,s:fuer(r,N)?.s||0})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,3).map(x=>x.id):[]);
const womit=p=>p.k.linsen&&alleGeraete().length===1?zahl(p.f)+' mm':p.name;
function kurzText(r,N){const x=fuer(r,N);if(!x)return'';const{p,z}=x;return womit(p)+(p.w?', '+p.w.name:'')+(p.min?', '+std(p.gesamt)+' nötig'+(z.bekannt?', '+(z.min?std(stunden(z.min)):'nichts')+' klar':''):p.video?', Video':p.s&&!p.k.auto?', '+kurz(p.s):'')}

// Lage der langen Achse, von Norden über Osten gemessen (OpenNGC). Was hier fehlt, wird rund gezeichnet.
const ACHSE={M31:35};
let sterneDa=false;
function ausschnitt(o,t,p){const k=p.k,m=matrix(t),v0=ort(o,t),P=blick(hor(m,v0),m),q=p.lage||{hoch:k.auto,mx:0,my:0},[bs,hs]=(q.hoch?[hoehe(k),breite(k)]:[breite(k),hoehe(k)]).map(x=>x/p.f),b=q.hoch?165:260,sk=b/bs,h=hs*sk,xy=v=>{const e=P(v);return e&&[(e[0]-q.mx)*sk+b/2,h/2-(e[1]-q.my)*sk]},M=xy(v0),bm=RAD/60*sk;
 // So weit ist Norden im Bild gegen oben gedreht
 const N=xy(norm(v0.map((x,i)=>x+(i===2?.003:0)))),nord=Math.atan2(N[0]-M[0],M[1]-N[1])/RAD,fein=p.f>=60&&sterneDa,grenze=fein?8:6;
 const sterne=fein?Suchen.imUmkreis(v0,Math.min(40,Math.atan(Math.hypot(bs,hs)/2)/RAD+1),grenze):STERNE.map(s=>[vek(s[0],s[1]),s[2]]);let g='';
 if(o.bild)g+=figur(o.id).l.map(l=>`<polyline points="${l.map(c=>xy(vek(...c))).filter(Boolean).map(c=>c.map(x=>x.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--leise)" opacity=".55"/>`).join('');
 else if(['nebel','galaxien','kometen'].includes(o.kat)||o.id==='M24'){const[x,y]=o.komet?[15,15]:Infobox.groesse(o,t),a=ACHSE[o.id],[l,s]=(a==null?[Math.sqrt(x*y),Math.sqrt(x*y)]:[x,y]).map(w=>w/2*bm);
  g+=`<defs><radialGradient id="fotoLicht"><stop offset="0" stop-color="var(--mond)" stop-opacity=".85"/><stop offset=".3" stop-color="var(--akzent)" stop-opacity=".4"/><stop offset="1" stop-color="var(--akzent)" stop-opacity="0"/></radialGradient></defs><ellipse cx="${M[0].toFixed(1)}" cy="${M[1].toFixed(1)}" rx="${s.toFixed(1)}" ry="${l.toFixed(1)}" transform="rotate(${(nord-(a||0)).toFixed(1)} ${M[0].toFixed(1)} ${M[1].toFixed(1)})" fill="url(#fotoLicht)"/>`}
 // Im engen Bild fehlen die schwachen Sterne eines Haufens, dort zeigt ein gestrichelter Kreis seine Größe
 const kreis=!o.bild&&o.kat==='haufen'&&o.id!=='M24'&&minuten(k,p.f)<180;if(kreis)g+=`<circle cx="${M[0].toFixed(1)}" cy="${M[1].toFixed(1)}" r="${(Infobox.groesse(o,t)[0]/2*bm).toFixed(1)}" fill="none" stroke="var(--akzent)" stroke-dasharray="3 3" opacity=".8"/>`;
 if(o.id==='Moon'){// Mond.skizze zeichnet für ein Teleskop mit Zenitspiegel seitenverkehrt, die Kamera spiegelt nicht
  g+=`<g transform="translate(${M[0].toFixed(1)} ${M[1].toFixed(1)}) rotate(${nord.toFixed(1)}) scale(-1 1)">${Mond.skizze(t,Infobox.groesse(o,t)[0]/2*bm,{typ:'refraktor'},'')}</g>`}
 else for(const[v,mag]of sterne){if(mag>grenze)continue;const c=xy(v);if(c&&c[0]>-3&&c[1]>-3&&c[0]<b+3&&c[1]<h+3)g+=`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.max(.5,(grenze+1-mag)*.4).toFixed(2)}" fill="var(--ink)"/>`}
 if(o.id==='Jupiter')g+=`<g transform="translate(${M[0].toFixed(1)} ${M[1].toFixed(1)}) rotate(${nord.toFixed(1)})">${monde(t).map(([x,y])=>`<circle cx="${(-x*sk).toFixed(1)}" cy="${(-y*sk).toFixed(1)}" r=".8" fill="var(--ink)"/>`).join('')}<circle r="2" fill="var(--mond)"/></g>`;
 const feld=winkelfeld(k,p.f);if(q.hoch)feld.reverse();
 const loch=p.w&&p.w.feld/2*bm,mitte=`cx="${b/2}" cy="${(h/2).toFixed(1)}" r="${loch?loch.toFixed(1):0}"`;if(loch)g=`<defs><clipPath id="fotoRund"><circle ${mitte}/></clipPath></defs><g clip-path="url(#fotoRund)"><circle ${mitte} fill="var(--himmel1)"/>${g}</g><circle ${mitte} fill="none" stroke="var(--leise)" opacity=".6"/>`;
 return`<figure class="foto"><svg viewBox="-1.5 -1.5 ${b+3} ${(h+3).toFixed(1)}" style="max-width:${b}px" role="img" aria-label="Bildausschnitt mit ${loch?'dem Handy am Okular':zahl(p.f)+' mm Brennweite'}"><rect x="-.75" y="-.75" width="${b+1.5}" height="${(h+1.5).toFixed(1)}" rx="3" fill="#02080b" stroke="var(--leise)" stroke-width="1.5"/><svg width="${b}" height="${h.toFixed(1)}">${g}</svg></svg><figcaption>${loch?'Runder Blick durchs Okular: '+zahl(p.w.feld/60)+'°':`Bildausschnitt mit ${p.k.linsen?zahl(p.f)+' mm':'„'+esc(p.name)+'“'}: ${feld.map(w=>zahl(w,w<10?1:0)).join('° × ')}°`}${kreis?'. Gestrichelt: Größe des Haufens':''}</figcaption></figure>`}
// Jupiters Monde: Abstand nach Osten und Norden in Radiant, ohne die Monde vor, hinter und im Schatten der Scheibe
function monde(t){const L=jupiterlage(t),r=L.radius/60*RAD;return L.monde.filter(m=>!m.verdeckt&&!m.vor).map(m=>[m.x*r,m.y*r])}

const WORT={gut:'lohnt sich',geht:'geht',nein:'lohnt kaum'},FRAGE='Wie stelle ich scharf und löse aus?',FRAGE_HANDY='Wie fotografiere ich mit dem Handy am Teleskop?';
const wackelt=p=>p.k.klein&&!p.k.folgt&&p.f*36/p.k.b>=135;
const WER=p=>p.f?', '+(p.k.linsen?zahl(p.f)+' mm':p.name):'';
function werte(p,z){if(!p.f)return'';const k=p.k,l=[];
 if(k.handy)l.push(['Okular',p.w.name],['Aufnahme',p.video?'Video, 1 bis 2 Minuten':p.nacht?'Nachtmodus, höchstens 1 Sekunde':'mehrere Bilder, das schärfste behalten'],...(p.nacht?[]:[['Helligkeit','herunterziehen, bis nichts überstrahlt']]));
 else if(p.video)l.push(['Aufnahme','Video, 1 bis 2 Minuten'],['Belichtung','so kurz, dass nichts überstrahlt']);
 else if(k.auto&&!p.min)l.push(['Belichtung','stellt das Gerät selbst ein']);
 else{l.push([p.min?'Einzelbild':'Belichtung',dauer(p.s)]);if(!k.auto)l.push(['Blende','f/'+zahl(p.n)],['ISO',p.iso],['Bilder',p.bilder])}
 if(p.min)l.push(['Gesamtzeit',p.gesamt]);if(p.filter)l.push(['Filter',p.filter]);
 // Nur wo es auf Stunden ankommt, steht daneben, was die Nacht hergibt
 if(p.min)l.push(z.bekannt?['Klare Zeit',z.min?stunden(z.min)+(z.min>=p.min[0]?', das reicht':', das ist zu kurz'):'in dieser Nacht wohl keine']:['Zu sehen',z.min?stunden(z.min)+', Wolken noch offen':'in dieser Nacht nicht']);
 return`<dl>${l.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${p.min&&z.min&&z.min<p.min[0]?'<p class="klein">Du kannst in einer anderen Nacht weiter belichten und später alles zusammen überlagern.</p>':''}${wackelt(p)?`<p class="klein">Dein kleines Stativ wackelt bei ${zahl(p.f)} mm leicht. Stell es auf festen Boden und löse ${k.app?'aus der Ferne':'mit dem Selbstauslöser'} aus.</p>`:''}${k.auto?'':`<button type="button" class="link" data-hilfe="fragen" data-frage="${k.handy?FRAGE_HANDY:FRAGE}">${k.handy?'So gelingt es mit dem Handy':'So stellst du scharf und löst aus'}</button>`}`}
const inhalt=(p,z)=>`${p.f?'<div id="fotoBild"></div>':''}<p>${esc(p.satz)}</p>${werte(p,z)}`,nachtZeit=(o,n)=>zeit(pruefe(o,nacht(n),'ganz'),nacht(n));
// Die Zeile „Fotografieren“ in der Infobox, leer ohne Fotoausrüstung. Mit mehreren Geräten steht das lohnendste zuerst.
function block(o,t,n){const l=plaene(o,t),p=l[0];if(!p)return'';
 return`<details id="infoFoto"><summary><b>Fotografieren</b><span class="r">${WORT[p.note]}${esc(WER(p))}</span></summary>${l.length>1?`<div class="wahl" id="fotoWahl" role="group" aria-label="Womit fotografierst du?">${l.map((x,i)=>`<button type="button" data-nr="${i}" aria-pressed="${!i}">${esc(x.name)}</button>`).join('')}</div>`:''}<div id="fotoInhalt">${inhalt(p,nachtZeit(o,n))}</div></details>`}
// Der Ausschnitt wird erst beim Aufklappen gezeichnet
function starte(o,t,n){const d=document.getElementById('infoFoto'),wahl=document.getElementById('fotoWahl');if(!d)return;const l=plaene(o,t);let p=l[0];
 const zeichne=async()=>{const bild=document.getElementById('fotoBild');if(!d.open||!bild||bild.firstChild)return;const dies=p,male=()=>bild.innerHTML=ausschnitt(o,t,dies);male();if(dies.f<60||o.id==='Moon'||sterneDa)return;try{await Suchen.holeSterne();sterneDa=true;if(bild.isConnected)male()}catch{}};
 d.ontoggle=zeichne;if(wahl)wahl.onclick=e=>{const{nr}=e.target.dataset;if(nr==null)return;p=l[+nr];for(const b of wahl.children)b.setAttribute('aria-pressed',b===e.target);document.getElementById('fotoInhalt').innerHTML=inhalt(p,nachtZeit(o,n));d.querySelector('.r').textContent=WORT[p.note]+WER(p);zeichne()}}
const SYMBOL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5h3.5L9 5h6l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>';
window.Foto={an,bau,name,nachgefuehrt,plan,plaene,block,starte,npf,winkelfeld,besondere,kurzText,fuer,SYMBOL,lohnt:(o,t)=>{const p=plan(o,t);return!!p&&p.note!=='nein'}};
}

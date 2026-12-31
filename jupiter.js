// Jupiter: Stellung der vier großen Monde, ihre Schatten auf der Scheibe und der Große Rote Fleck. Ohne Oberfläche.
// Längeneinheit ist der Äquatorradius. x zeigt am Himmel nach Osten, y nach Norden, die Mitte der Scheibe ist 0.
const JR=71492/149597870.7,JFLACH=1-.06487,JMONDE=[['Io','io','des Io'],['Europa','europa','der Europa'],['Ganymed','ganymede','des Ganymed'],['Kallisto','callisto','der Kallisto']];
// Der Fleck wandert langsam. Länge im System II laut Sky & Telescope (JUPOS): 91° am 1. Juni 2026, dazu 1,75° im Monat. Etwa einmal im Jahr nachprüfen.
const FLECK={laenge:91,stand:Date.UTC(2026,5,1),drift:1.75/30.44};
const fleckLaenge=t=>FLECK.laenge+(t-FLECK.stand)/TAG*FLECK.drift;
const jmal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],jkreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function jupiterlage(t){const g=A.GeoVector('Jupiter',A.MakeTime(new Date(t)),true),r=[g.x,g.y,g.z],weit=Math.hypot(...r),J=norm(r),O=norm([-J[1],J[0],0]),N=jkreuz(J,O);
 // Wir sehen Jupiter so, wie er vor der Laufzeit des Lichts war
 const da=A.MakeTime(new Date(t-weit*499004.8)),h=A.HelioVector('Jupiter',da),S=norm([h.x,h.y,h.z]),achse=A.RotationAxis('Jupiter',da),p=[achse.north.x,achse.north.y,achse.north.z],s=A.JupiterMoons(da);
 // Entlang der Achse gestreckt wird aus dem abgeplatteten Jupiter eine Kugel
 const rund=v=>{const z=jmal(v,p)*(1/JFLACH-1);return v.map((q,i)=>q+z*p[i])},platt=v=>{const z=jmal(v,p)*(JFLACH-1);return v.map((q,i)=>q+z*p[i])},auf=v=>({x:jmal(v,O),y:jmal(v,N)});
 // Trifft der Strahl von v in Richtung w die Kugel, liefert das den ersten Treffer
 const treffer=(v,w)=>{const a=rund(v),b=norm(rund(w)),k=jmal(a,b);if(k>0)return null;const q=k*k-jmal(a,a)+1;return q<0?null:platt(a.map((x,i)=>x+b[i]*(-k-Math.sqrt(q))))};
 const monde=JMONDE.map(([name,k])=>{const v=[s[k].x,s[k].y,s[k].z].map(x=>x/JR),e=auf(v),davor=jmal(v,J)<0,deckt=!!treffer(v.map((x,i)=>x-J[i]*(davor?0:2*jmal(v,J))),J),f=treffer(v,S),mitSchatten=f&&jmal(f,J)<0;
  return{name,...e,vor:davor&&deckt,hinter:!davor&&deckt,verdeckt:!davor&&deckt||!!(jmal(v,S)>0&&treffer(v.map((x,i)=>x-2*S[i]*jmal(v,S)),S)),schatten:mitSchatten?auf(f):null}});
 // Zentralmeridian im System II aus der Lage der Achse und der Drehung
 const a0=achse.ra*15*RAD,q=[-Math.sin(a0),Math.cos(a0),0],zuUns=J.map(x=>-x),tage=da.tt,w=43.3+870.27*tage,zm=(w-Math.atan2(jmal(zuUns,jkreuz(p,q)),jmal(zuUns,q))/RAD)%360;
 const fleck=((zm-fleckLaenge(t)+540)%360+360)%360-180;// Grad seit dem Durchgang durch die Mitte
 return{monde,fleck,zm:(zm+360)%360,achse:Math.atan2(jmal(p,O),jmal(p,N))/RAD,neigung:Math.asin(jmal(p,zuUns))/RAD,radius:Math.asin(JR/weit)/RAD*60}}
// Was in der Nacht n am Ort zu sehen ist, solange Jupiter frei steht: Schatten der Monde und Durchgänge des Flecks
const jupiterSpeicher={};
function jupiterNacht(n){const N=nacht(n),k=[N.mt,platz.lat,platz.lon,JSON.stringify(umriss)].join();if(jupiterSpeicher.k===k.slice(k.indexOf(','))&&jupiterSpeicher.l[N.mt])return jupiterSpeicher.l[N.mt];
 if(jupiterSpeicher.k!==k.slice(k.indexOf(','))){jupiterSpeicher.k=k.slice(k.indexOf(','));jupiterSpeicher.l={}}
 const r=pruefe(objekt('Jupiter'),N,'ganz'),l=[];
 const genau=(a,b,f)=>{for(let i=0;i<9;i++){const m=(a+b)/2;f(m)?b=m:a=m}return Math.round(b/MIN)*MIN};
 for(const[von,bis]of r?.zeiten||[]){let vor=null;const offen={};
  for(let t=von;t<=bis;t+=10*MIN){const x=jupiterlage(t);x.monde.forEach((m,i)=>{const da=q=>!!jupiterlage(q).monde[i].schatten;
    if(m.schatten&&!offen[i])offen[i]={art:'schatten',mond:m.name,wessen:JMONDE[i][2],von:vor?genau(vor.t,t,da):von,lief:!vor};
    if(offen[i]&&(!m.schatten||t+10*MIN>bis)){const e=offen[i];e.bis=m.schatten?bis:genau(vor.t,t,q=>!da(q));e.weiter=!!m.schatten;delete offen[i];if(e.bis-e.von>=15*MIN)l.push(e)}});
   if(vor&&vor.fleck<0&&x.fleck>=0&&x.fleck<90)l.push({art:'fleck',t:genau(vor.t,t,q=>jupiterlage(q).fleck>=0)});vor={t,fleck:x.fleck}}}
 for(const e of l){e.t??=e.von;const[az,alt]=hor(matrix(e.t),koerper('Jupiter',e.t));e.az=az;e.alt=alt;e.n=n}
 return jupiterSpeicher.l[N.mt]=l.sort((a,b)=>a.t-b.t)}
const schattenText=e=>(e.lief?'läuft schon':'ab '+uhr(e.von)+' Uhr')+(e.weiter?', solange Jupiter zu sehen ist':', bis '+uhr(e.bis)+' Uhr');

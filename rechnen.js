// Astronomische Berechnungen ohne Oberfläche. Alle Richtungsvektoren sind J2000 (EQJ).
const A=Astronomy,RAD=Math.PI/180,MIN=6e4,STD=36e5,TAG=864e5;
const RICHTUNGEN=['N','NO','O','SO','S','SW','W','NW'];
const RICHTUNG_LANG=['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'];
const richtung=az=>RICHTUNG_LANG[Math.round(az/45)%8];
// Hindernisse am gewählten Ort: Höhen in Grad, Reihenfolge wie RICHTUNGEN, dazu die Richtung einer störenden Lampe
let umriss={h:Array(8).fill(10),lampe:null,geschaetzt:true};
// Solange noch kein Ort gewählt ist, rechnet die App für die Mitte Deutschlands.
// umgebung: haeuser | baeume | feld, himmel: hell | dorf | dunkel
const START_ORT={id:'start',name:'Ort wählen',lat:51.16,lon:10.45,umgebung:'feld',himmel:'dorf',h:Array(8).fill(10),lampe:null,geschaetzt:true,notiz:'',fotos:{}};
const HIMMEL={hell:[1,.85,.5],dorf:[1,1,1],dunkel:[1,1.15,1.4]};
let platz=START_ORT,ORT=new A.Observer(START_ORT.lat,START_ORT.lon,120);
const nachtSpeicher={};
function setzePlatz(p){platz=p;ORT=new A.Observer(p.lat,p.lon,120);umriss={h:[...p.h],kontur:p.kontur??null,lampe:p.lampe??null,geschaetzt:!!p.geschaetzt};for(const k in nachtSpeicher)delete nachtSpeicher[k]}

const teile=(ms,o)=>new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',...o}).format(ms);
const uhr=ms=>teile(ms,{hour:'2-digit',minute:'2-digit'});
const datum=ms=>teile(ms,{weekday:'short',day:'numeric',month:'short'});
const datumLang=ms=>teile(ms,{weekday:'long',day:'numeric',month:'long'});
function versatz(ms){const p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Berlin',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(ms).forEach(x=>p[x.type]=+x.value);
 return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-Math.floor(ms/MIN)*MIN}
// Mittag (Ortszeit) des Tages, dessen Nacht n Tage nach der aktuellen beginnt. Bis 8 Uhr früh zählt noch die laufende Nacht.
function mittag(n,jetzt=Date.now()){const x=jetzt-8*STD,l=new Date(x+versatz(x)),u=Date.UTC(l.getUTCFullYear(),l.getUTCMonth(),l.getUTCDate()+n,12);return u-versatz(u)}

const vek=(ra,dec)=>[Math.cos(dec*RAD)*Math.cos(ra*RAD),Math.cos(dec*RAD)*Math.sin(ra*RAD),Math.sin(dec*RAD)];
const norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const winkel=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])))/RAD;
const matrix=ms=>A.Rotation_EQJ_HOR(A.MakeTime(new Date(ms)),ORT).rot;
// Vektor -> [Azimut, Höhe] ohne Refraktion
function hor(m,v){const x=m[0][0]*v[0]+m[1][0]*v[1]+m[2][0]*v[2],y=m[0][1]*v[0]+m[1][1]*v[1]+m[2][1]*v[2],z=m[0][2]*v[0]+m[1][2]*v[1]+m[2][2]*v[2];
 return[(Math.atan2(-y,x)/RAD+360)%360,Math.asin(Math.max(-1,Math.min(1,z)))/RAD]}
function koerper(b,ms){const e=A.Equator(b,A.MakeTime(new Date(ms)),ORT,false,true).vec;return norm([e.x,e.y,e.z])}
// Brennweite in Bildpunkten für ein Kamerabild der Größe b x h: Hauptkamera bei 1×, rund 25 mm auf Kleinbild
const brennweite=(b,h)=>25/43.27*Math.hypot(b,h);
// Oberkante der Hindernisse. Wurde die Dachkante mit dem Handy abgefahren, gilt diese Kontur: alle 1,5° eine Höhe, ab Norden nach Osten.
const STUFE=1.5,PUNKTE=360/STUFE;
// Zieht die Kontur von einem Blickpunkt [Azimut, Höhe] zum nächsten. Wer zurückfährt, überschreibt.
function zieheKontur(k,von,nach){const d=((nach[0]-von[0]+540)%360+360)%360-180;if(!d)return;
 for(let j=Math.ceil(Math.min(von[0],von[0]+d)/STUFE);j<=Math.floor(Math.max(von[0],von[0]+d)/STUFE);j++)k[(j%PUNKTE+PUNKTE)%PUNKTE]=Math.round(Math.max(0,Math.min(85,von[1]+(nach[1]-von[1])*(j*STUFE-von[0])/d))*10)/10}
const abstand=(a,b)=>Math.abs(((a-b+540)%360+360)%360-180),imSektor=(j,i)=>Math.round(j*STUFE/45)%8===i;
// Höchste Stelle je Himmelsrichtung, für Listen und Regler
const hoehenAus=roh=>{const k=glaette(roh).k;return Array.from({length:8},(_,i)=>Math.round(Math.max(...k.filter((_,j)=>imSektor(j,i)))))};
// Aus der von Hand abgefahrenen, zittrigen Kontur werden gerade Dachkanten und senkrechte Wände. Gespeichert bleibt die Messung.
// ecken: [Stelle im Raster, Höhe], wand: Stellen, nach denen die Kante senkrecht springt
const ZITTERN=2;// Grad, so weit darf die gerade Kante von der Messung abweichen
const glattSpeicher=new WeakMap();
// Ein gerader First läuft am Himmel auf einem Großkreis
function gerade(a,ha,b,hb,x){const w=(b-a)*STUFE*RAD;return w<=0?ha:Math.atan((Math.tan(ha*RAD)*Math.sin((b-x)*STUFE*RAD)+Math.tan(hb*RAD)*Math.sin((x-a)*STUFE*RAD))/Math.sin(w))/RAD}
function glaette(roh){let r=glattSpeicher.get(roh);if(r)return r;const N=PUNKTE,um=j=>(j%N+N)%N,m=roh.map((_,j)=>[-1,0,1].map(d=>roh[um(j+d)]).sort((a,b)=>a-b)[1]);
 // Wände: Hier ändert sich die Höhe auf kurzer Strecke stark. Der Sprung kommt an die Stelle der halben Höhe.
 const steil=j=>Math.abs(m[um(j+1)]-m[um(j)])>STUFE*1.6?Math.sign(m[um(j+1)]-m[um(j)]):0,wand=new Set();let start=0;while(start<N&&steil(start-1))start++;
 for(let j=start;j<start+N;j++){const s=steil(j);if(!s)continue;let e=j;while(e<start+N&&steil(e)===s)e++;const a=m[um(j)],b=m[um(e)];
  if(Math.abs(b-a)>=6&&e-j<=8){let q=j;while(q<e-1&&(m[um(q+1)]-(a+b)/2)*s<0)q++;for(let x=j;x<=q;x++)m[um(x)]=a;for(let x=q+1;x<=e;x++)m[um(x)]=b;wand.add(um(q))}j=e-1}
 // Ecken suchen: erst die Wände und mindestens alle 60° eine Stelle, dann dort teilen, wo die Gerade zu weit danebenliegt
 let ecken=new Set([...wand].flatMap(q=>[q,um(q+1)]));if(!ecken.size)ecken.add(m.indexOf(Math.max(...m)));
 for(let neu=true;neu;){neu=false;const l=[...ecken].sort((a,b)=>a-b);l.forEach((a,i)=>{const b=i+1<l.length?l[i+1]:l[0]+N;if(b-a<2)return;let weit=ZITTERN,wo=null;
  for(let x=a+1;x<b;x++){const d=b-a>40?99-Math.abs(x-(a+b)/2):Math.abs(m[um(x)]-gerade(a,m[um(a)],b,m[um(b)],x));if(d>weit){weit=d;wo=x}}
  if(wo!=null){ecken.add(um(wo));neu=true}})}
 // Höhen der Ecken so ausgleichen, dass die Geraden mitten durch die Messung laufen
 const l=[...ecken].sort((a,b)=>a-b),h=l.map(j=>m[j]),n=l.length;
 for(let runde=0;runde<30&&n>1;runde++)for(let i=0;i<n;i++){let z=0,s=0;for(const[seite,q]of[[-1,(i+n-1)%n],[1,(i+1)%n]]){const w=um((l[q]-l[i])*seite)||N;if(seite<0?wand.has(l[q])&&w===1:wand.has(l[i])&&w===1)continue;
   for(let x=seite<0?1:0;x<w;x++){const g=1-x/w;z+=g*(m[um(l[i]+seite*x)]-h[q]*(1-g));s+=g*g}}if(s)h[i]=Math.max(0,z/s)}
 const k=[...m];l.forEach((a,i)=>{const b=i+1<n?l[i+1]:l[0]+N,hb=h[(i+1)%n];for(let x=a;x<b;x++)k[um(x)]=gerade(a,h[i],b,hb,x)});
 r={k,ecken:l.map((j,i)=>[j,h[i]]),wand};glattSpeicher.set(roh,r);return r}
// Eine Richtung von Hand ändern: Dort ersetzt ein gerades Dach die abgefahrene Kontur
function setzeRichtung(d,i,h){d.h[i]=h;if(d.kontur)d.kontur=d.kontur.map((x,j)=>imSektor(j,i)?Math.round(dach(d.h,j*STUFE)*10)/10:x)}
// Lücken schließen: kleine gerade verbinden, in großen gilt weiter die alte Höhe
function fuelleKontur(k,alt){const r=[...k],da=k.map((x,j)=>x==null?-1:j).filter(j=>j>=0);if(!da.length)return null;
 da.forEach((a,n)=>{const b=da[(n+1)%da.length],w=(b-a+PUNKTE)%PUNKTE||PUNKTE;for(let q=1;q<w;q++){const j=(a+q)%PUNKTE;r[j]=Math.round((w*STUFE<=15?k[a]+(k[b]-k[a])*q/w:alt(j*STUFE))*10)/10}});return r}
// Ohne Kontur steht in jeder der acht Richtungen ein Dach mit geradem First.
// Von der Mitte zur Seite wirkt ein gerader First etwas niedriger, daher der Kosinus.
function horizont(az){const k=umriss.kontur&&glaette(umriss.kontur).k;if(k){const x=((az%360+360)%360)/STUFE,j=Math.floor(x),f=x-j;return k[j%PUNKTE]*(1-f)+k[(j+1)%PUNKTE]*f}
 return dach(umriss.h,az)}
function dach(h,az){const i=Math.round(az/45)%8,d=((az-i*45+540)%360-180)*RAD;return Math.atan(Math.tan(Math.min(89,h[i])*RAD)*Math.cos(d))/RAD}
// Stützstellen rundum, an den Hauskanten doppelt, damit die Stufen senkrecht bleiben
const RUNDUM=Array.from({length:240},(_,i)=>i*1.5).flatMap(a=>a%45===22.5?[a-.01,a]:[a]);
// Weicher Verlauf, nur für den Bildausschnitt der Himmelsansicht
function horizontWeich(az){const i=Math.floor(az/45)%8,f=az/45-Math.floor(az/45);return umriss.h[i]*(1-f)+umriss.h[(i+1)%8]*f}
const beiLampe=(az,alt)=>umriss.lampe!=null&&Math.abs((az-umriss.lampe+540)%360-180)<25&&alt<35;

const BILD_OBJ=FIGUREN.filter(f=>BILDER[f.id]).map(f=>({id:f.id,name:f.name,art:'Sternbild',kat:'bilder',v3:vek(f.ra,f.dec),licht:1,reiz:BILDER[f.id][0],t:BILDER[f.id][1],bild:true}));
OBJEKTE.forEach(o=>o.v3=vek(o.ra,o.dec));
const PLAN_OBJ=Object.entries(PLANETEN).map(([k,p])=>({id:k,art:k==='Moon'?'Erdmond':'Planet',kat:'planeten',licht:0,koerper:k,...p}));
const ALLE=[...PLAN_OBJ,...BILD_OBJ,...OBJEKTE];
// Die Sonne steht bewusst nicht in ALLE, sonst käme sie in Nachtlisten, Planung und bei „Am Teleskop“ vor. Was zu ihr gehört, steht in sonne.js.
const SONNE={id:'Sun',name:'Sonne',art:'Unser Stern',kat:'sonne',koerper:'Sun'},objekt=id=>id==='Sun'?SONNE:ALLE.find(o=>o.id===id);
const SONNE_MAX={Moon:-1,Venus:-3,Jupiter:-4,Mercury:-5,Mars:-6,Saturn:-6,Uranus:-12,Neptune:-14};

// Raster einer Nacht: alle 10 Minuten von Sonnenuntergang bis Sonnenaufgang
function nacht(n){const mt=mittag(n);if(nachtSpeicher[mt])return nachtSpeicher[mt];
 const t0=A.MakeTime(new Date(mt)),su=A.SearchRiseSet('Sun',ORT,-1,t0,1).date.getTime(),sa=A.SearchRiseSet('Sun',ORT,1,A.MakeTime(new Date(su)),1).date.getTime();
 const von=Math.floor(su/(10*MIN))*10*MIN,bis=Math.ceil(sa/(10*MIN))*10*MIN,s=[];
 for(let t=von;t<=bis;t+=10*MIN){const m=matrix(t),mv=koerper('Moon',t);s.push({t,m,sonne:hor(m,koerper('Sun',t))[1],mond:hor(m,mv),mv})}
 const mitte=A.MakeTime(new Date((su+sa)/2)),phase=A.MoonPhase(mitte),hell=A.Illumination('Moon',mitte).phase_fraction;
 const dunkel=s.filter(x=>x.sonne<-15);
 const ereig=(b,d)=>{const e=A.SearchRiseSet(b,ORT,d,A.MakeTime(new Date(su-2*STD)),1);return e&&e.date.getTime()<sa+STD?e.date.getTime():null};
 return nachtSpeicher[mt]={n,mt,su,sa,von,bis,s,phase,hell,dunkelVon:dunkel[0]?.t,dunkelBis:dunkel.at(-1)?.t,mondAuf:ereig('Moon',1),mondUnter:ereig('Moon',-1)}}

// Der Tag, auf den die Nacht n folgt: Sonnenauf- und -untergang, Lauf alle 5 Minuten und die Zeiten, in denen die Sonne über den Hindernissen steht
function sonnentag(n){const mt=mittag(n),k='tag'+mt;if(nachtSpeicher[k])return nachtSpeicher[k];
 const ereig=(d,ab)=>A.SearchRiseSet('Sun',ORT,d,A.MakeTime(new Date(ab)),1)?.date.getTime()??null,s=[],zeiten=[];
 for(let t=mt-11*STD;t<=mt+12*STD;t+=5*MIN){const[az,alt]=hor(matrix(t),koerper('Sun',t)),frei=alt>Math.max(2,horizont(az)+1);if(frei){if(s.at(-1)?.frei)zeiten.at(-1)[1]=t;else zeiten.push([t,t])}s.push({t,az,alt,frei})}
 const lang=zeiten.filter(z=>z[1]-z[0]>=20*MIN),hoch=l=>l.reduce((a,b)=>b.alt>a.alt?b:a,{alt:-99});
 return nachtSpeicher[k]={n,mt,sa:ereig(1,mt-12*STD),su:ereig(-1,mt),s,zeiten:lang,hoch:hoch(s),best:lang.length?hoch(s.filter(x=>lang.some(z=>x.t>=z[0]&&x.t<=z[1]))):null}}

// Erster Tag, an dem die Sonne noch frei steht: 0 oder 1. Ist sie für heute hinter den Hindernissen verschwunden, geht es um morgen.
const ersterSonnentag=()=>{const S=sonnentag(0);return Date.now()>(S.zeiten.at(-1)?.[1]??S.su)?1:0};

// Zeitraum "abend" endet um 1 Uhr
const ende=(N,fenster)=>fenster==='abend'?Math.min(N.bis,N.mt+13*STD):N.bis;
// Wann ist ein Objekt an diesem Ort zu sehen, und wann am besten? fenster: 'abend', 'ganz' oder eine Funktion, die zu einer Nacht [Beginn, Ende] liefert
function pruefe(o,N,fenster){
 const grenze=o.koerper?SONNE_MAX[o.koerper]:o.bild?-9:[-10,-13,-15][o.licht],f=typeof fenster==='function'?fenster(N):[0,ende(N,fenster)],spannen=Array.isArray(f[0])?f:[f],sicht=[],kurve=[],lage=[];let best=null,wert=-1;
 // Planeten bewegen sich in einer Nacht kaum: zwischen Anfang und Ende interpolieren
 let a,b;if(o.koerper&&o.koerper!=='Moon'){a=koerper(o.koerper,N.von);b=koerper(o.koerper,N.bis)}
 N.s.forEach((x,i)=>{const f=i/(N.s.length-1),v=o.v3||(a?norm(a.map((q,k)=>q*(1-f)+b[k]*f)):x.mv),h=hor(x.m,v);
  const ok=x.sonne<grenze&&h[1]>horizont(h[0])+(o.bild?6:1);sicht.push(ok);if(ok)lage.push({t:x.t,az:h[0],alt:h[1]});
  if(!ok||!spannen.some(q=>x.t>=q[0]&&x.t<=q[1]))return;
  const abst=winkel(v,x.mv),mond=o.koerper?0:Math.max(0,Math.sin(x.mond[1]*RAD))**.5*N.hell**1.5*(abst<20?1.2:1);
  const w=Math.min(1,.45+h[1]/90)*(1-Math.min(.95,mond*[.12,.5,.85][o.licht]))*(beiLampe(...h)?[.92,.75,.55][o.licht]:1)*(o.koerper?1:HIMMEL[platz.himmel]?.[o.licht]??1);
  kurve.push({t:x.t,w,az:h[0],alt:h[1],mond});if(w>wert){wert=w;best={t:x.t,az:h[0],alt:h[1],v,mond,abst,lampe:beiLampe(...h)}}});
 if(!best)return null;
 const zeiten=[];sicht.forEach((ok,i)=>{if(ok&&!sicht[i-1])zeiten.push([N.s[i].t,N.s[i].t]);if(ok)zeiten.at(-1)[1]=N.s[i].t});
 if(zeiten.reduce((q,z)=>q+z[1]-z[0],0)<20*MIN)return null;
 return{o,best,zeiten,kurve,lage,punkte:o.reiz*wert}}

const PHASEN=['Neumond','Erstes Viertel','Vollmond','Letztes Viertel'];
function phasenname(p){return p<8||p>352?'Neumond':p<82?'zunehmende Sichel':p<98?'erstes Viertel':p<172?'zunehmender Mond':p<188?'Vollmond':p<262?'abnehmender Mond':p<278?'letztes Viertel':'abnehmende Sichel'}
// Formationen nahe der Licht-Schatten-Grenze (Libration vernachlässigt, auf etwa 7° genau)
function mondtipp(p){if(p>170&&p<190)return'Bei Vollmond fehlen die Schatten, die Krater wirken flach. Schön sind jetzt die hellen Strahlen von Tycho und Kopernikus.';
 const t=p<180?90-p:270-p,l=MONDZIELE.map(z=>[...z,p<180?z[1]-t:t-z[1]]).filter(z=>z[3]>-1&&z[3]<25).sort((a,b)=>a[3]-b[3]).slice(0,3);
 return l.length?'Nahe der Licht-Schatten-Grenze: '+l.map(z=>z[0]+' ('+z[2]+')').join('; ')+'.':'Am plastischsten wirken die Krater entlang der Licht-Schatten-Grenze.'}

// ---- Highlights ----
const komma=(x,n=1)=>x.toFixed(n).replace('.',',');
function highlights(tage){const L=[],ab=Date.now(),bis=mittag(tage);
 let q=A.SearchMoonQuarter(A.MakeTime(new Date(ab)));
 while(q.time.date.getTime()<bis){const t=q.time.date.getTime(),art=q.quarter;L.push({t,phase:art,titel:PHASEN[art],text:['Der Himmel bleibt die ganze Nacht mondlos.','Der Halbmond steht am Abend günstig, die Krater am Rand zum Schatten sind besonders plastisch.','Helle Nacht. Gut für Planeten und Doppelsterne, schlecht für Galaxien.','Der Mond geht erst spät auf, die Abende werden dunkel.'][art]});q=A.NextMoonQuarter(q)}
 // Mondlose Abende
 let lauf=null;const zu=()=>{if(lauf&&lauf.b-lauf.a>=1)L.push({t:lauf.t,titel:'Dunkle Abende für Galaxien und Nebel',text:'Vom '+teile(mittag(lauf.a),{day:'numeric',month:'long'})+' bis '+teile(mittag(lauf.b),{day:'numeric',month:'long'})+' ist es bis 1 Uhr nachts mindestens drei Stunden lang dunkel und mondlos.',dunkel:teile(mittag(lauf.a),{day:'numeric',month:'long'})+' bis '+teile(mittag(lauf.b),{day:'numeric',month:'long'}),n:lauf.a,ohneZeit:true});lauf=null};
 for(let n=0;n<tage;n++){const N=nacht(n),d=N.s.filter(x=>x.sonne<-15&&x.mond[1]<0&&x.t<=ende(N,'abend'));if(d.length>=18){lauf??={a:n,t:d[0].t};lauf.b=n}else zu()}zu();
 // Begegnungen
 const fest={Plejaden:vek(56.75,24.12),Aldebaran:vek(68.98,16.51),Pollux:vek(116.33,28.03),Regulus:vek(152.09,11.97),Spika:vek(201.3,-11.16),Antares:vek(247.35,-26.43)};
 const pl=['Mercury','Venus','Mars','Jupiter','Saturn'],paare={};
 for(let n=0;n<tage;n++){const N=nacht(n),p0=pl.map(b=>koerper(b,N.von)),p1=pl.map(b=>koerper(b,N.bis));
  for(let i=0;i<N.s.length;i+=2){const x=N.s[i];if(x.sonne>-5||x.t<ab)continue;const f=i/(N.s.length-1);
   const ziele=[...pl.map((b,k)=>[PLANETEN[b].name,norm(p0[k].map((q,j)=>q*(1-f)+p1[k][j]*f)),true]),...Object.entries(fest).map(([k,v])=>[k,v,false])];
   const merke=(a,b,va,vb,g,artb)=>{const s=winkel(va,vb);if(s>g)return;const ha=hor(x.m,va),hb=hor(x.m,vb);if(ha[1]<4||hb[1]<4)return;
    const frei=ha[1]>horizont(ha[0])&&hb[1]>horizont(hb[0]),k=a+b,e=paare[k]??={a,b,artb},neu={s,t:x.t,az:hb[0],alt:hb[1],v:vb};
    if(!e.min||s<e.min.s)e.min=neu;if(frei&&(!e.frei||s<e.frei.s))e.frei=neu};
   ziele.forEach((z,i)=>{if(x.mond[1]>0)merke('Mond',z[0],x.mv,z[1],6,z[2]);if(z[2])ziele.forEach((y,j)=>{if(j>i)merke(z[0],y[0],z[1],y[1],3.5,true)})})}}
 for(const e of Object.values(paare)){const f=e.frei&&e.frei.s<e.min.s+1.5?e.frei:null,g=f||e.min;
  L.push({t:g.t,az:g.az,alt:g.alt,titel:e.a+' bei '+(e.b==='Plejaden'?'den Plejaden':e.b),kurz:komma(g.s)+'° Abstand, '+richtung(g.az)+', '+Math.round(g.alt)+'° hoch',text:komma(g.s)+'° Abstand, '+Math.round(g.alt)+'° hoch im '+richtung(g.az)+'.'+(f?'':' An deinem Ort wahrscheinlich verdeckt.'),wichtig:g.s<3&&e.artb})}
 // Sternschnuppen
 const jahr=new Date(ab).getFullYear();
 for(const j of[jahr,jahr+1])for(const[name,l,zhr,ra,dec]of METEORE){const ld=(l+1.3969*(j-2000)/100)%360,e=A.SearchSunLongitude(ld,A.MakeTime(new Date(Date.UTC(j,0,1))),370);const t=e?.date.getTime();if(!t||t<ab||t>bis)continue;
  const n=Math.round((mittag(0)+0-0<=t?Math.floor((t-mittag(0))/TAG):0)),N=nacht(n);let b=null;for(const x of N.s)if(x.sonne<-12){const h=hor(x.m,vek(ra,dec))[1],w=h-(x.mond[1]>0?30*N.hell:0)-Math.abs(x.t-t)/STD*3;if(!b||w>b.w)b={w,x,h}}
  if(b)L.push({t:b.x.t,titel:name+' (Sternschnuppen)',kopf:name,kurz:'Sternschnuppen, '+(b.x.mond[1]>0&&N.hell>.3?'der Mond stört':'ohne Mondlicht'),text:'Maximum gegen '+uhr(t)+' Uhr am '+teile(t,{day:'numeric',month:'long'})+'. Unter perfektem Himmel bis zu '+zhr+' pro Stunde, in der Praxis deutlich weniger. '+(b.x.mond[1]>0&&N.hell>.3?'Der Mond stört.':'Kein störendes Mondlicht zur besten Zeit.'),wichtig:zhr>=50})}
 for(const b of['Mercury','Venus']){const e=A.SearchMaxElongation(b,A.MakeTime(new Date(ab))),t=e.time.date.getTime();if(t<bis)L.push({t,titel:PLANETEN[b].name+' in größtem Abstand zur Sonne',kopf:PLANETEN[b].name+' am '+(e.visibility==='morning'?'Morgenhimmel':'Abendhimmel'),kurz:'Größter Abstand zur Sonne',text:Math.round(e.elongation)+'° entfernt, zu sehen am '+(e.visibility==='morning'?'Morgenhimmel.':'Abendhimmel.'),ohneZeit:true})}
 return L.sort((a,b)=>a.t-b.t)}
// Die nächste Sonnenfinsternis am gewählten Ort, die zur Zeit ab noch nicht vorbei ist.
function sonnenfinsternis(ab){const s=A.SearchLocalSolarEclipse(A.MakeTime(new Date(ab)),ORT),ms=e=>e.time.date.getTime(),t=ms(s.peak),von=ms(s.partial_begin),bis=ms(s.partial_end),da=s.peak.altitude>0,p=Math.round(s.obscuration*100),art=da?s.kind:'partial',[az,alt]=hor(matrix(t),koerper('Sun',t));
 return{t,von,bis,teil:s.obscuration,az,alt,titel:{partial:'Partielle',annular:'Ringförmige',total:'Totale'}[art]+' Sonnenfinsternis',kurz:(da?p+' % bedeckt':'Mitte unter dem Horizont')+', nur mit Sonnenfilter',
  text:'Beginn '+uhr(von)+' Uhr, Mitte '+uhr(t)+' Uhr, Ende '+uhr(bis)+' Uhr. '+(!da?'Die Mitte liegt unter dem Horizont, du siehst nur einen Teil. ':(art==='partial'?'Zur Mitte sind hier rund '+p+' % der Sonnenscheibe bedeckt. ':'')+'Die Sonne steht dann '+Math.round(alt)+'° hoch im '+richtung(az)+(alt>horizont(az)?'. ':', an deinem Ort wahrscheinlich verdeckt. '))+'Nur mit Sonnenfilter vor der Öffnung oder Finsternisbrille schauen. Die Brille nie zusammen mit Teleskop oder Fernglas benutzen.'}}
// Oppositionen und Finsternisse ab sofort, denn highlights() führt sie nicht
function spaeter(){const L=[],ab=A.MakeTime(new Date()),max=mittag(400);
 for(const b of['Mars','Jupiter','Saturn']){const t=A.SearchRelativeLongitude(b,0,A.MakeTime(new Date())).date.getTime();if(t<max)L.push({t,titel:PLANETEN[b].name+' in Opposition',kurz:'Die ganze Nacht zu sehen',text:'Die ganze Nacht zu sehen und so hell und groß wie sonst nie in diesem Umlauf. Beste Wochen rund um dieses Datum.'})}
 let m=A.SearchLunarEclipse(ab);while(m.peak.date.getTime()<max){const t=m.peak.date.getTime(),h=hor(matrix(t),koerper('Moon',t))[1];if(h>0)L.push({t,zeit:true,titel:{penumbral:'Halbschattenfinsternis des Mondes',partial:'Partielle Mondfinsternis',total:'Totale Mondfinsternis'}[m.kind],kurz:'Mond '+Math.round(h)+'° hoch',text:'Mitte der Finsternis, Mond '+Math.round(h)+'° hoch.'+(m.kind==='penumbral'?' Nur eine leichte Verfärbung am Mondrand.':'')});m=A.NextLunarEclipse(m.peak)}
 const f=sonnenfinsternis(Date.now());if(f.t<max)L.push({t:f.t,zeit:true,info:'Sun',titel:f.titel,kurz:f.kurz,text:f.text});
 return L.sort((a,b)=>a.t-b.t)}

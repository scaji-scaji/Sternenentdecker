// Bahnen der ISS und heller Kometen, ohne Oberfläche. Die Daten holt GitHub zweimal am Tag (werkzeug/bahndaten.py), der Ort bleibt dabei auf dem Gerät.
const BAHN={iss:null,kometen:null};
const AE=149597870.7,ERDE=6378.14,istPlanet=o=>!!o.koerper&&!o.komet;

// ---- ISS ----
// {stand, von, schritt, p:[x,y,z,…]}: Orte in Zehntelkilometern um die Erdmitte, J2000. Nie ungeprüft übernehmen.
function setzeIss(d){const gut=d&&Number.isFinite(d.stand)&&Number.isFinite(d.von)&&d.schritt>=60&&d.schritt<=600&&Array.isArray(d.p)&&d.p.length>=30&&d.p.length%3===0&&d.p.length<3e4&&d.p.every(Number.isFinite);BAHN.iss=gut?d:null;for(const k in nachtSpeicher)if(k.startsWith('iss'))delete nachtSpeicher[k];return gut}
const issBis=()=>BAHN.iss?(BAHN.iss.von+(BAHN.iss.p.length/3-5)*BAHN.iss.schritt)*1000:0;
// Ort in km, zwischen acht Stützstellen interpoliert (Lagrange)
function issOrt(ms){const d=BAHN.iss,x=(ms/1000-d.von)/d.schritt,i=Math.floor(x)-3,r=[0,0,0];if(i<0||i+8>d.p.length/3)return null;
 for(let a=0;a<8;a++){let w=1;for(let b=0;b<8;b++)if(b!==a)w*=(x-i-b)/(a-b);for(let k=0;k<3;k++)r[k]+=w*d.p[(i+a)*3+k]/10}return r}
// Richtung, Höhe, Abstand in km, von der Sonne beschienen?, Helligkeit (Faustformel: −1,8 mag in 1000 km Abstand, halb beleuchtet)
function issBei(ms){const p=issOrt(ms);if(!p)return null;const T=A.MakeTime(new Date(ms)),b=A.ObserverVector(T,ORT,false),l=[b.x,b.y,b.z].map((q,i)=>p[i]-q*AE),d=Math.hypot(...l),[az,alt]=hor(A.Rotation_EQJ_HOR(T,ORT).rot,l.map(x=>x/d));
 return{t:ms,az,alt,d,p,l,get licht(){return beschienen(p,sonnenRichtung(ms))},get mag(){const w=winkel(l.map(x=>-x/d),sonnenRichtung(ms))*RAD;return-1.8+5*Math.log10(d/1000)-2.5*Math.log10(Math.sin(w)+(Math.PI-w)*Math.cos(w))}}}
const sonnenRichtung=ms=>{const s=A.GeoVector('Sun',A.MakeTime(new Date(ms)),true);return norm([s.x,s.y,s.z])};
// Der Erdschatten als Zylinder. Der Halbschatten dauert bei der ISS nur wenige Sekunden.
const beschienen=(p,s)=>{const k=p[0]*s[0]+p[1]*s[1]+p[2]*s[2];return k>0||Math.sqrt(p[0]**2+p[1]**2+p[2]**2-k*k)>ERDE};
// Überflüge einer Nacht: beschienen, mindestens 10° hoch und bei dunklem Himmel, eine Minute oder länger.
// frei: über den Hindernissen am Ort zu sehen. ende: warum sie verschwindet (schatten | dach | horizont)
const ISS_HOCH=10,ISS_SONNE=-6;
function issNacht(n){const N=nacht(n),k='iss'+N.mt;if(nachtSpeicher[k])return nachtSpeicher[k];const l=[];if(!BAHN.iss)return l;const G=2*MIN,F=10e3;
 for(let t=N.su,lauf=null;t<=N.sa+G;t+=G){const q=t<=N.sa?issBei(t):null;if(q&&q.alt>0){lauf??=t;continue}if(lauf==null)continue;
  const w=[];for(let u=lauf-G;u<t+G;u+=F){const x=issBei(Math.round(u/F)*F);if(x)w.push({t:x.t,az:x.az,alt:x.alt,d:x.d,mag:x.alt>5?x.mag:null,hell:x.alt>=ISS_HOCH&&x.licht})}
  lauf=null;if(!w.some(x=>x.hell)||hor(matrix(w[w.length>>1].t),koerper('Sun',w[w.length>>1].t))[1]>ISS_SONNE)continue;
  // Der längste Abschnitt am Stück, in dem f gilt
  const stueck=f=>{let b=null,a=-1;w.forEach((x,i)=>{if(f(x)){if(a<0)a=i;if(!b||i-a>b[1]-b[0])b=[a,i]}else a=-1});return b&&(b[1]-b[0])*F>=MIN?b:null};
  const ganz=stueck(x=>x.hell),sicht=stueck(x=>x.hell&&x.alt>horizont(x.az)+1),s=sicht||ganz;if(!s)continue;
  const teil=w.slice(s[0],s[1]+1),nach=w[s[1]+1];l.push({n,frei:!!sicht,von:teil[0],bis:teil.at(-1),hoch:teil.reduce((a,x)=>x.alt>a.alt?x:a),mag:Math.min(...teil.map(x=>x.mag)),weg:w.filter(x=>x.alt>0),ende:!nach||nach.alt<ISS_HOCH?'horizont':nach.hell?'dach':'schatten'})}
 return nachtSpeicher[k]=l}
const issWort=m=>m<=-3?'sehr hell':m<=-1.5?'hell':m<=1?'wie ein heller Stern':'eher blass';

// ---- Kometen ----
// Ort um die Sonne in AE, Ekliptik J2000. Eine Rechnung für alle Bahnen: Ellipse, Parabel, Hyperbel (universelle Variable).
const MU=.01720209895**2,SCHIEFE=23.4392911*RAD;
function stumpff(x){if(Math.abs(x)<1e-3)return[1/2-x/24+x*x/720,1/6-x/120+x*x/5040];const s=Math.sqrt(Math.abs(x));return x>0?[(1-Math.cos(s))/x,(s-Math.sin(s))/s**3]:[(1-Math.cosh(s))/x,(Math.sinh(s)-s)/s**3]}
function kometBahn(k,tag){let M=Math.sqrt(MU)*(tag-k.tp),a=(1-k.e)/k.q;if(a>1e-9){const U=2*Math.PI/Math.sqrt(a**3);M-=Math.round(M/U)*U}
 // Gesucht ist u mit q·u + e·u³·C3(a·u²) = M. Die linke Seite wächst immer, deshalb führt Halbieren sicher zum Ziel.
 const f=u=>k.q*u+k.e*u**3*stumpff(a*u*u)[1]-M;let g=1;while(f(g)<0)g*=2;while(f(-g)>0)g*=2;let v=-g,b=g;for(let i=0;i<70&&b-v>1e-14*g;i++){const m=(v+b)/2;f(m)>0?b=m:v=m}
 const u=(v+b)/2,[c2,c3]=stumpff(a*u*u),x=k.q-u*u*c2,y=Math.sqrt(k.q*(1+k.e))*u*(1-a*u*u*c3),[O,w,i]=[k.om,k.w,k.i].map(q=>q*RAD),X=x*Math.cos(w)-y*Math.sin(w),Y=x*Math.sin(w)+y*Math.cos(w);
 return[X*Math.cos(O)-Y*Math.sin(O)*Math.cos(i),X*Math.sin(O)+Y*Math.cos(O)*Math.cos(i),Y*Math.sin(i)]}
const kometId=k=>'komet:'+k.name,bahnVon=id=>BAHN.kometen?.find(k=>kometId(k)===id);
// v: Richtung vom Beobachter (J2000), d: Abstand zur Erde, r: Abstand zur Sonne in AE
function kometOrt(id,ms,mitte=false){const k=bahnVon(id),T=A.MakeTime(new Date(ms)),E=A.HelioVector('Earth',T),b=mitte?{x:0,y:0,z:0}:A.ObserverVector(T,ORT,false);let d=0,p,l;
 for(let i=0;i<3;i++){const[x,y,z]=kometBahn(k,2451545+T.tt-d*.0057755183);p=[x,y*Math.cos(SCHIEFE)-z*Math.sin(SCHIEFE),y*Math.sin(SCHIEFE)+z*Math.cos(SCHIEFE)];l=[p[0]-E.x-b.x,p[1]-E.y-b.y,p[2]-E.z-b.z];d=Math.hypot(...l)}
 return{v:l.map(x=>x/d),d,r:Math.hypot(...p)}}
const kometMag=(id,ms)=>{const k=bahnVon(id),o=kometOrt(id,ms,true);return k.m+5*Math.log10(o.d)+k.k*Math.log10(o.r)};
// Ab dieser Helligkeit zeigt die App einen Kometen als Ziel. Sein Licht verteilt sich auf einen Fleck, schwächere sind im 8-Zöller kaum zu finden.
const KOMET_MAG=10,kometReiz=m=>m<=4?10:m<=6?9:m<=8?7:m<=9?5:4,KOMET_ALT=45*TAG;
const kometName=n=>'Komet '+(/^\d+[PDI]\//.test(n)?n.slice(n.indexOf('/')+1):n);
const kometGrund=name=>({id:'komet:'+name,name:kometName(name),art:'Komet',kat:'kometen',v:'klein',t:'Ein runder, verwaschener Lichtfleck ohne scharfen Rand, meist zur Mitte hin heller. Einen Schweif zeigen im Teleskop nur helle Kometen.'});
// Bei vielen Notizen lebt ein Komet länger als seine Daten. Dann bleibt wenigstens sein Name.
const alterKomet=id=>typeof id==='string'&&/^komet:.{2,60}$/.test(id)?{...kometGrund(id.slice(6)),fehlt:true}:undefined;
// Der Komet, wie er in einer Nacht erscheint, oder null, wenn er dann zu schwach ist
function kometBei(o,ms){const m=kometMag(o.id,ms);return m<=KOMET_MAG?{...kometGrund(o.komet.name),koerper:o.id,komet:o.komet,mag:m,reiz:kometReiz(m),licht:m<=6?1:2}:null}
const magBei=(o,t)=>o.komet?kometMag(o.id,t):o.koerper?A.Illumination(o.koerper,A.MakeTime(new Date(t))).mag:o.mag;
function setzeKometen(d){const z=Number.isFinite,l=(d&&z(d.stand)&&Date.now()-d.stand*1000<KOMET_ALT&&Array.isArray(d.kometen)?d.kometen:[]).filter(k=>k&&typeof k.name==='string'&&/^[\w\/ ().'’\-À-ž]{2,60}$/.test(k.name)&&[k.e,k.q,k.i,k.om,k.w,k.tp,k.m,k.k].every(z)&&k.e>=0&&k.e<5&&k.q>0&&k.q<20).slice(0,20);
 BAHN.kometen=l;for(let i=ALLE.length;i--;)if(ALLE[i].komet)ALLE.splice(i,1);
 for(const k of l){const id=kometId(k),jetzt=()=>kometMag(id,Date.now());ALLE.push({...kometGrund(k.name),koerper:id,komet:k,get mag(){return jetzt()},get reiz(){return kometReiz(jetzt())},get licht(){return jetzt()<=6?1:2}})}return l.length}
// Hellster Tag in den nächsten Wochen: {t, m}
function kometHoch(id,tage=45){let b=null;for(let i=0;i<=tage;i++){const t=Date.now()+i*TAG,m=kometMag(id,t);if(!b||m<b.m)b={t,m}}return b}
const kmText=ae=>Math.round(ae*AE/1e6).toLocaleString('de-DE')+' Millionen km';
function kometHintergrund(o){const k=o.komet,ms=(k.tp-2440587.5)*TAG,a=k.q/(1-k.e),P=k.e<1?a**1.5:Infinity,vorbei=ms<Date.now();
 return`Kometen sind Brocken aus Eis und Staub. In der Nähe der Sonne verdampft das Eis, und eine leuchtende Hülle aus Gas und Staub entsteht. Dieser ${vorbei?'stand':'steht'} der Sonne am ${teile(ms,{day:'numeric',month:'long',year:'numeric'})} am nächsten, mit ${kmText(k.q)} Abstand. ${P<200?'Für einen Umlauf um die Sonne braucht er rund '+(P<20?komma(P):Math.round(P))+' Jahre.':'Für einen Umlauf um die Sonne braucht er mehr als 200 Jahre, falls er überhaupt wiederkommt.'}`}

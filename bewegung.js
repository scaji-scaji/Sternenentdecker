// Himmelskarte folgt dem Handy. Die Rückseite des Handys zeigt auf die Bildmitte.
// Die Himmelsrichtung kommt aus dem Kompass, während das Handy flach und ruhig liegt. Danach führt der Drehsensor sie weiter.
{
const $=i=>document.getElementById(i),{esc}=App,dlg=$('bewegHilfe');
let an=false,glatt=null,tempo=null,verlauf=[],vorlaeufig=0,daz=0,dalt=0,letzte=0,absolut=null,kompass=null,frage=0,bildNr=0,uhrNr=0,wach=null,nah=null,zielOk=false,vorher=null,gesetzt=false,letztes=null,gepeilt=0,pruefNr=0,spur=[],drehsensor=false,stoerung=0,stern=null,pause=false,fuer=null,messort=null;
// Missweisung in Grad (Ost positiv), an das World Magnetic Model für 2027 angepasst, in Mitteleuropa auf etwa 1° genau
const missweisung=(lat,lon)=>{const a=(lat-49)/10,o=(lon-10)/10;return 4.07+.71*a+2.69*o+.06*a*a+1.01*a*o-.24*o*o};
const RUHE=400,ALT=5*60e3,ANLAUF=1500;// ms
const dreh=(a,b)=>((a-b)%360+540)%360-180;
const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Lage des Handys nach W3C: R = Rz(alpha) Rx(beta) Ry(gamma), Erde x = Osten, y = Norden, z = oben
function achsen(alpha,beta,gamma,dreh){const[a,b,g]=[alpha,beta,gamma].map(x=>x*RAD),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
 const x=[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg],y=[-sa*cb,ca*cb,sb],z=[ca*sg+sa*sb*cg,sa*sg-ca*sb*cg,cb*cg],c=Math.cos(dreh*RAD),s=Math.sin(dreh*RAD);
 return{c:z.map(v=>-v),ob:y.map((v,i)=>c*v+s*x[i])}}
const drehe=(v,grad)=>{const c=Math.cos(grad*RAD),s=Math.sin(grad*RAD);return[c*v[0]+s*v[1],-s*v[0]+c*v[1],v[2]]};// Azimut wächst nach Osten
// Android meldet zweierlei: die Lage mit Kompass und die Lage allein aus dem Drehsensor. Ein Magnet in Hülle oder Handy stört den Kompass
// je nach Haltung verschieden, flach am wenigsten. Deshalb gibt der Kompass nur flach und ruhig die Richtung vor, beim Heben zählt der Drehsensor.
function lage(e){if(e.alpha==null||e.beta==null||e.gamma==null)return;const abs=e.type==='deviceorientationabsolute'||e.absolute===true;letzte=Date.now();
 if(abs){absolut=e;if(drehsensor)return}else if(!drehsensor){drehsensor=true;glatt=null}
 letztes=e;
 // Wer die Karte an einem Stern oder vor dem ersten Abgleich selbst ausgerichtet hat, behält diese Ausrichtung. Dann führt nur der Drehsensor.
 if(!abs&&!stern&&!(gesetzt&&!gepeilt)){const neu=absolut?peileAndroid(e):peile(e,kompass);if(kompass==null&&neu!=null){glatt=null;daz=dalt=0}kompass=neu}const n=achsen(e.alpha-(kompass??0),e.beta,e.gamma,screen.orientation?.angle??0);
 glaetteLage(n,e.timeStamp);verlauf.push({t:e.timeStamp,...n});while(verlauf.length>2&&e.timeStamp-verlauf[1].t>VERZUG_MAX)verlauf.shift();
 // Mit Kamera gibt jedes Kamerabild den Takt vor, siehe videoTakt
 if(performance.now()-videoBild>300)bildNr||=requestAnimationFrame(()=>zeichne(true))}
// Nur ein ruhiges Handy wird geglättet, damit das Bild nicht zittert. Je schneller es schwenkt, desto weniger, sonst zieht der Himmel nach.
// Der Rückstand bleibt so bei jedem Tempo unter 1/(2π·FOLGSAM) Grad, rund einem Bildpunkt (Verfahren: 1-Euro-Filter).
const VERZUG_MAX=500;// ms
let aufnahme=null,videoBild=-1e9,verzug=0;
const RUHIG=1.5,FOLGSAM=2;// Hz, Hz je Grad pro Sekunde
function glaetteLage(n,t){if(!glatt){verlauf=[];glatt=n;tempo={t,roh:n,v:[0,0,0,0,0,0]};return}
 const s=Math.max(.004,Math.min(.1,(t-tempo.t)/1000||0)),teil=hz=>1-1/(1+2*Math.PI*hz*s),roh=[...n.c,...n.ob],alt=[...tempo.roh.c,...tempo.roh.ob],v=tempo.v.map((x,i)=>x+teil(1)*((roh[i]-alt[i])/s-x));tempo={t,roh:n,v};
 const k=teil(RUHIG+FOLGSAM*Math.max(Math.hypot(...v.slice(0,3)),Math.hypot(...v.slice(3)))/RAD),zu=(a,b)=>norm(a.map((x,i)=>x+k*(b[i]-x)));glatt={c:zu(glatt.c,n.c),ob:zu(glatt.ob,n.ob)}}
// iPhone: alpha zählt ab einer beliebigen Richtung, webkitCompassHeading ist die magnetische Richtung der Oberkante.
// Der Unterschied wird gemerkt, solange das Handy nicht zu steil steht, denn aufrecht ist der Kompasswert unbrauchbar.
// Es zählt nur ein ruhiges Handy: Der Kompass hinkt Drehungen hinterher, und der Fehler bliebe nach dem Anheben stehen.
function ruhig(e,grenze=5){const t=Date.now();if(spur.at(-1)?.e!==e)spur.push({e,t,a:e.alpha});while(spur.length>1&&(t-spur[1].t>=RUHE||t-spur[0].t>RUHE*4))spur.shift();
 return t-spur[0].t>=RUHE&&spur.every(x=>Math.abs((e.alpha-x.a+540)%360-180)<grenze)}
function peile(e,alt){const k=e.webkitCompassHeading,still=ruhig(e);if(!still||!Number.isFinite(k)||k<0||e.webkitCompassAccuracy<0||Math.abs(e.beta)>65||Math.abs(e.gamma)>45)return alt;
 gepeilt=Date.now();const neu=((e.alpha+k)%360+360)%360;return alt==null?neu:(alt+(((neu-alt+540)%360)-180)*.1+360)%360}
// Drehung zwischen beiden Meldungen um die Senkrechte, aus denselben Achsen des Handys
function unterschied(e){const r=achsen(e.alpha,e.beta,e.gamma,0),a=achsen(absolut.alpha,absolut.beta,absolut.gamma,0);let s=0,c=0;for(const k of['c','ob']){s+=r[k][0]*a[k][1]-r[k][1]*a[k][0];c+=r[k][0]*a[k][0]+r[k][1]*a[k][1]}return((-Math.atan2(s,c)/RAD)%360+360)%360}
function peileAndroid(e){const neu=unterschied(e),still=ruhig(e),flach=Math.abs(e.beta)<35&&Math.abs(e.gamma)<35;
 if(still&&flach){const erst=!gepeilt;gepeilt=Date.now();if(erst){stoerung=0;return neu}return(kompass+dreh(neu,kompass)*.1+360)%360}
 // Vorläufig gibt der Kompass auch gehoben die Richtung vor, aber nur kurz nach dem Start. Danach führt der Drehsensor allein.
 // Ein Magnet oder Metall stört den Kompass in jeder Richtung anders. Glich er weiter ab, wanderte der Himmel nach jedem Schwenk gegen das Zimmer.
 if(!gepeilt){const t=Date.now();if(kompass==null){vorlaeufig=t;stoerung=0;return neu}if(t-vorlaeufig<ANLAUF)return ruhig(e,1.5)?(kompass+dreh(neu,kompass)*.1+360)%360:kompass}
 if(still)stoerung=Math.max(stoerung,Math.abs(dreh(neu,kompass)));return kompass}
// Lage zu einem früheren Zeitpunkt: Ausgleichsgerade durch die Meldungen kurz davor und danach. Weil die späteren schon da sind, glättet das ohne Rückstand,
// auch wenn die Meldungen mal etwas zu früh oder zu spät eintreffen.
const FENSTER=50;// ms
function lageBei(t){let w=0,x=0,xx=0;const p=[];for(const q of verlauf){const d=q.t-t,g=1-Math.abs(d)/FENSTER;if(g>0){p.push([q,d,g]);w+=g;x+=g*d;xx+=g*d*d}}const nenner=w*xx-x*x;
 if(p.length<4||nenner<w*w*25)return zwischen(t);const m=n=>norm([0,1,2].map(j=>{let y=0,xy=0;for(const[q,d,g]of p){y+=g*q[n][j];xy+=g*d*q[n][j]}return(xx*y-x*xy)/nenner}));return{c:m('c'),ob:m('ob')}}
function zwischen(t){const i=verlauf.findIndex(x=>x.t>=t);if(i<0)return glatt;if(!i)return verlauf[0];const a=verlauf[i-1],b=verlauf[i],k=(t-a.t)/(b.t-a.t||1),m=n=>norm(a[n].map((x,j)=>x+k*(b[n][j]-x)));return{c:m('c'),ob:m('ob')}}
function blick(glatt=lageJetzt()){const o=messort||platz,m=missweisung(o.lat,o.lon)+daz;let c=drehe(glatt.c,m),ob=drehe(glatt.ob,m),re=norm(kreuz(c,ob));ob=kreuz(re,c);
 if(dalt){const k=Math.cos(dalt*RAD),s=Math.sin(dalt*RAD),alt=c;c=norm(c.map((v,i)=>v*k+ob[i]*s));ob=norm(ob.map((v,i)=>v*k-alt[i]*s))}return{c,re,ob}}
const lageJetzt=()=>aufnahme!=null&&performance.now()-videoBild<=300?lageBei(aufnahme):glatt;
// sofort: wir sind schon im Zeichentakt des Browsers, die Karte darf nicht noch ein Bild länger warten
function zeichne(sofort=false){bildNr=0;if(!an||!glatt)return;if(fuer){fuer(blick());return}const b=bekannt(),schub=versatz();$('bZustand').textContent=kamText||(b?schub||hinweis():'webkitCompassHeading'in(letztes||{})?'Himmelsrichtung noch unbekannt: Halte das Handy kurz flach und ruhig.':'Dieses Handy meldet keine Himmelsrichtung. Schiebe die Karte, bis sie passt.');$('bLeiste').classList.toggle('offen',!b);App.blicke({...blick(),offen:!b},sofort)}
// Ist Norden bekannt? Bis dahin zeigt das iPhone irgendwohin, und jede Richtungsangabe wäre geraten.
const bekannt=()=>!!absolut||kompass!=null||gesetzt;
// Der Drehsensor läuft langsam davon, deshalb ab und zu neu abgleichen
const minuten=t=>Math.floor((Date.now()-t)/60e3);
const hinweis=()=>pause&&!gepeilt&&!stern?'Nach der Pause: Halte das Handy kurz flach und ruhig, oder richte neu aus.':stern&&drehsensor?minuten(stern.t)<10?'Ausgerichtet auf '+stern.name+'.':'Vor '+minuten(stern.t)+' min auf '+stern.name+' ausgerichtet. Passt es nicht mehr, richte neu aus.':gesetzt||!drehsensor?'':!gepeilt?'Genauer wird es, wenn du das Handy kurz flach und ruhig hältst.':Date.now()-gepeilt>ALT?'Halte das Handy zum Nachstellen kurz flach und ruhig.':'';
const versatz=()=>{const g=Math.round(((daz+540)%360+360)%360-180);return!stern&&(absolut||kompass!=null)?Math.abs(g)<3?'':'Karte um '+Math.abs(g)+'° nach '+(g>0?'rechts':'links')+' verstellt.':''};
// Fast senkrecht kippt die Himmelsrichtung schon bei 1° Bewegung auf die Gegenseite und sagt nichts mehr aus
const ZENIT=80;
// Nach jedem Bild: was steht in der Mitte, und wohin geht es zum gewählten Objekt?
function nachBild({mitte,wahl,anhalt}){if(!an)return;if(!bekannt())anhalt=null;nah=anhalt;zielOk=!!wahl?.peilbar;const b=App.stand(),da=bekannt(),t=(b.hoehe>=ZENIT?'Fast genau über dir, ':da?richtung(b.az)+', ':'')+Math.round(b.hoehe)+'° hoch';$('bZiel').textContent=mitte&&da?mitte.name+',':'';$('bOrt').textContent=b.hoehe<-12?'Heb das Handy an, zum Himmel':t;
 const a=$('bAusrichten');a.hidden=!zielOk&&!anhalt;a.textContent='Auf '+((zielOk?wahl:anhalt)?.name??'')+' ausrichten';$('bWeg').textContent=da&&wahl?wahl.d>4?wahl.name+': noch '+Math.round(wahl.d)+'° nach '+wahl.wohin+(wahl.verdeckt?', gerade verdeckt':''):wahl.verdeckt?wahl.name+' ist hier gerade verdeckt':'':''}
// Die Höhe kommt aus der Schwerkraft und stimmt auf wenige Grad. Größere Korrekturen wären ein Zielfehler und könnten nahe dem Zenit die Richtung umdrehen.
const HOEHE_MAX=5;
function ausrichten(){const o=zielOk&&App.gewaehlt()||nah;if(!o)return;const h=hor(matrix(Date.now()),o.v3||koerper(o.koerper,Date.now())),b=App.stand();gesetzt=true;stern={name:o.name,t:Date.now()};daz+=((h[0]-b.az+540)%360)-180;dalt=Math.max(-HOEHE_MAX,Math.min(HOEHE_MAX,dalt+h[1]-b.hoehe));zeichne()}
const warte=ms=>new Promise(r=>setTimeout(r,ms));
async function starte(){if(await horche()){vorher=App.folgeAn();document.documentElement.classList.add('folgt');$('bLeiste').hidden=false;$('bWeg').textContent='';
 clearInterval(uhrNr);uhrNr=setInterval(()=>App.uhrStellen(),10000);if(App.merken.lies('kamera'))kameraAn();await wachhalten();zeichne()}}
const wachhalten=async()=>{try{const w=await navigator.wakeLock?.request('screen');if(an)wach=w;else w?.release()}catch{}};
// Für die Dachkante: Jede neue Lage geht an f statt an die Himmelskarte. Liefert false, wenn keine Daten ankommen.
async function messe(f,ort){if(an)stopp();fuer=f;messort=ort;if(!await horche())return false;wachhalten();zeichne();return true}
// Wie sicher ist die Himmelsrichtung? 'gut' nach dem Abgleich, 'flach' fehlt er noch, 'keine' ohne Kompass
const kompassStand=()=>gepeilt||absolut&&!drehsensor?'gut':absolut||'webkitCompassHeading'in(letztes||{})?'flach':'keine';
async function horche(){if(an)return false;const nr=++frage;an=true;glatt=null;verlauf=[];absolut=null;drehsensor=false;stoerung=0;stern=null;pause=false;kompass=null;letzte=0;daz=dalt=0;gesetzt=false;letztes=null;gepeilt=0;spur=[];$('folgen').disabled=true;
 // Das iPhone fragt um Erlaubnis. Die Frage muss direkt auf den Tipp folgen.
 try{await window.DeviceOrientationEvent?.requestPermission?.()}catch{}
 if(nr!==frage)return false;for(const n of['deviceorientationabsolute','deviceorientation'])addEventListener(n,lage);
 for(let i=0;i<20&&!letzte;i++)await warte(150);$('folgen').disabled=false;if(nr!==frage)return false;
 if(!letzte){stopp();dlg.showModal();return false}return true}
function stopp(){frage++;kameraAus();fuer=messort=null;const lief=vorher;an=false;vorher=null;for(const n of['deviceorientationabsolute','deviceorientation'])removeEventListener(n,lage);clearInterval(uhrNr);wach?.release?.().catch(()=>{});wach=null;$('folgen').disabled=false;$('bLeiste').hidden=true;document.documentElement.classList.remove('folgt');if(lief)App.folgeAus(lief)}
// ---- Kamerabild hinter dem Himmel: zeigt an jedem Ort, was gerade verdeckt ist ----
const video=$('himmelKamera'),kKnopf=$('bKamera');let strom=null,kamNr=0,kamText='';
// Ein Kamerabild ist beim Anzeigen schon etwas alt. Der Himmel wird deshalb für den Augenblick der Aufnahme gezeichnet, sonst schwimmt er beim Schwenken über dem Bild.
// Nennt der Browser die Aufnahmezeit nicht oder zu spät, gleicht der gemessene Zusatzverzug das aus, siehe messeVerzug.
// Die Aufnahmezeit schwankt von Bild zu Bild, die Zeit im Videostrom (mediaTime) läuft gleichmäßig. Ihr Abstand wird deshalb nur langsam nachgeführt.
let abstandZeit=null,letzteZeit=null;
function gleichmaessig(t,strom){if(!Number.isFinite(strom)||strom===letzteZeit)return t;letzteZeit=strom;const a=t-strom*1000;abstandZeit=abstandZeit==null||Math.abs(a-abstandZeit)>100?a:abstandZeit+.05*(a-abstandZeit);return strom*1000+abstandZeit}
function videoTakt(nr){video.requestVideoFrameCallback?.((jetzt,{captureTime:t,mediaTime})=>{if(nr!==kamNr||!strom)return;videoTakt(nr);const da=t>0&&jetzt>=t&&jetzt-t<VERZUG_MAX/2;t=gleichmaessig(da?t:jetzt,mediaTime);massTakt(t);if(!da&&!zusatz){aufnahme=null;videoBild=-1e9;return}aufnahme=t-zusatz;videoBild=performance.now();const alt=jetzt-aufnahme;verzug=verzug?verzug+.1*(alt-verzug):alt;zeichne(true)})}
// ---- Maßstab des Kamerabildes messen ----
// Wie stark eine Handykamera vergrößert, sagt der Browser nicht. Viele Handys schneiden das Livebild zu, dann wandert das Zimmer schneller als der Himmel.
// Deshalb vergleicht die App beim Schwenken zwei Kamerabilder: Bei welchem Maßstab passt die gemessene Drehung zur Verschiebung im Bild?
const LANG=160,STUFEN=Array.from({length:13},(_,i)=>i*20);let bilder=[],mass=[],verz=[],zuletzt=0,versuche=0,zusatz=0;
function graubild(){const w=video.videoWidth,h=video.videoHeight;if(!w||!h)return null;const k=LANG/Math.max(w,h),b=Math.round(w*k),H=Math.round(h*k),l=document.createElement('canvas');l.width=b;l.height=H;const x=l.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(video,0,0,b,H);const d=x.getImageData(0,0,b,H).data,g=new Float32Array(b*H);for(let i=0;i<g.length;i++)g[i]=.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2];return{g,b,h:H}}
// Ähnlichkeit beider Bilder (1 = gleich), wenn das neue bei der Brennweite f auf das alte zurückgedreht wird. M dreht Blickachsen des neuen in die des alten.
function gleich(A,B,M,f){const{b,h}=A;let n=0,sa=0,sb=0,aa=0,bb=0,ab=0;for(let j=1;j<h;j+=2)for(let i=1;i<b;i+=2){const x=(i-b/2)/f,y=(h/2-j)/f,t=M[2][0]*x+M[2][1]*y+M[2][2];if(t<.3)continue;const u=(M[0][0]*x+M[0][1]*y+M[0][2])/t*f+b/2,v=h/2-(M[1][0]*x+M[1][1]*y+M[1][2])/t*f;if(u<0||v<0||u>=b-1||v>=h-1)continue;
  const p=u|0,q=v|0,r=u-p,s=v-q,o=q*b+p,a=(A.g[o]*(1-r)+A.g[o+1]*r)*(1-s)+(A.g[o+b]*(1-r)+A.g[o+b+1]*r)*s,c=B.g[j*b+i];n++;sa+=a;sb+=c;aa+=a*a;bb+=c*c;ab+=a*c}
 if(n<b*h/16)return-1;const va=aa/n-(sa/n)**2,vb=bb/n-(sb/n)**2;return va<16||vb<16?-1:(ab/n-sa*sb/n/n)/Math.sqrt(va*vb)}
// Faktor zur angenommenen Brennweite oder null, wenn die Bilder nichts Eindeutiges hergeben (zu dunkel, zu gleichförmig, etwas hat sich bewegt)
function messeMassstab(A,B,M){const f=brennweite(A.b,A.h),von=.7,S=.04,w=Array.from({length:24},(_,i)=>gleich(A,B,M,f*(von+i*S)));const i=w.indexOf(Math.max(...w));if(i<3||i>20||w[i]<.5||w[i]-Math.max(w[i-3],w[i+3])<.03)return null;
 return von+S*(i+(w[i-1]-w[i+1])/(2*(w[i-1]-2*w[i]+w[i+1])))}
const achsenbild=l=>{const re=norm(kreuz(l.c,l.ob));return[re,kreuz(re,l.c),l.c]};
// Mitte der Messungen, sobald mindestens drei da sind und die meisten zusammenpassen
const einig=(l,passt)=>{if(l.length<3)return null;const m=[...l].sort((x,y)=>x-y)[l.length>>1];return l.filter(x=>passt(x,m)).length>=l.length*.6?m:null};
// Drehung vom neuen zum alten Bild, k: angenommener Zusatzverzug als Nummer in STUFEN
const zurueck=(A,B,k)=>{const a=achsenbild(A.lagen[k]),n=achsenbild(B.lagen[k]);return a.map(x=>n.map(y=>mal(x,y)))};
// Um wie viel ms ist das Kamerabild älter, als der Browser angibt? Sichtbar, wenn sich das Handy beim einen Bild schneller dreht als beim anderen.
function messeVerzug(A,B){const f=brennweite(A.g.b,A.g.h)*App.passung(),w=STUFEN.map((_,k)=>gleich(A.g,B.g,zurueck(A,B,k),f)),i=w.indexOf(Math.max(...w));
 if(i===STUFEN.length-1||w[i]<.5||w[i]-Math.min(...w)<.05)return null;return i?STUFEN[i]+20*(w[i-1]-w[i+1])/(2*(w[i-1]-2*w[i]+w[i+1])):0}
function massTakt(t){if(App.merken.lies('kameraHand')||!glatt||verlauf.length<3)return;const jetzt=performance.now();if(jetzt-zuletzt<200)return;const l=lageBei(t),[re,ob]=achsenbild(l),schnell=(a,b)=>[re,ob].map(x=>(mal(b.c,x)-mal(a.c,x))/RAD/.06),v=schnell(l,lageBei(t-60)),v2=schnell(lageBei(t-120),lageBei(t-180)),tempo=Math.hypot(...v),ruhe=Math.max(tempo,Math.hypot(...v2))<4;
 // Ganz schnelle Schwenks verwischen das Bild
 if(tempo>45)return;bilder=bilder.filter(x=>jetzt-x.t<6000&&x.kompass===kompass);const letztes=bilder.at(-1);// Steht das Handy nach einem Schwenk still, lohnt sich an derselben Stelle noch ein Bild
 if(letztes&&winkel(letztes.lagen[0].c,l.c)<2&&(letztes.ruhe||!ruhe))return;zuletzt=jetzt;const g=graubild();if(!g)return;
 const neu={g,v,v2,ruhe,t:jetzt,kompass,lagen:STUFEN.map(d=>lageBei(t-d))};
 const paare=bilder.filter(x=>x.g.b===g.b&&x.g.h===g.h).map(x=>({x,d:winkel(x.lagen[0].c,l.c),dv:Math.hypot(x.v[0]-v[0],x.v[1]-v[1]),dv2:Math.hypot(x.v2[0]-v2[0],x.v2[1]-v2[1])})).filter(p=>p.d>=5&&p.d<=18);
 // Maßstab: Beide Bilder bei gleichem Tempo, auch kurz davor, dann hebt sich ein unbekannter Verzug auf. Verzug: bei möglichst verschiedenem Tempo, wenn der Maßstab feststeht.
 const gleichschnell=paare.filter(p=>p.dv<6&&p.dv2<6).sort((a,b)=>Math.abs(a.d-10)-Math.abs(b.d-10))[0],anders=paare.filter(p=>p.dv>12).sort((a,b)=>b.dv-a.dv)[0];
 if(gleichschnell){versuche++;const p=messeMassstab(gleichschnell.x.g,g,zurueck(gleichschnell.x,neu,STUFEN.indexOf(Math.round(zusatz/20)*20)));if(p){mass=[...mass.slice(-14),p];const m=einig(mass,(x,m)=>Math.abs(x/m-1)<.06);if(m)App.passe(m)}}
 else if(anders&&mass.length>2){const q=messeVerzug(anders.x,neu);if(q!=null){verz=[...verz.slice(-14),q];const m=einig(verz,(x,m)=>Math.abs(x-m)<30);if(m!=null){zusatz=m;App.merken.setz('kameraVerzug',Math.round(m))}}}
 bilder=[...bilder.slice(-5),neu]}
const zeigeKnopf=()=>kKnopf.setAttribute('aria-pressed',!!strom);
async function kameraAn(){const nr=++kamNr;kamText='';let s;try{s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}}})}
 catch(x){if(nr!==kamNr)return;App.merken.setz('kamera',false);kamText=x?.name==='NotAllowedError'?'Die Kamera ist gesperrt. Erlaube sie in den Einstellungen des Browsers.':'Die Kamera lässt sich nicht öffnen.';zeichne();setTimeout(()=>{if(nr===kamNr){kamText='';zeichne()}},8000);return}
 if(nr!==kamNr||!an||!vorher){s.getTracks().forEach(t=>t.stop());return}
 strom=s;const zv=App.merken.lies('kameraVerzug');zusatz=Number.isFinite(zv)&&zv>=0&&zv<=240?zv:0;video.srcObject=s;video.hidden=false;video.play().catch(()=>{});videoTakt(nr);zeigeKnopf();
 // Das Bild füllt den Schirm, was übersteht, ist abgeschnitten
 App.kamera(()=>{const b=video.videoWidth||3,h=video.videoHeight||4;return brennweite(b,h)*Math.max(video.clientWidth/b,video.clientHeight/h)},video)}
function kameraAus(){kamNr++;kamText='';aufnahme=abstandZeit=letzteZeit=null;videoBild=-1e9;verzug=0;bilder=[];mass=[];verz=[];versuche=0;if(!strom)return;strom.getTracks().forEach(t=>t.stop());strom=null;video.srcObject=null;video.hidden=true;zeigeKnopf();App.kamera(null)}
kKnopf.onclick=()=>{const zu=!!strom;App.merken.setz('kamera',!zu);zu?kameraAus():kameraAn()};
video.addEventListener('loadedmetadata',()=>zeichne());
// Im Hintergrund die Kamera freigeben und danach wieder öffnen
document.addEventListener('visibilitychange',()=>{if(!an||!vorher)return;if(document.hidden)kameraAus();else if(App.merken.lies('kamera'))kameraAn()});
// ---- Richtung prüfen: zeigt, was der Sensor meldet, damit sich ein Fehler eingrenzen lässt ----
const grad=x=>Math.round((x%360+360)%360)+'°',pr=$('richtungHilfe');
function werte(){const e=letztes;if(!e)return[];const h=e.webkitCompassHeading,g=e.webkitCompassAccuracy,ios='webkitCompassHeading'in e,mw=missweisung(platz.lat,platz.lon),{ob,c}=achsen(e.alpha-(kompass??0),e.beta,e.gamma,0),b=App.stand();
 return[['App',document.querySelector('#neues summary b').textContent],['Oberkante zeigt nach',c[2]<-.4&&(absolut||kompass!=null)?grad(Math.atan2(ob[0],ob[1])/RAD)+' (magnetisch)':'Halte das Handy flach'],['Karte zeigt nach',b.hoehe>=ZENIT?'fast genau über dir, '+Math.round(b.hoehe)+'° hoch':bekannt()?richtung(b.az)+', '+grad(b.az)+', '+Math.round(b.hoehe)+'° hoch':'unbekannt'],
  ['Kompass',absolut?'Android, meldet keine Genauigkeit':ios?(g<0||!Number.isFinite(h)?'iPhone, noch kein Wert':'iPhone, auf ±'+Math.round(g)+'° genau'):'keiner'],...(drehsensor?[['Abgeglichen',gepeilt?'vor '+Math.round((Date.now()-gepeilt)/1000)+' s':'noch nicht']]:[]),...(absolut&&drehsensor?[['Kompass beim Heben','bis '+Math.round(stoerung)+'° daneben, nicht verwendet']]:[]),
  ...(strom?[['Kamerabild',verzug?Math.round(verzug)+' ms alt, ausgeglichen':'ohne Aufnahmezeit, nicht ausgeglichen'],['Maßstab der Kamera',App.passung().toFixed(2).replace('.',',')+(App.merken.lies('kameraHand')?', von Hand angeglichen':mass.length>2?', gemessen':App.passung()!==1?', gemerkt':', noch nicht gemessen ('+mass.length+' von '+versuche+' Versuchen brauchbar)')]]:[]),
  ...(stern?[['Ausgerichtet','auf '+stern.name+', vor '+minuten(stern.t)+' min'+(drehsensor?', Kompass außen vor':'')]]:[]),['Karte verstellt',Math.round(((daz+540)%360+360)%360-180)+'° seitlich, '+Math.round(dalt)+'° in der Höhe'],['Missweisung',mw.toFixed(1).replace('.',',')+'°, schon eingerechnet'],['Lage',[e.alpha,e.beta,e.gamma].map(x=>Math.round(x)).join(' / ')+', Bild '+(screen.orientation?.angle??0)+(ios?', Rohwert '+Math.round(h):'')]]}
const pruefe=()=>{$('rpWerte').innerHTML=werte().map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('');$('rpZurueck').hidden=!daz&&!dalt&&!stern&&!App.merken.lies('kameraHand')};
$('bPruefen').onclick=()=>{$('rpStand').textContent='';pruefe();clearInterval(pruefNr);pruefNr=setInterval(pruefe,300);pr.showModal();pr.querySelector('.rolle').scrollTop=0};
pr.addEventListener('close',()=>clearInterval(pruefNr));$('rpZu').onclick=()=>pr.close();
$('rpZurueck').onclick=()=>{daz=dalt=0;gesetzt=false;stern=null;gepeilt=0;App.merken.setz('kameraHand',false);if(absolut)kompass=null;zeichne();pruefe();$('rpStand').textContent='Die Karte richtet sich wieder nur nach dem Kompass.'};
$('rpKopieren').onclick=async()=>{const t=[...werte().map(x=>x.join(': ')),navigator.userAgent].join('\n');try{await navigator.clipboard.writeText(t);$('rpStand').textContent='Kopiert.'}catch{$('rpStand').textContent='Kopieren ging nicht. Mach stattdessen ein Bildschirmfoto.'}};
$('folgen').onclick=starte;$('bEnde').onclick=stopp;$('bAusrichten').onclick=ausrichten;$('bZu').onclick=()=>dlg.close();
// Im Hintergrund ruht der Drehsensor und zählt danach vielleicht ab einer anderen Richtung. Die alte Ausrichtung gilt dann nicht mehr.
document.addEventListener('visibilitychange',()=>{if(an&&document.hidden&&drehsensor){daz=dalt=0;gesetzt=false;stern=glatt=kompass=null;gepeilt=0;spur=[];pause=true}
 if(an&&!document.hidden&&vorher)navigator.wakeLock?.request('screen').then(w=>wach=w).catch(()=>{})});
window.Bewegung={messeMassstab,messe,kompassStand,an:()=>an&&!!vorher,stopp,nachBild,achsen,peile,missweisung,schiebe(x){if(!bekannt())gesetzt=true;daz+=x;zeichne()}};

}

// Wolkenkarte: Vorhersage Stunde für Stunde durch die Nacht, zum Zoomen und Verschieben.
// Die feinen Bilder erzeugt werkzeug/wolkenbilder.py alle drei Stunden aus Daten des Deutschen Wetterdienstes.
// Fehlen sie, springt ein grobes Punktraster von Open-Meteo ein.
{
const $=i=>document.getElementById(i),{wolkenwort,holeJson,wetterOrt}=App,dlg=$('wolkenkarte'),cv=$('wBild'),knopf=$('wSpielen'),regler=$('wZeit');
const BILDER='https://raw.githubusercontent.com/scaji-scaji/Sternenentdecker/wolkenbilder/',GRAD=111.2,START_KM=260,MIN_KM=60,MAX_KM=1100;
let k=null,nr=0,lauf=0,karte=null,index=null,bildNr=0;
// k: Ort und Nacht, dazu die geladene Quelle q {grenzen, stunden, bilder, …}. s: Ausschnitt mit Mitte in km und Breite in km
let s=null;
const neueFlaeche=(b,h)=>Object.assign(document.createElement('canvas'),{width:b,height:h});
// Ebene Karte rund um den Ort: x nach Osten, y nach Süden, in Kilometern
const kmX=lon=>(lon-k.lon)*GRAD*k.stauch,kmY=lat=>(k.lat-lat)*GRAD;

// ---- Wolkenbilder ----
const zeitVon=m=>Date.UTC(+m.slice(0,4),+m.slice(4,6)-1,+m.slice(6,8),+m.slice(8,10));
async function holeIndex(){if(index&&Date.now()-index.geholt<10*MIN)return index;const d=await holeJson(BILDER+'stand.json');return index={...d,geholt:Date.now()}}
// Das feine Modell reicht zwei Tage und deckt Mitteleuropa ab, das gröbere fünf Tage und Europa
async function feineQuelle(N){const d=await holeIndex(),von=Math.floor(N.von/STD)*STD,bis=Math.ceil(N.bis/STD)*STD;
 for(const n of['d2','eu']){const m=d[n];if(!m||Date.now()-m.beginn*1000>30*STD)continue;const[w,su,o,no]=m.grenzen;
  if(k.lon<w+2||k.lon>o-2||k.lat<su+1.4||k.lat>no-1.4||zeitVon(m.stunden.at(-1))<N.bis-STD)continue;
  const l=m.stunden.filter(x=>zeitVon(x)>=von&&zeitVon(x)<=bis);if(l.length<2)continue;
  return{grenzen:m.grenzen,stunden:l.map(zeitVon),bilder:l.map(()=>null),holen:i=>holeBild(`${BILDER}${n}/${l[i]}.webp?${encodeURIComponent(m.lauf)}`),stand:m.beginn*1000,quelle:n}}
 return null}
// Grau wird zu Deckkraft, die Farbe kommt erst beim Zeichnen dazu
async function holeBild(url){const b=new Image();b.crossOrigin='anonymous';b.src=url;await b.decode();const c=neueFlaeche(b.naturalWidth,b.naturalHeight),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);
 const d=x.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4)d.data[i+3]=d.data[i];x.putImageData(d,0,0);return c}
async function groberErsatz(N){const SP=11,ZE=13,KM=26,p=[];for(let y=0;y<ZE;y++)for(let x=0;x<SP;x++)p.push([k.lat+(ZE/2-.5-y)*KM/GRAD,k.lon+(x-SP/2+.5)*KM/GRAD/k.stauch]);
 const iso=t=>new Date(t).toISOString().slice(0,16),l=await holeJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.map(x=>x[0].toFixed(2)).join()}&longitude=${p.map(x=>x[1].toFixed(2)).join()}&hourly=cloud_cover&models=dwd_icon_seamless&start_hour=${iso(Math.floor(N.von/STD)*STD)}&end_hour=${iso(Math.ceil(N.bis/STD)*STD)}&timeformat=unixtime&timezone=GMT`);
 if(!Array.isArray(l)||l.length!==p.length)throw Error('unerwartete Antwort');const stunden=[],bilder=[];
 l[0].hourly.time.forEach((t,i)=>{const w=l.map(x=>x.hourly.cloud_cover[i]);if(w.filter(Number.isFinite).length>w.length*.9){stunden.push(t*1000);bilder.push(weich(w,SP,ZE))}});
 if(!stunden.length)throw Error('keine Wolkendaten');return{grenzen:[p[0][1],p.at(-1)[0],p.at(-1)[1],p[0][0]],stunden,bilder,stand:Date.now(),quelle:'raster'}}
// Weicher Übergang zwischen den Rasterpunkten (kubischer Spline)
function weich(w,sp,ze){const F=12,B=(sp-1)*F,H=(ze-1)*F,c=neueFlaeche(B,H),x=c.getContext('2d',{willReadFrequently:true}),d=x.createImageData(B,H),g=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];
 for(let j=0;j<H;j++)for(let i=0;i<B;i++){const u=(i+.5)/F,v=(j+.5)/F,x0=Math.floor(u),y0=Math.floor(v),gx=g(u-x0),gy=g(v-y0);let s=0,n=0;
  for(let b=0;b<4;b++)for(let a=0;a<4;a++){const q=w[Math.max(0,Math.min(ze-1,y0+b-1))*sp+Math.max(0,Math.min(sp-1,x0+a-1))];if(Number.isFinite(q)){s+=q*gx[a]*gy[b];n+=gx[a]*gy[b]}}
  d.data.fill(255,(j*B+i)*4,(j*B+i)*4+3);d.data[(j*B+i)*4+3]=n?s/n*2.55:0}x.putImageData(d,0,0);return c}
function wertAmOrt(b){return b.wert??=misst(b)}
function misst(b){const[w,su,o,no]=k.q.grenzen,x=Math.floor((k.lon-w)/(o-w)*b.width),y=Math.floor((no-k.lat)/(no-su)*b.height),d=b.getContext('2d').getImageData(x-1,y-1,3,3).data;let s=0;for(let i=3;i<36;i+=4)s+=d[i];return Math.round(s/9/2.55)}

// ---- Grundkarte: Küsten, Grenzen, Flüsse, Orte ----
async function ladeKarte(){return karte??=await(await fetch('grundkarte.json')).json()}
function linien(l){const p=new Path2D();for(const v of l){let a=0,b=0;for(let i=0;i<v.length;i+=2){a+=v[i];b+=v[i+1];const x=kmX(a/200),y=kmY(b/200);i?p.lineTo(x,y):p.moveTo(x,y)}}return p}

// ---- Zeichnen ----
function grenzen(){const[w,su,o,no]=k.q.grenzen;return[kmX(w),kmY(no),kmX(o),kmY(su)]}
function klemme(){const W=cv.clientWidth,H=cv.clientHeight;if(!W||!k?.q)return;const[x0,y0,x1,y1]=grenzen(),q=H/W;
 s.km=Math.max(MIN_KM,Math.min(MAX_KM,x1-x0,(y1-y0)/q,s.km));const h=s.km/2,v=s.km*q/2;s.x=Math.max(x0+h,Math.min(x1-h,s.x));s.y=Math.max(y0+v,Math.min(y1-v,s.y));
 $('wMitte').hidden=Math.hypot(s.x,s.y)<s.km*.04&&Math.abs(s.km-START_KM)<START_KM*.1;$('wNah').disabled=s.km<=MIN_KM*1.01;$('wWeit').disabled=s.km>=Math.min(MAX_KM,x1-x0,(y1-y0)/q)*.99}
const male=()=>{bildNr||(bildNr=requestAnimationFrame(()=>{bildNr=0;zeichne()}))};
function zeichne(){if(!dlg.open||!k?.q)return;const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(3,devicePixelRatio||1);if(!W||!H)return;klemme();
 if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
 const c=cv.getContext('2d'),stil=getComputedStyle(document.documentElement),f=n=>stil.getPropertyValue(n).trim(),schrift='"Nunito Sans",system-ui,sans-serif',m=W/s.km,X=x=>W/2+(x-s.x)*m,Y=y=>H/2+(y-s.y)*m;
 c.setTransform(d,0,0,d,0,0);c.globalAlpha=1;c.fillStyle=f('--tief');c.fillRect(0,0,W,H);
 // Wolken: zwischen zwei Stunden überblenden, dann in einer Farbe einfärben
 const i=Math.floor(k.i),rest=k.i-i,[x0,y0,x1,y1]=grenzen(),w=k.wolken??=neueFlaeche(1,1),wd=Math.min(2,d);if(w.width!==Math.round(W*wd)||w.height!==Math.round(H*wd)){w.width=Math.round(W*wd);w.height=Math.round(H*wd)}
 const wc=w.getContext('2d');wc.setTransform(wd,0,0,wd,0,0);wc.globalCompositeOperation='source-over';wc.clearRect(0,0,W,H);wc.globalCompositeOperation='lighter';wc.imageSmoothingQuality='high';
 for(const[b,a]of[[k.q.bilder[i],1-rest],[rest?k.q.bilder[i+1]:null,rest]])if(b&&a){wc.globalAlpha=a;wc.drawImage(b,X(x0),Y(y0),(x1-x0)*m,(y1-y0)*m)}
 wc.globalAlpha=1;wc.globalCompositeOperation='source-in';wc.fillStyle=f('--wolke');wc.fillRect(0,0,W,H);
 c.globalAlpha=.88;c.drawImage(w,0,0,W,H);c.globalAlpha=1;c.textAlign='center';c.lineJoin='round';
 if(k.pfade){c.save();c.translate(X(0),Y(0));c.scale(m,m);const zug=(p,farbe,b,a,strich)=>{c.globalAlpha=a;c.strokeStyle=f(farbe);c.lineWidth=b/m;c.setLineDash(strich?strich.map(x=>x/m):[]);c.stroke(p)};
  if(s.km<700)zug(k.pfade.fluss,'--karte',1.1,.75);zug(k.pfade.see,'--karte',1.1,.8);if(s.km<900)zug(k.pfade.land,'--karte',1,.7,[4,3]);zug(k.pfade.grenze,'--karte',2,.95);zug(k.pfade.kueste,'--karte',1.6,.95);c.restore()}
 const mx=X(0),my=Y(0),belegt=[];
 // Text mit dunklem Rand, nur wenn noch Platz ist
 const text=(t,x,y,groesse,fett)=>{c.font=(fett?700:600)+' '+groesse+'px '+schrift;const b=c.measureText(t).width/2+5,r=[x-b,y-groesse-1,x+b,y+14];if(!fett&&(r[0]<2||r[2]>W-2||r[1]<2||r[3]>H-2||belegt.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1])))return false;
  belegt.push(r);c.lineWidth=4;c.strokeStyle=f('--tief');c.strokeText(t,x,y);c.fillStyle=f('--ink');c.fillText(t,x,y);return true};
 const punkt=(x,y,r,farbe)=>{c.beginPath();c.arc(x,y,r,0,7);c.lineWidth=3;c.strokeStyle=f('--tief');c.stroke();c.fillStyle=farbe;c.fill()};
 // Knöpfe rechts unten freihalten
 belegt.push([W-56,H-156,W,H]);
 const ringe=(s.km<120?[10,25]:s.km<450?[50,100]:[100,200]);
 for(const r of ringe){c.save();c.setLineDash([3,5]);c.lineWidth=1.3;c.strokeStyle=f('--akzent');c.beginPath();c.arc(mx,my,r*m,0,7);c.stroke();c.restore()}
 punkt(mx,my,7,f('--akzent'));if(mx>-60&&mx<W+60&&my>0&&my<H+30){let name=k.name;c.font='700 15px '+schrift;while(name.length>4&&c.measureText(name).width>W*.6)name=name.slice(0,-2).trimEnd()+'…';text(name,mx,my-13,15,true)}
 for(const r of ringe)text(r+' km',mx,my+r*m+4,12);
 let n=0;for(const[t,a,o]of karte?.orte||[]){if(n>=11)break;const x=X(kmX(o)),y=Y(kmY(a));if(x<0||x>W||y<0||y>H||Math.hypot(x-mx,y-my)<24)continue;if(text(t,x,y-8,13)){punkt(x,y,2.5,f('--ink'));n++}}}

// ---- Zeit ----
// Der Dienst liefert volle Stunden (weit im Voraus alle drei). Dazwischen wird überblendet, der Regler springt in halben Stunden.
const HALB=30*MIN,zeitBei=i=>{const l=k.q.stunden,a=Math.floor(i);return l[a]+(i-a)*((l[a+1]??l[a])-l[a])};
function stelleVon(t){const l=k.q.stunden;let a=0;while(a<l.length-2&&l[a+1]<=t)a++;return l.length<2?0:Math.max(0,Math.min(l.length-1,a+(t-l[a])/(l[a+1]-l[a])))}
function zeige(i){k.i=Math.max(0,Math.min(k.q.stunden.length-1,i));const l=k.q.stunden,n=Math.round((zeitBei(k.i)-l[0])/HALB),t=l[0]+n*HALB,j=stelleVon(t),a=Math.floor(j),b1=k.q.bilder[a],b2=j>a?k.q.bilder[a+1]:b1,c=b1&&b2?Math.round(wertAmOrt(b1)*(1-j+a)+wertAmOrt(b2)*(j-a)):null,satz=c==null?'wird geladen':`${wolkenwort(c)}, ${c} % Wolken`;
 regler.value=n;regler.setAttribute('aria-valuetext',uhr(t)+' Uhr');$('wUhr').textContent=uhr(t)+' Uhr';$('wHier').textContent=satz;cv.setAttribute('aria-label',`Wolkenkarte rund um ${k.name}, ${uhr(t)} Uhr. Am Ort ${satz}. Ziehen verschiebt, zwei Finger zoomen.`);male()}
function halt(){if(lauf)cancelAnimationFrame(lauf);lauf=0;knopf.textContent='Abspielen'}
function spiele(){if(lauf){halt();return zeige(stelleVon(k.q.stunden[0]+regler.value*HALB))}if(k.i>=k.q.stunden.length-1)zeige(0);knopf.textContent='Anhalten';let alt=performance.now();
 const schritt=t=>{const i=Math.floor(k.i),bereit=k.q.bilder[i]&&(k.q.bilder[i+1]||i+1>=k.q.stunden.length);if(bereit)zeige(stelleVon(zeitBei(k.i)+Math.min(100,t-alt)/900*STD));alt=t;if(k.i>=k.q.stunden.length-1)return halt();lauf=requestAnimationFrame(schritt)};lauf=requestAnimationFrame(schritt)}
// Läuft die Nacht schon, beginnt die Karte jetzt, sonst sobald es dunkel ist
function anfang(N,l){const jetzt=Date.now(),t=jetzt>N.von&&jetzt<N.bis?jetzt:N.dunkelVon??N.su+STD;return l.reduce((a,x,i)=>Math.abs(x-t)<Math.abs(l[a]-t)?i:a,0)}

async function hole(){const mein=++nr,dies=k,weg=()=>mein!==nr||!dlg.open;halt();$('wInhalt').hidden=true;$('wNochmal').hidden=true;$('wStatus').hidden=false;$('wStatus').textContent='Die Wolkenkarte wird geladen.';
 try{const grund=ladeKarte().catch(()=>null);let q=null,i=0;
  try{q=await feineQuelle(dies.N);if(q){i=anfang(dies.N,q.stunden);q.bilder[i]=await q.holen(i)}}catch{q=null}
  if(weg())return;if(!q){q=await groberErsatz(dies.N);i=anfang(dies.N,q.stunden)}
  const g=await grund;if(weg())return;dies.q=q;if(g)dies.pfade=Object.fromEntries(['kueste','grenze','land','fluss','see'].map(n=>[n,linien(g[n])]));
  $('wStatus').hidden=true;$('wInhalt').hidden=false;regler.max=Math.round((q.stunden.at(-1)-q.stunden[0])/HALB);
  $('wQuelle').innerHTML=(dies.n>3?'So weit im Voraus ist die Karte nur eine Tendenz. ':'')+(q.quelle==='raster'?'Vereinfachte Karte in groben Schritten von rund 25 km, kleine Lücken fehlen. Stand: '+uhr(q.stand)+' Uhr, Daten: <a href="https://open-meteo.com/">Open-Meteo</a>.':`Vorhersage von ${uhr(q.stand)} Uhr, Raster rund ${q.quelle==='d2'?2:7} km. Daten: <a href="https://www.dwd.de/">Deutscher Wetterdienst</a>.`)+' Zeiten zwischen den Vorhersagen sind berechnet.';
  zeige(i);
  // Die übrigen Stunden im Hintergrund, die nächsten zuerst
  if(q.holen)for(const j of q.stunden.map((_,j)=>j).filter(j=>j!==i).sort((a,b)=>Math.abs(a-i)-Math.abs(b-i)))q.holen(j).catch(()=>q.holen(j)).then(b=>{q.bilder[j]=b;if(!weg()&&Math.abs(k.i-j)<1)lauf?male():zeige(k.i)}).catch(()=>{if(!weg()){// Fehlende Stunde: Nachbarbild zeigen
    q.bilder[j]=q.bilder[j-1]||q.bilder[j+1]||q.bilder[i]}})}
 catch{if(weg())return;$('wStatus').textContent='Die Wolkenkarte ist gerade nicht erreichbar. Prüfe deine Verbindung oder versuche es später noch einmal.';$('wNochmal').hidden=false}}
function oeffne(){const n=App.nachtNr(),N=nacht(n),[lat,lon]=wetterOrt(platz).split('/').map(Number);k={n,N,lat,lon,stauch:Math.cos(lat*RAD),name:platz.name,i:0};s={x:0,y:0,km:START_KM};$('wTitel').textContent='Wolken um '+platz.name;$('wNacht').textContent=(n?'Nacht vom '+datumLang(N.mt):'Heute Nacht')+'. Je heller, desto dichter die Wolken.';dlg.showModal();dlg.querySelector('.rolle').scrollTop=0;hole()}

// ---- Bedienung ----
// Der Punkt unter dem Finger bleibt beim Zoomen an seiner Stelle
function zoome(faktor,px=cv.clientWidth/2,py=cv.clientHeight/2){const W=cv.clientWidth,H=cv.clientHeight,alt=s.km;s.km=Math.max(MIN_KM,Math.min(MAX_KM,alt/faktor));const q=(alt-s.km)/W;s.x+=(px-W/2)*q;s.y+=(py-H/2)*q;male()}
const finger=new Map();
const lage=()=>{const l=[...finger.values()],x=l.reduce((a,p)=>a+p[0],0)/l.length,y=l.reduce((a,p)=>a+p[1],0)/l.length;return{x,y,w:l.length>1?Math.hypot(l[0][0]-l[1][0],l[0][1]-l[1][1]):0}};
const stelle=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{finger.set(e.pointerId,stelle(e));cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!finger.has(e.pointerId)||!k?.q)return;const a=lage();finger.set(e.pointerId,stelle(e));const b=lage(),m=s.km/cv.clientWidth;s.x-=(b.x-a.x)*m;s.y-=(b.y-a.y)*m;if(a.w>10&&b.w>10)zoome(b.w/a.w,b.x,b.y);male()});
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,e=>finger.delete(e.pointerId));
cv.addEventListener('wheel',e=>{e.preventDefault();if(k?.q)zoome(Math.exp(-e.deltaY/400),...stelle(e))},{passive:false});
cv.addEventListener('dblclick',e=>k?.q&&zoome(1.8,...stelle(e)));
cv.addEventListener('keydown',e=>{const r={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!k?.q)return;if(r){s.x+=r[0]*s.km*.12;s.y+=r[1]*s.km*.12;male()}else if(e.key==='+')zoome(1.5);else if(e.key==='-')zoome(1/1.5);else return;e.preventDefault()});
$('wNah').onclick=()=>zoome(1.6);$('wWeit').onclick=()=>zoome(1/1.6);$('wMitte').onclick=()=>{s={x:0,y:0,km:START_KM};male()};
$('wolkenAuf').onclick=oeffne;$('wZu').onclick=()=>dlg.close();$('wNochmal').onclick=hole;knopf.onclick=spiele;regler.oninput=()=>{halt();zeige(stelleVon(k.q.stunden[0]+regler.value*HALB))};
dlg.addEventListener('close',()=>{nr++;halt();finger.clear();if(k)k.q=null});new ResizeObserver(male).observe(cv);document.fonts?.ready.then(male);
window.Wolkenkarte={neuMalen:male};
}

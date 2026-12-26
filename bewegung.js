// Himmelskarte folgt dem Handy. Die Rückseite des Handys zeigt auf die Bildmitte.
// Android meldet die Himmelsrichtung direkt. Beim iPhone kommt sie getrennt aus dem Kompass und wird hier eingerechnet.
{
const $=i=>document.getElementById(i),{esc}=App,dlg=$('bewegHilfe');
let an=false,glatt=null,daz=0,dalt=0,letzte=0,absolut=false,kompass=null,frage=0,bildNr=0,uhrNr=0,wach=null,nah=null,vorher=null;
// Missweisung in Grad (Ost positiv), an das World Magnetic Model für 2027 angepasst, in Mitteleuropa auf etwa 1° genau
const missweisung=(lat,lon)=>{const a=(lat-49)/10,o=(lon-10)/10;return 4.07+.71*a+2.69*o+.06*a*a+1.01*a*o-.24*o*o};
const kreuz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mal=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Lage des Handys nach W3C: R = Rz(alpha) Rx(beta) Ry(gamma), Erde x = Osten, y = Norden, z = oben
function achsen(alpha,beta,gamma,dreh){const[a,b,g]=[alpha,beta,gamma].map(x=>x*RAD),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
 const x=[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg],y=[-sa*cb,ca*cb,sb],z=[ca*sg+sa*sb*cg,sa*sg-ca*sb*cg,cb*cg],c=Math.cos(dreh*RAD),s=Math.sin(dreh*RAD);
 return{c:z.map(v=>-v),ob:y.map((v,i)=>c*v+s*x[i])}}
const drehe=(v,grad)=>{const c=Math.cos(grad*RAD),s=Math.sin(grad*RAD);return[c*v[0]+s*v[1],-s*v[0]+c*v[1],v[2]]};// Azimut wächst nach Osten
function lage(e){if(e.alpha==null||e.beta==null||e.gamma==null)return;const abs=e.type==='deviceorientationabsolute'||e.absolute===true;if(absolut&&!abs)return;if(abs&&!absolut){absolut=true;glatt=null}
 letzte=Date.now();if(!abs){const neu=peile(e,kompass);if(kompass==null&&neu!=null)glatt=null;kompass=neu}const n=achsen(e.alpha-(kompass??0),e.beta,e.gamma,screen.orientation?.angle??0);
 // Kleine Zitterbewegungen glätten, schnelle Schwenks sofort mitnehmen
 if(glatt){const k=Math.min(1,.12+winkel(glatt.c,n.c)/12);glatt={c:norm(glatt.c.map((v,i)=>v+k*(n.c[i]-v))),ob:norm(glatt.ob.map((v,i)=>v+k*(n.ob[i]-v)))}}else glatt=n;
 bildNr||=requestAnimationFrame(zeichne)}
// iPhone: alpha zählt ab einer beliebigen Richtung, webkitCompassHeading ist die magnetische Richtung der Oberkante.
// Der Unterschied wird gemerkt, solange das Handy nicht zu steil steht, denn aufrecht ist der Kompasswert unbrauchbar.
function peile(e,alt){const k=e.webkitCompassHeading;if(!Number.isFinite(k)||k<0||e.webkitCompassAccuracy<0||Math.abs(e.beta)>65||Math.abs(e.gamma)>45)return alt;
 const neu=((e.alpha+k)%360+360)%360;return alt==null?neu:(alt+(((neu-alt+540)%360)-180)*.1+360)%360}
function blick(){const m=missweisung(platz.lat,platz.lon)+daz;let c=drehe(glatt.c,m),ob=drehe(glatt.ob,m),re=norm(kreuz(c,ob));ob=kreuz(re,c);
 if(dalt){const k=Math.cos(dalt*RAD),s=Math.sin(dalt*RAD),alt=c;c=norm(c.map((v,i)=>v*k+ob[i]*s));ob=norm(ob.map((v,i)=>v*k-alt[i]*s))}return{c,re,ob}}
function zeichne(){bildNr=0;if(!an||!glatt)return;$('bZustand').textContent=absolut||kompass!=null?'':'Noch keine Himmelsrichtung. Halte das Handy kurz flach, oder schiebe die Karte, bis sie passt.';App.blicke(blick())}
// Nach jedem Bild: was steht in der Mitte, und wohin geht es zum gewählten Objekt?
function nachBild({mitte,wahl,anhalt}){if(!an)return;nah=anhalt;const b=App.stand(),t=richtung(b.az)+', '+Math.round(b.hoehe)+'° hoch';$('bZiel').textContent=mitte?mitte.name+',':'';$('bOrt').textContent=b.hoehe<-12?'Heb das Handy an, zum Himmel':t;
 const a=$('bAusrichten');a.hidden=!wahl&&!anhalt;a.textContent='Auf '+((wahl||anhalt)?.name??'')+' ausrichten';$('bWeg').textContent=wahl&&wahl.d>4?wahl.name+': noch '+Math.round(wahl.d)+'° nach '+wahl.wohin:''}
function ausrichten(){const o=App.gewaehlt()||nah;if(!o)return;const h=hor(matrix(Date.now()),o.v3||koerper(o.koerper,Date.now())),b=App.stand();daz+=((h[0]-b.az+540)%360)-180;dalt=Math.max(-25,Math.min(25,dalt+h[1]-b.hoehe));zeichne();$('bZustand').textContent='Ausgerichtet auf '+o.name+'.'}
const warte=ms=>new Promise(r=>setTimeout(r,ms));
async function starte(){if(an)return;const nr=++frage;an=true;glatt=null;absolut=false;kompass=null;letzte=0;daz=dalt=0;$('folgen').disabled=true;
 // Das iPhone fragt um Erlaubnis. Die Frage muss direkt auf den Tipp folgen.
 try{await window.DeviceOrientationEvent?.requestPermission?.()}catch{}
 if(nr!==frage)return;for(const n of['deviceorientationabsolute','deviceorientation'])addEventListener(n,lage);
 for(let i=0;i<20&&!letzte;i++)await warte(150);$('folgen').disabled=false;if(nr!==frage)return;
 if(!letzte){stopp();dlg.showModal();return}
 vorher=App.folgeAn();document.documentElement.classList.add('folgt');$('bLeiste').hidden=false;$('bWeg').textContent='';
 clearInterval(uhrNr);uhrNr=setInterval(()=>App.uhrStellen(),10000);try{wach=await navigator.wakeLock?.request('screen')}catch{}zeichne()}
function stopp(){frage++;const lief=vorher;an=false;vorher=null;for(const n of['deviceorientationabsolute','deviceorientation'])removeEventListener(n,lage);clearInterval(uhrNr);wach?.release?.().catch(()=>{});wach=null;$('folgen').disabled=false;$('bLeiste').hidden=true;document.documentElement.classList.remove('folgt');if(lief)App.folgeAus(lief)}
$('folgen').onclick=starte;$('bEnde').onclick=stopp;$('bAusrichten').onclick=ausrichten;$('bZu').onclick=()=>dlg.close();
document.addEventListener('visibilitychange',()=>{if(an&&!document.hidden&&vorher)navigator.wakeLock?.request('screen').then(w=>wach=w).catch(()=>{})});
window.Bewegung={an:()=>an&&!!vorher,stopp,nachBild,achsen,peile,missweisung,schiebe(x,y){daz+=x;dalt=Math.max(-25,Math.min(25,dalt+y));zeichne()}};

}

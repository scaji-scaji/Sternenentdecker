// „Am Teleskop“: Das Handy liegt flach auf dem Rohr, die Oberkante zeigt nach vorn. Nach dem Abgleich an einem Stern
// zeigt ein Pfeil, wohin man das Rohr schiebt. Die Höhe kommt aus der Schwerkraft, die Drehung vom Drehsensor.
// Der Kompass dient nur vor dem Abgleich zur groben Orientierung, weil ihn ein Stahlrohr stark ablenkt.
{
const $=i=>document.getElementById(i),{esc,merken}=App,dlg=$('amTeleskop'),cv=$('aKarte'),cx=cv.getContext('2d');
const AMZIEL=.75,WEGVOMZIEL=1.1,RUHIG=.4,FALSCH=12;// Grad
const enu=(az,h)=>[Math.sin(az*RAD)*Math.cos(h*RAD),Math.cos(az*RAD)*Math.cos(h*RAD),Math.sin(h*RAD)],diff=(a,b)=>((a-b)%360+540)%360-180,warte=ms=>new Promise(r=>setTimeout(r,ms));
let lauf=0,roh=null,grob=null,glatt=null,korrektur=null,phase='',stern=null,ziel=null,amZiel=false,gradBreit=30,gemalt=0,messung=0,wach=null,mt=0,mm=null,groesse='';

// ---- Sensoren ----
// Richtung der Oberkante nach W3C: [-sin(alpha)cos(beta), cos(alpha)cos(beta), sin(beta)] in Ost, Nord, oben
const kante=(alpha,beta)=>{const y=[-Math.sin(alpha*RAD)*Math.cos(beta*RAD),Math.cos(alpha*RAD)*Math.cos(beta*RAD),Math.sin(beta*RAD)];return{az:(Math.atan2(y[0],y[1])/RAD+360)%360,h:Math.asin(Math.max(-1,Math.min(1,y[2])))/RAD}};
// Chrome meldet nur Änderungen ab 0,1 Grad. Liegt das Handy still, bleibt der letzte Wert gültig.
function lage(e){if(e.alpha==null||e.beta==null)return;const k=kante(e.alpha,e.beta),mw=Bewegung.missweisung(platz.lat,platz.lon);
 if(e.type==='deviceorientationabsolute'){grob=k.az+mw;return}
 roh=k;if(Number.isFinite(e.webkitCompassHeading)&&e.webkitCompassHeading>=0&&!(e.webkitCompassAccuracy<0))grob=e.webkitCompassHeading+mw;else if(e.absolute===true)grob=k.az+mw}
// Wohin zeigt das Rohr? Ohne Abgleich nach Kompass, danach ohne ihn
const zeigt=r=>korrektur?{az:(r.az+korrektur.az+360)%360,h:r.h+korrektur.h}:{az:((grob??180)+360)%360,h:r.h};
const himmel=()=>{const t=Date.now();if(!mm||t-mt>1000){mm=matrix(t);mt=t}return mm};
const richtungVon=o=>{const[az,h]=hor(himmel(),o.v3||koerper(o.koerper,mt));return{az,h}};
const entfernt=(a,b)=>winkel(enu(a.az,a.h),enu(b.az,b.h));

// ---- Auswahl ----
const hell=STERNNAMEN.map(([name,ra,de])=>{const v=vek(ra,de);let mag=9;for(const s of STERNE)if(s[2]<mag&&winkel(vek(s[0],s[1]),v)<.3)mag=s[2];return{name,v3:v,mag}});
const planeten=PLAN_OBJ.filter(o=>['Venus','Jupiter','Mars','Saturn'].includes(o.id)).map(o=>({name:o.name,koerper:o.koerper,mag:-1}));
const frei=r=>r.h>Math.max(5,horizont(r.az));
// Zum Abgleichen taugen helle Sterne in der Nähe des Ziels, aber nicht fast senkrecht über einem
const abgleichSterne=()=>{const zr=ziel&&richtungVon(ziel);return[...planeten,...hell].map(o=>({o,r:richtungVon(o)})).filter(x=>x.o.mag<3.2&&frei(x.r)&&x.r.h<78&&!(ziel&&x.o.name===ziel.name)).map(x=>({...x,p:zr?entfernt(x.r,zr)+x.o.mag*4:x.o.mag})).sort((a,b)=>a.p-b.p)};
const zielListe=s=>{const N=nacht(0);return ALLE.filter(o=>!o.bild&&!(o.komet&&o.mag>KOMET_MAG)&&App.suche(o,s)).map(o=>({o,r:richtungVon(o),fav:Plan.hat(o.id)})).filter(x=>frei(x.r)).map(x=>({...x,p:(x.fav?1e6:0)+(pruefe(x.o,N,App.fenster())?.punkte||0)})).sort((a,b)=>b.p-a.p)};
const wo=r=>richtung(r.az)+', '+Math.round(r.h)+'° hoch';
const zeilen=(l,art)=>l.map((x,i)=>`<button type="button" class="treffer" data-${art}="${i}"><span><b>${x.fav?'★ ':''}${esc(x.o.name)}</b><small>${esc(x.o.art||(x.o.koerper?'Planet':'Heller Stern'))}</small></span><small>${wo(x.r)}</small></button>`).join('');

// ---- Anzeige ----
// Jede Phase hat entweder eine Liste (scrollt) oder die Karte mit einem Feld darunter
const SKIZZE='<svg viewBox="0 0 300 170" role="img" aria-label="Das Handy liegt flach oben auf dem Rohr, die Oberkante zeigt zum Himmel"><g transform="rotate(-32 150 100)"><rect x="40" y="78" width="215" height="46" rx="4" fill="var(--linie)"/><rect x="250" y="74" width="9" height="54" rx="2" fill="var(--leise)"/><rect x="36" y="74" width="9" height="54" rx="2" fill="var(--leise)"/><rect x="150" y="66" width="62" height="11" rx="4" fill="var(--akzent)"/><rect x="172" y="73" width="7" height="54" rx="2" fill="var(--ink)" opacity=".75"/></g><path d="M110 168l16-62h44l16 62z" fill="var(--feld)" stroke="var(--leise)"/><path d="M262 42l24-15m0 0l-4 12m4-12l-12-1" stroke="var(--akzent)" stroke-width="3" fill="none" stroke-linecap="round"/><text x="96" y="34" text-anchor="middle" fill="var(--ink)">Handy</text><path d="M118 38l45 20" stroke="var(--ink)"/></svg>';
let auswahl=[];
function setze(p,hinweis=''){phase=p;messung++;const liste=['start','stern','ziel'].includes(p);$('aListe').hidden=!liste;$('aBild').hidden=liste;$('aHinweis').textContent=hinweis;$('aHinweis').hidden=!hinweis;groesse='';
 const L=$('aListe');
 if(p==='start')L.innerHTML=`<h2>Handy aufs Rohr legen</h2>${SKIZZE}<ul><li>Flach oben auf das Rohr, die Oberkante zeigt nach vorn zum Himmel.</li><li>Mit Klettband und einer einfachen Hülle sitzt es fest. Ein Band um das Rohr sichert es gegen Herunterfallen.</li><li>Keine Magnethalterung, Magnete stören die Sensoren.</li><li>Lass den Bildschirm an. Geht er aus, musst du neu abgleichen.</li></ul><button type="button" class="haupt" data-tu="stern">Das Handy liegt fest</button>`;
 if(p==='stern'){auswahl=abgleichSterne();L.innerHTML=`<h2>Stern zum Abgleichen</h2><p>${ziel?'Die Sterne nahe bei '+esc(ziel.name)+' stehen oben.':'Die hellsten stehen oben.'} Nimm einen, den du sicher erkennst.</p>${zeilen(auswahl.slice(0,12),'stern')||'<p class="hinweis">Gerade steht kein heller Stern über deinen Hindernissen.</p>'}<button type="button" class="link" data-tu="start">So befestigst du das Handy</button>`}
 if(p==='ziel'){L.innerHTML=`<h2>Wohin soll es gehen?</h2><input type="text" id="aSuche" placeholder="Zum Beispiel M 42" aria-label="Ziel suchen" autocomplete="off"><div id="aTreffer"></div>`;const f=()=>{const s=$('aSuche').value;auswahl=zielListe(s).slice(0,s.trim()?40:15);$('aTreffer').innerHTML=zeilen(auswahl,'ziel')||'<p>Gerade steht nichts Passendes über deinen Hindernissen.</p>'};$('aSuche').oninput=f;f()}
 L.scrollTop=0;feld();gemalt=0}
const knopf=(tu,t,haupt)=>`<button type="button" data-tu="${tu}"${haupt?' class="haupt"':''}>${esc(t)}</button>`;
function feld(){const F=$('aFeld');if(phase==='abgleich')F.innerHTML=`<p class="gross">${esc(stern.name)}</p><p>Stell ihn mit dem Sucher ein, bis er mittig im Okular steht. Die Karte stimmt erst nach dem Abgleich.</p><div class="wahl">${knopf('messen',stern.name+' ist mittig',true)}${knopf('stern','Anderer Stern')}</div>`;
 else if(phase==='messen')F.innerHTML='<p class="gross">Kurz stillhalten …</p><p>Lass das Rohr einen Moment los.</p>';
 else if(phase==='falsch')F.innerHTML=`<p class="gross">Ist das ${esc(stern.name)}?</p><p id="aZweifel"></p><div class="wahl">${knopf('zurueck','Noch einmal einstellen',true)}${knopf('trotzdem','Trotzdem abgleichen')}</div>`;
 else if(phase==='weg')F.innerHTML=amZiel?`<p class="gross ziel">Am Ziel</p><p>Schau in den Sucher und rück ${esc(ziel.name)} in die Mitte. Steht es mittig im Okular, kannst du gleich hier neu abgleichen.</p><div class="wahl">${knopf('messenZiel','Steht mittig',true)}${knopf('ziel','Nächstes Ziel')}</div>`
  :`<p class="aName">${esc(ziel.name)}</p><div class="aZahlen"><p><b id="aSeite"></b><span id="aSeiteWort"></span></p><p><b id="aHoehe"></b><span id="aHoeheWort"></span></p></div><div class="wahl">${knopf('stern','Neu abgleichen')}${knopf('ziel','Anderes Ziel')}</div>`}
const zahlen=x=>x<9.95?x.toFixed(1).replace('.',','):Math.round(x);
function werte(b,zr){const zeile=(id,x,pos,neg)=>{const passt=Math.abs(x)<.3;$(id).textContent=passt?'✓':zahlen(Math.abs(x))+'°';$(id+'Wort').textContent=passt?'passt':x>0?pos:neg};
 zeile('aSeite',diff(zr.az,b.az),'nach rechts','nach links');zeile('aHoehe',zr.h-b.h,'höher','tiefer')}

// ---- Karte: gnomonisch um die Blickrichtung des Rohrs, oben ist oben ----
function male(b){const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W||!H)return;if(groesse!==W+'x'+H){groesse=W+'x'+H;cv.width=W*d;cv.height=H*d}cx.setTransform(d,0,0,d,0,0);
 const st=getComputedStyle(document.documentElement),f=n=>st.getPropertyValue('--'+n).trim(),INK=f('ink'),LEISE=f('leise'),AKZ=f('akzent'),rot=document.documentElement.classList.contains('rot'),m=himmel(),X=W/2,Y=H/2,S=Math.min(W,H)/gradBreit/RAD;
 const a=b.az*RAD,h=b.h*RAD,c=enu(b.az,b.h),re=[Math.cos(a),-Math.sin(a),0],ob=[-Math.sin(h)*Math.sin(a),-Math.sin(h)*Math.cos(a),Math.cos(h)];
 const pe=e=>{const t=e[0]*c[0]+e[1]*c[1]+e[2]*c[2];return t<.3?null:[X+S*(e[0]*re[0]+e[1]*re[1])/t,Y-S*(e[0]*ob[0]+e[1]*ob[1]+e[2]*ob[2])/t]},pv=v=>pe(enu(...hor(m,v))),drin=p=>p&&p[0]>-10&&p[0]<W+10&&p[1]>-10&&p[1]<H+10;
 const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,f('himmel1'));g.addColorStop(1,f('himmel2'));cx.fillStyle=g;cx.fillRect(0,0,W,H);
 cx.strokeStyle=LEISE;cx.globalAlpha=.4;cx.lineWidth=1.2;cx.beginPath();for(const q of linien)for(const l of q){let vor=null;for(const v of l){const p=pv(v);if(p&&vor)cx.lineTo(...p);else if(p)cx.moveTo(...p);vor=p}}cx.stroke();cx.globalAlpha=1;
 for(const[v,mag,bv]of sterne){const p=pv(v);if(!drin(p))continue;cx.fillStyle=rot?INK:bv>1.1?'#ffd2a8':bv<.05?'#d5e6ff':'#fffaf0';cx.beginPath();cx.arc(p[0],p[1],Math.max(.9,4.2-mag*.7),0,7);cx.fill()}
 const text=(t,p,col,dy)=>{cx.font='700 16px "Nunito Sans",sans-serif';cx.textAlign='center';const w=cx.measureText(t).width/2+6;cx.strokeStyle=f('himmel1');cx.lineWidth=4;cx.lineJoin='round';const x=Math.max(w,Math.min(W-w,p[0])),y=p[1]+dy;cx.strokeText(t,x,y);cx.fillStyle=col;cx.fillText(t,x,y)};
 const ist=phase==='weg'?ziel:stern;
 for(const o of[...planeten,...hell]){if(o.name===ist?.name)continue;const r=richtungVon(o),p=r.h>0&&pe(enu(r.az,r.h));if(!drin(p))continue;if(o.koerper){cx.fillStyle=f('mond');cx.beginPath();cx.arc(p[0],p[1],5,0,7);cx.fill()}if(Math.hypot(p[0]-X,p[1]-Y)>40)text(o.name,p,INK,-11)}
 // Boden
 {const p=[];for(let i=-80;i<=80;i+=4){const q=pe(enu(b.az+i,0));if(q)p.push(q)}if(p.length>1&&b.h<60){cx.fillStyle=f('boden');cx.beginPath();cx.moveTo(p[0][0],H+3000);for(const q of p)cx.lineTo(...q);cx.lineTo(p.at(-1)[0],H+3000);cx.fill()}}
 // So viel zeigt der Sucher
 cx.strokeStyle=LEISE;cx.lineWidth=1.5;cx.setLineDash([5,6]);cx.beginPath();cx.arc(X,Y,Math.tan(sucher().feld/2*RAD)*S,0,7);cx.stroke();cx.setLineDash([]);
 if(ist){const r=richtungVon(ist),p=pe(enu(r.az,r.h)),mark=phase==='weg'?AKZ:f('mond');
  if(drin(p)){cx.strokeStyle=mark;cx.lineWidth=3;cx.beginPath();cx.arc(p[0],p[1],12,0,7);cx.stroke();text(ist.name,p,mark,p[1]>H-40?-20:32)}
  if(phase==='weg'&&!amZiel){const dx=p?p[0]-X:diff(r.az,b.az)*Math.cos(h),dy=p?p[1]-Y:-(r.h-b.h),l=Math.hypot(dx,dy)||1,e=p?Math.min(l-16,Math.min(W,H)/2-14):Math.min(W,H)/2-14;
   if(e>24){cx.save();cx.translate(X,Y);cx.rotate(Math.atan2(dy,dx));cx.strokeStyle=cx.fillStyle=AKZ;cx.lineWidth=9;cx.lineCap='round';if(e>54){cx.beginPath();cx.moveTo(28,0);cx.lineTo(e-22,0);cx.stroke()}cx.beginPath();cx.moveTo(e,0);cx.lineTo(e-27,-16);cx.lineTo(e-27,16);cx.fill();cx.restore()}}}
 cx.strokeStyle=phase==='weg'&&amZiel?AKZ:INK;cx.lineWidth=2.5;cx.beginPath();cx.arc(X,Y,15,0,7);for(const[q,w]of[[1,0],[-1,0],[0,1],[0,-1]]){cx.moveTo(X+q*9,Y+w*9);cx.lineTo(X+q*24,Y+w*24)}cx.stroke()}
const sterne=STERNE.filter(s=>s[2]<5.2).map(s=>[vek(s[0],s[1]),s[2],s[3]]),linien=FIGUREN.map(q=>q.l.map(l=>l.map(c=>vek(...c))));

// ---- Laufend ----
function takt(nr){if(nr!==lauf)return;requestAnimationFrame(()=>takt(nr));if(!roh||$('aBild').hidden)return;
 const n=zeigt(roh);let anders=true;
 if(glatt){const dw=entfernt(glatt,n);anders=dw>.004;const k=dw<.004?1:Math.min(1,.14+dw/4);glatt={az:(glatt.az+diff(n.az,glatt.az)*k+360)%360,h:glatt.h+(n.h-glatt.h)*k}}else glatt=n;
 const t=Date.now();let breit=30;
 if(phase==='weg'){const zr=richtungVon(ziel),d=entfernt(glatt,zr),neu=d<(amZiel?WEGVOMZIEL:AMZIEL);if(neu!==amZiel){amZiel=neu;feld();if(neu)navigator.vibrate?.(60);gemalt=0}
  breit=Math.max(9,Math.min(30,d*2.6));if(!amZiel&&(anders||t-gemalt>900))werte(glatt,zr)}
 if(Math.abs(breit-gradBreit)>.05){gradBreit+=(breit-gradBreit)*.12;anders=true}
 if(!anders&&t-gemalt<900)return;gemalt=t;male(glatt)}

// ---- Abgleich ----
let gemessen=null;
// Erst kurz warten, weil der Fingertipp das Rohr bewegt, dann eine Sekunde mitteln
async function messen(o){const zurueck=phase;stern=o;setze('messen');const nr=messung;await warte(700);const l=[];for(let i=0;i<20;i++){if(nr!==messung)return;l.push(roh);await warte(50)}if(nr!==messung)return;
 const a=l[0],m={az:a.az+l.reduce((s,x)=>s+diff(x.az,a.az),0)/l.length,h:l.reduce((s,x)=>s+x.h,0)/l.length};
 if(l.some(x=>entfernt(x,m)>RUHIG)){setze(zurueck,'Das Rohr hat sich noch bewegt. Lass es los und tippe noch einmal.');return}
 gemessen=m;const r=richtungVon(o);if(Math.abs(r.h-m.h)>FALSCH){setze('falsch');$('aZweifel').textContent=`Das Rohr zeigt etwa ${Math.round(m.h)}° hoch, ${o.name} steht aber ${Math.round(r.h)}° hoch. Vielleicht ist es ein anderer Stern, oder das Handy liegt schräg.`;return}
 uebernehme()}
function uebernehme(){const r=richtungVon(stern),amAlten=ziel&&stern.name===ziel.name;korrektur={az:diff(r.az,gemessen.az),h:r.h-gemessen.h};glatt=null;amZiel=false;navigator.vibrate?.(40);
 if(ziel&&!amAlten)setze('weg','Abgeglichen auf '+stern.name+'.');else{ziel=null;setze('ziel','Abgeglichen auf '+stern.name+'.')}}
const TU={start:()=>setze('start'),stern(){stern=null;setze('stern')},ziel:()=>setze('ziel'),messen:()=>messen(stern),messenZiel:()=>messen(ziel),zurueck:()=>setze('abgleich'),trotzdem:uebernehme};
dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const{tu,stern:s,ziel:q}=b.dataset;
 if(tu){if(tu==='stern'&&phase==='start')merken.setz('teleskopHilfe',1);TU[tu]()}
 else if(s!=null){stern=auswahl[s].o;korrektur=null;glatt=null;gradBreit=30;setze('abgleich')}
 else if(q!=null){ziel=auswahl[q].o;amZiel=false;glatt=null;const r=richtungVon(ziel);setze(korrektur?'weg':'stern',korrektur&&glattWeit(r)?'Das ist ein weiter Weg. Genauer wird es, wenn du an einem Stern in der Nähe neu abgleichst.':'')}});
const glattWeit=r=>roh&&entfernt(zeigt(roh),r)>35;

async function oeffne(id){if(dlg.open)return;const nr=++lauf;roh=grob=glatt=korrektur=stern=null;amZiel=false;ziel=ALLE.find(o=>o.id===id&&!o.bild)||null;mm=null;
 // Das iPhone fragt um Erlaubnis. Die Frage muss direkt auf den Tipp folgen.
 try{await window.DeviceOrientationEvent?.requestPermission?.()}catch{}
 if(nr!==lauf)return;for(const n of['deviceorientation','deviceorientationabsolute'])addEventListener(n,lage);
 for(let i=0;i<20&&!roh;i++)await warte(150);if(nr!==lauf)return;
 if(!roh){beende();$('bewegHilfe').showModal();return}
 dlg.showModal();const sonne=hor(himmel(),koerper('Sun',mt))[1];
 setze(merken.lies('teleskopHilfe')?'stern':'start',sonne>-1?'Die Sonne steht am Himmel. Probiere es jetzt nur ohne Teleskop aus, ein Blick in die Sonne macht blind.':'');bleibWach();takt(nr)}
const bleibWach=()=>navigator.wakeLock?.request('screen').then(w=>{if(dlg.open)wach=w;else w.release()}).catch(()=>{});
function beende(){lauf++;messung++;for(const n of['deviceorientation','deviceorientationabsolute'])removeEventListener(n,lage);wach?.release?.().catch(()=>{});wach=null}
dlg.addEventListener('close',beende);$('aZu').onclick=()=>dlg.close();$('teleskopAuf').onclick=()=>oeffne(App.gewaehlt()?.id);
// Nach einer Pause des Bildschirms stimmt der Drehsensor nicht mehr
document.addEventListener('visibilitychange',()=>{if(!dlg.open)return;if(document.hidden){if(korrektur||phase==='messen'){korrektur=null;glatt=null;amZiel=false;stern=null;setze('stern','Der Bildschirm war aus. Gleiche bitte neu ab.')}}else bleibWach()});
window.Teleskop={oeffne,kante,stand:()=>({phase,korrektur,ziel:ziel?.name,stern:stern?.name,amZiel})};
}

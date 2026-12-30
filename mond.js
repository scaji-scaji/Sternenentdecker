// Mond: Ansicht mit dem Licht der gewählten Uhrzeit, gerechnet aus Bild und Höhenkarte der NASA, und die Mondkarte zum Antippen
(()=>{
const $=i=>document.getElementById(i),{esc,merken}=App;
const B=1120,H=1024,GRAD=2048/360,WEST=B/2/GRAD;// Ausschnitt der Weltkarte: Vorderseite und etwas Rand
let bild=null,laden=null;// {hell, ost, nord}: Helligkeit und Gefälle
const holeBild=async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=B;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,B,H).data,l=new Uint8Array(B*H);for(let k=0;k<l.length;k++)l[k]=d[k*4];return l};
const lade=()=>laden??=Promise.all(['bilder/mond.webp','bilder/mondhoehen.webp'].map(holeBild)).then(([hell,h])=>{const ost=new Float32Array(B*H),nord=new Float32Array(B*H),S=.0167*1.7;// Meter je Graustufe zu Meter je Bildpunkt, etwas überhöht
 for(let j=1;j<H-1;j++){const k=1/Math.max(.12,Math.cos((90-(j+.5)/GRAD)*RAD));for(let i=1;i<B-1;i++){const q=j*B+i;ost[q]=(h[q+1]-h[q-1])/2*S*k;nord[q]=(h[q-B]-h[q+B])/2*S}}bild={hell,ost,nord}}).catch(e=>{laden=null;throw e});

// Lage des Mondes, vom Ort aus gesehen. Alle Vektoren im Mondsystem: x zur Mitte der Vorderseite, z nach Norden
function stellung(t){const J=koerper('Moon',t),zeit=A.MakeTime(new Date(t)),a=A.RotationAxis('Moon',zeit),p=[a.north.x,a.north.y,a.north.z],r=a.ra*15*RAD,q=[-Math.sin(r),Math.cos(r),0],e=jkreuz(p,q),w=a.spin*RAD,X=q.map((v,i)=>v*Math.cos(w)+e[i]*Math.sin(w)),Y=jkreuz(p,X),um=v=>[jmal(v,X),jmal(v,Y),jmal(v,p)];
 const h=A.HelioVector('Moon',zeit),O=norm([-J[1],J[0],0]),N=jkreuz(J,O);
 return{zu:um(J.map(x=>-x)),west:um(O.map(x=>-x)),nord:um(N),sonne:um(norm([-h.x,-h.y,-h.z]))}}
const ort=(l,b)=>vek(l,b);
// Wo steht ein Punkt auf der Scheibe? x nach Westen, y nach Norden, 1 = Rand. vorn: auf unserer Seite
const aufScheibe=(L,l,b)=>{const v=ort(l,b);return{x:jmal(v,L.west),y:jmal(v,L.nord),vorn:jmal(v,L.zu)}};
const sonnenhoehe=(L,l,b)=>Math.asin(Math.max(-1,Math.min(1,jmal(ort(l,b),L.sonne))))/RAD;
// Zeichnet n x n Bildpunkte. mitte und zoom wählen den Ausschnitt der Scheibe, lage dreht oder spiegelt wie das Teleskop.
function zeichne(cv,n,L,lage,zoom=1,mitte=[0,0],rand=1.02){cv.width=cv.height=n;const x=cv.getContext('2d'),d=x.createImageData(n,n),D=d.data,{zu,west,nord,sonne}=L,{hell,ost,nord:gn}=bild,m=2*rand/n/zoom;
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){const a=((i+.5-n/2)*m+mitte[0])*lage[0],b=(-(j+.5-n/2)*m+mitte[1])*lage[1],q=a*a+b*b;if(q>=1)continue;
  const c=Math.sqrt(1-q),px=zu[0]*c+west[0]*a+nord[0]*b,py=zu[1]*c+west[1]*a+nord[1]*b,pz=zu[2]*c+west[2]*a+nord[2]*b;
  const u=Math.atan2(py,px)/RAD,v=Math.asin(Math.max(-1,Math.min(1,pz)))/RAD,fx=Math.max(0,Math.min(B-1.01,(u+WEST)*GRAD-.5)),fy=Math.max(0,Math.min(H-1.01,(90-v)*GRAD-.5)),ix=fx|0,iy=fy|0,rx=fx-ix,ry=fy-iy,s=iy*B+ix,w0=(1-rx)*(1-ry),w1=rx*(1-ry),w2=(1-rx)*ry,w3=rx*ry,g=l=>l[s]*w0+l[s+1]*w1+l[s+B]*w2+l[s+B+1]*w3;
  const flach=px*sonne[0]+py*sonne[1]+pz*sonne[2];let I=0;
  if(flach>-.03){const e=g(ost),o=g(gn),h=Math.hypot(px,py)||1,ex=-py/h,ey=px/h,nx=-px*pz/h,ny=-py*pz/h,nz=h;
   const vx=px-e*ex-o*nx,vy=py-e*ey-o*ny,vz=pz-o*nz,l=Math.hypot(vx,vy,vz),mu=(vx*sonne[0]+vy*sonne[1]+vz*sonne[2])/l;if(mu>0)I=2*mu/(mu+Math.max(.12,c))*Math.min(1,(flach+.03)/.05)}
  const f=Math.pow(Math.min(1,g(hell)/238*Math.min(1.12,I)),.72)*255,e=g(hell)*.06;D[k]=Math.max(f,e*.8);D[k+1]=Math.max(f*.975,e);D[k+2]=Math.max(f*.92,e*1.15);D[k+3]=Math.min(1,(1-Math.sqrt(q))/m)*255}
 x.putImageData(d,0,0)}
const LAGE=tel=>tel==null?[1,1]:spiegelt(tel)?[-1,-1]:[-1,1];

// Für die Okularskizze: fertiges Bild mit Halbmesser q oder, solange es lädt, ein Platzhalter
function alsBild(t,q,tel){const c=document.createElement('canvas'),n=Math.round(Math.max(120,Math.min(620,q*5)));zeichne(c,n,stellung(t),LAGE(tel));const r=q*1.02;return`<image href="${c.toDataURL('image/png')}" x="${-r}" y="${-r}" width="${2*r}" height="${2*r}"/>`}
const warten=new Map();let nr=0;
function skizze(t,q,tel,ersatz){if(bild)return alsBild(t,q,tel);const id='mondbild'+ ++nr;warten.set(id,[t,q,tel]);lade().then(()=>{const e=$(id),w=warten.get(id);warten.delete(id);if(e)e.innerHTML=alsBild(...w)}).catch(()=>warten.delete(id));return`<g id="${id}">${ersatz}</g>`}

// ---- Mondkarte ----
const dlg=$('mondkarte'),cv=$('mBild'),marken=$('mMarken');let k=null,L=null,gesehen={};
const ZIEL=MONDZIELE.map(([name,l,text,b,km,id])=>({id,name,l,b,km,text}));
function liesGesehen(){const d=merken.lies('mond');gesehen=d&&typeof d==='object'&&!Array.isArray(d)?Object.fromEntries(Object.entries(d).filter(([i,t])=>ZIEL.some(z=>z.id===i)&&/^\d{4}-\d\d-\d\d$/.test(t))):{}}
const tagText=t=>new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(t+'T12:00Z'));
const lohnt=z=>z.sonne>0&&z.sonne<16;
// Liegt etwas nahe der Schattengrenze? Sortiert nach Sonnenstand am Krater
const ziele=L=>ZIEL.map(z=>({...z,...aufScheibe(L,z.l,z.b),sonne:sonnenhoehe(L,z.l,z.b)}));
const beste=t=>ziele(stellung(t)).filter(z=>lohnt(z)&&z.vorn>.12).sort((a,b)=>a.sonne-b.sonne);
const lichtText=z=>z.sonne<=0?'im Dunkeln':lohnt(z)?'nahe der Schattengrenze und wirkt besonders plastisch':z.sonne<35?'in der Sonne, die Schatten sind schon kurz':'in voller Sonne und wirkt flach';
function zeitDerNacht(n){const N=nacht(n),r=pruefe(objekt('Moon'),N,'ganz');return{t:r?.best.t??N.mt+9*STD,da:!!r}}
function rahmen(){const w=(1-1/k.zoom)*1.02,l=Math.hypot(...k.mitte);if(l>w)k.mitte=k.mitte.map(x=>x*w/(l||1))}
const lage=()=>k.auge?[1,1]:LAGE(teleskop());
const P=z=>{const s=lage(),m=k.zoom/1.02*50;return[50+(z.x*s[0]-k.mitte[0])*m,50-(z.y*s[1]-k.mitte[1])*m]};
let fein=0;
function male(grob){rahmen();const breit=cv.clientWidth||340,n=Math.round(Math.min(900,breit*Math.min(2,devicePixelRatio||1)*(grob?.45:1)));if(bild)zeichne(cv,n,L,lage(),k.zoom,k.mitte);
 clearTimeout(fein);if(grob)fein=setTimeout(()=>{if(dlg.open)male()},160);
 const innen=p=>p[0]>1&&p[0]<99&&p[1]>1&&p[1]<99,l=ziele(L).filter(z=>z.vorn>.05);
 const belegt=[];marken.innerHTML=(k.zoom>1.4||k.wahl?'':MONDMEERE.map(([n,a,b])=>{const o=aufScheibe(L,a,b);if(sonnenhoehe(L,a,b)<4||o.vorn<.35)return'';const[x,y]=P(o);if(belegt.some(q=>Math.abs(q[0]-x)<20&&Math.abs(q[1]-y)<4))return'';belegt.push([x,y]);return`<text class="meer" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${n.replace('Mare ','M. ').replace('Oceanus ','O. ')}</text>`}).join(''))
  +l.map(z=>{const p=P(z);if(!innen(p)||z.sonne<=0&&z.id!==k.wahl)return'';return`<circle class="${[lohnt(z)?'lohnt':'',gesehen[z.id]?'da':'',z.id===k.wahl?'an':''].join(' ')}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${(z.id===k.wahl?Math.max(3.6,z.km<240?z.km/3474*56*k.zoom:0):lohnt(z)?2.2:1.3).toFixed(1)}"/>`}).join('');
 const w=l.find(z=>z.id===k.wahl);if(w){const[x,y]=P(w),name=w.name.replace(/^Krater(trio)? /,'').replace(/ \(.*/,'');if(innen([x,y])){const r=Math.max(3.6,w.km<240?w.km/3474*56*k.zoom:0),b=name.length*1.15;marken.innerHTML+=`<text class="name" x="${Math.max(b+1,Math.min(99-b,x)).toFixed(1)}" y="${(y<20?y+7+r:y-1.9-r).toFixed(1)}">${esc(name)}</text>`}}}
const zeile=z=>`<button type="button" data-mond="${z.id}" aria-pressed="${z.id===k.wahl}"><b>${gesehen[z.id]?'<span class="ok">✓</span> ':''}${esc(z.name)}</b><small>${esc(z.text)}</small></button>`;
function text(){const N=nacht(k.n),l=ziele(L),gut=l.filter(z=>lohnt(z)&&z.vorn>.12).sort((a,b)=>a.sonne-b.sonne),w=l.find(z=>z.id===k.wahl),n=Object.keys(gesehen).length;
 $('mZeit').textContent=datum(k.t)+', '+uhr(k.t)+' Uhr';$('mPhase').textContent=phasenname(N.phase).replace(/^./,c=>c.toUpperCase())+(k.da?'':', hier in dieser Nacht nicht zu sehen');$('mVor').disabled=k.n<=0;$('mNach').disabled=k.n>=29;
 for(const b of dlg.querySelectorAll('[data-mlage]'))b.setAttribute('aria-pressed',(b.dataset.mlage==='auge')===k.auge);
 $('mInfo').innerHTML=w?`<h3>${esc(w.name)}</h3><p>${esc(w.text.replace(/^./,c=>c.toUpperCase()))}. ${w.km?(w.id==='altai'||/Rille|Alpental|Apenninen|Lange Wand/.test(w.name)?'Länge rund ':'Durchmesser rund ')+w.km+' km. ':''}</p><p>${w.vorn<.05?'Dreht sich gerade vom Rand weg, nicht zu sehen.':'Um '+uhr(k.t)+' Uhr liegt es '+lichtText(w)+'.'}</p>${gesehen[w.id]?`<p class="ok">✓ Gesehen am ${tagText(gesehen[w.id])}</p>`:''}<button type="button" id="mGesehen" aria-pressed="${!!gesehen[w.id]}">${gesehen[w.id]?'Haken entfernen':'Als gesehen abhaken'}</button>`:'<p>Tippe auf einen Kreis. Die großen Kreise liegen an der Schattengrenze und lohnen sich dann am meisten.</p>';
 $('mListe').innerHTML=`<h3>An der Schattengrenze</h3>${gut.length?`<div class="mondliste">${gut.map(zeile).join('')}</div>`:`<p>${N.hell>.97?'Bei Vollmond fehlen die Schatten, die Krater wirken flach. Schön sind jetzt die hellen Strahlen von Tycho und Kopernikus.':N.hell<.03?'Um Neumond ist vom Mond nichts zu sehen.':'Gerade liegt keines der Ziele günstig. Schau am nächsten Abend wieder hin.'}</p>`}<details class="verdeckt"${k.alle?' open':''}><summary><b>Alle Ziele auf dem Mond</b><span class="r">${n} von ${ZIEL.length} gesehen</span></summary><div class="mondliste">${[...l].sort((a,b)=>a.name.replace(/^Krater(trio)? /,'').localeCompare(b.name.replace(/^Krater(trio)? /,''),'de')).map(zeile).join('')}</div></details>`}
function neu(){L=stellung(k.t);male();text()}
function setzeNacht(n){k.n=Math.max(0,Math.min(29,n));Object.assign(k,zeitDerNacht(k.n));neu()}
function waehle(id,hin){k.wahl=id;const z=ziele(L).find(q=>q.id===id);if(hin&&z&&k.zoom>1){const s=lage();k.mitte=[z.x*s[0],z.y*s[1]]}k.alle=!!$('mListe').querySelector('details')?.open;male();text()}
function oeffne(n=0,t){liesGesehen();k={n,t:t??zeitDerNacht(n).t,da:zeitDerNacht(n).da,auge:false,zoom:1,mitte:[0,0],wahl:null};if(!dlg.open)dlg.showModal();dlg.querySelector('.rolle').scrollTop=0;$('mLaden').hidden=!!bild;neu();
 lade().then(()=>{$('mLaden').hidden=true;if(dlg.open)male()}).catch(()=>{$('mLaden').hidden=false;$('mLaden').textContent='Das Mondbild lässt sich gerade nicht laden. Die Ziele kannst du trotzdem antippen.'})}
$('mZu').onclick=()=>dlg.close();dlg.addEventListener('close',()=>{clearTimeout(fein);App.auffrischen()});
$('mVor').onclick=()=>setzeNacht(k.n-1);$('mNach').onclick=()=>setzeNacht(k.n+1);
dlg.addEventListener('click',e=>{const m=e.target.closest('[data-mond]'),l=e.target.closest('[data-mlage]');
 if(m){waehle(m.dataset.mond,true);$('mFeld').scrollIntoView({block:'nearest'})}else if(l){k.auge=l.dataset.mlage==='auge';k.mitte=[0,0];k.zoom=1;male();text()}
 else if(e.target.id==='mGesehen'){if(gesehen[k.wahl])delete gesehen[k.wahl];else gesehen[k.wahl]=new Date(mittag(0)+versatz(mittag(0))).toISOString().slice(0,10);const ok=merken.setz('mond',gesehen);waehle(k.wahl);if(!ok)$('mInfo').insertAdjacentHTML('beforeend','<p class="hinweis">Das Speichern hat nicht geklappt.</p>')}});
const zoome=(f,um=[0,0])=>{const z=Math.max(1,Math.min(5,k.zoom*f)),m=1.02/k.zoom-1.02/z;k.mitte=[k.mitte[0]+um[0]*m,k.mitte[1]+um[1]*m];k.zoom=z;male(true)};
$('mPlus').onclick=()=>{const z=k.wahl&&k.zoom===1&&ziele(L).find(q=>q.id===k.wahl);zoome(1.6);if(z){const s=lage();k.mitte=[z.x*s[0],z.y*s[1]];male(true)}};$('mMinus').onclick=()=>zoome(1/1.6);
// Tippen wählt, Ziehen verschiebt das vergrößerte Bild, zwei Finger vergrößern
const finger=new Map(),feld=$('mFeld');let weg=0,spanne=0;
const wo=e=>{const r=feld.getBoundingClientRect();return[(e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2]},weite=()=>{const[a,b]=[...finger.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
feld.addEventListener('touchmove',e=>{if((finger.size>1||k.zoom>1)&&e.cancelable)e.preventDefault()},{passive:false});
feld.onpointerdown=e=>{if(e.target.closest('#mZoom'))return;if(!finger.size)weg=0;finger.set(e.pointerId,wo(e));if(finger.size===2){spanne=weite();weg=1}};
feld.onpointermove=e=>{const v=finger.get(e.pointerId);if(!v)return;const p=wo(e);finger.set(e.pointerId,p);weg+=Math.hypot(p[0]-v[0],p[1]-v[1]);if(weg<.05)return;
 if(finger.size===2){const s=weite();if(spanne)zoome(s/spanne);spanne=s}else if(k.zoom>1){try{feld.setPointerCapture(e.pointerId)}catch{}const m=1.02/k.zoom;k.mitte=[k.mitte[0]-(p[0]-v[0])*m,k.mitte[1]-(p[1]-v[1])*m];male(true)}};
feld.onpointercancel=feld.onpointerleave=e=>finger.delete(e.pointerId);
feld.onpointerup=e=>{const tipp=finger.size===1&&finger.has(e.pointerId)&&weg<.05;finger.delete(e.pointerId);if(!tipp)return;const[x,y]=wo(e),q=[50+x*50,50-y*50];let b=null;for(const z of ziele(L)){if(z.vorn<.05||z.sonne<=0)continue;const p=P(z),d=Math.hypot(p[0]-q[0],p[1]-q[1])-(lohnt(z)?1.5:0);if(d<7&&(!b||d<b.d))b={d,id:z.id}}waehle(b?.id??null)};
new ResizeObserver(()=>{if(dlg.open&&bild)male()}).observe(feld);
liesGesehen();
window.Mond={oeffne,skizze,lade,beste,stellung,sonnenhoehe,aufScheibe,anzahl:()=>{liesGesehen();return[Object.keys(gesehen).length,ZIEL.length]},stand:()=>dlg.open?{n:k.n}:null};
})();

// Aufsuchkarte: Weg von einem hellen Stern über Zwischensterne zum Ziel, passend zu Sucher, Okular und Uhrzeit
{
const $=i=>document.getElementById(i),{esc}=App,dlg=$('suchkarte');
let K=null,laden=null,k=null;
// Sternkatalog bis 8. Größe, nach Helligkeit sortiert. Wird erst beim ersten Öffnen geladen.
const holeSterne=()=>laden??=fetch('sterne8.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{const n=d.s.length/4,v=new Float64Array(n*3),mag=new Float64Array(n),bv=new Float64Array(n);
 for(let i=0;i<n;i++){const q=vek(d.s[i*4]/1000,d.s[i*4+1]/1000);v.set(q,i*3);mag[i]=d.s[i*4+2]/10;bv[i]=d.s[i*4+3]/10}K={n,v,mag,bv,bayer:d.n,eigen:d.p}}).catch(e=>{laden=null;throw e});
const sv=i=>[K.v[i*3],K.v[i*3+1],K.v[i*3+2]];
function* umkreis(c,grad,lim){const g=Math.cos(grad*RAD);for(let i=0;i<K.n&&K.mag[i]<=lim;i++)if(K.v[i*3]*c[0]+K.v[i*3+1]*c[1]+K.v[i*3+2]*c[2]>g)yield i}
const bildName=v=>{const[ra,de]=radec(v),c=A.Constellation(ra/15,de).symbol;return FIGUREN.find(f=>f.id===c)?.name};
const radec=v=>[(Math.atan2(v[1],v[0])/RAD+360)%360,Math.asin(v[2])/RAD];
const groesse=m=>Math.max(1,Math.round(m))+'. Größe';
const starName=i=>K.eigen[i]||K.bayer[i]||'';
const istStern=o=>/stern$|riese$/.test(o.art)&&!o.koerper;

// ---- Weg suchen ----
const ort=(o,t)=>o.v3||koerper(o.koerper,t);
const helligkeit=(o,t)=>o.koerper?A.Illumination(o.koerper,A.MakeTime(new Date(t))).mag:o.mag;
const freiSichtbar=(o,t)=>o.id==='M45'||(o.koerper||istStern(o))&&helligkeit(o,t)<=3.2;
// Kürzester Weg vom Ziel zurück zu einem Stern, den man mit bloßem Auge findet. Bequem ist ein Schritt, wenn der
// nächste Stern schon im selben Sucherbild steht. Auffällige Sterne sind günstiger als unauffällige.
function weg(z,t,s){const m=matrix(t),R=s.feld/2,weit=R*1.7,l=[];
 for(const i of umkreis(z,30,s.grenze)){const v=sv(i),d=winkel(v,z);if(d<.12)continue;let stoert=0,eng=false;
  for(const j of umkreis(v,2.2,K.mag[i]+.4)){if(j===i)continue;const e=winkel(v,sv(j));if(e<.35&&K.mag[j]<=K.mag[i])eng=true;if(e>.35)stoert++}
  if(eng)continue;const h=hor(m,v),sicht=h[1]>horizont(h[0]);
  l.push({i,v,d,last:.28*Math.max(0,K.mag[i]-3)+Math.min(.6,stoert*.2)+(sicht?0:2),start:K.mag[i]<=3.8?.45*Math.max(0,K.mag[i]-1)+(K.eigen[i]?0:.4)+(sicht?0:3):Infinity,kosten:Infinity,zu:null,fertig:false})}
 const schritt=d=>d<=R*.92?1+d/R*.25:d<=weit?1.35+(d/R-.92)*2:Infinity;
 for(const a of l)a.kosten=schritt(a.d)+a.last;
 for(;;){let a=null;for(const q of l)if(!q.fertig&&q.kosten<(a?.kosten??Infinity))a=q;if(!a)break;a.fertig=true;for(const q of l)if(!q.fertig){const d=winkel(a.v,q.v),c=a.kosten+schritt(d)+q.last;if(c<q.kosten){q.kosten=c;q.zu=a}}}
 let b=null;for(const q of l)if(q.kosten+q.start<(b?b.kosten+b.start:Infinity))b=q;if(!b)return null;
 const w=[];for(let q=b;q;q=q.zu)w.push({i:q.i,v:q.v,name:starName(q.i)});let nr=0;for(const x of w)if(!x.name){x.ohne=true;x.name='Stern '+'ABCDEFGH'[nr++]}return w}

// Bekannter Stern, von dem aus man einen weniger bekannten Startstern findet
function anker(a,m){if(!a||STERNNAMEN.some(s=>s[0]===a.name))return null;let b=null;
 for(const[name,ra,de]of STERNNAMEN){const v=vek(ra,de),d=winkel(v,a.v),h=hor(m,v);if(d>30||h[1]<=horizont(h[0]))continue;if(!b||d<b.d)b={name,v,d}}
 for(const i of umkreis(a.v,14,2.4)){const v=sv(i),d=winkel(v,a.v),h=hor(m,v);if(!K.eigen[i]||d<.2||h[1]<=horizont(h[0]))continue;if(!b||d<b.d-6)b={name:K.eigen[i],v,d}}
 return b}
const faeuste=d=>d<1.7?'etwa eine Kleinfingerbreite':d<3.4?'etwa zwei Fingerbreiten':d<7?'etwa drei Fingerbreiten':d<8.5?'eine knappe Faust':d<12?'etwa eine Faust':d<17?'etwa anderthalb Fäuste':d<23?'etwa zwei Fäuste':'etwa '+zahl(Math.round(d/5)/2)+' Fäuste';

// ---- Zeichnen ----
// Blickfeld um c: x nach rechts, y nach oben, in Grad, so wie es mit bloßem Auge am Himmel steht
function sicht(c,m){const h=hor(m,c),a=h[0]*RAD,b=h[1]*RAD,C=[Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b)],re=[Math.cos(a),-Math.sin(a),0],ob=[-Math.sin(b)*Math.sin(a),-Math.sin(b)*Math.cos(a),Math.cos(b)];
 return v=>{const[z,l]=hor(m,v),e=[Math.sin(z*RAD)*Math.cos(l*RAD),Math.cos(z*RAD)*Math.cos(l*RAD),Math.sin(l*RAD)],f=2/(1+e[0]*C[0]+e[1]*C[1]+e[2]*C[2])/RAD;return[f*(e[0]*re[0]+e[1]*re[1]),f*(e[0]*ob[0]+e[1]*ob[1]+e[2]*ob[2])]}}
// Lage des Bildes: aufrecht, auf dem Kopf (gerader Sucher, Newton) oder seitenverkehrt (Zenitspiegel)
const LAGE={aufrecht:[1,1],kopf:[-1,-1],spiegel:[-1,1]};
const WORT=['oben','rechts oben','rechts','rechts unten','unten','links unten','links','links oben'];
const wohin=([x,y])=>WORT[(Math.round(Math.atan2(x,y)/RAD/45)+8)%8];
const punkt=(p,r,f,al=1)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(2)}" fill="${f}" opacity="${al}"/>`;
const farbeVon=i=>document.documentElement.classList.contains('rot')?'var(--ink)':K.bv[i]>1.1?'#ffd2a8':K.bv[i]<.05?'#d5e6ff':'#fffaf0';
const schrift=(p,t,f='var(--ink)',b=100)=>{const w=t.length*4.6;return`<text x="${Math.max(-b+w/2,Math.min(b-w/2,p[0])).toFixed(1)}" y="${p[1].toFixed(1)}" fill="${f}">${esc(t)}</text>`};
function zielZeichen(o,p,mst){if(istStern(o)||o.koerper)return`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7" class="ziel"/>`;const g=HINTER[o.id]?.[0],[a,b]=Array.isArray(g)?g:[10,10];return`<ellipse cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" rx="${Math.max(5,Math.min(94,a/120*mst)).toFixed(1)}" ry="${Math.max(5,Math.min(94,b/120*mst)).toFixed(1)}" class="ziel" transform="rotate(-25 ${p[0].toFixed(1)} ${p[1].toFixed(1)})"/>`}
// Rundes Bild durch Sucher oder Okular
function rund({c,radius,lage,lim,m,marken=[],ziel,extra=''}){const pr=sicht(c,m),mst=100/radius,[sx,sy]=LAGE[lage],P=v=>{const q=pr(v);return[q[0]*mst*sx,-q[1]*mst*sy]};let g='';
 for(const i of umkreis(c,radius*1.05,lim)){const p=P(sv(i));g+=punkt(p,Math.max(.6,Math.min(5,.7+(lim-K.mag[i])*.62)),farbeVon(i),Math.min(1,.55+(lim-K.mag[i])*.12).toFixed(2))}
 const q=marken.map(x=>({...x,p:P(x.v)}));
 if(q.length===2||q.length===1&&ziel){const a=q[0].p,b=ziel?P(ziel.v):q[1].p,l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>24){const e=[(b[0]-a[0])/l,(b[1]-a[1])/l],s=[a[0]+e[0]*10,a[1]+e[1]*10],z=[b[0]-e[0]*12,b[1]-e[1]*12];g+=`<path d="M${s.map(x=>x.toFixed(1))}L${z.map(x=>x.toFixed(1))}" class="pfeil" marker-end="url(#spitze)"/>`}}
 for(const x of q)g+=`<circle cx="${x.p[0].toFixed(1)}" cy="${x.p[1].toFixed(1)}" r="8" class="${x.von?'von':'nach'}"/>`+(x.name?schrift([x.p[0],x.p[1]+(x.p[1]>70?-12:18)],x.name,x.von?'var(--leise)':'var(--akzent)',Math.max(30,Math.sqrt(Math.max(0,9604-(x.p[1]+14)**2)))):'');
 if(ziel){const p=P(ziel.v);g+=zielZeichen(ziel.o,p,mst)}
 return`<svg viewBox="-104 -104 208 208" role="img" aria-label="Sternkarte im Bildkreis"><defs><clipPath id="skreis"><circle r="100"/></clipPath><marker id="spitze" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="var(--akzent)"/></marker></defs><circle r="101.5" fill="#02080b" stroke="var(--linie)" stroke-width="3"/><g clip-path="url(#skreis)">${extra}${g}</g></svg>`}
// Überblick mit bloßem Auge: Sternbilder, der ganze Weg und die Größe des Sucherkreises
function ueberblick(){const{w,z,m,o,s,an}=k,start=w[0]?.v||z,c=norm(start.map((x,j)=>x+z[j])),radius=Math.max(15,winkel(start,z)/2+9,an?winkel(an.v,c)+4:0),pr=sicht(c,m),mst=150/radius,P=v=>{const q=pr(v);return[q[0]*mst,-q[1]*mst]};let g='';
 for(const f of FIGUREN)for(const l of f.l){const p=l.map(x=>vek(...x)),nah=p.some(v=>winkel(v,c)<radius*1.7);if(!nah)continue;g+=`<polyline points="${p.filter(v=>winkel(v,c)<100).map(v=>P(v).map(x=>x.toFixed(1)).join()).join(' ')}" class="figur"/>`}
 for(const i of umkreis(c,radius*1.5,4.9))g+=punkt(P(sv(i)),Math.max(.8,4.2-K.mag[i]*.68),farbeVon(i),Math.min(1,1.15-K.mag[i]*.12).toFixed(2));
 const hz=[];for(let a=-60;a<=60;a+=2){const az=hor(m,c)[0]+a,h=Math.max(0,horizont((az+360)%360)),u=ausHor(m,az,h);hz.push(P(u).map(x=>x.toFixed(1)).join())}
 const alt=hor(m,c)[1];if(alt<65)g+=`<polygon points="${hz.join(' ')} 600,900 -600,900" class="dach"/>`;
 const stopp=[...w.map(x=>x.v),z].map(P),rr=s.feld/2*mst;
 const dy=stopp.at(-1)[1]>stopp[0][1]?1:-1;
 if(an){const p=P(an.v),sy=stopp[0][1]-dy*(rr+6)+(dy<0?8:0),y=Math.abs(p[0]-stopp[0][0])<90?[18,-9].map(q=>p[1]+q).sort((a,b)=>Math.abs(b-sy)-Math.abs(a-sy))[0]:p[1]+18;g+=`<path d="M${p.map(x=>x.toFixed(1))}L${stopp[0].map(x=>x.toFixed(1))}" class="ankerlinie"/>`+punkt(p,4,'var(--ink)')+schrift([p[0],y],an.name,'var(--ink)',150)}
 if(w.length)g+=`<polyline points="${stopp.map(p=>p.map(x=>x.toFixed(1)).join()).join(' ')}" class="weglinie"/>`+stopp.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${rr.toFixed(1)}" class="sucherkreis"/>`).join('');
 g+=zielZeichen(o,stopp.at(-1),0);
 if(w.length)g+=`<circle cx="${stopp[0][0].toFixed(1)}" cy="${stopp[0][1].toFixed(1)}" r="8" class="nach"/>`+schrift([stopp[0][0],stopp[0][1]-dy*(rr+6)+(dy<0?8:0)],w[0].name,'var(--ink)',150);
 g+=schrift([stopp.at(-1)[0],stopp.at(-1)[1]+dy*(w.length?rr+8:20)+(dy>0?6:0)],o.name,'var(--akzent)',150);
 // Bekannte helle Sterne zur Orientierung, wo Platz ist
 for(const[n,ra,de]of STERNNAMEN){if(n===w[0]?.name||n===o.name||n===an?.name)continue;const v=vek(ra,de);if(winkel(v,c)>radius*1.3)continue;const p=P(v);if(Math.abs(p[0])<125&&Math.abs(p[1])<140&&hor(m,v)[1]>horizont(hor(m,v)[0])&&!stopp.some(q=>Math.abs(q[0]-p[0])<70&&Math.abs(q[1]-p[1]-14)<rr+24))g+=schrift([p[0],p[1]+16],n,'var(--leise)',150)}
 return`<svg viewBox="-160 -160 320 320" class="weit" role="img" aria-label="Überblick: Weg zum Ziel am Himmel"><rect x="-160" y="-160" width="320" height="320" fill="var(--himmel1)"/>${g}</svg>`}
// Richtung (Azimut, Höhe) zurück in einen J2000-Vektor
function ausHor(m,az,h){const e=[Math.cos(az*RAD)*Math.cos(h*RAD),-Math.sin(az*RAD)*Math.cos(h*RAD),Math.sin(h*RAD)];return[0,1,2].map(i=>m[i][0]*e[0]+m[i][1]*e[1]+m[i][2]*e[2])}

// ---- Schritte ----
const grad=x=>x<.35?'ein kleines Stück':x<.75?'etwa ein halbes Grad':'etwa '+zahl(x)+' Grad',anteil=(d,f)=>{const q=d/f;return q<.12?'':', das ist '+(q<.29?'rund ein Viertel':q<.42?'rund ein Drittel':q<.58?'etwa die Hälfte':q<.71?'gut die Hälfte':'rund drei Viertel')+' des Sucherbilds,'},faust=x=>x<1.7?' (etwa ein kleiner Finger am ausgestreckten Arm)':x<3.4?' (etwa zwei Finger am ausgestreckten Arm)':x<6.5?' (etwa drei bis vier Finger am ausgestreckten Arm)':' (etwa zwei Drittel einer Faust am ausgestreckten Arm)';
function schritte(){const{o,z,t,m,s,w}=k,l=[],lage=SUCHERART[s.art][1],optik=!!SUCHERART[s.art][2],lim=optik?7.2:5.2,punktSucher=!optik;
 const h=hor(m,w[0]?.v||z),wo=`im ${richtung(h[0])}, ${Math.round(h[1])}° hoch`,ringe=s.art==='telrad'?[.5,2,4].map(d=>`<circle r="${d/2*100/(s.feld/2)}" class="ring"/>`).join(''):s.art==='punkt'?'<circle r="2.5" fill="var(--akzent)"/>':'';
 const verdeckt=h[1]<=horizont(h[0])?' Um diese Zeit steht er hinter einem Hindernis. Warte etwas oder wähle eine andere Zeit.':'';
 if(!w.length)l.push({titel:o.name+' mit bloßem Auge',bild:ueberblick(),text:`Ohne Hilfsmittel zu sehen: ${esc(o.name)}, ${wo}. ${o.id==='Moon'?'Richte das Teleskop einfach darauf.':''+(optik&&peiler()?'Peile die Stelle mit dem Leuchtsucher an':'Richte das Teleskop darauf')+' und bring '+(o.koerper||istStern(o)?'den hellen Punkt':'das Sterngrüppchen')+' im Sucher in die Mitte.'}`});
 else{const a=w[0],b=bildName(a.v);l.push({titel:'Start: '+a.name,bild:ueberblick(),text:`Suche mit bloßem Auge ${esc(a.name)}${b?' im Sternbild '+esc(b):''}: ${wo}. ${k.an?`Von ${esc(k.an.name)} aus liegt er ${faeuste(k.an.d)} nach <b>${wohin(sicht(k.an.v,m)(a.v))}</b>, gemessen mit ausgestrecktem Arm. `:''}${optik&&peiler()?'Peile ihn mit dem Leuchtsucher an und bring ihn dann im '+esc(sucherName(s))+' genau in die Mitte.':'Bring den Stern im Sucher genau in die Mitte.'}${verdeckt}`,klein:'Die Kreise zeigen, wie viel Himmel dein Sucher erfasst. Prüfe vorher, dass Sucher und Okular auf denselben Punkt zeigen.'});
  w.forEach((a,i)=>{const n=w[i+1],zv=n?n.v:z,d=winkel(a.v,zv),ri=sicht(a.v,m)(zv),[sx,sy]=LAGE[lage],imBild=wohin([ri[0]*sx,ri[1]*sy]),im=d<=s.feld/2*.95,c=im?a.v:norm(a.v.map((x,j)=>x+zv[j])),name=n?n.name:o.name,mg=n?K.mag[n.i]:helligkeit(o,t);
   let text;if(punktSucher)text=`Schwenke das Teleskop von ${esc(a.name)} aus ${grad(d)} nach <b>${wohin(ri)}</b>${faust(d)}. ${n?'Dort steht '+esc(name)+'. Peile ihn an.':'Peile die markierte Stelle zwischen den Sternen an.'}`;
   else{text=im?`${n?esc(name)+' steht':'Die gesuchte Stelle liegt'} im selben Sucherbild, von ${esc(a.name)} aus gesehen <b>${imBild}</b>. `:`Schwenke nach <b>${wohin(ri)}</b>, bis ${esc(a.name)} im Sucher an den Rand rückt. ${n?esc(name)+' erscheint dann':'Die gesuchte Stelle liegt dann'} auf der anderen Seite, ${imBild}. `;
    text+=`Bewege das Teleskop ${grad(d)} nach <b>${wohin(ri)}</b>${anteil(d,s.feld)||','} bis ${n?'er':'sie'} in der Mitte steht.`;
    if(!n)text+=o.koerper||istStern(o)?mg<=6.5?' Du erkennst '+(o.koerper?'ihn':'das Ziel')+' im Sucher als Lichtpunkt.':' Im Sucher ist es zu schwach, richte dich nach den Nachbarsternen.':mg<=6.3&&o.licht<2?' In einer dunklen Nacht siehst du dort schon im Sucher einen blassen Fleck.':' Im Sucher siehst du das Objekt wahrscheinlich noch nicht. Richte dich nach den Nachbarsternen.'}
   if(n?.ohne)text+=' Der Stern '+groesse(K.mag[n.i])+' hat keinen geläufigen Namen.';
   l.push({titel:n?'Weiter zu '+name:'Zum Ziel: '+o.name,bild:rund({c,radius:s.feld/2,lage,lim,m,marken:n?[{...a,von:true},n]:[{...a,von:true}],ziel:n?null:{o,v:z},extra:ringe}),text,klein:lage==='kopf'?'Das Sucherbild steht auf dem Kopf. Deshalb wandern die Sterne darin andersherum, als du schwenkst.':optik&&lage==='aufrecht'?'Dein Sucher zeigt den Himmel seitenrichtig, genau wie auf der Karte.':lage==='spiegel'?'Das Sucherbild ist seitenverkehrt, oben bleibt oben.':punktSucher?'So siehst du die Stelle mit bloßem Auge durch den Sucher.':''})})}
 const E=OKULAR.klein,V=OKULAR[o.v]||E,ol=spiegelt()?'kopf':'spiegel',was=o.id==='Moon'?'':o.koerper||istStern(o)||freiSichtbar(o,t)?'':' Schwache Objekte erkennst du besser, wenn du knapp daran vorbeischaust.';
 l.push({titel:'Im Okular',bild:rund({c:z,radius:E.w.feld/120,lage:ol,lim:8,m,ziel:{o,v:z}}),text:`Schau jetzt mit dem ${esc(E[2])} hinein, das ist deine beste Übersicht.${freiSichtbar(o,t)?'':' Falls nichts zu sehen ist, bewege das Teleskop in kleinen Kreisen um die Stelle.'}${was}${V.w!==E.w?` Wenn du es hast, bring es genau in die Mitte und wechsle zu: ${esc(V[2])} (${V[0]}×).`:''}`,klein:'Eingezeichnet sind Sterne bis zur 8. Größe, im Okular siehst du mehr. Je nach Kopfhaltung ist das Bild etwas gedreht.'});
 return l}

// ---- Anzeige ----
function rechne(){const o=k.o;k.z=ort(o,k.t);k.m=matrix(k.t);k.s=sucher();const frei=freiSichtbar(o,k.t);k.w=frei?[]:weg(k.z,k.t,k.s)||[];k.an=anker(k.w[0],k.m);k.l=schritte();k.nr=Math.min(k.nr,k.l.length-1)}
function male(){const x=k.l[k.nr],ann=!geraet.sucher.length;$('sTitel').textContent=x.titel;$('sSchritt').textContent=k.o.name+', Schritt '+(k.nr+1)+' von '+k.l.length;
 const jetzt=Date.now(),N=nacht(k.n),hj=k.n===0&&jetzt>N.von&&jetzt<N.bis?hor(matrix(jetzt),ort(k.o,jetzt)):null,wahl=[k.best&&['best',(k.geplant?'Geplant':'Beste Zeit')+', '+uhr(k.best)+' Uhr'],hj&&hj[1]>5&&['jetzt','Jetzt, '+uhr(jetzt)+' Uhr']].filter(Boolean);
 $('sInhalt').innerHTML=`<div class="skarte">${x.bild}</div><p>${x.text}</p>${x.klein?`<p class="klein">${x.klein}</p>`:''}
 <h3>Uhrzeit</h3>${wahl.length>1?`<div class="wahl" role="group" aria-label="Uhrzeit">${wahl.map(([a,b])=>`<button type="button" data-zeit="${a}" aria-pressed="${k.modus===a}">${b}</button>`).join('')}</div>`:''}<p class="klein">Links, rechts, oben und unten gelten für ${uhr(k.t)} Uhr${k.n?' in der Nacht vom '+teile(N.mt,{day:'numeric',month:'long'}):''}. Der Himmel dreht sich, später sieht der Weg etwas anders aus.</p>
 <p class="klein">Gerechnet mit ${ann?'einem üblichen Sucher 8×50, bei dem das Bild auf dem Kopf steht.':esc(sucherName(k.s))+'.'} <button type="button" class="link" id="sGeraet">${ann?'Meinen Sucher eintragen':'Ändern'}</button></p>`;
 $('sZurueck').disabled=!k.nr;$('sWeiter').textContent=k.nr===k.l.length-1?'Fertig':'Weiter';$('sGeraet').onclick=()=>{dlg.close();Geraete.oeffne(ann?'sucher':null)};dlg.querySelector('.rolle').scrollTop=0}
async function oeffne(id,n,t,geplant,nr=0){const o=ALLE.find(x=>x.id===id);if(!o||o.bild)return;const r=pruefe(o,nacht(n),App.fenster());k={o,n,t:t??r?.best.t??Date.now(),geplant,best:t??r?.best.t,modus:t||r?'best':'jetzt',nr};
 $('sTitel').textContent='Aufsuchkarte';$('sSchritt').textContent=o.name;$('sInhalt').innerHTML='<p>Sternkarte wird geladen …</p>';$('sZurueck').disabled=true;dlg.showModal();
 const dies=k;try{await holeSterne()}catch{if(k===dies)$('sInhalt').innerHTML='<p class="hinweis">Die Sternkarte ließ sich nicht laden. Prüfe die Verbindung und öffne die Aufsuchkarte noch einmal.</p>';return}if(k===dies&&dlg.open){rechne();male()}}
$('sWeiter').onclick=()=>{if(!k.l||k.nr===k.l.length-1)return dlg.close();k.nr++;male()};$('sZurueck').onclick=()=>{if(k.nr){k.nr--;male()}};$('sZu').onclick=()=>dlg.close();
$('sInhalt').addEventListener('click',e=>{const a=e.target.dataset.zeit;if(!a)return;k.modus=a;k.t=a==='jetzt'?Date.now():k.best;rechne();male()});
// Lohnt sich eine Karte? Nur, wenn das Objekt in dieser Nacht oder gerade jetzt über den Hindernissen steht.
function moeglich(o,n,r){if(o.bild)return false;if(r)return true;if(n)return false;const t=Date.now(),N=nacht(0);if(t<N.von||t>N.bis)return false;const h=hor(matrix(t),ort(o,t));return h[1]>horizont(h[0])}
window.Suchen={stand:()=>dlg.open&&k?.l?{id:k.o.id,n:k.n,t:k.modus==='jetzt'?null:k.t,geplant:!!k.geplant,nr:k.nr}:null,neuMalen(){if(dlg.open&&k?.l){k.l=schritte();male()}},oeffne,moeglich,weg,holeSterne,imUmkreis:(c,grad,lim)=>[...umkreis(c,grad,lim)].map(i=>[sv(i),K.mag[i]]),test:()=>k};
}

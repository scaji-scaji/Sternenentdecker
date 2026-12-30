// Eigene Okularskizzen für die Glanzstücke und die Lupe für Planeten.
// Gezeichnet wird so, wie das Objekt am Himmel steht: Norden oben, Osten links, eine Einheit ist eine Bogenminute. Teleskope drehen oder spiegeln das Bild danach.
{
const LICHT='#dfeae4',z1=x=>+x.toFixed(2);
// Grundbausteine. al = Deckkraft, pw = Positionswinkel der langen Achse von Norden über Osten
const lage=pw=>`rotate(${90-pw})`;
const pinsel=(marke,m,zufall)=>{let def='',nr=0;
 return{def:()=>def,
  // weicher Lichtfleck
  glanz(x,y,a,b,pw,al,kern=.25,abfall=.4){const id='g'+marke+nr++;def+=`<radialGradient id="${id}"><stop offset="0" stop-color="${LICHT}" stop-opacity="${al}"/><stop offset="${kern}" stop-color="${LICHT}" stop-opacity="${z1(al*abfall)}"/><stop offset="1" stop-color="${LICHT}" stop-opacity="0"/></radialGradient>`;return`<ellipse rx="${a}" ry="${b}" fill="url(#${id})" transform="translate(${x} ${y}) ${lage(pw)}"/>`},
  // unscharfe Fläche oder Linie, weich in Bogenminuten
  weich(d,al,weich,{linie=0,farbe=LICHT,dreh=''}={}){const id='f'+marke+nr++;def+=`<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${weich}"/></filter>`;return`<g${dreh?` transform="${dreh}"`:''}><path d="${d}" filter="url(#${id})" opacity="${al}" ${linie?`fill="none" stroke="${farbe}" stroke-width="${linie}" stroke-linecap="round"`:`fill="${farbe}"`}/></g>`},
  stern:(x,y,mag,f='var(--ink)')=>`<circle cx="${x}" cy="${y}" r="${z1(Math.max(.55,Math.min(3.4,3.9-mag*.38))/m)}" fill="${f}"/>`,
  streu:(n,r,von,bis,x=0,y=0)=>Array.from({length:n},()=>{const q=r*Math.sqrt(zufall()),w=zufall()*6.283;return[z1(x+Math.cos(w)*q),z1(y+Math.sin(w)*q),z1(von+(bis-von)*Math.sqrt(zufall()))]})}}
// Echte Sterne bis 8. Größe aus dem Sternkatalog: [nach Westen, nach Süden, Helligkeit]
const PLEJADEN=[[-6.6,.9,2.8],[-29.6,4,3.6],[29.1,.4,3.7],[16,-14.9,3.9],[9.2,10.3,4.1],[24.5,-20.8,4.3],[-30,-1,5],[-18.5,41.9,5.4],[30.1,-10.2,5.4],[25.1,-43.1,5.7],[14.9,-26,5.8],[-37.3,24.5,6.2],[13,-24.5,6.4],[-15.2,-52.1,6.4],[-26.7,15.8,6.5],[-32.4,-15.7,6.6],[-40.6,16.3,6.7],[.1,-24,6.8],[-6.7,-10.1,6.8],[16.3,58.4,6.8],[-53,9.5,7],[-20.5,-13.6,7],[-3.9,23.6,7],[-4.8,19,7],[45.3,28.3,7.9]];
const KRIPPE=[[-3.6,4.5,6.3],[1.3,-23.3,6.4],[-2.4,-3,6.4],[5,4.7,6.6],[.1,-21.1,6.6],[6.9,-9.5,6.6],[34.2,21.2,6.7],[-14.9,-51.4,6.7],[-1.9,16.3,6.8],[-10.5,2.4,6.8],[-7.3,-5.9,6.8],[-23.1,-15.2,6.9],[-28,41.2,7.9]];
const m81=(w,x,y)=>w.glanz(x,y,12,6,157,.55,.3,.35)+w.glanz(x,y,3.5,2.4,157,.95,.3,.5);
const m82=(w,x,y)=>`<g transform="translate(${x} ${y})">`+w.weich('M-4.6 0C-3 -1.1 3 -1.1 4.6 0C3 1.1 -3 1.1 -4.6 0Z',.85,.3,{dreh:lage(65)})+w.weich('M-.5 -1.4L.1 1.4',.75,.18,{linie:.45,farbe:'#02080b',dreh:lage(65)})+w.weich('M1.3 -.8L1.6 .9',.4,.15,{linie:.3,farbe:'#02080b',dreh:lage(65)})+'</g>';
const BILDER_EIGEN={
 M42:w=>w.glanz(3,8,25,22,0,.3,.45,.6)
  // die beiden Flügel, dazwischen nach Süden hin ein blasser Schleier
  +w.weich('M1 -2.5C6 -5.5 12 -4.5 15.5 .5C18.5 6 17 13 12 19',.34,1.1,{linie:3.2})+w.weich('M2 -2.2C7 -4.6 11.5 -3 14 1.5',.4,.6,{linie:1.2})+w.weich('M-2 2.5C-7 1.5 -12 3 -14.5 8C-16 12 -14.5 17 -11 21',.3,1.1,{linie:2.8})+w.weich('M-3 2.6C-7.5 2 -11 3.6 -13 7',.36,.6,{linie:1})
  +w.weich('M-3.6 1.4C-2.6 -2.4 2.4 -4 5 -1.8C7 .6 5.6 5 2 6C-1.4 6.4 -4 4.4 -3.6 1.4Z',.5,.9)+w.weich('M-1.5 .9C-1 -1.5 1.7 -2.1 2.8 -.3C3.6 1.7 2.2 3.3 .4 3.1C-.9 2.9 -1.8 2.1 -1.5 .9Z',.85,.55)
  // dunkle Bucht von Nordosten, daneben der kleine Nebel M43
  +w.weich('M-12 -4.5C-8 -4 -4 -2.8 -1.1 -.7',.9,.55,{linie:1.7,farbe:'#02080b'})+w.weich('M-5 -9.3C-2.6 -9.6 -1.6 -7.6 -2.4 -5.8C-3.4 -4.9 -5.2 -5.6 -5.4 -7.2Z',.45,.6)
  +[[-.14,-.03,6.7],[0,.07,5.1],[.1,-.05,7.5],[-.03,-.14,7.9]].map(s=>w.stern(s[0]*3,s[1]*3,s[2])).join('')+[[-1.5,1.6,5],[-2.4,1.9,6.4],[-3.6,-7.4,6.8],[-2.3,31.2,2.8],[-1.6,-33.1,4.6],[3.5,36.7,4.8],[-5.6,-32,5.2],[-14.5,15.5,6.6]].map(s=>w.stern(...s)).join(''),
 M31:w=>w.glanz(0,0,95,22,35,.42,.3,.42)+w.glanz(0,0,32,13,35,.5,.3,.5)+w.glanz(0,0,7,5.5,35,.95,.2,.55)
  // Staubband auf der Nordwestseite, dazu M32 im Süden und M110 im Nordwesten
  +w.weich('M-30 -9.5C-14 -12 14 -12 30 -9.5',.42,1.5,{linie:1.8,farbe:'#02080b',dreh:lage(35)})+w.glanz(.5,24.2,3.6,2.8,170,.95,.25,.45)+w.glanz(26.7,-25,9,4.5,170,.42,.3,.5)+[[8.1,34.9,7],[-21.2,35.4,7.2],[-37.4,27.6,7.6]].map(s=>w.stern(...s)).join(''),
 M33:(w)=>w.glanz(0,0,33,20,23,.34,.35,.6)+w.glanz(0,0,6,4.5,23,.35,.3,.5)+[[-4,-9,5,3],[3,-6,4,3],[6,5,5,3.4],[-3,8,4,3],[-6,2,4,3]].map(q=>w.glanz(...q,23,.12,.5,.6)).join('')+w.glanz(-9.1,-7.4,1.5,1.2,0,.75,.4,.6),
 M81:w=>m81(w,0,0)+m82(w,-2.3,-36.8),
 M82:w=>m82(w,0,0)+m81(w,2.3,36.8),
 M51:w=>w.glanz(0,0,5.2,4.2,163,.4,.5,.7)+w.glanz(0,0,1.6,1.5,0,.95,.3,.5)+w.weich('M2.6 -1.4C3.3 .8 2 2.9 -.2 3M-2.6 1.4C-3.3 -.8 -2 -2.9 .2 -3',.3,.35,{linie:.8})+w.glanz(-1,-4.6,2,1.6,80,.85,.3,.5),
 M57:w=>`<g transform="${lage(60)}"><ellipse rx=".7" ry=".5" fill="${LICHT}" opacity=".2"/>`+w.weich('M.52 0A.52 .37 0 1 1 -.52 0A.52 .37 0 1 1 .52 0Z',.9,.06,{linie:.22})+w.weich('M-.3 -.35A.52 .37 0 0 1 .3 -.35M-.3 .35A.52 .37 0 0 0 .3 .35',.8,.05,{linie:.16})+'</g>'+w.stern(-1.05,.05,8.6),
 M27:w=>w.glanz(0,0,4.2,3.3,125,.32,.6,.8)+w.weich('M-3.3 -2C-1.8 -2.7 -.7 -1.1 0 -1.05C.7 -1.1 1.8 -2.7 3.3 -2C3.8 -.9 3.8 .9 3.3 2C1.8 2.7 .7 1.1 0 1.05C-.7 1.1 -1.8 2.7 -3.3 2C-3.8 .9 -3.8 -.9 -3.3 -2Z',.68,.45,{dreh:lage(30)})+w.streu(9,9,7.5,9).map(s=>w.stern(...s)).join(''),
 M1:w=>w.weich('M-2.9 -.5C-2 -1.8 .2 -1.5 1.4 -1.7C2.8 -1.7 3.3 -.5 2.7 .6C1.8 1.8 .2 1.3 -1 1.7C-2.4 1.8 -3.4 .7 -2.9 -.5Z',.5,.5,{dreh:lage(125)})+w.weich('M-1.9 .3C-.8 -.7 .8 .6 1.9 -.4',.3,.4,{linie:1.1,dreh:lage(125)}),
 M104:w=>w.glanz(0,-.25,4.6,1.5,90,.7,.25,.55)+w.glanz(0,-.2,1.9,1.5,90,.5,.4,.6)+w.glanz(0,-.15,.8,.6,90,1,.4,.6)+w.weich('M-3.9 .28C-1.5 .62 1.5 .62 3.9 .28',.95,.09,{linie:.26,farbe:'#02080b'}),
 M64:w=>w.glanz(0,0,4.8,2.5,115,.6,.3,.5)+w.glanz(0,0,1.1,.8,115,.95,.4,.6)+w.weich('M-1.4 -.2C-1.1 -1 .1 -1.2 .9 -.75',.85,.13,{linie:.42,farbe:'#02080b'}),
 M97:w=>`<circle r="1.65" fill="${LICHT}" opacity=".1"/>`+w.glanz(0,0,1.95,1.9,0,.32,.75,.9)+w.weich('M-.68 -.3h.02M.68 .3h.02',.5,.22,{linie:.62,farbe:'#02080b'}),
 M101:(w)=>w.glanz(0,0,14,13,0,.27,.4,.55)+w.glanz(0,0,2.2,2,0,.5,.3,.5)+[[-4.5,1.9,1.4],[-5.9,-1,1.2],[6.3,4.4,1.5],[-11,-3,.8],[2,-6,2.6],[3,1.5,2.4]].map(([x,y,a])=>w.glanz(x,y,a,a*.8,40,a>2?.12:.22,.5,.6)).join(''),
 M8:w=>w.weich('M4 -9C12 -12 20 -5 19 4C17 12 8 14 3 9C0 4 0 -5 4 -9Z',.36,2.6)+w.weich('M-4 -7C-11 -12 -20 -8 -21 1C-20 9 -10 13 -4 9C-1 4 -1 -3 -4 -7Z',.22,2.6)+w.weich('M6 -2C9 -4 12 -1 11 2C9 4 6 2 6 -2Z',.6,1)
  +w.weich('M-6 -15C-1 -6 -1 4 4 15',.75,1,{linie:2.4,farbe:'#02080b'})+[[7,-1,6],[13,-4,7.2],[17,5,7.8]].map(s=>w.stern(...s)).join('')+w.streu(26,6.5,7,9,-10,1).map(s=>w.stern(...s)).join(''),
 M17:w=>w.weich('M-7 -1.8C-3 -1.2 1 -.2 4.6 1',.85,.7,{linie:2.2})+w.weich('M4.6 1C6.6 1.6 6.6 4.2 4.4 5C3 5.4 2.2 4.4 2.6 3.4',.6,.55,{linie:1.3})+w.glanz(-1,0,11,6,105,.28,.5,.6),
 M45:w=>w.glanz(9.2,13,12,9,0,.2,.4,.6)+w.glanz(16,-13,8,7,0,.13,.4,.6)+w.glanz(-6.6,1,7,7,0,.12,.4,.6)+[...PLEJADEN,...w.streu(38,55,8,9.5)].map(s=>w.stern(...s,s[2]<6?'#dbe7ff':undefined)).join(''),
 M44:w=>[...KRIPPE,...w.streu(38,44,7.6,9.2)].map((s,i)=>w.stern(...s,[1,4,7].includes(i)?'#ffd9a0':undefined)).join(''),
};
// Mehrere Galaxien in einem Bild stehen an ihren Katalogorten: [ra, dek, lange Achse, kurze Achse, Winkel, Deckkraft]
const TRIPLETT=[[169.733,13.092,4.6,1.4,174,.8],[170.063,12.991,4.4,2,173,.85],[170.071,13.589,6.5,1.4,104,.42]];
BILDER_EIGEN.M65=(w,o)=>TRIPLETT.map(([ra,de,a,b,pw,al])=>{const x=z1((o.ra-ra)*60*Math.cos(o.dec*RAD)),y=z1((o.dec-de)*60);return w.glanz(x,y,a,b,pw,al,.25,.5)+(pw===104?w.weich('M-5 .15L5 .15',.6,.15,{linie:.4,farbe:'#02080b',dreh:`translate(${x} ${y}) ${lage(pw)}`}):'')}).join('');

const wende=tel=>spiegelt(tel)?'rotate(180)':'scale(-1,1)';
// m = Bildeinheiten je Bogenminute
const eigen=(o,m,marke,zufall,tel)=>{const f=BILDER_EIGEN[o.id];if(!f)return null;const w=pinsel(marke,m,zufall),g=f(w,o);return{def:w.def(),g:`<g transform="${wende(tel)} scale(${z1(m)})">${g}</g>`}}

// ---- Planeten ----
const RP={Mercury:50,Venus:62,Mars:62,Jupiter:56,Saturn:37,Uranus:44,Neptune:38},GLOBUS={Mercury:'#d9cdbb',Venus:'#fbf3d6',Mars:'#ee8f5f',Jupiter:'#f0dfb8',Saturn:'#efdca6',Uranus:'#a8e6da',Neptune:'#8fb8ff'};
// Wie steht der Planet am Himmel? Winkel in Grad von Norden über Osten
const haltung=(id,t)=>{const v=A.GeoVector(id,A.MakeTime(new Date(t)),true),J=norm([v.x,v.y,v.z]),O=norm([-J[1],J[0],0]),N=jkreuz(J,O),da=A.MakeTime(new Date(t-Math.hypot(v.x,v.y,v.z)*499004.8)),p=A.RotationAxis(id,da).north,h=A.HelioVector(id,da),S=norm([-h.x,-h.y,-h.z]),P=[p.x,p.y,p.z],w=q=>Math.atan2(jmal(q,O),jmal(q,N))/RAD;
 return{achse:w(P),neigung:-Math.asin(jmal(P,J))/RAD,sonne:w(S),beleuchtet:(1-jmal(S,J))/2}}
// Beleuchteter Teil einer Scheibe. Die Sonne steht oben.
const sichel=(r,k,farbe)=>{const q=r*(1-2*k);return`<path d="M${-r} 0A${r} ${r} 0 0 1 ${r} 0A${r} ${Math.abs(q).toFixed(2)} 0 0 ${q>0?0:1} ${-r} 0Z" fill="${farbe}"/>`}
const band=(r,von,bis,farbe,al,quer=r)=>{const y=b=>-Math.sin(b*RAD)*r,h=Math.abs(y(von)-y(bis));return`<rect x="${-quer}" y="${y(Math.max(von,bis)).toFixed(1)}" width="${2*quer}" height="${h.toFixed(1)}" fill="${farbe}" opacity="${al}"/>`};
const jupiter=(t,r)=>{const L=jupiterlage(t),k=r*JFLACH,f=L.fleck,b=-22,pol=x=>-Math.sin(x*RAD)*k;let g=`<g transform="rotate(${(-L.achse).toFixed(1)})"><g clip-path="url(#lscheibe)"><ellipse rx="${r}" ry="${k.toFixed(1)}" fill="${GLOBUS.Jupiter}"/>${band(k,7,19,'#9a6242',.85,r)}${band(k,-20,-7,'#a8714d',.8,r)}${band(k,25,29,'#b98f68',.45,r)}${band(k,-36,-31,'#b98f68',.45,r)}${band(k,50,90,'#a99373',.5,r)}${band(k,-90,-50,'#a99373',.5,r)}`;
 if(Math.abs(f)<78){const x=Math.sin(f*RAD)*Math.cos(b*RAD)*r;g+=`<g transform="translate(${x.toFixed(1)} ${pol(b).toFixed(1)}) scale(${Math.max(.2,Math.cos(f*RAD)).toFixed(2)} 1)"><ellipse rx="${(r*.17).toFixed(1)}" ry="${(r*.115).toFixed(1)}" fill="#f0dfb8"/><ellipse class="fleck" rx="${(r*.13).toFixed(1)}" ry="${(r*.08).toFixed(1)}" fill="#d9704e"/></g>`}
 g+=`<ellipse rx="${r}" ry="${k.toFixed(1)}" fill="url(#lrand)"/></g></g>`;for(const m of L.monde){if(m.schatten)g+=`<circle class="schatten" cx="${(-m.schatten.x*r).toFixed(1)}" cy="${(-m.schatten.y*r).toFixed(1)}" r="${(r*.042).toFixed(1)}" fill="#120a06"/>`;
  if(!m.verdeckt)g+=`<circle cx="${(-m.x*r).toFixed(1)}" cy="${(-m.y*r).toFixed(1)}" r="${(r*.036).toFixed(1)}" fill="#fffaf0"${m.vor?' stroke="#6d5138" stroke-width=".7"':''}/>`}
 return{g,def:`<clipPath id="lscheibe"><ellipse rx="${r}" ry="${k.toFixed(1)}"/></clipPath>`,L}}
const saturn=(t,r)=>{const h=haltung('Saturn',t),s=Math.sin(h.neigung*RAD),n=Math.max(.012,Math.abs(s)),k=r*(1-.098*(1-s*s));
 // Ringe als flache Kreise: erst in der Ebene zeichnen, dann stauchen, damit auch die Breite stimmt
 const ringe=`<g transform="scale(1 ${n.toFixed(4)})">${[[2.27,2.03,.75,'#cdbb8d'],[1.95,1.53,1,'#f2e2b4'],[1.53,1.24,.28,'#a89a78']].map(([a,b,al,f])=>`<circle r="${((a+b)/2*r).toFixed(1)}" fill="none" stroke="${f}" stroke-width="${((a-b)*r).toFixed(1)}" opacity="${al}"/>`).join('')}</g>`;
 // Bei Blick von Norden liegt der vordere Teil der Ringe südlich der Mitte
 const unten=h.neigung>=0,vorn=`<g clip-path="url(#lvorn)">${ringe}</g>`;
 return{g:`<g transform="rotate(${(-h.achse).toFixed(1)})">${ringe}<ellipse rx="${r}" ry="${k.toFixed(1)}" fill="${GLOBUS.Saturn}"/><g clip-path="url(#lscheibe)">${band(k,h.neigung/2+8,h.neigung/2+20,'#c39a5c',.55,r)}${band(k,h.neigung/2-20,h.neigung/2-8,'#c39a5c',.4,r)}${band(k,62,90,'#a98f60',.5,r)}<ellipse rx="${r}" ry="${k.toFixed(1)}" fill="url(#lrand)"/></g>${vorn}</g>`,
  def:`<clipPath id="lscheibe"><ellipse rx="${r}" ry="${k.toFixed(1)}"/></clipPath><clipPath id="lvorn"><rect x="-100" y="${unten?0:-100}" width="200" height="100"/></clipPath>`}}
const planet=(id,t,marke,tel)=>{const r=RP[id];let g,def='',text='';
 if(id==='Jupiter'){const j=jupiter(t,r),{L}=j;g=j.g;def=j.def;const s=L.monde.filter(m=>m.schatten).map(m=>m.name);text=[s.length?'Dunkler Punkt: Schatten von '+s.join(' und ')+'.':'',Math.abs(L.fleck)<60?'Der Große Rote Fleck ist gerade auf unserer Seite.':''].filter(Boolean).join(' ')}
 else if(id==='Saturn'){const s=saturn(t,r);g=s.g;def=s.def}
 else{const h=haltung(id,t);if(['Uranus','Neptune'].includes(id))g=`<circle r="${r}" fill="${GLOBUS[id]}" opacity=".9"/>`;
  else{g=`<circle r="${r}" fill="${GLOBUS[id]}" opacity=".07"/>`+`<g transform="rotate(${(-h.sonne).toFixed(1)})">${sichel(r,h.beleuchtet,GLOBUS[id])}</g>`;
   if(id==='Mars'){def=`<clipPath id="lscheibe"><circle r="${r}"/></clipPath>`;const y=(h.neigung>=0?-1:1)*Math.cos(h.neigung*RAD)*r;g+=`<g transform="rotate(${(-h.achse).toFixed(1)})" clip-path="url(#lscheibe)"><ellipse cy="${y.toFixed(1)}" rx="${r*.2}" ry="${r*.09}" fill="#fffaf0"/></g>`;text='Die helle Polkappe ist angedeutet.'}
   else text='Beleuchtet sind '+Math.round(h.beleuchtet*100)+' % der Scheibe.'}}
 def+=`<radialGradient id="lrand"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>`;if(!['Jupiter','Saturn'].includes(id))g+=`<circle r="${r}" fill="url(#lrand)"/>`;
 const l=s=>s.replaceAll('lscheibe','lscheibe'+marke).replaceAll('lvorn','lvorn'+marke).replaceAll('lrand','lrand'+marke);
 return{g:`<g transform="${wende(tel)}">${l(g)}</g>`,def:l(def),r,text}}
// Jupiters Monde im Bildfeld, x und y in Halbmessern des Planeten
const mondeImFeld=(t,r,tel)=>`<g transform="${wende(tel)}">${jupiterlage(t).monde.filter(m=>!m.verdeckt&&!m.vor).map(m=>`<circle cx="${(-m.x*r).toFixed(1)}" cy="${(-m.y*r).toFixed(1)}" r="1.1" fill="var(--ink)"/>`).join('')}</g>`;
window.Skizzen={eigen,planet,mondeImFeld,wende,haltung,hat:id=>id in BILDER_EIGEN,alle:()=>Object.keys(BILDER_EIGEN)};
}

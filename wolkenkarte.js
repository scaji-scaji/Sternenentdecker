// Wolkenkarte: Vorhersage von Open-Meteo als Punktraster rund um den Ort, Stunde für Stunde durch die Nacht
{
const $=i=>document.getElementById(i),{wolkenwort,holeJson,wetterOrt}=App,dlg=$('wolkenkarte'),cv=$('wBild'),knopf=$('wSpielen'),regler=$('wZeit');
// Raster in Kilometern. Jeder Punkt zählt bei Open-Meteo als eine Abfrage.
const SCHRITT=26,SPALTEN=11,ZEILEN=13,BREITE=(SPALTEN-1)*SCHRITT,HOEHE=(ZEILEN-1)*SCHRITT,GRAD=111.2;
// Städte zur Orientierung, wichtige zuerst
const STAEDTE='Berlin 52.51 13.37|Hamburg 53.57 10.01|München 48.14 11.57|Köln 50.94 6.95|Frankfurt 50.12 8.66|Wien 48.21 16.35|Zürich 47.37 8.54|Stuttgart 48.77 9.18|Bremen 53.09 8.79|Leipzig 51.37 12.38|Dresden 51.05 13.77|Hannover 52.37 9.75|Nürnberg 49.45 11.08|Dortmund 51.51 7.47|Kassel 51.32 9.47|Erfurt 50.98 11.03|Freiburg 48 7.84|Kiel 54.33 10.13|Rostock 54.1 12.12|Magdeburg 52.13 11.62|Saarbrücken 49.23 7|Bern 46.95 7.45|Genf 46.2 6.15|Basel 47.54 7.6|Innsbruck 47.26 11.39|Salzburg 47.8 13.04|Graz 47.07 15.45|Linz 48.31 14.29|Klagenfurt 46.62 14.3|Luxemburg 49.61 6.15|Düsseldorf 51.22 6.78|Münster 51.95 7.63|Bielefeld 52.03 8.54|Karlsruhe 49.01 8.39|Mannheim 49.49 8.47|Mainz 49.99 8.26|Koblenz 50.36 7.58|Trier 49.75 6.63|Würzburg 49.79 9.94|Fulda 50.55 9.68|Göttingen 51.53 9.93|Regensburg 49.02 12.1|Augsburg 48.37 10.9|Ulm 48.4 9.97|Passau 48.57 13.41|Bayreuth 49.95 11.58|Chemnitz 50.82 12.91|Cottbus 51.77 14.33|Schwerin 53.63 11.41|Lübeck 53.87 10.7|Flensburg 54.79 9.43|Osnabrück 52.27 8.05|Oldenburg 53.16 8.22|Emden 53.37 7.21|Braunschweig 52.27 10.52|Paderborn 51.73 8.74|Siegen 50.87 8.02|Marburg 50.81 8.76|Bonn 50.73 7.11|Aachen 50.77 6.1|Heilbronn 49.14 9.21|Konstanz 47.67 9.18|Bregenz 47.53 9.75|Chur 46.85 9.53|Luzern 47.05 8.32|Lausanne 46.53 6.64|Lugano 46.01 8.95|Kaiserslautern 49.44 7.76|Heidelberg 49.41 8.69|Gießen 50.58 8.67|Plauen 50.49 12.13|Greifswald 54.09 13.41|Neubrandenburg 53.55 13.28|Stralsund 54.3 13.06|Cuxhaven 53.86 8.69|Uelzen 52.97 10.56|Stendal 52.61 11.86|Ingolstadt 48.77 11.41|Rosenheim 47.86 12.11|Landshut 48.54 12.15|Offenburg 48.47 7.94|Eisenach 50.98 10.32|Gera 50.87 12.08|Görlitz 51.15 14.97|Lienz 46.83 12.77|Villach 46.61 13.86|Bamberg 49.89 10.89|Kempten 47.73 10.31|Straßburg 48.58 7.75|Metz 49.12 6.18|Nancy 48.69 6.18|Colmar 48.08 7.36|Lüttich 50.63 5.57|Brüssel 50.85 4.35|Antwerpen 51.22 4.4|Maastricht 50.85 5.69|Eindhoven 51.44 5.48|Amsterdam 52.37 4.9|Utrecht 52.09 5.12|Groningen 53.22 6.57|Enschede 52.22 6.9|Esbjerg 55.47 8.45|Odense 55.4 10.39|Kopenhagen 55.68 12.57|Stettin 53.43 14.55|Posen 52.41 16.93|Breslau 51.11 17.04|Prag 50.08 14.44|Pilsen 49.74 13.37|Brünn 49.2 16.61|Budweis 48.97 14.47|Bratislava 48.15 17.11|Maribor 46.56 15.65|Ljubljana 46.06 14.51|Udine 46.06 13.24|Bozen 46.5 11.35|Trient 46.07 11.12|Verona 45.44 10.99|Mailand 45.46 9.19|Turin 45.07 7.69|Paris 48.86 2.35|Lyon 45.76 4.84|Dijon 47.32 5.04|Reims 49.26 4.03|London 51.51 -0.13|Rom 41.9 12.5|Florenz 43.77 11.26|Venedig 45.44 12.33|Palma 39.57 2.65|Barcelona 41.39 2.17|Madrid 40.42 -3.7|Warschau 52.23 21.01|Budapest 47.5 19.04|Zagreb 45.81 15.98|Oslo 59.91 10.75|Stockholm 59.33 18.07|Göteborg 57.71 11.97'.split('|').map(x=>{const[n,a,b]=x.split(' ');return[n,+a,+b]});
const speicher=new Map();let k=null,nr=0,lauf=0;// k = {ort, N, stunden, werte, i}
const mitteVon=p=>wetterOrt(p).split('/').map(Number),laengen=lat=>GRAD*Math.cos(lat*RAD);
function punkte([lat,lon]){const l=[];for(let y=0;y<ZEILEN;y++)for(let x=0;x<SPALTEN;x++){const a=lat+(HOEHE/2-y*SCHRITT)/GRAD;l.push([a.toFixed(2),(lon+(x*SCHRITT-BREITE/2)/laengen(lat)).toFixed(2)])}return l}
async function lade(ort,mitte,N){const id=ort+'|'+N.mt,da=speicher.get(id);if(da&&Date.now()-da.stand<STD)return da;
 const von=Math.floor(N.von/STD)*STD,bis=Math.ceil(N.bis/STD)*STD,p=punkte(mitte),iso=t=>new Date(t).toISOString().slice(0,16);
 const l=await holeJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.map(x=>x[0]).join()}&longitude=${p.map(x=>x[1]).join()}&hourly=cloud_cover&models=dwd_icon_seamless&start_hour=${iso(von)}&end_hour=${iso(bis)}&timeformat=unixtime&timezone=GMT`);
 if(!Array.isArray(l)||l.length!==p.length)throw Error('unerwartete Antwort');
 // Nur Stunden zeigen, für die fast alle Punkte einen Wert haben
 const stunden=[],werte=[];l[0].hourly.time.forEach((t,i)=>{const w=l.map(x=>x.hourly.cloud_cover[i]);if(w.filter(Number.isFinite).length>w.length*.9){stunden.push(t*1000);werte.push(w)}});
 if(!stunden.length)throw Error('keine Wolkendaten');const neu={stunden,werte,stand:Date.now()};speicher.set(id,neu);return neu}
// Wert zwischen den Rasterpunkten, fehlende Punkte werden übergangen
function wert(w,x,y){const x0=Math.min(SPALTEN-2,Math.floor(x)),y0=Math.min(ZEILEN-2,Math.floor(y)),u=x-x0,v=y-y0;let s=0,g=0;
 for(const[i,j,q]of[[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){const c=w[(y0+j)*SPALTEN+x0+i];if(Number.isFinite(c)){s+=c*q;g+=q}}return g?s/g:0}
function male(){if(!dlg.open||!k?.werte)return;const W=cv.clientWidth,H=W*HOEHE/BREITE,d=Math.min(3,devicePixelRatio||1);if(!W)return;
 cv.width=Math.round(W*d);cv.height=Math.round(H*d);const c=cv.getContext('2d'),stil=getComputedStyle(document.documentElement),f=n=>stil.getPropertyValue(n).trim(),schrift='"Nunito Sans",system-ui,sans-serif';
 c.scale(d,d);c.fillStyle=f('--tief');c.fillRect(0,0,W,H);
 const w=k.werte[k.i],bw=(SPALTEN-1)*12,bh=(ZEILEN-1)*12,b=document.createElement('canvas');b.width=bw;b.height=bh;const bc=b.getContext('2d');bc.fillStyle=f('--wolke');bc.fillRect(0,0,bw,bh);
 const bild=bc.getImageData(0,0,bw,bh);for(let y=0;y<bh;y++)for(let x=0;x<bw;x++)bild.data[(y*bw+x)*4+3]=wert(w,(x+.5)/12,(y+.5)/12)/100*225;bc.putImageData(bild,0,0);c.imageSmoothingQuality='high';c.drawImage(b,0,0,W,H);
 const km=W/BREITE,mx=W/2,my=H/2,belegt=[];c.textAlign='center';c.lineJoin='round';
 // Text mit dunklem Rand, nur wenn noch Platz ist
 const text=(t,x,y,groesse,fett)=>{c.font=(fett?700:600)+' '+groesse+'px '+schrift;const b=c.measureText(t).width/2+5,r=[x-b,y-groesse-1,x+b,y+14];if(!fett&&(r[0]<2||r[2]>W-2||r[1]<2||r[3]>H-2||belegt.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1])))return false;
  belegt.push(r);c.lineWidth=4;c.strokeStyle=f('--tief');c.strokeText(t,x,y);c.fillStyle=f('--ink');c.fillText(t,x,y);return true};
 const punkt=(x,y,r,farbe)=>{c.beginPath();c.arc(x,y,r,0,7);c.lineWidth=3;c.strokeStyle=f('--tief');c.stroke();c.fillStyle=farbe;c.fill()};
 for(const r of[50,100]){c.save();c.setLineDash([3,5]);c.lineWidth=1.2;c.globalAlpha=.8;c.strokeStyle=f('--akzent');c.beginPath();c.arc(mx,my,r*km,0,7);c.stroke();c.restore()}
 punkt(mx,my,7,f('--akzent'));let name=k.name;c.font='700 15px '+schrift;while(name.length>4&&c.measureText(name).width>W*.6)name=name.slice(0,-2).trimEnd()+'…';text(name,mx,my-13,15,true);
 for(const r of[50,100])text(r+' km',mx,my+r*km+4,12);
 let n=0;for(const[t,a,o]of STAEDTE){if(n>=9)break;const x=mx+(o-k.mitte[1])*laengen(k.mitte[0])*km,y=my-(a-k.mitte[0])*GRAD*km;if(x<0||x>W||y<0||y>H||Math.hypot(x-mx,y-my)<14*km)continue;if(text(t,x,y-8,13)){punkt(x,y,2.5,f('--ink'));n++}}}
function zeige(i){k.i=Math.max(0,Math.min(k.stunden.length-1,i));const t=k.stunden[k.i],c=Math.round(wert(k.werte[k.i],(SPALTEN-1)/2,(ZEILEN-1)/2)),satz=`${wolkenwort(c)}, ${c} % Wolken`;
 regler.value=k.i;regler.setAttribute('aria-valuetext',uhr(t)+' Uhr');$('wUhr').textContent=uhr(t)+' Uhr';$('wHier').textContent=satz;cv.setAttribute('aria-label',`Wolkenkarte rund um ${k.name}, ${uhr(t)} Uhr. Am Ort ${satz}.`);male()}
function halt(){clearInterval(lauf);lauf=0;knopf.textContent='Abspielen'}
function spiele(){if(lauf)return halt();if(k.i>=k.stunden.length-1)zeige(0);knopf.textContent='Anhalten';lauf=setInterval(()=>{zeige(k.i+1);if(k.i>=k.stunden.length-1)halt()},700)}
// Läuft die Nacht schon, beginnt die Karte jetzt, sonst sobald es dunkel ist
function anfang(N,l){const jetzt=Date.now(),t=jetzt>N.von&&jetzt<N.bis?jetzt:N.dunkelVon??N.su+STD;return l.reduce((a,x,i)=>Math.abs(x-t)<Math.abs(l[a]-t)?i:a,0)}
async function hole(){const mein=++nr,dies=k;halt();$('wInhalt').hidden=true;$('wNochmal').hidden=true;$('wStatus').hidden=false;$('wStatus').textContent='Die Wolkenkarte wird geladen.';
 try{const e=await lade(dies.ort,dies.mitte,dies.N);if(mein!==nr||!dlg.open)return;Object.assign(dies,e);$('wStatus').hidden=true;$('wInhalt').hidden=false;regler.max=e.stunden.length-1;
  $('wQuelle').innerHTML=(dies.n>3?'So weit im Voraus ist die Karte nur eine Tendenz. ':'')+'Vorhersage in groben Schritten von rund 25 km, kleine Lücken fehlen. Stand: '+uhr(e.stand)+' Uhr, Daten: <a href="https://open-meteo.com/">Open-Meteo</a>.';zeige(anfang(dies.N,e.stunden))}
 catch{if(mein!==nr)return;$('wStatus').textContent='Die Wolkenkarte ist gerade nicht erreichbar. Prüfe deine Verbindung oder versuche es später noch einmal.';$('wNochmal').hidden=false}}
function oeffne(){const n=App.nachtNr(),N=nacht(n);k={n,N,ort:wetterOrt(platz),mitte:mitteVon(platz),name:platz.name,i:0};$('wTitel').textContent='Wolken um '+platz.name;$('wNacht').textContent=(n?'Nacht vom '+datumLang(N.mt):'Heute Nacht')+'. Je heller, desto dichter die Wolken.';dlg.showModal();dlg.querySelector('.rolle').scrollTop=0;hole()}
$('wolkenAuf').onclick=oeffne;$('wZu').onclick=()=>dlg.close();$('wNochmal').onclick=hole;knopf.onclick=spiele;regler.oninput=()=>{halt();zeige(+regler.value)};
dlg.addEventListener('close',()=>{nr++;halt()});new ResizeObserver(male).observe(dlg);document.fonts?.ready.then(male);
window.Wolkenkarte={neuMalen:male};
}

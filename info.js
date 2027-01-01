// Infobox zu jedem Himmelsobjekt, zu öffnen über jedes Element mit data-info="ID" (optional data-n = Nacht)
{
const {esc,jupitermonde,merken}=App,dlg=document.getElementById('infobox'),inhalt=document.getElementById('infoInhalt');
// Kurz oder ausführlich, wählbar unter „Einrichten“. Der ausführliche Teil steht in ausfuehrlich.js: [zum Beobachten, zum Hintergrund]
const lang=()=>merken.lies('infos')==='lang',mehr=(id,i)=>lang()&&MEHR[id]?`<p class="mehrtext">${esc(satz(MEHR[id][i]))}</p>`:'';
const KM=149597870.7,RADIUS={Moon:1737.4,Mercury:2439.7,Venus:6051.8,Mars:3396.2,Jupiter:71492,Saturn:60268,Uranus:25559,Neptune:24764};
// Planetarische Nebel, die im Okular grau statt blaugrün wirken, mit ihrer Deckkraft in der Skizze
const GRAU={M76:.4,NGC246:.25,NGC6781:.3,NGC7293:.2,NGC7008:.45,NGC1514:.3,NGC40:.4,NGC6905:.55};
const zufall=s=>()=>(s=(s*16807)%2147483647)/2147483647,saat=t=>[...t].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)&0xfffffff||1;
// blick = [Vergrößerung, Bildfeld in Bogenminuten, Name], marke hält die Kennungen im SVG eindeutig
function skizze(o,t,{blick=OKULAR[o.v]||OKULAR.klein,marke='',tel=teleskop()}={}){const[x,feld,oku]=blick;if(o.bild)return'';const R=100,m=2*R/feld,z=zufall(saat(o.id)),h=HINTER[o.id];const eigen=Skizzen.eigen(o,m,marke,z,tel);let g='',def='',lupe='',hinweis='Größe im richtigen Verhältnis zum Bildausschnitt, sonst vereinfacht.';
 const stern=(a,b,r,f='var(--ink)',al=1)=>`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${r.toFixed(2)}" fill="${f}" opacity="${al.toFixed(2)}"/>`;
 const feldsterne=n=>Array.from({length:n},()=>stern(z()*200-100,z()*200-100,.5+z()*.8,'var(--ink)',.3+z()*.4)).join('');
 const wolke=(rx,ry,al,id='w',w=-25)=>{id+=marke;def+=`<radialGradient id="${id}"><stop offset="0" stop-color="var(--ink)" stop-opacity="${al}"/><stop offset=".25" stop-color="var(--ink)" stop-opacity="${al*.45}"/><stop offset="1" stop-color="var(--ink)" stop-opacity="0"/></radialGradient>`;return`<ellipse rx="${rx}" ry="${ry}" fill="url(#${id})" transform="rotate(${w})"/>`};
 const haufen=(r,n,cx=0,cy=0,dicht=.6)=>Array.from({length:n},()=>{const q=r*Math.pow(z(),dicht),w=z()*6.283;return stern(cx+Math.cos(w)*q,cy+Math.sin(w)*q,.6+Math.pow(z(),3)*2)}).join('');
 if(o.komet){g=feldsterne(16)+wolke(5*m,5*m,o.mag<=8?.95:.7);hinweis='Wie groß und hell der Lichtfleck wirklich ist, lässt sich bei Kometen nicht vorhersagen. Die Skizze ist nur ein Beispiel.'}
 else if(o.koerper){const d=2*Math.asin(RADIUS[o.id]/(abstand(o.id,t)*KM))/RAD*60,r=d*m/2;
  if(o.id==='Moon'){const q=d/feld*R,ph=A.MoonPhase(A.MakeTime(new Date(t))),k=Math.cos(ph*RAD)*q,zu=ph<180;// Newton: um 180° gedreht, mit Zenitspiegel seitenverkehrt
   const ersatz=`<g transform="${Skizzen.wende(tel)}"><circle r="${q}" fill="var(--linie)"/><path d="M0 ${-q}A${q} ${q} 0 0 ${zu?1:0} 0 ${q}A${Math.abs(k)} ${q} 0 0 ${(k>0)===zu?0:1} 0 ${-q}Z" fill="var(--mond)"/></g>`;g=Mond.skizze(t,q,tel,ersatz);hinweis='So liegt der Mond im Bild, wenn er im Süden steht, mit den Schatten von '+uhr(t)+' Uhr.';return bild(marke,g,def,oku+', '+x+'-fach vergrößert. '+hinweis)}
  const f={Mars:'#ff9068',Uranus:'#a8e6da',Neptune:'#8fb8ff'}[o.id]||'var(--mond)';g=feldsterne(5);
  if(o.id==='Saturn'){const h=Skizzen.haltung('Saturn',t),n=Math.abs(h.neigung),a=r*2.27,b=Math.max(.4,a*Math.sin(n*RAD));g+=`<g transform="${Skizzen.wende(tel)} rotate(${(-h.achse).toFixed(1)})"><ellipse rx="${a*.83}" ry="${b*.83}" fill="none" stroke="var(--mond)" stroke-width="${a*.3}" opacity=".75"/><circle r="${r}" fill="var(--mond)"/></g>`}
  else{g+=`<circle r="${Math.max(.8,r)}" fill="${f}"/>`;if(o.id==='Jupiter')g+=Skizzen.mondeImFeld(t,r,tel);if(o.id==='Jupiter')for(const y of[-.28,.28])g+=`<rect x="${-r*.95}" y="${y*r-r*.1}" width="${r*1.9}" height="${r*.2}" fill="#8a5a3c" opacity=".8"/>`}
  const l=Skizzen.planet(o.id,t,marke,tel);lupe=l.g;def+=l.def;hinweis='So klein wirkt der Planet im ganzen Bildfeld. Die Lupe rechts zeigt ihn '+Math.round(l.r/r)+'-mal so groß und schärfer, als das Auge ihn sieht. '+l.text+(o.id==='Jupiter'?' Gezeigt ist '+uhr(t)+' Uhr.':'')}
 else if(eigen){g=feldsterne(['M45','M44'].includes(o.id)?0:14)+eigen.g;def=eigen.def;hinweis=(h[0][0]*m/2>105?'Das Objekt ist größer als das Bildfeld, du siehst jeweils nur einen Ausschnitt. ':'')+'So liegt es im Bild, wenn es im Süden steht.'}
 else if(o.id==='MyCep'){g=feldsterne(18)+stern(0,0,3.4,'#ff8a4a');hinweis='Der Stern bleibt ein Punkt, die Farbe ist hier kräftiger gezeichnet.'}
 else if(/stern$/.test(o.art)){const w=h[0]/60*m,s=Math.max(6,w);g=feldsterne(8);const c={Albireo:['#ffc46b','#7db4ff'],Almach:['#ffb45e','#86b8ff'],EtaCas:['#ffe6a8','#e08a70'],DeltaCep:['#ffe08a','#8fbcff'],Izar:['#ffb866','#a9c8ff'],Algieba:['#ffc56e','#ffd68a'],GammaDel:['#ffd98a','#fff0b8'],h3945:['#ffb05c','#86b4ff'],Aql15:['#ffd08a','#ffc27a'],Polarstern:['#fff2cf','#c9d6ff']}[o.id]||['#f4f6ff','#e6edff'];
  if(o.id==='EpsLyr'){const q=208/60*m/2;for(const y of[-q,q])g+=stern(-2.2,y,1.6,c[0])+stern(2.2,y,1.6,c[1]);hinweis='Die engen Paare sind zur Verdeutlichung weiter auseinandergezogen.'}else{g+=stern(-s/2,0,3,c[0])+stern(s/2,s*.2,o.id==='Polarstern'?.8:['Porrima','NyDra','GammaAri','M40'].includes(o.id)?3:1.9,c[1]);if(w<6)hinweis='Der Abstand ist zur Verdeutlichung vergrößert.'}}
 else{const[a,b]=h[0],rx=a*m/2,ry=b*m/2,al=[.95,.7,.42][o.licht];g=feldsterne(16);
  if(/Kugel/.test(o.art))g+=wolke(rx,ry,.95)+haufen(rx,150,0,0,1.5);
  else if(o.id==='NGC869')g+=haufen(15*m,75,-14*m,2,.9)+haufen(15*m,65,14*m,-3,.9);
  else if(o.id==='Cr399')g+=[-25,-15,-5,5,15,25].map(q=>stern(q*m,0,2)).join('')+[[0,-4],[4,-8],[1,-12],[-4,-9]].map(q=>stern(q[0]*m,q[1]*m,2)).join('');
  else if(o.kat==='haufen')g+=haufen(rx,{NGC2169:16,NGC6910:16,NGC2232:20,NGC1502:30,NGC2281:40}[o.id]||40+(o.mag>5?50:0));
  else if(o.art==='Planetarischer Nebel')g+=`<ellipse rx="${rx}" ry="${ry}" fill="${GRAU[o.id]?'var(--ink)':'#8fe0dc'}" opacity="${GRAU[o.id]||.85}"/>`+(['NGC2392','NGC6826','NGC1535','IC418','NGC40','NGC1514'].includes(o.id)?stern(0,0,1.2):'');
  else g+=wolke(rx,ry,al);
  if(rx>105)hinweis='Das Objekt ist größer als das Bildfeld, du siehst jeweils nur einen Ausschnitt.'}
 return bild(marke,g,def,oku+', '+x+'-fach vergrößert. '+hinweis,lupe)}
const bild=(marke,g,def,text,lupe='')=>`<figure${lupe?' class="paar"':''}><svg viewBox="-104 -104 ${lupe?420:208} 208" role="img" aria-label="Skizze des Anblicks im Okular"><defs><clipPath id="okular${marke}"><circle r="100"/></clipPath>${def}</defs><circle r="101.5" fill="#02080b" stroke="var(--linie)" stroke-width="3"/><g clip-path="url(#okular${marke})">${g}</g>${lupe?`<path class="lupenlinie" d="M6 -5L176 -86M6 5L176 86"/><g transform="translate(212 0)"><circle r="101.5" fill="#02080b" stroke="var(--leise)" stroke-width="3"/><g clip-path="url(#okular${marke})">${lupe}</g></g>`:''}</svg><figcaption>Skizze: Blick durchs Okular. ${text}</figcaption></figure>`;
// Größe am Himmel in Bogenminuten [Länge, Breite], bei Doppelsternen der Abstand
const groesse=(o,t)=>{if(istPlanet(o)){const d=2*Math.asin(RADIUS[o.id]/(abstand(o.id,t)*KM))/RAD*60;return[d,d]}const g=HINTER[o.id]?.[0];return Array.isArray(g)?g:Number.isFinite(g)?[g/60,g/60]:null};
const abstand=(b,t)=>{const v=A.GeoVector(b,A.MakeTime(new Date(t)),true);return Math.hypot(v.x,v.y,v.z)};

const raDec=v=>[(Math.atan2(v[1],v[0])/RAD+360)%360,Math.asin(v[2])/RAD];
// Lohnende Ziele in einem Sternbild: feste Objekte und Planeten, die gerade dort stehen. Heute sichtbare zuerst.
function ziele(id,N){const in_=v=>A.Constellation(v[0]/15,v[1]).symbol===id,l=[];
 for(const o of ALLE){if(o.bild||o.id==='Moon')continue;let nah=false;
  if(o.koerper){if(o.komet&&o.mag>KOMET_MAG||!in_(raDec(koerper(o.koerper,N.mt+9*STD))))continue}
  else if(!in_([o.ra,o.dec])){if(!BILD_NAH[id]?.includes(o.id))continue;nah=true}
  l.push({o,nah,r:pruefe(o,N,App.fenster())})}
 return l.sort((a,b)=>!!b.r-!!a.r||a.nah-b.nah||b.o.reiz-a.o.reiz)}
const zielListe=(l,n,id)=>l.length?`<h3>Ziele für dein Teleskop</h3><div class="ziele">${l.map(({o,nah,r})=>`<button type="button" data-info="${o.id}" data-n="${n}" data-von="${id}"><b>${esc(o.name)} <span class="i">i</span></b><small>${esc(o.art)}${nah?', gleich nebenan':''}</small><span>${esc(satz(o.t))}</span><small>${(OKULAR[o.v]||OKULAR.klein)[2]} (${(OKULAR[o.v]||OKULAR.klein)[0]}×) · ${r?'beste Zeit '+uhr(r.best.t)+' Uhr':n?'in dieser Nacht nicht zu sehen':'heute nicht zu sehen'}</small></button>`).join('')}</div>`:'';

// Was jetzt an der Licht-Schatten-Grenze liegt, dieselbe Auswahl wie auf der Mondkarte
function mondtipp(t,hell){if(hell>.97)return'Bei Vollmond fehlen die Schatten, die Krater wirken flach. Schön sind jetzt die hellen Strahlen von Tycho und Kopernikus.';const l=Mond.beste(t).slice(0,3);
 return l.length?'Nahe der Licht-Schatten-Grenze: '+l.map(z=>z.name+' ('+z.text+')').join('; ')+'.':'Am plastischsten wirken die Krater entlang der Licht-Schatten-Grenze.'}
// Was Jupiter in der Nacht n zu bieten hat
function jupiterBlock(n){const l=jupiterNacht(n);return`<h3>Jupiter in dieser Nacht</h3>${l.length?`<ul class="jup">${l.map(e=>`<li><b>${uhr(e.t)} Uhr</b><span>${e.art==='fleck'?'Der Große Rote Fleck zeigt zu uns, gut zu sehen etwa 50 Minuten davor und danach':'Schatten '+e.wessen+' auf der Scheibe'+(e.lief?', läuft da schon':'')+(e.weiter?', solange Jupiter zu sehen ist':', bis '+uhr(e.bis)+' Uhr')}</span></li>`).join('')}</ul><p class="klein">Die Zeiten des Flecks können um einige Minuten abweichen, denn er wandert langsam.</p>`:'<p>Kein Schatten eines Mondes und kein Großer Roter Fleck, solange Jupiter hier zu sehen ist.</p>'}`}
let offen_=null;
function oeffne(id,n,von){const o=objekt(id);if(!o)return;n=n??App.nachtNr();offen_={id,n,von};if(o===SONNE){Sonne.fuelle(n);zeigeDialog();return}if(o.fehlt){alterKometInfo(o,n);return}const N=nacht(n),hz=App.heuteZeit(n),rz=hz&&pruefe(o,N,()=>hz.fenster),ganz=pruefe(o,N,App.fenster()),r=rz||ganz,t=r?r.best.t:N.mt+9*STD,h=HINTER[id],f=[],gf=r&&!(rz&&hz.name!=='Beste klare Zeit')&&App.aktuell()==='heute'&&window.Filter?.lage()?Filter.imFeld(r):null;
 const wann=r=>(n?datum(r.best.t)+', ':'')+uhr(r.best.t)+' Uhr, '+richtung(r.best.az)+', '+Math.round(r.best.alt)+'° hoch';if(rz&&rz.best.t!==ganz.best.t)f.push([hz.name,wann(rz)]);if(r)f.push(['Beste Zeit',wann(ganz)],['Zu sehen',r.zeiten.map(q=>uhr(q[0])+' bis '+uhr(q[1])).join(' und ')+' Uhr']);
 if(gf&&gf.best.t!==t)f.push(['Mit Filter',uhr(gf.best.t)+' Uhr, '+richtung(gf.best.az)+', '+Math.round(gf.best.alt)+'° hoch']);
 if(!r)f.push(['Zu sehen',(n?'In der Nacht ab '+datum(N.mt):'Heute')+' an diesem Ort nicht zu sehen']);
 let mag=o.mag,erwartung=ERWARTUNG_EIGEN[id]||ERWARTUNG[o.art]||'',sehen=o.t||'';
 if(o.komet){const q=kometOrt(id,t,true);mag=kometMag(id,t);f.push(['Abstand zur Erde',kmText(q.d)],['Abstand zur Sonne',kmText(q.r)]);if(!r)f[0][1]=mag>KOMET_MAG?'Zurzeit zu schwach, die App zeigt ihn ab '+KOMET_MAG+' mag als Ziel':f[0][1];
  erwartung='Wie hell ein Komet wird, lässt sich nur grob vorhersagen. Die Angabe kann um eine Größenklasse oder mehr danebenliegen.'}
 else if(o.koerper){const km=abstand(id,t)*KM,bs=2*Math.asin(RADIUS[id]/km)/RAD*3600,il=A.Illumination(id,A.MakeTime(new Date(t)));mag=il.mag;
  f.push(['Entfernung',id==='Moon'?Math.round(km/1000)+'.000 km':Math.round(km/1e6).toLocaleString('de-DE')+' Millionen km']);
  if(id==='Moon'){sehen='Krater, Gebirge und dunkle Ebenen in großer Fülle. '+mondtipp(t,N.hell);erwartung='Der Mond ist im Teleskop sehr hell. Nach dem Blick ist das Auge kurz geblendet, das ist harmlos.'}
  else{f.push(['Scheinbare Größe',komma(bs)+' Bogensekunden']);if(['Mercury','Venus','Mars'].includes(id))f.push(['Beleuchtet',Math.round(il.phase_fraction*100)+' %']);if(id==='Saturn')f.push(['Ringneigung',komma(Math.abs(il.ring_tilt),0)+'°, '+(Math.abs(il.ring_tilt)<6?'die Ringe wirken wie ein schmaler Strich':Math.abs(il.ring_tilt)<14?'die Ringe sind recht schmal':'die Ringe sind weit geöffnet')]);
   erwartung=id==='Mars'?(bs<9?'Zurzeit ist er noch sehr klein, Einzelheiten sind schwer zu erkennen.':'Zurzeit ist er groß genug, um nach einer Polkappe und dunklen Flächen zu suchen.'):id==='Uranus'||id==='Neptune'?'':'Lass das Teleskop vorher mindestens 30 Minuten draußen auskühlen, dann wird das Bild ruhiger.'}}
 else if(h)f.push(['Entfernung',h[1]]);
 if(o.gr)f.push([/stern$/.test(o.art)?'Abstand':'Größe am Himmel',o.gr.replace(' Abstand','')]);
 if(mag!=null&&!o.bild)f.push(['Helligkeit',komma(mag).replace('-','−')+' mag, '+(mag<4?'mit bloßem Auge sichtbar':mag<6?'nur bei dunklem Himmel mit bloßem Auge':'nur mit Optik sichtbar')]);
 if(!o.bild&&!istPlanet(o)){const c=A.Constellation(...(o.komet?raDec(koerper(id,t)):[o.ra,o.dec]).map((x,i)=>i?x:x/15)).symbol,q=FIGUREN.find(x=>x.id===c);if(q)f.push(['Sternbild',q.name])}
 const stoer=[oeffnungsHinweis(o)].filter(Boolean);if(r?.best.lampe)stoer.push('Steht zur besten Zeit nahe der Lampe. Schirm sie mit einer Hauswand oder einem Tuch ab.');
 if(!istPlanet(o)&&o.licht&&r?.best.mond>.35)stoer.push('In dieser Nacht hellt der Mond den Himmel auf, das Objekt wirkt blasser.');else if(o.licht===2)stoer.push('Braucht einen dunklen Himmel. Gib deinen Augen mindestens 20 Minuten ohne helles Licht.');
 const zl=o.bild?ziele(id,N):[],erstes=zl[0]?.o,eltern=von&&ALLE.find(x=>x.id===von);
 document.getElementById('infoArt').textContent=o.art+(/^(M|NGC|IC)\d/.test(id)&&!o.name.startsWith('M')&&!o.name.startsWith('NGC')?', '+id.replace(/^(NGC|IC)/,'$1 '):'');const karte=Suchen.moeglich(o,n,r);
 inhalt.innerHTML=`${eltern?`<button type="button" class="zurueck" data-info="${von}" data-n="${n}">‹ ${esc(eltern.name)}</button>`:''}<h2 id="infoName">${esc(o.name)}</h2>
 ${Kompass.block(o,n,r)}${Tagebuch.block(id,n,karte)}${karte&&!n?'<button type="button" class="weg" id="infoTeleskop">Mit dem Handy am Teleskop ansteuern</button>':''}
 ${o.bild?`${siehst()}<div class="ansehen">${erstes?skizze(erstes,zl[0].r?.best.t??t).replace('Skizze: Blick durchs Okular.','Skizze: '+esc(erstes.name)+' im Okular.'):''}<div><p>${esc(satz(BILD_DOBSON[id]))}</p></div></div>${zielListe(zl,n,id)}`:''}${o.bild?'<h3>So findest du das Sternbild</h3>':siehst()}<div class="ansehen">${o.bild?'':'<div>'+skizze(o,t)+'<button type="button" class="weg" id="infoFeld">Okulare vergleichen</button></div>'}<div><p>${esc(satz(sehen))}</p>${mehr(id,0)}${erwartung?`<p>${esc(erwartung)}</p>`:''}${stoer.length?`<p class="hinweis">${stoer.join(' ')}</p>`:''}</div></div>${id==='Moon'?`<button type="button" id="infoMond">Mondkarte öffnen</button><p class="klein">Zum Antippen, ${Mond.anzahl().join(' von ')} Zielen gesehen</p>`:''}${id==='Jupiter'?jupiterBlock(n)+jupitermonde(t):''}
 <h3>Das nimmst du dazu</h3><dl>${werkzeug(o).map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl><button type="button" class="weg" id="infoGeraete">Meine Ausrüstung ändern</button>${Foto.block(o,t,n)}
 <h3>Hintergrund</h3><p>${esc(o.bild?HINTER_BILD[id]:o.komet?kometHintergrund(o):o.koerper?HINTER_PLANET[id]:h?h[2]:'')}</p>${mehr(id,1)}
 <h3>Auf einen Blick</h3><dl>${f.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl><button type="button" class="link begriffLink" data-hilfe="begriffe">Begriffe erklärt</button>`;
 Kompass.starte();Foto.starte(o,t,n);const bk=document.getElementById('infoSuchen');bk.hidden=!karte;bk.onclick=()=>Suchen.oeffne(id,n);
 const am=document.getElementById('infoTeleskop');if(am)am.onclick=()=>Teleskop.oeffne(id);
 const mk=document.getElementById('infoMond');if(mk)mk.onclick=()=>Mond.oeffne(n,t);
 const vergleich=document.getElementById('infoFeld');if(vergleich)vergleich.onclick=()=>Blickfeld.oeffne(id,t);
 document.getElementById('infoGeraete').onclick=()=>Geraete.oeffne();
 const him=document.getElementById('infoHimmel'),fuss=dlg.querySelector('.fuss');him.hidden=!r;him.classList.toggle('erst',!karte);fuss.hidden=!r&&!karte;him.onclick=()=>{schliesse();App.zeige(n,gf?.best.t??t,id)};
 zeigeDialog()}
// Notizen zu einem Kometen, der längst weitergezogen ist, bleiben erreichbar
function alterKometInfo(o,n){document.getElementById('infoArt').textContent=o.art;inhalt.innerHTML=`<h2 id="infoName">${esc(o.name)}</h2><p>Dieser Komet ist zurzeit zu schwach oder seine Bahndaten sind noch nicht geladen. Deine Notizen bleiben erhalten.</p>${Tagebuch.block(o.id,n,false)}`;dlg.querySelector('.fuss').hidden=true;zeigeDialog()}
// Ab zwei Teleskopen lässt sich hier umschalten, das gilt dann in der ganzen App
const siehst=()=>mehrere()?`<h3 id="infoMit">Das siehst du mit deinem Teleskop</h3><div class="womit" role="group" aria-labelledby="infoMit">${geraet.teleskope.map(t=>`<button type="button" data-mit="${esc(t.id)}" aria-pressed="${t.id===teleskop().id}">${esc(telName(t))}</button>`).join('')}</div>`:`<h3>Das siehst du in deinem ${teleskopName()}</h3>`;
inhalt.addEventListener('click',e=>{const id=e.target.closest('[data-mit]')?.dataset.mit;if(id==null||id===teleskop().id)return;const r=dlg.querySelector('.rolle'),y=r.scrollTop,auf=document.getElementById('infoFoto')?.open;Geraete.nutze(id);oeffne(offen_.id,offen_.n,offen_.von);
 const foto=document.getElementById('infoFoto');if(foto&&auf)foto.open=true;r.scrollTop=y;[...inhalt.querySelectorAll('[data-mit]')].find(b=>b.dataset.mit===id)?.focus({preventScroll:true})});
function zeigeDialog(){if(!dlg.open)dlg.showModal();dlg.querySelector('.rolle').scrollTop=0}
const schliesse=()=>dlg.close();
const wahl=document.getElementById('infoWahl');
function zeigeWahl(){for(const b of wahl.querySelectorAll('[data-infos]'))b.setAttribute('aria-pressed',(b.dataset.infos==='lang')===lang())}
wahl.onclick=e=>{const{infos}=e.target.dataset;if(infos){merken.setz('infos',infos);zeigeWahl()}};zeigeWahl();
window.Infobox={oeffne,skizze,groesse,stand:()=>dlg.open?{...offen_,roll:dlg.querySelector('.rolle').scrollTop}:null,rolle:y=>dlg.querySelector('.rolle').scrollTop=y};
document.getElementById('infoZu').onclick=schliesse;dlg.addEventListener('click',e=>{if(e.target===dlg)schliesse()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-info]');if(!b)return;e.preventDefault();e.stopPropagation();oeffne(b.dataset.info,b.dataset.n==null?undefined:+b.dataset.n,b.dataset.von)},true);
}

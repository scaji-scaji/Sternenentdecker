// Tagansicht (Schalter „Tag“): Heute, Planen und Termine nur für die Sonne, dazu das aktuelle Sonnenbild und ihre Infobox. Umgeschaltet wird in app.js.
// Okulare und das Vorgehen am Teleskop nennt die App nur, wenn ein Sonnenfilter für die Öffnung oder ein Sonnenteleskop eingetragen ist.
{
const $=i=>document.getElementById(i),{esc,merken,wolke,wolkenwort}=App;
const NIE='Schau nie ohne Sonnenfilter vor der Öffnung durch Teleskop, Sucher oder Fernglas in die Sonne. Das kann dich sofort und dauerhaft blind machen.';
const MEHR_SONNE=['Dreh das Okular ein wenig: Dreht sich ein dunkler Punkt mit, ist es Staub und kein Fleck. Nahe am Sonnenrand fallen manchmal helle, verästelte Stellen auf, die Fackeln. Bei ruhiger Luft zeigt sich ab etwa 100 mm Öffnung auch eine feine Körnung, die Granulation. Vormittags flimmert die Luft oft weniger, über Dächern und Pflaster besonders stark.',
 'In den Flecken bremsen starke Magnetfelder den Nachschub an heißem Gas. Etwa alle elf Jahre gibt es besonders viele davon, dazwischen manchmal lange Zeit keinen. Weil sich die Sonne dreht, wandern die Flecken über die Scheibe, von uns aus gesehen einmal herum in rund 27 Tagen. Schau an mehreren Tagen hin und halte ihre Lage im Tagebuch fest.'];

// ---- Welcher Tag? ----
const datumVon=t=>teile(t,{year:'numeric',month:'numeric',day:'numeric'});
const name=S=>datumVon(S.mt)===datumVon(Date.now())?'heute':datumVon(S.mt)===datumVon(mittag(0,Date.now()+8*STD)+TAG)?'morgen':'am '+datum(S.mt);
const tag=n=>sonnentag(n===0?ersterSonnentag():n);
const zeiten=S=>S.zeiten.map(q=>uhr(q[0])+' bis '+uhr(q[1])).join(' und ')+' Uhr';
const finster=S=>{const f=sonnenfinsternis(S.mt-12*STD);return datumVon(f.t)===datumVon(S.mt)?f:null};
// Wolken in den Stunden, in denen die Sonne frei steht und die noch nicht vorbei sind
function wolken(S){const l=[];for(let t=Math.floor(S.mt/STD-11)*STD;t<=S.mt+12*STD;t+=STD)if(t>Date.now()-STD&&S.zeiten.some(q=>t>q[0]-STD/2&&t<q[1]+STD/2)){const w=wolke(t);if(w!=null)l.push([t,w])}
 if(!l.length)return null;const m=l.reduce((s,x)=>s+x[1],0)/l.length;let b=null;for(let i=0;i<l.length-1;i++)if(l[i+1][0]-l[i][0]===STD){const w=(l[i][1]+l[i+1][1])/2;if(!b||w<b.w)b={w,t:l[i][0]}}
 return{m,klarer:b&&l.length>3&&b.w<m-12?teile(b.t,{hour:'2-digit'}).replace(' Uhr','')+' bis '+teile(b.t+2*STD,{hour:'2-digit'}):''}}
const wolkentext=w=>w?Math.round(w.m)+' % Wolken, '+wolkenwort(w.m)+(w.klarer?', klarer von '+w.klarer:''):'';

// ---- Die Bereiche der Tagansicht ----
const istTag=()=>App.modus()==='tag',gross=t=>t[0].toUpperCase()+t.slice(1),SCHRITTE='<ol class="schritte"><li>Halte den Filter gegen eine helle Lampe. Hat er Löcher, Risse oder Knicke, benutze ihn nicht.</li><li>Setz ihn vorne auf das Teleskop, bevor du es zur Sonne drehst. Sichere ihn so, dass ihn kein Wind löst.</li><li>Deck den Sucher ab oder nimm ihn ab.</li><li>Lass das Teleskop nicht unbeaufsichtigt, vor allem nicht mit Kindern in der Nähe.</li></ol>';
const WARNUNG=`<p class="warnung"><b>Nur mit Sonnenfilter</b>${NIE} Mondfilter, Farbfilter und Sonnenbrillen schützen nicht.</p>`;
const SCHRITTE_EIGEN='<ol class="schritte"><li>Prüfe vor jedem Blick, ob das Teleskop unbeschädigt ist und alle Filter an ihrem Platz sitzen.</li><li>Lass den Blockfilter immer eingebaut. Oft sitzt er im Zenitspiegel, tausche den also nicht gegen einen anderen.</li><li>Such die Sonne mit einem Sonnensucher oder über den Schatten, nie mit einem normalen Sucher.</li><li>Lass das Teleskop nicht unbeaufsichtigt, vor allem nicht mit Kindern in der Nähe.</li></ol>';
const schritte=G=>G.eigen?SCHRITTE_EIGEN:SCHRITTE;
// Auswahl, wenn es mehr als ein Gerät für die Sonne gibt
// Bei mehreren Teleskopen muss klar sein, auf welches der Filter passt. Vorher gibt es dafür keine Anleitung.
const zuordnung=h=>filterOffen()?`<${h}>Auf welches Teleskop passt dein Sonnenfilter?</${h}><p>Er muss die ganze Öffnung abdecken und fest sitzen. Nur für dieses Teleskop bekommst du dann eine Anleitung.</p><div class="womit" role="group" aria-label="Auf welches Teleskop passt dein Sonnenfilter?">${geraet.teleskope.map(t=>`<button type="button" data-filterzu="${esc(t.id)}">${esc(telName(t))}</button>`).join('')}</div>`:'';
const womit=G=>{const l=sonnenGeraete();return l.length>1?`<div class="womit" role="group" aria-label="Womit beobachtest du?">${l.map(x=>`<button type="button" data-womit="${esc(x.id)}" aria-pressed="${x.id===G.id}">${esc(x.name)}</button>`).join('')}</div>`:''};
const SONNENBILD='<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="6" fill="#ffc21a" stroke="#c98a00"/><path d="M13 2v3M13 21v3M2 13h3M21 13h3M5.2 5.2l2.1 2.1M18.7 18.7l2.1 2.1M20.8 5.2l-2.1 2.1M7.3 18.7l-2.1 2.1" stroke="#c98a00" stroke-width="2" stroke-linecap="round"/></svg>';
const tage=()=>{const n=ersterSonnentag();return Array.from({length:App.TAGE},(_,d)=>{const S=sonnentag(n+d);return{d,S,w:wolken(S)}})};
// Der klarste Tag, an dem die Sonne frei steht. Nur nennen, wenn er wirklich brauchbar ist.
const bester=l=>{const k=l.filter(x=>x.S.zeiten.length&&x.w);const b=k.length?k.reduce((a,x)=>x.w.m<a.w.m-5?x:a):null;return b&&b.w.m<75?b:null};
function heute(){const l=tage(),{S,w}=l[App.tagNr()],b=bester(l),f=finster(S),wann=name(S),G=sonnenGeraet(),truebe=w&&w.m>=85;
 const kachel=(a,b,c)=>`<div><small>${a}</small><b>${b}</b><small>${c}</small></div>`,A0=S.sa??S.s[0].t,B0=S.su??S.s.at(-1).t,p=t=>Math.max(0,Math.min(100,(t-A0)/(B0-A0)*100)),stueck=(x,y,stil)=>`<i style="left:${p(x).toFixed(2)}%;width:${(p(y)-p(x)).toFixed(2)}%;${stil}"></i>`;
 let wo='',st='';for(let t=Math.ceil(A0/STD)*STD-STD;t<=B0+STD;t+=STD){const c=wolke(t);if(c!=null)wo+=stueck(t-STD/2,t+STD/2+2*MIN,`background:${App.wolkenfarbe(c)}`);const h=+teile(t,{hour:'2-digit'}).slice(0,2);if(h%3===0&&p(t)>3&&p(t)<97)st+=`<span style="left:${p(t).toFixed(2)}%">${h}</span>`}
 $('datum').textContent=datumLang(S.mt);const roll=$('tagWahl')?.scrollLeft||0,dauer=S.zeiten.reduce((s,q)=>s+q[1]-q[0],0);
 $('tagHeute').innerHTML=`<div class="band"><h1>${!S.zeiten.length?'Die Sonne steht '+wann+' immer hinter Hindernissen':truebe?gross(wann)+' voraussichtlich zu viele Wolken':gross(wann)+' Sonne von '+zeiten(S)}</h1>
 <div class="kacheln">${kachel('Wolken',w?Math.round(w.m)+' %':'–',w?(w.klarer?'klarer '+w.klarer.replace(' bis ','–').replace(' Uhr',''):wolkenwort(w.m).replace(' bewölkt','')):'noch offen')}${kachel('Frei',S.zeiten.length?komma(dauer/STD,dauer<10*STD?1:0)+' Std.':'–',S.zeiten.length?'ab '+uhr(S.zeiten[0][0]):'verdeckt')}${kachel('Am höchsten',uhr(S.hoch.t),Math.round(S.hoch.alt)+'° hoch')}</div>${b&&b.d!==App.tagNr()&&w&&w.m-b.w.m>=10?`<p class="klein" style="margin-top:8px">Klarer wird es wohl ${name(b.S)} (${Math.round(b.w.m)} % Wolken).</p>`:''}</div>
 <nav id="tagWahl" class="scroll" aria-label="Tag wählen">${l.map(x=>`<button type="button" data-d="${x.d}" aria-pressed="${x.d===App.tagNr()}"${x===b?' class="klar"':''}><span>${({heute:'Heute',morgen:'Morgen'})[name(x.S)]||teile(x.S.mt,{weekday:'short',day:'numeric'})}</span>${SONNENBILD}<span>${x.w?Math.round(x.w.m)+' % ☁︎':'–'}</span></button>`).join('')}</nav>
 <div class="band">${f?`<p class="warnung"><b>${esc(f.titel)}</b>${esc(f.text)}</p>`:''}
 <div class="spur"><span>Frei</span><div class="bahn">${S.zeiten.map(q=>stueck(q[0],q[1],'background:#ffc21a')).join('')}</div></div>${wo?`<div class="spur"><span>Wolken</span><div class="bahn">${wo}</div></div>`:''}<div class="spur"><span>Uhrzeit</span><div class="achse">${st}</div></div>${wo?'<p class="wolkenlegende" aria-hidden="true">klar<i></i>bewölkt</p>':''}
 <div class="fakten">${S.sa?`<span>Sonnenaufgang <b>${uhr(S.sa)}</b></span>`:''}${S.su?`<span>Sonnenuntergang <b>${uhr(S.su)}</b></span>`:''}</div></div>`;
 $('tagUnten').innerHTML=`${WARNUNG}${zuordnung('h2')}${G?`<h2>Vor jedem Blick</h2>${womit(G)}${schritte(G)}`:filterOffen()?'':'<button type="button" class="akzent" data-filterneu>Sonnenfilter eintragen</button><button type="button" class="akzent" data-teleskopneu>Sonnenteleskop eintragen</button>'}<button type="button" class="haupt" data-info="Sun">${G?'Okular, Ausrichten und Infos':'Infos zur Sonne'}</button>`;lade();
 $('tagWahl').scrollLeft=roll}
function planen(){const l=tage(),b=bester(l);
 $('tagPlanen').innerHTML=`<h1>Planen</h1><h2>Wann die Sonne frei steht</h2>${b?`<p>Am besten passt es wohl ${name(b.S)}.</p>`:''}<div class="kasten">${l.slice(0,8).map(x=>`<button type="button" class="tagzeile${x===b?' beste':''}" data-d="${x.d}" data-hin><span><b>${gross(name(x.S).replace(/^am /,''))}</b><small>${x.S.zeiten.length?zeiten(x.S):'Immer hinter Hindernissen'}${x.w?.klarer?', klarer '+x.w.klarer.replace(' bis ','–').replace(' Uhr',''):''}</small></span><span class="r">${finster(x.S)?'<b>Finsternis</b>':x.w?`<b>${Math.round(x.w.m)} %</b><small>Wolken</small>`:'<small>Wolken noch offen</small>'}</span></button>`).join('')}</div>
 <h2>Dein Sonnentagebuch</h2>${Tagebuch.fuer('Sun')||'<p>Noch keine Einträge. Zeichne auf, wo die Flecken stehen, und vergleiche an den nächsten Tagen.</p>'}<button type="button" class="akzent" data-info="Sun" style="margin-top:14px">Beobachtung eintragen</button>`}
// Die nächsten vier Finsternisse, deren Mitte über dem Horizont liegt
let finsternisse={k:'',l:[]};
function termine(){const k=platz.id+platz.lat+platz.lon+datumVon(Date.now());let l=finsternisse.l.filter(f=>f.bis>Date.now());if(finsternisse.k!==k||l.length<3){l=[];let t=Date.now();for(let i=0;i<12&&l.length<4;i++){const f=sonnenfinsternis(t);if(f.alt>0)l.push(f);t=f.bis+TAG}finsternisse={k,l}}
 $('tagTermine').innerHTML=`<h2>Sonnenfinsternisse</h2><p class="klein">Die nächsten, die du an diesem Ort sehen kannst.</p><div class="kasten evs">${l.map(f=>`<details class="ev"><summary><span class="d">${teile(f.t,{day:'numeric',month:'short'})}<br><small>${teile(f.t,{year:'numeric'})}, ${uhr(f.t)}</small></span><span><b>${f.titel}</b><small>${f.kurz}</small></span></summary><div class="innen"><p>${esc(f.text)}</p></div></details>`).join('')}</div>`}
function zeige(){const S=sonnentag(0),t=Date.now();
 // „Heute“ meint den Kalendertag. Vor 8 Uhr früh ist das schon der nächste Sonnentag.
 const T=datumVon(S.mt)===datumVon(t)?S:sonnentag(1);$('abendHinweis').hidden=!istTag()||!(T.su&&t>T.su||T.sa&&t<T.sa);if(!istTag())return;
 ({heute,planen,termine})[App.aktuell()]?.()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(b&&istTag()){App.setzeTag(+b.dataset.d);if(b.dataset.hin!=null)App.ansicht('heute','oben')}
 if(e.target.closest('[data-filterneu]'))Geraete.oeffne('filter',{art:'sonne'});if(e.target.closest('[data-teleskopneu]'))Geraete.oeffne('sonnenteleskope');
 const zu=e.target.closest('[data-filterzu]')?.dataset.filterzu,w=e.target.closest('[data-womit]')?.dataset.womit;if(w||zu){const r=document.querySelector('#infobox .rolle'),y=r?.scrollTop;zu?Geraete.filterZu(zu):Geraete.nutzeSonne(w);if($('infobox').open){fuelle(App.nachtNr());if(r)r.scrollTop=y}}});


// ---- Aktuelles Sonnenbild ----
// Das Bild kommt von der Raumsonde SDO, die Fleckengruppen von der NOAA (einmal am Tag gezählt, Längen gelten für 24 Uhr UTC des genannten Tages)
const BILD='https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_HMIIF.jpg',GROSS='https://sdo.gsfc.nasa.gov/assets/img/latest/latest_4096_HMIIF.jpg',LISTE='https://services.swpc.noaa.gov/json/solar_regions.json';
let gruppen=null,wieder=0,bildDa=null;
// Die Gruppen des letzten gezählten Tages. Fehlen sie seit mehr als zwei Tagen, ist die Sonne nach dieser Liste fleckenfrei.
function lies(l){const da=l.filter(x=>x.number_spots>0&&Date.parse(x.observed_date)),tag=da.map(x=>x.observed_date).sort().at(-1);if(!tag||Date.now()-Date.parse(tag)>3*TAG)return{l:[]};
 return{tag:Date.parse(tag),l:[...new Map(da.filter(x=>x.observed_date===tag).map(x=>[x.region,{nr:x.region,breite:x.latitude,laenge:x.longitude,flecken:x.number_spots,flaeche:x.area||0}])).values()].sort((a,b)=>b.flaeche-a.flaeche)}}
// Lage im Bild (1024 Punkte breit, Sonne in der Mitte). Die Sonne dreht sich von der Erde aus um 13,2 Grad am Tag, und wir sehen sie je nach Jahreszeit leicht von oben oder unten.
function lage(g,t=Date.now()-40*MIN){const l=(g.laenge-13.2*(t-gruppen.tag-TAG)/TAG)*RAD,b=g.breite*RAD,b0=Math.asin(Math.sin((A.SunPosition(new Date(t)).elon-76.1)*RAD)*Math.sin(7.25*RAD)),r=durchmesser(t)*30/2.016;
 return{x:512-r*Math.cos(b)*Math.sin(l),y:512-r*(Math.sin(b)*Math.cos(b0)-Math.cos(b)*Math.sin(b0)*Math.cos(l)),vorn:Math.sin(b)*Math.sin(b0)+Math.cos(b)*Math.cos(b0)*Math.cos(l)>.05}}
const anzahl=(n,e,m)=>n+' '+(n===1?e:m),erden=f=>{const n=f/42;return n<.75?'weniger als eine Erdscheibe':n<1.5?'etwa eine Erdscheibe':'etwa '+Math.round(n)+' Erdscheiben'};
function fleckenSatz(){if(!gruppen)return'';const{l,tag}=gruppen;return l.length?`${anzahl(l.length,'Fleckengruppe','Fleckengruppen')} mit zusammen ${anzahl(l.reduce((s,x)=>s+x.flecken,0),'Fleck','Flecken')}, gezählt am ${teile(tag+12*STD,{day:'numeric',month:'long'})}`:'In den letzten Tagen wurden keine Fleckengruppen gezählt'}
function flecken(){const s=fleckenSatz(),l=gruppen?.l||[],an=merken.lies('marken')!==false;
 $('fleckenText').textContent=[bildDa===false&&'Das Bild ist gerade nicht erreichbar.',s?s+'.'+(l[0]?.flaeche?` Die größte ist Nummer ${l[0].nr}, ihre Flecken sind zusammen so groß wie ${erden(l[0].flaeche)}.`:''):gruppen===null&&bildDa!=null&&'Die Fleckenliste ist gerade nicht erreichbar.'].filter(Boolean).join(' ')||'Das aktuelle Bild wird geladen.';
 $('fleckenBild').hidden=!bildDa;$('markenAn').hidden=!bildDa||!l.length;$('markenAn').setAttribute('aria-pressed',an);$('fleckenListe').hidden=!l.length;
 $('fleckenMarken').innerHTML=an?l.map(g=>[g,lage(g)]).filter(x=>x[1].vorn).map(([g,p])=>{const x=p.x.toFixed(0),y=p.y;return`<circle cx="${x}" cy="${y.toFixed(0)}" r="42"/><text x="${Math.max(90,Math.min(934,x))}" y="${(y<512?y-54:y+80).toFixed(0)}">${g.nr}</text>`}).join(''):'';
 $('fleckenListe').querySelector('dl').innerHTML=l.map(g=>`<dt>Nummer ${g.nr}</dt><dd>${anzahl(g.flecken,'Fleck','Flecken')}${g.flaeche?', so groß wie '+erden(g.flaeche):''}</dd>`).join('')}
// Höchstens alle 15 Minuten neu, nach einem Fehler nach einer Minute
function lade(){const t=Date.now();if(t<wieder)return;wieder=t+15*MIN;const b=$('sonnenbild');$('fleckenGross').href=GROSS;
 b.onload=()=>{bildDa=true;flecken()};b.onerror=()=>{bildDa=false;wieder=Date.now()+MIN;flecken()};b.src=BILD+'?t='+Math.floor(t/(15*MIN));
 fetch(LISTE).then(r=>r.ok?r.json():Promise.reject()).then(l=>{gruppen=lies(l)}).catch(()=>{wieder=Date.now()+MIN}).finally(flecken)}
$('markenAn').onclick=()=>{merken.setz('marken',merken.lies('marken')===false);flecken()};

// ---- Infobox ----
const SEHEN={weiss:'Eine helle, runde Scheibe, die zum Rand hin etwas dunkler wird. Sonnenflecken sind kleine dunkle Stellen. Größere haben einen schwarzen Kern und einen grauen Hof. Ihre Zahl ändert sich von Tag zu Tag, manchmal ist keiner da.',
 ha:'Eine tiefrote Scheibe mit feiner, pelziger Struktur. Am Rand ragen oft Protuberanzen hinaus, das sind Wolken aus leuchtendem Gas. Vor der Scheibe sehen sie wie dunkle Fäden aus und heißen Filamente. Rund um Sonnenflecken leuchten helle Gebiete.',
 kalzium:'Eine violette Scheibe mit hellen Gebieten rund um die Sonnenflecken. Das Auge nimmt dieses Licht nur schlecht wahr, bei älteren Menschen oft gar nicht. Solche Teleskope sind deshalb vor allem für Kameras gedacht.'};
const MEHR_ART={ha:'Die meisten H-Alpha-Teleskope lassen sich abstimmen. Dreh langsam am Regler, bis du die meisten Einzelheiten siehst. Für Protuberanzen und für die Scheibe passt oft eine etwas andere Einstellung. Bei hoher Vergrößerung wird das Bild dunkler. Ein Tuch über Kopf und Okular hält störendes Tageslicht ab.',kalzium:'Mit einer Kamera kommen die hellen Gebiete gut heraus. Belichte so kurz, dass die Scheibe nicht überstrahlt.'};
// Die Lage der Flecken ist ein Beispiel, Größe der Scheibe und Bildfeld stimmen
const protuberanzen=r=>[[-40,.09,.05],[25,.06,.09],[150,.11,.04]].map(([w,h,b])=>`<ellipse cx="${r}" rx="${h*r}" ry="${b*r}" fill="#ff6a4a" transform="rotate(${w})"/>`).join(''),filamente=r=>[[-.4,-.3,.2,.08],[.15,.35,.28,-.1]].map(([x,y,b,h])=>`<path d="M${x*r} ${y*r}q${b*r/2} ${h*r} ${b*r} 0" fill="none" stroke="#7d1408" stroke-width="${r*.025}"/>`).join('');
function skizze(t,w,ha){const x=Math.round(w.v),weite=w.feld,oku=w.name,r=durchmesser(t)/weite*100,fleck=(a,b,g)=>`<circle cx="${a*r}" cy="${b*r}" r="${g*r*2}" fill="#8d8064"/><circle cx="${a*r}" cy="${b*r}" r="${g*r}" fill="#2a2116"/>`;
 return`<figure><svg viewBox="-104 -104 208 208" role="img" aria-label="Skizze der Sonne im Okular"><defs><clipPath id="sonnenfeld"><circle r="100"/></clipPath><radialGradient id="sonnenrand"><stop offset="0" stop-color="#fff8e0"/><stop offset=".7" stop-color="#f7e8bb"/><stop offset="1" stop-color="#c9ab6a"/></radialGradient></defs><circle r="101.5" fill="#02080b" stroke="var(--linie)" stroke-width="3"/><g clip-path="url(#sonnenfeld)">${ha?protuberanzen(r):''}<circle r="${r.toFixed(1)}" fill="${ha?'#d8341c':'url(#sonnenrand)'}"/>${ha?filamente(r):fleck(-.35,.22,.022)+fleck(-.27,.25,.012)+fleck(.42,-.18,.016)}</g></svg><figcaption>Skizze: Blick durchs Okular${ha?' in H-Alpha':' mit Sonnenfilter'}. ${esc(oku)}, ${x}-fach vergrößert. Größe im richtigen Verhältnis, ${ha?'Protuberanzen und Filamente':'die Flecken'} sind nur ein Beispiel.</figcaption></figure>`}
const weg=t=>A.GeoVector('Sun',A.MakeTime(new Date(t)),true).Length()*149597870.7,durchmesser=t=>2*Math.asin(695700/weg(t))/RAD*60;
function fuelle(n){const S=tag(n),t=S.best?.t??S.hoch.t,G=sonnenGeraet(),da=!!G,art=G?.art||'weiss',w=wolken(S),f=finster(S),g=durchmesser(t),{K,M,ohne}=G?sonnenOkulare(G,g):{K:OKULAR.klein.w,M:OKULAR.klein.w},s=x=>x.name+' ('+Math.round(x.v)+'×)',lang=merken.lies('infos')==='lang',mehr=i=>lang?`<p class="mehrtext">${MEHR_SONNE[i]}</p>`:'',wann=name(S);
 const oku=(K.feld>g*1.05?s(K)+' für die ganze Sonne':s(K)+' für den Überblick, die Sonne passt nicht ganz ins Bild')+(M!==K?', '+s(M)+(art==='ha'?' für Protuberanzen und Einzelheiten':' für einzelne Flecken'):'');
 const fakten=[['Zu sehen',S.zeiten.length?wann+' von '+zeiten(S):wann+' an diesem Ort nicht'],['Höchster Stand',uhr(S.hoch.t)+' Uhr, '+Math.round(S.hoch.alt)+'° hoch'],S.sa&&S.su&&['Auf und unter',uhr(S.sa)+' und '+uhr(S.su)+' Uhr'],w&&['Wetter',wolkentext(w)],gruppen&&['Flecken',fleckenSatz()],['Entfernung',Math.round(weg(t)/1e6)+' Millionen km'],['Scheinbare Größe',komma(g)+' Bogenminuten, etwa wie der Vollmond']].filter(Boolean);
 $('infoArt').textContent=SONNE.art;
 // Der Kompass rechnet mit 0 für den laufenden Tag. Früh am Morgen gehört der noch zur Nacht davor.
 $('infoInhalt').innerHTML=`<h2 id="infoName">Sonne</h2>${WARNUNG}
 ${Kompass.block(SONNE,wann==='heute'?0:Math.max(1,S.n),S.best&&{best:S.best,zeiten:S.zeiten})}${Tagebuch.block('Sun',S.n,false)}
 ${f?`<h3>${esc(f.titel)} ${esc(wann)}</h3><p>${esc(f.text)}</p>`:''}
 ${zuordnung('h3')}${da?`<h3>Vor jedem Blick</h3>${womit(G)}${schritte(G)}
 <h3>So findest du die Sonne</h3><p>Peile nicht am Rohr entlang. Dreh es, bis sein Schatten am Boden so klein wie möglich ist. Dann steht die Sonne bei kleiner Vergrößerung im Bild oder knapp daneben.</p>`
 :filterOffen()?'':`<h3>Du hast noch keinen Sonnenfilter und kein Sonnenteleskop eingetragen</h3><p>Du brauchst einen Filter, der vorne die ganze Öffnung deines Teleskops abdeckt. Es gibt ihn fertig gefasst oder als Folie zum Selbstbauen. Ein Sonnenteleskop hat den Filter schon eingebaut. Sobald eines davon unter „Ausrüstung“ steht, findest du hier das passende Okular und eine Anleitung.</p><button type="button" class="haupt" id="sonneFilter">Sonnenfilter eintragen</button> <button type="button" class="haupt" data-teleskopneu>Sonnenteleskop eintragen</button>`}
 <h3>${da?'Das siehst du: '+esc(G.name):'Das zeigt ein Teleskop mit Sonnenfilter'}</h3><div class="ansehen">${da&&art!=='kalzium'?skizze(t,K,art==='ha'):''}<div><p>${SEHEN[art]}</p>${lang&&MEHR_ART[art]?`<p class="mehrtext">${MEHR_ART[art]}</p>`:mehr(0)}</div></div>
 ${da?`<h3>Das nimmst du dazu</h3><dl><dt>Okular</dt><dd>${esc(oku)}</dd><dt>Filter</dt><dd>${G.eigen?'fest eingebaut, setz keinen weiteren ein':'Sonnenfilter vor der Öffnung, sonst keiner'}</dd></dl>${ohne?'<p class="hinweis">Du hast noch kein Okular eingetragen. Gerechnet ist mit 25 und 10 mm.</p>':''}<button type="button" class="weg" id="infoGeraete">Meine Ausrüstung ändern</button>`:''}
 <h3>Hintergrund</h3><p>Die Sonne ist ein Stern und rund 1,4 Millionen Kilometer breit, das sind etwa 109 Erden nebeneinander. Ihre Oberfläche ist rund 5.500 °C heiß. Sonnenflecken sind bis zu 2.000 Grad kühler und sehen nur deshalb dunkel aus.</p>${mehr(1)}
 <h3>Auf einen Blick</h3><dl>${fakten.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl><button type="button" class="link begriffLink" data-hilfe="begriffe">Begriffe erklärt</button>`;
 $('infobox').querySelector('.fuss').hidden=true;Kompass.starte();
 if(da)$('infoGeraete').onclick=()=>Geraete.oeffne();else if($('sonneFilter'))$('sonneFilter').onclick=()=>Geraete.oeffne('filter',{art:'sonne'})}

window.Sonne={fuelle,zeige};
App.beiAenderung.push(zeige);App.beiAnsicht.immer=zeige;zeige();setInterval(()=>{if(!document.hidden)zeige()},5*MIN);
}

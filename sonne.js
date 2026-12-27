// Tagansicht (Schalter „Tag“): Heute, Planen und Termine nur für die Sonne, dazu ihre Infobox. Umgeschaltet wird in app.js.
// Okulare und das Vorgehen am Teleskop nennt die App nur, wenn ein Sonnenfilter für die Öffnung eingetragen ist.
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
const SONNENBILD='<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="6" fill="#ffc21a" stroke="#c98a00"/><path d="M13 2v3M13 21v3M2 13h3M21 13h3M5.2 5.2l2.1 2.1M18.7 18.7l2.1 2.1M20.8 5.2l-2.1 2.1M7.3 18.7l-2.1 2.1" stroke="#c98a00" stroke-width="2" stroke-linecap="round"/></svg>';
const tage=()=>{const n=ersterSonnentag();return Array.from({length:App.TAGE},(_,d)=>{const S=sonnentag(n+d);return{d,S,w:wolken(S)}})};
// Der klarste Tag, an dem die Sonne frei steht. Nur nennen, wenn er wirklich brauchbar ist.
const bester=l=>{const k=l.filter(x=>x.S.zeiten.length&&x.w);const b=k.length?k.reduce((a,x)=>x.w.m<a.w.m-5?x:a):null;return b&&b.w.m<75?b:null};
function heute(){const l=tage(),{S,w}=l[App.tagNr()],b=bester(l),f=finster(S),wann=name(S),da=hatFilter('sonne'),truebe=w&&w.m>=85;
 const kachel=(a,b,c)=>`<div><small>${a}</small><b>${b}</b><small>${c}</small></div>`,A0=S.sa??S.s[0].t,B0=S.su??S.s.at(-1).t,p=t=>Math.max(0,Math.min(100,(t-A0)/(B0-A0)*100)),stueck=(x,y,stil)=>`<i style="left:${p(x).toFixed(2)}%;width:${(p(y)-p(x)).toFixed(2)}%;${stil}"></i>`;
 let wo='',st='';for(let t=Math.ceil(A0/STD)*STD-STD;t<=B0+STD;t+=STD){const c=wolke(t);if(c!=null)wo+=stueck(t-STD/2,t+STD/2,`background:var(--wolke);opacity:${(c/100).toFixed(2)}`);const h=+teile(t,{hour:'2-digit'}).slice(0,2);if(h%3===0&&p(t)>3&&p(t)<97)st+=`<span style="left:${p(t).toFixed(2)}%">${h}</span>`}
 $('datum').textContent=datumLang(S.mt);const roll=$('tagWahl')?.scrollLeft||0,dauer=S.zeiten.reduce((s,q)=>s+q[1]-q[0],0);
 $('tagHeute').innerHTML=`<div class="band"><h1>${!S.zeiten.length?'Die Sonne steht '+wann+' immer hinter Hindernissen':truebe?gross(wann)+' voraussichtlich zu viele Wolken':gross(wann)+' Sonne von '+zeiten(S)}</h1>
 <div class="kacheln">${kachel('Wolken',w?Math.round(w.m)+' %':'–',w?(w.klarer?'klarer '+w.klarer.replace(' bis ','–').replace(' Uhr',''):wolkenwort(w.m).replace(' bewölkt','')):'noch offen')}${kachel('Frei',S.zeiten.length?komma(dauer/STD,dauer<10*STD?1:0)+' Std.':'–',S.zeiten.length?'ab '+uhr(S.zeiten[0][0]):'verdeckt')}${kachel('Am höchsten',uhr(S.hoch.t),Math.round(S.hoch.alt)+'° hoch')}</div>${b&&b.d!==App.tagNr()&&w&&w.m-b.w.m>=10?`<p class="klein" style="margin-top:8px">Klarer wird es wohl ${name(b.S)} (${Math.round(b.w.m)} % Wolken).</p>`:''}</div>
 <nav id="tagWahl" class="scroll" aria-label="Tag wählen">${l.map(x=>`<button type="button" data-d="${x.d}" aria-pressed="${x.d===App.tagNr()}"${x===b?' class="klar"':''}><span>${({heute:'Heute',morgen:'Morgen'})[name(x.S)]||teile(x.S.mt,{weekday:'short',day:'numeric'})}</span>${SONNENBILD}<span>${x.w?Math.round(x.w.m)+' % ☁︎':'–'}</span></button>`).join('')}</nav>
 <div class="band">${f?`<p class="warnung"><b>${esc(f.titel)}</b>${esc(f.text)}</p>`:''}
 <div class="spur"><span>Frei</span><div class="bahn">${S.zeiten.map(q=>stueck(q[0],q[1],'background:#ffc21a')).join('')}</div></div>${wo?`<div class="spur"><span>Wolken</span><div class="bahn">${wo}</div></div>`:''}<div class="spur"><span>Uhrzeit</span><div class="achse">${st}</div></div>
 <div class="fakten">${S.sa?`<span>Sonnenaufgang <b>${uhr(S.sa)}</b></span>`:''}${S.su?`<span>Sonnenuntergang <b>${uhr(S.su)}</b></span>`:''}</div>
 ${WARNUNG}${da?`<h2>Vor jedem Blick</h2>${SCHRITTE}`:'<button type="button" class="akzent" data-filterneu>Sonnenfilter eintragen</button>'}<button type="button" class="haupt" data-info="Sun">${da?'Okular, Ausrichten und Infos':'Infos zur Sonne'}</button></div>`;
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
 if(e.target.closest('[data-filterneu]'))Geraete.oeffne('filter',{art:'sonne'})});

// ---- Infobox ----
// Die Lage der Flecken ist ein Beispiel, Größe der Scheibe und Bildfeld stimmen
function skizze(t){const[x,weite,oku]=OKULAR.klein,r=durchmesser(t)/weite*100,fleck=(a,b,g)=>`<circle cx="${a*r}" cy="${b*r}" r="${g*r*2}" fill="#8d8064"/><circle cx="${a*r}" cy="${b*r}" r="${g*r}" fill="#2a2116"/>`;
 return`<figure><svg viewBox="-104 -104 208 208" role="img" aria-label="Skizze der Sonne im Okular"><defs><clipPath id="sonnenfeld"><circle r="100"/></clipPath><radialGradient id="sonnenrand"><stop offset="0" stop-color="#fff8e0"/><stop offset=".7" stop-color="#f7e8bb"/><stop offset="1" stop-color="#c9ab6a"/></radialGradient></defs><circle r="101.5" fill="#02080b" stroke="var(--linie)" stroke-width="3"/><g clip-path="url(#sonnenfeld)"><circle r="${r.toFixed(1)}" fill="url(#sonnenrand)"/>${fleck(-.35,.22,.022)+fleck(-.27,.25,.012)+fleck(.42,-.18,.016)}</g></svg><figcaption>Skizze: Blick durchs Okular mit Sonnenfilter. ${esc(oku)}, ${x}-fach vergrößert. Größe im richtigen Verhältnis, die Flecken sind nur ein Beispiel.</figcaption></figure>`}
const weg=t=>A.GeoVector('Sun',A.MakeTime(new Date(t)),true).Length()*149597870.7,durchmesser=t=>2*Math.asin(695700/weg(t))/RAD*60;
function fuelle(n){const S=tag(n),t=S.best?.t??S.hoch.t,da=hatFilter('sonne'),w=wolken(S),f=finster(S),K=OKULAR.klein.w,M=OKULAR.mittel.w,s=x=>x.name+' ('+Math.round(x.v)+'×)',lang=merken.lies('infos')==='lang',mehr=i=>lang?`<p class="mehrtext">${MEHR_SONNE[i]}</p>`:'',wann=name(S);
 const g=durchmesser(t),oku=(K.feld>g*1.05?s(K)+' für die ganze Sonne':s(K)+' für den Überblick, die Sonne passt nicht ganz ins Bild')+(M!==K?', '+s(M)+' für einzelne Flecken':'');
 const fakten=[['Zu sehen',S.zeiten.length?wann+' von '+zeiten(S):wann+' an diesem Ort nicht'],['Höchster Stand',uhr(S.hoch.t)+' Uhr, '+Math.round(S.hoch.alt)+'° hoch'],S.sa&&S.su&&['Auf und unter',uhr(S.sa)+' und '+uhr(S.su)+' Uhr'],w&&['Wetter',wolkentext(w)],['Entfernung',Math.round(weg(t)/1e6)+' Millionen km'],['Scheinbare Größe',komma(g)+' Bogenminuten, etwa wie der Vollmond']].filter(Boolean);
 $('infoArt').textContent=SONNE.art;
 // Der Kompass rechnet mit 0 für den laufenden Tag. Früh am Morgen gehört der noch zur Nacht davor.
 $('infoInhalt').innerHTML=`<h2 id="infoName">Sonne</h2>${WARNUNG}
 ${Kompass.block(SONNE,wann==='heute'?0:Math.max(1,S.n),S.best&&{best:S.best,zeiten:S.zeiten})}${Tagebuch.block('Sun',S.n,false)}
 ${f?`<h3>${esc(f.titel)} ${esc(wann)}</h3><p>${esc(f.text)}</p>`:''}
 ${da?`<h3>Vor jedem Blick</h3>${SCHRITTE}
 <h3>So findest du die Sonne</h3><p>Peile nicht am Rohr entlang. Dreh es, bis sein Schatten am Boden so klein wie möglich ist. Dann steht die Sonne bei kleiner Vergrößerung im Bild oder knapp daneben.</p>`
 :`<h3>Du hast noch keinen Sonnenfilter eingetragen</h3><p>Du brauchst einen Filter, der vorne die ganze Öffnung deines Teleskops abdeckt. Es gibt ihn fertig gefasst oder als Folie zum Selbstbauen. Sobald er unter „Ausrüstung“ steht, findest du hier das passende Okular und eine Anleitung.</p><button type="button" class="haupt" id="sonneFilter">Sonnenfilter eintragen</button>`}
 <h3>${da?'Das siehst du in deinem '+teleskopName():'Das zeigt ein Teleskop mit Sonnenfilter'}</h3><div class="ansehen">${da?skizze(t):''}<div><p>Eine helle, runde Scheibe, die zum Rand hin etwas dunkler wird. Sonnenflecken sind kleine dunkle Stellen. Größere haben einen schwarzen Kern und einen grauen Hof. Ihre Zahl ändert sich von Tag zu Tag, manchmal ist keiner da.</p>${mehr(0)}</div></div>
 ${da?`<h3>Das nimmst du dazu</h3><dl><dt>Okular</dt><dd>${esc(oku)}</dd><dt>Filter</dt><dd>Sonnenfilter vor der Öffnung, sonst keiner</dd></dl>${OKULAR.ohne?'<p class="hinweis">Du hast noch kein Okular eingetragen. Gerechnet ist mit 25 und 10 mm.</p>':''}<button type="button" class="weg" id="infoGeraete">Meine Ausrüstung ändern</button>`:''}
 <h3>Hintergrund</h3><p>Die Sonne ist ein Stern und rund 1,4 Millionen Kilometer breit, das sind etwa 109 Erden nebeneinander. Ihre Oberfläche ist rund 5.500 °C heiß. Sonnenflecken sind bis zu 2.000 Grad kühler und sehen nur deshalb dunkel aus.</p>${mehr(1)}
 <h3>Auf einen Blick</h3><dl>${fakten.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl><button type="button" class="link begriffLink" data-hilfe="begriffe">Begriffe erklärt</button>`;
 $('infobox').querySelector('.fuss').hidden=true;Kompass.starte();
 if(da)$('infoGeraete').onclick=()=>Geraete.oeffne();else $('sonneFilter').onclick=()=>Geraete.oeffne('filter',{art:'sonne'})}

window.Sonne={fuelle,zeige};
App.beiAenderung.push(zeige);App.beiAnsicht.immer=zeige;zeige();setInterval(()=>{if(!document.hidden)zeige()},5*MIN);
}

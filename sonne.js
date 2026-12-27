// Sonne am Tag: aufklappbare Zeile unter „Heute“ und die Infobox zur Sonne.
// Okulare und das Vorgehen am Teleskop nennt die App nur, wenn ein Sonnenfilter für die Öffnung eingetragen ist.
{
const $=i=>document.getElementById(i),{esc,merken,wolke,wolkenwort}=App,feld=$('sonne');let auf=false;
const NIE='Schau nie ohne Sonnenfilter vor der Öffnung durch Teleskop, Sucher oder Fernglas in die Sonne. Das kann dich sofort und dauerhaft blind machen.';
const MEHR_SONNE=['Dreh das Okular ein wenig: Dreht sich ein dunkler Punkt mit, ist es Staub und kein Fleck. Nahe am Sonnenrand fallen manchmal helle, verästelte Stellen auf, die Fackeln. Bei ruhiger Luft zeigt sich ab etwa 100 mm Öffnung auch eine feine Körnung, die Granulation. Vormittags flimmert die Luft oft weniger, über Dächern und Pflaster besonders stark.',
 'In den Flecken bremsen starke Magnetfelder den Nachschub an heißem Gas. Etwa alle elf Jahre gibt es besonders viele davon, dazwischen manchmal lange Zeit keinen. Weil sich die Sonne dreht, wandern die Flecken über die Scheibe, von uns aus gesehen einmal herum in rund 27 Tagen. Schau an mehreren Tagen hin und halte ihre Lage im Tagebuch fest.'];

// ---- Welcher Tag? ----
const datumVon=t=>teile(t,{year:'numeric',month:'numeric',day:'numeric'});
const name=S=>datumVon(S.mt)===datumVon(Date.now())?'heute':datumVon(S.mt)===datumVon(mittag(0,Date.now()+8*STD)+TAG)?'morgen':'am '+datum(S.mt);
// Ist die Sonne für heute hinter den Hindernissen verschwunden, geht es um morgen
function tag(n){const S=sonnentag(n);return n===0&&Date.now()>(S.zeiten.at(-1)?.[1]??S.su)?sonnentag(1):S}
const zeiten=S=>S.zeiten.map(q=>uhr(q[0])+' bis '+uhr(q[1])).join(' und ')+' Uhr';
const finster=S=>{const f=sonnenfinsternis(S.mt-12*STD);return datumVon(f.t)===datumVon(S.mt)?f:null};
// Wolken in den Stunden, in denen die Sonne frei steht und die noch nicht vorbei sind
function wolken(S){const l=[];for(let t=Math.floor(S.mt/STD-11)*STD;t<=S.mt+12*STD;t+=STD)if(t>Date.now()-STD&&S.zeiten.some(q=>t>q[0]-STD/2&&t<q[1]+STD/2)){const w=wolke(t);if(w!=null)l.push([t,w])}
 if(!l.length)return null;const m=l.reduce((s,x)=>s+x[1],0)/l.length;let b=null;for(let i=0;i<l.length-1;i++)if(l[i+1][0]-l[i][0]===STD){const w=(l[i][1]+l[i+1][1])/2;if(!b||w<b.w)b={w,t:l[i][0]}}
 return{m,klarer:b&&l.length>3&&b.w<m-12?teile(b.t,{hour:'2-digit'}).replace(' Uhr','')+' bis '+teile(b.t+2*STD,{hour:'2-digit'}):''}}
const wolkentext=w=>w?Math.round(w.m)+' % Wolken, '+wolkenwort(w.m)+(w.klarer?', klarer von '+w.klarer:''):'';

// ---- Zeile unter „Heute“ ----
function zeige(){const n=App.nachtNr(),S=tag(n),w=wolken(S),f=finster(S),wann=name(S),jetzt=Date.now();
 // Am Tag steht die Zeile über den Zielen für die Nacht, sonst darunter
 const oben=n===0&&S.sa&&S.su&&jetzt>S.sa&&jetzt<S.su,ort=oben?$('listentitel').parentElement:$('lichtTitel');if(ort.previousElementSibling!==feld)ort.before(feld);
 const a=S.sa??S.s[0].t,b=S.su??S.s.at(-1).t,p=t=>Math.max(0,Math.min(100,(t-a)/(b-a)*100)),stueck=(x,y,stil)=>`<i style="left:${p(x).toFixed(2)}%;width:${(p(y)-p(x)).toFixed(2)}%;${stil}"></i>`;
 let wo='',st='';for(let t=Math.ceil(a/STD)*STD-STD;t<=b+STD;t+=STD){const c=wolke(t);if(c!=null)wo+=stueck(t-STD/2,t+STD/2,`background:var(--wolke);opacity:${(c/100).toFixed(2)}`);const h=+teile(t,{hour:'2-digit'}).slice(0,2);if(h%3===0&&p(t)>3&&p(t)<97)st+=`<span style="left:${p(t).toFixed(2)}%">${h}</span>`}
 feld.innerHTML=`<details${auf?' open':''}><summary><span><b>Sonne am Tag</b><small>${S.zeiten.length?wann[0].toUpperCase()+wann.slice(1)+' frei von '+zeiten(S):'Steht '+wann+' immer hinter Hindernissen'}</small></span><span class="r">${f?'<b>Finsternis</b>':w?`<b>${Math.round(w.m)} %</b><small>Wolken</small>`:''}</span></summary><div class="innen">
 ${f?`<p class="hinweis">${esc(f.titel)}: ${esc(f.text)}</p>`:''}
 <div class="spur"><span>Sonne frei</span><div class="bahn">${S.zeiten.map(q=>stueck(q[0],q[1],'background:var(--mond)')).join('')}</div></div>${wo?`<div class="spur"><span>Wolken</span><div class="bahn">${wo}</div></div>`:''}<div class="spur"><span>Uhrzeit</span><div class="achse">${st}</div></div>
 <div class="fakten">${S.sa?`<span>Aufgang <b>${uhr(S.sa)}</b></span>`:''}<span>Höchster Stand <b>${uhr(S.hoch.t)}, ${Math.round(S.hoch.alt)}°</b></span>${S.su?`<span>Untergang <b>${uhr(S.su)}</b></span>`:''}</div>
 ${f?'':`<p class="hinweis">${NIE}</p>`}<button type="button" data-info="Sun" data-n="${n}">Infos zur Sonne</button></div></details>`;
 feld.firstElementChild.ontoggle=e=>auf=e.target.open}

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
 $('infoInhalt').innerHTML=`<h2 id="infoName">Sonne</h2><p class="warnung"><b>Nur mit Sonnenfilter</b>${NIE} Mondfilter, Farbfilter und Sonnenbrillen schützen nicht.</p>
 ${Kompass.block(SONNE,wann==='heute'?0:Math.max(1,S.n),S.best&&{best:S.best,zeiten:S.zeiten})}${Tagebuch.block('Sun',S.n,false)}
 ${f?`<h3>${esc(f.titel)} ${esc(wann)}</h3><p>${esc(f.text)}</p>`:''}
 ${da?`<h3>Vor jedem Blick</h3><ol class="schritte"><li>Halte den Filter gegen eine helle Lampe. Hat er Löcher, Risse oder Knicke, benutze ihn nicht.</li><li>Setz ihn vorne auf das Teleskop, bevor du es zur Sonne drehst. Sichere ihn so, dass ihn kein Wind löst.</li><li>Deck den Sucher ab oder nimm ihn ab.</li><li>Lass das Teleskop nicht unbeaufsichtigt, vor allem nicht mit Kindern in der Nähe.</li></ol>
 <h3>So findest du die Sonne</h3><p>Peile nicht am Rohr entlang. Dreh es, bis sein Schatten am Boden so klein wie möglich ist. Dann steht die Sonne bei kleiner Vergrößerung im Bild oder knapp daneben.</p>`
 :`<h3>Du hast noch keinen Sonnenfilter eingetragen</h3><p>Du brauchst einen Filter, der vorne die ganze Öffnung deines Teleskops abdeckt. Es gibt ihn fertig gefasst oder als Folie zum Selbstbauen. Sobald er unter „Ausrüstung“ steht, findest du hier das passende Okular und eine Anleitung.</p><button type="button" class="haupt" id="sonneFilter">Sonnenfilter eintragen</button>`}
 <h3>${da?'Das siehst du in deinem '+teleskopName():'Das zeigt ein Teleskop mit Sonnenfilter'}</h3><div class="ansehen">${da?skizze(t):''}<div><p>Eine helle, runde Scheibe, die zum Rand hin etwas dunkler wird. Sonnenflecken sind kleine dunkle Stellen. Größere haben einen schwarzen Kern und einen grauen Hof. Ihre Zahl ändert sich von Tag zu Tag, manchmal ist keiner da.</p>${mehr(0)}</div></div>
 ${da?`<h3>Das nimmst du dazu</h3><dl><dt>Okular</dt><dd>${esc(oku)}</dd><dt>Filter</dt><dd>Sonnenfilter vor der Öffnung, sonst keiner</dd></dl>${OKULAR.ohne?'<p class="hinweis">Du hast noch kein Okular eingetragen. Gerechnet ist mit 25 und 10 mm.</p>':''}<button type="button" class="weg" id="infoGeraete">Meine Ausrüstung ändern</button>`:''}
 <h3>Hintergrund</h3><p>Die Sonne ist ein Stern und rund 1,4 Millionen Kilometer breit, das sind etwa 109 Erden nebeneinander. Ihre Oberfläche ist rund 5.500 °C heiß. Sonnenflecken sind bis zu 2.000 Grad kühler und sehen nur deshalb dunkel aus.</p>${mehr(1)}
 <h3>Auf einen Blick</h3><dl>${fakten.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl><button type="button" class="link begriffLink" data-hilfe="begriffe">Begriffe erklärt</button>`;
 $('infobox').querySelector('.fuss').hidden=true;Kompass.starte();
 if(da)$('infoGeraete').onclick=()=>Geraete.oeffne();else $('sonneFilter').onclick=()=>Geraete.oeffne('filter',{art:'sonne'})}

window.Sonne={fuelle,zeige};
App.beiAenderung.push(zeige);App.beiAnsicht.heute=zeige;zeige();setInterval(()=>{if(!document.hidden)zeige()},5*MIN);
}

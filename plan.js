// Planungsmodus: ausgewählte Objekte und Ereignisse auf die nächsten Nächte verteilen
{
const $=i=>document.getElementById(i),{esc,merken,wolke,wolkenwort,mondSvg}=App;
const p={ids:[],tage:7,kat:'empf',suche:'',nacht:null,offen:new Set(),neues:merken.lies('neues')!==false,mehr:false,teil:'fav'};let ereignisse=[];
const NAECHTE=14,SCHRITT=20*MIN;
// ---- Zeitraum, in dem beobachtet wird ----
// Minuten nach 12 Uhr mittags. von null: ab der Dämmerung, bis null: bis zum Morgen. Voreinstellung ist wie unter „Heute“.
const MINDEST=60;let zeit={von:null,bis:merken.lies('fenster')==='ganz'?null:780};
// Sinnvoll ist, solange die Sonne mehr als 6° unter dem Horizont steht. Dann sind die ersten hellen Sterne und Planeten zu sehen.
function rahmen(N){const d=N.s.filter(x=>x.sonne<-6);return d.length>6?[d[0].t,d.at(-1).t]:[N.von,N.bis]}
// Beginn und Ende in einer Nacht. Reicht der Zeitraum nicht in die Dunkelheit, bleibt wenigstens eine Stunde.
function fenster(N){const[a,b]=rahmen(N),m=MINDEST*MIN,von=zeit.von==null?a:Math.max(a,Math.min(b-m,N.mt+zeit.von*MIN));return[von,zeit.bis==null?b:Math.max(von+m,Math.min(b,N.mt+zeit.bis*MIN))]}
const imZeitraum=(t,n)=>{const[a,b]=fenster(nacht(n));return t>=a&&t<=b};
const kurz=n=>n?teile(mittag(n),{weekday:'short',day:'numeric'}):'Heute',lang=n=>n?datumLang(mittag(n)):'heute, '+datumLang(mittag(0));

// ---- Bewertung mit Zwischenspeicher ----
let speicher={};
function werte(o,n){const k=o.id+'|'+n;if(k in speicher)return speicher[k];
 const r=pruefe(o,nacht(n),fenster);if(!r)return speicher[k]=null;
 // Wolken: ohne Vorhersage wird ein durchschnittlicher Himmel (65 %) angenommen
 const ab=n?0:Date.now()-10*MIN,kv=r.kurve.filter(x=>x.t>=ab).map(x=>{const w=wolke(x.t);return{...x,c:w,q:x.w*(1-.9*(w??65)/100)}});
 if(!kv.length)return speicher[k]=null;
 return speicher[k]={o,kv,best:kv.reduce((a,b)=>b.q>a.q?b:a),guete:Math.max(...kv.map(x=>x.w))}}
function besteNacht(o){let b=null;for(let n=0;n<p.tage;n++){const w=werte(o,n);if(w&&(!b||w.best.q>b.w.best.q*1.03))b={n,w}}return b}
// Alle Nächte eines Objekts, beste zuerst
function besteNaechte(o){const l=[];for(let n=0;n<p.tage;n++){const w=werte(o,n);if(w)l.push({n,w})}return l.sort((a,b)=>b.w.best.q-a.w.best.q)}
const urteil=w=>w>=.85?'sehr gut':w>=.6?'gut':w>=.35?'mäßig':'schwierig';
// Zusammenhängende Zeit rund um den Bestwert, in der es fast genauso gut ist
function spanne(w){const i=w.kv.indexOf(w.best);let a=i,b=i;const ok=j=>w.kv[j]&&w.kv[j].q>=w.best.q*.85;while(ok(a-1)&&w.kv[a].t-w.kv[a-1].t<=10*MIN)a--;while(ok(b+1)&&w.kv[b+1].t-w.kv[b].t<=10*MIN)b++;return b-a>=3?'gut von '+uhr(w.kv[a].t)+' bis '+uhr(w.kv[b].t):''}
function grund(o,x){const g=[richtung(x.az)+', '+Math.round(x.alt)+'° hoch'];if(!istPlanet(o)&&o.licht)g.push(x.mond<.05?'ohne störendes Mondlicht':x.mond>.35?'Mond stört':'etwas Mondlicht');return g.join(', ')}
const wolkentext=c=>c==null?'Wolken noch offen':Math.round(c)+' % Wolken';
function empfehlungen(){const zahl={},grenze={planeten:3,bilder:2,galaxien:3,nebel:3,haufen:3,kometen:2},rest=[],l=[];
 const alle=[...ALLE.map(o=>{const b=besteNacht(o);return b&&{o,b,p:o.reiz*b.w.best.q*(p.neues&&!istPlanet(o)&&Tagebuch.gesehen(o.id)?.45:1)}}),...ereignisse.filter(e=>e.n<p.tage&&!/verdeckt/.test(e.text)&&imZeitraum(e.t,e.n)).map(o=>({o,p:(o.wichtig?9:7)*.9*(1-.9*(wolke(o.t)??65)/100)}))].filter(Boolean).sort((a,b)=>b.p-a.p);
 for(const x of alle){const k=x.o.kat;zahl[k]=(zahl[k]||0)+1;(zahl[k]<=(grenze[k]||3)?l:rest).push(x)}return[...l,...rest]}
function ladeEreignisse(){const n0=mittag(0);ereignisse=highlights(14).filter(e=>!e.ohneZeit&&e.az!=null||/Sternschnuppen/.test(e.titel)).map(e=>({...e,ev:true,id:'ev:'+e.titel+'|'+teile(e.t,{day:'numeric',month:'numeric',year:'numeric'}),name:e.titel,art:'Ereignis',kat:'ereignisse',n:Math.max(0,Math.floor((e.t-n0)/TAG))})).filter(e=>e.t>Date.now())}
const finde=id=>ALLE.find(o=>o.id===id)||ereignisse.find(e=>e.id===id);
const gewaehlt=()=>p.ids.map(finde).filter(Boolean);

// Reihenfolge einer Nacht: wer die wenigsten Zeitfenster hat, darf zuerst wählen
function ablauf(n){const l=[],belegt=new Set(),platz=t=>Math.round(t/SCHRITT);
 for(const e of gewaehlt())if(e.ev&&e.n===n){l.push({o:e,t:e.t,az:e.az,alt:e.alt});belegt.add(platz(e.t))}
 const r=gewaehlt().filter(o=>!o.ev).map(o=>werte(o,n)).filter(Boolean).sort((a,b)=>a.kv.length-b.kv.length),ohne=[];
 for(const w of r){let b=null;for(const x of w.kv)if(x.t%SCHRITT===0&&!belegt.has(platz(x.t))&&(!b||x.q>b.q))b=x;if(b){belegt.add(platz(b.t));l.push({o:w.o,...b})}else ohne.push(w.o)}
 return{l:l.sort((a,b)=>a.t-b.t),ohne}}

// ---- Anzeige ----
const leer=t=>`<div class="leer"><p>${t}</p><button type="button" class="akzent" data-zu="empf">Ziele hinzufügen</button></div>`;
const zahl=n=>n===1?'1 Ziel':n+' Ziele';
function tafel(){const g=gewaehlt(),da=g.length>0;
 $('planTage').value=p.tage;$('zielKopf').hidden=$('zielZeit').hidden=$('leeren').hidden=$('zielNeu').hidden=!da;$('zielZahl').textContent=zahl(g.length);$('zielFertig').textContent='Meine Ziele'+(da?' ('+g.length+')':'');
 $('planNaechte').hidden=$('vergleich').hidden=$('zeitraum').hidden=$('nachtName').hidden=$('nachtDunkel').hidden=!da;$('zielZeit').firstElementChild.innerHTML='Zeitraum <b>'+zeitText()+'</b>';zeigeFavoriten(g);if(!da){$('ablauf').innerHTML=leer('Wähle erst Ziele aus. Danach bekommst du für jede Nacht eine Reihenfolge mit Uhrzeiten.');return}
 const spalten=Array.from({length:p.tage},(_,n)=>n),beste=new Map(g.map(o=>[o.id,o.ev?{n:o.n}:besteNacht(o)]));
 if(p.nacht==null){// Nacht mit den meisten Bestwerten
  const z=spalten.map(n=>[...beste.values()].filter(b=>b?.n===n).length);p.nacht=z.indexOf(Math.max(...z))}
 const kopf=spalten.map(n=>`<th scope="col">${nachtKnopf(n)}</th>`).join('');
 const zeilen=g.map(o=>{const b=beste.get(o.id),max=o.ev?1:Math.max(...spalten.map(n=>werte(o,n)?.guete||0));
  return`<tr><th scope="row" class="name">${o.ev?esc(o.name):`<button type="button" class="link" data-info="${esc(o.id)}" data-n="${b?.n??0}">${esc(o.name)}</button>`}</th>${spalten.map(n=>{if(o.ev)return`<td>${o.n===n?`<button class="q stark top" style="--g:100%" data-z="${n}">${uhr(o.t)}</button>`:'<span></span>'}</td>`;
   const w=werte(o,n);if(!w)return'<td><span aria-label="nicht zu sehen">–</span></td>';const f=Math.round((w.guete/max)**2*100);
   return`<td><button class="q${f>55?' stark':''}${b?.n===n?' top':''}" style="--g:${f}%" data-z="${n}">${uhr(w.best.t)}</button></td>`}).join('')}</tr>`}).join('');
 const alt=$('tafel').querySelector('.tafel')?.scrollLeft||0;
 $('tafel').innerHTML=`<div class="tafel"><table><thead><tr><th class="name">Beste Uhrzeit</th>${kopf}</tr></thead><tbody>${zeilen}</tbody></table></div>`;$('tafel').firstChild.scrollLeft=alt;
 $('tafelinfo').textContent='Umrandet: beste Nacht für dieses Ziel. Kräftige Farbe: günstige Höhe und wenig Mondlicht. Zeiten nach Mitternacht gehören zur Nacht, die am genannten Tag beginnt.';
 zeigeAblauf()}
function nachtKnopf(n){const N=nacht(n),w=App.wolkenNacht(N);return`<button type="button" data-n="${n}" aria-pressed="${p.nacht===n}" aria-label="Ablauf für ${lang(n)}${w?', '+Math.round(w.m)+' % Wolken':''}"><span>${kurz(n)}</span>${mondSvg(N.phase,N.hell)}<span>${w?Math.round(w.m)+' % ☁︎':'offen'}</span></button>`}
// Die gewählte Nacht soll in der Leiste zu sehen sein
function zeigeNaechte(){const l=$('planNaechte'),alt=l.scrollLeft;l.innerHTML=Array.from({length:NAECHTE},(_,n)=>nachtKnopf(n)).join('');l.scrollLeft=alt;
 const b=l.querySelector('[aria-pressed=true]')?.getBoundingClientRect(),r=l.getBoundingClientRect();if(b?.width&&(b.left<r.left+16||b.right>r.right-16))l.scrollLeft+=b.left-r.left-(r.width-b.width)/2}
const knopf=(o,n)=>o.ev?'':` <button type="button" class="i" data-info="${esc(o.id)}"${n==null?'':` data-n="${n}"`} aria-label="Infos zu ${esc(o.name)}">i</button>`;
const lage=x=>richtung(x.az)+', '+Math.round(x.alt)+'° hoch';
// Je Ziel eine Zeile mit der besten Nacht, aufgeklappt mit weiteren Nächten
function zeigeFavoriten(g){
 // Was gerade aufgeklappt ist, bleibt es beim Neuzeichnen. Direkt abgelesen, denn das Ereignis „toggle“ kommt erst verzögert.
 for(const d of $('favoriten').querySelectorAll('.ziel'))if(g.some(o=>o.id===d.dataset.ziel))p.offen[d.open?'add':'delete'](d.dataset.ziel);
 $('favoriten').className=g.length?'kasten':'';$('favoriten').innerHTML=g.length?g.map(o=>{
  const l=o.ev?[]:besteNaechte(o).slice(0,3),b=l[0]?.w.best,t=o.ev?o.t:b?.t,unter=o.ev?[wolkentext(wolke(o.t))]:b?[lage(b),wolkentext(b.c)]:['In diesem Zeitraum nicht zu sehen'];
  const naechte=o.ev?`<p>${esc(o.text)}</p><ol><li><button type="button" data-z="${o.n}" data-t="${o.t}" data-id="${esc(o.id)}"><b>${datum(o.t)}</b><time>${uhr(o.t)}</time><small>Nur an diesem Termin</small></button></li></ol>`
   :l.length?`<ol>${l.map(({n,w})=>`<li><button type="button" data-z="${n}" data-t="${w.best.t}" data-id="${esc(o.id)}"><b>${datum(w.best.t)}</b><time>${uhr(w.best.t)}</time><small>${[grund(o,w.best),spanne(w)].filter(Boolean).join(', ')}</small><small>Position ${urteil(w.best.w)}, ${wolkentext(w.best.c)}</small></button></li>`).join('')}</ol><p class="klein">Antippen zeigt die Stelle am Himmel.</p>`
   :'<p>Steht dann nicht über deinem Horizont. Wähle oben mehr Nächte oder einen längeren Zeitraum.</p>';
  return`<details class="ziel" data-ziel="${esc(o.id)}"${p.offen.has(o.id)?' open':''}><summary><span><b>${esc(o.name)}</b>${unter.map(x=>`<small>${x}</small>`).join('')}${o.ev?'':Tagebuch.zeile(o.id,70)}</span>${t?`<span class="r"><b>${uhr(t)}</b><small>${datum(t)}</small></span>`:''}</summary><div class="innen">${naechte}<div class="taten">${o.ev?'':`<button type="button" data-info="${esc(o.id)}" data-n="${l[0]?.n??0}">Infos</button>`}<button type="button" data-weg="${esc(o.id)}" aria-label="${esc(o.name)} entfernen">Entfernen</button></div></div></details>`}).join('')
 :leer('Noch keine Ziele gemerkt. Suche dir aus, was du sehen möchtest, und du bekommst die besten Nächte dafür.')}
// Zeile mit rundem Haken zum Hinzufügen
const auswahlzeile=(o,n,unter,t)=>`<label><input type="checkbox" data-id="${esc(o.id)}"${p.ids.includes(o.id)?' checked':''}><span><b>${esc(o.name)}${knopf(o,n)}</b>${unter.map(x=>`<small>${esc(x)}</small>`).join('')}${o.ev?'':Tagebuch.zeile(o.id,70)}</span><span class="r">${t?`<b>${uhr(t)}</b><small>${datum(t)}</small>`:'<small>nicht zu sehen</small>'}</span></label>`;
function zeigeEmpfehlungen(){const l=empfehlungen(),s=l.slice(0,p.mehr?25:10);$('mehrEmpf').hidden=p.mehr||l.length<=10;$('neuesZuerst').hidden=!Tagebuch.anzahl();$('neuesZuerst').setAttribute('aria-pressed',p.neues);
 $('empfehlung').innerHTML=s.map(({o,b})=>{const x=b?.w.best;return auswahlzeile(o,b?.n,x?[o.art,lage(x)]:[o.text],x?x.t:o.t)}).join('')||'<p>In diesem Zeitraum steht nichts über deinem Horizont.</p>'}
const zeitText=()=>{const u=m=>uhr(mittag(0)+m*MIN);return(zeit.von==null?'ab der Dämmerung':u(zeit.von))+(zeit.bis==null?' bis zum Morgen':' bis '+u(zeit.bis))};
// Balken mit zwei Griffen, für die gewählte Nacht von der Dämmerung bis zum Morgen
function zeigeZeitraum(N){const[a,b]=rahmen(N),[von,bis]=fenster(N),min=t=>Math.round((t-N.mt)/MIN),teil=t=>(t-a)/(b-a),an=t=>`calc(14px + (100% - 28px)*${teil(t).toFixed(4)})`;
 for(const[id,t]of[['zVon',von],['zBis',bis]]){const r=$(id);r.min=min(a);r.max=min(b);r.value=min(t);r.setAttribute('aria-valuetext',uhr(t)+' Uhr')}
 $('zText').textContent=uhr(von)+' bis '+uhr(bis);const i=$('zeitraum').querySelector('i');i.style.left=an(von);i.style.right=`calc(100% - ${an(bis)})`;
 const l=[];for(let t=N.mt;t<b;t+=STD)if(+teile(t,{hour:'2-digit'}).slice(0,2)%3===0&&teil(t)>.14&&teil(t)<.86)l.push(t);
 $('zAchse').innerHTML=`<span>${uhr(a)}</span>${l.map(t=>`<span style="left:${an(t)}">${+teile(t,{hour:'2-digit'}).slice(0,2)} Uhr</span>`).join('')}<span>${uhr(b)}</span>`}
function zeigeAblauf(){zeigeNaechte();const n=p.nacht,{l,ohne}=ablauf(n),N=nacht(n),fehlt=gewaehlt().filter(o=>o.ev?o.n!==n:!werte(o,n)),name=n?datumLang(mittag(n)):'Heute, '+teile(mittag(0),{day:'numeric',month:'long'});
 const tun=x=>{const a=x.o.ev||x.o.bild?'':`<button type="button" data-suchen="${esc(x.o.id)}" data-n="${n}" data-um="${x.t}" aria-label="${esc(x.o.name)} aufsuchen">Aufsuchen</button>`,b=x.o.ev||n?'':`<button type="button" data-gesehen="${esc(x.o.id)}">${Tagebuch.heuteGesehen(x.o.id)?'✓ Gesehen':'Gesehen'}</button>`;return a||b?`<div class="tun">${a}${b}</div>`:''};
 $('nachtName').textContent=name;$('nachtDunkel').textContent=N.dunkelVon?'Richtig dunkel von '+uhr(N.dunkelVon)+' bis '+uhr(N.dunkelBis)+' Uhr':'Richtig dunkel wird es in dieser Nacht nicht';zeigeZeitraum(N);
 $('ablauf').innerHTML=(l.length?`<ol class="kasten lauf">${l.map(x=>`<li><button type="button" class="stelle" data-z="${n}" data-t="${x.t}" data-id="${esc(x.o.id)}"><time>${uhr(x.t)}</time><span><b>${esc(x.o.name)}</b>${(x.o.ev?[x.o.text]:[lage(x),x.o.bild?'bloßes Auge':(OKULAR[x.o.v]||OKULAR.klein)[2]]).map(y=>`<small>${esc(y)}</small>`).join('')}${x.o.ev?'':Tagebuch.zeile(x.o.id,220)}</span></button>${tun(x)}</li>`).join('')}</ol><p class="klein">Pro Ziel sind mindestens 20 Minuten eingeplant. Antippen zeigt die Stelle am Himmel.</p>`:'<p class="nichts">In diesem Zeitraum ist keines deiner Ziele zu sehen.</p>')
 +(fehlt.length&&l.length?`<p class="klein">In diesem Zeitraum nicht dabei: ${fehlt.map(o=>esc(o.name)).join(', ')}.</p>`:'')+(ohne.length?`<p class="klein">Zeitlich nicht mehr unterzubringen: ${ohne.map(o=>esc(o.name)).join(', ')}.</p>`:'')+(l.length?'<button type="button" id="kopieren">Ablauf kopieren</button>':'');
 const k=$('kopieren');if(k)k.onclick=async()=>{const t='Beobachtungsplan für '+lang(n)+'\n'+l.map(x=>uhr(x.t)+'  '+x.o.name+(x.az==null?'':' ('+richtung(x.az)+', '+Math.round(x.alt)+'°)')+(Tagebuch.notiz(x.o.id)?'\n       Notiz: '+Tagebuch.notiz(x.o.id):'')).join('\n');try{await navigator.clipboard.writeText(t);k.textContent='Kopiert'}catch{k.textContent='Kopieren nicht möglich'}}}
// Empfehlungen oder alle Objekte einer Art. Die Suche geht immer durch alle Arten.
function auswahl(){const s=p.suche.trim(),empf=!s&&p.kat==='empf',f=$('planFilter'),roll=f.scrollLeft;f.innerHTML=[['empf','Empfohlen'],...App.KAT.slice(1).filter(k=>k[0]!=='kometen'||ALLE.some(o=>o.komet&&besteNacht(o))),['ereignisse','Ereignisse'],App.KAT[0]].map(k=>`<button type="button" data-k="${k[0]}" aria-pressed="${p.kat===k[0]}">${esc(k[1])}</button>`).join('');f.scrollLeft=roll;
 f.hidden=!!s;$('auswahl').hidden=empf;$('empfohlen').hidden=!empf;if(empf)return;const l=[...ereignisse,...ALLE].filter(o=>(s||p.kat==='alle'||o.kat===p.kat)&&App.suche(o,s)).map(o=>({o,b:o.ev?{n:o.n,t:o.t}:besteNacht(o)})).filter(x=>p.ids.includes(x.o.id)||x.b&&(!x.o.ev||x.o.n<p.tage)).sort((a,b)=>(b.b?1:0)-(a.b?1:0)||(b.o.ev?1:0)-(a.o.ev?1:0)||(a.o.ev?a.b.t-b.b.t:b.o.reiz*(b.b?.w.guete||0)-a.o.reiz*(a.b?.w.guete||0)));
 $('auswahl').innerHTML=l.map(({o,b})=>auswahlzeile(o,b?.n,o.ev?[o.text]:b?[o.art,lage(b.w.best)]:[o.art],b&&(b.t??b.w.best.t))).join('')||'<p>Dazu gibt es in diesem Zeitraum nichts über deinem Horizont.</p>'}
function neu(){speicher={};if(p.teil==='tagebuch')Tagebuch.liste();if(!ereignisse.length)ladeEreignisse();zeigeEmpfehlungen();tafel();auswahl()}

// ---- Speichern ----
function sichern(){merken.setz('plan',{ids:p.ids,tage:p.tage,zeit})}
function nimm(d){if(!d||!Array.isArray(d.ids))return false;p.ids=d.ids.filter(x=>typeof x==='string').slice(0,500);if([3,7,14].includes(d.tage))p.tage=d.tage;const gut=m=>m===null||Number.isInteger(m)&&m>=0&&m<=1440;if(d.zeit&&gut(d.zeit.von)&&gut(d.zeit.bis))zeit={von:d.zeit.von,bis:d.zeit.bis};return true}
function schalte(id){const drin=p.ids.includes(id);p.ids=drin?p.ids.filter(x=>x!==id):[...p.ids,id];p.nacht=null;sichern();return!drin}
let zurueck=null,toastZeit;function toast(text,alt){zurueck=alt;$('toast').firstElementChild.textContent=text;$('toast').hidden=false;clearTimeout(toastZeit);toastZeit=setTimeout(()=>$('toast').hidden=true,8000)}
$('toast').lastElementChild.onclick=()=>{$('toast').hidden=true;if(zurueck){p.ids=zurueck;p.nacht=null;sichern();haken();tafel()}};
window.Plan={fenster,teil,jetzt:()=>p.teil,hat:id=>p.ids.includes(id),schalte,neuerOrt(anderer){speicher={};ereignisse=[];if(anderer)p.nacht=null}};

// ---- Steuerung ----
const sichtbar=()=>App.aktuell()==='planen';
App.beiAnsicht.planen=()=>neu();
const haken=()=>document.querySelectorAll('#empfehlung input,#auswahl input').forEach(i=>i.checked=p.ids.includes(i.dataset.id));
$('auswahl').onchange=$('empfehlung').onchange=e=>{const id=e.target.dataset.id;if(id){schalte(id);haken();tafel()}};
$('neuesZuerst').onclick=()=>{p.neues=!p.neues;merken.setz('neues',p.neues);zeigeEmpfehlungen()};
$('mehrEmpf').onclick=()=>{p.mehr=true;zeigeEmpfehlungen()};
$('favoriten').onclick=e=>{const w=e.target.closest('[data-weg]'),b=e.target.closest('[data-t]');if(w){const alt=[...p.ids];p.offen.delete(w.dataset.weg);schalte(w.dataset.weg);haken();tafel();toast('Ziel entfernt.',alt)}else if(b)App.zeige(+b.dataset.z,+b.dataset.t,b.dataset.id,finde(b.dataset.id)?.az)};
// Drei Tabs, dazu „Ziele hinzufügen“ als eigene Seite unter „Meine Ziele“
function zeigeTeil(){for(const[k,i]of[['empf','planEmpfehlung'],['fav','planFavoriten'],['abend','planAbend'],['tagebuch','planTagebuch']])$(i).hidden=p.teil!==k;$('planKopf').hidden=p.teil==='empf';document.querySelectorAll('[data-teil]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.teil===p.teil));if(p.teil==='tagebuch')Tagebuch.liste()}
function teil(t){p.teil=t;zeigeTeil();tafel();App.rolle(0)}
$('vPlanen').addEventListener('click',e=>{const{teil:t,zu}=e.target.dataset;if(!t&&!zu)return;teil(t||zu);if(zu)$({empf:'zielFertig',fav:'zielNeu',abend:'zVon'}[zu]).focus({preventScroll:true})});zeigeTeil();
// Ein Tipp auf „Planen“ führt von der Auswahl zurück zu den Zielen
$('tabs').addEventListener('click',e=>{if(e.target.closest('[data-a=planen]')&&p.teil==='empf')teil('fav')});
$('suche').oninput=e=>{p.suche=e.target.value;auswahl()};
$('planFilter').onclick=e=>{const k=e.target.dataset.k;if(k){p.kat=k;auswahl()}};
$('planTage').onchange=e=>{p.tage=+e.target.value;p.nacht=null;sichern();neu()};
// Beim Ziehen rechnet der Ablauf mit. Ganz links heißt „ab der Dämmerung“, ganz rechts „bis zum Morgen“, auch in anderen Nächten.
let ziehen=0;$('zeitraum').oninput=e=>{const r=e.target,N=nacht(p.nacht),[von,bis]=fenster(N).map(t=>Math.round((t-N.mt)/MIN)),v=+r.value;
 if(r.id==='zVon')zeit.von=v<=+r.min?null:Math.min(v,bis-MINDEST);else zeit.bis=v>=+r.max?null:Math.max(v,von+MINDEST);
 speicher={};zeigeZeitraum(N);ziehen||=requestAnimationFrame(()=>{ziehen=0;tafel()})};
$('zeitraum').onchange=()=>{sichern();neu()};
$('planNaechte').onclick=e=>{const b=e.target.closest('button');if(b){p.nacht=+b.dataset.n;tafel()}};
$('tafel').onclick=e=>{const b=e.target.closest('button:not([data-info])');if(!b)return;p.nacht=+(b.dataset.n??b.dataset.z);tafel();App.rolle(0)};
$('ablauf').onclick=e=>{const k=e.target.closest('[data-suchen],[data-gesehen]');if(k){const{suchen,gesehen,n,um}=k.dataset;suchen?Suchen.oeffne(suchen,+n,+um,true):Tagebuch.abhaken(gesehen);return}const b=e.target.closest('[data-t]');if(b){const o=finde(b.dataset.id);App.zeige(+b.dataset.z,+b.dataset.t,b.dataset.id,o?.az)}};
$('leeren').onclick=()=>{const alt=p.ids;p.ids=[];p.nacht=null;sichern();haken();tafel();toast('Alle Ziele entfernt.',alt)};
nimm(merken.lies('plan'));if(sichtbar())neu();
App.beiAenderung.push(()=>{if(sichtbar())neu()});
}

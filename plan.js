// Planungsmodus: ausgewählte Objekte und Ereignisse auf die nächsten Nächte verteilen
{
const $=i=>document.getElementById(i),{esc,merken,wolke,wolkenwort,mondSvg}=App;
const p={ids:[],tage:7,kat:'alle',suche:'',nacht:null,neues:merken.lies('neues')!==false,mehr:false,teil:'empf'};let ereignisse=[];
const SCHRITT=20*MIN,fenster=()=>merken.lies('fenster')==='ganz'?'ganz':'abend';
const kurz=n=>n?teile(mittag(n),{weekday:'short',day:'numeric'}):'Heute',lang=n=>n?datumLang(mittag(n)):'heute, '+datumLang(mittag(0));

// ---- Bewertung mit Zwischenspeicher ----
let speicher={};
function werte(o,n){const k=o.id+'|'+n;if(k in speicher)return speicher[k];
 const r=pruefe(o,nacht(n),fenster());if(!r)return speicher[k]=null;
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
function grund(o,x){const g=[richtung(x.az)+', '+Math.round(x.alt)+'° hoch'];if(!o.koerper&&o.licht)g.push(x.mond<.05?'ohne störendes Mondlicht':x.mond>.35?'Mond stört':'etwas Mondlicht');return g.join(', ')}
const wolkentext=c=>c==null?'Wolken noch offen':Math.round(c)+' % Wolken';
function empfehlungen(){const zahl={},grenze={planeten:3,bilder:2,galaxien:3,nebel:3,haufen:3},rest=[],l=[];
 const alle=[...ALLE.map(o=>{const b=besteNacht(o);return b&&{o,b,p:o.reiz*b.w.best.q*(p.neues&&!o.koerper&&Tagebuch.gesehen(o.id)?.45:1)}}),...ereignisse.filter(e=>e.n<p.tage&&!/verdeckt/.test(e.text)&&(fenster()==='ganz'||e.t<=mittag(e.n)+13.5*STD)).map(o=>({o,p:(o.wichtig?9:7)*.9*(1-.9*(wolke(o.t)??65)/100)}))].filter(Boolean).sort((a,b)=>b.p-a.p);
 for(const x of alle){const k=x.o.kat;zahl[k]=(zahl[k]||0)+1;(zahl[k]<=(grenze[k]||3)?l:rest).push(x)}return[...l,...rest]}
function ladeEreignisse(){const n0=mittag(0);ereignisse=highlights(14).filter(e=>!e.ohneZeit&&e.az!=null||/Sternschnuppen/.test(e.titel)).map(e=>({...e,ev:true,id:'ev:'+e.titel+'|'+teile(e.t,{day:'numeric',month:'numeric',year:'numeric'}),name:e.titel,art:'Ereignis',kat:'ereignisse',n:Math.max(0,Math.floor((e.t-n0)/TAG))})).filter(e=>e.t>Date.now())}
const finde=id=>ALLE.find(o=>o.id===id)||ereignisse.find(e=>e.id===id);
const gewaehlt=()=>p.ids.map(finde).filter(Boolean);

// Reihenfolge einer Nacht: wer die wenigsten Zeitfenster hat, darf zuerst wählen
function ablauf(n){const l=[],belegt=new Set(),platz=t=>Math.round(t/SCHRITT);
 for(const e of gewaehlt())if(e.ev&&e.n===n&&e.n<p.tage){l.push({o:e,t:e.t,az:e.az,alt:e.alt});belegt.add(platz(e.t))}
 const r=gewaehlt().filter(o=>!o.ev).map(o=>werte(o,n)).filter(Boolean).sort((a,b)=>a.kv.length-b.kv.length),ohne=[];
 for(const w of r){let b=null;for(const x of w.kv)if(x.t%SCHRITT===0&&!belegt.has(platz(x.t))&&(!b||x.q>b.q))b=x;if(b){belegt.add(platz(b.t));l.push({o:w.o,...b})}else ohne.push(w.o)}
 return{l:l.sort((a,b)=>a.t-b.t),ohne}}

// ---- Anzeige ----
function tafel(){const g=gewaehlt(),da=g.length>0;
 $('planTage').innerHTML=[3,7,14].map(n=>`<button data-t="${n}" aria-pressed="${p.tage===n}">${n} Nächte</button>`).join('');
 $('leeren').hidden=$('tafelinfo').hidden=$('ablauf').hidden=!da;$('leiste').hidden=!da;$('leiste').textContent='Weiter: beste Zeiten für '+(g.length===1?'1 Favorit':g.length+' Favoriten');zeigeFavoriten(g);if(!da){$('tafel').innerHTML=LEER;return}
 const spalten=Array.from({length:p.tage},(_,n)=>n),beste=new Map(g.map(o=>[o.id,o.ev?{n:o.n}:besteNacht(o)]));
 if(p.nacht==null||p.nacht>=p.tage){// Nacht mit den meisten Bestwerten
  const z=spalten.map(n=>[...beste.values()].filter(b=>b?.n===n).length);p.nacht=z.indexOf(Math.max(...z))}
 const kopf=spalten.map(n=>{const N=nacht(n),h=N.s.filter(x=>x.sonne<-10&&x.t<=(fenster()==='abend'?N.mt+13*STD:N.bis)).map(x=>wolke(x.t)).filter(x=>x!=null),m=h.length>5?Math.round(h.reduce((a,b)=>a+b)/h.length):null;
  return`<th scope="col"><button data-n="${n}" aria-pressed="${p.nacht===n}" aria-label="Ablauf für ${lang(n)}"><span>${kurz(n)}</span>${mondSvg(N.phase,N.hell)}<span>${m==null?'offen':m+' % ☁︎'}</span></button></th>`}).join('');
 const zeilen=g.map(o=>{const b=beste.get(o.id),max=o.ev?1:Math.max(...spalten.map(n=>werte(o,n)?.guete||0));
  return`<tr><th scope="row" class="name">${o.ev?esc(o.name):`<button type="button" class="link" data-info="${esc(o.id)}" data-n="${b?.n??0}">${esc(o.name)}</button>`}</th>${spalten.map(n=>{if(o.ev)return`<td>${o.n===n?`<button class="q stark top" style="--g:100%" data-z="${n}" data-id="${esc(o.id)}">${uhr(o.t)}</button>`:'<span></span>'}</td>`;
   const w=werte(o,n);if(!w)return'<td><span aria-label="nicht zu sehen">–</span></td>';const f=Math.round((w.guete/max)**2*100);
   return`<td><button class="q${f>55?' stark':''}${b?.n===n?' top':''}" style="--g:${f}%" data-z="${n}" data-id="${esc(o.id)}">${uhr(w.best.t)}</button></td>`}).join('')}</tr>`}).join('');
 const alt=$('tafel').querySelector('.tafel')?.scrollLeft||0;
 $('tafel').innerHTML=`<div class="tafel"><table><thead><tr><th class="name">Beste Uhrzeit</th>${kopf}</tr></thead><tbody>${zeilen}</tbody></table></div>`;$('tafel').firstChild.scrollLeft=alt;
 $('tafelinfo').textContent='Umrandet: beste Nacht für dieses Objekt. Kräftige Farbe: günstige Höhe und wenig Mondlicht. Zeiten nach Mitternacht gehören zur Nacht, die am genannten Tag beginnt.';
 zeigeAblauf()}
const LEER='<div class="leer"><p>Noch keine Favoriten. Hake zuerst an, was du sehen möchtest.</p><button type="button" data-zu="empf">Zu den Empfehlungen</button></div>';
const knopf=(o,n)=>o.ev?'':` <button type="button" class="i" data-info="${esc(o.id)}"${n==null?'':` data-n="${n}"`} aria-label="Infos zu ${esc(o.name)}">i</button>`;
function zeigeFavoriten(g){$('favoriten').innerHTML=g.length?g.map(o=>{const weg=`<button class="weg" data-weg="${esc(o.id)}" aria-label="${esc(o.name)} entfernen">Entfernen</button>`;
  if(o.ev)return`<article><header><h3>${esc(o.name)}</h3>${weg}</header><ol><li><button class="erste" data-z="${o.n}" data-t="${o.t}" data-id="${esc(o.id)}"><b>${datum(o.t)}</b><time>${uhr(o.t)}</time><small>${esc(o.text)}</small><small>Nur an diesem Termin, ${wolkentext(wolke(o.t))}</small></button></li></ol></article>`;
  const l=besteNaechte(o).slice(0,3);
  return`<article><header><h3>${esc(o.name)}${knopf(o,l[0]?.n)}</h3>${weg}</header>${Tagebuch.zeile(o.id,220)}${l.length?`<ol>${l.map(({n,w},i)=>`<li><button class="${i?'':'erste'}" data-z="${n}" data-t="${w.best.t}" data-id="${esc(o.id)}"><b>${datum(w.best.t)}</b><time>${uhr(w.best.t)}</time><small>${[grund(o,w.best),spanne(w)].filter(Boolean).join(', ')}</small><small>Position ${urteil(w.best.w)}, ${wolkentext(w.best.c)}</small></button></li>`).join('')}</ol>`:'<p>In diesem Zeitraum nicht über deinem Horizont. Probiere mehr Nächte oder stelle unter „Heute“ die ganze Nacht ein.</p>'}</article>`}).join('')
 :LEER}
function zeigeEmpfehlungen(){const l=empfehlungen(),s=l.slice(0,p.mehr?25:10);$('mehrEmpf').hidden=p.mehr||l.length<=10;$('neuesZuerst').hidden=!Tagebuch.anzahl();$('neuesZuerst').setAttribute('aria-pressed',p.neues);
 $('empfehlung').innerHTML=s.map(({o,b},i)=>{const x=b?.w.best,t=x?x.t:o.t;return`<label><input type="checkbox" data-id="${esc(o.id)}"${p.ids.includes(o.id)?' checked':''}><span><b>${i+1}. ${esc(o.name)}${knopf(o,b?.n)}</b><small>${esc(o.art)}</small>${o.ev?'':Tagebuch.zeile(o.id,70)}<small>${x?esc(grund(o,x)):esc(o.text)}</small></span><span class="r">${datum(t)}<br>${uhr(t)} Uhr<br><small>${wolkentext(x?x.c:wolke(t))}</small></span></label>`}).join('')||'<p>In diesem Zeitraum steht nichts über deinem Horizont.</p>'}
const zeile=x=>{const r=x.az==null?'':richtung(x.az)+', '+Math.round(x.alt)+'° hoch';return r+(x.c!=null?(r?' · ':'')+Math.round(x.c)+' % Wolken':'')};
const taten=(x,n)=>{const a=x.o.bild?'':`<button type="button" data-suchen="${esc(x.o.id)}" data-n="${n}" data-um="${x.t}">So findest du es</button>`,b=n?'':`<button type="button" data-gesehen="${esc(x.o.id)}">${Tagebuch.heuteGesehen(x.o.id)?'✓ Gesehen':'Gesehen'}</button>`;return a||b?`<div class="taten">${a}${b}</div>`:''};
function zeigeAblauf(){const n=p.nacht,{l,ohne}=ablauf(n),N=nacht(n),fehlt=gewaehlt().filter(o=>o.ev?o.n!==n:!werte(o,n));
 $('ablauf').innerHTML=`<h2>Ablauf für ${lang(n)}</h2>`+(l.length?`<ol class="lauf">${l.map(x=>`<li><button data-z="${n}" data-t="${x.t}" data-id="${esc(x.o.id)}"><time>${uhr(x.t)}</time><span><b>${esc(x.o.name)}</b><small>${esc(x.o.ev?x.o.text:x.o.art+' · '+zeile(x)+(x.o.bild?' · bloßes Auge':' · '+(OKULAR[x.o.v]||OKULAR.klein)[2]))}</small>${x.o.ev?'':Tagebuch.zeile(x.o.id,220)}</span></button>${knopf(x.o,n)}${x.o.ev?'':taten(x,n)}</li>`).join('')}</ol><p class="klein">Pro Ziel sind mindestens 20 Minuten eingeplant. Antippen zeigt die Stelle am Himmel. ${N.dunkelVon?'Richtig dunkel ist es von '+uhr(N.dunkelVon)+' bis '+uhr(N.dunkelBis)+' Uhr.':''}</p><p style="margin-top:12px"><button id="kopieren">Ablauf kopieren</button></p>`:'<p>In dieser Nacht ist nichts aus deiner Auswahl zu sehen.</p>')
 +(fehlt.length&&l.length?`<p class="klein" style="margin-top:12px">In dieser Nacht nicht dabei: ${fehlt.map(o=>esc(o.name)).join(', ')}.</p>`:'')+(ohne.length?`<p class="klein">Zeitlich nicht mehr unterzubringen: ${ohne.map(o=>esc(o.name)).join(', ')}.</p>`:'');
 const k=$('kopieren');if(k)k.onclick=async()=>{const t='Beobachtungsplan für '+lang(n)+'\n'+l.map(x=>uhr(x.t)+'  '+x.o.name+(x.az==null?'':' ('+richtung(x.az)+', '+Math.round(x.alt)+'°)')+(Tagebuch.notiz(x.o.id)?'\n       Notiz: '+Tagebuch.notiz(x.o.id):'')).join('\n');try{await navigator.clipboard.writeText(t);k.textContent='Kopiert'}catch{k.textContent='Kopieren nicht möglich'}}}
function auswahl(){$('planFilter').innerHTML=[App.KAT[0],['ereignisse','Ereignisse'],...App.KAT.slice(1)].map(k=>`<button data-k="${k[0]}" aria-pressed="${p.kat===k[0]}">${esc(k[1])}</button>`).join('');
 const s=p.suche.trim(),offen_=!!s||p.arten;$('gesucht').hidden=!offen_;$('empfohlen').hidden=offen_;$('alleArten').hidden=!!s;$('alleArten').setAttribute('aria-expanded',!!p.arten);$('alleArten').textContent=p.arten?'Zurück zu den Empfehlungen':'Alle Objekte nach Art';if(!offen_)return;const l=[...ereignisse,...ALLE].filter(o=>(p.kat==='alle'||o.kat===p.kat)&&App.suche(o,s)).map(o=>({o,b:o.ev?{n:o.n,t:o.t}:besteNacht(o)})).filter(x=>p.ids.includes(x.o.id)||x.b&&(!x.o.ev||x.o.n<p.tage)).sort((a,b)=>(b.b?1:0)-(a.b?1:0)||(b.o.ev?1:0)-(a.o.ev?1:0)||(a.o.ev?a.b.t-b.b.t:b.o.reiz*(b.b?.w.guete||0)-a.o.reiz*(a.b?.w.guete||0)));
 $('auswahl').innerHTML=l.map(({o,b})=>`<label><input type="checkbox" data-id="${esc(o.id)}"${p.ids.includes(o.id)?' checked':''}><span><b>${esc(o.name)}${knopf(o,b?.n)}</b><small>${esc(o.ev?o.text:o.art)}</small>${o.ev?'':Tagebuch.zeile(o.id,70)}</span><span class="r">${b?(o.ev?datum(b.t):kurz(b.n))+'<br>'+uhr(b.t??b.w.best.t)+' Uhr':'nicht zu sehen'}</span></label>`).join('')||'<p>Dazu gibt es in diesem Zeitraum nichts über deinem Horizont.</p>'}
function neu(){speicher={};if(p.teil==='tagebuch')Tagebuch.liste();if(!ereignisse.length)ladeEreignisse();zeigeEmpfehlungen();tafel();auswahl()}

// ---- Speichern ----
function sichern(){merken.setz('plan',{ids:p.ids,tage:p.tage})}
function nimm(d){if(!d||!Array.isArray(d.ids))return false;p.ids=d.ids.filter(x=>typeof x==='string').slice(0,500);if([3,7,14].includes(d.tage))p.tage=d.tage;return true}
function schalte(id){const drin=p.ids.includes(id);p.ids=drin?p.ids.filter(x=>x!==id):[...p.ids,id];p.nacht=null;sichern();return!drin}
let zurueck=null,toastZeit;function toast(text,alt){zurueck=alt;$('toast').firstElementChild.textContent=text;$('toast').hidden=false;clearTimeout(toastZeit);toastZeit=setTimeout(()=>$('toast').hidden=true,8000)}
$('toast').lastElementChild.onclick=()=>{$('toast').hidden=true;if(zurueck){p.ids=zurueck;p.nacht=null;sichern();haken();tafel()}};
window.Plan={teil,jetzt:()=>p.teil,hat:id=>p.ids.includes(id),schalte,neuerOrt(anderer){speicher={};ereignisse=[];if(anderer)p.nacht=null}};

// ---- Steuerung ----
const sichtbar=()=>App.aktuell()==='planen';
App.beiAnsicht.planen=()=>neu();
const haken=()=>document.querySelectorAll('#empfehlung input,#auswahl input').forEach(i=>i.checked=p.ids.includes(i.dataset.id));
$('auswahl').onchange=$('empfehlung').onchange=e=>{const id=e.target.dataset.id;if(id){schalte(id);haken();tafel()}};
$('neuesZuerst').onclick=()=>{p.neues=!p.neues;merken.setz('neues',p.neues);zeigeEmpfehlungen()};
$('mehrEmpf').onclick=()=>{p.mehr=true;zeigeEmpfehlungen()};
$('favoriten').onclick=e=>{const w=e.target.closest('[data-weg]'),b=e.target.closest('[data-t]');if(w){const alt=[...p.ids];schalte(w.dataset.weg);haken();tafel();toast('Favorit entfernt.',alt)}else if(b)App.zeige(+b.dataset.z,+b.dataset.t,b.dataset.id,finde(b.dataset.id)?.az)};
// Drei Schritte zum Umschalten
const TEXT={empf:'Hake an, was du sehen möchtest. Das Lohnendste steht zuerst.',fav:'Für jeden Favoriten die besten Tage und Uhrzeiten. Antippen zeigt die Stelle am Himmel.',abend:'Tippe auf eine Nacht. Du bekommst eine Reihenfolge für deine Favoriten an diesem Abend.',tagebuch:'Was du schon gesehen und notiert hast. Antippen öffnet das Objekt.'};
function zeigeTeil(){for(const[k,i]of[['empf','planEmpfehlung'],['fav','planFavoriten'],['abend','planAbend'],['tagebuch','planTagebuch']])$(i).hidden=p.teil!==k;document.querySelectorAll('[data-teil]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.teil===p.teil));$('planinfo').textContent=TEXT[p.teil];$('planTage').hidden=p.teil==='tagebuch';if(p.teil==='tagebuch')Tagebuch.liste()}
function teil(t){p.teil=t;zeigeTeil();tafel();App.rolle(0)}
$('vPlanen').addEventListener('click',e=>{const t=e.target.dataset.teil||e.target.dataset.zu;if(t)teil(t)});$('leiste').onclick=()=>teil('fav');zeigeTeil();
$('alleArten').onclick=()=>{p.arten=!p.arten;auswahl()};
$('suche').oninput=e=>{p.suche=e.target.value;auswahl()};
$('planFilter').onclick=e=>{const k=e.target.dataset.k;if(k){p.kat=k;auswahl()}};
$('planTage').onclick=e=>{const{t}=e.target.dataset;if(t){p.tage=+t;p.nacht=null;sichern();neu()}};
$('tafel').onclick=e=>{const b=e.target.closest('button');if(!b)return;p.nacht=+(b.dataset.n??b.dataset.z);tafel()};
$('ablauf').onclick=e=>{const k=e.target.closest('[data-suchen],[data-gesehen]');if(k){const{suchen,gesehen,n,um}=k.dataset;suchen?Suchen.oeffne(suchen,+n,+um,true):Tagebuch.abhaken(gesehen);return}const b=e.target.closest('[data-t]');if(b){const o=finde(b.dataset.id);App.zeige(+b.dataset.z,+b.dataset.t,b.dataset.id,o?.az)}};
$('leeren').onclick=()=>{const alt=p.ids;p.ids=[];p.nacht=null;sichern();haken();tafel();toast('Alle Favoriten entfernt.',alt)};
nimm(merken.lies('plan'));if(sichtbar())neu();
App.beiAenderung.push(()=>{if(sichtbar())neu()});
}

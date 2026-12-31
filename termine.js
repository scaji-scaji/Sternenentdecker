// ISS und Kometen unter „Termine“, dazu das Laden ihrer Bahndaten. Gerechnet wird in bahnen.js.
{
const $=i=>document.getElementById(i),{esc,merken,holeJson,wolke}=App,QUELLE='https://raw.githubusercontent.com/scaji-scaji/Sternenentdecker/bahndaten/',FRISCH=6*STD;
let zustand='laedt',lauf=0;
const zeile=(kopf,titel,klein,innen)=>`<details class="ev"><summary><span class="d">${kopf}</span><span><b>${titel}</b><small>${klein}</small></span></summary><div class="innen">${innen}</div></details>`,kasten=x=>`<div class="kasten evs">${x}</div>`;
const am=t=>teile(t,{day:'numeric',month:'long'}),mal=(n,e,m)=>n===1?'1 '+e:n+' '+m;

// ---- ISS ----
const ENDE={schatten:'dort taucht sie in den Schatten der Erde ein und wird unsichtbar',dach:'danach verdecken sie Häuser oder Bäume',horizont:'dort steht sie nur noch knapp über dem Horizont'};
function satzIss(p){const nah=(a,b)=>Math.abs(a.t-b.t)<25e3,s=`Sie wird um ${uhr(p.von.t)} Uhr im ${richtung(p.von.az)} sichtbar, ${Math.round(p.von.alt)}° hoch${nah(p.hoch,p.von)?', und sinkt dann':nah(p.hoch,p.bis)?', und steigt bis auf '+Math.round(p.hoch.alt)+'°':''}. ${nah(p.hoch,p.von)||nah(p.hoch,p.bis)?'':`Am höchsten steht sie um ${uhr(p.hoch.t)} Uhr, ${Math.round(p.hoch.alt)}° im ${richtung(p.hoch.az)}. `}Zu sehen ist sie bis ${uhr(p.bis.t)} Uhr im ${richtung(p.bis.az)}, ${ENDE[p.ende]}.`;
 return p.frei?s:`An deinem Ort verdecken Häuser oder Bäume diesen Überflug, ein Stück weiter mit freiem Blick kannst du ihn sehen. `+s}
function issZeile(p){const w=wolke(p.hoch.t),min=Math.max(1,Math.round((p.bis.t-p.von.t)/MIN)),titel='ISS, '+issWort(p.mag);
 return zeile(datum(p.von.t)+'<br><small>'+uhr(p.von.t)+' Uhr</small>',titel,`bis ${Math.round(p.hoch.alt)}° hoch im ${richtung(p.hoch.az)}, ${mal(min,'Minute','Minuten')}${w==null?'':', '+Math.round(w)+' % Wolken'}`,
  `<p>${satzIss(p)}</p><button type="button" data-iss="${p.n}" data-t="${p.hoch.t}" data-az="${p.hoch.az}">Am Himmel zeigen</button> ${Kalender.knopf({t:p.von.t,bis:p.bis.t,titel:'ISS-Überflug',text:satzIss(p),vor:10})}`)}
function issListe(l){const frei=l.filter(p=>p.frei),zu=l.filter(p=>!p.frei),tage=Math.floor((issBis()-Date.now())/TAG),rest=frei.slice(3),stand=BAHN.iss.stand*1000;
 const klapp=(name,l)=>l.length?`<details class="verdeckt"><summary><b>${name}</b><span class="r">${mal(l.length,'Überflug','Überflüge')}</span></summary>${kasten(l.map(issZeile).join(''))}</details>`:'';
 $('issTermine').innerHTML='<h2>Raumstation ISS</h2>'+(tage<1?'<p class="klein">Die gespeicherten Bahndaten sind abgelaufen. Mit Internet holt die App neue.</p>':(frei.length?'<p class="klein">Sie zieht als heller Lichtpunkt gleichmäßig über den Himmel, ohne zu blinken. Du brauchst dafür kein Teleskop.</p>'+kasten(frei.slice(0,3).map(issZeile).join('')):`<p class="klein">In den nächsten ${mal(tage,'Tag','Tagen')} ist die ISS an deinem Ort nicht am dunklen Himmel zu sehen. Solche Pausen gibt es immer wieder.</p>`)
  +klapp('Weitere Überflüge',rest)+klapp('An deinem Ort verdeckt',zu)+(Date.now()-stand>4*TAG?`<p class="klein">Bahndaten vom ${am(stand)}. Die Zeiten können um einige Minuten abweichen.</p>`:''))}
$('issTermine').onclick=e=>{const b=e.target.closest('[data-iss]');if(b)App.zeige(+b.dataset.iss,+b.dataset.t,null,+b.dataset.az)};

// ---- Kometen ----
function kometZeile({o,hoch,r,n}){const m=o.mag,mags=x=>komma(x)+' mag',womit=x=>x<=4?'mit bloßem Auge':x<=7?'mit dem Fernglas':'mit dem Teleskop',steigt=hoch.t>Date.now()+3*TAG&&hoch.m<m-.3;
 const text=`Zurzeit hat er etwa ${mags(m)}. `+(steigt?`Am hellsten wird er in den nächsten Wochen um den ${am(hoch.t)}, mit etwa ${mags(hoch.m)}. Das reicht bei dunklem Himmel für einen Blick ${womit(hoch.m)}. `:'')+(r?`An deinem Ort steht er ${n?'ab der Nacht vom '+am(mittag(n)):'in dieser Nacht'} frei am dunklen Himmel, am besten um ${uhr(r.best.t)} Uhr, ${Math.round(r.best.alt)}° hoch im ${richtung(r.best.az)}. `:'In den nächsten 30 Nächten ist er an deinem Ort nicht zu sehen. '+(m>KOMET_MAG?'Noch ist er zu schwach, später steht er zu tief oder zu nah an der Sonne. ':'Er steht zu tief oder zu nah an der Sonne. '))+'Wie hell ein Komet wird, lässt sich nur grob vorhersagen.';
 return zeile(r?n?'ab '+teile(mittag(n),{day:'numeric',month:'short'}):'Heute':'–',esc(o.name),steigt?'bis etwa '+mags(hoch.m)+' am '+teile(hoch.t,{day:'numeric',month:'short'}):'etwa '+mags(m),`<p>${text}</p><button type="button" data-info="${esc(o.id)}" data-n="${n??0}">Infos</button>${r?` <button type="button" data-komet="${esc(o.id)}" data-n="${n}" data-t="${r.best.t}">Am Himmel zeigen</button>`:''}`)}
function zeigeKometen(){if(!BAHN.kometen)return void($('kometTermine').innerHTML='');const l=[];
 for(const o of ALLE)if(o.komet){const hoch=kometHoch(o.id);if(hoch.m>KOMET_MAG)continue;let r=null,n=0;for(;n<30;n++)if(r=pruefe(o,nacht(n),'ganz'))break;l.push({o,hoch,r,n:r?n:null})}
 $('kometTermine').innerHTML='<h2>Kometen</h2>'+(l.length?kasten(l.sort((a,b)=>a.hoch.m-b.hoch.m).map(kometZeile).join('')):'<p class="klein">Zurzeit ist kein Komet hell genug für dein Teleskop. Sobald einer kommt, steht er hier und bei den Zielen.</p>')}
$('kometTermine').onclick=e=>{const b=e.target.closest('[data-komet]');if(b)App.zeige(+b.dataset.n,+b.dataset.t,b.dataset.komet)};

// Nacht für Nacht in kleinen Schritten, damit die Seite auf langsamen Handys nicht stockt
function zeige(){const nr=++lauf,l=[];let n=0;
 if(!BAHN.iss)$('issTermine').innerHTML=`<h2>Raumstation ISS</h2><p class="klein">${zustand==='laedt'?'Die Bahndaten werden geladen.':'Die Bahndaten sind gerade nicht erreichbar. Die App versucht es später wieder.'}</p>`;
 (function weiter(){if(nr!==lauf)return;const los=performance.now(),ende=issBis();while(BAHN.iss&&n<30&&mittag(n)<ende){l.push(...issNacht(n++).filter(p=>p.bis.t>Date.now()));if(performance.now()-los>30)return void setTimeout(weiter)}
  if(BAHN.iss)issListe(l);zeigeKometen()})()}

// ---- Daten ----
const DATEIEN=[['iss',setzeIss],['kometen',setzeKometen]];
for(const[k,setze]of DATEIEN){const d=merken.lies('bahn-'+k);if(d)setze(d.daten)}
let laeuft=false;
async function lade(){if(laeuft)return;laeuft=true;let neu=false;
 for(const[k,setze]of DATEIEN){const alt=merken.lies('bahn-'+k);if(alt&&Date.now()-alt.geholt<FRISCH&&Date.now()>=alt.geholt)continue;
  try{const daten=await holeJson(QUELLE+k+'.json');if(!Number.isFinite(daten?.stand)||setze(daten)===false){if(alt)setze(alt.daten);throw Error('unbrauchbar')}merken.setz('bahn-'+k,{geholt:Date.now(),daten});neu=true}catch{if(k==='iss')zustand='fehler'}}
 laeuft=false;if(neu)App.neuRechnen();if(App.aktuell()==='termine')zeige()}
if(BAHN.iss||BAHN.kometen)App.neuRechnen();lade();
for(const n of['visibilitychange','online'])(n==='online'?window:document).addEventListener(n,()=>{if(!document.hidden)lade()});
window.Termine={zeige};
}

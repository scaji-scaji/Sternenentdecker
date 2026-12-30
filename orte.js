// Beobachtungsorte: Liste zum Wechseln und geführte Einrichtung mit Fragen und Fotos
{
const $=i=>document.getElementById(i),{esc,merken}=App,dlg=$('einrichtung');
const HIMMELSRICHTUNGEN=['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'];
const UMGEBUNG=[['haeuser','Häuser'],['baeume','Bäume'],['feld','Freies Feld']];
const DUNKEL=[['hell','Stadt, sehr hell'],['dorf','Dorf oder Ortsrand'],['dunkel','Land, richtig dunkel']];
// ---- Liste der Orte ----
let loeschen=null;
function zeige(){const l=Object.values(App.orte()),d=merken.lies('entwurfOrt');
 $('ortsliste').innerHTML=(l.length||d?'':'<p>Noch kein Ort gewählt. Bis dahin rechnet die App für die Mitte Deutschlands.</p>')+l.map(p=>`<article class="ort${p.id===platz.id?' aktiv':''}"><button type="button" class="wahlOrt" data-ort="${esc(p.id)}" aria-pressed="${p.id===platz.id}"><b>${esc(p.name)}</b><small>${[p.id===platz.id?'Ausgewählt':'Antippen zum Auswählen',DUNKEL.find(x=>x[0]===p.himmel)?.[1],p.bis?'nur bis '+datum(p.bis):''].filter(Boolean).map(esc).join(' · ')}</small>${p.notiz?`<small>${esc(p.notiz)}</small>`:''}</button><span class="tun"><button type="button" data-aendern="${esc(p.id)}">Bearbeiten</button><button type="button" data-weg="${esc(p.id)}">${loeschen===p.id?'Wirklich löschen?':'Löschen'}</button></span></article>`).join('')
  +(d?`<article class="ort"><button type="button" class="wahlOrt" data-weiter="1"><b>Einrichtung fortsetzen</b><small>${esc(d.name||'Neuer Ort')}, noch nicht gespeichert</small></button><span class="tun"><button type="button" data-verwerfen="1">Verwerfen</button></span></article>`:'');window.Geraete?.uebersicht()}
$('ortsliste').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{ort,aendern,weg,weiter,verwerfen}=b.dataset;
 if(ort){App.waehleOrt(ort);zeige();melde('Die App rechnet jetzt für „'+platz.name+'“.')}
 if(aendern){const p=App.orte()[aendern];if(p)beginne({...structuredClone(p),neu:false,fotos:{...p.fotos}},0)}
 if(weg){if(loeschen!==weg){loeschen=weg;zeige();setTimeout(()=>{if(loeschen===weg){loeschen=null;zeige()}},5000);return}
  loeschen=null;const p=App.orte()[weg];entferne(p);melde('„'+p.name+'“ ist gelöscht.');zeige()}
 if(weiter){const d=merken.lies('entwurfOrt');if(d)beginne(d,d.schritt||0)}
 if(verwerfen){const d=merken.lies('entwurfOrt');if(d)fotosWeg(d);merken.setz('entwurfOrt',null);zeige()}};
const melde=t=>$('ortMeldung').textContent=t;
function entferne(p){App.loescheOrt(p.id);for(const id of Object.values(p.fotos||{}))Fotos.weg(id)}
// Bei einem verworfenen Entwurf nur Fotos löschen, die kein gespeicherter Ort benutzt
function fotosWeg(d){const behalten=new Set(Object.values(App.orte()).flatMap(p=>Object.values(p.fotos||{})));for(const id of Object.values(d.fotos||{}))if(!behalten.has(id))Fotos.weg(id)}
$('ortNeu').onclick=()=>beginne({id:'ort-'+Date.now().toString(36),neu:true,name:'',lat:null,lon:null,ort:'',umgebung:null,himmel:null,behalten:true,h:Array(8).fill(15),kontur:null,selbst:Array(8).fill(false),auge:Array(8).fill(.5),lampe:null,notiz:'',fotos:{}},0);

// Schneller Weg für unterwegs: nur die Lage wählen, alles andere wird angenommen. Ein nicht nachbearbeiteter Schnell-Ort wird dabei ersetzt.
const schnellOrt=()=>Object.values(App.orte()).find(p=>p.id.startsWith('jetzt-')&&p.bis&&p.geschaetzt&&!Object.keys(p.fotos).length&&!p.notiz)?.id;
const jetztId=()=>schnellOrt()||'jetzt-'+Date.now().toString(36);
const angenommen=(id,d,tage)=>App.lesePlatz(id,{name:d.kurz||'Unterwegs',lat:+d.lat,lon:+d.lon,ort:d.name,umgebung:'feld',himmel:'dorf',h:Array(8).fill(10),lampe:null,notiz:'',fotos:{},geschaetzt:true,...(tage?{bis:Date.now()+tage*TAG}:{})});
$('ortJetzt').onclick=()=>beginne({id:jetztId(),schnell:true,neu:true,name:'',lat:null,lon:null,ort:''},0);
function nimmJetzt(d){const erst=e.erst,p=angenommen(e.id,d,erst?0:3);if(!p)return;
 dlg.close();const ok=App.speichereOrt(p);App.waehleOrt(p.id);zeige();App.rolle(0);
 melde('Die App rechnet jetzt '+(erst?'':'drei Tage lang ')+'für „'+p.name+'“ und nimmt ringsum fast freie Sicht an. Häuser und Bäume trägst du über „Bearbeiten“ ein.'+(ok?'':' Das Speichern hat nicht geklappt, der Ort gilt nur, bis du die App schließt.'));if(erst)Geraete.erststart()}
// Beim allerersten Öffnen: nur die Lage wählen, der Rest ist erst einmal angenommen
const willkommen=()=>beginne({id:'ort-'+Date.now().toString(36),schnell:true,erst:true,neu:true,name:'',lat:null,lon:null,ort:''},0);

// ---- Einrichtung ----
let e=null,s=0,bilder={},text='';
const SCHRITTE=['wo','umgebung','rundblick',...HIMMELSRICHTUNGEN.map((_,i)=>i),'pruefen','lampe','fertig'];
function beginne(d,schritt){e={selbst:Array(8).fill(!d.neu),auge:Array(8).fill(.5),behalten:!d.bis,...d};s=schritt;bilder={};text='';const d_=e;male();if(!dlg.open)dlg.showModal();
 for(const[i,id]of Object.entries(e.fotos||{}))Fotos.hole(id).then(b=>{if(e!==d_||!b||bilder[i]||e.fotos[i]!==id)return;bilder[i]={url:URL.createObjectURL(b)};if(SCHRITTE[s]===+i||['pruefen','fertig'].includes(SCHRITTE[s]))male()}).catch(()=>{})}
const sichern=()=>e.schnell||merken.setz('entwurfOrt',{...e,schritt:s});
function schluss(){dlg.close();zeige()}
$('eZu').onclick=()=>{sichern();schluss();if(!e.schnell)melde('Die Einrichtung ist angehalten. Du kannst sie oben fortsetzen.')};
dlg.addEventListener('cancel',()=>{sichern();setTimeout(zeige)});
const knoepfe=(l,wert,n)=>`<div class="wahl" role="group">${l.map(([k,t])=>`<button type="button" data-${n}="${k}" aria-pressed="${k===wert}">${t}</button>`).join('')}</div>`;

function male(){const w=SCHRITTE[s];dlg.querySelector('.fuss').hidden=!!e.schnell;$('eZurueck').hidden=s===0;$('eWeiter').textContent=w==='fertig'?'Ort speichern':'Weiter';$('eWeiter').hidden=w==='rundblick'&&!e.kontur;$('eWeiter').disabled=w==='wo'&&e.lat==null;
 const block=typeof w==='number'?2:{wo:0,umgebung:1,rundblick:2,pruefen:3,lampe:4,fertig:5}[w];$('eSchritt').textContent=e.erst?'Willkommen':e.schnell?'Nur für drei Tage':'Schritt '+(block+1)+' von 6';
 const[titel,html]=typeof w==='number'?richtungsSeite(w):SEITE[w]();$('eTitel').textContent=titel;$('eInhalt').innerHTML=html;dlg.querySelector('.rolle').scrollTop=0;if(typeof w==='number')linien(w);if(w==='wo')suche(text)}

const SEITE={
 wo:()=>[e.schnell&&!e.erst?'Wo bist du gerade?':'Wo beobachtest du?',`<p>${e.erst?'Der Sternenentdecker zeigt dir, was an deinem Ort wann und wo am Himmel zu sehen ist. ':''}Nimm deinen Standort oder suche nach Postleitzahl oder Ort${e.schnell?' und tippe auf den Treffer':''}. Ein paar Kilometer Abweichung machen am Himmel keinen sichtbaren Unterschied.</p>
  <div class="wahl gps"><button type="button" class="haupt" id="eGps">Meinen Standort verwenden</button></div><p id="eGpsStand" class="hinweis" role="status"></p>
  <input type="search" id="eSuche" value="${esc(text)}" placeholder="Zum Beispiel 10115 oder Berlin" aria-label="Postleitzahl, Ort oder Koordinaten" autocomplete="off"><div id="eTreffer"></div>
  <p id="eGewaehlt" class="hinweis" role="status">${e.lat==null?'':'Gewählt: '+esc(e.ort||'')+' ('+komma(e.lat,2)+'° N, '+komma(Math.abs(e.lon),2)+'° '+(e.lon<0?'W':'O')+')'}</p>
  <details><summary><b>Ort nicht dabei oder im Ausland?</b></summary><ol><li>Öffne <a href="https://www.google.com/maps" target="_blank" rel="noopener">Google Maps</a> und suche die Stelle.</li><li>Halte den Finger darauf. Es erscheinen zwei Zahlen, zum Beispiel 52.5163, 13.3777.</li><li>Kopiere sie und füge sie hier ins Suchfeld ein.</li></ol><p class="klein">Das Verzeichnis kennt Deutschland, Österreich, die Schweiz und Luxemburg. Mit Standort oder Koordinaten rechnet die App für ganz Mittel-, West- und Südeuropa.</p></details>
  <p class="klein">Dein Ort bleibt auf diesem Gerät. Nur für die Wolkenvorhersage geht die Lage hinaus, auf etwa 10 km gerundet.</p>`],
 umgebung:()=>['Wie ist es dort?',`<label class="feld">Name des Ortes<input type="text" id="eName" maxlength="60" value="${esc(e.name)}" placeholder="Zum Beispiel Weinberg oder Omas Garten"></label>
  <h3>Was steht rundherum?</h3>${knoepfe(UMGEBUNG,e.umgebung,'umgebung')}<h3>Wie dunkel ist es nachts?</h3>${knoepfe(DUNKEL,e.himmel,'himmel')}
  <h3>Kommst du öfter hierher?</h3>${knoepfe([['1','Ja, dauerhaft speichern'],['0','Nein, nur für drei Tage']],e.behalten?'1':'0','behalten')}<p class="klein">Bei „nur für drei Tage“ löscht die App den Ort danach von selbst.</p>`],
 rundblick:()=>['Was verdeckt den Himmel?',`<p>Stell dich dorthin, wo das Teleskop stehen soll. Dann dreh dich einmal im Kreis und folge mit dem Handy der Oberkante von Dächern und Bäumen. Die App misst die Höhen und macht nebenbei Fotos.</p><p class="klein kamera">Am besten geht das bei Tageslicht. Die Bilder bleiben auf diesem Handy.</p>
  <div class="wahl kamera"><button type="button" class="haupt" data-abfahren="1">Dachkante ${e.kontur?'noch einmal ':''}abfahren</button></div><p class="hinweis ohneKamera">Das Abfahren klappt nur mit einem Handy oder Tablet. Hier trägst du die Höhen von Hand ein.</p>
  <h3>Lieber anders?</h3><div class="wahl"><button type="button" data-vonhand="1">Höhen von Hand eintragen</button><button type="button" data-rundum="1">Rundum freie Sicht</button></div><p class="klein">Von Hand gehst du die acht Himmelsrichtungen einzeln durch. Du schätzt die Höhe oder machst ein Foto.</p>`],
 pruefen:()=>['Passt der Rundblick?',`${rund()}<p>Außen ist der Horizont, die Mitte ist genau über dir. Die helle Fläche ist der freie Himmel.</p>${e.kontur?konturSeite():''}
  <h3>${e.kontur?'Höchste Stellen':'Höhen'}</h3><div class="hoehen">${HIMMELSRICHTUNGEN.map((r,i)=>`<button type="button" data-zu="${i}"><span>${r}</span><strong>${e.h[i]}°</strong></button>`).join('')}</div><p class="klein">Tippe auf eine Richtung, um sie zu ändern.</p>`],
 lampe:()=>['Stört dort eine Lampe?',`<p>Zum Beispiel eine Straßenlaterne. Die App bewertet Ziele in dieser Richtung dann schlechter.</p>${knoepfe([['','Keine Lampe'],...HIMMELSRICHTUNGEN.map((r,i)=>[String(i),r])],e.lampe==null?'':String(Math.round(e.lampe/45)%8),'lampe')}
  <h3>Notiz</h3><textarea id="eNotiz" rows="3" maxlength="500" placeholder="Zum Beispiel Parkplatz, Weg oder Untergrund" aria-label="Notiz">${esc(e.notiz)}</textarea>`],
 fertig:()=>['Alles bereit?',`${rund()}<dl><dt>Name</dt><dd>${esc(e.name)}</dd><dt>Lage</dt><dd>${esc(e.ort||'')} ${komma(e.lat,2)}° N, ${komma(Math.abs(e.lon),2)}° ${e.lon<0?'W':'O'}</dd><dt>Umgebung</dt><dd>${UMGEBUNG.find(x=>x[0]===e.umgebung)[1]}</dd><dt>Himmel</dt><dd>${DUNKEL.find(x=>x[0]===e.himmel)[1]}</dd><dt>Lampe</dt><dd>${e.lampe==null?'keine':HIMMELSRICHTUNGEN[Math.round(e.lampe/45)%8]}</dd><dt>Fotos</dt><dd>${Object.keys(bilder).length} von 8</dd></dl><p id="eStand" role="status"></p>`]};
// Rundblick von oben: Mitte = Zenit
function rund(){const alt=umriss;umriss={h:e.h,kontur:e.kontur,lampe:e.lampe};const P=(a,h)=>{const r=90-h;return(130+Math.sin(a*RAD)*r*1.1).toFixed(1)+','+(130-Math.cos(a*RAD)*r*1.1).toFixed(1)},pt=RUNDUM.map(a=>P(a,horizont(a))).join(' ');umriss=alt;
 return`<svg class="rund" viewBox="0 0 260 260" role="img" aria-label="Freier Himmel, von oben gesehen"><circle cx="130" cy="130" r="99" fill="var(--boden)" stroke="var(--linie)"/><polygon points="${pt}" fill="var(--himmel2)" stroke="var(--leise)" stroke-width="1.5"/>${RICHTUNGEN.map((n,i)=>`<text x="${(130+Math.sin(i*45*RAD)*115).toFixed(1)}" y="${(135-Math.cos(i*45*RAD)*115).toFixed(1)}">${n}</text>`).join('')}</svg>`}

// ---- Ortssuche ----
let liste=null;const ladeListe=async()=>liste??=(await(await fetch('ortsliste.json')).json()).map(x=>[...x,klein(x[1])]);
const klein=t=>t.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// „49.8612, 8.3210“ oder ein langer Kartenlink
function koordinaten(t){const m=t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||t.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)\+?(-?\d+\.\d+)/)||t.trim().match(/^\(?(-?\d{1,2}[.,]\d+)\s*°?\s*N?\s*[,;\s]\s*(-?\d{1,3}[.,]\d+)\s*°?\s*[OE]?\)?$/);return m&&[+m[1].replace(',','.'),+m[2].replace(',','.')]}
async function suche(t){const ziel=$('eTreffer');if(!ziel)return;text=t;const q=klein(t.trim()),k=koordinaten(t);
 if(k){ziel.innerHTML=App.imRahmen(...k)?`<button type="button" class="treffer" data-lat="${k[0]}" data-lon="${k[1]}" data-name="Eigene Koordinaten"><b>Diese Stelle verwenden</b><small>${komma(k[0],4)}° N, ${komma(Math.abs(k[1]),4)}° ${k[1]<0?'W':'O'}</small></button>`:'<p>Diese Stelle liegt außerhalb des Bereichs, für den die App zuverlässig rechnet.</p>';return}
 if(/^https?:|goo\.gl/.test(t.trim())){ziel.innerHTML='<p>Aus diesem Link kann die App keine Stelle lesen. Kopiere bitte die beiden Zahlen, die Google Maps beim langen Drücken anzeigt.</p>';return}
 if(q.length<2){ziel.innerHTML='';return}
 if(!liste){ziel.innerHTML='<p>Ortsverzeichnis wird geladen …</p>';try{await ladeListe()}catch{ziel.innerHTML='<p>Das Ortsverzeichnis lässt sich gerade nicht laden. Füge stattdessen Koordinaten ein.</p>';return}if(text!==t)return}
 const worte=q.split(/[\s,]+/).filter(Boolean),l=[],da=new Set();
 for(const x of liste){const rang=worte.every(w=>/^\d/.test(w)?x[0].startsWith(w):x[5].includes(w));if(!rang)continue;const n=worte.filter(w=>!/^\d/.test(w)).join(' '),key=/\d/.test(q)?x[0]+x[1]:x[1]+x[4]+Math.round(x[2]*4)+Math.round(x[3]*4);if(da.has(key))continue;da.add(key);l.push([n&&x[5]===n?0:x[5].startsWith(n)?1:2,x])}
 l.sort((a,b)=>a[0]-b[0]||a[1][1].length-b[1][1].length);
 if($('eTreffer')===ziel)ziel.innerHTML=l.slice(0,8).map(([,x])=>`<button type="button" class="treffer" data-lat="${x[2]}" data-lon="${x[3]}" data-name="${esc(x[0]+' '+x[1])}" data-kurz="${esc(x[1])}"><b>${esc(x[1])}</b><small>${esc(x[0])}${x[4]==='DE'?'':', '+{AT:'Österreich',CH:'Schweiz',LU:'Luxemburg'}[x[4]]}</small></button>`).join('')||'<p>Nichts gefunden. Probiere die Postleitzahl oder füge Koordinaten ein.</p>'}

// Standort des Geräts. Der Name kommt vom nächsten Ort im Verzeichnis, falls einer in der Nähe liegt.
// Fehlernummern wie beim Browser, 4 = außerhalb des Bereichs. Der zweite Text passt nur zur Suche in der Einrichtung.
const GPSFEHLER={1:['Der Standort ist für diese Seite gesperrt. Erlaube ihn in den Einstellungen des Browsers.','Oder suche unten nach dem Ort.'],2:['Dein Gerät findet den Standort gerade nicht. Ist die Ortung eingeschaltet?','Du kannst auch unten nach dem Ort suchen.'],3:['Die Ortung hat zu lange gedauert. Versuche es noch einmal.','Oder suche unten nach dem Ort.'],4:['Dein Standort liegt außerhalb von Europa. Dafür rechnet die App nicht zuverlässig.','']};
const gpsFehler=x=>GPSFEHLER[x?.code]||GPSFEHLER[2];
const kmZwischen=(a,b)=>Math.hypot(a.lat-b.lat,(a.lon-b.lon)*Math.cos(b.lat*RAD))*111;
async function ortung(){if(!navigator.geolocation)throw{code:2};
 const{coords:c}=await new Promise((ja,nein)=>navigator.geolocation.getCurrentPosition(ja,nein,{enableHighAccuracy:true,timeout:20000,maximumAge:60000})),hier={lat:+c.latitude.toFixed(5),lon:+c.longitude.toFixed(5)};
 if(!App.imRahmen(hier.lat,hier.lon))throw{code:4};
 let nah=null;try{for(const x of await ladeListe()){const w=kmZwischen({lat:x[2],lon:x[3]},hier);if(!nah||w<nah.w-.01||w<nah.w+.01&&x[1].length<nah.x[1].length)nah={w,x}}}catch{}
 const name=nah&&nah.w<15?nah.x[1]:'';return{...hier,streuung:(c.accuracy||0)/1000,name:name?'Standort bei '+name:'Mein Standort',kurz:name||'Mein Standort'}}
async function gps(){const d=e,melde=t=>{const x=$('eGpsStand');if(x&&e===d)x.textContent=t},knopf=$('eGps');knopf.disabled=true;melde('Standort wird gesucht …');
 try{const lage=await ortung();if(e!==d||!dlg.open||SCHRITTE[s]!=='wo')return;nimmLage(lage)}
 catch(x){melde(gpsFehler(x).join(' ').trim())}finally{knopf.disabled=false}}
function nimmLage(d){if(e.schnell){nimmJetzt(d);return}e.lat=+d.lat;e.lon=+d.lon;e.ort=d.name;if(!e.name||e.name===e.auto){e.name=e.auto=d.kurz||''}text='';sichern();male()}

// ---- Schnellauswahl oben beim Ortsnamen ----
const wahl=$('ortswahl');let suchlauf=0;
const SYMBOL={ort:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',gps:'<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/>',neu:'<path d="M12 5v14M5 12h14"/>'};
const zeile=(attr,symbol,titel,klein)=>`<button type="button" ${attr}><svg viewBox="0 0 24 24" aria-hidden="true">${SYMBOL[symbol]}</svg><span><b>${esc(titel)}</b>${klein?`<small>${esc(klein)}</small>`:''}</span></button>`;
function maleWahl(){const l=Object.values(App.orte());
 $('oListe').innerHTML=(l.length?`<div class="punkte" role="group" aria-label="Gespeicherte Orte">${l.map(p=>zeile(`data-ort="${esc(p.id)}" aria-pressed="${p.id===platz.id}"`,'ort',p.name,p.bis?'nur bis '+datum(p.bis):'')).join('')}</div>`:'')
  +`<div class="punkte">${zeile('id="oGps"','gps','Aktuellen Standort nutzen',l.length?'Gilt drei Tage, mit fast freier Sicht ringsum':'Mit fast freier Sicht ringsum')}${zeile('id="oNeu"','neu','Einen neuen Ort einrichten','')}</div>`}
$('ortKnopf').onclick=()=>{maleWahl();$('oStand').textContent='';wahl.showModal();wahl.querySelector('.rolle').scrollTop=0};
$('oZu').onclick=()=>wahl.close();
wahl.addEventListener('close',()=>{suchlauf++});
wahl.onclick=x=>{if(x.target===wahl){wahl.close();return}
 const b=x.target.closest('#oListe button');if(!b)return;
 if(b.dataset.ort){wahl.close();App.waehleOrt(b.dataset.ort);melde('')}
 else if(b.id==='oGps')nutzeStandort(b);
 else if(b.dataset.ja)antwort.ja(b.dataset.ja);
 else if(b.id==='oNein')antwort.nein();
 // Eine angefangene Einrichtung nicht überschreiben, sie steht dort zum Fortsetzen in der Liste
 else{wahl.close();App.ansicht('einrichten','oben');Geraete.bereich('orte');if(!merken.lies('entwurfOrt'))$('ortNeu').click()}};
// Erkennt die Ortung gespeicherte Orte, fragt die App, ob man dort ist. Von selbst nimmt sie keinen, denn eine Dachkante passt nur wenige Meter weit.
// Ist die gespeicherte Lage grob (aus der Ortssuche oder bis Version 2.0 geortet) oder die Ortung ungenau, sucht sie in größerem Umkreis.
const AM_ORT=.05,HOECHSTENS=1;// km
const grob=p=>[p.lat,p.lon].every(x=>Math.abs(x-+x.toFixed(3))<1e-9);
let antwort=null;
async function nutzeStandort(knopf){const lauf=++suchlauf;knopf.disabled=true;$('oStand').textContent='Standort wird gesucht …';
 try{const lage=await ortung();if(lauf!==suchlauf)return;
  const l=Object.values(App.orte()),schnell=schnellOrt(),umkreis=p=>grob(p)?HOECHSTENS:Math.min(HOECHSTENS,Math.max(AM_ORT,lage.streuung));
  const nah=l.filter(p=>p.id!==schnell).map(p=>({p,km:kmZwischen(p,lage)})).filter(x=>x.km<umkreis(x.p)).sort((a,b)=>a.km-b.km).slice(0,3).map(x=>x.p);
  const nimm=(p,neu)=>{wahl.close();if(neu)App.speichereOrt(p);App.waehleOrt(p.id);melde('')};
  antwort={ja(id){const p=App.orte()[id];if(!p)return;const genauer=grob(p)&&lage.streuung<=AM_ORT;nimm({...p,...(genauer?{lat:lage.lat,lon:lage.lon}:{}),...(p.bis?{bis:Math.max(p.bis,Date.now()+3*TAG)}:{})},genauer||!!p.bis)},
   nein:()=>nimm(angenommen(l.length?jetztId():'ort-'+Date.now().toString(36),lage,l.length?3:0),true)};
  if(!nah.length){antwort.nein();return}
  $('oStand').textContent='';$('oListe').innerHTML=`<p id="oFrage">Bist du gerade hier?</p><div class="punkte" role="group" aria-labelledby="oFrage">${nah.map(p=>zeile(`data-ja="${esc(p.id)}"`,'ort','Ja, bei „'+p.name+'“','Mit deinen Hindernissen von dort')).join('')}${zeile('id="oNein"','gps','Nein, ich bin woanders','Gilt drei Tage, mit fast freier Sicht ringsum')}</div>`;$('oListe').querySelector('[data-ja]').focus()}
 catch(x){if(lauf===suchlauf)$('oStand').textContent=gpsFehler(x)[0]}finally{knopf.disabled=false}}

// ---- Abgefahrene Dachkante ----
const HOCH=60;// Grad bis zum oberen Rand des Streifens
function konturSeite(){const k=glaette(e.kontur).k,y=h=>(100-Math.min(HOCH,h)/HOCH*92).toFixed(1),offen=HIMMELSRICHTUNGEN.filter((_,i)=>!e.selbst[i]);
 return`<svg class="streifen" viewBox="0 0 360 122" role="img" aria-label="Abgefahrene Dachkante von Norden über Osten, Süden und Westen bis Norden"><rect width="360" height="100" fill="var(--himmel2)"/><polygon points="0,100 ${k.map((h,j)=>(j*STUFE)+','+y(h)).join(' ')} 360,${y(k[0])} 360,100" fill="var(--boden)"/><polyline points="${k.map((h,j)=>(j*STUFE)+','+y(h)).join(' ')} 360,${y(k[0])}" fill="none" stroke="var(--akzent)" stroke-width="2"/>${['N','O','S','W','N'].map((n,i)=>`<text x="${[7,90,180,270,353][i]}" y="117">${n}</text>`).join('')}</svg>
  ${offen.length?`<p class="hinweis">Noch nicht abgefahren: ${offen.join(', ')}. Dort gilt weiter die geschätzte Höhe.</p>`:''}
  <div class="wahl"><button type="button" class="kamera" data-abfahren="1">${offen.length?'Rest abfahren':'Stelle nachbessern'}</button></div><p class="klein kamera">Beim Nachbessern ändert sich nur, was du noch einmal abfährst.</p>
  <h3>Himmelsrichtung</h3><p>Steht ein Haus an der falschen Stelle, lag der Kompass daneben. Dann dreh alles ein Stück.</p><div class="wahl"><button type="button" data-drehen="-3">3° nach links</button><button type="button" data-drehen="3">3° nach rechts</button></div>`}
// Nach rechts heißt wie am Himmel: im Uhrzeigersinn, von Norden nach Osten
function dreheKontur(g){const n=g/STUFE;e.kontur=e.kontur.map((_,j)=>e.kontur[(j-n+PUNKTE)%PUNKTE]);e.h=hoehenAus(e.kontur);const r=dlg.querySelector('.rolle'),y=r.scrollTop;sichern();male();r.scrollTop=y}
async function fahreAb(){const d=e,r=await Abfahren.starte({ort:{lat:d.lat,lon:d.lon},sichtbar:d.kontur,foto:i=>!bilder[i]&&!d.fotos[i]||!!d.nebenbei?.[i]});if(!r||e!==d||!dlg.open)return;
 const echt=umriss;umriss={h:d.h,kontur:d.kontur};const k=fuelleKontur(r.kontur,horizont);umriss=echt;if(!k)return;
 d.kontur=k;d.h=hoehenAus(k);for(let i=0;i<8;i++){const l=r.kontur.filter((_,j)=>imSektor(j,i));if(l.filter(x=>x!=null).length>=l.length*.7)d.selbst[i]=true}
 zurPruefung=false;s=SCHRITTE.indexOf('pruefen');sichern();male();for(const f of r.fotos)await nimmFoto(f.i,f.blob,f.auge,true)}

// ---- Eine Himmelsrichtung ----
// Zwei Knöpfe, weil Chrome ab Android 14 bei der Bildauswahl keine Kamera mehr anbietet. Erst capture öffnet sie.
function richtungsSeite(i){const b=bilder[i];return[HIMMELSRICHTUNGEN[i]+' ('+(i+1)+' von 8)',`${i===0&&!b?'<p>Stell dich dorthin, wo das Teleskop stehen soll, und nimm den Kompass deines Handys zu Hilfe. Für jede Richtung kannst du ein Foto machen oder die Höhe einfach schätzen.</p>':''}${e.kontur?'<p class="klein">Änderst du die Höhe, steht in dieser Richtung ein gerades Dach statt der abgefahrenen Kante.</p>':''}
 ${b?`<div class="foto" id="eFoto"><img src="${b.url}" alt="Foto Richtung ${HIMMELSRICHTUNGEN[i]}"><i class="auge"><span>Augenhöhe</span></i><i class="kante"><span>Oberkante</span></i></div><p class="klein">Tippe im Foto auf die Oberkante von Dach oder Baum. Die Höhe stellt sich dann von selbst ein.</p>`:'<p class="klein">Fürs Foto: Handy hochkant und gerade vor dir halten, nicht kippen, Zoom auf 1×.</p>'}
 <div class="wahl"><label class="knopf kamera${b?'':' haupt'}">${b?'Neu aufnehmen':'Foto aufnehmen'}<input type="file" id="eKamera" accept="image/*" capture="environment"></label><label class="knopf">${b?'Anderes auswählen':'Foto auswählen'}<input type="file" id="eDatei" accept="image/*"></label>${b?'<button type="button" data-fotoweg="1">Foto entfernen</button>':''}</div><p id="eStand" role="status"></p>
 <h3>Wie hoch reichen die Hindernisse?</h3><label class="hoehe"><input type="range" id="eHoehe" min="0" max="80" value="${e.h[i]}" aria-label="Höhe in Grad"><output id="eGrad">${e.h[i]}°</output></label>
 <div class="wahl">${[[5,'Freie Sicht'],[10,'1 Faust'],[20,'2 Fäuste'],[30,'3 Fäuste'],[45,'Sehr hoch']].map(x=>`<button type="button" data-hoehe="${x[0]}">${x[1]}</button>`).join('')}</div><p class="klein">Eine Faust am ausgestreckten Arm ist etwa 10° hoch. Gezählt wird ab Augenhöhe.</p>`]}
// Bildhöhe -> Winkel. Hauptkamera bei 1×: rund 25 mm Brennweite auf Kleinbild (43,3 mm Diagonale) bezogen, als Anteil der Bildhöhe.
const brenn=b=>25/43.27*Math.hypot(b.b||3,b.h||4)/(b.h||4);
const winkelAus=(b,oben,auge)=>{const f=brenn(b);return(Math.atan((.5-oben)/f)-Math.atan((.5-auge)/f))/RAD};
const lageAus=(b,h,auge)=>{const f=brenn(b),w=h*RAD+Math.atan((.5-auge)/f);return w>1.5?-9:.5-Math.tan(w)*f};
function linien(i){const b=bilder[i],f=$('eFoto');if(!b||!f)return;const img=f.querySelector('img'),setz=()=>{b.b=img.naturalWidth||b.b;b.h=img.naturalHeight||b.h;const y=lageAus(b,e.h[i],e.auge[i]);f.querySelector('.auge').style.top=e.auge[i]*100+'%';f.querySelector('.kante').style.top=Math.max(0,Math.min(1,y))*100+'%';f.querySelector('.kante span').textContent=y<0?'Oberkante, höher als das Bild':'Oberkante'};if(img.complete&&img.naturalWidth)setz();else img.onload=setz;img.onerror=()=>{delete bilder[i];if(SCHRITTE[s]===i){male();stand('Das gespeicherte Foto lässt sich gerade nicht anzeigen.')}}}
const stand=t=>{const x=$('eStand');if(x)x.textContent=t};
function setzHoehe(i,h){setzeRichtung(e,i,Math.max(0,Math.min(80,Math.round(h))));e.selbst[i]=true;const r=$('eHoehe');if(r){r.value=e.h[i];$('eGrad').textContent=e.h[i]+'°';linien(i)}}
// Verkleinern spart Speicher und entfernt die Metadaten samt Aufnahmeort
async function verkleinert(datei){const u=URL.createObjectURL(datei);try{const m=new Image;m.src=u;await m.decode();const k=Math.min(1,1280/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(m.naturalWidth*k);c.height=Math.round(m.naturalHeight*k);c.getContext('2d').drawImage(m,0,0,c.width,c.height);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));if(!blob)throw 0;return{blob,b:c.width,h:c.height}}finally{URL.revokeObjectURL(u)}}
async function nimmFoto(i,datei,auge=.5,nebenbei=false){const d=e;stand('Foto wird vorbereitet …');let k;try{k=await verkleinert(datei)}catch{stand('Dieses Bild lässt sich nicht öffnen. Probiere bitte ein JPG.');return}
 if(e!==d)return;const alt=d.fotos[i];bilder[i]={...k,url:URL.createObjectURL(k.blob)};delete d.fotos[i];d.auge[i]=auge;(d.nebenbei??={})[i]=nebenbei;if(SCHRITTE[s]===i)male();
 try{const id=await Fotos.neu(k.blob);if(e!==d||bilder[i]?.blob!==k.blob){Fotos.weg(id);return}d.fotos[i]=id;sichern();const benutzt=Object.values(App.orte()).some(p=>Object.values(p.fotos||{}).includes(alt));if(alt&&!benutzt)Fotos.weg(alt)}catch{if(SCHRITTE[s]===i)stand('Das Foto konnte nicht gespeichert werden. Du kannst es hier trotzdem benutzen.')}}

// ---- Bedienung ----
const EINGABE={eSuche:v=>suche(v),eName:v=>{e.name=v},eNotiz:v=>{e.notiz=v},eHoehe:v=>setzHoehe(SCHRITTE[s],+v)};
$('eInhalt').addEventListener('input',x=>EINGABE[x.target.id]?.(x.target.value));
$('eInhalt').addEventListener('change',x=>{if(['eKamera','eDatei'].includes(x.target.id)&&x.target.files[0])nimmFoto(SCHRITTE[s],x.target.files[0])});
$('eInhalt').onclick=x=>{const f=x.target.closest('#eFoto');if(f){const i=SCHRITTE[s],r=f.getBoundingClientRect();setzHoehe(i,winkelAus(bilder[i],(x.clientY-r.top)/r.height,e.auge[i]));return}
 const b=x.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.id==='eGps'){gps();return}
 if(d.lat){nimmLage(d);return}
 for(const k of['umgebung','himmel'])if(d[k]){e[k]=d[k];male()}
 if(d.behalten)e.behalten=d.behalten==='1',male();
 if(d.lampe!=null){e.lampe=d.lampe===''?null:d.lampe*45;male()}
 if(d.hoehe)setzHoehe(SCHRITTE[s],+d.hoehe);
 if(d.abfahren)fahreAb();
 if(d.drehen)dreheKontur(+d.drehen);
 if(d.vonhand){s=SCHRITTE.indexOf(0);sichern();male()}
 if(d.rundum){e.h.fill(5);e.kontur=null;e.selbst.fill(true);s=SCHRITTE.indexOf('pruefen');male()}
 if(d.zu){s=SCHRITTE.indexOf(+d.zu);zurPruefung=true;male()}
 if(d.fotoweg){const i=SCHRITTE[s],id=e.fotos[i];delete bilder[i];delete e.fotos[i];if(id&&!Object.values(App.orte()).some(p=>Object.values(p.fotos||{}).includes(id)))Fotos.weg(id);male()}};
let zurPruefung=false;
$('eZurueck').onclick=()=>{if(zurPruefung){zurPruefung=false;s=SCHRITTE.indexOf('pruefen')}else if(SCHRITTE[s]==='pruefen'&&e.kontur)s=SCHRITTE.indexOf('rundblick');else s--;male()};
$('eWeiter').onclick=()=>{const w=SCHRITTE[s];
 if(w==='umgebung'){const fehlt=[!e.name.trim()&&'einen Namen',!e.umgebung&&'was rundherum steht',!e.himmel&&'wie dunkel es ist'].filter(Boolean);if(fehlt.length){let m=$('eFehlt');if(!m){m=document.createElement('p');m.id='eFehlt';m.className='hinweis';m.setAttribute('role','alert');$('eInhalt').append(m)}m.textContent='Bitte gib noch an: '+fehlt.join(', ')+'.';return}}
 if(w!=='fertig'){if(zurPruefung){zurPruefung=false;s=SCHRITTE.indexOf('pruefen')}else if(w==='rundblick')s=SCHRITTE.indexOf('pruefen');else s++;sichern();male();return}
 const{neu,behalten,schritt,auto,bis,...rest}=e,p=App.lesePlatz(e.id,{...rest,name:e.name.trim(),geschaetzt:!e.selbst.every(Boolean),...(behalten?{}:{bis:bis||Date.now()+3*TAG})});if(!p){stand('Es fehlt noch eine Angabe.');return}
 const alt=App.orte()[p.id],ok=App.speichereOrt(p);
 for(const id of Object.values(alt?.fotos||{}))if(!Object.values(p.fotos).includes(id))Fotos.weg(id);
 merken.setz('entwurfOrt',null);App.waehleOrt(p.id);schluss();App.rolle(0);melde(ok?'„'+p.name+'“ ist gespeichert und ausgewählt.':'„'+p.name+'“ ist ausgewählt, ließ sich aber nicht speichern. Der Ort gilt nur, bis du die App schließt.')};
// Orte „nur für drei Tage“ nach Ablauf entfernen
function raeumeAuf(){for(const p of Object.values(App.orte()))if(p.bis&&p.bis<Date.now()&&!(dlg.open&&e.id===p.id))entferne(p)}
raeumeAuf();setInterval(raeumeAuf,10*MIN);
App.beiAnsicht.einrichten=zeige;window.Orte={zeige,willkommen};zeige();
}

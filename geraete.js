// Ausrüstung bearbeiten: Liste und Formular
{
const $=i=>document.getElementById(i),{esc,merken}=App,dlg=$('geraet');let weg=false;
const ART={okulare:'Okular',barlows:'Barlow',filter:'Filter',teleskope:'Teleskop',sonnenteleskope:'Sonnenteleskop',fern:'Fernglas',sucher:'Sucher',sonst:'Sonstiges'};
const UEBER={teleskope:'Teleskop',sonnenteleskope:'Sonnenteleskop',okulare:'Okulare',barlows:'Barlow-Linsen',filter:'Filter',sucher:'Sucher',fern:'Ferngläser',sonst:'Sonstiges'};
function beschreibe(k,x){const t=teleskop();switch(k){
 case'teleskope':return[x.name||TELESKOPTYP[x.typ],`${TELESKOPTYP[x.typ]}, ${zahl(x.d)} mm Öffnung, ${zahl(x.f)} mm Brennweite, f/${zahl(x.f/x.d)}`];
 case'sonnenteleskope':return[x.name||'Sonnenteleskop '+zahl(x.d)+' mm',`${SONNENTELESKOP[x.art][0]}, ${zahl(x.d)} mm Öffnung, ${zahl(x.f)} mm Brennweite. Zählt nur in der Tagansicht`];
 case'okulare':{const l=wege(t,{okulare:[x],barlows:[]}),v=l.map(w=>Math.round(w.v)),b=geraet.barlows.map(b=>Math.round(t.f/x.mm*b.faktor)+'× mit '+zahl(b.faktor)+'×-Barlow'+(t.f/x.mm*b.faktor>Math.min(2*t.d,300)?' (meist zu viel)':''));return[x.bau==='Zoom'?'Zoomokular '+zahl(x.mm)+' bis '+zahl(x.bis??x.mm)+' mm':zahl(x.mm)+' mm '+BAUART[x.bau][0],[v.length>1?v[0]+'× bis '+v.at(-1)+'×':v[0]+'×',...b].join(', ')+(t.d/v[0]>7.5?'. Ein Teil des Lichts geht am Auge vorbei':'')]}
 case'barlows':return[zahl(x.faktor)+'×-Barlow','vervielfacht die Vergrößerung jedes Okulars'];
 case'filter':return[x.art==='farbe'?(x.farbe?'Farbfilter '+FARBEN[x.farbe]:'Farbfilter'):FILTERART[x.art],x.art==='farbe'&&!x.farbe?'Farbe noch offen, bitte unter „Ändern“ wählen':x.art==='sonne'?'sitzt vorne vor dem Teleskop, nur für die Sonne':''];
 case'sucher':return[sucherName(x),SUCHERART[x.art][2]?SUCHERART[x.art][0]+(x.art==='gerade'?', Bild auf dem Kopf':'')+(x.feld?', '+zahl(x.feld)+'° Gesichtsfeld':''):'zum Anpeilen mit bloßem Auge'];
 case'fern':return['Fernglas '+zahl(x.v)+'×'+zahl(x.d),''];default:return[x.name,'nur notiert, ohne Einfluss auf die Tipps']}}
const BEISPIEL={teleskop:'Das Teleskop ist noch ein Beispiel. Trage deines über „Ändern“ ein, dann passen die Tipps.',alles:'Das ist noch eine Beispielausrüstung. Trage dein Teleskop über „Ändern“ und deine Okulare über „Ausrüstung hinzufügen“ ein, dann passen die Tipps.',okulare:'Die Okulare sind noch ein Beispiel. Sobald du dein erstes eigenes hinzufügst, verschwinden sie.'};
function zeige(){$('geraetBeispiel').textContent=BEISPIEL[geraet.beispiel]||'';$('geraete').innerHTML=Object.keys(UEBER).filter(k=>geraet[k].length||k==='okulare').map(k=>`<h2>${UEBER[k]}</h2>${geraet[k].map(x=>{const[n,t]=beschreibe(k,x),aktiv=k==='teleskope'&&x.id===teleskop().id;return`<div class="geraet"><span><b>${esc(n)}</b>${t?`<small>${esc(t)}</small>`:''}${k==='teleskope'&&geraet.teleskope.length>1?`<button type="button" class="nutze" data-nutze="${esc(x.id)}" aria-pressed="${aktiv}">${aktiv?'Wird benutzt':'Dieses benutzen'}</button>`:''}</span><span class="tun"><button type="button" data-k="${k}" data-id="${esc(x.id)}" aria-label="${esc(n)} ändern">Ändern</button></span></div>`}).join('')||'<p>Noch kein Okular eingetragen.</p>'}`).join('')}
$('geraete').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{k,id,nutze}=b.dataset;
 if(nutze){geraet.aktiv=nutze;sichern('Gerechnet wird jetzt mit „'+beschreibe('teleskope',teleskop())[0]+'“.')}
 if(id)oeffne(k,geraet[k].find(x=>x.id===id));};
$('geraetNeu').onclick=()=>oeffne('okulare');
function sichern(text){if(!geraet.teleskope.some(t=>t.id===geraet.aktiv))geraet.aktiv=geraet.teleskope[0].id;berechneOkulare();const ok=merken.setz('ausruestung',geraet);zeige();App.auffrischen();$('geraetMeldung').textContent=text+(ok?'':' Das Speichern hat aber nicht geklappt.')}

// ---- Formular ----
let f=null;
function oeffne(k,x){f={k,alt:x||null,w:x?{...x}:vorgabe(k)};male();weg=false;$('gWeg').textContent='Entfernen';$('gWeg').hidden=!x||k==='teleskope'&&geraet.teleskope.length<2;if(!dlg.open)dlg.showModal()}
const vorgabe=k=>({okulare:{bau:'Plössl',feld:50},barlows:{},filter:{art:'uhc',farbe:null},teleskope:{typ:'dobson'},sonnenteleskope:{art:'ha'},fern:{},sucher:{art:'gerade',v:8,d:50},sonst:{}})[k];
const feld=(n,label,einheit='',platz='')=>`<label class="feld">${label}<span class="mass"><input type="text" id="g_${n}" inputmode="${n==='name'?'text':'decimal'}" maxlength="60" value="${esc(typeof f.w[n]==='number'?zahl(f.w[n],2):f.w[n]??'')}" placeholder="${platz}" autocomplete="off">${einheit}</span></label>`;
const auswahl=(n,label,l)=>`<p class="feld">${label}</p><div class="wahl" role="group" aria-label="${label}">${l.map(([k,t])=>`<button type="button" data-n="${n}" data-w="${k}" aria-pressed="${f.w[n]===k}">${esc(t)}</button>`).join('')}</div>`;
function male(){const{k,w,alt}=f;$('gTitel').textContent=alt?ART[k]+' ändern':'Was möchtest du hinzufügen?';$('gSpeichern').textContent=alt?'Speichern':'Hinzufügen';
 const felder={okulare:()=>auswahl('bau','Bauart',Object.keys(BAUART).map(b=>[b,b==='Andere'?'Andere oder unbekannt':b]))+(w.bau==='Zoom'?feld('mm','Kürzeste Brennweite','mm','8')+feld('bis','Längste Brennweite','mm','24'):feld('mm','Brennweite','mm','zum Beispiel 32'))+feld('feld','Eigengesichtsfeld','Grad','50')+'<p class="klein">Die Brennweite steht auf dem Okular. Das Gesichtsfeld steht oft in der Produktbeschreibung. Wenn du es nicht kennst, lass den Wert stehen.</p>',
  barlows:()=>feld('faktor','Faktor','×','zum Beispiel 2'),
  filter:()=>auswahl('art','Art',Object.entries(FILTERART))+(w.art==='farbe'?auswahl('farbe','Farbe',Object.entries(FARBEN))+'<p class="klein">Manchmal steht nur eine Nummer darauf: 8 und 12 sind Gelb, 21 ist Orange, 23A und 25 sind Rot, 56 und 58 sind Grün, 80A und 82A sind Hellblau, 38A ist Dunkelblau, 47 ist Violett.</p>':w.art==='sonne'?'<p class="hinweis">Gemeint ist ein Filter, der vorne die ganze Öffnung deines Teleskops abdeckt und zum Durchschauen gemacht ist (bei Folie: OD 5). Fotofolie mit OD 3,8 und kleine Sonnenfilter zum Einschrauben ins Okular schützen deine Augen nicht. Benutze sie nie.</p>':''),
  teleskope:()=>feld('name','Name','','kannst du frei lassen')+auswahl('typ','Bauart',Object.entries(TELESKOPTYP))+feld('d','Öffnung','mm','200')+feld('f','Brennweite','mm','1200'),
  sonnenteleskope:()=>feld('name','Name','','kannst du frei lassen')+auswahl('art','Art',Object.entries(SONNENTELESKOP).map(([a,b])=>[a,b[0]]))+`<p class="klein">${SONNENTELESKOP[w.art][0]} ${SONNENTELESKOP[w.art][1].replace(/^vor/,'ist vor')}.</p>`+feld('d','Öffnung','mm','40')+feld('f','Brennweite','mm','400')+'<p class="hinweis">Gemeint ist ein Teleskop, das nur für die Sonne gebaut ist und den Filter eingebaut hat. Für ein normales Teleskop mit Filter vor der Öffnung wähle oben „Filter“ und dann „Sonnenfilter für die Öffnung“.</p>',
  fern:()=>feld('v','Vergrößerung','×','10')+feld('d','Öffnung','mm','50')+'<p class="klein">Bei 10×50 ist 10 die Vergrößerung und 50 die Öffnung.</p>',sucher:()=>auswahl('art','Art',Object.entries(SUCHERART).map(([a,b])=>[a,b[0]]))+(SUCHERART[w.art][2]?feld('v','Vergrößerung','×','8')+feld('d','Öffnung','mm','50')+feld('feld','Gesichtsfeld, falls bekannt','Grad','6')+'<p class="klein">Bei 8×50 ist 8 die Vergrößerung und 50 die Öffnung. Beim geraden Einblick schaust du in Richtung des Himmels, und das Bild steht auf dem Kopf. Beim Winkelsucher schaust du von der Seite hinein.</p>':'<p class="klein">Damit peilst du mit bloßem Auge. Die Aufsuchkarte nutzt dann nur helle Sterne.</p>'),sonst:()=>feld('name','Bezeichnung','','zum Beispiel Rotlichtlampe')};
 $('gInhalt').innerHTML=(alt?'':`<div class="wahl" role="group" aria-label="Art">${Object.entries(ART).map(([a,t])=>`<button type="button" data-art="${a}" aria-pressed="${a===k}">${t}</button>`).join('')}</div>`)+felder[k]()+'<p id="gVorschau" class="hinweis" role="status"></p><p id="gFehler" class="hinweis" role="alert"></p>';vorschau()}
const wert=v=>typeof v==='number'?v:/^\s*\d+([.,]\d+)?\s*$/.test(v??'')?+String(v).replace(',','.'):NaN;
function vorschau(){const p=$('gVorschau'),t=teleskop(),mm=wert(f.w.mm),fe=wert(f.w.feld);p.textContent='';if(f.k==='okulare'&&mm>=1&&mm<=80&&f.w.bau!=='Zoom'){const v=t.f/mm;p.textContent='An deinem '+teleskopName()+' ergibt das '+Math.round(v)+'×'+(fe>=20?' mit '+Math.round(fe/v*60)+' Bogenminuten Bildfeld. Der Vollmond ist rund 30 Bogenminuten groß.':'.')}
 const d=wert(f.w.d),br=wert(f.w.f);if(['teleskope','sonnenteleskope'].includes(f.k)&&d&&br)p.textContent='Öffnungsverhältnis f/'+zahl(br/d)+', '+zahl(d/25.4)+' Zoll'}
$('gInhalt').addEventListener('input',e=>{const n=e.target.id.slice(2);f.w[n]=e.target.value;$('gFehler').textContent='';vorschau()});
$('gInhalt').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{art,n,w}=b.dataset;if(art){f={k:art,alt:null,w:vorgabe(art)};male()}else if(n){const alt=f.w.bau;f.w[n]=w;if(n==='bau'&&(f.w.feld===''||f.w.feld==null||wert(f.w.feld)===BAUART[alt]?.[1]))f.w.feld=BAUART[w][1];const y=dlg.querySelector('.rolle').scrollTop;male();dlg.querySelector('.rolle').scrollTop=y}};
const GRENZEN={okulare:{mm:[1,80,'Brennweite'],feld:[20,120,'Gesichtsfeld']},barlows:{faktor:[.3,6,'Faktor']},teleskope:{d:[30,1000,'Öffnung'],f:[100,10000,'Brennweite']},sonnenteleskope:{d:[30,300,'Öffnung'],f:[100,3000,'Brennweite']},fern:{v:[2,40,'Vergrößerung'],d:[15,150,'Öffnung']},sucher:{v:[2,20,'Vergrößerung'],d:[15,100,'Öffnung'],feld:[1,15,'Gesichtsfeld']},filter:{},sonst:{}};
$('gSpeichern').onclick=()=>{const{k,alt}=f,x={...f.w},fehler=t=>$('gFehler').textContent=t,g={...(k==='sucher'&&!SUCHERART[x.art][2]?{}:GRENZEN[k]),...(x.bau==='Zoom'?{bis:[1,80,'längste Brennweite']}:{})};
 if(k==='sucher'){if(!SUCHERART[x.art][2]){delete x.v;delete x.d;delete x.feld}else if(!String(x.feld??'').trim()){delete x.feld;delete g.feld}}
 for(const[n,[a,b,t]]of Object.entries(g)){const v=wert(x[n]);if(!(v>=a&&v<=b))return fehler(`Bitte gib einen Wert zwischen ${zahl(a)} und ${zahl(b)} ein: ${t}.`);x[n]=v}
 if(k==='okulare'){if(x.bau!=='Zoom')delete x.bis;else if(x.bis<x.mm)[x.mm,x.bis]=[x.bis,x.mm]}
 if(k==='sonst'&&!String(x.name||'').trim())return fehler('Bitte gib eine Bezeichnung ein.');if(x.name!=null)x.name=String(x.name).trim();if(k==='teleskope'||k==='sonnenteleskope')x.name||='';if(k==='sonnenteleskope'&&!alt)geraet.aktivSonne=x.id='s'+Date.now().toString(36);if(k==='filter'&&x.art!=='farbe')x.farbe=null;
 x.id=alt?.id||x.id||k[0]+Date.now().toString(36);
 // Eigene Angaben ersetzen das Beispiel
 const bsp=geraet.beispiel;if(k==='okulare'&&['alles','okulare'].includes(bsp))geraet={...geraet,okulare:alt?geraet.okulare:[],beispiel:bsp==='alles'?'teleskop':null};else if(k==='teleskope'&&['alles','teleskop'].includes(bsp))geraet={...geraet,...(alt?{}:{teleskope:[],aktiv:x.id}),beispiel:bsp==='alles'?'okulare':null}
 geraet={...geraet,[k]:alt?geraet[k].map(q=>q.id===alt.id?x:q):[...geraet[k],x]};if(k==='okulare')geraet.okulare.sort((a,b)=>b.mm-a.mm);
 dlg.close();sichern(beschreibe(k,x)[0]+(alt?' ist geändert.':' ist hinzugefügt.')+(k==='teleskope'&&!alt&&geraet.teleskope.length>1?' Tippe auf „Dieses benutzen“, um damit zu rechnen.':k==='sonnenteleskope'?' Die Tipps in der Tagansicht sind angepasst.':k==='sucher'?' Die Aufsuchkarten sind angepasst.':' Die Tipps in den Infoboxen sind angepasst.'))};
$('gWeg').onclick=()=>{if(!weg){weg=true;$('gWeg').textContent='Wirklich entfernen?';return}const{k,alt}=f,n=beschreibe(k,alt)[0];geraet[k]=geraet[k].filter(x=>x.id!==alt.id);dlg.close();sichern(n+' ist entfernt.')};
$('gZu').onclick=()=>dlg.close();

// ---- Bereiche unter „Einrichten“ ----
// „liste“ ist die Übersicht, alles andere sind Seiten, die von dort aus aufgehen
const BEREICHE=['liste','orte','geraete','sicherung','startbild','hilfe','neues','ueber'];let offen='liste',listeRoll=0;
function bereich(b){if(!BEREICHE.includes(b))b='liste';const vorher=offen;if(vorher==='liste'&&b!=='liste')listeRoll=document.documentElement.scrollTop||document.body.scrollTop;
 offen=b;for(const x of BEREICHE)$('b_'+x).hidden=x!==b;if(b==='liste')uebersicht();if(b!==vorher)App.rolle(b==='liste'?listeRoll:0)}
// Die Übersicht zeigt, was gerade eingestellt ist
function uebersicht(){const n=geraet.okulare.length,b=geraet.beispiel,l=[];if(!['alles','teleskop'].includes(b))l.push(beschreibe('teleskope',teleskop())[0]);if(!['alles','okulare'].includes(b))l.push(n===1?'1 Okular':n+' Okulare');
 $('uGeraete').textContent=l.join(', ')||'Noch nichts eingetragen';$('uOrt').textContent=(Object.keys(App.orte()).length?platz.name:'Noch kein Ort gewählt')+(merken.lies('entwurfOrt')?', eine Einrichtung ist offen':'');$('uVersion').textContent=document.querySelector('#neues summary b').textContent}
$('vEinrichten').addEventListener('click',e=>{const b=e.target.closest('[data-bereich]')?.dataset.bereich;if(!b)return;const von=offen;bereich(b);
 (b==='liste'?document.querySelector(`#b_liste [data-bereich=${von}]`):$('b_'+b).querySelector('.hoch'))?.focus({preventScroll:true})});
// Ein Tipp auf „Einrichten“ in der Leiste führt immer zur Übersicht
$('tabs').addEventListener('click',e=>{if(e.target.closest('[data-a=einrichten]')){bereich('liste');App.rolle(0)}});
window.Geraete={bereich,uebersicht,offen:()=>offen,oeffne(neu,werte){document.getElementById('infobox').close();App.ansicht('einrichten','oben');bereich('geraete');if(neu){oeffne(neu);if(werte){Object.assign(f.w,werte);male()}}},nutzeSonne(id){geraet.aktivSonne=id;sichern('')},erststart};

// ---- Beim ersten Öffnen: Teleskop auswählen ----
const MODELLE=[['Dobson, 6 Zoll','dobson',150,1200],['Dobson, 8 Zoll','dobson',200,1200],['Dobson, 10 Zoll','dobson',250,1250],['Newton 130/650','newton',130,650],['Newton 114/900','newton',114,900],['Refraktor 70/700','refraktor',70,700],['Maksutov 127/1500','maksutov',127,1500]],erst=$('erstGeraet');
function erststart(){$('erstListe').innerHTML=MODELLE.map(([n,,d,br],i)=>`<button type="button" class="treffer" data-i="${i}"><b>${n}</b><small>${d} mm, f = ${br} mm</small></button>`).join('')+'<button type="button" class="treffer" data-i="eigen"><b>Ein anderes Teleskop</b><small>Werte eingeben</small></button>';erst.showModal()}
$('erstListe').onclick=e=>{const i=e.target.closest('button')?.dataset.i;if(!i)return;erst.close();if(i==='eigen'){Geraete.oeffne('teleskope');return}
 const[,typ,d,br]=MODELLE[i];geraet={...geraet,beispiel:'okulare',aktiv:'t1',teleskope:[{id:'t1',name:'',typ,d,f:br}]};sichern('Dein Teleskop ist eingetragen.')};
$('erstZu').onclick=$('erstSpaeter').onclick=()=>erst.close();
const nimm=x=>{const g=lesAusruestung(x);if(g){geraet=g;berechneOkulare();merken.setz('ausruestung',g);zeige()}};
nimm(merken.lies('ausruestung'));zeige();bereich('liste');
}

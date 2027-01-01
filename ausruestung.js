// Ausrüstung: Startbestand, daraus berechnete Vergrößerungen und Tipps für die Infoboxen. Bearbeitet wird sie in geraete.js.
// Zum Start gilt ein verbreitetes Einsteigerteleskop mit zwei Okularen. beispiel: 'alles' | 'teleskop' | 'okulare' | null, was davon noch nicht ersetzt ist
const AUSRUESTUNG_START={beispiel:'alles',aktiv:'t1',teleskope:[{id:'t1',name:'',typ:'dobson',d:200,f:1200}],
 okulare:[{id:'o1',bau:'Plössl',mm:25,feld:50},{id:'o2',bau:'Plössl',mm:10,feld:50}],barlows:[],filter:[],fern:[],sucher:[],sonst:[],sonnenteleskope:[],aktivSonne:'',foto:[],objektive:[]};
const TELESKOPTYP={dobson:'Dobson',newton:'Newton',refraktor:'Refraktor',maksutov:'Maksutov',sc:'Schmidt-Cassegrain'};
// Sonnenteleskope haben den Filter fest eingebaut und zählen nur in der Tagansicht: [Name, was sie zeigen]
const SONNENTELESKOP={ha:['H-Alpha','zeigt Protuberanzen und Filamente'],weiss:['Weißlicht','zeigt Sonnenflecken'],kalzium:['Kalzium','vor allem für Kameras']};
// Kamerasensor: [Name, Breite und Höhe in mm]
const SENSOR={zoll:['1 Zoll',13.2,8.8],mft:['Micro Four Thirds',17.3,13],apsc:['APS-C',23.5,15.6],voll:['Vollformat',36,24]};
// Eine Fotoausrüstung besteht aus Optik, Sensor und Nachführung. art 'kamera' stellt man selbst ein, 'smart' folgt den Sternen und überlagert von allein.
// art 'handy' fotografiert durch das Okular am benutzten Teleskop, kb ist seine Brennweite umgerechnet auf Kleinbild, wie sie im Datenblatt steht.
// optik: 'objektive' (alle eingetragenen), 't:' und Kennung eines Teleskops oder 'fest' mit f und n. halt: 'stativ' | 'klein' | 'nach'. max: längste Belichtung in Sekunden
const FOTO_LEER={art:'kamera',name:'',optik:'objektive',sensor:'mft',halt:'stativ',nebel:'nein',ausloesen:'selbst'},seestar=(name,f,n,b,h,mp)=>['Seestar '+name,{...FOTO_LEER,art:'smart',name:'Seestar '+name,optik:'fest',f,n,sensor:'eigen',b,h,mp,halt:'nach',max:10,nebel:'ja'}];
// Vorlagen füllen nur das Formular aus. Seestar: Vergleich von ZWO, Sensorgröße aus Bildpunkten zu 2,9 µm
const VORLAGEN={kamera:['Kamera',FOTO_LEER],s50:seestar('S50',250,5,5.57,3.13,2.07),s30:seestar('S30',150,5,5.57,3.13,2.07),s50pro:seestar('S50 Pro',260,5.2,11.14,6.26,8.29),s30pro:seestar('S30 Pro',160,5.3,11.14,6.26,8.29),handy:['Handy',{...FOTO_LEER,art:'handy',optik:'okular',sensor:'voll',kb:25,mp:12}],anderes:['Anderes Modell',{...FOTO_LEER,art:'smart',optik:'fest',sensor:'eigen',halt:'nach'}]};
// Okulare -> [Name im Satz, übliches Eigengesichtsfeld, Knopf, Spanne, was auf dem Okular steht]. Zoomokulare haben bei der längsten Brennweite das kleinste Feld (ZOOMFELD).
const BAUART={'Plössl':['Plössl',50,'Plössl','50 bis 52°','PL'],'Ortho':['Ortho-Okular',43,'Ortho','40 bis 45°','Abbe'],'Kellner':['Kellner-Okular',40,'Kellner','40 bis 45°','K, MA'],'Huygens':['Huygens-Okular',35,'Huygens','30 bis 40°','H'],'Ramsden':['Ramsden-Okular',35,'Ramsden','30 bis 40°','R, SR'],
 'Planeten':['Planetenokular',58,'Planetenokular','58 bis 60°','Planetary, HR'],'Weitwinkel':['Weitwinkelokular',68,'Weitwinkel','60 bis 76°','WA, SWA'],'Ultraweitwinkel':['Ultraweitwinkelokular',82,'Ultraweitwinkel','80 bis 90°','UWA'],'Extremweitwinkel':['Extremweitwinkelokular',100,'Extremweitwinkel','über 90°','XWA'],
 'Zoom':['Zoomokular',60,'Zoom','zum Beispiel 8-24 mm',''],'Andere':['Okular',50,'Andere oder unbekannt','eigener Wert','']},ZOOMFELD=40;
const FILTERART={moonskyglow:'Moon & Skyglow',uhc:'UHC-Nebelfilter',oiii:'OIII-Nebelfilter',hbeta:'H-Beta-Filter',cls:'CLS-Filter',grau:'Mondfilter (grau)',pol:'Polarisationsfilter',sonne:'Sonnenfilter für die Öffnung',farbe:'Farbfilter'};
const FARBEN={gelb:'Gelb',orange:'Orange',rot:'Rot',gruen:'Grün',hellblau:'Hellblau',blau:'Dunkelblau',violett:'Violett'};
// Sucher: [Name, Lage des Bildes, vergrößert]
const SUCHERART={gerade:['Gerader Einblick','kopf',true],aufrecht:['Winkelsucher, Bild wie am Himmel','aufrecht',true],spiegel:['Winkelsucher, seitenverkehrt','spiegel',true],punkt:['Leuchtsucher (Punkt oder Ring)','aufrecht',false],telrad:['Telrad','aufrecht',false]};
const zahl=(x,n=1)=>String(+(+x).toFixed(n)).replace('.',',');
let geraet=structuredClone(AUSRUESTUNG_START),OKULAR={},WEGE=[];
const teleskop=()=>geraet.teleskope.find(t=>t.id===geraet.aktiv)||geraet.teleskope[0]||AUSRUESTUNG_START.teleskope[0];
const zoll=(t=teleskop())=>zahl(Math.round(t.d/25.4*2)/2),teleskopName=(t=teleskop())=>zoll(t)+'-Zoll-'+TELESKOPTYP[t.typ],mehrere=()=>geraet.teleskope.length>1;
// Zum Unterscheiden mehrerer Teleskope: der eigene Name, sonst Größe und Bauart, bei Verwechslung mit Brennweite
const telName=t=>t.name||teleskopName(t)+(geraet.teleskope.some(x=>x!==t&&x.id!==t.id&&!x.name&&teleskopName(x)===teleskopName(t))?', '+zahl(t.f)+' mm':'');
const anTeleskop=()=>mehrere()&&teleskop().name?'an „'+teleskop().name+'“':'an deinem '+teleskopName();
// Sucher und Sonnenfilter können zu einem bestimmten Teleskop gehören (tel = dessen Kennung)
const gehoertZu=x=>geraet.teleskope.find(t=>t.id===x.tel);
const okularName=(o,mm=o.mm)=>o.bau==='Zoom'?'Zoomokular bei '+zahl(mm)+' mm':zahl(mm)+'-mm-'+BAUART[o.bau][0];
// Beim Zoom schrumpft das Eigengesichtsfeld gleichmäßig zur längsten Brennweite hin
const okularFeld=(o,mm)=>o.feldBis&&o.bis>o.mm?o.feld+(o.feldBis-o.feld)*(mm-o.mm)/(o.bis-o.mm):o.feld;
// Alle Kombinationen aus Okular und Barlow: v = Vergrößerung, feld in Bogenminuten
function wege(t=teleskop(),g=geraet){return g.okulare.flatMap(o=>(o.bau==='Zoom'&&o.bis?[o.bis,(o.bis+o.mm)/2,o.mm]:[o.mm]).flatMap(mm=>[null,...g.barlows].map(b=>{const v=t.f/mm*(b?b.faktor:1);return{o,b,v,feld:okularFeld(o,mm)/v*60,name:okularName(o,mm)+(b?' mit '+zahl(b.faktor)+'×-Barlow':'')}})))}
const naechster=(l,ziel)=>l.reduce((a,w)=>{const k=Math.abs(Math.log(w.v/ziel))+(w.b?.12:0);return!a||k<a.k?{w,k}:a},null)?.w;
// Sucher am benutzten Teleskop, danach die ohne feste Zuordnung
const sucherDa=()=>[...geraet.sucher.filter(x=>gehoertZu(x)?.id===teleskop().id),...geraet.sucher.filter(x=>!gehoertZu(x))];
// Der Sucher für die Aufsuchkarte: der erste mit Vergrößerung, sonst der erste überhaupt. Mit Gesichtsfeld in Grad. grenze = schwächste Sterne, die sich als Zwischenstation eignen
function sucher(){const da=sucherDa(),s=da.find(x=>SUCHERART[x.art][2])||da[0]||{art:'gerade',v:8,d:50};return SUCHERART[s.art][2]?{...s,feld:s.feld||Math.min(9,44/s.v),grenze:s.d<40?5.6:6}:{...s,feld:9,grenze:4.4}}
const peiler=()=>sucherDa().find(x=>!SUCHERART[x.art][2]);// zum Anpeilen mit bloßem Auge
const sucherName=s=>SUCHERART[s.art][2]?'Sucher '+zahl(s.v)+'×'+zahl(s.d):SUCHERART[s.art][0];
const mal=w=>Math.round(w.v)+'×';
// Drei Stufen für die Objektliste: größter Überblick, mittel, hoch. Gerechnet nach Öffnung, Obergrenze wegen der Luft.
function okulareFuer(t){const alle=wege(t);let W=alle.filter(w=>w.v<=Math.min(2*t.d,300));if(!W.length)W=alle;const ohne=!W.length;if(ohne)W=wege(t,AUSRUESTUNG_START);
 const einfach=W.filter(w=>!w.b),hell=einfach.filter(w=>t.d/w.v<=7.5),klein=(hell.length?hell:einfach.length?einfach:W).reduce((a,w)=>w.feld>a.feld?w:a),mittel=naechster(W,t.d*.47),hoch=naechster(W,Math.min(t.d*.985,220)),satz=w=>Object.assign([Math.round(w.v),w.feld,w.name],{w});
 return{wege:W,klein:satz(klein),mittel:satz(mittel),hoch:satz(hoch),ohne}}
function berechneOkulare(){OKULAR=okulareFuer(teleskop());WEGE=OKULAR.wege}
// Empfohlene Vergrößerungen für die Texte, nur nach der Öffnung und auf Zehner gerundet (8 Zoll: 40, 100, 200). Welches eigene Okular passt, sagt werkzeug().
const EMPFOHLEN={klein:d=>Math.max(20,d*.2),mittel:d=>Math.min(150,d*.5),hoch:d=>Math.min(200,d)};
// Platzhalter in den Texten: {klein} {mittel} {hoch} als Zahl, zum Beispiel „bei etwa {hoch}-facher Vergrößerung“, und {zoeller}
const satz=t=>String(t).replace(/\{(klein|mittel|hoch)\}/g,(_,k)=>Math.round(EMPFOHLEN[k](teleskop().d)/10)*10).replace(/\{zoeller\}/g,zoll()+'-Zöller');
const spiegelt=(t=teleskop())=>['dobson','newton'].includes(t.typ);// Bild steht auf dem Kopf; sonst mit Zenitspiegel seitenverkehrt

const hatFilter=a=>geraet.filter.some(f=>f.art===a),hatFarbe=f=>geraet.filter.some(x=>x.art==='farbe'&&x.farbe===f);
// Ein Sonnenfilter zählt nur an dem Teleskop, auf das er passt. Ist das bei mehreren Teleskopen offen oder das Teleskop entfernt, fragt die App nach.
const filterTeleskop=f=>f.tel?gehoertZu(f):mehrere()?undefined:teleskop(),filterOffen=()=>geraet.filter.find(f=>f.art==='sonne'&&!filterTeleskop(f));
// Womit sich die Sonne beobachten lässt: jedes Teleskop mit passendem Sonnenfilter und jedes Sonnenteleskop
const sonnenGeraete=()=>[...geraet.teleskope.filter(t=>geraet.filter.some(f=>f.art==='sonne'&&filterTeleskop(f)?.id===t.id)).map(t=>({id:'f:'+t.id,name:(mehrere()?telName(t):teleskopName(t))+' mit Filter',art:'weiss',t})),...geraet.sonnenteleskope.map(t=>({id:t.id,name:t.name||'Sonnenteleskop '+zahl(t.d)+' mm',art:t.art,t,eigen:true}))];
const sonnenGeraet=()=>{const l=sonnenGeraete();return l.find(x=>x.id===geraet.aktivSonne)||(/^f(:|ilter$)/.test(geraet.aktivSonne)||!geraet.sonnenteleskope.length)&&l.find(x=>x.t===teleskop())||l.at(-1)||null};
// Okulare für die ganze Sonne (K) und für Einzelheiten (M). g = Durchmesser der Sonne in Bogenminuten
function sonnenOkulare(G,g){if(!G.eigen){const O=okulareFuer(G.t);return{K:O.klein.w,M:O.mittel.w,ohne:O.ohne}}
 let l=wege(G.t).filter(w=>w.v<=2*G.t.d),ohne=!geraet.okulare.length;if(ohne)l=wege(G.t,AUSRUESTUNG_START);if(!l.length)l=wege(G.t);
 const ganz=l.filter(w=>w.feld>g*1.05),K=ganz.length?naechster(ganz,G.t.d*.6):l.reduce((a,w)=>w.feld>a.feld?w:a);return{K,M:naechster(l,Math.max(K.v,G.t.d*1.2)),ohne}}
// Je Planet: Farben in der Reihenfolge ihres Nutzens
const FARBTIPP={Mars:[['orange','hebt die dunklen Flächen hervor'],['rot','hebt die dunklen Flächen stark hervor, macht das Bild aber dunkel'],['gelb','hellt die Wüstengebiete auf'],['hellblau','betont Wolken und Polkappe']],
 Jupiter:[['hellblau','betont die Wolkenbänder'],['gruen','betont die rötlichen Bänder'],['gelb','verstärkt die Bänder ein wenig']],Saturn:[['gelb','verstärkt die Wolkenbänder ein wenig'],['gruen','kann Bänder und Ringe klarer machen'],['orange','verstärkt die Wolkenbänder ein wenig']],
 Venus:[['violett','dämpft das grelle Licht, die Phase wird deutlicher'],['blau','dämpft das grelle Licht, die Phase wird deutlicher'],['gruen','dämpft das grelle Licht'],['gelb','beruhigt das Bild in der Dämmerung']],Mercury:[['orange','verbessert den Kontrast am hellen Dämmerungshimmel'],['rot','verbessert den Kontrast am hellen Dämmerungshimmel'],['gelb','verbessert den Kontrast in der Dämmerung']]};
function filterTipp(o){const l=[];
 if(o.id==='Moon'){for(const[a,t]of[['pol','regelt die Helligkeit stufenlos'],['grau','dämpft das helle Licht'],['moonskyglow','dämpft das helle Licht etwas']])if(hatFilter(a)){l.push(FILTERART[a]+': '+t);break}if(!l.length&&hatFarbe('gruen'))l.push('Grüner Farbfilter: dämpft das Licht und hebt den Kontrast')}
 else if(istPlanet(o)){const tipps=FARBTIPP[o.id]||[],da=tipps.find(x=>hatFarbe(x[0]));if(hatFilter('moonskyglow')&&['Jupiter','Mars','Saturn'].includes(o.id))l.push('Moon & Skyglow: gibt etwas mehr Kontrast');
  if(da)l.push('Farbfilter '+FARBEN[da[0]]+': '+da[1]);else if(tipps.length&&geraet.filter.some(f=>f.art==='farbe'&&!f.farbe))l.push('Falls einer deiner Farbfilter '+FARBEN[tipps[0][0]].toLowerCase()+' ist: Er '+tipps[0][1]+'. Trage die Farben unter Ausrüstung ein')}
 else if(o.art==='Reflexionsnebel'){if(hatFilter('moonskyglow'))l.push('Moon & Skyglow: hilft ein wenig gegen Lampenlicht')}
 else if(o.kat==='nebel'){const plan=o.art==='Planetarischer Nebel'||['NGC6960','NGC6992'].includes(o.id);for(const[a,t]of plan?[['oiii','hebt den Nebel deutlich hervor'],['uhc','hebt den Nebel deutlich hervor']]:[['uhc','lässt den Nebel viel deutlicher heraustreten'],['oiii','lässt feine Strukturen heraustreten'],['cls','dunkelt den Himmel ab']])if(hatFilter(a)&&!['NGC40','IC418'].includes(o.id)){l.push(FILTERART[a]+': '+t);break}// Diese beiden leuchten kaum im Licht des Sauerstoffs
  if(!l.length&&hatFilter('cls'))l.push('CLS-Filter: dunkelt den Himmel etwas ab');if(!l.length&&hatFilter('moonskyglow'))l.push('Moon & Skyglow: hilft ein wenig gegen Lampenlicht')}
 else if(o.kat==='galaxien'){if(hatFilter('moonskyglow'))l.push('Moon & Skyglow kannst du ausprobieren, der Effekt ist klein')}
 return l.length?l.join('. ')+'.':'keiner'}
// [Überschrift, Text]-Paare: welches Okular, was als Alternative, welcher Filter
function werkzeug(o){const l=[],h=HINTER[o.id],K=OKULAR.klein.w,M=OKULAR.mittel.w,H=OKULAR.hoch.w,s=w=>w.name+' ('+mal(w)+')',fern=geraet.fern[0],fernName=fern&&'Fernglas '+zahl(fern.v)+'×'+zahl(fern.d);
 if(o.bild){l.push(['Ganzes Sternbild','bloßes Auge, es passt in kein Okular'],['Zum Absuchen',s(K)+', damit überblickst du '+(K.feld>=100?'gut '+zahl(K.feld/60)+' Grad':K.feld>=55?'rund ein Grad':K.feld>=45?'knapp ein Grad':'nur einen kleinen Teil vom')+' Himmel']);if(fern)l.push([fernName.split(' ')[0],fernName+' zeigt viel mehr Sterne als das bloße Auge']);l.push(['Einzelne Ziele','Das passende Okular steht oben beim jeweiligen Ziel.']);return l}
 if(o.id==='Moon')l.push(['Okular',K===H?s(K):s(K)+(K.feld>=32?' für den ganzen Mond, ':' für den Überblick, ')+s(H)+' für einzelne Krater']);
 else if(istPlanet(o)){const ruhig=naechster(WEGE.filter(w=>w.v<H.v*.85),H.v*.6);l.push(['Okular',s(H)+(ruhig?', wenn die Luft ruhig ist':'')]);if(ruhig)l.push(['Bei unruhiger Luft',s(ruhig)])}
 else{const doppel=/stern$/.test(o.art),w=OKULAR[o.v].w;
  l.push(['Okular',s(w)+(o.v==='klein'&&h&&h[0][0]>w.feld?'. Das Objekt ist größer als das Bildfeld, der Überblick gelingt im Sucher.':'')]);
  if(o.v!=='klein'&&w!==K){let t=s(K)+' zum Aufsuchen';const mehr=o.v==='mittel'&&!doppel&&o.kat!=='haufen'&&naechster(WEGE.filter(x=>x.v>M.v*1.12&&x.v<M.v*1.7),M.v*1.25),sanft=o.v==='hoch'&&WEGE.find(x=>x!==H&&x.b&&x.o.mm>H.o.mm&&Math.abs(x.v/H.v-1)<.12);
   if(mehr)t+=', '+s(mehr)+' für mehr Einzelheiten';if(sanft)t+=', '+s(sanft)+' für entspannteren Einblick';l.push(['Auch gut',t])}}
 if(fern&&(o.id==='Moon'||o.komet&&o.mag<7||!o.koerper&&h&&h[0][0]>=15&&o.mag<6.6))l.push(['Fernglas',fernName+' reicht für einen ersten Blick']);
 l.push(['Filter',filterTipp(o)]);if(OKULAR.ohne)l.push(['Hinweis','Du hast noch kein Okular eingetragen. Gerechnet ist mit 25 und 10 mm.']);return l}
// Hinweis, wenn die Öffnung vom 8-Zöller abweicht, für den die Texte geschrieben sind
function oeffnungsHinweis(o){const d=teleskop().d,h=HINTER[o.id];if(o.koerper||o.bild)return'';
 if(/stern$/.test(o.art)&&typeof h?.[0]==='number'&&h[0]<116/d*1.3)return'Dieser Abstand ist für '+zoll()+' Zoll Öffnung voraussichtlich zu eng.';
 if(/stern$|riese$/.test(o.art)||o.licht===0&&o.kat==='haufen')return'';
 return d<175?'Der Text ist für 8 Zoll geschrieben. Mit deinen '+zoll()+' Zoll wirkt das Objekt blasser.':d>235?'Der Text ist für 8 Zoll geschrieben. Mit deinen '+zoll()+' Zoll siehst du mehr Helligkeit und Einzelheiten.':''}
// Gespeicherte Daten prüfen, bevor sie benutzt werden
function lesAusruestung(x){if(!x||typeof x!=='object')return null;const n=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b,l=(k,f)=>(Array.isArray(x[k])?x[k]:[]).filter(q=>q&&typeof q.id==='string'&&f(q)).slice(0,40).map(q=>({...q})),t=v=>typeof v==='string'&&v.length<=60;
 const g={beispiel:['alles','teleskop','okulare'].includes(x.beispiel)?x.beispiel:null,aktiv:String(x.aktiv||''),teleskope:l('teleskope',q=>t(q.name)&&TELESKOPTYP[q.typ]&&n(q.d,30,1000)&&n(q.f,100,10000)),okulare:l('okulare',q=>BAUART[q.bau]&&n(q.mm,1,80)&&n(q.feld,20,120)&&(q.bis==null||n(q.bis,1,80))&&(q.feldBis==null||n(q.feldBis,20,120))),barlows:l('barlows',q=>n(q.faktor,.3,6)),filter:l('filter',q=>FILTERART[q.art]&&(q.farbe==null||FARBEN[q.farbe])&&(q.tel==null||typeof q.tel==='string')),fern:l('fern',q=>n(q.v,2,40)&&n(q.d,15,150)),sucher:l('sucher',q=>SUCHERART[q.art]&&(q.tel==null||typeof q.tel==='string')&&(!SUCHERART[q.art][2]||n(q.v,2,20)&&n(q.d,15,100)&&(q.feld==null||n(q.feld,1,15)))),sonst:l('sonst',q=>t(q.name)),sonnenteleskope:l('sonnenteleskope',q=>t(q.name)&&SONNENTELESKOP[q.art]&&n(q.d,30,300)&&n(q.f,100,3000)),aktivSonne:String(x.aktivSonne||''),
  foto:l('foto',q=>t(q.name)&&['kamera','smart','handy'].includes(q.art)&&typeof q.optik==='string'&&(q.art==='handy'?q.optik==='okular'&&n(q.kb,10,200):q.optik==='fest'?n(q.f,4,10000)&&n(q.n,.7,40):q.art==='kamera'&&(q.optik==='objektive'||q.optik.startsWith('t:')))&&(q.sensor==='eigen'?n(q.b,2,60)&&n(q.h,2,60):!!SENSOR[q.sensor])&&n(q.mp,.3,200)&&['stativ','klein','nach'].includes(q.halt)&&(q.max==null||n(q.max,1,3600))&&['ja','nein'].includes(q.nebel)&&['app','selbst'].includes(q.ausloesen)),
  objektive:l('objektive',q=>t(q.name)&&n(q.f,4,1200)&&n(q.n,.7,32)&&(q.bis==null||n(q.bis,q.f,1200))&&(q.nbis==null||n(q.nbis,.7,32)))};
 return g.teleskope.length?g:null}
berechneOkulare();

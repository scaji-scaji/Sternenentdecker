// Filter für die Ziele unter „Heute“. Die Arten liegen als Knöpfe direkt über der Liste, der Rest im Blatt „Mehr Filter“.
{
const $=i=>document.getElementById(i),{esc,merken,KAT}=App,dlg=$('filterfeld'),ARTEN=KAT.slice(1);// Kometen stehen nur zur Wahl, wenn gerade einer hell genug ist
// [Grenze in mag, Knopf, Erklärung]
const HELL=[[4,'Bloßes Auge','Bis 4 mag, auch ohne Optik zu erkennen.'],[7,'Fernglas','Bis 7 mag, meist schon im Fernglas zu sehen. Große, blasse Galaxien wirken schwächer, als die Zahl vermuten lässt.'],[null,'Teleskop','Alle Ziele, auch schwache.']];
// Die Kamera steht nur zur Wahl, wenn eine eingetragen ist. Ein gespeicherter Kamerafilter ruht so lange.
const KAMERA=['foto','Kamera','Nur Ziele, die sich mit deiner Fotoausrüstung lohnen.'],stufen=()=>Foto.an()?[...HELL,KAMERA]:HELL,stufe=()=>f.mag==='foto'&&!Foto.an()?null:f.mag;
const leer=()=>({arten:[],mag:null,ri:[],neu:false});
function lies(d){const f=leer();if(!d||typeof d!=='object')return f;
 if(Array.isArray(d.arten))f.arten=ARTEN.map(k=>k[0]).filter(k=>d.arten.includes(k));if([...HELL,KAMERA].some(h=>h[0]===d.mag))f.mag=d.mag;
 if(Array.isArray(d.ri))f.ri=RICHTUNGEN.map((_,i)=>i).filter(i=>d.ri.includes(i));f.neu=d.neu===true;return f}
let f=lies(merken.lies('filter'));

const lage=()=>f.ri.length>0,extra=()=>(stufe()!=null)+!!f.ri.length+f.neu,anzahl=()=>!!f.arten.length+extra();
// Sternbilder haben keine eigene Helligkeit, ihre Sterne sieht man mit bloßem Auge
const hell=r=>r.o.bild?0:magBei(r.o,r.best.t)??99;
const trifft=x=>!f.ri.length||f.ri.includes(Math.round(x.az/45)%8);
// Dasselbe Ergebnis wie pruefe(), aber nur für die Zeit, in der das Objekt im gewünschten Teil des Himmels steht
function imFeld(r){if(!lage())return r;const k=r.kurve.filter(trifft);if(!k.length)return null;
 const zeiten=[];for(const x of r.lage.filter(trifft)){const l=zeiten.at(-1);if(l&&x.t-l[1]<=10*MIN)l[1]=x.t;else zeiten.push([x.t,x.t])}
 if(zeiten.reduce((s,q)=>s+q[1]-q[0],0)<20*MIN)return null;
 const b=k.reduce((a,x)=>x.w>a.w?x:a);return{...r,kurve:k,zeiten,best:{...r.best,...b,lampe:beiLampe(b.az,b.alt)},punkte:r.o.reiz*b.w}}
const passt=r=>(stufe()==null||(stufe()==='foto'?Foto.lohnt(r.o,r.best.t):hell(r)<=f.mag))&&!(f.neu&&Tagebuch.gesehen(r.o.id));
// Mit gewählter Uhrzeit zählt nur, wo das Ziel dann steht, sonst die ganze Nacht
const feld=r=>r.ende?trifft(r.best)?r:null:imFeld(r);
const ohneArt=l=>extra()?l.filter(passt).map(feld).filter(Boolean):l;
const wende=l=>ohneArt(l).filter(r=>!f.arten.length||f.arten.includes(r.o.kat)).sort((a,b)=>b.punkte-a.punkte);
const text=()=>[f.arten.map(k=>ARTEN.find(a=>a[0]===k)[1]).join(', '),stufe()!=null&&stufen().find(h=>h[0]===f.mag)[1],f.neu&&'noch nicht gesehen',f.ri.map(i=>RICHTUNG_LANG[i]).join(', ')].filter(Boolean).join(' · ');
// Knopfreihe über der Liste: „Filter“, gesetzte Filter zum Wegtippen, dann die Arten mit ihrer Zahl
function leiste(basis){const a=$('arten'),l=ohneArt(basis),n=k=>l.filter(r=>r.o.kat===k).length,e=extra();
 const weg=(k,name)=>`<button type="button" class="gesetzt" data-weg="${k}" aria-label="${name} aufheben">${name} <span aria-hidden="true">×</span></button>`;
 a.innerHTML=ARTEN.filter(([k])=>k!=='kometen'||n(k)||f.arten.includes(k)).map(([k,name])=>`<button type="button" data-k="${k}" aria-pressed="${f.arten.includes(k)}"${n(k)||f.arten.includes(k)?'':' disabled'}>${esc(name)}</button>`).join('')+`<button type="button" id="filterAuf" aria-haspopup="dialog" aria-label="Mehr Filter${e?', '+e+' gesetzt':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>Mehr</button>${stufe()!=null?weg('mag',stufen().find(h=>h[0]===f.mag)[1]):''}${f.neu?weg('neu','Noch nicht gesehen'):''}${f.ri.length?weg('ri',f.ri.length>1?f.ri.map(i=>RICHTUNGEN[i]).join(', '):RICHTUNG_LANG[f.ri[0]]):''}`}
$('arten').onclick=e=>{const b=e.target.closest('button');if(!b)return;const{k,weg}=b.dataset;if(b.id==='filterAuf'){zeige();dlg.showModal();dlg.querySelector('.rolle').scrollTop=0}else if(k){setze({...f,arten:ARTEN.map(a=>a[0]).filter(a=>(a===k)!==f.arten.includes(a))});$('arten').querySelector(`[data-k="${k}"]`).focus()}else if(weg)setze({...f,[weg]:leer()[weg]})};
function zeige(){const n=App.trefferZahl();
 const wahl=(id,l)=>$(id).innerHTML=l.map(([k,name,an,lang])=>`<button type="button" data-k="${k}" aria-pressed="${an}"${lang?` aria-label="${lang}"`:''}>${esc(name)}</button>`).join('');
 wahl('xHell',stufen().map(([m,name],i)=>[i,name,stufe()===m]));wahl('xRichtung',RICHTUNGEN.map((r,i)=>[i,r,f.ri.includes(i),RICHTUNG_LANG[i]]));
 $('xHellText').textContent=stufen().find(h=>h[0]===stufe())[2];$('xNeu').checked=f.neu;$('xRichtungText').textContent=f.ri.length?'Nur '+f.ri.map(i=>RICHTUNG_LANG[i]).join(', ')+', solange das Ziel dort steht.':'Alle Richtungen. Deine Dächer sind immer schon berücksichtigt.';
 $('xWeg').disabled=!extra();$('xZeigen').textContent=n?(n===1?'1 Ziel':n+' Ziele')+' anzeigen':'Nichts gefunden'}
function setze(neu){f=neu;merken.setz('filter',f);App.listeNeu();if(dlg.open)zeige()}
const um=(l,k)=>l.includes(k)?l.filter(x=>x!==k):[...l,k].sort((a,b)=>a-b);

// Die Knöpfe werden neu gezeichnet, deshalb danach den Fokus zurückgeben
for(const[id,neu]of[['xHell',k=>({mag:stufen()[k][0]})],['xRichtung',k=>({ri:um(f.ri,+k)})]])
 $(id).onclick=e=>{const{k}=e.target.dataset;if(k==null)return;setze({...f,...neu(k)});$(id).querySelector(`[data-k="${k}"]`).focus()};
$('xNeu').onchange=e=>setze({...f,neu:e.target.checked});
$('xWeg').onclick=()=>setze({...leer(),arten:f.arten});$('xZeigen').onclick=$('xZu').onclick=()=>dlg.close();
$('vHeute').addEventListener('click',e=>{if(e.target.closest('[data-filterweg]'))setze(leer())});
window.Filter={foto:()=>stufe()==='foto',wende,anzahl,text,lage,leiste};
App.listeNeu();
}

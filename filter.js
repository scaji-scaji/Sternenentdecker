// Filter für die Ziele unter „Heute“: Art, Helligkeit, Himmelsrichtung und Mindesthöhe.
// Richtung und Höhe müssen gleichzeitig passen. Die Uhrzeiten der Liste gelten dann nur für diesen Teil des Himmels.
{
const $=i=>document.getElementById(i),{esc,merken,KAT}=App,dlg=$('filterfeld'),ARTEN=KAT.slice(1);
// [Grenze in mag, Knopf, Erklärung]
const HELL=[[null,'Egal','Auch schwache Ziele werden gezeigt.'],[4,'Bloßes Auge','Bis 4 mag, auch ohne Optik zu erkennen.'],[7,'Fernglas','Bis 7 mag, meist schon im Fernglas zu sehen. Große, blasse Galaxien wirken schwächer, als die Zahl vermuten lässt.']];
const leer=()=>({arten:[],mag:null,ri:[],hoehe:0});
function lies(d){const f=leer();if(!d||typeof d!=='object')return f;
 if(Array.isArray(d.arten))f.arten=ARTEN.map(k=>k[0]).filter(k=>d.arten.includes(k));if(HELL.some(h=>h[0]===d.mag))f.mag=d.mag;
 if(Array.isArray(d.ri))f.ri=RICHTUNGEN.map((_,i)=>i).filter(i=>d.ri.includes(i));if(Number.isFinite(d.hoehe))f.hoehe=Math.max(0,Math.min(60,Math.round(d.hoehe/5)*5));return f}
let f=lies(merken.lies('filter'));

const lage=()=>f.ri.length>0||f.hoehe>0,anzahl=()=>!!f.arten.length+(f.mag!=null)+!!f.ri.length+(f.hoehe>0);
// Sternbilder haben keine eigene Helligkeit, ihre Sterne sieht man mit bloßem Auge
const hell=r=>r.o.bild?0:r.o.koerper?A.Illumination(r.o.koerper,A.MakeTime(new Date(r.best.t))).mag:r.o.mag??99;
const trifft=x=>x.alt>=f.hoehe&&(!f.ri.length||f.ri.includes(Math.round(x.az/45)%8));
// Dasselbe Ergebnis wie pruefe(), aber nur für die Zeit, in der das Objekt im gewünschten Teil des Himmels steht
function imFeld(r){if(!lage())return r;const k=r.kurve.filter(trifft);if(!k.length)return null;
 const zeiten=[];for(const x of r.lage.filter(trifft)){const l=zeiten.at(-1);if(l&&x.t-l[1]<=10*MIN)l[1]=x.t;else zeiten.push([x.t,x.t])}
 if(zeiten.reduce((s,q)=>s+q[1]-q[0],0)<20*MIN)return null;
 const b=k.reduce((a,x)=>x.w>a.w?x:a);return{...r,kurve:k,zeiten,best:{...r.best,...b,lampe:beiLampe(b.az,b.alt)},punkte:r.o.reiz*b.w}}
const wende=l=>anzahl()?l.filter(r=>(!f.arten.length||f.arten.includes(r.o.kat))&&(f.mag==null||hell(r)<=f.mag)).map(imFeld).filter(Boolean).sort((a,b)=>b.punkte-a.punkte):l;

const ort=()=>[f.ri.map(i=>RICHTUNG_LANG[i]).join(', '),f.hoehe&&'ab '+f.hoehe+'° Höhe'].filter(Boolean).join(', ');
const text=()=>[f.arten.map(k=>ARTEN.find(a=>a[0]===k)[1]).join(', '),f.mag!=null&&'bis '+f.mag+' mag',ort()].filter(Boolean).join(' · ');
function zeige(){const n=App.trefferZahl();
 const wahl=(id,l)=>$(id).innerHTML=l.map(([k,name,an,lang])=>`<button type="button" data-k="${k}" aria-pressed="${an}"${lang?` aria-label="${lang}"`:''}>${esc(name)}</button>`).join('');
 wahl('xArten',ARTEN.map(([k,name])=>[k,name,f.arten.includes(k)]));wahl('xHell',HELL.map(([m,name],i)=>[i,name,f.mag===m]));wahl('xRichtung',RICHTUNGEN.map((r,i)=>[i,r,f.ri.includes(i),RICHTUNG_LANG[i]]));
 $('xHellText').textContent=HELL.find(h=>h[0]===f.mag)[2];$('xHoehe').value=f.hoehe;
 $('xHoeheText').textContent=f.hoehe?'Mindestens '+f.hoehe+'°, etwa '+komma(f.hoehe/10,f.hoehe%10?1:0)+(f.hoehe===10?' Faust':' Fäuste')+' hoch':'Egal';
 $('xWeg').disabled=!anzahl();$('xZeigen').textContent=n?(n===1?'1 Ziel':n+' Ziele')+' anzeigen':'Nichts gefunden'}
function setze(neu){f=neu;merken.setz('filter',f);App.listeNeu();if(dlg.open)zeige()}
const um=(l,k)=>l.includes(k)?l.filter(x=>x!==k):[...l,k].sort((a,b)=>a-b);

$('filterAuf').onclick=()=>{zeige();dlg.showModal();dlg.querySelector('.rolle').scrollTop=0};
// Die Knöpfe werden neu gezeichnet, deshalb danach den Fokus zurückgeben
for(const[id,neu]of[['xArten',k=>({arten:ARTEN.map(a=>a[0]).filter(a=>(a===k)!==f.arten.includes(a))})],['xHell',k=>({mag:HELL[k][0]})],['xRichtung',k=>({ri:um(f.ri,+k)})]])
 $(id).onclick=e=>{const{k}=e.target.dataset;if(k==null)return;setze({...f,...neu(k)});$(id).querySelector(`[data-k="${k}"]`).focus()};
$('xHoehe').oninput=e=>setze({...f,hoehe:+e.target.value});
$('xWeg').onclick=()=>setze(leer());$('xZeigen').onclick=$('xZu').onclick=()=>dlg.close();
$('vHeute').addEventListener('click',e=>{if(e.target.closest('[data-filterweg]'))setze(leer())});
window.Filter={wende,anzahl,text,lage,ort,imFeld};
App.listeNeu();
}

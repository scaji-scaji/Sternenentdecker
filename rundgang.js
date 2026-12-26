// Rundgang: führt in kurzen Schritten durch die echte Oberfläche und hebt jeweils die passende Stelle hervor.
// Angeboten wird er beim ersten Öffnen nach Ort und Teleskop, später startet er unter „Einrichten“ bei „Neues & Hilfe“.
{
const $=i=>document.getElementById(i),dlg=$('rundgang'),ring=$('rRing'),karte=$('rKarte'),wurzel=document.documentElement;
const geh=a=>()=>App.ansicht(a,'oben');
// ziel: Selektoren, der Rahmen umfasst alle zusammen. hin: bringt die App an die passende Stelle.
const SCHRITTE=[
 {wo:'Heute',titel:'Dein Abend auf einen Blick',ziel:['#titel','#lage','#naechte'],hin:geh('heute'),text:'Hier steht, was sich lohnt, wie das Wetter wird und ob der Mond stört. Tippe auf eine andere Nacht, um vorauszuschauen. Die Prozentzahl steht für Wolken.'},
 {wo:'Heute',titel:'Was sich lohnt',ziel:['#vHeute .titelzeile','#liste>:first-child'],hin:geh('heute'),text:'Das Lohnendste steht oben. Der Balken zeigt, wann ein Ziel über deinen Häusern und Bäumen steht, der Pfeil die beste Zeit. Mit „Filter“ suchst du gezielt aus.'},
 {wo:'Heute',titel:'Alles zu einem Ziel',ziel:['#infobox .fuss'],hin(){App.ansicht('heute','oben');const da=[...document.querySelectorAll('#liste [data-info]')].map(b=>b.dataset.info).find(id=>!ALLE.find(o=>o.id===id).bild);Infobox.oeffne(da||'Moon')},text:'Tippst du auf ein Ziel, siehst du, was dich erwartet und welches Okular passt. „So findest du es“ führt dich Schritt für Schritt hin.'},
 {wo:'Himmel',titel:'Der Himmel über dir',ziel:['#karte'],hin:geh('himmel'),text:'Wische, um dich umzusehen, und zoome mit zwei Fingern. Tippe auf ein Ziel, um mehr zu erfahren. Die Uhrzeit änderst du mit dem Regler darunter.'},
 {wo:'Himmel',titel:'Draußen mit dem Handy',ziel:['#vHimmel .durch'],hin:geh('himmel'),text:'Mit „Handy folgen“ zeigt die Karte den Teil des Himmels, auf den du das Handy richtest. Bei „Am Teleskop“ liegt es auf dem Rohr und zeigt dir den Weg zum Ziel.'},
 {wo:'Planen',titel:'Die nächsten Nächte planen',ziel:['#vPlanen .reiter'],hin:geh('planen'),text:'Hake an, was du sehen möchtest. Der Abendplan bringt alles in eine Reihenfolge, im Tagebuch sammelst du, was du gesehen hast. Besondere Ereignisse stehen nebenan unter „Termine“.'},
 {wo:'Immer oben',titel:'Ort, Suche und Rotlicht',ziel:['body>.kopf'],hin:geh('einrichten'),text:'Links wechselst du den Ort, mit der Lupe findest du jedes Objekt der App. „Rotlicht“ färbt alles rot, damit deine Augen draußen an die Dunkelheit gewöhnt bleiben.'},
 {wo:'Einrichten',titel:'Damit alles zu dir passt',ziel:['#vEinrichten .reiter'],hin(){App.ansicht('einrichten','oben');Geraete.bereich('hilfe')},text:'Trage ein, wie hoch Häuser und Bäume stehen und womit du beobachtest. Unter „Neues & Hilfe“ findest du Antworten auf Fragen, erklärte Begriffe und diesen Rundgang.'}];
const ANGEBOT={wo:'Willkommen',titel:'Kurz umsehen?',ziel:[],hin:geh('heute'),text:'Der Rundgang zeigt dir in acht kurzen Schritten, wo du was findest. Du kannst ihn jederzeit abbrechen und später unter „Einrichten“ starten.'};
let nr=0,laeuft=false,zuletzt='';// nr -1 ist das Angebot beim ersten Öffnen
const schritt=()=>nr<0?ANGEBOT:SCHRITTE[nr];

// Gemeinsames Rechteck aller Ziele, auf den Bildschirm begrenzt
function rechteck(){const l=schritt().ziel.map(s=>document.querySelector(s)?.getBoundingClientRect()).filter(r=>r?.width);if(!l.length)return null;
 return{x0:Math.max(4,Math.min(...l.map(r=>r.left))-6),y0:Math.max(4,Math.min(...l.map(r=>r.top))-6),x1:Math.min(innerWidth-4,Math.max(...l.map(r=>r.right))+6),y1:Math.min(innerHeight-4,Math.max(...l.map(r=>r.bottom))+6)}}
// Die Karte steht unten. Verdeckt sie dort das Ziel, rückt erst die Seite hoch, und wenn das nicht reicht, wechselt die Karte nach oben.
function platziere(){karte.className='';App.rolle(0);const r=rechteck();if(!r){karte.className='mitte';return}
 const zuviel=()=>rechteck().y1+10-karte.getBoundingClientRect().top;
 if(zuviel()<=0)return;const hoch=Math.min(zuviel(),Math.max(0,r.y0-70));App.rolle(hoch);const unten=zuviel();if(unten<=1)return;
 App.rolle(0);karte.className='oben';const oben=karte.getBoundingClientRect().bottom+10-rechteck().y0;if(oben>unten){karte.className='';App.rolle(hoch);return}
 // Die Leiste am unteren Rand soll das Ziel nicht verdecken
 App.rolle(Math.max(0,Math.min(-oben,rechteck().y1-$('tabs').getBoundingClientRect().top)))}
// Der Rahmen folgt dem Ziel, auch wenn die Seite noch nachlädt
function folge(){if(!laeuft)return;requestAnimationFrame(folge);const r=rechteck(),jetzt=r?[r.x0,r.y0,r.x1-r.x0,r.y1-r.y0].map(Math.round).join():'';if(jetzt===zuletzt)return;zuletzt=jetzt;
 const[x,y,b,h]=r?jetzt.split(','):[innerWidth/2,innerHeight/2,0,0];ring.style.cssText=`left:${x}px;top:${y}px;width:${b}px;height:${h}px`;ring.classList.toggle('leer',!r)}
function zeige(n){nr=n;const s=schritt();s.hin();// schließt alle Fenster, auch dieses
 $('rWo').textContent=s.wo+(n<0?'':' · '+(n+1)+' von '+SCHRITTE.length);$('rTitel').textContent=s.titel;$('rText').textContent=s.text;
 $('rZurueck').textContent=n<0?'Später':'Zurück';$('rZurueck').hidden=n===0;$('rWeiter').textContent=n<0?'Los geht’s':n===SCHRITTE.length-1?'Fertig':'Weiter';
 if(!dlg.open)dlg.showModal();platziere();$('rWeiter').focus({preventScroll:true})}
function starte(n=0){if(laeuft)return;laeuft=true;zuletzt='';wurzel.classList.add('rundgang');zeige(n);folge()}
// Beim Wechsel zwischen zwei Schritten ist das Fenster schon wieder offen, wenn dieses Ereignis eintrifft
function beende(){if(!laeuft)return;laeuft=false;wurzel.classList.remove('rundgang');App.ansicht('heute','oben')}
dlg.addEventListener('close',()=>{if(!dlg.open)beende()});
$('rWeiter').onclick=()=>nr===SCHRITTE.length-1?beende():zeige(nr+1);
$('rZurueck').onclick=()=>nr<0?beende():zeige(nr-1);
$('rZu').onclick=beende;$('rundgangAuf').onclick=()=>starte();
addEventListener('resize',()=>{if(laeuft)platziere()});
// Beim ersten Öffnen: nach der Frage zum Teleskop. Wer eigene Werte eingibt, wird erst danach gefragt.
$('erstGeraet').addEventListener('close',()=>{const g=$('geraet');g.open?g.addEventListener('close',()=>starte(-1),{once:true}):starte(-1)});
window.Rundgang={starte,beende};
}

// Rundgang: führt in kurzen Schritten durch die echte Oberfläche und hebt jeweils die passende Stelle hervor.
// Angeboten wird er beim ersten Öffnen nach Ort und Teleskop, später startet er unter „Einrichten“ bei „Hilfe“.
{
const $=i=>document.getElementById(i),dlg=$('rundgang'),ring=$('rRing'),karte=$('rKarte'),wurzel=document.documentElement;
const geh=a=>()=>App.ansicht(a,'oben');
// ziel: Selektoren oder Elemente, der Rahmen umfasst alle zusammen. hin: bringt die App an die passende Stelle.
// tipp: Den Rahmen kann man antippen, das führt wie in der echten App weiter. Schritte mit „tab“ sind Übergänge zu einem anderen Bereich und zählen nicht mit.
// Als Beispiel dient das erste Ziel der Liste, das kein Sternbild ist, weil nur dort alle Knöpfe vorkommen
const beispiel=()=>[...document.querySelectorAll('#liste [data-info]')].find(b=>!ALLE.find(o=>o.id===b.dataset.info).bild);
const infobox=()=>{App.ansicht('heute','oben');Infobox.oeffne(beispiel()?.dataset.info||'Moon')};
const wechsel=(tab,von,name,text)=>({tab,wo:'Nächster Bereich',titel:'Tippe unten auf „'+name+'“',ziel:[`#tabs [data-a=${tab}]`],tipp:true,hin:geh(von),text});
const SCHRITTE=[
 {wo:'Überblick',titel:'Fünf Bereiche',ziel:['#tabs'],hin:geh('heute'),text:'Unten wechselst du zwischen den Bereichen der App. Du startest bei „Heute“, und die Zurück-Geste bringt dich wieder hierher.'},
 {wo:'Heute',titel:'Dein Abend auf einen Blick',ziel:['#titel','#lage','#naechte'],hin:geh('heute'),text:'Hier steht, wann es klar und dunkel ist und ob der Mond stört. Unter jeder Nacht siehst du ihre klare Zeit, zum Beispiel „21 bis 5“, „2× klar“ oder „trüb“. Tippe auf eine andere Nacht, um vorauszuschauen.'},
 {wo:'Heute',titel:'Auch am Tag',ziel:['#modusZeile'],hin:geh('heute'),text:'Hier schaltest du um. Bei „Tag“ wird die App hell und zeigt nur, was du für die Sonne brauchst. Beobachten darfst du sie nur mit einem Sonnenfilter vor der Öffnung.'},
 {wo:'Heute',titel:'Wolken im Blick',ziel:[()=>$('wolkenAuf').hidden?$('lichtTitel'):$('wolkenAuf')],hin:geh('heute'),text:'Die Wolkenkarte unter „Mehr zu dieser Nacht“ zeigt, ob eine Lücke zu dir zieht. Dort stehen auch die Zeiten von Sonne und Mond.'},
 {wo:'Heute',titel:'Wann bist du draußen?',ziel:['#nachtleiste'],hin:geh('heute'),text:'Jede Spalte ist eine Stunde mit Uhrzeit, Wolken und dem Licht von Mond und Dämmerung. Ein Rahmen zeigt die klaren Stunden. Tippe auf eine Spalte, dann siehst du, was zu dieser Zeit über deinen Hindernissen steht. Stehst du schon draußen, nimm „Jetzt“.'},
 {wo:'Heute',titel:'Gezielt auswählen',ziel:['#arten'],hin:geh('heute'),text:'Tippe an, was du sehen möchtest, auch mehreres zugleich. Unter „Mehr“ wählst du Fernglas oder bloßes Auge, eine Himmelsrichtung oder nur Ziele, die du noch nicht gesehen hast.'},
 {wo:'Heute',titel:'Vom Überblick zum Ziel',ziel:[beispiel],tipp:true,hin:geh('heute'),text:'Die Liste läuft vom Abend zum Morgen, links steht die beste Zeit. Die drei lohnendsten Ziele heißen „Highlight“. Der Balken zeigt, wann ein Ziel zu sehen ist. Tippe auf das Ziel, um es zu öffnen.'},
 {wo:'Heute',titel:'Merken und festhalten',ziel:['#infobox .akt'],hin:infobox,text:'„Merken“ nimmt das Ziel in deine Planung auf. Mit „Gesehen“ und „Notiz“ hältst du deine Beobachtung fest. Du findest sie unter „Planen“ im Tagebuch.'},
 {wo:'Heute',titel:'Vom Ziel zum Himmel',ziel:['#infoHimmel'],tipp:true,hin:infobox,text:'Oben siehst du, in welcher Richtung das Ziel steht. Auf dem Handy zeigt dir ein Kompass, wohin du dich drehst. Darunter steht, was dich erwartet. „So findest du es“ führt dich Schritt für Schritt hin. Tippe auf „Am Himmel zeigen“.'},
 {wo:'Himmel',titel:'Du bist jetzt bei „Himmel“',ziel:['#karte'],hin(){infobox();const b=$('infoHimmel');b.hidden?App.ansicht('himmel','oben'):b.click()},text:'Die Karte zeigt dein Ziel zur besten Zeit. „Infos“ oben auf der Karte öffnet wieder seine Angaben. Wische, um dich umzusehen, und tippe auf andere Ziele.'},
 {wo:'Himmel',titel:'Uhrzeit und Richtung',ziel:['#zeitband','#richtung'],hin:geh('himmel'),text:'Zieh die Stundenskala am unteren Kartenrand zur Seite, und du siehst, wie der Himmel durch die Nacht wandert. Mit den Knöpfen unten schaust du nach Norden, Süden oder direkt nach oben.'},
 {wo:'Himmel',titel:'Draußen mit dem Handy',ziel:['#vHimmel .durch'],hin:geh('himmel'),text:'Mit „Handy folgen“ zeigt die Karte den Teil des Himmels, auf den du das Handy richtest, auf Wunsch über dem Kamerabild. Bei „Am Teleskop“ liegt es auf dem Rohr und zeigt dir den Weg zum Ziel.'},
 wechsel('planen','himmel','Planen','Dort suchst du dir Ziele für die nächsten Nächte aus.'),
 {wo:'Planen',titel:'Von den Zielen zum Abendplan',ziel:['#vPlanen .reiter',()=>document.querySelector('#planFavoriten .leer button')||$('zielZahl')],hin(){App.ansicht('planen','oben');Plan.teil('fav')},text:'Über „Ziele hinzufügen“ suchst du dir etwas aus. „Meine Ziele“ zeigt die beste Nacht dafür, „Abendplan“ die Reihenfolge für deinen Zeitraum. Tippst du dort auf ein Ziel, springt die App zum Himmel.'},
 wechsel('termine','planen','Termine','Dort stehen besondere Ereignisse der nächsten Wochen.'),
 {wo:'Termine',titel:'Vom Termin zum Himmel',ziel:['#highlights .ev'],hin:geh('termine'),text:'Hier stehen Mondphasen, Überflüge der Raumstation ISS, helle Kometen und besondere Zeiten bei Jupiter. Tippst du auf einen Termin, liest du mehr dazu und kommst zur passenden Nacht oder zur Stelle am Himmel.'},
 {wo:'Immer oben',titel:'Ort, Suche und Rotlicht',ziel:['body>.kopf'],hin:geh('termine'),text:'Diese Leiste siehst du in jedem Bereich. Links wechselst du zwischen deinen Orten oder nimmst deinen aktuellen Standort, mit der Lupe findest du jedes Objekt. „Rotlicht“ schont draußen deine Augen.'},
 wechsel('einrichten','termine','Einrichten','Dort passt du die App an dich an.'),
 {wo:'Einrichten',titel:'Damit alles zu dir passt',ziel:['#b_liste h2','#b_liste .punkte'],hin(){App.ansicht('einrichten','oben');Geraete.bereich('liste');App.rolle(0)},text:'Unter „Orte“ fährst du mit der Handykamera die Dächer und Bäume ab, damit die App weiß, was verdeckt ist. Trage unter „Ausrüstung“ ein, womit du beobachtest, auf Wunsch auch deine Kamera. Darunter wählst du kurze oder ausführliche Objektinfos und speicherst ab und zu eine Sicherung, denn deine Daten liegen nur in diesem Browser. Ganz unten findest du Hilfe und diesen Rundgang.'}];
const ZAHL=SCHRITTE.filter(s=>!s.tab).length;
const ANGEBOT={wo:'Willkommen',titel:'Kurz umsehen?',ziel:[],hin:geh('heute'),text:'Der Rundgang zeigt dir in sechzehn kurzen Schritten, wo du was findest und wie du dorthin kommst. Du kannst ihn jederzeit abbrechen und später unter „Einrichten“ starten.'};
let nr=0,laeuft=false,zuletzt='';// nr -1 ist das Angebot beim ersten Öffnen
const schritt=()=>nr<0?ANGEBOT:SCHRITTE[nr];

// Gemeinsames Rechteck aller Ziele, für den Rahmen auf den Bildschirm begrenzt
function rechteck(ganz){const l=schritt().ziel.map(s=>(typeof s==='function'?s():document.querySelector(s))?.getBoundingClientRect()).filter(r=>r?.width);if(!l.length)return null;
 return{x0:Math.max(4,Math.min(...l.map(r=>r.left))-6),y0:Math.max(4,Math.min(...l.map(r=>r.top))-6),x1:Math.min(innerWidth-4,Math.max(...l.map(r=>r.right))+6),y1:Math.min(ganz?Infinity:innerHeight-4,Math.max(...l.map(r=>r.bottom))+6)}}
// Die Karte steht unten. Verdeckt sie dort das Ziel, rückt erst die Seite hoch, und wenn das nicht reicht, wechselt die Karte nach oben.
function platziere(){karte.className='';App.rolle(0);const r=rechteck(true);if(!r){karte.className='mitte';return}
 // Zeigt der Schritt auf die Leiste am unteren Rand, steht die Karte direkt darüber
 if(schritt().ziel[0].startsWith?.('#tabs')){karte.className='ueber';karte.style.setProperty('--leiste',innerHeight-$('tabs').getBoundingClientRect().top+'px');return}
 const zuviel=()=>rechteck(true).y1+10-karte.getBoundingClientRect().top;
 if(zuviel()<=0)return;const hoch=Math.min(zuviel(),Math.max(0,r.y0-70));App.rolle(hoch);const unten=zuviel();if(unten<=1)return;
 App.rolle(0);karte.className='oben';const oben=karte.getBoundingClientRect().bottom+10-rechteck(true).y0;if(oben>unten){karte.className='';App.rolle(hoch);return}
 // Die Leiste am unteren Rand soll das Ziel nicht verdecken
 App.rolle(Math.max(0,Math.min(-oben,rechteck(true).y1-$('tabs').getBoundingClientRect().top)))}
// Der Rahmen folgt dem Ziel, auch wenn die Seite noch nachlädt
function folge(){if(!laeuft)return;requestAnimationFrame(folge);const r=rechteck(),jetzt=r?[r.x0,r.y0,r.x1-r.x0,r.y1-r.y0].map(Math.round).join():'';if(jetzt===zuletzt)return;zuletzt=jetzt;
 const[x,y,b,h]=r?jetzt.split(','):[innerWidth/2,innerHeight/2,0,0];ring.style.cssText=`left:${x}px;top:${y}px;width:${b}px;height:${h}px`;ring.classList.toggle('leer',!r)}
function zeige(n){nr=n;const s=schritt();s.hin();// schließt alle Fenster, auch dieses
 $('rWo').textContent=s.wo+(n<0||s.tab?'':' · '+SCHRITTE.slice(0,n+1).filter(x=>!x.tab).length+' von '+ZAHL);$('rTitel').textContent=s.titel;$('rText').textContent=s.text;
 $('rZurueck').textContent=n<0?'Später':'Zurück';$('rZurueck').hidden=n===0;$('rWeiter').textContent=n<0?'Los geht’s':n===SCHRITTE.length-1?'Fertig':'Weiter';
 ring.classList.toggle('tipp',!!s.tipp);if(!dlg.open)dlg.showModal();platziere();$('rWeiter').focus({preventScroll:true})}
// Der Rundgang erklärt die Nachtansicht
let davor='nacht';
function starte(n=0){if(laeuft)return;laeuft=true;davor=App.modus();zuletzt='';App.setzeModus('nacht',false);wurzel.classList.add('rundgang');zeige(n);folge()}
// Beim Wechsel zwischen zwei Schritten ist das Fenster schon wieder offen, wenn dieses Ereignis eintrifft
function beende(){if(!laeuft)return;laeuft=false;wurzel.classList.remove('rundgang');App.setzeModus(davor);App.ansicht('heute','oben')}
dlg.addEventListener('close',()=>{if(!dlg.open)beende()});
ring.onclick=()=>{if(schritt().tipp)zeige(nr+1)};
$('rWeiter').onclick=()=>nr===SCHRITTE.length-1?beende():zeige(nr+1);
$('rZurueck').onclick=()=>nr<0?beende():zeige(nr-1);
$('rZu').onclick=beende;$('rundgangAuf').onclick=()=>starte();
addEventListener('resize',()=>{if(laeuft)platziere()});
// Beim ersten Öffnen: nach der Frage zum Teleskop. Wer eigene Werte eingibt, wird erst danach gefragt.
$('erstGeraet').addEventListener('close',()=>{const g=$('geraet');g.open?g.addEventListener('close',()=>starte(-1),{once:true}):starte(-1)});
window.Rundgang={starte,beende};
}

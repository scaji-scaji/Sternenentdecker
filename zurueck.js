// Zurück-Geste: beendet einen laufenden Rundgang, schließt sonst zuerst das oberste Fenster, dann „Handy folgen“, dann eine Seite unter „Einrichten“ oder „Planen“, dann geht es zu „Heute“. Erst danach verlässt sie die App.
// Für jede offene Ebene liegt ein Eintrag im Verlauf des Browsers. history.state.tiefe sagt, wie viele es sind.
{
let ebenen=[],unterwegs=false;
const wurzel=document.documentElement,tiefe=()=>history.state?.tiefe||0;
const offene=()=>[...(App.aktuell()==='heute'?[]:['bereich']),...(App.aktuell()==='einrichten'&&Geraete.offen()!=='liste'||App.aktuell()==='planen'&&Plan.jetzt()==='empf'?['seite']:[]),...(wurzel.classList.contains('folgt')?['folgt']:[]),...document.querySelectorAll('dialog[open]')];
// Neu Geöffnetes kommt nach oben, die Reihenfolge des Übrigen bleibt
function lies(){const da=offene();ebenen=[...ebenen.filter(x=>da.includes(x)),...da.filter(x=>!ebenen.includes(x))]}
function abgleich(){lies();if(unterwegs)return;const soll=ebenen.length,ist=tiefe();
 if(soll<ist){unterwegs=true;history.go(soll-ist)}
 // Ohne vorherigen Fingertipp überspringt der Browser neue Einträge. Dann erst beim ersten Tipp anlegen.
 else if(soll>ist&&navigator.userActivation?.hasBeenActive!==false)for(let i=ist+1;i<=soll;i++)history.pushState({tiefe:i},'')}
function schliesse(x){if(x==='bereich')App.ansicht('heute');else if(x==='seite')App.aktuell()==='planen'?Plan.teil('fav'):Geraete.bereich('liste');else if(x==='folgt')Bewegung.stopp();else if(x.dispatchEvent(new Event('cancel',{cancelable:true})))x.close()}
addEventListener('popstate',()=>{if(unterwegs){unterwegs=false;abgleich();return}Rundgang.beende();lies();while(ebenen.length>tiefe())schliesse(ebenen.pop());abgleich()});
const seh=new MutationObserver(abgleich);
document.querySelectorAll('dialog').forEach(d=>seh.observe(d,{attributes:true,attributeFilter:['open']}));document.querySelectorAll('.ansicht,.seite').forEach(d=>seh.observe(d,{attributes:true,attributeFilter:['hidden']}));seh.observe(wurzel,{attributes:true,attributeFilter:['class']});
document.addEventListener('click',()=>abgleich(),{capture:true,once:true});abgleich();
}

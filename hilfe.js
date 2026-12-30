// Hilfe: häufige Fragen zu den Funktionen und Begriffe von A bis Z, mit gemeinsamer Suche.
// Zu öffnen über jedes Element mit data-hilfe="fragen" oder data-hilfe="begriffe".
{
const $=i=>document.getElementById(i),{esc}=App,dlg=$('hilfefeld');
// [Überschrift, [Frage, Antwort in Absätzen]…]
const FRAGEN=[
['Zurechtfinden',
 ['Wie hängen die Bereiche zusammen?','Unter „Heute“ tippst du auf ein Ziel und siehst alles dazu. Von dort führt „Am Himmel zeigen“ zur Himmelskarte und „So findest du es“ zur Aufsuchkarte.','Mit „Merken“ oder dem Stern merkst du dir ein Ziel. Es steht dann unter „Planen“ bei „Meine Ziele“ und im Abendplan. Von dort und von den Terminen kommst du zur passenden Nacht oder Stelle am Himmel.'],
 ['Wie komme ich zurück?','Die Zurück-Geste des Handys schließt zuerst das offene Fenster und bringt dich dann zu „Heute“. Von einer Seite unter „Einrichten“ geht es vorher zur Übersicht, von „Ziele hinzufügen“ zu deinen Zielen. Über die Leiste unten wechselst du jederzeit den Bereich.']],
['Heute',
 ['Wonach entscheidet die App, was sich lohnt?','Jedes Ziel hat eine Grundnote bis 10, je nachdem, wie viel es zu sehen gibt. Jupiter, Saturn und der Orionnebel haben eine 10, die Andromedagalaxie eine 9. Diese Noten sind eine Einschätzung, keine Messwerte.','Je nach Nacht und Ort zählt die Note mehr oder weniger. Ab etwa 50° Höhe gibt es keinen Abzug, tiefer am Himmel wird er immer größer. Mondlicht schadet blassen Galaxien und Nebeln stark, hellen Sternhaufen und Doppelsternen wenig und Planeten gar nicht. Ein heller Ort oder eine Lampe trifft ebenfalls vor allem blasse Ziele. Unter dunklem Himmel gewinnen sie dazu.','Es zählt der beste Moment der Nacht. Dabei muss es dunkel genug sein, und das Ziel muss insgesamt mindestens 20 Minuten lang über deinen Hindernissen stehen.','Wolken ändern die Reihenfolge unter „Heute“ nicht, sie stehen oben im Überblick. Die Empfehlungen unter „Planen“ berücksichtigen sie.'],
 ['Wie werden die Highlights ausgewählt?','Die drei Ziele mit der höchsten Bewertung heißen „Highlight“. Ist nur ein Teil der Nacht klar, zählt bei „Wenn es klar ist“ nur dieser Teil. Bei „Ganze Nacht“ und bei einer gewählten Uhrzeit zählt die ganze Nacht.','Ein Filter ändert nicht, was ein Highlight ist. Auch deine Ausrüstung ändert die Auswahl nicht.'],
 ['Was zeigen Uhrzeit und Balken in der Liste?','Links steht die beste Zeit. Der farbige Balken zeigt, wann ein Ziel in dieser Nacht zu sehen ist, der helle Strich darin die beste Zeit. Die Liste läuft vom Abend zum Morgen, in jedem Abschnitt stehen zuerst nur die vier lohnendsten Ziele.','Hast du eine Uhrzeit gewählt, steht links die Himmelsrichtung, und der helle Strich zeigt deine Uhrzeit. Was in der nächsten Stunde verschwindet, steht oben unter „Zuerst ansehen“.'],
 ['Was bedeutet „klar von 21 bis 5 Uhr“?','In dieser Zeit sind weniger als 50 % Wolken vorhergesagt, mindestens zwei Stunden am Stück. Gibt es mehrere solche Phasen, stehen alle da, und auf der Nachtkarte steht zum Beispiel „2× klar“. Einzelne klare Stunden nennt die App nur als Hinweis, denn darauf ist wenig Verlass. Bei „trüb“ gibt es keine klare Phase. Bei den Wolken steht hell für klar und dunkel für bewölkt. Die Zeile „Licht“ zeigt Mond und Dämmerung: Je dunkler das Feld, desto besser für schwache Ziele.','„Wenn es klar ist“ rahmt die klaren Stunden ein und zeigt nur Ziele und Zeiten aus allen klaren Phasen. Mit „Ganze Nacht“ siehst du alles.'],
 ['Wie benutze ich den Kompass beim Ziel?','Öffne ein Ziel und halte das Handy vor dich. Der Pfeil zeigt, wohin du dich drehen musst. Steht dort „Richtung stimmt“, liegt das Ziel vor dir, so hoch wie angegeben. Eine Faust am ausgestreckten Arm ist etwa 10° hoch.','Metall und magnetische Handyhüllen lenken den Kompass ab. Geh ein paar Schritte vom Teleskop weg. Zeigt er trotzdem falsch, bewege das Handy ein paarmal in einer liegenden Acht.'],
 ['Warum fehlt ein Objekt?','Meist steht es in dieser Nacht hinter Häusern oder Bäumen, unter dem Horizont oder nur kurz am dunklen Himmel. Prüfe auch, ob über der Liste ein Filter gesetzt ist, und wähle „Ganze Nacht“. „Weitere anzeigen“ öffnet den Rest eines Abschnitts.','Über die Lupe oben findest du jedes Objekt der App, auch wenn es gerade nicht zu sehen ist.'],
 ['Wie verlässlich ist die Wolkenvorhersage?','Für heute und morgen hilft sie meist gut. Ab dem vierten Tag ist sie nur noch eine Tendenz, und nach etwa einer Woche gibt es keine mehr. Schau am besten kurz vor dem Aufbauen noch einmal nach.'],
 ['Was ändert der Schalter „Tag“ und „Nacht“?','Bei „Tag“ geht es nur um die Sonne. Die App ist dann hell und zeigt, wann die Sonne über deinen Häusern und Bäumen steht, wie viele Wolken kommen und welche Tage sich lohnen. Ist sie für heute verschwunden, geht es mit morgen los.','Sterne, Planeten und Nebel findest du bei „Nacht“. Die App schaltet nicht von selbst um. Nach Sonnenuntergang erinnert sie dich mit einem Hinweis.'],
 ['Wozu ist die Wolkenkarte da?','Sie zeigt, ob eine Lücke zu dir zieht. Helles Gelb heißt klar, dunkel heißt bewölkt. Du findest sie unter „Heute“ bei „Mehr zu dieser Nacht“ und kannst die Nacht dort auch abspielen.']],
['Himmel',
 ['Wie lese ich die Himmelskarte?','Du siehst den Himmel so, wie er über deinen Häusern und Bäumen steht. Kleine Kreise und Ellipsen sind Ziele fürs Teleskop, Linien verbinden die Sterne eines Sternbilds.','Die Knöpfe N bis NW drehen die Karte, „Zenit“ zeigt den Himmel über deinem Kopf. Tippst du auf „Hindernisse“, werden Häuser und Bäume durchsichtig.'],
 ['Warum läuft der Himmel beim Öffnen von selbst?','Ist es noch hell, spielt die Karte jedes Mal den Abend bis zur Dunkelheit ab. Danach siehst du den Himmel zu Beginn der Nacht. Ist es schon dunkel, zeigt sie gleich die jetzige Uhrzeit. Tippe irgendwohin, um es zu überspringen.','Hast du auf deinem Gerät Bewegungen reduziert, springt die Karte gleich zur Dunkelheit.'],
 ['Wie sehe ich, was später am Himmel steht?','Zieh die Stundenskala am unteren Rand der Karte zur Seite. Der Himmel bewegt sich dann stufenlos durch die gewählte Nacht. Ist es noch hell, beginnt die Skala bei der jetzigen Uhrzeit. Der Strich in der Mitte ist die gezeigte Uhrzeit, der kleine Punkt die jetzige. „Jetzt“ bringt dich zurück.','Das geht auch bei „Handy folgen“. Richte das Handy zum Beispiel auf eine Lücke zwischen den Dächern und sieh, was später hindurchzieht. Zum Ausrichten auf einen Stern gehst du erst zurück zu jetzt.'],
 ['„Handy folgen“ zeigt in die falsche Richtung. Was tun?','Der Kompass lässt sich leicht stören, zum Beispiel von Autos, Metall oder magnetischen Handyhüllen. Manchmal hilft es, das Handy neu zu starten. Richte die Bildmitte auf einen hellen Stern oder Planeten, den du sicher erkennst, und tippe auf „Auf … ausrichten“. Am Tag geht das nur mit dem Mond. Danach zählt nur noch der Drehsensor. Er läuft mit der Zeit etwas davon, dann richte einfach neu aus.','Halte das Handy nach dem Start kurz flach und ruhig, dann heb es zum Himmel. Flach stört ein Magnet in der Hülle den Kompass am wenigsten, und das iPhone kennt die Richtung sonst gar nicht. „Richtung prüfen“ zeigt dir, was der Kompass meldet, und hilft beim Eingrenzen.','Du kannst die Karte auch mit dem Finger seitlich verschieben, bis sie passt.']],
['Am Teleskop',
 ['Wie finde ich ein Ziel mit dem Teleskop?','Öffne das Ziel und tippe auf „So findest du es“. Die Aufsuchkarte führt dich von einem hellen Stern Schritt für Schritt hin, passend zu deinem Sucher.','Oder du nimmst „Am Teleskop“. Dann zeigt dir das Handy auf dem Rohr, wohin du schieben musst.'],
 ['Wie funktioniert „Am Teleskop“?','Du legst das Handy flach auf das Rohr, stellst einen hellen Stern mittig ins Okular und tippst auf den Knopf. Danach zeigt ein Pfeil, wie weit es zum Ziel noch ist.','Meist landest du nah dran. Schau zuerst in den Sucher und rück das Ziel dort in die Mitte. Geht der Bildschirm aus, musst du neu abgleichen.'],
 ['Welches Okular soll ich nehmen?','Das steht bei jedem Ziel unter „Das nimmst du dazu“, passend zu deiner Ausrüstung. „Okulare vergleichen“ zeigt dir, wie groß das Ziel in jedem deiner Okulare wirkt.','Zum Suchen nimmst du immer das Okular mit der größten Millimeterzahl. Es zeigt am meisten Himmel.'],
 ['Warum sehe ich nur einen grauen Fleck?','Das ist normal. Galaxien und Nebel sind so schwach, dass das Auge kaum Farben erkennt. Die bunten Bilder entstehen durch lange Belichtung.','Gib deinen Augen mindestens 20 Minuten im Dunkeln und schau knapp am Ziel vorbei. So erkennst du mehr.'],
 ['Warum steht das Bild auf dem Kopf?','Das liegt an der Bauart und ist kein Fehler. In Dobson- und Newton-Teleskopen steht das Bild auf dem Kopf, bei Teleskopen mit Zenitspiegel ist es seitenverkehrt. Die Aufsuchkarte rechnet das ein.'],
 ['Kann ich mit dem Teleskop die Sonne anschauen?','Nur mit einem Sonnenfilter, der vorne die ganze Öffnung abdeckt. Ohne ihn darfst du nie mit Teleskop, Sucher oder Fernglas in die Sonne schauen, auch nicht kurz. Das kann dich sofort blind machen.','Trag den Filter unter „Einrichten“ bei „Ausrüstung“ ein. Dann zeigt dir die App bei der Sonne, welches Okular passt und wie du vorgehst. Filter zum Einschrauben ins Okular schützen dich nicht.','Hast du ein eigenes Sonnenteleskop, trag es dort als „Sonnenteleskop“ ein. Es zählt nur in der Tagansicht, deine Ziele für die Nacht rechnen weiter mit dem anderen Teleskop.'],
 ['Woher kommt das Bild der Sonnenflecken?','Von der Raumsonde SDO der NASA. Das Bild ist meist etwa eine Stunde alt. Die NOAA in den USA nummeriert und zählt die Fleckengruppen einmal am Tag, daraus entstehen die Markierungen. Ein neuer Fleck kann deshalb schon im Bild sein, bevor er eine Nummer hat.']],
['Planen',
 ['Wie mache ich mir einen Abendplan?','Tippe unter „Planen“ auf „Ziele hinzufügen“ und suche dir aus, was du sehen möchtest. „Meine Ziele“ zeigt dir für jedes Ziel die beste Nacht, beim Antippen auch weitere. Unter „Abendplan“ tippst du auf eine Nacht und bekommst eine Reihenfolge mit Uhrzeiten.'],
 ['Wie stelle ich ein, von wann bis wann ich beobachte?','Zieh unter „Abendplan“ am Balken: links der Beginn, rechts das Ende. Der Zeitraum gilt für alle Nächte und auch für „Meine Ziele“ und die Empfehlungen, aber nicht für „Heute“.','Der Balken beginnt, wenn die ersten hellen Sterne und Planeten zu sehen sind. Steht der linke Griff ganz links, richtet sich der Beginn in jeder Nacht nach der Dämmerung.'],
 ['Wie halte ich fest, was ich gesehen habe?','Öffne das Ziel und tippe auf „Gesehen“ oder „Notiz“. Alle Einträge stehen unter „Planen“ im Tagebuch, und deine letzte Notiz erscheint beim Planen direkt am Ziel.']],
['Einrichten und Daten',
 ['Kann ich mehr über ein Ziel lesen?','Ja. Wähle unter „Einrichten“ bei „Objektinfos“ die Stufe „Ausführlich“. Dann stehen bei jedem Ziel weitere Tipps zum Beobachten und mehr Hintergrund. Mit „Kurz“ siehst du nur das Wichtigste.'],
 ['Wie messe ich, wie hoch Häuser und Bäume sind?','Am einfachsten mit dem Handy. Öffne unter „Einrichten“ den Punkt „Orte“, tippe bei deinem Ort auf „Bearbeiten“ und dann auf „Weiter“, bis „Dachkante abfahren“ erscheint. Dreh dich einmal im Kreis und folge mit dem Fadenkreuz den Dächern und Bäumen. Am besten geht das bei Tageslicht.','Stimmt danach die Himmelsrichtung nicht, dreh den Rundblick auf der nächsten Seite in 3°-Schritten. Eine einzelne Stelle fährst du dort noch einmal ab.','Ohne Kamera nimmst du die Faust am ausgestreckten Arm: Sie ist etwa 10° hoch. Zähle von der Augenhöhe aus, wie viele Fäuste bis zur Oberkante passen, und trag die Höhen von Hand ein.'],
 ['Was stelle ich ein, wenn ich unterwegs bin?','Tippe oben auf den Ortsnamen und dann auf „Aktuellen Standort nutzen“. Der Ort gilt drei Tage und verschwindet dann von selbst. Ohne Ortung suchst du ihn unter „Einrichten“ bei „Orte“ mit „Ich bin gerade woanders“. Deine Ziele gelten überall.'],
 ['Wie nehme ich meine Daten auf ein anderes Gerät mit?','Speichere unter „Einrichten“ bei „Sicherung“ eine Datei und lies sie auf dem anderen Gerät ein. Fotos sind nicht enthalten.'],
 ['Brauche ich draußen Internet?','Zum Öffnen der App und für neue Wolkendaten ja. Ist sie einmal geöffnet, rechnet sie auf deinem Gerät. Öffne die erste Aufsuchkarte am besten noch mit Empfang, dabei lädt die App ihre Sternkarte.'],
 ['Wie melde ich einen Fehler oder eine Idee?','Tippe unter „Einrichten“ auf „Fehler oder Idee melden“ und beschreib kurz, worum es geht. Du kannst die Meldung über ein Google-Formular ohne Konto schicken oder bei GitHub eintragen, dort ist sie öffentlich.','Dein Ort und deine Notizen werden nicht mitgeschickt.']]];

// [Begriff, Erklärung, weitere Suchwörter]. Die Reihenfolge ist egal, sortiert wird beim Anzeigen.
const eigene=()=>!geraet.beispiel&&!OKULAR.ohne;
const BEGRIFFE=()=>[
 ['Abgleichen','Der App zeigen, wohin das Teleskop gerade zeigt. Dafür stellst du einen bekannten Stern mittig ins Okular und bestätigst.','ausrichten kalibrieren'],
 ['Aufsuchkarte','Eine kleine Sternkarte, die dich von einem hellen Stern Schritt für Schritt zum Ziel führt. In der App heißt der Knopf „So findest du es“.','starhopping'],
 ['Auskühlen','Das Teleskop muss draußen erst so kalt werden wie die Luft, sonst flimmert das Bild. Rechne mit etwa 30 Minuten.'],
 ['Austrittspupille','So breit ist das Lichtbündel, das aus dem Okular kommt. Über etwa 7 mm geht Licht am Auge vorbei, unter etwa 1 mm wird das Bild dunkel.'+(eigene()?' Mit deinem '+OKULAR.klein[2]+' sind es '+zahl(teleskop().d/OKULAR.klein.w.v)+' mm.':'')],
 ['Barlow-Linse','Eine Linse, die vor das Okular gesteckt wird und die Vergrößerung erhöht. Eine 2×-Barlow verdoppelt sie.'],
 ['Beste Zeit','Der Zeitpunkt, zu dem ein Ziel an deinem Ort am günstigsten steht: möglichst hoch, bei dunklem Himmel und mit wenig Mondlicht.'],
 ['Bildfeld','Der Ausschnitt des Himmels, den du im Okular siehst. Angegeben wird er in Bogenminuten oder Grad.','gesichtsfeld blickfeld'],
 ['Bogenminute, Bogensekunde','Maße für kleine Winkel am Himmel. Ein Grad hat 60 Bogenminuten (′), eine Bogenminute hat 60 Bogensekunden (″). Der Vollmond ist rund 30 Bogenminuten groß.'],
 ['Brennweite','Der Weg des Lichts im Teleskop bis zum scharfen Bild, in Millimetern. Teilst du die Brennweite des Teleskops durch die des Okulars, bekommst du die Vergrößerung.'],
 ['Dobson','Ein Newton-Teleskop auf einem einfachen Drehgestell am Boden. Es ist leicht zu bedienen und bietet viel Öffnung fürs Geld.'],
 ['Doppelstern','Zwei Sterne, die am Himmel dicht beieinanderstehen. Mit bloßem Auge wirken sie meist wie einer, im Teleskop siehst du beide.'],
 ['Dunkelanpassung','Im Dunkeln werden deine Augen immer empfindlicher. Das dauert mindestens 20 Minuten, und ein heller Bildschirm macht es sofort zunichte.','dunkeladaption'],
 ['Eigengesichtsfeld','Wie weit der Blick durch ein Okular wirkt, in Grad. Ein Plössl hat etwa 50°, ein Weitwinkelokular etwa 68°. Den Wert findest du in der Produktbeschreibung.','scheinbares gesichtsfeld'],
 ['Farbfilter','Ein farbiges Glas, das ins Okular geschraubt wird. Es hebt Einzelheiten auf Planeten hervor, zum Beispiel die Wolkenbänder des Jupiter.'],
 ['Faust','Ein Maß, das du immer dabeihast: Eine Faust am ausgestreckten Arm ist etwa 10° breit und hoch.'],
 ['Galaxie','Ein riesiges Sternsystem weit außerhalb unserer Milchstraße. Im Teleskop siehst du einen grauen, weichen Lichtfleck.'],
 ['Gasnebel','Eine leuchtende Wolke aus Gas im All. Am bekanntesten ist der Orionnebel, M 42.'],
 ['Grad','Damit misst man Abstände und Höhen am Himmel. Vom Horizont bis genau über dir sind es 90°.','winkel'],
 ['Helligkeit (mag)','Je kleiner die Zahl, desto heller. Die hellsten Sterne haben etwa 0 mag, mit bloßem Auge siehst du an einem dunklen Ort Sterne bis etwa 6 mag. Größe und mag bedeuten dasselbe.','magnitude größe'],
 ['Hindernisse','Häuser, Bäume und Hügel, die dir den Blick verdecken. Die App zeigt nur Ziele, die darüber stehen.','horizont'],
 ['Höhe','Wie hoch ein Ziel über dem Horizont steht, in Grad. 0° ist am Horizont, 90° genau über dir. Je höher, desto klarer ist das Bild.'],
 ['Kugelsternhaufen','Ein dichter Ball aus Hunderttausenden alten Sternen. Bei hoher Vergrößerung erkennst du am Rand einzelne Sterne.'],
 ['Leuchtsucher','Ein Sucher ohne Vergrößerung. Er blendet einen roten Punkt oder Ringe vor den Himmel, mit denen du zielst. Auch der Telrad gehört dazu.','telrad radiant red dot'],
 ['M und NGC','Nummern aus zwei Verzeichnissen von Galaxien, Nebeln und Sternhaufen. M steht für Charles Messier, NGC für „New General Catalogue“.','messier katalog'],
 ['Mondphase','Wie viel vom Mond beleuchtet ist. Rund um Neumond ist der Himmel am dunkelsten. Krater wirken bei Halbmond am schönsten, weil sie dann Schatten werfen.','neumond vollmond'],
 ['Nebelfilter (UHC, OIII)','Filter, die nur das Licht leuchtender Gasnebel gut durchlassen. Der Himmel wird dunkler, der Nebel tritt hervor. Bei Galaxien und Sternen helfen sie nicht.','h-beta cls'],
 ['Newton','Ein Teleskop mit Hauptspiegel am unteren Ende. Du schaust oben von der Seite hinein.','spiegelteleskop reflektor'],
 ['Offener Sternhaufen','Eine lockere Gruppe junger Sterne, die zusammen entstanden sind. Am bekanntesten sind die Plejaden.'],
 ['Öffnung','Der Durchmesser von Spiegel oder Linse. Je größer, desto mehr Licht sammelt das Teleskop und desto schwächere Ziele zeigt es. 8 Zoll sind rund 200 mm.','zoll'],
 ['Öffnungsverhältnis (f/)','Brennweite geteilt durch Öffnung. Bei 1200 mm Brennweite und 200 mm Öffnung ist es f/6.'],
 ['Okular','Das kleine Wechselteil, durch das du ins Teleskop schaust. Es bestimmt die Vergrößerung: je kleiner die Millimeterzahl, desto stärker.'],
 ['Planetarischer Nebel','Die abgestoßene Hülle eines alten Sterns, oft klein und rund. Mit Planeten hat er trotz des Namens nichts zu tun.'],
 ['Plössl','Eine bewährte, günstige Bauart von Okularen mit etwa 50° Eigengesichtsfeld.'],
 ['Refraktor','Ein Linsenteleskop. Du schaust am hinteren Ende hinein, meist über einen Zenitspiegel.','linsenteleskop'],
 ['Dämmerung','Das Licht der Sonne, das nach Sonnenuntergang und vor Sonnenaufgang noch am Himmel steht.','restlicht'],
 ['Richtig dunkel','Die Zeit, in der die Sonne mindestens 15° unter dem Horizont steht. Erst dann lohnen sich blasse Galaxien und Nebel. Um die Sommersonnenwende wird es in manchen Gegenden nie so dunkel.','dämmerung nacht'],
 ['Ruhige Luft','Flimmert die Luft wenig, bleiben Planeten auch bei hoher Vergrößerung scharf. Funkeln die Sterne stark, nimm lieber eine kleinere Vergrößerung.','seeing'],
 ['Schleier','Hohe, dünne Wolken. Mond und Planeten sind oft trotzdem zu sehen, Galaxien und Nebel kaum.'],
 ['H-Alpha','Das tiefrote Licht von leuchtendem Wasserstoff. Teleskope dafür zeigen die Schicht über der sichtbaren Sonnenoberfläche, mit Protuberanzen und Filamenten.','sonnenteleskop'],
 ['Protuberanz','Eine Wolke aus leuchtendem Gas, die über den Rand der Sonne hinausragt. Vor der Sonnenscheibe sieht sie wie ein dunkler Faden aus und heißt Filament.','filament h-alpha'],
 ['Sonnenfilter','Ein Filter aus Folie oder Glas, der vorne vor die ganze Öffnung des Teleskops kommt und fast das ganze Sonnenlicht abhält. Zum Durchschauen muss er OD 5 haben, also nur ein Hunderttausendstel des Lichts durchlassen.','sonne astrosolar folie'],
 ['Sonnenfleck','Eine dunkle Stelle auf der Sonne, an der ein starkes Magnetfeld den Nachschub an heißem Gas bremst. Große Flecken übertreffen die Erde.','sonne umbra penumbra'],
 ['Sternbild','Eine gedachte Figur aus hellen Sternen. Du findest sie mit bloßem Auge, für ein Okular ist sie viel zu groß.'],
 ['Sucher','Das kleine Fernrohr am Teleskop, mit dem du zielst. Es zeigt viel mehr Himmel als das Okular. Sucher und Teleskop müssen auf denselben Punkt zeigen, prüf das vor dem Start.'],
 ['Vergrößerung','Brennweite des Teleskops geteilt durch Brennweite des Okulars.'+(eigene()?' An deinem '+teleskopName()+' ergibt dein '+OKULAR.klein[2]+' '+OKULAR.klein[0]+'×.':' 1200 mm geteilt durch 25 mm ergibt 48×.')+' Mehr ist nicht immer besser, denn das Bild wird dabei dunkler und unruhiger.'],
 ['Vorbeischauen','Der Trick für schwache Ziele: Schau knapp daneben statt direkt darauf. Der Rand des Auges ist im Dunkeln empfindlicher als die Mitte.','indirektes sehen'],
 ['Zenit','Der Punkt genau über deinem Kopf.'],
 ['Zenitspiegel','Ein kleiner Spiegel vor dem Okular, der den Blick bequem zur Seite lenkt. Dadurch ist das Bild seitenverkehrt.']
].sort((a,b)=>a[0].localeCompare(b[0],'de'));

let teil='fragen';
const frage=([f,...a])=>`<details><summary><b>${esc(f)}</b></summary>${a.map(x=>`<p>${esc(x)}</p>`).join('')}</details>`;
const begriffe=l=>`<dl>${l.map(([n,t])=>`<dt>${esc(n)}</dt><dd>${esc(t)}</dd>`).join('')}</dl>`;
function zeige(){const s=$('hSuche').value.toLowerCase().trim(),passt=x=>x.join(' ').toLowerCase().includes(s);$('hTeile').hidden=!!s;
 for(const b of $('hTeile').children)b.setAttribute('aria-pressed',b.dataset.h===teil);
 if(s){const f=FRAGEN.flatMap(g=>g.slice(1)).filter(passt),b=BEGRIFFE().filter(passt).sort((x,y)=>y[0].toLowerCase().includes(s)-x[0].toLowerCase().includes(s));
  $('hInhalt').innerHTML=(b.length?'<h3>Begriffe</h3>'+begriffe(b):'')+(f.length?'<h3>Fragen</h3>'+f.map(frage).join(''):'')||'<p>Dazu steht hier nichts. Planeten, Galaxien und andere Objekte findest du über die Lupe oben in der App.</p>'}
 else $('hInhalt').innerHTML=teil==='fragen'?FRAGEN.map(([t,...l])=>`<h3>${t}</h3>`+l.map(frage).join('')).join(''):begriffe(BEGRIFFE())}
const oben=()=>dlg.querySelector('.rolle').scrollTop=0;
function oeffne(t){teil=t;$('hSuche').value='';zeige();if(!dlg.open)dlg.showModal();oben()}
$('hSuche').oninput=zeige;$('hTeile').onclick=e=>{const{h}=e.target.dataset;if(h){teil=h;zeige();oben()}};$('hZu').onclick=()=>dlg.close();
document.addEventListener('click',e=>{const b=e.target.closest('[data-hilfe]');if(b)oeffne(b.dataset.hilfe)});
window.Hilfe={oeffne};
}

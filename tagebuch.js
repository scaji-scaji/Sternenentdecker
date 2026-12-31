// Beobachtungstagebuch: je Beobachtung ein Eintrag {obj, tag, gesehen, text, ort, okular, neu}
{
const $=i=>document.getElementById(i),{esc,merken}=App,dlg=$('eintrag');
let alle={},f=null,wegSicher=false;
const lies=(id,d)=>d&&typeof d==='object'&&typeof d.obj==='string'&&objekt(d.obj)&&/^\d{4}-\d\d-\d\d$/.test(d.tag)?{id,obj:d.obj,tag:d.tag,gesehen:!!d.gesehen,text:String(d.text||'').slice(0,2000),ort:String(d.ort||'').slice(0,60),neu:Number.isFinite(d.neu)?d.neu:0}:null;
function nimm(l){alle={};for(const[id,d]of l){const e=lies(id,d);if(e)alle[id]=e}}
const von=obj=>Object.values(alle).filter(e=>e.obj===obj).sort((a,b)=>b.tag.localeCompare(a.tag)||b.neu-a.neu);
// Bis 8 Uhr früh zählt noch die Nacht davor, bei der Sonne gilt immer das Datum von heute
const heute=obj=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(obj==='Sun'?Date.now():mittag(0)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
const tagText=(t,lang)=>new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',day:'numeric',month:lang?'long':'short',year:'numeric'}).format(new Date(t+'T12:00Z'));
const kuerze=(t,n)=>{t=t.replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t};
const notiz=obj=>von(obj).find(e=>e.text)?.text.replace(/\s+/g,' ')||'';

function setze(id,e){if(e)alle[id]=e;else delete alle[id];merken.setz('tagebuch',alle);frisch()}
// Ist die App in einem zweiten Tab offen, dessen Einträge übernehmen
addEventListener('storage',e=>{if(e.key?.endsWith('.tagebuch')){nimm(Object.entries(merken.lies('tagebuch')||{}));frisch()}});
const neuerEintrag=(obj,x)=>({id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),obj,tag:heute(obj),gesehen:false,text:'',ort:platz.name,neu:Date.now(),...x});

// ---- In der Infobox ----
let jetzt=null;// geöffnetes Objekt
function innen(){const{id,karte,n}=jetzt,l=von(id),h=heuteGesehen(id),bild=objekt(id).bild,name=e=>(e.gesehen?'✓ Gesehen am ':'Notiz vom ')+tagText(e.tag,true)+(e.ort?', '+e.ort:'');
 return`<div class="akt">${id==='Sun'?'':`<button type="button" data-tb="favorit" aria-pressed="${Plan.hat(id)}" >${Plan.hat(id)?'★ Gemerkt':'☆ Merken'}</button>`}<button type="button" data-tb="gesehen" aria-label="${h?'Heute gesehen, Eintrag ändern':'Als gesehen abhaken'}">${h?'✓ Gesehen':'Gesehen'}</button><button type="button" data-tb="notiz">Notiz</button></div>${bild||karte||id==='Sun'?'':`<p class="klein">Die Aufsuchkarte gibt es für Nächte, in denen das Objekt zu sehen ist.</p>`}
 ${l.length?`<h3>Dein Tagebuch</h3><div class="notizen">${l.map(e=>`<button type="button" data-eintrag="${esc(e.id)}"><small>${esc(name(e))}</small>${e.text?`<span>${esc(e.text)}</span>`:'<small>Antippen, um eine Notiz zu ergänzen</small>'}</button>`).join('')}</div>`:''}`}
function block(id,n,karte){jetzt={id,n,karte};return`<div id="infoTagebuch">${innen()}</div>`}
function frisch(){const b=$('infoTagebuch');if(b&&jetzt){b.innerHTML=innen()}App.auffrischen();App.listeNeu();if($('planTagebuch').hidden===false)liste()}
$('infoInhalt').addEventListener('click',e=>{const b=e.target.closest('[data-tb],[data-eintrag]');if(!b||!jetzt)return;if(b.dataset.tb==='favorit'){Plan.schalte(jetzt.id);frisch();return}
 if(b.dataset.eintrag)oeffne(alle[b.dataset.eintrag]);else if(b.dataset.tb==='notiz'){if(angefangen?.obj===jetzt.id)setzeFort();else oeffne(neuerEintrag(jetzt.id),true)}else abhaken(jetzt.id)});
// Abhaken legt sofort einen Eintrag an. Ist heute schon einer da, öffnet er sich zum Ändern.
const heuteGesehen=id=>von(id).find(x=>x.gesehen&&x.tag===heute(id));
function abhaken(id){const h=heuteGesehen(id);if(h)return oeffne(h);const x=neuerEintrag(id,{gesehen:true});setze(x.id,x)}

// ---- Angefangene Notiz ----
// Wird beim Tippen gesichert, damit nichts verloren geht, wenn die App mittendrin geschlossen wird
const formular=()=>dlg.open&&f?{...f.e,gesehen:$('tGesehen').checked,text:$('tText').value,tag:$('tTag').value||f.e.tag,ort:$('tOrt').value,neuEintrag:!!f.neu}:null;
let angefangen=null;const pruefeAngefangen=x=>{const e=x&&lies(x.id,x);return e&&e.text.trim()?{...e,neuEintrag:!!x.neuEintrag}:null};
function merkeAngefangen(){const x=formular();if(!x||x.text===f.e.text&&!f.fortgesetzt)return;angefangen=pruefeAngefangen(x);merken.setz('notizEntwurf',angefangen)}
const vergiss=()=>{angefangen=null;merken.setz('notizEntwurf',null);window.Stand?.sichern()};
function setzeFort(){const x=angefangen;if(!x)return;const{neuEintrag,...e}=x;oeffne(e,neuEintrag);f.fortgesetzt=true}
$('tInhalt').addEventListener('input',merkeAngefangen);

// ---- Formular ----
function oeffne(e,neu){if(!e)return;f={e,neu};wegSicher=false;const o=objekt(e.obj);$('tTitel').textContent=o.name;$('tWeg').hidden=!!neu;$('tWeg').textContent='Löschen';
 $('tInhalt').innerHTML=`<label class="haken"><input type="checkbox" id="tGesehen"${e.gesehen?' checked':''}> Gesehen</label><label class="feld">Notiz<textarea id="tText" rows="5" maxlength="2000" placeholder="Zum Beispiel: Mit 6 mm gut zu erkennen, beim nächsten Mal früher anfangen">${esc(e.text)}</textarea></label><label class="feld">${e.obj==='Sun'?'Tag':'Nacht vom'}<input type="date" id="tTag" value="${e.tag}" max="${heute(e.obj)}"></label><label class="feld">Ort<input type="text" id="tOrt" maxlength="60" value="${esc(e.ort)}"></label><p id="tFehler" class="hinweis" role="alert"></p>`;dlg.showModal()}
$('tSpeichern').onclick=()=>{const x={...f.e,gesehen:$('tGesehen').checked,text:$('tText').value.trim(),tag:$('tTag').value,ort:$('tOrt').value.trim()};
 if(!/^\d{4}-\d\d-\d\d$/.test(x.tag))return void($('tFehler').textContent='Bitte wähle ein Datum.');if(!x.gesehen&&!x.text)return void($('tFehler').textContent='Schreib eine Notiz oder hake „Gesehen“ an.');dlg.close();vergiss();setze(x.id,x)};
$('tWeg').onclick=()=>{if(!wegSicher){wegSicher=true;$('tWeg').textContent='Wirklich löschen?';return}dlg.close();vergiss();setze(f.e.id,null)};$('tZu').onclick=()=>{dlg.close();if($('planTagebuch').hidden===false)liste()};
$('planTagebuch').addEventListener('click',e=>{if(e.target.closest('[data-fort]'))setzeFort()});

// ---- Übersicht unter „Planen“ ----
function liste(){const l=Object.values(alle).sort((a,b)=>b.tag.localeCompare(a.tag)||b.neu-a.neu),objekte=new Set(l.filter(e=>e.gesehen&&!e.obj.startsWith('komet:')).map(e=>e.obj)),tage=[...new Set(l.map(e=>e.tag))];
 $('planTagebuch').innerHTML=(angefangen?`<div class="notizen"><button type="button" data-fort><b>Angefangene Notiz fortsetzen</b><span>${esc(objekt(angefangen.obj).name+': '+kuerze(angefangen.text,80))}</span></button></div>`:'')+(l.length?`<p><strong>${objekte.size} von ${ALLE.filter(o=>!o.komet).length+1}</strong> Objekten gesehen.</p>${tage.map(t=>`<h2>${l.some(e=>e.tag===t&&e.obj!=='Sun')?'Nacht vom':'Tag:'} ${tagText(t,true)}</h2><div class="notizen">${l.filter(e=>e.tag===t).map(e=>{const o=objekt(e.obj);return`<button type="button" data-info="${esc(e.obj)}"><b>${e.gesehen?'✓ ':''}${esc(o.name)}</b>${e.text?`<span>${esc(e.text)}</span>`:''}<small>${esc([o.art,e.ort].filter(Boolean).join(', '))}</small></button>`}).join('')}</div>`).join('')}`:'<div class="leer"><p>Noch keine Einträge. Öffne ein Objekt und tippe auf „Gesehen“ oder „Notiz“.</p><button type="button" data-zu="empf">Ziele aussuchen</button></div>')}
// Kurzzeile für Empfehlungen, Ziele und Abendplan
function zeile(id,n){const l=von(id);if(!l.length)return'';const g=l.find(e=>e.gesehen),t=notiz(id);return`<small class="tb">${g?'✓ Gesehen am '+tagText(g.tag):''}${t?(g?': ':'Notiz: ')+'„'+esc(kuerze(t,n))+'“':''}</small>`}
// Alle Einträge zu einem Objekt, für die Tagansicht
const fuer=id=>{const l=von(id);return l.length?`<div class="notizen">${l.map(e=>`<button type="button" data-info="${esc(id)}"><b>${e.gesehen?'✓ ':''}${tagText(e.tag,true)}</b>${e.text?`<span>${esc(e.text)}</span>`:''}${e.ort?`<small>${esc(e.ort)}</small>`:''}</button>`).join('')}</div>`:''};
window.Tagebuch={fuer,angefangen:()=>angefangen,setzeFort,formularOffen:()=>dlg.open,nimmAngefangen(x){if(!angefangen&&!dlg.open)angefangen=pruefeAngefangen(x)},gesehen:id=>von(id).some(e=>e.gesehen),anzahl:()=>Object.values(alle).filter(e=>e.gesehen).length,notiz,zeile,block,liste,abhaken,heuteGesehen};
nimm(Object.entries(merken.lies('tagebuch')||{}));angefangen=pruefeAngefangen(merken.lies('notizEntwurf'));App.listeNeu();
}

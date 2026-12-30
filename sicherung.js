// Sicherung: alles Eingetragene als Datei speichern und wieder einlesen. Fotos bleiben außen vor. Dazu die Begrüßung beim ersten Öffnen.
{
const $=i=>document.getElementById(i),{merken}=App,stand=t=>$('sicherungStand').textContent=t,FELDER=['orte','ort','ausruestung','plan','tagebuch','fenster','neues','filter','infos','mond'];
$('sichern').onclick=()=>{const d={app:'sternenentdecker',version:1,erstellt:new Date().toISOString()};for(const k of FELDER){const v=merken.lies(k);if(v!=null)d[k]=v}
 for(const[id,p]of Object.entries(d.orte||{}))d.orte[id]={...p,fotos:{}};
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'}));a.href=u;a.download='sternenentdecker-'+d.erstellt.slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);stand('Die Sicherung liegt bei deinen Downloads. Sie enthält deine Orte und Notizen, aber keine Fotos.')};
// Orte und Tagebuch werden ergänzt, der Rest wird ersetzt. Geprüft wird der Inhalt beim nächsten Start wie alles Gespeicherte.
const objekt=x=>x&&typeof x==='object'&&!Array.isArray(x);
$('einlesen').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let d;try{d=JSON.parse(await f.text())}catch{}
 if(!objekt(d)||d.app!=='sternenentdecker'){stand('Das ist keine Sicherung aus dem Sternenentdecker.');return}
 let ok=true;for(const k of FELDER){if(d[k]==null)continue;let v=d[k];if(k==='orte'||k==='tagebuch'||k==='mond'){if(!objekt(v))continue;const alt=merken.lies(k)||{};if(k==='orte')v=Object.fromEntries(Object.entries(v).filter(([,p])=>objekt(p)).map(([id,p])=>[id,{...p,fotos:alt[id]?.fotos||{}}]));v={...alt,...v}}ok=merken.setz(k,v)&&ok}
 if(!ok){stand('Die Sicherung ließ sich nicht vollständig speichern. Vielleicht ist der Speicher des Browsers voll oder gesperrt.');return}stand('Eingelesen. Die App lädt neu …');setTimeout(()=>location.reload(),600)};
// Den Browser bitten, die Daten nicht von selbst aufzuräumen
document.addEventListener('click',()=>navigator.storage?.persist?.().catch(()=>{}),{once:true});
if(!Object.keys(App.orte()).length&&!merken.lies('entwurfOrt')&&!document.querySelector('dialog[open]'))Orte.willkommen();
}

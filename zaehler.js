// Besucherzähler: meldet jedes Öffnen der App an GoatCounter, ohne Cookies und ohne fremdes Skript.
// Gesendet wird nur, dass die App geöffnet wurde und von welcher Website man kam. Orte, Ausrüstung und Notizen gehören nie dazu.
{
const CODE='scaji'; // Name des GoatCounter-Kontos, also der Teil vor .goatcounter.com. Leer: Es wird nichts gezählt und nichts angezeigt.
const SEITE='scaji-scaji.github.io'; // Kopien und lokale Tests zählen nicht mit.
const $=i=>document.getElementById(i),{merken}=App;
const aus=()=>merken.lies('zaehler')===false;
function zaehle(){
 if(location.hostname!==SEITE||aus()||navigator.webdriver||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return;
 let von='';try{const u=new URL(document.referrer);if(u.host!==location.host)von=u.origin}catch{}
 const q=new URLSearchParams({p:'/',t:'Sternenentdecker',rnd:Math.random().toString(36).slice(2,8)});if(von)q.set('r',von);
 fetch('https://'+CODE+'.goatcounter.com/count?'+q,{mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true}).catch(()=>{});
}
function zeige(){$('zaehlerStand').textContent=aus()?'Dieses Gerät wird nicht mitgezählt.':'';$('zaehlerAus').textContent=aus()?'Wieder mitzählen':'Dieses Gerät nicht mitzählen'}
if(CODE){
 for(const e of document.querySelectorAll('[data-zaehler]'))e.hidden=false;
 $('zaehlerAus').onclick=()=>{merken.setz('zaehler',aus());zeige()};zeige();
 if(document.prerendering)document.addEventListener('prerenderingchange',zaehle,{once:true});else zaehle();
}
}

// Merkt sich laufend, wo man gerade ist. Öffnet man die App innerhalb einer Stunde wieder, geht es an derselben Stelle weiter.
{
const {merken}=App,FRIST=60*MIN;let zeit=0,fertig=false;
const bereich=()=>document.querySelector('[data-bereich][aria-pressed=true]')?.dataset.bereich||'orte';
const lies=()=>({zeit:Date.now(),app:App.stand(),teil:Plan.jetzt(),bereich:bereich(),info:Infobox.stand(),karte:Suchen.stand(),notizOffen:Tagebuch.formularOffen(),notiz:Tagebuch.angefangen()});
const rein=x=>JSON.parse(JSON.stringify(x,(_,v)=>v===undefined?null:v));
function jetzt(){clearTimeout(zeit);if(fertig)merken.setz('stand',rein(lies()))}
function sichern(){clearTimeout(zeit);zeit=setTimeout(jetzt,200)}
for(const n of['click','input','scroll','pointerup'])document.addEventListener(n,sichern,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)jetzt()});addEventListener('pagehide',jetzt);
function stelleHer(s){if(!s||typeof s!=='object'||!s.app)return false;Tagebuch.nimmAngefangen(s.notiz);const alter=Date.now()-s.zeit;if(!(alter>=0&&alter<FRIST))return false;
 try{if(['empf','fav','abend','tagebuch'].includes(s.teil))Plan.teil(s.teil);if(['orte','geraete','hilfe'].includes(s.bereich))Geraete.bereich(s.bereich);App.setzeStand(s.app);
  const da=x=>x&&ALLE.some(o=>o.id===x.id)&&x.n>=0&&x.n<30;
  if(da(s.info)){Infobox.oeffne(s.info.id,s.info.n,s.info.von||undefined);Infobox.rolle(+s.info.roll||0)}
  if(da(s.karte))Suchen.oeffne(s.karte.id,s.karte.n,s.karte.t??undefined,s.karte.geplant,Math.max(0,s.karte.nr|0));
  if(s.notizOffen&&Tagebuch.angefangen())Tagebuch.setzeFort()}catch{}return true}
window.Stand={sichern};
stelleHer(merken.lies('stand'));fertig=true;
}

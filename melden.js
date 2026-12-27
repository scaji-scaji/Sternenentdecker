// Fehler und Vorschläge melden. Die App verschickt nichts selbst: Sie gibt den fertigen Text an das Teilen-Menü des Geräts oder an GitHub weiter.
// Zu öffnen über jedes Element mit data-melden="fehler" oder data-melden="idee".
{
const $=i=>document.getElementById(i),{merken}=App,dlg=$('meldung');
const NEU='https://github.com/scaji-scaji/Sternenentdecker/issues/new';
const ARTEN={fehler:['Fehler','Was ist passiert, und was hattest du erwartet?','Zum Beispiel: Auf der Himmelskarte tippe ich auf „Jetzt“, und nichts passiert.'],
 idee:['Vorschlag','Was wünschst du dir, und wobei würde es dir helfen?','Zum Beispiel: Ich möchte sehen, wann die Raumstation ISS vorbeifliegt.']};
const teilbar=!!navigator.share;
let art='fehler';
// Nur Angaben zur App und zum Gerät, nie Ort, Ausrüstung oder Notizen
const angaben=()=>[document.querySelector('#neues summary b').textContent,'Fenster '+innerWidth+' × '+innerHeight,navigator.userAgent].join(', ');
const text=()=>$('mText').value.trim();
const inhalt=()=>text()+($('mTechnik').checked?'\n\nTechnische Angaben: '+angaben():'');
const leere=()=>{$('mFehler').textContent=$('mStand').textContent=''};
function zeige(){const[,frage,beispiel]=ARTEN[art];for(const b of $('mArt').children)b.setAttribute('aria-pressed',b.dataset.m===art);$('mFrage').textContent=frage;$('mText').placeholder=beispiel;$('mAngaben').textContent=angaben();$('mAngaben').hidden=!$('mTechnik').checked}
function oeffne(a){art=ARTEN[a]?a:'fehler';$('mText').value=merken.lies('meldungEntwurf')||'';leere();zeige();dlg.showModal();dlg.querySelector('.rolle').scrollTop=0}
function bereit(){leere();if(text())return true;$('mFehler').textContent='Schreib zuerst kurz auf, worum es geht.';$('mText').focus();return false}
$('mTeilen').textContent=teilbar?'Teilen':'Text kopieren';
$('mWeg').textContent=(teilbar?'„Teilen“ öffnet deine Apps, zum Beispiel WhatsApp oder E-Mail.':'„Text kopieren“ legt die Meldung in die Zwischenablage. Füge sie in eine Nachricht ein.')+' Schick sie an die Person, von der du die App hast.';
$('mTeilen').onclick=async()=>{if(!bereit())return;const t='Sternenentdecker, '+ARTEN[art][0]+': '+inhalt();
 try{if(teilbar)await navigator.share({text:t});else await navigator.clipboard.writeText(t)}
 catch(e){if(e.name!=='AbortError')$('mFehler').textContent='Das hat nicht geklappt. Markiere den Text oben und kopiere ihn von Hand.';return}
 // Ob die Nachricht wirklich abgeschickt wurde, erfährt die App nicht. Der Text bleibt deshalb stehen, bis das Fenster zugeht.
 merken.setz('meldungEntwurf',null);$('mStand').textContent=teilbar?'Weitergegeben. Danke fürs Mithelfen!':'Kopiert. Danke fürs Mithelfen!'};
$('mGithub').onclick=()=>{if(!bereit())return;const zeile=text().split('\n')[0],titel=ARTEN[art][0]+': '+(zeile.length>70?zeile.slice(0,69).trimEnd()+'…':zeile);
 window.open(NEU+'?'+new URLSearchParams({title:titel,body:inhalt()}),'_blank','noopener');$('mStand').textContent='GitHub ist geöffnet. Schick die Meldung dort noch ab.'};
$('mText').oninput=()=>{leere();merken.setz('meldungEntwurf',$('mText').value)};
$('mTechnik').onchange=zeige;
$('mArt').onclick=e=>{const{m}=e.target.dataset;if(m){art=m;zeige()}};
$('mZu').onclick=()=>dlg.close();
document.addEventListener('click',e=>{const b=e.target.closest('[data-melden]');if(b)oeffne(b.dataset.melden)});
}

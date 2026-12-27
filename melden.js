// Fehler und Vorschläge melden. Die App verschickt nichts selbst: Sie öffnet ein Google-Formular oder GitHub mit dem fertigen Text.
// Zu öffnen über jedes Element mit data-melden="fehler" oder data-melden="idee".
{
const $=i=>document.getElementById(i),{merken}=App,dlg=$('meldung');
const NEU='https://github.com/scaji-scaji/Sternenentdecker/issues/new';
const ARTEN={fehler:['Fehler','Was ist passiert, und was hattest du erwartet?','Zum Beispiel: Auf der Himmelskarte tippe ich auf „Jetzt“, und nichts passiert.'],
 idee:['Vorschlag','Was wünschst du dir, und wobei würde es dir helfen?','Zum Beispiel: Ich möchte sehen, wann die Raumstation ISS vorbeifliegt.']};
// Adressen über etwa 8000 Zeichen lehnt Google ab, deshalb ist das Textfeld begrenzt. entry.… ist die Kennung des Textfelds im Formular. Wird die Frage dort gelöscht und neu angelegt, ändert sie sich.
const FORMULAR='https://docs.google.com/forms/d/e/1FAIpQLSejsl3RwUV6aJVu-rJdkheKs0JSNh4wHxoeSshndWQpiAKxaQ/viewform',FELD='entry.588074544';
let art='fehler';
// Nur Angaben zur App und zum Gerät, nie Ort, Ausrüstung oder Notizen
const angaben=()=>[document.querySelector('#neues summary b').textContent,'Fenster '+innerWidth+' × '+innerHeight,navigator.userAgent].join(', ');
const text=()=>$('mText').value.trim();
const inhalt=()=>text()+($('mTechnik').checked?'\n\nTechnische Angaben: '+angaben():'');
const leere=()=>{$('mFehler').textContent=$('mStand').textContent=''};
function zeige(){const[,frage,beispiel]=ARTEN[art];for(const b of $('mArt').children)b.setAttribute('aria-pressed',b.dataset.m===art);$('mFrage').textContent=frage;$('mText').placeholder=beispiel;$('mAngaben').textContent=angaben();$('mAngaben').hidden=!$('mTechnik').checked}
function oeffne(a){art=ARTEN[a]?a:'fehler';$('mText').value=merken.lies('meldungEntwurf')||'';leere();zeige();dlg.showModal();dlg.querySelector('.rolle').scrollTop=0}
function bereit(){leere();if(text())return true;$('mFehler').textContent='Schreib zuerst kurz auf, worum es geht.';$('mText').focus();return false}
// Ob die Meldung wirklich abgeschickt wurde, erfährt die App nicht. Der Text bleibt deshalb als Entwurf stehen.
$('mFormular').onclick=()=>{if(!bereit())return;window.open(FORMULAR+'?'+new URLSearchParams({usp:'pp_url',[FELD]:ARTEN[art][0]+': '+inhalt()}),'_blank','noopener');$('mStand').textContent='Das Formular ist geöffnet. Schick die Meldung dort noch ab.'};
$('mGithub').onclick=()=>{if(!bereit())return;const zeile=text().split('\n')[0],titel=ARTEN[art][0]+': '+(zeile.length>70?zeile.slice(0,69).trimEnd()+'…':zeile);
 window.open(NEU+'?'+new URLSearchParams({title:titel,body:inhalt()}),'_blank','noopener');$('mStand').textContent='GitHub ist geöffnet. Schick die Meldung dort noch ab.'};
$('mText').oninput=()=>{leere();merken.setz('meldungEntwurf',$('mText').value)};
$('mTechnik').onchange=zeige;
$('mArt').onclick=e=>{const{m}=e.target.dataset;if(m){art=m;zeige()}};
$('mZu').onclick=()=>dlg.close();
document.addEventListener('click',e=>{const b=e.target.closest('[data-melden]');if(b)oeffne(b.dataset.melden)});
}

// „In den Kalender“: legt zu einem Termin eine Kalenderdatei (.ics) an, die das Gerät mit seiner Kalender-App öffnet. Alles entsteht auf dem Gerät.
{
const termine=new Map(),zwei=n=>String(n).padStart(2,'0');
const utc=t=>new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z',tag=t=>{const p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Berlin',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(t).forEach(x=>p[x.type]=+x.value);return[p.year,p.month,p.day]};
const alsTag=([j,m,d])=>j+zwei(m)+zwei(d),folgetag=([j,m,d])=>{const x=new Date(Date.UTC(j,m-1,d+1));return[x.getUTCFullYear(),x.getUTCMonth()+1,x.getUTCDate()]};
const sicher=s=>String(s).replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,'\\n');
// Zeilen dürfen höchstens 75 Byte lang sein, Fortsetzungen beginnen mit einem Leerzeichen
function falte(z){const e=new TextEncoder();let r='',n=0;for(const c of z){const l=e.encode(c).length;if(n+l>73){r+='\r\n ';n=1}r+=c;n+=l}return r}
// e = {t, bis?, titel, text, vor?: Minuten vorher erinnern, ganztags?}
function datei(e){const uid=(e.t/6e4|0).toString(36)+'-'+[...e.titel].reduce((a,c)=>a*31+c.codePointAt(0)>>>0,7).toString(36)+'@sternenentdecker';
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Sternenentdecker//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+utc(Date.now()),
  ...(e.ganztags?['DTSTART;VALUE=DATE:'+alsTag(tag(e.t)),'DTEND;VALUE=DATE:'+alsTag(folgetag(tag(e.t))),'TRANSP:TRANSPARENT']:['DTSTART:'+utc(e.t),'DTEND:'+utc(Math.max(e.bis??0,e.t+(e.bis?6e4:18e5)))]),
  'SUMMARY:'+sicher(e.titel),'DESCRIPTION:'+sicher(e.text),...(e.ganztags?[]:['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+sicher(e.titel),'TRIGGER:-PT'+(e.vor??60)+'M','END:VALARM']),'END:VEVENT','END:VCALENDAR',''].map(falte).join('\r\n')}
function knopf(e){const k=e.t+'|'+e.titel;termine.set(k,e);return`<button type="button" data-kalender="${k.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')}">In den Kalender</button>`}
function lade(e){const u=URL.createObjectURL(new Blob([datei(e)],{type:'text/calendar'})),a=document.createElement('a');a.href=u;a.download=e.titel.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}
document.addEventListener('click',x=>{const k=x.target.closest?.('[data-kalender]')?.dataset.kalender;if(k&&termine.has(k))lade(termine.get(k))});
window.Kalender={knopf,datei};
}

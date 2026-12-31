// Blickfeld: ein Objekt durch jede Kombination aus Okular und Barlow, dazu ein Okular zum Ausprobieren
{
const $=i=>document.getElementById(i),{esc,KAT}=App,dlg=$('blickfeld');
let k=null;// {id, t, tel, eigen, nr}
const alleWege=()=>{const g=geraet.okulare.length?geraet:{...geraet,okulare:AUSRUESTUNG_START.okulare},l=wege(k.tel,g);
 if(k.eigen){const v=k.tel.f/k.eigen.mm;l.push({v,feld:k.eigen.feld/v*60,name:zahl(k.eigen.mm)+'-mm-Okular zum Ausprobieren',o:k.eigen,b:null,probe:true})}
 return l.sort((a,b)=>a.v-b.v)};
const kurz=w=>zahl(k.tel.f*(w.b?.faktor||1)/w.v)+' mm'+(w.b?' + '+zahl(w.b.faktor)+'×':'')+(w.probe?' (Probe)':'');
const bogen=m=>m>=60?zahl(m/60,2)+'°':m>=1?zahl(m,m<10?1:0)+'′':zahl(m*60,m<.1?1:0)+'″';
function urteil(o,w,g){const l=[],pupille=k.tel.d/w.v;
 if(g&&/stern$/.test(o.art))l.push('Die beiden Sterne erscheinen '+zahl(g[0]*w.v/60,1)+'° auseinander'+(g[0]*w.v<5?', das ist sehr eng.':'.'));
 else if(g){const q=g[0]/w.feld;l.push(q>1?'Das Objekt passt nicht ganz ins Bild, du siehst einen Ausschnitt.':q>.7?'Das Objekt passt gerade so ins Bild.':q>.02?'Das Objekt nimmt rund '+Math.max(1,Math.round(q*100))+' % der Bildbreite ein.':'Das Objekt wirkt in diesem Bildfeld sehr klein.')}
 if(w.v>Math.min(2*k.tel.d,300))l.push('Diese Vergrößerung ist meist zu viel, das Bild wird dunkel und unscharf.');
 if(pupille>7.5)l.push('Das Lichtbündel ist breiter als deine Pupille, ein Teil des Lichts geht am Auge vorbei.');return l.join(' ')}
// Alle Bildfelder im gleichen Maßstab, das gewählte hervorgehoben
function uebereinander(l,w,g){const max=Math.max(...l.map(x=>x.feld),Math.min(g?.[0]||0,Math.max(...l.map(x=>x.feld))*3.5)),m=100/max;
 return`<figure><svg viewBox="-104 -104 208 208" role="img" aria-label="Bildfelder aller Okulare im gleichen Maßstab"><defs><clipPath id="feldrand"><circle r="103"/></clipPath></defs><circle r="103" fill="#02080b"/><g clip-path="url(#feldrand)">${g?`<ellipse class="umriss" rx="${Math.max(1,g[0]*m).toFixed(1)}" ry="${Math.max(1,g[1]*m).toFixed(1)}" transform="rotate(-25)"/>`:''}${l.filter(x=>x!==w).map(x=>`<circle class="kreis" r="${(x.feld*m).toFixed(1)}"/>`).join('')}<circle class="kreis an" r="${(w.feld*m).toFixed(1)}"/></g></svg><figcaption>Jeder Kreis ist ein Okular, der kräftige ist das gewählte. Gestrichelt: die Größe des Objekts. Kleiner Kreis heißt weniger Himmel, dafür stärker vergrößert.</figcaption></figure>`}
function male(){const o=ALLE.find(x=>x.id===k.id),l=alleWege();k.nr=Math.max(0,Math.min(l.length-1,k.nr));const w=l[k.nr],g=Infobox.groesse(o,k.t),tn=t=>t.name||zahl(t.d/25.4,0)+'-Zoll-'+TELESKOPTYP[t.typ];
 $('fTeleskop').textContent=tn(k.tel);$('fTel').hidden=geraet.teleskope.length<2;$('fTel').innerHTML=geraet.teleskope.map(t=>`<button type="button" data-tel="${esc(t.id)}" aria-pressed="${t.id===k.tel.id}">${esc(tn(t))}</button>`).join('');
 $('fBeispiel').hidden=!geraet.beispiel&&geraet.okulare.length>0;
 $('fBild').innerHTML=Infobox.skizze(o,k.t,{blick:[Math.round(w.v),w.feld,w.name],marke:'F',tel:k.tel});
 $('fWege').innerHTML=l.map((x,i)=>`<button type="button" data-nr="${i}" aria-pressed="${i===k.nr}">${kurz(x)} · ${Math.round(x.v)}×</button>`).join('');
 $('fWerte').innerHTML=[['Vergrößerung',Math.round(w.v)+'×'],['Bildfeld',bogen(w.feld)+' (der Vollmond ist rund 30′ groß)'],g&&[/stern$/.test(o.art)?'Abstand':'Objekt',bogen(g[0])+(g[1]!==g[0]?' × '+bogen(g[1]):'')],['Austrittspupille',zahl(k.tel.d/w.v)+' mm']].filter(Boolean).map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('');
 $('fUrteil').textContent=urteil(o,w,g);$('fAlle').innerHTML=uebereinander(l,w,g)}
// Beim Wechsel von Objekt oder Teleskop das empfohlene Okular vorwählen
function vorwahl(){const o=ALLE.find(x=>x.id===k.id),l=alleWege(),ziel=(OKULAR[o.v]||OKULAR.klein)[0];k.nr=l.reduce((a,x,i)=>Math.abs(x.v-ziel)<Math.abs(l[a].v-ziel)?i:a,0)}
function oeffne(id='Moon',t=Date.now()){k={id,t,tel:teleskop(),eigen:null,nr:0};$('fFehler').textContent='';
 $('fObjekt').innerHTML=KAT.filter(x=>!['alle','bilder'].includes(x[0])&&ALLE.some(o=>o.kat===x[0])).map(([a,n])=>`<optgroup label="${esc(n)}">${ALLE.filter(o=>o.kat===a).map(o=>`<option value="${esc(o.id)}"${o.id===id?' selected':''}>${esc(o.name)}</option>`).join('')}</optgroup>`).join('');vorwahl();male();dlg.showModal();dlg.querySelector('.rolle').scrollTop=0}
$('fObjekt').onchange=e=>{k.id=e.target.value;vorwahl();male()};
$('fTel').onclick=e=>{const t=geraet.teleskope.find(x=>x.id===e.target.dataset.tel);if(t){k.tel=t;male()}};
$('fWege').onclick=e=>{const n=e.target.dataset.nr;if(n!=null){k.nr=+n;male()}};
$('fProbe').onclick=()=>{const wert=i=>+$(i).value.trim().replace(',','.'),mm=wert('fMm'),feld=wert('fGrad');if(!(mm>=1&&mm<=80&&feld>=20&&feld<=120)){$('fFehler').textContent='Bitte gib eine Brennweite von 1 bis 80 mm und ein Gesichtsfeld von 20 bis 120 Grad ein.';return}
 $('fFehler').textContent='';k.eigen={mm,feld};k.nr=alleWege().findIndex(x=>x.probe);male();$('fBild').scrollIntoView({block:'center'})};
$('fEigene').onclick=()=>{dlg.close();Geraete.oeffne()};$('fZu').onclick=()=>dlg.close();$('feldAuf').onclick=()=>oeffne();
window.Blickfeld={oeffne};
}

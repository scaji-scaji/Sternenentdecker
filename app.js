{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),farbe=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim();
// Alles, was man einträgt, bleibt im Speicher dieses Browsers
const VOR='sternenentdecker.',merken={lies(k){try{return JSON.parse(localStorage.getItem(VOR+k))}catch{return null}},setz(k,v){try{localStorage.setItem(VOR+k,JSON.stringify(v));$('speicherWarnung').hidden=true;return true}catch{$('speicherWarnung').hidden=false;return false}}};
const KAT=[['alle','Alle'],['planeten','Mond & Planeten'],['bilder','Sternbilder'],['galaxien','Galaxien'],['nebel','Nebel'],['haufen','Haufen & Doppelsterne'],['kometen','Kometen']];
const z={n:0,t:null,az:180,hoehe:36,wahl:null,um:null,live:false,ganz:false,auf:{},alles:false,zoom:1,modus:'nacht',d:0};
// Am Tag geht es nur um die Sonne. z.d zählt die Tage ab dem ersten, an dem sie noch frei steht.
const istTag=()=>z.modus==='tag',tagS=(d=z.d)=>sonnentag(ersterSonnentag()+d),TAGE=10;
// Beginn und Ende des Zeitreglers unter „Himmel“
// Die heutige Nacht beginnt für die Skala am Tag schon bei der jetzigen Uhrzeit. Folgt die Karte dem Handy, gehört diese immer dazu.
const spanne=()=>{if(!istTag()){const N=nacht(z.n),t=Date.now();return[z.n?N.von:Math.min(N.von,t),z.blick?Math.max(N.bis,t):N.bis]}const S=tagS();return[Math.floor((S.sa??S.s[0].t)/(10*MIN))*10*MIN,Math.ceil((S.su??S.s.at(-1).t)/(10*MIN))*10*MIN]};
let wetter=null,wetterZustand='laedt',liste=[],treffer=0;const beiAenderung=[];

// ---- Wolken ----
const wolke=ms=>{if(!wetter)return null;const i=Math.round((ms-wetter.start)/STD);const w=wetter.gesamt[i];return w==null?null:w};
// Farbe für Wolken in Prozent, dieselbe wie auf der Wolkenkarte: hell ist klar, dunkel ist bedeckt
const wolkenfarbe=w=>`var(--w${Math.max(0,Math.min(9,Math.floor(w/10)))})`;
const wolkenwort=w=>w<20?'klar':w<50?'meist klar':w<75?'wechselnd bewölkt':'bewölkt';
// Open-Meteo, ersatzweise Bright Sky, direkt vom Gerät abgefragt. Die Lage geht nur auf 0,1 Grad (rund 10 km) gerundet hinaus.
const wetterOrt=p=>p.lat.toFixed(1)+'/'+p.lon.toFixed(1);let wetterNr=0;
const WETTERFELDER={gesamt:['cloud_cover','cloud_cover'],tief:['cloud_cover_low'],mittel:['cloud_cover_mid'],hoch:['cloud_cover_high'],temp:['temperature_2m','temperature'],tau:['dew_point_2m','dew_point'],boe:['wind_gusts_10m','wind_gust_speed']};
const QUELLEN={openmeteo:'<a href="https://open-meteo.com/">Open-Meteo</a>',brightsky:'<a href="https://brightsky.dev/">Bright Sky</a>'};
function wetterAusSpeicher(){const w=merken.lies('wetter');wetter=platz!==START_ORT&&w&&w.ort===wetterOrt(platz)&&Array.isArray(w.gesamt)&&Number.isFinite(w.start)&&Date.now()-w.stand<3*TAG?w:null;wetterZustand='laedt'}
async function holeJson(url){const c=new AbortController(),ablauf=setTimeout(()=>c.abort(),12000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(ablauf)}}
// Bringt beide Dienste in dieselbe Form: je Feld eine Liste mit einem Wert pro Stunde ab start
function wetterForm(quelle,ort,zeiten,wert){const start=zeiten[0],w={ort,quelle,start,stand:Date.now()};
 for(const f in WETTERFELDER){const l=[];zeiten.forEach((t,i)=>l[Math.round((t-start)/STD)]=wert(f,i));w[f]=Array.from(l,x=>Number.isFinite(x)?x:null)}
 if(!w.gesamt.some(x=>x!=null))throw Error('keine Wolkendaten');return w}
async function vonOpenMeteo(p){const h=(await holeJson(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat.toFixed(1)}&longitude=${p.lon.toFixed(1)}&hourly=${Object.values(WETTERFELDER).map(f=>f[0]).join()}&models=dwd_icon_seamless&past_days=1&forecast_days=8&timeformat=unixtime&timezone=GMT`)).hourly;
 return wetterForm('openmeteo',wetterOrt(p),h.time.map(t=>t*1000),(f,i)=>h[WETTERFELDER[f][0]]?.[i])}
async function vonBrightSky(p){const tag=t=>new Date(t).toISOString().slice(0,10),l=(await holeJson(`https://api.brightsky.dev/weather?lat=${p.lat.toFixed(1)}&lon=${p.lon.toFixed(1)}&date=${tag(Date.now()-TAG)}&last_date=${tag(Date.now()+10*TAG)}&tz=UTC`)).weather;
 return wetterForm('brightsky',wetterOrt(p),l.map(x=>Date.parse(x.timestamp)),(f,i)=>l[i][WETTERFELDER[f][1]])}
async function ladeWetter(){const nr=++wetterNr,p=platz;if(p===START_ORT||wetter?.quelle&&Date.now()-wetter.stand<STD)return;wetterZustand='laedt';let w=null;
 for(const hole of[vonOpenMeteo,vonBrightSky]){try{w=await hole(p)}catch{}if(nr!==wetterNr)return;if(w)break}
 if(w){wetter=w;merken.setz('wetter',w)}else wetterZustand='fehler';alles()}
const wetterwert=(f,t)=>wetter?.[f]?.[Math.round((t-wetter.start)/STD)]??null;
const nachtstunden=N=>{const l=[];for(let t=Math.ceil((N.su+STD/2)/STD)*STD;t<=N.bis;t+=STD)l.push(t);return l};
function wolkenNacht(N){const h=nachtstunden(N).map(t=>[t,wolke(t)]).filter(x=>x[1]!=null);
 if(h.length<3)return null;const m=h.reduce((s,x)=>s+x[1],0)/h.length;let b=null;for(let i=0;i<h.length-1;i++){const q=(h[i][1]+h[i+1][1])/2;if(!b||q<b.w)b={w:q,t:h[i][0]}}
 // Schleier: viel Wolken, aber fast nur in großer Höhe
 const d=h.map(([t])=>[wetterwert('tief',t),wetterwert('mittel',t)]).filter(x=>x[0]!=null&&x[1]!=null).map(x=>Math.max(...x));
 return{m,b,schleier:m>=45&&d.length===h.length&&d.reduce((s,x)=>s+x,0)/d.length<25}}
// Tau und Wind nur erwähnen, wenn sie beim Beobachten stören
function tauUndWind(N){const l=nachtstunden(N).filter(t=>t>Date.now()-STD),s=[];
 const nass=l.find(t=>{const a=wetterwert('temp',t),b=wetterwert('tau',t),w=wetterwert('boe',t);return a!=null&&b!=null&&a-b<=2&&(w==null||w<25)});
 if(nass!=null)s.push((wetterwert('temp',nass)<=0?'Reif':'Tau')+' auf der Optik ist möglich, etwa ab '+uhr(nass)+' Uhr.');
 const boe=Math.max(0,...l.map(t=>wetterwert('boe',t)??0));if(boe>=30)s.push('Böen bis '+Math.round(boe)+' km/h: Stell dich windgeschützt auf.');
 return s.join(' ')}

function mondSvg(p,hell){const r=11,k=Math.cos(p*RAD)*r,re=p<180,x=Math.abs(k).toFixed(1);
 const d=re?`M13 2A${r} ${r} 0 0 1 13 24A${x} ${r} 0 0 ${k>0?0:1} 13 2Z`:`M13 2A${r} ${r} 0 0 0 13 24A${x} ${r} 0 0 ${k>0?1:0} 13 2Z`;
 return`<svg viewBox="0 0 26 26" role="img" aria-label="Mond zu ${Math.round(hell*100)} Prozent beleuchtet"><circle cx="13" cy="13" r="11" fill="var(--linie)"/><path d="${d}" fill="var(--mond)"/></svg>`}
function naechte(){const a=$('naechte'),s=a.scrollLeft;a.innerHTML=Array.from({length:30},(_,n)=>{const N=nacht(n),k=klarZeit(N),h=nachtstunden(N).filter(t=>wolke(t)!=null);
 return`<button${k&&!k.truebe&&!k.schleier?' class="klar"':''} data-n="${n}" aria-pressed="${n===z.n}"><span>${n?teile(N.mt,{weekday:'short',day:'numeric'}):'Heute'}</span>${mondSvg(N.phase,N.hell)}${k?`<span class="mini" aria-hidden="true">${h.map(t=>`<i style="background:${wolkenfarbe(wolke(t))}"></i>`).join('')}</span>`:''}<span>${k?k.kurz:teile(N.mt,{month:'short'})}</span></button>`}).join('');a.scrollLeft=s}

// ---- Kopf und Überblick ----
// Ist es trotz Mond mindestens zwei Stunden am Stück dunkel und mondlos? Dann lohnt sich der Hinweis, ab wann oder bis wann er stört.
function mondStoert(N){const d=N.s.filter(x=>x.sonne<-15),auf=d.findIndex(x=>x.mond[1]>-.8),letzte=d.findLastIndex(x=>x.mond[1]>-.8);if(auf<0)return'';
 return auf>=12?'stört ab '+uhr(d[auf].t):d.length-1-letzte>=12?'stört bis '+uhr(d[letzte+1].t):''}
// Klare Phasen einer Nacht: jede mit mindestens zwei Stunden am Stück unter 50 % Wolken, wie die hellere Hälfte der Wolkenfarben.
// Jede Stunde gilt bis zur nächsten. In der laufenden Nacht zählt nur, was noch nicht vorbei ist. Einzelne klare Stunden stehen in „kurzKlar“.
const KLAR=50;
function klarZeit(N){const h=volleStunden(N),alle=h.map(t=>[t,wolke(t)]).filter(x=>x[1]!=null),w=wolkenNacht(N);if(!w||alle.length<h.length-2)return null;
 const da=Date.now(),laeufe=[];let r=null;for(const[t,q]of alle){if(q>=KLAR)r=null;else if(r)r[1]=t;else laeufe.push(r=[t,t])}
 const kommt=laeufe.filter(l=>l[1]+STD>da),lang=kommt.filter(l=>l[1]-l[0]>=STD),kurzKlar=kommt.filter(l=>l[1]===l[0]).map(l=>l[0]),std=t=>+teile(t,{hour:'2-digit'}).slice(0,2);
 if(!lang.length)return{kurzKlar,...(w.schleier?{schleier:true,kurz:'Schleier',lang:'Meist nur dünne, hohe Wolken'}:{truebe:true,kurz:'trüb',lang:'Voraussichtlich zu viele Wolken'})};
 const phasen=lang.map(([a,e])=>{const vorn=a===alle[0][0]||a<=da,hinten=e===alle.at(-1)[0];return{a,e,vorn,hinten,von:vorn?Math.max(N.von,da):a,bis:hinten?N.bis:e+STD}}),[p]=phasen;
 if(p.vorn&&p.hinten)return p.a===alle[0][0]&&da<=p.a?{kurzKlar,kurz:'klar',lang:'Klar die ganze Nacht'}:{kurzKlar,phasen,kurz:'klar',lang:'Klar bis zum Morgen'};
 // „von etwa 19 bis 21 und 1 bis 5“, „bis etwa 21 und ab 1“: „etwa“ steht nur einmal, „von“ nicht zweimal nacheinander
 const satz=phasen.map((p,i)=>{const e=i?'':'etwa ',mitte=q=>q&&!q.vorn&&!q.hinten;return p.vorn?'bis '+e+std(p.e+STD):p.hinten?'ab '+e+std(p.a):(mitte(phasen[i-1])?'':'von ')+e+std(p.a)+' bis '+std(p.e+STD)});
 return{kurzKlar,phasen,kurz:phasen.length>1?phasen.length+'× klar':p.vorn?'bis '+std(p.e+STD):p.hinten?'ab '+std(p.a):std(p.a)+' bis '+std(p.e+STD),lang:'Klar '+und(satz)+' Uhr'}}
const und=l=>l.length>1?l.slice(0,-1).join(', ')+' und '+l.at(-1):l.join('');
function kopf(N){if(istTag())return;$('datum').textContent=datumLang(N.mt);const k=klarZeit(N);
 $('titel').textContent=k?k.lang:!wetter&&platz!==START_ORT&&wetterZustand==='laedt'?'Wolken werden geladen':!wetter&&platz!==START_ORT?'Wolkenvorhersage nicht erreichbar':wetter?'Noch keine Wolkenvorhersage':'Sternenhimmel';
 const kk=k?.kurzKlar??[];$('kurzKlar').hidden=!kk.length;$('kurzKlar').textContent=!kk.length?'':kk.length>3?(k.phasen?'Dazwischen':'Zwischendurch')+' immer wieder kurz klar.':(k.phasen?'Außerdem kurz':'Kurz')+' klar gegen '+und(kk.map(t=>+teile(t,{hour:'2-digit'}).slice(0,2)))+' Uhr.';
 const mondH=N.s.filter(x=>x.mond[1]>5&&x.sonne<-10).length/6,mond=N.hell<.25||mondH<1?'stört kaum':mondStoert(N)||(N.hell>.6?'stört stark':'stört etwas');
 $('lage').textContent=(N.dunkelVon?'Dunkel '+uhr(N.dunkelVon)+' bis '+uhr(N.dunkelBis):'Es wird nicht ganz dunkel')+' · Mond '+Math.round(N.hell*100)+' %, '+mond}
// ---- Nachtleiste: eine Uhrzeit wählen, zu der man draußen ist ----
const laeuft=N=>z.n===0&&Date.now()>N.von&&Date.now()<N.bis;
// z.um zählt Minuten ab 12 Uhr mittags. So bleibt beim Wechsel der Nacht dieselbe Uhrzeit gewählt.
// Bei „Jetzt“ läuft die Uhrzeit mit.
const wahlzeit=N=>{if(z.live&&laeuft(N))z.um=Math.round((Date.now()-N.mt)/MIN);return z.um==null?null:Math.max(N.von,Math.min(N.bis,N.mt+z.um*MIN))};
// Eine Spalte je volle Stunde: Uhrzeit, Wolken, darunter Mond und Dämmerung
const volleStunden=N=>{const l=[];for(let t=Math.ceil(N.von/STD)*STD;t<=N.bis;t+=STD)l.push(t);return l};
function leiste(N){const st=volleStunden(N),t=wahlzeit(N),kz=klareZeit(N),nurKlar=t==null&&kz&&!z.ganz,phasen=nurKlar?klarZeit(N).phasen:[],da=laeuft(N),jetzt=da&&z.live,wo=st.some(q=>wolke(q)!=null),mond=(.35+.65*N.hell).toFixed(2);
 const spalte=ms=>Math.max(0,Math.min(st.length-1,Math.floor((ms-st[0])/STD))),an=t==null?-1:spalte(t),nun=da?spalte(Date.now()):-1;
 // Beide Bilder teilen sich Spalten, Rahmen und gewählte Stunde: oben Wolken und Licht, unten die Wolken nach Höhe
 const bild=inhalt=>st.map((q,i)=>{const p=phasen.find(p=>q>=p.a&&q<=p.e);
  return`<span class="${[i===an?'an':i===nun&&'nun',...(p?['klar',q===p.a&&'erste',q===p.e&&'letzte']:[nurKlar&&'matt'])].filter(Boolean).join(' ')}"><b>${+teile(q,{hour:'2-digit'}).slice(0,2)}</b>${inhalt(q)}</span>`}).join(''),feld=w=>`<i${w==null?'':` style="background:${wolkenfarbe(w)}"`}></i>`;
 $('nlBild').innerHTML=bild(q=>{const s=N.s.reduce((a,b)=>Math.abs(b.t-q)<Math.abs(a.t-q)?b:a),w=wolke(q),licht=Math.max(0,Math.min(1,(s.sonne+16)/14));
  return`${wo?feld(w):''}<em><u style="opacity:${licht.toFixed(2)}"></u>${s.mond[1]>0?`<s style="opacity:${mond}"></s>`:''}</em>`});
 const hoehen=wo?[['hoch','Hoch'],['mittel','Mittel'],['tief','Tief']].filter(([f])=>st.some(q=>wetterwert(f,q)!=null)):[];$('schichten').hidden=!hoehen.length;
 $('schichtNamen').innerHTML=hoehen.map(([,n])=>`<span>${n}</span>`).join('');$('schichtBild').innerHTML=bild(q=>hoehen.map(([f])=>feld(wetterwert(f,q))).join(''));
 $('nlWolken').hidden=$('nlNameWolken').hidden=!wo;$('nlMond').style.opacity=mond;
 const r=$('nlZeit');r.min=0;r.max=st.length-1;r.value=spalte(t??(da?Date.now():N.mt+9*STD));r.setAttribute('aria-valuetext',t==null?nurKlar?'Wenn es klar ist':'Ganze Nacht':uhr(t)+' Uhr');
 $('nlText').textContent=t!=null?(jetzt?'Jetzt, ':'')+uhr(t)+' Uhr':'';
 $('nlKlar').hidden=!kz;$('nlKlar').setAttribute('aria-pressed',!!nurKlar);
 $('nlGanz').setAttribute('aria-pressed',t==null&&!nurKlar);$('nlJetztAn').hidden=!da;document.querySelector('.nlZeile').hidden=!da&&!kz&&t==null;$('nlJetztAn').setAttribute('aria-pressed',jetzt)}
// Ist nur ein Teil der Nacht klar, zählen zunächst nur Ziele und Zeiten aus den klaren Phasen
// So viele Minuten ist ein Ziel noch zu sehen, während der Himmel klar ist. bekannt: Es gibt eine Vorhersage. lage kommt aus pruefe(), alle zehn Minuten ein Punkt.
function klarFuer(N,lage){const k=klarZeit(N),l=lage.filter(x=>x.t>=Date.now());return{bekannt:!!k,min:10*(!k||k.kurz==='klar'&&!k.phasen?l:k.phasen?l.filter(x=>k.phasen.some(p=>x.t>=p.von&&x.t<p.bis)):[]).length}}
const klareZeit=N=>klarZeit(N)?.phasen?.map(p=>[p.von,p.bis])??null,zeitraum=()=>z.um==null&&!z.ganz&&klareZeit(nacht(z.n))||null;
const koerperHoehe=t=>hor(matrix(t),koerper('Sun',t))[1];
function setzeUm(ms,ganz=false,live=false){z.ganz=ganz;z.live=live;const N=nacht(z.n);z.um=ms==null?null:Math.round((ms-N.mt)/MIN);z.alles=false;leiste(N);zeigeListe()}
const pos=(N,t)=>((t-N.von)/(N.bis-N.von)*100).toFixed(2);
// Helle Überflüge der ISS, die über den Hindernissen am Ort zu sehen sind
const issZeile=N=>{const l=issNacht(N.n).filter(p=>p.frei&&p.bis.t>Date.now());return l.length?[['ISS',(l.length>1?'Überflüge ab ':'Überflug ab ')+und(l.map(p=>`<b>${uhr(p.von.t)}</b>`))]]:[]};
function verlauf(N){
 const wo=volleStunden(N).some(q=>wolke(q)!=null),tw=tauUndWind(N);
 $('tau').textContent=tw||'';$('tau').hidden=!tw;
 $('verlauf').innerHTML=[['Sonne',`Untergang <b>${uhr(N.su)}</b>, Aufgang <b>${uhr(N.sa)}</b>`],['Mond',[phasenname(N.phase).replace(/er Mond$/,''),N.mondAuf&&`Aufgang <b>${uhr(N.mondAuf)}</b>`,N.mondUnter&&`Untergang <b>${uhr(N.mondUnter)}</b>`].filter(Boolean).join(', ')],...issZeile(N)].map(([a,b])=>`<p><span>${a}</span><span>${b}</span></p>`).join('');
 $('wolkenAuf').hidden=!wo;
 const link=` <a href="https://clearoutside.com/forecast/${platz.lat.toFixed(2)}/${platz.lon.toFixed(2)}">Wolken bei Clear Outside prüfen</a>`;
 const alt=wetter&&Date.now()-wetter.stand>18*STD;
 $('wetterinfo').innerHTML=!wetter?(platz===START_ORT?'Die Wolkenvorhersage kommt, sobald du einen Ort gewählt hast.':{laedt:'Die Wolkenvorhersage wird geladen.',fehler:'Die Wolkenvorhersage ist gerade nicht erreichbar.'}[wetterZustand]+link):(wo?'':'Für diese Nacht gibt es noch keine Wolkenvorhersage. ')+'Wolken: Stand '+datum(wetter.stand)+', '+uhr(wetter.stand)+' Uhr'+(QUELLEN[wetter.quelle]?', Daten: '+QUELLEN[wetter.quelle]:'')+'.'+(alt?' Die Vorhersage ist älter als 18 Stunden.':'')+(z.n>3&&wo?' So weit im Voraus ist sie nur eine Tendenz.':'')+link}

// ---- Liste ----
const bewerte=(N,fenster)=>ALLE.map(o=>pruefe(o,N,fenster)).filter(Boolean).sort((a,b)=>b.punkte-a.punkte);
function rechne(){liste=bewerte(nacht(z.n),'ganz')}
// Stellung der Jupitermonde entlang ihrer Bahnebene. Osten steht im Newton und mit Zenitspiegel rechts, Norden im Newton unten.
function jupitermonde(t){const L=jupiterlage(t),c=Math.cos(L.achse*RAD),s=Math.sin(L.achse*RAD),R=5.6,nord=spiegelt()?1:-1;
 const da=L.monde.filter(m=>!m.verdeckt).map(m=>({...m,px:170+(m.x*c-m.y*s)*R,py:22+nord*(m.x*s+m.y*c)*R})).sort((a,b)=>a.px-b.px),halb=da.map(m=>m.name.length*3.7+4);
 // Die Namen stehen in einer Zeile und rücken auseinander, bis keiner den anderen berührt: einmal nach rechts, einmal nach links geschoben, davon die Mitte
 const rechts=l=>{l.forEach((_,i)=>l[i]=Math.max(l[i],i?l[i-1]+halb[i-1]+halb[i]:halb[i]));return l},links=l=>{for(let i=l.length-1;i>=0;i--)l[i]=Math.min(l[i],i<l.length-1?l[i+1]-halb[i+1]-halb[i]:340-halb[i]);return l},x=da.map(m=>m.px),A1=links(rechts([...x])),A2=rechts(links([...x]));
 const und=l=>l.join(', ').replace(/, ([^,]*)$/,' und $1'),weg=L.monde.filter(m=>m.verdeckt).map(m=>m.name+(m.hinter?' (hinter Jupiter)':' (im Schatten von Jupiter)')),vor=da.filter(m=>m.vor).map(m=>m.name),satz=(weg.length?`Gerade nicht zu sehen: ${und(weg)}. `:'')+(vor.length?`Vor der hellen Scheibe und kaum zu erkennen: ${und(vor)}.`:'');
 return`<p>Jupitermonde um ${uhr(t)} Uhr, wie im Teleskop zu sehen (Osten rechts):</p><svg id="jupiterMonde" viewBox="0 0 340 66" style="width:100%;max-width:520px" role="img" aria-label="Stellung der Jupitermonde"><circle cx="170" cy="22" r="${R}" fill="var(--mond)"/>${da.map((m,i)=>{const n=(A1[i]+A2[i])/2;return`<path d="M${m.px.toFixed(1)} ${(m.py+4).toFixed(1)}L${n.toFixed(1)} 46" stroke="var(--linie)"/><circle data-mond="${m.name}" cx="${m.px.toFixed(1)}" cy="${m.py.toFixed(1)}" r="2.2" fill="var(--ink)" stroke="var(--bg)" stroke-width=".8"/><text x="${n.toFixed(1)}" y="59" text-anchor="middle" font-size="13" fill="var(--leise)">${m.name}</text>`}).join('')}</svg>${satz?`<p class="klein" id="jupiterWeg">${satz.trim()}</p>`:''}`}
// Die Nacht in drei Abschnitten, nach der besten Zeit eines Ziels: [Name, Ende in Stunden nach 12 Uhr mittags]
const ABSCHNITTE=[['Am Abend',10,'bis 22 Uhr'],['Mitten in der Nacht',14,'22 bis 2 Uhr'],['Gegen Morgen',99,'ab 2 Uhr']],KURZ=4;
function zeigeListe(){const N=nacht(z.n),t=wahlzeit(N),f=zeitraum(),ziele=f?bewerte(N,()=>f):liste,an=window.Filter?.anzahl(),sterne=new Set(ziele.slice(0,3).map(r=>r.o.id)),fotos=window.Foto?Foto.besondere(ziele,N):new Set();
 const zeile=(r,links,text,dazu='')=>`<button type="button" class="eintrag" data-id="${r.o.id}" data-info="${r.o.id}"><strong>${links}</strong><b>${esc(r.o.name)}${sterne.has(r.o.id)?' <em>Highlight</em>':''}</b><span class="art">${text}${window.Tagebuch?.gesehen(r.o.id)?', <span class="ok">✓ gesehen</span>':''}</span>${window.Filter?.foto()||fotos.has(r.o.id)?`<span class="art fotozeile">${fotos.has(r.o.id)?`<em class="kam" role="img" aria-label="Foto-Highlight">${Foto.SYMBOL}</em>`:'Foto: '}${esc(Foto.kurzText(r,N))}</span>`:''}${dazu}<span class="bahn" aria-hidden="true">${r.zeiten.map(q=>`<i class="s" style="left:${pos(N,q[0])}%;width:${(pos(N,q[1])-pos(N,q[0])).toFixed(2)}%"></i>`).join('')}<i class="p" style="left:${pos(N,t??r.best.t)}%"></i></span></button>`;
 const mehr=(k,n)=>`<button type="button" class="weitere" data-mehr="${k}">${n} weitere anzeigen</button>`;let html='',basis;
 if(t==null){basis=ziele;const l=an?Filter.wende(ziele):ziele;treffer=l.length;let von=-99;
  ABSCHNITTE.forEach(([name,bis,wann],k)=>{const g=l.filter(r=>{const h=(r.best.t-N.mt)/STD;return h>=von&&h<bis});von=bis;if(!g.length)return;const s=(z.auf[k]?g:g.filter((r,i)=>i<KURZ||fotos.has(r.o.id))).slice().sort((a,b)=>a.best.t-b.best.t);
   html+=`<h3 class="abschnitt">${name} <small>${wann}</small></h3>${s.map(r=>zeile(r,uhr(r.best.t),`${esc(r.o.art)}, ${richtung(r.best.az)}, ${Math.round(r.best.alt)}° hoch`,`<span class="nurTon">Sichtbar ${r.zeiten.map(q=>uhr(q[0])+' bis '+uhr(q[1])).join(' und ')}</span>`)).join('')}${g.length>s.length?mehr(k,g.length-s.length):''}`})}
 else{const punkt=r=>r.kurve.find(x=>Math.abs(x.t-t)<=5*MIN),l0=liste.map(r=>{const p=punkt(r);return p&&{...r,best:{...r.best,...p},punkte:r.o.reiz*p.w,ende:r.zeiten.find(q=>t>=q[0]-5*MIN&&t<=q[1]+5*MIN)?.[1]}}).filter(x=>x?.ende>=t+15*MIN).sort((a,b)=>b.punkte-a.punkte);
  basis=l0;const l=an?Filter.wende(l0):l0;treffer=l.length;
  // Was in der nächsten Stunde hinter den Dächern verschwindet, kommt zuerst. Gegen Morgen verblasst alles, da hilft der Hinweis nicht.
  const bald=l.filter(r=>r.ende-t<=60*MIN&&r.ende<(N.dunkelBis??N.bis)-30*MIN&&r.punkte>=l[0].punkte/2).slice(0,3),rest=l.filter(r=>!bald.includes(r)),s=z.alles?rest:rest.slice(0,8);
  const eine=r=>zeile(r,RICHTUNGEN[Math.round(r.best.az/45)%8],`${esc(r.o.art)}, ${Math.round(r.best.alt)}° hoch, noch bis ${uhr(r.ende)}`);
  html=(bald.length?`<h3 class="abschnitt">Zuerst ansehen <small>verschwindet bald</small></h3>${bald.map(eine).join('')}`:'')+(s.length?`<h3 class="abschnitt">Steht jetzt gut <small>Lohnendstes zuerst</small></h3>${s.map(eine).join('')}`.replace('jetzt gut',z.live&&laeuft(N)?'jetzt gut':'dann gut'):'')+(rest.length>s.length?mehr('alle',rest.length-s.length):'')}
 $('liste').innerHTML=html||(an&&basis.length?'<p class="nichts">Dazu passt '+(t==null?'in dieser Nacht':'um diese Uhrzeit')+' nichts.</p><button type="button" data-filterweg>Auswahl aufheben</button>':`<p class="nichts">${t==null?f?'In der klaren Zeit ist hier nichts zu sehen. Wähle „Ganze Nacht“ oder eine andere Nacht.':'In dieser Nacht ist hier nichts über deinem Horizont. Wähle eine andere Nacht.':(koerperHoehe(t)>-10?'Um diese Uhrzeit ist es zu hell.':'Um diese Uhrzeit steht hier nichts über deinem Horizont.')+' Wähle eine andere Uhrzeit.'}</p>`);
 window.Filter?.leiste(basis)}

// ---- Himmelsansicht (stereografische Projektion) ----
const cv=$('karte'),cx=cv.getContext('2d');let ziele=[],figuren=[];
const enu=(az,alt)=>[Math.sin(az*RAD)*Math.cos(alt*RAD),Math.cos(az*RAD)*Math.cos(alt*RAD),Math.sin(alt*RAD)];
const STERN3=STERNE.map(s=>[vek(s[0],s[1]),s[2],s[3]]),NAME3=STERNNAMEN.map(s=>[s[0],vek(s[1],s[2])]),LINIE3=FIGUREN.map(f=>({...f,v:vek(f.ra,f.dec),p:f.l.map(l=>l.map(c=>vek(...c)))}));
function karte(){const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W)return;if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=W*d;cv.height=H*d}cx.setTransform(d,0,0,d,0,0);
 const folge=z.blick,m=matrix(z.t),c=folge?folge.c:enu(z.az,z.hoehe),re=folge?folge.re:[Math.cos(z.az*RAD),-Math.sin(z.az*RAD),0],ob=folge?folge.ob:[-Math.sin(z.hoehe*RAD)*Math.sin(z.az*RAD),-Math.sin(z.hoehe*RAD)*Math.cos(z.az*RAD),Math.cos(z.hoehe*RAD)],S=massstab();
 const F={ink:farbe('ink'),leise:farbe('leise'),linie:farbe('linie'),mond:farbe('mond'),akz:farbe('akzent'),boden:farbe('boden')},rot=document.documentElement.classList.contains('rot');
 const pe=(e,min=-.3)=>{const k=e[0]*c[0]+e[1]*c[1]+e[2]*c[2];if(z.kam&&k<.1)return null;if(k<min&&min===-.3)return null;const f=z.kam?1/k:2/(1+Math.max(k,-.99999));return[W/2+S*f*(e[0]*re[0]+e[1]*re[1]+e[2]*re[2]),H/2-S*f*(e[0]*ob[0]+e[1]*ob[1]+e[2]*ob[2])]};
 const pv=v=>pe(enu(...hor(m,v))),drin=p=>p&&p[0]>-20&&p[0]<W+20&&p[1]>-20&&p[1]<H+20;
 const sonne=hor(m,koerper('Sun',z.t)),g=cx.createLinearGradient(0,0,0,H),film=!istTag()&&!folge;
 // In der Dämmerung erscheint alles nach und nach: ab Sonnenhöhe a zu ahnen, ab b ganz da
 const ein=(a,b)=>film?Math.max(0,Math.min(1,(a-sonne[1])/(a-b))):1;
 g.addColorStop(0,farbe('himmel1'));g.addColorStop(1,farbe('himmel2'));cx.fillStyle=g;
 // Mit Kamera scheint das echte Bild durch. Am Tag ist es hell, dann braucht der Himmel mehr Deckung.
 if(z.kam){const h=hor(matrix(Date.now()),koerper('Sun',Date.now()))[1];cx.clearRect(0,0,W,H);kamerabild(W,H,rot);cx.globalAlpha=h>0?.68:h>-10?.6:.5;cx.fillRect(0,0,W,H);cx.globalAlpha=1}else cx.fillRect(0,0,W,H);
 if(film&&!rot)abendhimmel(cx,W,H,sonne,pe);
 if(!istTag())milchstrasse(cx,W,H,S,m,c,re,ob,F,rot,ein(-11,-17));
 const wahl=ALLE.find(o=>o.id===z.wahl);
 // Figuren
 cx.lineWidth=1.2;if(!istTag())for(const f of LINIE3){const hell=wahl?.id===f.id&&wahl.bild;cx.strokeStyle=hell?F.akz:F.leise;cx.globalAlpha=(hell?1:z.kam?.6:.38)*ein(-9,-14);cx.beginPath();for(const l of f.p){let vor=null;for(const v of l){const p=pv(v);if(p&&vor)cx.lineTo(...p);else if(p)cx.moveTo(...p);vor=p}}cx.stroke()}
 cx.globalAlpha=1;
 const lim=istTag()?-9:film?5.6-Math.max(0,sonne[1]+15)*.66:5.6;for(const[v,mag,bv]of STERN3){if(mag>Math.min(4.7,lim))continue;const p=pv(v);if(!drin(p))continue;cx.globalAlpha=Math.min(1,1.15-mag*.13)*Math.min(1,(lim-mag)/.9);cx.fillStyle=rot?F.ink:bv>1.1?'#ffd2a8':bv<0.05?'#d5e6ff':'#fffaf0';cx.beginPath();cx.arc(p[0],p[1],Math.max(.7,3.5-mag*.62),0,7);cx.fill()}
 cx.globalAlpha=1;ziele=[];figuren=[];const belegt=[];
 const text=(s,p,col,gr,dy=0,fett=400,pflicht=false,kontur=false)=>{cx.font=fett+' '+gr+'px "Nunito Sans",sans-serif';const w=cx.measureText(s).width,x=Math.max(w/2+4,Math.min(W-w/2-4,p[0])),y=p[1]+dy,b=[x-w/2-3,y-gr,x+w/2+3,y+4];if(!pflicht&&belegt.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))return null;belegt.push(b);cx.textAlign='center';if(kontur){cx.strokeStyle=F.boden;cx.lineWidth=4;cx.lineJoin='round';cx.strokeText(s,x,y)}cx.fillStyle=col;cx.fillText(s,x,y);return b};
 // Folgt die Karte dem Handy, stehen Häuser und Bäume nur an eingerichteten Orten da und erst, wenn die Himmelsrichtung bekannt ist
 const hindernisse=folge?!z.kam&&!folge.offen&&!z.durch&&(!!umriss.kontur||!umriss.geschaetzt):true;
 const frei=h=>h[1]>horizont(h[0]),ueber=h=>z.durch||!hindernisse?h[1]>0:frei(h);
 if(z.kam&&wahl&&!istTag()&&!folge.offen)zielbahn(wahl,pe,text,F,W,H);
 if(istTag())sonnenweg(pe,drin,text,F,sonne);else{
 // Mond und Planeten
 for(const o of PLAN_OBJ){const h=hor(m,koerper(o.koerper,z.t)),p=pe(enu(...h));if(!drin(p)||!ueber(h)||(o.id==='Neptune'&&z.wahl!==o.id))continue;const da=o.id==='Moon'?film?.55+.45*ein(2,-8):1:Math.max(z.wahl===o.id?.5:0,ein(SONNE_MAX[o.id]+2,SONNE_MAX[o.id]-1));if(!da)continue;cx.globalAlpha=da;
  if(o.id==='Moon'){const r=11,ph=nacht(z.n).phase*RAD,sp=pe(enu(sonne[0],sonne[1]))||[p[0]+(((sonne[0]-h[0]+540)%360)-180)*3,p[1]+200],w=Math.atan2(sp[1]-p[1],sp[0]-p[0]),k=-Math.cos(ph)*r;
   cx.globalAlpha=.14*da;cx.fillStyle=F.mond;cx.beginPath();cx.arc(p[0],p[1],26,0,7);cx.fill();cx.globalAlpha=da;cx.save();cx.translate(...p);cx.rotate(w);cx.fillStyle=F.linie;cx.beginPath();cx.arc(0,0,r,0,7);cx.fill();cx.fillStyle=F.mond;cx.beginPath();cx.arc(0,0,r,-Math.PI/2,Math.PI/2);cx.ellipse(0,0,Math.abs(k),r,0,Math.PI/2,-Math.PI/2,k<0);cx.fill();cx.restore()}
  else{cx.fillStyle=rot?F.ink:o.id==='Mars'?'#ff9068':o.id==='Uranus'?'#a8e6da':F.mond;cx.beginPath();cx.arc(p[0],p[1],{Venus:6,Jupiter:5.5,Mars:4.5,Saturn:4.5,Mercury:3}[o.id]||2.5,0,7);cx.fill();if(o.id==='Saturn'){cx.strokeStyle=F.mond;cx.lineWidth=1.5;cx.beginPath();cx.ellipse(p[0],p[1],9,3,-.35,0,7);cx.stroke()}}
  ziele.push([p,o.id,text(o.name,p,F.ink,15,o.id==='Moon'?30:22,700)])}
 // Lohnende Teleskopobjekte dieser Nacht
 cx.globalAlpha=ein(-11,-15);if(cx.globalAlpha)
 for(const r of liste.filter(r=>!istPlanet(r.o)&&!r.o.bild).slice(0,22)){const h=hor(m,r.o.v3||koerper(r.o.koerper,z.t)),p=pe(enu(...h));if(!drin(p)||!ueber(h)||r.o.id===z.wahl)continue;cx.strokeStyle=F.akz;cx.lineWidth=1.4;cx.beginPath();if(r.o.kat==='galaxien')cx.ellipse(p[0],p[1],6.5,3,-.5,0,7);else cx.arc(p[0],p[1],4.5,0,7);cx.stroke();ziele.push([p,r.o.id,text(r.o.name.length>18?r.o.id.replace(/^NGC/,'NGC '):r.o.name,p,F.akz,13,18)])}
 cx.globalAlpha=ein(-7,-11);if(cx.globalAlpha)for(const[n,v]of NAME3){const h=hor(m,v),p=pe(enu(...h));if(drin(p)&&ueber(h)&&!ziele.some(q=>q[1]===n))text(n,p,F.ink,13,-8)}
 cx.globalAlpha=ein(-10,-14);if(cx.globalAlpha)for(const f of LINIE3){if(!BILDER[f.id])continue;for(const l of f.p){let vor=null;for(const v of l){const q=hor(m,v),p=ueber(q)?pe(enu(...q)):null;if(p&&vor)figuren.push([vor,p,f.id]);vor=p}}const h=hor(m,f.v),p=pe(enu(...h));if(drin(p)&&ueber(h))ziele.push([p,f.id,text(f.name,p,F.leise,14,0,600)])}
 }
 cx.globalAlpha=1;if(!istTag())issbahn(pe,ueber,drin,text,F);
 // Auswahl
 if(!istTag()&&wahl&&!wahl.bild){const v=wahl.v3||koerper(wahl.koerper,z.t),h=hor(m,v),p=pe(enu(...h));if(drin(p)&&ueber(h)){cx.strokeStyle=F.akz;cx.lineWidth=2.5;cx.beginPath();cx.arc(p[0],p[1],19,0,7);cx.stroke();if(!istPlanet(wahl))text(wahl.name,p,F.akz,15,36,700,true)}}
 // Hindernisse rund um den Beobachtungsplatz
 // Der Horizont ist rundum eine geschlossene Kurve. Liegt der Punkt genau hinter dem Betrachter im Boden, ist der Himmel innen, sonst der Boden.
 // Durch diesen Punkt darf die Kurve nicht laufen, denn er liegt im Bild unendlich weit draußen. Deshalb rückt sie notfalls um 0,02° zur Seite.
 const rand=(f,al,stil=F.boden)=>{const hinten=-Math.asin(Math.max(-1,Math.min(1,c[2])))/RAD,d=f((Math.atan2(c[0],c[1])/RAD+540)%360)-hinten,ruck=Math.abs(d)<.01?.02:0;
  cx.beginPath();if(d+ruck>0)cx.rect(-50,-50,W+100,H+100);for(const az of RUNDUM){const p=pe(enu(az,f(az)+ruck),-1);az?cx.lineTo(...p):cx.moveTo(...p)}cx.closePath();cx.globalAlpha=al;cx.fillStyle=stil;cx.fill('evenodd');cx.globalAlpha=1};
 if(z.kam){}else if(folge){if(hindernisse)rand(horizont,1,rot?'#1c0401':'#143840');landschaft(cx,pe,rand,W,H,re,ob,rot,farbe('grund'))}else{const boden=film&&!rot&&platz.umgebung!=='haeuser'?misch(F.boden,'#5d7355',tageslicht(sonne[1])):F.boden;z.durch?rand(()=>-1,1,boden):rand(horizont,1,boden)}
 // Die Warnung gilt der Sonne von jetzt, auch wenn das Zeitband eine andere Uhrzeit zeigt
 const echt=folge&&z.fest?hor(matrix(Date.now()),koerper('Sun',Date.now())):sonne;
 if(hindernisse){cx.globalAlpha=z.durch?.3:1;if(platz.umgebung==='haeuser')(umriss.kontur?haeuserzeile:haeuser)(cx,pe,z.az,rot,film?sonne[1]:null);else if(platz.umgebung==='baeume')baeume(cx,pe,z.az,rot,film?sonne[1]:null)}cx.globalAlpha=1;
 // Die Warnung liegt über den Häusern, denn der Kompass kann danebenliegen
 if(folge&&echt[1]>0){const p=pe(enu(...echt));if(drin(p)){cx.fillStyle=F.mond;cx.beginPath();cx.arc(p[0],p[1],15,0,7);cx.fill();text(z.fest?'Sonne jetzt: nicht hineinschauen':'Sonne: nicht hineinschauen',p,F.ink,14,34,700,true,true)}}
 if(umriss.lampe!=null&&hindernisse&&!istTag()){const la=Math.max(5,Math.min(16,horizont(umriss.lampe)-2)),p=pe(enu(umriss.lampe,la)),u=pe(enu(umriss.lampe,-8));if(drin(p)){cx.globalAlpha=ein(-3,-6);const g=cx.createRadialGradient(p[0],p[1],2,p[0],p[1],H*.2);g.addColorStop(0,rot?'rgba(255,90,60,.5)':'rgba(255,226,160,.55)');g.addColorStop(.3,rot?'rgba(255,60,30,.14)':'rgba(255,216,140,.16)');g.addColorStop(1,'rgba(255,200,120,0)');cx.fillStyle=g;cx.fillRect(p[0]-H*.2,p[1]-H*.2,H*.4,H*.4);cx.globalAlpha=1;
  cx.strokeStyle=rot?'#3a0800':'#0b1418';cx.lineWidth=4;cx.beginPath();cx.moveTo(...u);cx.lineTo(p[0],p[1]);cx.stroke();cx.fillStyle=rot?'#3a0800':'#0b1418';cx.beginPath();cx.moveTo(p[0]-9,p[1]-7);cx.lineTo(p[0],p[1]-15);cx.lineTo(p[0]+9,p[1]-7);cx.fill();cx.fillStyle=F.mond;cx.beginPath();cx.moveTo(p[0]-7,p[1]-7);cx.lineTo(p[0]+7,p[1]-7);cx.lineTo(p[0]+5,p[1]+6);cx.lineTo(p[0]-5,p[1]+6);cx.fill();text('Lampe',p,F.ink,13,24,600,true,true)}}
 if(!folge?.offen)for(let i=0;i<8;i++){const p=pe(enu(i*45,folge?-3:1));if(drin(p))text(RICHTUNG_LANG[i],[p[0],Math.min(H-(folge?10:60),p[1])],F.ink,14,0,700,true,true)}
 if(z.film)filmtext(W,F);
 if(folge)zielkreuz(W,H,F,wahl,m,c,re,ob,pe,echt,hindernisse);
 $('uhr').textContent=uhr(z.t)+' Uhr';let b='Blick nach '+(z.hoehe>=78?'oben':richtung(z.az));
 if(wahl&&!z.film){const h=hor(m,wahl.v3||koerper(wahl.koerper,z.t));b=wahl.name+': '+(h[1]<0?'unter dem Horizont':richtung(h[0])+', '+Math.round(h[1])+'° hoch'+(frei(h)?'':', von Häusern verdeckt'))}
 if(istTag())b='Sonne: '+(sonne[1]<0?'unter dem Horizont':richtung(sonne[0])+', '+Math.round(sonne[1])+'° hoch'+(frei(sonne)?'':', verdeckt'));
 zeitband();const w=wolke(z.t);$('blick').textContent=b+(w!=null?' · '+Math.round(w)+' % Wolken':'');
 document.querySelectorAll('#richtung button').forEach((x,i)=>x.setAttribute('aria-pressed',i<8?z.hoehe<78&&Math.round(z.az/45)%8===i:z.hoehe>=78))}
// Das Kamerabild kommt mit auf die Karte. Läge nur das Video dahinter, zeigte der Browser beide manchmal um ein Bild versetzt, und der Himmel ruckelte.
// Bei Rotlicht färbt stil.css das Video dahinter um, dort bleibt die Karte durchsichtig.
function kamerabild(W,H,rot){const v=z.kamVideo,b=v?.videoWidth,h=v?.videoHeight;if(rot||!b||!h||v.readyState<2)return;const k=Math.max(W/b,H/h);cx.drawImage(v,(W-b*k)/2,(H-h*k)/2,b*k,h*k)}
// Milchstraße: grobes Bild, für jeden Bildpunkt zurück zur Stelle am Himmel gerechnet und weich vergrößert. Mond und heller Himmel lassen sie verblassen.
let milch=null,milchBild=null;
function milchstrasse(cx,W,H,S,m,c,re,ob,F,rot,da){const mond=hor(m,koerper('Moon',z.t))[1],al=da*(z.kam?.7:1)*({hell:.4,dorf:.7,dunkel:1}[platz.himmel]??.7)*(1-.7*Math.max(0,Math.sin(mond*RAD))**.5*nacht(z.n).hell);if(al<.02)return;
 milch??=Uint8Array.from([...MILCHSTRASSE.matchAll(/([a-p])(\d*)/g)].flatMap(q=>Array(+q[2]||1).fill(q[1].charCodeAt(0)-97)));
 const G=5,b=Math.ceil(W/G)+1,h=Math.ceil(H/G)+1;milchBild??=document.createElement('canvas');if(milchBild.width!==b||milchBild.height!==h){milchBild.width=b;milchBild.height=h}
 // Blickachsen gleich in Himmelskoordinaten drehen, dann bleibt je Bildpunkt wenig zu rechnen. Das muss bei „Handy folgen“ in jedem Bild schnell gehen.
 const eq=u=>m.map(r=>r[0]*u[1]-r[1]*u[0]+r[2]*u[2]),[C0,C1,C2]=eq(c),[R0,R1,R2]=eq(re),[O0,O1,O2]=eq(ob);
 const x=milchBild.getContext('2d'),d=x.createImageData(b,h),f=parseInt((rot?F.ink:'#d6e4ea').slice(1),16);
 for(let j=0,k=0;j<h;j++)for(let i=0;i<b;i++,k+=4){const X=(i*G-W/2)/S,Y=(H/2-j*G)/S,q=X*X+Y*Y,l=z.kam?1/Math.sqrt(1+q):1/(4+q),n=z.kam?l:(4-q)*l,g=z.kam?l:4*l,o=c[2]*n+(re[2]*X+ob[2]*Y)*g;if(o<-.05)continue;
  const v0=C0*n+(R0*X+O0*Y)*g,v1=C1*n+(R1*X+O1*Y)*g,v2=C2*n+(R2*X+O2*Y)*g,ra=(Math.atan2(v1,v0)/RAD+360)%360/1.5,de=(Math.asin(Math.max(-1,Math.min(1,v2)))/RAD+90)/1.5,r0=Math.floor(ra),d0=Math.min(119,Math.floor(de)),fr=ra-r0,fd=de-d0,w=(r,e)=>milch[(d0+e)*240+(r0+r)%240];
  d.data[k]=f>>16;d.data[k+1]=f>>8&255;d.data[k+2]=f&255;d.data[k+3]=((w(0,0)*(1-fr)+w(1,0)*fr)*(1-fd)+(w(0,1)*(1-fr)+w(1,1)*fr)*fd)*7*al}
 x.putImageData(d,0,0);cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(milchBild,-G/2,-G/2,b*G,h*G)}
// Bildpunkte je Bogenmaß in der Mitte der Karte. Mit Kamera so groß wie im Kamerabild, z.passung gleicht aus, was am Handy anders ist.
const massstab=()=>z.kam?z.kam()*(z.passung||1):cv.clientHeight/1.5*z.zoom;
// Bahn des gewählten Ziels mit Uhrzeiten, fünf Stunden vor und nach der gezeigten Zeit
let bahn=null;
function zielbahn(o,pe,text,F,W,H){const mitte=Math.round(z.t/STD)*STD,schluessel=[o.id,mitte,platz.lat,platz.lon].join();
 if(bahn?.schluessel!==schluessel)bahn={schluessel,l:Array.from({length:61},(_,i)=>mitte+(i-30)*10*MIN).map(t=>[t,...hor(matrix(t),o.v3||koerper(o.koerper,t))])};
 const l=bahn.l.map(([t,az,h])=>[t,h>0?pe(enu(az,h)):null]);cx.beginPath();let vor=false;for(const[,p]of l){if(p)vor?cx.lineTo(...p):cx.moveTo(...p);vor=!!p}cx.strokeStyle=F.akz;cx.lineWidth=2.5;cx.globalAlpha=.85;cx.stroke();cx.globalAlpha=1;
 for(const[t,p]of l)if(p&&t%STD===0&&p[0]>32&&p[0]<W-32&&p[1]>20&&p[1]<H&&Math.abs(t-z.t)>12*MIN){cx.fillStyle=F.akz;cx.beginPath();cx.arc(p[0],p[1],4.5,0,7);cx.fill();text(+teile(t,{hour:'2-digit'}).slice(0,2)+' Uhr',p,F.ink,14,-12,700,true,true)}}
// Überflug der ISS rund um die gezeigte Uhrzeit: kräftig, wo sie leuchtet, dazu Uhrzeiten und ihr jetziger Ort
function issbahn(pe,ueber,drin,text,F){const p=issNacht(z.n).find(p=>Math.abs(z.t-p.hoch.t)<8*MIN);if(!p)return;const ort=x=>pe(enu(x.az,x.alt));
 for(const hell of[false,true]){cx.beginPath();let vor=false;for(const x of p.weg){const q=(!hell||x.hell)&&ort(x);if(q)vor?cx.lineTo(...q):cx.moveTo(...q);vor=!!q}cx.strokeStyle=F.mond;cx.lineWidth=hell?2.5:1.2;cx.globalAlpha=hell?.9:.35;cx.stroke()}cx.globalAlpha=1;
 const da=issBei(z.t),jetzt=da&&da.alt>0&&ort(da);if(drin(jetzt)&&ueber([da.az,da.alt])){cx.fillStyle=F.mond;cx.globalAlpha=da.licht?1:.4;cx.beginPath();cx.arc(jetzt[0],jetzt[1],5.5,0,7);cx.fill();cx.globalAlpha=1;text(da.licht?'ISS':'ISS im Erdschatten',jetzt,F.ink,15,-12,700,true,true)}
 for(const x of[p.hoch,p.von,p.bis]){const q=ort(x);if(!drin(q)||jetzt&&Math.hypot(q[0]-jetzt[0],q[1]-jetzt[1])<34)continue;cx.fillStyle=F.mond;cx.beginPath();cx.arc(q[0],q[1],3.5,0,7);cx.fill();text(uhr(x.t),q,F.ink,13,20,600,false,true)}}
// Weg der Sonne über den Himmel, mit Uhrzeiten. Was hinter Hindernissen liegt, überdecken sie danach.
function sonnenweg(pe,drin,text,F,sonne){const S=tagS(),rund=t=>+teile(t,{hour:'2-digit'}).slice(0,2);
 cx.strokeStyle=F.akz;cx.lineWidth=2;cx.setLineDash([3,6]);cx.beginPath();let vor=false;for(const x of S.s){const p=x.alt>0?pe(enu(x.az,x.alt)):null;if(p)vor?cx.lineTo(...p):cx.moveTo(...p);vor=!!p}cx.stroke();cx.setLineDash([]);
 if(sonne[1]>0){const p=pe(enu(...sonne));if(drin(p)){const g=cx.createRadialGradient(p[0],p[1],10,p[0],p[1],42);g.addColorStop(0,'rgba(255,214,90,.75)');g.addColorStop(1,'rgba(255,230,150,0)');cx.fillStyle=g;cx.fillRect(p[0]-42,p[1]-42,84,84);cx.fillStyle='#ffc21a';cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.arc(p[0],p[1],14,0,7);cx.fill();cx.stroke();ziele.push([p,'Sun',text('Sonne',p,F.ink,15,34,700,true,true)])}}
 for(const x of S.s){if(x.alt<1||x.t%STD||rund(x.t)%2)continue;const p=pe(enu(x.az,x.alt));if(!drin(p)||Math.abs(x.t-z.t)<40*MIN)continue;cx.fillStyle=F.akz;cx.beginPath();cx.arc(p[0],p[1],4,0,7);cx.fill();text(rund(x.t)+' Uhr',p,F.ink,13,-10,600,false,true)}}
// Folgt die Karte dem Handy: Kreis in der Mitte, Pfeil zum gewählten Objekt
function zielkreuz(W,H,F,wahl,m,c,re,ob,pe,sonne,hindernisse){const x=W/2,y=H/2;
 // Am Tag ist außer dem Mond nichts sicher zu erkennen, und die Suche danach führt den Blick leicht in die Sonne
 // Bei verstellter Uhrzeit stehen die Ziele am echten Himmel woanders, dann lässt sich nichts ausrichten
 const peilbar=(id,e)=>!z.fest&&(sonne[1]<-1||id==='Moon'&&winkel(e,enu(...sonne))>=20);
 cx.strokeStyle=F.ink;cx.lineWidth=1.5;cx.globalAlpha=.8;cx.beginPath();cx.arc(x,y,26,0,7);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){cx.moveTo(x+a*26,y+b*26);cx.lineTo(x+a*36,y+b*36)}cx.stroke();cx.globalAlpha=1;
 let b=null;for(const[p,id]of ziele){const d=Math.hypot(p[0]-x,p[1]-y);if(d<46&&(!b||d<b.d))b={d,id}}for(const[name,v]of NAME3){const h=hor(m,v),p=h[1]>0&&winkel(enu(...h),c)<12&&pe(enu(...h));if(!p)continue;const d=Math.hypot(p[0]-x,p[1]-y);if(d<46&&(!b||d<b.d))b={d,stern:{name,v3:v}}}const mitte=b&&(b.stern||ALLE.find(o=>o.id===b.id));let w=null;
 if(wahl){const wo=hor(m,wahl.v3||koerper(wahl.koerper,z.t)),e=enu(...wo),d=winkel(e,c),dx=e[0]*re[0]+e[1]*re[1]+e[2]*re[2],dy=e[0]*ob[0]+e[1]*ob[1]+e[2]*ob[2],a=Math.atan2(dx,dy);w={name:wahl.name,d,verdeckt:hindernisse&&wo[1]>0&&wo[1]<=horizont(wo[0]),peilbar:peilbar(wahl.id,e),wohin:['oben','rechts oben','rechts','rechts unten','unten','links unten','links','links oben'][(Math.round(a/RAD/45)+8)%8]};
  if(d>4&&!z.blick.offen){cx.save();cx.translate(x,y);cx.rotate(a);cx.fillStyle=F.akz;cx.beginPath();cx.moveTo(0,-66);cx.lineTo(13,-44);cx.lineTo(-13,-44);cx.fill();cx.restore()}}
 // Hellster Anhaltspunkt im Umkreis, falls der Kompass daneben liegt
 let nah=null;for(const q of[...NAME3.map(([name,v])=>({name,v3:v})),...PLAN_OBJ.filter(o=>!['Uranus','Neptune'].includes(o.id))]){const h=hor(m,q.v3||koerper(q.koerper,z.t));if(h[1]<3||!peilbar(q.id,enu(...h)))continue;const d=winkel(enu(...h),c);if(d<25&&(!nah||d<nah.d))nah={q,d}}
 window.Bewegung?.nachBild({mitte,wahl:w,anhalt:nah?.q})}
// Folgt die Karte dem Handy: erfundene Hügel und ein Waldrand, darüber ein heller Schimmer. Die Hügel bleiben unter 2°, damit sie kaum Himmel verdecken.
const wellen=(az,...l)=>l.reduce((s,[k,g,ph])=>s+g*Math.sin(az*RAD*k+ph),0);
const HUEGEL=[az=>1+wellen(az,[5,.5,0],[11,.3,1],[23,.12,2]),az=>.2+wellen(az,[7,.4,2],[17,.2,.4],[31,.1,1]),az=>-.9+wellen(az,[9,.25,1],[60,.1,0])+.35*Math.abs(Math.sin(az*2.1))+.25*Math.abs(Math.sin(az*3.7+1))];
function landschaft(cx,pe,rand,W,H,re,ob,rot,grund){const p=pe(enu(z.az,0),-1),l=Math.hypot(re[2],ob[2])||1,ab=[-re[2]/l,ob[2]/l];
 // Farbverlauf senkrecht zum Horizont, auch wenn das Handy schräg liegt. 0 ist der Horizont, 1 eine Bildhöhe darunter
 const lauf=(von,bis,...f)=>{const g=cx.createLinearGradient(p[0]+ab[0]*von*H,p[1]+ab[1]*von*H,p[0]+ab[0]*bis*H,p[1]+ab[1]*bis*H);f.forEach((x,i)=>g.addColorStop(i/(f.length-1),x));return g};
 // Hinter dem Betrachter ist der Horizont glatt. Dort läuft die Kurve weit außerhalb des Bildes, und Wellen könnten Himmel und Boden vertauschen.
 const vorn=f=>az=>Math.abs((az-z.az+540)%360-180)<90?f(az):-1;
 cx.fillStyle=rot?lauf(-.3,0,'rgba(90,20,8,0)','rgba(90,20,8,.4)'):lauf(-.3,0,'rgba(84,158,164,0)','rgba(84,158,164,.4)');cx.fillRect(0,0,W,H);
 rand(vorn(HUEGEL[0]),1,rot?'#2a0602':lauf(-.05,.05,'#2b5f68','#1f4c55'));rand(vorn(HUEGEL[1]),1,rot?'#1c0401':lauf(-.03,.08,'#1b444c','#143840'));rand(vorn(HUEGEL[2]),1,rot?grund:lauf(0,.55,'#0f2d33','#0a2026',grund))}
// So weit seitlich der Blickrichtung wird gezeichnet. Schaut man steil nach oben, ist auch zu sehen, was hinter einem steht.
const weite=()=>z.hoehe>25?181:112;
// Liegt etwas im Umkreis von r Grad um diese Richtung sicher außerhalb des Bildes? Solche Häuser zu zeichnen kostet nur Zeit.
const ausserhalb=(az,h,r)=>winkel(enu(az,h),enu(z.az,z.hoehe))>r+2*Math.atan(Math.hypot(cv.clientWidth,cv.clientHeight)/4/massstab())/RAD+1;
// Baumreihe auf der Horizontlinie: Laubkronen und Fichten im Wechsel, Aussehen erfunden
function baeume(cx,pe,blick,rot,sonnenhoehe=null){const k=sonnenhoehe==null?0:tageslicht(sonnenhoehe),farben=rot?['#1c0300','#260500','#150200']:['#0f2a20','#143326','#0b211a'].map((f,i)=>misch(f,['#4c7a4b','#5b8a52','#3f6b45'][i],k));
 for(let i=0;i<180;i++){const az=i*2+((i*37)%10)/8,h=horizont(az);if(h<3||Math.abs((az-blick+540)%360-180)>weite())continue;
  const hoch=h*(.86+((i*53)%14)/100),b=Math.min(3.4,1.1+h*.09),P=(da,a)=>pe(enu(az+da/Math.max(.3,Math.cos(a*RAD)),a),-.98);cx.fillStyle=farben[i%3];cx.beginPath();
  if(i%3===1){cx.moveTo(...P(0,hoch));for(let k=1;k<=4;k++){cx.lineTo(...P(b*k/4,hoch*(1-k*.2)));cx.lineTo(...P(b*k/6,hoch*(1-k*.2)))}cx.lineTo(...P(b/3,-3));cx.lineTo(...P(-b/3,-3));for(let k=4;k>=1;k--){cx.lineTo(...P(-b*k/6,hoch*(1-k*.2)));cx.lineTo(...P(-b*k/4,hoch*(1-k*.2)))}}
  else{for(let k=0;k<=14;k++){const w=k/14*Math.PI*2,r=1+.12*Math.sin(w*5+i);const p=P(Math.sin(w)*b*r,hoch*.72+Math.cos(w)*hoch*.27*r);k?cx.lineTo(...p):cx.moveTo(...p)}cx.closePath();const u=P(-b*.2,hoch*.6),v=P(b*.2,hoch*.6),q=P(b*.25,-3),s=P(-b*.25,-3);cx.moveTo(...u);cx.lineTo(...v);cx.lineTo(...q);cx.lineTo(...s)}
  cx.closePath();cx.fill()}}
// Häuser rund um den Platz. Gerechnet wird in Metern auf einer Wand im Abstand D, damit Dächer, Fenster und
// Kanten perspektivisch stimmen. Der First liegt genau auf horizont(az). Das Aussehen ist erfunden.
function haeuser(cx,pe,blick,rot,sonnenhoehe=null){
 // Bei Tageslicht sind die Wände heller, und in der Dämmerung geht ein Fenster nach dem anderen an
 const licht=sonnenhoehe==null||rot?0:tageslicht(sonnenhoehe),taghell=(f,g)=>licht?f.map((x,i)=>misch(x,g[i%g.length],licht)):f;
 let wand=rot?['#210400','#2a0600','#1b0300']:['#3b4a4d','#4a4743','#34454d','#4b423f'],dach=rot?['#3a0a02','#310800']:['#5b3430','#4d2f2f','#653b32','#45303a'],fensterhell=rot?'#ff5a38':istTag()?'#a9cbd8':'#ffd68f',dunkel=licht?misch('#111f26','#54707c',licht):rot?'#0c0100':'#111f26',hell=licht?'#ffd68f':fensterhell,kante=rot?'#7a1c0c':'#a0685a',rahmen=rot?'#4a0e04':'#8d918a';
 wand=taghell(wand,['#a9b3ae','#c2b7a4','#9fb0b3','#c4b0a2']);dach=taghell(dach,['#a2604f','#8f564b','#b06a55','#86606a']);
 umriss.h.forEach((h,i)=>{if(h<2||Math.abs((i*45-blick+540)%360-180)>weite())return;
  const t=Math.tan(Math.min(80,h)*RAD),D=Math.max(3.2,Math.min(45,6.4/t)),k=D*Math.tan(h*RAD)/6.4,halb=D*Math.tan(22.5*RAD),n=Math.max(1,Math.round(halb*2/11)),b=halb*2/n;
  const P=(x,y)=>{const q=Math.hypot(x,D);return pe([0,0,0].map((_,j)=>{const a=i*45*RAD+Math.atan(x/D),v=Math.atan(y/q);return j===0?Math.sin(a)*Math.cos(v):j===1?Math.cos(a)*Math.cos(v):Math.sin(v)}),-.98)};
  const flaeche=(x0,y0,x1,y1,f)=>{cx.beginPath();const m=6;for(let j=0;j<=m;j++){const p=P(x0+(x1-x0)*j/m,y1);j?cx.lineTo(...p):cx.moveTo(...p)}for(let j=1;j<m;j++)cx.lineTo(...P(x1,y1+(y0-y1)*j/m));for(let j=m;j>=0;j--)cx.lineTo(...P(x0+(x1-x0)*j/m,y0));for(let j=1;j<m;j++)cx.lineTo(...P(x0,y0+(y1-y0)*j/m));cx.closePath();cx.fillStyle=f;cx.fill()};
  const linie=(x0,y0,x1,y1,f,w)=>{cx.beginPath();for(let j=0;j<=6;j++){const p=P(x0+(x1-x0)*j/6,y0+(y1-y0)*j/6);j?cx.lineTo(...p):cx.moveTo(...p)}cx.strokeStyle=f;cx.lineWidth=w;cx.stroke()};
  const y=v=>v>0?v*k:v,first=y(6.4),traufe=y(3.7);
  for(let j=0;j<n;j++){const s=i*5+j*3,x0=-halb+j*b,x1=x0+b,z0=(m,q)=>((s*7+m*5+q*3)%10);
   const l=Math.atan(x0/D)/RAD,r=Math.atan(x1/D)/RAD,auf=Math.atan(first*1.2/D)/RAD,ab=Math.atan(1.8/D)/RAD;if(ausserhalb(i*45+(l+r)/2,(auf-ab)/2,(r-l+auf+ab)/2+2))continue;
   flaeche(x0,-1.7,x1,traufe,wand[s%wand.length]);
   // Schornstein hinter dem First
   if(b>3){const c=x0+b*(s%2?.27:.7);flaeche(c,first-.2,c+.6,first+.75*k,dach[(s+1)%dach.length]);flaeche(c-.08,first+.75*k,c+.68,first+.9*k,dunkel)}
   flaeche(x0,traufe,x1,first,dach[s%dach.length]);
   const al=cx.globalAlpha;cx.globalAlpha=al*.28;for(let q=1;q<6;q++)linie(x0,traufe+(first-traufe)*q/6,x1,traufe+(first-traufe)*q/6,dunkel,1);cx.globalAlpha=al;
   linie(x0,first,x1,first,kante,2);linie(x0,traufe,x1,traufe,dunkel,3);linie(x1,-1.7,x1,first,dunkel,1.5);
   // Dachfenster und Fensterreihen
   if(b>4&&s%3!==1){const c=x0+b*.45;flaeche(c-.1,traufe+(first-traufe)*.32,c+1,traufe+(first-traufe)*.72,rahmen);flaeche(c,traufe+(first-traufe)*.36,c+.9,traufe+(first-traufe)*.68,s%2&&(sonnenhoehe==null||sonnenhoehe<-5)?hell:dunkel)}
   const f=Math.max(1,Math.floor(b/2.5));for(let m=0;m<f;m++){const c=x0+b*(m+.5)/f;for(const[q,unten]of[[0,1.7],[1,-.7]]){const u=y(unten),o=y(unten+1.35),an=z0(m,q)<3&&(sonnenhoehe==null||sonnenhoehe<-1.5-((s*3+m*7+q*5)%11)*.7);
     flaeche(c-.62,u-.08,c+.62,o+.08,rahmen);flaeche(c-.52,u,c+.52,o,an?hell:dunkel);linie(c,u,c,o,rahmen,1.5);linie(c-.52,u+(o-u)*.62,c+.52,u+(o-u)*.62,rahmen,1.5)}}}})}
// Häuser mit abgefahrener Dachkante: First und Wände folgen der Messung, Farben, Traufen und Fenster sind erfunden
let zeilenSpeicher=null;
// Teilt die Kontur an Wänden und Senken in Häuser: Beginn und Ende im Raster, dazu die Höhe an beiden Seiten
function hausliste(){if(zeilenSpeicher?.roh===umriss.kontur)return zeilenSpeicher.l;const{k,ecken,wand}=glaette(umriss.kontur),N=PUNKTE,n=ecken.length,um=j=>(j%N+N)%N,grenzen=new Set([...wand].map(q=>um(q+1)));
 ecken.forEach(([j,h],i)=>{const v=ecken[(i+n-1)%n],w=ecken[(i+1)%n];if(!grenzen.has(j)&&!wand.has(j)&&h<v[1]-.5&&h<=w[1]-.5)grenzen.add(j)});if(!grenzen.size)grenzen.add(0);
 const g=[...grenzen].sort((a,b)=>a-b),l=[];g.forEach((a,i)=>{const e=i+1<g.length?g[i+1]:g[0]+N,teile=Math.max(1,Math.round((e-a)*STUFE/32));
  // Hinter einer Wand endet das Haus eine Stelle früher, sonst stoßen die Häuser aneinander
  for(let q=0;q<teile;q++){const x=a+Math.round((e-a)*q/teile),y=a+Math.round((e-a)*(q+1)/teile),ende=wand.has(um(y-1))?y-1:y;if(ende>x)l.push({a:x,b:ende,p:Array.from({length:ende-x+1},(_,d)=>[(x+d)*STUFE,k[um(x+d)]])})}});
 zeilenSpeicher={roh:umriss.kontur,l};return l}
function haeuserzeile(cx,pe,blick,rot,sonnenhoehe=null){const licht=sonnenhoehe==null||rot?0:tageslicht(sonnenhoehe),f=(nacht,tag,r)=>rot?r:licht?misch(nacht,tag,licht):nacht;
 const waende=[['#3b4a4d','#a9b3ae','#210400'],['#4a4743','#c2b7a4','#2a0600'],['#34454d','#9fb0b3','#1b0300'],['#4b423f','#c4b0a2','#260500']].map(x=>f(...x)),ziegel=[['#5b3430','#a2604f','#3a0a02'],['#4d2f2f','#8f564b','#310800'],['#653b32','#b06a55','#3a0a02']].map(x=>f(...x)),kante=f('#a0685a','#8f564b','#7a1c0c'),dunkel=f('#111f26','#54707c','#0c0100'),hell=rot?'#ff5a38':istTag()?'#a9cbd8':'#ffd68f',rahmen=rot?'#4a0e04':'#8d918a';
 const P=(a,h)=>pe(enu(a,h),-.98),zug=p=>{cx.beginPath();p.forEach((q,i)=>i?cx.lineTo(...q):cx.moveTo(...q))},flaeche=(p,farbe)=>{zug(p);cx.closePath();cx.fillStyle=farbe;cx.fill()},linie=(p,farbe,w)=>{zug(p);cx.strokeStyle=farbe;cx.lineWidth=w;cx.stroke()};
 const senkrecht=(a,h)=>[0,.25,.5,.75,1].map(t=>P(a,-3+(h+3)*t));
 hausliste().forEach((haus,nr)=>{const breit=haus.b-haus.a,mitte=(haus.a+haus.b)/2*STUFE,gipfel=Math.min(90,Math.max(...haus.p.map(q=>q[1]))+12);
  if(ausserhalb(mitte,gipfel/2,breit*STUFE/2+gipfel/2+4))return;
  // Hinter dem Betrachter lässt sich nichts zeichnen, dort nur den sichtbaren Teil nehmen
  const p=haus.p.filter(([a])=>Math.abs((a-blick+540)%360-180)<=weite());if(p.length<2)return;const ha=haus.p[0][1],hb=haus.p.at(-1)[1],tief=Math.min(ha,hb),dach=h=>Math.min(6,Math.max(1.2,h*.24));
  // Die Traufe läuft gerade von Wand zu Wand. Bei einem Giebel bleibt darüber die Dachfläche.
  const traufe=(a,h)=>Math.max(0,Math.min(h-Math.min(1,h*.3),gerade(haus.a,Math.max(0,ha-dach(ha)),haus.b,Math.max(0,hb-dach(hb)),a/STUFE)));
  const oben=p.map(([a,h])=>P(a,h)),rinne=p.map(([a,h])=>P(a,traufe(a,h))),[a0,h0]=p[0],[a1,h1]=p.at(-1);
  flaeche([...oben,...senkrecht(a1,h1).reverse(),...[...p].reverse().map(([a])=>P(a,-3)),...senkrecht(a0,h0)],waende[nr%4]);flaeche([...oben,...[...rinne].reverse()],ziegel[nr%3]);
  linie(rinne,dunkel,2.5);linie(senkrecht(a0,h0),dunkel,1.5);linie(senkrecht(a1,h1),dunkel,1.5);linie(oben,kante,2);
  // Fenster in gleichmäßigen Spalten, nur wo sie unter die Traufe passen
  const spalten=Math.floor(breit*STUFE/4.2);for(let n=0;n<spalten;n++){const a=(haus.a+(n+.5)/spalten*breit)*STUFE;if(Math.abs((a-blick+540)%360-180)>weite()-4)continue;const x=a/STUFE,u=Math.floor(x),platzOben=Math.min(...[-1,0,1,2].map(d=>{const q=haus.p[Math.max(0,Math.min(haus.p.length-1,u-haus.a+d))];return traufe(...q)}));
   for(let q=0,h=1.5;h+2.9<platzOben;h+=5.2,q++){const s=nr*5+n*7,an=(s+q*3)%10<3&&(sonnenhoehe==null||sonnenhoehe<-1.5-((s+q*5)%11)*.7),k=1/Math.max(.3,Math.cos(h*RAD)),kasten=(r,farbe)=>flaeche([P(a-(.8+r)*k,h-r),P(a+(.8+r)*k,h-r),P(a+(.8+r)*k,h+2.2+r),P(a-(.8+r)*k,h+2.2+r)],farbe);kasten(.15,rahmen);kasten(0,an?hell:dunkel)}}})}
let bild=0;const male=()=>{bild||(bild=requestAnimationFrame(()=>{bild=0;karte()}))};
const passend=az=>Math.min(62,Math.max(34,horizontWeich(az)+22));
// Bei „Handy folgen“ kann der Blick bis in den Boden gehen, zum Beispiel wenn das Handy flach liegt. Für die Karte danach zählt eine Höhe mit Himmel im Bild.
const nachFolgen=()=>Math.max(passend(z.az),Math.min(80,z.hoehe));
function dreheZu(id){const o=ALLE.find(x=>x.id===id),h=hor(matrix(z.t),o.v3||koerper(o.koerper,z.t));z.az=h[0];z.hoehe=Math.max(passend(h[0]),Math.min(80,h[1]))}

// ---- Steuerung ----
const ANSICHTEN={heute:'vHeute',himmel:'vHimmel',planen:'vPlanen',termine:'vTermine',einrichten:'vEinrichten'},beiAnsicht={},rollstand={};let jetztAnsicht=null;
const rolle=y=>{document.documentElement.scrollTop=y;document.body.scrollTop=y};
// Jeder Bereich merkt sich seine Scrollposition; von='oben' beginnt immer oben
function ansicht(a,von){if(z.blick)window.Bewegung.stopp();document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(!ANSICHTEN[a])a='heute';if(jetztAnsicht)rollstand[jetztAnsicht]=document.documentElement.scrollTop||document.body.scrollTop;const gleich=a===jetztAnsicht;jetztAnsicht=a;
 for(const[k,id]of Object.entries(ANSICHTEN))$(id).hidden=k!==a;document.querySelectorAll('#tabs button').forEach(b=>b.dataset.a===a?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 beiAnsicht[a]?.();beiAnsicht.immer?.();if(a==='himmel')male();rolle(von||gleich?0:rollstand[a]||0)}
const zumHimmel=()=>{zeigeInfo();ansicht('himmel','oben')};
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;ansicht(b.dataset.a);if(b.dataset.a==='himmel'){z.gezeigt=false;abendablauf()}};
// ---- Himmelsfarben in der Dämmerung ----
const misch=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
// 0 = Nacht, 1 = Tag, für Häuser, Bäume und Boden
const tageslicht=h=>Math.max(0,Math.min(1,(h+9)/13));
// Je Sonnenhöhe: Farbe oben, in der Mitte und unten. Die letzte Zeile entspricht --himmel1 und --himmel2, damit der Übergang zur Nacht nicht springt.
const DAEMMERUNG=[[14,'#3b8ac6','#79b8df','#cfe8f2'],[5,'#4283b6','#86b4d0','#f0dcb4'],[0,'#355f8e','#8f94ad','#f5b27a'],[-4,'#223f68','#6d6787','#e08a68'],[-8,'#12283f','#34486a','#8f6470'],[-12,'#0a1b27','#17394b','#33566a'],[-15,'#06161d','#12363f','#1b5260']];
function abendhimmel(cx,W,H,sonne,pe){const h=sonne[1];if(h<=-15)return;const i=DAEMMERUNG.findIndex(f=>h>=f[0]),b=DAEMMERUNG[i],a=DAEMMERUNG[i-1]||b,k=a===b?0:(a[0]-h)/(a[0]-b[0]),f=[1,2,3].map(j=>misch(a[j],b[j],k));
 const g=cx.createLinearGradient(0,0,0,H*(h>-8?.86:.86+.14*(-8-h)/7));g.addColorStop(0,f[0]);g.addColorStop(.55,f[1]);g.addColorStop(1,f[2]);cx.fillStyle=g;cx.fillRect(0,0,W,H);
 // Schein über der Stelle, an der die Sonne steht oder untergegangen ist, davor die Sonne selbst
 const p=pe(enu(sonne[0],Math.max(-1,h)),-.95),s=Math.max(0,Math.min(1,(h+13)/11));if(!p)return;
 if(s){const q=cx.createRadialGradient(p[0],p[1],4,p[0],p[1],H*(.75+.25*s)),w=Math.max(0,Math.min(1,(h+1)/6)),rgb=[255,Math.round(170+60*w),Math.round(110+70*w)].join();q.addColorStop(0,`rgba(${rgb},${.75*s})`);q.addColorStop(.35,`rgba(${rgb},${.28*s})`);q.addColorStop(1,`rgba(${rgb},0)`);cx.fillStyle=q;cx.fillRect(0,0,W,H)}
 if(h>-2){const q=pe(enu(...sonne),-.95);cx.fillStyle=misch('#ff9a4a','#fff6d8',Math.max(0,Math.min(1,h/9)));cx.beginPath();cx.arc(q[0],q[1],13,0,7);cx.fill()}}
// ---- Bis zur Dunkelheit ----
// Öffnet man „Himmel“ vor der Dunkelheit, läuft der Himmel jedes Mal in kurzer Zeit von jetzt bis zur Dunkelheit. Ist es dunkel, zeigt die Karte die jetzige Uhrzeit.
// Der Blick beginnt beim Sonnenuntergang und schwenkt zur gewohnten Richtung. Jede Berührung überspringt den Ablauf.
// „Am Himmel zeigen“ führt ohne Ablauf zur Uhrzeit des Ziels. z.gezeigt merkt sich das, falls die App dort neu lädt.
const ABLAUF_MS=2500,HINWEIS_MS=1500,weich=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
// Im hohen Norden wird es im Sommer nicht dunkel, dann endet der Ablauf zur dunkelsten Zeit
const dunkelAb=N=>N.dunkelVon??N.s.reduce((a,b)=>b.sonne<a.sonne?b:a).t;
function abendablauf(){const N=nacht(0),jetzt=Date.now(),bis=dunkelAb(N);if(istTag()||z.n||z.gezeigt||z.blick||jetzt>N.bis)return;rollt=0;if(jetzt>=bis){stelle(jetzt);return}
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){stelle(bis);return}
 // Helles Tageslicht läuft schnell durch, die Dämmerung bekommt die meiste Zeit
 const k=120,t=i=>jetzt+(bis-jetzt)*i/k,hoehe=Array.from({length:k},(_,i)=>koerperHoehe(t(i+.5))),hell=hoehe.filter(h=>h>4).length,g=hoehe.map(h=>{const d=weich((h-2)/4);return 1-d+d*Math.min(1,.4*(k-hell)/Math.max(1,hell))}),sum=[0];g.forEach(x=>sum.push(sum.at(-1)+x));
 const su=hor(matrix(N.su),koerper('Sun',N.su))[0],dreh=Math.max(-70,Math.min(70,(z.az-su+540)%360-180));
 const f=z.film={bis,az:z.az,hoehe:z.hoehe,dreh,ganz:N.dunkelVon!=null,ms:0,zeit(u){const w=u*sum.at(-1);let i=0;while(i<k-1&&sum[i+1]<w)i++;return t(i+(w-sum[i])/g[i])}};
 let start=null;const lauf=n=>{if(z.film!==f)return;ablaufBild(n-(start??=n));if(z.film)requestAnimationFrame(lauf)};ablaufBild(0);requestAnimationFrame(lauf)}
function ablaufBild(ms){const f=z.film,u=Math.min(1,ms/ABLAUF_MS),s=weich((u-.35)/.65);if(ms>=ABLAUF_MS+HINWEIS_MS)return ablaufEnde();f.ms=ms;z.t=u<1?f.zeit(u):f.bis;
 z.az=(f.az-f.dreh*(1-s)+360)%360;z.hoehe=passend(z.az)*(1-s)+f.hoehe*s;karte()}
function filmtext(W,F){const f=z.film,ms=f.ms-ABLAUF_MS,a=Math.max(0,Math.min(1,(ms+400)/300,(HINWEIS_MS-ms)/400));if(!a)return;const s=(f.ganz?'Dunkel ab ':'Am dunkelsten gegen ')+uhr(f.bis)+' Uhr';
 cx.globalAlpha=a;cx.font='700 17px "Nunito Sans",sans-serif';cx.textAlign='center';// Unter den Knöpfen zum gewählten Objekt
 const b=cx.measureText(s).width+28,y=$('kartenInfo').hidden?14:62;cx.fillStyle=F.boden;cx.fillRect(W/2-b/2,y,b,34);cx.fillStyle=F.ink;cx.fillText(s,W/2,y+23);cx.globalAlpha=1}
function ablaufEnde(){const f=z.film;if(!f)return;z.film=null;z.t=f.bis;z.az=f.az;z.hoehe=f.hoehe;male()}
// Wer während des Ablaufs auf die Karte tippt, will ihn überspringen und nichts auswählen
let uebersprungen=false;
for(const n of['pointerdown','keydown'])document.addEventListener(n,()=>{uebersprungen=!!z.film&&z.film.ms<ABLAUF_MS;ablaufEnde()},true);
// Leiste auf der Karte zum gewählten Objekt
function zeigeInfo(){if(istTag()){$('kartenInfo').hidden=false;$('kartenInfo').innerHTML='<button type="button" class="haupt" data-info="Sun">Infos zur Sonne</button>';return}const o=ALLE.find(x=>x.id===z.wahl),k=$('kartenInfo');k.hidden=!o;if(!o)return;const r=liste.find(x=>x.o.id===o.id),fav=window.Plan?.hat(o.id);
 k.innerHTML=`<button type="button" class="haupt" data-info="${o.id}">Infos: ${esc(o.name)}</button>${r?`<button type="button" data-beste="1">Beste Zeit ${uhr(r.best.t)}</button>`:''}<button type="button" data-plan="${o.id}" aria-pressed="${!!fav}" aria-label="${fav?'Nicht mehr merken':'Merken'}">${fav?'★':'☆'}</button>`}
$('kartenInfo').onclick=e=>{const{plan,beste}=e.target.dataset;if(plan){window.Plan.schalte(plan);zeigeInfo()}if(beste){const r=liste.find(x=>x.o.id===z.wahl);if(!r)return;z.t=r.best.t;z.gezeigt=true;dreheZu(z.wahl);male()}};

// ---- Suche über die Lupe ----
// „M 42“, „Messier 42“, „ngc869“, andere Namen und Namensteile finden. Ein heller Stern führt zu seinem Sternbild.
const andere={...AUCH,Sun:'Sonnenflecken Sonnenfleck'};for(const[n,ra,dec]of STERNNAMEN){const c=A.Constellation(ra/15,dec).symbol;andere[c]=(andere[c]?andere[c]+', ':'')+n}
const glatt=t=>t.toLowerCase().replace(/[\s-]+/g,''),suche=(o,s)=>{s=glatt(s).replace(/^messier(?=\d)/,'m');const auch=andere[o.id]||'';return!s||(/^(m|ngc)\d+$/.test(s)?[o.id,o.name,auch].some(x=>new RegExp(s+'(?!\\d)').test(glatt(x))):glatt(o.name+' '+o.id+' '+o.art+' '+auch).includes(s))};
function zeigeSuche(){const s=$('qText').value,sonne=s.trim()&&suche(SONNE,s)?`<button type="button" class="treffer" data-info="Sun" data-n="${z.n}"><span><b>Sonne</b><small>${SONNE.art}</small></span><small>am Tag, nur mit Sonnenfilter</small></button>`:'',l=ALLE.filter(o=>suche(o,s)).map(o=>({o,r:liste.find(x=>x.o.id===o.id)})).sort((a,b)=>!!b.r-!!a.r||(b.r?.punkte||0)-(a.r?.punkte||0));
 $('qListe').innerHTML=(sonne+l.slice(0,s.trim()?40:12).map(({o,r})=>`<button type="button" class="treffer" data-info="${o.id}" data-n="${z.n}"><span><b>${esc(o.name)}</b><small>${esc(o.art)}</small></span><small>${r?'beste Zeit '+uhr(r.best.t)+' Uhr':(z.n?'in dieser Nacht':'heute')+' nicht zu sehen'}</small></button>`).join(''))||'<p>Dazu gibt es in der App kein Objekt.</p>'}
$('sucheAuf').onclick=()=>{$('qText').value='';zeigeSuche();$('suchfeld').showModal();$('suchfeld').querySelector('.rolle').scrollTop=0;$('qText').focus()};$('qText').oninput=zeigeSuche;$('qZu').onclick=()=>$('suchfeld').close();
$('vorher').onclick=()=>istTag()?setzeTag(z.d-1):setzeNacht(Math.max(0,z.n-1),andereNacht(-1));$('nachher').onclick=()=>istTag()?setzeTag(z.d+1):setzeNacht(Math.min(29,z.n+1),andereNacht(1));
const andereNacht=d=>nacht(Math.max(0,Math.min(29,z.n+d))).mt+(z.t-nacht(z.n).mt);
$('zuHeute').onclick=()=>{z.wahl=null;setzeNacht(0)};
// Tag wählen: ohne Uhrzeit gilt heute die jetzige, sonst der höchste Stand der Sonne
function setzeTag(d,t){rollt=0;z.film=null;z.d=Math.max(0,Math.min(TAGE-1,d|0));const S=tagS(),[a,b]=spanne(),jetzt=Date.now(),r=$('zeit'),da=jetzt>a&&jetzt<b;r.min=0;r.max=(b-a)/MIN;
 z.t=Math.max(a,Math.min(b,t??(da?jetzt:S.best?.t??S.hoch.t)));r.value=(z.t-a)/MIN;$('jetzt').hidden=!da;const h=hor(matrix(z.t),koerper('Sun',z.t));z.az=h[0];z.hoehe=Math.max(34,Math.min(70,h[1]));alles()}
// Umschalten zwischen Tag (nur Sonne, helles Design) und Nacht. Rotlicht gibt es nur in der Nacht.
function modusKlassen(){const w=document.documentElement.classList;w.toggle('tag',istTag());w.toggle('rot',!istTag()&&!!merken.lies('rot'));zeigeRot();document.querySelector('meta[name=theme-color]').content=istTag()?'#e6f2f9':'#0d2a33';
 for(const b of document.querySelectorAll('#modus button'))b.setAttribute('aria-pressed',b.dataset.modus===z.modus)}
function setzeModus(m,merke=true){m=m==='tag'?'tag':'nacht';if(m===z.modus)return;if(z.blick)window.Bewegung.stopp();z.modus=m;if(merke)merken.setz('modus',m);z.wahl=null;window.Plan?.teil('fav');modusKlassen();istTag()?setzeTag(0):setzeNacht(0);beiAnsicht[jetztAnsicht]?.();rolle(0)}
document.addEventListener('click',e=>{const m=e.target.closest('button[data-modus]')?.dataset.modus;if(m){setzeModus(m);if(m==='nacht'&&e.target.closest('#abendHinweis'))ansicht('heute','oben')}});
function setzeNacht(n,t){rollt=0;z.film=null;z.gezeigt=false;z.n=n;if(istTag())return setzeTag(z.d,t);const N=nacht(n),[a,b]=spanne(),r=$('zeit');r.min=0;r.max=Math.ceil((b-a)/MIN);
 const jetzt=Date.now();z.t=t??(n===0&&jetzt>N.von&&jetzt<N.bis?jetzt:Math.max(N.mt+8*STD,N.su+1.5*STD));z.t=Math.max(a,Math.min(b,z.t));r.value=(z.t-a)/MIN;$('jetzt').hidden=n!==0||jetzt>b;alles()}
function alles(){const N=nacht(z.n);rechne();kopf(N);naechte();leiste(N);verlauf(N);zeigeListe();if(istTag()){$('hDatum').textContent=datumLang(tagS().mt);$('vorher').disabled=!z.d;$('nachher').disabled=z.d>=TAGE-1}else{$('hDatum').textContent=z.n?datumLang(N.mt):'Heute, '+teile(N.mt,{day:'numeric',month:'long'});$('vorher').disabled=!z.n;$('nachher').disabled=z.n>=29}$('zuHeute').hidden=!z.n;zeigeInfo();male();beiAenderung.forEach(f=>f())}
$('naechte').onclick=e=>{const b=e.target.closest('button');if(b){z.wahl=null;z.auf={};z.alles=false;setzeNacht(+b.dataset.n)}};
$('zeit').oninput=e=>{rollt=0;stelle(spanne()[0]+e.target.value*MIN)};
// ---- Zeitband am unteren Kartenrand: seitlich ziehen verstellt die Uhrzeit stufenlos ----
// Die Uhrzeit steht immer in der Mitte, die Skala läuft darunter durch. Der Regler darin ist unsichtbar und dient Tastatur und Vorlesen.
const STUNDE_PX=60,zb=$('zeitband'),zs=$('zeitskala');let rollt=0,zug=null;
function zeitband(){const W=zs.clientWidth,H=zs.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W)return;if(zs.width!==Math.round(W*d)||zs.height!==Math.round(H*d)){zs.width=Math.round(W*d);zs.height=Math.round(H*d)}
 const x=zs.getContext('2d'),[a,b]=spanne(),px=STUNDE_PX/STD,ort=t=>W/2+(t-z.t)*px,jetzt=Date.now();x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);
 const ink=farbe('ink'),akz=farbe('akzent');x.lineWidth=1.2;x.lineCap='round';x.textAlign='center';x.font='600 13px "Nunito Sans",sans-serif';
 for(let t=Math.ceil(Math.max(a,z.t-W/2/px)/(10*MIN))*10*MIN;t<=Math.min(b,z.t+W/2/px);t+=10*MIN){const p=ort(t),voll=t%STD===0,rand=Math.max(0,1-Math.abs(p-W/2)/(W/2));
  x.globalAlpha=Math.min(1,rand*2.2)*(voll?.9:.45);x.strokeStyle=x.fillStyle=ink;x.beginPath();x.moveTo(p,H-6);x.lineTo(p,H-(voll?15:10));x.stroke();if(voll&&Math.abs(p-W/2)>13)x.fillText(uhr(t).slice(0,2),p,H-21)}
 // Kleiner Punkt: jetzt. Strich in der Mitte: gezeigte Uhrzeit
 x.globalAlpha=1;x.fillStyle=x.strokeStyle=akz;const j=ort(jetzt);if(jetzt>=a&&jetzt<b&&j>0&&j<W){x.beginPath();x.arc(j,H-2.5,2.2,0,7);x.fill()}x.lineWidth=2.5;x.beginPath();x.moveTo(W/2,H-6);x.lineTo(W/2,H-28);x.stroke();
 const r=$('zeit');r.max=Math.ceil((b-a)/MIN);if(document.activeElement!==r||zug||rollt)r.value=(z.t-a)/MIN;r.setAttribute('aria-valuetext',uhr(z.t)+' Uhr');$('jetzt').hidden=!(jetzt>=a&&jetzt<b)||Math.abs(z.t-jetzt)<MIN;
 const k=$('bJetzt');k.hidden=!z.fest;$('bPruefen').hidden=z.fest;if(z.fest)$('bUhr').textContent=uhr(z.t)+' Uhr'}
const stelle=t=>{const[a,b]=spanne(),n=Math.max(a,Math.min(b,t));z.t=n;z.fest=!!z.blick&&Math.abs(n-Date.now())>=MIN;male();return n===t};
zb.onpointerdown=e=>{if(zug)return;rollt=0;e.preventDefault();try{zb.setPointerCapture(e.pointerId)}catch{}zug={id:e.pointerId,x:e.clientX,t:z.t,spur:[[e.timeStamp,e.clientX]]}};
zb.onpointermove=e=>{if(zug?.id!==e.pointerId)return;zug.spur.push([e.timeStamp,e.clientX]);while(e.timeStamp-zug.spur[0][0]>90&&zug.spur.length>2)zug.spur.shift();stelle(zug.t-(e.clientX-zug.x)*STD/STUNDE_PX)};
// Nach einem Schwung läuft das Band kurz aus
zb.onpointerup=zb.onpointercancel=e=>{if(zug?.id!==e.pointerId)return;const[t0,x0]=zug.spur[0],dt=e.timeStamp-t0;let v=e.type==='pointerup'&&dt>0&&e.timeStamp-zug.spur.at(-1)[0]<60?(e.clientX-x0)/dt:0;zug=null;
 if(Math.abs(v)<.15||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const nr=rollt=Math.random();let vor=performance.now();
 const lauf=n=>{if(rollt!==nr)return;const s=Math.min(50,Math.max(0,n-vor));vor=n;const ok=stelle(z.t-v*s*STD/STUNDE_PX);v*=Math.exp(-s/320);if(ok&&Math.abs(v)>.02)requestAnimationFrame(lauf);else{rollt=0;window.Stand?.sichern()}};requestAnimationFrame(lauf)};
$('durch').onclick=()=>{z.durch=!z.durch;$('durch').setAttribute('aria-pressed',!z.durch);male()};
$('bJetzt').onclick=()=>{rollt=0;stelle(Date.now())};
$('jetzt').onclick=()=>istTag()?setzeTag(0,Date.now()):setzeNacht(0,Date.now());
$('richtung').innerHTML=[...RICHTUNGEN,'Zenit'].map((r,i)=>`<button data-i="${i}" aria-label="${RICHTUNG_LANG[i]||'Zenit'}">${r}</button>`).join('');
$('richtung').onclick=e=>{const i=e.target.dataset.i;if(i==null)return;z.zoom=1;if(i==8)z.hoehe=80;else{z.az=i*45;z.hoehe=passend(z.az)}male()};
// Wischen bewegt den Himmel in alle Richtungen, zwei Finger zoomen. Die Seite scrollt dabei nicht mit.
const finger=new Map();let weg=0,abstand=0;
const spreize=()=>{const[a,b]=[...finger.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
for(const n of['touchstart','touchmove'])cv.addEventListener(n,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
cv.onpointerdown=e=>{if(!finger.size)weg=uebersprungen?99:0;finger.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cv.setPointerCapture(e.pointerId)}catch{}if(finger.size===2){abstand=spreize();weg=99}};
cv.onpointermove=e=>{const f=finger.get(e.pointerId);if(!f)return;const dx=e.clientX-f.x,dy=e.clientY-f.y;f.x=e.clientX;f.y=e.clientY;weg+=Math.abs(dx)+Math.abs(dy);if(weg<12)return;
 if(finger.size===2){const n=spreize();if(abstand>0){if(z.kam){z.passung=Math.max(.6,Math.min(1.7,(z.passung||1)*n/abstand));merken.setz('kameraPassung',z.passung);merken.setz('kameraHand',true)}else z.zoom=Math.max(.7,Math.min(4,z.zoom*n/abstand))}abstand=n}
 const grad=(z.kam?1/massstab()/RAD:86/cv.clientHeight/z.zoom)/finger.size;if(z.blick){window.Bewegung.schiebe(-dx*grad/Math.max(.25,Math.cos(z.hoehe*RAD)));return}z.hoehe=Math.max(5,Math.min(88,z.hoehe+dy*grad));z.az=(z.az-dx*grad/Math.max(.25,Math.cos(z.hoehe*RAD))+720)%360;male()};
// Was liegt unter dem Finger? Zuerst der Name, dann das nächste Objekt, dann die Linien eines Sternbilds.
function getroffen(x,y){const name=ziele.find(([,,b])=>b&&x>=b[0]-3&&x<=b[2]+3&&y>=b[1]-3&&y<=b[3]+3);if(name)return name[1];
 const naechstes=(l,weite,f)=>{let b=null;for(const q of l){const d=f(q);if(d<weite&&(!b||d<b[0]))b=[d,q]}return b&&b[1]};
 const ziel=naechstes(ziele,30,q=>Math.hypot(q[0][0]-x,q[0][1]-y));if(ziel)return ziel[1];
 const linie=naechstes(figuren,22,([a,b])=>{const dx=b[0]-a[0],dy=b[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(a[0]+k*dx-x,a[1]+k*dy-y)});return linie&&linie[2]}
const los=e=>{finger.delete(e.pointerId);abstand=finger.size===2?spreize():0};cv.onpointercancel=los;
cv.onpointerup=e=>{const tipp=finger.has(e.pointerId)&&finger.size===1&&weg<12;los(e);if(!tipp)return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(istTag()){if(getroffen(x,y)==='Sun')window.Infobox.oeffne('Sun');return}z.wahl=getroffen(x,y);male();zeigeInfo()};
cv.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();z.zoom=Math.max(.7,Math.min(4,z.zoom*Math.exp(-e.deltaY/300)));male()},{passive:false});
const waehleSpalte=i=>{const N=nacht(z.n),l=volleStunden(N),t=l[Math.max(0,Math.min(l.length-1,i))];if(z.live||wahlzeit(N)!==t)setzeUm(t)};
$('nlZeit').oninput=e=>waehleSpalte(+e.target.value);
// Antippen oder seitlich wischen. Senkrechtes Wischen rollt weiter die Seite und wählt nichts.
{const feld=$('nlBild'),bei=e=>{const r=feld.getBoundingClientRect();return Math.floor((e.clientX-r.left)/r.width*$('nlBild').children.length)};let x=null;
 feld.onpointerdown=e=>{x=e.clientX};feld.onpointermove=e=>{if(x==null||Math.abs(e.clientX-x)<8)return;try{feld.setPointerCapture(e.pointerId)}catch{}x=-1e4;waehleSpalte(bei(e))};
 feld.onpointerup=feld.onpointercancel=()=>{x=null};feld.onclick=e=>waehleSpalte(bei(e))}
$('nlGanz').onclick=()=>setzeUm(null,true);$('nlKlar').onclick=()=>setzeUm(null);$('nlJetztAn').onclick=()=>setzeUm(Date.now(),false,true);
$('highlightAuf').onclick=()=>{$('hiFoto').hidden=!Foto.an();$('highlightInfo').showModal();$('highlightInfo').querySelector('.rolle').scrollTop=0};$('hiZu').onclick=()=>$('highlightInfo').close();
$('liste').addEventListener('click',e=>{const k=e.target.closest('[data-mehr]')?.dataset.mehr;if(k==null)return;if(k==='alle')z.alles=true;else z.auf[k]=true;zeigeListe()});
const zeigeRot=()=>document.querySelectorAll('[data-rot]').forEach(b=>b.setAttribute('aria-pressed',document.documentElement.classList.contains('rot')));
document.addEventListener('click',e=>{if(!e.target.closest('[data-rot]'))return;if(istTag())return;merken.setz('rot',document.documentElement.classList.toggle('rot'));zeigeRot();male();window.Suchen?.neuMalen();window.Wolkenkarte?.neuMalen()});

function zeigeHighlights(){const l=highlights(30),n0=mittag(0),nr=t=>Math.max(0,Math.min(29,Math.floor((t-n0)/TAG)));
 // Eine Zeile je Termin. Beim Antippen kommt der ganze Text, bei nahen Terminen mit dem Weg zur Stelle am Himmel
 const ev=(e,i,d)=>`<details class="ev"><summary><span class="d">${d}</span><span><b>${esc(e.kopf||e.titel)}</b><small>${esc(e.kurz)}</small></span></summary><div class="innen"><p>${esc(e.text)}</p>${e.info?`<button type="button" data-info="${e.info}" data-n="${Math.max(0,Math.round((e.t-n0)/TAG))}">Infos zur Sonne</button>`:''}${i==null?'':`<button type="button" data-i="${i}">${e.az!=null?'Am Himmel zeigen':'Diese Nacht ansehen'}</button>`} ${Kalender.knopf({t:e.t,titel:e.titel,text:e.text,ganztags:e.ohneZeit||i==null&&!e.zeit})}</div></details>`;
 const nah=(e,i)=>ev(e,i,datum(e.t)+(e.ohneZeit?'':'<br><small>'+uhr(e.t)+' Uhr</small>')),kasten=x=>`<div class="kasten evs">${x}</div>`,verdeckt=e=>/wahrscheinlich verdeckt/.test(e.text),zu=l.filter(verdeckt).length;
 const liste=f=>l.map((e,i)=>e.phase==null&&!e.dunkel&&f(e)?nah(e,i):'').join(''),frei=liste(e=>!verdeckt(e)),dunkel=l.filter(e=>e.dunkel).map(e=>e.dunkel);
 const phasen=l.map((e,i)=>e.phase==null?'':`<button type="button" data-i="${i}">${mondSvg([0,90,179.9,270][e.phase],[0,.5,1,.5][e.phase])}<b>${teile(e.t,{day:'numeric',month:'short'})}</b><span>${e.titel}</span></button>`).filter(Boolean).slice(0,4).join('');
 $('highlights').innerHTML=`<div class="phasen" role="group" aria-label="Mondphasen">${phasen}</div>${dunkel.length?`<p class="klein">Dunkle Abende für Galaxien und Nebel: ${dunkel.join(' und ')}</p>`:''}${frei?'<h2>Nächste Wochen</h2>'+kasten(frei):''}${zu?`<details class="verdeckt"><summary><b>An deinem Ort verdeckt</b><span class="r">${zu===1?'1 Termin':zu+' Termine'}</span></summary>${kasten(liste(verdeckt))}</details>`:''}`;
 if(jetztAnsicht==='termine')zeigeJupiter();
 $('highlights').onclick=x=>{const b=x.target.closest('[data-i]');if(!b)return;const e=l[b.dataset.i];z.wahl=null;if(e.az!=null){z.az=e.az;z.hoehe=Math.max(passend(e.az),Math.min(80,e.alt))}setzeNacht(e.n??nr(e.t),e.ohneZeit?undefined:e.t);z.gezeigt=!e.ohneZeit;e.az!=null?zumHimmel():ansicht('heute','oben')};
 $('spaeter').innerHTML=kasten(spaeter().map(e=>ev(e,null,teile(e.t,{day:'numeric',month:'short'})+'<br><small>'+teile(e.t,{year:'numeric'})+(e.zeit?', '+uhr(e.t):'')+'</small>')).join(''))}

// Jupiter-Ereignisse der nächsten 30 Nächte, solange Jupiter am Ort frei steht. Schatten einzeln, der häufige Fleck in einer Zeile zum Aufklappen.
// Nacht für Nacht in kleinen Schritten, damit die Seite auf langsamen Handys nicht stockt.
let jupiterLauf=0;
function zeigeJupiter(){window.Termine?.zeige();const lauf=++jupiterLauf,l=[];let n=0;(function weiter(){if(lauf!==jupiterLauf)return;const los=performance.now();while(n<30){l.push(...jupiterNacht(n++).filter(e=>(e.bis??e.t)>Date.now()));if(n<30&&performance.now()-los>30)return void setTimeout(weiter)}jupiterListe(l)})()}
function jupiterListe(l){const s=l.filter(e=>e.art==='schatten'),f=l.filter(e=>e.art==='fleck'),wo=e=>richtung(e.az)+', '+Math.round(e.alt)+'° hoch';
 const zeile=(kopf,titel,klein,innen)=>`<details class="ev"><summary><span class="d">${kopf}</span><span><b>${titel}</b><small>${klein}</small></span></summary><div class="innen">${innen}</div></details>`,knopf=e=>`<button type="button" data-info="Jupiter" data-n="${e.n}">Infos zu Jupiter</button><button type="button" data-jup="${e.n}" data-t="${e.t}">Am Himmel zeigen</button> ${Kalender.knopf({t:e.t,titel:e.art==='fleck'?'Großer Roter Fleck auf Jupiter':'Jupiter: Schatten '+e.wessen,text:'Am Teleskop ab etwa 100-facher Vergrößerung zu sehen, Jupiter steht '+Math.round(e.alt)+'° hoch im '+richtung(e.az)+'.'})}`;
 const schatten=e=>zeile(datum(e.t)+'<br><small>'+uhr(e.t)+' Uhr</small>','Schatten '+e.wessen,wo(e),`<p>Ein kleiner schwarzer Punkt wandert über Jupiter, ${schattenText(e)}. Nimm ab etwa 100-facher Vergrößerung und warte auf ruhige Luft.</p>${knopf(e)}`),erste=s.slice(0,3),rest=s.slice(3);
 $('jupiterTermine').innerHTML=l.length?`<h2>Jupiter im Teleskop</h2><div class="kasten evs">${erste.map(schatten).join('')}${f.length?zeile(datum(f[0].t)+'<br><small>'+uhr(f[0].t)+' Uhr</small>','Großer Roter Fleck','Der nächste von '+f.length+(f.length===1?' Termin':' Terminen'),`<p>Zu diesen Zeiten zeigt der Fleck genau zu uns. Etwa 50 Minuten davor und danach ist er noch gut zu sehen. Er wirkt blass lachsfarben.</p><ul class="jup">${f.map(e=>`<li><b>${datum(e.t)}</b><span>${uhr(e.t)} Uhr, ${wo(e)}</span></li>`).join('')}</ul>${knopf(f[0])}`):''}</div>${rest.length?`<details class="verdeckt"><summary><b>Weitere Schatten</b><span class="r">${rest.length===1?'1 Termin':rest.length+' Termine'}</span></summary><div class="kasten evs">${rest.map(schatten).join('')}</div></details>`:''}`:'';
 $('jupiterTermine').onclick=x=>{const b=x.target.closest('[data-jup]');if(b)window.App.zeige(+b.dataset.jup,+b.dataset.t,'Jupiter')}}

// Rechnet auf dem Handy einen Moment, deshalb erst, wenn „Termine“ offen ist
beiAnsicht.termine=()=>{if(!istTag())setTimeout(()=>{if(jetztAnsicht==='termine')zeigeJupiter()},30)};

// ---- Horizont ----
const HOEHENTEXT='Eine Faust am ausgestreckten Arm sind etwa 10°. Alles unterhalb dieser Höhe blendet die App aus.';
// Bearbeitet wird ein Entwurf. Die App rechnet erst nach „Speichern“ mit den neuen Werten.
let entwurf=null;
// Rundblick von oben: Mitte = Zenit, Rand = Horizont
function rundbild(){const echt=umriss;umriss=entwurf||umriss;const P=(az,h)=>{const r=(90-h)/90*100;return(130+Math.sin(az*RAD)*r).toFixed(1)+','+(130-Math.cos(az*RAD)*r).toFixed(1)},pt=[];for(const a of RUNDUM)pt.push(P(a,horizont(a)));
 const l=umriss.lampe!=null&&P(umriss.lampe,Math.max(0,horizont(umriss.lampe)-6)).split(',');umriss=echt;
 $('rundbild').innerHTML=`<svg viewBox="0 0 260 260" role="img" aria-label="Freier Himmel an diesem Ort, von oben gesehen"><circle cx="130" cy="130" r="100" fill="var(--boden)" stroke="var(--linie)"/><polygon points="${pt.join(' ')}" fill="var(--himmel2)" stroke="var(--leise)" stroke-width="1.5"/><text x="130" y="134" class="m">freier Himmel</text>${RICHTUNGEN.map((n,i)=>{const[x,y]=[130+Math.sin(i*45*RAD)*116,135-Math.cos(i*45*RAD)*116];return`<text x="${x}" y="${y}"${i%2?' class="m"':''}>${n}</text>`}).join('')}${l?`<circle cx="${l[0]}" cy="${l[1]}" r="9" fill="var(--mond)" opacity=".3"/><circle cx="${l[0]}" cy="${l[1]}" r="4" fill="var(--mond)"/>`:''}</svg>`}
function regler(){rundbild();const d=entwurf||umriss,an=!!entwurf,lampen=[['','nicht angegeben'],...RICHTUNG_LANG.map((r,i)=>[i*45,r])];
 $('hoehenInfo').textContent=umriss.geschaetzt?'Diese Höhen sind nur geschätzt. Miss sie bitte nach: Eine Faust am ausgestreckten Arm sind etwa 10°.':HOEHENTEXT;
 $('hoehenAendern').hidden=an;$('hoehenLeiste').hidden=!an;$('regler').classList.toggle('fest',!an);
 $('regler').innerHTML=RICHTUNG_LANG.map((r,i)=>an?`<label for="h${i}"><span>${r}</span><input type="range" id="h${i}" min="0" max="70" step="1" value="${+d.h[i]}"><output>${+d.h[i]}°</output></label>`:`<div><span>${r}</span><strong>${+d.h[i]}°</strong></div>`).join('');
 const name=lampen.find(x=>x[0]!==''&&Math.abs(x[0]-d.lampe)<1);$('lampe').innerHTML=lampen.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('');$('lampe').value=d.lampe==null?'':name?name[0]:Math.round(d.lampe/45)%8*45;$('lampeWahl').hidden=!an;$('lampeFest').hidden=an;$('lampeFest').textContent=d.lampe==null?'Nicht angegeben':name?name[1]:richtung(d.lampe)}
$('hoehenAendern').onclick=()=>{entwurf=structuredClone(umriss);$('gespeichert').textContent='';regler()};
$('hoehenAbbrechen').onclick=()=>{entwurf=null;regler();$('gespeichert').textContent='Nichts geändert.'};
$('hoehenSpeichern').onclick=()=>{const dies={...orte[platz.id],...entwurf,geschaetzt:false};entwurf=null;orte[platz.id]=dies;const ok=merken.setz('orte',orte);setzePlatz(dies);regler();alles();$('gespeichert').textContent=ok?'Gespeichert.':'Das Speichern hat nicht geklappt. Die Werte gelten nur, bis du die App schließt.'};
$('regler').oninput=e=>{if(!entwurf)return;setzeRichtung(entwurf,+e.target.id.slice(1),+e.target.value);e.target.nextElementSibling.textContent=e.target.value+'°';rundbild()};
$('lampe').onchange=e=>{if(!entwurf)return;entwurf.lampe=e.target.value===''?null:+e.target.value;rundbild()};
const gueltig=h=>h&&Array.isArray(h.h)&&h.h.length===8&&h.h.every(x=>Number.isFinite(x)&&x>=0&&x<=90);
// ---- Orte ----
let orte={},gewuenscht=null;
const imRahmen=(lat,lon)=>Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=34&&lat<=62&&lon>=-11&&lon<=32;
// Gespeicherte Daten nie ungeprüft übernehmen
function lesePlatz(id,d){if(!gueltig(d))return null;const p={...d,id};if(!imRahmen(p.lat,p.lon))return null;
 return{...p,name:String(p.name||'Ohne Namen').slice(0,60),h:[...p.h],kontur:Array.isArray(p.kontur)&&p.kontur.length===PUNKTE&&p.kontur.every(x=>Number.isFinite(x)&&x>=0&&x<=90)?[...p.kontur]:null,lampe:Number.isFinite(p.lampe)?p.lampe:null,geschaetzt:!!p.geschaetzt,umgebung:['haeuser','baeume','feld'].includes(p.umgebung)?p.umgebung:'feld',himmel:HIMMEL[p.himmel]?p.himmel:'dorf',notiz:String(p.notiz||'').slice(0,500),fotos:p.fotos&&typeof p.fotos==='object'?{...p.fotos}:{}}}
// Alles, was am Ort hängt, neu rechnen
function wende(){const p=orte[gewuenscht]||Object.values(orte)[0]||START_ORT,neu=p.id!==platz.id;if(neu)entwurf=null;setzePlatz(p);wetterAusSpeicher();$('ortEinst').hidden=p===START_ORT;window.Plan?.neuerOrt(neu);
 $('ortName').textContent=p.name;$('ortTitel').textContent='Einstellungen für „'+p.name+'“';$('ortDaten').textContent=komma(p.lat,2)+'° N, '+komma(Math.abs(p.lon),2)+'° '+(p.lon<0?'W':'O')+(p===START_ORT?' (Mitte Deutschlands)':' ('+p.name+')');
 if(!entwurf)regler();if(neu){const m=z.t;z.wahl=null;setzeNacht(z.n,m)}else if(z.t!=null)alles();if(z.t!=null)setTimeout(zeigeHighlights,30);window.Orte?.zeige();ladeWetter()}
function waehleOrt(id){gewuenscht=orte[id]?id:null;merken.setz('ort',gewuenscht);wende()}

function start(){for(const[id,d]of Object.entries(merken.lies('orte')||{})){const p=lesePlatz(id,d);if(p)orte[id]=p}gewuenscht=merken.lies('ort');z.modus=merken.lies('modus')==='tag'?'tag':'nacht';modusKlassen();
 wende();setzeNacht(0);
 if(!istTag()){const m=matrix(z.t),p=liste.filter(r=>r.o.koerper).map(r=>hor(m,koerper(r.o.koerper,z.t))).find(h=>h[1]>horizont(h[0]));if(p)z.az=p[0];z.hoehe=passend(z.az)}
 ansicht('heute','oben');
 const ro=new ResizeObserver(male);ro.observe(cv);document.fonts?.ready.then(male);setTimeout(zeigeHighlights,50);
 let tagAlt=mittag(0);setInterval(()=>{if(mittag(0)!==tagAlt){tagAlt=mittag(0);z.um=null;z.live=false;setzeNacht(0);zeigeHighlights()}else mitlaufen()},5*MIN);
 const mitlaufen=()=>{if(z.live&&!istTag()&&jetztAnsicht==='heute'&&laeuft(nacht(z.n))){leiste(nacht(z.n));zeigeListe()}};document.addEventListener('visibilitychange',()=>{if(!document.hidden)mitlaufen()});
 // Wolken auffrischen, wenn man zurückkommt oder wieder Netz hat
 for(const n of['visibilitychange','online'])(n==='online'?window:document).addEventListener(n,()=>{if(!document.hidden)ladeWetter()});setInterval(ladeWetter,20*MIN)}
// Schnittstelle für die anderen Dateien
window.App={
 // Kamera hinter dem Himmel: f liefert die Brennweite in Bildpunkten, null schaltet zurück
 // Gemessener Maßstab des Kamerabildes, siehe bewegung.js
 passe(p){z.passung=Math.max(.6,Math.min(1.7,p));merken.setz('kameraPassung',z.passung);male()},passung:()=>z.passung||1,
 kamera(f,video=null){z.kam=f;z.kamVideo=video;const p=merken.lies('kameraPassung');z.passung=Number.isFinite(p)&&p>=.6&&p<=1.7?p:1;male()},gewaehlt:()=>ALLE.find(o=>o.id===z.wahl),blicke(b,sofort){z.blick=b;z.az=(Math.atan2(b.c[0],b.c[1])/RAD+360)%360;z.hoehe=Math.asin(Math.max(-1,Math.min(1,b.c[2])))/RAD;if(!sofort){male();return}cancelAnimationFrame(bild);bild=0;karte()},
 // Bei „Handy folgen“ läuft die Uhrzeit mit, bis man sie am Zeitband verstellt. Das Band liegt dann in der unteren Leiste.
 uhrStellen(){if(z.fest||zug||rollt)return;z.t=Date.now();male()},folgeAn(){rollt=0;zug=null;z.fest=false;$('bLeiste').prepend(zb);const v={t:z.t,n:z.n,zoom:z.zoom};if(z.n)setzeNacht(0);z.zoom=1.5;z.t=Date.now();return v},folgeAus(v){rollt=0;zug=null;z.fest=false;$('bJetzt').hidden=true;$('bPruefen').hidden=false;cv.after(zb);z.blick=null;z.zoom=v.zoom;z.hoehe=nachFolgen();setzeNacht(v.n,v.t);male()},stand:()=>({ansicht:jetztAnsicht,modus:z.modus,d:z.d,mt:nacht(z.n).mt,t:z.film?z.film.bis:z.blick||Math.abs(z.t-Date.now())<15*MIN?null:z.t,um:z.um,live:z.live,ganz:z.ganz,az:z.film?.az??z.az,hoehe:z.film?.hoehe??z.hoehe,folgt:!!z.blick,wahl:z.wahl,gezeigt:!!z.gezeigt,roll:document.documentElement.scrollTop||document.body.scrollTop}),
 setzeStand(s){if(istTag()){if(s.modus==='tag')setzeTag(+s.d||0,Number.isFinite(s.t)?s.t:undefined);ansicht(s.ansicht,'oben');rolle(+s.roll||0);return}let n=0;while(n<29&&nacht(n).mt<s.mt)n++;z.live=s.live===true;z.um=Number.isFinite(s.um)?s.um:null;z.ganz=s.ganz===true;z.wahl=ALLE.some(o=>o.id===s.wahl)?s.wahl:null;setzeNacht(n,Number.isFinite(s.t)?s.t:undefined);if(Number.isFinite(s.az)&&Number.isFinite(s.hoehe)){z.az=s.az;z.hoehe=s.hoehe;if(s.folgt||s.hoehe<5||s.hoehe>88)z.hoehe=nachFolgen()}z.gezeigt=s.gezeigt===true;ansicht(s.ansicht,'oben');rolle(+s.roll||0);if(s.ansicht==='himmel')abendablauf()},listeNeu(){if(z.t!=null)zeigeListe()},neuRechnen(){if(z.t!=null)alles()},trefferZahl:()=>treffer,orte:()=>orte,waehleOrt,lesePlatz,imRahmen,speichereOrt(p){orte={...orte,[p.id]:p};const ok=merken.setz('orte',orte);if(p.id===platz.id)wende();return ok},loescheOrt(id){const{[id]:_,...rest}=orte;orte=rest;merken.setz('orte',orte);if(platz.id===id)waehleOrt(null)},jupitermonde,modus:()=>z.modus,setzeModus,setzeTag,tagNr:()=>z.d,TAGE,nachtNr:()=>istTag()?ersterSonnentag()+z.d:jetztAnsicht==='heute'||jetztAnsicht==='himmel'?z.n:0,fenster:()=>jetztAnsicht==='planen'?Plan.fenster:'ganz',
 // Unter „Heute“ gewählte Zeit der Nacht n: [Beginn, Ende, Name für die Infobox] oder null
 heuteZeit(n){if(jetztAnsicht!=='heute'||istTag()||n!==z.n)return null;const N=nacht(n),t=wahlzeit(N),f=zeitraum();return t!=null?{fenster:[[t-5*MIN,t+5*MIN]],name:z.live&&laeuft(N)?'Jetzt':'Gewählte Zeit'}:f?{fenster:f,name:'Beste klare Zeit'}:null},auffrischen(){zeigeInfo();beiAnsicht[jetztAnsicht]?.();beiAnsicht.immer?.()},esc,merken,klarFuer,wolke,wolkenNacht,wolkenwort,wolkenfarbe,holeJson,wetterOrt,mondSvg,KAT,suche,beiAenderung,beiAnsicht,ansicht,rolle,aktuell:()=>jetztAnsicht,
 zeige(n,t,id,az){z.wahl=ALLE.some(o=>o.id===id)?id:null;setzeNacht(n,t);z.gezeigt=!document.documentElement.classList.contains('rundgang');if(z.wahl)dreheZu(id);else if(az!=null){z.az=az;z.hoehe=passend(az)}zumHimmel()}};
start();
}

// Fotos der Himmelsrichtungen, gespeichert auf dem Gerät (IndexedDB)
{
let db=null;
const oeffne=()=>db??=new Promise((ja,nein)=>{const r=indexedDB.open('sternenentdecker',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onsuccess=()=>ja(r.result);r.onerror=()=>nein(r.error)}).catch(e=>{db=null;throw e});
const tue=async(art,f)=>{const d=await oeffne();return new Promise((ja,nein)=>{const t=d.transaction('fotos',art),r=f(t.objectStore('fotos'));t.oncomplete=()=>ja(r.result);t.onerror=t.onabort=()=>nein(t.error)})};
window.Fotos={async neu(blob){const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await tue('readwrite',s=>s.put(blob,id));return id},hole:id=>tue('readonly',s=>s.get(id)),weg:id=>tue('readwrite',s=>s.delete(id)).catch(()=>{})};
}

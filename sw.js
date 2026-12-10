/* Service worker SPKP (Sistem Pengurusan Kewangan Peribadi).
   Fail ini TIDAK PERLU diubah apabila index.html dikemas kini.
   - Fail aplikasi (HTML, manifest, ikon): ambil dari pelayan dahulu (rangkaian dahulu),
     simpan salinan terkini; guna salinan simpanan hanya bila tiada internet.
   - Pustaka luar (xlsx, pdf.js) berversi tetap: guna salinan simpanan dahulu. */
const CACHE='spkp';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const EXTRA=['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    for(const u of CORE){try{const r=await fetch(u,{cache:'no-store'});if(r.ok)await c.put(u,r)}catch(err){}}
    for(const u of EXTRA){try{if(!await c.match(u))await c.put(u,await fetch(u,{mode:'no-cors'}))}catch(err){}}
  }).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  const q=e.request;
  if(q.method!=='GET')return;
  const u=new URL(q.url);
  const local=u.origin===self.location.origin;
  e.respondWith(caches.open(CACHE).then(async c=>{
    if(local){
      /* Rangkaian dahulu: sentiasa dapat versi HTML terbaru bila ada internet. */
      try{
        const r=await fetch(q,{cache:'no-store'});
        if(r&&r.ok){c.put(q,r.clone())}
        return r;
      }catch(err){
        return (await c.match(q,{ignoreSearch:true}))||(q.mode==='navigate'?await c.match('index.html'):null)||Response.error();
      }
    }
    /* Pustaka luar: simpanan dahulu, rangkaian sebagai sandaran. */
    const hit=await c.match(q,{ignoreSearch:true});
    if(hit)return hit;
    try{const r=await fetch(q);if(r&&(r.ok||r.type==='opaque'))c.put(q,r.clone());return r}
    catch(err){return Response.error()}
  }));
});

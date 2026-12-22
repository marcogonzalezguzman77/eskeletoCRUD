const CACHE='cna-demo-assets-v4-evidence-find';
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const response=await fetch('/index.html',{cache:'reload'});
    if(!response.ok)throw Error('No se pudo preparar la aplicación para uso local.');
    const html=await response.clone().text();
    await cache.put('/index.html',response.clone());await cache.put('/',response);
    const assets=[...html.matchAll(/(?:src|href)="(\/assets\/[^"\s]+\.(?:js|css))"/g)].map(match=>match[1]);
    await cache.addAll([...new Set(assets)]);
  })());
  self.skipWaiting();
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;}
    catch{return await cache.match(event.request)||(event.request.mode==='navigate'?await cache.match('/index.html'):Response.error());}
  })());
});

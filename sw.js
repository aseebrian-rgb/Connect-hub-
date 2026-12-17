const CACHE='connecthub-shell-v38';
const FILES=['./','./index.html','./appwrite-backend.js','./manifest.json','./icon.svg'];
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))
    .then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  // Never intercept Appwrite, OpenAI, CDN or any other cross-origin request.
  if(url.origin!==self.location.origin) return;
  // Only cache the explicitly listed app-shell assets. Do not cache arbitrary
  // same-origin API routes, user records, profile data or dynamic responses.
  const shellPath=new URL(self.registration.scope);
  const allowed=new Set(FILES.map(file=>new URL(file,shellPath).pathname));
  if(request.mode==='navigate'){
    event.respondWith(fetch(request).catch(()=>caches.match(new URL('./index.html',shellPath).href)));
    return;
  }
  if(!allowed.has(url.pathname)) return;
  event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
    if(response.ok){
      const copy=response.clone();
      caches.open(CACHE).then(cache=>cache.put(request,copy));
    }
    return response;
  })));
});

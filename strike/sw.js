const V="corestrike-v2",FILES=["./","index.html","app.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V&&k.startsWith("corestrike"))await caches.delete(k);await self.clients.claim()})())});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith((async()=>{try{const r=await fetch(e.request,{cache:"no-cache"});if(r.ok){const c=await caches.open(V);c.put(e.request,r.clone())}return r}catch(err){return (await caches.match(e.request))||(await caches.match("index.html"))}})())});

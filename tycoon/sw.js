const V="snackshack-v9",FILES=["./","index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","three.module.js","three.core.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V&&k.startsWith("snackshack"))await caches.delete(k);await self.clients.claim()})())});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;e.respondWith((async()=>{try{const r=await fetch(e.request);if(r.ok){const c=await caches.open(V);c.put(e.request,r.clone())}return r}catch(err){return (await caches.match(e.request,{ignoreSearch:true}))||(await caches.match("index.html"))}})())});

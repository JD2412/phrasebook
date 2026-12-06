/* Phrasebook Coach offline worker: version 76c69cd077 */
const V="pc-fast20261206013849",CORE=["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "asr/worker.js", "asr/engine.js", "asr/transformers.min.js", "asr/ort.js", "asr/ort.wasm"],FONTS="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Lexend:wght@400;500;600;700&display=swap";
self.addEventListener("install",(e)=>{e.waitUntil((async()=>{const c=await caches.open(V);await c.addAll(CORE);
 try{const r=await fetch(FONTS);const css=await r.clone().text();await c.put(FONTS,r);const urls=[...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]);await Promise.all(urls.map(u=>fetch(u,{mode:"cors"}).then(x=>c.put(u,x)).catch(()=>{})))}catch(err){}
 self.skipWaiting()})())});
self.addEventListener("activate",(e)=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V&&k.startsWith("pc-")){const old=await caches.open(k);const keep=await caches.open(V);for(const req of await old.keys()){if(/\/(asr\/models|llm)\//.test(req.url)&&!(await keep.match(req)))await keep.put(req,await old.match(req))}await caches.delete(k)}await self.clients.claim();
 /* a new version just took over: reload any open window onto it */
 for(const c of await self.clients.matchAll({type:"window"})){try{c.navigate(c.url)}catch(err){}}})())});
self.addEventListener("fetch",(e)=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
 if(u.origin!==location.origin&&!/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
 if(/\/asr\/models\//.test(u.pathname)||/\/dict\//.test(u.pathname))return;
 if(/version\.txt$/.test(u.pathname))return; /* always ask the server: that is how updates are found */ /* the lyrics AI keeps its model in IndexedDB itself */
 if(r.mode==="navigate"){e.respondWith((async()=>{try{const n=await fetch(r.url,{cache:"no-store",credentials:"same-origin"});const c=await caches.open(V);c.put("index.html",n.clone());return n}catch(err){return (await caches.match("index.html"))||(await caches.match("./"))}})());return}
 e.respondWith((async()=>{const hit=await caches.match(r,{ignoreSearch:true});if(hit)return hit;try{const n=await fetch(r);if(n.ok||n.type==="opaque"){const c=await caches.open(V);c.put(r,n.clone())}return n}catch(err){return new Response("",{status:504})}})())});

const CACHE='forma27-v1'
self.addEventListener('install',e=>{e.waitUntil(self.skipWaiting())})
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 if(await caches.has(CACHE)){
  const cache=await caches.open(CACHE)
  await Promise.allSettled(['/sports1.webp','/sports2.webp'].map(url=>cache.add(url)))
 }
})()))
self.addEventListener('message',e=>{if(e.data?.type!=='offline')return
 e.waitUntil((async()=>{if(!e.data.on){await caches.delete(CACHE);return}
 const cache=await caches.open(CACHE)
 const urls=['/','/flight.webp','/sports1.webp','/sports2.webp','/app.png','/app-192.png','/favicon.svg','/manifest.webmanifest',...e.data.urls]
 try{await cache.addAll([...new Set(urls)]);e.source.postMessage('ready')}catch{await caches.delete(CACHE);e.source.postMessage('failed')}
 })())})
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/')||(!['/','/app.png','/app-192.png','/favicon.svg','/flight.webp','/sports1.webp','/sports2.webp','/manifest.webmanifest'].includes(u.pathname)&&!u.pathname.match(/\.(js|css|ttf|woff2)$/)))return
 e.respondWith((async()=>{if(!await caches.has(CACHE))return fetch(e.request)
 const cache=await caches.open(CACHE)
 try{const res=await fetch(e.request);if(res.ok&&!res.redirected&&(u.pathname!=='/'||e.request.mode==='navigate'))await cache.put(e.request,res.clone());return res}catch{return (await cache.match(e.request))||Response.error()}})())})

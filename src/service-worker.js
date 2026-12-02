/* Cache one complete build. Never force an update into an ongoing game. */
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('bbtk-')&&key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();});
async function offlineDocument(){
 const cache=await caches.open(CACHE),response=await cache.match('./')||await cache.match('./index.html');
 if(!response)return Response.error();
 // Pages canonicalizes index.html to /. A redirected cached response cannot be
 // returned to a navigation with redirect mode manual; normalize legacy entries.
 if(!response.redirected)return response;
 const headers=new Headers(response.headers);headers.delete('Content-Encoding');headers.delete('Content-Length');headers.delete('Location');
 return new Response(await response.arrayBuffer(),{status:response.status,statusText:response.statusText,headers});
}
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith(event.request.mode==='navigate'?fetch(event.request).catch(offlineDocument):caches.open(CACHE).then(cache=>cache.match(event.request)).then(cached=>cached||fetch(event.request)));
});

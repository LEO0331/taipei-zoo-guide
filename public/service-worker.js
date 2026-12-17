const manifest = /* RELEASE_MANIFEST */ null;
const CACHE_NAME = 'taipei-zoo-guide-release-' + (manifest?.release ?? 'unbuilt');
const previousCache = /^taipei-zoo-guide-(?:v\d+|release-[a-f0-9]{64})$/;
const scope = new URL(self.registration.scope);
const assetUrl = (path) => new URL(path, scope).href;
async function verified(path, request) {
  const expected = manifest.assets[path];
  if (!expected) throw Error('Unknown release resource');
  const response = await fetch(request ?? assetUrl(path), {cache:'no-store'});
  if (!response.ok) throw Error('Resource unavailable');
  const bytes = await response.clone().arrayBuffer();
  if (bytes.byteLength !== expected.bytes) throw Error('Release size mismatch');
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
  if (hash !== expected.sha256) throw Error('Release integrity mismatch');
  return response;
}
self.addEventListener('install', event => {
  event.waitUntil((async()=>{
    if(!manifest)throw Error('Unbuilt service worker');
    const cache=await caches.open(CACHE_NAME);
    try {
      for(const path of manifest.required)await cache.put(assetUrl(path),await verified(path));
    } catch(error) { await caches.delete(CACHE_NAME); throw error; }
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key!==CACHE_NAME&&previousCache.test(key))await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(!manifest||event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const path=event.request.mode==='navigate'?'index.html':url.pathname.slice(scope.pathname.length);
  if(!Object.hasOwn(manifest.assets,path))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const key=assetUrl(path);
    const cached=await cache.match(key);
    if(cached)return cached;
    try {
      const response=await verified(path);
      // Large optional datasets remain on demand, never part of install.
      if(manifest.assets[path].bytes<=20_000_000){
        try{await cache.put(key,response.clone());}catch{/* quota does not invalidate verified bytes */}
      }
      return response;
    }catch{return new Response('Release resource unavailable',{status:503});}
  })());
});

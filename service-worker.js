const CACHE_NAME="dhc-wuma-rechenschieber-v2-2-1";
const CORE_ASSETS=[
 "./","./index.html",
 "./style.css?v=2.2.1","./app.js?v=2.2.1","./manifest.json?v=2.2.1"
];
const OPTIONAL_ASSETS=[
 "./icon-72.png","./icon-96.png","./icon-128.png","./icon-144.png","./icon-152.png",
 "./icon-180.png","./icon-192.png","./icon-384.png","./icon-512.png","./icon-512-maskable.png"
];

self.addEventListener("install",event=>{
 event.waitUntil(
  caches.open(CACHE_NAME)
   .then(cache=>cache.addAll(CORE_ASSETS).then(()=>Promise.allSettled(OPTIONAL_ASSETS.map(asset=>cache.add(asset)))))
 );
 self.skipWaiting();
});

self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))));
 self.clients.claim();
});

self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 const url=new URL(event.request.url);
 if(url.hostname.includes("docs.google.com")||url.hostname.includes("googleusercontent.com")){
  event.respondWith(fetch(event.request));
  return;
 }
 if(url.origin!==self.location.origin)return;
 event.respondWith(
  fetch(event.request)
   .then(response=>{
    if(response.ok){
     const copy=response.clone();
     caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy));
    }
    return response;
   })
   .catch(()=>caches.match(event.request).then(cached=>cached||caches.match("./index.html")))
 );
});


const CACHE_NAME="dhc-wuma-rechenschieber-v2-1";
const ASSETS=[
 "./","./index.html","./style.css","./app.js","./manifest.json",
 "./icon-72.png","./icon-96.png","./icon-128.png","./icon-144.png","./icon-152.png",
 "./icon-180.png","./icon-192.png","./icon-384.png","./icon-512.png","./icon-512-maskable.png"
];
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(ASSETS)));
 self.skipWaiting();
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))));
 self.clients.claim();
});
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(url.hostname.includes("docs.google.com")||url.hostname.includes("googleusercontent.com")){
  event.respondWith(fetch(event.request));
  return;
 }
 event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});

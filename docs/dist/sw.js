const PREFIX='onu-shell-'+encodeURIComponent(self.registration.scope)+'-';
const CACHE=PREFIX+"b8adf0888b47";
const ASSETS=["./assets/index-DVpyNQI5.css","./assets/index-FCgXip-w.js","./icons/icon-192.png","./icons/icon-512.png","./index.html","./manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),scope=new URL(self.registration.scope);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(r.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html')){
   e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('index.html',scope).href,{ignoreVary:true})).then(hit=>hit||fetch(r)));return;
 }
 if(ASSETS.some(a=>new URL(a,scope).href===u.href)){e.respondWith(caches.open(CACHE).then(c=>c.match(u.href,{ignoreVary:true})).then(hit=>hit||fetch(r)));}
});
import {readdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const walk=async dir=>(await Promise.all((await readdir(dir,{withFileTypes:true})).map(async e=>e.isDirectory()?walk(dir+'/'+e.name):dir+'/'+e.name))).flat()
const files=(await walk('dist')).filter(f=>!f.endsWith('/sw.js')&&!f.endsWith('/.nojekyll')).sort()
const hash=createHash('sha256');hash.update(await readFile(new URL(import.meta.url)));for(const f of files)hash.update(await readFile(f))
const version=hash.digest('hex').slice(0,12)
await writeFile('dist/sw.js',`const PREFIX='onu-shell-'+encodeURIComponent(self.registration.scope)+'-';
const CACHE=PREFIX+${JSON.stringify(version)};
const ASSETS=${JSON.stringify(files.map(f=>'./'+f.slice(5)))};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),scope=new URL(self.registration.scope);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(r.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===scope.pathname+'index.html')){
   e.respondWith(caches.open(CACHE).then(c=>c.match(new URL('index.html',scope).href,{ignoreVary:true})).then(hit=>hit||fetch(r)));return;
 }
 if(ASSETS.some(a=>new URL(a,scope).href===u.href)){e.respondWith(caches.open(CACHE).then(c=>c.match(u.href,{ignoreVary:true})).then(hit=>hit||fetch(r)));}
});`)

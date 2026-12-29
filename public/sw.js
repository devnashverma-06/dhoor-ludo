const CACHE='dhoor-shell-v1';
const FILES=['/','/manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin){e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));}});

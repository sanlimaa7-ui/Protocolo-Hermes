// Rede primeiro, cópia guardada se estiver sem internet: o app abre na rua e sempre atualiza quando há rede.
const C='hermes-treino-3',A=['/treino','/treino/dados.js','/treino/manifest.webmanifest','/treino/icone-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(A)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hermes-treino-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.startsWith('/treino'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(u.pathname,k))}return r}).catch(()=>caches.match(u.pathname).then(r=>r||caches.match('/treino'))))});

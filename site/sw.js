// keeps the game on the phone, so it opens fast and works without internet
const C='didgori-7.3';
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.add('./')))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('.php')||u.pathname.startsWith('/stats'))return;
 if(r.mode==='navigate')e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put('./',y))}return x}).catch(()=>caches.match('./')));
 else e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok&&x.status===200){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x})))});

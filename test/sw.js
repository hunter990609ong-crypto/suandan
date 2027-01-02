// 第一次打开就把整个 App 存进手机，之后没有网络也能开。改版时把号码加一。
const V = 'suandan-test-3', F = ['./', 'index.html', 'web.js', 'calc.js', 'app.js', 'weigh.js', 'slip.js', 'scan.js', 'sync.js', 'manifest.webmanifest', 'gq.png', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('suandan-test-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET' && e.request.url.startsWith('https://www.gstatic.com/firebasejs/')) return e.respondWith(caches.open('firebasejs').then(c => c.match(e.request).then(r => r || fetch(e.request).then(x => { if (x.ok) c.put(e.request, x.clone()); return x; }))));
  if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });

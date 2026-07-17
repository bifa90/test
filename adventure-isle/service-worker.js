const CACHE_NAME = 'adventure-isle-v21';
const PRECACHE_URLS = [
  './', './index.html', './manifest.json', './css/style.css', './js/main.js'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE_URLS)));
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((res) => res || fetch(e.request)));
});

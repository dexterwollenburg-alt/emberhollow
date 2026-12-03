// Emberhollow - offline support.
// When you change any game file, raise the ?v= number on the links in index.html so browsers fetch the new files.
// On install it downloads the whole game, so everything works with no connection.
// When online it asks the network first, so a new version shows up on the next launch.
const CACHE = 'emberhollow';
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'version.json', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/data.js', 'js/art.js', 'js/world.js', 'js/game.js', 'js/music.js', 'js/ui.js', 'js/main.js', 'js/splash.js', 'js/render3d.js', 'fonts/Tannenberg.ttf', 'lib/three.module.js', 'lib/three.core.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

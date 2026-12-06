// Emberhollow - offline support.
// When you change any game file, raise the ?v= number on the links in index.html so browsers fetch the new files.
// Installs at once with nothing that can fail (Chrome needs a working service worker to install the game as an app).
// Then, in the background, it saves a copy of every game file so the game works with no connection; a file that
// fails to download is simply fetched again later. When online it always asks the network first.
const CACHE = 'emberhollow';
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'version.json', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/data.js', 'js/art.js', 'js/world.js', 'js/game.js', 'js/skills.js', 'js/skills2.js', 'js/skills3.js', 'js/skills4.js', 'js/links.js', 'js/woodwork.js', 'js/places.js', 'js/handin.js', 'js/music.js', 'js/ui.js', 'js/main.js', 'js/splash.js', 'js/render3d.js',
  'fonts/Tannenberg.ttf', 'lib/three.module.js', 'lib/three.core.js'];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
  caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.match(f, { ignoreSearch: true }).then(hit => hit || c.add(f)).catch(() => {})))).catch(() => {});
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

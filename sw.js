// Emberhollow - offline support.
// When you change any game file, raise the ?v= number on the links in index.html so browsers fetch the new files.
// Installs at once with nothing that can fail (Chrome needs a working service worker to install the game as an app).
// Then, in the background, it saves a copy of every game file so the game works with no connection; a file that
// fails to download is simply fetched again later. When online it always asks the network first.
const CACHE = 'emberhollow'; // sw v2: offline copies matched by exact version first
const FILES = ['./', 'index.html', 'css/style.css', 'css/hud.css', 'manifest.webmanifest', 'version.json', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/data.js', 'js/icons24.js', 'js/art.js', 'js/world.js', 'js/game.js', 'js/skills.js', 'js/skills2.js', 'js/skills3.js', 'js/skills4.js', 'js/links.js', 'js/woodwork.js', 'js/crafts.js', 'js/places.js', 'js/handin.js', 'js/combat.js', 'js/fill_metals.js', 'js/fill_woods.js', 'js/fill_food.js', 'js/fill_arcane.js', 'js/fill_adventure.js', 'js/fill_crafts.js', 'js/fill_hooks.js', 'js/music.js', 'js/ui.js', 'js/main.js', 'js/splash.js', 'js/render3d.js',
  'data/world.json', 'data/world.bin.gz', 'data/island-map.json', 'data/island-map.png', 'fonts/Tannenberg.ttf', 'lib/three.module.js', 'lib/three.core.js'];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
  caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.match(f, { ignoreSearch: true }).then(hit => hit || c.add(f)).catch(() => {})))).catch(() => {});
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => {
    // keep the fresh copy, and drop older versions of the same file (each build has its own ?v=), so the store does not grow for ever
    if (res.ok) { const copy = res.clone(), u = new URL(e.request.url); caches.open(CACHE).then(c => c.put(e.request, copy).then(() => c.keys()).then(ks => Promise.all(ks.filter(k => { const q = new URL(k.url); return q.pathname === u.pathname && q.search !== u.search; }).map(k => c.delete(k))))).catch(() => {}); }
    return res;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match(e.request, { ignoreSearch: true })))); // offline: the exact version first, so old and new files are not mixed
});

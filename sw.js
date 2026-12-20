// Offline support: cache the app shell so it works in the band room with no signal.
const CACHE = 'daily-brass-v1';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/vendor/abcjs-basic-min.js',
  'js/app.js',
  'js/audio.js',
  'js/ladder.js',
  'js/planner.js',
  'js/player.js',
  'js/store.js',
  'js/theory.js',
  'js/exercises/index.js',
  'js/exercises/util.js',
  'js/exercises/warmup.js',
  'js/exercises/flexibility.js',
  'js/exercises/scales.js',
  'js/exercises/technique.js',
  'js/exercises/articulation.js',
  'js/exercises/range.js',
  'js/exercises/intervals.js',
  'js/exercises/ornaments.js',
  'js/exercises/lyrical.js',
  'js/exercises/studies.js',
  'js/exercises/warmdown.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// Network first (so updates arrive), falling back to the cache when offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});

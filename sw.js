// Tsumiage service worker. Bump VERSION on every release so phones pick up the update.
const VERSION = 'ts-2026-12-19-225';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'privacy.html',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
// cache:'reload' skips the browser's own short-term cache, so a new version never saves an older page.
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'}))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && !/^(tsumiage-models|transformers-cache|ts-tatoeba)/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // The app itself opens from the saved copy at once, so a slow phone connection doesn't hold up the first screen.
  // The newest copy is fetched in the background for next time; a new release also brings a new service worker,
  // which shows the "New version ready" note.
  if (e.request.mode === 'navigate' && /\/(index\.html)?$/.test(u.pathname)) {
    const net = fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); } return r; });
    e.waitUntil(net.then(() => {}, () => {}));
    e.respondWith(caches.open(VERSION).then(x => x.match('index.html')).then(r => r || net).catch(() => net));
    return;
  }
  // Other pages (About, Privacy): network first, saved copy offline.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});

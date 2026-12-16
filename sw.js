// Tsumiage service worker. Bump VERSION on every release so phones pick up the update.
const VERSION = 'ts-2026-12-16-182';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'privacy.html',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && !/^(tsumiage-models|transformers-cache|ts-tatoeba)/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Videos in the student's own Google Drive play from /__drive/<file id>. The page hands over its Google sign-in (drive.file),
// and this adds it to each request, passing the video's Range through, so a long episode starts at once and can be skipped through.
let drvTok = '';
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); else if (e.data && e.data.drvTok) drvTok = e.data.drvTok; });
async function askTok() {
  for (const c of await self.clients.matchAll({type: 'window'})) {
    const t = await new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = m => ok(m.data); c.postMessage({want: 'drvTok'}, [ch.port2]); setTimeout(() => ok(null), 3000); });
    if (t) return (drvTok = t);
  }
  return '';
}
async function drvStream(req, id) {
  const go = t => { const h = {Authorization: 'Bearer ' + t}, r = req.headers.get('Range'); if (r) h.Range = r;
    return fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media&supportsAllDrives=true', {headers: h}); };
  let r = await go(drvTok || await askTok());
  if (r.status === 401 && await askTok()) r = await go(drvTok);
  return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const dv = u.pathname.match(/\/__drive\/([A-Za-z0-9_-]+)$/);
  if (dv) { e.respondWith(drvStream(e.request, dv[1])); return; }
  // Pages: try the network first so updates show up right away, fall back to the saved copy offline.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});

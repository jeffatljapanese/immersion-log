// Tsumiage service worker. Bump VERSION on every release so phones pick up the update.
const VERSION = 'ts-2026-12-16-182';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'privacy.html',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && !/^(tsumiage-models|transformers-cache|ts-tatoeba)/.test(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Videos in the student's own Google Drive play from /__drive/<file id>. The page hands over its Google sign-in (drive.file),
// and this adds it to each request, passing the video's Range through, so a long episode starts at once and can be skipped through.
// Files from the class library and the Genki readers play from /__class/<file id> the same way, sent to the class server
// (the page tells this where it is), which checks the teacher approved the student.
let drvTok = '', clsBase = '';
const keep = d => { if (d && d.drvTok) drvTok = d.drvTok; if (d && typeof d.clsBase === 'string' && /^https:\/\//.test(d.clsBase)) clsBase = d.clsBase.replace(/\/+$/, ''); };
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); else keep(e.data); });
async function askTok() {
  for (const c of await self.clients.matchAll({type: 'window'})) {
    const t = await new Promise(ok => { const ch = new MessageChannel(); ch.port1.onmessage = m => ok(m.data); c.postMessage({want: 'drvTok'}, [ch.port2]); setTimeout(() => ok(null), 3000); });
    if (t && typeof t === 'object') { keep({drvTok: t.t, clsBase: t.b || ''}); if (t.t) return drvTok; }
    else if (t) return (drvTok = t);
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
async function clsStream(req, id) {
  const go = t => { if (!clsBase) return null; const h = {Authorization: 'Bearer ' + t}, r = req.headers.get('Range'); if (r) h.Range = r;
    return fetch(clsBase + '/file/' + encodeURIComponent(id), {headers: h, mode: 'cors'}); };
  if (!drvTok || !clsBase) await askTok();
  let r = await go(drvTok);
  if (r && r.status === 401 && await askTok()) r = await go(drvTok);
  if (!r) return new Response('Open Tsumiage and sign in, then try again.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  if (r.status === 403) return new Response("Your teacher hasn't approved this Google account for class files yet.", {status: 403, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  // A fresh response with the server's headers, so the player and the PDF viewer see the size, the piece and the type.
  const h = new Headers();
  for (const k of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges']) { const v = r.headers.get(k); if (v) h.set(k, v); }
  h.set('Content-Disposition', 'inline');
  return new Response(r.body, {status: r.status, headers: h});
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const dv = u.pathname.match(/\/__drive\/([A-Za-z0-9_-]+)$/);
  if (dv) { e.respondWith(drvStream(e.request, dv[1])); return; }
  const cv = u.pathname.match(/\/__class\/([A-Za-z0-9_-]+)$/);
  if (cv) { e.respondWith(clsStream(e.request, cv[1])); return; }
  // Pages: try the network first so updates show up right away, fall back to the saved copy offline.
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('index.html', c)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
});

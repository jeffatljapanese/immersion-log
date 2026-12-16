// Tsumiage extension: runs on the Tsumiage site. When the app is open, it hands over the words and
// watch time the extension has been keeping, and learns which words are already in the student's cards.
// The app answers only messages from this same window (see src/ext.js).
(() => {
  if (window.__tsumiageBridge) return;
  window.__tsumiageBridge = true;
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(() => null); } catch (e) { return Promise.resolve(null); } };
  const post = o => window.postMessage(Object.assign({ from: 'tsumiage-ext' }, o), location.origin);
  let ready = false, busy = false;

  async function deliver() {
    if (!ready || busy) return;
    busy = true;
    try {
      const q = await bg({ k: 'take' });
      if (q && q.tok) post({ type: 'items', tok: q.tok, w: q.w, t: q.t, s: q.s || [] });
    } finally { busy = false; }
  }

  window.addEventListener('message', e => {
    if (e.source !== window || e.origin !== location.origin) return;
    const m = e.data;
    if (!m || m.from !== 'tsumiage-app') return;
    if (m.type === 'hello') {
      ready = true;
      if (Array.isArray(m.cards)) bg({ k: 'known', list: m.cards });
      deliver();
    } else if (m.type === 'prefs') {
      bg({ k: 'prefs', bgOff: !!m.bgOff });
    } else if (m.type === 'ack' && typeof m.tok === 'string') {
      bg({ k: 'ack', tok: m.tok }).then(() => deliver());
      if (Array.isArray(m.cards)) bg({ k: 'known', list: m.cards });
    }
  });

  chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.q) deliver(); });
  // Ask the app to say hello (it may have loaded before this script did).
  post({ type: 'ping' });
  setInterval(() => { if (!ready) post({ type: 'ping' }); else deliver(); }, 15000);
})();

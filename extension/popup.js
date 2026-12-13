// Tsumiage for Netflix: the toolbar popup. Settings, and what's waiting to go into the app.
const D = { look: true, log: true, furi: true, pause: true };
const ids = Object.keys(D);
chrome.storage.local.get('set').then(g => {
  const s = Object.assign({}, D, g.set || {});
  for (const k of ids) {
    const el = document.getElementById(k);
    el.checked = !!s[k];
    el.onchange = () => { s[k] = el.checked; chrome.storage.local.set({ set: s }); };
  }
});
async function wait() {
  const r = await chrome.runtime.sendMessage({ k: 'state' });
  const el = document.getElementById('wait');
  if (!r || r.error) { el.textContent = ''; return; }
  const parts = [r.words ? r.words + (r.words === 1 ? ' word' : ' words') : '', r.mins ? r.mins + ' min' : ''].filter(Boolean);
  const last = r.last ? `<p class="mute">Last added ${new Date(r.last).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}: ${r.lastN}.</p>` : '';
  el.innerHTML = parts.length
    ? `<b>${parts.join(' and ')}</b> waiting for Tsumiage. They go in when you open the app.<br><button id="open">Open Tsumiage</button>${last}`
    : `Everything is in Tsumiage.${last}`;
  const b = document.getElementById('open');
  if (b) b.onclick = () => chrome.tabs.create({ url: 'https://tsumiage.atljapanese.com/' });
}
wait();

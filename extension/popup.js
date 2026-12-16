// Tsumiage extension: the toolbar popup. Settings, sites to count, and what's waiting to go into the app.
const D = { look: true, log: true, furi: true, pause: true, yt: true, cr: true, tw: true };
const ids = Object.keys(D);
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const BUILT = /(^|\.)(youtube\.com|youtube-nocookie\.com|crunchyroll\.com|twitch\.tv|netflix\.com|atljapanese\.com|github\.io)$/;
chrome.storage.local.get('set').then(g => {
  const s = Object.assign({}, D, g.set || {});
  for (const k of ids) {
    const el = $(k);
    el.checked = !!s[k];
    el.onchange = async () => { const now = Object.assign({}, D, (await chrome.storage.local.get('set')).set || {}); now[k] = el.checked; chrome.storage.local.set({ set: now }); };
  }
});

// Sites the student added. Chrome asks them to allow the site first.
async function sitesDraw() {
  const sites = (await chrome.storage.local.get('sites')).sites || [];
  $('sites').innerHTML = sites.map(x => `<div class="row"><span>${esc(x.host.replace(/^www\./, ''))}</span><button class="lnk" data-rm="${esc(x.host)}">Remove</button></div>`).join('');
  let tab = null;
  try { [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); } catch (e) {}
  let u = null;
  try { u = tab && tab.url && new URL(tab.url); } catch (e) {}
  const b = $('add');
  if (u && /^https?:$/.test(u.protocol) && !BUILT.test(u.hostname) && !sites.some(x => x.host === u.hostname)) {
    b.hidden = false;
    b.textContent = 'Count ' + u.hostname.replace(/^www\./, '');
    b.onclick = async () => {
      const origin = u.origin;
      if (!(await chrome.permissions.request({ origins: [origin + '/*'] }))) return;
      const id = 'site-' + u.hostname;
      try { await chrome.scripting.unregisterContentScripts({ ids: [id] }); } catch (e) {}
      await chrome.scripting.registerContentScripts([{ id, matches: [origin + '/*'], js: ['watch.js'], allFrames: true, runAt: 'document_idle', persistAcrossSessions: true }]);
      const now = (await chrome.storage.local.get('sites')).sites || [];
      now.push({ host: u.hostname, origin });
      await chrome.storage.local.set({ sites: now });
      try { await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ['watch.js'] }); } catch (e) {}
      sitesDraw();
    };
  } else b.hidden = true;
}
$('sites').onclick = async e => {
  const host = e.target.dataset.rm;
  if (!host) return;
  const sites = ((await chrome.storage.local.get('sites')).sites || []).filter(x => x.host !== host);
  const gone = ((await chrome.storage.local.get('sites')).sites || []).find(x => x.host === host);
  await chrome.storage.local.set({ sites });
  try { await chrome.scripting.unregisterContentScripts({ ids: ['site-' + host] }); } catch (e) {}
  try { if (gone) await chrome.permissions.remove({ origins: [gone.origin + '/*'] }); } catch (e) {}
  sitesDraw();
};

// Channels and series the student said are or aren't in Japanese, so a wrong answer can be changed.
async function chansDraw() {
  const r = await chrome.runtime.sendMessage({ k: 'chans' });
  const ans = (r && r.ans) || {};
  const keys = Object.keys(ans).sort((a, b) => ans[b].at - ans[a].at);
  $('chans').hidden = !keys.length;
  $('chlist').innerHTML = keys.map(k => `<div class="row"><span title="${esc(ans[k].src)}">${esc(ans[k].name || k)} <span class="mute">${esc(ans[k].src)}</span></span><select data-k="${esc(k)}"><option value="1"${ans[k].ja ? ' selected' : ''}>Japanese</option><option value="0"${ans[k].ja ? '' : ' selected'}>Not Japanese</option></select></div>`).join('');
}
$('chlist').onchange = e => {
  const k = e.target.dataset.k;
  if (k) chrome.runtime.sendMessage({ k: 'answer', key: k, ja: e.target.value === '1' });
};

async function wait() {
  const r = await chrome.runtime.sendMessage({ k: 'state' });
  const el = $('wait');
  if (!r || r.error) { el.textContent = ''; return; }
  const parts = [r.words ? r.words + (r.words === 1 ? ' word' : ' words') : '', r.mins ? r.mins + ' min' : ''].filter(Boolean);
  const last = r.last ? `<p class="mute">Last added ${new Date(r.last).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}: ${esc(r.lastN)}.</p>` : '';
  const held = r.waiting ? `<p class="mute">${r.waiting} min waits for you to say whether a channel is in Japanese.</p>` : '';
  el.innerHTML = parts.length
    ? `<b>${parts.join(' and ')}</b> waiting for Tsumiage. They go in when you open the app.<br><button id="open">Open Tsumiage</button>${last}${held}`
    : `Everything is in Tsumiage.${last}${held}`;
  const b = $('open');
  if (b) b.onclick = () => chrome.tabs.create({ url: 'https://tsumiage.atljapanese.com/' });
}
sitesDraw(); chansDraw(); wait();

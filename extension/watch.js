// Tsumiage: counts the time a video plays with sound on YouTube (also Shorts, and YouTube videos embedded on other
// sites), Crunchyroll, Twitch, and sites the student adds from the toolbar button. Only Japanese video counts:
// the language comes from the site when it says (YouTube's automatic captions or audio track, Twitch's 日本語 tag,
// a "Dub" on Crunchyroll), and otherwise the student is asked once per channel or series.
// A tab in front counts as focused listening; a tab behind others counts as background listening.
// The seconds go to the background worker, which keeps them until the Tsumiage app is open.
(() => {
  if (window.__tsumiageWatch) return;
  window.__tsumiageWatch = true;
  const host = location.hostname;
  const site = /(^|\.)youtube(-nocookie)?\.com$/.test(host) ? 'yt' : /(^|\.)crunchyroll\.com$/.test(host) ? 'cr' : /(^|\.)twitch\.tv$/.test(host) ? 'tw' : 'custom';
  const H = host.replace(/^(www|m)\./, '');
  const SRC = { yt: 'YouTube', cr: 'Crunchyroll', tw: 'Twitch' }[site] || H;
  const top = window === window.top;
  // The Tsumiage app's own player logs its own time, so a YouTube video embedded there isn't counted twice.
  const APP = /^https:\/\/(tsumiage\.atljapanese\.com|jeffatljapanese\.github\.io)$/;
  try { if (location.ancestorOrigins && [...location.ancestorOrigins].some(o => APP.test(o))) return; } catch (e) {}
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(() => null); } catch (e) { return Promise.resolve(null); } };
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const dateKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const txt = el => (el && el.textContent || '').replace(/\s+/g, ' ').trim();
  let set = {}, sites = [];
  chrome.storage.local.get(['set', 'sites']).then(g => { set = g.set || {}; sites = g.sites || []; }).catch(() => {});
  chrome.storage.onChanged.addListener((c, a) => { if (a !== 'local') return; if (c.set) set = c.set.newValue || {}; if (c.sites) sites = c.sites.newValue || []; });
  const on = () => set.log !== false && (site === 'custom' ? sites.some(s => s.host === host) : set[site] !== false);

  // The video playing with sound: the biggest one, if there are several.
  function playing() {
    let best = null, area = -1;
    for (const v of document.querySelectorAll('video')) {
      if (v.paused || v.ended || v.readyState < 3 || v.muted || v.volume === 0) continue;
      const r = v.getBoundingClientRect(), a = r.width * r.height;
      if (a > area) { area = a; best = v; }
    }
    return best;
  }
  function isAd(v) {
    if (site === 'yt') { const p = v.closest('.html5-video-player'); return !!(p && p.classList.contains('ad-showing')); }
    if (site === 'tw') return !!document.querySelector('[data-a-target="video-ad-label"],[data-a-target="video-ad-countdown"]');
    return false;
  }

  // ---- what's playing: channel or series, title, language ----
  let yt = null, ytN = 0;
  if (site === 'yt') window.addEventListener('message', e => {
    if (e.source === window && e.data && e.data.from === 'tsumiage-ytpage' && e.data.type === 'info' && e.data.n === ytN) yt = e.data.info;
  });
  function meta(v) {
    if (site === 'yt') {
      document.querySelectorAll('video[data-tsumiage]').forEach(x => { if (x !== v) x.removeAttribute('data-tsumiage'); });
      if (v) v.setAttribute('data-tsumiage', '1');
      window.postMessage({ from: 'tsumiage-watch', type: 'ask', n: ++ytN }, location.origin);
      const i = yt;
      const name = (i && i.name) || txt(document.querySelector('ytd-watch-metadata ytd-channel-name a, #owner ytd-channel-name a, ytd-reel-video-renderer[is-active] ytd-channel-name a'));
      const ch = (i && i.ch) || name;
      if (!ch) return null;
      return { ch, name: name || ch, t: name || ch, lang: (i && i.lang) || '', ad: !!(i && i.ad) };
    }
    if (site === 'tw') {
      const seg = (host === 'player.twitch.tv' ? new URLSearchParams(location.search).get('channel') : location.pathname.split('/')[1]) || '';
      if (!seg || /^(videos|directory|search|settings|downloads|p|subscriptions|inventory|wallet|drops)$/i.test(seg)) {
        const n = txt(document.querySelector('[data-a-target="stream-info-card-component-title"], .channel-info-content h1'));
        return n ? { ch: n.toLowerCase(), name: n, t: n, lang: '' } : null;
      }
      const name = txt(document.querySelector('.channel-info-content h1, h1.tw-title')) || seg;
      const tags = [...document.querySelectorAll('a[href*="/directory/all/tags/"], a[href*="/directory/tags/"], .tw-tag')].map(txt);
      return { ch: seg.toLowerCase(), name, t: name, lang: tags.some(t => /^(日本語|japanese)$/i.test(t)) ? 'ja' : '' };
    }
    if (site === 'cr') {
      if (!top) return null; // the player is in a frame; the page around it says what's playing
      const a = document.querySelector('a.show-title-link, [data-t="show-title-link"], a[href*="/series/"]');
      const name = txt(a && (a.querySelector('h4') || a)) || (document.title.match(/^(?:Watch )?(.+?)(?: - | \| )/) || [])[1] || '';
      if (!name) return null;
      const m = a && (a.getAttribute('href') || '').match(/\/series\/([^/?#]+)/);
      const dub = /\((?!japanese)[a-zÀ-ɏ ]+ dub\)/i.test(document.title + ' ' + txt(document.querySelector('h1')));
      return { ch: (m && m[1]) || name.toLowerCase(), name, t: name, lang: dub ? 'other' : '' };
    }
    // A site the student added counts as Japanese. The title is the page's, without the site's name.
    const t = document.title.split(/ [-|–—] /)[0].trim() || H;
    return { ch: H, name: H, t: t.slice(0, 120), lang: 'ja' };
  }

  // ---- counting ----
  // A session is one stretch on one channel or series, in front or behind; a break over 30 minutes starts a new one.
  const sid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let last = Date.now(), cur = null, lastCount = 0, lastMeta = '';
  function tick() {
    if (!alive()) return stop();
    const now = Date.now(), dt = Math.min(now - last, 5000);
    last = now;
    if (!on()) return;
    const v = playing();
    const m = v && !isAd(v) ? meta(v) : (top && site === 'cr' ? meta(null) : null);
    // Crunchyroll's player is in a frame: this page tells the worker what's playing, so the frame's time gets its name.
    if (top && site === 'cr' && m) { const k = JSON.stringify(m); if (k !== lastMeta) { lastMeta = k; bg({ k: 'meta', meta: m }); } }
    if (!v || isAd(v) || (site !== 'cr' && !m) || (m && m.ad)) return;
    const b = document.hidden ? 1 : 0, ck = (m ? m.ch : '') + '|' + b;
    if (!cur || cur.ck !== ck || now - lastCount > 30 * 60e3 || cur.d !== dateKey(new Date(now))) {
      flush();
      cur = { ck, id: sid(), d: dateKey(new Date(now)), start: now - dt, ms: 0, m, bg: b };
    }
    if (m) cur.m = m;
    cur.ms += dt;
    lastCount = now;
    if (cur.ms >= 15000) flush();
  }
  function flush() {
    if (!cur || cur.ms < 1000 || !alive()) return;
    const m = cur.m || {}, sec = Math.round(cur.ms / 1000);
    cur.ms -= sec * 1000;
    bg({ k: 'watch', p: { sid: cur.id, d: cur.d, start: cur.start, end: Date.now(), sec, src: SRC, ch: m.ch || '', name: m.name || '', t: m.t || '', lang: m.lang || '', bg: cur.bg } });
  }
  document.addEventListener('visibilitychange', flush);
  window.addEventListener('pagehide', flush);

  // ---- asking once per channel or series ----
  let box = null;
  function ask(a) {
    if (box) { if (box.dataset.ch === a.key) return; box.remove(); }
    box = document.createElement('div');
    box.dataset.ch = a.key;
    box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647';
    const sr = box.attachShadow({ mode: 'open' });
    sr.innerHTML = `<style>
      .p{font:14px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;background:#1d2238;color:#fbf7f1;border-radius:14px;padding:12px 14px;max-width:290px;box-shadow:0 6px 24px rgba(0,0,0,.35)}
      b{font-weight:600}.n{display:block;font-size:12px;color:#c9c4d6;margin-top:4px}
      .r{display:flex;gap:8px;margin-top:10px}button{font:600 13px system-ui,sans-serif;border-radius:8px;border:0;padding:7px 14px;cursor:pointer;background:#2f3655;color:#fbf7f1}
      button.y{background:#e0705c;color:#fff}.x{margin-left:auto;background:none;padding:7px 6px;color:#c9c4d6}</style>
      <div class="p" role="dialog" aria-label="Tsumiage"><b></b><span class="n">Tsumiage counts time only for Japanese video. It asks once.</span>
      <div class="r"><button class="y" data-a="1">Yes</button><button data-a="0">No</button><button class="x" data-a="" aria-label="Ask me later">✕</button></div></div>`;
    sr.querySelector('b').textContent = `Is ${a.name || 'this'} in Japanese?`;
    sr.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.a !== '') bg({ k: 'answer', key: a.key, ja: t.dataset.a === '1' });
      box.remove(); box = null;
    });
    (document.body || document.documentElement).append(box);
  }
  chrome.runtime.onMessage.addListener(m => { if (m && m.k === 'ask' && m.key) ask(m); });

  const timer = setInterval(tick, 1000);
  function stop() { clearInterval(timer); if (box) box.remove(); }
})();

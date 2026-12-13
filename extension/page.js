// Tsumiage for Netflix: the part that runs inside the Netflix page, where Netflix's own player can be read.
// It answers the extension's questions (which video, which subtitle track, where the subtitle file is) and
// pauses or plays the video when asked. Messages go both ways as JSON text on document events.
(() => {
  if (window.__tsumiagePage) return;
  window.__tsumiagePage = true;

  const api = () => { try { return window.netflix.appContext.state.playerApp.getAPI(); } catch (e) { return null; } };
  const state = () => { try { return window.netflix.appContext.state.playerApp.getState(); } catch (e) { return null; } };

  function sessionIds() {
    try { return api().videoPlayer.getAllPlayerSessionIds() || []; } catch (e) { return []; }
  }
  function player() {
    const ids = sessionIds();
    if (!ids.length) return null;
    try { return api().videoPlayer.getVideoPlayerBySessionId(ids[ids.length - 1]); } catch (e) { return null; }
  }
  const call = (o, name, ...a) => { try { return o && typeof o[name] === 'function' ? o[name](...a) : undefined; } catch (e) { return undefined; } };

  // Subtitle file addresses live somewhere in the player's state as objects shaped like
  // {type:'timedtext', trackId, urls:[{url}]}. The exact path changes between Netflix releases,
  // so this looks for that shape instead of following a fixed path.
  function subUrls() {
    const out = {};
    const ids = sessionIds();
    const s = state();
    let root = null;
    try { root = s.videoPlayer.cadmiumPlayerRepository.playersById[ids[ids.length - 1]]; } catch (e) {}
    if (!root) { try { root = s.videoPlayer; } catch (e) {} }
    if (!root) return out;
    const seen = new WeakSet(), stack = [[root, 0]];
    let steps = 0;
    while (stack.length && steps++ < 200000) {
      const [n, d] = stack.pop();
      if (!n || typeof n !== 'object' || d > 22 || seen.has(n)) continue;
      seen.add(n);
      if (n instanceof ArrayBuffer || ArrayBuffer.isView(n) || n instanceof Node || n === window) continue;
      try {
        if (n.type === 'timedtext' && typeof n.trackId === 'string' && Array.isArray(n.urls) && n.urls[0] && typeof n.urls[0].url === 'string' && !out[n.trackId]) out[n.trackId] = n.urls[0].url;
      } catch (e) {}
      let ks;
      try { ks = Array.isArray(n) ? n : Object.keys(n).map(k => { try { return n[k]; } catch (e) { return null; } }); } catch (e) { continue; }
      for (const v of ks) if (v && typeof v === 'object') stack.push([v, d + 1]);
    }
    return out;
  }

  const track = t => t && {
    id: String(t.trackId || ''), lang: String(t.bcp47 || '').toLowerCase(), name: String(t.displayName || ''),
    image: !!t.isImageBased, none: !!t.isNoneTrack, forced: !!t.isForcedNarrative, cc: t.rawTrackType === 'CLOSEDCAPTIONS'
  };

  function info() {
    const p = player();
    const movie = call(p, 'getMovieId');
    if (!p || !movie) return { ok: false };
    const vid = document.querySelector('video');
    const ms = call(p, 'getCurrentTime');
    const md = call(call(api(), 'getVideoMetadataByVideoId', movie), 'getCurrentVideo');
    let title = call(md, 'getTitle'), ep = '';
    if (call(md, 'isEpisodic') === true) {
      let sn = '';
      try { sn = md.getSeason()._season.seq; } catch (e) {}
      const en = call(md, 'getEpisodeNumber');
      if (sn !== '' && en != null) ep = 'S' + sn + 'E' + en;
      const et = call(md, 'getEpisodeTitle');
      if (et) ep += (ep ? ' ' : '') + et;
    }
    const at = call(p, 'getAudioTrack');
    return {
      ok: true, movie: String(movie), title: typeof title === 'string' ? title : '', ep,
      audio: at && at.bcp47 ? String(at.bcp47).toLowerCase() : '',
      sub: track(call(p, 'getTimedTextTrack')),
      // Netflix's time and the video element's time, read together, so the extension can line them up.
      offset: typeof ms === 'number' && vid ? ms / 1000 - vid.currentTime : 0
    };
  }

  const reply = (id, o) => document.dispatchEvent(new CustomEvent('tsumiage:reply', { detail: JSON.stringify(Object.assign({ id }, o)) }));

  document.addEventListener('tsumiage:ask', async e => {
    let m;
    try { m = JSON.parse(e.detail); } catch (x) { return; }
    if (!m || typeof m !== 'object') return;
    try {
      if (m.q === 'info') return reply(m.id, info());
      if (m.q === 'sub') {
        // Wait up to 10 seconds for Netflix to load the subtitle file's address, then fetch it the way the player does.
        let url = '';
        for (let i = 0; i < 20 && !url; i++) {
          url = subUrls()[m.track] || '';
          if (!url) await new Promise(r => setTimeout(r, 500));
        }
        if (!url) return reply(m.id, { error: 'no-url' });
        try {
          const r = await fetch(url);
          if (!r.ok) return reply(m.id, { error: 'http-' + r.status, url });
          return reply(m.id, { text: await r.text(), url });
        } catch (x) {
          return reply(m.id, { error: 'fetch', url });
        }
      }
      if (m.q === 'pause' || m.q === 'play') {
        const p = player();
        if (p && typeof p[m.q] === 'function') p[m.q]();
        else { const v = document.querySelector('video'); if (v) m.q === 'pause' ? v.pause() : v.play(); }
        return reply(m.id, { ok: true });
      }
      if (m.q === 'seek') {
        const p = player();
        if (p && typeof p.seek === 'function') p.seek(Math.max(0, Math.round(+m.ms || 0)));
        return reply(m.id, { ok: !!p });
      }
    } catch (x) {
      reply(m.id, { error: String(x && x.message || x) });
    }
  });
})();

// Tsumiage: runs in YouTube's own page (YouTube watch pages, Shorts and embedded players). It reads YouTube's player
// for the video's channel, title and spoken language (from YouTube's automatic captions or the audio track picked),
// and answers watch.js when asked. It sends nothing anywhere else.
(() => {
  if (window.__tsumiageYt) return;
  window.__tsumiageYt = true;
  const lang = s => String(s || '').toLowerCase().split(/[-_.]/)[0];
  function info() {
    const v = document.querySelector('video[data-tsumiage]');
    const p = (v && v.closest('.html5-video-player')) || document.getElementById('shorts-player') || document.getElementById('movie_player');
    if (!p || typeof p.getPlayerResponse !== 'function') return null;
    let r = null;
    try { r = p.getPlayerResponse(); } catch (e) {}
    if (!r || !r.videoDetails) return null;
    const d = r.videoDetails, cap = (r.captions && r.captions.playerCaptionsTracklistRenderer) || {};
    const asr = (cap.captionTracks || []).find(t => t.kind === 'asr');
    // A video with more than one audio track: the one playing now says the language.
    let audio = '';
    try {
      if ((cap.audioTracks || []).length > 1 && typeof p.getAudioTrack === 'function') {
        const a = p.getAudioTrack();
        audio = lang(a && (a.id || (a.captionTrack && a.captionTrack.languageCode)));
      }
    } catch (e) {}
    return {
      vid: String(d.videoId || ''), ch: String(d.channelId || ''), name: String(d.author || ''), title: String(d.title || ''),
      live: !!d.isLiveContent, lang: audio || (asr ? lang(asr.languageCode) : ''), ad: p.classList.contains('ad-showing')
    };
  }
  window.addEventListener('message', e => {
    if (e.source !== window || !e.data || e.data.from !== 'tsumiage-watch' || e.data.type !== 'ask') return;
    window.postMessage({ from: 'tsumiage-ytpage', type: 'info', n: e.data.n, info: info() }, location.origin);
  });
})();

// Tsumiage extension: runs inside the YouTube player when that player sits in the Tsumiage app (and nowhere else).
// YouTube doesn't let other sites read a video's captions, but the player downloads them itself when captions are on.
// This keeps a copy of each Japanese caption file the player downloads and hands it to the Tsumiage page, which shows
// the lines as tappable text. When the app asks, it also hides YouTube's own caption box so the line isn't shown twice.
// Messages go only to the Tsumiage page that holds this player, and only that page can switch the caption box.
(() => {
  if (window.__tsumiageYT) return;
  window.__tsumiageYT = true;
  if (window.top === window) return;
  const APPS = ['https://tsumiage.atljapanese.com', 'https://jeffatljapanese.github.io'];
  let app = '';
  try { const a = location.ancestorOrigins; if (a && a.length) app = a[0]; } catch (e) {}
  if (!app) { try { app = new URL(document.referrer).origin; } catch (e) {} }
  if (!APPS.includes(app)) return;

  const post = o => { try { window.parent.postMessage(Object.assign({ from: 'tsumiage-yt' }, o), app); } catch (e) {} };

  // ---- Caption files: YouTube's json3, its XML formats (srv1, srv3) and WebVTT ----
  const clean = s => String(s || '').replace(/​/g, '').replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{2,}/g, '\n').trim();
  function fromJson3(j) {
    const out = [];
    const ev = (j && Array.isArray(j.events) ? j.events : []).filter(e => Array.isArray(e.segs));
    for (const e of ev) {
      const t = clean(e.segs.map(s => s && s.utf8 || '').join(''));
      const s = (+e.tStartMs || 0) / 1000, d = (+e.dDurationMs || 0) / 1000;
      if (t && d > 0) out.push({ s, e: s + d, t });
    }
    return out;
  }
  function fromXml(txt) {
    const out = [];
    let doc;
    try { doc = new DOMParser().parseFromString(txt, 'text/xml'); } catch (e) { return out; }
    // srv3: <p t="ms" d="ms">; srv1: <text start="s" dur="s">
    for (const p of doc.querySelectorAll('p[t]')) {
      const s = (+p.getAttribute('t') || 0) / 1000, d = (+p.getAttribute('d') || 0) / 1000, t = clean(p.textContent);
      if (t && d > 0) out.push({ s, e: s + d, t });
    }
    if (!out.length) for (const x of doc.querySelectorAll('text[start]')) {
      const s = +x.getAttribute('start') || 0, d = +x.getAttribute('dur') || 0;
      const t = clean(new DOMParser().parseFromString('<b>' + x.textContent + '</b>', 'text/html').body.textContent);
      if (t && d > 0) out.push({ s, e: s + d, t });
    }
    return out;
  }
  const vttTime = s => { const m = String(s).trim().match(/^(?:(\d+):)?(\d+):(\d+)[.,](\d+)/); return m ? (+m[1] || 0) * 3600 + (+m[2]) * 60 + (+m[3]) + +('0.' + m[4]) : NaN; };
  function fromVtt(txt) {
    const out = [];
    for (const b of txt.replace(/\r/g, '').split(/\n\s*\n/)) {
      const L = b.split('\n'), i = L.findIndex(l => l.includes('-->'));
      if (i < 0) continue;
      const [a, z] = L[i].split('-->'), s = vttTime(a), e = vttTime(z);
      const t = clean(L.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' '));
      if (t && s < e) out.push({ s, e, t });
    }
    return out;
  }
  function parse(txt) {
    txt = String(txt || '').replace(/^﻿/, '').trim();
    if (!txt) return [];
    let c = [];
    if (txt[0] === '{') { try { c = fromJson3(JSON.parse(txt)); } catch (e) {} }
    else if (txt[0] === '<') c = fromXml(txt);
    else if (/^WEBVTT/.test(txt)) c = fromVtt(txt);
    c.sort((p, q) => p.s - q.s);
    // Auto captions roll: each line stays up until the next one starts, so a line ends where the next begins.
    for (let i = 0; i < c.length - 1; i++) if (c[i].e > c[i + 1].s && c[i + 1].s > c[i].s) c[i].e = c[i + 1].s;
    return c.slice(0, 20000);
  }

  function take(url, body) {
    let u;
    try { u = new URL(url, location.href); } catch (e) { return; }
    if (!/\/api\/timedtext$/.test(u.pathname)) return;
    const q = u.searchParams, v = q.get('v') || '', lang = (q.get('lang') || '').toLowerCase();
    if (!/^[A-Za-z0-9_-]{11}$/.test(v) || !lang) return;
    if (body && typeof body !== 'string') { try { body = new TextDecoder().decode(body); } catch (e) { return; } }
    const cues = parse(body);
    if (cues.length) post({ type: 'subs', v, lang, kind: q.get('kind') || '', tl: q.get('tlang') || '', cues });
  }
  const isCap = u => { try { return /\/api\/timedtext/.test(String(u)); } catch (e) { return false; } };

  const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { try { this.__tsU = String(u); } catch (e) {} return XO.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function () {
    if (this.__tsU && isCap(this.__tsU)) {
      const x = this, u = this.__tsU;
      x.addEventListener('load', () => { try { if (x.status < 300) take(u, x.responseType === '' || x.responseType === 'text' ? x.responseText : x.response); } catch (e) {} });
    }
    return XS.apply(this, arguments);
  };
  const F = window.fetch;
  if (F) window.fetch = function (i) {
    const p = F.apply(this, arguments);
    try {
      const u = typeof i === 'string' ? i : i && i.url || '';
      if (isCap(u)) p.then(r => r.ok ? r.clone().text() : '').then(t => take(u, t)).catch(() => {});
    } catch (e) {}
    return p;
  };

  // ---- YouTube's own caption box, hidden while the app shows its line ----
  let css = null;
  function hide(on) {
    if (on && !css) {
      css = document.createElement('style');
      css.textContent = '.ytp-caption-window-container,.caption-window{display:none!important}';
      (document.head || document.documentElement).append(css);
    } else if (!on && css) { css.remove(); css = null; }
  }
  window.addEventListener('message', e => {
    if (e.source !== window.parent || e.origin !== app) return;
    const m = e.data;
    if (!m || m.from !== 'tsumiage-app') return;
    if (m.type === 'cc') hide(!!m.hide);
    else if (m.type === 'ping') post({ type: 'hello' });
  });
  post({ type: 'hello' });
  document.addEventListener('DOMContentLoaded', () => post({ type: 'hello' }));
})();

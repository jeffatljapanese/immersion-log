// Tsumiage for Netflix: shows Japanese subtitles you can tap, looks words up in the same dictionary as the
// Tsumiage app, saves them for your cards, and counts the time you watch with Japanese audio.
// page.js (in the page) reads Netflix's player; background.js keeps what you save until Tsumiage is open.
(() => {
  if (window.__tsumiageNF) return;
  window.__tsumiageNF = true;

  // ---------- settings ----------
  const S = { look: true, log: true, furi: true, pause: true };
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(() => ({ error: 'gone' })); } catch (e) { return Promise.resolve({ error: 'gone' }); } };
  chrome.storage.local.get('set').then(g => { Object.assign(S, g.set || {}); V.shown = null; });
  chrome.storage.onChanged.addListener((c, area) => {
    if (area === 'local' && c.set) { Object.assign(S, c.set.newValue || {}); V.shown = null; if (!S.look) closePop(); }
  });

  // ---------- talking to page.js ----------
  let rid = 0;
  const waits = new Map();
  document.addEventListener('tsumiage:reply', e => {
    let m;
    try { m = JSON.parse(e.detail); } catch (x) { return; }
    const w = m && waits.get(m.id);
    if (w) { waits.delete(m.id); w(m); }
  });
  function ask(q, extra, ms = 4000) {
    return new Promise(ok => {
      const id = ++rid;
      waits.set(id, ok);
      setTimeout(() => { if (waits.delete(id)) ok({ error: 'timeout' }); }, ms);
      document.dispatchEvent(new CustomEvent('tsumiage:ask', { detail: JSON.stringify(Object.assign({ id, q }, extra || {})) }));
    });
  }

  // ---------- subtitle files (TTML / IMSC, the format Netflix sends) ----------
  const JA = /[぀-ヿ㐀-鿿豈-﫿々〆ヶー]/;
  const JP = '぀-ヿ㐀-鿿豈-﫿々〆ヶー、。！？「」『』…・（）';
  const tight = s => s.replace(new RegExp('([' + JP + '])\\s+(?=[' + JP + '])', 'g'), '$1');
  function parseTTML(text) {
    const doc = new DOMParser().parseFromString(text, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) return [];
    const tt = doc.documentElement;
    const A = (el, name) => { for (const a of el.attributes) if (a.localName === name) return a.value; return null; };
    let fr = +A(tt, 'frameRate') || 30;
    const fm = A(tt, 'frameRateMultiplier');
    if (fm) { const [a, b] = fm.trim().split(/\s+/).map(Number); if (a && b) fr = fr * a / b; }
    const tick = +A(tt, 'tickRate') || (A(tt, 'frameRate') ? fr * (+A(tt, 'subFrameRate') || 1) : 1);
    const tm = s => {
      if (!s) return null;
      s = s.trim();
      let m = s.match(/^([\d.]+)(h|ms|m|s|f|t)$/);
      if (m) { const v = +m[1]; return { h: v * 3600, m: v * 60, s: v, ms: v / 1000, f: v / fr, t: v / tick }[m[2]]; }
      m = s.match(/^(\d+):(\d\d):(\d\d)(\.\d+)?$/);
      if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +m[4] : 0);
      m = s.match(/^(\d+):(\d\d):(\d\d):(\d+)(\.\d+)?$/);
      if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / fr;
      return null;
    };
    const styles = {};
    for (const s of doc.getElementsByTagNameNS('*', 'style')) { const id = A(s, 'id'); if (id) styles[id] = s; }
    // A style value set on the element itself or on a style it refers to (styles can refer to other styles).
    const sty = (el, name, depth = 0) => {
      const v = A(el, name);
      if (v != null) return v;
      const ref = depth < 8 && A(el, 'style');
      if (ref) for (const id of ref.trim().split(/\s+/)) { const s = styles[id]; const x = s && sty(s, name, depth + 1); if (x != null) return x; }
      return null;
    };
    const rubyOf = el => sty(el, 'ruby');
    function walk(el, lines) {
      for (const n of el.childNodes) {
        const line = lines[lines.length - 1];
        if (n.nodeType === 3) { if (n.nodeValue) line.push({ b: n.nodeValue.replace(/\s+/g, ' ') }); continue; }
        if (n.nodeType !== 1) continue;
        const ln = n.localName;
        if (ln === 'br') { lines.push([]); continue; }
        const ru = ln === 'span' ? rubyOf(n) : null;
        if (ru === 'container') {
          let b = '', r = '';
          for (const d of n.getElementsByTagNameNS('*', 'span')) {
            const k = rubyOf(d);
            if (k === 'base') b += d.textContent;
            else if (k === 'text') r += d.textContent;
          }
          if (!b) b = n.textContent.replace(r, '');
          line.push({ b: b.replace(/\s+/g, ''), r: r.replace(/\s+/g, '') });
        } else if (ru === 'text') {
          const last = line[line.length - 1];
          if (last) last.r = (last.r || '') + n.textContent.replace(/\s+/g, '');
        } else if (ru === 'delimiter') {
          continue;
        } else walk(n, lines);
      }
    }
    const cues = [];
    for (const p of doc.getElementsByTagNameNS('*', 'p')) {
      let off = 0;
      for (let a = p.parentElement; a && a !== tt; a = a.parentElement) { const x = tm(A(a, 'begin')); if (x != null) off += x; }
      const b = tm(A(p, 'begin')), d = tm(A(p, 'dur'));
      let e = tm(A(p, 'end'));
      if (b == null) continue;
      if (e == null && d != null) e = b + d;
      if (e == null || e <= b) continue;
      const raw = [[]];
      walk(p, raw);
      const lines = raw.map(l => {
        const out = [];
        for (const s of l) {
          const prev = out[out.length - 1];
          if (!s.r && prev && !prev.r) prev.b += s.b; else out.push(Object.assign({}, s));
        }
        out.forEach(s => { if (!s.r) s.b = tight(s.b); });
        if (out.length) { out[0].b = out[0].b.replace(/^\s+/, ''); const z = out[out.length - 1]; z.b = z.b.replace(/\s+$/, ''); }
        return out.filter(s => s.b);
      }).filter(l => l.length);
      const plain = lines.map(l => l.map(s => s.b).join('')).join('\n');
      if (plain.trim()) cues.push({ b: b + off, e: e + off, lines, plain });
    }
    cues.sort((x, y) => x.b - y.b);
    return cues;
  }

  // When Netflix's player can't be read, mirror the subtitles Netflix draws on screen instead.
  // Small text in the same box is furigana, so it's left out.
  function domCue() {
    const box = document.querySelector('.player-timedtext');
    if (!box) return null;
    const spans = [...box.querySelectorAll('span')].filter(s => !s.querySelector('span') && s.textContent.trim());
    if (!spans.length) return null;
    const size = s => parseFloat(getComputedStyle(s).fontSize) || 0;
    const big = Math.max(...spans.map(size));
    const small = new Set(spans.filter(s => size(s) < big * 0.62));
    const lines = [];
    for (const c of (box.querySelectorAll('.player-timedtext-text-container').length ? box.querySelectorAll('.player-timedtext-text-container') : [box])) {
      let cur = '';
      const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      while (w.nextNode()) {
        const n = w.currentNode;
        if (n.nodeType === 1) { if (n.localName === 'br') { lines.push(cur); cur = ''; } continue; }
        if (small.has(n.parentElement) || n.parentElement.closest('rt,rp')) continue;
        cur += n.nodeValue;
      }
      lines.push(cur);
    }
    const ls = lines.map(l => tight(l.replace(/\s+/g, ' ').trim())).filter(Boolean);
    if (!ls.length) return null;
    const plain = ls.join('\n');
    return JA.test(plain) ? { lines: ls.map(l => [{ b: l }]), plain, dom: true } : null;
  }

  // ---------- state ----------
  const V = {
    key: '', mode: 'off', cues: [], offset: 0, title: '', ep: '', audio: '', act: [], shown: null,
    sec: 0, total: 0, words: 0, wePaused: false, note: '', noteT: 0, moveT: 0, apiMiss: 0
  };
  const dateKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const onWatch = () => /^\/watch\//.test(location.pathname);
  const video = () => document.querySelector('video');
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const note = t => { V.note = t; V.noteT = Date.now(); pillDraw(); };

  // ---------- overlay ----------
  const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.box{position:fixed;left:50%;transform:translateX(-50%);bottom:var(--lift,9vh);max-width:min(92vw,1400px);text-align:center;pointer-events:auto;
  font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic","Meiryo",sans-serif;font-weight:600;
  font-size:clamp(20px,3.1vw,46px);line-height:1.5;color:#fff;transition:bottom .2s;
  text-shadow:0 0 3px #000,0 0 3px #000,0 2px 4px #000,0 0 1px #000}
.box[hidden],.pill[hidden],.pop[hidden]{display:none}
.ln{white-space:pre-wrap}
.cue+.cue{margin-top:.25em}
.c{cursor:pointer;border-radius:.12em}
.c:hover{background:rgba(255,255,255,.18)}
.c.hl{background:rgba(242,166,90,.55)}
rt{font-size:.48em;font-weight:500;opacity:.92}
.pill{position:fixed;top:14px;left:50%;transform:translateX(-50%);pointer-events:none;font:500 13px/1.2 system-ui,sans-serif;
  color:#f3f0ea;background:rgba(20,20,28,.78);padding:6px 12px;border-radius:999px;transition:opacity .4s}
.pill b{font-family:"Noto Sans JP","Hiragino Sans",sans-serif;margin-right:6px;color:#f7c873}
.pop{position:fixed;width:min(420px,calc(100vw - 16px));max-height:60vh;overflow:auto;pointer-events:auto;
  font:15px/1.45 system-ui,"Noto Sans JP","Hiragino Sans",sans-serif;color:#f3f0ea;background:rgba(24,24,32,.97);
  border:1px solid rgba(255,255,255,.14);border-radius:12px;box-shadow:0 10px 32px rgba(0,0,0,.55);padding:10px 12px 8px}
.x{position:absolute;top:4px;right:6px;background:none;border:0;color:#bbb;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}
.e+.e{border-top:1px solid rgba(255,255,255,.1);margin-top:8px;padding-top:8px}
.h{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding-right:26px}
.w{font-size:24px;font-weight:700}
.r{color:#d8cfc2}
.com{font-size:11px;color:#9fd6a5;border:1px solid #4e7d53;border-radius:6px;padding:0 5px}
.btns{margin-left:auto;display:flex;gap:6px}
button.b{font:600 13px system-ui,sans-serif;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#f3f0ea;padding:5px 10px;cursor:pointer}
button.b.prim{background:#f2a65a;border-color:#f2a65a;color:#1c1408}
button.b:disabled{opacity:.7;cursor:default}
.why{font-size:12px;color:#b9b2a8;margin-top:2px}
ol{margin:4px 0 0;padding-left:20px}
li{margin:2px 0}
i.p{color:#b9b2a8;font-size:12px}
em{color:#b9b2a8;font-size:12px}
.f{font-size:11px;color:#8d877f;margin-top:8px;text-align:right}
.msg{color:#d8cfc2}
`;
  const host = document.createElement('div');
  host.id = 'tsumiage-nf';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>${CSS}</style><div class="box" hidden lang="ja"></div><div class="pill" hidden></div><div class="pop" hidden lang="ja" role="dialog" aria-label="Dictionary"></div>`;
  const box = root.querySelector('.box'), pill = root.querySelector('.pill'), pop = root.querySelector('.pop');
  const hide = document.createElement('style');
  hide.textContent = '.player-timedtext{opacity:0!important}';
  function place() {
    const p = document.fullscreenElement || document.body;
    if (p && host.parentNode !== p) p.append(host);
  }
  document.addEventListener('fullscreenchange', place);
  // Keep taps on the subtitles and the popup from also pausing or playing the video.
  for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchend', 'contextmenu'])
    for (const el of [box, pop]) el.addEventListener(t, e => e.stopPropagation());

  function setHide(on) {
    if (on && !hide.isConnected) (document.head || document.documentElement).append(hide);
    if (!on && hide.isConnected) hide.remove();
  }

  function draw(act) {
    const k = act.map(c => c.plain).join('\u0001') + '|' + S.furi;
    if (k === V.shown) return;
    V.shown = k;
    V.act = act;
    if (!act.length) { box.hidden = true; box.innerHTML = ''; return; }
    const seen = new Set();
    box.innerHTML = act.map((c, ci) => {
      if (seen.has(c.plain)) return '';
      seen.add(c.plain);
      let i = 0;
      const ch = s => [...s].map(x => { const h = x === '\n' ? x : `<span class="c" data-c="${ci}" data-i="${i}">${esc(x)}</span>`; i += x.length; return h; }).join('');
      return `<div class="cue">` + c.lines.map((l, li) => {
        const html = l.map(s => s.r && S.furi ? `<ruby>${ch(s.b)}<rt>${esc(s.r)}</rt></ruby>` : ch(s.b)).join('');
        if (li < c.lines.length - 1) i += 1;
        return `<div class="ln">${html}</div>`;
      }).join('') + `</div>`;
    }).join('');
    box.hidden = false;
  }

  function pillDraw() {
    const now = Date.now();
    const noteOn = V.note && now - V.noteT < 7000;
    const counting = S.log && V.total >= 60;
    const show = noteOn || (onWatch() && (now - V.moveT < 3000 || !pop.hidden) && (counting || V.words));
    if (!show) { pill.hidden = true; return; }
    const parts = [];
    if (noteOn) parts.push(esc(V.note));
    else {
      if (counting) parts.push(Math.floor(V.total / 60) + ' min');
      if (V.words) parts.push(V.words + (V.words === 1 ? ' word' : ' words'));
    }
    pill.innerHTML = `<b>積</b>${parts.join(' · ')}`;
    pill.hidden = false;
  }

  // ---------- lookups ----------
  const sentenceOf = c => tight(c.plain.replace(/\n+/g, ' ')).slice(0, 200);
  let lookT = 0;
  async function look(span, paused) {
    const cue = V.act[+span.dataset.c];
    if (!cue) return;
    const i = +span.dataset.i;
    const txt = cue.plain.slice(i);
    if (!JA.test(txt[0] || '')) return;
    const my = ++lookT;
    let res = null;
    try { res = await dLookup(txt); } catch (e) { note("The dictionary couldn't load. Check your connection."); return; }
    if (my !== lookT) return;
    if (!res) { closePop(false); return; }
    root.querySelectorAll('.c.hl').forEach(x => x.classList.remove('hl'));
    root.querySelectorAll(`.c[data-c="${span.dataset.c}"]`).forEach(x => { const k = +x.dataset.i; if (k >= i && k < i + res.len) x.classList.add('hl'); });
    if (paused && S.pause) {
      const v = video();
      if (v && !v.paused) { V.wePaused = true; ask('pause'); }
    }
    showPop(res, span, { s: sentenceOf(cue), f: cue.plain.slice(i, i + res.len) });
  }

  function showPop(res, span, ctx) {
    const views = res.items.map(it => Object.assign(dView(it), { why: it.why, sv: it.sv }));
    pop.innerHTML = `<button type="button" class="x" aria-label="Close">×</button>` + views.map((v, n) => `<div class="e">
      <div class="h"><b class="w">${esc(v.w)}</b>${v.r !== v.w ? `<span class="r">${esc(v.r)}</span>` : ''}${v.com ? '<span class="com">common</span>' : ''}
        <span class="btns"><button type="button" class="b" data-say="${esc(v.r)}" aria-label="Say it">▶</button><button type="button" class="b prim" data-add="${n}">+ Add</button></span></div>
      ${v.why && v.why.length ? `<div class="why">${esc(v.why.join(' · '))}${v.sv ? ' · with する' : ''}</div>` : v.sv ? '<div class="why">with する</div>' : ''}
      <ol>${v.senses.slice(0, 5).map(s => { const pt = dPosTxt(s[0]), mt = s[1].split(',').map(x => DMISC[x]).filter(Boolean).join(', '); return `<li>${pt ? `<i class="p">${esc(pt)}</i> ` : ''}${esc(s[2])}${mt ? ` <em>${esc(mt)}</em>` : ''}</li>`; }).join('')}</ol>
      ${v.alt.length ? `<div class="why">Also ${esc(v.alt.join('、'))}</div>` : ''}</div>`).join('') + `<div class="f">JMdict, CC BY-SA 4.0</div>`;
    pop.hidden = false;
    // Show whether each word is already saved or in the student's cards.
    views.forEach((v, n) => bg({ k: 'word', w: v.w, r: v.r }).then(r => label(pop.querySelector(`[data-add="${n}"]`), r && r.status)));
    // Above the subtitles, lined up with the word.
    const sr = span.getBoundingClientRect(), br = box.getBoundingClientRect(), W = innerWidth;
    const w = Math.min(420, W - 16);
    pop.style.left = Math.max(8, Math.min(W - w - 8, sr.left - 24)) + 'px';
    pop.style.top = '';
    pop.style.bottom = Math.max(8, innerHeight - br.top + 10) + 'px';
    pop.style.maxHeight = Math.max(160, br.top - 30) + 'px';
    pop.scrollTop = 0;
    pop.onclick = e => {
      if (e.target.closest('.x')) return closePop(true);
      const s = e.target.closest('[data-say]');
      if (s) return say(s.dataset.say);
      const a = e.target.closest('[data-add]');
      if (a && !a.disabled) {
        const v = views[+a.dataset.add];
        a.disabled = true;
        const src = V.title ? V.title + (V.ep ? ' ' + V.ep : '') : 'Netflix';
        bg({ k: 'addWord', word: { w: v.w, r: v.r, m: dMeaning(v), s: ctx.s, f: ctx.f, src, seq: v.seq } }).then(r => {
          if (r && r.status === 'saved') V.words++;
          label(a, r && r.status || 'error');
          pillDraw();
        });
      }
    };
    pillDraw();
  }
  function label(a, st) {
    if (!a) return;
    if (st === 'cards') { a.textContent = 'In your cards'; a.disabled = true; a.classList.remove('prim'); }
    else if (st === 'saved') { a.textContent = 'Saved'; a.disabled = true; a.classList.remove('prim'); a.title = 'It goes to your cards next time Tsumiage is open.'; }
    else if (st === 'error') { a.textContent = 'Try again'; a.disabled = false; }
  }
  function closePop(resume) {
    lookT++;
    if (!pop.hidden) { pop.hidden = true; pop.innerHTML = ''; }
    root.querySelectorAll('.c.hl').forEach(x => x.classList.remove('hl'));
    if (resume !== false && V.wePaused) { const v = video(); if (v && v.paused) ask('play'); }
    V.wePaused = false;
  }
  function say(t) {
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .9; speechSynthesis.speak(u); } catch (e) {}
  }

  box.addEventListener('click', e => {
    if (e.button !== 0) return;
    const sp = e.target.closest('.c');
    if (sp) look(sp, true);
  });
  // On a computer, holding Shift while pointing looks words up without pausing.
  let hovT = 0;
  box.addEventListener('mousemove', e => {
    if (!e.shiftKey) return;
    const now = Date.now();
    if (now - hovT < 120) return;
    hovT = now;
    const sp = e.target.closest('.c');
    if (sp) look(sp, false);
  });
  // With the popup open, a tap anywhere else only closes it (and plays the video again if the tap paused it).
  let swallow = false;
  const inside = e => e.composedPath().includes(host);
  for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
    window.addEventListener(t, e => {
      if (t === 'pointerdown') swallow = !pop.hidden && !inside(e);
      if (!swallow) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (t === 'click') { swallow = false; closePop(true); }
    }, true);
  }
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !pop.hidden) { e.stopImmediatePropagation(); e.preventDefault(); closePop(true); }
  }, true);
  document.addEventListener('mousemove', () => { V.moveT = Date.now(); });
  document.addEventListener('play', e => { if (e.target.localName === 'video' && !pop.hidden && !V.wePaused) closePop(false); }, true);

  // ---------- following the video ----------
  async function loadTrack(info, key) {
    const sub = info.sub;
    V.cues = [];
    if (!sub || sub.none || !/^ja\b/.test(sub.lang)) { V.mode = 'off'; return; }
    if (sub.image) {
      V.mode = 'off';
      note("These Japanese subtitles are pictures, so they can't be tapped.");
      return;
    }
    V.mode = 'loading';
    const r = await ask('sub', { track: sub.id }, 15000);
    if (V.key !== key) return;
    let text = r.text;
    if (!text && r.url) { const b = await bg({ k: 'fetchSub', url: r.url }); text = b && b.text; }
    if (V.key !== key) return;
    const cues = text ? parseTTML(text) : [];
    if (cues.length) { V.cues = cues; V.mode = 'ttml'; }
    else V.mode = 'dom';
  }

  async function poll() {
    if (!alive()) return stop();
    if (!onWatch()) { if (V.key) { flush(); V.key = ''; V.mode = 'off'; V.total = 0; V.words = 0; } return; }
    place();
    const info = await ask('info');
    if (!info.ok) {
      // Netflix's player isn't ready yet, or it changed in a way this extension doesn't know. Fall back to what's on screen.
      if (++V.apiMiss > 8 && V.mode !== 'dom') { V.mode = 'dom'; V.key = 'dom'; }
      return;
    }
    V.apiMiss = 0;
    if (Number.isFinite(info.offset) && Math.abs(info.offset) < 86400) V.offset = info.offset;
    V.audio = info.audio || '';
    const key = info.movie + '|' + (info.sub ? info.sub.id : '');
    if (info.movie !== (V.key || '').split('|')[0]) { flush(); V.total = 0; V.words = 0; }
    V.title = info.title || V.title;
    V.ep = info.ep || '';
    if (key !== V.key) { V.key = key; V.shown = null; loadTrack(info, key); }
  }

  function tick() {
    if (!alive()) return stop();
    const v = video();
    let act = [];
    if (onWatch() && S.look && v) {
      if (V.mode === 'ttml') {
        const t = v.currentTime + V.offset;
        act = V.cues.filter(c => c.b <= t && t < c.e);
      } else if (V.mode === 'dom') {
        const c = domCue();
        if (c) act = [c];
      }
    }
    const ours = onWatch() && S.look && (V.mode === 'ttml' || (V.mode === 'dom' && act.length));
    setHide(ours);
    if (!pop.hidden && !act.length && v && v.paused) return;
    draw(ours ? act : []);
    if (!ours && !pop.hidden) closePop(false);
    const lift = Date.now() - V.moveT < 2500 || (v && v.paused);
    box.style.setProperty('--lift', lift ? '17vh' : '9vh');
  }

  // ---------- watch time ----------
  // Counts seconds while the video plays in a visible tab with Japanese audio (or, if the audio language
  // can't be read, with Japanese subtitles on). Saved every 30 seconds and when you leave.
  function counting() {
    const v = video();
    if (!S.log || !onWatch() || !v || v.paused || v.ended || v.readyState < 3 || document.hidden) return false;
    if (V.audio) return /^ja\b/.test(V.audio);
    return V.mode === 'ttml' || V.mode === 'dom';
  }
  // Each stretch on one show is a session; a break over 30 minutes, or another show, starts a new one.
  function flush() {
    if (V.sec < 1 || !alive()) return;
    const sec = V.sec, t = V.title || 'Netflix';
    V.sec = 0;
    bg({ k: 'watch', p: { sid: V.sid, d: V.sd, start: V.sStart, end: Date.now(), sec, src: 'Netflix', ch: t, name: t, t, lang: 'ja', bg: 0 } });
  }
  function logTick() {
    if (!alive()) return stop();
    if (counting()) {
      const now = Date.now(), d = dateKey(new Date(now)), t = V.title || 'Netflix';
      if (!V.sid || V.sT !== t || V.sd !== d || now - V.sLast > 30 * 60e3) { flush(); V.sid = now.toString(36) + Math.random().toString(36).slice(2, 6); V.sT = t; V.sd = d; V.sStart = now - 1000; }
      V.sLast = now; V.sec++; V.total++;
    }
    if (V.sec >= 30) flush();
    pillDraw();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);

  const timers = [setInterval(poll, 1000), setInterval(tick, 100), setInterval(logTick, 1000)];
  function stop() { timers.forEach(clearInterval); setHide(false); host.remove(); }
  place();
  poll();
})();

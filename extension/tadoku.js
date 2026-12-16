// Tsumiage on tadoku.org: read the text on a book's pages and look words up, while the student reads the book on
// Tadoku's own site. The student draws a box around words on a page; the box is read in this browser by the
// extension's text reader (ocr.html) and shown as a line of text that can be tapped for the dictionary, the same
// lookups as the Tsumiage app and Netflix. Nothing is copied off the page or sent anywhere: the reading happens here.
// Time isn't counted here. Tsumiage's own timer runs while the book is open (the pop-out timer from Read).
(() => {
  if (window.__tsumiageTD || !/\/book\/\d+/.test(location.pathname)) return;
  window.__tsumiageTD = true;
  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  const bg = m => { try { return chrome.runtime.sendMessage(m).catch(e => ({ error: String(e && e.message || e) })); } catch (e) { return Promise.resolve({ error: 'gone' }); } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const JA = /[぀-ヿ㐀-鿿豈-﫿々〆ヶー]/;
  // The same clean-up as the app's manga reader: no spaces, dots as dots, letters and digits full width.
  const clean = t => t.replace(/\s+/g, '').replace(/…/g, '...').replace(/[・.]{2,}/g, m => '.'.repeat(m.length)).replace(/[!-~]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0xFEE0));
  const book = () => ((document.querySelector('h1') || {}).textContent || document.title.split(' - ')[0] || 'Tadoku').trim();

  const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.ui{font:14px/1.4 system-ui,"Noto Sans JP","Hiragino Sans",sans-serif;color:#f3f0ea}
.pill{position:fixed;right:16px;bottom:16px;pointer-events:auto;display:flex;gap:6px;align-items:center;background:rgba(24,24,32,.94);
  border-radius:999px;padding:5px 6px 5px 12px;box-shadow:0 6px 20px rgba(0,0,0,.3)}
.pill b{font-family:"Noto Sans JP","Hiragino Sans",sans-serif;color:#f7c873}
button.b{font:600 13px system-ui,sans-serif;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#f3f0ea;padding:5px 12px;cursor:pointer}
button.b.prim,button.b[aria-pressed="true"]{background:#f2a65a;border-color:#f2a65a;color:#1c1408}
button.b:disabled{opacity:.7;cursor:default}
.layer{position:fixed;inset:0;pointer-events:auto;cursor:crosshair}
.layer[hidden],.sel[hidden],.box[hidden],.pop[hidden],.st[hidden]{display:none}
.sel{position:fixed;border:2px solid #f2a65a;background:rgba(242,166,90,.14);border-radius:4px;pointer-events:none}
.st{position:fixed;left:50%;transform:translateX(-50%);top:14px;pointer-events:none;background:rgba(24,24,32,.94);padding:7px 14px;border-radius:999px;max-width:92vw;text-align:center}
.box{position:fixed;left:50%;transform:translateX(-50%);bottom:70px;max-width:min(92vw,900px);pointer-events:auto;background:rgba(24,24,32,.96);
  border-radius:12px;padding:10px 40px 10px 16px;box-shadow:0 10px 32px rgba(0,0,0,.35)}
.tx{font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic","Meiryo",sans-serif;font-size:26px;font-weight:600;line-height:1.5;color:#fff}
.c{cursor:pointer;border-radius:.12em}
.c:hover{background:rgba(255,255,255,.18)}
.c.hl{background:rgba(242,166,90,.55)}
.x{position:absolute;top:4px;right:6px;background:none;border:0;color:#bbb;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}
.pop{position:fixed;width:min(420px,calc(100vw - 16px));max-height:60vh;overflow:auto;pointer-events:auto;
  font:15px/1.45 system-ui,"Noto Sans JP","Hiragino Sans",sans-serif;color:#f3f0ea;background:rgba(24,24,32,.98);
  border:1px solid rgba(255,255,255,.14);border-radius:12px;box-shadow:0 10px 32px rgba(0,0,0,.45);padding:10px 12px 8px}
.e+.e{border-top:1px solid rgba(255,255,255,.1);margin-top:8px;padding-top:8px}
.h{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding-right:26px}
.w{font-size:24px;font-weight:700}
.r{color:#d8cfc2}
.com{font-size:11px;color:#9fd6a5;border:1px solid #4e7d53;border-radius:6px;padding:0 5px}
.btns{margin-left:auto;display:flex;gap:6px}
.pop button.b{border-radius:8px;padding:5px 10px}
.why{font-size:12px;color:#b9b2a8;margin-top:2px}
ol{margin:4px 0 0;padding-left:20px}
li{margin:2px 0}
i.p{color:#b9b2a8;font-size:12px}
em{color:#b9b2a8;font-size:12px}
.f{font-size:11px;color:#8d877f;margin-top:8px;text-align:right}
`;
  const host = document.createElement('div');
  host.id = 'tsumiage-td';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>${CSS}</style><div class="ui">
<div class="layer" hidden></div><div class="sel" hidden></div><div class="st" hidden role="status"></div>
<div class="box" hidden lang="ja"><button type="button" class="x" aria-label="Close">×</button><div class="tx"></div></div>
<div class="pop" hidden lang="ja" role="dialog" aria-label="Dictionary"></div>
<div class="pill"><b>積</b><button type="button" class="b" id="go" aria-pressed="false" title="Draw a box around words on a page to read them">Read text</button></div></div>`;
  (document.body || document.documentElement).append(host);
  const $ = s => root.querySelector(s);
  const layer = $('.layer'), sel = $('.sel'), st = $('.st'), box = $('.box'), tx = $('.tx'), pop = $('.pop'), go = $('#go');
  let on = false, stT = 0, warm = false, text = '';
  const say = (t, ms) => { clearTimeout(stT); st.textContent = t; st.hidden = !t; if (t && ms) stT = setTimeout(() => { st.hidden = true; }, ms); };
  function mode(v) {
    on = v; layer.hidden = !v; go.setAttribute('aria-pressed', v); go.textContent = v ? 'Done' : 'Read text';
    if (v) { closePop(); say('Drag a box around the words on a page.', 4000); bg({ k: 'ocrUp' }); }
    else { sel.hidden = true; say(''); }
  }
  go.onclick = () => mode(!on);

  // ---------- drawing the box ----------
  let start = null;
  const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  const drawSel = r => { Object.assign(sel.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); sel.hidden = false; };
  layer.addEventListener('pointerdown', e => { if (e.button !== 0) return; e.preventDefault(); start = { x: e.clientX, y: e.clientY }; layer.setPointerCapture(e.pointerId); drawSel(rectOf(start, start)); });
  layer.addEventListener('pointermove', e => { if (start) drawSel(rectOf(start, { x: e.clientX, y: e.clientY })); });
  layer.addEventListener('pointerup', e => {
    if (!start) return;
    const r = rectOf(start, { x: e.clientX, y: e.clientY });
    start = null;
    if (r.w < 8 || r.h < 8) { sel.hidden = true; return; }
    readBox(r);
  });
  // Scrolling the page still works in box mode.
  layer.addEventListener('wheel', e => { layer.hidden = true; const el = document.elementFromPoint(e.clientX, e.clientY); layer.hidden = !on; (el || document.scrollingElement).scrollBy({ top: e.deltaY, left: e.deltaX }); }, { passive: true });

  // The page picture under the box: an <img>, or an element whose background is the picture.
  function pictureAt(x, y) {
    layer.hidden = true;
    const els = document.elementsFromPoint(x, y).filter(el => el !== host);
    layer.hidden = !on;
    for (const el of els) {
      if (el.localName === 'img' && el.complete && el.naturalWidth > 100) return { el, src: el };
      const bgi = getComputedStyle(el).backgroundImage, m = bgi && bgi.match(/url\(["']?([^"')]+)/);
      if (m && el.clientWidth > 100) return { el, url: m[1] };
    }
    return null;
  }
  async function readBox(r) {
    const p = pictureAt(r.x + r.w / 2, r.y + r.h / 2);
    if (!p) { sel.hidden = true; say('Draw the box on a page of the book.', 3000); return; }
    let img = p.src;
    if (!img) { img = new Image(); img.src = p.url; try { await img.decode(); } catch (e) { say("That page picture didn't load.", 3000); sel.hidden = true; return; } }
    // Where the picture is drawn inside its element (object-fit: contain leaves margins).
    const er = p.el.getBoundingClientRect(), W = img.naturalWidth, H = img.naturalHeight;
    let k = Math.min(er.width / W, er.height / H), dx = er.left + (er.width - W * k) / 2, dy = er.top + (er.height - H * k) / 2;
    const fit = getComputedStyle(p.el).objectFit;
    if (p.el.localName === 'img' && (fit === 'fill' || !fit)) { k = er.width / W; dx = er.left; dy = er.top; var ky = er.height / H; }
    const sx = (r.x - dx) / k, sy = (r.y - dy) / (ky || k), sw = r.w / k, sh = r.h / (ky || k);
    const N = 224, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, N, N);
    let px;
    try {
      g.drawImage(img, sx, sy, sw, sh, 0, 0, N, N);
      const d = g.getImageData(0, 0, N, N).data, gray = new Uint8Array(N * N);
      for (let i = 0; i < N * N; i++) gray[i] = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
      let s = ''; for (let i = 0; i < gray.length; i += 8192) s += String.fromCharCode.apply(null, gray.subarray(i, i + 8192));
      px = btoa(s);
    } catch (e) { sel.hidden = true; say("This picture can't be read here.", 4000); return; }
    say(warm ? 'Reading…' : 'Getting the text reader ready. The first time it downloads about 120 MB, then it is saved in this browser.');
    const up = await bg({ k: 'ocrUp' });
    if (up && up.error) { sel.hidden = true; say("The text reader didn't start. Reload the page and try again.", 5000); return; }
    const res = await bg({ to: 'ocr', q: 'read', px });
    sel.hidden = true;
    if (!res || res.error) { say("Couldn't load the text reader. It needs an internet connection the first time.", 5000); return; }
    warm = true;
    const t = clean(res.text || '');
    if (!t) { say('No text found in that box.', 3000); return; }
    say('');
    show(t);
  }

  // ---------- the line of text and lookups ----------
  function show(t) {
    text = t; closePop();
    tx.innerHTML = [...t].map((ch, i) => JA.test(ch) ? `<span class="c" data-i="${i}">${esc(ch)}</span>` : esc(ch)).join('');
    box.hidden = false;
  }
  let lookT = 0;
  async function look(span) {
    const i = +span.dataset.i, rest = text.slice(i), my = ++lookT;
    let res = null;
    try { res = await dLookup(rest); } catch (e) { say("The dictionary couldn't load. Check your connection.", 4000); return; }
    if (my !== lookT) return;
    if (!res) { closePop(); return; }
    root.querySelectorAll('.c.hl').forEach(x => x.classList.remove('hl'));
    root.querySelectorAll('.c').forEach(x => { const k = +x.dataset.i; if (k >= i && k < i + res.len) x.classList.add('hl'); });
    showPop(res, span, { s: text.slice(0, 200), f: text.slice(i, i + res.len) });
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
    views.forEach((v, n) => bg({ k: 'word', w: v.w, r: v.r }).then(r => label(pop.querySelector(`[data-add="${n}"]`), r && r.status)));
    const sr = span.getBoundingClientRect(), br = box.getBoundingClientRect(), W = innerWidth, w = Math.min(420, W - 16);
    pop.style.left = Math.max(8, Math.min(W - w - 8, sr.left - 24)) + 'px';
    pop.style.bottom = Math.max(8, innerHeight - br.top + 10) + 'px';
    pop.style.maxHeight = Math.max(160, br.top - 30) + 'px';
    pop.scrollTop = 0;
    pop.onclick = e => {
      if (e.target.closest('.x')) return closePop();
      const s = e.target.closest('[data-say]');
      if (s) return speak(s.dataset.say);
      const a = e.target.closest('[data-add]');
      if (a && !a.disabled) {
        const v = views[+a.dataset.add];
        a.disabled = true;
        bg({ k: 'addWord', word: { w: v.w, r: v.r, m: dMeaning(v), s: ctx.s, f: ctx.f, src: book(), seq: v.seq } }).then(r => label(a, r && r.status || 'error'));
      }
    };
  }
  function label(a, s) {
    if (!a) return;
    if (s === 'cards') { a.textContent = 'In your cards'; a.disabled = true; a.classList.remove('prim'); }
    else if (s === 'saved') { a.textContent = 'Saved'; a.disabled = true; a.classList.remove('prim'); a.title = 'It goes to your cards next time Tsumiage is open.'; }
    else if (s === 'error') { a.textContent = 'Try again'; a.disabled = false; }
  }
  function closePop() { lookT++; pop.hidden = true; pop.innerHTML = ''; root.querySelectorAll('.c.hl').forEach(x => x.classList.remove('hl')); }
  function speak(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .9; speechSynthesis.speak(u); } catch (e) {} }
  tx.addEventListener('click', e => { const sp = e.target.closest('.c'); if (sp) look(sp); });
  box.querySelector('.x').onclick = () => { closePop(); box.hidden = true; };
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !alive()) return;
    if (!pop.hidden) closePop(); else if (on) mode(false); else if (!box.hidden) box.hidden = true; else return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);
})();

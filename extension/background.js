// Tsumiage extension: background worker.
// - Fetches dictionary pieces from the Tsumiage site and keeps a copy in this browser.
// - Keeps the words you save and your watch time (Netflix, YouTube, Crunchyroll, Twitch, sites you add) until the
//   Tsumiage app is open, then hands them over.
//   It is the only part that changes the saved queue, so two tabs can't overwrite each other.
const SITE = 'https://tsumiage.atljapanese.com/';
const DVER = 'j1';

// ---- dictionary ----
let dbP = null;
function db() {
  return dbP || (dbP = new Promise((ok, no) => {
    const r = indexedDB.open('tsumiage-dict', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('b');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
}
async function idb(mode, fn) {
  const d = await db();
  return new Promise((ok, no) => {
    const t = d.transaction('b', mode), q = fn(t.objectStore('b'));
    t.oncomplete = () => ok(q && q.result);
    t.onerror = () => no(t.error);
  });
}
const shardWait = new Map();
async function shard(i) {
  i = Math.floor(+i);
  if (!(i >= 0 && i < 1024)) throw new Error('bad shard');
  try { const v = await idb('readonly', o => o.get(i)); if (v && v.v === DVER) return v.d; } catch (e) {}
  if (shardWait.has(i)) return shardWait.get(i);
  const p = (async () => {
    const r = await fetch(SITE + 'dict/b/' + String(i).padStart(3, '0') + '.json');
    if (!r.ok) throw new Error('dict ' + r.status);
    const list = await r.json();
    idb('readwrite', o => o.put({ v: DVER, d: list }, i)).catch(() => {});
    return list;
  })();
  shardWait.set(i, p);
  p.finally(() => shardWait.delete(i));
  return p;
}

// ---- queue ----
// q.w: saved words not yet in the app. q.t: watch seconds by "date|title" (older versions), not yet in the app.
// q.s: watch sessions by id {sid, d, start, end, sec, src, ch, t, bg}: seconds not yet in the app.
// q.p: seconds waiting on an answer to "Is this channel in Japanese?", by channel. q.r: seconds under a minute
// left over from a finished session, by day, site, channel and front/background, added to the next one.
// While the app is adding a batch, it sits in q.out under a token; if no answer comes in 60 seconds it goes back.
const blank = () => ({ w: [], t: {}, s: {}, p: {}, r: {}, out: {}, known: [], last: 0, lastN: '' });
let chain = Promise.resolve();
function withQ(fn) {
  const run = chain.then(async () => {
    const got = await chrome.storage.local.get('q');
    const q = Object.assign(blank(), got.q || {});
    const before = JSON.stringify(q);
    const res = await fn(q);
    // Only write when something changed, since every write wakes the Tsumiage tab's bridge.
    if (JSON.stringify(q) !== before) await chrome.storage.local.set({ q });
    return res;
  });
  chain = run.catch(() => {});
  return run;
}
const cut = (s, n) => String(s == null ? '' : s).slice(0, n);
const wkey = (w, r) => w + '|' + (r || '');
function giveBack(q) {
  const now = Date.now();
  for (const [tok, b] of Object.entries(q.out)) {
    if (now - b.at < 60e3) continue;
    q.w.unshift(...b.w);
    for (const x of b.t) q.t[x.id] = (q.t[x.id] || 0) + x.m * 60;
    for (const x of b.s || []) { const o = q.s[x.sid]; if (o) o.sec += x.m * 60; else q.s[x.sid] = Object.assign({}, x, { sec: x.m * 60 }); }
    delete q.out[tok];
  }
}
function status(q, w, r) {
  const k = wkey(w, r);
  if (q.known.includes(k) || q.known.includes(wkey(w, ''))) return 'cards';
  if (q.w.some(x => wkey(x.w, x.r) === k) || Object.values(q.out).some(b => b.w.some(x => wkey(x.w, x.r) === k))) return 'saved';
  return '';
}
function counts(q) {
  const words = q.w.length + Object.values(q.out).reduce((p, b) => p + b.w.length, 0);
  // Whole minutes only, the way they'll be added. Seconds under a minute wait for more time on the same show and day.
  const mins = Object.values(q.t).reduce((p, s) => p + Math.floor(s / 60), 0) + Object.values(q.s).reduce((p, x) => p + Math.floor(x.sec / 60), 0)
    + Object.values(q.out).reduce((p, b) => p + b.t.reduce((a, x) => a + x.m, 0) + (b.s || []).reduce((a, x) => a + x.m, 0), 0);
  const waiting = Object.values(q.p).reduce((p, a) => p + Math.floor(a.reduce((x, y) => x + y.sec, 0) / 60), 0);
  return { words, mins, waiting, last: q.last, lastN: q.lastN };
}

// ---- watch sessions ----
const tabMeta = new Map(); // tab id: what the page around a player frame says is playing (Crunchyroll)
const chKey = p => p.src + '|' + (p.ch || p.name || p.t || '?');
function addPiece(q, p) {
  const o = q.s[p.sid];
  if (o) { o.sec += p.sec; o.end = Math.max(o.end, p.end); if (p.t) o.t = p.t; }
  else q.s[p.sid] = p;
}
function clean(p) {
  const d = String(p.d || '');
  const sec = Math.round(+p.sec || 0);
  if (!/^\d{4}-\d\d-\d\d$/.test(d) || !(sec > 0 && sec <= 3600)) return null;
  return {
    sid: cut(p.sid, 30) || Date.now().toString(36), d, start: +p.start || 0, end: +p.end || Date.now(), sec,
    src: cut(p.src, 60), ch: cut(p.ch, 120), name: cut(p.name, 120), t: cut(p.t, 120), lang: cut(p.lang, 12), bg: p.bg ? 1 : 0
  };
}
async function answers() { return (await chrome.storage.local.get('ans')).ans || {}; }
async function settings() { return (await chrome.storage.local.get('set')).set || {}; }
function askTab(sender, a) {
  try {
    const id = sender.tab && sender.tab.id;
    if (id == null) return;
    chrome.tabs.sendMessage(id, Object.assign({ k: 'ask' }, a), { frameId: tabMeta.has(id) ? 0 : (sender.frameId || 0) }).catch(() => {});
  } catch (e) {}
}

const handlers = {
  async shard(m) { return { list: await shard(m.i) }; },
  addWord(m) {
    return withQ(q => {
      const o = m.word || {};
      const w = cut(o.w, 40), r = cut(o.r, 40);
      if (!w) return { error: 'empty' };
      const was = status(q, w, r);
      if (was) return { status: was };
      q.w.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), w, r, m: cut(o.m, 500), s: cut(o.s, 200), f: cut(o.f, 40), src: cut(o.src, 120), seq: +o.seq || 0, a: Date.now() });
      return { status: 'saved' };
    });
  },
  word(m) { return withQ(q => ({ status: status(q, cut(m.w, 40), cut(m.r, 40)) })); },
  addTime(m) {
    const sec = Math.round(+m.sec || 0);
    if (!(sec > 0 && sec <= 3600) || !/^\d{4}-\d\d-\d\d$/.test(m.d)) return { error: 'bad time' };
    return withQ(q => { const id = m.d + '|' + cut(m.t, 120); q.t[id] = (q.t[id] || 0) + sec; return { ok: true }; });
  },
  // Seconds of video from watch.js. Japanese video counts; other languages don't; unknown waits for an answer.
  async watch(m, sender) {
    let p = clean(m.p || {});
    if (!p) return { error: 'bad time' };
    const tabId = sender && sender.tab && sender.tab.id;
    if (!p.ch && tabMeta.has(tabId)) { const x = tabMeta.get(tabId); p = Object.assign(p, { ch: x.ch, name: x.name, t: x.t, lang: p.lang || x.lang }); }
    if (!p.ch && !p.t) return { ok: false };
    const set = await settings();
    if (p.bg && set.bgOff) return { ok: false };
    const key = chKey(p), ans = await answers();
    let ja = p.lang ? p.lang === 'ja' : (key in ans ? !!ans[key].ja : null);
    if (ja === false) return { ok: false };
    const res = await withQ(q => {
      if (ja) { addPiece(q, p); return { ok: true }; }
      const a = q.p[key] = q.p[key] || [];
      const o = a.find(x => x.sid === p.sid);
      if (o) { o.sec += p.sec; o.end = p.end; } else a.push(p);
      // Keep up to 6 hours waiting per channel, newest first.
      let tot = a.reduce((x, y) => x + y.sec, 0);
      while (tot > 6 * 3600 && a.length > 1) tot -= a.shift().sec;
      return { ask: true };
    });
    if (res.ask) askTab(sender || {}, { key, name: p.name || p.t, src: p.src });
    return res;
  },
  meta(m, sender) {
    const id = sender && sender.tab && sender.tab.id, x = m.meta || {};
    if (id == null || !(sender.frameId === 0 || sender.frameId == null)) return { ok: false };
    tabMeta.set(id, { ch: cut(x.ch, 120), name: cut(x.name, 120), t: cut(x.t, 120), lang: cut(x.lang, 12) });
    if (tabMeta.size > 50) tabMeta.delete(tabMeta.keys().next().value);
    return { ok: true };
  },
  async answer(m) {
    const key = cut(m.key, 200);
    if (!key) return { ok: false };
    const ans = await answers();
    const src = key.split('|')[0];
    return withQ(async q => {
      const waiting = q.p[key] || [];
      ans[key] = { ja: m.ja ? 1 : 0, name: cut(m.name, 120) || (ans[key] && ans[key].name) || (waiting[0] && (waiting[0].name || waiting[0].t)) || key.slice(src.length + 1), src, at: Date.now() };
      const keys = Object.keys(ans);
      if (keys.length > 500) delete ans[keys.sort((a, b) => ans[a].at - ans[b].at)[0]];
      await chrome.storage.local.set({ ans });
      if (m.ja) for (const p of waiting) addPiece(q, p);
      delete q.p[key];
      return { ok: true };
    });
  },
  // The toolbar popup lists the answers, so a wrong one can be changed.
  async chans() { return { ans: await answers() }; },
  // From the app: whether to count a tab behind others.
  async prefs(m) {
    const set = await settings();
    set.bgOff = !!m.bgOff;
    await chrome.storage.local.set({ set });
    if (set.bgOff) await withQ(q => { for (const [k, p] of Object.entries(q.s)) if (p.bg) delete q.s[k]; for (const k of Object.keys(q.p)) { q.p[k] = q.p[k].filter(p => !p.bg); if (!q.p[k].length) delete q.p[k]; } });
    return { ok: true };
  },
  take() {
    return withQ(q => {
      giveBack(q);
      const w = q.w.splice(0, 200), t = [], ss = [], now = Date.now();
      // Whole minutes go to the app. A session over for 6 minutes rounds 30 seconds or more up to a minute;
      // less carries over to the next session on the same day, site and channel.
      for (const [sid, p] of Object.entries(q.s)) {
        const g = [p.d, p.src, p.ch, p.bg].join('|');
        let sec = p.sec + (q.r[g] || 0);
        delete q.r[g];
        let mins = Math.floor(sec / 60), rem = sec - mins * 60;
        const done = now - p.end > 6 * 60e3;
        if (done && rem >= 30) { mins++; rem = 0; }
        if (mins >= 1) ss.push({ sid, d: p.d, start: p.start, end: p.end, m: mins, src: p.src, t: p.t || p.name, bg: p.bg });
        if (done) { delete q.s[sid]; if (rem > 0) q.r[g] = rem; }
        else p.sec = rem;
      }
      for (const [g] of Object.entries(q.r)) if (g.slice(0, 10) < new Date(now - 2 * 864e5).toISOString().slice(0, 10)) delete q.r[g];
      for (const [id, s] of Object.entries(q.t)) {
        const mins = Math.floor(s / 60);
        if (mins < 1) continue;
        const [d, ...rest] = id.split('|');
        t.push({ id, d, t: rest.join('|'), m: mins });
        q.t[id] = s - mins * 60;
        if (q.t[id] <= 0) delete q.t[id];
      }
      if (!w.length && !t.length && !ss.length) return { tok: '' };
      const tok = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      q.out[tok] = { at: Date.now(), w, t, s: ss };
      return { tok, w, t, s: ss };
    });
  },
  ack(m) {
    return withQ(q => {
      const b = q.out[m.tok];
      if (!b) return { ok: false };
      delete q.out[m.tok];
      const nw = b.w.length, nm = b.t.reduce((p, x) => p + x.m, 0) + (b.s || []).reduce((p, x) => p + x.m, 0);
      q.last = Date.now();
      q.lastN = [nw ? nw + (nw === 1 ? ' word' : ' words') : '', nm ? nm + ' min' : ''].filter(Boolean).join(' and ');
      return { ok: true };
    });
  },
  // The app tells us which words are already in its cards, so the popup on Netflix can say so.
  known(m) {
    if (!Array.isArray(m.list)) return { ok: false };
    return withQ(q => { q.known = m.list.filter(x => typeof x === 'string').slice(0, 50000).map(x => x.slice(0, 82)); return { ok: true }; });
  },
  // A second way to get a subtitle file, if the page couldn't fetch it itself. Netflix's file servers only.
  async fetchSub(m) {
    let u;
    try { u = new URL(m.url); } catch (e) { return { error: 'url' }; }
    if (u.protocol !== 'https:' || !/(^|\.)nflxvideo\.net$/.test(u.hostname)) return { error: 'host' };
    const r = await fetch(u.href);
    if (!r.ok) return { error: 'http-' + r.status };
    return { text: await r.text() };
  },
  state() { return withQ(q => { giveBack(q); return counts(q); }); }
};

chrome.tabs && chrome.tabs.onRemoved && chrome.tabs.onRemoved.addListener(id => tabMeta.delete(id));
chrome.runtime.onMessage.addListener((m, sender, send) => {
  // Only this extension's own pages and content scripts send messages here.
  if (sender.id !== chrome.runtime.id || !m || !handlers[m.k]) return false;
  Promise.resolve().then(() => handlers[m.k](m, sender)).then(send, e => send({ error: String(e && e.message || e) }));
  return true;
});

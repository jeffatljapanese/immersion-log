// Tsumiage for Netflix: background worker.
// - Fetches dictionary pieces from the Tsumiage site and keeps a copy in this browser.
// - Keeps the words you save and your watch time until the Tsumiage app is open, then hands them over.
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
// q.w: saved words not yet in the app. q.t: watch seconds by "date|title", not yet in the app.
// While the app is adding a batch, it sits in q.out under a token; if no answer comes in 60 seconds it goes back.
const blank = () => ({ w: [], t: {}, out: {}, known: [], last: 0, lastN: '' });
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
  const mins = Object.values(q.t).reduce((p, s) => p + Math.floor(s / 60), 0) + Object.values(q.out).reduce((p, b) => p + b.t.reduce((a, x) => a + x.m, 0), 0);
  return { words, mins, last: q.last, lastN: q.lastN };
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
  take() {
    return withQ(q => {
      giveBack(q);
      const w = q.w.splice(0, 200), t = [];
      for (const [id, s] of Object.entries(q.t)) {
        const mins = Math.floor(s / 60);
        if (mins < 1) continue;
        const [d, ...rest] = id.split('|');
        t.push({ id, d, t: rest.join('|'), m: mins });
        q.t[id] = s - mins * 60;
        if (q.t[id] <= 0) delete q.t[id];
      }
      if (!w.length && !t.length) return { tok: '' };
      const tok = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      q.out[tok] = { at: Date.now(), w, t };
      return { tok, w, t };
    });
  },
  ack(m) {
    return withQ(q => {
      const b = q.out[m.tok];
      if (!b) return { ok: false };
      delete q.out[m.tok];
      const nw = b.w.length, nm = b.t.reduce((p, x) => p + x.m, 0);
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

chrome.runtime.onMessage.addListener((m, sender, send) => {
  // Only this extension's own pages and content scripts send messages here.
  if (sender.id !== chrome.runtime.id || !m || !handlers[m.k]) return false;
  Promise.resolve().then(() => handlers[m.k](m)).then(send, e => send({ error: String(e && e.message || e) }));
  return true;
});

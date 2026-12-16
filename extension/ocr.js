// Tsumiage extension: the text reader, in an offscreen page of the extension.
// tadoku.js crops the box a student drew on a page of a book they are reading on tadoku.org, turns it into a
// 224 x 224 grayscale picture and sends it here. This page runs manga-ocr (kha-white/manga-ocr-base, the model
// mokuro uses, as ONNX, the same files as the Tsumiage app's manga reader) and answers with the text.
// The model files (about 120 MB) download from Hugging Face the first time and are kept in this browser.
// onnxruntime-web is bundled in ort/, unchanged.
ort.env.wasm.wasmPaths = chrome.runtime.getURL('ort/');
ort.env.wasm.numThreads = 1;
const MOCR = 'https://huggingface.co/onnx-community/manga-ocr-base-ONNX/resolve/main/onnx/';
const MOCR8 = 'https://huggingface.co/kimchireader/manga-ocr-onnx-q8/resolve/main/onnx/';
const MVOC = 'https://huggingface.co/kha-white/manga-ocr-base/resolve/main/vocab.txt';
// 8-bit first (faster on a processor, same text in the app's tests), the standard 4-bit files if those won't load.
const SETS = [
  { e: MOCR8 + 'encoder_model_quantized.onnx', d: MOCR8 + 'decoder_model_merged_quantized.onnx' },
  { e: MOCR + 'encoder_model_q4.onnx', d: MOCR + 'decoder_model_q4.onnx' }
];
async function cached(url) {
  const c = await caches.open('tsumiage-ocr');
  let r = await c.match(url);
  if (!r) {
    r = await fetch(url);
    if (!r.ok) throw new Error('download ' + r.status);
    await c.put(url, r.clone());
  }
  return new Uint8Array(await r.arrayBuffer());
}
let readyP = null;
function ready() {
  if (!readyP) readyP = (async () => {
    let err;
    for (const S of SETS) {
      try {
        const [eb, db, vt] = await Promise.all([cached(S.e), cached(S.d), cached(MVOC)]);
        const o = { executionProviders: ['wasm'] };
        const enc = await ort.InferenceSession.create(eb, o), dec = await ort.InferenceSession.create(db, o);
        const voc = new TextDecoder().decode(vt).split(/\r?\n/);
        const m = { enc, dec, voc };
        await read(m, new Uint8Array(224 * 224).fill(255));  // a test read on a blank square, so a file that loads but can't run is found now
        return m;
      } catch (e) { err = e; console.warn('Tsumiage text reader:', S.d, e); }
    }
    throw err;
  })().catch(e => { readyP = null; throw e; });
  return readyP;
}
// Model config: images grayscale, 224 x 224, scaled to -1..1; the decoder starts at token 2 and stops at 3.
async function read(m, gray) {
  const N = 224 * 224, px = new Float32Array(3 * N);
  for (let k = 0; k < N; k++) { const y = gray[k] / 255 * 2 - 1; px[k] = px[N + k] = px[2 * N + k] = y; }
  const E = m.enc, D = m.dec;
  const eo = (await E.run({ [E.inputNames[0]]: new ort.Tensor('float32', px, [1, 3, 224, 224]) }))[E.outputNames[0]];
  const L = eo.dims[1], ids = [2], one = n => new ort.Tensor('int64', new BigInt64Array(n).fill(1n), [1, n]);
  const pk = D.inputNames.filter(n => /^past_key_values/.test(n));
  let past = null;
  if (pk.length) { past = {}; const H = eo.dims[2] / 12; for (const n of pk) past[n] = new ort.Tensor('float32', new Float32Array(0), [1, 12, 0, H]); }
  const lg = D.outputNames.find(n => /logits/.test(n)) || D.outputNames[0];
  for (let s = 0; s < 150; s++) {
    const f = {}, cur = past && s > 0 ? [ids[ids.length - 1]] : ids;
    for (const nm of D.inputNames) {
      if (/input_ids/.test(nm)) f[nm] = new ort.Tensor('int64', BigInt64Array.from(cur.map(BigInt)), [1, cur.length]);
      else if (/encoder_hidden_states/.test(nm)) f[nm] = eo;
      else if (/encoder_attention_mask/.test(nm)) f[nm] = one(L);
      else if (/attention_mask/.test(nm)) f[nm] = one(ids.length);
      else if (/use_cache_branch/.test(nm)) f[nm] = new ort.Tensor('bool', [!!(past && s > 0)], [1]);
      else if (past && past[nm]) f[nm] = past[nm];
    }
    const out = await D.run(f), lo = out[lg], V = lo.dims[2], base = (lo.dims[1] - 1) * V;
    let best = 0, bv = -Infinity;
    for (let v = 0; v < V; v++) { const x = lo.data[base + v]; if (x > bv) { bv = x; best = v; } }
    if (past) for (const n of D.outputNames) {
      if (!/^present/.test(n)) continue;
      const t = out[n];
      if (/encoder/.test(n) && s > 0 && t.dims[2] === 0) continue;
      past[n.replace(/^present/, 'past_key_values')] = t;
    }
    if (best === 3) break;
    ids.push(best);
  }
  return ids.slice(1).filter(i => i > 4).map(i => m.voc[i] || '').join('');
}
let busy = Promise.resolve();
chrome.runtime.onMessage.addListener((msg, sender, send) => {
  if (!msg || msg.to !== 'ocr' || sender.id !== chrome.runtime.id) return false;
  if (msg.q === 'warm') { ready().then(() => send({ ok: 1 }), e => send({ error: String(e && e.message || e) })); return true; }
  if (msg.q !== 'read') return false;
  const gray = Uint8Array.from(atob(msg.px || ''), c => c.charCodeAt(0));
  if (gray.length !== 224 * 224) { send({ error: 'bad picture' }); return false; }
  // One read at a time, so two boxes don't run the model at once.
  busy = busy.then(async () => {
    try { const m = await ready(); send({ text: await read(m, gray) }); }
    catch (e) { send({ error: String(e && e.message || e) }); }
  });
  return true;
});

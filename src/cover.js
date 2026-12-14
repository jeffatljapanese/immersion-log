// ---------- Comprehension score ----------
// How many of a title's words you already know, like Jiten's coverage and Migaku's comprehension score.
// Words are found the way the tap lookup finds them (JMdict, longest match first, conjugations undone), across samples
// spread through the whole text. Known: a word card that has passed learning (in review) or is marked known. Kanji cards
// don't count. Particles, auxiliaries, the copula and numbers aren't counted, and neither is text the dictionary has no
// entry for (mostly names). Each file's word list is kept on this device, so the score updates as your cards change.
const CVV=1,CV_MAX=9000,CV_SKIP=new Set(['prt','aux','aux-v','aux-adj','cop','num']);
const cvKana=s=>/^[ぁ-ゖァ-ヺー]+$/.test(s);
// Pieces spread evenly through the text, starting at a sentence where one starts nearby.
function cvSample(t){t=String(t||'').replace(/[\s　]+/g,' ');if(t.length<=CV_MAX)return[t];const n=18,L=Math.floor(CV_MAX/n),out=[];
  for(let i=0;i<n;i++){let a=Math.floor(i*(t.length-L)/(n-1));const b=t.slice(a,a+60).search(/[。！？」]/);if(b>=0)a+=b+1;out.push(t.slice(a,a+L))}return out}
// The words in a piece of text. Every spot gets its dictionary matches (one per length, the likeliest entry for that length),
// then the split with the lowest cost wins: each word costs 1, more for an uncommon word, a word normally written in kanji
// that shows up in kana (だそう is だ + そう, not 出す), a set phrase (かもしれない counts as かも + しれない), and each
// conjugation step. A character with no match costs 1.5. Kana spellings must match the entry's own script (はコ is not 箱).
const cvCom=e=>e[1].some(k=>k[1])||e[2].some(r=>r[1]);
function cvCost(it,surf){const e=it.e,p=dPos(e),uk=e[3].some(x=>String(x[1]).split(',').includes('uk')),kana=cvKana(surf),sk=cvSkip(e,surf);
  let c=sk?.6:1;if(!cvCom(e))c+=.8;if(!kana&&/[一-鿿]/.test(surf)&&String(e[3][0][1]).split(',').includes('uk'))c+=.8;if(kana&&e[1].length&&!uk)c+=.6+.3*surf.length;else if(kana&&!cvCom(e))c+=.3*surf.length;
  if(cvExp(e)&&!sk)c+=2.5;return c+it.why.length*.15}
function cvSplit(s,got){const N=s.length,opt=new Array(N);
  for(let i=0;i<N;i++){if(!dJa.test(s[i]))continue;const P=dPrep(s.slice(i,i+12),12),r=P&&dJoin(P,got);if(!r)continue;const by=new Map();
    for(const it of r.all){const surf=s.slice(i,i+it.len);
      if(cvKana(surf)&&!(it.e[1].some(k=>k[0]===it.form)||it.e[2].some(x=>x[0]===it.form)))continue;
      const c=cvCost(it,surf),o=by.get(it.len);if(!o||c<o.c)by.set(it.len,{it:Object.assign({s:surf},it),c})}
    opt[i]=[...by.values()]}
  const best=new Array(N+1).fill(Infinity),back=new Array(N+1);best[0]=0;
  for(let i=0;i<N;i++){if(best[i]===Infinity)continue;const b=best[i];
    if(!dJa.test(s[i])){if(b<best[i+1]){best[i+1]=b;back[i+1]=null}continue}
    if(b+1.5<best[i+1]){best[i+1]=b+1.5;back[i+1]=null}
    for(const o of opt[i]||[]){const j=i+o.it.len;if(j<=N&&b+o.c<best[j]){best[j]=b+o.c;back[j]=o.it}}}
  const out=[];for(let j=N;j>0;){const it=back[j];if(it){out.push(it);j-=it.len}else j--}return out.reverse()}
// Grammar, not counted: words whose main use is a particle, auxiliary, the copula or a number, and set phrases written all in kana (かもしれない, ことがある). A set phrase is one whose first meaning JMdict marks exp.
const cvSkip=(e,surf)=>{return String(e[3][0]&&e[3][0][0]||'').split(',').some(x=>CV_SKIP.has(x))||cvKana(surf)&&cvExp(e)};
const cvExp=e=>String(e[3][0]&&e[3][0][0]||'').split(',').includes('exp');
// The word list for a text: {v, n: words counted, w: [[JMdict id, dictionary form, times seen], ...], at}.
// First every form the text could need is gathered, then each dictionary piece is read once (the lookup keeps only a few
// in memory, and a book needs most of them), then the text is split.
const cvTick=()=>new Promise(z=>setTimeout(z));
async function cvWords(text,prog){const pieces=[];for(const p of cvSample(text))for(let a=0;a<p.length;a+=400)pieces.push(p.slice(a,a+400));
  const need=new Map();let k=0;
  for(const s of pieces){for(let i=0;i<s.length;i++){if(!dJa.test(s[i]))continue;const P=dPrep(s.slice(i,i+12),12);if(!P)continue;
      for(const [,cs] of P)for(const c of cs){const f=dHira(c.w),b=dBucket(dKey(c.w));let x=need.get(b);if(!x)need.set(b,x=new Set());x.add(f)}}
    if(++k%5===0)await cvTick()}
  const have=new Map(),bs=[...need.keys()];let got=0,fail=0;
  const work=async()=>{while(bs.length){const b=bs.pop();let m=null;try{m=await dShard(b)}catch(e){fail++}
      if(m)for(const f of need.get(b)){const v=m.get(f);if(v)have.set(f,v)}got++;if(prog)prog(.7*got/need.size)}};
  await Promise.all([work(),work(),work(),work()]);if(fail)throw new Error('dict');
  const m=new Map(),look=w=>have.get(dHira(w));let n=0;k=0;
  for(const s of pieces){for(const it of cvSplit(s,look)){if(cvSkip(it.e,it.s))continue;n++;const key=it.e[0]+'|'+it.form,x=m.get(key);if(x)x[2]++;else m.set(key,[it.e[0],it.form,1])}
    k++;if(prog)prog(.7+.3*k/pieces.length);await cvTick()}
  return{v:CVV,n,w:[...m.values()].sort((a,b)=>b[2]-a[2]),at:Date.now()}}
// What you know, from the Words page: JMdict ids and spellings (both the word and its reading).
let cvKs=null;
function cvKnown(){if(cvKs&&Date.now()-cvKs.at<3000)return cvKs;const ids=new Set(),forms=new Set();
  for(const c of sLive()){if(c.t==='k'||!(c.sus===2||!c.sus&&c.q.st===2))continue;if(c.seq)ids.add(+c.seq);if(c.w)forms.add(dHira(c.w));if(c.r)forms.add(dHira(c.r))}
  return cvKs={ids,forms,at:Date.now()}}
// The score for a word list: share of the words seen (counting repeats) that you know, plus the unknown words seen most.
function cvScore(wl){if(!wl||!wl.n)return null;const K=cvKnown();let kn=0;const miss=[];
  for(const [id,f,c] of wl.w){if(K.ids.has(id)||K.forms.has(dHira(f)))kn+=c;else miss.push([f,c])}
  return{p:Math.round(kn/wl.n*1000)/10,n:wl.n,uniq:wl.w.length,miss}}

// ----- Scores on this device. Word lists are kept in their own small database, by file. -----
const CVDB='tsumiage-cover',cvMem=new Map(),cvQ=[],cvFail=new Set();let cvDbP=null,cvLoaded=null,cvRun=false;
function cvDb(){return cvDbP||(cvDbP=new Promise((ok,no)=>{const r=indexedDB.open(CVDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('w');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
function cvReady(){return cvLoaded||(cvLoaded=(async()=>{try{await SR.ready}catch(e){}try{const db=await cvDb();await new Promise(ok=>{const r=db.transaction('w','readonly').objectStore('w').openCursor();
  r.onsuccess=()=>{const c=r.result;if(c){cvMem.set(c.key,c.value);c.continue()}else ok()};r.onerror=()=>ok()})}catch(e){}})())}
function cvSave(k,v){cvMem.set(k,v);if(k[0]!=='f')cvDb().then(db=>db.transaction('w','readwrite').objectStore('w').put(v,k)).catch(()=>{})}
const cvHas=()=>{const K=cvKnown();return K.ids.size>0||K.forms.size>0};
// The text of a book saved on this device, without furigana.
async function cvBook(id){const f=await rFileGet(id);if(!f)return '';const bk=await rEpub(f.buf);let t='';
  for(const it of bk.spine){if(!/html|xml/.test(it.t))continue;const src=await bk.txt(it.h);if(src==null)continue;const d=new DOMParser().parseFromString(src,'text/html');
    d.querySelectorAll('rt,rp,script,style').forEach(x=>x.remove());t+=(d.body?d.body.textContent:'')+'\n'}
  return t}
// The text a manga has so far: its .mokuro file, plus pages read in the app.
function cvManga(m){let t='',pg=0;const add=s=>{if(s.trim()){pg++;t+=s+'\n'}};
  if(m.mk&&Array.isArray(m.mk.pages))for(const p of m.mk.pages)add((p.blocks||[]).map(b=>(b.lines||[]).join('')).join('\n'));
  for(const k in m.ocr||{})add((m.ocr[k]||[]).map(b=>b.t||'').join('\n'));return{t,pg}}
function cvAsk(j){if(cvFail.has(j.key)||cvQ.some(x=>x.key===j.key))return;cvQ.push(j);cvGo()}
async function cvGo(){if(cvRun)return;cvRun=true;
  while(cvQ.length){const j=cvQ.shift();try{const t=await j.get();if(t&&t.replace(/\s/g,'').length>=100){const wl=await cvWords(t,p=>cvProg(j.key,p));cvSave(j.key,Object.assign(wl,{sig:j.sig,t:j.t,k:j.k,pg:j.pg}))}else cvFail.add(j.key)}
    catch(e){cvFail.add(j.key)}cvDone(j.key)}
  cvRun=false}
const cvSel=k=>`[data-cvw="${CSS.escape(k)}"]`;
function cvProg(k,p){document.querySelectorAll(cvSel(k)).forEach(el=>el.textContent=`Checking words ${Math.round(p*100)}%`)}
function cvDone(k){document.querySelectorAll(cvSel(k)).forEach(el=>{const v=cvMem.get(k),s=v&&cvScore(v);if(s)el.outerHTML=cvPill(k,s);else el.remove()})}
const cvBand=p=>p>=90?'g':p>=80?'y':'r';
function cvPill(k,s){return `<button type="button" class="cvp ${cvBand(s.p)}" data-cvk="${esc(k)}" title="How many of the words you know. Tap for more.">${Math.floor(s.p)}% known</button>`}
// The score for one file, or a note that it's being checked (the check starts in the background), or nothing.
function cvTag(j){if(!cvHas())return '';const v=cvMem.get(j.key);
  if(v&&v.v===CVV&&v.sig===j.sig){const s=cvScore(v);return s?cvPill(j.key,s):''}
  if(cvFail.has(j.key))return '';cvAsk(j);return `<span class="cvp cvwt" data-cvw="${esc(j.key)}">Checking words…</span>`}
// A book or manga saved on this device (k is 'b' or 'm', m its saved details). Manga need text on at least 5 pages.
function cvFor(k,m){if(!m)return '';const t=m.title||m.name||'';
  if(k==='b')return cvTag({key:'b:'+m.id,sig:'b',t,k,get:()=>cvBook(m.id)});
  const x=cvManga(m);if(x.pg<5||x.t.length<300)return '';return cvTag({key:'m:'+m.id,sig:'m'+x.pg+':'+x.t.length,t,k,pg:x.pg,get:async()=>x.t})}
function cvSheet(k){const v=cvMem.get(k),s=v&&cvScore(v);if(!s)return;const p=Math.floor(s.p),b=cvBand(s.p);
  const say=p>=95?'You should be able to read this with very few lookups.':p>=90?"A good level for you. You'll look up a word every so often.":p>=80?'Readable with lookups. Expect a new word every line or two.':'Hard for now, with lots of lookups. It gets easier as your cards grow.';
  const from=v.k==='b'?`${s.n.toLocaleString()} words spread through the book`:v.k==='m'?`the text on ${v.pg} pages`:v.k==='y'?'the subtitle file':`${s.n.toLocaleString()} words in the file`;
  const sh=lsheet(`<h3>${esc(v.t||'Your score')}<button class="x" data-close aria-label="Close">×</button></h3>
    <div class="cvbig ${b}"><b>${p}%</b><span>of the words are ones you know</span></div><p style="margin:10px 0">${esc(say)}</p>
    ${s.miss.length?`<h4 class="cvh">New words you'd see most</h4><p class="mute small" style="margin:0 0 8px">Tap one to look it up and add it to your cards.</p><div class="cvmiss" lang="ja">${s.miss.slice(0,16).map(([f])=>`<span class="tslook">${esc(f)}</span>`).join('')}</div>`:''}
    <p class="mute small" style="margin-top:14px">Counted from ${esc(from)}. Known words are your Words cards that are past learning, plus words marked known. Particles, numbers and names aren't counted.</p>`);
  // A tap on a chip's edge misses the text, so look up its first character instead.
  sh&&sh.el&&sh.el.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.cvmiss span');if(!c||!c.firstChild)return;
    const r=document.createRange();r.setStart(c.firstChild,0);r.setEnd(c.firstChild,1);const q=r.getBoundingClientRect();dAt(q.left+q.width/2,q.top+q.height/2,e)})}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cvk]');if(!b)return;e.stopPropagation();e.preventDefault();cvSheet(b.dataset.cvk)},true);
// Check a file before starting it: a book, subtitles for a show, a .mokuro file or plain text. Nothing is saved.
async function cvFileText(f){const n=f.name.toLowerCase();
  if(/\.epub$/.test(n)){const bk=await rEpub(await f.arrayBuffer());let t='';for(const it of bk.spine){if(!/html|xml/.test(it.t))continue;const src=await bk.txt(it.h);if(src==null)continue;
      const d=new DOMParser().parseFromString(src,'text/html');d.querySelectorAll('rt,rp,script,style').forEach(x=>x.remove());t+=(d.body?d.body.textContent:'')+'\n'}return{t,k:'f'}}
  const raw=await f.text();
  if(/\.(srt|vtt|ass|ssa)$/.test(n))return{t:subParse(raw).map(c=>c.t).join('\n'),k:'y'};
  if(/\.mokuro$/.test(n)){const j=JSON.parse(raw);const x=cvManga({mk:j});return{t:x.t,k:'m',pg:x.pg}}
  return{t:raw,k:'f'}}
async function cvCheck(f){if(!f)return;const k='f:'+f.name+'|'+f.size,title=f.name.replace(/\.[^.]+$/,'');await cvReady();
  if(!cvHas()){banner('Your score shows once you have word cards that are past learning. Add words in Study > Words, or bring them in from Jiten.',true);return}
  const sh=lsheet(`<h3>${esc(title)}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute" id="cvChk">Checking words…</p>`);
  try{const x=await cvFileText(f);if(!x.t||!/[\u3040-\u30ff\u4e00-\u9fff]/.test(x.t)||x.t.replace(/\s/g,'').length<20)throw new Error('empty');
    const wl=await cvWords(x.t,p=>{const e=sh.el.querySelector('#cvChk');if(e)e.textContent=`Checking words ${Math.round(p*100)}%`});
    if(!sh.el.isConnected)return;cvSave(k,Object.assign(wl,{sig:'f',t:title,k:x.k,pg:x.pg}));sh.close();cvSheet(k)}
  catch(e){const el=sh.el.querySelector('#cvChk');if(el)el.textContent=e&&e.message==='dict'?"The dictionary couldn't load. Check your connection and try again.":"Tsumiage couldn't find Japanese text in that file. Try an EPUB, a subtitle file (.srt, .vtt or .ass), a .mokuro file or a .txt file."}}
if($('cvF'))$('cvF').onchange=e=>{const f=e.target.files[0];e.target.value='';cvCheck(f)};

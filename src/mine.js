
// ---------- Mining rules ----------
// From the ATLJapanese mining guide: add a word once you've met it 3 times, and only inside your frequency cutoff
// (top 1k, 3k, 6k, 10k, then on up to 30k words, rolling up as you learn more). Skip grammar, old or rare words, and words past the cutoff.
// Easy loanwords, prefixes and suffixes, plain set phrases and compound verbs made of verbs you know get one tap: Master.
// The readers count each word as its sentence comes on screen (a sentence counts once, even if you read it again), and
// underline the words that are ready to add. Counts live in this browser. Ranks: dict/freq.json, built by tools/freq.py.
const MNDB='tsumiage-mine',MNCUT=[1000,3000,6000,10000,15000,20000,25000,30000],MNKEEP=35000;
const MN={fresh:new Set(),els:new Set(),redo:false,w:new Map(),snt:new Set(),ready:null,fq:null,fqP:null,wasei:new Set(),kw:null,hl:null,marks:[],memo:new Map(),q:Promise.resolve()};
const mnPref=()=>Object.assign({on:1,cut:'auto'},st.mine||{});
let mnDbP=null;
function mnDb(){return mnDbP||(mnDbP=new Promise((ok,no)=>{const r=indexedDB.open(MNDB,1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('w',{keyPath:'id'});d.createObjectStore('snt');d.createObjectStore('meta')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function mnIdb(s,mode,fn){const db=await mnDb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
function mnLoad(){return MN.ready||(MN.ready=(async()=>{try{(await mnIdb('w','readonly',o=>o.getAll())||[]).forEach(r=>MN.w.set(r.id,r));(await mnIdb('snt','readonly',o=>o.getAllKeys())||[]).forEach(k=>MN.snt.add(k))}catch(e){}})())}
// Word ranks: entry id to its place in the frequency list. Saved in this browser after the first download.
function mnFreq(){return MN.fqP||(MN.fqP=(async()=>{let j=null;try{j=await mnIdb('meta','readonly',o=>o.get('freq'))}catch(e){}
  if(!j||j.v!==3){const r=await fetch('dict/freq.json');if(!r.ok)throw new Error('freq '+r.status);j={v:3,d:await r.json()};mnIdb('meta','readwrite',o=>o.put(j,'freq')).catch(()=>{})}
  const m=new Map();j.d.r.forEach((s,i)=>m.set(s,i+1));MN.fq=m;MN.wasei=new Set(j.d.w||[]);return m})().catch(e=>{MN.fqP=null;throw e}))}
const mnRank=seq=>MN.fq?MN.fq.get(seq)||0:0;
// Known words: everything in your cards, mastered and Jiten words included.
function mnKw(){if(MN.kw)return MN.kw;const s=new Set();for(const c of SR.cards.values())if(!c.x&&c.t!=='k')s.add(c.w);return MN.kw=s}
function mnKnownN(){return Math.max(st.words||0,mnKw().size)}
function mnCut(){const p=mnPref().cut;if(p==='none')return Infinity;if(p&&p!=='auto')return +p;const k=mnKnownN();return k>=MNCUT[MNCUT.length-1]?Infinity:MNCUT.find(c=>c>k)}
const mnK=n=>n===Infinity?'no limit':n>=1000?n/1000+'k':String(n);
const mnBand=r=>!r?0:MNCUT.find(c=>r<=c)||MNKEEP;
const mnTop=r=>{const b=mnBand(r);return !b?'rare':b>MNCUT[MNCUT.length-1]?'past the top '+mnK(MNCUT[MNCUT.length-1]):'top '+mnK(b)};
// What kind of word an entry is, for the guide's skip and Master rules.
const MNG=new Set(['prt','aux','aux-v','aux-adj','cop','conj']),MNAF=new Set(['pref','suf','n-suf','n-pref']),MNOLD=['arch','obs','obsc','rare','dated'];
function mnClass(e,w){const ss=e[3]||[],pos=s=>s[0].split(','),misc=s=>s[1].split(',');if(!ss.length)return 'n';
  if(pos(ss[0]).every(p=>MNG.has(p)))return 'g';
  if(ss.every(s=>misc(s).some(m=>MNOLD.includes(m))))return 'o';
  const all=new Set(ss.flatMap(pos)),mm=new Set(ss.flatMap(misc));
  if(all.has('exp')&&ss.every(s=>pos(s).includes('exp'))&&!['id','proverb','yoji'].some(x=>mm.has(x)))return 'p';
  if(ss.every(s=>pos(s).every(p=>MNAF.has(p))))return 'a';
  if(!e[1].length&&e[2].length&&e[2].every(r=>/^[ァ-ヺー・]+$/.test(r[0])))return MN.wasei.has(e[0])?'w':'l';
  if(/^[\p{Script=Han}々]+[ぁ-ゖ][\p{Script=Han}々]+[ぁ-ゖ]+$/u.test(w)&&[...all].some(p=>/^v5|^v1$/.test(p)))return 'c';
  return 'n'}
const mnForms=e=>[...new Set([...e[1].map(k=>k[0]),...e[2].map(r=>r[0])])].slice(0,8);
// When you have far fewer cards here than known words (your SRS lives in Jiten, say), the most common half of your known-word
// count is taken as known, so the list doesn't fill up with words like その and 使う.
function mnFloor(){const K=st.words||0,n=mnKw().size;return n<K*.5?Math.round(K*.5):0}
const mnIsKnown=rec=>{const kw=mnKw();if(rec.fs.some(f=>kw.has(f)))return true;const r=mnRank(rec.id),fl=mnFloor();return !!(fl&&r&&r<=fl)};
// The rule itself: met 3 or more times, inside the cutoff, a word worth a card, not known and not skipped.
function mnGood(rec,cut=mnCut()){if(!rec||rec.sk||rec.n<3||!(rec.cl==='n'||rec.cl==='w'))return false;const r=mnRank(rec.id);if(cut!==Infinity&&(!r||r>cut))return false;return !mnIsKnown(rec)}

// Words in a piece of text, as [start, length, lookup item]. Every place a dictionary word can start is looked up, and the
// split that reads best wins: fewer, more common words, with a cost for hiragana that only spells a word normally written in
// kanji (さんが as 参賀, いるか as 海豚). Intl.Segmenter's boundaries only break ties, since it splits kana-heavy text badly.
const MNSEG=(()=>{try{return new Intl.Segmenter('ja',{granularity:'word'})}catch(e){return null}})();
// Whether an entry is one normally written in hiragana: a kana-only word, a grammar word, or one marked usually kana that has
// this hiragana spelling (ガス is usually kana, but がす is not 瓦斯).
const mnKanaFirst=(it,span)=>{const e=it.e;if(MNG.has(e[3][0]&&e[3][0][0].split(',')[0]))return 1;const hira=span&&e[2].some(r=>r[0]===span||r[0]===it.form);
  return !e[1].length&&(hira||!span)||e[3].length&&e[3][0][1].split(',').includes('uk')&&(hira||!span)?1:0};
const mnKanaToo=(it,span,r)=>{const e=it.e,p=e[3][0]?e[3][0][0].split(','):[];
  return !!(r&&r<=500&&e[2][0]&&e[2][0][0]===span&&e[2][0][1]&&p.some(x=>/^(n|adv|adj-i|adj-na|v1|v5)/.test(x))&&!p.some(x=>/^(pref|suf|n-suf|pn)$/.test(x)))};
function mnCost(it,span){let c=1+it.why.length*.05;const r=mnRank(it.e[0]);if(MN.fq)c+=r?Math.max(0,Math.log2(r/1000))*.25:1.5;
  // A word normally written in kanji, matched in plain hiragana, costs more, and much more when it's rare.
  // Not for the most common nouns, verbs and adjectives, which are often written in kana when that's their main reading
  // (とき for 時 in 寝るとき, ほう for 方, かえる for 帰る). Prefixes and pronouns keep it (おお is rarely 大, なんだ is often なのだ).
  if(/^[ぁ-ゖー]+$/.test(span)&&!mnKanaFirst(it,span)&&!mnKanaToo(it,span,r))c+=MN.fq&&(!r||r>20000)?2.3:.8;
  // ...and more again when the match is one of its less usual readings (にい for 新, in 家にいた).
  if(/^[ぁ-ゖー]+$/.test(span)&&it.e[1].length&&it.e[2][0]&&it.e[2][0][0]!==span&&it.e[2][0][0]!==it.form)c+=.8;
  // A hiragana match that's not in the frequency list at all is a rare word, often one usually in kanji (はないか, a cuttlefish).
  if(MN.fq&&!r&&/^[ぁ-ゖー]{2,}$/.test(span)&&[...dPos(it.e)].every(x=>!MNG.has(x)&&x!=='exp'&&x!=='int'))c+=1.2;
  // A lone hiragana that isn't grammar is rarely a word of its own (き as 葱).
  if(/^[ぁ-ゖ]$/.test(span)&&!MNG.has(it.e[3][0]&&it.e[3][0][0].split(',')[0]))c+=.8;
  // A word written only in katakana, matched in hiragana (すか as スカ, in 何ですか), is almost never that word.
  if(/^[ぁ-ゖー]+$/.test(span)&&!it.e[1].length&&it.e[2].length&&it.e[2].every(r=>/^[ァ-ヺー・]+$/.test(r[0])))c+=1.2;
  // Set phrases cost more, except でしょう and だろう, which are grammar.
  if(it.len>=3&&[...dPos(it.e)].every(x=>x==='exp'||x==='int')&&!/^(でしょう|でしょ|だろう)$/.test(span))c+=1.5;
  // A kanji match that isn't the entry's usual spelling (本 as 元, read もと) costs a little more than the entry spelled that way (本, ほん).
  if(/\p{Script=Han}/u.test(span)&&it.e[1].length&&it.e[1][0][0]!==span&&it.e[1][0][0]!==it.form&&!it.e[1][0][0].startsWith(span))c+=.3;return c}
async function mnTok(s){if(MN.memo.has(s))return MN.memo.get(s);const n=s.length,ends=new Set([0,n]);try{await mnFreq()}catch(e){}
  if(MNSEG)for(const x of MNSEG.segment(s)){ends.add(x.index);ends.add(x.index+x.segment.length)}
  // Choices at each start: the best entry for each length. Longer set phrases cost more, so plain words win unless the phrase saves a lot.
  const at=await Promise.all([...s].map(async(ch,p)=>{if(!dJa.test(s[p]))return [];let res=null;try{res=await dLookup(s.slice(p))}catch(e){return []}if(!res)return [];
    // のでは is almost always の + では (のではないか), so ので before は costs a little more. A word ending in で right before
    // す, しょう or した is almost always cut out of です, でしょう or でした (何ですか is 何 + です + か, not 何で + すか).
    const by=new Map();
    for(const it of res.all||res.items){const span=s.substr(p,it.len),c=mnCost(it,span)-(ends.has(p+it.len)?.1:0)+(span==='ので'&&s[p+2]==='は'?.5:0)+(span.length>1&&/で$/.test(span)&&/^(す|しょう|した)/.test(s.slice(p+it.len))?1.5:0),o=by.get(it.len);if(!o||c<o[1])by.set(it.len,[it,c])}
    return [...by.entries()].map(([len,[it,c]])=>[len,it,c])}));
  // Cheapest path through the text. A Japanese character left out of every word costs more than any one word.
  const best=new Array(n+1).fill(Infinity),from=new Array(n+1);best[0]=0;
  for(let p=0;p<n;p++){if(best[p]===Infinity)continue;const skip=best[p]+(dJa.test(s[p])?2.6:0);if(skip<best[p+1]){best[p+1]=skip;from[p+1]=null}
    for(const [len,it,c] of at[p]){const q=p+len;if(q<=n&&best[p]+c<best[q]){best[q]=best[p]+c;from[q]=[p,len,it]}}}
  const out=[];for(let q=n;q>0;){const f=from[q];if(f){out.push(f);q=f[0]}else q--}out.reverse();
  MN.memo.set(s,out);if(MN.memo.size>800)MN.memo.delete(MN.memo.keys().next().value);return out}
// Text of an element without furigana, with each character's text node and offset so words can be underlined.
function mnText(el){const map=[];let t='';const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('rt,rp')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(w.nextNode()){const n=w.currentNode;for(let i=0;i<n.nodeValue.length;i++){map.push([n,i]);t+=n.nodeValue[i]}}return{t,map}}
function mnSentences(t){const out=[];const re=/[^。！？!?\n]+[。！？!?」』）)]*/g;let m;while((m=re.exec(t)))if(dJa.test(m[0]))out.push([m.index,m[0]]);return out}
// Read an element: count its sentences (when count is true and the sentence is new) and underline words ready to add.
// When a word reaches its 3rd meeting, text already on screen is checked again so it gets its underline there too.
function mnScan(el,count,src){if(!el||!(mnPref().on||wcOn()))return;MN.els.add(el);MN.q=MN.q.then(async()=>{await mnScan1(el,count,src);if(MN.redo){MN.redo=false;for(const x of [...MN.els]){if(!x.isConnected){MN.els.delete(x);continue}if(x!==el)await mnScan1(x,false,src)}}}).catch(()=>{})}
async function mnScan1(el,count,src){if(!el.isConnected)return;await mnLoad();await SR.ready;try{await mnFreq()}catch(e){}
  if(MN.hl)MN.marks=MN.marks.filter(([r,,sp])=>{const n=r.startContainer;if(!n.isConnected||el.contains(n)){if(sp)sp.classList.remove('mn');else MN.hl.delete(r);return false}return true});wcDrop(el);
  const span=WCSPAN&&!!el.closest('#rdr');if(span)wcUnwrap(el);
  let {t,map}=mnText(el);const put=[],snt=[],cut=mnCut(),mine=!!mnPref().on,all=[];
  for(const [at,s0] of mnSentences(t)){const s=s0.replace(/\s+/g,' ').trim(),toks=await mnTok(s0),h=fpHash(s),fresh=mine&&count&&!MN.snt.has(h);all.push([at,toks]);
    if(fresh){MN.snt.add(h);snt.push(h);const once=new Set();
      for(const [p,len,it] of toks){const e=it.e;if(once.has(e[0]))continue;once.add(e[0]);let rec=MN.w.get(e[0]);
        if(!rec){const v=dView(it),cl=mnClass(e,v.w);if(cl==='g')continue;rec={id:e[0],n:0,w:v.w,r:v.r,m:dMeaning(v).slice(0,160),cl,fs:mnForms(e),t0:Date.now()};MN.w.set(e[0],rec)}
        rec.n++;rec.t=Date.now();if(rec.n===3){MN.redo=true;if(mnGood(rec,cut))MN.fresh.add(rec.id)}if(s.length<=120||!rec.s){rec.s=s.slice(0,200);rec.f=s0.substr(p,len)}
        rec.src=src||rec.src||'';put.push(rec)}}}
  const gram=(it,rec)=>(rec?rec.cl:mnClass(it.e,dView(it).w))==='g';
  if(span&&el.isConnected){const w=[];for(const [at,toks] of all)for(const [p,len,it] of toks)if(!gram(it,MN.w.get(it.e[0])))w.push([at+p,len]);wcWrap(map,w);map=mnText(el).map}
  for(const [at,toks] of all)for(const [p,len,it] of toks){const rec=MN.w.get(it.e[0]);if(mine&&rec&&mnGood(rec,cut))mnMark(map,at+p,len,rec.id);
      if(!gram(it,rec))wcMark(map,at+p,len,it)}
  if(put.length)mnIdb('w','readwrite',o=>{put.forEach(r=>o.put(r))}).catch(()=>{});
  if(snt.length)mnIdb('snt','readwrite',o=>{snt.forEach(h=>o.put(1,h))}).catch(()=>{})}
// Underlines use the CSS Highlight API, so the page's own text is never changed.
function mnMark(map,i,len,id){try{if(!window.CSS||!CSS.highlights||!window.Highlight||!map[i]||!map[i+len-1])return;if(!MN.hl){MN.hl=new Highlight();CSS.highlights.set('tsmine',MN.hl)}
  const r=document.createRange(),a=map[i],b=map[i+len-1];r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]+1);const sp=wcSpanOf(map,i,len);if(sp)sp.classList.add('mn');else MN.hl.add(r);MN.marks.push([r,id,sp])}catch(e){}}
function mnUnmark(id){if(!MN.hl)return;MN.marks=MN.marks.filter(([r,x,sp])=>{if(id==null||x===id||!r.startContainer.isConnected){if(sp)sp.classList.remove('mn');else MN.hl.delete(r);return false}return true})}
const mnClear=()=>{mnUnmark(null);MN.els.clear();wcDrop(null)};
// After a book, manga or video closes: if words reached their 3rd meeting there, say how many are ready to mine, with a way to the list.
function mnAfter(){if(!mnPref().on)return;MN.q=MN.q.then(()=>{const n=[...MN.fresh].filter(id=>mnGood(MN.w.get(id))).length;MN.fresh.clear();if(!n)return;
  document.querySelectorAll('.mnnote').forEach(x=>x.remove());const el=document.createElement('div');el.className='svnote mnnote';el.setAttribute('role','status');
  el.innerHTML=`<span>${n} new word${n===1?'':'s'} ready to mine</span><button type="button" class="prim">See them</button><button type="button" class="x" aria-label="Close">×</button>`;
  const go=()=>{clearTimeout(t);el.remove()},t=setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),700)},12000);
  el.querySelector('.prim').onclick=()=>{go();show('words');const f=$('mnFold');if(f)f.open=true;setTimeout(()=>{const c=$('mnCard');if(c)c.scrollIntoView({block:'start',behavior:'smooth'})},50)};el.querySelector('.x').onclick=go;
  document.body.append(el)}).catch(()=>{})}
// After cards change: the known-word list is rebuilt and words now known lose their underline.
function mnKnownChanged(){MN.kw=null;if(!MN.marks.length)return;const gone=new Set();for(const [,id] of MN.marks){const rec=MN.w.get(id);if(rec&&!mnGood(rec))gone.add(id)}gone.forEach(mnUnmark);try{if(!$('p-words').hidden)mnDraw()}catch(e){}}
// Book reader: the paragraphs on screen. Manga: the text boxes on a page. Subtitles: the line showing.
function mnBook(){if(!rd||!(mnPref().on||wcOn()))return;const mine=!!mnPref().on;const sc=$('rScr'),R=sc.getBoundingClientRect(),live=!rd.held&&!rd.idle,src=rd.meta.title||rd.meta.name;let any=false;
  for(const el of rd.leaves){const b=el.getBoundingClientRect(),vis=rd.pref.v?(b.left<R.right&&b.right>R.left):(b.bottom>R.top&&b.top<R.bottom);if(!vis){if(any)break;continue}any=true;
    if(live&&mine&&el._mn!=='c'){el._mn='c';mnScan(el,true,src)}else if(!el._mn){el._mn='m';mnScan(el,false,src)}}}
function mnManga(i,count){if(!mg||!(mnPref().on||wcOn()))return;document.querySelectorAll(`#mView .mpg[data-i="${i}"] .mblk`).forEach(el=>mnScan(el,count&&!mg.held&&!mg.idle,mg.meta.title||mg.meta.name))}
function mnSub(){const el=$('ytSub');if(!el||!yt)return;MN.q=MN.q.then(()=>{mnClear()});mnScan(el,true,yt.title||'YouTube')}

// The lookup popup: one line on what the guide says about this word. Its Acquire button is in the popup itself (words.js).
const MNSAY={g:'Grammar word. Learn it with your grammar, not as a card.',o:'Old or rare word. Skip it.',l:'Loanword. Mark it acquired if you know the English.',a:'Prefix or suffix. Mark it acquired.',
  p:'Set phrase. If its parts already tell you the meaning, Mark it acquired.',c:'Compound verb. Mark it acquired if you know both verbs.'};
async function mnHint(box,it,v,full,ctx){if(!mnPref().on||!box)return;await mnLoad();await SR.ready;try{await mnFreq()}catch(e){}if(!box.isConnected)return;
  const e=it.e,cl=mnClass(e,v.w),rec=MN.w.get(e[0])||{id:e[0],n:0,w:v.w,r:v.r,m:dMeaning(v).slice(0,160),cl,fs:mnForms(e)};if(mnIsKnown(rec))return;
  const r=mnRank(e[0]),cut=mnCut(),inCut=cut===Infinity||r&&r<=cut,seen=`Seen ${rec.n} time${rec.n===1?'':'s'}`,top=mnTop(r);let txt,good=false;
  if(!full&&!'lapc'.includes(cl))return;
  if(MNSAY[cl])txt=MNSAY[cl];
  else if(!ctx)return; // The popup already shows the frequency rank.
  else if(!inCut)txt=`${seen} · ${top}. Outside your top ${mnK(cut)}, so skip it for now.`;
  else if(rec.n<3)txt=`${seen} · ${top}. Add it once you've seen it 3 times.`;
  else{good=true;txt=`${seen} · ${top}. Good one to add.`+(mnAddedToday()>=10?' You have added 10 today already.':'')}
  if(cl==='w'&&inCut)txt='Made-in-Japan English, so it needs a card. '+txt;
  box.className='dlmn'+(good?' good':'');box.textContent=txt;
}
async function mnMaster(rec,v,ctx){await SR.ready;const now=Date.now(),c={id:sId('c'),t:'',w:v?v.w:rec.w,r:v?v.r:rec.r,m:v?dMeaning(v):rec.m,s:ctx&&ctx.sentence||rec.s||'',f:ctx&&ctx.f||rec.f||'',src:ctx&&ctx.src||rec.src||'',n:'',seq:rec.id||0,a:now,u:now,q:sQ0(),sus:2,x:0};
  SR.cards.set(c.id,c);await sPutCards([c]);banner(`Marked ${c.w} as acquired.`);srsChanged()}
function mnAddedToday(){const t0=sMid(Date.now());let n=0;for(const c of SR.cards.values())if(!c.x&&c.t!=='k'&&!c.sus&&c.a>=t0&&c.src!=='Jiten')n++;return n}

// Words page: the words ready to add, most met first; words that use kanji you know come before others met as often.
let mnMore=false;
async function mnDraw(){const box=$('mnList');if(!box)return;const pr=mnPref();$('mnOn').checked=!!pr.on;$('mnCut').value=pr.cut||'auto';
  const cut=mnCut();$('mnCutNow').textContent=pr.cut==='auto'||!pr.cut?`Auto is top ${mnK(cut)} for you now, from ${mnKnownN().toLocaleString()} known words.`:'';
  if(!pr.on){box.innerHTML='<p class="mute small">Word counting is off.</p>';$('mnHead').textContent='';$('mnSum').textContent='Word counting is off';return}
  await mnLoad();await SR.ready;try{await mnFreq()}catch(e){}
  const kk=new Set();for(const w of mnKw())for(const ch of w)if(/\p{Script=Han}/u.test(ch))kk.add(ch);
  const kn=rec=>{const h=[...rec.w].filter(ch=>/\p{Script=Han}/u.test(ch));return h.length&&h.every(ch=>kk.has(ch))?1:0};
  const list=[...MN.w.values()].filter(r=>mnGood(r,cut)).sort((a,b)=>b.n-a.n||kn(b)-kn(a)||(mnRank(a.id)||1e9)-(mnRank(b.id)||1e9)),today=mnAddedToday();
  $('mnHead').textContent=`${list.length} word${list.length===1?'':'s'} ready. Added today: ${today}. The guide says 5 to 10 new words a day.`;
  $('mnSum').textContent=list.length?`${list.length.toLocaleString()} word${list.length===1?'':'s'} ready · ${today} added today`:'No words ready yet';
  const fl=mnFloor();$('mnFloor').hidden=!fl;if(fl)$('mnFloor').textContent=`You have fewer cards here than known words, so the ${fl.toLocaleString()} most common words count as known. Import your Jiten words below and Tsumiage goes by your own list.`;
  if(!list.length){box.innerHTML=`<p class="mute small">${MN.w.size?'Nothing yet. Words show up here once you have seen them 3 times in immersion.':'Read a book, manga or subtitles here, and words you meet 3 times show up in this list.'}</p>`;return}
  const show=mnMore?list.slice(0,200):list.slice(0,12);
  box.innerHTML=show.map(r=>`<div class="mnr" data-id="${r.id}"><div class="mnw"><b lang="ja">${esc(r.w)}</b>${r.r&&r.r!==r.w?` <span class="mute" lang="ja">${esc(r.r)}</span>`:''} <span class="mnn">${r.n}×</span>${kn(r)?'<span class="mnkk">known kanji</span>':''}</div>
    <div class="mnm small">${esc(r.m)}</div>${r.s?`<div class="mns small mute" lang="ja">${sHl(r.s,r.f||'',r.w)}</div>`:''}
    <div class="mnb"><button type="button" class="out" data-mn="add">+ Add</button><button type="button" data-mn="ms">Acquire</button><button type="button" data-mn="sk" aria-label="Skip ${esc(r.w)}">Skip</button></div></div>`).join('')+
    (list.length>show.length?`<button type="button" class="lnk" id="mnMoreB">Show ${Math.min(200,list.length)-show.length} more</button>`:'')}
(function mnBind(){const box=$('mnList');if(!box)return;
  box.onclick=async e=>{if(e.target.id==='mnMoreB'){mnMore=true;return mnDraw()}const b=e.target.closest('[data-mn]');if(!b)return;const rec=MN.w.get(+b.closest('.mnr').dataset.id);if(!rec)return;
    if(b.dataset.mn==='add')await srsAdd({w:rec.w,r:rec.r,m:rec.m,s:rec.s||'',f:rec.f||'',src:rec.src||'',seq:rec.id});
    else if(b.dataset.mn==='ms')await mnMaster(rec);
    else{rec.sk=1;mnIdb('w','readwrite',o=>o.put(rec)).catch(()=>{});mnUnmark(rec.id)}
    mnDraw()};
  $('mnOn').onchange=e=>{st.mine=Object.assign({},st.mine,{on:e.target.checked?1:0});save();if(!e.target.checked)mnClear();mnDraw()};
  $('mnCut').onchange=e=>{st.mine=Object.assign({},st.mine,{cut:e.target.value});save();MN.kw=null;mnClear();mnDraw()};
  $('mnReset').onclick=async()=>{if(!confirm('Clear your skipped words, so they can come back to this list?'))return;await mnLoad();const ch=[];MN.w.forEach(r=>{if(r.sk){delete r.sk;ch.push(r)}});
    if(ch.length)await mnIdb('w','readwrite',o=>{ch.forEach(r=>o.put(r))}).catch(()=>{});banner(ch.length?`${ch.length} skipped word${ch.length===1?'':'s'} can come back.`:'No skipped words.');mnDraw()}})();

// ---------- word lists ----------
// Add many words at once: the Genki word index by lesson (dict/genki.json: word, reading, lesson; meanings come from the dictionary), or a CSV the student uploads.
// Cards from a list carry its id in c.wl, so "Remove" can take out the cards from it that were never studied.
let WLG=null;
async function wlGenki(){if(!WLG){const r=await fetch('dict/genki.json');if(!r.ok)throw new Error('genki '+r.status);WLG=(await r.json()).w}return WLG}
const WLJP=/[぀-ヿ㐀-䶿一-鿿々]/,WLKANA=/^[぀-ヿー・\s]+$/;
// Strip what a dictionary lookup can't match: ～ marks, (な) and other bracket notes, and alternates after ／.
// Brackets: (な) and (の) go, a kana reading after kanji goes, context like (～を) or (眼鏡を) goes, and an optional part like おかえり(なさい) stays in, without the brackets.
// wlBare drops every bracket part, for a second dictionary try.
const WLCTX=/[～〜~]|[をがにでとはへ]$/;
const wlClean=w=>{w=String(w||'');const hasK=/[㐀-䶿一-鿿々]/.test(w.replace(/[（(][^）)]*[）)]/g,''));
  return w.replace(/[（(]([^）)]*)[）)]/g,(m,x)=>/^[なの]$/.test(x)||WLCTX.test(x)||(hasK&&WLKANA.test(x))?'':x).split(/[／\/]/)[0].replace(/[～〜~]/g,'').replace(/\s+/g,'').trim()},
  wlBare=w=>String(w||'').replace(/[（(][^）)]*[）)]/g,'').split(/[／\/]/)[0].replace(/[～〜~]/g,'').replace(/\s+/g,'').trim();
function wlParse(t){t=String(t).replace(/^﻿/,'');const first=t.split(/\r?\n/,1)[0]||'',d=['\t',',',';'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],f='',q=false;const end=()=>{row.push(f);f='';if(row.some(x=>x.trim()))rows.push(row.map(x=>x.trim()));row=[]};
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
    else if(ch==='"'&&!f.trim())q=true;else if(ch===d){row.push(f);f=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;end()}else f+=ch}
  if(f||row.length)end();return rows}
// Column names the upload understands. k is a kanji spelling column, used as the word when a separate kana column holds the reading (the Genki index has both).
const WLH=[['k',/^(kanji|漢字|漢字表記|表記)$/i],['w',/^(word|words|expression|vocab|vocabulary|term|front|japanese|単語|語彙|言葉|ことば|日本語)$/i],['r',/^(reading|readings|kana|furigana|yomi|読み|よみ|かな|ふりがな)$/i],
  ['m',/^(meaning|meanings|english|definition|definitions|gloss|back|translation|英訳|意味|訳)$/i],['s',/^(sentence|example|example sentence|例文)$/i],['n',/^(notes?|memo|メモ|備考)$/i],['l',/^(lesson|chapter|unit|section|課|課数|章)$/i]];
const WLF=[['w','Word'],['k','Kanji spelling'],['r','Reading'],['m','Meaning'],['s','Sentence'],['n','Notes'],['l','Lesson']];
function wlHead(h){const c={};h.forEach((x,i)=>{const k=String(x).replace(/\s+/g,' ').trim();for(const [f,re] of WLH)if(c[f]==null&&re.test(k)){c[f]=i;break}});return c.w!=null||c.k!=null?c:null}
function wlGuess(rows){const c={w:0},n=Math.max(...rows.slice(0,20).map(r=>r.length)),kana=i=>{const v=rows.slice(0,20).map(r=>r[i]).filter(Boolean);return v.length&&v.filter(x=>WLKANA.test(x)).length>=v.length*.7};
  if(n>1){if(kana(1)){c.r=1;if(n>2)c.m=2}else c.m=1}return c}
const wlLesson=v=>{const m=String(v||'').match(/\d+/);return m?+m[0]:null};
function wlItems(rows,c,hdr){const out=[];let skip=0;for(const r of hdr?rows.slice(1):rows){const g=f=>c[f]!=null?String(r[c[f]]||'').trim():'';
    const k=wlClean(g('k')),w0=wlClean(g('w')),w=k||w0,rd=g('r')||(k&&w0&&WLKANA.test(w0)?w0:'');
    if(!w||!WLJP.test(w)){skip++;continue}const raw=g('k')||g('w');
    const b=wlBare(g('k')||g('w'));out.push({w,r:wlClean(rd)===w?'':wlClean(rd),b:b!==w?b:'',m:g('m'),s:g('s'),o:raw,x:g('n'),l:wlLesson(g('l'))})}
  return{items:out,skip}}
// Cards already there: same word with the same reading, or either has no reading.
function wlHave(){const m=new Map();for(const c of sLive())if(c.t!=='k'){if(!m.has(c.w))m.set(c.w,[]);m.get(c.w).push(c)}return m}
const wlFind=(have,it)=>(have.get(it.w)||[]).find(c=>!c.r||!it.r||dHira(c.r)===dHira(it.r)||c.r===it.w);
function wlCount(items){const have=wlHave(),seen=new Set();let had=0,add=0;for(const it of items){const k=it.w+'|'+dHira(it.r);if(seen.has(k))continue;seen.add(k);if(wlFind(have,it))had++;else add++}return{had,add}}
// Each word is matched to its JMdict entry, which gives the card its meaning. When the word as written isn't in JMdict, the card becomes the entry it matched
// (知っています → 知る, 三十分 → 分, 体に気をつける → 気を付ける), and the word as the list wrote it goes in the card's notes.
const WLSV='がかぎきぐくげけごこざさじしずすぜせぞそだたぢちづつでてどとばはびひぶふべへぼほぱはぴひぷふぺへぽほ',wlSei=t=>dHira(String(t||'')).replace(/[がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ]/g,c=>WLSV[WLSV.indexOf(c)+1]).replace(/っ/g,''),
  WLNUM=/^[〇一二三四五六七八九十百千万何0-9０-９]+/,WLPRT=/[をにがではともへ]/g;
async function wlEntry(form,rd,pick,aux){if(!form||!WLJP.test(form))return null;const es=await dGet(form).catch(()=>[]);if(!es.length)return null;
  // Several entries can share a spelling (いる: 居る, 要る, 射る). Take the one matching the reading, then the most frequent, then one usually written in kana.
  const vs=es.map(e=>dView({e,form})),rk=rd?dHira(rd):'',ix=vs.map((v,i)=>i);let c=rk?ix.filter(i=>vs[i].reads.some(x=>dHira(x)===rk)):ix;if(!c.length)c=ix;
  if(pick){const p=c.filter(i=>pick(es[i]));if(p.length)c=p}
  // Order: the spelling's own reading is a common one (もも: 桃, not 百), then usually written in kana, then the word list frequency.
  const fk=dHira(rk||form),pri=i=>es[i][2].some(r=>dHira(r[0])===fk&&r[1])||es[i][1].some(k=>dHira(k[0])===fk&&k[1])?0:1,
    rank=i=>{const r=typeof mnRank==='function'?mnRank(es[i][0]):0;return r||1e9},uk=i=>WLKANA.test(form)&&es[i][3].some(x=>String(x[1]||'').split(',').includes('uk'))?0:1;
  // A grammar ending like そう (looks like) goes after a full word; for a grammar pattern or a ～ item (aux), the grammar entry comes first.
  const ax=i=>{const g=String(es[i][3][0][0]).split(',').some(p=>/^(aux|suf|prt|cop|conj)/.test(p));return aux?(g?0:1):(g?1:0)};
  return vs[c.sort((a,b)=>ax(a)-ax(b)||pri(a)-pri(b)||uk(a)-uk(b)||rank(a)-rank(b)||a-b)[0]]}
async function wlWhole(form){if(!form||!WLJP.test(form))return null;const res=await dLookup(form).catch(()=>null);return res&&res.len===form.length?dView(res.items[0]):null}
async function wlMatch(it){const w=it.w,E=(f,r,p)=>wlEntry(f,r,p,it.loose||/^[～〜~]/.test(it.o||''));
  // The Genki list names the entry for words that share a spelling (なす: eggplant, not 成す).
  if(it.q)for(const f of [w,it.b])if(f){const e=(await dGet(f).catch(()=>[])).find(e=>e[0]===it.q);if(e)return{v:dView({e,form:f}),same:f===w}}
  let v=await E(w,it.r);if(v)return{v,same:1};
  // A grammar pattern with a gap (もし～たら) is matched only as written.
  if(/[^～〜~][～〜~][^～〜~]/.test(it.o||''))return null;
  // Noun + する (勉強する → 勉強).
  if(/する$/.test(w)&&w.length>2){const st=w.slice(0,-2),e=(await dGet(st).catch(()=>[])).find(e=>dPos(e).has('vs'));if(e)return{v:dView({e,form:st})}}
  const tries=[it.b,w.replace(/がる$/,'い'),w.replace(/^[おご]/,''),w.replace(/(ですか|ですね|でした|です)$/,''),w.replace(/[でにをがはともへ]$/,'')].filter(x=>x&&x!==w);
  for(const f of tries)if(v=await E(f))return{v};
  // Conjugated forms and noun + する, as the lookup reads them in a book.
  for(const f of [w,...tries])if(v=await wlWhole(f))return{v};
  // A phrase: the part after a particle or comma, longest first (体に気をつける → 気をつける).
  // Only parts with kanji count, so a short kana piece can't match an unrelated word.
  const cuts=[];w.replace(/[をにがではへ、。,]/g,(m,i)=>{if(i+1<w.length)cuts.push(w.slice(i+1));return m});
  const head=w.split(/[をにがではへ、。,]/)[0];if(head!==w)cuts.push(head);
  // A kana verb after a particle counts too (雨がやむ → やむ), but not a light verb like する or ある, and the head can be a kana word (やけどをする → やけど).
  const isK=f=>/[㐀-䶿一-鿿々]/.test(f),vb=e=>[...dPos(e)].some(p=>/^v/.test(p));
  for(const f of cuts){if(isK(f)&&(f.length>1||f===head)){if(v=await E(f)||await wlWhole(f)||await wlWhole(f.replace(/[でにをがはともへ]$/,'')))return{v}}
    else if(f!==head&&f.length>1&&!/^(する|ある|いる|なる|くる|おる|できる)$/.test(f)){const uk=e=>e[3].some(x=>String(x[1]||'').split(',').includes('uk')),cm=e=>e[1].some(k=>k[1])||e[2].some(r=>r[1]),pr=w[w.length-f.length-1],tr=e=>pr==='を'&&dPos(e).has('vt')||pr==='が'&&dPos(e).has('vi')?1:0,e=(await dGet(f).catch(()=>[])).filter(vb).sort((a,b)=>tr(b)-tr(a)||uk(b)-uk(a)||cm(b)-cm(a))[0];if(e)return{v:dView({e,form:f})}}
    else if(f===head&&f.length>1&&(v=await E(f)))return{v}}
  // A number and a counter (三十分 → 分, 二週間前 → 週間): the entry whose reading shows up in the word's reading, allowing for sound changes like ふん → ぷん.
  const rem=w.replace(WLNUM,'');if(rem&&rem!==w&&it.r){const ir=wlSei(it.r),sf=e=>['ctr','suf','n-suf'].some(p=>dPos(e).has(p)),fit=e=>Math.max(0,...e[2].map(r=>wlSei(r[0])).filter(r=>ir.includes(r)&&(r.length>1||sf(e))).map(r=>r.length)),best=es=>es.map(e=>[e,fit(e)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1])[0];
    let b=best(await dGet(rem).catch(()=>[]));if(b)return{v:dView({e:b[0],form:rem})};
    const res=await dLookup(rem).catch(()=>null);if(res){const x=res.all.map(x=>[x,fit(x.e)]).filter(x=>x[1]).sort((a,b)=>b[0].len-a[0].len||b[1]-a[1])[0];if(x)return{v:dView(x[0])}}}
  return null}
// Last try for grammar patterns, set phrases and compounds: ～, X, … and punctuation are gaps, and each piece is tried on its own (もし～たら → もし,
// ていらっしゃる → いらっしゃる, みたいなX → みたい). A compound that ends in kanji or katakana takes its last part (アジア研究 → 研究); other pieces take their first word.
async function wlLoose(it){const src=String(it.o||it.w).replace(/[（(][^）)]*[）)]/g,''),hasK=p=>/[㐀-䶿一-鿿々]/.test(p),pieces=src.split(/[～〜~…‥XＸ＿_、。，,！!？?\s・]+/).filter(p=>WLJP.test(p)).sort((a,b)=>hasK(b)-hasK(a)||b.length-a.length);
  const tidy=p=>[p,p.replace(/(だ|です)$/,''),p.replace(/^[のてでとはが]/,''),p.replace(/[にのでをはながと]$/,''),p.replace(/^[のてで]/,'').replace(/[にのでをはなだ]$/,'')].filter((x,i,a)=>(x.length>1||hasK(x))&&a.indexOf(x)===i);
  for(const p of pieces)for(const f of tidy(p)){const x=await wlMatch({w:f,r:'',o:f,loose:1});if(x)return{v:x.v}}
  for(const p0 of pieces){const p=p0.replace(/(だ|です)$/,'')||p0;if(/[㐀-䶿一-鿿々ァ-ヿＡ-Ｚa-zA-Z]$/.test(p)){for(let i=1;i<p.length;i++){const f=p.slice(i);if(f.length<2&&p[i-1]!=='の')continue;const ir=wlSei(it.r),v=await wlEntry(f,'',ir?e=>e[2].some(r=>ir.includes(wlSei(r[0]))):null,0);if(v)return{v}}}
    else{const res=await dLookup(p).catch(()=>null);if(res&&res.len>=2)return{v:dView(res.items[0])}}}
  return null}
async function wlAdd(items,wl,srcOf,say){await SR.ready;try{await mnFreq()}catch(e){}const now=Date.now(),need=items.filter(it=>!it.m),miss=[];let done=0;
  const use=(it,x)=>{const v=x.v;it.m=dMeaning(v);it.seq=v.seq;if(x.same){if(!it.r&&v.r!==it.w)it.r=v.r}else{it.w=v.w;it.r=v.r===v.w?'':v.r}},left=[];
  for(let i=0;i<need.length;i+=8){await Promise.all(need.slice(i,i+8).map(async it=>{let x=null;try{x=await wlMatch(it)}catch(e){}done++;if(x)use(it,x);else left.push(it)}));
    if(say&&(i%96===0||i+8>=need.length))say(`Matching words to the dictionary: ${done.toLocaleString()} of ${need.length.toLocaleString()}.`)}
  for(const it of left){let x=null;try{x=await wlLoose(it)}catch(e){}if(x)use(it,x);else miss.push(it.o||it.w)}
  const have=wlHave(),seqs=new Map();for(const c of sLive())if(c.t!=='k'&&c.seq)seqs.set(c.seq+'|'+c.w,c);
  const seen=new Set(),add=[],fill=[];let had=0;
  for(const it of items){const k=it.w+'|'+dHira(it.r);if(seen.has(k))continue;seen.add(k);const c0=wlFind(have,it)||(it.seq&&seqs.get(it.seq+'|'+it.w));
    if(c0){had++;if(!c0.m&&it.m){c0.m=it.m;c0.seq=c0.seq||it.seq||0;c0.u=now;fill.push(c0)}continue}add.push(it)}
  const note=it=>[it.o&&it.o.replace(/\s+/g,'')!==it.w?it.o:'',it.x||''].filter(Boolean).join(' · ');
  const cards=add.map((it,i)=>({id:sId('c'),t:'',w:it.w,r:it.r||'',m:it.m||'',s:it.s||'',f:it.s&&it.s.includes(it.w)?it.w:'',src:srcOf(it),n:note(it),seq:it.seq||0,a:now-(add.length-i)*1000,u:now,q:sQ0(),sus:0,x:0,wl}));
  cards.forEach(c=>SR.cards.set(c.id,c));await sPutCards([...cards,...fill]);srsChanged();
  let ks=[];if(sPref().kf){say&&say('Adding kanji cards…');try{ks=await srsKanjiFor(cards.filter(c=>kjAny(c.w)))}catch(e){}}
  srsChanged();return{added:cards.length,had,kanji:ks.length,miss:[...new Set(miss)]}}
async function wlRemove(wl){await SR.ready;const live=sLive(),gone=new Set(live.filter(c=>c.wl===wl&&!c.sus&&c.q.st===0&&!c.q.reps).map(c=>c.id)),keep=live.filter(c=>!gone.has(c.id));
  // A kanji card stays when a card that isn't being removed still uses it.
  const used=new Set();keep.forEach(c=>{for(const ch of c.w+(c.p||''))used.add(ch)});const now=Date.now(),put=[];
  for(const c of live)if(gone.has(c.id)&&!(c.t==='k'&&used.has(c.w))){c.x=1;c.u=now;put.push(c)}
  await sPutCards(put);srsChanged();return put.filter(c=>c.t!=='k').length}
const wlName=(wl,cs)=>wl==='genki'?'Genki':((cs.find(c=>c.t!=='k')||cs[0]).src||'Word list');
function wlDraw(){if(typeof sDkDraw==='function'){sDkDraw();return}const el=$('wlLists');if(!el)return;const g=new Map();for(const c of sLive())if(c.wl&&c.t!=='k'){if(!g.has(c.wl))g.set(c.wl,[]);g.get(c.wl).push(c)}
  el.innerHTML=[...g].map(([wl,cs])=>{const n=cs.filter(c=>!c.sus&&c.q.st===0&&!c.q.reps).length;
    return`<div class="wlrow"><span><b>${esc(wlName(wl,cs))}</b> <span class="mute small">${cs.length.toLocaleString()} word${cs.length===1?'':'s'}${n?`, ${n.toLocaleString()} not started`:''}</span></span>${n?`<button type="button" class="lnk" data-wlrm="${esc(wl)}">Remove ${n===cs.length?'list':'unstarted'}</button>`:''}</div>`}).join('')}
async function wlOpen(){await SR.ready;let tab='g',file=null,genki=null;
  const opts=(a,b,v)=>{let h='';for(let i=a;i<=b;i++)h+=`<option value="${i}"${i===v?' selected':''}>${i}</option>`;return h};
  const sh=lsheet(`<h3>Add a word list<button class="x" data-close aria-label="Close">×</button></h3>
    <div class="lseg" id="wlSeg" role="tablist"><button type="button" data-k="g" aria-selected="true">Genki</button><button type="button" data-k="f" aria-selected="false">Your file</button></div>
    <div id="wlG"><p class="mute small">Genki 3rd edition vocabulary by lesson, in lesson order. Meanings come from the built-in dictionary.</p>
      <div class="lform2"><label>From lesson<select id="wlA">${opts(1,23,1)}</select></label><label>To lesson<select id="wlB">${opts(1,23,1)}</select></label></div>
      <label class="wlchk"><input type="checkbox" id="wlX"> Include extra words <span class="mute small">(end of lesson and reading sections)</span></label></div>
    <div id="wlF" hidden><p class="mute small">A CSV or tab-separated file. A header row helps: Word, Reading, Meaning, Lesson. Only the word is needed. For an Excel file, save it as CSV first.</p>
      <label class="btnlink wlpick">Choose a file<input type="file" id="wlFile" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" hidden></label> <span class="mute small" id="wlFn"></span>
      <div id="wlFx"></div></div>
    <div id="wlPv"></div><p class="mute small" id="wlSum" aria-live="polite"></p>
    <button type="button" class="prim" id="wlGo" style="width:100%" disabled>Add</button>`),E=s=>sh.el.querySelector(s);
  const pick=()=>{if(tab==='g'){if(!genki)return null;const a=+E('#wlA').value,b=+E('#wlB').value,lo=Math.min(a,b),hi=Math.max(a,b),x=E('#wlX').checked;
      return{items:genki.filter(e=>e[2]>=lo&&e[2]<=hi&&(x||!e[3])).map(e=>{const w=wlClean(e[0]),r=wlClean(e[1]),b=wlBare(e[0]);return{w,r:r===w?'':r,b:b!==w?b:'',m:'',s:'',o:e[0],x:e[4]||'',l:e[2],q:e[5]||0}}),wl:'genki',src:it=>'Genki L'+it.l,what:lo===hi?`Genki lesson ${lo}`:`Genki lessons ${lo} to ${hi}`}}
    if(!file)return null;const {items}=wlItems(file.rows,file.c,file.hdr);let its=items;
    if(file.c.l!=null&&file.lo!=null){const a=+E('#wlLa').value,b=+E('#wlLb').value,lo=Math.min(a,b),hi=Math.max(a,b);its=items.filter(it=>it.l==null||(it.l>=lo&&it.l<=hi))}
    return{items:its,wl:'f:'+file.name,src:()=>file.name,what:file.name}};
  const show=()=>{const p=pick(),go=E('#wlGo'),pv=E('#wlPv');if(!p){pv.innerHTML='';E('#wlSum').textContent=tab==='g'?(genki?'':'Loading the Genki list…'):'';go.disabled=true;go.textContent='Add';return}
    const {had,add}=wlCount(p.items);
    pv.innerHTML=p.items.length?`<table class="wltab"><tr><th>Word</th><th>Reading</th>${p.items.some(x=>x.m)?'<th>Meaning</th>':''}</tr>${p.items.slice(0,5).map(it=>`<tr><td lang="ja">${esc(it.w)}</td><td lang="ja">${esc(it.r)}</td>${p.items.some(x=>x.m)?`<td>${esc(it.m)}</td>`:''}</tr>`).join('')}</table>`:'';
    E('#wlSum').textContent=p.items.length?`${add.toLocaleString()} new word${add===1?'':'s'}`+(had?`, ${had.toLocaleString()} already in your cards`:'')+(file&&tab==='f'&&file.skip?`. Skipped ${file.skip} row${file.skip===1?'':'s'} with no Japanese word.`:'.'):'No words found.';
    go.disabled=!add;go.textContent=add?`Add ${add.toLocaleString()} word${add===1?'':'s'}`:'Add'};
  const fx=()=>{const box=E('#wlFx');if(!file){box.innerHTML='';return}const n=Math.max(...file.rows.slice(0,50).map(r=>r.length)),names=file.rows[0].map((x,i)=>file.hdr&&x?x:'Column '+(i+1));
    const ls=wlItems(file.rows,file.c,file.hdr).items.map(it=>it.l).filter(v=>v!=null),lo=ls.length?Math.min(...ls):null,hi=ls.length?Math.max(...ls):null;file.lo=file.c.l!=null&&lo!=null&&hi>lo?lo:null;
    box.innerHTML=(file.lo!=null?`<div class="lform2"><label>From lesson<select id="wlLa">${opts(lo,hi,lo)}</select></label><label>To lesson<select id="wlLb">${opts(lo,hi,hi)}</select></label></div>`:'')+
      `<details class="fold wlcols"><summary><span>Columns<small>Change which column is which</small></span></summary><label class="wlchk"><input type="checkbox" id="wlHd"${file.hdr?' checked':''}> First row is a header</label><div class="lform2">${WLF.map(([f,t])=>`<label>${t}<select data-col="${f}"><option value="">None</option>${Array.from({length:n},(_,i)=>`<option value="${i}"${file.c[f]===i?' selected':''}>${esc(names[i]||'Column '+(i+1))}</option>`).join('')}</select></label>`).join('')}</div></details>`;
    const fold=E('.wlcols');if(file.open)fold.open=true;fold.ontoggle=()=>{file.open=fold.open}};
  sh.el.addEventListener('change',async e=>{const t=e.target;
    if(t.id==='wlFile'){const f=t.files&&t.files[0];if(!f)return;let txt='';try{txt=await f.text()}catch(x){E('#wlSum').textContent='That file couldn\'t be read.';return}
      if(/\.(xlsx?|numbers|ods)$/i.test(f.name)||txt.startsWith('PK')){file=null;E('#wlFn').textContent='';fx();show();E('#wlSum').textContent='That looks like a spreadsheet file. Save it as CSV first, then choose the CSV.';return}
      const rows=wlParse(txt);if(!rows.length){E('#wlSum').textContent='That file is empty.';return}const h=wlHead(rows[0]);
      file={name:f.name.replace(/\.[^.]+$/,''),rows,hdr:!!h,c:h||wlGuess(rows)};file.skip=wlItems(rows,file.c,file.hdr).skip;E('#wlFn').textContent=f.name;fx();show();return}
    if(t.id==='wlHd'&&file){file.hdr=t.checked;file.skip=wlItems(file.rows,file.c,file.hdr).skip;fx();show();return}
    if(t.dataset.col&&file){if(t.value==='')delete file.c[t.dataset.col];else file.c[t.dataset.col]=+t.value;file.skip=wlItems(file.rows,file.c,file.hdr).skip;fx();show();return}
    show()});
  sh.el.addEventListener('click',async e=>{const b=e.target.closest('#wlSeg [data-k]');if(b){tab=b.dataset.k;E('#wlSeg').querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',x===b));E('#wlG').hidden=tab!=='g';E('#wlF').hidden=tab!=='f';show();return}
    if(e.target.id!=='wlGo')return;const p=pick();if(!p)return;const go=E('#wlGo'),sum=E('#wlSum');go.disabled=true;sh.el.querySelectorAll('select,input,#wlSeg button').forEach(x=>x.disabled=true);
    const say=m=>{sum.textContent=m};say('Adding words…');
    try{const r=await wlAdd(p.items,p.wl,p.src,say);sh.close();
      banner(`Added ${r.added.toLocaleString()} word${r.added===1?'':'s'} from ${p.what}.`+(r.had?` ${r.had.toLocaleString()} ${r.had===1?'was':'were'} already in your cards.`:'')+(r.kanji?` ${r.kanji} kanji card${r.kanji===1?'':'s'} come first.`:'')+(r.miss.length?` ${r.miss.length} had no dictionary match, so ${r.miss.length===1?'its card has':'their cards have'} no meaning yet.`:''))}
    catch(x){say('Something went wrong adding the words. Try again.');go.disabled=false;sh.el.querySelectorAll('select,input,#wlSeg button').forEach(x=>x.disabled=false)}});
  show();try{genki=await wlGenki()}catch(x){E('#wlSum').textContent='The Genki list couldn\'t load. Check your connection.';return}show()}
(function wlBind(){const o=$('wlOpen');if(!o)return;o.onclick=wlOpen;
  $('wlLists').onclick=async e=>{const b=e.target.closest('[data-wlrm]');if(!b)return;const wl=b.dataset.wlrm,cs=sLive().filter(c=>c.wl===wl&&c.t!=='k'),n=cs.filter(c=>!c.sus&&c.q.st===0&&!c.q.reps).length;
    if(!confirm(`Remove ${n.toLocaleString()} card${n===1?'':'s'} from ${wlName(wl,cs)} that you haven't started? Cards you've studied stay.`))return;const k=await wlRemove(wl);banner(`Removed ${k.toLocaleString()} card${k===1?'':'s'}.`)}})();

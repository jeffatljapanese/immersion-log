// ---------- kanji panel and example sentences ----------
// Kanji facts come from KANJIDIC2 and their parts from KRADFILE (both EDRDG, CC BY-SA 4.0), built into dict/kanji.json by tools/kanjidata.py.
// Stroke order diagrams are KanjiVG (Ulrich Apel, CC BY-SA 3.0), loaded from the KanjiVG project's GitHub when a kanji is opened.
// Example sentences are from Tatoeba (CC BY 2.0 FR), loaded from Tatoeba's public API; each recording has its own licence and speaker.
const KRAD='一丨丶丿乙亅二亠人儿入八冂冖冫几凵刀力勹匕匚匸十卜卩厂厶又口囗土士夂夊夕大女子宀寸小尢尸屮山巛工己巾干幺广廴廾弋弓彐彡彳心戈戶手支攴文斗斤方无日曰月木欠止歹殳毋比毛氏气水火爪父爻爿片牙牛犬玄玉瓜瓦甘生用田疋疒癶白皮皿目矛矢石示禸禾穴立竹米糸缶网羊羽老而耒耳聿肉臣自至臼舌舛舟艮色艸虍虫血行衣襾見角言谷豆豕豸貝赤走足身車辛辰辵邑酉釆里金長門阜隶隹雨青非面革韋韭音頁風飛食首香馬骨高髟鬥鬯鬲鬼魚鳥鹵鹿麥麻黃黍黑黹黽鼎鼓鼠鼻齊齒龍龜龠';
let KJD=null,kjP=null;const KJV='k3',kjSvg=new Map();
function kjLoad(){if(KJD)return Promise.resolve(KJD);return kjP||(kjP=(async()=>{let d=null;try{const v=await dIdb('readonly',o=>o.get('kanji'));if(v&&v.v===KJV)d=v.d}catch(e){}
  if(!d){const r=await fetch('dict/kanji.json');if(!r.ok)throw new Error('kanji '+r.status);d=(await r.json()).k;dIdb('readwrite',o=>o.put({v:KJV,d},'kanji')).catch(()=>{})}
  KJD=d;return d})().catch(e=>{kjP=null;throw e}))}
// The most frequent words that use each kanji, up to 20, from dict/kwords.json (tools/kanjiwords.py: JMdict words in wordfreq order).
let KJW=null,kjwP=null;const KJWV='w1';
function kjwLoad(){if(KJW)return Promise.resolve(KJW);return kjwP||(kjwP=(async()=>{let d=null;try{const v=await dIdb('readonly',o=>o.get('kwords'));if(v&&v.v===KJWV)d=v.d}catch(e){}
  if(!d){const r=await fetch('dict/kwords.json');if(!r.ok)throw new Error('kwords '+r.status);d=(await r.json()).k;dIdb('readwrite',o=>o.put({v:KJWV,d},'kwords')).catch(()=>{})}
  KJW=d;return d})().catch(e=>{kjwP=null;throw e}))}
const kjCommon=k=>(KJW&&KJW[k]?KJW[k].split(';'):[]).map(x=>{const i=x.indexOf(',');return{w:x.slice(0,i),r:x.slice(i+1)}});
// Your cards with this kanji: 'k' known, 'l' learning (blacklisted words left out).
function kjMine(k){const m=new Map();for(const c of sLive())if(c.t!=='k'&&c.sus!==3&&c.w.includes(k)&&!m.has(c.w))m.set(c.w,kjKnown(c)?'k':'l');return m}
// One common word: the word, its reading, and known or learning if it's in your cards. The kanji page opens it in the dictionary;
// the card back makes it tappable like any Japanese text.
function kjCwItem(x,mine,page){const s=mine.get(x.w),w=page?`<button type="button" class="lnk kjwd" data-dw="${esc(x.w)}" lang="ja">${esc(x.w)}</button>`:`<span class="tslook" lang="ja">${esc(x.w)}</span>`;
  return `<span class="kjcw">${w}${x.r&&x.r!==x.w?`<span class="kjcr" lang="ja">${esc(x.r)}</span>`:''}${s?`<i class="kjst ${s}">${s==='k'?'known':'learning'}</i>`:''}</span>`}
// Card back: the first few common words (the anchor word left out, it shows above). Fills in once the list has loaded.
function kjCwBack(k,skip){const box=`<div class="srvcw" data-cw="${esc(k)}" data-skip="${esc(skip||'')}"></div>`;
  kjwLoad().then(()=>document.querySelectorAll('.srvcw[data-cw]').forEach(el=>{if(el.dataset.done)return;el.dataset.done=1;
    const ws=kjCommon(el.dataset.cw).filter(x=>x.w!==el.dataset.skip).slice(0,6);if(!ws.length)return;const mine=kjMine(el.dataset.cw);
    el.innerHTML=`<span class="mute small">Common words</span><div class="kjcws">${ws.map(x=>kjCwItem(x,mine,0)).join('')}</div>`})).catch(()=>{});
  return box}
const kjIs=ch=>!!(KJD&&KJD[ch]&&ch!=='々'),kjAny=s=>/[㐀-䶿一-鿿]/.test(s||'');
// A part gets its own card only if it is a jōyō kanji (KANJIDIC grades 1 to 8) with 2+ strokes, so 一 and 乙 don't. Other parts still show in the kanji panel.
const kjTeach=p=>{const x=KJD&&KJD[p];return !!x&&x[0]>=2&&x[1]>=1&&x[1]<=8};
// The parts a kanji is built from, one level down: 晴 → 青 and 日 (not 月, which is already inside 青).
function kjParts(k,all){const x=KJD&&KJD[k];if(!x)return[];const P=[...new Set([...x[8]])].filter(p=>p!==k&&(all?kjIs(p):kjTeach(p)));
  return P.filter(p=>!P.some(q=>q!==p&&(KJD[q][8]||'').includes(p)))}
// Everything to learn before a word, parts before the kanji built from them: 日本 → 日, 木, 本.
function kjOrder(w){const out=[],seen=new Set(),go=k=>{if(seen.has(k))return;seen.add(k);kjParts(k).forEach(go);out.push(k)};
  [...w].filter(kjIs).forEach(go);return out}
function kjUsedIn(k){if(!KJD||!KJD[k])return{label:'Used in',list:[]};const comps=new Set(KJD[k][8]),rank=x=>KJD[x][3]||9999+KJD[x][0];let list,label='Used in';
  const all=Object.keys(KJD).filter(x=>x!==k&&(KJD[x][3]||KJD[x][1]));
  if(comps.has(k)||KRAD.includes(k))list=all.filter(x=>KJD[x][8].includes(k));
  else{const need=[...comps];list=need.length?all.filter(x=>need.every(p=>KJD[x][8].includes(p))&&KJD[x][0]>KJD[k][0]):[]}
  return{label,list:list.sort((a,b)=>rank(a)-rank(b)).slice(0,30)}}
function kjLike(k){if(!KJD||!KJD[k])return[];const A=new Set(KJD[k][8]);if(A.size<2)return[];const s0=KJD[k][0],used=new Set(kjUsedIn(k).list),out=[];
  for(const x in KJD){if(x===k||used.has(x))continue;const v=KJD[x];if(!(v[3]||v[1])||Math.abs(v[0]-s0)>2)continue;const B=new Set(v[8]);let n=0;A.forEach(p=>{if(B.has(p))n++});
    const j=n/(A.size+B.size-n);if(j>=.5)out.push([x,j,v[3]||9999])}
  return out.sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,8).map(x=>x[0])}
// KANJIDIC writes kun readings as く.う (okurigana after the dot) and -prefixes as -; shown here as く(う).
const kjKun=v=>String(v||'').split(/\s+/).filter(Boolean).map(x=>x.replace(/-/g,'').replace(/\.(.+)$/,'($1)')).join(' ');
const kjRead=k=>{const x=KJD&&KJD[k];return x?[x[5],kjKun(x[6])].filter(Boolean).join('、'):''};
const kjChips=(list,cls='')=>list.map(k=>`<button type="button" class="kjc ${cls}" data-kj="${esc(k)}" lang="ja">${esc(k)}</button>`).join('');

// Stroke order from KanjiVG, drawn in the app's colors, with stroke numbers.
async function kjSvgFor(k){const cp=k.codePointAt(0).toString(16).padStart(5,'0');if(kjSvg.has(cp))return kjSvg.get(cp);
  const r=await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${cp}.svg`);if(!r.ok)throw new Error('kanjivg '+r.status);
  const t=await r.text();kjSvg.set(cp,t);return t}
function kjSvgEl(t){const doc=new DOMParser().parseFromString(t,'image/svg+xml'),s=doc.documentElement;if(!s||s.nodeName!=='svg')return null;
  s.querySelectorAll('script,foreignObject,a,image,use').forEach(n=>n.remove());s.querySelectorAll('*').forEach(n=>[...n.attributes].forEach(a=>{if(/^on/i.test(a.name))n.removeAttribute(a.name)}));
  const el=document.importNode(s,true);el.removeAttribute('width');el.removeAttribute('height');el.setAttribute('class','kjsvg');el.setAttribute('role','img');return el}
function kjAnimate(svg){const ps=[...svg.querySelectorAll('[id^="kvg:StrokePaths"] path')];let d=0;
  ps.forEach(p=>{let L=100;try{L=p.getTotalLength()}catch(e){}p.style.transition='none';p.style.strokeDasharray=L;p.style.strokeDashoffset=L});
  svg.getBoundingClientRect();ps.forEach(p=>{const L=+p.style.strokeDasharray||100,t=Math.max(.25,L/120);p.style.transition=`stroke-dashoffset ${t}s linear ${d}s`;p.style.strokeDashoffset=0;d+=t+.08})}
const kjTop=svg=>{const top=svg.querySelector('[id^="kvg:StrokePaths"] > g');if(!top)return[];
  return [...top.children].filter(g=>g.nodeName==='g').map(g=>g.getAttribute('kvg:element')).filter(Boolean)};

// The kanji panel: opens as a sheet over whatever is on screen. Tapping a kanji inside moves the panel to it.
// Your words with this kanji: known means acquired, or reviewed and past learning. Each opens in the dictionary.
const kjKnown=c=>c.sus===2||c.q.st===2&&c.q.reps>0;
const kjWords=list=>list.map(c=>`<button type="button" class="lnk kjwd" data-dw="${esc(c.w)}">${esc(c.w)}</button>`).join('');
async function kjOpen(k){try{await Promise.all([kjLoad(),kjwLoad().catch(()=>{})])}catch(e){banner("The kanji list couldn't load. Check your connection and try again.",true);return}
  dClose();const sh=lsheet('<div id="kjBody"></div>'),box=sh.el.querySelector('#kjBody'),hist=[];
  const draw=k=>{const x=KJD[k]||[0,0,0,0,0,'','','',''],card=sFindK(k),g20=+x[11]>=5?11-x[11]:0,grade=g20?'school grade '+g20:x[1]?(x[1]<=6?'school grade '+x[1]:x[1]===8?'jōyō, secondary school':'name kanji'):'',
      rad=x[4]?KRAD[x[4]-1]:'',ui=kjUsedIn(k),like=kjLike(k),cw=kjCommon(k),cws=new Set(cw.map(x=>x.w)),mm=kjMine(k),mine=sLive().filter(c=>c.t!=='k'&&c.sus!==3&&c.w.includes(k)&&!cws.has(c.w)),knw=mine.filter(kjKnown).slice(0,16),lrn=mine.filter(c=>!kjKnown(c)).slice(0,16),parts=kjParts(k,1);
    box.innerHTML=`<h3><span>${hist.length?'<button type="button" class="kjback" aria-label="Back">‹</button> ':''}Kanji</span><button class="x" data-close aria-label="Close">×</button></h3>
      <div class="kjtop"><div class="kjbig" lang="ja">${esc(k)}</div><div class="kjsvgw" id="kjSvg"><span class="mute small">Loading stroke order…</span></div><button type="button" class="kjplay" id="kjAnim" aria-label="Play strokes" title="Play strokes">▶</button></div>
      <div class="kjm">${esc(x[7]||'')}</div>
      ${x[5]?`<div class="kjr"><span class="mute">On</span> <span lang="ja">${esc(x[5])}</span></div>`:''}${x[6]?`<div class="kjr"><span class="mute">Kun</span> <span lang="ja">${esc(kjKun(x[6]))}</span></div>`:''}
      <div class="mute small">${[x[0]?x[0]+' strokes':'',rad?`radical ${rad} (${x[4]})`:'',grade,x[10]?'JLPT N'+x[10]:'',x[11]?'Kanken '+String(x[11]).replace(/^p/,'pre-'):'',x[3]?'#'+x[3]+' most used':''].filter(Boolean).join(' · ')}</div>
      <div class="kjsec" id="kjParts">${parts.length?`<b>Parts</b><div>${kjChips(parts)}</div>`:''}</div>
      ${ui.list.length?`<div class="kjsec"><b>${ui.label}</b><div>${kjChips(ui.list)}</div></div>`:''}
      ${like.length?`<div class="kjsec"><b>Looks like</b><div>${kjChips(like)}</div></div>`:''}
      ${cw.length?`<div class="kjsec"><b>Common words</b><div class="kjcws">${cw.slice(0,8).map(x=>kjCwItem(x,mm,1)).join('')}</div>${cw.length>8?`<details class="kjmore"><summary>More</summary><div class="kjcws">${cw.slice(8).map(x=>kjCwItem(x,mm,1)).join('')}</div></details>`:''}</div>`:''}
      ${knw.length?`<div class="kjsec"><b>${cw.length?'Your other known words':'Your known words'}</b><div class="kjw" lang="ja">${kjWords(knw)}</div></div>`:''}
      ${lrn.length?`<div class="kjsec"><b>${cw.length?'Other words you\'re learning':'Words you\'re learning'}</b><div class="kjw" lang="ja">${kjWords(lrn)}</div></div>`:''}
      <div class="srsrow">${card?`<button type="button" id="kjCard">Edit kanji card</button><span class="mute small kjdk">Deck: ${esc(sDeckName(sDeckOfC(card)))}</span>`:`<button type="button" class="prim" id="kjAdd">+ Add as a card</button>`}</div>
      <p class="small kjlinks">Look it up: <a href="https://jisho.org/search/${encodeURIComponent(k)}%23kanji" target="_blank" rel="noopener">Jisho</a> · <a href="https://www.kanjidamage.com/kanji/search?utf8=%E2%9C%93&q=${encodeURIComponent(k)}" target="_blank" rel="noopener">Kanji Damage</a></p>
      <p class="mute small">KANJIDIC2 and KRADFILE (EDRDG, CC BY-SA 4.0). JLPT and Kanken levels: <a href="https://github.com/mifunetoshiro/kanjium" target="_blank" rel="noopener">Kanjium</a> (CC BY-SA 4.0); the JLPT levels are Jonathan Waller's unofficial lists. Stroke order: KanjiVG by Ulrich Apel (CC BY-SA 3.0).</p>`;
    const sv=box.querySelector('#kjSvg');kjSvgFor(k).then(t=>{if(!sv.isConnected)return;const el=kjSvgEl(t);if(!el){sv.innerHTML='';return}sv.innerHTML='';sv.append(el);
      if(!parts.length){const tp=kjTop(el).filter(p=>p!==k);if(tp.length)box.querySelector('#kjParts').innerHTML=`<b>Parts</b><div>${kjChips(tp)}</div>`}})
      .catch(()=>{if(sv.isConnected)sv.innerHTML='<span class="mute small">Stroke order couldn\'t load.</span>'});
    const a=box.querySelector('#kjAnim');a.onclick=()=>{const s=box.querySelector('.kjsvg');if(s)kjAnimate(s)};
    const ad=box.querySelector('#kjAdd');if(ad)ad.onclick=async()=>{await srsAddKanji([k],Date.now());draw(k)};
    const ed=box.querySelector('#kjCard');if(ed)ed.onclick=()=>{sh.close();srsEdit(card.id,!!sv)};
    const bk=box.querySelector('.kjback');if(bk)bk.onclick=()=>{draw(hist.pop())}};
  box.addEventListener('click',e=>{const dw=e.target.closest('[data-dw]');if(dw){sh.close();dLookFor(dw.dataset.dw);return}const b=e.target.closest('[data-kj]');if(b){const cur=box.querySelector('.kjbig').textContent;if(b.dataset.kj!==cur){hist.push(cur);draw(b.dataset.kj);box.closest('.lsheet').scrollTop=0}}});
  draw(k)}

// Tatoeba: a sentence with the word, i+1 first (the word is the only one you don't know yet, see ipRank in shadow.js), its English translation (hidden until you point at it or tap it) and a recording when there is one.
// Tatoeba's search answers slowly, so each word's sentences are kept on the device for 30 days (Cache Storage), and review cards
// fetch the next few cards' sentences ahead of time. A search that takes over 10 seconds gives up and offers Try again.
const tbMem=new Map(),tbRk=new Map(),tbWait=new Map(),TBC='ts-tatoeba',TBK=w=>'https://tsumiage.atljapanese.com/__tb/'+encodeURIComponent(w),TBDAY=30*864e5;
async function tbFetch(q){const u=`https://api.tatoeba.org/v1/sentences?lang=jpn&q=${encodeURIComponent(q)}&sort=random&limit=40&trans:lang=eng&include=audios`;
  const ac=typeof AbortController!=='undefined'?new AbortController():null,to=setTimeout(()=>ac&&ac.abort(),10000);
  let r;try{r=await fetch(u,ac?{signal:ac.signal}:undefined)}finally{clearTimeout(to)}if(!r.ok)throw new Error('tatoeba '+r.status);const j=await r.json();
  return (j.data||[]).map(s=>{const tr=[].concat(...(s.translations||[]).map(t=>Array.isArray(t)?t:[t])).find(t=>t&&t.lang==='eng'),au=(s.audios||[])[0];
    return tr?{id:s.id,text:s.text,en:tr.text,audio:au&&au.download_url||'',by:au&&au.author||'',lic:au&&au.license||''}:null}).filter(Boolean).filter(s=>s.text.length<120)}
async function tbStored(w){try{if(!self.caches)return null;const c=await caches.open(TBC),r=await c.match(TBK(w));if(!r)return null;const o=await r.json();return o&&Date.now()-o.t<TBDAY?o.l:null}catch(e){return null}}
async function tbStore(w,l){try{if(!self.caches)return;const c=await caches.open(TBC);await c.put(TBK(w),new Response(JSON.stringify({t:Date.now(),l}),{headers:{'Content-Type':'application/json'}}))}catch(e){}}
function tbGet(w){if(tbMem.has(w))return Promise.resolve(tbMem.get(w));if(tbWait.has(w))return tbWait.get(w);
  const p=(async()=>{let list=await tbStored(w);if(!list){list=await tbFetch(w);
      // Verbs and adjectives change their ending, so try the part that stays the same: 食べる → 食べ.
      if(!list.length&&w.length>=2&&kjAny(w)&&/[ぁ-ん]$/.test(w))list=await tbFetch(w.replace(/[ぁ-ん]+$/,''));tbStore(w,list)}
    tbMem.set(w,list);return list})();
  tbWait.set(w,p);p.then(()=>tbWait.delete(w),()=>tbWait.delete(w));return p}
const tbPre=(a,b)=>(b.audio?1:0)-(a.audio?1:0)||a.text.length-b.text.length;
// Sentences for a card, best first (see ipRank). The order is kept for the session, so a card shows its sentence at once the next time.
const tbRkW=new Map();
function tbReady(c,ms){const k=c.w+'|'+(c.r||'');if(tbRk.has(k))return Promise.resolve(tbRk.get(k));if(tbRkW.has(k))return tbRkW.get(k);
  const p=(async()=>{const l=await tbGet(c.w);if(l.length)await ipRank(l,c,s=>s.text,{pre:tbPre,ms:ms||3500});const out=ipOrder(l,tbPre);tbRk.set(k,out);return out})();
  tbRkW.set(k,p);p.then(()=>tbRkW.delete(k),()=>tbRkW.delete(k));return p}
// Fetch ahead for the next review cards, a couple at a time, so their sentences are ready when the answer shows.
let tbQ=[],tbOn=0;function tbAhead(cs){if(!cs||!cs.length)return;tbQ=cs.filter(c=>c&&c.t!=='k'&&!c.s&&!tbRk.has(c.w+'|'+(c.r||''))).slice(0,6);while(tbOn<2&&tbQ.length)tbRun()}
function tbRun(){const c=tbQ.shift();if(!c)return;tbOn++;tbReady(c,6000).catch(()=>{}).finally(()=>{tbOn--;if(tbQ.length)tbRun()})}
function tbBox(host,c){const w=c.w,hi0=()=>{const s=list[i%list.length];return [c.w,c.w.replace(/[ぁ-ん]+$/,''),c.r].find(x=>x&&s&&s.text.includes(x))||''};host.innerHTML='<div class="tbx"><div class="tbl">Tatoeba example</div><div class="mute small">Loading…</div></div>';let i=-1,list=[];
  const one=()=>{const s=list[i%list.length],hi=[c.w,c.w.replace(/[ぁ-ん]+$/,''),c.r].find(x=>x&&s.text.includes(x));
    const jp=hi?esc(s.text.slice(0,s.text.indexOf(hi)))+'<b>'+esc(hi)+'</b>'+esc(s.text.slice(s.text.indexOf(hi)+hi.length)):esc(s.text);
    host.innerHTML=`<div class="tbx"><div class="tbl">Tatoeba example${list.length>1?' <button type="button" class="lnk" data-tb="next">Another</button>':''}</div>
      <div class="tbj tslook" lang="ja">${jp}${s.audio?` <button type="button" class="dlsay" data-tb="play" aria-label="Play recording">▶</button><button type="button" class="dlsay shbtn" data-tb="sh" aria-pressed="${shHasS(s.id)}" aria-label="${shHasS(s.id)?'In shadowing. Tap to remove':'Add to shadowing'}" title="${shHasS(s.id)?'In shadowing (tap to remove)':'Add to shadowing'}">${SH_MIC}</button>`:''}</div>
      <div class="tbe" tabindex="0" title="Point at it or tap to show the English">${esc(s.en)}</div>
      <div class="tbm mute"><a href="https://tatoeba.org/en/sentences/show/${encodeURIComponent(s.id)}" target="_blank" rel="noopener">Tatoeba #${esc(String(s.id))}</a> · CC BY 2.0 FR${s.audio&&s.by?` · recording by ${esc(s.by)}${s.lic?' ('+esc(s.lic)+')':''}`:''}</div></div>`};
  host.onclick=e=>{const b=e.target.closest('[data-tb]');if(b){e.stopPropagation();if(b.dataset.tb==='next'){i++;one()}else if(b.dataset.tb==='sh'){const s=list[i%list.length];shToggleS({id:s.id,j:s.text,en:s.en,au:s.audio,by:s.by,f:hi0()});one()}else{const s=list[i%list.length];try{new Audio(s.audio).play()}catch(x){}}return}
    const en=e.target.closest('.tbe');if(en)en.classList.toggle('on')};
  const go=()=>tbReady(c,1500).then(l=>{if(!host.isConnected)return;list=l;if(!list.length){host.innerHTML=`<div class="tbx"><div class="tbl">Tatoeba example</div><div class="mute small">Tatoeba has no sentence with ${esc(w)} and an English translation.</div></div>`;return}i=0;one()})
    .catch(()=>{if(host.isConnected)host.innerHTML=`<div class="tbx"><div class="tbl">Tatoeba example</div><div class="mute small">Tatoeba didn't answer in time. <button type="button" class="lnk" data-tbr>Try again</button> · <a href="https://tatoeba.org/en/sentences/search?from=jpn&to=eng&query=${encodeURIComponent(w)}" target="_blank" rel="noopener">Search Tatoeba</a></div></div>`;
      const b=host.querySelector('[data-tbr]');if(b)b.onclick=e=>{e.stopPropagation();host.querySelector('.tbx .mute').textContent='Loading…';go()}});
  go()}

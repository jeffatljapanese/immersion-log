// ---------- Immersion tab: Read, Watch and Listen ----------
// Read holds the files from the Read tab (readtab.js) plus free texts. Aozora Bunko works and Japanese Wikipedia
// articles are turned into a small EPUB in the browser and open in the book reader, so reading time, characters and
// page sync work as for any book. YouTube plays in YouTube's own embedded player and podcasts play from their own
// audio links; time counts toward Listening while they play. Sites whose terms don't allow showing their text here
// open in a new tab with the timer running. Tadoku picture books show their own page images and audio from Tadoku's site,
// unchanged and credited (CC BY-NC-ND 4.0). The list of recommendations is src/catalog.json.
const IMM=__CATALOG__;
const AZ_RAW='https://raw.githubusercontent.com/aozorahack/aozorabunko_text/0984f7dc18a2270bdfd2ff99bf14fd1b3ebb4f65/';
// Every item has a JLPT level, 5 for N5 down to 1 for N1, plus 6 (N6) for titles marked below N5 or complete beginner and 0 (N0) for
// titles marked native. Levels come from what the video, playlist or site title says, except books with a Natively level (nl), which sit at the JLPT level Natively gives (L0-12 N5, L13-19 N4, L20-26 N3, L27-33 N2, L34-40 N1, L41+ N0; Tadoku books at L0 go in N6). Each section lists N6 first and N0 last, and opens the levels that fit
// the student's stage. Jeff's own picks come first in each level; the rest are extras from Tofugu and other lists.
// Tadoku books are ordered by their Natively level (nl), easiest first.
function imPref(){let p={};try{p=JSON.parse(localStorage.getItem(STORE+'-imm')||'{}')}catch(e){}return p}
function imPrefSet(o){try{localStorage.setItem(STORE+'-imm',JSON.stringify(Object.assign(imPref(),o)))}catch(e){}}
const imMine=()=>{const s=curStage();return s<=0?[6,5]:s===1?[5,4]:s===2?[3]:s===3?[2]:[1]};
const onList=t=>st.bc.some(b=>b.t===t)||(st.finished||[]).some(f=>f[2]===t);
function imAddTitle(t,y){if(onList(t)){banner(`${t} is already on your list.`);return}st.bc.unshift({t,y,v:0,r:0});refresh();banner(`Added ${t} to Reading now on the Titles tab.`);imDraw()}
const imPick=x=>x.j?'<span class="impick">Jeff-sensei\'s pick</span> ':'';
// Finished marks: one per item, kept in this browser. A value of 0 means the student took the mark off, so it isn't set again by itself.
const imKey=x=>x.id||'t:'+x.t;
const imDoneAll=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-done')||'{}')}catch(e){return{}}};
function imDoneSet(k,on){const d=imDoneAll();d[k]=on?Date.now():0;try{localStorage.setItem(STORE+'-done',JSON.stringify(d))}catch(e){}}
function imDoneAuto(k){if(!(k in imDoneAll()))imDoneSet(k,true)}
const imIsDone=x=>!!imDoneAll()[imKey(x)];
const imCk=x=>{const d=imIsDone(x);return `<button type="button" class="imck${d?' on':''}" data-done="${esc(imKey(x))}" aria-pressed="${d}" aria-label="${d?'Finished. Tap to take the mark off':'Mark as finished'}" title="${d?'Finished':'Mark as finished'}">✓</button>`};
const imCls=x=>imIsDone(x)?' isdone':'';
const imSub=x=>`<div class="mute small">${imPick(x)}${esc(x.n||'')}</div>`;
function imRow(x,saved){const by=x.a?` <span class="mute small">${esc(x.a)}</span>`:'';
  if(x.k==='az'){const m=saved.get('az:'+x.id),P=m&&m.fp&&(st.pos||{})[m.fp];let pct=0;if(m&&m.total){let p=m.pos||0;if(P&&(+P.t||0)>(m.pt||0))p=P.p;pct=Math.min(100,Math.floor(p/m.total*100))}
    if(pct>=99)imDoneAuto(imKey(x));
    return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<div class="rdb"><b>${esc(x.t)}${by}</b><div class="mute small">Aozora Bunko · ${esc(x.n||'')}${pct?` · ${pct}% read`:''}</div>${pct?`<div class="lbar"><i style="width:${pct}%"></i></div>`:''}</div>
    <span class="rdbtn"><button type="button" class="out" data-azo="${esc(x.id)}">Read</button>${lbxFor(x.id)?`<button type="button" data-azl="${esc(lbxFor(x.id).id)}">Listen</button>`:''}</span></div>`}
  if(x.k==='tdk'){const p=tdkPos()[x.id],c=tdkCount(x),n=c+2,pct=c&&p&&!p.done&&p.p?Math.round((p.p+1)/n*100):0;if(p&&p.done)imDoneAuto(x.id);const dn=imIsDone(x);
    return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<img class="tdkcv" src="${TDK+x.cv}" alt="" loading="lazy" referrerpolicy="no-referrer"><div class="rdb"><b>${esc(x.t)}</b><div class="mute small">${imPick(x)}Tadoku · ${esc(x.n)}${c&&!x.pg?` · ${c} pages`:''}${dn?' · Finished':pct?` · ${pct}% read`:''}</div></div>
    <span class="rdbtn"><button type="button" class="out" data-tdkm="${esc(x.id)}">Read</button></span></div>`}
  if(x.k==='tdka'){const b=x.b0,g='tdk:'+b.id,P=epPos()[g]||{};if(P.done)imDoneAuto(x.id);const dn=imIsDone(x);
    return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<img class="tdkcv" src="${TDK+b.cv}" alt="" loading="lazy" referrerpolicy="no-referrer"><div class="rdb"><b>${esc(b.t)}</b><div class="mute small">Tadoku · ${esc(b.n)}${dn?' · Finished':P.t?' · Started':''}</div></div>
    <span class="rdbtn"><button type="button" class="out" data-tdkl="${esc(b.id)}">Play</button></span></div>`}
  if(x.k==='tat')return `<div class="podshow"><button type="button" class="podh" data-tat="${esc(x.id)}" aria-expanded="false"><span class="rdb"><b>${esc(x.t)}</b>${imSub(x)}</span><span class="podar" aria-hidden="true">›</span></button><div class="podeps" id="ta-${esc(x.id)}" hidden></div></div>`;
  if(x.k==='title'){const on=onList(x.t);return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<div class="rdb"><b>${esc(x.t)} <span class="mute small">${esc(x.y)}</span></b>${imSub(x)}</div>
    <span class="rdbtn">${on?'<span class="mute small">On your list</span>':`<button type="button" data-imadd="${esc(x.t)}" data-y="${esc(x.y)}">Add to Titles</button>`}</span></div>`}
  if(x.k==='yt'){if(!x.ch&&!x.pl)return `<div class="rdrow imrow"><div class="rdb"><b>${esc(x.t)}</b>${imSub(x)}</div>
    <span class="rdbtn"><button type="button" data-ytgo="${esc(x.id)}">YouTube</button></span></div>`;
    const open=imPref().ytch===x.id;return `<div class="podshow"><button type="button" class="podh" data-ytch="${esc(x.id)}" aria-expanded="${open}"><span class="rdb"><b>${esc(x.t)}</b>${imSub(x)}</span><span class="podar" aria-hidden="true">›</span></button><div class="podeps ytvs" id="yv-${esc(x.id)}"${open?'':' hidden'}></div></div>`}
  if(x.k==='pod'){const open=imPref().pod===x.id;return `<div class="podshow${imCls(x)}"><div class="podrow">${imCk(x)}<button type="button" class="podh" data-podt="${esc(x.id)}" aria-expanded="${open}"><span class="rdb"><b>${esc(x.t)}</b>${imSub(x)}</span><span class="podar" aria-hidden="true">›</span></button></div><div class="podeps" id="pe-${esc(x.id)}"${open?'':' hidden'}></div></div>`}
  return `<div class="rdrow imrow${imCls(x)}">${imCk(x)}<div class="rdb"><b>${esc(x.t)}${by}</b>${imSub(x)}</div><span class="rdbtn"><button type="button" data-imgo="${esc(x.id)}">Open</button></span></div>`}
const WPBOX=`<div class="imwp"><b>Japanese Wikipedia</b><div class="mute small">Search for any topic. The article opens in the book reader, so time and characters count like a book.</div>
  <div class="imwpf"><input id="wpQ" type="search" placeholder="Search Wikipedia" aria-label="Search Japanese Wikipedia" enterkeyhint="search"><button type="button" id="wpGo">Search</button><button type="button" id="wpRand">Random</button></div><div id="wpRes"></div></div>`;
async function imLevels(sec){const box=$('im-'+sec+'-lv');if(!box)return;const list=IMM[sec],mine=imMine(),openSet=imPref()['open-'+sec];
  const saved=sec==='read'?new Map((await rMetaAll().catch(()=>[])).filter(m=>m.az).map(m=>[m.id,m])):new Map();
  const wq=$('wpQ')&&$('wpQ').value;
  const grp=imPref().grp||[],gOpen=g=>grp.includes(g)?' open':'';
  const cnt=pre=>`<span class="mute small imcnt" data-pre="${pre}">${pre}</span>`;
  // Listen also lists the Tadoku books that have a read-aloud recording, as audio. They count on the listening timer.
  const tdl=sec==='listen'?IMM.read.filter(x=>x.k==='tdk'&&!x.na&&x.au).map(b=>({id:'tdka:'+b.id,k:'tdka',lv:b.lv,nl:b.nl,t:b.t,b0:b})):[];
  box.innerHTML=[6,5,4,3,2,1,0].map(lv=>{const all=list.concat(tdl).filter(x=>x.lv===lv).sort((a,b)=>(b.j||0)-(a.j||0)||(a.nl??99)-(b.nl??99)),me=mine.includes(lv),open=openSet?openSet.includes(lv):me;
    if(!all.length&&!(sec==='read'&&lv===1))return '';
    const isT=x=>x.k==='tdk'||x.k==='tdka',td=all.filter(isT),yj=all.filter(x=>x.g==='yomu'),pick=all.filter(x=>!isT(x)&&!x.g&&x.j),rest=all.filter(x=>!isT(x)&&!x.g&&!x.j);
    const nls=[...new Set(td.map(x=>x.nl))];
    const tdBox=td.length?`<details class="imgrp" data-g="tdk${lv}"${gOpen('tdk'+lv)}><summary><b>${sec==='listen'?'Tadoku read-aloud books':'Tadoku picture books'}</b> ${cnt(td.length+' books')}</summary>
      <p class="mute small">${sec==='listen'?'Recordings of the free graded readers from NPO多言語多読, easiest first by their level on Natively.':'Free graded readers from NPO多言語多読, easiest first by their level on Natively.'}</p>
      ${nls.map(nl=>{const b=td.filter(x=>x.nl===nl);return `<details class="imgrp sub" data-g="tdk${lv}-${nl}"${gOpen('tdk'+lv+'-'+nl)}><summary>Natively level ${nl} ${cnt(b.length+(b.length===1?' book':' books'))}</summary>${b.map(x=>imRow(x,saved)).join('')}</details>`}).join('')}</details>`:'';
    // YomuJP: only its free articles, one row each, in the site's order (newest first; the site gives no finer level).
    const yjBox=yj.length?`<details class="imgrp" data-g="yomu${lv}"${gOpen('yomu'+lv)}><summary><b>YomuJP articles</b> ${cnt(yj.length+(yj.length===1?' article':' articles'))}</summary>
      <p class="mute small">Free short articles from yomujp.com, newest first. Each opens on YomuJP.</p>${yj.map(x=>imRow(x,saved)).join('')}</details>`:'';
    return `<details class="imlvl" data-lv="${lv}"${open?' open':''}><summary><b>N${lv}</b> ${cnt((all.length+(sec==='read'&&lv===1?1:0))+' to try')}${me?' <span class="imyou">Your level</span>':''}</summary>${sec==='read'&&lv===1?WPBOX:''}${pick.map(x=>imRow(x,saved)).join('')}${tdBox}${yjBox}${rest.map(x=>imRow(x,saved)).join('')}</details>`}).join('');
  imCounts(box);
  box.querySelectorAll('details.imgrp').forEach(d=>d.ontoggle=()=>{const g=new Set(imPref().grp||[]);d.open?g.add(d.dataset.g):g.delete(d.dataset.g);imPrefSet({grp:[...g]})});
  if($('wpQ')){if(wq)$('wpQ').value=wq;$('wpGo').onclick=()=>wpSearch($('wpQ').value);$('wpQ').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();wpSearch($('wpQ').value)}};$('wpRand').onclick=wpRandom}
  box.querySelectorAll('details.imlvl').forEach(d=>d.ontoggle=()=>{const o=[...box.querySelectorAll('details.imlvl')].filter(z=>z.open).map(z=>+z.dataset.lv);imPrefSet({['open-'+sec]:o})});
  const pod=imPref().pod;if(sec==='listen'&&pod&&$('pe-'+pod))podEps(pod);
  const yc=imPref().ytch;if(sec==='watch'&&yc&&$('yv-'+yc))ytVids(yc);}

// Each list's heading counts the finished marks inside it.
function imCounts(box){box.querySelectorAll('details.imlvl,details.imgrp').forEach(d=>{const el=d.querySelector(':scope>summary .imcnt');if(!el)return;const n=[...d.querySelectorAll('.imck.on')].filter(c=>!c.closest('.ytvs')).length;el.textContent=el.dataset.pre+(n?` · ${n} done`:'')})}
function imDoneTap(b){const on=b.getAttribute('aria-pressed')!=='true';imDoneSet(b.dataset.done,on);imDoneUi(b.dataset.done,on)}
function imDoneUi(k,on){
  document.querySelectorAll(`.imck[data-done="${CSS.escape(k)}"]`).forEach(c=>{c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);c.title=on?'Finished':'Mark as finished';c.setAttribute('aria-label',on?'Finished. Tap to take the mark off':'Mark as finished');const r=c.closest('.imrow,.podshow');if(r)r.classList.toggle('isdone',on);const vb=c.closest('.ytvs');if(vb)ytCount(vb)});
  document.querySelectorAll('[id^="im-"][id$="-lv"]').forEach(imCounts)}

// ---- Drawing ----
function imDraw(){if(!$('p-read')||$('p-read').hidden)return;const sec=imPref().sec||'read';
  document.querySelectorAll('#imSeg button').forEach(b=>b.setAttribute('aria-selected',b.dataset.s===sec));
  ['read','watch','listen'].forEach(s=>{const el=$('im-'+s);if(el)el.hidden=s!==sec});
  if(sec==='read')readDraw();imLevels(sec)}
const imDrawListen=()=>imLevels('listen');
const imFind=id=>IMM.read.concat(IMM.watch,IMM.listen).find(x=>x.id===id);
const lbxFor=azid=>IMM.listen.find(x=>x.az===azid);

// ---- YouTube: each channel or playlist opens a list of its videos with thumbnails and a finished check on each ----
// The video list comes from YouTube's own player (a hidden player loads the channel's uploads or the playlist and
// returns its video IDs, newest first for a channel). Titles come from YouTube's oEmbed answer. Both are kept for a day.
const ytLists=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-ytl')||'{}')}catch(e){return{}}};
const ytTitles=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-ytt')||'{}')}catch(e){return{}}};
function ytTitleSet(id,t){const o=ytTitles();o[id]=t;const k=Object.keys(o);if(k.length>3000)k.slice(0,500).forEach(z=>delete o[z]);try{localStorage.setItem(STORE+'-ytt',JSON.stringify(o))}catch(e){}}
const ytListOf=x=>x.pl||('UU'+x.ch.slice(2));
const ytShown={},ytMerged={};
// A row can join several playlists (pls), and a channel row can leave out the videos of its playlists that sit at another level (ex).
const ytPlain=x=>!x.pls&&!(x.ex&&x.ex.length);
async function ytItemIds(x){if(ytPlain(x))return ytIds(ytListOf(x));let ids=[],ok=0;
  for(const l of x.pls||[ytListOf(x)]){try{ids=ids.concat(await ytIds(l));ok++}catch(e){}}if(!ok)throw new Error('none');ids=[...new Set(ids)];
  if(x.ex)for(const l of x.ex){try{const o=new Set(await ytIds(l));ids=ids.filter(v=>!o.has(v))}catch(e){}}
  ytMerged[x.id]=ids;return ids}
function ytCount(box){const x=imFind(box.id.slice(3)),c=x&&(ytPlain(x)?(ytLists()[ytListOf(x)]||{}).v:ytMerged[x.id]),el=box.querySelector('.ytcnt');if(!c||!el)return;const n=c.filter(v=>imIsDone({id:'ytv:'+v})).length;el.textContent=c.length+' videos'+(n?` · ${n} done`:'')}
async function ytIds(list){const c=ytLists()[list];if(c&&Date.now()-c.t<864e5&&c.v.length)return c.v;
  const YT=await ytLoad();const host=document.createElement('div');host.style.cssText='position:fixed;left:-9999px;top:0;width:200px;height:120px';const inner=document.createElement('div');host.append(inner);document.body.append(host);
  try{const v=await new Promise((ok,no)=>{let p,n=0;const tm=setTimeout(()=>no(new Error('time')),15000);
      const poll=()=>{let a=null;try{a=p.getPlaylist()}catch(e){}if(a&&a.length){clearTimeout(tm);ok(a)}else if(++n<40)setTimeout(poll,350);else{clearTimeout(tm);no(new Error('empty'))}};
      p=new YT.Player(inner,{width:200,height:120,playerVars:{listType:'playlist',list,rel:0},events:{onReady:()=>{try{p.cuePlaylist({listType:'playlist',list})}catch(e){}poll()},onError:()=>{}}});host._p=p});
    const o=ytLists();o[list]={t:Date.now(),v};try{localStorage.setItem(STORE+'-ytl',JSON.stringify(o))}catch(e){}return v}
  finally{try{host._p&&host._p.destroy()}catch(e){}host.remove()}}
async function ytTitle(id){const T=ytTitles();if(T[id])return T[id];const u='https://www.youtube.com/watch?v='+id;
  for(const api of ['https://www.youtube.com/oembed?format=json&url=','https://noembed.com/embed?url=']){try{const r=await fetch(api+encodeURIComponent(u));if(r.ok){const j=await r.json();if(j&&j.title){ytTitleSet(id,j.title);return j.title}}}catch(e){}}
  return ''}
const ytvRow=(id,x)=>{const t=ytTitles()[id]||'',v={id:'ytv:'+id};return `<div class="rdrow imrow ytvrow${imCls(v)}" data-vid="${id}">${imCk(v)}<img class="ytth" src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy"><div class="rdb"><b class="ytvt">${t?esc(t):'<span class="mute">Loading the title…</span>'}</b></div>
  <span class="rdbtn"><button type="button" class="out" data-ytv="${id}" data-ytn="${esc(x.id)}">Watch</button></span></div>`};
async function ytVids(xid,more){const x=imFind(xid),box=$('yv-'+xid);if(!x||!box)return;
  if(!more){ytShown[xid]=ytShown[xid]||20;if(!box.innerHTML)box.innerHTML='<p class="mute small">Loading the videos…</p>'}else ytShown[xid]+=20;
  let ids;try{ids=await ytItemIds(x)}catch(e){box.innerHTML=`<p class="mute small">The video list didn't load from YouTube. Check your connection, or <button type="button" class="linkb" data-ytgo="${esc(x.id)}">open it on YouTube</button>.</p>`;return}
  const n=Math.min(ids.length,ytShown[xid]),shown=ids.slice(0,n),done=ids.filter(v=>imIsDone({id:'ytv:'+v})).length;
  box.innerHTML=`<p class="mute small"><span class="ytcnt">${ids.length} videos${done?` · ${done} done`:''}</span> · <button type="button" class="linkb" data-yt="${esc(x.id)}">Play all here</button> · <button type="button" class="linkb" data-ytgo="${esc(x.id)}">YouTube</button></p>`+shown.map(v=>ytvRow(v,x)).join('')+(n<ids.length?`<button type="button" class="linkb" data-ytmore="${esc(x.id)}">Show ${Math.min(20,ids.length-n)} more</button>`:'');
  const need=shown.filter(v=>!ytTitles()[v]);let i=0;const work=async()=>{while(i<need.length){const v=need[i++],t=await ytTitle(v);box.querySelectorAll(`.ytvrow[data-vid="${v}"] .ytvt`).forEach(b=>b.textContent=t||'Untitled video')}};
  await Promise.all([work(),work(),work(),work()])}

// ---- Link-outs: outOpen (outtimer.js) opens the site and starts the timer ----
// ---- Aozora Bunko: text file to EPUB ----
const xesc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function azRuby(s){s=s.replace(/｜([^｜《》]+)《([^》]+)》/g,(m,a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`);
  return s.replace(/([\p{Script=Han}々〆〇ヶ仝※]+)《([^》]+)》/gu,(m,a,b)=>`<ruby>${a}<rt>${b}</rt></ruby>`)}
// Turns Aozora's text format into XHTML: ruby and headings are kept, page breaks become breaks, other notes are dropped.
// The closing information (底本 and the people who typed and checked it) stays, as Aozora's rules ask.
function azToXhtml(raw,x){let L=raw.replace(/\r/g,'').split('\n');const head=[];let i=0;
  while(i<L.length&&L[i].trim()){head.push(L[i]);i++}
  let j=i;while(j<L.length&&!L[j].trim())j++;
  if(/^-{10,}/.test(L[j]||'')){j++;while(j<L.length&&!/^-{10,}/.test(L[j]))j++;j++}
  let end=L.findIndex((l,k)=>k>=j&&/^底本[：:]/.test(l));if(end<0)end=L.length;
  const body=L.slice(j,end),foot=L.slice(end).filter(l=>l.trim());
  const line=l=>{let s=xesc(l),h=0;const hm=s.match(/［＃「[^」]*」は(大|中|小)見出し］/);if(hm)h=hm[1]==='大'?2:hm[1]==='中'?3:4;
    if(/［＃(改ページ|改丁|改見開き|改段)］/.test(s))return '<hr/>';
    s=s.replace(/※［＃[^］]*］/g,'※').replace(/［＃[^］]*］/g,'');s=azRuby(s).replace(/[《》｜]/g,'');
    if(!s.trim())return '';return h?`<h${h}>${s.trim()}</h${h}>`:`<p>${s}</p>`};
  const out=[`<h1>${azRuby(xesc(head[0]||x.t))}</h1>`,...head.slice(1).map(h=>`<p>${azRuby(xesc(h))}</p>`),'<hr/>'];
  for(const l of body){const r=line(l);if(r)out.push(r)}
  out.push('<hr/>',...foot.map(l=>`<p>${xesc(l.replace(/［＃[^］]*］/g,''))}</p>`),
    `<p>出典：青空文庫（https://www.aozora.gr.jp/）図書カード：${xesc(x.card)}</p>`,
    '<p>このファイルは、青空文庫のテキストを Tsumiage の読書画面用に変換したものです。ルビと見出しを変換し、その他の注記を削除しました。表示できない文字は※で示しています。</p>');
  return out.join('\n')}
async function imEpub(title,xhtml,rtl,lang){const te=new TextEncoder(),f=(n,s)=>new File([te.encode(s)],n);
  const page=`<?xml version="1.0" encoding="UTF-8"?>\n<html xmlns="http://www.w3.org/1999/xhtml" lang="${lang}"><head><title>${xesc(title)}</title></head><body>\n${xhtml}\n</body></html>`;
  return(await mZip([f('mimetype','application/epub+zip'),
    f('META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'),
    f('OEBPS/content.opf',`<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${xesc(title)}</dc:identifier><dc:title>${xesc(title)}</dc:title><dc:language>${lang}</dc:language></metadata><manifest><item id="t" href="text.xhtml" media-type="application/xhtml+xml"/></manifest><spine${rtl?' page-progression-direction="rtl"':''}><itemref idref="t"/></spine></package>`),
    f('OEBPS/text.xhtml',page)])).arrayBuffer()}
async function imFetch(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||20000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error('HTTP '+r.status);return r}finally{clearTimeout(t)}}
async function azOpen(id,btn){const x=imFind(id);if(!x)return;const bid='az:'+id;
  const have=(await rMetaAll().catch(()=>[])).find(m=>m.id===bid);if(have){have.opened=Date.now();await rMetaPut(have).catch(()=>{});rOpen(bid);return}
  if(btn){btn.disabled=true;btn.textContent='Getting it…'}
  try{const buf=await(await imFetch(AZ_RAW+x.p)).arrayBuffer(),raw=new TextDecoder('shift_jis').decode(buf);
    const ep=await imEpub(x.t,azToXhtml(raw,x),true,'ja');await rFilePut({id:bid,buf:ep});
    await rMetaPut({id:bid,name:x.t,title:x.t,pos:0,total:0,sec:0,ch:0,opened:Date.now(),az:id,src:'Aozora Bunko'});rOpen(bid)}
  catch(e){banner(e&&e.name==='QuotaExceededError'?'This device is out of room. Remove a book you finished and try again.':`${x.t} couldn't be downloaded. Check your connection and try again.`,true)}
  finally{if(btn){btn.disabled=false;btn.textContent='Read'}}}

// ---- Japanese Wikipedia: an article opens in the book reader, with its credit and license at the end ----
const WP='https://ja.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&';
async function wpSearch(q){const box=$('wpRes');if(!q.trim()){box.innerHTML='';return}box.innerHTML='<p class="mute small">Searching…</p>';
  try{const j=await(await imFetch(WP+'action=opensearch&namespace=0&limit=8&search='+encodeURIComponent(q))).json(),t=j[1]||[];
    box.innerHTML=t.length?t.map(s=>`<div class="rdrow imrow"><div class="rdb"><b>${esc(s)}</b></div><span class="rdbtn"><button type="button" class="out" data-wp="${esc(s)}">Read</button></span></div>`).join(''):'<p class="mute small">No articles with that name. Try other words.</p>'}
  catch(e){box.innerHTML='<p class="mute small">Wikipedia didn\'t answer. Check your connection and try again.</p>'}}
async function wpRandom(){try{const j=await(await imFetch(WP+'action=query&list=random&rnnamespace=0&rnlimit=1')).json();const t=j.query.random[0].title;wpOpen(t)}catch(e){banner("Wikipedia didn't answer. Check your connection and try again.",true)}}
// Keeps the article's paragraphs, headings and lists. Tables, infoboxes, footnote marks, images and edit links are left out.
function wpClean(html){const d=new DOMParser().parseFromString('<div>'+html+'</div>','text/html'),root=d.body.firstChild;
  root.querySelectorAll('table,style,script,sup.reference,.mw-editsection,.navbox,.hatnote,.dablink,.reference,.references,.reflist,figure,.thumb,.gallery,.mw-empty-elt,.noprint,.sistersitebox,.metadata,img,.mwe-math-element,link,meta').forEach(n=>n.remove());
  const out=[];const walk=n=>{for(const c of [...n.children]){const tg=c.tagName.toLowerCase();
    if(/^h[2-4]$/.test(tg)){const t=c.textContent.trim();if(/^(脚注|出典|参考文献|関連項目|外部リンク|注釈)$/.test(t))return 'stop';out.push(`<${tg}>${xesc(t)}</${tg}>`)}
    else if(tg==='p'){const t=c.textContent.trim();if(t)out.push(`<p>${xesc(t)}</p>`)}
    else if(tg==='ul'||tg==='ol'){const li=[...c.children].filter(x=>x.tagName==='LI').map(x=>x.textContent.trim()).filter(Boolean);if(li.length)out.push(`<${tg}>${li.map(t=>`<li>${xesc(t)}</li>`).join('')}</${tg}>`)}
    else if(tg==='div'||tg==='section'){if(walk(c)==='stop')return 'stop'}}};
  walk(root);return out.join('\n')}
async function wpOpen(title){const bid='wp:'+title,have=(await rMetaAll().catch(()=>[])).find(m=>m.id===bid);if(have){have.opened=Date.now();await rMetaPut(have).catch(()=>{});rOpen(bid);return}
  banner(`Getting ${title} from Wikipedia…`);
  try{const j=await(await imFetch(WP+'action=parse&prop=text|revid&redirects=1&disableeditsection=1&disabletoc=1&page='+encodeURIComponent(title))).json();if(!j.parse)throw new Error('missing');
    const t=j.parse.title||title,url='https://ja.wikipedia.org/wiki/'+encodeURIComponent(t.replace(/ /g,'_')),body=wpClean(j.parse.text);
    if(!body.trim())throw new Error('empty');
    const x=`<h1>${xesc(t)}</h1>\n${body}\n<hr/>\n<p>この文章は、ウィキペディア日本語版の記事「${xesc(t)}」（版番号 ${j.parse.revid||''}）をもとにしています。${xesc(url)}</p>\n<p>執筆者は記事の履歴で確認できます。${xesc('https://ja.wikipedia.org/w/index.php?title='+encodeURIComponent(t)+'&action=history')}</p>\n<p>テキストはクリエイティブ・コモンズ 表示-継承 4.0 国際（CC BY-SA 4.0）で提供されています。https://creativecommons.org/licenses/by-sa/4.0/deed.ja</p>\n<p>Tsumiage の読書画面用に、表、画像、脚注などを省いています。</p>`;
    const ep=await imEpub(t,x,false,'ja'),id='wp:'+t;await rFilePut({id,buf:ep});
    await rMetaPut({id,name:t,title:t,pos:0,total:0,sec:0,ch:0,opened:Date.now(),wp:t,src:'Wikipedia'});banner('');rOpen(id)}
  catch(e){banner(`${title} couldn't be opened from Wikipedia. Check your connection and try again.`,true)}}

// ---- Logging time for the YouTube player and podcasts ----
// Time counts only while something is playing. Whole minutes go to Listening as they build up; on close, 30 seconds or more rounds up.
function lgNew(name,link){return{name,link:link||null,sec:0,done:0,on:false}}
function lgCommit(lg,final){if(!lg)return;const left=lg.sec-lg.done,m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;lg.done+=m*60;
  ssLog(lg.cat||1,m,{t:lg.name,src:lg.src||'',link:lg.link});refresh()}
// Audio that plays while the book or manga reader is open counts as Reading there, so it isn't counted twice.
const rdOpenNow=()=>!!(rd||mg);
function lgTick(lg){if(!lg||!lg.on||document.hidden&&lg.vid||lg.aud&&rdOpenNow())return;lg.sec++;if(lg.sec-lg.done>=60)lgCommit(lg,false)}
function lgOpts(lg,addName,y){const now=st.bc.filter(b=>!b.st);return `<option value="">Don't count toward a title</option>`+now.map(b=>`<option value="${esc(b.t)}"${b.t===lg.link?' selected':''}>${esc(b.t)}</option>`).join('')+(addName&&!now.some(b=>b.t===addName)?`<option value="+add">Add “${esc(addName)}” to Titles as ${esc(y)}</option>`:'')}
function lgPick(lg,sel,addName,y){let v=sel.value;if(v==='+add'){if(!onList(addName))st.bc.unshift({t:addName,y,v:0,r:0});v=addName;refresh();banner(`Added ${addName} to Reading now on the Titles tab.`)}lg.link=v||null;sel.innerHTML=lgOpts(lg,addName,y)}
const lgClock=s=>Math.floor(s/60)+':'+pad(s%60);

// ---- YouTube: the official embedded player (IFrame Player API) ----
let ytApi=null,yt=null;
function ytLoad(){if(ytApi)return ytApi;ytApi=new Promise((ok,no)=>{if(window.YT&&window.YT.Player)return ok(window.YT);const prev=window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady=()=>{prev&&prev();ok(window.YT)};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytApi=null;no(new Error('load'))};document.head.append(s)});return ytApi}
function ytParse(u){u=String(u||'').trim();let m=u.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/);const l=u.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
  if(m)return{v:m[1],list:l&&l[1]};if(l)return{list:l[1]};if(/^[A-Za-z0-9_-]{11}$/.test(u))return{v:u};return null}
async function ytOpen(o,name,addName){ytClose();const lg=lgNew(name,(st.bc.find(b=>!b.st&&addName&&b.t===addName)||{}).t);lg.vid=true;lg.src='YouTube';lg.save=!lg.link;
  const w=document.createElement('div');w.id='ytw';w.setAttribute('role','dialog');w.setAttribute('aria-label','YouTube player');
  w.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="ytRec"></button><button type="button" class="prim" id="ytX" aria-label="Save your watching time and close the player">Save</button><select id="ytLink" aria-label="Save to Titles">${ytLinkOpts(lg)}</select></span><b class="rttl" id="ytT">${esc(name)}</b></div>
    <div class="ytbox"><div class="ytfr" id="ytFr"><div id="ytP"></div><div id="ytBar" class="ytbar" hidden title="Drag to move. Drag the corner to resize."><span class="ytbarr" aria-hidden="true"></span></div><div id="ytSub" class="ytsub" lang="ja"></div><button type="button" class="ytfsx" id="ytFsX" aria-label="Leave full screen">×</button></div>
    <p class="mute small" id="ytSt" role="status">Loading the player…</p>
    <div class="ytsubf"><button type="button" id="ytSubPrev" hidden title="Back a line (Shift ←)">‹ Line</button><button type="button" id="ytSubRe" hidden title="Play this line again (R)">Replay</button><button type="button" id="ytSubNext" hidden title="Next line (Shift →)">Line ›</button><button type="button" id="ytLoop" hidden aria-pressed="false" title="Play this line over and over (L)">Loop</button><button type="button" id="ytFs" title="Full screen with the subtitle line (F)">Full screen</button><button type="button" id="ytBarB" aria-pressed="false" title="A black bar to cover subtitles burned into the video (B)">Black bar</button>
      <label class="btnl" id="ytSubAdd">Add subtitles<input type="file" id="ytSubF" accept=".srt,.vtt,.ass,.ssa" hidden></label></div>
    <p class="mute small" id="ytSubNote"></p>
    <details class="how ytmore"><summary>More</summary><label class="mute small ythov"><input type="checkbox" id="ytHov" checked> Pause while I point at the line</label>
      <p class="mute small">Keys: Space play or pause · ← → 5 seconds · Shift ← → line by line · R replay the line · L loop it · V hide the line · B black bar · Z X move the subtitles earlier or later · [ ] slower or faster · M mute · F full screen. Click outside the video first.</p>
      <button type="button" id="ytSubX" hidden>Remove subtitles</button></details></div>`;
  document.body.append(w);yt={lg,w,o,name,add:addName,t:setInterval(ytTick,1000),sub:setInterval(subTick,200),kd:ytKey};
  $('ytX').onclick=ytClose;$('ytRec').onclick=ytHold;$('ytFs').onclick=ytFull;$('ytFsX').onclick=ytFull;subBind();ybBind();subUi();document.addEventListener('keydown',ytKey);$('ytLink').onchange=e=>{const v=e.target.value;lg.save=v==='+vid';lg.link=lg.save?null:v||null;e.target.innerHTML=ytLinkOpts(lg)};
  try{const YT=await ytLoad();if(!yt||yt.w!==w)return;const pv={rel:0,playsinline:1,fs:0,iv_load_policy:3,hl:'ja',cc_lang_pref:'ja',cc_load_policy:1};if(o.list&&!o.v){pv.listType='playlist';pv.list=o.list}else if(o.list)pv.list=o.list;if(o.ids&&o.ids.length)pv.playlist=o.ids.join(',');
    yt.p=new YT.Player('ytP',{width:'100%',height:'100%',videoId:o.v||undefined,playerVars:pv,events:{onReady:()=>{ytSay();ycPost({type:'ping'})},onStateChange:e=>{lg.on=e.data===1||e.data===2&&!!yt&&!!(yt.hp||yt.lp);if(yt)yt.look=lg.on&&e.data!==1;if(e.data===1&&yt)yt.lp=false;if(e.data===0||e.data===2)lgCommit(lg,false);if(e.data===0){if(yt)yt.end=true;try{const v=yt.p.getVideoData().video_id;if(v){imDoneSet('ytv:'+v,true);imDoneUi('ytv:'+v,true)}}catch(_){}}ytSay()},onError:()=>{$('ytSt').textContent="YouTube can't play this here. The owner may have turned off playing on other sites. Use the YouTube button to watch it there."}}})}
  catch(e){$('ytSt').textContent="The YouTube player didn't load. Check your connection and try again."}}
// The timer in the player's top bar counts while the video plays, and also while it's stopped for a word: pointing at the line
// or an open lookup from the line. That pause counts for up to 3 minutes, so a popup left open doesn't run the timer on.
function ytTick(){if(!yt)return;const lg=yt.lg;const c=yt.cur;if(c&&!c.ok){try{const d=yt.p.getVideoData();if(d&&d.video_id===c.v&&d.title){c.t=lg.name=d.title;c.ch=d.author||c.ch;c.ok=1;$('ytT').textContent=d.title}}catch(e){}}let s=-1;try{s=yt.p&&yt.p.getPlayerState?yt.p.getPlayerState():-1}catch(e){}
  const look=s!==1&&(yt.hp&&yt.inSub||!!dPop&&dPop===yt.subPop&&dPop.isConnected);yt.lk=look?(yt.lk||0)+1:0;yt.look=look&&yt.lk<=180;lg.on=s===1||yt.look;lgTick(lg);ytSay()}
function ytSay(){if(!yt)return;recPill($('ytRec'),{sec:yt.lg.sec,on:yt.lg.on,verb:'watching',to:'Listening'});const el=$('ytSt');if(!el||/can't|didn't/.test(el.textContent)&&!yt.lg.on)return;
  el.textContent=yt.look?'Paused while you read. The timer keeps going.':yt.lg.on?'':'Paused. The timer starts again when you play.'}
// Pause on the timer pauses the video. While the video is stopped for a word, it stops that time from counting. Resume plays.
function ytHold(){if(!yt||!yt.p)return;let s=-1;try{s=yt.p.getPlayerState()}catch(e){}try{if(s===1)yt.p.pauseVideo();else if(yt.look){yt.lk=999;yt.look=false;yt.lg.on=false}else yt.p.playVideo()}catch(e){}ytSay()}
// Titles: a watched video is saved on its own, with its channel as the series, like a manga volume. The shelf groups a channel's videos.
function ytLinkOpts(lg){const now=st.bc.filter(b=>!b.st);return `<option value="+vid"${lg.save?' selected':''}>Save this video to Titles</option><option value=""${!lg.save&&!lg.link?' selected':''}>Don't save to Titles</option>`+now.map(b=>`<option value="${esc(b.t)}"${!lg.save&&b.t===lg.link?' selected':''}>${esc(b.t)}</option>`).join('')}
// The video now in the player: its title goes on the bar and on the time it logs. The one before is saved to Titles first.
function ytNow(v){let d={};try{d=yt.p.getVideoData()||{}}catch(e){}if(yt.cur&&yt.cur.v!==v)ytRec();const t=d.title||(yt.cur?'':yt.name)||'YouTube video';
  lgCommit(yt.lg,false);yt.lg.name=t;yt.cur={v,t,ch:d.author||'',s0:yt.lg.sec,ok:!!d.title};yt.end=false;const b=$('ytT');if(b)b.textContent=t}
function ytRec(){const c=yt&&yt.cur;if(!c||!yt.lg.save)return;const sec=yt.lg.sec-c.s0;if(sec<60&&!yt.end)return;const min=Math.max(1,Math.round(sec/60)),d=key(today());
  const f=st.finished.find(f=>f[1]==='YouTube'&&meta(f).v===c.v);if(f){const m=meta(f);m.min=(m.min||0)+min;if(f[0]<d)f[0]=d;f[3]=m}
  else{const m={v:c.v,min,c:'https://i.ytimg.com/vi/'+c.v+'/mqdefault.jpg'};if(c.ch)m.s=c.ch;st.finished.push([d,'YouTube',c.t,m])}
  st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);c.s0=yt.lg.sec;yt.end=false;yt.saved=(yt.saved||0)+1;yt.savedT=c.t}
function ytClose(){if(!yt)return;clearInterval(yt.t);clearInterval(yt.sub);clearTimeout(yt.ot);if(yt.ro)yt.ro.disconnect();document.removeEventListener('keydown',yt.kd);if(document.fullscreenElement&&yt.w.contains(document.fullscreenElement))document.exitFullscreen().catch(()=>{});
  lgCommit(yt.lg,true);ytRec();const n=yt.saved,nt=yt.savedT;try{yt.p&&yt.p.destroy()}catch(e){}yt.w.remove();yt=null;if(n){refresh();banner(n>1?`Saved ${n} videos to Finished on the Titles tab.`:`Saved ${nt} to Finished on the Titles tab.`)}mnAfter()}
// Player keys follow mpv's, with JitenMPV's line keys. YouTube's frame keeps the keyboard after a click on the video, so these work once the page has it back.
function ytPaused(){try{return yt.p.getPlayerState()!==1}catch(e){return true}}
function ytKey(e){if(!yt||!yt.p||!yt.p.getCurrentTime||e.metaKey||e.altKey||document.querySelector('.lscrim'))return;const tg=(e.target&&e.target.tagName)||'';
  if(/^(INPUT|SELECT|TEXTAREA)$/.test(tg)||(e.target&&e.target.isContentEditable))return;const k=e.key.length===1?e.key.toLowerCase():e.key,P=yt.p,stop=()=>{e.preventDefault();e.stopPropagation()};
  if(e.ctrlKey&&!/^Arrow(Left|Right)$/.test(k))return;
  if(k===' '){if(tg==='BUTTON'||tg==='SUMMARY')return;stop();ytPaused()?P.playVideo():P.pauseVideo()}
  else if(k==='ArrowLeft'||k==='ArrowRight'){stop();const d=k==='ArrowRight'?1:-1;if((e.shiftKey||e.ctrlKey)&&yt.cues)yt.go(d);else P.seekTo(Math.max(0,P.getCurrentTime()+d*5),true)}
  else if(k==='r'){if(yt.cues){stop();yt.go(0)}}
  else if(k==='l'){if(yt.cues){stop();ytLoop()}}
  else if(k==='v'){if(yt.cues){stop();const el=$('ytSub');el.classList.toggle('off');banner(el.classList.contains('off')?'Subtitle line hidden. Press V to show it.':'Subtitle line showing.')}}
  else if(k==='z'||k==='x'){if(yt.cues){stop();subDelay(k==='x'?.1:-.1)}}
  else if(k==='b'){stop();ybToggle()}
  else if(k==='['||k===']'){stop();ytRate(k===']'?1:-1)}
  else if(k==='Backspace'){stop();ytRate(0)}
  else if(k==='m'){stop();try{P.isMuted()?P.unMute():P.mute()}catch(_){}}
  else if(k==='f'){stop();ytFull()}
  else if(k==='Escape'&&yt.w.classList.contains('ytbig')&&!dPop){stop();ytFull()}}
// YouTube only plays at its own speeds (0.25× to 2×), so [ and ] step through them. 0 goes back to normal speed.
function ytRate(d){try{const P=yt.p,rs=(P.getAvailablePlaybackRates&&P.getAvailablePlaybackRates())||[.25,.5,.75,1,1.25,1.5,1.75,2];let n=1;
  if(d){const i=rs.indexOf(P.getPlaybackRate());n=rs[Math.max(0,Math.min(rs.length-1,(i<0?rs.indexOf(1):i)+d))]}P.setPlaybackRate(n);banner(`Speed ${n}×`)}catch(e){}}
function ytLoop(){if(!yt||!yt.cues)return;yt.loop=!yt.loop;yt.li=yt.loop?yt.ci:-1;const b=$('ytLoop');b.setAttribute('aria-pressed',yt.loop);b.classList.toggle('prim',yt.loop);
  banner(yt.loop?'Looping this line. Press L or Loop again to stop.':'Stopped looping.')}
// Moves the subtitles against the video, like mpv's Z and X, and keeps the change with the subtitle file.
function subDelay(d){if(!yt)return;yt.sd=Math.round(((yt.sd||0)+d)*10)/10;const v=ytVid(),s=subAll()[v];if(s)subSave(v,Object.assign(s,{d:yt.sd}));yt.ci=-2;subTick(true);
  banner(yt.sd?`Subtitles ${Math.abs(yt.sd).toFixed(1)} s ${yt.sd>0?'later':'earlier'}.`:'Subtitles back on their own timing.')}
// Full screen takes the video and the subtitle line together. Phones that can't do that get the player filling the screen instead.
function ytFull(){if(!yt)return;if(document.fullscreenElement){document.exitFullscreen().catch(()=>{});return}if(yt.w.classList.contains('ytbig')){yt.w.classList.remove('ytbig');return}
  const f=$('ytFr');if(f.requestFullscreen)f.requestFullscreen().catch(()=>{if(yt)yt.w.classList.add('ytbig')});else yt.w.classList.add('ytbig')}

// ---- Podcasts: episodes from Apple's public podcast directory, played from the podcast's own audio link ----
const PCACHE=STORE+'-pods',pc={};
function podCache(){try{return JSON.parse(localStorage.getItem(PCACHE)||'{}')}catch(e){return{}}}
function podCacheSet(id,v){const c=podCache();c[id]=v;try{localStorage.setItem(PCACHE,JSON.stringify(c))}catch(e){}}
// Apple's directory answers plain requests from browsers on most devices; JSONP is the fallback it documents.
function itJsonp(u){return new Promise((ok,no)=>{const cb='__it'+Date.now()+Math.floor(Math.random()*1e4),s=document.createElement('script');const done=v=>{delete window[cb];s.remove();clearTimeout(t)};
  const t=setTimeout(()=>{done();no(new Error('timeout'))},15000);window[cb]=j=>{done();ok(j)};s.onerror=()=>{done();no(new Error('load'))};s.src=u+'&callback='+cb;document.head.append(s)})}
async function itGet(q){const u='https://itunes.apple.com/'+q;try{return await(await imFetch(u,12000)).json()}catch(e){return itJsonp(u)}}
// LibriVox audiobooks list their chapters in catalog.json and play from archive.org, in order.
const ARCH='https://archive.org/download/';
const podTitle=x=>x.az?(imFind(x.az)||x).t:x.t;
async function podLoad(x,force){if(x.eps)return{at:Date.now(),st:1,n:x.t,by:x.by||'',art:'',ap:'',eps:x.eps.map(([t,u,s])=>({t,u:ARCH+u,s,d:0,g:ARCH+u}))};const c=podCache()[x.id];if(c&&!force&&Date.now()-c.at<12*3600e3)return c;
  let cid=x.ap;
  if(!cid){const j=await itGet('search?media=podcast&entity=podcast&limit=15&term='+encodeURIComponent(x.q||x.t)),m=(x.m||[]).map(s=>s.toLowerCase()),xx=(x.x||[]).map(s=>s.toLowerCase());
    const hit=(j.results||[]).find(s=>{const n=String(s.collectionName||'').toLowerCase();return m.every(k=>n.includes(k))&&!xx.some(k=>n.includes(k))});if(!hit)throw new Error('notfound');cid=hit.collectionId}
  const j=await itGet(`lookup?id=${cid}&media=podcast&entity=podcastEpisode&limit=${x.ef?200:40}`),r=j.results||[],show=r.find(s=>s.wrapperType==='track'||s.kind==='podcast')||{};
  const eps=r.filter(s=>s.wrapperType==='podcastEpisode'&&s.episodeUrl).map(s=>({t:String(s.trackName||'').slice(0,200),d:Date.parse(s.releaseDate)||0,u:s.episodeUrl,s:Math.round((s.trackTimeMillis||0)/1000),g:String(s.episodeGuid||s.trackId||s.episodeUrl)})).sort((a,b)=>b.d-a.d);
  if(!eps.length)throw new Error('noeps');
  let all=false;if(x.ef){const f=eps.filter(e=>e.t.toUpperCase().includes(x.ef));if(f.length)eps.splice(0,eps.length,...f);else all=true}
  const v={at:Date.now(),all,n:show.collectionName||x.t,by:show.artistName||'',art:show.artworkUrl100||'',ap:show.collectionViewUrl||'',eps};podCacheSet(x.id,v);return v}
const epPos=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-eps')||'{}')}catch(e){return{}}};
function epPosSet(g,o){const p=epPos();p[g]=Object.assign(p[g]||{},o,{at:Date.now()});const k=Object.keys(p);if(k.length>400)k.sort((a,b)=>p[a].at-p[b].at).slice(0,k.length-400).forEach(z=>delete p[z]);try{localStorage.setItem(STORE+'-eps',JSON.stringify(p))}catch(e){}}
async function podEps(id,force){const x=imFind(id),box=$('pe-'+id);if(!x||!box)return;box.innerHTML='<p class="mute small">Getting episodes…</p>';
  try{const v=await podLoad(x,force),P=epPos();pc[id]=v;
    box.classList.toggle('long',!!v.st);
    box.innerHTML=(v.all?`<p class="mute small">The episode titles don't name a level, so this shows them all.</p>`:'')+`<p class="mute small">${esc(v.by)}${v.ap?` · <a href="${esc(v.ap)}" target="_blank" rel="noopener" data-out="1" data-on="${esc(x.t)}">Apple Podcasts</a>`:''}${x.u?` · <a href="${esc(x.u)}" target="_blank" rel="noopener" data-out="1" data-on="${esc(x.t)}">${v.st?'Recording page':'Show page'}</a>`:''}${x.az?` · <button type="button" class="linkb" data-azo="${esc(x.az)}">Read the text</button>`:''}</p>`+(v.st?v.eps:v.eps.slice(0,20)).map((e,i)=>{const p=P[e.g]||{},done=p.done,pct=!done&&e.s&&p.t?Math.min(99,Math.round(p.t/e.s*100)):0;
      return `<div class="rdrow imrow"><div class="rdb"><b>${esc(e.t)}</b><div class="mute small">${e.d?new Date(e.d).toLocaleDateString():''}${e.s?' · '+Math.round(e.s/60)+' min':''}${done?' · Played':pct?` · ${pct}% played`:''}</div></div><span class="rdbtn"><button type="button" class="out" data-ep="${esc(id)}|${i}">Play</button></span></div>`}).join('')}
  catch(e){box.innerHTML=`<p class="mute small">The episode list didn't load${e&&e.message==='notfound'?" because Apple's podcast directory didn't find this show":''}.${x.u?` You can listen on the <a href="${esc(x.u)}" target="_blank" rel="noopener" data-out="1" data-on="${esc(x.t)}">show's page</a>, and the timer starts when you open it.`:''} <button type="button" class="linkb" data-podr="${esc(id)}">Try again</button></p>`}}
let pod=null;
function podPlay(id,i,link){const v=pc[id],x=imFind(id);if(!v||!v.eps[i])return;const e=v.eps[i],tt=podTitle(x),ty=x.k==='tdk'?'Graded reader':x.az?'Novel':'Podcast';
  if(pod&&pod.e.g===e.g){pod.a.paused?pod.a.play().catch(()=>{}):pod.a.pause();return}podClose();
  const bar=document.createElement('div');bar.id='podbar';bar.setAttribute('role','region');bar.setAttribute('aria-label','Podcast player');
  const show=v.n||x.t;const lg=lgNew(show,link!==undefined?link:(st.bc.find(b=>!b.st&&(b.t===tt||b.t===show))||{}).t);lg.aud=true;lg.src=ty==='Graded reader'?ty:'Podcast';
  // Top row: the timer, Save and where the time counts (the same group in every reader and player), then the episode. Bottom row: playing.
  bar.innerHTML=`<div class="pbrow"><span class="rsess"><button type="button" class="rrec" id="pbRec"></button><button type="button" class="prim" id="pbX" aria-label="Save your listening time and close the player">Save</button><select id="pbLink" aria-label="Count listening time toward">${lgOpts(lg,tt,ty)}</select></span>
    <div class="pbt"><b>${esc(e.t)}</b><span class="mute small" id="pbSt"></span></div></div>
    <div class="pbrow2"><button type="button" id="pbPlay" aria-label="Play">▶</button><button type="button" id="pbBack" aria-label="Back 15 seconds">−15</button><button type="button" id="pbFwd" aria-label="Forward 30 seconds">+30</button><input type="range" id="pbSeek" min="0" max="${e.s||1}" value="0" aria-label="Position"><button type="button" id="pbRate" aria-label="Playback speed">1×</button></div>`;
  document.body.append(bar);document.body.classList.add('haspod');
  const a=new Audio();a.preload='metadata';a.src=e.u;const P=epPos()[e.g];if(P&&P.t&&!P.done)a.currentTime=P.t;
  pod={a,e,id,lg,bar,t:setInterval(()=>{podSync();podSay();if(!a.paused)epPosSet(e.g,{t:Math.floor(a.currentTime)})},1000)};
  a.onplay=()=>{podSync();podSay()};a.onpause=()=>{podSync();podSay()};a.onended=()=>{epPosSet(e.g,{done:1,t:0});podSync();podSay();if(v.st&&v.eps[i+1]){const l=lg.link;setTimeout(()=>{if(pod&&pod.e===e)podPlay(id,i+1,l)},800)}};
  a.onloadedmetadata=()=>{if(isFinite(a.duration))$('pbSeek').max=Math.floor(a.duration);if(P&&P.t&&!P.done&&Math.abs(a.currentTime-P.t)>2)a.currentTime=P.t};
  a.onerror=()=>{$('pbSt').textContent="This episode didn't load. The podcast's host may be down. Try another episode or the show's page."};
  $('pbPlay').onclick=()=>a.paused?a.play().catch(()=>{}):a.pause();$('pbRec').onclick=()=>{const t=podT();t&&t.start?a.pause():a.play().catch(()=>{})};$('pbBack').onclick=()=>a.currentTime=Math.max(0,a.currentTime-15);$('pbFwd').onclick=()=>a.currentTime=a.currentTime+30;
  const rates=[1,1.25,0.75,0.9];$('pbRate').onclick=()=>{const r=rates[(rates.indexOf(a.playbackRate)+1)%rates.length];a.playbackRate=r;$('pbRate').textContent=r+'×'};
  $('pbSeek').oninput=ev=>{a.currentTime=+ev.target.value};$('pbX').onclick=podClose;$('pbLink').onchange=ev=>{lgPick(lg,ev.target,tt,ty);const t=podT();if(t){t.t=lg.link||undefined;save();tShow()}};
  if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:e.t,artist:show,artwork:v.art?[{src:v.art,sizes:'100x100'}]:[]});
    navigator.mediaSession.setActionHandler('play',()=>a.play());navigator.mediaSession.setActionHandler('pause',()=>a.pause());
    navigator.mediaSession.setActionHandler('seekbackward',()=>a.currentTime=Math.max(0,a.currentTime-15));navigator.mediaSession.setActionHandler('seekforward',()=>a.currentTime+=30)}catch(err){}}
  a.play().catch(()=>{});podSay()}
function podSay(){if(!pod)return;const {a,lg}=pod;$('pbPlay').textContent=a.paused?'▶':'❚❚';$('pbPlay').setAttribute('aria-label',a.paused?'Play':'Pause');
  const s=$('pbSeek');if(document.activeElement!==s)s.value=Math.floor(a.currentTime||0);
  const t=podT();recPill($('pbRec'),{sec:t?Math.floor(tElapsed()/1000):0,on:!!(t&&t.start),verb:'listening',to:'Listening',off:!a.paused&&rdOpenNow()?'Counting as Reading in the book':!a.paused&&!podTimerFree()?'Your timer is running':'Paused'});
  if(!/didn't load/.test($('pbSt').textContent)||!a.paused)$('pbSt').textContent=`${lgClock(Math.floor(a.currentTime||0))}${isFinite(a.duration)?' of '+lgClock(Math.floor(a.duration)):''}`}
// A Tadoku book's read-aloud recording plays in the podcast player, so it counts as Listening.
function tdkListen(id){const x=imFind(id);if(!x||!x.au)return;pc[id]={n:x.t,by:'NPO多言語多読',art:TDK+x.cv,eps:[{t:x.t,u:TDK+x.au,g:'tdk:'+x.id,s:0,d:0}]};podPlay(id,0)}
async function azListen(id,btn){const x=imFind(id);if(!x)return;try{const v=await podLoad(x);pc[id]=v;const P=epPos();let i=v.eps.findIndex(e=>!(P[e.g]||{}).done);podPlay(id,i<0?0:i)}catch(e){banner("The recording didn't load. Check your connection and try again.",true)}}
function podClose(){if(!pod)return;clearInterval(pod.t);pod.a.pause();if(!pod.a.ended&&pod.a.currentTime)epPosSet(pod.e.g,{t:Math.floor(pod.a.currentTime)});podSave();pod.a.removeAttribute('src');pod.bar.remove();document.body.classList.remove('haspod');pod=null;if(!$('p-read').hidden&&(imPref().sec||'read')==='listen')imDrawListen()}
addEventListener('pagehide',()=>{const t=podT();if(t&&t.start){t.seen=Date.now();save()}if(yt)lgCommit(yt.lg,true)});
// Podcasts run the Today timer, so it shows while an episode plays. It goes by the clock, so it keeps counting if the screen locks,
// and the time is saved to Listening (and the linked title) when the player closes or another episode starts.
// If the student already started the timer for something else, it's left alone and the podcast isn't counted twice.
const podT=()=>st.timer&&st.timer.pod?st.timer:null;
const podTimerFree=()=>{const t=st.timer;return !t||!(t.start||t.acc)||!!t.pod};
function podSync(){if(!pod)return;const want=!pod.a.paused&&!pod.a.ended&&!rdOpenNow();let t=podT();
  if(want){if(!podTimerFree())return;if(!t)t=st.timer={acc:0,start:0,cat:'1',pod:1};t.t=pod.lg.link||undefined;t.seen=Date.now();
    if(t.start){if(!pod.hb||Date.now()-pod.hb>15000){pod.hb=Date.now();save()}return}t.start=Date.now()}
  else{if(!t||!t.start)return;t.acc+=Date.now()-t.start;t.start=0}
  save();tLoop()}
function podSave(){const t=podT();if(!t)return;const m=Math.round((t.acc+(t.start?Date.now()-t.start:0))/60000);st.timer=null;
  if(m>=1)ssLog(1,m,{t:(pod&&pod.lg&&pod.lg.name)||t.t||'',src:(pod&&pod.lg&&pod.lg.src)||'Podcast',link:t.t});
  tLoop();refresh()}
// After the app was closed mid-episode, stop the timer where the episode was last heard playing and leave it paused to save.
function podTimerFix(){const t=podT();if(t&&t.start){t.acc+=Math.max(0,(t.seen||t.start)-t.start);t.start=0}if(t)delete t.pod}

// ---- Tadoku picture books: the book's own pages and audio from tadoku.org, unchanged, with its credit and license ----
const TDK='https://tadoku.org/japanese/wp-content/uploads/';
const tdkPos=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-tdk')||'{}')}catch(e){return{}}};
function tdkPosSet(id,o){const p=tdkPos();p[id]=Object.assign(p[id]||{},o);try{localStorage.setItem(STORE+'-tdk',JSON.stringify(p))}catch(e){}}
// Most books list only their cover (cv), code (b) and name (s). Their page files are found when the book is read:
// page k is {b}s{kk}-{s}{suffix}.jpg with one of the suffixes below, and the first page number with no file ends the book.
// Found names are kept in this browser, so each page is looked up once.
const TDV=['','-v2','-v3','-1','-scaled','-v4','-2','-v2-scaled'];
const tdkCache=()=>{try{return JSON.parse(localStorage.getItem(STORE+'-tdkpg')||'{}')}catch(e){return{}}};
function tdkCacheSet(id,o){const c=tdkCache();c[id]=Object.assign(c[id]||{pg:[]},o);try{localStorage.setItem(STORE+'-tdkpg',JSON.stringify(c))}catch(e){}}
const tdkKnown=x=>x.pg||(tdkCache()[x.id]||{}).pg||[];
const tdkCount=x=>x.pg?x.pg.length:(tdkCache()[x.id]||{}).end?tdkKnown(x).length:0;
const imgOk=src=>new Promise(r=>{const im=new Image();im.referrerPolicy='no-referrer';im.onload=()=>r(true);im.onerror=()=>r(false);im.src=src});
const tdkBusy={};
function tdkPage(x,k){const kn=tdkKnown(x);if(kn[k-1])return Promise.resolve(kn[k-1]);if(x.pg||!x.b)return Promise.resolve(null);
  const c=tdkCache()[x.id]||{};if(c.end&&k>kn.length)return Promise.resolve(null);
  const key=x.id+':'+k;if(tdkBusy[key])return tdkBusy[key];
  // Most books number their pages from s01; a few start at s00 or s02, so page 1 tries those too and keeps the offset.
  return tdkBusy[key]=(async()=>{if(k>1&&!tdkKnown(x)[0]&&!await tdkPage(x,1))return null;const offs=k===1?[0,-1,1]:[(tdkCache()[x.id]||{}).o||0];
    for(const o of offs){const nn=String(k+o).padStart(2,'0');
      for(const v of TDV){const f=`${x.b}s${nn}-${x.s}${v}.jpg`;if(await imgOk(TDK+f)){const pg=(tdkCache()[x.id]||{pg:[]}).pg.slice();pg[k-1]=f;tdkCacheSet(x.id,{pg,o});return f}}}
    if(k>1&&tdkKnown(x)[k-2]&&navigator.onLine!==false)tdkCacheSet(x.id,{end:1,pg:tdkKnown(x).slice(0,k-1)});
    return null})().finally(()=>{delete tdkBusy[key]})}
let tk=null;
function tdkOpen(id){const x=imFind(id);if(!x)return;tdkClose();const c=tdkCount(x),n=c?c+2:0,P=tdkPos()[id]||{},start=P.done?0:Math.max(0,n?Math.min(P.p||0,n-2):P.p||0);
  const lg=lgNew(x.t,(st.bc.find(b=>!b.st&&b.t===x.t)||{}).t);lg.cat=2;lg.src='Graded reader';
  const w=document.createElement('div');w.id='tdw';w.setAttribute('role','dialog');w.setAttribute('aria-label',x.t);
  w.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="tdRec"></button><button type="button" class="prim" id="tdX" aria-label="Save your reading time and close the book">Save</button><select id="tdLink" aria-label="Count reading time toward">${lgOpts(lg,x.t,'Graded reader')}</select></span><b class="rttl">${esc(x.t)}</b></div>
    <div class="tdpg" id="tdPg"></div>
    <div class="tdnav"><button type="button" id="tdPrev">‹ Back</button><span class="mute small" id="tdN"></span><button type="button" class="prim" id="tdNext">Next ›</button></div>
    <p class="mute small tdcr">${x.cr?esc(x.cr)+' · ':''}NPO多言語多読 · <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.ja" target="_blank" rel="noopener">CC BY-NC-ND 4.0</a></p>`;
  document.body.append(w);
  const a=null;  // The read-aloud recordings are in Listen, so reading time and listening time stay apart.
  tk={x,w,lg,a,n,i:start,seq:0,last:Date.now(),t:setInterval(()=>{if(!tk)return;lg.on=!tk.held&&!document.hidden&&(Date.now()-tk.last<180000||!!(a&&!a.paused));lgTick(lg);tdkSay()},1000)};
  lg.on=true;tdkSay();$('tdX').onclick=tdkClose;$('tdRec').onclick=()=>{if(tk.lg.on)tk.held=true;else{tk.held=false;tk.last=Date.now()}tk.lg.on=!tk.held;tdkSay()};$('tdPrev').onclick=()=>tdkShow(tk.i-1);$('tdNext').onclick=()=>tk.n&&tk.i>=tk.n-1?tdkClose():tdkShow(tk.i+1);
  $('tdLink').onchange=e=>lgPick(lg,e.target,x.t,'Graded reader');
  $('tdPg').onclick=e=>{if(e.target.tagName!=='IMG')return;const r=e.target.getBoundingClientRect();tdkShow(tk.i+(e.clientX<r.left+r.width/3?-1:1))};
  w.onkeydown=e=>{if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();if(!(tk.n&&tk.i>=tk.n-1))tdkShow(tk.i+1)}else if(e.key==='ArrowLeft'){e.preventDefault();tdkShow(tk.i-1)}else if(e.key==='Escape')tdkClose()};
  tdkShow(start);$('tdNext').focus()}
// Reading a Tadoku book in the manga reader, so its text can be read off the pages and words looked up there.
// The cover and pages are downloaded once from tadoku.org, unchanged, and kept in this browser like a manga added by hand,
// with a last page that gives the book's credit and license. If Tadoku's site doesn't let the app download its pages,
// the book opens in the picture viewer instead (pages only, no word lookup).
async function tdkCredit(x){try{const c=document.createElement('canvas');c.width=1000;c.height=1400;const g=c.getContext('2d');if(!g)return null;
  g.fillStyle='#fff';g.fillRect(0,0,1000,1400);g.fillStyle='#111';g.textAlign='center';
  const L=[[x.t,56],[x.cr||'',30],['発行：NPO多言語多読',34],['',20],['クリエイティブ・コモンズ',30],['表示-非営利-改変禁止 4.0 国際ライセンス',30],['CC BY-NC-ND 4.0',30],['',20],['tadoku.org/japanese/book/'+x.pid+'/',28],['Pages shown unchanged from Tadoku\'s site',24]];
  let y=420;for(const [t,f] of L){g.font=f+'px sans-serif';if(t)g.fillText(t,500,y,900);y+=f*1.9}
  const b=await new Promise(r=>c.toBlob(r,'image/png'));return b?new File([b],'zz_credit.png'):null}catch(e){return null}}
async function tdkManga(id,btn){const x=imFind(id);if(!x)return;const mid='tdk:'+x.pid;
  if((await mMetaAll().catch(()=>[])).some(m=>m.id===mid)){mOpen(mid);return}
  const lab=btn?btn.textContent:'',say=t=>{if(btn)btn.textContent=t};if(btn)btn.disabled=true;
  try{const names=[];for(let k=1;k<=80;k++){say(`Finding page ${k}`);const f=await tdkPage(x,k);if(!f)break;names.push(f)}
    if(!names.length)throw{pages:1};
    const all=[x.cv].concat(names),files=[];
    for(const [i,f] of all.entries()){say(`Downloading ${i+1} of ${all.length}`);let r;try{r=await fetch(TDK+f,{mode:'cors',referrerPolicy:'no-referrer'})}catch(e){throw{cors:1}}
      if(!r.ok)throw{pages:1};files.push(new File([await r.blob()],String(i).padStart(3,'0')+'_'+f))}
    const cr=await tdkCredit(x);if(cr)files.push(cr);
    say('Opening…');const buf=await(await mZip(files)).arrayBuffer(),z=await rUnzip(buf),pn=mNames(z);
    const m={id:mid,name:x.t,title:x.t,page:0,pages:pn.length,sec:0,ch:0,ocr:{},tdk:x.id,src:'tadoku.org',opened:Date.now()};
    await mFilePut({id:mid,buf});await mMetaPut(m);mOpen(mid)}
  catch(e){if(e&&e.cors){banner("Tadoku's site doesn't let the app download its pages, so this book opens in the picture viewer, where word lookup isn't available.",true);tdkOpen(id)}
    else if(e&&e.pages){banner("This book's pages didn't load from Tadoku's site, so it opens in the picture viewer.",true);tdkOpen(id)}
    else{console.error(e);banner("The book didn't open in the manga reader, so it opens in the picture viewer.",true);tdkOpen(id)}}
  finally{if(btn){btn.disabled=false;btn.textContent=lab}}}
// i: 0 is the cover, 1 to N the pages, N+1 the credit page. tk.n is N+2 once the number of pages is known, else 0.
function tdkNav(i,end){const n=tk.n;$('tdN').textContent=i===0?'Cover':end?'The end':`${i} / ${n?n-2:'…'}`;$('tdPrev').disabled=i===0;$('tdNext').textContent=end?'Close':'Next ›'}
async function tdkShow(i){if(!tk)return;const {x}=tk;i=Math.max(0,i);if(tk.n)i=Math.min(tk.n-1,i);tk.i=i;tk.last=Date.now();const my=++tk.seq,box=$('tdPg'),book=`https://tadoku.org/japanese/book/${x.pid}/`;
  let src=null,end=!!tk.n&&i===tk.n-1;
  if(i===0)src=TDK+x.cv;
  else if(!end){const known=tdkKnown(x)[i-1];if(!known)box.innerHTML='<p class="mute">Finding the page on Tadoku\'s site…</p>';
    const f=known||await tdkPage(x,i);if(!tk||my!==tk.seq)return;
    if(f)src=TDK+f;
    else if(i===1){box.innerHTML=`<p class="mute">This book's pages didn't load from Tadoku's site. Check your connection, or <a href="${book}" target="_blank" rel="noopener" data-out="2" data-on="${esc(x.t)}">read the book on Tadoku</a>.</p>`;tdkNav(i,false);return}
    else{tk.n=i+1;end=true}}
  if(!end){box.innerHTML=`<img src="${src}" alt="${i?'Page '+i:'Cover'}" referrerpolicy="no-referrer">`;
    box.firstChild.onerror=()=>{box.innerHTML=`<p class="mute">This page didn't load from Tadoku's site. Check your connection, or <a href="${book}" target="_blank" rel="noopener" data-out="2" data-on="${esc(x.t)}">read the book on Tadoku</a>.</p>`};
    tdkPage(x,i+1).then(f=>{if(!tk||tk.x!==x)return;if(f){const im=new Image();im.referrerPolicy='no-referrer';im.src=TDK+f}else if(i>0&&!tk.n&&tdkCount(x)){tk.n=tdkCount(x)+2;if(tk.i===i)tdkNav(i,false)}})}
  else box.innerHTML=`<div class="tdend"><h3>${esc(x.t)}</h3>${x.cr?`<p>${esc(x.cr)}</p>`:''}<p>発行：NPO多言語多読</p>
    <p>この作品は <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.ja" target="_blank" rel="noopener">クリエイティブ・コモンズ 表示-非営利-改変禁止 4.0 国際ライセンス</a> の下に提供されています。</p>
    <p><a href="${book}" target="_blank" rel="noopener">にほんごたどく: this book's page${x.cr?'':', with the author and artist'}</a></p><p class="mute small">Tsumiage shows the book's pages from Tadoku's site without changes.</p></div>`;
  tdkNav(i,end);
  if(end)imDoneSet(x.id,true);
  tdkPosSet(x.id,end?{p:0,done:1}:{p:i,done:i===0?(tdkPos()[x.id]||{}).done||0:0})}
function tdkSay(){if(!tk)return;recPill($('tdRec'),{sec:tk.lg.sec,on:tk.lg.on,verb:'reading',to:'Reading',off:tk.held?'Paused':'Paused, you seemed away'})}
function tdkClose(){if(!tk)return;clearInterval(tk.t);lgCommit(tk.lg,true);if(tk.a){tk.a.pause();tk.a.removeAttribute('src')}tk.w.remove();tk=null;imDraw()}

// ---- Tatoeba: short sentences graded by the JLPT level of their kanji ----
// Kanji levels come from the kanji-data project (MIT license, from KANJIDIC). A sentence is N5 when all its kanji are N5 kanji,
// and N4 when its hardest kanji is N4. Grammar and words aren't checked, so a few sentences can be harder than their level.
const KJLV={};Object.entries(IMM.kanji||{}).forEach(([l,s])=>{for(const ch of s)KJLV[ch]=+l});
function kjLevel(t){let lv=5;for(const ch of t)if(/\p{Script=Han}/u.test(ch)){const k=KJLV[ch]||0;if(k<lv)lv=k}return lv}
const TAT='https://api.tatoeba.org/v1/sentences?lang=jpn&sort=random&limit=100&is_unapproved=no&trans:lang=eng&showtrans:lang=eng';
const tatFit=(x,t)=>{const k=kjLevel(t),n=[...t].length;return x.lv===5?k===5&&n<=22:k===4&&n<=32||k===5&&n>22&&n<=32};
const tatOwner=o=>typeof o==='string'?o:o&&(o.username||o.name)||'';
async function tatShow(id){const x=imFind(id),box=$('ta-'+id);if(!x||!box)return;box.innerHTML='<p class="mute small">Getting sentences…</p>';
  try{const got=[];for(let k=0;k<3&&got.length<10;k++){const j=await(await imFetch(TAT,15000)).json();
      for(const s of j.data||[]){if(got.length>=10)break;const t=String(s.text||'').trim();if(!t||!tatFit(x,t)||got.some(g=>g.t===t))continue;
        const tr=[].concat(...(s.translations||[]).map(z=>Array.isArray(z)?z:[z])).find(z=>z&&z.lang==='eng');if(!tr)continue;
        got.push({id:s.id,t,e:tr.text,o:tatOwner(s.owner),l:s.license||''})}}
    if(!got.length)throw new Error('none');
    box.innerHTML=got.map(g=>`<div class="tatrow"><p class="tatj" lang="ja">${esc(g.t)}</p><details><summary class="mute small">English</summary><p class="small">${esc(g.e)}</p></details>
      <a class="mute small" href="https://tatoeba.org/ja/sentences/show/${+g.id}" target="_blank" rel="noopener">Tatoeba #${+g.id}${g.o?' by '+esc(g.o):''}${/CC0/.test(g.l)?' · CC0':''}</a></div>`).join('')+
      `<p class="mute small">From Tatoeba, CC BY 2.0 FR unless marked CC0. Levels go by kanji only, so a few may use harder words. <button type="button" class="linkb" data-tat="${esc(id)}" data-more="1">More sentences</button></p>`}
  catch(e){box.innerHTML=`<p class="mute small">Tatoeba didn't answer. Check your connection and try again, or <a href="https://tatoeba.org/ja/sentences/search?from=jpn&to=eng" target="_blank" rel="noopener">open Tatoeba</a>. <button type="button" class="linkb" data-tat="${esc(id)}" data-more="1">Try again</button></p>`}}

// ---- Subtitle files under the YouTube player, shown as page text so pop-up dictionaries can read them ----
const SUBS=STORE+'-subs';
const subAll=()=>{try{return JSON.parse(localStorage.getItem(SUBS)||'{}')}catch(e){return{}}};
function subSave(v,o){const a=subAll();if(o)a[v]=Object.assign(o,{at:Date.now()});else delete a[v];const k=Object.keys(a);if(k.length>8)k.sort((p,q)=>a[p].at-a[q].at).slice(0,k.length-8).forEach(z=>delete a[z]);
  try{localStorage.setItem(SUBS,JSON.stringify(a))}catch(e){try{localStorage.setItem(SUBS,JSON.stringify({[v]:a[v]}))}catch(e2){}}}
const subTime=s=>{const m=String(s).trim().match(/^(?:(\d+):)?(\d+):(\d+)(?:[.,](\d+))?/);return m?(+m[1]||0)*3600+(+m[2])*60+(+m[3])+(m[4]?+('0.'+m[4]):0):NaN};
function subParse(txt){txt=String(txt).replace(/^﻿/,'').replace(/\r/g,'');const out=[];
  if(/^Dialogue:/m.test(txt)){for(const l of txt.split('\n')){if(!/^Dialogue:/.test(l))continue;const f=l.slice(9).split(',');if(f.length<10)continue;
      const t=f.slice(9).join(',').replace(/\{[^}]*\}/g,'').replace(/\\N/gi,'\n').replace(/\\h/g,' ').trim();const s=subTime(f[1]),e=subTime(f[2]);if(t&&s<e)out.push({s,e,t})}}
  else for(const b of txt.split(/\n\s*\n/)){const L=b.split('\n'),i=L.findIndex(l=>l.includes('-->'));if(i<0)continue;const [a,z]=L[i].split('-->'),s=subTime(a),e=subTime(z);
      const t=L.slice(i+1).join('\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').trim();if(t&&s<e)out.push({s,e,t})}
  return out.sort((p,q)=>p.s-q.s)}
const ytVid=()=>{try{return yt.p.getVideoData().video_id||yt.o.v||''}catch(e){return yt&&yt.o.v||''}};
function subBind(){const f=$('ytSubF');f.onchange=async()=>{const file=f.files[0];f.value='';if(!file||!yt)return;let cues=[];
    try{cues=subParse(await file.text())}catch(e){}
    if(!cues.length){banner("That file has no subtitle lines Tsumiage can read. Use an .srt, .vtt or .ass file.",true);return}
    const v=ytVid();yt.cues=cues;yt.subSrc='file';yt.ci=-1;yt.sd=0;yt.subName=file.name;if(v)subSave(v,{name:file.name,cues});subUi();subTick(true);ycHide();banner(`Added ${cues.length} subtitle lines from ${file.name}.`)};
  $('ytSubX').onclick=()=>{const v=ytVid();if(v)subSave(v,null);const c=yt.yc&&yt.yc.v===v?yt.yc:null;yt.cues=c?c.cues:null;yt.subSrc=c?'yt':'';yt.subName=c?c.name:'';yt.sd=0;yt.ci=-1;$('ytSub').textContent='';subUi();ycHide();
    if(yt.ccOff){yt.ccOff=false;try{yt.p.loadModule('captions')}catch(e){}}};
  // ‹ Line goes to the start of the line on screen, or the one before when the line has just started, like JitenMPV.
  const go=d=>{if(!yt||!yt.cues||!yt.p)return;const c=yt.cues,sd=yt.sd||0,t=yt.p.getCurrentTime()-sd;let i=yt.ci;if(i<0){i=c.findIndex(x=>x.s>t)-1;if(i<-1)i=c.length-1}
    if(d<0&&i>=0&&t-c[i].s>1.2)d=0;i=Math.max(0,Math.min(c.length-1,i+d));yt.p.seekTo(Math.max(0,c[i].s+sd),true);if(yt.loop)yt.li=i;yt.ci=-1;yt.p.playVideo();subTick(true)};yt.go=go;
  $('ytSubPrev').onclick=()=>go(-1);$('ytSubRe').onclick=()=>go(0);$('ytSubNext').onclick=()=>go(1);$('ytLoop').onclick=ytLoop;
  const sub=$('ytSub');sub.onpointerenter=e=>{if(e.pointerType!=='mouse'||!yt)return;yt.inSub=true;ytOutStop();if(!dPop&&$('ytHov').checked&&yt.p&&yt.lg.on&&!ytPaused()){yt.hp=true;yt.p.pauseVideo()}};
  sub.onpointerleave=e=>{if(e.pointerType!=='mouse'||!yt)return;yt.inSub=false;if(yt.hp||yt.lp||(dPop&&dPop===yt.subPop))ytOut()}}
// With a mouse, moving off the subtitle line and its dictionary popup closes the popup and plays on, when pointing at
// the line or a lookup paused the video. A short wait lets the pointer cross the gap between the line and the popup.
// A video paused by hand stays paused; only the popup closes.
function ytPopWatch(){if(!yt||!dPop)return;const el=dPop;yt.subPop=el;yt.inPop=false;
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&yt&&yt.subPop===el){yt.inPop=true;ytOutStop()}});
  el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&yt&&yt.subPop===el){yt.inPop=false;ytOut()}})}
function ytOutStop(){if(yt&&yt.ot){clearTimeout(yt.ot);yt.ot=0}}
function ytOut(){if(!yt)return;ytOutStop();yt.ot=setTimeout(()=>{if(!yt)return;yt.ot=0;if(yt.inSub||yt.inPop||document.querySelector('.lscrim'))return;
  const go=yt.hp||yt.lp;if(dPop&&dPop===yt.subPop){dClose();dLast=null}yt.subPop=null;yt.inPop=false;yt.hp=yt.lp=false;if(go){try{yt.p.playVideo()}catch(e){}}},250)}
function subUi(){const on=!!(yt&&yt.cues);['ytSubPrev','ytSubRe','ytSubNext','ytLoop','ytSubX'].forEach(i=>$(i).hidden=!on);if(!on&&yt&&yt.loop){yt.loop=false;$('ytLoop').setAttribute('aria-pressed','false');$('ytLoop').classList.remove('prim')}
  $('ytSubAdd').firstChild.textContent=on?'Change subtitles':'Add subtitles';
  $('ytSubNote').innerHTML=on?`${esc(yt.subName)} · ${yt.cues.length} lines. Tap a word in the line to look it up. `+cvSubs():ycNote()}
// What the note under the player says when no lines are loaded yet.
function ycNote(){if(yt&&yt.ext)return yt.ycNone?"YouTube has no Japanese captions for this video. You can add a subtitle file (.srt, .vtt or .ass).":"Waiting for the video's Japanese captions. They show here once the video plays.";
  return "To tap the video's own Japanese captions, add the Tsumiage extension (Chrome, Edge or Brave on a computer). Or add a subtitle file (.srt, .vtt or .ass)."}
// How many of the subtitles' words the student knows, kept by video.
function cvSubs(){const v=ytVid(),c=yt&&yt.cues;if(!v||!c)return '';cvReady().then(()=>{const n=$('ytSubNote');if(n&&!n.querySelector('.cvp')&&yt&&yt.cues===c)n.insertAdjacentHTML('beforeend',cvTag({key:'y:'+v,sig:'y'+c.length,t:yt.title||yt.subName,k:'y',get:async()=>c.map(x=>x.t).join('\n')}))});return ''}
function subTick(force){if(!yt||!yt.p||!yt.p.getCurrentTime)return;const v=ytVid();
  if(v&&v!==yt.vid){yt.vid=v;ytNow(v);const s=subAll()[v],c=yt.yc&&yt.yc.v===v?yt.yc:null;yt.cues=s?s.cues:c?c.cues:null;yt.subSrc=s?'file':c?'yt':'';yt.subName=s?s.name:c?c.name:'';yt.sd=s&&s.d||0;yt.ci=-1;yt.ycTry=0;yt.ycNone=false;$('ytSub').textContent='';
    if(yt.ccOff){yt.ccOff=false;try{yt.p.loadModule('captions')}catch(e){}}subUi();ycHide();ybLoad()}
  if(yt.ext&&!(yt.yc&&yt.yc.v===v&&!yt.yc.asr)&&!ytPaused())ycPick();
  if(!yt.cues)return;
  // The app's line takes the place of YouTube's own captions, so the line isn't shown twice. With the extension, it hides
  // YouTube's caption box (YouTube keeps downloading captions, so the next video's still come through). Without it, the
  // player's caption part is switched off.
  if(!yt.ext&&!yt.ccOff){yt.ccOff=true;try{yt.p.unloadModule('captions')}catch(e){}}
  const t=yt.p.getCurrentTime()-(yt.sd||0),c=yt.cues;let i=-1;for(let k=0;k<c.length;k++){if(c[k].s>t)break;if(t<c[k].e)i=k}
  if(yt.loop&&!ytPaused()){if(yt.li<0&&i>=0)yt.li=i;const L=c[yt.li];if(L){if(t<L.s-2||t>L.e+2)yt.li=i;else if(t>=L.e+.05){yt.p.seekTo(Math.max(0,L.s+(yt.sd||0)),true);return}}}
  const el=$('ytSub');if(i<0){el.classList.add('old');return}el.classList.remove('old');if(i!==yt.ci||force){yt.ci=i;el.textContent=c[i].t;mnSub()}}

// ---- The video's own captions, through the Tsumiage extension (extension/youtube.js) ----
// YouTube doesn't let other sites read a video's captions, and its player keeps them inside its own frame. With the
// extension, the player hands over each Japanese caption file it downloads. Only messages from this player's own frame count.
const YC_ORIGIN=/^https:\/\/www\.youtube(-nocookie)?\.com$/;
function ycFrame(){try{return yt.p.getIframe()}catch(e){return null}}
function ycPost(o){const f=ycFrame();if(!f||!f.contentWindow)return;let to;try{to=new URL(f.src).origin}catch(e){return}if(!YC_ORIGIN.test(to))return;
  try{f.contentWindow.postMessage(Object.assign({from:'tsumiage-app'},o),to)}catch(e){}}
function ycHide(){if(yt&&yt.ext)ycPost({type:'cc',hide:!!yt.cues})}
// Turns on the video's Japanese captions in the player, so it downloads them: ones a person made first, auto captions if
// that's all there is. These player calls aren't in YouTube's documented list, so any failure is quiet.
function ycPick(){if(!yt||yt.ycNone||yt.ycTry>40)return;yt.ycTry++;try{const P=yt.p,L=P.getOption('captions','tracklist')||[];
  if(!L.length){if(yt.ycTry>=40){yt.ycNone=true;subUi()}return}const cur=P.getOption('captions','track')||{};
  const j=L.filter(t=>/^ja\b/i.test(t.languageCode||'')),want=j.find(t=>t.kind!=='asr')||j[0];
  if(!want){yt.ycNone=true;subUi();return}
  if(/^ja\b/i.test(cur.languageCode||'')&&!cur.translationLanguage&&(cur.kind||'')===(want.kind||''))return;
  if(yt.ycTry%5===1)P.setOption('captions','track',want)}catch(e){}}
function ycTake(m){const v=ytVid();if(!yt||String(m.v)!==v||!/^ja\b/i.test(String(m.lang||''))||m.tl)return;
  const cues=[];for(const c of Array.isArray(m.cues)?m.cues.slice(0,20000):[]){if(!c||typeof c.t!=='string')continue;const s=+c.s,e=+c.e,t=c.t.slice(0,400).trim();if(t&&s>=0&&e>s)cues.push({s,e,t})}
  if(!cues.length)return;const asr=m.kind==='asr';
  if(yt.yc&&yt.yc.v===v&&!yt.yc.asr&&asr)return;
  yt.yc={v,asr,cues,name:asr?'YouTube auto captions':"YouTube's Japanese captions"};yt.ycNone=false;
  if(yt.subSrc==='file')return;
  yt.cues=cues;yt.subSrc='yt';yt.subName=yt.yc.name;yt.sd=0;yt.ci=-1;subUi();subTick(true);ycHide()}
addEventListener('message',e=>{if(!yt||!YC_ORIGIN.test(e.origin))return;const f=ycFrame();if(!f||e.source!==f.contentWindow)return;const m=e.data;
  if(!m||typeof m!=='object'||m.from!=='tsumiage-yt')return;
  if(m.type==='hello'){if(!yt.ext){yt.ext=true;if(yt.ccOff){yt.ccOff=false;try{yt.p.loadModule('captions')}catch(_){}}subUi()}ycHide()}
  else if(m.type==='subs'){yt.ext=true;ycTake(m)}});

// ---- A black bar over subtitles burned into the video, like a strip of tape on the screen ----
// It's placed as a share of the picture (YouTube's 16:9 frame), so it stays over the same spot in full screen.
// Each video keeps its own bar; a new video from the same channel starts with that channel's last bar.
const YBAR=STORE+'-ybar',YB0={on:1,x:.1,y:.8,w:.8,h:.13};
const ybAll=()=>{try{return JSON.parse(localStorage.getItem(YBAR)||'{}')}catch(e){return{}}};
function ybKeys(){let d={};try{d=yt.p.getVideoData()||{}}catch(e){}const v=ytVid();return[v&&'v:'+v,d.author&&'c:'+d.author].filter(Boolean)}
function ybSave(){if(!yt||!yt.bar)return;const a=ybAll(),at=Date.now();for(const k of ybKeys())a[k]=Object.assign({},yt.bar,{at});
  const ks=Object.keys(a);if(ks.length>400)ks.sort((p,q)=>a[p].at-a[q].at).slice(0,ks.length-400).forEach(z=>delete a[z]);try{localStorage.setItem(YBAR,JSON.stringify(a))}catch(e){}}
function ybLoad(){if(!yt)return;const a=ybAll(),k=ybKeys(),b=k.map(z=>a[z]).find(Boolean);yt.bar=b?{on:b.on,x:b.x,y:b.y,w:b.w,h:b.h}:null;ybDraw()}
// The picture's box inside the frame, for a 16:9 video.
function ybPic(){const r=$('ytFr').getBoundingClientRect();let w=r.width,h=w*9/16;if(h>r.height){h=r.height;w=h*16/9}return{l:(r.width-w)/2,t:(r.height-h)/2,w,h}}
function ybDraw(){if(!yt)return;const el=$('ytBar'),b=yt.bar,on=!!(b&&b.on);el.hidden=!on;const k=$('ytBarB');k.setAttribute('aria-pressed',on);k.classList.toggle('prim',on);if(!on)return;
  const p=ybPic();Object.assign(el.style,{left:p.l+b.x*p.w+'px',top:p.t+b.y*p.h+'px',width:b.w*p.w+'px',height:b.h*p.h+'px'})}
function ybToggle(){if(!yt)return;const b=yt.bar||Object.assign({},YB0);b.on=yt.bar&&yt.bar.on?0:1;yt.bar=b;ybDraw();ybSave();
  banner(b.on?'Black bar on. Drag it over the burned-in subtitles, and drag its corner to resize.':'Black bar off.')}
function ybBind(){const el=$('ytBar');el.onpointerdown=e=>{if(!yt||!yt.bar||e.button>0)return;e.preventDefault();const rs=e.target.classList.contains('ytbarr'),p=ybPic(),b0=Object.assign({},yt.bar),x0=e.clientX,y0=e.clientY;
    el.setPointerCapture(e.pointerId);el.classList.add('drag');
    const mv=ev=>{const dx=(ev.clientX-x0)/p.w,dy=(ev.clientY-y0)/p.h,b=yt.bar,c=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
      if(rs){b.w=c(b0.w+dx,.05,1-b0.x);b.h=c(b0.h+dy,.03,1-b0.y)}else{b.x=c(b0.x+dx,0,1-b0.w);b.y=c(b0.y+dy,0,1-b0.h)}ybDraw()};
    const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.classList.remove('drag');ybSave()};
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)};
  $('ytBarB').onclick=ybToggle;if(window.ResizeObserver){yt.ro=new ResizeObserver(()=>ybDraw());yt.ro.observe($('ytFr'))}}

// ---- Events ----
if($('p-read')){
  $('imSeg').onclick=e=>{const b=e.target.closest('button[data-s]');if(!b)return;imPrefSet({sec:b.dataset.s});imDraw()};
  $('ytGo').onclick=()=>{const o=ytParse($('ytQ').value);if(!o){banner('Paste a YouTube video or playlist link, like https://www.youtube.com/watch?v=…',true);return}$('ytQ').value='';ytOpen(o,'YouTube video')};
  $('p-read').addEventListener('click',e=>{const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
    if(d.done!==undefined)imDoneTap(t);else if(d.azo)azOpen(d.azo,t);else if(d.wp)wpOpen(d.wp);else if(d.imadd)imAddTitle(d.imadd,d.y);
    else if(d.imgo){const x=imFind(d.imgo);if(x)outOpen(x.u,x.c,x.t)}
    else if(d.yt){const x=imFind(d.yt);if(x){if(ytPlain(x))ytOpen({list:ytListOf(x)},x.t,x.t);else{const v=ytMerged[x.id];if(v&&v.length)ytOpen({v:v[0],ids:v.slice(1,150)},x.t,x.t)}}}
    else if(d.ytch){const open=imPref().ytch===d.ytch?'':d.ytch;imPrefSet({ytch:open});document.querySelectorAll('[data-ytch]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.ytch===open));document.querySelectorAll('.ytvs').forEach(b=>b.hidden=b.id!=='yv-'+open);if(open)ytVids(open)}
    else if(d.ytmore)ytVids(d.ytmore,true);
    else if(d.ytv){const x=imFind(d.ytn),row=t.closest('.ytvrow'),tt=row&&row.querySelector('.ytvt').textContent;ytOpen({v:d.ytv},tt&&!/Loading/.test(tt)?tt:(x?x.t:'YouTube video'),x?x.t:undefined)}
    else if(d.ytgo){const x=imFind(d.ytgo);if(x)outOpen(x.u||'https://www.youtube.com/channel/'+x.ch,1,x.t)}
    else if(d.podt){const open=imPref().pod===d.podt?'':d.podt;imPrefSet({pod:open});document.querySelectorAll('[data-podt]').forEach(b=>b.setAttribute('aria-expanded',b.dataset.podt===open));document.querySelectorAll('.podeps:not(.ytvs)').forEach(b=>b.hidden=b.id!=='pe-'+open);if(open)podEps(open)}
    else if(d.podr)podEps(d.podr,true);
    else if(d.tdkm)tdkManga(d.tdkm,t);else if(d.tdk)tdkOpen(d.tdk);else if(d.tdkl)tdkListen(d.tdkl);else if(d.azl)azListen(d.azl,t);
    else if(d.tat){const box=$('ta-'+d.tat);if(!box)return;if(d.more){tatShow(d.tat);return}const open=box.hidden;box.hidden=!open;t.setAttribute('aria-expanded',open);if(open&&!box.innerHTML)tatShow(d.tat)}
    else if(d.ep){const [id,i]=d.ep.split('|');podPlay(id,+i)}});
}

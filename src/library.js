// ---------- Library: reading now, shelf, stats, year in review, search-and-add ----------
// st.bc: [{t,y,v,r,u?,st?('hold'|'drop'),c?,lv?,s?}]  st.finished: [date,type,title,meta?{c,lv,p,s}]
const KIND=y=>y==='Manga'?'manga':y==='Anime'?'anime':y==='Movie'?'movie':y==='Drama'?'show':y==='Game'?'game':y==='YouTube'||y==='Podcast'?'web':'book';
const KC={manga:'#7c9cff',book:'#fbbf24',anime:'#4ade80',movie:'#fb923c',show:'#2dd4bf',game:'#c084fc',web:'#f472b6'},KN={manga:'Manga',book:'Books',anime:'Anime series',movie:'Movies',show:'Dorama',game:'Games',web:'YouTube and podcasts'};
// File names often start with the author or group in brackets, like [三浦建太郎] ベルセルク 04. Shown without it.
const tagless=t=>{const s=String(t??'').replace(/^(?:\s*[\[［【(（][^\]］】)）]{1,40}[\]］】)）])+\s*/,'').trim();return s||String(t??'')};
const TYPES=['Manga','Novel','Graded reader','Anime','Drama','Movie','YouTube','Podcast','Game'];
// How each stored type reads on screen. Stored names stay the same so old data and the sheet still match.
const TYL={Anime:'Anime series',Drama:'Dorama'},tyl=y=>TYL[y]||y;
// Shows the type picker with on-screen names; the value stays the stored type.
const tyOpts=sel=>TYPES.map(t=>`<option value="${t}"${t===sel?' selected':''}>${tyl(t)}</option>`).join('');
// Anime films belong under Movies. Titles that say so are moved at once; the rest are checked against AniList's format once each (see animeRefile).
const FILMRE=/劇場版|映画|ムービー|\bthe movie\b|\bfilm\b/i;
function filmFix(){let n=0;st.finished.forEach(f=>{if(f[1]==='Anime'&&FILMRE.test(f[2])){f[1]='Movie';n++}});st.bc.forEach(b=>{if(b.y==='Anime'&&FILMRE.test(b.t)){b.y='Movie';b.u='none';n++}});return n}
let afRun=false;
async function animeRefile(){if(afRun)return;const K=STORE+'-afmt';let done={};try{done=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
  const todo=st.finished.filter(f=>f[1]==='Anime'&&!done[f[2]]);if(!todo.length)return;afRun=true;let moved=0;
  for(const f of todo){const t=String(f[2]).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'').trim();
    try{const r=await alOnce(t,'ANIME'),nq=norm(t),h=r.find(x=>(x.names||[x.t]).some(n=>norm(n)===nq));if(h&&h.y==='Movie'&&f[1]==='Anime'){f[1]='Movie';moved++}done[f[2]]=1}catch(e){break}
    try{localStorage.setItem(K,JSON.stringify(done))}catch(e){}}
  afRun=false;if(moved){save();refresh()}}
// 'none' is for movies and games: no count, the title just collects logged time.
const W={pages:'pages',eps:'episodes',vols:'volumes',vids:'videos',ch:'chapters',none:'time'},W1={pages:'page',eps:'episode',vols:'volume',vids:'video',ch:'chapter',none:'time'};
const ULAB=k=>k==='none'?"Nothing, just log time":W[k];
// What each kind of title can be tracked by. A single book or manga volume: pages or chapters. A series: volumes or chapters. Shows: episodes. YouTube: videos. Movies and games: just time.
function unitsFor(y,one){const b=y==='Manga'||y==='Novel'||y==='Graded reader'?(one?['pages','ch']:['vols','ch']):y==='Anime'||y==='Drama'||y==='Podcast'?['eps']:y==='YouTube'?['vids']:[];return [...b,'none']}
// Episodes and videos can carry a runtime, so tapping + also logs that much listening time today. Anime 24 min and dramas 45 min by default; 0 turns it off.
const rtOf=x=>{const u=uOf(x);if(u!=='eps'&&u!=='vids')return 0;return x.rt!=null?x.rt:x.y==='Anime'?24:x.y==='Drama'?45:0};
function addToday(cat,m){if(!m)return;const d=key(today());let r=st.days.find(z=>z[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}r[cat+1]=Math.max(0,(r[cat+1]||0)+m);if($('date').value===d)fill()}
const isOne=x=>uOf(x)!=='vols'&&(x.y!=='Manga'||!!x.s||uOf(x)==='pages'||volOf(x.t)!=null);
const GB_KEY='AIzaSyCCXt6Xjm0HlYOPYdyxxlqJsWhN9GiFn2Y';// same restricted key as the picker; allowed for Picker and Books APIs on this site only
const meta=f=>f[3]||{};
// Levels (Natively's) are hidden: they only came from repeated imports, so most titles would never have one. Stored levels are kept; set LV=true to show them again.
const LV=false;
const serOf=(t,m)=>(m&&m.s)||String(t).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'').replace(/[\s　]*[(（]?\s*\d+\s*[)）]?\s*(巻|<完>|＜完＞)?\s*$/,'').trim()||t;
// Edition words dropped when looking up a series cover: DRAGON BALL 完全版 is still DRAGON BALL.
const edBase=s=>String(s).replace(/[\s　]*(完全版|新装版|愛蔵版|文庫版|ワイド版|カラー版|デラックス版|豪華版)[\s　]*/g,' ').trim();
let libMode='now',libFilt='all',libGroup=true,libYear=String(today().getFullYear());
try{const o=JSON.parse(localStorage.getItem(STORE+'-lib')||'{}');if(o.m==='fin')libMode='fin';if(o.g===false)libGroup=false}catch(e){}
const libSave=()=>{try{localStorage.setItem(STORE+'-lib',JSON.stringify({m:libMode,g:libGroup}))}catch(e){}};
function hue(s){let h=0;for(const c of String(s))h=(h*31+c.codePointAt(0))%360;return h}
// Book covers: Amazon by ISBN-10 (sharper, and it has most Japanese editions). Google Books sends a gray 128x184 "no image" picture instead of an error, so that one is hidden.
function isbn10(i){i=String(i||'').replace(/[^0-9X]/gi,'').toUpperCase();if(i.length===10)return i;if(i.length!==13||!i.startsWith('978'))return null;const b=i.slice(3,12);let s=0;for(let k=0;k<9;k++)s+=(10-k)*+b[k];const c=(11-s%11)%11;return b+(c===10?'X':String(c))}
const amz=i=>{const t=isbn10(i);return t?`https://m.media-amazon.com/images/P/${t}.09._SCLZZZZZZZ_.jpg`:null};
function fixC(c){const m=String(c||'').match(/books\.google\.com\/books\/content\?vid=ISBN([0-9X]{10,13})/i);return m&&amz(m[1])||c}
function coverHTML(t,c,lv,extra){c=fixC(c);return `<div class="lcv"><div class="lgen" style="background:hsl(${hue(t)} 36% 30%)"><span>${esc(t)}</span></div>${c?`<img src="${esc(c)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="window.__lcf&amp;&amp;__lcf(this.src);this.remove()" onload="if(this.naturalWidth<10||(this.naturalWidth===128&amp;&amp;this.naturalHeight===184&amp;&amp;this.src.includes('books.google'))){window.__lcf&amp;&amp;__lcf(this.src);this.remove()}">`:''}${LV&&lv?`<span class="llv">Lv ${lv}</span>`:''}${extra||''}</div>`}
function lsheet(html,onclick){const s=document.createElement('div');s.className='lscrim';s.innerHTML=`<div class="lsheet" role="dialog" aria-modal="true">${html}</div>`;
  const close=()=>{s.remove();document.removeEventListener('keydown',esck)},esck=e=>{if(e.key!=='Escape')return;const v=[...document.querySelectorAll('.lscrim:not([hidden])')];if(v[v.length-1]===s)close()};document.addEventListener('keydown',esck);
  s.onclick=e=>{if(bgTap(e,s)||e.target.closest('[data-close]'))return close();if(e.target===s)return;onclick&&onclick(e,close)};document.body.append(s);const f=s.querySelector('input,button.prim');if(f&&f.tagName==='INPUT'&&!f.hasAttribute('data-nofocus'))setTimeout(()=>f.focus(),30);return{el:s,close}}
const lt=m=>{banner(m)};
// ---------- now ----------
// Logging time against a title: the "What was it?" picker under Log time manually. The time added counts toward the title (x.min), and "Now at" moves its progress.
const TTL=STORE+'-ttl';
function ttlFill(){const sel=$('fT');if(!sel)return;const now=st.bc.map((b,i)=>[b,i]).filter(([b])=>!b.st);$('ttlRow').hidden=!now.length;
  let want=sel.value?((st.bc[+sel.value]||{}).t):null;
  sel.innerHTML='<option value="">No specific title</option>'+now.map(([x,i])=>`<option value="${i}">${esc(x.t)}</option>`).join('');
  const hit=now.find(([x])=>x.t===want);sel.value=hit?String(hit[1]):'';ttlShow()}
function ttlPrev(){const el=$('ttlPv');if(!el)return;const sel=$('fT'),x=sel&&sel.value?st.bc[+sel.value]:null;
  if(!x){const r0=st.days.find(y=>y[0]===$('date').value),was0=r0?r0[1]+r0[2]+r0[3]:0,now0=['f0','f1','f2'].reduce((a,id)=>{const m=toMin($(id).value);return a+(isNaN(m)?0:m)},0),back=was0>now0?tlBack($('date').value,was0-now0,true):[];
    el.textContent=back.length?'Saving takes '+back.map(([t,m])=>hm(m)+' back off '+t).join(' and ')+'.':'';return}
  const r=st.days.find(y=>y[0]===$('date').value),NM={f0:'SRS and Grammar',f1:'Listening',f2:'Reading'},parts=[];let d=0;
  ['f0','f1','f2'].forEach((id,i)=>{const m=toMin($(id).value),c=(isNaN(m)?0:m)-(r?r[i+1]:0);if(c>0){parts.push(hm(c)+' of '+NM[id]);d+=c}else if(c<0)d+=c});
  const before=r?r[1]+r[2]+r[3]:0;
  el.textContent=d>0?`Saving adds ${parts.join(' and ')} to ${x.t}.`+(before?` The ${hm(before)} you saved earlier today isn't added again.`:''):`Raise a time above first. Only what you add now goes on ${x.t}${before?`, not the ${hm(before)} already saved today`:''}.`}
function ttlShow(){ttlPrev();const sel=$('fT'),x=sel.value?st.bc[+sel.value]:null;const u=x&&uOf(x);$('ttlP').hidden=!x||u==='none';if(!x||u==='none')return;$('fTr').placeholder=String(x.r);$('fTu').textContent=x.v?`of ${x.v} ${W[u]}`:W[u]}
// Which titles got time on which day, so lowering a day's time can take it back off them. Kept for 90 days.
function tlAdd(d,t,m){if(!(m>0)||!t)return;(st.tl=st.tl||[]).push([d,t,m]);const cut=key(new Date(today().getTime()-90*864e5));st.tl=st.tl.filter(e=>e[0]>=cut)}
function tlBack(d,amt,dry){const out=[];let left=amt;for(let i=(st.tl||[]).length-1;i>=0&&left>0;i--){const e=st.tl[i];if(e[0]!==d)continue;const take=Math.min(left,e[2]);left-=take;out.push([e[1],take]);
    if(!dry){e[2]-=take;const x=st.bc.find(b=>b.t===e[1]);if(x)x.min=Math.max(0,(x.min||0)-take)}}
  if(!dry)st.tl=(st.tl||[]).filter(e=>e[2]>0);const by={};out.forEach(([t,m])=>by[t]=(by[t]||0)+m);return Object.entries(by)}
function ttlApply(delta){const sel=$('fT');if(!sel||!sel.value)return null;const x=st.bc[+sel.value];if(!x)return null;
  if(delta>0){x.min=(x.min||0)+delta;tlAdd($('date').value,x.t,delta)}const pv=parseInt($('fTr').value,10);if(pv>=0)x.r=x.v?Math.min(x.v,pv):pv;$('fTr').value='';sel.value='';ttlShow();return x}
// First-run setup for a brand-new student, after the welcome screen. One sheet, four steps:
// 1. bring in history from apps they already use (opens the Import panel in Settings on that app's tab), or a rough total of hours;
// 2. titles they've already finished, as a pasted list (finlist.js); 3. kana, known words and kanji (skipped when an import already filled them), daily goal;
// 4. what they're reading or watching now. Done or Skip on the last step starts the tour (tour.js).
function maybeSetup(){try{if(localStorage.getItem(STORE+'-setup'))return}catch(e){}if(st.days.length||st.words||st.kana||st.finished.length||st.bc.length)return;
  try{localStorage.setItem(STORE+'-setup','1')}catch(e){}
  const start={d:st.days.length,t:st.bc.length+st.finished.length},OBM=[['toggl','Toggl'],['ttsu','ttsu'],['mokuro','mokuro'],['anilist','AniList'],['mal','MyAnimeList'],['nat','Natively'],['gr','Goodreads'],['wk','WaniKani'],['jpdb','JPDB'],['anki','Anki']];
  let step=1,kana=null,goal=st.goal||30,more=false,hrs=false,inSet=false,ask=null;const fo={ty:'Manga'};
  const sh=lsheet('<div id="ob"></div>',(e,close)=>{const s=sh.el,b=e.target.closest('button');if(!b)return;
    if(b.dataset.imp)return obImp(b.dataset.imp);
    if(b.dataset.ob==='more'){more=!more;return draw()}if(b.dataset.ob==='hrs'){hrs=!hrs;draw();const i=s.querySelector('#obH');return i&&i.focus()}
    if(b.dataset.kana){kana=b.dataset.kana==='1';s.querySelectorAll('[data-kana]').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
    if(b.dataset.g){goal=+b.dataset.g;s.querySelectorAll('[data-g]').forEach(x=>x.setAttribute('aria-pressed',x===b));return}
    if(b.id==='obAdd')return $('libAdd').onclick();
    if(b.id==='obBack'){keep();step--;return draw()}
    if(b.id==='obNext'){keep();if(step===2&&fo.rows&&fo.rows.length)flSave(fo.rows);if(step===1)ask={k:!st.kana&&!(st.words>0),w:!st.words&&!st.kanji};if(step<4){step++;sh.el.querySelector('.lsheet').scrollTop=0;return draw()}close();refresh();banner(st.bc.some(x=>!x.st)?'All set. Log your first study time below.':'All set. Add what you\'re reading or watching on the Titles tab anytime.');setTimeout(()=>{try{tourStart()}catch(e){}},350)}});
  const num=id=>{const i=sh.el.querySelector(id);return i?Math.max(0,parseInt(i.value.replace(/,/g,''),10)||0):null};
  // Save what's typed on the current step before moving on.
  function keep(){if(step===1){const h=num('#obH');if(h!==null){st.pre=h;refresh()}}
    if(step===3){const w=num('#suW'),j=num('#suJ');if(kana!==null)st.kana=kana;if(w){st.words=w;st.wH=snap(st.wH,w)}if(j){st.kanji=j;st.kH=snap(st.kH,j)}st.goal=goal;if(!st.kana&&kana===null&&st.words>0)st.kana=true;refresh()}}
  function got(){const p=[],d=st.days.length-start.d,t=st.bc.length+st.finished.length-start.t;
    if(st.words)p.push(st.words.toLocaleString()+' words');if(st.kanji)p.push(st.kanji.toLocaleString()+' kanji');if(d>0)p.push(d+(d===1?' day':' days')+' of study time');if(t>0)p.push(t+(t===1?' title':' titles'));if(st.pre)p.push(st.pre.toLocaleString()+' hours from before');return p}
  function draw(){const el=sh.el.querySelector('#ob'),hd=t=>`<h3>${t}<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:-6px 0 10px">Step ${step} of 4</p>`,
      nav=(lbl)=>`<div class="obnav">${step>1?'<button id="obBack">Back</button>':''}<button class="${/^Skip/.test(lbl)?'obskip':'prim'}" id="obNext">${lbl}</button></div>`;
    if(step===1){const g=got();el.innerHTML=hd('Already tracking somewhere?')+`<p class="mute small" style="margin:0 0 4px">Bring in what you logged in other apps. You can skip this and do it later in Settings → Import.</p>
      <div class="lopt"><button data-imp="jiten">Jiten<small>Known words and kanji, plus past review time</small></button><button data-imp="csv">Spreadsheet<small>An old study log from Google Sheets or Excel</small></button>
      <button data-ob="hrs" aria-expanded="${hrs}">Rough total<small>Just the hours you've studied so far</small></button>${hrs?`<label class="obh">Hours so far<input id="obH" inputmode="numeric" placeholder="0" value="${st.pre||''}"></label><p class="mute small" style="margin:-2px 0 4px">A guess is fine. It counts toward all-time hours and Hours badges.</p>`:''}
      <button data-ob="more" aria-expanded="${more}">More apps<small>${OBM.map(x=>x[1]).join(', ')}</small></button></div>
      ${more?`<div class="srcs">${OBM.map(([k,l])=>`<button data-imp="${k}">${l}</button>`).join('')}</div>`:''}
      ${g.length?`<p class="small" style="margin:6px 0 0">Brought in: ${esc(g.join(', '))}.</p>`:''}`+nav(g.length||st.pre?'Next':'Skip')}
    if(step===2){const n=st.finished.length;el.innerHTML=hd('Anything you\'ve already finished?')+`<p class="mute small" style="margin:0 0 10px">Manga, books, shows, movies or games you've finished in Japanese. Pick a type, then paste your list. You can skip this and add more later on the Titles tab.</p>
      ${n?`<p class="small" style="margin:0 0 10px">Already on your shelf: ${n} ${n===1?'title':'titles'}.</p>`:''}<div id="flBox"></div>`+nav('Skip');
      const nx=()=>el.querySelector('#obNext');flBox(el.querySelector('#flBox'),Object.assign(fo,{onDraw:k=>{const b=nx();if(b){b.textContent=k?`Add ${k}`:'Skip';b.className=k?'prim':'obskip'}}}))}
    if(step===3){const askK=ask.k,askW=ask.w;el.innerHTML=hd('A few quick questions')+`<p class="mute small" style="margin:0 0 12px">These set your learning stage and daily goal. You can change them later in Settings and under Goals on Today.</p>
      ${askK?`<b>Can you read hiragana and katakana?</b><div class="lopt" id="suK" style="margin:6px 0 14px"><button data-kana="1" aria-pressed="${kana===true}">Yes</button><button data-kana="0" aria-pressed="${kana===false}">Not yet</button></div>`:''}
      ${askW?`<b>About how many words and kanji do you know?</b><p class="mute small" style="margin:2px 0 6px">Your Jiten profile shows both. Not sure? Leave them blank.</p>
      <div class="lform2" style="margin-bottom:14px"><label>Known words<input id="suW" inputmode="numeric" placeholder="0" value="${st.words||''}"></label><label>Known kanji<input id="suJ" inputmode="numeric" placeholder="0" value="${st.kanji||''}"></label></div>`:''}
      <b style="display:block" id="suGh">Daily goal, in minutes</b><p class="mute small" style="margin:2px 0 6px">20 to 30 minutes a day is a good start.</p>
      <div class="lopt" id="suG" role="group" aria-labelledby="suGh">${[15,20,30,45,60].map(n=>`<button data-g="${n}" aria-pressed="${n===goal}" aria-label="${n} minutes">${n}</button>`).join('')}</div>`+nav('Next')}
    if(step===4){const now=st.bc.filter(x=>!x.st);el.innerHTML=hd('What are you reading or watching now?')+`<p class="mute small" style="margin:0 0 10px">Add one to three titles so you can log time to them.</p>
      ${now.length?`<ul class="oblist">${now.slice(0,8).map(x=>`<li>${esc(x.t)} <span class="mute small">· ${esc(tyl(x.y))}</span></li>`).join('')}${now.length>8?`<li class="mute small">and ${now.length-8} more</li>`:''}</ul>`:''}
      <button id="obAdd" style="width:100%">${now.length?'Add another':'Add a title'}</button>`+nav(now.length?'Done':'Skip for now')}
    const h=el.querySelector('#obH');if(h)h.oninput=()=>{st.pre=num('#obH');const b=el.querySelector('#obNext'),go=h.value.trim()||got().length;b.textContent=go?'Next':'Skip';b.className=go?'prim':'obskip'}}
  // Import: hide this sheet, open Settings on that app's tab, and come back here when Settings closes.
  function obImp(src){keep();const t=document.querySelector(`.srcs button[data-src="${src}"]`);if(t)t.click();$('impDet').open=true;$('obRet').hidden=false;sh.el.hidden=true;inSet=true;openSettings();
    setTimeout(()=>$('impSec').scrollIntoView({block:'start'}),60)}
  new MutationObserver(()=>{if(inSet&&$('settings').hidden&&document.body.contains(sh.el)){inSet=false;$('obRet').hidden=true;sh.el.hidden=false;draw()}}).observe($('settings'),{attributes:true,attributeFilter:['hidden']});
  // Titles added from step 4 (or by an import) redraw the list.
  new MutationObserver(()=>{if(step===4&&!sh.el.hidden&&document.body.contains(sh.el))draw()}).observe($('lnow'),{childList:true});
  draw()}
$('obRetB').onclick=()=>closeSettings();
// Rough hours from before Tsumiage (Settings → Import). Counts toward all-time hours and Hours badges only.
$('preH').onchange=()=>{st.pre=Math.max(0,parseInt($('preH').value.replace(/,/g,''),10)||0);$('preH').value=st.pre||'';refresh()};
$('fT').onchange=()=>{$('fTr').value='';ttlShow()};['f0','f1','f2','date'].forEach(id=>$(id).addEventListener('input',ttlPrev));
function bookclub(){ttlFill();const now=st.bc.map((b,i)=>[b,i]).filter(([b])=>!b.st),paused=st.bc.map((b,i)=>[b,i]).filter(([b])=>b.st);
  $('lnow').innerHTML=(now.length?now.map(([x,i])=>{const u=uOf(x);return `<div class="lni" data-li="${i}">${coverHTML(x.t,x.c,x.lv)}<div class="lnb"><div class="lnh"><b>${esc(tagless(x.t))}</b><button class="x" data-m="${i}" aria-label="More options for ${esc(x.t)}">⋯</button></div>
    <div class="mute small">${esc(tyl(x.y))}${u==='none'?(x.min?` · ${hm(x.min)} logged`:' · log time to it on the Today tab'):`${x.v?` · ${x.r} of ${x.v} ${W[u]}`:x.r?` · ${x.r} ${x.r===1?W1[u]:W[u]} so far`:''}${x.min?` · ${hm(x.min)} logged`:''}`}</div>${u!=='none'&&x.v?`<div class="lbar"><i style="width:${Math.min(100,x.r/x.v*100)}%"></i></div>`:'<div style="height:12px"></div>'}
    <div class="lstep">${u==='none'||u==='pages'?'':`<button class="lplus" data-a="1" data-i="${i}" aria-label="One more ${W1[u]} of ${esc(x.t)}">+1 ${W1[u]}</button>`}</div></div></div>`}).join(''):'<div class="pempty lempty"><b>What are you reading or watching?</b><span>Add a show, book, manga or game to track it here.</span><button type="button" class="prim" data-libadd>+ Add a title</button></div>')
  +(paused.length?`<details class="lpaused"><summary class="small mute">On hold and dropped (${paused.length})</summary>${paused.map(([x,i])=>`<div class="lprow"><span>${esc(tagless(x.t))} <span class="small mute">· ${x.st==='hold'?'on hold':'dropped'}${uOf(x)==='none'?'':` at ${x.r} of ${x.v} ${W[uOf(x)]}`}</span></span><button data-res="${i}">Pick back up</button><button class="x" data-rm="${i}" aria-label="Remove ${esc(x.t)}">×</button></div>`).join('')}</details>`:'');
  {const ea=$('lnow').querySelector('[data-libadd]');if(ea)ea.onclick=()=>$('libAdd').onclick()}
  libDraw();lnowRead();readDraw()}
// Titles in Reading now that have a book or manga saved in this browser get a Read button that opens it in the reader.
// Anything else saved in this browser is listed under them with its own Read button.
// Titles compared loosely: case, spaces and marks ignored, and Volume 4, Vol. 4 and v04 all read the same.
const lnowKey=t=>tagless(t).toLowerCase().replace(/\.(cbz|zip|epub)$/,'').replace(/(?:volume|vol\.?|第|v|#)?\s*0*(\d+)\s*巻?/g,'v$1').replace(/[^0-9a-z\u3040-\u30ff\u3400-\u9fff]/g,'');
async function lnowRead(){let bk=[],mn=[];try{bk=await rMetaAll()}catch(e){}try{mn=await mMetaAll()}catch(e){}try{await cvReady()}catch(e){}
  const all=bk.map(m=>({m,k:'b'})).concat(mn.map(m=>({m,k:'m'}))).sort((p,q)=>(q.m.opened||0)-(p.m.opened||0));
  const used=new Set();$('lnow').querySelectorAll('.lni[data-li]').forEach(el=>{const x=st.bc[+el.dataset.li];if(!x)return;const had=el.querySelector('[data-rd]');if(had){used.add(had.dataset.rd);return}
    const kt=lnowKey(x.t),hit=all.find(({m})=>m.link===x.t)||all.find(({m})=>{if(m.link)return false;const km=lnowKey(m.title||m.name||'');return km.length>2&&kt.length>2&&(km===kt||km.includes(kt)||kt.includes(km))});if(!hit)return;
    const b=document.createElement('button');b.type='button';b.className='prim lread';b.dataset.rd=hit.k+':'+hit.m.id;b.textContent='Read';b.title='Open '+(hit.m.title||hit.m.name)+' in the reader';
    const s=el.querySelector('.lstep');if(s)s.prepend(b);used.add(hit.k+':'+hit.m.id);
    // No cover saved for the title: show the file's own cover (its first page, or the EPUB's cover) from this browser.
    // It isn't saved to the title, so the synced sheet stays small; other devices show it once the file is there too.
    {const cv=el.querySelector('.lcv');if(!x.c&&hit.m.cov&&cv&&!cv.querySelector('img'))cv.insertAdjacentHTML('beforeend',`<img src="${esc(hit.m.cov)}" alt="">`)}
    // How many of its words the student knows, under the title.
    // The counter is still at 0 but the reader knows how far they are: show that instead of "0 pages so far".
    {const mt=el.querySelector('.lnb > .mute.small'),u=uOf(x),m=hit.m;if(mt&&!x.r&&u!=='none'){const pr=hit.k==='b'?(m.total?Math.min(100,Math.floor((m.pos||0)/m.total*100))+'% read in the reader':''):(m.pages?`Page ${(m.page||0)+1} of ${m.pages} in the reader`:'');
      if(pr&&(m.pos||m.page))mt.textContent=`${tyl(x.y)} · ${pr}${x.min?` · ${hm(x.min)} logged`:''}`}}
    const cv=cvFor(hit.k,hit.m),mt=el.querySelector('.lnb > .mute.small');if(cv&&mt&&!el.querySelector('.cvp'))mt.insertAdjacentHTML('afterend',`<div>${cv}</div>`)});
  // Titles with no file on this device can still match a volume in the Drive list; Read downloads it first.
  const dl=(typeof drvList==='function'?drvList():[]);$('lnow').querySelectorAll('.lni[data-li]').forEach(el=>{if(el.querySelector('[data-rd]'))return;const x=st.bc[+el.dataset.li];if(!x)return;
    const kt=lnowKey(x.t),e=dl.find(e=>{const kd=lnowKey(e.n);return kd.length>2&&kt.length>2&&(kd===kt||kd.includes(kt)||kt.includes(kd))});if(!e)return;
    const b=document.createElement('button');b.type='button';b.className='prim lread';b.dataset.rd='d:'+e.i;b.textContent='Read';b.title='Open '+e.n;const s=el.querySelector('.lstep');if(s)s.prepend(b)});try{qsDraw()}catch(e){}}
function libFinish(i,d,pre){const snap=pre||libSnap(),x=st.bc.splice(i,1)[0],m={};if(x.c)m.c=x.c;if(x.min)m.min=x.min;if(x.lv)m.lv=x.lv;if(x.s)m.s=x.s;if(uOf(x)==='pages')m.p=x.v;
  st.finished.push([d||key(today()),x.y,x.t,...(Object.keys(m).length?[m]:[])]);st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);const fe=st.finished.find(f=>f[2]===x.t&&f[1]===x.y&&f[0]===(d||key(today())));refresh();undoBar(d?`Finished ${x.t}. It's on your shelf.`:`Finished ${x.t} today. It's on your shelf.`,snap,['Change date',()=>{const i=st.finished.indexOf(fe);if(i>=0)tileSheet([i])}]);setTimeout(()=>confetti(center(),140,1.6),30)}
$('lnow').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.rd){rdOpen(b.dataset.rd,null);return}
  if(b.dataset.a){const i=+b.dataset.i,x=st.bc[i],rc=b.getBoundingClientRect(),pre=libSnap(),before=x.r;x.r=Math.max(0,x.v?Math.min(x.v,x.r+ +b.dataset.a):x.r+ +b.dataset.a);const step=x.r-before,rt=rtOf(x);
    if(step&&rt){if(step>0)ssLog(1,step*rt,{t:x.t,src:'Episode button',link:x.t});else{addToday(1,step*rt);ssTrim(key(today()),1,-step*rt);x.min=Math.max(0,(x.min||0)+step*rt)}}
    if(x.v&&x.r>=x.v)return libFinish(i,null,pre);if(step>0){floatAt(rc,rt?'+'+hm(rt):'+1','#7c9cff');confetti(rc,12,.8)}}
  else if(b.dataset.d)return libFinish(+b.dataset.d);
  else if(b.dataset.m)return libMore(+b.dataset.m);
  else if(b.dataset.res){delete st.bc[+b.dataset.res].st;banner('Back in Reading now.')}
  else if(b.dataset.rm){const snap=libSnap(),x=st.bc.splice(+b.dataset.rm,1)[0];refresh();return undoBar(`Removed ${x.t}.`,snap)}
  refresh()};
$('lnow').onchange=e=>{const t=e.target.closest('[data-pg]');if(!t)return;const i=+t.dataset.pg,x=st.bc[i],v=parseInt(t.value,10);if(!(v>=0))return refresh();const before=x.r,pre=libSnap();x.r=x.v?Math.min(x.v,v):v;if(x.v&&x.r>=x.v)return libFinish(i,null,pre);if(x.r>before)floatAt(t.getBoundingClientRect(),'+'+(x.r-before)+' pages','#7c9cff');refresh()};
// Undo for finishing, removing, holding or dropping: a bar at the bottom for 10 seconds that puts the library back how it was.
function libSnap(){return JSON.stringify({bc:st.bc,fin:st.finished})}
function undoBar(msg,snap,extra){let el=$('undoBar');if(!el){el=document.createElement('div');el.id='undoBar';el.className='undobar';el.setAttribute('role','status');document.body.append(el)}
  el.innerHTML=`<span></span>${extra?`<button type="button" data-x>${esc(extra[0])}</button>`:''}<button type="button" data-u>Undo</button>`;if(extra)el.querySelector('[data-x]').onclick=()=>{el.hidden=true;extra[1]()};el.querySelector('span').textContent=msg;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>{el.hidden=true},10000);
  el.querySelector('[data-u]').onclick=()=>{const o=JSON.parse(snap);st.bc=o.bc;st.finished=o.fin;el.hidden=true;banner('');refresh()}}
// Edit sheet: changes save as you make them. Switching what you track by clears the numbers, since 241 pages isn't 241 volumes.
function libMore(i){const x=st.bc[i];
  const sh=lsheet(`<h3>${esc(x.t)}<button class="x" data-close aria-label="Close">×</button></h3>
   <div class="lform2"><label id="erl">done<input id="er" inputmode="numeric"></label><label id="evl">Out of<input id="ev" inputmode="numeric"></label><label id="ertl" style="grid-column:1/-1">Minutes per episode<input id="ert" inputmode="numeric"><small class="mute" style="display:block;font-weight:400">Tapping + also adds this much listening time to today. Use 0 to turn that off.</small></label>
   <label>Track progress by<select id="eu"></select></label><label>Type<select id="ey">${tyOpts()}</select></label></div>
   <p class="mute small" id="esv" style="margin:6px 0 0;min-height:1.2em"></p>
   <button id="sv" class="prim" style="width:100%;margin-top:6px">Done</button>
   <div class="lopt"><button data-o="cover">${x.c?'Change the cover':'Find a cover'}<small>Search, or paste a link, image address or ISBN</small></button><button data-o="done">I finished it<small>Moves it to your shelf</small></button>${rsHas(x.t)?rsOpt(x.t):''}<button data-o="hold">Put it on hold<small>Takes it out of Reading now. Pick it back up anytime.</small></button><button data-o="drop">Stop, I'm dropping it<small>Keeps a record of how far you got</small></button><button data-o="rm" class="lred">Remove it<small>Deletes it completely, like you never added it</small></button></div>`,
  (e,close)=>{if(e.target.id==='sv'){close();return}
    const b=e.target.closest('[data-o]');if(!b)return;const o=b.dataset.o;close();
    if(o==='cover')return coverPick([[null,x.y,x.t,x.s?{s:x.s}:{}]],c=>{x.c=c});
    if(o==='done')return libFinish(st.bc.indexOf(x));
    if(o==='rs')return rsToggle(x.t);
    const snap=libSnap();
    if(o==='rm'){st.bc.splice(st.bc.indexOf(x),1);refresh();return undoBar(`Removed ${x.t}.`,snap)}
    x.st=o;refresh();undoBar(o==='hold'?`${x.t} is on hold, under "On hold and dropped."`:`Dropped ${x.t}. It's under "On hold and dropped."`,snap)});
  const q=id=>sh.el.querySelector(id),open=()=>x.y==='YouTube'||x.y==='Podcast';
  const paint=()=>{const u=uOf(x),none=u==='none',opts=unitsFor(x.y,isOne(x));if(!opts.includes(u))opts.unshift(u);q('#eu').innerHTML=opts.map(k=>`<option value="${k}">${ULAB(k)}</option>`).join('');q('#eu').value=u;q('#ey').value=x.y;q('#erl').hidden=q('#evl').hidden=none;
    q('#erl').firstChild.textContent=(W[u][0].toUpperCase()+W[u].slice(1))+' done';q('#evl').firstChild.textContent='Out of'+(open()?' (optional)':'');q('#er').value=x.r;q('#ev').value=x.v||'';const eps=u==='eps'||u==='vids';q('#ertl').hidden=!eps;if(eps){q('#ertl').firstChild.textContent=u==='vids'?'Minutes per video':'Minutes per episode';q('#ert').value=rtOf(x)}};
  const saved=()=>{refresh();q('#esv').textContent='Saved.'};
  q('#eu').onchange=()=>{const nu=q('#eu').value;if(nu===uOf(x))return;if(nu===defU(x.y))delete x.u;else x.u=nu;x.r=0;x.v=0;paint();saved();if(nu!=='none')q('#ev').focus()};
  q('#ey').onchange=()=>{const old=uOf(x),one=isOne(x);x.y=q('#ey').value;const ok=unitsFor(x.y,one);if(!ok.includes(uOf(x))){const nu=ok[0];if(nu===defU(x.y))delete x.u;else x.u=nu}if(uOf(x)!==old){x.r=0;x.v=0}paint();saved()};
  q('#ev').onchange=()=>{const t=q('#ev').value.trim(),v=parseInt(t,10);if(v>0)x.v=v;else if(!t)x.v=0;else return paint();if(x.v&&x.r>x.v)x.r=x.v;paint();saved()};
  q('#ert').onchange=()=>{const v=parseInt(q('#ert').value,10);if(!(v>=0)||v>600)return paint();x.rt=v;paint();saved()};
  q('#er').onchange=()=>{const r=parseInt(q('#er').value,10);if(!(r>=0))return paint();x.r=x.v?Math.min(x.v,r):r;paint();saved()};
  paint()}
// ---------- shelf ----------
function libItems(){const out=[];st.finished.forEach((f,i)=>{const m=meta(f),k=KIND(f[1]);if(libFilt!=='all'&&k!==libFilt)return;out.push({i,d:f[0],y:f[1],t:f[2],k,c:m.c,lv:m.lv,p:m.p,s:k==='manga'?serOf(f[2],m):k==='web'&&f[1]==='YouTube'&&m.s?m.s:null,n:1})});
  if(!libGroup)return out;const g=new Map();out.forEach(x=>{const key=x.s?x.d.slice(0,4)+'|'+x.s:'i'+x.i;const e=g.get(key);if(!e){g.set(key,{...x,t:x.s||x.t,ids:[x.i],lvs:x.lv?[x.lv]:[]});return}
    e.n++;e.ids.push(x.i);if(x.lv)e.lvs.push(x.lv);if(x.d>e.d)e.d=x.d;if(!e.c&&x.c)e.c=x.c;e.p=(e.p||0)+(x.p||0)});
  return [...g.values()].map(e=>({...e,lv:e.lvs.length?Math.round(e.lvs.reduce((a,b)=>a+b,0)/e.lvs.length):0}))}
function drawShelf(){const items=libItems().sort((a,b)=>a.d<b.d?1:-1),by={};items.forEach(x=>{const y=/^\d{4}/.test(x.d)?x.d.slice(0,4):'';(by[y]=by[y]||[]).push(x)});
  const kinds=['all',...Object.keys(KN).filter(k=>st.finished.some(f=>KIND(f[1])===k))];if(!covRun&&!$('p-library').hidden&&st.finished.some(needsCover))setTimeout(findCovers,800);if(!afRun&&!$('p-library').hidden)setTimeout(animeRefile,3000);if(!$('p-library').hidden)setTimeout(checkCovers,1500);
  $('lv-shelf').innerHTML=`<div class="lchips">${kinds.map(k=>`<button data-f="${k}" aria-pressed="${libFilt===k}">${k==='all'?'All':KN[k]}</button>`).join('')}<label><input type="checkbox" id="lgrp"${libGroup?' checked':''}>Group by series and channel</label></div>`
   +`<p class="small mute lfind" id="lfindMsg">${covRun?'Finding covers…':''}</p>`
   +(Object.keys(by).sort().reverse().map(y=>`<div class="lyr"><b>${y||'Date unknown'}</b><span class="mute small">${by[y].reduce((p,x)=>p+x.n,0)} finished</span></div><div class="lgrid">${by[y].map(x=>`<button class="ltile" data-ids="${(x.ids||[x.i]).join(',')}" aria-label="${esc(x.t)}">${coverHTML(x.t,x.c,x.lv,x.n>1?`<span class="lstk">${x.n} ${x.k==='web'?'videos':'vols'}</span>`:'')}<span class="lcap">${esc(x.t)}</span></button>`).join('')}</div>`).join('')||'<p class="mute small">Nothing finished yet. When you finish something it shows up here.</p>')}
$('lv-shelf').onclick=e=>{const f=e.target.closest('[data-f]');if(f){libFilt=f.dataset.f;return drawShelf()}
  const t=e.target.closest('.ltile');if(t)tileSheet(t.dataset.ids.split(',').map(Number))};
$('lv-shelf').onchange=e=>{if(e.target.id==='lgrp'){libGroup=e.target.checked;libSave();drawShelf()}};
function tileSheet(ids){const fs=ids.map(i=>st.finished[i]).filter(Boolean);if(!fs.length)return;const one=fs.length===1,f=fs[0],m=meta(f),vw=f[1]==='YouTube'?'videos':'volumes';
  lsheet(`<h3>${esc(one?f[2]:f[1]==='YouTube'?m.s||f[2]:serOf(f[2],m))}<button class="x" data-close aria-label="Close">×</button></h3>
   <div class="lhead">${coverHTML(f[2],m.c,m.lv)}<div class="small mute">${esc(tyl(f[1]))}${LV&&m.lv?` · level ${m.lv}`:''}${m.p?` · ${m.p} pages`:''}${(()=>{const mn=fs.reduce((t,x)=>t+(meta(x).min||0),0);return mn?` · ${hm(mn)} logged`:''})()}<br>${one?(f[0]?'Finished '+esc(finLabel(f[0]).replace(/^Sometime/,'sometime')):'Finished, date unknown'):fs.length+' '+vw}</div></div>
   ${one?`${dpick('td',f[0])}<div class="lform2"><label>Type<select id="ty">${tyOpts(f[1])}</select></label></div><button id="tsv" style="width:100%;margin-top:10px">Save changes</button>`
     :`<ul class="lvols">${fs.map(x=>`<li>${esc(x[2])}<span class="mute small">${esc(finLabel(x[0]))}</span></li>`).join('')}</ul>`}
   <div class="lopt"><button data-o="cover">${m.c?'Change the cover':'Find a cover'}<small>Search, or paste a link, image address or ISBN</small></button>${one&&rsHas(f[2])?rsOpt(f[2]):''}<button data-o="rm" class="lred">Remove from my shelf<small>${one?'Deletes this finished title':'Deletes all '+fs.length+' '+vw}</small></button></div>`,
  (e,close)=>{const s=e.target.closest('.lsheet');
    if(e.target.id==='tsv'){f[0]=dpickVal(s.querySelector('#td'));f[1]=s.querySelector('#ty').value;st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);close();return refresh()}
    const b=e.target.closest('[data-o]');if(!b)return;
    if(b.dataset.o==='rs'){close();return rsToggle(f[2])}
    if(b.dataset.o==='rm'){const snap=libSnap();close();ids.sort((a,b)=>b-a).forEach(i=>st.finished.splice(i,1));refresh();return undoBar(one?`Removed ${f[2]} from your shelf.`:`Removed ${fs.length} ${vw} from your shelf.`,snap)}
    if(b.dataset.o==='cover'){close();coverPick(fs)}});dpickInit(document)}
async function coverPick(fs,onSet){const f=fs[0],k=KIND(f[1]),q=String(f[2]).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'');const sh=lsheet(`<h3>Pick a cover<button class="x" data-close aria-label="Close">×</button></h3><input id="cq" value="${esc(q)}" aria-label="Search for a cover">
   <div class="lform2" style="grid-template-columns:1fr auto;margin-top:10px"><input id="cl" placeholder="Or paste an Amazon link, ISBN, or image address" aria-label="Amazon link, ISBN, or image address"><button id="clgo">Use it</button></div><p class="small" style="margin:8px 0 0"><a id="cgi" href="#" target="_blank" rel="noopener" style="color:var(--pur)">Search Google Images</a>${k==='game'?' · <a id="cbl" href="#" target="_blank" rel="noopener" style="color:var(--pur)">Search Backloggd</a>':''}</p><p id="clmsg" class="mute small" style="margin:4px 0 0">On Google Images, right-click the picture you want (or press and hold on a phone), choose Copy image address, and paste it above.</p>
   <div id="cr" class="lcovs"><p class="mute small">Searching…</p></div>`,
  (e,close)=>{const set=c=>{if(onSet)onSet(c);else fs.forEach(x=>{const m=meta(x);m.c=c;delete m.nc;x[3]=m});close();refresh()};
    if(e.target.id==='clgo'){const v=sh.el.querySelector('#cl').value.trim(),m=v.match(/\/(?:dp|gp\/product|ASIN)\/([0-9A-Z]{10})/i)||v.replace(/[-\s]/g,'').match(/^([0-9X]{10}|97[89][0-9]{10}|B0[0-9A-Z]{8})$/i),c=m&&(/^B0/i.test(m[1])?`https://m.media-amazon.com/images/P/${m[1].toUpperCase()}.09._SCLZZZZZZZ_.jpg`:amz(m[1]))||(!/amazon\./i.test(v)&&/^https?:\/\/\S+$/i.test(v)&&!/^https?:\/\/(www\.)?google\./i.test(v)?v.replace(/^http:/i,'https:'):null);
      // Google Images often copies the picture itself (a data: address) instead of a link. Shrink it so it fits in a sheet cell.
      if(/^data:image\//i.test(v)){const im=new Image();im.onload=()=>{const w=Math.min(300,im.naturalWidth),h=Math.round(im.naturalHeight*w/im.naturalWidth),cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);let q=.85,d=cv.toDataURL('image/jpeg',q);while(d.length>45000&&q>.4){q-=.15;d=cv.toDataURL('image/jpeg',q)}set(d)};im.onerror=()=>{sh.el.querySelector('#clmsg').textContent="Couldn't read that picture. Open the full image and copy its address instead."};im.src=v;return}
      if(!c){sh.el.querySelector('#clmsg').textContent=/^https:\/\/(www\.)?google\./i.test(v)?"That's a link to the Google page, not the picture. Open the image, then right-click it and choose Copy image address.":'Paste an Amazon link, a 10 or 13 digit ISBN, or an image address.';return}
      const im=new Image();im.referrerPolicy='no-referrer';im.onload=()=>{if(im.naturalWidth<10)sh.el.querySelector('#clmsg').textContent="Amazon doesn't have a picture for that one. Try the image address instead.";else set(c)};im.onerror=()=>{sh.el.querySelector('#clmsg').textContent="Couldn't load that picture. Some sites block their images from being shown elsewhere, so try another result."};im.src=c;sh.el.querySelector('#clmsg').textContent='Checking…';return}
    const b=e.target.closest('[data-c]');if(!b)return;set(b.dataset.c)});
  // Volume covers from Google Books (shown through Amazon by ISBN), then the series cover from AniList, then Wikipedia. A result whose picture doesn't load is dropped.
  let seq=0;const run=async()=>{const v=sh.el.querySelector('#cq').value.trim(),my=++seq;const r=sh.el.querySelector('#cr');if(!v){r.innerHTML='';return}r.innerHTML='<p class="mute small">Searching…</p>';
    const ser=serOf(v),at=k==='anime'?'ANIME':k==='manga'||k==='book'?'MANGA':null,books=k==='manga'||k==='book';
    const vid=k==='movie'||k==='show'||k==='anime';const vn=k==='game'?await vnSearch(v).catch(()=>[]):[];const [gb,al,wd,itm,itv]=await Promise.all([books?gbSearch(v).catch(()=>[]):[],k==='show'||k==='game'?[]:alSearch(edBase(ser),at).catch(()=>[]),k==='manga'||k==='anime'?[]:wdSearch(v).catch(()=>[]),vid?itSearch(v,'movie').catch(()=>[]):[],vid?itSearch(v,'tvSeason').catch(()=>[]):[]]);if(my!==seq)return;
    const seen=new Set(),hits=[...vn,...gb.map(h=>({...h,sub:[h.sub,'Google Books'].filter(Boolean).join(' · ')})),...al.map(h=>({...h,sub:[h.sub,'AniList'].filter(Boolean).join(' · ')})),...(f[1]==='Drama'?[...itv,...itm]:[...itm,...itv]).map(h=>({...h,sub:h.sub+' · Apple TV'})),...wd].filter(h=>h.c&&!seen.has(h.c)&&seen.add(h.c));
    r.innerHTML=hits.length?hits.map(h=>`<button data-c="${esc(h.c)}" aria-label="${esc(h.t)}"><div class="lcv"><img src="${esc(h.c)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('button').remove()" onload="if(this.naturalWidth<10||(this.naturalWidth===128&amp;&amp;this.naturalHeight===184&amp;&amp;this.src.includes('books.google')))this.closest('button').remove()"></div><span class="lcap">${esc(h.t)}<br><span class="mute">${esc(h.sub||'')}</span></span></button>`).join(''):'<p class="mute small">No covers found. Try the Japanese title, or paste an Amazon link.</p>'};
  // Google Images opens in a new tab with the search box's words, plus 表紙 (cover) for books and manga or ポスター (poster) for movies and shows.
  const gi=()=>{const v=sh.el.querySelector('#cq').value.trim(),add=k==='manga'||k==='book'?' 表紙':k==='movie'||k==='show'||k==='anime'?' ポスター':'';sh.el.querySelector('#cgi').href='https://www.google.com/search?tbm=isch&q='+encodeURIComponent(v+add);const bl=sh.el.querySelector('#cbl');if(bl)bl.href='https://www.backloggd.com/search/games/'+encodeURIComponent(v)};gi();sh.el.querySelector('#cq').addEventListener('input',gi);
  let tm;sh.el.querySelector('#cq').oninput=()=>{clearTimeout(tm);tm=setTimeout(run,450)};run()}
const badCov=new Set();let covRun=false,covAuto=false;
window.__lcf=src=>{if(badCov.has(src))return;badCov.add(src);clearTimeout(window.__lcfT);window.__lcfT=setTimeout(()=>findCovers(),1500)};
const imgOK=u=>new Promise(r=>{if(!u)return r(false);const i=new Image();i.referrerPolicy='no-referrer';const t=setTimeout(()=>r(false),8000);i.onload=()=>{clearTimeout(t);r(i.naturalWidth>=10&&!(i.naturalWidth===128&&i.naturalHeight===184&&u.includes('books.google')))};i.onerror=()=>{clearTimeout(t);r(false)};i.src=u});
const covFailed=new WeakSet();const needsCover=f=>{if(covFailed.has(f))return false;const m=meta(f);return (!m.c&&!m.nc)||(m.c&&badCov.has(fixC(m.c)))};
// A search hit only counts if it has the series name and, when the title has a volume number, the same number. (Before Dec 2026 the finder also took the top two hits, which gave ハピネス 8 an English self-help cover.)
const volOf=t=>{const m=String(t).normalize('NFKC').match(/(\d+)\D*$/);return m?+m[1]:null};
function sameBook(hitT,title,ser){const h=norm(hitT),s=norm(ser);if(!s||!h.includes(s))return false;const v=volOf(title);if(v===null||ser===title)return true;return(h.slice(h.indexOf(s)+s.length).match(/\d+/g)||[]).map(Number).includes(v)}
// One-time check of covers saved by the old finder: look up the cover's ISBN and drop it if that book isn't this title.
async function checkCovers(){try{if(!localStorage.getItem(STORE+'-covchk4')){localStorage.setItem(STORE+'-covchk4','1');let n=0;st.finished.forEach(f=>{const m=meta(f);if(m.nc){delete m.nc;f[3]=m;n++}});if(n){save();setTimeout(findCovers,500)}}if(localStorage.getItem(STORE+'-covchk2'))return;localStorage.setItem(STORE+'-covchk2','1')}catch(e){return}
  const seen=new Map();let dropped=0;
  for(const f of st.finished){const k=KIND(f[1]);if(k!=='manga'&&k!=='book')continue;const m=meta(f);if(!m.c)continue;const c=fixC(m.c);
    let q=null;const a=c.match(/images\/P\/([0-9X]{10})\./i),g=c.match(/books\.google\.[a-z.]+\/books\/(?:content|publisher\/content)\?[^"]*\bid=([\w-]+)/i);
    if(a)q='q=isbn:'+a[1];else if(g)q='id:'+g[1];else continue;
    if(!seen.has(q)){let t=null;try{const r=await fetch(q.startsWith('id:')?'https://www.googleapis.com/books/v1/volumes/'+q.slice(3)+(GB_KEY?'?key='+GB_KEY:''):'https://www.googleapis.com/books/v1/volumes?'+q+(GB_KEY?'&key='+GB_KEY:''));if(r.ok){const j=await r.json(),v=j.volumeInfo||(j.items&&j.items[0]&&j.items[0].volumeInfo);if(v)t=[v.title,v.subtitle].filter(Boolean).join(' ')}}catch(e){}seen.set(q,t);await new Promise(r=>setTimeout(r,250))}
    const t=seen.get(q);if(!t)continue;const title=String(f[2]),ser=k==='manga'?serOf(title,m):title;
    if(!sameBook(t,title,ser)&&!norm(title).includes(norm(t))){delete m.c;delete m.nc;f[3]=m;dropped++}}
  if(dropped){save();refresh();setTimeout(findCovers,500)}}
// Returns a cover URL, null when every search worked and found nothing, or undefined when a search failed (rate limit, offline) so it gets tried again later.
let alLast=0,alMemo=new Map();
async function alOnce(q,type){const k=type+'|'+norm(q);if(alMemo.has(k))return alMemo.get(k);const w=alLast+2200-Date.now();if(w>0)await new Promise(r=>setTimeout(r,w));alLast=Date.now();const r=await alSearch(q,type);alMemo.set(k,r);return r}
async function coverFor(f){const k=KIND(f[1]),title=String(f[2]).replace(/[\s　]*[「【［\[][^」】］\]]*[」】］\]]\s*$/,'').replace(/[(（]\s*(\d+)\s*[)）]/g,' $1').replace(/\s+/g,' ').trim(),ser=k==='manga'?serOf(f[2],meta(f)):title,tries=[];let err=false;
  if(k==='book'||k==='manga'){try{const r=await gbSearch(title),exact=r.filter(h=>sameBook(h.t,title,ser));for(const h of exact){if(h.isbn)tries.push(amz(h.isbn));if(h.thumb)tries.push(h.thumb)}}catch(e){err=true}}
  for(const u of [...new Set(tries.filter(Boolean))])if(await imgOK(u))return u;
  if(k==='manga'||k==='anime'||k==='book'){try{const q=k==='manga'?edBase(ser):ser,r=await alOnce(q,k==='anime'?'ANIME':'MANGA'),nq=norm(q),same=x=>(x.names||[x.t]).some(n=>norm(n)===nq);const h=r.find(same)||(k!=='book'&&r[0]&&(x=>(x.names||[x.t]).some(n=>norm(n).includes(nq)))(r[0])&&r[0]);if(h&&h.c&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k==='game'){try{const r=await vnSearch(title),h=r.find(x=>x.c&&norm(x.t)===norm(title));if(h&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k==='movie'||k==='show'){try{const r=await itSearch(title,k==='show'?'tvSeason':'movie'),h=r.find(x=>norm(x.t)===norm(title))||r.find(x=>norm(x.t).includes(norm(title)));if(h&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k==='movie'){try{const r=await alOnce(title,'ANIME'),nq=norm(title),h=r.find(x=>(x.names||[x.t]).some(n=>norm(n)===nq));if(h&&h.c&&await imgOK(h.c))return h.c}catch(e){err=true}}
  if(k!=='manga'&&k!=='anime'){try{const r=await wdSearch(title);for(const h of r)if(h.c&&await imgOK(h.c))return h.c}catch(e){err=true}}
  return err?undefined:null}
async function findCovers(){if(covRun)return;const todo=st.finished.filter(needsCover);if(!todo.length)return;covRun=true;const cache=new Map();let found=0,n=0,fails=0;
  const say=t=>{const e=$('lfindMsg');if(e)e.textContent=t};
  for(const f of todo){n++;say(`Finding covers… ${n} of ${todo.length}`);const k=KIND(f[1]),ck=k+'|'+f[2];
    if(!cache.has(ck))cache.set(ck,await coverFor(f));const c=cache.get(ck),m=meta(f);if(c){m.c=c;delete m.nc;found++}else if(c===null){delete m.c;m.nc=1}else{delete m.c;cache.delete(ck);covFailed.add(f);fails++}f[3]=m;
    if(n%8===0){save();if(!$('p-library').hidden)drawShelf()}}
  covRun=false;say(fails?`Couldn't reach the cover search for ${fails} ${fails===1?'title':'titles'}. They'll be tried again next time you open the app.`:'');save();refresh()}
// ---------- stats and year ----------
const libYears=()=>[...new Set(st.finished.map(f=>f[0].slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort();
// Finish dates can be a day (2024-05-03), a month (2024-05), a year (2024) or unknown (''). Unknown counts in all-time totals only,
// a year counts in that year but no month, a month counts in that month but never toward a single day.
function finLabel(d){if(!d)return'Date unknown';if(/^\d{4}$/.test(d))return'Sometime in '+d;if(/^\d{4}-\d{2}$/.test(d))return new Date(+d.slice(0,4),+d.slice(5,7)-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});return parse(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
const finMo=d=>/^\d{4}-\d{2}/.test(d||'')?+d.slice(5,7)-1:-1;
function dpick(id,val,blank){val=val||'';const mode=/^\d{4}-\d{2}-\d{2}$/.test(val)?'day':/^\d{4}-\d{2}$/.test(val)?'month':/^\d{4}$/.test(val)?'year':val===''&&blank?blank:'none';
  const ty=today().getFullYear(),y0=+(val.slice(0,4))||ty,ys=[];for(let y=ty;y>=Math.min(1970,y0);y--)ys.push(y);const mo=finMo(val);
  return `<div class="dpick" id="${id}" data-mode="${mode}"><span class="small mute">Finished on</span><div class="lchips">${[['day','Day'],['month','Month'],['year','Year only'],['none','Date unknown']].map(([k,l])=>`<button type="button" data-dm="${k}" aria-pressed="${k===mode}">${l}</button>`).join('')}</div>
   <div class="dpin"><input type="date" data-dp="day" value="${mode==='day'?esc(val):''}" aria-label="Day finished"><select data-dp="mo" aria-label="Month finished">${Array.from({length:12},(_,i)=>`<option value="${i}"${i===(mo>=0?mo:today().getMonth())?' selected':''}>${new Date(2026,i,1).toLocaleDateString('en-US',{month:'long'})}</option>`).join('')}</select><select data-dp="yr" aria-label="Year finished">${ys.map(y=>`<option${y===y0?' selected':''}>${y}</option>`).join('')}</select></div>
   <p class="small mute dpnote"></p></div>`}
function dpickShow(el){const m=el.dataset.mode,q=s=>el.querySelector(s);q('[data-dp=day]').hidden=m!=='day';q('[data-dp=mo]').hidden=m!=='month';q('[data-dp=yr]').hidden=m!=='month'&&m!=='year';
  el.querySelectorAll('[data-dm]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.dm===m));
  q('.dpnote').textContent=m==='day'?'Leave it blank if you don\'t know the date.':m==='month'?'Counts in that month, but not on any one day.':m==='year'?'Counts in that year, but not in any month.':'Counts in your totals, but not in any year or month.'}
function dpickVal(el){if(!el)return'';const m=el.dataset.mode,q=s=>el.querySelector(s).value;if(m==='day'){const v=q('[data-dp=day]');return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:''}
  if(m==='month')return q('[data-dp=yr]')+'-'+String(+q('[data-dp=mo]')+1).padStart(2,'0');if(m==='year')return q('[data-dp=yr]');return''}
document.addEventListener('click',e=>{const b=e.target.closest('.dpick [data-dm]');if(!b)return;const el=b.closest('.dpick');el.dataset.mode=b.dataset.dm;dpickShow(el)});
const dpickInit=root=>root.querySelectorAll('.dpick').forEach(dpickShow);
function yearChips(ys){ys=ys||libYears();if(!ys.includes(libYear))libYear=ys[ys.length-1]||libYear;return `<div class="lchips">${ys.map(y=>`<button data-y="${y}" aria-pressed="${y===libYear}">${y}</button>`).join('')}</div>`}
function lbars(series,keys,colors,h=170){const Wd=640,P=8,bw=(Wd-P)/12,max=Math.max(1,...series.map(s=>keys.reduce((p,k)=>p+(s[k]||0),0)));const mo='JFMAMJJASOND';let g='';
  series.forEach((s,i)=>{let y=h-20;keys.forEach(k=>{const v=s[k]||0;if(!v)return;const bh=v/max*(h-42);y-=bh;g+=`<rect x="${P+i*bw+4}" y="${y}" width="${bw-8}" height="${bh}" rx="3" fill="${colors[k]}"/>`});
    const t=keys.reduce((p,k)=>p+(s[k]||0),0);if(t)g+=`<text x="${P+i*bw+bw/2}" y="${y-5}" fill="#ccc" font-size="11" text-anchor="middle">${t.toLocaleString()}</text>`;g+=`<text x="${P+i*bw+bw/2}" y="${h-4}" fill="#888" font-size="11" text-anchor="middle">${mo[i]}</text>`});
  return `<svg class="lch" viewBox="0 0 ${Wd} ${h}" role="img" aria-label="Bar chart by month">${g}</svg>`}
const legend=ks=>`<div class="legend">${ks.map(k=>`<span><i style="background:${KC[k]}"></i>${KN[k]}</span>`).join('')}</div>`;
function drawLStats(){if(!$('lv-stats'))return;const ys=libYears();if(!ys.length){$('lv-stats').innerHTML='<p class="mute small">Finish a few titles and your stats show up here.</p>';return}if(!ys.includes(libYear))libYear=ys[ys.length-1];
  const f=st.finished.filter(x=>x[0].startsWith(libYear)&&KIND(x[1])!=='web'),per=Array.from({length:12},()=>({})),pg=Array.from({length:12},()=>({p:0}));
  f.forEach(x=>{const mo=finMo(x[0]),k=KIND(x[1]);if(mo<0)return;per[mo][k]=(per[mo][k]||0)+1;pg[mo].p+=meta(x).p||0});const pages=f.reduce((p,x)=>p+(meta(x).p||0),0),noMo=f.filter(x=>finMo(x[0])<0).length,unk=st.finished.filter(x=>!x[0]&&KIND(x[1])!=='web').length;
  const fd_=d=>d.length===7?d+'-15':d,lvAll=st.finished.filter(x=>meta(x).lv&&finMo(x[0])>=0).map(x=>[fd_(x[0]),...x.slice(1)]).sort((a,b)=>a[0]<b[0]?-1:1),fy=f.filter(x=>meta(x).lv),avg=fy.length?fy.reduce((p,x)=>p+meta(x).lv,0)/fy.length:0;
  let diff='<p class="mute small">Levels come in with Natively imports, and from Jiten once it connects. Finished titles with a level show up here.</p>';
  if(lvAll.length>1){const Wd=640,H=230,P=34,t0=parse(lvAll[0][0]).getTime(),t1=today().getTime()+1,ls=lvAll.map(x=>meta(x).lv),lo=Math.min(...ls)-3,hi=Math.max(...ls)+3,X=d=>P+(parse(d).getTime()-t0)/(t1-t0)*(Wd-P-8),Y=l=>H-24-(l-lo)/(hi-lo)*(H-40);let sc='';
    for(let l=Math.ceil(lo/5)*5;l<=hi;l+=5)sc+=`<line x1="${P}" x2="${Wd}" y1="${Y(l)}" y2="${Y(l)}" stroke="#2a2a2a"/><text x="${P-6}" y="${Y(l)+4}" fill="#888" font-size="11" text-anchor="end">${l}</text>`;
    libYears().forEach(y=>{const x=X(y+'-01-01');if(x>P+20)sc+=`<line x1="${x}" x2="${x}" y1="10" y2="${H-24}" stroke="#333" stroke-dasharray="3 4"/><text x="${x+4}" y="${H-8}" fill="#888" font-size="11">${y}</text>`});
    lvAll.forEach(x=>sc+=`<circle cx="${X(x[0])}" cy="${Y(meta(x).lv)}" r="4.5" fill="${KC[KIND(x[1])]}" opacity=".85"><title>${esc(x[2])}: level ${meta(x).lv}</title></circle>`);
    const tr=lvAll.map((x,i)=>{const w=lvAll.slice(Math.max(0,i-9),i+1).map(z=>meta(z).lv).sort((a,b)=>a-b);return X(x[0])+','+Y(w[w.length>>1])});sc+=`<polyline points="${tr.join(' ')}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>`;
    diff=`<svg class="lch" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Difficulty level of each finished title over time">${sc}</svg>${legend([...new Set(lvAll.map(x=>KIND(x[1])))])}<p class="mute small" style="margin:8px 0 0">Each dot is a finished title. The white line is your typical level over your last 10 titles. Higher is harder. Levels are Natively's for now.</p>`}
  const kinds=[...new Set(f.map(x=>KIND(x[1])))];
  $('lv-stats').innerHTML=yearChips()+`<div class="lnums"><div><b>${f.length}</b><span>titles finished in ${libYear}</span></div><div><b>${pages?pages.toLocaleString():'–'}</b><span>pages in finished books</span></div>${LV?`<div><b>${avg?avg.toFixed(1):'–'}</b><span>average level</span></div>`:''}</div>
   <div class="card lcard"><h3>Titles finished by month</h3>${lbars(per,Object.keys(KC),KC)}${legend(kinds)}${noMo||unk?`<p class="mute small" style="margin:6px 0 0">${[noMo?`${noMo} finished sometime in ${libYear} with no month ${noMo===1?'is':'are'} in the totals but not the bars.`:'',unk?`${unk} with the date unknown ${unk===1?'counts':'count'} only in your all-time total.`:''].filter(Boolean).join(' ')}</p>`:''}</div>
   ${pages?`<div class="card lcard"><h3>Pages finished by month</h3>${lbars(pg,['p'],{p:'#fbbf24'})}<p class="mute small" style="margin:6px 0 0">Pages of the books and manga volumes you finished each month.</p></div>`:''}
   ${LV?`<div class="card lcard"><h3>Difficulty over time</h3>${diff}</div>`:''}`}
// Year in review: time first (from the daily log), then titles. Progress already has averages, records and charts, so this is a one-year summary to read and share, not more charts.
const anyYears=()=>[...new Set([...libYears(),...st.days.filter(r=>r[1]||r[2]||r[3]).map(r=>r[0].slice(0,4))])].sort();
function drawLYear(){const ys=anyYears();if(!ys.length){$('lv-year').innerHTML='<p class="mute small">Your year in review shows up once you log some time.</p>';lyTxt='';if($('lyCopy'))$('lyCopy').hidden=true;if($('lySum'))$('lySum').textContent='';return}
  const chips=yearChips(ys),f=st.finished.filter(x=>x[0].startsWith(libYear)&&KIND(x[1])!=='web'),all=series(),yr=all.filter(x=>key(x.d).startsWith(libYear)),py=all.filter(x=>key(x.d).startsWith(String(+libYear-1)));
  const sum=(a,g)=>a.reduce((p,x)=>p+g(x),0),H=m=>Math.round(m/60),T=sum(yr,tot),pT=sum(py,tot),L=sum(yr,x=>x.lis),R=sum(yr,x=>x.read),S=sum(yr,x=>x.srs),dn=yr.filter(x=>tot(x)>0).length,sk=streaks(yr).best,big=yr.reduce((m,x)=>tot(x)>(m?tot(m):0)?x:m,null);
  const thisYear=libYear===String(today().getFullYear()),stg=STAGES[curStage()],share=T?Math.round((L+R)/T*100):0,tgt=thisYear&&!st.noPath&&stg.imm!=null?Math.round(stg.imm*100):null;
  const vs=pT>=600?` (${T>=pT?'up':'down'} from ${H(pT)} in ${+libYear-1})`:'';
  const fd=d=>d.toLocaleDateString('en-US',{month:'long',day:'numeric'});
  const timeCard=T?`<div class="card lcard"><h3>Time</h3><div class="lnums"><div><b>${H(T).toLocaleString()}</b><span>hours${vs}</span></div><div><b>${dn}</b><span>${dn===1?'day':'days'} with study</span></div></div>
   <p>Listening ${H(L)} h · Reading ${H(R)} h · SRS and grammar ${H(S)} h.<br>${share}% immersion${tgt!=null?` (your learning stage aims for ${tgt}%)`:''}.${big?` Biggest day: ${fd(big.d)}, ${hm(tot(big))}.`:''}</p></div>`:'';
  let titles='',top=null,ktxt='';
  if(f.length){const pages=f.reduce((p,x)=>p+(meta(x).p||0),0),ser={};f.filter(x=>KIND(x[1])==='manga').forEach(x=>{const s_=serOf(x[2],meta(x));ser[s_]=(ser[s_]||[]).concat([x])});
    top=Object.entries(ser).sort((a,b)=>b[1].length-a[1].length)[0];const mon={};f.forEach(x=>{const mo=finMo(x[0]);if(mo>=0)mon[mo+1]=(mon[mo+1]||0)+1});const bm=Object.entries(mon).sort((a,b)=>b[1]-a[1])[0];
    const kinds={};f.forEach(x=>{const k=KIND(x[1]);kinds[k]=(kinds[k]||0)+1});ktxt=Object.entries(kinds).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${n} ${k==='book'?(n===1?'book':'books'):k==='movie'?(n===1?'movie':'movies'):k==='show'?'dorama':k==='anime'?'anime series':k==='game'?(n===1?'game':'games'):k}`).join(', ');
    const mname=bm?new Date(2026,+bm[0]-1,1).toLocaleDateString('en-US',{month:'long'}):'';
    titles=`<div class="card lcard"><h3>Titles</h3><div class="lnums"><div><b>${f.length}</b><span>${f.length===1?'title':'titles'} finished</span></div><div><b>${pages?pages.toLocaleString():'–'}</b><span>pages in finished books</span></div></div>
   <p>${ktxt}.${bm?` Busiest month: ${mname}, with ${bm[1]} finished.`:''}</p>
   ${top&&top[1].length>1?`<div class="lhl">${coverHTML(top[0],(top[1].find(x=>meta(x).c)||[])[3]&&meta(top[1].find(x=>meta(x).c)).c)}<div><div class="small mute">Most read series</div><b>${esc(top[0])}</b><div class="small mute">${top[1].length} volumes</div></div></div>`:''}</div>`;
  }
  const txt=[`My ${libYear} in Japanese`,T?`⏱️ ${H(T).toLocaleString()} hours${vs}: listening ${H(L)}, reading ${H(R)}, SRS and grammar ${H(S)}`:'',T?`📅 ${dn} ${dn===1?'day':'days'} with study`:'',f.length?`📚 ${f.length} ${f.length===1?'title':'titles'} finished (${ktxt})`:'',top&&top[1].length>1?`Most read: ${top[0]}, ${top[1].length} volumes`:''].filter(Boolean).join('\n');
  $('lv-year').innerHTML=chips+(T||f.length?timeCard+titles:'<p class="mute small">Nothing logged this year yet.</p>');
  lyTxt=T||f.length?txt:'';if($('lyCopy'))$('lyCopy').hidden=!lyTxt;if($('lySum'))$('lySum').textContent=libYear+(T?' · '+H(T).toLocaleString()+' hours':'')}
// Copy my year, on the Share card: the year shown under Your year.
let lyTxt='';
function copyOld(t){const x=document.createElement('textarea');x.value=t;x.setAttribute('readonly','');x.style.cssText='position:fixed;opacity:0;top:0';document.body.append(x);x.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}x.remove();return ok}
if($('lyCopy'))$('lyCopy').onclick=()=>{const say=ok=>{$('shareMsg').textContent=ok?'Copied your year. Paste it in Discord.':'Could not copy. Your browser blocked it.'};(navigator.clipboard?navigator.clipboard.writeText(lyTxt):Promise.reject()).then(()=>say(true),()=>say(copyOld(lyTxt)))}
function libDraw(){$('lm-now').hidden=libMode!=='now';if($('flAdd'))$('flAdd').hidden=libMode!=='fin';$('lm-fin').hidden=libMode!=='fin';document.querySelectorAll('#lmode button').forEach(b=>b.setAttribute('aria-selected',b.dataset.mode===libMode));drawShelf();if(libMode==='fin')try{drawLStats()}catch(e){}}
document.querySelectorAll('#lmode button').forEach(b=>b.onclick=()=>{libMode=b.dataset.mode;libSave();libDraw()});
$('lv-year').addEventListener('click',e=>{const b=e.target.closest('[data-y]');if(b){libYear=b.dataset.y;drawLYear()}});
// ---------- search ----------
async function alSearch(q,type){const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:'query($q:String,$t:MediaType){Page(perPage:8){media(search:$q,type:$t,sort:SEARCH_MATCH){type format episodes volumes countryOfOrigin title{native romaji english} synonyms coverImage{large}}}}',variables:{q,t:type||null}})});
  if(!r.ok)throw new Error('anilist '+r.status);const j=await r.json();if(j.errors&&!j.data)throw new Error('anilist');return((j.data&&j.data.Page&&j.data.Page.media)||[]).filter(m=>!m.countryOfOrigin||m.countryOfOrigin==='JP').map(m=>{const y=m.type==='ANIME'?(m.format==='MOVIE'?'Movie':'Anime'):m.format==='NOVEL'?'Novel':'Manga';
    return{t:m.title.native||m.title.romaji,names:[m.title.native,m.title.romaji,m.title.english,...(m.synonyms||[])].filter(Boolean),y,c:m.coverImage&&m.coverImage.large,src:'AniList',series:m.type==='MANGA'&&m.format!=='ONE_SHOT',eps:m.episodes,vols:m.volumes,sub:[y==='Movie'?'Anime film':y,m.episodes?m.episodes+' episodes':m.volumes?m.volumes+' volumes':''].filter(Boolean).join(' · ')}})}
async function wdSearch(q){const s=await(await fetch('https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&language=ja&uselang=ja&type=item&limit=7&search='+encodeURIComponent(q))).json();const ids=(s.search||[]).map(x=>x.id);if(!ids.length)return[];
  const e=await(await fetch('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=sitelinks|descriptions|labels&sitefilter=enwiki&languages=en|ja&ids='+ids.join('|'))).json();
  const out=[];for(const id of ids){const it=e.entities[id]||{},d=((it.descriptions||{}).en||{}).value||'',lab=((it.labels||{}).ja||{}).value||'';if(!lab)continue;
    const y=/video game|visual novel/i.test(d)?'Game':/television|tv series|drama/i.test(d)?'Drama':/film|movie/i.test(d)?(/anime/i.test(d)?'Movie':'Movie'):/novel|book/i.test(d)?'Novel':null;if(!y)continue;
    out.push({id,t:lab,y,sub:d,en:((it.sitelinks||{}).enwiki||{}).title,src:'Wikipedia'})}
  await Promise.all(out.map(async o=>{if(!o.en)return;try{const p=await(await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(o.en))).json();o.c=p.thumbnail&&p.thumbnail.source}catch(e){}}));return out}
// Movie and TV posters from the Apple TV / iTunes store in Japan (no key needed). Wikipedia's API leaves out most posters, since they aren't free images.
async function itSearch(q,ent){const j=await(await fetch('https://itunes.apple.com/search?media='+(ent==='tvSeason'?'tvShow':'movie')+'&entity='+ent+'&limit=8&country=jp&lang=ja_jp&term='+encodeURIComponent(q))).json();
  return(j.results||[]).map(x=>({t:ent==='tvSeason'?x.collectionName:x.trackName,y:ent==='tvSeason'?'Drama':'Movie',c:(x.artworkUrl100||'').replace(/\/\d+x\d+bb\./,'/600x600bb.'),src:'Apple TV',sub:[ent==='tvSeason'?'TV':'Movie',(x.releaseDate||'').slice(0,4)].filter(Boolean).join(' · ')})).filter(x=>x.t&&x.c)}
// Visual novels from VNDB (free, no key). Only covers VNDB rates as safe are used.
async function vnSearch(q){const r=await fetch('https://api.vndb.org/kana/vn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filters:['search','=',q],fields:'title,alttitle,released,image.url,image.sexual,image.violence',results:8,sort:'searchrank'})});if(!r.ok)throw new Error('vndb');const j=await r.json();
  return(j.results||[]).map(v=>({t:v.alttitle||v.title,y:'Game',c:v.image&&v.image.sexual<1&&v.image.violence<2?v.image.url:'',src:'VNDB',sub:['Visual novel',(v.released||'').slice(0,4),v.alttitle&&v.alttitle!==v.title?v.title:''].filter(Boolean).join(' · ')})).filter(x=>x.t)}
async function podSearch(q){const j=await(await fetch('https://itunes.apple.com/search?media=podcast&entity=podcast&limit=5&country=jp&term='+encodeURIComponent(q))).json();
  return(j.results||[]).map(x=>({t:x.collectionName,y:'Podcast',c:x.artworkUrl600||x.artworkUrl100,eps:x.trackCount||0,src:'Apple Podcasts',sub:['Podcast',x.trackCount?x.trackCount+' episodes':'',x.artistName].filter(Boolean).join(' · ')}))}
async function ytLookup(u){const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(u));if(!r.ok)return[];const j=await r.json();
  return[{t:j.author_name||j.title,y:'YouTube',c:j.thumbnail_url,src:'YouTube',sub:'YouTube channel · from the video "'+(j.title||'')+'"'},{t:j.title,y:'YouTube',c:j.thumbnail_url,src:'YouTube',sub:'Just this video · '+(j.author_name||'')}]}
async function gbSearch(q){const r=await fetch('https://www.googleapis.com/books/v1/volumes?maxResults=8&printType=books&q='+encodeURIComponent(q)+(GB_KEY?'&key='+GB_KEY:''));if(!r.ok)throw new Error('books '+r.status);const j=await r.json();
  return(j.items||[]).map(it=>{const v=it.volumeInfo||{},ids=v.industryIdentifiers||[],isbn=(ids.find(i=>i.type==='ISBN_13')||ids[0]||{}).identifier,comic=(v.categories||[]).some(c=>/comic|graphic|manga/i.test(c));
    return{t:[v.title,v.subtitle].filter(Boolean).join(' '),y:comic?'Manga':'Novel',c:amz(isbn)||(v.imageLinks&&(v.imageLinks.thumbnail||'').replace('http:','https:')),thumb:v.imageLinks&&(v.imageLinks.thumbnail||'').replace('http:','https:'),isbn,pages:v.pageCount||0,src:'Google Books',one:true,sub:[comic?'Manga volume':'Book',v.pageCount?v.pageCount+' pages':'',(v.authors||[])[0]].filter(Boolean).join(' · ')}}).filter(x=>x.t)}
// Type chips in Add a title: search only the sources for that type, and show only that type. The last choice is remembered.
const ATY=[['all','All'],['manga','Manga'],['book','Books'],['anime','Anime series'],['movie','Movies'],['show','Dorama'],['game','Games'],['web','YouTube and podcasts']];
const ATYOK={manga:['Manga'],book:['Novel','Graded reader'],anime:['Anime'],movie:['Movie'],show:['Drama'],game:['Game'],web:['YouTube','Podcast']},ATYDEF={manga:'Manga',book:'Novel',anime:'Anime',movie:'Movie',show:'Drama',game:'Game',web:'YouTube'};
let atyPick='all';try{atyPick=localStorage.getItem(STORE+'-aty')||'all'}catch(e){}
$('libAdd').onclick=()=>{const sh=lsheet(`<h3>Add a title<button class="x" data-close aria-label="Close">×</button></h3><div class="lchips" id="aty" style="margin:0 0 10px">${ATY.map(([k,l])=>`<button data-ty="${k}" aria-pressed="${k===atyPick}">${l}</button>`).join('')}</div><input id="lq" placeholder="Search manga, books, anime, movies, dorama, games, podcasts" autocomplete="off" aria-label="Search for a title"><p class="mute small" style="margin:6px 0 0">For a YouTube channel, paste a link to one of its videos.</p><div id="lrs" aria-live="polite"></div><button class="textbtn" id="lman" style="margin-top:10px;color:var(--pur)">Can't find it? Add it yourself</button><div class="laddf"><b>Read it in Tsumiage</b><span class="mute small">An EPUB book, or manga as CBZ, ZIP or page images, with a .mokuro file if you have one.</span><span class="ltopb"><button type="button" id="lfDrv">Google Drive</button><button type="button" id="lfDev">This device</button></span></div>`,
  (e,close)=>{const tb=e.target.closest('[data-ty]');if(tb){atyPick=tb.dataset.ty;try{localStorage.setItem(STORE+'-aty',atyPick)}catch(e){}sh.el.querySelectorAll('[data-ty]').forEach(b=>b.setAttribute('aria-pressed',b===tb));sh.el.querySelector('#lq').focus();return run()}
    if(e.target.id==='lfDrv'){close();return drvPick()}if(e.target.id==='lfDev'){close();return rHome()}
    if(e.target.id==='lman'){close();return addPick({t:sh.el.querySelector('#lq').value.trim(),y:ATYDEF[atyPick]||'Manga',src:'',manual:true})}const b=e.target.closest('.lres');if(b){close();addPick(hits[+b.dataset.i])}});
  let hits=[],tm,seq=0;const rs=sh.el.querySelector('#lrs');
  const run=async()=>{const q=sh.el.querySelector('#lq').value.trim(),my=++seq;if(q.length<2){rs.innerHTML='';hits=[];return}rs.innerHTML='<p class="mute small">Searching…</p>';
    const yt=/(?:youtube\.com\/|youtu\.be\/)/i.test(q);const f=atyPick,on=(...ks)=>f==='all'||ks.includes(f),z=()=>[];
    const parts=yt?[await ytLookup(q).catch(z)]:await Promise.all([
      on('manga','book')?alSearch(q,f==='all'?null:'MANGA').catch(z):on('anime','movie')?alSearch(q,'ANIME').catch(z):[],
      on('manga','book')?gbSearch(q).catch(z):[],on('web')?podSearch(q).catch(z):[],on('book','movie','show','game')?wdSearch(q).catch(z):[],
      on('movie')?itSearch(q,'movie').catch(z):[],on('show')?itSearch(q,'tvSeason').catch(z):[],on('game')?vnSearch(q).catch(z):[]]);
    if(my!==seq)return;
    // Romaji or English search: if any source found the Japanese title, look that up in Google Books too, so the Japanese edition shows.
    const JPS=/[\u3040-\u30ff\u4e00-\u9fff]/;if(!yt&&!JPS.test(q)&&on('manga','book')){const jt=[...new Set(parts.flat().map(h=>h.t).filter(t=>t&&JPS.test(t)))].slice(0,2);
      if(jt.length){const more=await Promise.all(jt.map(t=>gbSearch(t).catch(z)));if(my!==seq)return;parts.push(...more)}}
    let all=parts.flat();const seen=new Set();all=all.filter(h=>{const k=(h.t||'').replace(/\s+/g,'')+'|'+(h.isbn||h.src);if(seen.has(k))return false;seen.add(k);return true});
    // Japanese titles first, then titles that contain the words searched for, then the rest, keeping each source's own order.
    const qw=q.toLowerCase().split(/\s+/).filter(w=>w.length>2);const sc=h=>(JPS.test(h.t||'')?2:0)+(qw.some(w=>(h.t||'').toLowerCase().includes(w))?1:0);
    all=all.map((h,i)=>[h,i]).sort((a,b)=>sc(b[0])-sc(a[0])||a[1]-b[1]).map(x=>x[0]);
    hits=all.filter(h=>f==='all'||(ATYOK[f]||[]).includes(h.y));
    rs.innerHTML=hits.length?hits.map((h,i)=>`<button class="lres" data-i="${i}">${coverHTML(h.t,h.c)}<span><b>${esc(h.t)}</b><span class="lsrc">${h.src}</span><br><span class="mute small">${esc(h.sub||h.y)}</span></span></button>`).join(''):'<p class="mute small">Nothing found. Try the Japanese title, or add it yourself.</p>'};
  sh.el.querySelector('#lq').oninput=()=>{clearTimeout(tm);tm=setTimeout(run,450)}};
function addPick(h){let stt='now',scope=h.one?'one':'series';const isSeriesManga=h.y==='Manga'&&!h.one&&!h.manual;
  const sh=lsheet(`<h3>${h.manual?'Add it yourself':esc(h.t)}<button class="x" data-close aria-label="Close">×</button></h3>
   ${h.manual?`<input id="at" placeholder="Title" value="${esc(h.t||'')}" aria-label="Title" style="margin-bottom:10px">`:`<div class="lhead">${coverHTML(h.t,h.c)}<div class="small mute">${esc(h.sub||h.y)}<br>From ${esc(h.src)}</div></div>`}
   <div class="lform2"><label>Type<select id="ay">${tyOpts(h.y)}</select></label></div>
   <div class="lopt" id="ao1"><button data-s="now" aria-pressed="true">Reading or watching it now</button><button data-s="done" aria-pressed="false">I finished it</button></div>
   <div class="lopt" id="ao2"${isSeriesManga?'':' hidden'}><button data-c="series" aria-pressed="true">The whole series<small>Count volumes${h.vols?', '+h.vols+' in all':''}</small></button><button data-c="one" aria-pressed="false">One volume<small>Count pages in that volume</small></button></div>
   <div id="adp" hidden>${dpick('ad','','day')}</div><div class="lform2" id="aw"></div>
   <button class="prim" id="ago" style="width:100%;margin-top:14px">Add</button>`,
  (e,close)=>{const s=sh.el;const b=e.target.closest('[data-s],[data-c]');if(b){if(b.dataset.s)stt=b.dataset.s;if(b.dataset.c)scope=b.dataset.c;return upd()}
    if(e.target.id!=='ago')return;const t=h.manual?s.querySelector('#at').value.trim():h.t,y=s.querySelector('#ay').value;if(!t){s.querySelector('#at').focus();return}
    const vol=s.querySelector('#avn'),title=scope==='one'&&isSeriesManga?`${t} ${parseInt(vol&&vol.value,10)||1}`:t;
    if(stt==='done'){const d=dpickVal(s.querySelector('#ad')),m={};if(h.c)m.c=h.c;const p=parseInt((s.querySelector('#ap')||{}).value,10);if(p>0)m.p=p;if(isSeriesManga&&scope==='series')m.s=t;
      st.finished.push([d,y,title,...(Object.keys(m).length?[m]:[])]);st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);close();banner(`Added ${title} to your shelf.`);refresh();return confetti(center(),60,1.2)}
    const u=s.querySelector('#au').value,open=y==='YouTube'||y==='Podcast'||u==='none',v=parseInt(s.querySelector('#av').value,10)||0;if(!(v>0)&&!open){s.querySelector('#av').classList.add('bad');s.querySelector('#av').focus();return}
    const it={t:title,y,v,r:0};if(u!==defU(y))it.u=u;if(h.c)it.c=h.c;if(h.lv)it.lv=h.lv;if(isSeriesManga&&scope==='one')it.s=t;st.bc.unshift(it);close();banner(`Added ${title} to Reading now.`);refresh()});
  const upd=()=>{const s=sh.el,y=s.querySelector('#ay').value;s.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===stt));s.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===scope));
    s.querySelector('#ao2').hidden=!(isSeriesManga&&y==='Manga');const one=scope==='one'&&isSeriesManga;
    // Divisible parts by type: manga series and light novel series count volumes; one book or volume counts pages; anime, dramas and podcasts count episodes; YouTube counts videos; movies and games only collect time.
    const u=one||h.one&&(h.pages||y==='Manga'||y==='Novel'||y==='Graded reader')?'pages':y==='Manga'||(y==='Novel'&&h.series&&!h.one)?'vols':defU(y),len=one?'':u==='pages'?(h.pages||''):u==='eps'?(h.eps||''):u==='vids'?'':(h.vols||'');
    s.querySelector('#aw').innerHTML=(one?`<label>Which volume?<input id="avn" inputmode="numeric" value="1"></label>`:'')+(stt==='done'?`${u==='pages'?`<label>Pages (optional)<input id="ap" inputmode="numeric" value="${len}"></label>`:''}`
      :`<label>Track progress by<select id="au">${(o=>(o.includes(u)?o:[u,...o]))(unitsFor(y,u!=='vols')).map(k=>`<option value="${k}"${k===u?' selected':''}>${ULAB(k)}</option>`).join('')}</select></label><label id="avl"${u==='none'?' hidden':''}>${y==='YouTube'||y==='Podcast'?'Total (optional)':`How many ${W[u]}?`}<input id="av" inputmode="numeric" value="${y==='YouTube'||y==='Podcast'?'':len}"></label>`);
    const au=s.querySelector('#au');if(au)au.onchange=()=>{s.querySelector('#avl').hidden=au.value==='none';if(!(y==='YouTube'||y==='Podcast')&&au.value!=='none')s.querySelector('#av').previousSibling.textContent='How many '+W[au.value]+'?'};
    s.querySelector('#adp').hidden=stt!=='done';s.querySelector('#ago').textContent=stt==='done'?'Add a title':'Add to Reading now'};
  sh.el.querySelector('#ay').onchange=upd;dpickInit(sh.el);upd()}

// Practice tests: scores typed as "got / out of" per section. Real JLPT scores are scaled, so the estimate converts each
// section's percentage to the exam's 0-60 (or 0-120) scale and compares it with the pass marks. It is a rough guide only.
const MOCK={N1:{pass:100,sec:[['Vocabulary and grammar',60],['Reading',60],['Listening',60]]},N2:{pass:90,sec:[['Vocabulary and grammar',60],['Reading',60],['Listening',60]]},
  N3:{pass:95,sec:[['Vocabulary and grammar',60],['Reading',60],['Listening',60]]},N4:{pass:90,sec:[['Vocabulary, grammar and reading',120],['Listening',60]]},N5:{pass:80,sec:[['Vocabulary, grammar and reading',120],['Listening',60]]}};
function mockEst(x){const L=MOCK[x.lv];if(!L)return null;const sc=L.sec.map(([n,mx],i)=>{const g=x.s[i]||[0,0];return g[1]>0?Math.round(g[0]/g[1]*mx):null});
  if(sc.some(v=>v==null))return null;const tot=sc.reduce((a,b)=>a+b,0);const low=sc.map((v,i)=>v<Math.round(L.sec[i][1]*19/60));
  const ok=tot>=L.pass&&!low.some(Boolean);return{sc,tot,low,ok,close:!ok&&tot>=L.pass-12&&!low.some(Boolean)}}
function mockDraw(){const el=$('mockList');if(!el)return;const a=(st.mock||[]).slice().sort((p,q)=>p.d<q.d?1:-1);
  if($('mockCard'))$('mockCard').hidden=!a.length;
  if(!a.length){el.innerHTML='<p class="mute small" style="margin:0">No results yet.</p>';if($('mockSum'))$('mockSum').innerHTML='';return}
  const last=a[0].lv,trend=a.filter(x=>x.lv===last).slice(0,8).reverse().map(mockEst).filter(Boolean);
  let svg='';if(trend.length>1){const W=280,H=60,mx=180,px=i=>8+i*(W-16)/(trend.length-1),vs=trend.map(e=>e.tot).concat(MOCK[last].pass),lo=Math.max(0,Math.min(...vs)-10),hi=Math.min(180,Math.max(...vs)+10),py=v=>H-6-((v-lo)/(hi-lo||1))*(H-12),pl=py(MOCK[last].pass);
    svg=`<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${last} practice test trend"><line x1="0" x2="${W}" y1="${pl}" y2="${pl}" stroke="var(--line2)" stroke-dasharray="3 3"/><polyline fill="none" stroke="var(--acc)" stroke-width="2" points="${trend.map((e,i)=>px(i)+','+py(e.tot)).join(' ')}"/>${trend.map((e,i)=>`<circle cx="${px(i)}" cy="${py(e.tot)}" r="3" fill="var(--acc)"/>`).join('')}</svg><p class="mute small" style="margin:2px 0 8px">${last} over time. Dashed line: pass mark (${MOCK[last].pass}).</p>`}
  const row=(x,del)=>{const e=mockEst(x),L=MOCK[x.lv],when=parse(x.d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
    const tag=!e?'':e.ok?'Passing range':e.close?'Close':'Below passing';
    const secs=L.sec.map(([n],i)=>{const g=x.s[i]||[0,0];return `${n} ${g[0]}/${g[1]}${e&&e.low[i]?' (under the section minimum)':''}`}).join(' · ');
    return `<div class="mockrow"><div><b>${x.lv}</b> <span class="mute small">${when}</span>${e?` <span class="mtag${e.ok?' ok':''}">${tag}, about ${e.tot}/180</span>`:''}${del?`<br><span class="mute small">${esc(secs)}</span>`:''}</div>${del?`<button type="button" class="x" data-mdel="${st.mock.indexOf(x)}" aria-label="Remove this result">×</button>`:''}</div>`};
  el.innerHTML=svg+a.slice(0,6).map(x=>row(x,true)).join('')+
    '<p class="mute small" style="margin:8px 0 0">Estimates are rough. The JLPT scales its scores, so a practice test percentage only approximates the result.</p>';
  if($('mockSum'))$('mockSum').innerHTML=svg+a.slice(0,3).map(x=>row(x,false)).join('');
  el.querySelectorAll('[data-mdel]').forEach(b=>b.onclick=()=>{if(!confirm('Remove this result?'))return;st.mock.splice(+b.dataset.mdel,1);refresh()})}
function mockOpen(lvP){const lv0=lvP||((st.mock||[]).slice(-1)[0]||{}).lv||'N3';
  const secs=lv=>MOCK[lv].sec.map(([n],i)=>`<label>${n}<span style="display:flex;gap:6px;align-items:center"><input data-g="${i}" inputmode="numeric" aria-label="${n} points" style="width:5em"> of <input data-o="${i}" inputmode="numeric" aria-label="${n} possible" style="width:5em"></span></label>`).join('');
  const sh=lsheet(`<h3>Add a practice test<button class="x" data-close aria-label="Close">×</button></h3>
    <div class="lform2"><label>Date<input type="date" id="mD" value="${key(today())}"></label><label>Level<select id="mL">${Object.keys(MOCK).map(k=>`<option${k===lv0?' selected':''}>${k}</option>`).join('')}</select></label></div>
    <p class="mute small" style="margin:10px 0 6px">Type each section as points you got, out of points possible. Most practice tests show this on the answer page.</p>
    <div id="mS" style="display:grid;gap:8px">${secs(lv0)}</div><p id="mE" class="small" style="color:var(--red);margin:8px 0 0"></p><button class="prim" id="mSave" style="margin-top:12px;width:100%">Save</button>
`,
    (e,close)=>{if(e.target.id!=='mSave')return;const lv=sh.el.querySelector('#mL').value,d=sh.el.querySelector('#mD').value,n=MOCK[lv].sec.length,s=[];
      for(let i=0;i<n;i++){const g=parseFloat(sh.el.querySelector(`[data-g="${i}"]`).value),o=parseFloat(sh.el.querySelector(`[data-o="${i}"]`).value);
        if(!(o>0)||!(g>=0)||g>o){sh.el.querySelector('#mE').textContent='Check '+MOCK[lv].sec[i][0]+': points got should be between 0 and points possible.';return}s.push([g,o])}
      if(!d){sh.el.querySelector('#mE').textContent='Pick a date.';return}
      (st.mock=st.mock||[]).push({d,lv,s});close();refresh();banner('Saved your '+lv+' practice test.');if(typeof gkAfterMock==='function')gkAfterMock()});
  sh.el.querySelector('#mL').onchange=e=>{sh.el.querySelector('#mS').innerHTML=secs(e.target.value)}};
if($('mockAdd'))$('mockAdd').onclick=()=>mockOpen();
// Post to Discord through a channel webhook the teacher pins in a members-only channel. Nothing is sent until the student presses the button.
const DC_RE=/^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+\/?$/;
function dcShow(){const c=st.dc||{},ok=DC_RE.test(c.u||'');if($('dcBtn'))$('dcBtn').hidden=false;if($('dcHint'))$('dcHint').hidden=true;if(ok&&$('dcSetup'))$('dcSetup').hidden=true;
  if($('dcUrl')&&document.activeElement!==$('dcUrl'))$('dcUrl').value=c.u||'';if($('dcName')&&document.activeElement!==$('dcName'))$('dcName').value=c.n||''}
if($('dcUrl')){const upd=()=>{const u=$('dcUrl').value.trim(),n=$('dcName').value.trim();
    if(u&&!DC_RE.test(u)){$('dcSt').textContent="That doesn't look like a Discord posting link. It starts with https://discord.com/api/webhooks/";return}
    st.dc=u?{u,n}:null;$('dcSt').textContent=u?'Saved.':'';save();dcShow()};
  $('dcUrl').onchange=upd;$('dcName').onchange=upd}
// The button is always on the Share card. With no link yet, the first press opens a short setup right there.
async function dcPost(){const c=st.dc||{},b=$('dcBtn'),m=$('shareMsg');if(!DC_RE.test(c.u||''))return;b.disabled=true;m.textContent='Posting…';
  try{const r=await fetch(c.u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:shareText().slice(0,1990),username:(c.n||'Tsumiage').slice(0,80),allowed_mentions:{parse:[]}})});
    m.textContent=r.ok?'Posted to Discord ✓':r.status===404?'That Discord link no longer works. Ask your teacher for the new one.':'Discord said no ('+r.status+'). Try again in a minute.';if(r.ok)pop(b)}
  catch(e){m.textContent="Couldn't reach Discord. Check your connection."}b.disabled=false}
if($('dcBtn'))$('dcBtn').onclick=()=>{if(DC_RE.test((st.dc||{}).u||''))return dcPost();const su=$('dcSetup');su.hidden=false;$('dcN2').value=(st.dc||{}).n||'';$('dcU2').focus()};
if($('dcGo'))$('dcGo').onclick=()=>{const u=$('dcU2').value.trim(),n=$('dcN2').value.trim(),m=$('shareMsg');
  if(!DC_RE.test(u)){m.textContent="That doesn't look like a Discord posting link. It starts with https://discord.com/api/webhooks/";$('dcU2').focus();return}
  st.dc={u,n};save();dcShow();$('dcU2').value='';dcPost()};
if($('dcCancel'))$('dcCancel').onclick=()=>{$('dcSetup').hidden=true;$('shareMsg').textContent=''};

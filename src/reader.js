// Book reader: opens EPUB files, keeps them in this browser (IndexedDB), and logs reading time and characters while you read.
// Lookups come from the Yomitan browser extension, which works on the page text like any other site.
const RDB='tsumiage-books',RIDLE=300,RHOLD=180,CJ=/[0-9A-Z○◯々-〇〻ぁ-ゖゝ-ゞァ-ヺー０-９Ａ-Ｚｦ-ﾝ\p{Radical}\p{Unified_Ideograph}]/gu;
function rIdb(){return new Promise((ok,no)=>{const r=indexedDB.open(RDB,2);r.onupgradeneeded=()=>{const d=r.result;['meta','file','mmeta','mfile'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'})})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function rStore(s,mode,fn){const db=await rIdb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
// Reading places sync through the sheet by a fingerprint of the file's contents, so the same file on two devices shares one place. The files themselves stay in each browser.
function fpHash(s){let a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822507)^(b>>>13)}return(a>>>0).toString(36)+(b>>>0).toString(36)}
async function posFresh(){try{if(window.__syncReady&&everSigned()&&tokenOk()&&navigator.onLine&&!syncing)await Promise.race([sync(),new Promise(r=>setTimeout(r,2500))])}catch(e){}}
function posPut(m,p,k){if(!m||!m.fp)return false;const o=(st.pos=st.pos||{})[m.fp];if(o&&o.p===p)return false;const t=Date.now();st.pos[m.fp]={p,t,n:String(m.title||m.name||'').slice(0,60),k};m.pt=t;save();return true}
function posNewer(m,cur){const P=m&&m.fp&&(st.pos||{})[m.fp];return P&&(+P.t||0)>(m.pt||0)&&P.p!==cur?P:null}
function posPush(){try{if(window.__syncReady&&everSigned()&&tokenOk()&&!syncing){clearTimeout(syncTimer);sync()}}catch(e){}}
function posTip(id,txt,go){const b=document.getElementById(id);if(!b)return;b.textContent=txt;b.hidden=false;b.onclick=go?()=>{b.hidden=true;go()}:()=>{b.hidden=true};clearTimeout(b._t);b._t=go?null:setTimeout(()=>{b.hidden=true;b._t=null},5000)}
const rMetaAll=()=>rStore('meta','readonly',o=>o.getAll()),rMetaPut=m=>rStore('meta','readwrite',o=>o.put(m)),rFileGet=id=>rStore('file','readonly',o=>o.get(id)),
  rFilePut=f=>rStore('file','readwrite',o=>o.put(f)),rDel=async id=>{await rStore('meta','readwrite',o=>o.delete(id));await rStore('file','readwrite',o=>o.delete(id))};
// A small zip reader, so no library is needed. EPUB files are zip files; entries are stored or deflated.
async function rUnzip(buf){const v=new DataView(buf),u8=new Uint8Array(buf),td=new TextDecoder();let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('This file is not an EPUB.');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const files={};
  for(let i=0;i<n;i++){if(v.getUint32(p,true)!==0x02014b50)break;const nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true);
    files[td.decode(u8.subarray(p+46,p+46+nl))]={m:v.getUint16(p+10,true),cs:v.getUint32(p+20,true),off:v.getUint32(p+42,true)};p+=46+nl+xl+cl}
  const get=async name=>{const f=files[name]||files[decodeURIComponent(name)];if(!f)return null;const s=f.off+30+v.getUint16(f.off+26,true)+v.getUint16(f.off+28,true),d=u8.subarray(s,s+f.cs);
    if(f.m===0)return d.slice();if(typeof DecompressionStream==='undefined')throw new Error('This browser is too old to open EPUB files.');
    return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
  return{get,names:Object.keys(files)}}
function rRel(base,href){const out=[];(base+href.split('#')[0]).split('/').forEach(s=>{if(s==='..')out.pop();else if(s&&s!=='.')out.push(s)});return out.join('/')}
async function rEpub(buf){const z=await rUnzip(buf),td=new TextDecoder(),txt=async n=>{const d=await z.get(n);return d?td.decode(d):null},X=s=>new DOMParser().parseFromString(s,'application/xml');
  const cont=await txt('META-INF/container.xml');if(!cont)throw new Error('This file is not an EPUB.');const op=X(cont).querySelector('rootfile').getAttribute('full-path');
  const opf=X(await txt(op)),base=op.includes('/')?op.replace(/[^/]*$/,''):'',man={};
  opf.querySelectorAll('manifest > item').forEach(it=>man[it.getAttribute('id')]={h:rRel(base,it.getAttribute('href')),t:it.getAttribute('media-type')||''});
  const spine=[...opf.querySelectorAll('spine > itemref')].map(r=>man[r.getAttribute('idref')]).filter(Boolean);
  const tEl=opf.getElementsByTagNameNS('*','title')[0],sp=opf.querySelector('spine');
  return{z,txt,spine,opf,man,title:(tEl&&tEl.textContent||'').trim(),rtl:!!sp&&sp.getAttribute('page-progression-direction')==='rtl'}}
// The book's cover, as a small picture: the image the manifest marks as the cover, or the one <meta name="cover"> points to,
// or else the first picture on the book's first pages. Null when the book has none.
async function rEpubCover(bk){const items=[...bk.opf.querySelectorAll('manifest > item')],img=it=>it&&/^image\//.test(bk.man[it.getAttribute('id')].t)?bk.man[it.getAttribute('id')].h:null;
  let h=img(items.find(it=>(it.getAttribute('properties')||'').split(/\s+/).includes('cover-image')));
  if(!h){const mt=[...bk.opf.getElementsByTagNameNS('*','meta')].find(x=>x.getAttribute('name')==='cover'),c=mt&&mt.getAttribute('content');
    if(c)h=img(items.find(it=>it.getAttribute('id')===c))||img(items.find(it=>(it.getAttribute('href')||'').endsWith(c)))}
  if(!h)for(const it of bk.spine.slice(0,3)){if(!/html|xml/.test(it.t))continue;const src=await bk.txt(it.h);if(src==null)continue;
    let d=new DOMParser().parseFromString(src,'application/xhtml+xml');if(d.querySelector('parsererror'))d=new DOMParser().parseFromString(src,'text/html');
    const el=d.getElementsByTagNameNS('*','img')[0]||d.getElementsByTagNameNS('*','image')[0];
    const r=el&&(el.getAttribute('src')||el.getAttribute('href')||el.getAttributeNS('http://www.w3.org/1999/xlink','href'));if(r&&!/^[a-z]+:/i.test(r)){h=rRel(it.h.replace(/[^/]*$/,''),r);break}}
  return h?rdCover(bk.z,h):null}
// Saves a book's cover on its details once ('' when it has none), so the book list can show it.
async function rCovFill(m,bk){if(m.cov!=null)return false;let c=null;try{c=await rEpubCover(bk)}catch(e){}m.cov=c||'';return true}
// Rebuild each chapter from an allowlist of tags, so nothing in the book can run code or load anything from the internet.
const RKEEP=new Set('p div span br ruby rt rp rb h1 h2 h3 h4 h5 h6 em strong b i u s small sub sup section article blockquote ul ol li figure figcaption hr table tbody tr td th'.split(' ')),
  RDROP=new Set('script style iframe object embed link meta head title form input button video audio noscript template'.split(' ')),
  RBLK='p,div,h1,h2,h3,h4,h5,h6,li,blockquote,figure,figcaption,section,article,td,th',RMIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml'};
async function rChapter(bk,it,urls){const src=await bk.txt(it.h);if(src==null)return null;let d=new DOMParser().parseFromString(src,'application/xhtml+xml');
  if(d.querySelector('parsererror'))d=new DOMParser().parseFromString(src,'text/html');const dir=it.h.replace(/[^/]*$/,''),imgs=[];
  const cl=n=>{if(n.nodeType===3)return document.createTextNode(n.nodeValue);if(n.nodeType!==1)return null;const tg=(n.localName||'').toLowerCase();if(RDROP.has(tg))return null;
    if(tg==='img'||tg==='image'){const h=n.getAttribute('src')||n.getAttribute('href')||n.getAttributeNS('http://www.w3.org/1999/xlink','href');if(!h||/^[a-z]+:/i.test(h))return null;const im=document.createElement('img');im.alt='';imgs.push([im,rRel(dir,h)]);return im}
    const el=document.createElement(RKEEP.has(tg)?tg:tg==='svg'?'div':'span');for(const c of n.childNodes){const k=cl(c);if(k)el.append(k)}return el};
  const body=d.body||d.querySelector('body');if(!body)return null;const sec=document.createElement('section');sec.className='rch';for(const c of body.childNodes){const k=cl(c);if(k)sec.append(k)}
  for(const [im,p] of imgs){try{const b=await bk.z.get(p);if(b){const u=URL.createObjectURL(new Blob([b],{type:RMIME[(p.split('.').pop()||'').toLowerCase()]||''}));urls.push(u);im.src=u}else im.remove()}catch(e){im.remove()}}
  return sec}
function rCount(el){let n=0;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:t=>t.parentElement.closest('rt,rp')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(w.nextNode())n+=(w.currentNode.nodeValue.match(CJ)||[]).length;return n}
let rd=null;
// Light or dark page for the book and manga readers. Until you pick one, the readers follow the app's own look.
const rThGet=()=>{try{return localStorage.getItem(STORE+'-rth')||''}catch(e){return ''}};
// The reader's ⋯ menu: where the time counts, page layout, page color and full screen. Closes on a pick, a tap outside it or Escape.
function rMenuBind(wrap){const b=wrap.querySelector('.rmore'),m=wrap.querySelector('.rmenu');if(!b||!m)return;const set=on=>{m.hidden=!on;b.setAttribute('aria-expanded',on)};
  b.onclick=()=>set(m.hidden);
  wrap.addEventListener('click',e=>{if(m.hidden||e.target.closest('.rmore'))return;if(!m.contains(e.target)){set(false);if(!e.target.closest('.rbar')){e.stopPropagation();e.preventDefault()}}else if(e.target.closest('button'))setTimeout(()=>set(false),0)},true);
  wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!m.hidden){e.stopPropagation();set(false);b.focus()}},true)}
// Phones, or any touch: a tap in the middle of the page shows or hides the reader's bars.
const rTapBars=e=>e.pointerType==='touch'||matchMedia('(max-width:760px)').matches;
function rTheme(wrap,btn,flip){let t=rThGet();if(flip){t=(t||(/^(day|paper|cday)$/.test(document.documentElement.dataset.theme||'')?'l':'d'))==='l'?'d':'l';try{localStorage.setItem(STORE+'-rth',t)}catch(e){}}
  wrap.classList.toggle('rlight',t==='l');wrap.classList.toggle('rdark',t==='d');const L=t?t==='l':/^(day|paper|cday)$/.test(document.documentElement.dataset.theme||'');
  btn.textContent=L?'☾ Dark page':'☀ Light page';btn.setAttribute('aria-label',L?'Dark page':'Light page');btn.title=L?'Dark page':'Light page'}
const rPref=()=>{let p={};try{p=JSON.parse(localStorage.getItem(STORE+'-rdr')||'{}')}catch(e){}return{fs:p.fs||22,v:p.v!==false}},rPrefSet=p=>{try{localStorage.setItem(STORE+'-rdr',JSON.stringify(p))}catch(e){}};
const rClock=s=>{s=Math.floor(s);return Math.floor(s/3600)?Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60):Math.floor(s/60)+':'+pad(s%60)};
// Reading time goes to today's Reading total and, if linked, to the title. Whole minutes are added as they build up; leftovers of 30 seconds or more round up when you close.
function rCommit(final){if(!rd)return;rsNote(rd);const left=rd.sec-rd.done-(final?0:RHOLD),m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;rd.done+=m*60;
  ssLog(2,m,{t:rd.meta.title||rd.meta.name||'',src:'Book reader',link:rd.meta.link});refresh()}
// One timer pill for every reader and player: a dot, what is being logged, the time, and Pause or Resume. Save sits right after it.
// On a phone the words hide, so the pill is the dot, the time and Pause.
function recPill(el,p){if(!el)return;const off=!p.on,w=off?p.off||'Paused':'Logging '+p.verb+' time';el.classList.toggle('off',off);
  const h=`<i class="dot"></i><span>${w}</span><b>${rClock(p.sec)}</b><span class="rrk">${off?'Resume':'Pause'}</span>`;if(el._h!==h){el._h=h;el.innerHTML=h}
  el.title=off?w:`${w}. It goes to ${p.to} on your Today page`;el.setAttribute('aria-label',off?w+'. Resume':w+'. Pause')}
function rRecPill(o,el){recPill(el,{sec:o.sec,on:!(o.held||o.idle),verb:'reading',to:'Reading',off:o.held?'Paused':'Paused, you seemed away'})}
// After Save in any reader or player: what was saved, for a few seconds, with Undo. o: {m minutes, cat (1 Listening, 2 Reading),
// to (the title it counted for), from, more (a second sentence), undo}. Under a minute, nothing was added, so there is nothing to undo.
function savedNote(o){document.querySelectorAll('.svnote').forEach(e=>e.remove());const m=Math.round(o.m||0),cat=['SRS and Grammar','Listening','Reading'][o.cat]||'Listening';
  const t=(m>0?`Saved ${m>=60?hm(m)+' hr':m+' min'} of ${cat}${o.to?' to '+o.to:o.from?' from '+o.from:''}.`:'Less than a minute, so no time was added.')+(o.more?' '+o.more:'');
  const el=document.createElement('div');el.className='svnote';el.setAttribute('role','status');const sp=document.createElement('span');sp.textContent=t;el.append(sp);
  const fade=ms=>{clearTimeout(el._a);clearTimeout(el._b);el._a=setTimeout(()=>el.classList.add('out'),ms);el._b=setTimeout(()=>el.remove(),ms+700)};
  if(m>0&&o.undo){const b=document.createElement('button');b.type='button';b.textContent='Undo';
    b.onclick=()=>{b.remove();o.undo();sp.textContent=`Took the ${m>=60?hm(m)+' hr':m+' min'} back off.`;fade(2000)};el.append(b)}
  document.body.append(el);fade(m>0&&o.undo?6000:3500)}
// Speed shows after 3 minutes of logged time, since the first minutes swing a lot. It is characters moved past, per logged minute.
function rStatus(){if(!rd)return;const ch=rd.chs,pg=Math.round(rd.pgA),pct=rd.meta.total?Math.min(100,Math.floor(rd.pos/rd.meta.total*100)):0,sp=rd.sec>=180?Math.round(ch/(rd.sec/60)):0;
  rRecPill(rd,$('rRec'));$('rPg').style.width=pct+'%';
  $('rStx').textContent=(rd.idle?'Paused after 5 minutes with no scrolling or mouse movement, and those 3 minutes were taken off. Scroll or press Resume to go on. · ':'')+
    `${pct}% · ${ch.toLocaleString()} characters · ${pg} page${pg===1?'':'s'}`+(sp?` · ${sp.toLocaleString()} a minute`:'')}
function rPos(){if(!rd)return;const sc=$('rScr'),R=sc.getBoundingClientRect();let best=null;
  for(const el of rd.leaves){const b=el.getBoundingClientRect();const vis=rd.pref.v?(b.left<R.right&&b.right>R.left):(b.bottom>R.top&&b.top<R.bottom);if(vis){best=el;break}}
  if(best){rd.pos=+best.dataset.c;if(rd.pos>rd.hi){const d=rd.pos-rd.hi;if(d<=RSKIP&&!rd.held&&!rd.idle)rd.chs+=d;rd.hi=rd.pos}rd.meta.pos=rd.pos;clearTimeout(rd.ps);rd.ps=setTimeout(()=>rMetaPut(rd&&rd.meta).catch(()=>{}),1500);clearTimeout(rd.pn);rd.pn=setTimeout(()=>rPosWrite(),6000)}
  // Pages are screens of text moved forward through while logging. A jump of more than a few screens is a skip, not reading.
  const off=rd.pref.v?Math.abs(sc.scrollLeft):sc.scrollTop,pgs=rd.pref.v?sc.clientWidth:sc.clientHeight;if(rd.dHi==null||rd.reb){rd.dHi=off;rd.reb=false}else if(off>rd.dHi){if(off-rd.dHi<=pgs*4&&!rd.held&&!rd.idle)rd.pgA+=(off-rd.dHi)/pgs;rd.dHi=off}
  rStatus();mnBook()}
function rPosWrite(now){if(!rd)return;clearTimeout(rd.pn);if(posPut(rd.meta,rd.pos,'b')){rMetaPut(rd.meta).catch(()=>{});const j=$('rJump');if(j&&!j._t)j.hidden=true;if(now)posPush()}}
function rPosCheck(){if(!rd||!rd.leaves.length)return;const P=posNewer(rd.meta,rd.pos);if(!P)return;
  posTip('rJump','Your other device is further along. Go there',()=>{rd.pos=rd.hi=rd.meta.pos=P.p;rd.reb=true;rd.meta.pt=P.t;const at=[...rd.leaves].reverse().find(el=>+el.dataset.c<=P.p);if(at)at.scrollIntoView({block:'start',inline:'start'});rMetaPut(rd.meta).catch(()=>{})})}
async function rClose(){if(!rd)return;clearInterval(rd.tick);rCommit(true);rPosWrite(true);const m=rd.meta,s=rd.sec,added=Math.round(rd.done/60),lk=m.link&&st.bc.some(b=>b.t===m.link&&!b.st)?m.link:'';
  m.sec=(m.sec||0)+s;m.ch=(m.ch||0)+rd.chs;rsNote(rd);
  await rMetaPut(m).catch(()=>{});mnClear();rd.urls.forEach(u=>URL.revokeObjectURL(u));['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.removeEventListener(ev,rd.act));if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});$('rdr').remove();rd=null;wcDrop(null);const d=key(today());savedNote({m:added,cat:2,to:lk,from:lk?'':tagless(m.title||m.name||''),undo:()=>ssBack(d,2,added,lk)});mnAfter()}
// Full screen (F): fills the screen and hides the bars. They come back when the pointer reaches the top or bottom edge.
function rFocus(on){const w=$('rdr');if(!w||!rd)return;on=on===undefined?!w.classList.contains('focus'):on;const at=rd.leaves.find(el=>+el.dataset.c>=rd.pos);
  w.classList.toggle('focus',on);w.classList.remove('peek');$('rFs').setAttribute('aria-pressed',on);rd.reb=true;
  if(on){rd.fsOn=false;if(w.requestFullscreen&&!document.fullscreenElement)w.requestFullscreen().then(()=>{if(rd)rd.fsOn=true}).catch(()=>{})}else{rd.fsOn=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
  setTimeout(()=>{if(rd&&at)at.scrollIntoView({block:'start',inline:'start'})},120);$('rScr').focus()}
// Opening a saved book or manga puts its title in Now on the Titles tab if it isn't there (back from On hold or Dropped,
// or added again), and the reader counts the time toward it. Not when the student picked "Reading only" for this file,
// and not for a Wikipedia article.
function rNowLink(m,y){if(m.link&&st.bc.some(b=>b.t===m.link&&!b.st))return false;if(m.nolink||!m.title||/^wp:/.test(m.id||''))return false;
  const t=tagless(m.title),k=lnowKey(t);if(!k)return false;
  let b=st.bc.find(b=>!b.st&&(b.t===m.title||b.t.includes(m.title)||m.title.includes(b.t)||lnowKey(b.t)===k))||st.bc.find(b=>b.st&&lnowKey(b.t)===k);
  if(!b){b={t,y,v:0,r:0};st.bc.unshift(b)}else if(b.st)delete b.st;m.link=b.t;refresh();return true}
function rLinkOpts(m,none){const now=st.bc.filter(b=>!b.st);const has=now.some(b=>b.t===m.link);
  return `<option value="">${none||"Don't count toward a title"}</option>`+now.map(b=>`<option value="${esc(b.t)}"${b.t===m.link?' selected':''}>${esc(b.t)}</option>`).join('')+(m.title&&!now.some(b=>b.t===m.title)?`<option value="+add">Add “${esc(m.title)}” to Library</option>`:'')+(m.link&&!has?`<option value="${esc(m.link)}" selected>${esc(m.link)}</option>`:'')}
async function rOpen(id){await posFresh();const m=(await rMetaAll()).find(x=>x.id===id),f=await rFileGet(id);if(!m||!f){banner('That book is no longer saved in this browser. Open the file again.');return}
  const pref=rPref(),wrap=document.createElement('div');wrap.id='rdr';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Book reader');
  // Top: the timer, Save and where the time counts (the same group in every reader and player), then the book and how the page looks. Bottom: progress.
  wrap.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="rRec"></button><button type="button" class="prim" id="rX" aria-label="Save your reading time and close the book">Save</button></span><b class="rttl" lang="ja">${esc(tagless(m.title||m.name))}</b>
    <span class="rtools"><button type="button" id="rSm" aria-label="Smaller text" title="Smaller text">A−</button><button type="button" id="rLg" aria-label="Larger text" title="Larger text">A+</button><button type="button" class="rmore" aria-label="More reader options" aria-haspopup="true" aria-expanded="false">⋯</button>
    <div class="rmenu" hidden><label class="rmlink">Counts toward<select id="rLink" aria-label="Count reading time toward">${rLinkOpts(m,'Reading only')}</select></label><button type="button" id="rDir" title="${pref.v?'Switch to horizontal text':'Switch to vertical text'}">${pref.v?'横書き':'縦書き'}</button><button type="button" id="rTh"></button><button type="button" id="rFs" aria-pressed="false" title="Full screen (F)">Full screen</button></div></span></div>
    <div class="rscr${pref.v?' v':''}" id="rScr" tabindex="0"><div class="rtxt" id="rTxt" style="--rf:${pref.fs}px"><p class="mute">Opening…</p></div></div>
    <div class="rst" id="rSt"><i class="rpg" aria-hidden="true"><i id="rPg"></i></i><span id="rStx" role="status"></span></div><button type="button" class="posjump" id="rJump" hidden></button>`;
  document.body.append(wrap);rd={meta:m,pref,urls:[],leaves:[],sec:0,done:0,pos:m.pos||0,p0:m.pos||0,idle:false,held:false,last:Date.now(),sid:'b'+Date.now(),d0:key(today()),chs:0,hi:m.pos||0,pgA:0,dHi:null};
  if(rNowLink(m,'Novel'))$('rLink').innerHTML=rLinkOpts(m,'Reading only');
  try{const bk=await rEpub(f.buf),tx=$('rTxt');tx.innerHTML='';for(const it of bk.spine){if(!/html|xml/.test(it.t))continue;const s=await rChapter(bk,it,rd.urls);if(s)tx.append(s)}
    let c=0;rd.leaves=[...tx.querySelectorAll(RBLK)].filter(el=>!el.querySelector(RBLK)&&(el.textContent.trim()||el.querySelector('img')));
    for(const el of rd.leaves){el.dataset.c=c;c+=rCount(el)}m.total=c;await rCovFill(m,bk);if(!m.fp)m.fp='b'+fpHash((bk.title||'')+'|'+c+'|'+rd.leaves.length);drvNote(m);
    const P=posNewer(m,rd.pos);if(P&&P.p<=c){rd.pos=rd.p0=rd.hi=m.pos=P.p;m.pt=P.t;posTip('rJump','Picked up where you stopped on your other device.')}await rMetaPut(m).catch(()=>{});
    const at=[...rd.leaves].reverse().find(el=>+el.dataset.c<=rd.pos);if(at&&rd.pos>0)at.scrollIntoView({block:'start',inline:'start'});setTimeout(()=>{if(rd)mnBook()},800)}
  catch(e){$('rTxt').innerHTML=`<p>${esc(e.message||'This book could not be opened.')}</p>`}
  const sc=$('rScr');sc.focus();let st0;sc.addEventListener('scroll',()=>{clearTimeout(st0);st0=setTimeout(rPos,250)});
  sc.addEventListener('wheel',e=>{if(rd&&rd.pref.v&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){sc.scrollLeft-=e.deltaY;e.preventDefault()}},{passive:false});
  // Keys work while the page has focus, not while typing in a box or with a card editor open.
  rd.act=e=>{if(!rd)return;const tg=e.target,typing=tg&&(/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName)||tg.isContentEditable);
    if(e.type==='keydown'&&!typing&&!document.querySelector('.lscrim')&&(tg===document.body||$('rdr').contains(tg))&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const pg=rd.pref.v?sc.clientWidth*.9:sc.clientHeight*.9,f=['ArrowLeft','PageDown',' '].includes(e.key)?1:['ArrowRight','PageUp'].includes(e.key)?-1:0;
      if(f&&!(e.key===' '&&!rd.pref.v)&&tg.tagName!=='BUTTON'){e.preventDefault();rd.pref.v?sc.scrollBy({left:-f*pg}):sc.scrollBy({top:f*pg})}
      if(e.key==='f'||e.key==='F'){e.preventDefault();rFocus()}else if(e.key==='Escape'&&!dPop){if(wrap.classList.contains('focus'))rFocus(false);else rClose()}}
    if(wrap.classList.contains('focus')&&(e.type==='mousemove'||e.type==='touchstart')&&mEdge(e)){wrap.classList.add('peek');clearTimeout(rd.pk);rd.pk=setTimeout(()=>{if(wrap.isConnected)wrap.classList.remove('peek')},2200)}
    rd.last=Date.now();if(rd.idle){rd.idle=false;rStatus()}};
  ['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,rd.act,{passive:ev!=='keydown'}));
  rd.tick=setInterval(()=>{if(!rd)return;const live=document.visibilityState==='visible'&&!rd.held;if(live&&Date.now()-rd.last>RIDLE*1000){if(!rd.idle){rd.idle=true;rd.sec=Math.max(rd.done,rd.sec-RHOLD);rStatus()}return}
    if(live){rd.sec++;if(rd.sec-rd.done>=60+RHOLD)rCommit(false);rStatus()}},1000);
  $('rX').onclick=rClose;rMenuBind(wrap);$('rFs').onclick=()=>rFocus();document.addEventListener('fullscreenchange',()=>{if(rd&&!document.fullscreenElement&&wrap.classList.contains('focus')&&rd.fsOn)rFocus(false)});rTheme(wrap,$('rTh'));$('rTh').onclick=()=>rTheme(wrap,$('rTh'),true);$('rRec').onclick=()=>{if(rd.idle){rd.idle=false;rd.last=Date.now()}else rd.held=!rd.held;rStatus()};
  const fs=d=>{rd.pref.fs=Math.max(14,Math.min(40,rd.pref.fs+d));rd.reb=true;$('rTxt').style.setProperty('--rf',rd.pref.fs+'px');rPrefSet(rd.pref)};$('rSm').onclick=()=>fs(-2);$('rLg').onclick=()=>fs(2);
  $('rDir').onclick=()=>{const at=rd.leaves.find(el=>+el.dataset.c>=rd.pos);rd.pref.v=!rd.pref.v;rd.reb=true;rPrefSet(rd.pref);sc.classList.toggle('v',rd.pref.v);$('rDir').textContent=rd.pref.v?'横書き':'縦書き';$('rDir').title=rd.pref.v?'Switch to horizontal text':'Switch to vertical text';if(at)at.scrollIntoView({block:'start',inline:'start'})};
  $('rLink').onchange=e=>{let v=e.target.value;if(v==='+add'){const t=tagless(m.title);st.bc.unshift({t,y:'Novel',v:0,r:0});v=t;refresh();banner(`Added ${t} to Reading now.`)}m.link=v||null;m.nolink=!v;rMetaPut(m).catch(()=>{});$('rLink').innerHTML=rLinkOpts(m,'Reading only')};
  rStatus()}
async function rHome(){const list=(await rMetaAll().catch(()=>[])).sort((a,b)=>(b.opened||0)-(a.opened||0)),mlist=(await mMetaAll().catch(()=>[])).sort((a,b)=>(b.opened||0)-(a.opened||0));
  const row=m=>{const pct=m.total?Math.min(100,Math.floor((m.pos||0)/m.total*100)):0,sp=m.sec>=600?Math.round(m.ch/(m.sec/60)):0;
    return `<div class="rbk"><div><b>${esc(tagless(m.title||m.name))}</b><br><span class="mute small">${pct}% read${m.sec?' · '+hm(m.sec/60)+' in the reader':''}${sp?' · about '+sp.toLocaleString()+' characters per minute':''}</span></div><span><button type="button" data-ro="${esc(m.id)}">Read</button><button type="button" class="x" data-rdel="${esc(m.id)}" aria-label="Remove from this browser">×</button></span></div>`};
  // One button takes every kind of file (EPUB, CBZ, ZIP, page images, .mokuro). Phones hide files the accept list doesn't name,
  // so it lists the comic-book types too, and application/octet-stream for pickers that don't know .cbz.
  const ACC='.epub,.cbz,.zip,.mokuro,application/epub+zip,application/zip,application/x-zip-compressed,application/x-cbz,application/vnd.comicbook+zip,application/octet-stream,image/jpeg,image/png,image/webp,image/gif,image/avif';
  const sh=lsheet(`<h3>Add a book or manga<button class="x" data-close aria-label="Close">×</button></h3>
    <p class="mute small" style="margin:0 0 10px">Open an EPUB, a CBZ or ZIP, or a manga's page images (JPG, PNG or WebP). For a manga with a .mokuro file, include it too and every page gets text right away. Files stay in this browser and aren't uploaded anywhere.</p>
    <span style="display:flex;gap:8px;flex-wrap:wrap"><label class="btnlink prim" style="display:inline-flex;align-items:center;cursor:pointer">Open files<input type="file" id="aFile" accept="${ACC}" multiple hidden></label>
    <label class="btnlink" style="display:inline-flex;align-items:center;cursor:pointer">Open a folder<input type="file" id="mDir" webkitdirectory multiple hidden></label></span>
    <p id="aErr" class="small" role="status" style="color:var(--red);margin:8px 0 0"></p>
    <p class="mute small" style="margin:10px 0">Reading time logs while you read. After 5 minutes with no scrolling or mouse movement it pauses and takes off the last 3 minutes, in case you stepped away. Tap a word to look it up and add it to your cards. In a manga without a .mokuro file, use Scan all pages first.</p>
    <details style="margin:0 0 12px"><summary>Using Jiten Reader? Set it up once</summary>
      <p class="small" style="margin:8px 0">So Jiten Reader colors and looks up words here without pressing Alt+P: open Jiten Reader's settings, find the <b>Extra Meta</b> box, paste this in, and save. If you added this site under Additional hosts, remove it from there.</p>
      <pre id="jrMeta" style="white-space:pre-wrap;word-break:break-all;font-size:12px;margin:0 0 8px">[{&quot;host&quot;:&quot;tsumiage.atljapanese.com&quot;,&quot;auto&quot;:true,&quot;allFrames&quot;:false,&quot;parseVisibleObserver&quot;:true,&quot;addedObserver&quot;:{&quot;notifyFor&quot;:&quot;#rTxt > .rch, .mblk&quot;,&quot;checkNested&quot;:&quot;.mpg&quot;}}]</pre><button type="button" id="jrCopy">Copy</button> <span id="jrMsg" class="mute small"></span></details>
    ${list.length?`<h4 style="margin:14px 0 4px">Books</h4>`:''}<div id="rList">${list.map(row).join('')}</div>
    ${mlist.length?`<h4 style="margin:14px 0 4px">Manga</h4>`:''}<div id="mList">${mlist.map(mRow).join('')}</div>`,
    async(e,close)=>{const o=e.target.closest('[data-ro]'),d=e.target.closest('[data-rdel]'),mo=e.target.closest('[data-mo]'),md=e.target.closest('[data-mdel2]');
      if(mo){close();const m=mlist.find(x=>x.id===mo.dataset.mo);if(m){m.opened=Date.now();await mMetaPut(m).catch(()=>{})}mOpen(mo.dataset.mo)}
      if(md&&confirm('Remove this manga from this browser? Your logged time stays.')){await mDel(md.dataset.mdel2);md.closest('.rbk').remove()}
      if(o){close();const m=list.find(x=>x.id===o.dataset.ro);if(m){m.opened=Date.now();await rMetaPut(m).catch(()=>{})}rOpen(o.dataset.ro)}
      if(d&&confirm('Remove this book from this browser? Your logged time stays.')){await rDel(d.dataset.rdel);d.closest('.rbk').remove()}});
  sh.el.querySelector('#jrCopy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(sh.el.querySelector('#jrMeta').textContent);ok=true}catch(e){}sh.el.querySelector('#jrMsg').textContent=ok?'Copied.':'Select the text above and copy it.'};
  const err=()=>sh.el.querySelector('#aErr');
  const addBook=async f=>{err().textContent='';
    try{const buf=await f.arrayBuffer(),bk=await rEpub(buf),id=f.name+'|'+f.size,old=list.find(x=>x.id===id);
      const m=old||{id,name:f.name,title:bk.title||f.name.replace(/\.epub$/i,''),pos:0,total:0,sec:0,ch:0};m.opened=Date.now();await rCovFill(m,bk);
      await rFilePut({id,buf});await rMetaPut(m);sh.close();rOpen(id)}
    catch(x){err().textContent=x&&x.name==='QuotaExceededError'?'This browser is out of room for books. Remove one and try again.':(x.message||'That file could not be opened.')}};
  const mPick=async fs=>{const err=sh.el.querySelector('#aErr');err.textContent='';
    let zf=fs.find(f=>/\.(cbz|zip)$/i.test(f.name));const mf=fs.find(f=>/\.mokuro$/i.test(f.name)),ims=fs.filter(f=>MIMG.test(f.name)).sort((a,b)=>mNat(a.webkitRelativePath||a.name,b.webkitRelativePath||b.name));
    if(!zf&&ims.length){const dir=(ims[0].webkitRelativePath||'').split('/').slice(-2,-1)[0];err.textContent='Packing '+ims.length+' pages…';
      // Loose pages are named by what their names share (すうとタイちゃん_1.jpg, _2.jpg… make すうとタイちゃん).
      const pre=ims.map(f=>f.name.replace(/\.[^.]+$/,'')).reduce((a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,i)}).replace(/[\s_\-.(（0-9０-９]*$/,'');
      zf=new File([await mZip(ims)],(mf?mf.name.replace(/\.mokuro$/i,''):dir||(pre.length>1?pre:ims[0].name.replace(/\.[^.]+$/,'')))+'.cbz');err.textContent=''}
    if(!zf){err.textContent='Pick a CBZ or ZIP, or the page images (and the .mokuro file too, if you have one).';return}
    try{const buf=await zf.arrayBuffer(),z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that file.');
      let mk=null;if(mf){try{mk=JSON.parse(await mf.text())}catch(x){throw new Error("That .mokuro file couldn't be read.")}}
      const id=zf.name+'|'+zf.size,old=mlist.find(x=>x.id===id),m=old||{id,name:zf.name,title:(mk&&(mk.volume||mk.title))||zf.name.replace(/\.(cbz|zip)$/i,''),page:0,pages:names.length,sec:0,ch:0,ocr:{}};
      if(mk)m.mk=mk;m.opened=Date.now();if(!m.cov)m.cov=await rdCover(z,names[0])||'';await mFilePut({id,buf});await mMetaPut(m);sh.close();mOpen(id);
      if(!/\.(cbz|zip)$/i.test((fs.find(f=>/\.(cbz|zip)$/i.test(f.name))||{}).name||''))banner(`Added ${names.length} ${names.length===1?'page':'pages'}.`)}
    catch(x){err.textContent=x&&x.name==='QuotaExceededError'?'This browser is out of room. Remove a book or manga and try again.':(x.message||'That file could not be opened.')}};
  // EPUBs open as books; anything else (CBZ, ZIP, pages, .mokuro) as one manga volume.
  const pick=e=>{const fs=[...e.target.files];if(!fs.length)return;const ep=fs.find(f=>/\.epub$/i.test(f.name));if(ep)return addBook(ep);
    if(!fs.some(f=>/\.(cbz|zip)$/i.test(f.name)||MIMG.test(f.name))){err().textContent="That isn't a file the app can open. Pick an EPUB, a CBZ or ZIP, or page images.";return}mPick(fs)};
  sh.el.querySelector('#aFile').onchange=pick;sh.el.querySelector('#mDir').onchange=pick}

window.addEventListener('pagehide',()=>{if(rd){rCommit(true);rPosWrite(true);rMetaPut(rd.meta).catch(()=>{})}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(rd){rsNote(rd);rPosWrite(true)}if(mg){rsNote(mg);mPosWrite(true)}}});
window.posPulled=()=>{rPosCheck();if(mg)mPosCheck();readDraw()};

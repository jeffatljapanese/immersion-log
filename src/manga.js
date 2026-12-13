// Manga reader: CBZ or ZIP page images, kept in this browser. Text comes from a .mokuro file if you have one,
// or from reading a speech bubble you drag a box around (manga-ocr running in the browser, downloaded once).
const mMetaAll=()=>rStore('mmeta','readonly',o=>o.getAll()),mMetaPut=m=>rStore('mmeta','readwrite',o=>o.put(m)),mFileGet=id=>rStore('mfile','readonly',o=>o.get(id)),
  mFilePut=f=>rStore('mfile','readwrite',o=>o.put(f)),mDel=async id=>{await rStore('mmeta','readwrite',o=>o.delete(id));await rStore('mfile','readwrite',o=>o.delete(id))};
const MIMG=/\.(jpe?g|png|webp|gif|avif)$/i,mColl=new Intl.Collator('en',{numeric:true});
function mNames(z){return z.names.filter(n=>MIMG.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n)).sort(mColl.compare)}
function mRow(m){const pct=m.pages?Math.min(100,Math.round(((m.page||0)+1)/m.pages*100)):0;
  return `<div class="rbk"><div><b>${esc(m.title||m.name)}</b><br><span class="mute small">Page ${(m.page||0)+1} of ${m.pages} · ${pct}%${m.sec?' · '+hm(m.sec/60)+' in the reader':''}${m.mk?' · has text':''}</span></div><span><button type="button" data-mo="${esc(m.id)}">Read</button><button type="button" class="x" data-mdel2="${esc(m.id)}" aria-label="Remove from this browser">×</button></span></div>`}
let mg=null,mOcrP=null;
const mPref=()=>{let p={};try{p=JSON.parse(localStorage.getItem(STORE+'-mgr')||'{}')}catch(e){}return{two:p.two!==false,rtl:p.rtl!==false,auto:!!p.auto,scroll:!!p.scroll}},mPrefSet=p=>{try{localStorage.setItem(STORE+'-mgr',JSON.stringify(p))}catch(e){}};
// mokuro blocks for page i, matched by file name; plus any bubbles read in the app.
function mBlocks(i){const m=mg.meta,out=[],nm=mg.names[i],base=nm.split('/').pop();
  if(m.mk&&m.mk.pages){const pg=m.mk.pages.find(p=>p.img_path&&p.img_path.split('/').pop()===base)||(m.mk.pages.length===mg.names.length?m.mk.pages[i]:null);
    if(pg)for(const b of pg.blocks||[]){const W=pg.img_width,H=pg.img_height,L=(b.lines_coords||[]).map((q,k)=>{const xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys);return{x:x0/W,y:y0/H,w:(Math.max(...xs)-x0)/W,h:(Math.max(...ys)-y0)/H,t:(b.lines||[])[k]||''}}).filter(l=>l.t);
      out.push({x:b.box[0]/W,y:b.box[1]/H,w:(b.box[2]-b.box[0])/W,h:(b.box[3]-b.box[1])/H,v:!!b.vertical,t:(b.lines||[]).join('\n'),fs:b.font_size/H,L:L.length?L:null})}}
  for(const b of (m.ocr&&m.ocr[nm])||[])out.push(b);return out}
async function mUrl(i){if(mg.urls[i])return mg.urls[i];const n=mg.names[i],d=await mg.z.get(n);const u=URL.createObjectURL(new Blob([d],{type:'image/'+((n.split('.').pop()||'jpeg').toLowerCase().replace('jpg','jpeg'))}));mg.urls[i]=u;return u}
// Largest font size at which the text fits its box, columns for vertical text and lines for horizontal.
function mFit(b,W,H){const n=Math.max(1,[...b.t.replace(/\n/g,'')].length),bw=b.w*W,bh=b.h*H,long=b.v?bh:bw,short=b.v?bw:bh;
  for(let f=Math.min(long,short*1.2);f>=8;f-=0.5){const per=Math.max(1,Math.floor(long/(f*1.02))),rows=Math.ceil(n/per);if(rows*f*1.12<=short)return f}return 8}
// Each line goes where the printed line is: from mokuro's line boxes, or from the ink columns found inside a bubble.
function mDrawBlock(w,b,im){const W=im.clientWidth,H=im.clientHeight,d=document.createElement('div');d.className='mblk'+(b.v?' v':'');
  Object.assign(d.style,{left:b.x*100+'%',top:b.y*100+'%',width:b.w*100+'%',height:b.h*100+'%'});
  const L=b.L&&b.L.length?b.L:null;
  if(L){d.classList.add('lined');for(const l of L){const s=document.createElement('span');s.className='mln';const lw=l.w*W,lh=l.h*H,n=Math.max(1,[...l.t].length);
      const f=Math.max(6,b.v?Math.min(lw*1.1,lh/n*1.04):Math.min(lh*1.1,lw/n*1.04)),gap=Math.max(0,Math.min(f*.4,((b.v?lh:lw)-n*f)/n));
      Object.assign(s.style,{left:(l.x-b.x)/b.w*100+'%',top:(l.y-b.y)/b.h*100+'%',fontSize:f+'px',letterSpacing:gap+'px'});s.textContent=l.t;d.append(s)}w.append(d);return}
  d.style.fontSize=Math.max(8,b.fs?b.fs*H:mFit(b,W,H)*1.15)+'px';d.textContent=b.t;w.append(d);
  if(!b.fs){let f=parseFloat(d.style.fontSize);while(f>8&&(d.scrollWidth>d.clientWidth+1||d.scrollHeight>d.clientHeight+1)){f-=1;d.style.fontSize=f+'px'}}}
// Find the text columns (or rows) inside a box from where the ink is, skip thin furigana columns, and share the read text across them.
// The box's shape doesn't say which way the text runs (a square bubble can hold three vertical columns), so both ways are tried
// and the one whose columns would hold about as many characters as were read wins. Ties go to vertical, as in most manga.
function mLines(img,b){try{const NW=img.naturalWidth,NH=img.naturalHeight,bx=b.x*NW,by=b.y*NH,bw=b.w*NW,bh=b.h*NH,s=Math.min(1,320/Math.max(bw,bh)),cw=Math.max(1,Math.round(bw*s)),ch=Math.max(1,Math.round(bh*s));
  const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,bx,by,bw,bh,0,0,cw,ch);const px=g.getImageData(0,0,cw,ch).data;
  const dark=new Uint8Array(cw*ch);for(let k=0;k<cw*ch;k++)dark[k]=px[k*4]*.299+px[k*4+1]*.587+px[k*4+2]*.114<110?1:0;
  // Drop the bubble's outline and panel lines: pieces of ink that stretch across much of the box but are mostly empty inside. Lettering is made of small pieces.
  {const lab=new Int32Array(cw*ch),stk=[];let id=0;for(let k0=0;k0<cw*ch;k0++){if(!dark[k0]||lab[k0])continue;id++;lab[k0]=id;stk.push(k0);const pts=[];let x0=cw,x1=0,y0=ch,y1=0;
      while(stk.length){const k=stk.pop(),x=k%cw,y=(k-x)/cw;pts.push(k);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=cw||yy>=ch)continue;const q=yy*cw+xx;if(dark[q]&&!lab[q]){lab[q]=id;stk.push(q)}}}
      const bw2=x1-x0+1,bh2=y1-y0+1;if(Math.max(bw2/cw,bh2/ch)>.6&&pts.length/(bw2*bh2)<.25)for(const k of pts)dark[k]=0}}
  const ch2=[...b.t.replace(/\n/g,'')],N=ch2.length;
  const scan=V=>{const A=V?cw:ch,B=V?ch:cw,ink=(a,q)=>dark[V?q*cw+a:a*cw+q],prof=[];
    for(let a=0;a<A;a++){let n=0;for(let q=0;q<B;q++)n+=ink(a,q);prof.push(n)}
    // Character size from the widest stretch of ink. Smooth over a fifth of it so gaps inside one column close up.
    const runsAt=(pr,th)=>{const out=[];let st=-1;for(let a=0;a<=A;a++){const on=a<A&&pr[a]>th;if(on&&st<0)st=a;if(!on&&st>=0){out.push([st,a]);st=-1}}return out};
    const r0=runsAt(prof,Math.max(1,B*.02));if(!r0.length)return null;const cs=Math.max(...r0.map(q=>q[1]-q[0])),win=Math.max(1,Math.round(cs*.2)),sm=prof.map((_,a)=>{let s2=0,n=0;for(let k=a-win;k<=a+win;k++)if(k>=0&&k<A){s2+=prof[k];n++}return s2/n});
    const mx=Math.max(...sm),runs=runsAt(sm,mx*.12).map(([a0,a1])=>{let lo=a0,hi=a1;while(lo<hi&&prof[lo]===0)lo++;while(hi>lo&&prof[hi-1]===0)hi--;return[lo,hi]}).filter(q=>q[1]>q[0]);if(!runs.length)return null;
    const mass=q=>{let s2=0;for(let a=q[0];a<q[1];a++)s2+=prof[a];return s2},mm=Math.max(...runs.map(mass));
    // Bubble outlines and stray marks have little ink for their size; text columns are dense. Thin columns beside the text are furigana.
    const dense=runs.filter(q=>mass(q)>=mm*.3),mw=Math.max(...dense.map(q=>q[1]-q[0])),cols=dense.filter(q=>q[1]-q[0]>=mw*.55);if(!cols.length)return null;
    const box=cols.map(([a0,a1])=>{let q0=B,q1=0;for(let a=a0;a<a1;a++)for(let q=0;q<B;q++)if(ink(a,q)){if(q<q0)q0=q;if(q>q1)q1=q}return[a0,a1,q0,q1+1]}).filter(x=>x[3]>x[2]);if(!box.length)return null;
    const wt=box.map(([a0,a1,q0,q1])=>Math.max(1,(q1-q0)/Math.max(1,a1-a0)/1.05)),est=wt.reduce((x,y)=>x+y,0);
    return{V,box,wt,est,score:Math.abs(Math.log(est/Math.max(1,N)))}};
  const sv=scan(true),sh=scan(false),wide=b.w*NW>b.h*NH*1.6;
  let pick=sv&&sh?(sh.score+(wide?-.15:.15)<sv.score?sh:sv):sv||sh;
  if(!pick)return{v:!wide,L:null};
  // Too far from the number of characters read: the ink isn't the text alone, so keep the direction and lay the text out as one block.
  if(pick.score>.75||N<2)return{v:pick.V,L:null};
  // Vertical columns are read right to left, horizontal lines top to bottom.
  const V=pick.V,pr=pick.box.map((x,j)=>({x,w:pick.wt[j]})).sort((p,q)=>V?q.x[0]-p.x[0]:p.x[0]-q.x[0]),box=pr.map(o=>o.x),wt=pr.map(o=>o.w),S=wt.reduce((x,y)=>x+y,0);
  let cnt=wt.map(x=>Math.max(1,Math.floor(x/S*N)));while(cnt.reduce((x,y)=>x+y,0)>N){const k=cnt.indexOf(Math.max(...cnt));cnt[k]--}
  while(cnt.reduce((x,y)=>x+y,0)<N){let k=0,best=-Infinity;wt.forEach((x,j)=>{const need=x/S*N-cnt[j];if(need>best){best=need;k=j}});cnt[k]++}
  let p=0;const L=box.map(([a0,a1,q0,q1],j)=>{const t=ch2.slice(p,p+cnt[j]).join('');p+=cnt[j];const X=V?a0:q0,Y=V?q0:a0,WW=V?a1-a0:q1-q0,HH=V?q1-q0:a1-a0;
    return{x:(bx+X/s)/NW,y:(by+Y/s)/NH,w:(WW/s)/NW,h:(HH/s)/NH,t}}).filter(l=>l.t);
  return{v:V,L:L.length?L:null}}catch(e){return null}}
function mSpread(){const p=mg.pref,i=mg.meta.page||0;if(p.scroll)return[i];if(!p.two||i===0)return[i];return i+1<mg.names.length?[i,i+1]:[i]}
function mPage(i,u){const w=document.createElement('div');w.className='mpg';w.dataset.i=i;const im=document.createElement('img');im.alt='';im.draggable=false;w.append(im);
  w._draw=()=>{if(!im.complete||!im.naturalWidth)return;w.querySelectorAll('.mblk').forEach(e=>e.remove());let fresh=false;for(const b of mBlocks(i)){if(!b.fs&&b.lv!==2){const r=mLines(im,b);if(r){b.v=r.v;b.L=r.L||0}else b.L=0;b.lv=2;fresh=true}mDrawBlock(w,b,im)}
    if(fresh)mMetaPut(mg.meta).catch(()=>{})};
  im.onload=()=>{if(mg&&!mg.ar){mg.ar=im.naturalHeight/im.naturalWidth;$('mView').style.setProperty('--ar',mg.ar)}w.classList.add('in');w._draw()};if(u)im.src=u;w._img=im;return w}
function mRedraw(i){const w=document.querySelector(`#mView .mpg[data-i="${i}"]`);if(w&&w._draw)w._draw()}
// Pages you have had on screen for 4 seconds count as read.
function mSee(i){if(mg.seen.has(i))return;mg.seen.add(i);setTimeout(()=>{if(mg&&(mg.pref.scroll?mg.vis.has(i):mSpread().includes(i))){mg.viewed.add(i);mCount(i)}},4000)}
// Scroll mode: every page in one row, read sideways like a printed volume (right to left unless the reader is set left to right). Images load as they come near the screen.
function mScrollBuild(){const v=$('mView');v.innerHTML='';v.classList.add('scroll');v.classList.toggle('rtl',mg.pref.rtl);mg.vis=new Set();
  const load=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const w=e.target;load.unobserve(w);mUrl(+w.dataset.i).then(u=>{if(mg&&u)w._img.src=u})}},{root:v,rootMargin:'0px 150%'});
  const ratio=new Map(),watch=new IntersectionObserver(es=>{if(!mg)return;for(const e of es){const i=+e.target.dataset.i;ratio.set(i,e.intersectionRatio);if(e.intersectionRatio>=.5){mg.vis.add(i);mSee(i)}else mg.vis.delete(i)}
    let best=-1,br=0;ratio.forEach((r2,i)=>{if(r2>br){br=r2;best=i}});if(best>=0&&best!==mg.meta.page){mg.meta.page=best;mScrollAt(best)}},{root:v,threshold:[0,.25,.5,.75,1]});
  mg.obs=[load,watch];for(let i=0;i<mg.names.length;i++){const w=mPage(i,null);v.append(w);load.observe(w);watch.observe(w)}
  const start=mg.meta.page||0;requestAnimationFrame(()=>mScrollTo(start,false));mScrollAt(start)}
function mScrollAt(i){if(mg.pref.auto&&!mHasMk(i))mQueue([i].concat(mNextIdx([i])));clearTimeout(mg.ps);mg.ps=setTimeout(()=>mMetaPut(mg&&mg.meta).catch(()=>{}),1000);mStatus()}
function mScrollOff(){if(mg.obs)mg.obs.forEach(o=>o.disconnect());mg.obs=null;$('mView').classList.remove('scroll','rtl')}
// Bring page i to the reading edge: the right edge when reading right to left, the left edge otherwise.
function mScrollTo(i,smooth){const v=$('mView'),w=v.querySelector(`.mpg[data-i="${i}"]`);if(!w)return;const R=v.getBoundingClientRect(),P=w.getBoundingClientRect(),dx=mg.pref.rtl?P.right-R.right:P.left-R.left;v.scrollBy({left:dx,behavior:smooth?'smooth':'auto'})}
async function mShow(){if(mg.pref.scroll){mScrollBuild();return}mScrollOff();const v=$('mView'),idx=mSpread(),my=++mg.seq;const pages=await Promise.all(idx.map(async i=>({i,u:await mUrl(i)})));if(my!==mg.seq)return;
  const order=mg.pref.rtl?pages.slice().reverse():pages;v.innerHTML='';
  for(const {i,u} of order)v.append(mPage(i,u));
  for(const i of idx)mSee(i);
  if(mg.pref.auto&&!mHasMk(idx[0]))mQueue(idx.concat(mNextIdx(idx)));
  mg.meta.page=idx[0];clearTimeout(mg.ps);mg.ps=setTimeout(()=>mMetaPut(mg&&mg.meta).catch(()=>{}),1000);mStatus();
  [idx[idx.length-1]+1,idx[idx.length-1]+2].forEach(j=>{if(j<mg.names.length)mUrl(j)})}
function mCount(i){if(!mg||!mg.viewed.has(i))return;const n=mBlocks(i).reduce((a,b)=>a+(b.t.match(CJ)||[]).length,0),prev=mg.counted.get(i)||0;if(n>prev){mg.ch+=n-prev;mg.counted.set(i,n);mStatus()}}
function mHasMk(i){const m=mg.meta;if(!m.mk||!m.mk.pages)return false;const base=mg.names[i].split('/').pop();return m.mk.pages.some(p=>p.img_path&&p.img_path.split('/').pop()===base)||m.mk.pages.length===mg.names.length}
function mNextIdx(idx){const a=[],l=idx[idx.length-1];for(let j=l+1;j<=l+2&&j<mg.names.length;j++)a.push(j);return a}
function mGo(d){if(mg.pref.scroll){const v=$('mView');v.scrollBy({left:(mg.pref.rtl?-d:d)*v.clientWidth*.9,behavior:'smooth'});return}const p=mg.pref,i=mg.meta.page||0,step=p.two&&i!==0?2:1;let n=d>0?i+(p.two&&i===0?1:step):i-(p.two?2:1);if(p.two&&d<0&&n===0-1)n=0;
  n=Math.max(0,Math.min(mg.names.length-1,n));if(n!==i){mg.meta.page=n;mShow()}}
// Focus: fill the screen, hide the bars until the mouse moves.
// In focus mode the bars come back only when the pointer or a finger reaches the top or bottom edge of the screen.
function mEdge(e){const p=e.touches?e.touches[0]:e;if(!p)return false;return p.clientY<80||p.clientY>innerHeight-48}
function mFocus(on){const w=$('mgr');if(!w)return;on=on===undefined?!w.classList.contains('focus'):on;w.classList.toggle('focus',on);w.classList.remove('peek');$('mFull').setAttribute('aria-pressed',on);
  if(on){mg.fsOn=false;if(w.requestFullscreen&&!document.fullscreenElement)w.requestFullscreen().then(()=>{if(mg)mg.fsOn=true}).catch(()=>{})}else{mg.fsOn=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
  setTimeout(()=>{if(!mg)return;if(mg.pref.scroll){const p=mg.meta.page||0;document.querySelectorAll('#mView .mpg').forEach(x=>x._draw&&x._draw());mScrollTo(p,false)}else mShow()},150);$('mView').focus()}
function mStatus(){if(!mg)return;const sp=mg.sec>=60&&mg.ch?Math.round(mg.ch/(mg.sec/3600)):0,last=mSpread().slice(-1)[0];
  rRecPill(mg,$('mRec'));$('mSt').textContent=(mg.idle?'Logging paused after 5 minutes with no activity, and those last 3 minutes were taken off. Press Resume to go on. · ':'')+(mg.ocrMsg?mg.ocrMsg+' · ':(!mg.pref.auto&&!mg.meta.mk&&!mg.hinted?(mg.hinted=1,'No .mokuro file, so turn on Read every page or drag boxes with Read a bubble. · '):''))+
    `Page ${last+1} of ${mg.names.length}`+(mg.ch?` · ${mg.ch.toLocaleString()} characters`:'')+(sp?` · ${sp.toLocaleString()} per hour`:'')}
function mCommit(final){if(!mg)return;const left=mg.sec-mg.done-(final?0:RHOLD),m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;mg.done+=m*60;
  const d=key(today());let r=st.days.find(x=>x[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}r[3]=(r[3]||0)+m;
  const x=mg.meta.link&&st.bc.find(b=>b.t===mg.meta.link&&!b.st);if(x){x.min=(x.min||0)+m;tlAdd(d,x.t,m)}refresh()}
async function mClose(){if(!mg)return;clearInterval(mg.tick);mCommit(true);const m=mg.meta;m.sec=(m.sec||0)+mg.sec;m.ch=(m.ch||0)+mg.ch;await mMetaPut(m).catch(()=>{});
  mg.urls.forEach(u=>u&&URL.revokeObjectURL(u));if(mg.obs)mg.obs.forEach(o=>o.disconnect());if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.removeEventListener(ev,mg.act));$('mgr').remove();mg=null}
// Reading a bubble: crop the box from the full-size page and run manga-ocr (the model mokuro uses) in the browser.
// All model work runs in a background worker, so the page never freezes (Chrome closes tabs that stop responding).
const MWORK=`importScripts('ORTBASEort.webgpu.min.js');ort.env.wasm.wasmPaths='ORTBASE';ort.env.wasm.numThreads=1;let det,enc,dec;const o={executionProviders:['wasm']};
onmessage=async e=>{const d=e.data;try{let res=true,tr=[];
  if(d.cmd==='loadDet')det=await ort.InferenceSession.create(d.buf,o);
  else if(d.cmd==='loadEnc'||d.cmd==='loadDec'){let s,gpu=false;if(self.navigator&&navigator.gpu){try{s=await ort.InferenceSession.create(d.buf.slice(0),{executionProviders:['webgpu']});gpu=true}catch(e){}}
    if(!s)s=await ort.InferenceSession.create(d.buf,o);if(d.cmd==='loadEnc')enc=s;else dec=s;res=gpu}
  else if(d.cmd==='det'){const out=(await det.run({[det.inputNames[0]]:new ort.Tensor('float32',d.a,[1,3,448,448])}))[det.outputNames[0]];res={data:out.data,dims:out.dims};}
  else if(d.cmd==='ocr'){const eo=(await enc.run({[enc.inputNames[0]]:new ort.Tensor('float32',d.px,[1,3,224,224])}))[enc.outputNames[0]],L=eo.dims[1],ids=[2];
    for(let s=0;s<150;s++){const f={};for(const nm of dec.inputNames){if(/input_ids/.test(nm))f[nm]=new ort.Tensor('int64',BigInt64Array.from(ids.map(BigInt)),[1,ids.length]);
        else if(/encoder_hidden_states/.test(nm))f[nm]=eo;else if(/encoder_attention_mask/.test(nm))f[nm]=new ort.Tensor('int64',new BigInt64Array(L).fill(1n),[1,L]);
        else if(/attention_mask/.test(nm))f[nm]=new ort.Tensor('int64',new BigInt64Array(ids.length).fill(1n),[1,ids.length]);}
      const lo=(await dec.run(f))[dec.outputNames[0]],V=lo.dims[2],base=(ids.length-1)*V;let best=0,bv=-Infinity;for(let v=0;v<V;v++){const x=lo.data[base+v];if(x>bv){bv=x;best=v}}
      if(best===3)break;ids.push(best)}res=ids;}
  postMessage({id:d.id,res},tr)}catch(err){postMessage({id:d.id,err:String((err&&err.message)||err)})}};`;
let mW=null,mWid=0,mOcrGpu=false;const mWcb=new Map();
function mWork(cmd,data={},tr=[]){if(!mW){mW=new Worker(URL.createObjectURL(new Blob([MWORK.replaceAll('ORTBASE',MORT)],{type:'text/javascript'})));
    mW.onmessage=e=>{const c=mWcb.get(e.data.id);if(!c)return;mWcb.delete(e.data.id);e.data.err?c[1](new Error(e.data.err)):c[0](e.data.res)};
    mW.onerror=e=>{const m=new Error('The model worker stopped: '+(e.message||'unknown error'));mWcb.forEach(c=>c[1](m));mWcb.clear();mW=null;mDetP=null;mOcrP=null}}
  return new Promise((ok,no)=>{const id=++mWid;mWcb.set(id,[ok,no]);mW.postMessage({id,cmd,...data},tr)})}
// manga-ocr (kha-white/manga-ocr-base, the model mokuro uses) as ONNX, 4-bit files (the 8-bit ones need operations the browser engine lacks).
// From the model's config: decoder starts at token 2 and stops at 3; images grayscale, 224x224, scaled to -1..1.
const MOCR='https://huggingface.co/onnx-community/manga-ocr-base-ONNX/resolve/main/onnx/',MVOC='https://huggingface.co/kha-white/manga-ocr-base/resolve/main/vocab.txt';
async function mOcrLoad(){if(!mOcrP)mOcrP=(async()=>{mg&&(mg.step='downloading manga-ocr (about 93 MB the first time)');
    const [eb,db,vt]=await Promise.all([mCached(MOCR+'encoder_model_q4.onnx'),mCached(MOCR+'decoder_model_q4.onnx'),mCached(MVOC)]);const voc=new TextDecoder().decode(vt).split(/\r?\n/);
    mg&&(mg.step='starting manga-ocr');const g1=await mWork('loadEnc',{buf:eb},[eb.buffer]),g2=await mWork('loadDec',{buf:db},[db.buffer]);mOcrGpu=g1&&g2;console.log('Tsumiage manga-ocr on',g1?'graphics card':'processor');
    return async c=>{const S=224,t=document.createElement('canvas');t.width=t.height=S;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,S,S);
      const d=g.getImageData(0,0,S,S).data,n=S*S,px=new Float32Array(3*n);for(let k=0;k<n;k++){const y=(0.299*d[k*4]+0.587*d[k*4+1]+0.114*d[k*4+2])/255*2-1;px[k]=px[n+k]=px[2*n+k]=y}
      const ids=await mWork('ocr',{px},[px.buffer]);return[{generated_text:ids.slice(1).filter(i=>i>4).map(i=>voc[i]||'').join('')}]}})();
  try{return await mOcrP}catch(e){mOcrP=null;throw e}}
async function mOcr(w,r){const i=+w.dataset.i,im=w.querySelector('img'),nm=mg.names[i],W=im.naturalWidth,H=im.naturalHeight,sx=W/im.clientWidth,sy=H/im.clientHeight;
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(r.w*sx));c.height=Math.max(1,Math.round(r.h*sy));c.getContext('2d').drawImage(im,r.x*sx,r.y*sy,c.width,c.height,0,0,c.width,c.height);
  mg.ocrMsg=mOcrP?'Reading the bubble…':'Getting the text reader ready. The first time it downloads about 120 MB, then it is saved in this browser.';mStatus();
  try{const pipe=await mOcrLoad();mg&&(mg.ocrMsg='Reading the bubble…');mStatus();const out=await pipe(c);
    let t=mClean((out&&out[0]&&out[0].generated_text)||'');
    if(!mg)return;mg.ocrMsg=t?'':'No text found in that box.';if(t){const b={x:r.x/im.clientWidth,y:r.y/im.clientHeight,w:r.w/im.clientWidth,h:r.h/im.clientHeight,v:r.w<=r.h*1.6,t};
      (mg.meta.ocr=mg.meta.ocr||{})[nm]=((mg.meta.ocr[nm])||[]).concat(b);mMetaPut(mg.meta).catch(()=>{});mRedraw(i);mCount(i)}}
  catch(e){if(mg)mg.ocrMsg="Couldn't load the text reader. It needs an internet connection the first time.";}mStatus()}
async function mOpen(id){const m=(await mMetaAll()).find(x=>x.id===id),f=await mFileGet(id);if(!m||!f){banner('That manga is no longer saved in this browser. Open the file again.');return}
  const pref=mPref(),wrap=document.createElement('div');wrap.id='mgr';wrap.className='rdrlike';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Manga reader');
  wrap.innerHTML=`<div class="rbar"><button type="button" id="mX" aria-label="Close">×</button><button type="button" class="rrec" id="mRec"></button><b class="rttl">${esc(m.title||m.name)}</b>
    <select id="mLink" aria-label="Count reading time toward">${rLinkOpts(m)}</select>
    <span class="rtools"><button type="button" id="mAuto" aria-pressed="${pref.auto?'true':'false'}" title="Find and read every speech bubble on each page">Read every page</button><button type="button" id="mOcrB" aria-pressed="false" title="Drag a box around a speech bubble to read its text">Read a bubble</button><button type="button" id="mScr" title="Switch between turning pages and scrolling sideways through them">${pref.scroll?'Page flip':'Scroll'}</button><button type="button" id="mTwo"${pref.scroll?' hidden':''}>${pref.two?'One page':'Two pages'}</button><button type="button" id="mDir">${pref.rtl?'Left to right':'Right to left'}</button><button type="button" id="mFull" aria-pressed="false" title="Fill the screen and hide the bars. Move the mouse to the top or bottom edge to see them again (F)">Focus</button></span></div>
    <div class="mview" id="mView" tabindex="0"></div><div class="rst" id="mSt" role="status"></div>`;
  document.body.append(wrap);const z=await rUnzip(f.buf);mg={meta:m,pref,z,names:mNames(z),urls:[],seen:new Set(),sec:0,done:0,ch:0,idle:false,held:false,last:Date.now(),seq:0,ocrMode:false,viewed:new Set(),counted:new Map(),q:[],qRun:false};
  if(!m.link){const hit=st.bc.find(b=>!b.st&&m.title&&(b.t===m.title||b.t.includes(m.title)||m.title.includes(b.t)));if(hit){m.link=hit.t;$('mLink').innerHTML=rLinkOpts(m)}}
  if((m.page||0)>=mg.names.length)m.page=0;mShow();const v=$('mView');v.focus();
  let drag=null,box=null;
  v.addEventListener('pointerdown',e=>{const w=e.target.closest('.mpg');if(!w)return;if(mg.ocrMode){e.preventDefault();const R=w.getBoundingClientRect();drag={w,R,x:e.clientX-R.left,y:e.clientY-R.top};box=document.createElement('div');box.className='mbox';w.append(box);v.setPointerCapture(e.pointerId);return}});
  v.addEventListener('pointermove',e=>{if(!drag)return;const x=Math.max(0,Math.min(drag.R.width,e.clientX-drag.R.left)),y=Math.max(0,Math.min(drag.R.height,e.clientY-drag.R.top));
    Object.assign(box.style,{left:Math.min(x,drag.x)+'px',top:Math.min(y,drag.y)+'px',width:Math.abs(x-drag.x)+'px',height:Math.abs(y-drag.y)+'px'});drag.r={x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(x-drag.x),h:Math.abs(y-drag.y)}});
  v.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;box.remove();if(d.r&&d.r.w>8&&d.r.h>8)mOcr(d.w,d.r)});
  v.addEventListener('click',e=>{if(mg.pref.scroll||mg.ocrMode||e.target.closest('.mblk')||getSelection().toString())return;const R=v.getBoundingClientRect(),left=e.clientX<R.left+R.width/2;mGo((left===mg.pref.rtl)?1:-1)});
  v.addEventListener('wheel',e=>{if(mg.pref.scroll){if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;e.preventDefault();const k=e.deltaMode===1?40:e.deltaMode===2?v.clientWidth:1;v.scrollBy({left:(mg.pref.rtl?-1:1)*e.deltaY*k});return}if(e.target.closest('.mblk'))return;e.preventDefault();if(Math.abs(e.deltaY)<20)return;clearTimeout(mg.wh);mg.wh=setTimeout(()=>mGo(e.deltaY>0?1:-1),60)},{passive:false});
  mg.act=e=>{if(!mg)return;if(e.type==='keydown'&&$('mgr').contains(e.target)&&e.target.tagName!=='SELECT'){const fw=mg.pref.rtl?'ArrowLeft':'ArrowRight',bk=mg.pref.rtl?'ArrowRight':'ArrowLeft';
      if(e.key===fw||e.key==='PageDown'||e.key===' '){e.preventDefault();mGo(1)}else if(e.key===bk||e.key==='PageUp'){e.preventDefault();mGo(-1)}else if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey)mFocus();else if(e.key==='Escape'){if(wrap.classList.contains('focus'))mFocus(false);else mClose()}}
    if(wrap.classList.contains('focus')&&(e.type==='mousemove'||e.type==='touchstart')&&mEdge(e)){wrap.classList.add('peek');clearTimeout(mg.pk);mg.pk=setTimeout(()=>wrap.classList.remove('peek'),2200)}
    mg.last=Date.now();if(mg.idle){mg.idle=false;mStatus()}};
  ['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,mg.act,{passive:ev!=='keydown'}));
  mg.tick=setInterval(()=>{if(!mg)return;const live=document.visibilityState==='visible'&&!mg.held;if(live&&Date.now()-mg.last>RIDLE*1000){if(!mg.idle){mg.idle=true;mg.sec=Math.max(mg.done,mg.sec-RHOLD);mStatus()}return}
    if(live){mg.sec++;if(mg.sec-mg.done>=60+RHOLD)mCommit(false);rRecPill(mg,$('mRec'))}},1000);
  $('mX').onclick=mClose;$('mRec').onclick=()=>{if(mg.idle){mg.idle=false;mg.last=Date.now()}else mg.held=!mg.held;mStatus()};
  $('mOcrB').onclick=()=>{mg.ocrMode=!mg.ocrMode;$('mOcrB').setAttribute('aria-pressed',mg.ocrMode);wrap.classList.toggle('ocr',mg.ocrMode);mg.ocrMsg=mg.ocrMode?'Drag a box around a speech bubble.':'';mStatus()};
  $('mAuto').onclick=()=>{mg.pref.auto=!mg.pref.auto;mPrefSet(mg.pref);$('mAuto').setAttribute('aria-pressed',mg.pref.auto);if(mg.pref.auto){mg.ocrMsg=mDetP?'':'Getting ready to read pages. The first time this downloads about 130 MB, then it is saved in this browser.';mShow()}else{mg.q=[];mg.ocrMsg='';mStatus()}};
  $('mScr').onclick=()=>{mg.pref.scroll=!mg.pref.scroll;mPrefSet(mg.pref);$('mScr').textContent=mg.pref.scroll?'Page flip':'Scroll';$('mTwo').hidden=mg.pref.scroll;mShow();v.focus()};
  $('mFull').onclick=()=>mFocus();
  $('mTwo').onclick=()=>{mg.pref.two=!mg.pref.two;mPrefSet(mg.pref);$('mTwo').textContent=mg.pref.two?'One page':'Two pages';mShow()};
  $('mDir').onclick=()=>{mg.pref.rtl=!mg.pref.rtl;mPrefSet(mg.pref);$('mDir').textContent=mg.pref.rtl?'Left to right':'Right to left';mShow()};
  $('mLink').onchange=e=>{let val=e.target.value;if(val==='+add'){st.bc.unshift({t:m.title,y:'Manga',v:0,r:0});val=m.title;refresh();banner(`Added ${m.title} to Reading now.`)}m.link=val||null;mMetaPut(m).catch(()=>{});$('mLink').innerHTML=rLinkOpts(m)};
  window.addEventListener('resize',()=>{if(!mg)return;if(mg.pref.scroll){const p=mg.meta.page||0;document.querySelectorAll('#mView .mpg').forEach(w=>w._draw&&w._draw());mScrollTo(p,false)}else mShow()});
  document.addEventListener('fullscreenchange',()=>{if(mg&&!document.fullscreenElement&&wrap.classList.contains('focus')&&mg.fsOn)mFocus(false)});mStatus()}
window.addEventListener('pagehide',()=>{if(mg){mCommit(true);mMetaPut(mg.meta).catch(()=>{})}});

// Read every page: a small bubble and lettering finder (ascon-bubble, YOLOX-tiny, Apache-2.0, about 6 MB) finds the text,
// then manga-ocr reads each piece. Pages are cut into overlapping 448-pixel tiles at twice the size so small lettering is found.
const MORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/',MDET='https://huggingface.co/drmzero/ascon-bubble/resolve/main/ascon-bubble-tiny-int8.onnx';let mDetP=null;
function mScript(u){return new Promise((ok,no)=>{if(window.ort)return ok();const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('script'));document.head.append(s)})}
async function mCached(u){let c=null;try{c=await caches.open('tsumiage-models');const hit=await c.match(u);if(hit)return new Uint8Array(await hit.arrayBuffer())}catch(e){}
  const r=await fetch(u);if(!r.ok)throw new Error('model '+r.status);if(c)try{await c.put(u,r.clone())}catch(e){}return new Uint8Array(await r.arrayBuffer())}
async function mDetLoad(){if(!mDetP)mDetP=(async()=>{mg&&(mg.step='downloading the bubble finder');const buf=await mCached(MDET);mg&&(mg.step='starting the bubble finder');await mWork('loadDet',{buf},[buf.buffer]);return{run:a=>mWork('det',{a},[a.buffer])}})();
  try{return await mDetP}catch(e){mDetP=null;throw e}}
const mSig=x=>x>=0&&x<=1?x:1/(1+Math.exp(-x)),mIoU=(a,b)=>{const ix=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),iy=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)),I=ix*iy;return{iou:I/(a.w*a.h+b.w*b.h-I),inB:I/(a.w*a.h)}};
async function mDetect(img){const ses=await mDetLoad();mg&&(mg.step='finding text');const W=img.naturalWidth,H=img.naturalHeight,S=896/W,sw=896,sh=Math.max(1,Math.round(H*S)),T=448,step=336;
  const full=document.createElement('canvas');full.width=sw;full.height=sh;full.getContext('2d').drawImage(img,0,0,sw,sh);
  const at=len=>{const a=[];if(len<=T)return[0];for(let p=0;;p+=step){if(p+T>=len){a.push(len-T);break}a.push(p)}return[...new Set(a)]};
  const tc=document.createElement('canvas');tc.width=tc.height=T;const g=tc.getContext('2d',{willReadFrequently:true}),found=[];
  for(const y of at(sh))for(const x of at(sw)){g.fillStyle='rgb(114,114,114)';g.fillRect(0,0,T,T);const cw=Math.min(T,sw-x),ch=Math.min(T,sh-y);g.drawImage(full,x,y,cw,ch,0,0,cw,ch);
    const d=g.getImageData(0,0,T,T).data,n=T*T,a=new Float32Array(3*n);for(let k=0;k<n;k++){a[k]=d[k*4+2];a[n+k]=d[k*4+1];a[2*n+k]=d[k*4]}
    const o=await ses.run(a),v=o.data,R=o.dims[1],C=o.dims[2];
    for(let r=0;r<R;r++){const b=r*C,ob=mSig(v[b+4]),c1=mSig(v[b+6]),c2=mSig(v[b+7]),sc=ob*Math.max(c1,c2);if(sc<0.35||ob*mSig(v[b+5])>sc)continue;
      const w=v[b+2],h=v[b+3],x0=v[b]-w/2,y0=v[b+1]-h/2;if(w<4||h<4||x0>cw||y0>ch)continue;found.push({x:(x+x0)/S,y:(y+y0)/S,w:w/S,h:h/S,s:sc})}}
  found.sort((p,q)=>q.s-p.s);const keep=[];for(const b of found){if(keep.some(k=>{const o=mIoU(b,k);return o.iou>0.45||o.inB>0.7}))continue;keep.push(b)}
  return keep.map(b=>{const px=b.w*.06,py=b.h*.06;return{x:Math.max(0,b.x-px),y:Math.max(0,b.y-py),w:Math.min(W,b.x+b.w+px)-Math.max(0,b.x-px),h:Math.min(H,b.y+b.h+py)-Math.max(0,b.y-py)}})
    .sort((p,q)=>(q.x+q.w)-(p.x+p.w)||p.y-q.y)}
function mQueue(list){for(const i of list){const nm=mg.names[i];if(mg.meta.auto&&mg.meta.auto[nm])continue;if(!mg.q.includes(i))mg.q.push(i)}if(!mg.qRun)mRunQ()}
async function mRunQ(){if(!mg)return;mg.qRun=true;const me=mg;
  try{while(me===mg&&mg.q.length&&mg.pref.auto){const i=mg.q.shift(),nm=mg.names[i];if(mg.meta.auto&&mg.meta.auto[nm])continue;
      const img=new Image();img.src=await mUrl(i);await img.decode();mg.ocrMsg=`Finding text on page ${i+1}…`;mStatus();const boxes=await mDetect(img);if(me!==mg)return;
      mg.step='loading manga-ocr';const pipe=await mOcrLoad(),res=[];let k=0;mg.step='reading bubbles';
      for(const b of boxes){if(me!==mg||!mg.pref.auto)return;mg.ocrMsg=`Reading page ${i+1}: ${++k} of ${boxes.length} bubbles`;mStatus();
        const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.w));c.height=Math.max(1,Math.round(b.h));c.getContext('2d').drawImage(img,b.x,b.y,b.w,b.h,0,0,c.width,c.height);
        const out=await pipe(c);const t=mClean((out&&out[0]&&out[0].generated_text)||'');
        if(t)res.push({x:b.x/img.naturalWidth,y:b.y/img.naturalHeight,w:b.w/img.naturalWidth,h:b.h/img.naturalHeight,v:b.w<=b.h*1.6,t,a:1})}
      if(me!==mg)return;mg.meta.ocr=mg.meta.ocr||{};mg.meta.ocr[nm]=((mg.meta.ocr[nm])||[]).filter(x=>!x.a).concat(res);(mg.meta.auto=mg.meta.auto||{})[nm]=1;
      mMetaPut(mg.meta).catch(()=>{});mRedraw(i);mCount(i)}
    if(me===mg){mg.ocrMsg='';mStatus()}}
  catch(e){console.error('Tsumiage page reading failed while '+(me.step||'starting'),e);if(me===mg){mg.ocrMsg=`Couldn't read the pages. It failed while ${mg.step||'starting'}: ${String((e&&e.message)||e).slice(0,160)}`;mStatus()}}
  finally{if(me===mg)mg.qRun=false}}
const mClean=t=>t.replace(/\s+/g,'').replace(/…/g,'...').replace(/[・.]{2,}/g,m=>'.'.repeat(m.length)).replace(/[!-~]/g,ch=>String.fromCharCode(ch.charCodeAt(0)+0xFEE0));

// Pages picked as separate images are packed into an uncompressed zip, so they are stored and read the same way as a CBZ.
const mCrcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function mCrc(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=mCrcT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function mZip(files){const te=new TextEncoder(),parts=[],cen=[],used=new Set();let off=0;
  for(const [i,f] of files.entries()){const d=new Uint8Array(await f.arrayBuffer()),nm=te.encode(used.has(f.name)?String(i+1).padStart(4,'0')+'_'+f.name:(used.add(f.name),f.name)),crc=mCrc(d);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
    parts.push(h.buffer,nm,d);const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);
    c.setUint16(28,nm.length,true);c.setUint32(42,off,true);cen.push(c.buffer,nm);off+=30+nm.length+d.length}
  const cs=cen.reduce((a,b)=>a+(b.byteLength||b.length),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer])}

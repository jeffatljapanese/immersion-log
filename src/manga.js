// Manga reader: CBZ or ZIP page images, kept in this browser. Text comes from a .mokuro file if you have one,
// or from reading a speech bubble you drag a box around (manga-ocr running in the browser, downloaded once).
const mMetaAll=()=>rStore('mmeta','readonly',o=>o.getAll()),mMetaPut=m=>rStore('mmeta','readwrite',o=>o.put(m)),mFileGet=id=>rStore('mfile','readonly',o=>o.get(id)),
  mFilePut=f=>rStore('mfile','readwrite',o=>o.put(f)),mDel=async id=>{await rStore('mmeta','readwrite',o=>o.delete(id));await rStore('mfile','readwrite',o=>o.delete(id))};
const MIMG=/\.(jpe?g|png|webp|gif|avif)$/i,mColl=new Intl.Collator('en',{numeric:true});
function mNames(z){return z.names.filter(n=>MIMG.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n)).sort(mColl.compare)}
function mRow(m){const pct=m.pages?Math.min(100,Math.round(((m.page||0)+1)/m.pages*100)):0;
  return `<div class="rbk"><div><b>${esc(m.title||m.name)}</b><br><span class="mute small">Page ${(m.page||0)+1} of ${m.pages} · ${pct}%${m.sec?' · '+hm(m.sec/60)+' in the reader':''}${m.mk?' · has text':''}</span></div><span><button type="button" data-mo="${esc(m.id)}">Read</button><button type="button" class="x" data-mdel2="${esc(m.id)}" aria-label="Remove from this browser">×</button></span></div>`}
let mg=null,mOcrP=null;
const mPref=()=>{let p={};try{p=JSON.parse(localStorage.getItem(STORE+'-mgr')||'{}')}catch(e){}return{two:p.two!==false,rtl:p.rtl!==false}},mPrefSet=p=>{try{localStorage.setItem(STORE+'-mgr',JSON.stringify(p))}catch(e){}};
// mokuro blocks for page i, matched by file name; plus any bubbles read in the app.
function mBlocks(i){const m=mg.meta,out=[],nm=mg.names[i],base=nm.split('/').pop();
  if(m.mk&&m.mk.pages){const pg=m.mk.pages.find(p=>p.img_path&&p.img_path.split('/').pop()===base)||(m.mk.pages.length===mg.names.length?m.mk.pages[i]:null);
    if(pg)for(const b of pg.blocks||[])out.push({x:b.box[0]/pg.img_width,y:b.box[1]/pg.img_height,w:(b.box[2]-b.box[0])/pg.img_width,h:(b.box[3]-b.box[1])/pg.img_height,v:!!b.vertical,t:(b.lines||[]).join('\n'),fs:b.font_size/pg.img_height})}
  for(const b of (m.ocr&&m.ocr[nm])||[])out.push(b);return out}
async function mUrl(i){if(mg.urls[i])return mg.urls[i];const n=mg.names[i],d=await mg.z.get(n);const u=URL.createObjectURL(new Blob([d],{type:'image/'+((n.split('.').pop()||'jpeg').toLowerCase().replace('jpg','jpeg'))}));mg.urls[i]=u;return u}
function mSpread(){const p=mg.pref,i=mg.meta.page||0;if(!p.two||i===0)return[i];return i+1<mg.names.length?[i,i+1]:[i]}
async function mShow(){const v=$('mView'),idx=mSpread(),my=++mg.seq;const pages=await Promise.all(idx.map(async i=>({i,u:await mUrl(i)})));if(my!==mg.seq)return;
  const order=mg.pref.rtl?pages.slice().reverse():pages;v.innerHTML='';
  for(const {i,u} of order){const w=document.createElement('div');w.className='mpg';w.dataset.i=i;const im=document.createElement('img');im.src=u;im.alt='Page '+(i+1);im.draggable=false;w.append(im);
    const draw=()=>{w.querySelectorAll('.mblk').forEach(e=>e.remove());const H=im.clientHeight;for(const b of mBlocks(i)){const d=document.createElement('div');d.className='mblk'+(b.v?' v':'');
      Object.assign(d.style,{left:b.x*100+'%',top:b.y*100+'%',width:b.w*100+'%',height:b.h*100+'%',fontSize:Math.max(10,(b.fs?b.fs*H:Math.min(b.w*im.clientWidth,b.h*H)/6))+'px'});d.textContent=b.t;w.append(d)}};
    im.onload=draw;if(im.complete)draw();v.append(w)}
  for(const i of idx)if(!mg.seen.has(i)){mg.seen.add(i);setTimeout(()=>{if(mg&&mSpread().includes(i)){mg.ch+=mBlocks(i).reduce((a,b)=>a+(b.t.match(CJ)||[]).length,0);mStatus()}},4000)}
  mg.meta.page=idx[0];clearTimeout(mg.ps);mg.ps=setTimeout(()=>mMetaPut(mg&&mg.meta).catch(()=>{}),1000);mStatus();
  [idx[idx.length-1]+1,idx[idx.length-1]+2].forEach(j=>{if(j<mg.names.length)mUrl(j)})}
function mGo(d){const p=mg.pref,i=mg.meta.page||0,step=p.two&&i!==0?2:1;let n=d>0?i+(p.two&&i===0?1:step):i-(p.two?2:1);if(p.two&&d<0&&n===0-1)n=0;
  n=Math.max(0,Math.min(mg.names.length-1,n));if(n!==i){mg.meta.page=n;mShow()}}
function mStatus(){if(!mg)return;const sp=mg.sec>=60&&mg.ch?Math.round(mg.ch/(mg.sec/3600)):0,last=mSpread().slice(-1)[0];
  $('mSt').textContent=(mg.idle?'Paused after 5 minutes with no activity, and the last 3 of those minutes were taken off. · ':'')+(mg.ocrMsg?mg.ocrMsg+' · ':'')+
    `Page ${last+1} of ${mg.names.length} · This session ${rClock(mg.sec)}`+(mg.ch?` · ${mg.ch.toLocaleString()} characters`:'')+(sp?` · ${sp.toLocaleString()} per hour`:'')}
function mCommit(final){if(!mg)return;const left=mg.sec-mg.done-(final?0:RHOLD),m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;mg.done+=m*60;
  const d=key(today());let r=st.days.find(x=>x[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}r[2]=(r[2]||0)+m;
  const x=mg.meta.link&&st.bc.find(b=>b.t===mg.meta.link&&!b.st);if(x)x.min=(x.min||0)+m;refresh()}
async function mClose(){if(!mg)return;clearInterval(mg.tick);mCommit(true);const m=mg.meta;m.sec=(m.sec||0)+mg.sec;m.ch=(m.ch||0)+mg.ch;await mMetaPut(m).catch(()=>{});
  mg.urls.forEach(u=>u&&URL.revokeObjectURL(u));['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.removeEventListener(ev,mg.act));$('mgr').remove();mg=null}
// Reading a bubble: crop the box from the full-size page and run manga-ocr (the model mokuro uses) in the browser.
async function mOcrLoad(){if(!mOcrP)mOcrP=(async()=>{const T=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3');
    const dev=navigator.gpu?'webgpu':'wasm';try{return await T.pipeline('image-to-text','onnx-community/manga-ocr-base-ONNX',{device:dev,dtype:'q8'})}
    catch(e){return await T.pipeline('image-to-text','onnx-community/manga-ocr-base-ONNX',{dtype:'q8'})}})();
  try{return await mOcrP}catch(e){mOcrP=null;throw e}}
async function mOcr(w,r){const i=+w.dataset.i,im=w.querySelector('img'),nm=mg.names[i],W=im.naturalWidth,H=im.naturalHeight,sx=W/im.clientWidth,sy=H/im.clientHeight;
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(r.w*sx));c.height=Math.max(1,Math.round(r.h*sy));c.getContext('2d').drawImage(im,r.x*sx,r.y*sy,c.width,c.height,0,0,c.width,c.height);
  mg.ocrMsg=mOcrP?'Reading the bubble…':'Getting the text reader ready. The first time it downloads about 120 MB, then it is saved in this browser.';mStatus();
  try{const pipe=await mOcrLoad();mg&&(mg.ocrMsg='Reading the bubble…');mStatus();const out=await pipe(c.toDataURL('image/png'));
    let t=((out&&out[0]&&out[0].generated_text)||'').replace(/\s+/g,'').replace(/…/g,'...').replace(/[・.]{2,}/g,m=>'.'.repeat(m.length)).replace(/\.\.\./g,'…');
    if(!mg)return;mg.ocrMsg=t?'':'No text found in that box.';if(t){const b={x:r.x/im.clientWidth,y:r.y/im.clientHeight,w:r.w/im.clientWidth,h:r.h/im.clientHeight,v:r.h>r.w,t};
      (mg.meta.ocr=mg.meta.ocr||{})[nm]=((mg.meta.ocr[nm])||[]).concat(b);mg.ch+=(t.match(CJ)||[]).length;mMetaPut(mg.meta).catch(()=>{});mShow()}}
  catch(e){if(mg)mg.ocrMsg="Couldn't load the text reader. It needs an internet connection the first time.";}mStatus()}
async function mOpen(id){const m=(await mMetaAll()).find(x=>x.id===id),f=await mFileGet(id);if(!m||!f){banner('That manga is no longer saved in this browser. Open the file again.');return}
  const pref=mPref(),wrap=document.createElement('div');wrap.id='mgr';wrap.className='rdrlike';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Manga reader');
  wrap.innerHTML=`<div class="rbar"><button type="button" id="mX" aria-label="Close">×</button><b class="rttl">${esc(m.title||m.name)}</b>
    <select id="mLink" aria-label="Count reading time toward">${rLinkOpts(m)}</select>
    <span class="rtools"><button type="button" id="mOcrB" aria-pressed="false" title="Drag a box around a speech bubble to read its text">Read a bubble</button><button type="button" id="mTwo">${pref.two?'One page':'Two pages'}</button><button type="button" id="mDir">${pref.rtl?'Left to right':'Right to left'}</button><button type="button" id="mPause">Pause</button></span></div>
    <div class="mview" id="mView" tabindex="0"></div><div class="rst" id="mSt" role="status"></div>`;
  document.body.append(wrap);const z=await rUnzip(f.buf);mg={meta:m,pref,z,names:mNames(z),urls:[],seen:new Set(),sec:0,done:0,ch:0,idle:false,held:false,last:Date.now(),seq:0,ocrMode:false};
  if(!m.link){const hit=st.bc.find(b=>!b.st&&m.title&&(b.t===m.title||b.t.includes(m.title)||m.title.includes(b.t)));if(hit){m.link=hit.t;$('mLink').innerHTML=rLinkOpts(m)}}
  if((m.page||0)>=mg.names.length)m.page=0;mShow();const v=$('mView');v.focus();
  let drag=null,box=null;
  v.addEventListener('pointerdown',e=>{const w=e.target.closest('.mpg');if(!w)return;if(mg.ocrMode){e.preventDefault();const R=w.getBoundingClientRect();drag={w,R,x:e.clientX-R.left,y:e.clientY-R.top};box=document.createElement('div');box.className='mbox';w.append(box);v.setPointerCapture(e.pointerId);return}});
  v.addEventListener('pointermove',e=>{if(!drag)return;const x=Math.max(0,Math.min(drag.R.width,e.clientX-drag.R.left)),y=Math.max(0,Math.min(drag.R.height,e.clientY-drag.R.top));
    Object.assign(box.style,{left:Math.min(x,drag.x)+'px',top:Math.min(y,drag.y)+'px',width:Math.abs(x-drag.x)+'px',height:Math.abs(y-drag.y)+'px'});drag.r={x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(x-drag.x),h:Math.abs(y-drag.y)}});
  v.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;box.remove();if(d.r&&d.r.w>8&&d.r.h>8)mOcr(d.w,d.r)});
  v.addEventListener('click',e=>{if(mg.ocrMode||e.target.closest('.mblk')||getSelection().toString())return;const R=v.getBoundingClientRect(),left=e.clientX<R.left+R.width/2;mGo((left===mg.pref.rtl)?1:-1)});
  v.addEventListener('wheel',e=>{if(e.target.closest('.mblk'))return;e.preventDefault();if(Math.abs(e.deltaY)<20)return;clearTimeout(mg.wh);mg.wh=setTimeout(()=>mGo(e.deltaY>0?1:-1),60)},{passive:false});
  mg.act=e=>{if(!mg)return;if(e.type==='keydown'&&$('mgr').contains(e.target)&&e.target.tagName!=='SELECT'){const fw=mg.pref.rtl?'ArrowLeft':'ArrowRight',bk=mg.pref.rtl?'ArrowRight':'ArrowLeft';
      if(e.key===fw||e.key==='PageDown'||e.key===' '){e.preventDefault();mGo(1)}else if(e.key===bk||e.key==='PageUp'){e.preventDefault();mGo(-1)}else if(e.key==='Escape')mClose()}
    mg.last=Date.now();if(mg.idle){mg.idle=false;mStatus()}};
  ['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,mg.act,{passive:ev!=='keydown'}));
  mg.tick=setInterval(()=>{if(!mg)return;const live=document.visibilityState==='visible'&&!mg.held;if(live&&Date.now()-mg.last>RIDLE*1000){if(!mg.idle){mg.idle=true;mg.sec=Math.max(mg.done,mg.sec-RHOLD);mStatus()}return}
    if(live){mg.sec++;if(mg.sec-mg.done>=60+RHOLD)mCommit(false);if(mg.sec%5===0)mStatus()}},1000);
  $('mX').onclick=mClose;$('mPause').onclick=()=>{mg.held=!mg.held;$('mPause').textContent=mg.held?'Resume':'Pause';mStatus()};
  $('mOcrB').onclick=()=>{mg.ocrMode=!mg.ocrMode;$('mOcrB').setAttribute('aria-pressed',mg.ocrMode);wrap.classList.toggle('ocr',mg.ocrMode);mg.ocrMsg=mg.ocrMode?'Drag a box around a speech bubble.':'';mStatus()};
  $('mTwo').onclick=()=>{mg.pref.two=!mg.pref.two;mPrefSet(mg.pref);$('mTwo').textContent=mg.pref.two?'One page':'Two pages';mShow()};
  $('mDir').onclick=()=>{mg.pref.rtl=!mg.pref.rtl;mPrefSet(mg.pref);$('mDir').textContent=mg.pref.rtl?'Left to right':'Right to left';mShow()};
  $('mLink').onchange=e=>{let val=e.target.value;if(val==='+add'){st.bc.unshift({t:m.title,y:'Manga',v:0,r:0});val=m.title;refresh();banner(`Added ${m.title} to Reading now.`)}m.link=val||null;mMetaPut(m).catch(()=>{});$('mLink').innerHTML=rLinkOpts(m)};
  window.addEventListener('resize',()=>{if(mg)mShow()});mStatus()}
window.addEventListener('pagehide',()=>{if(mg){mCommit(true);mMetaPut(mg.meta).catch(()=>{})}});

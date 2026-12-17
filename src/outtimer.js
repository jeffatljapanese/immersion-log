// ---------- Timer for outside sites ----------
// When Tsumiage sends a student to another site (an Immersion link, a YouTube channel, a podcast's own page, a Tadoku
// book), the Today timer starts so the time counts. Where the browser can keep a small window on
// top of other tabs (Chrome and Edge on a computer), that window shows the time with Pause and Save. A browser lets a
// tap open only one new window, so the first tap opens the small window and its Open button opens the site. Once the
// small window is up, later links open in one tap. Phones and other browsers can't float a window over another site:
// there the bar at the top of Tsumiage shows the time, with Pause and Save, when the student comes back.
const OUT_CAT=['SRS and Grammar','Listening','Reading'];
let outWin=null,outPend=null,outNoPop=false,outMsg=null,extHere=false;
const outCan=()=>!outNoPop&&'documentPictureInPicture' in window;
const outHost=u=>{try{return new URL(u).hostname.replace(/^(www\d*|m)\./,'')}catch(e){return ''}};
// The extension counts these sites itself, so the timer stays off there and the time isn't counted twice.
const outExtSite=u=>/(^|\.)(youtube\.com|youtu\.be|netflix\.com|crunchyroll\.com|twitch\.tv)$/.test(outHost(u));
const outOn=()=>!!(st.timer&&(st.timer.start||st.timer.acc));
const outMin=m=>m<60?m+' min':hm(m);
function outClock(){const ms=st.timer?st.timer.acc+(st.timer.start?Date.now()-st.timer.start:0):0,s=Math.floor(ms/1000),h=Math.floor(s/3600);
  return (h?h+':'+pad(Math.floor(s%3600/60)):Math.floor(s/60))+':'+pad(s%60)}
function outStart(u,cat,name){
  if(outOn()){banner(`Opened ${name}. Your timer was already running, so it keeps going.`);return}
  st.timer={acc:0,start:Date.now(),cat:String(cat),n:name,src:outHost(u)};save();tLoop();outDraw();
  banner(outWin?`Opened ${name}. The timer is running for ${OUT_CAT[cat]||'Listening'}.`:`Opened ${name} in a new tab. The timer is running for ${OUT_CAT[cat]||'Listening'}. Pause or save it at the top of Tsumiage when you're back.`)}
function outOpen(u,cat,name){cat=+cat||1;
  if(extHere&&outExtSite(u)){window.open(u,'_blank','noopener');banner(`Opened ${name}. The Tsumiage extension counts your time there as Listening.`);return}
  if(outWin||!outCan()){window.open(u,'_blank','noopener');outStart(u,cat,name);return}
  outPend={u,cat,name};outPop()}
function outPause(){const t=st.timer;if(!t||t.pod)return;if(t.start){t.acc+=Date.now()-t.start;t.start=0}else t.start=Date.now();save();tLoop();outDraw()}
function outSave(){if(!st.timer)return;const m=Math.round((st.timer.acc+(st.timer.start?Date.now()-st.timer.start:0))/60000),c=+st.timer.cat,nm=st.timer.n||st.timer.t||'';
  if(outWin)outMsg={m:m<1?'Nothing added':'Saved '+outMin(m),l:(OUT_CAT[c]||'Listening')+(nm?' · '+nm:''),until:Date.now()+2500};
  const lk=st.timer.t&&st.bc.some(b=>b.t===st.timer.t&&!b.st)?st.timer.t:'',d=key(today());
  $('tStop').click();outPend=null;savedNote({m,cat:c,to:lk,from:lk?'':nm,undo:()=>ssBack(d,c,m,lk)});
  outDraw()}
// The small window. It shares this page's code, so it reads the same timer.
async function outPop(){if(outWin){outDraw();return}
  try{const w=await documentPictureInPicture.requestWindow({width:280,height:150});outWin=w;outBuild(w);
    w.addEventListener('pagehide',()=>{outWin=null;outPend=null;outDraw()});outDraw()}
  catch(e){outNoPop=true;const p=outPend;outPend=null;if(p){window.open(p.u,'_blank','noopener');outStart(p.u,p.cat,p.name)}}}
function outBuild(w){const d=w.document,v=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim(),bs=getComputedStyle(document.body);
  const acc=getComputedStyle(document.querySelector('.prim')||document.body),s=d.createElement('style');
  s.textContent=`html,body{margin:0;height:100%}body{background:${v('--card')||bs.backgroundColor};color:${v('--ink')||bs.color};font:15px/1.3 ${bs.fontFamily};display:flex;align-items:center;justify-content:center;user-select:none}
.ow{width:100%;padding:10px 14px;box-sizing:border-box;text-align:center}.ol{font-size:13px;color:${v('--mute')||'inherit'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oc{font-size:20px;font-weight:700;padding:8px 0;flex:1}
.ob{display:flex;gap:8px;margin-top:8px}.ob button{flex:1;min-height:44px;border-radius:8px;border:1px solid ${v('--line2')||'#888'};background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}
.ob .p{background:${acc.backgroundColor};border-color:${acc.backgroundColor};color:${acc.color}}
.ob .pill{flex:2;display:flex;align-items:center;justify-content:center;gap:8px;border:2px solid #e5484d}.pill .d{width:10px;height:10px;border-radius:50%;background:#e5484d;flex:none}
.pill b{font-size:24px;font-variant-numeric:tabular-nums}.pill .k{font-weight:400;font-size:12px;opacity:.8;border-left:1px solid currentColor;padding-left:8px}
.ob .pill.off{border-color:${v('--line2')||'#888'}}.pill.off .d{background:${v('--mute')||'#888'}}.pill.off b{opacity:.6}`;
  d.head.append(s);d.title='Tsumiage timer';
  // The same timer group as in the app's readers and players: the time with Pause, and Save right after it.
  d.body.innerHTML='<div class="ow"><div class="ol" id="ol"></div><div class="ob" id="ob"></div></div>';
  d.body.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
    if(a==='go'&&outPend){const p=outPend;outPend=null;window.open(p.u,'_blank','noopener');outStart(p.u,p.cat,p.name)}
    else if(a==='pause')outPause();else if(a==='save')outSave()})}
function outDraw(){runBar();if(!outWin)return;if(outMsg&&(outOn()||outPend||Date.now()>outMsg.until))outMsg=null;const msg=outMsg&&outMsg.m,lbl=outMsg&&outMsg.l;const d=outWin.document,t=st.timer,on=outOn(),p=outPend,cat=p?p.cat:t?+t.cat:1,name=p?p.name:t&&(t.n||t.t)||'';
  if(!on&&!p&&!msg){outWin.close();return}
  d.getElementById('ol').textContent=msg?lbl||'':(OUT_CAT[cat]||'Listening')+(name?' · '+name:'')+(on&&!t.start&&!p?' · Paused':'');
  const ob=d.getElementById('ob'),k=msg?'m'+msg:p?'p':t.start?'on':'off';
  if(ob._k!==k){ob._k=k;ob.innerHTML=msg?`<div class="oc">${esc(msg)}</div>`:p?'<button type="button" class="p" data-a="go">Open</button>':
    `<button type="button" class="pill${t.start?'':' off'}" data-a="pause" aria-label="${t.start?'Pause':'Resume'}"><i class="d"></i><b id="oc"></b><span class="k">${t.start?'Pause':'Resume'}</span></button><button type="button" class="p" data-a="save">Save</button>`}
  const c=d.getElementById('oc');if(c)c.textContent=outClock()}
// The bar at the top of every page but Today (Today has the full timer). A podcast's own player shows its time instead.
const OUT_VERB=['study','listening','reading'];
function runBar(){const bar=$('runBar');if(!bar)return;const t=st.timer,today=!$('p-today').hidden;
  bar.hidden=today||!outOn()||!!(t.pod&&typeof pod!=='undefined'&&pod);if(bar.hidden)return;const c=+t.cat;
  recPill($('runRec'),{sec:Math.floor((t.acc+(t.start?Date.now()-t.start:0))/1000),on:!!t.start,verb:OUT_VERB[c]||'listening',to:OUT_CAT[c]||'Listening'});
  $('runTxt').textContent=t.n||t.t||'';$('runPop').hidden=!outCan()||!!outWin||!!t.pod}
setInterval(()=>{if(outOn()||outWin)outDraw()},500);
$('runRec').onclick=outPause;$('runSave').onclick=outSave;$('runPop').onclick=()=>{outPend=null;outPop()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)outDraw()});
document.querySelectorAll('.nav button,#subnav').forEach(b=>b.addEventListener('click',()=>setTimeout(runBar,0)));
window.addEventListener('message',e=>{if(e.source===window&&e.data&&e.data.from==='tsumiage-ext')extHere=true});
// Links marked data-out (a podcast's own page) go through outOpen too.
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-out]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;
  e.preventDefault();outOpen(a.href,a.dataset.out,a.dataset.on||a.textContent.trim())});

// ---------- Popups don't scroll the page behind them ----------
// A wheel or swipe over anything fixed on screen (Settings, sheets, the dictionary, menus, readers, the review screen) scrolls only what's inside it.
// When there's nothing left to scroll in that direction, the page behind stays put instead of scrolling. The nav bar, toasts and the timer bar are left alone.
const NOBLEED_SKIP='.nav,.top,.toast,.banner,.undobar,#fx,#podbar,.posjump,.svnote,.shnote,.floater,.ptimer,.otbar';
function nbHost(el){for(;el&&el.nodeType===1&&el!==document.body;el=el.parentElement){if(getComputedStyle(el).position==='fixed')return el.matches(NOBLEED_SKIP)?null:el}return null}
function nbCanScroll(el,host,dy){for(;el&&el.nodeType===1;el=el.parentElement){const s=getComputedStyle(el);
    if(/(auto|scroll|overlay)/.test(s.overflowY)&&el.scrollHeight>el.clientHeight+1){if(dy<0&&el.scrollTop>0)return true;if(dy>0&&Math.ceil(el.scrollTop+el.clientHeight)<el.scrollHeight)return true}
    if(el===host)break}return false}
document.addEventListener('wheel',e=>{if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;const h=nbHost(e.target);if(h&&!nbCanScroll(e.target,h,e.deltaY))e.preventDefault()},{passive:false,capture:true});
{let ty=0,tx=0;document.addEventListener('touchstart',e=>{if(e.touches.length===1){ty=e.touches[0].clientY;tx=e.touches[0].clientX}},{passive:true,capture:true});
 document.addEventListener('touchmove',e=>{if(e.touches.length!==1||!e.cancelable)return;const t=e.touches[0],dy=ty-t.clientY,dx=tx-t.clientX;ty=t.clientY;tx=t.clientX;if(Math.abs(dx)>Math.abs(dy)||!dy)return;
   const h=nbHost(e.target);if(h&&!nbCanScroll(e.target,h,dy))e.preventDefault()},{passive:false,capture:true})}

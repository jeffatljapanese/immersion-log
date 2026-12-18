
// ---- Game text: lines from a game or visual novel, ready for lookups ----
// A screen reader app on the same computer reads the game and sends each line here over a WebSocket. YomiNinja does this on
// port 6677 (press Alt+S there to read the screen, then click a line). Textractor's WebSocket plugin uses the same port, OwOCR uses 7331.
// The page only listens; it sends nothing back. Time counts toward Reading while lines and lookups keep coming.
const GMP=STORE+'-game',GIDLE=180,GKEEP=30,GMAX=100;
const YNURL='https://github.com/matt-m-o/YomiNinja/releases';
let gm=null;
const gmPref=()=>{try{return JSON.parse(localStorage.getItem(GMP)||'{}')}catch(e){return{}}};
function gmSave(o){try{localStorage.setItem(GMP,JSON.stringify(Object.assign(gmPref(),o)))}catch(e){}}
const gmPort=()=>{const p=+gmPref().port;return p>0&&p<65536?p:6677};
// OCR puts spaces between Japanese characters; a text hooker can send JSON. Keep the plain line.
function gmClean(s){s=String(s==null?'':s).trim();if(s[0]==='{'){try{const o=JSON.parse(s);s=String(o.sentence||o.text||'')}catch(e){}}
  const J='[\\u3000-\\u30ff\\u3400-\\u9fff\\uff00-\\uffef]';return s.replace(new RegExp(`(${J})[ \\t]+(?=${J})`,'g'),'$1').replace(/\r/g,'').replace(/\n{2,}/g,'\n').trim().slice(0,2000)}

function gmOpen(){if(gm)return;if(typeof ytClose==='function')ytClose();if(sc)scClose();
  const pref=gmPref(),now=st.bc.filter(b=>!b.st),link=now.some(b=>b.t===pref.link)?pref.link:null,lg=lgNew(link||'Game',link);lg.cat=2;lg.src='Game';
  const w=document.createElement('div');w.id='gmw';w.setAttribute('role','dialog');w.setAttribute('aria-label','Game text');
  w.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="gmRec"></button><button type="button" class="prim" id="gmX" aria-label="Save your reading time and close">Save</button></span><b class="rttl" id="gmT"></b>
    <span class="rtools"><button type="button" id="gmSm" aria-label="Smaller text" title="Smaller text">A−</button><button type="button" id="gmLg" aria-label="Larger text" title="Larger text">A+</button><button type="button" class="rmore" aria-label="More options" aria-haspopup="true" aria-expanded="false">⋯</button>
    <div class="rmenu" hidden><label class="rmlink">Counts toward<select id="gmLink" aria-label="Count reading time toward">${lgOpts(lg)}</select></label><button type="button" id="gmClr">Clear lines</button><label class="rmlink">Port<input id="gmPortIn" inputmode="numeric" value="${gmPort()}" aria-label="Port the app sends text on"></label></div></span></div>
    <div class="gmscr" id="gmS" tabindex="0"><div class="gmlines" id="gmL" style="--gf:${pref.fs||26}px"></div><div class="gmhelp" id="gmH"></div></div>
    <div class="gmst" id="gmSt" role="status"></div>`;
  document.body.append(w);
  gm={w,lg,lines:(pref.lines||[]).slice(-GMAX),ws:null,up:false,held:false,idle:false,any:false,last:Date.now(),fs:pref.fs||26,title:lg.name};
  rMenuBind(w.querySelector('.rtools'));
  $('gmX').onclick=gmClose;$('gmRec').onclick=()=>{if(!gm.any)return;gm.held=!gm.held;gm.idle=false;gm.last=Date.now();gmSay()};
  $('gmLink').onchange=e=>{lgPick(lg,e.target);lg.name=lg.link||'Game';gm.title=lg.name;gmSave({link:lg.link||''});gmSay()};
  $('gmClr').onclick=()=>{gm.lines=[];gmSave({lines:[]});gmDraw();w.querySelector('.rmore').click()};
  $('gmPortIn').onchange=e=>{const p=Math.round(+e.target.value);if(!(p>0&&p<65536)){e.target.value=gmPort();return}gmSave({port:p});gmConnect(true)};
  const size=d=>{gm.fs=Math.max(16,Math.min(48,gm.fs+d));$('gmL').style.setProperty('--gf',gm.fs+'px');gmSave({fs:gm.fs})};
  $('gmSm').onclick=()=>size(-2);$('gmLg').onclick=()=>size(2);
  // Anything you do on the page (a lookup, scrolling back) also shows you're still reading.
  const act=()=>{if(!gm)return;gm.last=Date.now();if(gm.idle){gm.idle=false;gmSay()}};
  ['pointerdown','wheel','keydown','touchstart'].forEach(t=>w.addEventListener(t,act,{passive:true}));w.addEventListener('mousemove',e=>{if(e.shiftKey)act()},{passive:true});
  $('gmS').addEventListener('scroll',()=>{const s=$('gmS');gm.pin=s.scrollHeight-s.scrollTop-s.clientHeight<40},{passive:true});gm.pin=true;
  gm.kd=e=>{if(!gm||document.querySelector('.lscrim')||/^(INPUT|SELECT|TEXTAREA)$/.test((e.target||{}).tagName||''))return;if(e.key==='Escape'){e.preventDefault();gmClose()}};
  document.addEventListener('keydown',gm.kd);
  gm.tick=setInterval(gmTick,1000);
  gmDraw();gmSay();gmConnect()}

// The app may start after this page, or close and open again, so keep trying quietly.
function gmConnect(again){if(!gm)return;clearTimeout(gm.retry);if(gm.ws){gm.ws.onclose=gm.ws.onerror=gm.ws.onmessage=null;try{gm.ws.close()}catch(e){}gm.ws=null;gm.up=false}
  let ws;try{ws=new WebSocket('ws://localhost:'+gmPort())}catch(e){gm.retry=setTimeout(gmConnect,3000);return}gm.ws=ws;
  ws.onopen=()=>{if(!gm||gm.ws!==ws)return;gm.up=true;gmStatus()};
  ws.onmessage=e=>{if(!gm||gm.ws!==ws)return;if(typeof e.data==='string')gmLine(e.data);else if(e.data&&e.data.text)e.data.text().then(gmLine)};
  ws.onclose=()=>{if(!gm||gm.ws!==ws)return;gm.ws=null;const was=gm.up;gm.up=false;gmStatus();gm.retry=setTimeout(gmConnect,was?1000:3000)};
  gmStatus()}
function gmLine(raw){if(!gm)return;const t=gmClean(raw);if(!t||t===gm.lines[gm.lines.length-1])return;gm.lines.push(t);if(gm.lines.length>GMAX)gm.lines.splice(0,gm.lines.length-GMAX);
  gmSave({lines:gm.lines});gm.last=Date.now();gm.idle=false;if(!gm.any){gm.any=true;gm.held=false}gmDraw();gmSay()}

// Lines, oldest at the top and the newest one larger at the bottom, in view unless you've scrolled back to read.
function gmDraw(){if(!gm)return;const L=$('gmL'),s=$('gmS');L.innerHTML=gm.lines.map((t,i)=>`<p class="gml tslook${i===gm.lines.length-1?' new':''}" lang="ja">${esc(t)}</p>`).join('');
  gmStatus();if(gm.pin!==false)s.scrollTop=s.scrollHeight}
// Before any text: what to do, once. After: one quiet line about the connection, only when it's lost.
function gmStatus(){if(!gm)return;const H=$('gmH'),S=$('gmSt'),has=gm.lines.length>0;
  H.hidden=has;if(!has)H.innerHTML=gm.up?`<p class="gmbig">Ready for game text</p><p>Press <b>Alt+S</b> in YomiNinja to read the screen, then click a line in the game.</p>`
    :`<p class="gmbig">Game text shows here</p><ol><li><a href="${YNURL}" target="_blank" rel="noopener">Get YomiNinja</a>, a free app that reads text on your screen.</li><li>Open it with your game. Press <b>Alt+S</b> to read the screen.</li><li>Click a line in the game. It shows here, ready to look up.</li></ol><p class="mute small">If your browser asks to reach apps on this device, choose Allow.</p>`;
  S.textContent=has&&!gm.up?'Waiting for YomiNinja. New lines show once it is open.':'';S.hidden=!S.textContent}
function gmTick(){if(!gm)return;const lg=gm.lg;if(!gm.any||gm.held)return gmSay();
  if(Date.now()-gm.last>GIDLE*1000){if(!gm.idle){gm.idle=true;lg.sec=Math.max(lg.done,lg.sec-(GIDLE-GKEEP));gmSay()}return}
  lg.sec++;if(lg.sec-lg.done>=60+GIDLE)gmCommit(false);gmSay()}
// Whole minutes go to Reading as they build up, holding back the last few so time you were away can still come off.
function gmCommit(final){const lg=gm.lg,left=lg.sec-lg.done-(final?0:GIDLE),m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;lg.done+=m*60;
  ssLog(2,m,{t:lg.name,src:'Game',link:lg.link});refresh()}
function gmSay(){if(!gm)return;$('gmT').textContent=gm.title;recPill($('gmRec'),{sec:gm.lg.sec,on:gm.any&&!gm.held&&!gm.idle,verb:'reading',to:'Reading',off:!gm.any?'Waiting for text':gm.held?'Paused':'Paused, you seemed away'});
  // Until a line comes there's nothing to pause or resume.
  const r=$('gmRec'),k=r.querySelector('.rrk');if(k)k.hidden=!gm.any;if(!gm.any)r.setAttribute('aria-label','Waiting for text. Time starts with the first line')}
function gmClose(){if(!gm)return;clearInterval(gm.tick);clearTimeout(gm.retry);document.removeEventListener('keydown',gm.kd);
  if(gm.ws){gm.ws.onclose=null;try{gm.ws.close()}catch(e){}}gmCommit(true);
  const lg=gm.lg,sm=Math.round(lg.done/60),sd=key(today());if(typeof dClose==='function')dClose();gm.w.remove();gm=null;
  savedNote({m:sm,cat:2,to:lg.link||'',from:lg.link?'':'game text',undo:()=>ssBack(sd,2,sm,lg.link)})}
if($('gmGo'))$('gmGo').onclick=gmOpen;

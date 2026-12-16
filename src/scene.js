
// ---- Video player: a video file (or a YouTube video) with Japanese subtitles you can tap to look words up ----
// Scene loop is an optional mode inside it: one short scene worked through the listening guide's steps.
// Pick a scene (about 2 minutes), watch it with no subtitles, with Japanese subtitles, line by line saying each line aloud,
// with no subtitles again, then the whole episode with no subtitles. Time counts toward Listening while it plays.
const SCP=STORE+'-scene',SCLEN=[60,120,180];
const SCST=[['Pick a scene','場面'],['No subtitles','字幕なし'],['Japanese subtitles','日本語字幕'],['Line by line','一文ずつ'],['No subtitles again','もう一度'],['Whole episode','全部']];
const scAll=()=>{try{return JSON.parse(localStorage.getItem(SCP)||'{}')}catch(e){return{}}};
function scStore(k,o){const a=scAll();a[k]=Object.assign(a[k]||{},o,{at:Date.now()});const ks=Object.keys(a).filter(z=>z!=='_');
  if(ks.length>60)ks.sort((p,q)=>a[p].at-a[q].at).slice(0,ks.length-60).forEach(z=>delete a[z]);try{localStorage.setItem(SCP,JSON.stringify(a))}catch(e){}}
const scClock=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
let sc=null;

// Opening: from the YouTube player (at the point it was playing) or from a video file on this device.
function scFromYt(){if(!yt)return;let t=0,v='';try{t=yt.p.getCurrentTime()||0;v=ytVid()}catch(e){}
  if(!v){banner('Play a video first, then tap Scene.',true);return}const name=yt.lg.name||yt.name||'YouTube video',add=yt.add,link=yt.lg.link;ytClose(true);scOpen({kind:'y',v,t,name,add,link})}
function scFile(f){if(!f)return;if(f.type&&!/^video\//.test(f.type)&&!/\.(mkv|mp4|m4v|webm|mov)$/i.test(f.name)){banner('Pick a video file, like an MP4, MKV or WebM.',true);return}
  scOpen({kind:'f',file:f,name:f.name.replace(/\.[^.]+$/,'')})}
// A video file of the student's own counts toward the title in Now that its file name contains (葬送のフリーレン 03.mkv
// counts toward 葬送のフリーレン). One that's on hold or dropped goes back to Now. A file name is no title, so none is added.
function scNowHit(o){if(o.kind!=='f'||!o.name)return null;const k=lnowKey(o.name),has=b=>{const q=lnowKey(b.t);return q.length>1&&k.includes(q)};
  const b=st.bc.filter(b=>!b.st).find(has)||st.bc.find(b=>b.st&&has(b));if(b&&b.st){delete b.st;refresh()}return b||null}
function scOpen(o){if(sc)scClose();if(typeof ytClose==='function')ytClose();
  const k=o.kind==='y'?'y:'+o.v:'f:'+o.file.name+'|'+o.file.size,saved=scAll()[k]||{},lg=lgNew(o.name,o.link||(st.bc.find(b=>!b.st&&o.add&&b.t===o.add)||scNowHit(o)||{}).t);lg.vid=true;lg.src='Video player';
  const w=document.createElement('div');w.id='scw';w.setAttribute('role','dialog');w.setAttribute('aria-label','Video player');
  w.innerHTML=`<div class="rbar"><span class="rsess"><button type="button" class="rrec" id="scRec"></button><button type="button" class="prim" id="scX" aria-label="Save your watching time and close the player">Save</button><select id="scLink" aria-label="Count watching time toward">${lgOpts(lg,o.add,'YouTube')}</select></span><b class="rttl">${esc(o.name)}</b></div>
    <div class="ytbox scbox"><div class="ytfr" id="scFr">${o.kind==='y'?'<div id="scP"></div>':'<video id="scV" playsinline controls preload="auto"></video>'}</div>
    <div id="scSub" class="ytsub tslook" lang="ja" hidden></div><div id="scC"></div></div>`;
  document.body.append(w);
  const sub=o.kind==='y'?subAll()[o.v]:subAll()[k];
  sc={o,k,w,lg,kind:o.kind,step:0,len:saved.len||120,off:saved.off||0,cues:sub?sub.cues:null,subName:sub?sub.name:'',done:saved.done||[],
    s:null,e:null,mode:null,stopAt:null,li:0,shown:-1,ready:false,title:o.name};sc.step=-1;
  // Pick up an unfinished scene, or start where the last finished one ended, or where the video was.
  const cur=saved.cur;if(cur&&cur.s!=null){sc.s=cur.s;sc.e=cur.e;sc.resume=cur.step||0}if(o.t>1)sc.at=o.t;else if(!sc.resume&&sc.done.length)sc.at=sc.done[sc.done.length-1][1];
  $('scX').onclick=scClose;$('scLink').onchange=e=>lgPick(lg,e.target,o.add,'YouTube');
  sc.tick=setInterval(scPoll,100);sc.sec=setInterval(()=>{let pos=null,rate=1;try{if(scPlaying()){pos=scT();rate=(sc.kind==='y'?sc.p.getPlaybackRate():sc.p.playbackRate)||1}}catch(e){}lgTick(lg,pos,rate);scRecSay()},1000);$('scRec').onclick=()=>{if(!sc||!sc.ready)return;if(scPlaying())scPause();else scPlay();scBtn();scRecSay()};
  sc.kd=e=>{if(!sc||document.querySelector('.lscrim')||/^(INPUT|SELECT|TEXTAREA)$/.test((e.target||{}).tagName||''))return;
    if(e.key==='Escape'){e.preventDefault();scClose()}else if(e.key===' '&&e.target.tagName!=='BUTTON'){const b=w.querySelector('#scC .scmain');if(b){e.preventDefault();b.click()}else if(sc.step<0&&e.target.tagName!=='VIDEO'&&sc.ready){e.preventDefault();scPlaying()?scPause():scPlay()}}
    else if(sc.step===3&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();scLine(e.key==='ArrowRight'?1:-1)}};
  document.addEventListener('keydown',sc.kd);
  if(o.kind==='f')scVideo();else scYt();
  scDraw()}
// The timer pill at the top: the same one every reader and player has.
function scRecSay(){if(sc)recPill($('scRec'),{sec:sc.lg.sec,on:sc.lg.on,verb:'watching',to:'Listening'})}
function scClose(){if(!sc)return;clearInterval(sc.tick);clearInterval(sc.sec);document.removeEventListener('keydown',sc.kd);lgCommit(sc.lg,true);const lg=sc.lg,sm=Math.round(lg.done/60),sd=key(today());
  try{if(sc.kind==='y')sc.p&&sc.p.destroy();else{sc.p.pause();sc.p.removeAttribute('src');sc.p.load()}}catch(e){}if(sc.url)URL.revokeObjectURL(sc.url);
  if(typeof dClose==='function')dClose();sc.w.remove();sc=null;savedNote({m:sm,cat:lg.cat||1,to:lg.link||'',from:lg.link?'':lg.name||'',undo:()=>ssBack(sd,lg.cat||1,sm,lg.link)})}

// The two players behind one set of calls.
function scVideo(){const v=$('scV');sc.p=v;sc.url=URL.createObjectURL(sc.o.file);v.src=sc.url;
  v.onloadedmetadata=()=>{if(!sc)return;sc.ready=true;const a=sc.at||sc.s;if(a)v.currentTime=Math.min(a,v.duration||a);scDraw()};
  v.onplay=()=>{sc.lg.on=true;scBtn()};v.onpause=()=>{sc.lg.on=false;lgCommit(sc.lg,false);scBtn()};v.onended=()=>{sc.lg.on=false;scBtn()};
  v.onerror=()=>{const n=$('scMsg');if(n)n.textContent="This browser can't play that file. MP4 (H.264) plays almost everywhere. Some MKV files only play in Chrome or Edge."}}
async function scYt(){try{const YT=await ytLoad();if(!sc||sc.kind!=='y')return;const w=sc.w;
    sc.p=new YT.Player('scP',{width:'100%',height:'100%',videoId:sc.o.v,playerVars:{rel:0,playsinline:1,hl:'ja',cc_lang_pref:'ja',cc_load_policy:0,start:Math.floor(sc.at||sc.s||0)},
      events:{onReady:()=>{if(!sc||sc.w!==w)return;sc.ready=true;scCaps(false);scDraw()},onStateChange:e=>{if(!sc||sc.w!==w)return;sc.lg.on=e.data===1;if(e.data===2||e.data===0)lgCommit(sc.lg,false);
        if(e.data===1&&sc.capOn!==undefined)scCaps(sc.capOn);scBtn()},
        onError:()=>{const n=$('scMsg');if(n)n.textContent="YouTube can't play this video here. The owner may have turned off playing on other sites."}}})}
  catch(e){const n=$('scMsg');if(n)n.textContent="The YouTube player didn't load. Check your connection and try again."}}
const scT=()=>{try{return sc.kind==='y'?sc.p.getCurrentTime()||0:sc.p.currentTime||0}catch(e){return 0}};
const scDur=()=>{try{return sc.kind==='y'?sc.p.getDuration()||0:sc.p.duration||0}catch(e){return 0}};
const scPlaying=()=>{try{return sc.kind==='y'?sc.p.getPlayerState()===1:!sc.p.paused&&!sc.p.ended}catch(e){return false}};
function scSeek(t){try{if(sc.kind==='y')sc.p.seekTo(Math.max(0,t),true);else sc.p.currentTime=Math.max(0,t)}catch(e){}}
function scPlay(){try{if(sc.kind==='y')sc.p.playVideo();else{const r=sc.p.play();r&&r.catch&&r.catch(()=>{})}}catch(e){}}
function scPause(){try{if(sc.kind==='y')sc.p.pauseVideo();else sc.p.pause()}catch(e){}}
// YouTube's own captions stand in for Japanese subtitles when there's no subtitle file.
function scCaps(on){if(!sc||sc.kind!=='y'||!sc.p)return;sc.capOn=on&&!sc.cues;try{if(sc.capOn){sc.p.loadModule('captions');sc.p.setOption('captions','track',{languageCode:'ja'})}else sc.p.unloadModule('captions')}catch(e){}}

// Subtitle lines, with the timing nudge applied.
function scCue(t){const c=sc.cues;if(!c)return -1;let i=-1;for(let k=0;k<c.length;k++){if(c[k].s+sc.off>t)break;if(t<c[k].e+sc.off)i=k}return i}
function scLines(){if(sc.s==null)return[];if(sc.cues){const L=sc.cues.filter(c=>c.e+sc.off>sc.s+.3&&c.s+sc.off<sc.e-.3).map(c=>({s:c.s+sc.off,e:c.e+sc.off,t:c.t}));if(L.length)return L}
  const out=[];for(let t=sc.s;t<sc.e-.5;t+=5)out.push({s:t,e:Math.min(sc.e,t+5),t:''});return out}
function scSetStart(t){const c=sc.cues;let s=t;if(c){const i=c.findIndex(x=>x.e+sc.off>t);if(i>=0&&c[i].s+sc.off<t+4)s=c[i].s+sc.off-.3}
  s=Math.max(0,s);let e=s+sc.len;if(c){const j=c.findIndex(x=>x.s+sc.off<e&&x.e+sc.off>e);if(j>=0&&c[j].e+sc.off-e<15)e=c[j].e+sc.off+.3}
  const d=scDur();if(d&&e>d)e=d;sc.s=s;sc.e=e;sc.resume=0;scStore(sc.k,{cur:{s,e,step:0}})}

// Play the scene (it stops at the end and goes back to the start), one line, or the whole video.
function scRun(mode){if(sc.s==null&&mode!=='free')return;if(scPlaying()&&sc.mode===mode&&mode!=='line'){scPause();return}
  sc.mode=mode;if(mode==='scene'){const t=scT();if(t<sc.s-.5||t>=sc.e-.3)scSeek(sc.s);sc.stopAt=sc.e}
  else if(mode==='line'){const L=scLines()[sc.li];if(!L)return;scSeek(L.s-.15);sc.stopAt=L.e+.25}
  else if(mode==='free'){if(sc.step===5&&!sc.whole){sc.whole=1;scSeek(0)}sc.stopAt=null}
  scPlay();scBtn()}
function scPoll(){if(!sc||!sc.ready)return;const t=scT(),on=scPlaying();
  if(on&&sc.stopAt!=null&&t>=sc.stopAt-.05){scPause();if(sc.mode==='scene')scSeek(sc.s);sc.stopAt=null;sc.mode=null;scBtn()}
  // Subtitles show when just playing the video, and in the Scene loop steps that use them: the scene with subtitles, and line by line.
  // Between lines the last one stays, dimmed, so it can still be tapped.
  const el=$('scSub');if(!el)return;let txt='',old=false;const use=!!sc.cues&&(sc.step<0||sc.step===2||sc.step===3);el.hidden=!use;
  if((sc.step===2||sc.step<0)&&sc.cues){const i=scCue(t);if(i>=0){txt=sc.cues[i].t;sc.last=i}else{old=true;txt=sc.last!=null&&sc.cues[sc.last]?sc.cues[sc.last].t:''}}
  else if(sc.step===3){const L=scLines()[sc.li];txt=L?L.t:''}
  el.classList.toggle('old',old);
  if(txt!==el.textContent){el.textContent=txt;if(txt&&typeof mnScan==='function'){MN.q=MN.q.then(()=>{mnClear()});mnScan(el,true,sc.title)}}
  if(sc.step===0){const r=$('scNow');if(r)r.textContent=scClock(t)}}
function scBtn(){if(!sc)return;scRecSay();const on=scPlaying();sc.w.querySelectorAll('[data-run]').forEach(b=>{const m=b.dataset.run,me=on&&(sc.mode===m||m==='free'&&!sc.mode);
  b.textContent=me&&m!=='line'?'Pause':b.dataset.l})}

// One step on screen at a time.
function scGo(n){scPause();sc.mode=null;sc.stopAt=null;sc.step=n;sc.whole=0;sc.last=null;if(n===3)sc.li=Math.min(sc.li,Math.max(0,scLines().length-1));
  if(n>=1&&n<=4){scSeek(sc.s);scStore(sc.k,{cur:{s:sc.s,e:sc.e,step:n}})}scCaps(n<0||n===2||n===3);$('scSub').textContent='';scDraw()}
function scDraw(){if(!sc)return;const c=$('scC'),n=sc.step,[en,ja]=SCST[Math.max(0,n)],dots=SCST.slice(1).map((_,i)=>`<i class="${i+1<n?'did':i+1===n?'now':''}"></i>`).join('');
  const head=n>0?`<div class="schd"><span class="scdots" aria-hidden="true">${dots}</span><span class="mute small">Scene loop · Step ${n} of 5</span><button type="button" class="linkb scout" id="scOut">Leave Scene loop</button></div>`:'';
  const play=(l,m)=>`<button type="button" class="prim scmain" data-run="${m}" data-l="${l}">${l}</button>`;
  const span=sc.s!=null?`${scClock(sc.s)} to ${scClock(sc.e)}`:'';let body='',nav='';
  const subs=sc.cues?`${esc(sc.subName)} · ${sc.cues.length} lines`:sc.kind==='y'?"YouTube's Japanese captions, if the video has them":'None yet',subF=`<label class="btnl scsubl">${sc.cues?'Change':'Add a file'}<input type="file" id="scSubF" accept=".srt,.vtt,.ass,.ssa" hidden></label>`;
  if(n<0)body=`${sc.cues?'<p>Tap a word in the subtitles to look it up.</p>':''}<p class="mute small">Japanese subtitles: ${subs}. ${subF}</p>
      <div class="scrow"><button type="button" id="scLoop">Scene loop</button><span class="mute small">Optional: work through one 2-minute scene in 5 steps.</span></div>
      ${sc.cues?`<details class="scsync"><summary class="mute small">Subtitles out of time?</summary><div class="scrow"><button type="button" data-off="-0.5">−0.5 s</button><span id="scOff">${(sc.off>0?'+':'')+sc.off.toFixed(1)} s</span><button type="button" data-off="0.5">+0.5 s</button></div></details>`:''}`;
  else if(n===0){
    body=`<p>Play the video and tap <b>Start here</b> where you want the scene to begin.</p>
      <div class="scrow"><button type="button" class="prim" id="scStart">Start here</button><span class="mute small">at <span id="scNow">${scClock(scT())}</span></span></div>
      <div class="lseg sclen" role="tablist" aria-label="Scene length">${SCLEN.map(x=>`<button type="button" data-len="${x}" aria-selected="${sc.len===x}">${x/60} min</button>`).join('')}</div>
      ${span?`<p class="scspan">Scene: <b>${span}</b> <button type="button" class="linkb" id="scSee">Watch from there</button></p>`:''}
      <p class="mute small">Japanese subtitles: ${subs}. <label class="btnl scsubl">${sc.cues?'Change':'Add a file'}<input type="file" id="scSubF" accept=".srt,.vtt,.ass,.ssa" hidden></label></p>
      ${sc.done.length?`<p class="mute small">Scenes done in this video: ${sc.done.length}</p>`:''}`;
    nav=`<button type="button" id="scOut">Leave Scene loop</button>${sc.resume&&span?`<button type="button" id="scRes">Back to step ${sc.resume}</button>`:''}<button type="button" class="prim" id="scNext"${span?'':' disabled'}>Next</button>`}
  else if(n===1)body=`<p>Watch the scene with no subtitles. Guess what's happening and what people are saying.</p><div class="scrow">${play('Play scene','scene')}</div>`;
  else if(n===2)body=`<p>Watch it again with Japanese subtitles. Tap a word you don't know to look it up.</p><div class="scrow">${play('Play scene','scene')}</div>
    ${sc.cues?`<details class="scsync"><summary class="mute small">Subtitles out of time?</summary><div class="scrow"><button type="button" data-off="-0.5">−0.5 s</button><span id="scOff">${(sc.off>0?'+':'')+sc.off.toFixed(1)} s</span><button type="button" data-off="0.5">+0.5 s</button></div></details>`:''}`;
  else if(n===3){const L=scLines(),i=Math.min(sc.li,L.length-1),word=sc.cues&&L.length&&L[0].t?'Line':'Part';
    body=`<p>Play one line at a time and say it out loud after it. If a line has one new word, tap the word and press + Add to save it with the line.</p>
      ${word==='Part'?'<p class="mute small">With no subtitle file, the scene plays in 5-second parts.</p>':''}
      <div class="scrow scline"><button type="button" id="scPrev" aria-label="Back one ${word.toLowerCase()}"${i<=0?' disabled':''}>‹ Back</button>${play('Play '+word.toLowerCase(),'line')}<button type="button" id="scNxl" aria-label="Next ${word.toLowerCase()}"${i>=L.length-1?' disabled':''}>Next ›</button></div>
      <p class="mute small" id="scCount">${word} ${i+1} of ${L.length}</p>`}
  else if(n===4)body=`<p>Watch it once more with no subtitles. Notice what you catch now that you missed the first time.</p><div class="scrow">${play('Play scene','scene')}</div>`;
  else if(n===5)body=`<p>Now watch the whole episode with no subtitles. Tap Done when you finish, or any time you want to stop.</p><div class="scrow">${play('Play from the start','free')}</div>`;
  if(n>0)nav=`<button type="button" id="scBack">Back</button><button type="button" class="prim" id="scNext">${n===5?'Done':'Next'}</button>`;
  c.innerHTML=`${head}${n<0?'':`<h3 class="sch">${n?'':'Scene loop · '}${en} <span class="jp">${ja}</span></h3>`}${body}<p class="mute small" id="scMsg" role="status">${sc.ready?'':'Loading the video…'}</p>${nav?`<div class="scnav">${nav}</div>`:''}`;
  scWire();scBtn()}
function scWire(){const c=$('scC');
  c.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.run){if(b.dataset.run==='line'){sc.mode=null;scRun('line')}else scRun(b.dataset.run);return}
    if(b.dataset.len){sc.len=+b.dataset.len;scStore(sc.k,{len:sc.len});if(sc.s!=null)scSetStart(sc.s);scDraw();return}
    if(b.dataset.off){sc.off=Math.round((sc.off+ +b.dataset.off)*10)/10;scStore(sc.k,{off:sc.off});$('scOff').textContent=(sc.off>0?'+':'')+sc.off.toFixed(1)+' s';return}
    switch(b.id){
      case'scStart':if(!sc.ready)return;scSetStart(scT());scPause();scDraw();break;
      case'scSee':scSeek(sc.s);scPlay();break;
      case'scRes':scGo(sc.resume);break;
      case'scNext':if(sc.step===5)scDone();else scGo(sc.step+1);break;
      case'scBack':scGo(sc.step-1);break;
      case'scLoop':scGo(0);break;case'scOut':scGo(-1);break;
      case'scPrev':scLine(-1);break;case'scNxl':scLine(1);break}};
  const f=$('scSubF');if(f)f.onchange=async()=>{const file=f.files[0];f.value='';if(!file||!sc)return;let cues=[];try{cues=subParse(await file.text())}catch(e){}
    if(!cues.length){banner("That file has no subtitle lines Tsumiage can read. Use an .srt, .vtt or .ass file.",true);return}
    sc.cues=cues;sc.subName=file.name;subSave(sc.kind==='y'?sc.o.v:sc.k,{name:file.name,cues});if(sc.s!=null)scSetStart(sc.s);scCaps(false);scDraw()}}
function scLine(d){const L=scLines(),i=Math.max(0,Math.min(L.length-1,sc.li+d));if(i===sc.li&&d)return;sc.li=i;scDraw();scRun('line')}
function scDone(){scPause();const a=sc.done.concat([[Math.round(sc.s),Math.round(sc.e)]]).slice(-200);sc.done=a;const next=sc.e;
  scStore(sc.k,{done:a,cur:null});const all=scAll();scStore('_',{n:((all._||{}).n||0)+1});lgCommit(sc.lg,false);
  sc.step=0;sc.s=null;sc.e=null;sc.resume=0;sc.li=0;scCaps(false);$('scSub').textContent='';scSeek(next);scDraw();
  const m=$('scMsg');if(m)m.textContent=`Scene done. The next one starts at ${scClock(next)}. Tap Start here, or close the player to stop.`}
if($('scF'))$('scF').onchange=e=>{const f=e.target.files[0];e.target.value='';scFile(f)};

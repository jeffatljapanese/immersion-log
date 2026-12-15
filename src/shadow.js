// ---------- Shadowing: listen, say it the same way, then hear the original and your take back to back ----------
// Speaking stage 1 shadows words from the student's cards, read by the device's Japanese voice. Stage 2 shadows short Tatoeba
// sentences recorded by people (CC BY 2.0 FR, each recording credited to its speaker). Recordings are kept in memory on this
// device only and are gone when the screen closes. Time spent here counts toward Listening.
const SHP=STORE+'-shadow',SHTAT='https://api.tatoeba.org/v1/sentences?lang=jpn&has_audio=yes&include=audios&is_unapproved=no&trans:lang=eng&showtrans:lang=eng';
const shPref=()=>{let o={};try{o=JSON.parse(localStorage.getItem(SHP)||'{}')}catch(e){}return Object.assign({slow:0,along:0,lv:'5'},o)};
const shPrefSet=o=>{try{localStorage.setItem(SHP,JSON.stringify(Object.assign(shPref(),o)))}catch(e){}};
let sh=null;
async function shGet(u){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
function shTb(s){const t=String(s&&s.text||'').trim(),au=(s&&s.audios||[])[0],tr=[].concat(...((s&&s.translations)||[]).map(z=>Array.isArray(z)?z:[z])).find(z=>z&&z.lang==='eng');
  return t&&au&&au.download_url?{j:t,en:tr?tr.text:'',au:au.download_url,by:au.author||'',id:s.id}:null}
const shShuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// Lists. Words: cards you have studied, most recent first, mixed a little; with no cards yet, words from the kana lists.
function shWords(){const cs=sLive().filter(c=>c.t!=='k'&&c.sus!==1&&c.sus!==3&&(c.r||c.w)),done=cs.filter(c=>c.q.reps>0||c.sus===2).sort((a,b)=>(b.q.last||0)-(a.q.last||0));
  let pick=shShuf(done.slice(0,40)).slice(0,10);if(pick.length<10)pick=pick.concat(cs.filter(c=>!pick.includes(c)&&!done.includes(c)).sort((a,b)=>a.a-b.a).slice(0,10-pick.length));
  if(pick.length)return{items:pick.map(c=>({j:c.w,r:c.r&&c.r!==c.w?c.r:'',say:c.r||c.w,en:c.m})),note:''};
  const kw=Object.entries(KWROW).filter(([k])=>k===k.toLowerCase()).flatMap(([,a])=>a).filter(w=>w.j);
  return{items:shShuf(kw).slice(0,10).map(w=>({j:w.k,r:w.j,say:w.k,en:w.m})),note:'You have no word cards yet, so these come from the kana word lists.'}}
// Sentences: short ones graded by their kanji (N5, N4), or ones that use words from your cards.
async function shSents(lv){const got=[];
  if(lv==='mine'){const ws=shShuf(sLive().filter(c=>c.t!=='k'&&c.sus!==1&&c.sus!==3&&c.q.reps>0)).slice(0,30);if(!ws.length)return{items:[],note:'Review some word cards first. Then this finds sentences that use them.'};
    for(let i=0;i<ws.length&&got.length<10;i+=5)await Promise.all(ws.slice(i,i+5).map(async c=>{try{const j=await shGet(SHTAT+'&sort=random&limit=20&q='+encodeURIComponent(c.w));
      const s=(j.data||[]).map(shTb).filter(x=>x&&[...x.j].length<=40&&x.j.includes(c.w)).sort((a,b)=>a.j.length-b.j.length)[0];
      if(s&&got.length<10&&!got.some(g=>g.j===s.j))got.push(Object.assign(s,{f:c.w}))}catch(e){}}));
    return{items:got,note:got.length?'':'Tatoeba has no recorded sentences with your words yet. Try N5 or N4.'}}
  const fit=t=>{const k=kjLevel(t),n=[...t].length;return lv==='5'?k===5&&n<=22:k>=4&&n<=32};
  for(let k=0;k<5&&got.length<10;k++){const j=await shGet(SHTAT+'&sort=random&limit=100');
    for(const s of j.data||[]){const x=shTb(s);if(x&&got.length<10&&fit(x.j)&&!got.some(g=>g.j===x.j))got.push(x)}}
  return{items:got,note:''}}

// The screen.
function shOpen(o){if(sh)shClose();const el=document.createElement('div');el.className='srv shv';el.setAttribute('role','dialog');el.setAttribute('aria-label','Shadowing');
  el.innerHTML=`<div class="srvbar"><button type="button" class="srvx" aria-label="Close shadowing">×</button><span class="srvn" id="shN"></span><span class="srvt" id="shT">0:00</span></div>
    <div class="srvc" id="shC"></div>
    <div class="srvf shf"><div class="shbtns"><button type="button" id="shL">▶ Listen</button><button type="button" class="prim" id="shR">● Record</button><button type="button" id="shP" disabled>▶ Compare</button></div>
      <div class="shopts"><button type="button" class="shnav" id="shB" aria-label="Back">‹</button><label><input type="checkbox" id="shSlow"> Slow</label><label><input type="checkbox" id="shAlong"> Speak along</label><button type="button" class="shnav" id="shF" aria-label="Next">›</button></div></div>`;
  document.body.append(el);
  sh=Object.assign({el,kind:'w',items:[],i:0,takes:[],done:new Set(),ms:0,cm:0,last:Date.now(),tok:0,ma:new Audio(),ya:new Audio(),one:false,note:''},o);
  const p=shPref();$('shSlow').checked=!!p.slow;$('shAlong').checked=!!p.along;
  $('shSlow').onchange=e=>shPrefSet({slow:e.target.checked?1:0});$('shAlong').onchange=e=>{shPrefSet({along:e.target.checked?1:0});shMsg()};
  el.querySelector('.srvx').onclick=shClose;$('shL').onclick=()=>{const was=sh.playing==='m';shStopAll();if(was)shUi();else shListen()};$('shR').onclick=shRec;$('shP').onclick=()=>{if(sh.playing){shStopAll();shUi();return}shStopAll();shCompare()};
  $('shB').onclick=()=>shMove(-1);$('shF').onclick=()=>shMove(1);
  el.addEventListener('pointerdown',()=>{if(sh)sh.last=Date.now()});
  sh.kd=e=>{if(!sh||document.querySelector('.lscrim'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();shClose()}else if(e.key==='ArrowRight')shMove(1);else if(e.key==='ArrowLeft')shMove(-1)};
  document.addEventListener('keydown',sh.kd,true);
  sh.tick=setInterval(()=>{if(!sh)return;const now=Date.now();if(document.visibilityState==='visible'&&(now-sh.last<90e3||sh.rec||sh.playing)){sh.ms+=1000;if(sh.ms-sh.cm*6e4>=12e4)shCommit(false)}
    const s=Math.floor(sh.ms/1000);$('shT').textContent=Math.floor(s/60)+':'+pad(s%60)},1000);
  if(sh.items.length)shDraw();else shLoad()}
// Minutes go to Listening, a whole minute at a time while the screen is open and in use.
function shCommit(final){if(!sh)return;const left=sh.ms-sh.cm*6e4,m=Math.floor(left/6e4)+(final&&left%6e4>=3e4?1:0);if(m<1)return;sh.cm+=m;
  const d=key(today());let r=st.days.find(x=>x[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}r[2]=(r[2]||0)+m;refresh()}
function shClose(){if(!sh)return;shStopAll();shCommit(true);clearInterval(sh.tick);document.removeEventListener('keydown',sh.kd,true);sh.takes.forEach(u=>u&&URL.revokeObjectURL(u));
  const n=sh.done.size,el=sh.el;sh=null;el.remove();if(n)banner(`You shadowed ${n} ${n===1?'item':'items'}.`)}
async function shLoad(){const tok=++sh.tok;sh.items=[];sh.takes=[];sh.i=0;sh.done=new Set();sh.note='';
  if(sh.kind==='w'){Object.assign(sh,shWords());shDraw();return}
  $('shN').textContent='Sentences';$('shC').innerHTML=shLv()+'<p class="mute">Getting sentences…</p>';shWire();shUi();
  try{const r=await shSents(shPref().lv);if(!sh||tok!==sh.tok)return;sh.items=r.items;sh.note=r.note}
  catch(e){if(!sh||tok!==sh.tok)return;sh.note="Tatoeba didn't answer. Check your connection and try again."}
  shDraw()}
const shLv=()=>{const lv=shPref().lv;return `<div class="lseg shlv" role="tablist" aria-label="Sentence level">${[['5','N5'],['4','N4'],['mine','Your words']].map(([v,t])=>`<button type="button" data-lv="${v}" aria-selected="${lv===v}">${t}</button>`).join('')}</div>`};
function shWire(){const c=$('shC');c.onclick=e=>{const b=e.target.closest('[data-lv]');if(b){shPrefSet({lv:b.dataset.lv});shStopAll();shLoad();return}
  const en=e.target.closest('.tbe');if(en){en.classList.toggle('on');return}
  if(e.target.closest('[data-shmore]')){shStopAll();shLoad();return}if(e.target.closest('[data-shend]'))shClose()}}
function shDraw(){if(!sh)return;const c=$('shC'),lv=sh.kind==='s'&&!sh.one?shLv():'';shWire();
  if(!sh.items.length){$('shN').textContent=sh.kind==='s'?'Sentences':'Words';c.innerHTML=lv+`<p class="mute">${esc(sh.note||'Nothing to shadow here yet.')}</p>`+(sh.kind==='s'&&sh.note&&/answer/.test(sh.note)?'<button type="button" data-shmore>Try again</button>':'');shUi();return}
  if(sh.i>=sh.items.length){$('shN').textContent='Done';const n=sh.done.size;
    c.innerHTML=lv+`<div class="srvdone"><b>${n?`You shadowed ${n} of ${sh.items.length}`:'End of the list'}</b><p class="mute">Shadowing works best a few minutes at a time, every day.</p>
      <div class="srsrow" style="justify-content:center"><button type="button" class="prim" data-shmore>${sh.kind==='s'?'More sentences':'More words'}</button><button type="button" data-shend>Close</button></div></div>`;shUi();return}
  const it=sh.items[sh.i];$('shN').textContent=(sh.one?'':`${sh.i+1} / ${sh.items.length} · `)+(sh.kind==='s'?'Sentences':'Words');
  const big=sh.kind==='s'?`<div class="srvs shs" lang="ja">${it.f?sHl(it.j,it.f,it.f):esc(it.j)}</div>`:`<div class="srvw" lang="ja">${esc(it.j)}</div>${it.r?`<div class="kjrd" lang="ja">${esc(it.r)}</div>`:''}`;
  const en=it.en?(sh.kind==='s'?`<div class="tbe" tabindex="0" title="Tap to show the English">${esc(it.en)}</div>`:`<div class="srvm">${esc(it.en)}</div>`):'';
  const cr=it.id?`<div class="mute small"><a href="https://tatoeba.org/en/sentences/show/${encodeURIComponent(it.id)}" target="_blank" rel="noopener">Tatoeba #${esc(String(it.id))}</a> · CC BY 2.0 FR${it.by?' · recorded by '+esc(it.by):''}</div>`:'';
  c.innerHTML=lv+(sh.note&&sh.i===0?`<p class="mute small">${esc(sh.note)}</p>`:'')+big+en+`<div class="shmeter" aria-hidden="true"><i id="shM"></i></div><p class="shmsg" id="shS" aria-live="polite"></p>`+cr;
  shMsg();shUi()}
function shMsg(t){const s=$('shS');if(!s)return;if(t){s.textContent=t;return}const it=sh.items[sh.i];
  s.textContent=sh.takes[sh.i]?'Compare plays the original, then you. Record again as often as you like.':shPref().along?'Record plays it while you say it along with the recording. Headphones help.':'Listen, then tap Record. It plays once more, then it\'s your turn.';
  if(it&&!it.au&&!shVoiceOk())s.textContent="This device has no Japanese voice, so words can't play here. Sentences use people's recordings and still work."}
function shUi(){if(!sh)return;const has=sh.i<sh.items.length&&sh.items.length>0,busy=!!(sh.rec||sh.wait);
  $('shL').disabled=!has||busy;$('shL').textContent=sh.playing==='m'?'■ Stop':'▶ Listen';const mt=$('shM');if(mt)mt.parentNode.classList.toggle('on',!!sh.rec);$('shR').disabled=!has||!!sh.wait;$('shR').textContent=sh.rec?'■ Stop':'● Record';$('shR').classList.toggle('shon',!!sh.rec);
  $('shP').disabled=!has||busy||!sh.takes[sh.i];$('shP').textContent=sh.playing==='cmp'?'■ Stop':'▶ Compare';
  $('shB').hidden=$('shF').hidden=sh.one;$('shB').disabled=sh.i<=0||busy;$('shF').disabled=!has||busy}
function shMove(d){if(!sh||sh.rec||sh.wait||sh.one)return;const n=Math.max(0,Math.min(sh.items.length,sh.i+d));if(n===sh.i)return;shStopAll();sh.i=n;shDraw()}

// Sound: the original (a recording, or the device's Japanese voice), the microphone, and your take.
const shVoiceOk=()=>{try{const vs=speechSynthesis.getVoices();return !vs.length||vs.some(v=>/^ja/i.test(v.lang))}catch(e){return false}};
function shModel(it){return new Promise(ok=>{if(!sh)return ok(0);const t0=Date.now(),slow=shPref().slow;let fin=0;
  const end=()=>{if(fin)return;fin=1;if(sh&&sh.stopM===stop)sh.stopM=null;ok((Date.now()-t0)/1000)};let stop=end;
  if(it.au){const a=sh.ma;a.onended=a.onerror=end;if(a.src!==it.au)a.src=it.au;try{a.currentTime=0}catch(e){}a.playbackRate=slow?.75:1;try{a.preservesPitch=true}catch(e){}
    stop=()=>{a.pause();end()};sh.stopM=stop;a.play().catch(end);return}
  if(!('speechSynthesis' in window)){banner("This browser can't play the word. Try Sentences instead.",true);return ok(0)}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(it.say?dSpeak(it.say):it.j),v=speechSynthesis.getVoices().find(x=>/^ja/i.test(x.lang));u.lang='ja-JP';if(v)u.voice=v;u.rate=slow?.6:.85;
  // Some browsers never fire the end event, so a timer ends it after a fair guess at the length.
  const cap=setTimeout(end,Math.max(2500,[...(it.say||it.j)].length*(slow?420:300)+1500));u.onend=u.onerror=()=>{clearTimeout(cap);end()};
  stop=()=>{clearTimeout(cap);speechSynthesis.cancel();end()};sh.stopM=stop;speechSynthesis.speak(u)})}
// Stops whatever is playing or recording. Anything waiting on it sees the change and lets go.
function shStopAll(){if(!sh)return;const f=sh.stopM;sh.stopM=null;sh.wait=false;sh.playing=null;try{sh.ya.pause()}catch(e){}
  if(sh.rec){sh.rec.drop=true;shRecEnd()}if(f)f()}
async function shListen(){if(!sh)return;const it=sh.items[sh.i];if(!it)return;sh.playing='m';shUi();await shModel(it);if(sh&&sh.playing==='m'){sh.playing=null;shUi()}}
async function shCompare(){if(!sh)return;const i=sh.i,it=sh.items[i],take=sh.takes[i];if(!it||!take)return;sh.playing='cmp';shUi();shMsg('The original…');
  await shModel(it);if(!sh||sh.playing!=='cmp'||sh.i!==i)return;await new Promise(r=>setTimeout(r,350));if(!sh||sh.playing!=='cmp')return;
  shMsg('…and you.');const a=sh.ya;a.src=take;await new Promise(r=>{a.onended=a.onerror=r;a.play().catch(r)});if(sh&&sh.playing==='cmp'){sh.playing=null;shUi();shMsg()}}
function shBeep(){try{const x=sh.ac,o=x.createOscillator(),g=x.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,x.currentTime);g.gain.exponentialRampToValueAtTime(.15,x.currentTime+.02);
  g.gain.exponentialRampToValueAtTime(.0001,x.currentTime+.14);o.connect(g).connect(x.destination);o.start();o.stop(x.currentTime+.16)}catch(e){}}
async function shRec(){if(!sh)return;if(sh.rec){shRecEnd();return}if(sh.wait)return;const i=sh.i,it=sh.items[i];if(!it)return;shStopAll();
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){shMsg("This browser can't record. Try Chrome, Edge, Firefox or Safari.");return}
  try{if(!sh.ac)sh.ac=new(window.AudioContext||window.webkitAudioContext)();if(sh.ac.state==='suspended')await sh.ac.resume()}catch(e){}
  sh.wait=true;shUi();let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
  catch(e){if(!sh)return;sh.wait=false;shUi();shMsg(e&&e.name==='NotAllowedError'?'Tsumiage needs the microphone to record you. Allow it in your browser\'s site settings, then try again.':'No microphone was found.');return}
  if(!sh||!sh.wait||sh.i!==i){stream.getTracks().forEach(t=>t.stop());return}
  const along=shPref().along;
  if(along){shRecStart(stream,i,0);shMsg('Say it along with the recording.');await shModel(it);if(sh&&sh.rec&&sh.rec.i===i)setTimeout(()=>{if(sh&&sh.rec&&sh.rec.i===i)shRecEnd()},800);return}
  shMsg('Listen…');const d=await shModel(it);if(!sh||!sh.wait||sh.i!==i){stream.getTracks().forEach(t=>t.stop());return}
  shBeep();await new Promise(r=>setTimeout(r,180));if(!sh||!sh.wait||sh.i!==i){stream.getTracks().forEach(t=>t.stop());return}
  shRecStart(stream,i,Math.max(4,d*2.2+2));shMsg('Your turn. Say it now.')}
// Records until you stop, or (when speaking after the original) until you go quiet for a moment after speaking.
function shRecStart(stream,i,maxS){let mr;try{mr=new MediaRecorder(stream)}catch(e){stream.getTracks().forEach(t=>t.stop());sh.wait=false;shUi();shMsg("This browser can't record.");return}
  const r={mr,stream,i,parts:[],t0:Date.now(),auto:maxS>0,spoke:0,quiet:0,floor:0,n:0};sh.rec=r;sh.wait=false;shUi();
  mr.ondataavailable=e=>{if(e.data&&e.data.size)r.parts.push(e.data)};
  mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(r.drop||!sh)return;const b=new Blob(r.parts,{type:mr.mimeType||'audio/webm'});
    if(!b.size||Date.now()-r.t0<400){shMsg("That was too short. Tap Record and try again.");return}
    if(sh.takes[r.i])URL.revokeObjectURL(sh.takes[r.i]);sh.takes[r.i]=URL.createObjectURL(b);sh.done.add(r.i);if(sh.i===r.i){shUi();shCompare()}};
  try{mr.start()}catch(e){sh.rec=null;stream.getTracks().forEach(t=>t.stop());shUi();shMsg("This browser can't record.");return}
  let an=null,buf=null;try{const src=sh.ac.createMediaStreamSource(stream);an=sh.ac.createAnalyser();an.fftSize=1024;src.connect(an);buf=new Float32Array(an.fftSize);r.src=src}catch(e){}
  let prev=Date.now();const loop=()=>{if(!sh||sh.rec!==r)return;const now=Date.now(),dt=now-prev;prev=now;let lvl=0;
    if(an){an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;lvl=Math.sqrt(s/buf.length)}
    const m=$('shM');if(m)m.style.width=Math.min(100,lvl*400)+'%';
    if(r.auto&&an){r.n++;if(r.n<=12)r.floor=Math.max(r.floor,Math.min(lvl,.03));const thr=Math.max(.02,r.floor*2.5);
      if(lvl>thr){r.spoke+=dt;r.quiet=0}else if(r.spoke>250)r.quiet+=dt;
      if(r.spoke>250&&r.quiet>900){shRecEnd();return}
}
    if(r.auto&&now-r.t0>maxS*1000){shRecEnd();return}
    if(now-r.t0>30000){shRecEnd();return}
    requestAnimationFrame(loop)};requestAnimationFrame(loop)}
function shRecEnd(){if(!sh||!sh.rec)return;const r=sh.rec;sh.rec=null;try{if(r.src)r.src.disconnect()}catch(e){}
  try{if(r.mr.state!=='inactive')r.mr.stop();else r.stream.getTracks().forEach(t=>t.stop())}catch(e){r.stream.getTracks().forEach(t=>t.stop())}
  const m=$('shM');if(m)m.style.width='0';if(sh.stopM)sh.stopM();shUi();if(!r.drop)shMsg('…')}

// Ways in: the Words page, the answer side of a word card, and a Tatoeba example that has a recording.
function shCard(c){if(!c)return;shOpen({kind:'w',one:true,items:[{j:c.w,r:c.r&&c.r!==c.w?c.r:'',say:c.r||c.w,en:c.m}]})}
function shSentence(s,w){if(!s||!s.audio)return;shOpen({kind:'s',one:true,items:[{j:s.text,en:s.en,au:s.audio,by:s.by,id:s.id,f:w||''}]})}
if($('shWords')){$('shWords').onclick=async()=>{await SR.ready;shOpen({kind:'w'})};$('shSents').onclick=()=>shOpen({kind:'s'})}

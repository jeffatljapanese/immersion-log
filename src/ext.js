
// ---------- Tsumiage extension (in extension/) ----------
// The extension keeps words saved on Netflix and time watched on Netflix, YouTube, Crunchyroll, Twitch and sites the
// student adds until this app is open, then its bridge script hands them over here. Only messages from this same window count. Each batch has a token, so a batch sent twice is added once.
const EXT_SEEN=STORE+'-ext';
function extPost(o){window.postMessage(Object.assign({from:'tsumiage-app'},o),location.origin)}
const extCards=()=>{const a=[];for(const c of SR.cards.values())if(!c.x&&c.t!=='k')a.push(c.w+'|'+(c.r||''));return a};
function extSeen(tok){try{const a=JSON.parse(localStorage.getItem(EXT_SEEN)||'[]');if(a.includes(tok))return true;a.push(tok);localStorage.setItem(EXT_SEEN,JSON.stringify(a.slice(-60)))}catch(e){}return false}
const extNorm=s=>String(s||'').toLowerCase().replace(/[\s:：・'’!！?？.,、。\-–—]/g,'');
async function extTake(m){await SR.ready;const tok=String(m.tok||'').slice(0,40);if(!tok)return;
  if(extSeen(tok)){extPost({type:'ack',tok,cards:extCards()});return}
  const cut=(s,n)=>String(s==null?'':s).slice(0,n),now=Date.now(),added=[];let mins=0;
  for(const o of (Array.isArray(m.w)?m.w:[]).slice(0,200)){if(!o||typeof o.w!=='string'||!o.w)continue;const w=cut(o.w,40),r=cut(o.r,40);if(srsFind(w,r))continue;
    const c={id:sId('c'),t:'',w,r,m:cut(o.m,500),s:cut(o.s,200),f:cut(o.f,40),src:cut(o.src,120),n:'',seq:+o.seq||0,a:now+added.length,u:now,q:sQ0(),sus:0,x:0};SR.cards.set(c.id,c);added.push(c)}
  if(added.length){await sPutCards(added);if(sPref().kf){try{await srsKanjiFor(added)}catch(e){}}}
  // Watch time counts as Listening, as a session, and toward a title on the Titles tab when the names match.
  // Older extension versions send minutes by day and show (m.t); newer ones send sessions (m.s).
  const match=t=>{const b=t&&st.bc.find(x=>!x.st&&extNorm(x.t)===extNorm(t));return b?b.t:''};
  for(const o of (Array.isArray(m.t)?m.t:[]).slice(0,400)){if(!o||!/^\d{4}-\d\d-\d\d$/.test(o.d))continue;const n=Math.round(+o.m||0);if(!(n>0&&n<=1440))continue;
    ssLog(1,n,{d:o.d,t:cut(o.t,120),src:'Netflix',link:match(o.t),past:o.d!==key(today())});mins+=n}
  for(const o of (Array.isArray(m.s)?m.s:[]).slice(0,400)){if(!o||!/^\d{4}-\d\d-\d\d$/.test(o.d))continue;const n=Math.round(+o.m||0);if(!(n>0&&n<=1440))continue;
    const start=+o.start||0,end=+o.end||0,okT=start>0&&end>=start&&end-start<2*864e5;
    ssLog(1,n,{d:o.d,id:cut(o.sid,30)||undefined,t:cut(o.t,120),src:cut(o.src,60),link:match(o.t),start:okT?start:0,end:okT?end:0,past:!okT});mins+=n}
  if(mins)refresh();const wd=added.length?added.length+(added.length===1?' word':' words'):'';
  if(added.length||mins)srsChanged();if(mins)savedNote({m:mins,cat:1,from:'the extension',more:wd?`Also ${wd} to review.`:''});else if(wd)banner(`From the extension: ${wd}.`)
  extPost({type:'ack',tok,cards:extCards()})}
window.addEventListener('message',e=>{if(e.source!==window||e.origin!==location.origin)return;const m=e.data;if(!m||m.from!=='tsumiage-ext')return;
  if(m.type==='ping'){$('extOn').hidden=false;$('extDl').textContent='Download again'}
  if(m.type==='ping')SR.ready.then(()=>extPost({type:'hello',cards:extCards()}));else if(m.type==='items')extTake(m).catch(()=>{})});
SR.ready.then(()=>extPost({type:'hello',cards:extCards()}));

// Phones and tablets can't load the extension, so Settings shows it only on computers.
if(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent)))$('extSet').hidden=true;

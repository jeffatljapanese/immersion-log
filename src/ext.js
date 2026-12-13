
// ---------- Tsumiage for Netflix (browser extension, in extension/) ----------
// The extension keeps words saved and time watched on Netflix until this app is open, then its bridge script hands
// them over here. Only messages from this same window count. Each batch has a token, so a batch sent twice is added once.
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
  for(const o of (Array.isArray(m.t)?m.t:[]).slice(0,400)){if(!o||!/^\d{4}-\d\d-\d\d$/.test(o.d))continue;const n=Math.round(+o.m||0);if(!(n>0&&n<=1440))continue;
    let r=st.days.find(z=>z[0]===o.d);if(!r){r=[o.d,0,0,0,0,0];st.days.push(r)}r[2]=(r[2]||0)+n;mins+=n;
    // Time counts toward a title on the Titles tab when the names match.
    const b=o.t&&st.bc.find(x=>!x.st&&extNorm(x.t)===extNorm(o.t));if(b){b.min=(b.min||0)+n;tlAdd(o.d,b.t,n)}}
  if(mins)refresh();if(added.length||mins){srsChanged();banner('From Netflix: '+[added.length?added.length+(added.length===1?' word':' words'):'',mins?mins+' min of listening':''].filter(Boolean).join(' and ')+'.')}
  extPost({type:'ack',tok,cards:extCards()})}
window.addEventListener('message',e=>{if(e.source!==window||e.origin!==location.origin)return;const m=e.data;if(!m||m.from!=='tsumiage-ext')return;
  if(m.type==='ping')SR.ready.then(()=>extPost({type:'hello',cards:extCards()}));else if(m.type==='items')extTake(m).catch(()=>{})});
SR.ready.then(()=>extPost({type:'hello',cards:extCards()}));

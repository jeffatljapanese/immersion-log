// ---------- SRS: word cards and reviews ----------
// Cards come from the word lookup (with the sentence they were found in) or from the Words page.
// Scheduling is FSRS-7 (Free Spaced Repetition Scheduler, open algorithm by Jarrett Ye and the open-spaced-repetition project),
// written here from the fsrs-rs 7.0.0 reference code with its default parameters. FSRS-7 keeps two memory traces per card,
// a slow one (S) and a fast one (Sf), and mixes their forgetting curves; difficulty (D) changes the slow curve's pace.
// Cards and reviews live in this browser (IndexedDB) and sync to the Words and Reviews tabs of the Tsumiage sheet.
const SDB='tsumiage-srs',SDAY=864e5,SMIN=6e4,FSRS_V=7;
const FW=[0.1104,2.2395,3.9221,11.7841,6.1686,0.6457,3.6807,1.9795,0,1.3826,0.7024,0.5999,0.8146,0.6398,1,1.3207,0.6707,3.8668,0.4416,0.0934,1.8631,0.6162,1.0869,0.1567,0.0801,0.2421,0.9464,0.1433,0.7145,0,0.5667,0.3734,0.5333,0.3048];
const fClamp=d=>Math.min(10,Math.max(1,d)),fCS=S=>Math.min(36500,Math.max(1e-4,S)),fD0r=g=>FW[4]-Math.exp(FW[5]*(g-1))+1,fD0=g=>fClamp(fD0r(g));
// A card's memory as FSRS-7 sees it. Cards scheduled before FSRS-7 (v105-v108 used FSRS-5) keep their pace: their old stability
// was the number of days to 90% recall, so this finds the FSRS-7 memory with that same 90% point, with the fast trace at 0.8 of
// the slow one, the way fsrs-rs brings in cards from other schedulers. Their due dates are not changed.
function fM(q){const D=fClamp(q.D||5);if(q.v===FSRS_V||!q.S)return{S:fCS(q.S||FW[2]),Sf:fCS(q.Sf||(q.S||FW[2])*.8),D};
  let lo=Math.log(1e-4),hi=Math.log(36500);const at=x=>{const S=Math.exp(x);return{S,Sf:fCS(S*.8),D}};
  for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(fDays(at(mid),.9)<q.S)lo=mid;else hi=mid}return at((lo+hi)/2)}
// The fast trace's own curve, and the chance of recall after t days (a mix of the fast and slow curves).
function fR1(t,Sf){const dm=Math.min(.95,Math.max(.01,FW[23]*Math.pow(Sf,FW[33]-.3))),f=Math.exp(Math.min(60,Math.log(FW[25])/-dm))-1;return Math.pow(1+f*Math.max(0,t)/Sf,-dm)}
function fR(t,m){t=Math.max(0,t);const S=Math.max(1e-4,m.S),Sf=Math.max(1e-4,m.Sf),D=fClamp(m.D),r1=fR1(t,Sf),d2=-Math.min(.95,Math.max(.01,FW[24])),f2=Math.pow(FW[26],1/d2)-1,
  r2=Math.pow(1+f2*Math.exp((D-5)*(FW[32]-.3))*t/S,d2),w1=FW[27]*Math.pow(Sf,-FW[29]),w2=FW[28]*Math.pow(S,FW[30])*Math.exp((D-5)*(FW[31]-.5));return((w1*r1+w2*r2)/(w1+w2))*(1-2e-5)+1e-5}
// New stability for one trace (k=7 slow, k=15 fast) after grade g at recall chance R.
function fSet(S,D,R,g,k){const fail=FW[k+3]*(Math.pow(S+1,FW[k+4])-1)*Math.exp((1-R)*FW[k+5]),pls=Math.min(S,fail);if(g===1)return fCS(pls);
  const inc=Math.exp(FW[k]-1.5)*(11-D)*Math.pow(S,-FW[k+1])*(Math.exp((1-R)*FW[k+2])-1)*(g===2?FW[k+6]:1)*(g===4?FW[k+7]:1)+1;return fCS(Math.max(pls,S*inc))}
function fND(D,g,R){let dd=-FW[6]*(g-3);if(g===1)dd*=R+.1;const n=D+(10-D)*dd/9;return fClamp(fD0r(4)*.01+n*.99)}
// Memory after grade g, t days (fractions allowed) after the last review. New cards (no S yet) start from the defaults.
function fStep(q,t,g){if(!q.S){const S=fCS(FW[g-1]);return{S,Sf:fCS(S*.8),D:fD0(g)}}
  const m=fM(q),R=fR(t,m),S=fSet(m.S,m.D,R,g,7);let Sf=fSet(m.Sf,m.D,fR1(t,m.Sf),g,15);if(g===1)Sf=Math.min(Sf,S*.8);return{S,Sf:fCS(Sf),D:fND(m.D,g,R)}}
// Days until recall falls to the chosen retention (FSRS-7 has no closed form, so this halves the range until it finds it).
function fDays(m,r){r=Math.min(.9999,Math.max(1e-4,r));let lo=0,hi=Math.max(m.S,m.Sf,1);while(fR(hi,m)>r&&hi<36500)hi=Math.min(36500,hi*2);for(let i=0;i<50;i++){const mid=(lo+hi)/2;if(fR(mid,m)>r)lo=mid;else hi=mid}return(lo+hi)/2}
const SLS=[1,10],SRS_RL=[10];
// kf: kanji and their parts before the words that use them. an: anchor words on kanji cards. tb: Tatoeba sentences. kp: kanji buttons on word cards.
// no: where new cards come in a session: after reviews, mixed in, or before. w: FSRS parameters fitted to your reviews (srsplus.js).
const sPref=()=>{sApplyW();return Object.assign({nw:10,ret:.9,kf:1,an:1,tb:1,kp:1,au:1,mx:0,lc:8,no:'after'},st.srs||{})};
// Decks: each word card belongs to one deck, from where it came: a word list, Jiten, mined from reading or watching, or added by hand.
// Decks only decide which new cards come up and in what order; every card you've started stays in your reviews.
const sDeckOf=c=>c.wl||(c.src==='Jiten'?'jiten':/^Genki L\d/.test(c.src||'')?'genki':c.src?'mined':'own');
const SDKN={genki:'Genki',jiten:'From Jiten',mined:'Mined from reading and watching',own:'Added by you'};
function sDeckName(k){const n=(sPref().dkn||{})[k];if(n)return n;if(SDKN[k])return SDKN[k];if(k.startsWith('f:'))return k.slice(2)||'Word list';return k}
// Every deck that has word cards, in priority order: the student's order first, then the rest by when they were added.
function sDeckBase(){const m=new Map();for(const c of sLive()){if(c.t==='k')continue;const k=sDeckOf(c);let d=m.get(k);if(!d){d={k,a:c.a,n:0,nw:0,lrn:0,due:0,lch:0};m.set(k,d)}
    d.n++;if(c.a<d.a)d.a=c.a;if(c.sus)continue;if(c.q.st===0)d.nw++;else if(c.q.st!==2)d.lrn++;else if(c.q.due<=Date.now())d.due++}
  const pr=sPref(),o=pr.dko||[],off=new Set(pr.dkx||[]),ds=[...m.values()];ds.forEach(d=>{d.off=off.has(d.k);const i=o.indexOf(d.k);d.i=i<0?1e9:i});
  return ds.sort((a,b)=>a.i-b.i||a.a-b.a)}
// A kanji card sits in the deck of the words that use it: the top deck among new words that need it (that's where it comes up),
// else the deck of the first word added that uses it. A kanji's parts follow the kanji built from them. A kanji no word uses keeps
// its own deck (a word list, From Jiten, or Added by you). Worked out again whenever cards or deck settings change.
let sGen=0,sKjM=null,sKjK='';
function sKjDecks(){const pr=sPref(),k=sGen+'|'+(pr.dko||[]).join()+'|'+(pr.dkx||[]).join();if(sKjM&&sKjK===k)return sKjM;
  const ds=sDeckBase(),rk=new Map(ds.map((d,i)=>[d.k,d.off?1e6+i:i])),m=new Map(),best=new Map(),cs=sLive(),km=sKMap();
  for(const c of cs)if(c.t!=='k'&&c.q.st===0&&!c.sus){const d=sDeckOf(c),r=rk.get(d);for(const ch of new Set([...c.w]))if(km.has(ch)&&(!best.has(ch)||r<best.get(ch))){best.set(ch,r);m.set(ch,d)}}
  for(const c of cs.filter(c=>c.t!=='k').sort((a,b)=>a.a-b.a))for(const ch of c.w)if(km.has(ch)&&!m.has(ch))m.set(ch,sDeckOf(c));
  const kc=[...km.values()].filter(c=>c.p);for(let n=0;n<4;n++){let ch=false;for(const c of kc){const d=m.get(c.w);if(!d)continue;for(const p of c.p)if(p!==c.w&&km.has(p)&&!m.has(p)){m.set(p,d);ch=true}}if(!ch)break}
  sKjM=m;sKjK=k;return m}
const sDeckOfC=c=>c.t==='k'?(sKjDecks().get(c.w)||sDeckOf(c)):sDeckOf(c);
// Decks with their kanji cards counted in.
function sDecks(){const ds=sDeckBase(),by=new Map(ds.map(d=>[d.k,d])),off=new Set(sPref().dkx||[]);
  for(const c of sLive()){if(c.t!=='k')continue;const k=sDeckOfC(c);let d=by.get(k);if(!d){d={k,a:c.a,n:0,nw:0,lrn:0,due:0,kj:0,off:off.has(k),i:1e9};by.set(k,d);ds.push(d)}d.kj=(d.kj||0)+1}return ds}
// New cards that can come up today, in order: deck priority, then when the card was added. A kanji card follows the decks of the
// new words that use it, so it still comes before them; a kanji card no new word needs follows its own deck.
function sNewList(cs,km){const ds=sDeckBase(),rk=new Map(ds.map((d,i)=>[d.k,d.off?-1:i])),kr=new Map(),wr=c=>{const r=rk.get(sDeckOf(c));return r==null?ds.length:r};
  const used=new Set();for(const c of cs)if(c.t!=='k'&&c.q.st===0){const r=wr(c);for(const ch of new Set([...c.w]))if(km.has(ch)){used.add(ch);if(r<0)continue;const v=kr.get(ch);if(v==null||r<v)kr.set(ch,r)}}
  // A kanji's parts follow the kanji built from them (本 brings 木), a few levels down.
  const nk=cs.filter(c=>c.t==='k'&&c.q.st===0&&c.p);for(let n=0;n<4;n++){let ch=false;for(const k of nk){if(!used.has(k.w))continue;const r=kr.get(k.w);
    for(const p of k.p){if(p===k.w||!km.has(p))continue;if(!used.has(p)){used.add(p);ch=true}if(r!=null){const v=kr.get(p);if(v==null||r<v){kr.set(p,r);ch=true}}}}if(!ch)break}
  const out=[];for(const c of cs){if(c.q.st!==0||sLocked(c,km))continue;let r;if(c.t==='k'){r=kr.get(c.w);if(r==null)r=used.has(c.w)?-1:wr(c)}else r=wr(c);
    if(r>=0)out.push([r,c])}
  return out.sort((a,b)=>a[0]-b[0]||a[1].a-b[1].a).map(x=>x[1])}
// A leech is a card forgotten again and again. At the limit it's suspended, and again every half limit after that if you bring it back.
const sLeech=c=>{const T=sPref().lc;return !!T&&(c.q.lap||0)>=T};
const sLeechNow=(c,before)=>{const T=sPref().lc,l=c.q.lap||0;return !!T&&l>(before.lap||0)&&l>=T&&(l-T)%Math.max(1,Math.ceil(T/2))===0};
// Whole days until the next review at the chosen retention, with a little spread so cards added together don't stay together.
// With a spread (fz), the day is the lightest one in that spread, so reviews even out across days.
function fIvl(m,fz){let n=Math.max(1,Math.round(fDays(m,sPref().ret)));if(fz&&n>=3){const f=Math.max(1,Math.round(n*.05));n=sBalance(n-f,n+f,n+Math.round((fz-.5)*2*f))}return Math.min(36500,Math.max(1,n))}
const sMid=ms=>{const d=new Date(ms);d.setHours(0,0,0,0);return d.getTime()};
const sDayDue=(now,n)=>{const d=new Date(sMid(now));d.setDate(d.getDate()+n);return d.getTime()};
// The card's next state after a grade (1 Again, 2 Hard, 3 Good, 4 Easy). Pure: returns a new state and the wait as text.
function fNext(q,g,now,fz){q=Object.assign({st:0,S:0,D:0,reps:0,lap:0,last:0,step:0,due:0},q);const o=Object.assign({},q);o.reps++;o.last=now;o.v=FSRS_V;
  const t=q.last&&q.S?(now-q.last)/SDAY:0,grad=days=>{o.st=2;o.step=0;o.ivl=days;o.due=sDayDue(now,days)},set=m=>{o.S=m.S;o.Sf=m.Sf;o.D=m.D};
  const ivls=()=>{const v=[2,3,4].map(x=>fIvl(fStep(q,t,x),fz));v[0]=Math.min(v[0],v[1]);v[1]=Math.max(v[1],v[0]+(q.st===2?1:0));v[2]=Math.max(v[2],v[1]+1);return v};
  set(fStep(q,t,g));
  if(q.st===0){o.first=now;
    if(g===1){o.st=1;o.step=0;o.due=now+SLS[0]*SMIN}else if(g===2){o.st=1;o.step=0;o.due=now+(SLS[0]+SLS[1])/2*SMIN}
    else if(g===3){o.st=1;o.step=1;o.due=now+SLS[1]*SMIN}else grad(ivls()[2])}
  else if(q.st===1||q.st===3){const steps=q.st===1?SLS:SRS_RL;
    if(g===1){o.step=0;o.due=now+steps[0]*SMIN}else if(g===2){o.due=now+(q.step===0&&steps.length>1?(steps[0]+steps[1])/2:steps[q.step]||steps[0])*SMIN}
    else if(g===3&&q.step+1<steps.length){o.step=q.step+1;o.due=now+steps[o.step]*SMIN}else{const v=ivls();grad(g===4?v[2]:Math.min(v[1],Math.max(1,fIvl(o,fz))))}}
  else{if(g===1){o.lap++;o.st=3;o.step=0;o.due=now+SRS_RL[0]*SMIN}else grad(ivls()[g-2])}
  return o}
const sWait=(o,now)=>{const m=Math.round((o.due-now)/SMIN);if(o.st!==2)return m<60?Math.max(1,m)+'m':Math.round(m/60)+'h';const d=o.ivl;return d<31?d+'d':d<365?Math.round(d/30.4*10)/10+'mo':Math.round(d/365*10)/10+'y'};

// Storage.
let sDbP=null;const SR={cards:new Map(),revs:new Map(),ready:null};
function sDb(){return sDbP||(sDbP=new Promise((ok,no)=>{const r=indexedDB.open(SDB,1);r.onupgradeneeded=()=>{const d=r.result;['cards','revs'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'})})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function sIdb(s,mode,fn){const db=await sDb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
const sPutCards=a=>(sGen++,a.length)?sIdb('cards','readwrite',o=>{a.forEach(c=>o.put(c))}):Promise.resolve(),sPutRevs=a=>a.length?sIdb('revs','readwrite',o=>{a.forEach(r=>o.put(r))}):Promise.resolve();
SR.ready=(async()=>{try{(await sIdb('cards','readonly',o=>o.getAll())||[]).forEach(c=>SR.cards.set(c.id,c));(await sIdb('revs','readonly',o=>o.getAll())||[]).forEach(r=>SR.revs.set(r.id,r))}catch(e){}setTimeout(()=>{try{srsBadge();if(!$('p-words').hidden)srsDraw()}catch(e){}srsLAShow()},0)})();
const sId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sLive=()=>[...SR.cards.values()].filter(c=>!c.x);
function srsFind(w,r){for(const c of SR.cards.values())if(!c.x&&c.t!=='k'&&c.w===w&&(c.r===r||!r))return c;return null}
function sFindK(k){for(const c of SR.cards.values())if(!c.x&&c.t==='k'&&c.w===k)return c;return null}
const sKMap=()=>{const m=new Map();for(const c of SR.cards.values())if(!c.x&&c.t==='k')m.set(c.w,c);return m};
// A new card waits until each kanji card it builds on is open: out of learning and first studied 3 or more days ago
// (or suspended or Acquired). A card with no reviews kept here (brought in from elsewhere) needs an interval of 3 days instead.
const SK_OPEN=3;let sKPC={n:-1,f:null};
function sKFirst(){if(sKPC.n!==SR.revs.size){const f=new Map();for(const r of SR.revs.values()){if(r.undone)continue;const t=f.get(r.c);if(t==null||r.t<t)f.set(r.c,r.t)}sKPC={n:SR.revs.size,f}}return sKPC.f}
function sKOpen(k,now){if(k.sus)return true;const q=k.q;if(q.st!==2)return false;const t=sKFirst().get(k.id);
  if(t!=null)return Math.round((sMid(now||Date.now())-sMid(t))/SDAY)>=SK_OPEN;
  return (q.ivl||Math.max(1,Math.round((sMid(q.due)-sMid(q.last||Date.now()))/SDAY)))>=SK_OPEN}
function sLocked(c,km,now){const need=c.t==='k'?[...(c.p||'')]:[...new Set([...c.w])];
  return need.some(ch=>{if(c.t==='k'&&ch===c.w)return false;const k=km.get(ch);return k&&k!==c&&!sKOpen(k,now)})}
// Your cards on Stats. Each word card is counted once: in reviews, acquired (out of reviews), new, or suspended. No total line: the Stage card holds the one words-you-know number (v204).
// Long-term is part of learned. Kanji cards are counted apart. Known words on Stats is the student's own total and stays separate.
function srsStats(){let l=0,lt=0,a=0,n=0,p=0,k=0;for(const c of sLive()){if(c.sus===3)continue;if(c.t==='k'){if(!c.sus)k++;continue}
  if(c.sus===2)a++;else if(c.sus)p++;else if(c.q.reps>0){l++;if(c.q.st===2&&(c.q.ivl||0)>=21)lt++}else n++}return{l,lt,a,n,p,k}}
function srsLA(){const x=srsStats();return{l:x.l,a:x.a}}
function srsLAShow(){try{const box=$('wcCard');if(!box)return;const x=srsStats(),f=v=>v.toLocaleString(),all=x.l+x.a+x.n+x.p;
  const t0=sMid(Date.now()),rv=[...SR.revs.values()].filter(r=>!r.undone),td=rv.filter(r=>!r.jt&&r.t>=t0).length,m30=rv.filter(r=>r.st===2&&r.t>=Date.now()-30*SDAY);
  box.hidden=!(all||td);if(box.hidden)return;
  $('wcTot').innerHTML='';
  const row=(v,h,t,t2)=>`<div class="wcrow"><b>${f(v)}</b><div><b>${h}</b><span>${t}</span>${t2?`<span>${t2}</span>`:''}</div></div>`;
  $('wcList').innerHTML=row(x.l,'In reviews','Words you study.',x.lt?`${f(x.lt)} come up 3+ weeks apart.`:'')
    +row(x.a,'Acquired','Known without study. Out of reviews.')
    +(x.n?row(x.n,'New','Not studied yet.'):'')
    +(x.p?row(x.p,'Suspended','Paused. They don\'t come up.'):'');
  if($('srsFc')&&$('srsFc').open)srsForecast();
  $('wcToday').textContent=(td?`${td} review${td===1?'':'s'} today. `:'')+(m30.length>=20?`You remembered ${Math.round(m30.filter(r=>r.g>1).length/m30.length*100)}% of due cards in the last 30 days. Your target is ${Math.round(sPref().ret*100)}%.`:'')}catch(e){}}
let sSyncT=null;function srsChanged(){sGen++;srsLAShow();try{srsBadge();if(!$('p-words').hidden)srsDraw()}catch(e){}try{mnKnownChanged()}catch(e){}try{wcChanged()}catch(e){}
  try{if(window.__syncReady&&everSigned()&&tokenOk()){clearTimeout(sSyncT);sSyncT=setTimeout(()=>{if(!syncing)sync();else again=true},2000)}}catch(e){}}
const sQ0=()=>({st:0,S:0,D:0,reps:0,lap:0,last:0,step:0,due:0});
async function srsAdd(o){await SR.ready;const now=Date.now(),c={id:sId('c'),t:'',w:o.w,r:o.r||'',m:o.m||'',s:o.s||'',f:o.f||'',src:o.src||'',n:'',seq:o.seq||0,a:now,u:now,q:sQ0(),sus:0,x:0};
  SR.cards.set(c.id,c);await sPutCards([c]);let ks=[];if(sPref().kf&&kjAny(c.w)){try{ks=await srsKanjiFor([c])}catch(e){}}
  banner(`Added ${c.w} to your cards.`+(ks.length?` Its kanji come first: ${ks.join('、')}.`:''));srsChanged();return c}
// Kanji cards, made in learning order and dated just before the first card that needs them, so they come up first.
async function srsAddKanji(list,before,acc){await SR.ready;try{await kjLoad()}catch(e){return[]}const km=sKMap(),out=[],now=Date.now();let i=list.length;
  for(const k of list){i--;if(km.has(k)||!KJD[k])continue;const x=KJD[k],an=x[9]||'';
    const c={id:sId('k'),t:'k',w:k,r:kjRead(k),m:x[7]||'',s:'',f:'',src:'',n:'',seq:0,p:kjParts(k).join(''),an:an?an.join('|'):'',a:before-1-i,u:now,q:sQ0(),sus:0,x:0};
    SR.cards.set(c.id,c);km.set(k,c);out.push(c)}
  if(acc)acc.push(...out);else if(out.length){await sPutCards(out);srsChanged()}return out.map(c=>c.w)}
// Saves once at the end, so a long word list doesn't redraw the page for every kanji. New kanji cards share the word's list (c.wl).
async function srsKanjiFor(cards){await kjLoad();const got=[],acc=[];for(const c of cards.filter(c=>c.t!=='k'&&c.q.st===0&&!c.x).sort((a,b)=>a.a-b.a)){const n=acc.length;got.push(...await srsAddKanji(kjOrder(c.w),c.a,acc));if(c.wl)for(let i=n;i<acc.length;i++)acc[i].wl=c.wl}
  if(acc.length){await sPutCards(acc);srsChanged()}return got}
// Kanji you already know from your words: every kanji (and the kanji it's built from) in a word you know (Acquired, or reviewed
// and past learning) gets a kanji card marked Acquired, so it never comes up and never holds a word back. A kanji card you've
// already started keeps its schedule. Asked when bringing in cards from another app.
async function srsKanjiKnown(){await kjLoad();const km=sKMap(),now=Date.now(),put=[],ks=new Set();
  for(const c of sLive())if(c.t!=='k'&&c.sus!==3&&kjKnown(c))for(const k of kjOrder(c.w))ks.add(k);
  for(const k of ks){if(!KJD[k])continue;let c=km.get(k);
    if(c){if(!c.sus&&c.q.st===0&&!c.q.reps){c.sus=2;c.u=now;put.push(c)}continue}
    const x=KJD[k],an=x[9]||'';c={id:sId('k'),t:'k',w:k,r:kjRead(k),m:x[7]||'',s:'',f:'',src:'',n:'',seq:0,p:kjParts(k).join(''),an:an?an.join('|'):'',a:now,u:now,q:sQ0(),sus:2,x:0};
    SR.cards.set(c.id,c);km.set(k,c);put.push(c)}
  if(put.length){await sPutCards(put);srsChanged()}return put.length}
async function srsKanjiAll(){if(!sPref().kf)return[];const cs=sLive().filter(c=>c.t!=='k'&&c.q.st===0&&kjAny(c.w));if(!cs.length)return[];try{return await srsKanjiFor(cs)}catch(e){return[]}}
// A new target recall moves every review card's due date at once, keeping each card's own schedule in proportion: the wait
// since its last review is stretched or shrunk by how much longer the card takes to fall to the new target than to the old one.
// So a lower target only ever moves dates later and a higher one earlier, and dates that came from Jiten keep Jiten's spacing
// (a full recompute with Tsumiage's model pulled many Jiten cards earlier, v218-v220).
async function sRetResched(was,now){if(!(was>0)||!(now>0)||was===now)return 0;await SR.ready;const put=[],t=Date.now();
  for(const c of sLive()){const q=c.q;if(!q||q.st!==2||!q.last||!q.due||!(q.S>0))continue;const m=fM(q),a=fDays(m,was),b=fDays(m,now);if(!(a>0)||!(b>0))continue;
    const old=Math.max(1,(sMid(q.due)-sMid(q.last))/SDAY),n=Math.min(36500,Math.max(1,Math.round(old*b/a))),due=sDayDue(q.last,n);
    if(due!==q.due){c.q=Object.assign({},q,{due,ivl:n});c.u=t;put.push(c)}}
  if(put.length){await sPutCards(put);srsChanged()}return put.length}
// A new leech limit applies at once. Lower: cards already forgotten that many times are suspended now (only ones the old limit
// hadn't reached, so a leech you brought back stays back). Higher or off: leeches the old limit suspended, now under the new one, come back.
async function sLeechResched(was,now){if(was===now)return 0;await SR.ready;const put=[],t=Date.now();
  for(const c of sLive()){const l=c.q.lap||0;
    if(now&&(!was||now<was)&&!c.sus&&l>=now&&(!was||l<was)){c.sus=1;c.u=t;put.push(c)}
    else if(was&&(!now||now>was)&&c.sus===1&&l>=was&&(!now||l<now)){c.sus=0;c.u=t;put.push(c)}}
  if(put.length){await sPutCards(put);srsChanged()}return put.length}
// Card display options (anchor word, Tatoeba, kanji buttons, audio) redraw the card you're looking at if its back is showing.
function sRedrawCard(){try{if(sv&&sv.card&&sv.show){sv.show=false;sShow(1)}}catch(e){}}
// What the import says about target recall.
const sRetMsg=r=>r.ret?`Target recall is now ${r.ret}%, the rate Jiten scheduled your cards for. You can change it under Settings > Study > Reviews.`:`Jiten's backup doesn't include its target recall, so Tsumiage uses ${Math.round(sPref().ret*100)}%. If Jiten used another rate, set it under Settings > Study > Reviews.`;
async function srsSave(c){c.u=Date.now();SR.cards.set(c.id,c);await sPutCards([c]);srsChanged()}

// Today's queue: cards in learning that are due, then reviews, then new cards up to the daily limit.
// Reviews done today of cards that were already in review (learning steps don't count toward the daily review limit).
const sRevToday=now=>{const t0=sMid(now);let n=0;for(const r of SR.revs.values())if(!r.undone&&!r.jt&&r.st===2&&r.t>=t0)n++;return n};
function srsCounts(now=Date.now()){const cs=sLive().filter(c=>!c.sus&&!(c.bur>now)),t0=sMid(now),tk=key(today()),km=sKMap(),pr=sPref();
  const lrn=cs.filter(c=>(c.q.st===1||c.q.st===3)),rev=cs.filter(c=>c.q.st===2&&c.q.due<=now),nwToday=cs.filter(c=>c.q.first&&c.q.first>=t0).length,nw=cs.filter(c=>c.q.st===0),nwOpen=sNewList(cs,km);
  const left=Math.max(0,pr.nw-nwToday),rl=pr.mx?Math.max(0,pr.mx-sRevToday(now)):Infinity;
  return{lrnDue:lrn.filter(c=>c.q.due<=now).length,lrn:lrn.length,rev:Math.min(rev.length,rl),revAll:rev.length,nw:Math.min(left,nwOpen.length),nwAll:nw.length,nwOpen,kanji:cs.filter(c=>c.t==='k').length,nwToday,total:cs.length,
    mature:cs.filter(c=>c.q.st===2&&(c.q.ivl||0)>=21).length,tk}}
function srsNextCard(now=Date.now(),ahead=false){const cs=sLive().filter(c=>!c.sus&&!(c.bur>now));
  const l=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now).sort((a,b)=>a.q.due-b.q.due);if(l.length)return l[0];
  const k=srsCounts(now),no=sPref().no,rev=()=>k.rev>0?sRevOrder(cs.filter(c=>c.q.st===2&&c.q.due<=now),now,k)[0]||null:null,nw=()=>k.nw>0&&k.nwOpen.length?k.nwOpen[0]:null;
  let pick;if(no==='before')pick=nw()||rev();else if(no==='mix'){const a=rev(),b=nw();pick=a&&b?(Math.random()<k.nw/(k.nw+k.rev)?b:a):a||b}else pick=rev()||nw();
  if(pick)return pick;
  if(ahead){const la=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now+20*SMIN).sort((a,b)=>a.q.due-b.q.due);if(la.length)return la[0]}
  return null}
function srsBadge(){const k=srsCounts(),n=k.lrnDue+k.rev+k.nw;document.querySelectorAll('.srsb').forEach(b=>{b.textContent=n>99?'99+':n;b.hidden=!n;b.setAttribute('aria-label',n+' card'+(n===1?'':'s')+' due');b.title=n+' card'+(n===1?'':'s')+' due'})}

// Review screen.
let sv=null;
function sHl(s,f,w){const e=esc(s);for(const x of [f,w])if(x&&s.includes(x)){const i=s.indexOf(x);return esc(s.slice(0,i))+'<b>'+esc(x)+'</b>'+esc(s.slice(i+x.length))}return e}
function srsCommit(final){if(!sv)return;const left=sv.ms-sv.done*SMIN,m=Math.floor(left/SMIN)+(final&&left%SMIN>=30e3?1:0);if(m<1)return;sv.done+=m;
  ssLog(0,m,{src:'Word reviews'});refresh()}
function srsClose(){if(!sv)return;srsCommit(true);clearInterval(sv.tick);document.removeEventListener('keydown',sv.kd,true);sv.el.remove();sv=null;dClose();srsChanged()}
function srsReview(pq){if(sv)return;const el=document.createElement('div');el.id='srv';el.className='srv';el.setAttribute('role','dialog');el.setAttribute('aria-label','Review');
  el.innerHTML=`<div class="srvbar"><button type="button" class="srvx" aria-label="Close reviews">×</button><span class="srvn" id="srvN"></span><span class="srvt" id="srvT"></span><button type="button" id="srvU" disabled>Undo</button></div>
    <div class="srvp" aria-hidden="true"><i id="srvP"></i></div><p class="srvmsg" id="srvM" role="status" hidden></p><div class="srvc" id="srvC"></div><div class="srvf" id="srvF"></div>`;document.body.append(el);
  sv={el,card:null,show:false,ms:0,done:0,last:Date.now(),seen:Date.now(),undo:null,n:0,kn:0,pq:Array.isArray(pq)?pq.slice():null};
  sv.tick=setInterval(()=>{if(!sv)return;const now=Date.now();if(document.visibilityState==='visible'&&now-sv.last<90e3){sv.ms+=1000;if(sv.ms-sv.done*SMIN>=SMIN*2)srsCommit(false)}
    const s=Math.floor(sv.ms/1000);$('srvT').textContent=Math.floor(s/60)+':'+pad(s%60)},1000);
  const act=()=>{if(sv)sv.last=Date.now()};el.addEventListener('pointerdown',act);
  sv.kd=e=>{if(!sv||document.querySelector('.lscrim,.shv'))return;act();if(e.target.closest&&e.target.closest('input,textarea,select'))return;
    if(e.key==='Escape'){if(dPop)return;e.preventDefault();srsClose();return}
    if(!sv.show&&(e.key===' '||e.key==='Enter')){e.preventDefault();sShow();return}
    if(sv.show&&/^[1-4]$/.test(e.key)){e.preventDefault();sGrade(+e.key);return}if(sv.show&&(e.key===' '||e.key==='Enter')){e.preventDefault();sGrade(3);return}
    if(e.key==='z'||e.key==='u')sUndo();
    // R plays the word again once the answer shows (on the front it would give the reading away).
    if((e.key==='r'||e.key==='R')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&sv.show){const b=$('srvB')&&$('srvB').querySelector('[data-say]');if(b){e.preventDefault();dSay(b.dataset.say)}}};document.addEventListener('keydown',sv.kd,true);
  el.querySelector('.srvx').onclick=srsClose;$('srvU').onclick=sUndo;sSwipe($('srvC'));sNext()}
function sNext(){if(!sv)return;dClose();const now=Date.now(),c=sv.pq?(sv.pq.shift()||null):srsNextCard(now,true),k=srsCounts(now);sv.card=c;sv.show=false;sv.seen=now;sv.fz=Math.random();
  sHead(k);
  if(!c&&sv.pq){$('srvC').innerHTML=`<div class="srvdone"><b>Done</b><p class="mute">You practiced ${sv.n} card${sv.n===1?'':'s'}. Their schedules didn't change.</p></div>`;
    $('srvF').innerHTML=`<button type="button" class="prim" id="srvEnd">Close</button>`;$('srvEnd').onclick=srsClose;return}
  if(!c){const later=sLive().filter(x=>!x.sus&&(x.q.st===1||x.q.st===3)).sort((a,b)=>a.q.due-b.q.due)[0];
    $('srvC').innerHTML=`<div class="srvdone"><b>${sv.n?'Done for now':'Nothing to review'}</b><p class="mute">${sv.n?`You reviewed ${sv.n} card${sv.n===1?'':'s'}.`:''}${later?` A card in learning comes back ${new Date(later.q.due).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`:k.revAll>k.rev?` You've reached today's review limit. ${k.revAll-k.rev} more wait until tomorrow.`:k.nwAll&&!k.nw?' You have reached today\'s new cards. You can change the number on the Words page.':''}</p></div>`;
    $('srvF').innerHTML=`<button type="button" class="prim" id="srvEnd">Close</button>`;$('srvEnd').onclick=srsClose;return}
  sFront(c)}
function sFront(c){const tag=(c.t==='k'?'<span class="srvtag k">Kanji</span>':'')+(c.q.st===0?'<span class="srvtag b">New</span>':c.q.st===2?'':'<span class="srvtag r">Learning</span>');
  $('srvC').innerHTML=`<div>${tag}</div><div class="srvw${c.t==='k'?' kj':''}" lang="ja">${esc(c.w)}</div>${c.s?`<div class="srvs" lang="ja">${sHl(c.s,c.f,c.w)}</div>`:''}<div class="srvback" id="srvB" hidden></div>`;
  $('srvF').innerHTML=`<div class="srvfw"><button type="button" class="prim srvshow" id="srvS">Show answer</button>${sKnBtn}</div>`;$('srvS').onclick=()=>sShow();$('srvK').onclick=sKnown;
  if(sPref().tb)setTimeout(()=>{try{if(sv&&sv.card===c)tbAhead([c,...sUpcoming(5).filter(x=>x!==c)])}catch(e){}},50)}
// The next cards a review session will likely show, for fetching their example sentences ahead of time.
function sUpcoming(n,now=Date.now()){const cs=sLive().filter(c=>!c.sus&&!(c.bur>now)),k=srsCounts(now);
  const l=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now+5*SMIN).sort((a,b)=>a.q.due-b.q.due);
  const r=k.rev?sRevOrder(cs.filter(c=>c.q.st===2&&c.q.due<=now),now,k).slice(0,k.rev):[];
  return [...l,...r,...k.nwOpen.slice(0,k.nw)].filter(c=>c.t!=='k').slice(0,n)}
function sShow(quiet){if(!sv||!sv.card||sv.show)return;sv.show=true;const c=sv.card,now=Date.now(),b=$('srvB');
  b.hidden=false;b.innerHTML=sBack(c);sBackWire(b,c,true);
  const L=['Again','Hard','Good','Easy'],H=['<small class="swh">← swipe</small>','','<small class="swh">swipe →</small>',''];
  $('srvF').innerHTML=`<div class="srvfw"><div class="srvg">${L.map((t,i)=>`<button type="button" data-g="${i+1}" class="g${i+1}"><span class="iv">${sv.pq?'':sWait(fNext(c.q,i+1,now,sv.fz),now)}</span><b>${t}</b>${H[i]}</button>`).join('')}</div>${sKnBtn}</div>`;
  $('srvF').onclick=e=>{if(e.target.closest('#srvK')){sKnown();return}const x=e.target.closest('[data-g]');if(x)sGrade(+x.dataset.g)};
  if(!quiet&&sPref().au&&c.t!=='k')dSay(c.r||c.w)}
// Header counts and the thin progress bar. Learning cards that are due count as due.
function sHead(k){$('srvN').innerHTML=sv&&sv.pq?`Practice · <span class="g">${sv.pq.length+(sv.card?1:0)}</span> left`:`<span class="b">${k.nw}</span> new · <span class="g">${k.lrnDue+k.rev}</span> due`;
  const done=sv.n+sv.kn,left=k.nw+k.lrnDue+k.rev,p=done+left?done/(done+left):0;$('srvP').style.width=Math.round(p*1000)/10+'%'}
// "Acquired": the student understands the word without study, so it leaves reviews (sus 2, like a Jiten Mastered word).
// Acquired words are their own count on the Words page; they don't change the known-words number on Stats.
const sKnBtn='<button type="button" class="srvkn" id="srvK" title="Acquire: you understand it without studying it, so it leaves your reviews.">Acquire</button>';
// A card's source shows only when it was mined from something you read or watched, not for Jiten or word list imports.
const sMined=c=>!!(c&&c.src&&c.src!=='Jiten'&&!c.wl&&!/^Genki L\d/.test(c.src));
async function sKnown(){if(!sv||!sv.card)return;const c=sv.card,before=JSON.parse(JSON.stringify(c));c.sus=2;c.u=Date.now();
  sv.undo={before,known:1};sv.kn++;$('srvU').disabled=false;$('srvF').onclick=null;await sPutCards([c]);srsChanged();sNext()}
// Swipe the answer side: left for Again, right for Good. Tap the card (not a word to look up) to show the answer.
function sSwipe(el){let x0=0,y0=0,dx=0,on=false,drag=false,pid=null;const W=()=>Math.max(60,Math.min(110,el.clientWidth*.28));
  const skip=t=>t.closest('button,a,input,textarea,select,label,summary,.srvs,.tslook,.srvtb,.srvkj,.srvan,.srvcw,.kjchip');
  el.addEventListener('pointerdown',e=>{if(!sv||!sv.card||e.button>0)return;x0=e.clientX;y0=e.clientY;dx=0;on=true;drag=false;pid=e.pointerId});
  el.addEventListener('pointermove',e=>{if(!on||e.pointerId!==pid)return;const ddx=e.clientX-x0,ddy=e.clientY-y0;
    if(!drag){if(!sv.show||Math.abs(ddx)<12||Math.abs(ddx)<Math.abs(ddy)*1.4){if(Math.abs(ddy)>12)on=false;return}drag=true;try{el.setPointerCapture(pid)}catch(_){}el.classList.add('drag')}
    dx=ddx;el.style.transform=`translateX(${dx}px) rotate(${dx/40}deg)`;el.classList.toggle('to1',dx<-W());el.classList.toggle('to3',dx>W())});
  const end=e=>{if(!on||e.pointerId!==pid)return;on=false;const was=drag;drag=false;el.classList.remove('drag','to1','to3');el.style.transform='';
    if(was){if(sv&&sv.show&&Math.abs(dx)>W())sGrade(dx<0?1:3);return}
    if(e.type==='pointerup'&&sv&&sv.card&&!sv.show&&!dPop&&!skip(e.target)&&!(window.getSelection&&String(getSelection()).length))sShow()};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}
async function sGrade(g){if(!sv||!sv.card||!sv.show)return;if(sv.pq){if(g===1)sv.pq.push(sv.card);sv.n++;$('srvF').onclick=null;sNext();return}const c=sv.card,now=Date.now(),before=JSON.parse(JSON.stringify(c));
  const r={id:sId('r'),c:c.id,w:c.w,t:now,g,st:c.q.st,d:Math.min(120,Math.round((now-sv.seen)/1000)),sent:0};
  c.q=fNext(c.q,g,now,sv.fz);c.u=now;SR.revs.set(r.id,r);sv.undo={before,r};sv.n++;$('srvU').disabled=false;$('srvF').onclick=null;
  const m=$('srvM');m.hidden=true;if(sLeechNow(c,before.q)){c.sus=1;m.textContent=`You've forgotten ${c.w} ${c.q.lap} times, so it's suspended for now. It's under Leeches in Your cards, where you can edit it and bring it back.`;m.hidden=false}
  await sPutCards([c]);await sPutRevs([r]);srsChanged();sNext()}
async function sUndo(){if(!sv||!sv.undo)return;const {before,r,known}=sv.undo;sv.undo=null;$('srvU').disabled=true;$('srvM').hidden=true;before.u=Date.now();SR.cards.set(before.id,before);
  if(known){await sPutCards([before]);sv.kn=Math.max(0,sv.kn-1);srsChanged();
    sv.card=before;sv.show=false;sv.seen=Date.now();sHead(srsCounts());sFront(before);return}
  SR.revs.delete(r.id);await sPutCards([before]);try{await sIdb('revs','readwrite',o=>o.delete(r.id))}catch(e){}
  // A review already on the sheet stays there; it's marked as undone so stats can skip it.
  if(r.sent){r.undone=1;r.sent=0;SR.revs.set(r.id,r);await sPutRevs([r])}sKPC.n=-1;
  sv.n=Math.max(0,sv.n-1);srsChanged();sv.card=before;sv.show=false;sv.seen=Date.now();
  sHead(srsCounts());
  sFront(before)}

// The answer side, shared by reviews and the edit sheet.
function sBack(c){const pr=sPref();
  if(c.t==='k'){const an=(c.an||'').split('|'),parts=[...(c.p||'')];
    return `<div class="srvm">${esc(c.m)}</div><div class="srvr kjrd" lang="ja">${esc(c.r)}</div>
      ${pr.an&&an[0]?`<div class="srvan"><span class="mute small">Anchor word</span> <span class="tslook" lang="ja"><b>${esc(an[0])}</b></span>${an[1]&&an[1]!==an[0]?` <span lang="ja">${esc(an[1])}</span>`:''} <button type="button" class="dlsay" data-say="${esc(an[1]||an[0])}" aria-label="Say it" title="Play (R)">▶</button><span class="mute"> ${esc(an[2]||'')}</span></div>`:''}
      ${kjCwBack(c.w,pr.an?an[0]:"")}
      ${parts.length?`<div class="srvkj"><span class="mute small">Parts</span> ${kjChips(parts)}</div>`:''}
      ${c.n?`<div class="srvnote">${esc(c.n)}</div>`:''}
      <div class="srvsrc mute small"><button type="button" class="lnk" data-kj="${esc(c.w)}">Stroke order and more</button> · <button type="button" class="lnk" data-ed>Edit card</button></div>`}
  const ks=[...new Set([...c.w])].filter(ch=>/[\u3400-\u4dbf\u4e00-\u9fff]/.test(ch));
  return `<div class="srvr" lang="ja">${esc(c.r&&c.r!==c.w?c.r:'')}<button type="button" class="dlsay" aria-label="Say it" title="Play (R)" data-say="${esc(c.r||c.w)}">▶</button>${shWBtn(c.w,c.r)}</div><div class="srvm">${esc(c.m)}</div>${c.s?`<div class="srvsa"><button type="button" class="dlsay" data-say="${esc(c.s)}" aria-label="Play the sentence">▶</button><span class="mute small">Sentence</span></div>`:''}${c.n?`<div class="srvnote">${esc(c.n)}</div>`:''}
    ${pr.kp&&ks.length?`<div class="srvkj"><span class="mute small">Kanji</span> ${kjChips(ks)}</div>`:''}
    ${pr.tb?(c.s?'<details class="srvtbd"><summary>Tatoeba example</summary><div class="srvtb"></div></details>':'<div class="srvtb"></div>'):''}
    <div class="srvsrc mute small">${sMined(c)?'Mined from '+esc(c.src)+' · ':''}<button type="button" class="lnk" data-ed>Edit card</button></div>`}
function sBackWire(b,c,inReview){b.onclick=e=>{const s=e.target.closest('[data-say]');if(s){dSay(s.dataset.say);return}const sw=e.target.closest('[data-shw]');if(sw){shWBtnSet(sw,shToggleW({w:c.w,r:c.r,m:c.m,seq:c.seq}));return}const k=e.target.closest('[data-kj]');if(k){kjOpen(k.dataset.kj);return}
    if(e.target.closest('[data-ed]'))srsEdit(c.id,inReview)};const tb=b.querySelector('.srvtb');if(!tb)return;
  // A card with your own sentence keeps Tatoeba folded, and looks it up only when you open it.
  const fold=tb.closest('details');if(!fold){tbBox(tb,c);return}fold.ontoggle=()=>{if(fold.open&&!tb.firstChild)tbBox(tb,c)}}

// A card's review history, newest first, with its schedule. Shown in the edit sheet.
function sHist(c){const L=['Again','Hard','Good','Easy'],rs=[...SR.revs.values()].filter(r=>r.c===c.id&&!r.undone).sort((a,b)=>b.t-a.t),q=c.q,dt=t=>new Date(t).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'});
  // Jiten reviews come in with the backup. A card brought over before they were kept says so, with how to add them.
  const nj=rs.filter(r=>r.jt).length,jt=nj?`<p class="mute small">${nj===rs.length?'All':`${nj} of`} these ${nj===1&&rs.length===1?'is':'are'} from Jiten.</p>`
    :(c.src==='Jiten'||c.jw)&&q.reps>rs.length?`<p class="mute small">${(q.reps-rs.length).toLocaleString()} review${q.reps-rs.length===1?' was':'s were'} done in Jiten. To see them here, bring in your Jiten backup again under Settings, Import, Jiten. Your cards keep their schedules.</p>`:'';
  const f=q.st===2||q.S?`<div class="sehf"><div><span>Next review</span><b>${q.st===0?'Not yet':dt(q.due)}</b></div><div><span>Stability</span><b>${q.S?Math.round(q.S*10)/10+' days':'Not yet'}</b></div><div><span>Difficulty</span><b>${q.D?Math.round(q.D*10)/10+' of 10':'Not yet'}</b></div><div><span>First studied</span><b>${q.first?dt(q.first):'Not here'}</b></div></div>
    <p class="mute small">Stability is about how long you'd remember it with a 90% chance. Difficulty goes up when you forget it and down when it's easy.</p>`:'';
  return `<details class="srsmore sehist"><summary>Review history${rs.length?` (${rs.length})`:''}</summary>${f}
    ${rs.length?`<table class="sehtab"><tr><th>Date</th><th>Answer</th><th>Time</th></tr>${rs.slice(0,100).map(r=>`<tr><td>${dt(r.t)}</td><td class="g${r.g}">${L[r.g-1]||''}</td><td>${r.d?r.d+'s':''}${r.jt?' <span class="mute small">Jiten</span>':''}</td></tr>`).join('')}</table>${rs.length>100?`<p class="mute small">Showing the latest 100 of ${rs.length}.</p>`:''}`:'<p class="mute small">No reviews here yet.</p>'}${jt}</details>`}

// Edit a card.
function srsEdit(id,inReview){const c=SR.cards.get(id);if(!c)return;dClose();
  const sh=lsheet(`<h3>${c.t==='k'?'Edit kanji card':'Edit card'}<button class="x" data-close aria-label="Close">×</button></h3>
    <label class="srsl">${c.t==='k'?'Kanji':'Word'}<input id="seW" data-nofocus lang="ja" value="${esc(c.w)}"></label><label class="srsl">Reading<input id="seR" lang="ja" value="${esc(c.r)}"></label>
    <label class="srsl">Meaning<textarea id="seM" rows="3">${esc(c.m)}</textarea></label>${c.t==='k'&&!c.s?'':`<label class="srsl">Sentence<textarea id="seS" lang="ja" rows="2">${esc(c.s)}</textarea></label>`}
    <label class="srsl">Notes (a mnemonic, a hint)<textarea id="seN" rows="2">${esc(c.n||'')}</textarea></label>
    <p class="mute small">${c.sus===2?'Acquired: it stays out of your reviews.':c.q.st===0?'New, not studied yet.':`Reviewed ${c.q.reps} time${c.q.reps===1?'':'s'}, forgotten ${c.q.lap}. ${c.q.st===2?'Next review '+new Date(c.q.due).toLocaleDateString()+'.':'In learning.'}`}${sMined(c)?' Mined from '+esc(c.src)+'.':''}${' Deck: '+esc(sDeckName(sDeckOfC(c)))+'.'}${sLeech(c)?' This card is a leech.':''}</p>
    ${sHist(c)}
    <div class="srsrow"><button type="button" class="prim" id="seOk">Save</button><button type="button" id="seSus">${c.sus===3?'Take off blacklist':c.sus===2?'Unacquire':c.sus?'Unsuspend':'Suspend'}</button>${c.sus?'':'<button type="button" id="seKn" title="You understand it without studying it, so it leaves your reviews.">Acquire</button>'}<button type="button" id="seRe">Start over</button><button type="button" class="danger" id="seDel">Delete</button></div>`);
  const E=s=>sh.el.querySelector(s),done=async()=>{await srsSave(c);sh.close();if(inReview&&sv&&sv.card&&sv.card.id===c.id){if(c.x||c.sus)sNext();else{sv.show=false;sShow(1)}}};
  E('#seOk').onclick=()=>{c.w=E('#seW').value.trim()||c.w;c.r=E('#seR').value.trim();c.m=E('#seM').value.trim();if(E('#seS'))c.s=E('#seS').value.trim();c.n=E('#seN').value.trim();done()};
  E('#seSus').onclick=()=>{c.sus=c.sus?0:1;done()};
  const kn=E('#seKn');if(kn)kn.onclick=()=>{c.sus=2;done()};
  E('#seRe').onclick=()=>{if(confirm('Start this card over as a new card?')){c.q=sQ0();done()}};
  E('#seDel').onclick=()=>{if(confirm(`Delete the card for ${c.w}?`)){c.x=1;done()}}}

// Jiten import: words and kanji from a Jiten Complete Backup, keeping each card's schedule (state, stability, difficulty,
// due date, last review). Jiten's backup names words by JMdict id and form number; the word itself is written too when the backup
// was made with "Include word readings" ticked, and otherwise is found from the id. Meanings come from Tsumiage's own dictionary.
// Mastered words come in as Acquired (sus 2: never reviewed); Blacklisted words come in blacklisted (sus 3: never reviewed or colored).
const sJt=v=>v?(+v<1e12?+v*1000:+v):0;
function sJq(x){const logs=Array.isArray(x.l)?x.l:[],st=+x.s,first=logs.reduce((m,l)=>Math.min(m,sJt(l.dt)||m),Infinity),q=sQ0();
  if(st===0&&!logs.length)return q;
  q.st=st===1?1:st===3?3:st===0?0:2;q.step=+x.sp||0;q.due=sJt(x.du)||Date.now();q.last=sJt(x.lr)||(logs.length?Math.max(...logs.map(l=>sJt(l.dt))):0);
  q.reps=logs.length||(q.st?1:0);q.lap=logs.filter(l=>+l.r===1&&+l.s===2).length;q.first=isFinite(first)?first:q.last;
  if(+x.st>0){q.S=+x.st;q.D=fClamp(+x.d||5);if(+x.sf>0){q.Sf=+x.sf;q.v=FSRS_V}}
  else if(q.st){q.S=Math.max(1,q.last?(q.due-q.last)/SDAY:30);q.D=5}
  if(st===0){q.st=0;q.due=0}if(q.st===2)q.ivl=Math.max(1,Math.round((sMid(q.due)-sMid(q.last||Date.now()))/SDAY));return q}
async function srsJiten(j,say){await SR.ready;const cards=Array.isArray(j.cards)?j.cards:null,kc=Array.isArray(j.kanjiCards)?j.kanjiCards:[];if(!cards&&!kc.length)throw new Error('not a backup');
  const now=Date.now(),put=[],res={add:0,upd:0,same:0,noText:0,byId:0,black:0,kan:0,sent:0,notes:0},byId=new Map();
  // Backups made without "Include word readings" carry only Jiten's word ids, which are JMdict ids: find the words in the dictionary.
  let ids=new Map();const bare=(cards||[]).filter(x=>x&&!(typeof x.t==='string'&&x.t.trim())&&+x.w>0);
  if(bare.length){if(say)say(`Looking up ${bare.length.toLocaleString()} words in the dictionary…`);try{ids=await dBySeq(bare.map(x=>+x.w))}catch(e){}}
  // A card already here keeps its schedule (and anything changed here, like Acquired or Suspended) unless Jiten has a newer review,
  // so bringing in the same backup again only adds the review history.
  const take=(c,x)=>{const q=sJq(x),st=+x.s,sus=st===4?3:st===5?2:st===6?1:0;
    if(c.id&&SR.cards.has(c.id)&&(q.last||0)<=(c.q.last||0)){
      // Same last review, so nothing was studied here since: put back Jiten's schedule if it was changed here (a target recall
      // change before v221 recomputed Jiten's dates), and keep what was set here, like Acquired or Suspended.
      if(q.last&&q.last===c.q.last&&q.st===c.q.st&&(q.due!==c.q.due||q.S!==c.q.S)){c.q=Object.assign({},c.q,{due:q.due,ivl:q.ivl,S:q.S,D:q.D,Sf:q.Sf,v:q.v});c.u=now;res.back=(res.back||0)+1;return true}
      res.same++;return false}c.q=q;c.sus=sus;c.u=now;return true};
  // Each review done in Jiten goes into the card's history, marked jt and never sent to the Reviews tab. Ids come from the card,
  // the time and the answer, so the same backup brought in twice adds nothing twice.
  const revs=[],rid=new Set(),logs=(c,x)=>{for(const l of (Array.isArray(x.l)?x.l:[])){const t=sJt(l.dt),g=+l.r;if(!t||!(g>=1&&g<=4))continue;
    let id='j'+c.id+'.'+t+'.'+g;while(rid.has(id))id+='+';rid.add(id);const st=l.s==null?-1:+l.s;
    revs.push({id,c:c.id,w:c.w,t,g,st:st>=0&&st<=3?st:-1,d:Math.min(120,Math.round((+l.d||0)/1000)),jt:1,sent:1})}};
  for(const x of cards||[]){if(!x)continue;if(+x.s===4)res.black++;let w=typeof x.t==='string'?x.t.trim():'',r=typeof x.k==='string'?x.k.trim():'';
    if(!w){const e=ids.get(+x.w),f=e&&dJitenForm(e,+x.r||0);if(!f){res.noText++;continue}w=f.w;r=f.r;res.byId++}let c=srsFind(w,r);
    if(c){if(take(c,x)){put.push(c);res.upd++}}
    else{c={id:sId('c'),t:'',w,r,m:'',s:'',f:'',src:'Jiten',n:'',seq:+x.w||0,a:sJt(x.ca)||now,u:now,q:sQ0(),sus:0,x:0,jw:+x.w||0};take(c,x);SR.cards.set(c.id,c);put.push(c);res.add++}
    logs(c,x);
    if(x.w)byId.set(x.w+':'+(+x.r||0),c),byId.has(String(x.w))||byId.set(String(x.w),c)}
  try{if(kc.length)await kjLoad()}catch(e){}
  for(const x of kc){if(!x||typeof x.c!=='string'||!x.c||+x.s===4)continue;const k=x.c;let c=sFindK(k);
    if(c){if(take(c,x)){put.push(c);res.kan++}logs(c,x);continue}
    const d=(KJD&&KJD[k])||null,an=d&&d[9]||'';
    c={id:sId('k'),t:'k',w:k,r:d?kjRead(k):'',m:d?d[7]||'':'',s:'',f:'',src:'Jiten',n:'',seq:0,p:d?kjParts(k).join(''):'',an:an?an.join('|'):'',a:sJt(x.ca)||now,u:now,q:sQ0(),sus:0,x:0};
    take(c,x);SR.cards.set(c.id,c);put.push(c);res.kan++;logs(c,x)}
  // The user's own sentences (the word is marked with **) and notes, for the words that came in.
  const seen=new Set();
  for(const x of (Array.isArray(j.customSentences)?j.customSentences:[]).slice().sort((a,b)=>(+a.o||0)-(+b.o||0))){if(!x||typeof x.s!=='string')continue;
    const c=byId.get(x.w+':'+(+x.r||0))||byId.get(String(x.w));if(!c||seen.has(c.id)||c.s)continue;seen.add(c.id);
    const m=x.s.match(/\*\*(.+?)\*\*/);c.s=x.s.replace(/\*\*/g,'').trim();c.f=m?m[1]:'';if(x.src&&!c.src.includes(x.src))c.src=String(x.src);c.u=now;if(!put.includes(c))put.push(c);res.sent++}
  for(const x of (Array.isArray(j.customMeanings)?j.customMeanings:[])){if(!x||typeof x.m!=='string')continue;const c=byId.get(String(x.w));if(!c||c.n)continue;c.n=x.m.trim();c.u=now;if(!put.includes(c))put.push(c);res.notes++}
  for(const x of (Array.isArray(j.kanjiNotes)?j.kanjiNotes:[])){if(!x||!x.c)continue;const c=sFindK(x.c);if(!c||c.n)continue;c.n=[x.k,x.m].filter(Boolean).join(' · ');if(!c.n)continue;c.u=now;if(!put.includes(c))put.push(c);res.notes++}
  await sPutCards(put);
  const nr=revs.filter(r=>!SR.revs.has(r.id));res.logs=nr.length;res.logsAll=revs.length;
  if(revs.length){if(say)say(`Adding ${revs.length.toLocaleString()} Jiten reviews to your card histories…`);revs.forEach(r=>SR.revs.set(r.id,r));
    for(let i=0;i<revs.length;i+=5000)await sPutRevs(revs.slice(i,i+5000))}
  srsChanged();
  // Jiten's backup doesn't say what target recall it used, but its due dates do: the recall each review card is scheduled for,
  // in Tsumiage's own memory model, sits close to that target. The middle value becomes Tsumiage's setting, so the due dates
  // that came in and the ones Tsumiage sets from now on aim for the same thing. Too few review cards: keep the setting as it is.
  {const rs=[];for(const x of cards||[]){if(!x||+x.s!==2||!(+x.st>0))continue;const q=sJq(x);const t=(q.due-q.last)/SDAY;if(q.st===2&&t>=1)rs.push(fR(t,fM(q)))}
    if(rs.length>=30){rs.sort((a,b)=>a-b);const v=Math.max(70,Math.min(97,Math.round(rs[rs.length>>1]*100)));res.ret=v;st.srs=Object.assign({},st.srs,{ret:v/100});save()}else res.ret=0}
  const need=put.filter(c=>c.t!=='k'&&!c.m);if(need.length)srsMeanings(need,say).catch(()=>{});
  return res}
// Fills in meanings from the dictionary, a few words at a time, saving as it goes.
// Words the dictionary has no entry for are listed on this device (per dictionary version), so opening the app
// doesn't look them up again every time.
const SMF=STORE+'-mfill';
function sMissGet(){try{const o=JSON.parse(localStorage.getItem(SMF)||'null');if(o&&o.v===DVER)return new Set(o.ids)}catch(e){}return new Set()}
function sMissAdd(ids){if(!ids.length)return;const s=sMissGet();ids.forEach(i=>s.add(i));try{localStorage.setItem(SMF,JSON.stringify({v:DVER,ids:[...s]}))}catch(e){}}
async function srsMeanings(list,say){let done=0,batch=[];const miss=[];const one=async c=>{try{const es=await dGet(c.w),rk=dHira(c.r||'');
    const vs=es.map(e=>dView({e,form:c.w})),v=vs.find(v=>c.seq&&v.seq===c.seq)||vs.find(v=>!rk||v.reads.some(x=>dHira(x)===rk))||vs[0];
    if(v&&!c.m){c.m=dMeaning(v);c.seq=c.seq||v.seq;if(!c.r)c.r=v.r;c.u=Date.now();batch.push(c)}else if(!v)miss.push(c.id)}catch(e){}done++};
  for(let i=0;i<list.length;i+=8){await Promise.all(list.slice(i,i+8).map(one));
    if(batch.length>=100||i+8>=list.length){const b=batch;batch=[];await sPutCards(b);if(say)say(`Adding meanings: ${done.toLocaleString()} of ${list.length.toLocaleString()} words.`)}}
  sMissAdd(miss);if(say)say(`Meanings added for ${done.toLocaleString()} words.`);if(batch.length||list.length>miss.length)srsChanged()}
// Brings kanji cards in line with the current kanji data: anchor words only where a common word exists, and no card of its own
// for a part that isn't jōyō, unless it was studied already, came from Jiten, or is a kanji in one of your words.
async function srsKanjiFix(){const ks=sLive().filter(c=>c.t==='k');if(!ks.length)return true;try{await kjLoad()}catch(e){return false}
  const inWords=new Set(sLive().filter(c=>c.t!=='k').flatMap(c=>[...c.w])),put=[],now=Date.now();
  for(const c of ks){const x=KJD[c.w];if(!x)continue;const an=x[9]?x[9].join('|'):'';let ch=false;
    if(c.src!=='Jiten'&&c.q.st===0&&!c.q.reps&&!kjTeach(c.w)&&!inWords.has(c.w)){c.x=1;ch=true}
    else{if(c.an!==an){c.an=an;ch=true}const p=kjParts(c.w).join('');if(c.p!==p){c.p=p;ch=true}}
    if(ch){c.u=now;put.push(c)}}
  if(put.length){await sPutCards(put);srsChanged()}return true}
let sJfill=0;
// Clean-up jobs wait until the first screen is up and the phone is idle. The kanji clean-up runs once per kanji data version.
const sIdle=f=>setTimeout(()=>'requestIdleCallback' in window?requestIdleCallback(f,{timeout:10000}):f(),3000);
function srsJitenWire(){if(!sJfill){sJfill=1;SR.ready.then(()=>sIdle(()=>{const KF=STORE+'-kfix';if(localStorage.getItem(KF)!==String(KJV))srsKanjiFix().then(ok=>{if(ok)try{localStorage.setItem(KF,String(KJV))}catch(e){}}).catch(()=>{});
  const miss=sMissGet(),need=sLive().filter(c=>c.t!=='k'&&!c.m&&c.src==='Jiten'&&!miss.has(c.id));if(need.length)srsMeanings(need).catch(()=>{})}))}const f=$('srsJf');if(!f)return;const out=$('srsJs'),say=t=>{out.classList.remove('err');out.textContent=t};
  f.onchange=async()=>{const file=f.files[0];if(!file)return;say('Reading the backup…');
    try{const j=JSON.parse(await file.text()),r=await srsJiten(j,say);if($('srsJk')&&$('srsJk').checked){say('Marking the kanji in words you know…');try{r.kk=await srsKanjiKnown()}catch(e){}}
      const parts=[r.add&&`${r.add.toLocaleString()} new word cards`,r.upd&&`${r.upd.toLocaleString()} word cards updated`,r.kan&&`${r.kan.toLocaleString()} kanji cards`,r.sent&&`${r.sent.toLocaleString()} of your sentences`,r.notes&&`${r.notes.toLocaleString()} notes`,r.logs&&`${r.logs.toLocaleString()} Jiten reviews into your card histories`,r.kk&&`${r.kk.toLocaleString()} kanji from words you know marked as known`].filter(Boolean);
      let t=parts.length?'Brought in '+parts.join(', ')+'.':'Nothing new to bring in.';if(r.same)t+=` ${r.same.toLocaleString()} cards here were already up to date.`;if(r.back)t+=` ${r.back.toLocaleString()} cards got Jiten's due dates back.`;
      if(r.noText)t+=` ${r.noText.toLocaleString()} words couldn't be found in the dictionary: export again with "Include word readings" ticked to bring them in.`;
      if(r.black)t+=` ${r.black.toLocaleString()} blacklisted word${r.black===1?'':'s'} came in blacklisted.`;t+=' '+sRetMsg(r);say(t);f.value=''}
    catch(e){out.classList.add('err');out.textContent="That doesn't look like a Jiten Complete Backup. On jiten.moe, go to Settings, then Vocabulary, switch Mode to Export, choose Complete Backup, tick Include word readings, and press Export Complete Vocabulary."}}}

// Words page.
// Deck rows: name, counts, new cards on or off, move up or down, show its cards, and for word lists, remove the unstarted cards.
function sDkDraw(){const el=$('wlLists');if(!el)return;const ds=sDecks(),f=v=>v.toLocaleString();
  // Every row is laid out the same: name with a ⋯ for its other actions, one line of counts (always the same four), then the
  // new-cards tick with the order arrows. An arrow that can't move is hidden, not greyed, so it doesn't read as a button.
  el.innerHTML=ds.length?ds.map((d,i)=>{const nm=esc(sDeckName(d.k)),k=esc(d.k),rm=(d.k==='genki'||d.k.startsWith('f:'))&&d.nw;
    return `<div class="dkrow${d.off?' off':''}"><div class="dkt"><b class="dkn">${nm}</b><button type="button" class="dkmore" data-dkx="${k}" aria-label="More for ${nm}" aria-expanded="false">⋯</button></div>
      <div class="dkst mute small">${f(d.n||0)} word${d.n===1?'':'s'} · ${f(d.kj||0)} kanji · ${f(d.nw||0)} new · ${f((d.due||0)+(d.lrn||0))} due</div>
      <div class="dkctl"><label class="chkrow"><input type="checkbox" data-dko="${k}"${d.off?'':' checked'}><span>Show new cards</span></label>
        <span class="dkmvs"><button type="button" class="dkmv" data-dkm="-1" data-dk="${k}" aria-label="Move ${nm} up"${i?'':' disabled'}>↑</button><button type="button" class="dkmv" data-dkm="1" data-dk="${k}" aria-label="Move ${nm} down"${i<ds.length-1?'':' disabled'}>↓</button></span></div>
      <div class="dkacts" hidden><button type="button" data-dks="${k}">Show cards</button><button type="button" data-dkr="${k}">Rename</button>${rm?`<button type="button" data-wlrm="${k}">Remove ${d.nw===d.n?'list':'unstarted'}</button>`:''}</div></div>`}).join('')
    :'<p class="mute small">No decks yet. Your decks show up here as you add cards: each word list is a deck, and so are words you mine, words from Jiten and words you add yourself.</p>';
  if(YC.dk&&!ds.some(d=>d.k===YC.dk))YC.dk=''}
function sDkSet(o){st.srs=Object.assign({},st.srs,o);save();srsDraw();srsBadge()}
function srsDraw(){const p=$('p-words');if(!p||p.hidden)return;const k=srsCounts(),pr=sPref();
  {const n=k.rev+k.lrnDue+k.nw,g=$('srsGo');g.textContent=n?`Review ${n} · about ${sMinutes(n)}`:'No reviews due right now.';g.classList.toggle('prim',!!n);g.classList.toggle('off',!n);g.disabled=!n;$('srsHelp').hidden=k.total>0}$('srsNw').value=pr.nw;$('srsMx').value=pr.mx||0;$('srsLc').value=pr.lc||0;$('srsRet').value=Math.round(pr.ret*100);$('srsNo').value=pr.no||'after';sFitShow();$('srsLook').checked=dOn();['kf','an','tb','kp','au'].forEach(k=>{const e=$('srsO-'+k);if(e)e.checked=!!pr[k]});
  $('srsToday').textContent=(k.nw?`${k.nw} new card${k.nw===1?'':'s'} left today.`:k.nwAll?(k.nwOpen.length?'No new cards left today.':'No new cards can come up right now. Their decks may be off.'):'')+((()=>{const cu=sCatchUp(k);return cu?' '+cu:k.revAll>k.rev?` ${k.revAll-k.rev} due review${k.revAll-k.rev===1?' is':'s are'} over today's limit and will wait until tomorrow.`:''})());
  ycDraw(true);try{wlDraw()}catch(e){}}
function srsCsv(){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',rows=[['Word','Reading','Meaning','Sentence','Source','Notes'],...sLive().map(c=>[c.w,c.r,c.m,c.s,c.src,c.n])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));a.download='tsumiage-cards.csv';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
(function srsBind(){const p=$('p-words');if(!p)return;
  $('srsGo').onclick=async()=>{await SR.ready;await srsKanjiAll();srsReview()};
  $('wlLists').addEventListener('click',e=>{const x=e.target.closest('[data-dkx]');if(!x)return;const a=x.closest('.dkrow').querySelector('.dkacts'),open=a.hidden;a.hidden=!open;x.setAttribute('aria-expanded',String(open))});
  $('wlLists').addEventListener('click',e=>{const s=e.target.closest('[data-dks]');if(s){YC.dk=s.dataset.dks;YC.st.clear();YC.ty='';YC.x.clear();YC.add=0;YC.tag='';YC.q='';$('srsFind').value='';const f=$('srsCardsFold');f.open=true;srsDraw();if(f.scrollIntoView)f.scrollIntoView({behavior:'smooth',block:'start'});return}
    const m=e.target.closest('[data-dkm]');if(m){const ks=sDecks().map(d=>d.k),i=ks.indexOf(m.dataset.dk),j=i+ +m.dataset.dkm;if(i<0||j<0||j>=ks.length)return;[ks[i],ks[j]]=[ks[j],ks[i]];sDkSet({dko:ks});
      const b=[...$('wlLists').querySelectorAll('[data-dkm]')].find(x=>x.dataset.dk===m.dataset.dk&&x.dataset.dkm===m.dataset.dkm);if(b&&!b.disabled)b.focus()}});
  $('wlLists').addEventListener('click',e=>{const r=e.target.closest('[data-dkr]');if(!r)return;const k=r.dataset.dkr,row=r.closest('.dkrow'),hd=row.querySelector('.dkt');row.querySelector('.dkacts').hidden=true;
    hd.innerHTML=`<input class="dkin" aria-label="Deck name" maxlength="60" value="${esc(sDeckName(k))}"><button type="button" class="prim" data-dkok>Save</button>`;
    const inp=hd.querySelector('input'),ok=()=>{const v=inp.value.trim(),n=Object.assign({},sPref().dkn||{});if(v&&v!==(SDKN[k]||(k.startsWith('f:')?k.slice(2):k)))n[k]=v;else delete n[k];sDkSet({dkn:n})};
    inp.focus();inp.select();inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();srsDraw()}};hd.querySelector('[data-dkok]').onclick=ok});
  $('wlLists').addEventListener('change',e=>{const c=e.target.closest('[data-dko]');if(!c)return;const off=new Set(sPref().dkx||[]);c.checked?off.delete(c.dataset.dko):off.add(c.dataset.dko);sDkSet({dkx:[...off]})});
  window.dLookFor=w=>{$('dictOv').hidden=false;const q=$('srsQ');q.value=w;q.dispatchEvent(new Event('input'))};
  const dOpen=()=>{$('dictOv').hidden=false;const q=$('srsQ');q.focus();q.select()},dShut=()=>{$('dictOv').hidden=true;dClose()};
  $('dictBtn').onclick=dOpen;$('dictClose').onclick=dShut;$('dictOv').addEventListener('click',e=>{if(bgTap(e,$('dictOv')))dShut()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dictOv').hidden&&!document.querySelector('.lscrim')){e.stopImmediatePropagation();if(dPop)dClose();else dShut()}});
  let lt2,ln=0;$('srsQ').oninput=e=>{clearTimeout(lt2);lt2=setTimeout(async()=>{const v=e.target.value.trim(),n=++ln,out=$('srsRes');if(!v){out.innerHTML='';return}
    const kv=dRomaji(v);let res=null;try{res=await dLookup(kv||v)}catch(x){out.innerHTML='<p class="mute small">The dictionary couldn\'t load. Check your connection.</p>';return}if(n!==ln)return;
    out.innerHTML=kv?`<p class="mute small dlrom">Looking up <span lang="ja">${esc(kv)}</span></p>`:'';if(!res){out.innerHTML=`<p class="mute small">No match${kv?' for <span lang="ja">'+esc(kv)+'</span>':''}. Type the word in Japanese (kana or kanji) or in romaji.</p>`;return}const el=dShow(res,null,out);el.classList.add('inline');dPop=null},300)};
  $('srsNw').onchange=e=>{const v=Math.max(0,Math.min(200,Math.round(+e.target.value||0)));st.srs=Object.assign({},st.srs,{nw:v});save();srsDraw();srsBadge()};
  $('srsMx').onchange=e=>{const v=Math.max(0,Math.min(9999,Math.round(+e.target.value||0)));sDkSet({mx:v})};
  $('srsLc').onchange=async e=>{const v=Math.max(0,Math.min(99,Math.round(+e.target.value||0))),was=sPref().lc||0;sDkSet({lc:v});await sLeechResched(was,v);srsDraw();srsBadge()};
  $('srsRet').onchange=async e=>{const v=Math.max(70,Math.min(97,Math.round(+e.target.value||90)));e.target.value=v;const was=sPref().ret;st.srs=Object.assign({},st.srs,{ret:v/100});save();await sRetResched(was,v/100);srsDraw();sRedrawCard()};
  $('srsLook').onchange=e=>{try{localStorage.setItem(STORE+'-look',e.target.checked?'1':'0')}catch(x){}uiPut()};
  $('srsCsv').onclick=srsCsv;srsJitenWire();
  $('srsNo').onchange=e=>sDkSet({no:e.target.value});$('srsFit').onclick=sFitGo;$('srsFitOff').onclick=()=>{const o=Object.assign({},st.srs);delete o.w;delete o.wd;st.srs=o;save();sApplyW();sFitShow();$('srsFitSt').textContent='Back to the default schedule.';srsDraw()};
  $('srsMoreGo').onclick=async()=>{await SR.ready;srsMore()};$('srsFc').ontoggle=()=>{if($('srsFc').open)srsForecast()};
  ['kf','an','tb','kp','au'].forEach(k=>{const e=$('srsO-'+k);if(e)e.onchange=async()=>{st.srs=Object.assign({},st.srs,{[k]:e.checked?1:0});save();if(k==='kf'&&e.checked){const ks=await srsKanjiAll();if(ks.length)banner(`Added ${ks.length} kanji card${ks.length===1?'':'s'} to learn before your words.`)}srsDraw();srsBadge();sRedrawCard()}})})();
setInterval(()=>{try{srsBadge()}catch(e){}},60e3);

// Sync: the sheet's Words tab holds one row per card (the newer edit of each card wins), and the Reviews tab is an append-only log.
const SWH=['ID','Word','Reading','Meaning','Sentence','Word in sentence','Source','Notes','Added','State','Due','Stability','Difficulty','Reviews','Lapses','Last review','Step','First studied','Suspended','Deleted','Updated','JMdict','Type','Parts','Anchor','Fast stability','List','Tags and bury'],
  SRH=['ID','Card','Word','Time','Grade','State before','Seconds','Undone'],SSTN=['new','learning','review','relearning'];
const sIso=ms=>ms?new Date(ms).toISOString():'',sMs=v=>{if(!v)return 0;if(typeof v==='number')return v;const t=Date.parse(v);return isNaN(t)?0:t};
const sRow=c=>[c.id,c.w,c.r,c.m,c.s,c.f||'',c.src||'',c.n||'',sIso(c.a),SSTN[c.q.st]||'new',sIso(c.q.due),c.q.S?Math.round(c.q.S*1000)/1000:'',c.q.D?Math.round(c.q.D*1000)/1000:'',c.q.reps||0,c.q.lap||0,sIso(c.q.last),c.q.step||0,sIso(c.q.first),c.sus||'',c.x?1:'',c.u,c.seq||'',c.t==='k'?'kanji':'word',c.p||'',c.an||'',c.q.Sf?Math.round(c.q.Sf*1000)/1000:'',c.wl||'',(ycTags(c).length||c.bur)?JSON.stringify({i:c.id,g:ycTags(c),b:c.bur||0}):''];
function sUnrow(x){const st0=SSTN.indexOf(String(x[9]||'new'));const c={id:String(x[0]),w:String(x[1]||''),r:String(x[2]||''),m:String(x[3]||''),s:String(x[4]||''),f:String(x[5]||''),src:String(x[6]||''),n:String(x[7]||''),a:sMs(x[8]),
  q:{st:st0<0?0:st0,due:sMs(x[10]),S:+x[11]||0,D:+x[12]||0,reps:+x[13]||0,lap:+x[14]||0,last:sMs(x[15]),step:+x[16]||0,first:sMs(x[17])||0,Sf:+x[25]||0},sus:Math.min(3,+x[18]||0),x:+x[19]?1:0,u:+x[20]||0,seq:+x[21]||0,t:x[22]==='kanji'?'k':'',p:String(x[23]||''),an:String(x[24]||''),wl:String(x[26]||'')};
  if(c.q.Sf)c.q.v=FSRS_V;
  try{const o=x[27]?JSON.parse(x[27]):null;if(o&&o.i===c.id){if(Array.isArray(o.g)&&o.g.length)c.g=o.g.map(String);if(+o.b)c.bur=+o.b}}catch(e){}
  if(c.q.st===2&&c.q.last&&c.q.due)c.q.ivl=Math.max(1,Math.round((sMid(c.q.due)-sMid(c.q.last))/SDAY));return c}
const SK2={tab:STORE+'-srstab',rows:STORE+'-srsrows-'};
async function srsTabs(id){if(ls.get(SK2.tab)===id)return;const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title);
  const add=['Words','Reviews'].filter(t=>!have.includes(t));
  if(add.length){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:add.map(t=>({addSheet:{properties:{title:t,gridProperties:{frozenRowCount:1}}}}))})});
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:add.map(t=>({range:t+'!A1',values:[t==='Words'?SWH:SRH]}))})});ls.del(SK2.rows+id)}
  ls.set(SK2.tab,id)}
async function srsSync(id){await SR.ready;
  const from=+ls.get(SK2.rows+id)||0;
  const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Words!A2:AB&ranges=Reviews!A${from+2}:H&valueRenderOption=UNFORMATTED_VALUE`);
  const [wv,rv]=r.valueRanges.map(v=>v.values||[]);
  // Cards: the newer edit wins, card by card.
  const remote=new Map();wv.forEach(x=>{if(x[0])remote.set(String(x[0]),sUnrow(x))});const got=[];
  for(const [k,c] of remote){const l=SR.cards.get(k);if(!l||c.u>l.u){SR.cards.set(k,c);got.push(c)}}
  if(got.length)await sPutCards(got);
  const push=[...SR.cards.values()].some(c=>{const x=remote.get(c.id);return !x||x.u<c.u});
  if(push){const rows=[...SR.cards.values()].sort((a,b)=>a.a-b.a).map(sRow);
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[{range:'Words!A1',values:[SWH,...rows]}]})});
    await api(`${SHEETS}/${id}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges:[`Words!A${rows.length+2}:AB`]})})}
  // Reviews: read the rows added since last time, then add this device's new ones at the end.
  const newR=[];rv.forEach(x=>{if(!x[0])return;const k=String(x[0]),l=SR.revs.get(k);if(l){if(+x[7]){if(!l.undone||!l.sent){l.undone=1;l.sent=1;newR.push(l)}}else if(!l.sent&&!l.undone){l.sent=1;newR.push(l)}return}
    const o={id:k,c:String(x[1]||''),w:String(x[2]||''),t:sMs(x[3]),g:+x[4]||0,st:SSTN.indexOf(String(x[5])),d:+x[6]||0,undone:+x[7]?1:0,sent:1};if(o.st<0)o.st=0;SR.revs.set(k,o);newR.push(o)});
  ls.set(SK2.rows+id,String(from+rv.length));
  const out=[...SR.revs.values()].filter(x=>!x.sent).sort((a,b)=>a.t-b.t);
  if(out.length){await api(`${SHEETS}/${id}/values/Reviews!A1:H:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:out.map(x=>[x.id,x.c,x.w,sIso(x.t),x.g,SSTN[x.st]||'new',x.d||0,x.undone?1:''])})});
    out.forEach(x=>{x.sent=1;newR.push(x)})}
  if(newR.length)await sPutRevs(newR);if(got.length||newR.length)srsChanged()}

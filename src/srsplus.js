// ---------- SRS additions (v226) ----------
// Your own schedule: FSRS-7 parameters fitted to your review history, kept in st.srs.w (synced with your settings). Default when unset.
const FW0=FW.slice();let sWref=0;
function sApplyW(){const w=st&&st.srs?st.srs.w:null;if(w===sWref)return;sWref=w;const src=Array.isArray(w)&&w.length===FW0.length&&w.every(x=>isFinite(x))?w:FW0;for(let i=0;i<FW.length;i++)FW[i]=src[i];sLoadC=null}

// Even days: how many review cards fall on each day from today, so a new interval can land on the lighter of the nearby days.
let sLoadC=null;
function sLoad(now=Date.now()){const k=sGen+'|'+sMid(now);if(sLoadC&&sLoadC.k===k)return sLoadC.m;const m=new Map(),t0=sMid(now);
  for(const c of SR.cards.values()){if(c.x||c.sus||c.q.st!==2||!c.q.due)continue;const d=Math.max(0,Math.round((sMid(c.q.due)-t0)/SDAY));m.set(d,(m.get(d)||0)+1)}sLoadC={k,m};return m}
function sBalance(lo,hi,want){const L=sLoad();let best=want,bl=Infinity;for(let d=Math.max(1,lo);d<=hi;d++){const l=L.get(d)||0;if(l<bl||(l===bl&&Math.abs(d-want)<Math.abs(best-want))){best=d;bl=l}}return best}

// Review order: with a big pile (over today's limit, or 200 or more due), the cards you're most likely to forget come first.
const sRecall=(c,now)=>{try{return fR((now-(c.q.last||now))/SDAY,fM(c.q))}catch(e){return 1}};
function sRevOrder(list,now,k){if(k&&(k.revAll>k.rev||k.revAll>=200))return list.map(c=>[sRecall(c,now),c]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  return list.sort((a,b)=>a.q.due-b.q.due||a.a-b.a)}
// Your pace: seconds per card over the last 30 days, and reviews a day.
let sPaceC=null;
// Reviews a day counts only the days you studied in the last 60, so a week off doesn't lower it.
function sPace(){const n=SR.revs.size;if(sPaceC&&sPaceC.n===n&&Date.now()-sPaceC.t<6e5)return sPaceC;const now=Date.now();let ds=0,dn=0,r60=0;const days=new Set();
  for(const r of SR.revs.values()){if(r.undone)continue;if(r.t>=now-30*SDAY&&r.d>0){ds+=Math.min(60,r.d);dn++}if(r.t>=sMid(now)-59*SDAY){r60++;days.add(sMid(r.t))}}
  sPaceC={n,t:now,sec:dn>=20?ds/dn:10,day:days.size?r60/days.size:0};return sPaceC}
const sMinutes=n=>{const m=Math.max(1,Math.round(n*sPace().sec/60));return m<60?m+' min':(Math.round(m/30)/2)+' h'};
// "885 due. At 150 a day, you'll be caught up around Dec 25."
function sCatchUp(k){const pr=sPref(),rate=Math.round(pr.mx||Math.max(50,sPace().day));if(k.revAll<=rate)return '';
  const days=Math.ceil(k.revAll/rate),d=new Date();d.setDate(d.getDate()+days-1);
  return `${k.revAll.toLocaleString()} reviews are due. At ${rate.toLocaleString()} a day, you'll be caught up around ${d.toLocaleDateString([],{month:'short',day:'numeric'})}. The ones you're most likely to forget come first.`}

// Forecast and recall, under SRS progress on Stats.
function srsForecast(){const box=$('srsFcBody');if(!box)return;const now=Date.now(),t0=sMid(now),L=new Array(30).fill(0);
  for(const c of sLive()){if(c.sus||c.bur>now||c.q.st===0)continue;const d=Math.max(0,Math.round((sMid(c.q.due)-t0)/SDAY));if(d<30)L[d]++}
  const mx=Math.max(1,...L.slice(1)),f=v=>v.toLocaleString(),w7=L.slice(0,7).reduce((a,b)=>a+b,0),w30=L.reduce((a,b)=>a+b,0);
  const rv=[...SR.revs.values()].filter(r=>!r.undone&&r.st===2&&r.t>=now-30*SDAY),ok=rv.filter(r=>r.g>1).length,p=sPace();
  box.innerHTML=`<div class="fcbars" role="img" aria-label="Reviews due each day for the next 30 days">${L.map((n,i)=>`<i style="height:${Math.min(100,Math.round(n/mx*100))}%" title="${i===0?'Today':i===1?'Tomorrow':'In '+i+' days'}: ${f(n)}"></i>`).join('')}</div>
    <div class="fcax mute small"><span>Today</span><span>30 days</span></div>
    <div class="fcnums"><div><b>${f(L[0])}</b><span>today</span></div><div><b>${f(w7)}</b><span>next 7 days</span></div><div><b>${f(w30)}</b><span>next 30 days</span></div></div>
    <p class="mute small" style="margin:10px 0 0">${p.sec&&p.sec!==10?`You take about ${Math.round(p.sec)} seconds a card.`:''}${L[0]>mx?` Today's bar is cut off at the top: ${f(L[0])} are due today.`:''}</p>`}

// ----- Fit the schedule to your reviews -----
// Each card's history, one review a day (the first of the day; later ones are learning steps), from cards reviewed at least twice.
function sFitData(){const by=new Map();for(const r of SR.revs.values()){if(r.undone||!r.c||!(r.g>=1&&r.g<=4))continue;let a=by.get(r.c);if(!a)by.set(r.c,a=[]);a.push(r)}
  const out=[];for(const a of by.values()){a.sort((x,y)=>x.t-y.t);const k=[];let ld=-1;for(const r of a){const d=sMid(r.t);if(d===ld)continue;ld=d;k.push([r.t,r.g])}if(k.length>=2)out.push(k)}return out}
// How well a set of parameters predicts what you remembered: average log loss over every review after the first.
function sFitLoss(seqs,w){const keep=FW.slice();for(let i=0;i<FW.length;i++)FW[i]=w[i];let s=0,n=0;
  try{for(const h of seqs){let q={st:0,S:0,D:0};let last=h[0][0];const m0=fStep(q,0,h[0][1]);q={S:m0.S,Sf:m0.Sf,D:m0.D,v:FSRS_V};
    for(let i=1;i<h.length;i++){const t=(h[i][0]-last)/SDAY,m=fM(q),R=Math.min(.9999,Math.max(1e-4,fR(t,m))),y=h[i][1]>1?1:0;s-=y?Math.log(R):Math.log(1-R);n++;
      const nm=fStep(q,t,h[i][1]);q={S:nm.S,Sf:nm.Sf,D:nm.D,v:FSRS_V};last=h[i][0]}}}
  finally{for(let i=0;i<FW.length;i++)FW[i]=keep[i]}return n?s/n:Infinity}
// Parameters that are fitted: first-answer memory (0-3), how fast memory grows and falls (7-12), Hard and Easy (13, 14).
const SFIT=[0,1,2,3,7,8,9,10,11,12,13,14];
async function sFitRun(say){const all=sFitData(),N=all.reduce((a,h)=>a+h.length-1,0);if(N<1000)return{few:N};
  // Shuffle the same way each time, then fit on up to 3,000 cards and check on others.
  let seed=12345;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const sh=all.map(h=>[rnd(),h]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const fit=sh.slice(0,Math.min(3000,Math.floor(sh.length*.8))),test=sh.slice(fit.length,fit.length+3000);
  const base=FW0.slice();let w=(Array.isArray(st.srs&&st.srs.w)?st.srs.w:FW0).slice(),cur=sFitLoss(fit,w);const lo=i=>i<4?.01:base[i]*.2,hi=i=>i<4?100:Math.max(base[i]*5,.5);
  let step=.3;for(let round=0;round<7;round++){for(const i of SFIT){for(const dir of [1,-1]){const v=Math.min(hi(i),Math.max(lo(i),w[i]*(1+dir*step)+(w[i]===0?dir*.05:0)));if(v===w[i])continue;
        const t=w.slice();t[i]=v;const l=sFitLoss(fit,t);if(l<cur-1e-6){w=t;cur=l;break}}}
    step*=.6;say&&say(`Fitting your schedule… ${Math.round((round+1)/7*100)}%`);await new Promise(r=>setTimeout(r,0))}
  const before=sFitLoss(test.length?test:fit,FW0),after=sFitLoss(test.length?test:fit,w);
  // What it changes: the average next interval after a Good on your review cards, before and after.
  const rc=sLive().filter(c=>c.q.st===2&&!c.sus&&c.q.S).slice(0,2000),ivl=ww=>{const keep=FW.slice();for(let i=0;i<FW.length;i++)FW[i]=ww[i];const a=[];
    try{for(const c of rc){const t=Math.max(0,(c.q.due-c.q.last)/SDAY);a.push(fIvl(fStep(c.q,t,3)))}}finally{for(let i=0;i<FW.length;i++)FW[i]=keep[i]}a.sort((x,y)=>x-y);return a.length?a[a.length>>1]:0};
  return{w,n:N,cards:all.length,used:fit.length,before,after,gain:before>0?(before-after)/before:0,ivl0:ivl(Array.isArray(st.srs&&st.srs.w)?st.srs.w:FW0),ivl1:ivl(w)}}
function sFitShow(){const now=$('srsFitNow'),off=$('srsFitOff');if(!now)return;const on=Array.isArray(st.srs&&st.srs.w);
  now.textContent=on?`Your schedule is fitted to your reviews${st.srs.wd?' ('+new Date(st.srs.wd).toLocaleDateString([],{month:'short',day:'numeric'})+')':''}.`:'You use the default FSRS schedule. Once you have 1,000 reviews, including ones brought in from Jiten, it can be fitted to how you remember.';off.hidden=!on}
async function sFitGo(){const btn=$('srsFit'),out=$('srsFitSt'),say=t=>out.textContent=t;btn.disabled=true;say('Fitting your schedule…');await new Promise(r=>setTimeout(r,30));
  try{const r=await sFitRun(say);if(r.few!=null){say(`This needs 1,000 reviews after a card's first one. You have ${r.few.toLocaleString()} so far.`);return}
    const pct=Math.round(r.gain*100);if(pct<1){say(`Checked ${r.n.toLocaleString()} reviews. The default schedule already fits you, so nothing changes.`);return}
    out.innerHTML=`<p>Checked ${r.n.toLocaleString()} reviews on ${r.cards.toLocaleString()} cards. The fitted schedule predicts what you remember ${pct}% better. After a Good, a typical card's next wait would be ${sDaysTxt(r.ivl1)} instead of ${sDaysTxt(r.ivl0)}. It applies from each card's next review.</p><div class="srsrow"><button type="button" class="prim" id="srsFitOk">Use it</button><button type="button" id="srsFitNo">Keep the current one</button></div>`;
    $('srsFitOk').onclick=()=>{st.srs=Object.assign({},st.srs,{w:r.w.map(x=>Math.round(x*1e5)/1e5),wd:Date.now()});save();sApplyW();sFitShow();say('Your schedule now fits your reviews.');srsDraw();srsBadge()};
    $('srsFitNo').onclick=()=>say('Nothing changed.')}
  catch(e){say('Fitting stopped. Nothing changed.')}finally{btn.disabled=false}}

const sDaysTxt=d=>d<60?Math.round(d)+' days':d<730?Math.round(d/30.4)+' months':(Math.round(d/365*10)/10)+' years';
// ----- Study more: review cards early without changing their schedules -----
function srsMore(){const ds=sDecks(),tags=ycAllTags();
  const sh=lsheet(`<h3>Study more<button class="x" data-close aria-label="Close">×</button></h3>
    <p class="mute small">Practice cards before they're due. Your answers here don't change when cards come back.</p>
    <label class="srsl">Deck<select id="smDk"><option value="">All decks</option>${ds.map(d=>`<option value="${esc(d.k)}">${esc(sDeckName(d.k))}</option>`).join('')}</select></label>
    ${tags.length?`<label class="srsl">Tag<select id="smTg"><option value="">Any tag</option>${tags.map(t=>`<option>${esc(t)}</option>`).join('')}</select></label>`:''}
    <label class="srsl">Which cards<select id="smWh"><option value="soon">Due in the next 7 days</option><option value="miss">Forgotten in the last 7 days</option><option value="any">Any card in reviews</option></select></label>
    <label class="srsl">How many<select id="smN"><option>20</option><option selected>50</option><option>100</option></select></label>
    <p class="mute small" id="smC"></p><div class="srsrow"><button type="button" class="prim" id="smGo">Start</button></div>`);
  const E=s=>sh.el.querySelector(s),pick=()=>{const now=Date.now(),dk=E('#smDk').value,tg=E('#smTg')?E('#smTg').value:'',wh=E('#smWh').value;
    let cs=sLive().filter(c=>!c.sus&&c.q.st!==0&&(!dk||sDeckOfC(c)===dk)&&(!tg||ycTags(c).includes(tg)));
    if(wh==='soon')cs=cs.filter(c=>c.q.due>now&&c.q.due<=sDayDue(now,8)).sort((a,b)=>a.q.due-b.q.due);
    else if(wh==='miss'){const miss=new Set();for(const r of SR.revs.values())if(!r.undone&&r.g===1&&r.t>=now-7*SDAY)miss.add(r.c);cs=cs.filter(c=>miss.has(c.id))}
    else cs=cs.map(c=>[Math.random(),c]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);return cs};
  const count=()=>{const n=pick().length;E('#smC').textContent=`${n.toLocaleString()} card${n===1?'':'s'} to pick from.`;E('#smGo').disabled=!n};
  ['#smDk','#smTg','#smWh'].forEach(s=>{const x=E(s);if(x)x.onchange=count});count();
  E('#smGo').onclick=()=>{const q=pick().slice(0,+E('#smN').value);sh.close();if(q.length)srsReview(q)}}

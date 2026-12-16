// ---------- Charts > Sessions: sources, time of day, session length ----------
// Built from the sessions in History, so imported time and time from before sessions were kept isn't in it.
let inView='src',inRange=30;
function inSessions(){const a=st.ss||[];if(!inRange)return a.slice();const from=key(new Date(today().getTime()-(inRange-1)*864e5));return a.filter(s=>s[1]>=from)}
const inRngName=()=>inRange===7?'the last 7 days':inRange===30?'the last 30 days':inRange===365?'the last 12 months':'all time';
function inBar(lab,m,max,tot,extra,data){const w=max?Math.max(2,m/max*100):0;return `<${data?'button type="button" '+data:'div'} class="inrow"><span class="inl">${lab}${extra||''}</span><span class="inb"><i style="width:${w.toFixed(1)}%"></i></span><span class="inv">${dur(m)}${tot?` <small>${Math.round(m/tot*100)}%</small>`:''}</span></${data?'button':'div'}>`}
function inDraw(){const card=$('inCard');if(!card)return;card.hidden=!(st.ss||[]).length;if(card.hidden)return;
  card.querySelectorAll('.inseg button').forEach(b=>b.setAttribute('aria-selected',b.dataset.in===inView));
  // Sessions are only kept from the day the app started keeping them, and imports bring in daily totals, not sessions.
  // So a span that would show the same sessions as a shorter one isn't offered, and the card says when sessions start.
  const f0=(st.ss||[]).reduce((m,x)=>x[1]&&(!m||x[1]<m)?x[1]:m,''),span=f0?Math.round((today()-parse(f0))/864e5)+1:1,R=[7,30,365,0],k=R.findIndex(r=>!r||r>=span),shown=R.slice(0,k+1);
  if(!shown.includes(inRange))inRange=shown[shown.length-1];
  card.querySelectorAll('.inrng button').forEach(b=>{b.hidden=!shown.includes(+b.dataset.r);b.setAttribute('aria-pressed',+b.dataset.r===inRange)});
  card.querySelector('.inrng').hidden=shown.length<2;
  const nt=$('inNote');if(nt){nt.hidden=span>365;nt.textContent=`Sessions start ${parse(f0||key(today())).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}. Time imported from Jiten and other apps comes in as daily totals, so it shows in the charts below, not here.`}
  const a=inSessions(),box=$('inBody');
  if(!a.length){box.innerHTML=`<p class="mute">No sessions in ${inRngName()}.</p>`;return}
  box.innerHTML=inView==='time'?inTime(a):inView==='len'?inLen(a):inSrc(a)}
function inSrc(a){const tot=a.reduce((p,s)=>p+s[4],0),by=(f)=>{const m=new Map();a.forEach(s=>{const k=f(s);if(k)m.set(k,(m.get(k)||0)+s[4])});return[...m.entries()].sort((x,y)=>y[1]-x[1])};
  const src=by(s=>ssSrc(s)||'Other'),ttl=by(s=>s[5]),lis=a.filter(s=>s[3]===1).reduce((p,s)=>p+s[4],0);
  const sMax=src.length?src[0][1]:0,tMax=ttl.length?ttl[0][1]:0;
  return `<div class="figs infigs"><div class="fig1"><b>${dur(tot)}</b><span>${a.length} ${a.length===1?'session':'sessions'}</span></div><div class="fig1"><b>${dur(lis)}</b><span>Listening</span></div></div>
    <h4 class="ih">Where</h4>${src.slice(0,8).map(([k,m])=>inBar(esc(k),m,sMax,tot)).join('')}
    ${ttl.length?`<h4 class="ih">What</h4>${ttl.slice(0,10).map(([k,m])=>inBar(esc(k),m,tMax,tot,'',`data-hi="${esc(k)}" title="See these sessions"`)).join('')}${ttl.length>10?`<p class="mute small" style="margin:6px 0 0">And ${ttl.length-10} more in History.</p>`:''}`:''}`}
// Minutes spread over the hours each session ran, by weekday (Monday first) and hour.
function inGrid(a){const g=Array.from({length:7},()=>new Array(24).fill(0));let n=0;
  a.forEach(s=>{if(!s[2])return;n++;const st0=s[2],end=Math.max(s[8]||0,st0+s[4]*60000),span=end-st0;let t=st0;
    while(t<end){const d=new Date(t),nx=new Date(d);nx.setMinutes(0,0,0);nx.setHours(nx.getHours()+1);const e=Math.min(end,nx.getTime());g[(d.getDay()+6)%7][d.getHours()]+=s[4]*(e-t)/span;t=e}});return{g,n}}
const IN_DAY=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],IN_DAYL=['Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays','Sundays'];
const inHr=h=>h===0?'12 am':h<12?h+' am':h===12?'12 pm':(h-12)+' pm';
function inTime(a){const{g,n}=inGrid(a);if(!n)return '<p class="mute">None of these sessions has a start time. Sessions from the timer, players, readers and the extension do.</p>';
  let max=0,bi=0,bh=0;g.forEach((r,i)=>r.forEach((v,h)=>{if(v>max){max=v;bi=i;bh=h}}));
  const hrs=new Array(24).fill(0);g.forEach(r=>r.forEach((v,h)=>hrs[h]+=v));const part=h=>h<5?'late at night':h<12?'in the morning':h<17?'in the afternoon':h<21?'in the evening':'at night';
  let pk=0;hrs.forEach((v,h)=>{if(v>hrs[pk])pk=h});
  const cells=g.map((r,i)=>`<div class="ingr"><span class="ingd">${IN_DAY[i]}</span>${r.map((v,h)=>`<i${v?` style="opacity:${(.22+.78*v/max).toFixed(2)}"`:' class="z"'} title="${IN_DAY[i]} ${inHr(h)}: ${dur(v)}"></i>`).join('')}</div>`).join('');
  return `<p class="ingcap">Most of your time is ${part(pk)}, around ${inHr(pk)}. Your busiest hour is ${IN_DAYL[bi]} at ${inHr(bh)}.</p>
    <div class="ingrid" role="img" aria-label="Minutes by weekday and hour">${cells}<div class="ingr inax"><span class="ingd"></span>${hrs.map((v,h)=>`<b>${h%6===0?inHr(h).replace(' ',''):''}</b>`).join('')}</div></div>
    <p class="mute small" style="margin:8px 0 0">The stronger the color, the more time in that hour. From ${n} ${n===1?'session':'sessions'} in ${inRngName()}.</p>`}
function inLen(a){const B=[['Under 15 min',0,15],['15 to 30 min',15,30],['30 min to 1 hour',30,60],['1 to 2 hours',60,120],['2 hours or more',120,1e9]];
  const c=B.map(([l,lo,hi])=>a.filter(s=>s[4]>=lo&&s[4]<hi).length),max=Math.max(...c),m=a.map(s=>s[4]).sort((x,y)=>x-y),med=m[Math.floor((m.length-1)/2)],L=a.reduce((p,s)=>s[4]>p[4]?s:p,a[0]);
  return `<div class="figs infigs"><div class="fig1"><b>${dur(med)}</b><span>Typical session</span></div><div class="fig1"><b>${dur(L[4])}</b><span>Longest</span></div><div class="fig1"><b>${a.length}</b><span>Sessions</span></div></div>
    ${B.map(([l],i)=>`<div class="inrow"><span class="inl">${l}</span><span class="inb"><i style="width:${max?Math.max(c[i]?2:0,c[i]/max*100).toFixed(1):0}%"></i></span><span class="inv">${c[i]}</span></div>`).join('')}
    <p class="mute small" style="margin:8px 0 0">Longest: ${esc(ssLabel(L))}, ${parse(L[1]).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}. Breaks under 30 minutes stay in one session.</p>`}
$('inCard').onclick=e=>{const v=e.target.closest('[data-in]'),r=e.target.closest('[data-r]'),h=e.target.closest('[data-hi]');
  if(v){inView=v.dataset.in;inDraw()}else if(r){inRange=+r.dataset.r;inDraw()}else if(h)histFor(h.dataset.hi)};

// ---------- Progress: next hours milestone ----------
const MS_H=[10,25,50,100,150,200,250,300,400,500,750,1000,1500,2000,2500,3000,4000,5000,7500,10000];
function msDraw(){const el=$('nextMs');if(!el)return;const h=badgeVals().h,nx=MS_H.find(x=>x>h);if(!nx||!st.days.some(r=>r[1]||r[2]||r[3])){el.hidden=true;return}
  const prev=[0,...MS_H].filter(x=>x<=h).pop()||0,s=series().slice(-30),avg=s.reduce((p,x)=>p+tot(x),0)/30,left=(nx-h)*60;
  let when='';if(avg>=1){const d=new Date(today().getTime()+Math.ceil(left/avg)*864e5);when=`Around ${d.toLocaleDateString('en-US',Math.ceil(left/avg)<60?{month:'long',day:'numeric'}:{month:'long',year:'numeric'})} at your 30-day pace of ${dur(avg)} a day.`}
  else when='Log some time this month and a date shows up here.';
  el.hidden=false;el.innerHTML=`<div class="lab"><span>Next: <b>${nx.toLocaleString()} hours</b></span><span>${Math.max(1,Math.round(nx-h)).toLocaleString()} to go</span></div><div class="trk"><div class="fill" style="width:${Math.min(100,(h-prev)/(nx-prev)*100).toFixed(1)}%"></div></div><p class="mute small" style="margin:6px 0 0">${when}</p>`}

// ---------- Today: monthly and yearly goals (hours, off when blank) ----------
function myDraw(){const t=today(),box=$('myBars');if(!box)return;$('mGoal').value=st.mgoal||'';$('yGoal').value=st.ygoal||'';
  const s=series(),mk=key(new Date(t.getFullYear(),t.getMonth(),1)),yk=t.getFullYear()+'-01-01',sum=k=>s.filter(x=>key(x.d)>=k).reduce((p,x)=>p+tot(x),0);
  // Pace counts the days before today, from the first day logged if that came later in the month or year, so starting mid-year doesn't read as far behind.
  const first=s.find(x=>tot(x)>0),f0=first?new Date(first.d.getFullYear(),first.d.getMonth(),first.d.getDate()):t,
    frac=(a,b)=>{const st0=f0>a?f0:a,span=(b-st0)/864e5,done=(t-st0)/864e5;return span>0?Math.max(0,done)/span:1};
  const bar=(lab,m,g,frac)=>{const gm=g*60,on=m/gm,pace=on>=1?' · Done':on>=frac?' · On pace':'';return `<div class="lab"><span>${lab}${pace}</span><span>${dur(m)} of ${dur(gm)}</span></div><div class="trk"><div class="fill" style="width:${Math.min(100,on*100).toFixed(1)}%;background:#4ade80"></div></div>`};
  box.innerHTML=(st.mgoal?bar(t.toLocaleDateString('en-US',{month:'long'}),sum(mk),st.mgoal,frac(new Date(t.getFullYear(),t.getMonth(),1),new Date(t.getFullYear(),t.getMonth()+1,1))):'')+(st.ygoal?bar(String(t.getFullYear()),sum(yk),st.ygoal,frac(new Date(t.getFullYear(),0,1),new Date(t.getFullYear()+1,0,1))):'');box.hidden=!box.innerHTML}
function goalIn(id,k,max){$(id).onchange=()=>{const raw=$(id).value.trim(),v=parseFloat(raw);if(!raw||v===0){st[k]=null;refresh()}else if(v>0&&v<=max){st[k]=Math.round(v*4)/4;refresh()}else $(id).value=st[k]||''}}
goalIn('mGoal','mgoal',744);goalIn('yGoal','ygoal',8784);

// ---------- Settings: sessions as CSV ----------
$('exSess').onclick=()=>{const rows=ssNorm(st.ss).map(x=>[x[1],x[2]?ssClock(x[2]):'',SS_CAT[x[3]],x[4],x[5],x[6],x[9]]);
  dl(`tsumiage-sessions-${stamp()}.csv`,csvOut([['Date','Start','Activity','Minutes','Title','Source','Counts toward'],...rows]),'text/csv');say('exSt',rows.length?'Sessions downloaded.':'No sessions yet. The file has just the headings.')};

function insRefresh(){myDraw();msDraw();if(!$('p-charts').hidden)inDraw();if(!$('p-hist').hidden)histDraw()}

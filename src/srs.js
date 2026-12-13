// ---------- SRS: word cards and reviews ----------
// Cards come from the word lookup (with the sentence they were found in) or from the Words page.
// Scheduling is FSRS-5 (Free Spaced Repetition Scheduler, open algorithm by Jarrett Ye and the open-spaced-repetition project),
// written here from its published formulas with its default parameters. Cards and reviews live in this browser (IndexedDB)
// and sync to the Words and Reviews tabs of the Tsumiage sheet.
const SDB='tsumiage-srs',SDAY=864e5,SMIN=6e4;
const FW=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621],FDEC=-0.5,FFAC=19/81;
const fClamp=d=>Math.min(10,Math.max(1,d)),fR=(t,S)=>Math.pow(1+FFAC*t/S,FDEC),fD0=g=>fClamp(FW[4]-Math.exp(FW[5]*(g-1))+1);
const fND=(D,g)=>fClamp(FW[7]*fD0(4)+(1-FW[7])*(D+(-FW[6]*(g-3))*(10-D)/9));
const fSR=(D,S,R,g)=>S*(1+Math.exp(FW[8])*(11-D)*Math.pow(S,-FW[9])*(Math.exp(FW[10]*(1-R))-1)*(g===2?FW[15]:1)*(g===4?FW[16]:1));
const fSF=(D,S,R)=>Math.min(S,FW[11]*Math.pow(D,-FW[12])*(Math.pow(S+1,FW[13])-1)*Math.exp(FW[14]*(1-R)));
const fSS=(S,g)=>Math.max(.01,S*Math.exp(FW[17]*(g-3+FW[18])));
const SLS=[1,10],SRS_RL=[10];
const sPref=()=>Object.assign({nw:10,ret:.9},st.srs||{});
// Days until the next review at the chosen retention, with a little spread so cards added together don't stay together.
function fIvl(S,fz){const r=sPref().ret,d=S/FFAC*(Math.pow(r,1/FDEC)-1);let n=Math.max(1,Math.round(d));if(fz&&n>=3){const f=Math.max(1,Math.round(n*.05));n+=Math.round((fz-.5)*2*f)}return Math.min(36500,Math.max(1,n))}
const sMid=ms=>{const d=new Date(ms);d.setHours(0,0,0,0);return d.getTime()};
const sDayDue=(now,n)=>{const d=new Date(sMid(now));d.setDate(d.getDate()+n);return d.getTime()};
// The card's next state after a grade (1 Again, 2 Hard, 3 Good, 4 Easy). Pure: returns a new state and the wait as text.
function fNext(q,g,now,fz){q=Object.assign({st:0,S:0,D:0,reps:0,lap:0,last:0,step:0,due:0},q);const o=Object.assign({},q);o.reps++;o.last=now;
  const t=q.last?(now-q.last)/SDAY:0,grad=days=>{o.st=2;o.step=0;o.ivl=days;o.due=sDayDue(now,days)};
  const ivls=()=>{const v=[2,3,4].map(x=>{let S;if(q.st===0)S=FW[x-1];else if(t<1)S=fSS(q.S,x);else S=fSR(q.D,q.S,fR(t,q.S),x);return fIvl(S,fz)});
    v[0]=Math.min(v[0],v[1]);v[1]=Math.max(v[1],v[0]+(q.st===2?1:0));v[2]=Math.max(v[2],v[1]+1);return v};
  if(q.st===0){o.S=FW[g-1];o.D=fD0(g);o.first=now;
    if(g===1){o.st=1;o.step=0;o.due=now+SLS[0]*SMIN}else if(g===2){o.st=1;o.step=0;o.due=now+(SLS[0]+SLS[1])/2*SMIN}
    else if(g===3){o.st=1;o.step=1;o.due=now+SLS[1]*SMIN}else grad(ivls()[2])}
  else if(q.st===1||q.st===3){const steps=q.st===1?SLS:SRS_RL;o.S=t<1?fSS(q.S,g):g===1?fSF(q.D,q.S,fR(t,q.S)):fSR(q.D,q.S,fR(t,q.S),g);o.D=fND(q.D,g);
    if(g===1){o.step=0;o.due=now+steps[0]*SMIN}else if(g===2){o.due=now+(q.step===0&&steps.length>1?(steps[0]+steps[1])/2:steps[q.step]||steps[0])*SMIN}
    else if(g===3&&q.step+1<steps.length){o.step=q.step+1;o.due=now+steps[o.step]*SMIN}else{const v=ivls();grad(g===4?v[2]:Math.min(v[1],Math.max(1,fIvl(o.S,fz))))}}
  else{const R=fR(t,q.S);o.D=fND(q.D,g);
    if(g===1){o.S=t<1?fSS(q.S,1):fSF(q.D,q.S,R);o.lap++;o.st=3;o.step=0;o.due=now+SRS_RL[0]*SMIN}
    else{o.S=t<1?fSS(q.S,g):fSR(q.D,q.S,R,g);grad(ivls()[g-2])}}
  return o}
const sWait=(o,now)=>{const m=Math.round((o.due-now)/SMIN);if(o.st!==2)return m<60?Math.max(1,m)+'m':Math.round(m/60)+'h';const d=o.ivl;return d<31?d+'d':d<365?Math.round(d/30.4*10)/10+'mo':Math.round(d/365*10)/10+'y'};

// Storage.
let sDbP=null;const SR={cards:new Map(),revs:new Map(),ready:null};
function sDb(){return sDbP||(sDbP=new Promise((ok,no)=>{const r=indexedDB.open(SDB,1);r.onupgradeneeded=()=>{const d=r.result;['cards','revs'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'})})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function sIdb(s,mode,fn){const db=await sDb();return new Promise((ok,no)=>{const t=db.transaction(s,mode),q=fn(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
const sPutCards=a=>a.length?sIdb('cards','readwrite',o=>{a.forEach(c=>o.put(c))}):Promise.resolve(),sPutRevs=a=>a.length?sIdb('revs','readwrite',o=>{a.forEach(r=>o.put(r))}):Promise.resolve();
SR.ready=(async()=>{try{(await sIdb('cards','readonly',o=>o.getAll())||[]).forEach(c=>SR.cards.set(c.id,c));(await sIdb('revs','readonly',o=>o.getAll())||[]).forEach(r=>SR.revs.set(r.id,r))}catch(e){}setTimeout(()=>{try{srsBadge()}catch(e){}},0)})();
const sId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sLive=()=>[...SR.cards.values()].filter(c=>!c.x);
function srsFind(w,r){for(const c of SR.cards.values())if(!c.x&&c.w===w&&(c.r===r||!r))return c;return null}
let sSyncT=null;function srsChanged(){try{srsBadge();if(!$('p-words').hidden)srsDraw()}catch(e){}
  try{if(window.__syncReady&&everSigned()&&tokenOk()){clearTimeout(sSyncT);sSyncT=setTimeout(()=>{if(!syncing)sync();else again=true},2000)}}catch(e){}}
async function srsAdd(o){await SR.ready;const now=Date.now(),c={id:sId('c'),w:o.w,r:o.r||'',m:o.m||'',s:o.s||'',f:o.f||'',src:o.src||'',n:'',seq:o.seq||0,a:now,u:now,q:{st:0,S:0,D:0,reps:0,lap:0,last:0,step:0,due:0},sus:0,x:0};
  SR.cards.set(c.id,c);await sPutCards([c]);banner(`Added ${c.w} to your cards.`);srsChanged();return c}
async function srsSave(c){c.u=Date.now();SR.cards.set(c.id,c);await sPutCards([c]);srsChanged()}

// Today's queue: cards in learning that are due, then reviews, then new cards up to the daily limit.
function srsCounts(now=Date.now()){const cs=sLive().filter(c=>!c.sus),t0=sMid(now),tk=key(today());
  const lrn=cs.filter(c=>(c.q.st===1||c.q.st===3)),rev=cs.filter(c=>c.q.st===2&&c.q.due<=now),nwToday=cs.filter(c=>c.q.first&&c.q.first>=t0).length,nw=cs.filter(c=>c.q.st===0);
  const left=Math.max(0,sPref().nw-nwToday);return{lrnDue:lrn.filter(c=>c.q.due<=now).length,lrn:lrn.length,rev:rev.length,nw:Math.min(left,nw.length),nwAll:nw.length,nwToday,total:cs.length,
    mature:cs.filter(c=>c.q.st===2&&(c.q.S||0)>=21).length,tk}}
function srsNextCard(now=Date.now(),ahead=false){const cs=sLive().filter(c=>!c.sus);
  const l=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now).sort((a,b)=>a.q.due-b.q.due);if(l.length)return l[0];
  const r=cs.filter(c=>c.q.st===2&&c.q.due<=now).sort((a,b)=>a.q.due-b.q.due||a.a-b.a);if(r.length)return r[0];
  const k=srsCounts(now);if(k.nw>0){const n=cs.filter(c=>c.q.st===0).sort((a,b)=>a.a-b.a);if(n.length)return n[0]}
  if(ahead){const la=cs.filter(c=>(c.q.st===1||c.q.st===3)&&c.q.due<=now+20*SMIN).sort((a,b)=>a.q.due-b.q.due);if(la.length)return la[0]}
  return null}
function srsBadge(){const b=$('srsBadge');if(!b)return;const k=srsCounts(),n=k.lrnDue+k.rev+k.nw;b.textContent=n>99?'99+':n;b.hidden=!n}

// Review screen.
let sv=null;
function sHl(s,f,w){const e=esc(s);for(const x of [f,w])if(x&&s.includes(x)){const i=s.indexOf(x);return esc(s.slice(0,i))+'<b>'+esc(x)+'</b>'+esc(s.slice(i+x.length))}return e}
function srsCommit(final){if(!sv)return;const left=sv.ms-sv.done*SMIN,m=Math.floor(left/SMIN)+(final&&left%SMIN>=30e3?1:0);if(m<1)return;sv.done+=m;
  const d=key(today());let r=st.days.find(x=>x[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}r[1]=(r[1]||0)+m;refresh()}
function srsClose(){if(!sv)return;srsCommit(true);clearInterval(sv.tick);document.removeEventListener('keydown',sv.kd,true);sv.el.remove();sv=null;dClose();srsChanged()}
function srsReview(){if(sv)return;const el=document.createElement('div');el.id='srv';el.className='srv';el.setAttribute('role','dialog');el.setAttribute('aria-label','Review');
  el.innerHTML=`<div class="srvbar"><button type="button" class="srvx" aria-label="Close reviews">×</button><span class="srvn" id="srvN"></span><span class="srvt" id="srvT"></span><button type="button" id="srvU" disabled>Undo</button></div>
    <div class="srvc" id="srvC"></div><div class="srvf" id="srvF"></div>`;document.body.append(el);
  sv={el,card:null,show:false,ms:0,done:0,last:Date.now(),seen:Date.now(),undo:null,n:0};
  sv.tick=setInterval(()=>{if(!sv)return;const now=Date.now();if(document.visibilityState==='visible'&&now-sv.last<90e3){sv.ms+=1000;if(sv.ms-sv.done*SMIN>=SMIN*2)srsCommit(false)}
    const s=Math.floor(sv.ms/1000);$('srvT').textContent=Math.floor(s/60)+':'+pad(s%60)},1000);
  const act=()=>{if(sv)sv.last=Date.now()};el.addEventListener('pointerdown',act);
  sv.kd=e=>{if(!sv||document.querySelector('.lscrim'))return;act();if(e.target.closest&&e.target.closest('input,textarea,select'))return;
    if(e.key==='Escape'){if(dPop)return;e.preventDefault();srsClose();return}
    if(!sv.show&&(e.key===' '||e.key==='Enter')){e.preventDefault();sShow();return}
    if(sv.show&&/^[1-4]$/.test(e.key)){e.preventDefault();sGrade(+e.key);return}if(sv.show&&(e.key===' '||e.key==='Enter')){e.preventDefault();sGrade(3);return}
    if(e.key==='z'||e.key==='u')sUndo()};document.addEventListener('keydown',sv.kd,true);
  el.querySelector('.srvx').onclick=srsClose;$('srvU').onclick=sUndo;sNext()}
function sNext(){if(!sv)return;dClose();const now=Date.now(),c=srsNextCard(now,true),k=srsCounts(now);sv.card=c;sv.show=false;sv.seen=now;sv.fz=Math.random();
  $('srvN').innerHTML=`<span class="b">${k.nw}</span> new · <span class="r">${k.lrnDue}</span> learning · <span class="g">${k.rev}</span> due`;
  if(!c){const later=sLive().filter(x=>!x.sus&&(x.q.st===1||x.q.st===3)).sort((a,b)=>a.q.due-b.q.due)[0];
    $('srvC').innerHTML=`<div class="srvdone"><b>${sv.n?'Done for now':'Nothing to review'}</b><p class="mute">${sv.n?`You reviewed ${sv.n} card${sv.n===1?'':'s'}.`:''}${later?` A card in learning comes back ${new Date(later.q.due).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`:k.nwAll&&!k.nw?' You have reached today\'s new cards. You can change the number on the Words page.':''}</p></div>`;
    $('srvF').innerHTML=`<button type="button" class="prim" id="srvEnd">Close</button>`;$('srvEnd').onclick=srsClose;return}
  const tag=c.q.st===0?'<span class="srvtag b">New</span>':c.q.st===2?'':'<span class="srvtag r">Learning</span>';
  $('srvC').innerHTML=`${tag}<div class="srvw" lang="ja">${esc(c.w)}</div>${c.s?`<div class="srvs" lang="ja">${sHl(c.s,c.f,c.w)}</div>`:''}<div class="srvback" id="srvB" hidden></div>`;
  $('srvF').innerHTML=`<button type="button" class="prim srvshow" id="srvS">Show answer</button>`;$('srvS').onclick=sShow}
function sShow(){if(!sv||!sv.card||sv.show)return;sv.show=true;const c=sv.card,now=Date.now(),b=$('srvB');
  b.hidden=false;b.innerHTML=`<div class="srvr" lang="ja">${esc(c.r&&c.r!==c.w?c.r:'')}<button type="button" class="dlsay" aria-label="Say it" id="srvSay">▶</button></div><div class="srvm">${esc(c.m)}</div>${c.n?`<div class="srvnote">${esc(c.n)}</div>`:''}
    <div class="srvsrc mute small">${c.src?'From '+esc(c.src)+' · ':''}<button type="button" class="lnk" id="srvEd">Edit card</button></div>`;
  $('srvSay').onclick=()=>dSay(c.r||c.w);$('srvEd').onclick=()=>srsEdit(c.id,true);
  const L=['Again','Hard','Good','Easy'];$('srvF').innerHTML=`<div class="srvg">${L.map((t,i)=>`<button type="button" data-g="${i+1}" class="g${i+1}"><b>${t}</b><span>${sWait(fNext(c.q,i+1,now,sv.fz),now)}</span></button>`).join('')}</div>`;
  $('srvF').onclick=e=>{const x=e.target.closest('[data-g]');if(x)sGrade(+x.dataset.g)}}
async function sGrade(g){if(!sv||!sv.card||!sv.show)return;const c=sv.card,now=Date.now(),before=JSON.parse(JSON.stringify(c));
  const r={id:sId('r'),c:c.id,w:c.w,t:now,g,st:c.q.st,d:Math.min(120,Math.round((now-sv.seen)/1000)),sent:0};
  c.q=fNext(c.q,g,now,sv.fz);c.u=now;SR.revs.set(r.id,r);sv.undo={before,r};sv.n++;$('srvU').disabled=false;$('srvF').onclick=null;
  await sPutCards([c]);await sPutRevs([r]);srsChanged();sNext()}
async function sUndo(){if(!sv||!sv.undo)return;const {before,r}=sv.undo;sv.undo=null;$('srvU').disabled=true;before.u=Date.now();SR.cards.set(before.id,before);SR.revs.delete(r.id);
  await sPutCards([before]);try{await sIdb('revs','readwrite',o=>o.delete(r.id))}catch(e){}
  // A review already on the sheet stays there; it's marked as undone so stats can skip it.
  if(r.sent){r.undone=1;r.sent=0;SR.revs.set(r.id,r);await sPutRevs([r])}
  sv.n=Math.max(0,sv.n-1);srsChanged();sv.card=before;sv.show=false;sv.seen=Date.now();
  const k=srsCounts();$('srvN').innerHTML=`<span class="b">${k.nw}</span> new · <span class="r">${k.lrnDue}</span> learning · <span class="g">${k.rev}</span> due`;
  $('srvC').innerHTML=`<div class="srvw" lang="ja">${esc(before.w)}</div>${before.s?`<div class="srvs" lang="ja">${sHl(before.s,before.f,before.w)}</div>`:''}<div class="srvback" id="srvB" hidden></div>`;
  $('srvF').innerHTML=`<button type="button" class="prim srvshow" id="srvS">Show answer</button>`;$('srvS').onclick=sShow}

// Edit a card.
function srsEdit(id,inReview){const c=SR.cards.get(id);if(!c)return;dClose();
  const sh=lsheet(`<h3>Edit card<button class="x" data-close aria-label="Close">×</button></h3>
    <label class="srsl">Word<input id="seW" lang="ja" value="${esc(c.w)}"></label><label class="srsl">Reading<input id="seR" lang="ja" value="${esc(c.r)}"></label>
    <label class="srsl">Meaning<textarea id="seM" rows="3">${esc(c.m)}</textarea></label><label class="srsl">Sentence<textarea id="seS" lang="ja" rows="2">${esc(c.s)}</textarea></label>
    <label class="srsl">Notes (a mnemonic, a hint)<textarea id="seN" rows="2">${esc(c.n||'')}</textarea></label>
    <p class="mute small">${c.q.st===0?'New, not studied yet.':`Reviewed ${c.q.reps} time${c.q.reps===1?'':'s'}, forgotten ${c.q.lap}. ${c.q.st===2?'Next review '+new Date(c.q.due).toLocaleDateString()+'.':'In learning.'}`}${c.src?' From '+esc(c.src)+'.':''}</p>
    <div class="srsrow"><button type="button" class="prim" id="seOk">Save</button><button type="button" id="seSus">${c.sus?'Unsuspend':'Suspend'}</button><button type="button" id="seRe">Start over</button><button type="button" class="danger" id="seDel">Delete</button></div>`);
  const E=s=>sh.el.querySelector(s),done=async()=>{await srsSave(c);sh.close();if(inReview&&sv&&sv.card&&sv.card.id===c.id){if(c.x||c.sus)sNext();else{sv.show=false;sShow()}}};
  E('#seOk').onclick=()=>{c.w=E('#seW').value.trim()||c.w;c.r=E('#seR').value.trim();c.m=E('#seM').value.trim();c.s=E('#seS').value.trim();c.n=E('#seN').value.trim();done()};
  E('#seSus').onclick=()=>{c.sus=c.sus?0:1;done()};
  E('#seRe').onclick=()=>{if(confirm('Start this card over as a new card?')){c.q={st:0,S:0,D:0,reps:0,lap:0,last:0,step:0,due:0};done()}};
  E('#seDel').onclick=()=>{if(confirm(`Delete the card for ${c.w}?`)){c.x=1;done()}}}

// Words page.
let sFilt='all',sQ='';
function srsDraw(){const p=$('p-words');if(!p||p.hidden)return;const k=srsCounts(),pr=sPref();
  $('srsNums').innerHTML=`<div><b>${k.rev+k.lrnDue}</b><span>due now</span></div><div><b>${k.nw}</b><span>new left today</span></div><div><b>${k.total}</b><span>cards</span></div><div><b>${k.mature}</b><span>mature (3+ weeks)</span></div>`;
  $('srsGo').textContent=k.rev+k.lrnDue+k.nw?`Review ${k.rev+k.lrnDue+k.nw}`:'Review';$('srsNw').value=pr.nw;$('srsRet').value=Math.round(pr.ret*100);$('srsLook').checked=dOn();
  const t0=sMid(Date.now()),rv=[...SR.revs.values()].filter(r=>!r.undone);const td=rv.filter(r=>r.t>=t0),m30=rv.filter(r=>r.st===2&&r.t>=Date.now()-30*SDAY);
  $('srsToday').textContent=(td.length?`${td.length} review${td.length===1?'':'s'} today. `:'')+(m30.length>=20?`You remembered ${Math.round(m30.filter(r=>r.g>1).length/m30.length*100)}% of due cards in the last 30 days.`:'');
  const q=sQ.trim(),qa=dHira(q),now=Date.now();let cs=sLive().sort((a,b)=>b.a-a.a);
  if(sFilt==='new')cs=cs.filter(c=>c.q.st===0&&!c.sus);else if(sFilt==='lrn')cs=cs.filter(c=>(c.q.st===1||c.q.st===3)&&!c.sus);else if(sFilt==='rev')cs=cs.filter(c=>c.q.st===2&&!c.sus);else if(sFilt==='sus')cs=cs.filter(c=>c.sus);
  if(q)cs=cs.filter(c=>c.w.includes(q)||dHira(c.r).includes(qa)||c.m.toLowerCase().includes(q.toLowerCase()));
  const when=c=>c.sus?'suspended':c.q.st===0?'new':c.q.due<=now?'due':c.q.st===2?'in '+sWait({st:2,ivl:Math.max(1,Math.round((sMid(c.q.due)-sMid(now))/SDAY))},now):'learning';
  $('srsList').innerHTML=cs.length?cs.slice(0,300).map(c=>`<button type="button" class="srsc" data-c="${esc(c.id)}"><span class="srscw" lang="ja"><b>${esc(c.w)}</b>${c.r&&c.r!==c.w?` <span class="mute">${esc(c.r)}</span>`:''}</span><span class="srscm">${esc(c.m)}</span><span class="srscd mute small">${when(c)}</span></button>`).join('')+(cs.length>300?`<p class="mute small">Showing 300 of ${cs.length}. Search to find the rest.</p>`:'')
    :`<p class="mute">${k.total?'No cards match.':'No cards yet. Tap a word in a book, manga or subtitle line, or look one up above, and press + Add.'}</p>`}
function srsCsv(){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',rows=[['Word','Reading','Meaning','Sentence','Source','Notes'],...sLive().map(c=>[c.w,c.r,c.m,c.s,c.src,c.n])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv'}));a.download='tsumiage-cards.csv';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
(function srsBind(){const p=$('p-words');if(!p)return;
  $('srsGo').onclick=async()=>{await SR.ready;srsReview()};
  $('srsSeg').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;sFilt=b.dataset.f;$('srsSeg').querySelectorAll('button').forEach(x=>x.setAttribute('aria-selected',x===b));srsDraw()};
  let qt;$('srsFind').oninput=e=>{clearTimeout(qt);qt=setTimeout(()=>{sQ=e.target.value;srsDraw()},200)};
  $('srsList').onclick=e=>{const b=e.target.closest('[data-c]');if(b)srsEdit(b.dataset.c)};
  let lt2,ln=0;$('srsQ').oninput=e=>{clearTimeout(lt2);lt2=setTimeout(async()=>{const v=e.target.value.trim(),n=++ln,out=$('srsRes');if(!v){out.innerHTML='';return}
    let res=null;try{res=await dLookup(v)}catch(x){out.innerHTML='<p class="mute small">The dictionary couldn\'t load. Check your connection.</p>';return}if(n!==ln)return;
    out.innerHTML='';if(!res){out.innerHTML='<p class="mute small">No match. Type the word in Japanese (kana or kanji).</p>';return}const el=dShow(res,null,out);el.classList.add('inline');dPop=null},300)};
  $('srsNw').onchange=e=>{const v=Math.max(0,Math.min(200,Math.round(+e.target.value||0)));st.srs=Object.assign({},st.srs,{nw:v});save();srsDraw();srsBadge()};
  $('srsRet').onchange=e=>{const v=Math.max(70,Math.min(97,Math.round(+e.target.value||90)));st.srs=Object.assign({},st.srs,{ret:v/100});save();srsDraw()};
  $('srsLook').onchange=e=>{try{localStorage.setItem(STORE+'-look',e.target.checked?'1':'0')}catch(x){}};
  $('srsCsv').onclick=srsCsv})();
setInterval(()=>{try{srsBadge()}catch(e){}},60e3);

// Sync: the sheet's Words tab holds one row per card (the newer edit of each card wins), and the Reviews tab is an append-only log.
const SWH=['ID','Word','Reading','Meaning','Sentence','Word in sentence','Source','Notes','Added','State','Due','Stability','Difficulty','Reviews','Lapses','Last review','Step','First studied','Suspended','Deleted','Updated','JMdict'],
  SRH=['ID','Card','Word','Time','Grade','State before','Seconds','Undone'],SSTN=['new','learning','review','relearning'];
const sIso=ms=>ms?new Date(ms).toISOString():'',sMs=v=>{if(!v)return 0;if(typeof v==='number')return v;const t=Date.parse(v);return isNaN(t)?0:t};
const sRow=c=>[c.id,c.w,c.r,c.m,c.s,c.f||'',c.src||'',c.n||'',sIso(c.a),SSTN[c.q.st]||'new',sIso(c.q.due),c.q.S?Math.round(c.q.S*1000)/1000:'',c.q.D?Math.round(c.q.D*1000)/1000:'',c.q.reps||0,c.q.lap||0,sIso(c.q.last),c.q.step||0,sIso(c.q.first),c.sus?1:'',c.x?1:'',c.u,c.seq||''];
function sUnrow(x){const st0=SSTN.indexOf(String(x[9]||'new'));const c={id:String(x[0]),w:String(x[1]||''),r:String(x[2]||''),m:String(x[3]||''),s:String(x[4]||''),f:String(x[5]||''),src:String(x[6]||''),n:String(x[7]||''),a:sMs(x[8]),
  q:{st:st0<0?0:st0,due:sMs(x[10]),S:+x[11]||0,D:+x[12]||0,reps:+x[13]||0,lap:+x[14]||0,last:sMs(x[15]),step:+x[16]||0,first:sMs(x[17])||0},sus:+x[18]?1:0,x:+x[19]?1:0,u:+x[20]||0,seq:+x[21]||0};
  if(c.q.st===2&&c.q.last&&c.q.due)c.q.ivl=Math.max(1,Math.round((sMid(c.q.due)-sMid(c.q.last))/SDAY));return c}
const SK2={tab:STORE+'-srstab',rows:STORE+'-srsrows-'};
async function srsTabs(id){if(ls.get(SK2.tab)===id)return;const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title);
  const add=['Words','Reviews'].filter(t=>!have.includes(t));
  if(add.length){await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:add.map(t=>({addSheet:{properties:{title:t,gridProperties:{frozenRowCount:1}}}}))})});
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:add.map(t=>({range:t+'!A1',values:[t==='Words'?SWH:SRH]}))})});ls.del(SK2.rows+id)}
  ls.set(SK2.tab,id)}
async function srsSync(id){await SR.ready;
  const from=+ls.get(SK2.rows+id)||0;
  const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Words!A2:V&ranges=Reviews!A${from+2}:H&valueRenderOption=UNFORMATTED_VALUE`);
  const [wv,rv]=r.valueRanges.map(v=>v.values||[]);
  // Cards: the newer edit wins, card by card.
  const remote=new Map();wv.forEach(x=>{if(x[0])remote.set(String(x[0]),sUnrow(x))});const got=[];
  for(const [k,c] of remote){const l=SR.cards.get(k);if(!l||c.u>l.u){SR.cards.set(k,c);got.push(c)}}
  if(got.length)await sPutCards(got);
  const push=[...SR.cards.values()].some(c=>{const x=remote.get(c.id);return !x||x.u<c.u});
  if(push){const rows=[...SR.cards.values()].sort((a,b)=>a.a-b.a).map(sRow);
    await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[{range:'Words!A1',values:[SWH,...rows]}]})});
    await api(`${SHEETS}/${id}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges:[`Words!A${rows.length+2}:V`]})})}
  // Reviews: read the rows added since last time, then add this device's new ones at the end.
  const newR=[];rv.forEach(x=>{if(!x[0])return;const k=String(x[0]),l=SR.revs.get(k);if(l){if(+x[7]){if(!l.undone||!l.sent){l.undone=1;l.sent=1;newR.push(l)}}else if(!l.sent&&!l.undone){l.sent=1;newR.push(l)}return}
    const o={id:k,c:String(x[1]||''),w:String(x[2]||''),t:sMs(x[3]),g:+x[4]||0,st:SSTN.indexOf(String(x[5])),d:+x[6]||0,undone:+x[7]?1:0,sent:1};if(o.st<0)o.st=0;SR.revs.set(k,o);newR.push(o)});
  ls.set(SK2.rows+id,String(from+rv.length));
  const out=[...SR.revs.values()].filter(x=>!x.sent).sort((a,b)=>a.t-b.t);
  if(out.length){await api(`${SHEETS}/${id}/values/Reviews!A1:H:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:out.map(x=>[x.id,x.c,x.w,sIso(x.t),x.g,SSTN[x.st]||'new',x.d||0,x.undone?1:''])})});
    out.forEach(x=>{x.sent=1;newR.push(x)})}
  if(newR.length)await sPutRevs(newR);if(got.length||newR.length)srsChanged()}

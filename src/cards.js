// ---------- Your cards: the card browser (v225) ----------
// Opens on the cards in your reviews, soonest due first. Filters (states, type, deck, when added, tags) and Anki-style search
// terms narrow the list; it loads 100 more rows as you scroll. Tap a card for its info, or select cards and act on them together.
const YC={st:new Set(['rev']),ty:'',dk:'',add:0,tag:'',x:new Set(),sort:'due',dir:1,q:'',n:100,sel:null,list:[],gen:-1};
const YCS={due:'Due',new:'New',lrn:'Learning',rev:'In reviews',acq:'Acquired',sus:'Suspended',bl:'Blacklisted',bur:'Buried'};
const YCX={lch:'Leeches',dup:'Duplicates',today:'Reviewed today'};
const YCSORT={due:'Due date',add:'Date added',ivl:'Interval',lap:'Times forgotten',dif:'Difficulty',reps:'Reviews',az:'A to Z'};
const ycOn=(c,n=Date.now())=>!c.sus&&!(c.bur>n);
function ycState(c,k,now){switch(k){case 'due':return ycOn(c,now)&&c.q.st!==0&&c.q.due<=now;case 'new':return !c.sus&&c.q.st===0;
  case 'lrn':return !c.sus&&(c.q.st===1||c.q.st===3);case 'rev':return !c.sus&&c.q.st!==0;case 'acq':return c.sus===2;case 'sus':return c.sus===1;
  case 'bl':return c.sus===3;case 'bur':return !c.sus&&c.bur>now}return false}
const ycTags=c=>Array.isArray(c.g)?c.g:[];
function ycAllTags(){const s=new Set();for(const c of sLive())ycTags(c).forEach(t=>s.add(t));return [...s].sort()}
function ycDupSet(cs){const m=new Map();for(const c of cs){if(c.t==='k')continue;const k=c.w+'|'+(c.r||'');m.set(k,(m.get(k)||0)+1)}return m}
// Days until a card is due (0 = due today or earlier).
const ycDays=(c,now)=>c.q.st===0?Infinity:Math.max(0,Math.round((sMid(c.q.due)-sMid(now))/SDAY));
const ycIvl=c=>c.q.st===2?(c.q.ivl||Math.max(1,Math.round((sMid(c.q.due)-sMid(c.q.last||c.q.due))/SDAY))):0;
// Search terms, like Anki's: is:due, deck:"From Jiten", tag:verbs, ivl>30, lapses>3, reps<5, due<7, added:7, rated:1. A - in front leaves matches out.
function ycParse(q){const out=[];const re=/(-?)(?:(\w+):"([^"]*)"|(\w+)(:|>=|<=|>|<|=)(\S+)|"([^"]*)"|(\S+))/g;let m;
  while((m=re.exec(q))){const neg=!!m[1];if(m[2])out.push({neg,k:m[2].toLowerCase(),op:':',v:m[3]});else if(m[4])out.push({neg,k:m[4].toLowerCase(),op:m[5],v:m[6]});
    else out.push({neg,k:'',op:'',v:m[7]!=null?m[7]:m[8]})}return out}
const YCIS={due:'due',new:'new',learn:'lrn',learning:'lrn',review:'rev',acquired:'acq',suspended:'sus',blacklisted:'bl',buried:'bur'};
function ycTerm(t,c,ctx){const v=t.v,num=+v,cmp=(a)=>t.op==='>'?a>num:t.op==='<'?a<num:t.op==='>='?a>=num:t.op==='<='?a<=num:a===num;
  switch(t.k){
    case '':{const s=v.toLowerCase(),h=dHira(v);return c.w.includes(v)||(h&&dHira(c.r||'').includes(h))||(c.m||'').toLowerCase().includes(s)||(c.n||'').toLowerCase().includes(s)||(c.s||'').includes(v)}
    case 'is':{const x=v.toLowerCase();if(YCIS[x])return ycState(c,YCIS[x],ctx.now);if(x==='leech')return sLeech(c);if(x==='kanji')return c.t==='k';if(x==='word')return c.t!=='k';if(x==='dup')return c.t!=='k'&&ctx.dup().get(c.w+'|'+(c.r||''))>1;return false}
    case 'deck':return sDeckName(sDeckOfC(c)).toLowerCase().includes(v.toLowerCase());
    case 'tag':return ycTags(c).some(g=>g.toLowerCase()===v.toLowerCase());
    case 'ivl':case 'interval':return t.op!==':'&&cmp(ycIvl(c));
    case 'lapses':case 'lapse':case 'lap':return t.op!==':'&&cmp(c.q.lap||0);
    case 'reps':case 'reviews':return t.op!==':'&&cmp(c.q.reps||0);
    case 'due':return c.q.st!==0&&(t.op===':'?ycDays(c,ctx.now)<=num:cmp(ycDays(c,ctx.now)));
    case 'added':return c.a>=sDayDue(ctx.now,-(Math.max(1,num)-1));
    case 'rated':return (ctx.last().get(c.id)||0)>=sDayDue(ctx.now,-(Math.max(1,num)-1));
    case 'prop':{const mm=/^(ivl|lapses|reps|due)(>=|<=|>|<|=)(-?\d+)$/.exec(v);return mm?ycTerm({k:mm[1],op:mm[2],v:mm[3]},c,ctx):false}}
  return ycTerm({k:'',v:t.k+t.op+t.v},c,ctx)}
function ycFilter(){const now=Date.now();let cs=sLive();let dupM=null,lastM=null;
  const ctx={now,dup:()=>dupM||(dupM=ycDupSet(sLive())),last:()=>{if(lastM)return lastM;lastM=new Map();for(const r of SR.revs.values()){if(r.undone)continue;if((lastM.get(r.c)||0)<r.t)lastM.set(r.c,r.t)}return lastM}};
  if(YC.st.size)cs=cs.filter(c=>[...YC.st].some(k=>ycState(c,k,now)));
  if(YC.ty)cs=cs.filter(c=>YC.ty==='k'?c.t==='k':c.t!=='k');
  if(YC.dk)cs=cs.filter(c=>sDeckOfC(c)===YC.dk);
  if(YC.add)cs=cs.filter(c=>c.a>=sDayDue(now,-(YC.add-1)));
  if(YC.tag)cs=cs.filter(c=>ycTags(c).includes(YC.tag));
  if(YC.x.has('lch'))cs=cs.filter(sLeech);
  if(YC.x.has('dup'))cs=cs.filter(c=>c.t!=='k'&&ctx.dup().get(c.w+'|'+(c.r||''))>1);
  if(YC.x.has('today'))cs=cs.filter(c=>(ctx.last().get(c.id)||0)>=sMid(now));
  const ts=ycParse(YC.q.trim());if(ts.length)cs=cs.filter(c=>ts.every(t=>ycTerm(t,c,ctx)!==t.neg));
  const d=YC.dir,key={due:c=>c.q.st===0?9e15:c.q.due,add:c=>c.a,ivl:ycIvl,lap:c=>c.q.lap||0,dif:c=>c.q.D||0,reps:c=>c.q.reps||0}[YC.sort];
  if(YC.sort==='az')cs.sort((a,b)=>d*(a.r||a.w).localeCompare(b.r||b.w,'ja'));
  else if(YC.sort==='dup')cs.sort((a,b)=>(a.w+a.r).localeCompare(b.w+b.r,'ja'));
  else cs.sort((a,b)=>d*(key(a)-key(b))||b.a-a.a);
  if(YC.x.has('dup'))cs.sort((a,b)=>(a.w+'|'+a.r).localeCompare(b.w+'|'+b.r,'ja')||a.a-b.a);
  return cs}
function ycWhen(c,km,now){if(c.sus===3)return 'blacklisted';if(c.sus===2)return 'acquired';if(c.sus)return 'suspended';if(c.bur>now)return 'buried';
  if(c.q.st===0)return sLocked(c,km)?'after its kanji':'new';if(c.q.due<=now)return 'due';
  if(c.q.st===2){const n=ycDays(c,now);return n<=1?'tomorrow':'in '+sWait({st:2,ivl:n},now)}return 'learning'}
function ycRow(c,km,now){const on=YC.sel&&YC.sel.has(c.id),w=ycWhen(c,km,now);
  return `<button type="button" class="srsc${YC.sel?' ycsel':''}${on?' on':''}" data-c="${esc(c.id)}"${YC.sel?` role="checkbox" aria-checked="${on}"`:''}>${YC.sel?'<i class="ycbox" aria-hidden="true"></i>':''}<span class="srscw" lang="ja">${c.t==='k'?'<i class="srsk">字</i>':''}<b>${esc(c.w)}</b>${c.r&&c.r!==c.w?` <span class="mute">${esc(c.r)}</span>`:''}</span><span class="srscm">${esc(c.m||'')}${ycTags(c).length?` <span class="yctag">${ycTags(c).map(esc).join(' · ')}</span>`:''}</span><span class="srscd small yc-${w==='due'?'due':/^(acquired|suspended|blacklisted|buried)$/.test(w)?'off':'n'}">${w}</span></button>`}
function ycChipsHtml(){const ch=[];YC.st.forEach(k=>ch.push(['st',k,YCS[k]]));if(YC.ty)ch.push(['ty','',YC.ty==='k'?'Kanji':'Words']);if(YC.dk)ch.push(['dk','',sDeckName(YC.dk)]);
  if(YC.add)ch.push(['add','',YC.add===1?'Added today':`Added in the last ${YC.add} days`]);if(YC.tag)ch.push(['tag','','Tag: '+YC.tag]);YC.x.forEach(k=>ch.push(['x',k,YCX[k]]));
  return ch.length?ch.map(([g,k,t])=>`<button type="button" class="ycchip" data-ycrm="${g}" data-k="${esc(k)}" aria-label="Remove filter ${esc(t)}">${esc(t)} <span aria-hidden="true">×</span></button>`).join(''):'<span class="mute small">All cards</span>'}
function ycDraw(keep){const box=$('srsList');if(!box)return;const now=Date.now(),km=sKMap();
  if(!keep)YC.n=100;YC.list=ycFilter();const cs=YC.list,f=v=>v.toLocaleString();
  $('ycChips').innerHTML=ycChipsHtml();
  const nf=YC.st.size+(YC.ty?1:0)+(YC.dk?1:0)+(YC.add?1:0)+(YC.tag?1:0)+YC.x.size;$('ycFn').textContent=nf?` (${nf})`:'';
  $('ycCount').textContent=`${f(cs.length)} card${cs.length===1?'':'s'}`;
  const so=$('ycSort');if(so)so.value=YC.sort;const dr=$('ycDir');if(dr){dr.textContent=YC.dir>0?'↑':'↓';dr.setAttribute('aria-label',YC.dir>0?'Sorted low to high. Tap to reverse.':'Sorted high to low. Tap to reverse.')}
  const total=sLive().length;
  box.innerHTML=cs.length?cs.slice(0,YC.n).map(c=>ycRow(c,km,now)).join('')+(cs.length>YC.n?`<div class="ycmore" id="ycMore"><button type="button" class="linkbtn" data-ycmore>Show more (${f(cs.length-YC.n)} left)</button></div>`:'')
    :`<p class="mute">${total?(YC.q?'No cards match this search.':'No cards match these filters.'):'No cards yet. Tap a word in a book, manga or subtitle line, or look one up above, and press + Add. Or add a word list under Decks.'}</p>`;
  const m=$('ycMore');if(m&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();YC.n+=100;ycDraw(true)}},{rootMargin:'400px'});io.observe(m)}
  ycBulkBar()}
// ----- select cards and act on them together -----
function ycSelStart(id){YC.sel=new Set(id?[id]:[]);ycDraw(true)}
function ycSelEnd(){YC.sel=null;$('ycBulk').hidden=true;document.body.classList.remove('ycbulking');ycDraw(true)}
function ycBulkBar(){const b=$('ycBulk');if(!b)return;const on=!!YC.sel&&!$('p-words').hidden;b.hidden=!on;document.body.classList.toggle('ycbulking',on);$('ycSel').textContent=YC.sel?'Done':'Select';if(!on)return;
  const n=YC.sel.size,cs=YC.list.filter(c=>YC.sel.has(c.id)),allSus=n&&cs.every(c=>c.sus===1),allAcq=n&&cs.every(c=>c.sus===2);
  $('ycBn').textContent=`${n.toLocaleString()} selected`;const all=$('ycAll');all.hidden=n>=YC.list.length;all.textContent=`Select all ${YC.list.length.toLocaleString()}`;
  $('ycBSus').textContent=allSus?'Unsuspend':'Suspend';$('ycBAcq').textContent=allAcq?'Unacquire':'Acquire';
  b.querySelectorAll('[data-yb]').forEach(x=>x.disabled=!n)}
let ycUndoT=0;
async function ycApply(cs,fn,msg){if(!cs.length)return;const before=cs.map(c=>JSON.parse(JSON.stringify(c))),now=Date.now();
  cs.forEach(c=>{fn(c);c.u=now});await sPutCards(cs);srsChanged();ycUndoShow(msg,before)}
function ycUndoShow(msg,before){const u=$('ycUndo');u.querySelector('span').textContent=msg;u.hidden=false;clearTimeout(ycUndoT);ycUndoT=setTimeout(()=>u.hidden=true,9000);
  u.querySelector('button').onclick=async()=>{u.hidden=true;const now=Date.now();before.forEach(c=>{c.u=now;SR.cards.set(c.id,c)});await sPutCards(before);srsChanged()}}
const ycN=(n,w)=>`${n.toLocaleString()} card${n===1?'':'s'}${w?' '+w:''}`;
const ycSelCards=()=>YC.list.filter(c=>YC.sel&&YC.sel.has(c.id));
// One place for each action, used by the bottom bar (many cards) and by a card's info sheet (one card).
const YCA={
  sus:cs=>{const un=cs.every(c=>c.sus===1);return ycApply(cs,c=>{c.sus=un?0:1},un?`Unsuspended ${ycN(cs.length)}.`:`Suspended ${ycN(cs.length)}.`)},
  acq:cs=>{const un=cs.every(c=>c.sus===2);return ycApply(cs,c=>{c.sus=un?0:2},un?`Unacquired ${ycN(cs.length)}.`:`Acquired ${ycN(cs.length)}. They stay out of your reviews.`)},
  bury:cs=>{const un=cs.every(c=>c.bur>Date.now()),t=sDayDue(Date.now(),1);return ycApply(cs,c=>{c.bur=un?0:t},un?`Unburied ${ycN(cs.length)}.`:`Buried ${ycN(cs.length)} until tomorrow.`)},
  reset:cs=>confirm(`Start ${ycN(cs.length)} over as new? Their review history stays.`)&&ycApply(cs,c=>{c.q=sQ0();c.bur=0},`Reset ${ycN(cs.length)} to new.`),
  clear:cs=>ycApply(cs,c=>{c.q=Object.assign({},c.q,{lap:0})},`Cleared times forgotten on ${ycN(cs.length)}.`),
  del:cs=>confirm(`Delete ${ycN(cs.length)}? You can bring them back from Recently deleted.`)&&ycApply(cs,c=>{c.x=1},`Deleted ${ycN(cs.length)}.`)};
function ycMove(cs){const ws=cs.filter(c=>c.t!=='k'),ds=sDeckBase();
  const sh=lsheet(`<h3>Move to deck<button class="x" data-close aria-label="Close">×</button></h3>
    ${ws.length<cs.length?`<p class="mute small">Kanji cards follow the decks of the words that use them, so ${ycN(cs.length-ws.length)} stay where they are.</p>`:''}
    <div class="ycpick">${ds.map(d=>`<button type="button" data-mv="${esc(d.k)}">${esc(sDeckName(d.k))}</button>`).join('')}</div>
    <label class="srsl">Or a new deck<input id="ycNewDk" maxlength="60" placeholder="Deck name" data-nofocus></label><button type="button" id="ycNewDkOk">Move to the new deck</button>`,
    (e,close)=>{const b=e.target.closest('[data-mv]');if(b){close();go(b.dataset.mv)}});
  const go=k=>ycApply(ws,c=>{c.wl=k},`Moved ${ycN(ws.length)} to ${sDeckName(k)}.`);
  sh.el.querySelector('#ycNewDkOk').onclick=()=>{const v=sh.el.querySelector('#ycNewDk').value.trim();if(!v)return;sh.close();go('f:'+v)}}
function ycDue(cs){const sh=lsheet(`<h3>Set due date<button class="x" data-close aria-label="Close">×</button></h3>
    <label class="srsl">Days from today: 0 is today, 7 is a week, 60-90 picks a day in that range<input id="ycDays" inputmode="numeric" placeholder="7" data-nofocus></label>
    <label class="chkrow"><input type="checkbox" id="ycKeep"><span>Keep each card's interval (only the date moves)</span></label>
    <p class="mute small">New and learning cards become review cards due on that day.</p>
    <div class="srsrow"><button type="button" class="prim" id="ycDueOk">Set the date</button></div>`);
  sh.el.querySelector('#ycDueOk').onclick=()=>{const m=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(sh.el.querySelector('#ycDays').value);if(!m)return;const a=+m[1],b=m[2]?+m[2]:a,lo=Math.min(a,b),hi=Math.max(a,b),keep=sh.el.querySelector('#ycKeep').checked,now=Date.now();sh.close();
    ycApply(cs,c=>{const n=lo+Math.floor(Math.random()*(hi-lo+1)),q=Object.assign({},c.q);q.due=sDayDue(now,n);
      if(q.st!==2){q.st=2;q.step=0;q.ivl=Math.max(1,n);q.S=q.S||Math.max(1,n);q.D=q.D||5;q.last=q.last||now;q.reps=q.reps||0}else if(!keep){q.ivl=Math.max(1,n)}c.q=q;c.bur=0},
      `Set ${ycN(cs.length)} due ${lo===hi?(lo===0?'today':lo===1?'tomorrow':'in '+lo+' days'):'in '+lo+' to '+hi+' days'}.`)}}
function ycTag(cs,rm){const have=[...new Set(cs.flatMap(ycTags))].sort(),all=ycAllTags();
  const sh=lsheet(`<h3>${rm?'Remove a tag':'Add a tag'}<button class="x" data-close aria-label="Close">×</button></h3>
    ${(rm?have:all).length?`<div class="ycpick">${(rm?have:all).map(t=>`<button type="button" data-tg="${esc(t)}">${esc(t)}</button>`).join('')}</div>`:rm?'<p class="mute small">These cards have no tags.</p>':''}
    ${rm?'':`<label class="srsl">New tag<input id="ycTagIn" maxlength="30" placeholder="verbs, food, N3…" data-nofocus></label><button type="button" id="ycTagOk">Add the tag</button>`}`,
    (e,close)=>{const b=e.target.closest('[data-tg]');if(b){close();go(b.dataset.tg)}});
  const go=t=>{t=t.trim().replace(/\s+/g,'-');if(!t)return;ycApply(cs,c=>{const g=ycTags(c).filter(x=>x!==t);if(!rm)g.push(t);c.g=g},rm?`Removed ${t} from ${ycN(cs.length)}.`:`Tagged ${ycN(cs.length)} ${t}.`)};
  const ok=sh.el.querySelector('#ycTagOk');if(ok)ok.onclick=()=>{const v=sh.el.querySelector('#ycTagIn').value;sh.close();go(v)}}
function ycMoreSheet(cs,after){const one=cs.length===1,c=cs[0],now=Date.now(),bur=cs.every(x=>x.bur>now);
  lsheet(`<h3>${one?esc(c.w):ycN(cs.length)}<button class="x" data-close aria-label="Close">×</button></h3><div class="ycacts">
    <button type="button" data-ya="move">Move to deck</button><button type="button" data-ya="due">Set due date</button><button type="button" data-ya="bury">${bur?'Unbury':'Bury until tomorrow'}</button>
    <button type="button" data-ya="tag">Add a tag</button>${cs.some(x=>ycTags(x).length)?'<button type="button" data-ya="untag">Remove a tag</button>':''}
    ${cs.some(x=>x.q.lap)?'<button type="button" data-ya="clear">Clear times forgotten</button>':''}<button type="button" data-ya="reset">Reset to new</button><button type="button" class="danger" data-ya="del">Delete</button></div>`,
    (e,close)=>{const b=e.target.closest('[data-ya]');if(!b)return;close();const a=b.dataset.ya;
      const p=a==='move'?ycMove(cs):a==='due'?ycDue(cs):a==='tag'?ycTag(cs):a==='untag'?ycTag(cs,1):YCA[a](cs);Promise.resolve(p).then(()=>after&&after(a))})}
// ----- a card's info: the card as it looks in review, its schedule and history, then what you can do with it -----
function ycInfo(id){const c=SR.cards.get(id);if(!c)return;const q=c.q,now=Date.now(),dt=t=>t?new Date(t).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'}):'',r1=x=>Math.round(x*10)/10;
  let rt='';try{if(q.st===2&&q.S&&q.last)rt=Math.round(fR((now-q.last)/SDAY,fM(q))*100)+'%'}catch(e){}
  const w0=ycWhen(c,sKMap(),now),rows=[['State',w0[0].toUpperCase()+w0.slice(1)],[q.due<=now?'Due since':'Next review',q.st===0||c.sus?'':dt(q.due)],['Interval',ycIvl(c)?sWait({st:2,ivl:ycIvl(c)},now):''],['Stability',q.S?r1(q.S)+' days':''],
    ['Difficulty',q.D?r1(q.D)+' of 10':''],['Recall now',rt],['Reviews',String(q.reps||0)],['Times forgotten',String(q.lap||0)],['Added',dt(c.a)],['First studied',dt(q.first)],['Last review',dt(q.last)],
    ['Deck',sDeckName(sDeckOfC(c))],['Tags',ycTags(c).join(', ')]].filter(x=>x[1]);
  const sh=lsheet(`<h3>${c.t==='k'?'Kanji card':'Card'}<button class="x" data-close aria-label="Close">×</button></h3>
    <div class="ycprev"><div class="srvw${c.t==='k'?' kj':''}" lang="ja">${esc(c.w)}</div>${c.s?`<div class="srvs" lang="ja">${sHl(c.s,c.f,c.w)}</div>`:''}<div class="ycback" id="ycBack">${sBack(c)}</div></div>
    <div class="ycfacts">${rows.map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
    ${sLeech(c)?'<p class="mute small">This card is a leech: you have forgotten it many times.</p>':''}
    ${sHist(c)}
    <div class="srsrow ycinfoacts"><button type="button" class="prim" data-yi="edit">Edit</button><button type="button" data-yi="sus">${c.sus===1?'Unsuspend':'Suspend'}</button><button type="button" data-yi="acq">${c.sus===2?'Unacquire':'Acquire'}</button><button type="button" data-yi="more" aria-label="More actions">More</button></div>`,
    (e,close)=>{const b=e.target.closest('[data-yi]');if(!b)return;const a=b.dataset.yi;
      if(a==='edit'){close();srsEdit(id);return}if(a==='more'){close();ycMoreSheet([c],()=>{});return}close();YCA[a]([c])});
  const back=sh.el.querySelector('#ycBack');back.querySelectorAll('[data-ed]').forEach(x=>x.remove());sBackWire(back,c,false)}
// ----- cards you deleted, newest first, to bring back -----
function ycDeleted(){const cs=[...SR.cards.values()].filter(c=>c.x).sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,200);
  const sh=lsheet(`<h3>Recently deleted<button class="x" data-close aria-label="Close">×</button></h3>
    ${cs.length?`<p class="mute small">Your latest ${cs.length===200?'200 ':''}deleted cards. Restore one to put it back where it was, with its schedule and history.</p><div class="ycdel">${cs.map(c=>`<div class="ycdr"><span lang="ja"><b>${esc(c.w)}</b> <span class="mute small">${esc((c.m||'').slice(0,40))}</span></span><button type="button" data-rs="${esc(c.id)}">Restore</button></div>`).join('')}</div>`:'<p class="mute small">No deleted cards.</p>'}`,
    async e=>{const b=e.target.closest('[data-rs]');if(!b)return;const c=SR.cards.get(b.dataset.rs);if(!c)return;c.x=0;c.u=Date.now();await sPutCards([c]);srsChanged();b.textContent='Restored';b.disabled=true})}
function ycHelp(){lsheet(`<h3>Search terms<button class="x" data-close aria-label="Close">×</button></h3>
  <p class="mute small">Type a word, reading or meaning, or any of these. Put a space between terms to combine them, and - in front to leave matches out.</p>
  <table class="ychelp">${[['is:due','due now'],['is:new · is:learning · is:review','by state'],['is:acquired · is:suspended · is:buried','out of reviews'],['is:leech · is:kanji · is:dup','leeches, kanji, duplicates'],
    ['deck:"From Jiten"','in a deck'],['tag:verbs','with a tag'],['ivl>30','interval over 30 days'],['lapses>3','forgotten more than 3 times'],['reps<5','fewer than 5 reviews'],['due<7','due within a week'],['added:7','added in the last 7 days'],['rated:1','reviewed today'],['-is:kanji','leave kanji out']]
    .map(([a,b])=>`<tr><td><code>${esc(a)}</code></td><td>${esc(b)}</td></tr>`).join('')}</table>`)}
function ycFilters(){const ds=sDecks(),tags=ycAllTags(),ch=(g,k,t,on)=>`<button type="button" class="ycf${on?' on':''}" data-g="${g}" data-k="${esc(k)}" aria-pressed="${on}">${esc(t)}</button>`;
  const body=()=>`<h3>Filters<button class="x" data-close aria-label="Close">×</button></h3>
    <p class="ycfh">State</p><div class="ycfs">${Object.entries(YCS).map(([k,t])=>ch('st',k,t,YC.st.has(k))).join('')}</div>
    <p class="ycfh">Type</p><div class="ycfs">${ch('ty','','Words and kanji',!YC.ty)}${ch('ty','w','Words',YC.ty==='w')}${ch('ty','k','Kanji',YC.ty==='k')}</div>
    <p class="ycfh">Also</p><div class="ycfs">${Object.entries(YCX).map(([k,t])=>ch('x',k,t,YC.x.has(k))).join('')}</div>
    <label class="srsl">Deck<select id="ycDk"><option value="">All decks</option>${ds.map(d=>`<option value="${esc(d.k)}"${d.k===YC.dk?' selected':''}>${esc(sDeckName(d.k))}</option>`).join('')}</select></label>
    <label class="srsl">Added<select id="ycAdd">${[[0,'Any time'],[1,'Today'],[7,'In the last 7 days'],[30,'In the last 30 days']].map(([v,t])=>`<option value="${v}"${YC.add===v?' selected':''}>${t}</option>`).join('')}</select></label>
    ${tags.length?`<label class="srsl">Tag<select id="ycTg"><option value="">Any tag</option>${tags.map(t=>`<option${t===YC.tag?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`:''}
    <p class="mute small" id="ycFc"></p>
    <div class="srsrow"><button type="button" class="prim" data-close>Show cards</button><button type="button" id="ycClr">Clear all</button></div>`;
  const sh=lsheet(body(),(e)=>{const b=e.target.closest('[data-g]');if(!b)return;const g=b.dataset.g,k=b.dataset.k;
    if(g==='st'){YC.st.has(k)?YC.st.delete(k):YC.st.add(k)}else if(g==='ty')YC.ty=k;else if(g==='x'){YC.x.has(k)?YC.x.delete(k):YC.x.add(k)}redraw()});
  const wire=()=>{const E=s=>sh.el.querySelector(s);E('#ycDk').onchange=e=>{YC.dk=e.target.value;redraw()};E('#ycAdd').onchange=e=>{YC.add=+e.target.value;redraw()};
    if(E('#ycTg'))E('#ycTg').onchange=e=>{YC.tag=e.target.value;redraw()};E('#ycClr').onclick=()=>{YC.st.clear();YC.ty='';YC.dk='';YC.add=0;YC.tag='';YC.x.clear();redraw()};
    E('#ycFc').textContent=`${YC.list.length.toLocaleString()} card${YC.list.length===1?'':'s'} match.`};
  const redraw=()=>{const y=sh.el.querySelector('.lsheet').scrollTop;ycDraw();sh.el.querySelector('.lsheet').innerHTML=body();sh.el.querySelector('.lsheet').scrollTop=y;wire()};wire()}
(function ycBind(){if(!$('srsList'))return;
  let qt;$('srsFind').oninput=e=>{clearTimeout(qt);qt=setTimeout(()=>{YC.q=e.target.value;ycDraw()},200)};
  $('ycFilt').onclick=ycFilters;$('ycHelp').onclick=ycHelp;$('ycDel').onclick=ycDeleted;
  $('ycSort').onchange=e=>{YC.sort=e.target.value;YC.dir=/^(lap|dif|reps|add)$/.test(YC.sort)?-1:1;ycDraw()};$('ycDir').onclick=()=>{YC.dir=-YC.dir;ycDraw()};
  $('ycSel').onclick=()=>YC.sel?ycSelEnd():ycSelStart();
  $('ycChips').onclick=e=>{const b=e.target.closest('[data-ycrm]');if(!b)return;const g=b.dataset.ycrm,k=b.dataset.k;
    if(g==='st')YC.st.delete(k);else if(g==='x')YC.x.delete(k);else if(g==='add')YC.add=0;else YC[g]='';ycDraw()};
  // Press and hold a card to start selecting.
  let ht=0,hx=0,hy=0,held=false;const L=$('srsList');
  L.addEventListener('pointerdown',e=>{held=false;const b=e.target.closest('[data-c]');if(!b||YC.sel)return;hx=e.clientX;hy=e.clientY;clearTimeout(ht);ht=setTimeout(()=>{held=true;ycSelStart(b.dataset.c);try{navigator.vibrate&&navigator.vibrate(15)}catch(x){}},500)});
  L.addEventListener('pointermove',e=>{if(Math.abs(e.clientX-hx)+Math.abs(e.clientY-hy)>10)clearTimeout(ht)});['pointerup','pointercancel','pointerleave'].forEach(t=>L.addEventListener(t,()=>clearTimeout(ht)));
  L.addEventListener('contextmenu',e=>{if(e.target.closest('[data-c]')&&(held||YC.sel))e.preventDefault()});
  L.onclick=e=>{if(e.target.closest('[data-ycmore]')){YC.n+=100;ycDraw(true);return}const b=e.target.closest('[data-c]');if(!b)return;
    if(held){held=false;return}if(YC.sel){const id=b.dataset.c;YC.sel.has(id)?YC.sel.delete(id):YC.sel.add(id);const on=YC.sel.has(id);b.classList.toggle('on',on);b.setAttribute('aria-checked',on);ycBulkBar();return}ycInfo(b.dataset.c)};
  $('ycAll').onclick=()=>{YC.list.forEach(c=>YC.sel.add(c.id));ycDraw(true)};$('ycBX').onclick=ycSelEnd;
  const done=()=>{YC.sel=new Set([...YC.sel].filter(id=>{const c=SR.cards.get(id);return c&&!c.x}));ycBulkBar()};
  $('ycBulk').addEventListener('click',async e=>{const b=e.target.closest('[data-yb]');if(!b||!YC.sel||!YC.sel.size)return;const a=b.dataset.yb,cs=ycSelCards();
    if(a==='more'){ycMoreSheet(cs,()=>done());return}if(a==='move'){ycMove(cs);return}await YCA[a](cs);done()})})();

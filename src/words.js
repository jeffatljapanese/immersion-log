// ---------- Word colors and the study popup ----------
// Like Jiten Reader: in the book reader, manga text and subtitle lines, each word is colored by where it stands in your cards
// (not in your cards, new, learning, due). Known, acquired, suspended and blacklisted words and grammar stay plain.
// Words are found by the same split the mining rules use (mine.js mnTok), and colors use the CSS Highlight API,
// so the page's own text is never changed and Yomitan or Jiten Reader still work on it (except in the book reader on Windows, see WCSPAN).
// Blacklisted words are cards with sus 3: never reviewed and never colored, like a Jiten blacklist.
const WC={marks:[],hl:{},idx:null};
const wcOn=()=>!(st.wc&&st.wc.off);
function wcIdx(){if(WC.idx)return WC.idx;const s=new Map(),f=new Map();
  for(const c of SR.cards.values()){if(c.x||c.t==='k')continue;if(c.seq&&!s.has(+c.seq))s.set(+c.seq,c);if(c.w&&!f.has(c.w))f.set(c.w,c)}return WC.idx={s,f}}
function wcCard(seq,w){const I=wcIdx();return seq&&I.s.get(+seq)||w&&I.f.get(w)||null}
// nc not in your cards, new, lrn learning, due, kn studied and not due, acq acquired, sus suspended, bl blacklisted.
function wcStat(c,now=Date.now()){if(!c)return 'nc';if(c.sus===3)return 'bl';if(c.sus===2)return 'acq';if(c.sus)return 'sus';
  if(c.q.st===0)return 'new';if(c.q.st!==2)return 'lrn';return c.q.due<=now?'due':'kn'}
const WCL={nc:'Not in your cards',new:'New',lrn:'Learning',due:'Due',kn:'Known',acq:'Acquired',sus:'Suspended',bl:'Blacklisted'},WCC={nc:1,new:1,lrn:1,due:1};
// A word with no card that is among your most common known words (when your cards live in Jiten, say) counts as known.
function wcKind(m,now){if(!wcOn())return null;let k=wcStat(wcCard(m.s,m.w),now);
  if(k==='nc'){try{const r=mnRank(m.s),fl=mnFloor();if(fl&&r&&r<=fl)k='kn'}catch(e){}}return WCC[k]?k:null}
const wcCan=()=>!!(window.CSS&&CSS.highlights&&window.Highlight);
function wcH(k){if(!WC.hl[k]){WC.hl[k]=new Highlight();CSS.highlights.set('tw-'+k,WC.hl[k])}return WC.hl[k]}
// Chrome on Windows draws highlighted text a little to the side in vertical text and cuts the glyphs off,
// so there the book reader colors words with a span around each word instead (data-k holds the color).
const WCSPAN=(()=>{try{return localStorage.getItem(STORE+'-wcspan')==='1'||/win/i.test(navigator.userAgentData&&navigator.userAgentData.platform||navigator.platform||'')}catch(e){return false}})();
const wcSpanOf=(map,i,len)=>{const n=map[i]&&map[i][0],sp=n&&n.parentElement;return sp&&sp.classList.contains('twc')&&map[i][1]===0&&map[i+len-1]&&map[i+len-1][0]===n&&n.nodeValue.length===len?sp:null};
function wcPut(m,now){const k=wcKind(m,now);if(k===m.c)return;if(m.sp){m.c=k;if(k)m.sp.dataset.k=k;else delete m.sp.dataset.k;return}if(m.c)WC.hl[m.c].delete(m.r);m.c=k;if(k)wcH(k).add(m.r)}
function wcMark(map,i,len,it){if(!wcCan()||!map[i]||!map[i+len-1])return;try{const r=document.createRange(),a=map[i],b=map[i+len-1];r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]+1);
  const m={r,s:it.e[0],w:dView(it).w,c:null,sp:wcSpanOf(map,i,len)};WC.marks.push(m);wcPut(m,Date.now())}catch(e){}}
// Marks in an element (or, with none, marks whose text has left the page) are taken off.
function wcDrop(el){WC.marks=WC.marks.filter(m=>{const n=m.r.startContainer;if(!n.isConnected||m.r.collapsed||el&&el.contains(n)){if(m.sp)delete m.sp.dataset.k;else if(m.c)WC.hl[m.c].delete(m.r);return false}return true})}
// Word spans: put around words before marking, and taken off again before an element is read again.
function wcUnwrap(el){const sp=el.querySelectorAll('span.twc');if(!sp.length)return;sp.forEach(x=>x.replaceWith(...x.childNodes));el.normalize()}
function wcWrap(map,list){for(let j=list.length-1;j>=0;j--){const [i,len]=list[j],a=map[i],b=map[i+len-1];if(!a||!b||a[0]!==b[0])continue;
  try{let n=a[0];if(a[1]>0)n=n.splitText(a[1]);if(n.nodeValue.length>len)n.splitText(len);const sp=document.createElement('span');sp.className='twc';n.replaceWith(sp);sp.append(n)}catch(e){}}}
function wcChanged(){WC.idx=null;wcDrop(null);const now=Date.now();WC.marks.forEach(m=>wcPut(m,now))}
// Words in reviews still due now become due while you read; check once a minute.
setInterval(()=>{if(WC.marks.length)wcChanged()},60000);

// Study buttons in the popup. Grading here counts as a review, the same as on the review screen.
async function wcGrade(c,g){const now=Date.now(),r={id:sId('r'),c:c.id,w:c.w,t:now,g,st:c.q.st,d:0,sent:0};c.q=fNext(c.q,g,now,Math.random());c.u=now;
  SR.revs.set(r.id,r);await sPutCards([c]);await sPutRevs([r]);srsChanged();return sWait(c.q,now)}
async function wcNew(v,ctx,sus){await SR.ready;const now=Date.now(),c={id:sId('c'),t:'',w:v.w,r:v.r,m:dMeaning(v),s:ctx&&ctx.sentence||'',f:ctx&&ctx.f||'',src:ctx&&ctx.src||'',n:'',seq:v.seq||0,a:now,u:now,q:sQ0(),sus,x:0,wn:1};
  SR.cards.set(c.id,c);await sPutCards([c]);srsChanged();return c}
// A card made only by Acquired or Blacklist, and never studied, goes away again when the button is turned off,
// so the word goes back to not being in your cards instead of turning up as a new card.
async function wcSus(c,v,ctx,sus){if(!c){await wcNew(v,ctx,sus);return}c.sus=c.sus===sus?0:sus;if(!c.sus&&c.wn&&c.q.st===0&&!c.q.reps)c.x=1;await srsSave(c)}

// The popup: one word at a time, with where it stands in your cards, its frequency rank and study buttons.
// Your status for a word, in the dictionary: the tag, then what it means for your reviews.
const DLK={nc:'Not in your cards',kn:'In your reviews'};
function dYou(c,k){if(!c)return '';const d=Math.ceil((c.q.due-Date.now())/864e5);
  return {new:'not studied yet',lrn:'still learning',due:'due now',kn:d<=1?'next review tomorrow':'next review in '+d+' days',acq:'stays out of your reviews',sus:'out of your reviews for now',bl:'never colored or reviewed'}[k]||''}
// ctx: {x,y,sentence,src,f} for a tap, or null for a search from the Words page.
// A manga lookup: the popup goes beside the tapped bubble (A, its box on screen), never over it. It takes the spot that shows
// the most of it: right or left of the bubble when it fits there whole, otherwise below or above, and it scrolls inside
// if the room is short. On a phone it's the smaller look and sits in the room above or below. Anchored at the bubble's edge,
// so it grows away from the bubble when it gets taller (More, a grade).
function dBeside(el,A,y,W,H){const m=10,ph=W<640;if(ph)el.classList.add('tight');const w=Math.min(ph?340:400,W-2*m);
  Object.assign(el.style,{width:w+'px',maxHeight:'none',left:'',right:'',top:'',bottom:''});const h=Math.min(el.getBoundingClientRect().height,ph?H*.5:H*.7),cap=ph?'50vh':'70vh';
  const cx=Math.round(Math.min(Math.max(m,A.left+A.width/2-w/2),W-w-m)),R={r:W-A.right-2*m,l:A.left-2*m,b:H-A.bottom-2*m,a:A.top-2*m};
  const spots=[];if(R.r>=w)spots.push(['r',h]);if(R.l>=w)spots.push(['l',h]);spots.push(['b',Math.min(h,R.b)],['a',Math.min(h,R.a)]);
  let [at,show]=spots.reduce((x,s)=>s[1]>x[1]+1?s:x);
  // A bubble that leaves no room anywhere (a page zoomed in): the half of the screen away from the tapped word.
  if(show<Math.min(h,120)){el.style.left=cx+'px';el.style.maxHeight=Math.round(H/2-2*m)+'px';if(y>H/2)el.style.top=m+'px';else el.style.bottom=m+'px';return}
  if(at==='r'||at==='l'){const t=Math.round(Math.min(Math.max(m,A.top),H-h-m));el.style.left=Math.round(at==='r'?A.right+m:A.left-m-w)+'px';el.style.top=t+'px';el.style.maxHeight=`min(${cap},${H-t-m}px)`}
  else{el.style.left=cx+'px';el.style.maxHeight=`min(${cap},${Math.round(R[at])}px)`;if(at==='b')el.style.top=Math.round(A.bottom+m)+'px';else el.style.bottom=Math.round(H-A.top+m)+'px'}}
function dShow(res,ctx,host){dClose();const el=document.createElement('div');el.className='dlk';el.setAttribute('role','dialog');el.setAttribute('aria-label','Dictionary');el.lang='ja';
  const views=res.items.map(it=>Object.assign(dView(it),{why:it.why,sv:it.sv,it}));let ix=0,more=false,note='';
  const card=v=>wcCard(v.seq,v.w)||srsFind(v.w,v.r);
  const draw=()=>{const v=views[ix],c=card(v),k=wcStat(c),r=mnRank(v.seq),why=[...(v.why||[]),...(v.sv?['with する']:[])].join(' · ');
    const pr=(x,on)=>`aria-pressed="${on?'true':'false'}"`;
    // After a tap, Also lists only other dictionary entries for the same text, not shorter pieces of it.
    const alt=views.map((x,i)=>i).filter(i=>i!==ix&&(!ctx||views[i].it.len===views[0].it.len));
    el.innerHTML=`<button type="button" class="dlkx" aria-label="Close">×</button>
      <div class="dlh"><b class="dlw">${esc(v.w)}</b>${v.r!==v.w?`<span class="dlr">${esc(v.r)}</span>`:''}<button type="button" class="dlsay" data-say="${esc(v.r)}" aria-label="Say it">▶</button>${shWBtn(v.w,v.r)}</div>
      <div class="dlst" lang="en"><span class="dltag t-${k}">${DLK[k]||WCL[k]}</span>${dYou(c,k)?`<span class="dlyou">${dYou(c,k)}</span>`:''}${r?`<span class="dlfq" title="Frequency rank: ${r.toLocaleString()} of the most common words">#${r.toLocaleString()}</span>`:''}${why?`<span class="dlx">${esc(why)}</span>`:''}</div>
      <ol class="dls" lang="en">${v.senses.slice(0,3).map(s=>{const pt=dPosTxt(s[0]),mt=s[1].split(',').map(x=>DMISC[x]).filter(Boolean).join(', ');return `<li>${pt?`<i>${esc(pt)}</i> `:''}${esc(s[2])}${mt?` <em class="dlm">${esc(mt)}</em>`:''}</li>`}).join('')}</ol>
      ${kjAny(v.w)?`<div class="dlkj"><span class="mute small" lang="en">Kanji</span>${kjChips([...new Set([...v.w])].filter(ch=>kjAny(ch)))}</div>`:''}
      ${c?'':'<div class="dlmn" lang="en"></div>'}
      ${alt.length?`<div class="dlalt"><span class="mute small" lang="en">Also</span>${alt.map(i=>{const x=views[i],dup=views.filter(y=>y.w===x.w).length>1;return `<button type="button" class="lnk" data-v="${i}">${esc(x.w)}${dup&&x.r!==x.w?` <span class="small">${esc(x.r)}</span>`:''}</button>`}).join('')}</div>`:''}
      <div class="dlact" lang="en">${c&&k!=='bl'?`<div class="dlg">${['Again','Hard','Good','Easy'].map((t,i)=>`<button type="button" class="g${i+1}" data-g="${i+1}">${t}</button>`).join('')}</div>`:''}
        <div class="dlrow">${c?'':'<button type="button" class="prim" data-do="add">+ Add</button>'}<button type="button" data-do="acq" ${pr(0,k==='acq')} title="${k==='acq'?'Acquired. Tap to put it back in your reviews.':'Acquire: you understand it without studying it, so it stays out of reviews.'}">${k==='acq'?'Acquired':'Acquire'}</button><button type="button" data-do="bl" ${pr(0,k==='bl')} title="Never color or review this word">Blacklist</button>${c?`<button type="button" data-do="more" aria-expanded="${more}" aria-label="More">⋯</button>`:''}</div>
        ${c&&more?`<div class="dlrow"><button type="button" data-do="sus" ${pr(0,k==='sus')}>Suspend</button><button type="button" data-do="fg" title="Start this card over as new">Forget</button><button type="button" data-do="ed">Edit card</button></div>`:''}
        ${note?`<div class="dlnote" role="status">${esc(note)}</div>`:''}</div>
      <div class="dlf" lang="en">JMdict, CC BY-SA 4.0</div>`;note='';
    const mb=el.querySelector('.dlmn');if(mb&&!(ctx&&ctx.noMine))mnHint(mb,v.it,v,true,ctx).catch(()=>{})};
  draw();if(!MN.fq)mnFreq().then(()=>{if(dPop===el)draw()}).catch(()=>{});
  (host||document.fullscreenElement||document.body).append(el);dPop=el;
  if(ctx&&ctx.x!=null){const W=innerWidth,H=innerHeight;if(ctx.avoid)dBeside(el,ctx.avoid,ctx.y,W,H);else if(W<640){el.classList.add('sheet')}else{const w=Math.min(420,W-16);el.style.width=w+'px';const r=el.getBoundingClientRect();
    let L=ctx.x+12,Tp=ctx.y+16;if(L+w>W-8)L=Math.max(8,ctx.x-w-12);if(Tp+r.height>H-8)Tp=Math.max(8,ctx.y-r.height-16);el.style.left=L+'px';el.style.top=Tp+'px'}}
  el.onclick=async e=>{e.stopPropagation();if(e.target.closest('.dlkx'))return dClose();const s=e.target.closest('[data-say]');if(s)return dSay(s.dataset.say);
    const sw=e.target.closest('[data-shw]');if(sw){const v=views[ix];return shWBtnSet(sw,shToggleW({w:v.w,r:v.r,m:dMeaning(v),seq:v.seq}))}
    const kj=e.target.closest('[data-kj]');if(kj)return kjOpen(kj.dataset.kj);
    const a=e.target.closest('[data-v]');if(a){ix=+a.dataset.v;more=false;return draw()}
    const v=views[ix],c=card(v),g=e.target.closest('[data-g]');
    if(g&&c){const at=await wcGrade(c,+g.dataset.g);note=`Next review in ${at}.`;return draw()}
    const b=e.target.closest('[data-do]');if(!b)return;const d=b.dataset.do;
    if(d==='more'){more=!more;return draw()}
    if(d==='add'){await srsAdd({w:v.w,r:v.r,m:dMeaning(v),s:ctx&&ctx.sentence||'',f:ctx&&ctx.f||'',src:ctx&&ctx.src||'',seq:v.seq});return draw()}
    if(d==='acq'){await wcSus(c,v,ctx,2);note=wcStat(card(v))==='acq'?'Acquired: it stays out of your reviews.':'Back in your reviews.';return draw()}
    if(d==='bl'){await wcSus(c,v,ctx,3);note=wcStat(card(v))==='bl'?'Blacklisted: it won\'t be colored or reviewed.':'Taken off the blacklist.';return draw()}
    if(!c)return;
    if(d==='sus'){await wcSus(c,v,ctx,1);note=c.sus===1?'Suspended.':'Back in your reviews.';return draw()}
    if(d==='fg'){if(!confirm(`Start ${c.w} over as a new card?`))return;c.q=sQ0();c.sus=0;await srsSave(c);note='Starts over as a new card.';return draw()}
    if(d==='ed')srsEdit(c.id)};
  return el}

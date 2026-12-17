// ---------- Tour: one short card at a time, pointing at each part of the app ----------
// Starts after first-run setup, and from Settings > Help. Skip or × ends it anytime; Esc too, and the arrow keys move between stops.
// Each stop opens its tab, then lights up one thing there. A stop whose thing isn't on screen (hidden for this student) points at its tab button instead.
const TOUR=[
  {tab:'today',sel:'#p-today .hero',h:'Today 今日',x:'Your daily goal and how this week is going. Tap Change goal to set a new one.'},
  {tab:'today',sel:'#p-today .a-timer',h:'Timer',x:'The button at the top times the title you are on. Open Timer to time anything else, or Log time manually to add time afterwards.'},
  {tab:'study',sel:'#subnav',h:'Study 勉強',x:'Words is your flashcard review. Grammar has drills for each Genki lesson. Shadowing has you say lines back after the audio. Kana shows here until you can read it.'},
  {tab:'read',sel:'#imSeg',h:'Immersion 多読多聴',x:'Read books and manga, watch YouTube and play podcasts in the app, with free material sorted by level. Time here counts on its own.'},
  {tab:'library',sel:'#lmode',h:'Titles 作品',x:'What you\'re reading or watching now, and a shelf of everything you\'ve finished. Use + Add a title to start one.'},
  {tab:'stats',sel:'#stageCard',h:'Stats 記録',x:'Progress has your stage, cards and badges. Time has averages and charts, which show up after 14 days of logging. Recap has your year and ways to share it.'},
  {sel:'#dictBtn',h:'Dictionary',x:'Look up any word from anywhere in the app.'},
  {sel:'#sync',h:'Sync',x:()=>{let s=false;try{s=everSigned()&&!!ls.get(K.sid)}catch(e){}return s?'Shows whether your log is saved to your Google sheet. Tap it to sync now.':'Your log is saved in this browser. Sign in from Settings to keep it in your Google Drive and use it on other devices.'}},
  {sel:'#gear',h:'Settings 設定',x:'Themes, backups, imports from other apps, and this tour again under Help.'}];
let tourOn=null;
function tourStart(){if(tourOn)return;let i=0;const back=document.querySelector('.panel:not([hidden])'),was=back?back.id.slice(2):'today';
  try{if(!$('settings').hidden)closeSettings()}catch(e){}
  const el=document.createElement('div');el.className='tour';el.innerHTML='<div class="tspot" aria-hidden="true"></div><div class="tcard" role="dialog" aria-modal="true" aria-labelledby="tH" aria-describedby="tX"></div>';document.body.append(el);
  const spot=el.querySelector('.tspot'),card=el.querySelector('.tcard');let tgt=null;
  function end(){el.remove();removeEventListener('resize',place);removeEventListener('keydown',key,true);tourOn=null;try{localStorage.setItem(STORE+'-tour','1')}catch(e){}show(was);scrollTo(0,0)}
  function target(s){if(s.tab)show(s.tab);let t=document.querySelector(s.sel);const vis=t&&!t.hidden&&t.getClientRects().length&&t.getBoundingClientRect().width>0;
    if(!vis)t=s.tab?document.querySelector(`.nav [data-tab="${s.tab}"]`):null;return t}
  function go(n){i=n;const s=TOUR[i];tgt=target(s);const last=i===TOUR.length-1;
    card.innerHTML=`<div class="thd"><span class="mute small">${i+1} of ${TOUR.length}</span><button type="button" class="x" data-t="x" aria-label="Close the tour">×</button></div>
      <h3 id="tH">${esc(s.h)}</h3><p id="tX">${esc(typeof s.x==='function'?s.x():s.x)}</p>
      <div class="tnav">${last?'':'<button type="button" class="tskip" data-t="x">Skip tour</button>'}<span></span>${i?'<button type="button" data-t="b">Back</button>':''}<button type="button" class="prim" data-t="n">${last?'Done':'Next'}</button></div>`;
    // A tall card (like Stage) starts just under the sticky header, so its heading stays in view and the tour card sits over its lower part.
    if(tgt&&tgt.closest('.top')==null){if(tgt.getBoundingClientRect().height>innerHeight*.45){tgt.scrollIntoView({block:'start'});scrollBy(0,-(headB()+10))}else tgt.scrollIntoView({block:'center'})}else scrollTo(0,0);
    requestAnimationFrame(()=>{place();card.querySelector('[data-t=n]').focus({preventScroll:true})})}
  // Light up the target and put the card below it, or above it when there's no room below. With no room either side, the card sits at the bottom, over the target's lower part.
  function place(){const vw=innerWidth,vh=innerHeight,cw=Math.min(360,vw-24);card.style.width=cw+'px';
    if(!tgt){spot.style.opacity=0;card.style.left=(vw-cw)/2+'px';card.style.top=Math.max(12,(vh-card.offsetHeight)/2)+'px';return}
    const r=tgt.getBoundingClientRect(),pad=6,top=Math.max(tgt.closest('.top')?4:headB()+2,r.top-pad),bot=Math.min(vh-4,r.bottom+pad),h=bot-top;spot.style.opacity=1;
    Object.assign(spot.style,{left:Math.max(4,r.left-pad)+'px',top:top+'px',width:Math.min(vw-8,r.width+pad*2)+'px',height:Math.max(0,h)+'px'});
    const ch=card.offsetHeight,below=vh-bot-12,above=top-12;let y;
    if(below>=ch)y=bot+10;else if(above>=ch)y=top-10-ch;else y=vh-ch-12;
    card.style.top=Math.max(12,Math.min(vh-ch-12,y))+'px';card.style.left=Math.max(12,Math.min(vw-cw-12,r.left+r.width/2-cw/2))+'px'}
  // Bottom of the sticky header and tab bar, so the light never runs under them.
  function headB(){const n=document.querySelector('.top');if(!n)return 0;const b=n.getBoundingClientRect().bottom;return b>0?b:0}
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end()}else if(e.key==='ArrowRight'){e.preventDefault();i<TOUR.length-1?go(i+1):end()}else if(e.key==='ArrowLeft'&&i){e.preventDefault();go(i-1)}}
  card.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;const a=b.dataset.t;if(a==='x')return end();if(a==='b')return go(i-1);i<TOUR.length-1?go(i+1):end()};
  addEventListener('resize',place);addEventListener('keydown',key,true);tourOn={end};go(0)}
if($('tourGo'))$('tourGo').onclick=()=>tourStart();

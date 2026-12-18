// ---------- Tour: one short card at a time, pointing at each part of the app ----------
// Starts after first-run setup, and from Take the tour at the bottom of Settings. Skip or × ends it anytime; Esc too, and the arrow keys move between stops.
// Each stop opens its tab, then lights up one thing there. A stop whose thing isn't on screen (hidden for this student) points at its tab button instead.
// sel can be a list: the light then covers all of them that are on screen. x can be a function, for text that depends on this student.
const tSigned=()=>{try{return everSigned()&&!!ls.get(K.sid)}catch(e){return false}};
const tKana=()=>{const b=document.querySelector('#subnav [data-sub=kana]');return !!b&&!b.dataset.off};
const tHist=()=>{const b=document.querySelector('#subnav [data-sub=hist]');return !!b&&!b.dataset.off};
const TOUR=[
  {tab:'today',sel:'.nav [data-tab="today"]',h:'Today 今日',x:'Today shows your study time for today and this week, next to the goals you set. It is also where you add time you studied outside the app.'},
  {tab:'today',sel:['#p-today .ringwrap','#gSub'],h:'Your day',x:'The ring is today\'s study time toward your daily goal. The line that reads like "1:00 to go today" says how much is left.'},
  {tab:'today',sel:['#week','#wkBar','#gEdit','#myBars'],h:'Your week and goals',x:'The squares are this week, Monday to Sunday, and the bar is your weekly goal. Goals is where you set or turn off a daily, weekly, monthly or yearly goal.'},
  {tab:'today',sel:['#tmFold','#manFold'],h:'Timer and Log time',x:'Most of what you do in Tsumiage is counted for you, like reading, watching and reviewing cards. Timer and Log time are for study you do outside the app, like a show on TV or a paper book.'},
  {tab:'study',sel:'.nav [data-tab="study"]',h:'Study 勉強',x:()=>'Study holds your practice: '+(tKana()?'kana, ':'')+'flashcards, grammar, shadowing and JLPT practice tests. Each one has its own tab inside.'},
  {tab:'study',sel:'#subnav',h:'Study sections',x:()=>(tKana()?'Kana teaches hiragana and katakana, and it stays here until you can read both. ':'')+'SRS is your flashcards for words and kanji. Grammar has conjugation practice and drills that follow Genki. Shadowing plays a line of audio for you to repeat out loud. JLPT has a timed practice test each month and keeps your scores.'},
  {tab:'words',sel:'#p-words .stack>section:first-child',h:'SRS 復習',x:'Your cards come from words you look up while you read or watch in Tsumiage, and each card keeps the sentence it came from. Ready to mine, below, lists words you have seen 3 times in immersion, which are the ones worth a card. A Jiten deck can come in from Settings.'},
  {tab:'read',sel:'.nav [data-tab="read"]',h:'Immersion 多読多聴',x:'Immersion is where you read and watch in Japanese inside Tsumiage. Any word can be looked up, and the time counts toward your goal by itself.'},
  {tab:'read',sel:'#imSeg',h:'Read and Watch & listen',x:'Read holds free reading sorted by level. Watch & listen holds YouTube, video files and podcasts, also sorted by level.'},
  {tab:'read',fit:1,sel:['#im-read .imh','#im-read .imkey','#im-read-lv > details.imlvl > summary'],h:'Free reading by level',x:'This is free reading material sorted from N5 to N1, with your level open first.'},
  {tab:'library',sel:'.nav [data-tab="library"]',h:'Titles 作品',x:'Titles is your shelf for everything you read, watch and play, in Tsumiage or anywhere else. Add a title adds a book, manga, show, movie, game or YouTube channel. It also takes files to read here: EPUB books, and manga as CBZ, ZIP or page images, with a .mokuro file if you have one.'},
  {tab:'library',sel:'#lmode',h:'Now and Finished',x:'Now holds what you are in the middle of. A title with a file has a Read button that opens it. Finished holds what you have completed, with the date you finished.'},
  {tab:'stats',sel:'.nav [data-tab="stats"]',h:'Stats 記録',x:'Stats shows how far you have come. It only shows numbers. Anything you can change, like your level, lives in Settings.'},
  {tab:'stats',sel:'#subnav',h:'Stats sections',x:()=>'Progress has your learning stage, numbers about your SRS cards, JLPT scores and badges. Time has your daily averages, reading speed and charts. Recap is your year so far, ready to share.'+(tHist()?' History lists each study session.':'')},
  {sel:['#sync','#dictBtn','#gear'],h:'Dictionary and Settings',x:()=>'The book button opens the dictionary. The gear opens Settings, which holds your level, your theme, card limits, backups, imports from Jiten and other apps, and this tour at the bottom.'+(tSigned()?' The sync button saves your log to your Google sheet.':' Signing in with Google, also in Settings, keeps your log on all your devices.')}];
let tourOn=null;
function tourStart(){if(tourOn)return;let i=0;const back=document.querySelector('.panel:not([hidden])'),was=back?back.id.slice(2):'today';
  try{if(!$('settings').hidden)closeSettings()}catch(e){}
  const el=document.createElement('div');el.className='tour';el.innerHTML='<div class="tspot" aria-hidden="true"></div><div class="tcard" role="dialog" aria-modal="true" aria-labelledby="tH" aria-describedby="tX"></div>';document.body.append(el);
  const spot=el.querySelector('.tspot'),card=el.querySelector('.tcard');let tgt=null;
  function end(){el.remove();removeEventListener('resize',place);removeEventListener('keydown',key,true);tourOn=null;try{localStorage.setItem(STORE+'-tour','1')}catch(e){}show(was);scrollTo(0,0)}
  const vis=t=>t&&!t.hidden&&t.getClientRects().length&&t.getBoundingClientRect().width>0&&t.checkVisibility();
  // Returns the things to light up. If none of them is on screen for this student, it points at the stop's tab button instead.
  function target(s){if(s.tab)show(s.tab);let t=[].concat(s.sel).flatMap(q=>[...document.querySelectorAll(q)]).filter(vis);
    // A list stop (like the levels) lights only as many items as fit in under half the screen, so the card has room next to it.
    const h=a=>{const rs=a.map(x=>x.getBoundingClientRect());return Math.max(...rs.map(r=>r.bottom))-Math.min(...rs.map(r=>r.top))};
    if(s.fit)while(t.length>1&&h(t)>innerHeight*.4)t.pop();
    if(!t.length){const nb=s.tab?document.querySelector(`.nav [data-tab="${s.tab}"]`):null;t=nb?[nb]:[]}return t.length?t:null}
  function box(){const rs=tgt.map(t=>t.getBoundingClientRect());const l=Math.min(...rs.map(r=>r.left)),t=Math.min(...rs.map(r=>r.top)),r=Math.max(...rs.map(r=>r.right)),b=Math.max(...rs.map(r=>r.bottom));return{left:l,top:t,right:r,bottom:b,width:r-l,height:b-t}}
  const inTop=()=>tgt.some(t=>t.closest('.top')),inNav=()=>tgt.some(t=>t.closest('.nav'));
  function go(n){i=n;const s=TOUR[i];tgt=target(s);const last=i===TOUR.length-1;
    card.innerHTML=`<div class="thd"><span class="mute small">${i+1} of ${TOUR.length}</span><button type="button" class="x" data-t="x" aria-label="Close the tour">×</button></div>
      <h3 id="tH">${esc(s.h)}</h3><p id="tX">${esc(typeof s.x==='function'?s.x():s.x)}</p>
      <div class="tnav">${last?'':'<button type="button" class="tskip" data-t="x">Skip tour</button>'}<span></span>${i?'<button type="button" data-t="b">Back</button>':''}<button type="button" class="prim" data-t="n">${last?'Done':'Next'}</button></div>`;
    // A tall card (like Stage) starts just under the sticky header, so its heading stays in view and the tour card sits over its lower part.
    // A tall target starts just under the sticky header, so its heading stays in view and the card sits over its lower part. A short one sits in the top part of the screen, leaving room for the card below.
    if(tgt&&!inTop()&&!inNav()){const r=box();scrollBy(0,r.top-(headB()+(r.height>innerHeight*.45?10:24)))}else scrollTo(0,0);
    requestAnimationFrame(()=>{place();card.querySelector('[data-t=n]').focus({preventScroll:true})})}
  // Light up the target and put the card below it, or above it when there's no room below. With no room either side, the card sits at the bottom, over the target's lower part.
  function place(){const vw=innerWidth,vh=innerHeight,cw=Math.min(400,vw-24);card.style.width=cw+'px';
    if(!tgt){spot.style.opacity=0;card.style.left=(vw-cw)/2+'px';card.style.top=Math.max(12,(vh-card.offsetHeight)/2)+'px';return}
    const r=box(),pad=6,top=Math.max(inTop()||inNav()?4:headB()+2,r.top-pad),bot=Math.min(vh-4,r.bottom+pad),h=bot-top;spot.style.opacity=1;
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

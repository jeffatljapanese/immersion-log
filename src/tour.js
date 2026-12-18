// ---------- Tour: one short card at a time, pointing at each part of the app ----------
// Starts after first-run setup, and from Settings > Help. Skip or × ends it anytime; Esc too, and the arrow keys move between stops.
// Each stop opens its tab, then lights up one thing there. A stop whose thing isn't on screen (hidden for this student) points at its tab button instead.
// sel can be a list: the light then covers all of them that are on screen. x can be a function, for text that depends on this student.
const tSigned=()=>{try{return everSigned()&&!!ls.get(K.sid)}catch(e){return false}};
const tKana=()=>{const b=document.querySelector('#subnav [data-sub=kana]');return !!b&&!b.dataset.off};
const tHist=()=>{const b=document.querySelector('#subnav [data-sub=hist]');return !!b&&!b.dataset.off};
const TOUR=[
  {tab:'today',sel:['#p-today .ringwrap','#gSub'],h:'Today 今日',x:'The ring fills up as you log time today. Listening, reading, and SRS and grammar all count toward it. When the ring closes, you have met your daily goal, and the line next to it tells you how much time is left.'},
  {tab:'today',sel:['#week','#wkBar','#gEdit','#myBars'],h:'This week and your goals',x:'The squares are this week, Monday to Sunday. A full square means you met your daily goal that day, and a pale one means you logged some time. The bar shows how close you are to your weekly goal. Tap Goals to set a daily, weekly, monthly or yearly goal. Clear a box to turn that goal off.'},
  {tab:'today',sel:['#tmFold','#manFold'],h:'Timer and Log time',x:'When you sit down to study, open Timer, pick Listening, Reading, or SRS & Grammar, and press Start. It keeps counting if your screen locks. Press Stop and save when you finish. If you studied away from the app, open Log time and type the minutes for each kind, like 45, 1:30 or 1.5h. You can also pick which title the time was for.'},
  {tab:'study',sel:'#subnav',h:'Study 勉強',x:()=>(tKana()?'Kana comes first, with lessons and drills for hiragana and katakana. It stays here until you can read both. ':'')+'Words is your flashcard review. Grammar has conjugation practice and drills for each Genki lesson. Shadowing plays a line of audio and has you say it back the same way, then plays you both. Tests is for one timed JLPT practice test a month, and it keeps your scores.'},
  {tab:'words',sel:'#p-words .stack>section:first-child',h:'Words 単語',x:'Press Review once a day to go through the cards that are due. When nothing is due, the button says so. To make a card, tap a word while you read or watch in the app, then press + Add. The card keeps the sentence you found it in. Ready to mine lists words you have met 3 times, so you know which ones are worth adding. If you use Jiten, you can bring your deck in from Settings.'},
  {tab:'read',sel:'#imSeg',h:'Immersion 多読多聴',x:'This is where you read and watch in Japanese. Read has your own books and manga, plus free books sorted by level. Watch & listen has YouTube, video files and podcasts, also sorted by level. Everything opens inside Tsumiage, so you can tap any word to look it up, and the time counts toward your goal by itself.'},
  {tab:'read',fit:1,sel:['#im-read .imh','#im-read .imkey','#im-read-lv > details.imlvl > summary'],h:'Free material by level',x:'Pick your JLPT level, from N5 to N1, to see free books at that level. ★ marks Jeff-sensei\'s picks. Your own books and manga sit above this list. Add EPUB books, or manga as CBZ, ZIP or images, from Google Drive or this device. Files from Google Drive show on all your devices.'},
  {tab:'library',sel:'#libAdd',h:'Titles 作品',x:'Titles is your shelf for everything you read, watch and play. Press + Add a title to add a book, manga, show, movie, game or YouTube channel. Search for it, or add it yourself if it isn\'t listed. Time you log for a title adds up on its card.'},
  {tab:'library',sel:'#lmode',h:'Now and Finished',x:'Now shows what you are in the middle of. Tap +1 episode or +1 volume as you go, and open ⋯ for everything else. When you get to the end, open ⋯ and choose I finished it. The title moves to Finished with the date and the time you spent on it.'},
  {tab:'stats',sel:'#subnav',h:'Stats 記録',x:()=>'Progress shows your stage, your cards, practice test scores and badges. Time has your daily averages, reading speed and charts. Charts show up after 14 days of logging. Recap is your year so far, with ways to share it.'+(tHist()?' History lists each study session, and you can fix or delete one there.':'')},
  {sel:['#sync','#dictBtn','#gear'],h:'Dictionary and Settings',x:()=>'The book button opens the dictionary. Look up any word there and add it to your cards. The gear opens Settings, where you set your level, the look of the app and your daily card limits. You can also make backups, bring in data from Jiten and other apps, and start this tour again under Help. '+(tSigned()?'The sync button next to them saves your log to your Google sheet.':'Sign in with Google in Settings to keep your log in your Google Drive and on all your devices.')}];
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
  const inTop=()=>tgt.some(t=>t.closest('.top'));
  function go(n){i=n;const s=TOUR[i];tgt=target(s);const last=i===TOUR.length-1;
    card.innerHTML=`<div class="thd"><span class="mute small">${i+1} of ${TOUR.length}</span><button type="button" class="x" data-t="x" aria-label="Close the tour">×</button></div>
      <h3 id="tH">${esc(s.h)}</h3><p id="tX">${esc(typeof s.x==='function'?s.x():s.x)}</p>
      <div class="tnav">${last?'':'<button type="button" class="tskip" data-t="x">Skip tour</button>'}<span></span>${i?'<button type="button" data-t="b">Back</button>':''}<button type="button" class="prim" data-t="n">${last?'Done':'Next'}</button></div>`;
    // A tall card (like Stage) starts just under the sticky header, so its heading stays in view and the tour card sits over its lower part.
    // A tall target starts just under the sticky header, so its heading stays in view and the card sits over its lower part. A short one sits in the top part of the screen, leaving room for the card below.
    if(tgt&&!inTop()){const r=box();scrollBy(0,r.top-(headB()+(r.height>innerHeight*.45?10:24)))}else scrollTo(0,0);
    requestAnimationFrame(()=>{place();card.querySelector('[data-t=n]').focus({preventScroll:true})})}
  // Light up the target and put the card below it, or above it when there's no room below. With no room either side, the card sits at the bottom, over the target's lower part.
  function place(){const vw=innerWidth,vh=innerHeight,cw=Math.min(400,vw-24);card.style.width=cw+'px';
    if(!tgt){spot.style.opacity=0;card.style.left=(vw-cw)/2+'px';card.style.top=Math.max(12,(vh-card.offsetHeight)/2)+'px';return}
    const r=box(),pad=6,top=Math.max(inTop()?4:headB()+2,r.top-pad),bot=Math.min(vh-4,r.bottom+pad),h=bot-top;spot.style.opacity=1;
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

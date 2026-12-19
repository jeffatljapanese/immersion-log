// ---------- Quick start (top of Today) ----------
// In place of a splash screen: up to three buttons for what to do next, picked from the student's own state.
// Order: the next kana step (while learning kana), due cards, the title they're on (or something to read).
// The first is the one main action; the others are quieter. No pop-up, nothing to dismiss.
// Log time manually is the card below, so it gets no button up here.
const QS_VERB=y=>y==='Manga'||y==='Novel'||y==='Graded reader'?'Keep reading':y==='Podcast'?'Keep listening':y==='Game'?'Keep playing':'Keep watching';
const qsTimerOn=()=>!!(st.timer&&(st.timer.start||st.timer.acc));
// A title read in Tsumiage's reader on another device (its place syncs by file, with the file's name) but with no file here
// and no copy in the Drive list: the tap says so and offers to add the file, rather than starting a timer.
const qsElsewhere=x=>{if(!/^(manga|book)$/.test(KIND(x.y)))return false;const kt=lnowKey(x.t);if(kt.length<3)return false;
  return Object.values(st.pos||{}).some(P=>{const kp=lnowKey((P&&P.n)||'');return kp.length>2&&(kp===kt||kp.includes(kt)||kt.includes(kp))})};
function qsItems(){const out=[];
  // Kana, only while it's still on the student's Study menu.
  if(!st.kana&&subOn('kana')){const q=kQuick();if(q)out.push({id:'kana',t:q.t,s:q.s})}
  try{const k=srsCounts(),n=k.rev+k.lrnDue+k.nw;if(n)out.push({id:'srs',t:`Review ${n} card${n===1?'':'s'}`,s:k.nw&&!(k.rev+k.lrnDue)?`${k.nw} new`:''})}catch(e){}
  const i=st.bc.findIndex(x=>!x.st);
  if(i>=0){const x=st.bc[i],el=$('lnow').querySelector(`.lni[data-li="${i}"] [data-rd]`);
    // "Keep reading" only when the tap opens the title's file. With no file it only times it, so the label says so.
    const on=qsTimerOn()&&st.timer.t===x.t,pz=on&&!st.timer.start,k=KIND(x.y),rd=k==='manga'||k==='book'||k==='game',miss=!el&&!on&&qsElsewhere(x);
    out.push({id:'title',t:el||miss?`${QS_VERB(x.y)} ${x.t}`:on?`${pz?'Timer paused':'Timer running'}: ${x.t}`:`Start timer: ${x.t}`,s:el?'Opens the reader':miss?'The file isn\'t on this device':on?'':rd?'Counts as Reading':'Counts as Listening',i,rd:el?el.dataset.rd:'',miss})}
  else if(st.kana)out.push({id:'find',t:'Find something to read',s:'Books and videos by level'});
  return out.slice(0,3)}
function qsDraw(){const box=$('qs');if(!box)return;const it=qsItems();box._it=it;
  const h=it.map((x,n)=>`<button type="button" class="qsb${n?'':' prim qsmain'}" data-q="${n}">${n?`<span class="qst">${esc(x.t)}</span>`:`<b class="qst">${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}`}</button>`).join('');
  if(box._h!==h){box._h=h;box.innerHTML=h}box.hidden=!it.length}
$('qs').onclick=async e=>{const b=e.target.closest('[data-q]');if(!b)return;const x=($('qs')._it||[])[+b.dataset.q];if(!x)return;
  if(x.id==='kana'){kV={v:'home'};show('kana');return}
  if(x.id==='srs'){show('words');try{await SR.ready}catch(e){}$('srsGo').click();return}
  if(x.id==='find'){show('read');return}
  if(x.id==='title'){const t=st.bc[x.i];if(!t)return;
    if(x.rd){rdOpen(x.rd,null);return}
    if(x.miss){const sh=lsheet(`<h3>${esc(t.t)} isn't on this device<button class="x" data-close aria-label="Close">×</button></h3><p class="mute small" style="margin:0 0 12px">You read it in Tsumiage on another device, and the file stays where you added it. Add the file here to keep reading from your place. A file added from Google Drive opens on every device you sign in on.</p><div class="share2"><button type="button" class="prim" data-m="drv">Google Drive</button><button type="button" data-m="dev">This device</button><button type="button" data-m="tm">Just time it</button></div>`,
        (e,close)=>{const m=e.target.closest('[data-m]');if(!m)return;close();const v=m.dataset.m;if(v==='drv')drvPick();else if(v==='dev')rHome();else qsTime(t)});return}
    qsTime(t)}};
function qsTime(t){
    const tm=$('timer');tm.scrollIntoView({behavior:'smooth',block:'center'});
    if(qsTimerOn()){if(st.timer.t!==t.t)banner(st.timer.start?'Your timer is already running. Save it first.':'Your timer is paused. Save it first.');pop(tm);return}
    const k=KIND(t.y);setCat(k==='manga'||k==='book'||k==='game'?2:1);st.timer={acc:0,start:Date.now(),cat:tcat,t:t.t};save();tLoop();pop(tm)}
// Cards load from this browser's storage after the first draw, so draw again once they're in.
SR.ready.then(()=>setTimeout(()=>{try{qsDraw()}catch(e){}},0));

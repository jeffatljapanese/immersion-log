// ---------- Quick start (top of Today) ----------
// In place of a splash screen: up to three buttons for what to do next, picked from the student's own state.
// Order: the next kana step (while learning kana), due cards, the title they're on (or something to read), then Log time manually.
// The first is the one main action; the others are quieter. No pop-up, nothing to dismiss.
const QS_VERB=y=>y==='Manga'||y==='Novel'||y==='Graded reader'?'Keep reading':y==='Podcast'?'Keep listening':y==='Game'?'Keep playing':'Keep watching';
const qsTimerOn=()=>!!(st.timer&&(st.timer.start||st.timer.acc));
function qsItems(){const out=[];
  // Kana, only while it's still on the student's Study menu.
  if(!st.kana&&subOn('kana')){const L=kLr(),c=kCur();
    if(!kStarted()&&!L.open&&!L.go)out.push({id:'kana',t:'Start kana',s:'A short intro, then あいうえお'});
    else if(!c)out.push({id:'kana',t:'Kana: spelling rules',s:'All 20 columns done'});
    else if(!(kStep(c.id)==='listen'&&kToday()>=2)){const s=(KSTEPS.find(x=>x[0]===kStep(c.id))||[,''])[1];out.push({id:'kana',t:`Kana: ${c.ks[0]} column`,s:s?'Next step: '+s:''})}}
  try{const k=srsCounts(),n=k.rev+k.lrnDue+k.nw;if(n)out.push({id:'srs',t:`Review ${n} card${n===1?'':'s'}`,s:k.nw&&!(k.rev+k.lrnDue)?`${k.nw} new`:''})}catch(e){}
  const i=st.bc.findIndex(x=>!x.st);
  if(i>=0){const x=st.bc[i],el=$('lnow').querySelector(`.lni[data-li="${i}"] [data-rd]`);
    // "Keep reading" only when the tap opens the title's file. With no file it only times it, so the label says so.
    const on=qsTimerOn()&&st.timer.t===x.t,k=KIND(x.y),rd=k==='manga'||k==='book'||k==='game';
    out.push({id:'title',t:el?`${QS_VERB(x.y)} ${x.t}`:on?`Timer running: ${x.t}`:`Start timer: ${x.t}`,s:el?'Opens the reader':on?'':rd?'Counts as Reading':'Counts as Listening',i,rd:el?el.dataset.rd:''})}
  else if(st.kana)out.push({id:'find',t:'Find something to read',s:'Books and videos by level'});
  out.push({id:'log',t:'Log time manually',s:'Type in time you already did'});
  return out.slice(0,3)}
function qsDraw(){const box=$('qs');if(!box)return;const it=qsItems();box._it=it;
  const h=it.map((x,n)=>`<button type="button" class="qsb${n?'':' prim qsmain'}" data-q="${n}">${n?`<span class="qst">${esc(x.t)}</span>`:`<b class="qst">${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}`}</button>`).join('');
  if(box._h!==h){box._h=h;box.innerHTML=h}box.hidden=!it.length}
$('qs').onclick=async e=>{const b=e.target.closest('[data-q]');if(!b)return;const x=($('qs')._it||[])[+b.dataset.q];if(!x)return;
  if(x.id==='kana'){kV={v:!kCur()&&kStarted()?'spell':'home'};show('kana');return}
  if(x.id==='srs'){show('words');try{await SR.ready}catch(e){}$('srsGo').click();return}
  if(x.id==='find'){show('read');return}
  if(x.id==='log'){const c=document.querySelector('.a-man');const f=$('manFold');if(f)f.open=true;c.scrollIntoView({behavior:'smooth',block:'start'});pop(c);return}
  if(x.id==='title'){const t=st.bc[x.i];if(!t)return;
    if(x.rd){show('read');rdOpen(x.rd,null);return}
    const tm=$('timer');tm.scrollIntoView({behavior:'smooth',block:'center'});
    if(qsTimerOn()){if(st.timer.t!==t.t)banner('Your timer is already running. Stop and save it first.');pop(tm);return}
    const k=KIND(t.y);setCat(k==='manga'||k==='book'||k==='game'?2:1);st.timer={acc:0,start:Date.now(),cat:tcat,t:t.t};save();tLoop();pop(tm)}};
// Cards load from this browser's storage after the first draw, so draw again once they're in.
SR.ready.then(()=>setTimeout(()=>{try{qsDraw()}catch(e){}},0));


// ---------- Class leaderboard ----------
// Students who share with Jeff can tick "Show me on the class leaderboard" in Settings > Share your progress. That adds two lines to the summary they
// share with Jeff: that they are on the board, and the name they picked for the board.
// When Jeff opens the app with the board turned on, it ranks those students on the past 7 days (days studied, then minutes),
// writes a small "Tsumiage leaderboard" sheet in his own Drive, and shares it view only with the students on it.
// Each student adds that sheet once with Google's file picker. No server, and no Google permission beyond drive.file.
const LBW_KEY=STORE+'-lbw',LBD_KEY=STORE+'-lbd',ME_KEY=STORE+'-me',LB_TOP=10;
let lbData=null,lbBusy=false,lbAt=0,lbMine='',lbRunning=false;
try{lbData=JSON.parse(ls.get(LBD_KEY))}catch(e){}
// A short code for each student, from their summary sheet's id, so each student can find their own row and nobody else's id is shown.
async function lbHash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('tsumiage-lb:'+s));return[...new Uint8Array(b)].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('')}
// The signed-in Google account, kept with the sheet it belongs to so a switch of account is noticed.
async function meEmail(){const sid=ls.get(K.sid)||'';try{const m=JSON.parse(ls.get(ME_KEY));if(m&&m.s===sid&&m.e)return m.e}catch(e){}
  if(!tokenOk())return null;const r=await api('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)'),e=((r&&r.user&&r.user.emailAddress)||'').toLowerCase();
  if(e)ls.set(ME_KEY,JSON.stringify({s:sid,e}));return e}
let lbIsJeff=null;
async function lbJeff(){if(lbIsJeff!==null)return lbIsJeff;try{const m=await meEmail();if(m===null)return false;lbIsJeff=m===TEACHER}catch(e){return false}return lbIsJeff}
// Days studied and minutes over the past 7 days, today included, from the 14 days in a summary.
function lbWeek(c){const t=today(),f=new Date(t);f.setDate(f.getDate()-6);const a=pshK(f),b=pshK(t);let d=0,m=0;
  (c.rec||[]).forEach(r=>{if(r[0]>=a&&r[0]<=b){const x=(+r[1]||0)+(+r[2]||0)+(+r[3]||0);if(x>0){d++;m+=x}}});return{d,m:Math.round(m)}}
const lbFirst=n=>String(n||'').trim().split(/\s+/)[0]||'';

// ----- Jeff's side: build the board and share it -----
async function lbMake(){const s=await api(SHEETS,{method:'POST',body:JSON.stringify({properties:{title:'Tsumiage leaderboard'},sheets:[
    {properties:{title:'Board',gridProperties:{frozenRowCount:1}}},{properties:{title:'Info'}}]})});
  await api(DRV+s.spreadsheetId,{method:'PATCH',body:JSON.stringify({appProperties:{tsumiageBoard:'1'},description:'Made by Tsumiage. The class leaderboard: days studied and minutes over the past 7 days, for students who opted in.'})});
  return s.spreadsheetId}
async function lbRun(force){const r=st.lbr;if(!r||!r.on||lbRunning||!tokenOk()||!(await lbJeff()))return;lbRunning=true;
  try{const L=swList();
    // If anyone couldn't be loaded this time, wait for a clean read, so nobody is dropped and added back (and emailed again).
    if(L.some(e=>{const c=swData[e.i];return!c||(!c.ok&&c.err!=='gone')}))return;
    const rows=[],want=new Set();
    for(const e of L){const c=swData[e.i];if(!c||!c.ok||!+c.lb)continue;
      if(!e.o){try{const f=await api(`${DRV}${encodeURIComponent(e.i)}?fields=owners(emailAddress)`);e.o=(((f&&f.owners)||[])[0]||{}).emailAddress||''}catch(x){if(x&&x.auth)throw x}}
      const w=lbWeek(c);rows.push([0,String(c.lbn||lbFirst(c.n)||'Student').slice(0,24),w.d,w.m,await lbHash(e.i)]);if(e.o)want.add(e.o.toLowerCase())}
    rows.sort((a,b)=>b[2]-a[2]||b[3]-a[3]||a[1].localeCompare(b[1]));
    rows.forEach((x,i)=>{const p=rows[i-1];x[0]=p&&p[2]===x[2]&&p[3]===x[3]?p[0]:i+1});
    if(!r.id){r.id=await lbMake();st.lbr=r;save()}
    const h=r.id+JSON.stringify(rows),last=+(ls.get(LBW_KEY+'-at')||0);
    if(force||ls.get(LBW_KEY)!==h||Date.now()-last>60*60e3){
      await api(`${SHEETS}/${r.id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[
        {range:'Board!A1',values:[['Rank','Name','Days studied','Minutes','Key'],...rows]},
        {range:'Info!A1',values:[['Updated',new Date().toISOString()],['Window','Past 7 days'],['Students',rows.length]]}]})});
      await api(`${SHEETS}/${r.id}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges:[`Board!A${rows.length+2}:E`]})});
      ls.set(LBW_KEY,h);ls.set(LBW_KEY+'-at',String(Date.now()))}
    // Sharing follows the board: students on it can see it, students who left it can't.
    const ps=await pshPerms(r.id),have=new Map(ps.map(p=>[p.emailAddress.toLowerCase(),p.id]));
    const msg='You are on the Tsumiage class leaderboard. To see it, open https://tsumiage.atljapanese.com, go to Settings > Shared with you, and tap Add the leaderboard.';
    for(const em of want)if(!have.has(em)){try{await api(`${DRV}${r.id}/permissions?sendNotificationEmail=true&emailMessage=${encodeURIComponent(msg)}`,{method:'POST',body:JSON.stringify({role:'reader',type:'user',emailAddress:em})})}catch(x){if(x&&x.auth)throw x;console.warn('leaderboard share',em,x)}}
    for(const [em,id] of have)if(!want.has(em)){try{await api(`${DRV}${r.id}/permissions/${id}`,{method:'DELETE'})}catch(x){if(x&&x.auth)throw x}}
    r.n=rows.length;st.lbr=r;st.sw=L;save();lbAt=0;await lbLoad(true)}
  catch(e){console.warn('leaderboard',e);if(/^40[34]/.test(String(e&&e.message))&&st.lbr&&st.lbr.id){
      // The board was trashed by hand: start a new one next time.
      try{await api(`${DRV}${st.lbr.id}?fields=trashed`)}catch(x){if(/^404/.test(String(x&&x.message))){st.lbr={on:1};save()}}}}
  finally{lbRunning=false}}
async function lbStop(){const r=st.lbr||{};if(r.id){try{await api(DRV+r.id,{method:'PATCH',body:JSON.stringify({trashed:true})})}catch(e){if(e&&e.auth)throw e}}
  st.lbr={};ls.del(LBW_KEY);ls.del(LBD_KEY);lbData=null;save()}
// Runs after each sync, so the board stays fresh whenever Jeff has the app open.
function lbTick(){if(st.lbr&&st.lbr.on)try{swLoad(false)}catch(e){}else if(lbId())lbLoad(false)}

// ----- Everyone: reading the board -----
const lbId=()=>(st.lbr&&st.lbr.on&&st.lbr.id)||st.lbv||'';
async function lbLoad(force){const id=lbId();if(lbBusy||!id||!tokenOk()||!navigator.onLine)return;if(!force&&Date.now()-lbAt<10*60e3)return;lbBusy=true;lbAt=Date.now();
  try{const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Board!A2:E500&ranges=Info!A1:B3&valueRenderOption=UNFORMATTED_VALUE`);
    const [b,i]=r.valueRanges.map(v=>v.values||[]),inf={};i.forEach(x=>inf[x[0]]=x[1]);
    lbData={id,rows:b.filter(x=>x[1]!==undefined).map(x=>[+x[0]||0,String(x[1]),+x[2]||0,+x[3]||0,String(x[4]||'')]),up:String(inf.Updated||'')};ls.set(LBD_KEY,JSON.stringify(lbData))}
  catch(e){if(!(e&&e.auth)&&/^40[34]/.test(String(e&&e.message))&&id===st.lbv){lbData={id,gone:1}}}
  lbBusy=false;lbDraw(true)}
async function lbMineKey(){const c=st.shc;if(!c||!c.id||!c.lb){lbMine='';return''}if(!lbMine)lbMine=await lbHash(c.id);return lbMine}

function lbRow(x,me){return`<li class="lbrow${me?' me':''}"><span class="lbrk">${x[0]}</span><span class="lbnm">${esc(x[1])}${me?' <em>you</em>':''}</span><span class="lbd"><b>${x[2]}</b> ${x[2]===1?'day':'days'}</span><span class="lbm">${minTxt(x[3])}</span></li>`}
async function lbDraw(noLoad){const card=$('lbCard');if(!card||!window.__syncReady)return;const signed=everSigned()&&!!ls.get(K.sid),jeff=signed&&await lbJeff(),c=st.shc||{};
  const run=!!(st.lbr&&st.lbr.on),id=lbId();
  card.hidden=!signed||!(jeff||c.lb||st.lbv);if($('lbSetB'))$('lbSetB').hidden=card.hidden;if(!jeff&&$('viewSet')&&everSigned())$('viewSet').hidden=card.hidden;if(card.hidden)return;
  const mine=await lbMineKey(),d=lbData&&lbData.id===id?lbData:null;let body='',note='';
  $('lbOnB').hidden=!(jeff&&!run);$('lbOffB').hidden=!(jeff&&run);$('lbAdd').hidden=jeff||(!!st.lbv&&!(d&&d.gone));$('lbRe').hidden=!id;
  const sn=jeff&&!run?'Rank students who opt in by days studied, then minutes, over the past 7 days. Students turn it on under Share your progress and pick the name shown. It updates when you open Tsumiage, and only students on it can see it.':!jeff&&!$('lbAdd').hidden?'When Jeff next opens Tsumiage, Google emails you a link. Then tap Add the leaderboard and pick "Tsumiage leaderboard".':'';
  if($('lbSetNote')){$('lbSetNote').textContent=sn;$('lbSetNote').hidden=!sn}
  if(jeff&&!run)note='Turn it on in Settings, under Shared with you.';
  else if(!id)note=c.lb?"You're on the class leaderboard. When Jeff next opens Tsumiage, Google emails you a link. Then add it in Settings, under Shared with you.":'';
  else if(d&&d.gone)note="Can't open the leaderboard anymore. Add it again in Settings, under Shared with you.";
  else if(!d)note='Loading…';
  else if(!d.rows.length)note=jeff?'No students have opted in yet. They turn it on in Settings > Share your progress.':'Nobody is on the leaderboard yet.';
  else{const top=d.rows.slice(0,LB_TOP),me=mine?d.rows.find(x=>x[4]===mine):null;
    body=`<ol class="lblist">${top.map(x=>lbRow(x,x===me)).join('')}${me&&!top.includes(me)?`<li class="lbgap" aria-hidden="true">⋯</li>${lbRow(me,true)}`:''}</ol>`;
    if(c.lb&&!me)note="You'll show up after Jeff's next update.";
    else if(!c.lb&&!jeff)note="You're not on it right now. Turn it on in Settings > Share your progress.";
    if(jeff&&d.rows.length>LB_TOP)note=(note?note+' ':'')+`Students see the top ${LB_TOP} and their own spot. ${d.rows.length} students are on it.`}
  $('lbSub').textContent=id&&d&&d.up?'Past 7 days · updated '+ago(Date.parse(d.up)):'Past 7 days';
  $('lbBody').innerHTML=body;$('lbNote').textContent=note;$('lbNote').hidden=!note;
  if(!noLoad)lbLoad(false)}
function lbSay(t){['lbSt','lbSt2'].forEach(i=>{if($(i))$(i).textContent=t||''})}
$('lbOnB').onclick=async()=>{if(!tokenOk()){try{await connect(false)}catch(e){return}}st.lbr={on:1};save();lbSay('Building the leaderboard…');
  try{await swLoad(true);await lbRun(true);lbSay('')}catch(e){lbSay("Couldn't build it. Check your connection and try again.")}lbDraw(true)};
$('lbOffB').onclick=async()=>{if(!confirm('Turn off the class leaderboard? Students lose access to it, and the leaderboard sheet goes to your Drive trash.'))return;
  if(!tokenOk()){lbSay('Reconnect to Google first.');return}lbSay('Turning off…');try{await lbStop();lbSay('Turned off.')}catch(e){lbSay("Couldn't turn it off. Check your connection and try again.")}lbDraw(true)};
$('lbRe').onclick=async()=>{if(!tokenOk()){try{await connect(false)}catch(e){return}}if(st.lbr&&st.lbr.on){lbSay('Updating…');await swLoad(true);await lbRun(true);lbSay('')}else{await lbLoad(true)}};
$('lbAdd').onclick=async()=>{try{if(!tokenOk())await requestToken(false);await loadPicker();const P=window.google.picker;
    const v=new P.DocsView(P.ViewId.SPREADSHEETS).setOwnedByMe(false).setMode(P.DocsViewMode.LIST).setQuery('Tsumiage leaderboard');
    new P.PickerBuilder().addView(v).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Pick "Tsumiage leaderboard"')
      .setCallback(x=>{if(x.action!==P.Action.PICKED||!(x.docs||[])[0])return;st.lbv=x.docs[0].id;save();lbData=null;lbSay('');lbDraw(true);lbLoad(true)}).build().setVisible(true)}
  catch(e){lbSay(e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.")}};

// ----- Settings: the leaderboard tick, shown once sharing with Jeff is on -----
function lbSetDraw(){const c=st.shc||{};$('lbOn').checked=!!c.lb;$('lbNameRow').hidden=!c.lb;
  if(document.activeElement!==$('lbName'))$('lbName').value=c.lbn||lbFirst(c.n||$('pshName').value)}
$('lbOn').onchange=()=>{const on=$('lbOn').checked;$('lbOn').checked=!on;
  const name=($('lbName').value.trim()||lbFirst($('pshName').value)).slice(0,24);
  pshDo(async()=>{const c=st.shc||{};
    if(on){if(!name)throw{msg:'Type your name first.'};if(!(pshWho||[]).includes(TEACHER))throw{msg:'Share with Jeff first.'};c.lb=1;c.lbn=c.lbn||name;st.shc=c;save();await cardWrite(true)}
    else{c.lb=0;st.shc=c;save();if(c.id)await cardWrite(true)}
    lbMine='';try{lbDraw(true)}catch(e){}},
    on?'Adding you…':'Taking you off…',on?"You're on the leaderboard. It updates when Jeff next opens Tsumiage.":"You're off the leaderboard. Jeff's next update removes you.")};
$('lbName').onchange=async()=>{const n=$('lbName').value.trim().slice(0,24),c=st.shc||{};if(!n||n===(c.lbn||''))return;c.lbn=n;st.shc=c;save();
  if(c.id&&tokenOk()){try{await cardWrite(true);pshSay('Leaderboard name updated.')}catch(e){pshSay(pshErr(e))}}};

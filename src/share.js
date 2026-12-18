// ---------- Sharing progress, and progress shared with you ----------
// A student can share a short summary of their progress with Jeff and with book club partners. Nothing is shared until they turn it on.
// The summary is a small sheet the app makes in their own Drive, "Tsumiage progress (Name)", rewritten each time the app syncs.
// It's shared view-only through Drive permissions on the app's own file, which the drive.file permission allows. Stopping removes the access.
// People it's shared with add it under Progress > Shared with you, by picking it in Google's file picker (drive.file covers files picked there).
const PSH_ROWS=[['Name','n'],['Updated','up'],['Stage','stg'],['Learning path','path'],['Known words','w'],['Known kanji','k'],['Daily goal (min)','g'],['Streak (days)','sk'],['Longest streak (days)','best'],
  ['This week listening (min)','wl'],['This week reading (min)','wr'],['This week SRS and grammar (min)','ws'],['30-day average (min a day)','a30'],['All-time hours','h'],['Last studied','last'],['Titles finished','fin'],['On the class leaderboard','lb'],['Leaderboard name','lbn']];
const PSH_KEY=STORE+'-shc',SW_KEY=STORE+'-sw';
const pshK=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const stageOf=s=>{if(!s.kana)return 0;let i=1;for(let j=2;j<STAGES.length;j++){const g=STAGES[j];if((+s.words||0)>=g.w&&(+s.kanji||0)>=g.k)i=j;else break}return i};
// The summary, worked out from a log (this device's, or a whole sheet someone shared before summaries existed).
function cardOf(s){const m=new Map();(s.days||[]).forEach(r=>{if(+r[1]||+r[2]||+r[3])m.set(r[0],[+r[1]||0,+r[2]||0,+r[3]||0])});
  const t=today(),ks=[...m.keys()].sort(),ser=[];
  for(let d=ks.length?parse(ks[0]):new Date(t);d<=t;d.setDate(d.getDate()+1)){const v=m.get(pshK(d))||[0,0,0];ser.push({d:new Date(d),srs:v[0],lis:v[1],read:v[2]})}
  const sk=streaks(ser),m0=monday(t),wk=ser.filter(x=>pshK(x.d)>=m0),a30=ser.slice(-30),sum=(a,f)=>a.reduce((p,x)=>p+f(x),0);
  const rec=[];for(let i=13;i>=0;i--){const d=new Date(t);d.setDate(d.getDate()-i);const v=m.get(pshK(d))||[0,0,0];rec.push([pshK(d),v[1],v[2],v[0]])}
  const now=(s.bc||[]).filter(b=>!b.st).slice(0,12).map(b=>[String(b.t),String(b.y||''),+b.r||0,+b.v||0,b.u||'']);
  return{n:'',stg:stageOf(s),path:s.noPath?'off':'on',w:+s.words||0,k:+s.kanji||0,g:+s.goal||0,sk:sk.cur,best:sk.best,
    wl:sum(wk,x=>x.lis),wr:sum(wk,x=>x.read),ws:sum(wk,x=>x.srs),a30:Math.round(sum(a30,x=>x.lis+x.read+x.srs)/Math.max(1,a30.length)),
    h:Math.round((sum(ser,x=>x.lis+x.read+x.srs)/60+(+s.pre||0))*10)/10,last:ks.length?ks[ks.length-1]:'',fin:(s.finished||[]).length,lb:0,lbn:'',rec,now}}
const myCard=()=>{const c=st.shc||{};return Object.assign(cardOf(st),{n:c.n||'',lb:c.lb?1:0,lbn:c.lb?String(c.lbn||''):''})};

// ----- writing your summary -----
async function cardMake(name){const s=await api(SHEETS,{method:'POST',body:JSON.stringify({properties:{title:`Tsumiage progress (${name})`},sheets:[
    {properties:{title:'Progress'}},{properties:{title:'Recent',gridProperties:{frozenRowCount:1}}},{properties:{title:'Now',gridProperties:{frozenRowCount:1}}}]})});
  await api(DRV+s.spreadsheetId,{method:'PATCH',body:JSON.stringify({appProperties:{tsumiageCard:'1'},description:'Made by Tsumiage. A summary of your study progress, shared only with the people you choose in Tsumiage > Settings > Share your progress.'})});
  return s.spreadsheetId}
async function cardWrite(force){const c=st.shc;if(!c||!c.id||!tokenOk())return;const v=myCard(),h=JSON.stringify(v);if(!force&&ls.get(PSH_KEY)===c.id+h)return;
  v.up=new Date().toISOString();
  await api(`${SHEETS}/${c.id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[
    {range:'Progress!A1',values:PSH_ROWS.map(([l,k])=>[l,v[k]])},
    {range:'Recent!A1',values:[['Date','Listening (min)','Reading (min)','SRS and grammar (min)'],...v.rec]},
    {range:'Now!A1',values:[['Title','Type','Progress','Total','Count by'],...v.now]}]})});
  await api(`${SHEETS}/${c.id}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges:[`Now!A${v.now.length+2}:E`,`Progress!A${PSH_ROWS.length+1}:B`]})});
  ls.set(PSH_KEY,c.id+h)}
// Runs after each sync. A summary someone trashed by hand gets made again on the next change to sharing, not here.
async function cardSync(){try{await cardWrite(false)}catch(e){if(e&&e.auth)throw e;if(/^40[34]/.test(String(e&&e.message)))ls.del(PSH_KEY);console.warn('progress summary',e)}try{lbTick()}catch(e){}}
async function pshPerms(id){const r=await api(`${DRV}${id}/permissions?fields=permissions(id,emailAddress,role)`);return((r&&r.permissions)||[]).filter(p=>p.role!=='owner'&&p.emailAddress)}
// Who it's shared with comes from Drive itself each time Settings opens, so partners' addresses aren't kept in your sheet.
let pshWho=null;
async function pshTo(email){email=email.trim().toLowerCase();const c=st.shc||{};if(!c.n){const n=$('pshName').value.trim().slice(0,40);if(n){c.n=n;st.shc=c}}if(!c.n)throw{msg:'Type your name first, so they know whose progress it is.'};
  if(!c.id){c.id=await cardMake(c.n);st.shc=c;save()}
  await cardWrite(true);
  const me=c.n,msg=email===TEACHER?`${me} shared their Tsumiage progress with you.`:`${me} shared their Tsumiage progress with you. To see it, open https://tsumiage.atljapanese.com, go to Settings > Shared with you, and tap Add a sheet.`;
  await api(`${DRV}${c.id}/permissions?sendNotificationEmail=true&emailMessage=${encodeURIComponent(msg)}`,{method:'POST',body:JSON.stringify({role:'reader',type:'user',emailAddress:email})});
  if(email===TEACHER)await tchSheet(true);
  pshWho=null}
async function pshStop(email){email=email.toLowerCase();if(email===TEACHER)await tchSheet(false);const c=st.shc;if(!c||!c.id)return;
  // The leaderboard is built from what Jeff can see, so stopping sharing with him also takes you off it.
  if(email===TEACHER&&c.lb){c.lb=0;st.shc=c;save();try{await cardWrite(true)}catch(e){if(e&&e.auth)throw e}}
  const ps=await pshPerms(c.id),p=ps.find(x=>x.emailAddress.toLowerCase()===email);if(p)await api(`${DRV}${c.id}/permissions/${p.id}`,{method:'DELETE'});
  // Nobody left: the summary goes to the trash, so it doesn't sit in Drive.
  if(!ps.some(x=>x!==p)){try{await api(DRV+c.id,{method:'PATCH',body:JSON.stringify({trashed:true})})}catch(e){if(e&&e.auth)throw e}ls.del(PSH_KEY);st.shc={n:c.n,lbn:c.lbn};save()}
  pshWho=null}
function pshErr(e){if(e&&e.msg)return e.msg;if(e&&e.auth)return'Your Google sign-in expired. Reconnect and try again.';const t=String(e&&e.message||'');
  if(/invalidSharingRequest|not.*Google Account|notFound.*email|invalid/i.test(t))return"Couldn't share with that address. It needs to be a Google account, like a Gmail address.";
  return"Couldn't change sharing. Check your connection and try again."}

// ----- Settings: Share your progress -----
async function pshLoad(){const c=st.shc;if(!c||!c.id){pshWho=[];return}if(!tokenOk()){pshWho=null;return}
  try{pshWho=(await pshPerms(c.id)).map(p=>p.emailAddress.toLowerCase())}catch(e){const m=String(e&&e.message||'');if(/^404/.test(m)){st.shc={n:c.n};ls.del(PSH_KEY);save();pshWho=[]}else pshWho=null}}
async function pshDraw(load){const box=$('pshSet');if(!box)return;const signed=everSigned()&&!!ls.get(K.sid);$('pshOff').hidden=signed;$('pshOn').hidden=!signed;if(!signed)return;
  const c=st.shc||{};if(document.activeElement!==$('pshName'))$('pshName').value=c.n||(st.dc&&st.dc.n)||'';try{lbSetDraw()}catch(e){}
  $('pshPrev').innerHTML=swDetail(myCard(),true);
  if(load){$('pshWho').textContent='Checking who can see it…';$('pshJeff').disabled=true;await pshLoad()}
  const t=pshWho;$('pshJeff').disabled=!tokenOk()||!t;$('pshAdd').disabled=!tokenOk();
  if(!t){$('pshWho').textContent=tokenOk()?"Couldn't check sharing right now.":'Reconnect to Google to see or change sharing.';$('pshList').innerHTML='';return}
  $('pshJeff').checked=t.includes(TEACHER);const ps=t.filter(x=>x!==TEACHER);
  $('pshList').innerHTML=ps.map(x=>`<div class="pshrow"><span>${esc(x)}</span><button type="button" data-shx="${esc(x)}" aria-label="Stop sharing with ${esc(x)}">Stop</button></div>`).join('');
  $('pshWho').textContent=t.length?'Shared with '+t.map(x=>x===TEACHER?'Jeff':x).join(', ')+'. They can see it but not change it.':'Not shared with anyone.'}
function pshSay(t){$('pshSt').textContent=t||''}
async function pshDo(f,busy,done){if(!tokenOk()){pshSay('Your Google sign-in expired. Reconnect to Google first.');return}
  const els=[...$('pshOn').querySelectorAll('button,input')];els.forEach(x=>x.disabled=true);pshSay(busy);
  try{await f();pshSay(done)}catch(e){pshSay(pshErr(e))}
  els.forEach(x=>x.disabled=false);await pshDraw(true)}
$('pshName').onchange=async()=>{const n=$('pshName').value.trim().slice(0,40),c=st.shc||{};if(n===(c.n||''))return;c.n=n;st.shc=c;save();
  if(c.id&&n&&tokenOk()){try{await api(DRV+c.id,{method:'PATCH',body:JSON.stringify({name:`Tsumiage progress (${n})`})});await cardWrite(true);pshSay('Name updated.')}catch(e){pshSay(pshErr(e))}}pshDraw()};
$('pshJeff').onchange=()=>{const on=$('pshJeff').checked;$('pshJeff').checked=!on;
  // One switch: Jeff gets the summary and the whole log, and you join the class leaderboard. Off stops all three.
  pshDo(async()=>{if(on){const c=st.shc||{},n=lbFirst(c.n||$('pshName').value);if(n){c.lb=1;c.lbn=c.lbn||n.slice(0,24);st.shc=c;save()}try{await pshTo(TEACHER)}catch(e){c.lb=0;st.shc=c;save();throw e}}else await pshStop(TEACHER);
    lbMine='';try{lbDraw(true)}catch(e){}},
    on?'Sharing with Jeff…':'Stopping…',on?"Shared with Jeff. You show up on the leaderboard after Jeff's next update.":'Stopped sharing with Jeff and left the leaderboard.')};
$('pshAdd').onclick=()=>{const e=$('pshEmail').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){pshSay("That doesn't look like an email address.");return}
  if((pshWho||[]).includes(e.toLowerCase())){pshSay('Already shared with '+e+'.');return}
  pshDo(async()=>{await pshTo(e);$('pshEmail').value=''},'Sharing…','Shared with '+e+'. Google emails them a link, and they add it in Settings, under Shared with you.')};
$('pshEmail').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('pshAdd').click()}};
$('pshList').onclick=e=>{const b=e.target.closest('[data-shx]');if(!b)return;const em=b.dataset.shx;if(!confirm('Stop sharing your progress with '+em+'?'))return;
  pshDo(()=>pshStop(em),'Stopping…','Stopped sharing with '+em+'.')};

// ----- Progress tab: Shared with you -----
// Each entry: i = file id, n = name last seen. Kept in the synced profile so every device of yours has the same list.
let swData={},swHtml='',swBusy=false,swAt=0,swSort='n',swOpen=null;
try{swData=JSON.parse(ls.get(SW_KEY))||{}}catch(e){}
const swList=()=>Array.isArray(st.sw)?st.sw:[];
const minTxt=m=>{m=Math.round(m||0);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const dayTxt=k=>{if(!k)return'never';const d=Math.round((today()-parse(k))/864e5);return d<=0?'today':d===1?'yesterday':d<7?d+' days ago':parse(k).toLocaleDateString(undefined,{month:'short',day:'numeric'})};
const stgTxt=c=>c.path==='off'?'Off path':STAGES[c.stg]?STAGES[c.stg].n.replace('Stage ',''):'';
function swRead(rows,rec,now){const o={};rows.forEach(r=>{const k=(PSH_ROWS.find(x=>x[0]===r[0])||[])[1];if(k)o[k]=r[1]});
  ['stg','w','k','g','sk','best','wl','wr','ws','a30','h','fin','lb'].forEach(k=>o[k]=+o[k]||0);o.n=String(o.n||'');o.lbn=String(o.lbn||'');o.last=String(o.last||'');o.up=String(o.up||'');
  o.rec=rec.filter(r=>r[0]).map(r=>[String(r[0]),+r[1]||0,+r[2]||0,+r[3]||0]);o.now=now.filter(r=>r[0]).map(r=>[String(r[0]),String(r[1]||''),+r[2]||0,+r[3]||0,String(r[4]||'')]);return o}
async function swFetch(e){try{const r=await api(`${SHEETS}/${e.i}/values:batchGet?ranges=Progress!A1:B40&ranges=Recent!A2:D30&ranges=Now!A2:E30&valueRenderOption=UNFORMATTED_VALUE`);
    const [p,rc,nw]=r.valueRanges.map(v=>v.values||[]);return Object.assign(swRead(p,rc,nw),{ok:1,at:Date.now()})}
  catch(x){if(x&&x.auth)throw x;const m=String(x&&x.message||'');
    // No Progress tab: a whole Tsumiage sheet someone shared, so the summary is worked out from it.
    if(/^400/.test(m)){try{const R=await pull(e.i),pv=k=>{try{return JSON.parse(R.prof[k]||'null')}catch(_){return null}};
        const s={days:Object.keys(R.days).map(k=>[k,...R.days[k]]),bc:R.bc,finished:R.fin,words:pv('words'),kanji:pv('kanji'),kana:pv('kana'),goal:pv('goal'),noPath:pv('noPath'),pre:pv('pre')};
        return Object.assign(cardOf(s),{n:e.n||'',up:'',ok:1,whole:1,at:Date.now()})}catch(y){if(y&&y.auth)throw y}}
    return{ok:0,err:/^40[34]/.test(m)?'gone':'net',at:Date.now()}}}
async function swLoad(force){if(swBusy||!everSigned()||!tokenOk()||!navigator.onLine)return;if(!force&&Date.now()-swAt<5*60e3)return;swBusy=true;swAt=Date.now();swState('Updating…');
  try{const L=swList();let i=0;const one=async()=>{while(i<L.length){const e=L[i++],d=await swFetch(e);swData[e.i]=d.ok?d:Object.assign({},swData[e.i]||{},{ok:0,err:d.err});if(d.ok&&d.n&&d.n!==e.n)e.n=d.n}};
    await Promise.all([one(),one(),one(),one()]);ls.set(SW_KEY,JSON.stringify(swData));st.sw=L;save();swState('')}
  catch(e){swState(e&&e.auth?'Reconnect to Google to update.':"Couldn't update. Check your connection.")}
  swBusy=false;swDraw(true);try{if(st.lbr&&st.lbr.on)lbRun(false)}catch(e){}}
function swState(t){['swSt','swSt2'].forEach(i=>{if($(i))$(i).textContent=t})}
const SW_COLS=[['n','Name'],['stg','Learning stage'],['w','Words'],['wk','This week'],['a30','Avg a day'],['sk','Streak'],['last','Last studied']];
const swVal=(c,k)=>k==='wk'?c.wl+c.wr:k==='last'?c.last||'':k==='n'?(c.n||'').toLowerCase():c[k]||0;
function swDraw(noLoad){const card=$('swCard');if(!card)return;const signed=everSigned(),L=swList();if($('viewSet'))$('viewSet').hidden=!signed;card.hidden=!signed||!L.length;if(!signed)return;
  const cols=card.parentElement;if(L.length&&cols.firstElementChild!==card)cols.prepend(card);if(!L.length&&cols.lastElementChild!==card)cols.append(card);
  $('swEmpty').hidden=!!L.length;$('swFind').hidden=L.length<9;$('swRe').hidden=!L.length;
  const q=($('swFind').value||'').trim().toLowerCase();
  let rows=L.map(e=>({e,c:swData[e.i]||{}})).filter(x=>!q||(x.c.n||x.e.n||'').toLowerCase().includes(q));
  const dir=swSort==='n'?1:-1;rows.sort((a,b)=>{if(!a.c.ok!==!b.c.ok)return a.c.ok?-1:1;const x=swVal(a.c,swSort),y=swVal(b.c,swSort);return(x<y?-1:x>y?1:0)*dir});
  $('swTbl').hidden=!L.length;
  const html=`<thead><tr>${SW_COLS.map(([k,l])=>`<th class="sw-${k}"><button type="button" data-sws="${k}" aria-pressed="${swSort===k}">${l}</button></th>`).join('')}</tr></thead><tbody>`+rows.map(({e,c})=>{
    const nm=esc(c.n||e.n||'Someone');if(!c.ok)return`<tr class="swr" data-swi="${esc(e.i)}"><td class="sw-n"><b>${nm}</b></td><td colspan="6" class="mute small">${c.err==='gone'?"Can't open this anymore. They may have stopped sharing.":c.err?"Couldn't load. Try Refresh.":'Loading…'}</td></tr>`+(swOpen===e.i?`<tr class="swd"><td colspan="7"><div class="swdb"><div class="acctbtns"><button type="button" data-swrm="${esc(e.i)}">Remove from this list</button></div></div></td></tr>`:'');
    const quiet=!c.last||(today()-parse(c.last))/864e5>=4;
    return`<tr class="swr${swOpen===e.i?' open':''}" data-swi="${esc(e.i)}" tabindex="0" aria-expanded="${swOpen===e.i}"><td class="sw-n"><b>${nm}</b></td><td class="sw-stg">${esc(stgTxt(c))}</td><td class="sw-w">${c.w.toLocaleString()}</td><td class="sw-wk">${minTxt(c.wl+c.wr)}</td><td class="sw-a30">${minTxt(c.a30)}</td><td class="sw-sk">${c.sk?'🔥 '+c.sk:'0'}</td><td class="sw-last${quiet?' quiet':''}">${dayTxt(c.last)}</td></tr>`
      +(swOpen===e.i?`<tr class="swd"><td colspan="7">${swDetail(c)}<div class="acctbtns" style="margin-top:12px"><a class="btnlink" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(e.i)}/edit" target="_blank" rel="noopener">Open the sheet</a><button type="button" data-swrm="${esc(e.i)}">Remove from this list</button></div></td></tr>`:'')}).join('')+'</tbody>';
  // Only redrawn when something changed, so a row that has focus keeps it.
  if(html!==swHtml){$('swTbl').innerHTML=html;swHtml=html}
  if(!noLoad)swLoad(false)}
// The detail for one person. Also used in Settings to show students exactly what they share.
function swDetail(c,self){const mx=Math.max(c.g||0,...(c.rec||[]).map(r=>r[1]+r[2]+r[3]),1);
  const bars=(c.rec||[]).map(r=>{const im=r[1]+r[2],t=im+r[3],d=parse(r[0]);return`<div class="swbar" title="${d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}: ${minTxt(r[1])} listening, ${minTxt(r[2])} reading, ${minTxt(r[3])} SRS and grammar"><i style="height:${(t/mx*100).toFixed(1)}%"><s style="height:${t?(r[3]/t*100).toFixed(1):0}%"></s></i><em>${'日月火水木金土'[d.getDay()]}</em></div>`}).join('');
  const now=(c.now||[]).map(([t,y,r,v,u])=>{const unit=W[u]||'';return`<li><b>${esc(t)}</b> <span class="mute">${esc(y)}${u==='none'||!unit?'':v?` · ${r} of ${v} ${unit}`:` · ${r} ${unit} so far`}</span>${v&&u!=='none'?`<div class="lbar"><i style="width:${Math.min(100,r/v*100)}%"></i></div>`:''}</li>`}).join('');
  return`<div class="swdet">
    <div class="swfacts"><span><b>${c.path==='off'?'Off':esc(STAGES[c.stg]?STAGES[c.stg].n:'')}</b>${c.path==='off'?'learning path':esc(STAGES[c.stg]?STAGES[c.stg].name:'')}</span><span><b>${c.w.toLocaleString()}</b>words</span><span><b>${c.k.toLocaleString()}</b>kanji</span><span><b>${c.sk}</b>day streak${c.best>c.sk?` (best ${c.best})`:''}</span><span><b>${minTxt(c.a30)}</b>a day, last 30 days</span><span><b>${(c.h||0).toLocaleString()}</b>hours all time</span></div>
    <div class="swwk small"><b>This week:</b> ${minTxt(c.wl)} listening, ${minTxt(c.wr)} reading, ${minTxt(c.ws)} SRS and grammar${c.g?` · goal ${minTxt(c.g)} a day`:''}</div>
    ${(c.rec||[]).length?`<div class="swbars" role="img" aria-label="Study time, last 14 days">${bars}</div><div class="mute small swleg"><i></i> Listening and reading <i class="s"></i> SRS and grammar · last 14 days</div>`:''}
    ${now?`<div class="small" style="margin-top:12px"><b>Reading and watching now</b></div><ul class="swnow small">${now}</ul>`:''}
    <div class="mute small" style="margin-top:8px">${c.fin} ${c.fin===1?'title':'titles'} finished · last studied ${dayTxt(c.last)}${self?'':c.whole?' · from their whole sheet':c.up?' · updated '+ago(Date.parse(c.up)):''}</div></div>`}
$('swTbl').onclick=e=>{const s=e.target.closest('[data-sws]');if(s){const k=s.dataset.sws;swSort=k;swDraw(true);return}
  const rm=e.target.closest('[data-swrm]');if(rm){const id=rm.dataset.swrm,c=swData[id]||{},nm=c.n||(swList().find(x=>x.i===id)||{}).n||'this person';
    if(!confirm(`Remove ${nm} from Shared with you? This only takes them off your list. To see them again, add their sheet again.`))return;st.sw=swList().filter(x=>x.i!==id);delete swData[id];ls.set(SW_KEY,JSON.stringify(swData));save();swDraw(true);return}
  if(e.target.closest('a,button'))return;const r=e.target.closest('tr.swr');if(r){swOpen=swOpen===r.dataset.swi?null:r.dataset.swi;swDraw(true)}};
$('swTbl').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr.swr')){e.preventDefault();e.target.click()}};
$('swFind').oninput=()=>swDraw(true);
$('swRe').onclick=()=>{if(!tokenOk()){connect(false).then(()=>swLoad(true));return}swLoad(true)};
// Google's file picker, showing spreadsheets shared with you. Only the sheets picked here become visible to the app.
$('swAdd').onclick=async()=>{try{if(!tokenOk())await requestToken(false);await loadPicker();const P=window.google.picker;
    const v=new P.DocsView(P.ViewId.SPREADSHEETS).setOwnedByMe(false).setMode(P.DocsViewMode.LIST).setQuery('Tsumiage');
    new P.PickerBuilder().addView(v).enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Pick the Tsumiage sheets people shared with you')
      .setCallback(d=>{if(d.action!==P.Action.PICKED)return;const L=swList(),have=new Set(L.map(x=>x.i));let n=0;
        (d.docs||[]).forEach(x=>{if(!have.has(x.id)){L.push({i:x.id,n:String(x.name||'').replace(/^Tsumiage progress \((.*)\)$/,'$1').replace(/^Tsumiage$/,'')});n++}});
        st.sw=L;save();swState(n?'Added '+n+'.':'Already on your list.');swDraw(true);swLoad(true)}).build().setVisible(true)}
  catch(e){swState(e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.")}};

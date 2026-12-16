// ---------- Google sign-in and sync ----------
const CLIENT_ID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.file';
const K={tok:STORE+'-tok',sid:STORE+'-sid',acct:STORE+'-acct',base:STORE+'-base',local:STORE+'-local',last:STORE+'-last',rtab:STORE+'-rtab',stab:STORE+'-stab'};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const SHEETS='https://sheets.googleapis.com/v4/spreadsheets';
let tok=null,tc=null,tcWait=null,syncing=false,again=false,syncTimer=null,syncState='local',lastErr='';
try{const x=JSON.parse(ls.get(K.tok));if(x&&x.exp>Date.now()+60e3)tok=x}catch(e){}
const everSigned=()=>ls.get(K.acct)==='1';
const tokenOk=()=>tok&&tok.exp>Date.now()+30e3;

function loadGis(){return new Promise((res,rej)=>{if(window.google&&google.accounts&&google.accounts.oauth2)return res();
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>res();s.onerror=()=>rej(new Error('gis'));document.head.append(s)})}
function initTc(){if(tc||!(window.google&&google.accounts&&google.accounts.oauth2))return;
  tc=google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:SCOPE,
    callback:r=>{const w=tcWait;tcWait=null;if(r&&r.access_token){tok={t:r.access_token,exp:Date.now()+((+r.expires_in||3600)-60)*1000};ls.set(K.tok,JSON.stringify(tok));ls.set(K.acct,'1');w&&w.res()}else w&&w.rej(r)},
    error_callback:e=>{const w=tcWait;tcWait=null;w&&w.rej(e)}})}
loadGis().then(initTc).catch(()=>{});
// Must be called from a tap so the Google popup is allowed.
function requestToken(first){if(!tc){initTc()}if(!tc){setSync('bad','Google sign-in did not load. Check your connection and try again.');return Promise.reject(new Error('gis'))}
  return new Promise((res,rej)=>{tcWait={res,rej};tc.requestAccessToken({prompt:first?'select_account':''})})}

async function api(url,opt={}){if(!tokenOk())throw{auth:true};
  const r=await fetch(url,Object.assign({},opt,{headers:{Authorization:'Bearer '+tok.t,'Content-Type':'application/json'}}));
  if(r.status===401){tok=null;ls.del(K.tok);throw{auth:true}}
  if(!r.ok){const t=await r.text();throw new Error(r.status+' '+t.slice(0,160))}
  return r.status===204?null:r.json()}

let freshSheet=false,sheetChecked=false;
// Picks this app's sheet. Drive's drive.file permission only lists files this app created,
// so other sheets (like a personal tracker) are never visible here, whatever their name.
async function ensureSheet(){let id=ls.get(K.sid);freshSheet=false;
  if(id&&sheetChecked)return id;
  const q=encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false and appProperties has { key='tsumiageApp' and value='1' }");
  const l=await api(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime&fields=files(id,name,appProperties)&pageSize=20`);
  let files=(l&&l.files)||[],pick=null;const own=[...files];
  // A sheet this device already used, from before the app was named Tsumiage, is kept if it has the app's own Days and Library headers. Any other sheet (like one picked to import from) is never written to.
  if(id&&!own.some(f=>f.id===id)){try{const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Days!A1:B1&ranges=Library!A1:F1`),d=((r.valueRanges[0]||{}).values||[])[0]||[],lb=((r.valueRanges[1]||{}).values||[])[0]||[];
    if(d[0]==='Date'&&d[1]==='SRS and Grammar (min)'&&lb[0]==='Title'&&lb[5]==='Count by')own.push({id,name:'',appProperties:{}})}catch(e){if(e.auth)throw e}}
  files=own;
  if(files.length===1)pick=files[0];
  else if(files.length>1){let best=-1;for(const f of files){let n=0;try{const r=await api(`${SHEETS}/${f.id}/values/Days!A2:A`);n=(r.values||[]).length}catch(e){if(e.auth)throw e}
      if(n>best){best=n;pick=f}}}
  // The app's sheet is tagged and named Tsumiage (older sheets get renamed the first time they're found).
  if(pick){if(!(pick.appProperties&&pick.appProperties.tsumiageApp==='1')||pick.name!=='Tsumiage'){try{await api(`https://www.googleapis.com/drive/v3/files/${pick.id}`,{method:'PATCH',body:JSON.stringify({name:'Tsumiage',appProperties:{tsumiageApp:'1'}})})}catch(e){if(e.auth)throw e}}
    if(pick.id!==id){ls.del(K.base);id=pick.id}}
  else{const s=await api(SHEETS,{method:'POST',body:JSON.stringify({properties:{title:'Tsumiage'},sheets:[
      {properties:{title:'Days',gridProperties:{frozenRowCount:1}}},{properties:{title:'Library',gridProperties:{frozenRowCount:1}}},{properties:{title:'Profile'}}]})});
    id=s.spreadsheetId;freshSheet=true;ls.del(K.base);
    await api(`https://www.googleapis.com/drive/v3/files/${id}`,{method:'PATCH',body:JSON.stringify({appProperties:{tsumiageApp:'1'}})})}
  ls.set(K.sid,id);sheetChecked=true;return id}

const PROF=['goal','wgoal','words','kanji','kana','pace','bd','wH','kH','noPath','mock','dc','tl','pos','drv','pre','rsHide','kanaL','gramL','shc','sw','genkiL','shd','lbr','lbv','mgoal','ygoal','bgOff','rcp'];
function proj(s){const days={};s.days.forEach(r=>{if(r[1]||r[2]||r[3])days[r[0]]=[+r[1]||0,+r[2]||0,+r[3]||0]});
  const prof={};PROF.forEach(k=>prof[k]=JSON.stringify(s[k]===undefined?null:s[k]));
  return{days,lib:JSON.stringify({bc:s.bc||[],fin:s.finished||[]}),prof,rs:JSON.stringify(rsNorm(s.rs)),ss:JSON.stringify(ssNorm(s.ss))}}
// Reading sessions from the book and manga readers (reading speed), one row each on the sheet's Reading tab.
const rsNorm=a=>(a||[]).map(r=>[String(r[0]),String(r[1]||''),String(r[2]||''),r[3]==='m'?'m':'b',+r[4]||0,+r[5]||0,+r[6]||0,+r[7]||0]).sort((x,y)=>x[1]<y[1]?-1:x[1]>y[1]?1:x[0]<y[0]?-1:x[0]>y[0]?1:0);
const baseProj=()=>{try{const b=JSON.parse(ls.get(K.base));if(b){if(b.rs==null)b.rs='[]';if(b.ss==null)b.ss='[]';return b}}catch(e){}return Object.assign(proj(blank()),{days:{},lib:JSON.stringify({bc:[],fin:[]}),rs:'[]',ss:'[]'})};
function localChanged(){const L=proj(st),B=baseProj();if(JSON.stringify(L.days)!==JSON.stringify(B.days))return true;if(L.lib!==B.lib||L.rs!==B.rs||L.ss!==B.ss)return true;return PROF.some(k=>L.prof[k]!==B.prof[k])}

async function pull(id){const r=await api(`${SHEETS}/${id}/values:batchGet?ranges=Days!A2:D&ranges=Library!A2:M&ranges=Profile!A1:B&ranges=Reading!A2:H${ssTabOk(id)?'&ranges=Sessions!A2:K':''}&valueRenderOption=UNFORMATTED_VALUE`);
  const [d,l,p,rd0,ss0]=r.valueRanges.map(v=>v.values||[]);
  // Dates may come back as text (2026-12-11) or, if someone edited the sheet by hand, as Sheets date numbers.
  const dk=v=>{if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5);return d.toISOString().slice(0,10)}
    const t=String(v||'').trim(),m=t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0')}return t};
  const days={};d.forEach(x=>{const k=dk(x[0]);if(/^\d{4}-\d{2}-\d{2}$/.test(k))days[k]=[+x[1]||0,+x[2]||0,+x[3]||0]});
  const bc=[],fin=[];l.forEach(x=>{if(!x[0])return;const t=String(x[0]),y=String(x[1]||'Manga');if(x[4])fin.push([x[4]==='Date unknown'?'':dk(x[4]),y,t]);const m={};if(+x[7])m.lv=+x[7];if(+x[8])m.p=+x[8];if(x[9])m.s=String(x[9]);if(x[10]==='-')m.nc=1;else if(x[10])m.c=String(x[10]);if(+x[11])m.min=+x[11];
    if(x[4]){if(Object.keys(m).length)fin[fin.length-1].push(m)}
    else{const b={t,y,v:String(x[2])==='0'?0:(+x[2]||1),r:+x[3]||0};const u=String(x[5]||'');if(/^(vols|pages|eps|vids|ch|none)$/.test(u))b.u=u;if(x[6]==='hold'||x[6]==='drop')b.st=String(x[6]);if(m.lv)b.lv=m.lv;if(m.s)b.s=m.s;if(m.c)b.c=m.c;if(m.min)b.min=m.min;if(x[12]!==''&&x[12]!=null&&!isNaN(+x[12]))b.rt=+x[12];bc.push(b)}});
  const prof={};p.forEach(x=>{if(PROF.includes(x[0]))prof[x[0]]=String(x[1]??'null')});
  const rs=rsNorm(rd0.filter(x=>x[0]).map(x=>[x[0],dk(x[1]),x[2],x[3]==='Manga'?'m':'b',Math.round((+x[4]||0)*60),x[5],x[6],x[7]]));
  const ss=ss0?ssNorm(ss0.filter(x=>x[0]&&dk(x[1])).map(x=>[x[0],dk(x[1]),+x[8]||0,SS_CAT.indexOf(String(x[3]))<0?1:SS_CAT.indexOf(String(x[3])),+x[4]||0,x[5],x[6],x[7]?1:0,+x[9]||0,x[10]])):null;
  return{days,bc,fin,prof,rs,ss,empty:!d.length&&!l.length&&!p.length}}

function merge(R){const L=proj(st),B=baseProj();
  const days=Object.assign({},R.days);
  const ks=new Set([...Object.keys(L.days),...Object.keys(B.days)]);
  ks.forEach(k=>{const l=L.days[k]||[0,0,0],b=B.days[k]||[0,0,0],r=R.days[k]||[0,0,0];
    if(JSON.stringify(l)===JSON.stringify(b))return;
    const v=[0,1,2].map(i=>l[i]!==b[i]?l[i]:r[i]);if(v[0]||v[1]||v[2])days[k]=v;else delete days[k]});
  st.days=Object.keys(days).sort().map(k=>[k,...days[k],0,0]);
  if(!R.empty){const lb=JSON.parse(L.lib),bb=JSON.parse(B.lib);st.bc=mergeList(lb.bc,bb.bc,R.bc,b=>b.t);st.finished=mergeList(lb.fin,bb.fin,R.fin,f=>f[0]+'|'+f[1]+'|'+f[2])}
  {const P=s=>{try{return JSON.parse(s||'null')||[]}catch(e){return[]}};if(R.prof.drv!==undefined||st.drv)st.drv=mergeList(P(L.prof.drv),P(B.prof.drv),P(R.prof.drv),x=>x.i)}
  PROF.forEach(k=>{if(k!=='pos'&&k!=='drv'&&L.prof[k]===B.prof[k]&&R.prof[k]!==undefined){try{st[k]=JSON.parse(R.prof[k])}catch(e){}}});
  let rp={};try{rp=JSON.parse(R.prof.pos||'null')||{}}catch(e){}st.pos=mergePos(st.pos,rp);
  if(R.rs)st.rs=rsNorm(mergeList(JSON.parse(L.rs),JSON.parse(B.rs),R.rs,x=>x[0]));
  if(R.ss)st.ss=ssNorm(mergeList(JSON.parse(L.ss),JSON.parse(B.ss),R.ss,x=>x[0]))}
// Three-way merge of a list, one title at a time: a title changed on this device keeps this device's version,
// anything else takes the sheet's version, so changes made on two devices both survive. Same keys are told apart by count.
function mergeList(L,B,R,key){const ix=a=>{const m=new Map(),seen={};(a||[]).forEach(x=>{let k=key(x);seen[k]=(seen[k]||0)+1;m.set(k+'#'+seen[k],x)});return m};
  const l=ix(L),b=ix(B),r=ix(R),J=x=>JSON.stringify(x===undefined?null:x),out=new Map();
  // New titles from the sheet go first (new titles are added at the top), then this device's order.
  for(const [k,x] of r)if(!l.has(k)&&!b.has(k))out.set(k,x);
  for(const [k,x] of l){const same=J(x)===J(b.get(k));if(!same)out.set(k,x);else if(r.has(k))out.set(k,r.get(k))}
  return[...out.values()]}
// Reading places in uploaded books and manga, by file fingerprint: the newer one wins. Keeps the 150 most recent.
function mergePos(a,b){const o=Object.assign({},a||{});for(const [k,v] of Object.entries(b||{}))if(v&&(!o[k]||(+v.t||0)>(+o[k].t||0)))o[k]=v;
  const ks=Object.keys(o).sort((x,y)=>(o[y].t||0)-(o[x].t||0));ks.slice(150).forEach(k=>delete o[k]);return o}

async function push(id){const days=st.days.filter(r=>r[1]||r[2]||r[3]).map(r=>[r[0],r[1],r[2],r[3]]);
  const lib=[...st.bc.map(b=>[b.t,b.y,b.v,b.r,'',b.u||'',b.st||'',b.lv||'','',b.s||'',b.c||'',b.min||'',b.rt!=null?b.rt:'']),...st.finished.map(f=>{const m=f[3]||{};return[f[2],f[1],'','',f[0]||'Date unknown','','',m.lv||'',m.p||'',m.s||'',m.c||(m.nc?'-':''),m.min||'','']})];
  const prof=PROF.map(k=>[k,JSON.stringify(st[k]===undefined?null:st[k])]);
  const rs=rsNorm(st.rs).map(r=>[r[0],r[1],r[2],r[3]==='m'?'Manga':'Book',Math.round(r[4]/60*100)/100,r[5],r[6]||'',r[7]||'',r[4]>=60&&r[5]?Math.round(r[5]/(r[4]/60)):'']);
  const ssOn=ssTabOk(id),sr=ssOn?ssNorm(st.ss).map(x=>[x[0],x[1],x[2]?ssClock(x[2]):'',SS_CAT[x[3]],x[4],x[5],x[6],x[7]?'yes':'',x[2]||'',x[8]||'',x[9]]):[];
  await api(`${SHEETS}/${id}/values:batchUpdate`,{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:[
    {range:'Days!A1',values:[['Date','SRS and Grammar (min)','Listening (min)','Reading (min)'],...days]},
    {range:'Library!A1',values:[['Title','Type','Total','Progress','Finished on','Count by','Status','Level','Pages','Series','Cover','Minutes','Episode minutes'],...lib]},
    {range:'Profile!A1',values:prof},
    {range:'Reading!A1',values:[['Session','Date','Title','Type','Minutes','Characters','Pages','Pages with text','Characters per minute'],...rs]},
    ...(ssOn?[{range:'Sessions!A1',values:[['Session','Date','Start','Activity','Minutes','Title','Source','Background','Start (ms)','End (ms)','Counts toward'],...sr]}]:[])]})});
  await api(`${SHEETS}/${id}/values:batchClear`,{method:'POST',body:JSON.stringify({ranges:[`Days!A${days.length+2}:D`,`Library!A${lib.length+2}:M`,`Profile!A${prof.length+1}:B`,`Reading!A${rs.length+2}:I`,...(ssOn?[`Sessions!A${sr.length+2}:K`]:[])]})})}

// Sheets made before reading speed have no Reading tab, so it's added the first time this device syncs with them.
// Sessions (Stats > History) get a Sessions tab the same way.
async function ensureReadTab(id){if(ls.get(K.rtab)===id&&ls.get(K.stab)===id)return;const r=await api(`${SHEETS}/${id}?fields=sheets.properties.title`),have=((r&&r.sheets)||[]).map(s=>s.properties&&s.properties.title);
  const add=['Reading','Sessions'].filter(t=>!have.includes(t)).map(title=>({addSheet:{properties:{title,gridProperties:{frozenRowCount:1}}}}));
  if(add.length)await api(`${SHEETS}/${id}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:add})});
  ls.set(K.rtab,id);ls.set(K.stab,id)}
const ssTabOk=id=>ls.get(K.stab)===id;
let inSync=false;
async function sync(){if(!everSigned()){setSync('local');return}
  if(!tokenOk()){setSync('warn','Tap to reconnect');return}
  if(!navigator.onLine){setSync('warn','Offline');return}
  if(syncing){again=true;return}syncing=true;setSync('busy','Saving…');
  try{const id=await ensureSheet();await ensureReadTab(id);try{await srsTabs(id)}catch(e){ls.del(SK2.tab)}const R=freshSheet?null:await pull(id);
    if(R){inSync=true;merge(R);quiet=true;refresh();quiet=false;inSync=false;if(window.posPulled)posPulled()}
    const L=proj(st);
    const same=R&&JSON.stringify(L.days)===JSON.stringify(R.days)&&L.rs===JSON.stringify(R.rs)&&(!R.ss||L.ss===JSON.stringify(R.ss))&&L.lib===JSON.stringify({bc:R.bc,fin:R.fin})&&PROF.every(k=>R.prof[k]===L.prof[k]);
    if(!same)await push(id);
    ls.set(K.base,JSON.stringify(L));try{await srsSync(id)}catch(e){if(e&&e.auth)throw e;console.warn('cards sync',e)}await cardSync();ls.set(K.last,String(Date.now()));setSync('ok','Saved');acct()}
  catch(e){inSync=false;if(/Reading|Sessions/.test(String(e&&e.message))){ls.del(K.rtab);ls.del(K.stab)}if(e&&e.auth)setSync('warn','Tap to reconnect');else if(!navigator.onLine)setSync('warn','Offline');else{lastErr=String(e&&e.message||e);setSync('bad','Sync problem')}}
  syncing=false;if(again){again=false;sync()}}

function afterSave(){if(inSync||!everSigned())return;if(!localChanged())return;
  if(!tokenOk()){setSync('warn','Tap to reconnect');return}
  clearTimeout(syncTimer);syncTimer=setTimeout(sync,1200);setSync('busy','Saving…')}

function setSync(state,txt){syncState=state;const b=$('sync');if(!b)return;
  b.className='sync '+state;const gr=$('gear');if(gr)gr.dataset.sync=state;b.querySelector('span').textContent=state==='local'?'Not signed in':txt||'';
  b.title=state==='bad'&&lastErr?lastErr:'';b.setAttribute('aria-label','Sync: '+(state==='local'?'not signed in':txt||state));
  const rb=$('rebar');if(rb){const show=state==='warn'&&everSigned();rb.hidden=!show;if(show)$('rebarTxt').textContent=localChanged()?'Your Google sign-in expired, so your latest changes are only on this device.':'Your Google sign-in expired. Reconnect to get changes from your other devices.'}acct()}

async function connect(first){try{await requestToken(first);$('welcome').hidden=true;await sync();if(first)maybeSetup()}
  catch(e){if(e&&(e.type==='popup_closed'||e.error==='access_denied'))banner('Sign-in was canceled. Your log is still saved on this device.',true);
    else if(e&&e.type==='popup_failed_to_open')banner('Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.',true);
    else if(!(e&&e.message==='gis'))banner('Could not sign in. Try again in a moment.',true)}}
// Optional: share the sheet (view only) with the school's teacher account. Uses Drive permissions on the app's own file, which drive.file allows.
const TEACHER='jeffatljapanese@gmail.com',DRV='https://www.googleapis.com/drive/v3/files/';
async function tchFind(id){const r=await api(`${DRV}${id}/permissions?fields=permissions(id,emailAddress)`);return((r&&r.permissions)||[]).find(p=>(p.emailAddress||'').toLowerCase()===TEACHER)}
async function tchCheck(){const id=ls.get(K.sid),box=$('tchSet');box.hidden=!(everSigned()&&id);if(box.hidden)return;
  if(!tokenOk()){$('tchOn').disabled=true;$('tchSt').textContent='Reconnect to Google to change this.';return}
  $('tchOn').disabled=true;$('tchSt').textContent='';try{$('tchOn').checked=!!(await tchFind(id))}catch(e){$('tchSt').textContent="Couldn't check sharing right now."}$('tchOn').disabled=false}
$('tchOn').onchange=async()=>{const on=$('tchOn').checked,id=ls.get(K.sid);if(!id||!tokenOk()){$('tchOn').checked=!on;return}$('tchOn').disabled=true;$('tchSt').textContent=on?'Sharing…':'Stopping…';
  try{if(on){await api(`${DRV}${id}/permissions?sendNotificationEmail=true&emailMessage=${encodeURIComponent('Shared from Tsumiage.')}`,{method:'POST',body:JSON.stringify({role:'reader',type:'user',emailAddress:TEACHER})});$('tchSt').textContent='Shared. Jeff can see your log now.'}
    else{const p=await tchFind(id);if(p)await api(`${DRV}${id}/permissions/${p.id}`,{method:'DELETE'});$('tchSt').textContent='Stopped sharing.'}}
  catch(e){$('tchOn').checked=!on;$('tchSt').textContent=e&&e.auth?'Reconnect to Google and try again.':"Couldn't change sharing. Try again in a moment."}
  $('tchOn').disabled=false};
function openSettings(){acct();$('settings').hidden=false;$('setClose').focus();tchCheck();pshDraw(true)}
function closeSettings(){$('settings').hidden=true}
$('sync').onclick=()=>{if(!everSigned())openSettings();else if(!tokenOk())connect(false);else{setSync('busy','Saving…');sync()}};
$('gear').onclick=openSettings;$('setClose').onclick=closeSettings;
$('settings').onclick=e=>{if(bgTap(e,$('settings')))closeSettings()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('settings').hidden){e.stopImmediatePropagation();closeSettings()}});
$('wSign').onclick=()=>connect(true);
$('wLocal').onclick=()=>{ls.set(K.local,'1');$('welcome').hidden=true;maybeSetup()};
$('aSign').onclick=()=>connect(!everSigned());
$('rebarGo').onclick=()=>connect(false);
$('aSync').onclick=()=>{if(!tokenOk())connect(false);else sync()};
$('aOut').onclick=()=>{if(!confirm('Sign out? Your log stays in your Google Sheet. This device\'s copy will be cleared.'))return;
  try{if(tok&&window.google)google.accounts.oauth2.revoke(tok.t,()=>{})}catch(e){}
  Object.values(K).forEach(ls.del);ls.del(STORE);location.reload()};
function ago(t){const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+(m===1?' minute ago':' minutes ago'):Math.round(m/60)<24?Math.round(m/60)+' hours ago':new Date(t).toLocaleDateString()}
function acct(){const s=ls.get(K.sid),signed=everSigned(),fresh=tokenOk(),last=+ls.get(K.last)||0;
  $('aSign').hidden=signed&&fresh;$('aSign').textContent=signed?'Reconnect to Google':'Sign in with Google';
  $('aSync').hidden=!(signed&&fresh&&(syncState==='bad'||syncState==='warn'));
  $('aOut').hidden=!signed;$('aSheet').hidden=!s;if(s)$('aSheet').href='https://docs.google.com/spreadsheets/d/'+s+'/edit';
  $('acctTxt').textContent=!signed?'Not signed in. Your log is saved on this device only. Sign in to save it to your Google Drive and use it on other devices.'
    :!fresh?'Your Google sign-in expired. Reconnect to keep syncing. Nothing is lost, and anything you log now will sync after you reconnect.'
    :syncState==='bad'?'The last sync failed. Tap Sync now to try again.'
    :syncState==='warn'?'You\'re offline. Anything you log will sync when you\'re back online.'
    :syncState==='busy'?'Saving to your Google Drive…'
    :'Saved to your Google Drive'+(last?', '+ago(last):'')+'. Syncs across your devices.'}
// ---------- install ----------
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('aInstall').hidden=false;$('instSet').hidden=false});
$('aInstall').onclick=async()=>{if(!deferred)return;deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;$('aInstall').hidden=true;$('instSet').hidden=$('iosTip').hidden};
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
$('iosTip').hidden=!(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!standalone);if(!$('iosTip').hidden)$('instSet').hidden=false;
// ---------- updates ----------
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').then(reg=>{
  const ask=w=>{$('toastTxt').textContent='A new version is ready.';$('toast').hidden=false;$('toastBtn').onclick=()=>{w.postMessage('skip')}};
  if(reg.waiting&&navigator.serviceWorker.controller)ask(reg.waiting);
  reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ask(w)})});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})})}).catch(()=>{});
  let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded)return;reloaded=true;location.reload()})}
// ---------- start ----------
addEventListener('online',()=>sync());
// When Google sign-in has run out, the first tap anywhere in the app reconnects, so other devices' changes come in.
let tapTry=0;document.addEventListener('click',e=>{if(!everSigned()||tokenOk()||tcWait||Date.now()-tapTry<60e3)return;if(e.target.closest('#sync,#aSync,#aSign,#rebar'))return;tapTry=Date.now();connect(false)},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&everSigned()&&tokenOk()&&localChanged()&&!syncing){clearTimeout(syncTimer);sync()}});
addEventListener('focus',()=>{if(everSigned()&&!syncing)sync()});
setInterval(()=>{if(document.visibilityState==='visible'&&everSigned()&&tokenOk()&&!syncing)sync()},120000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&everSigned())sync()});
if(!everSigned()&&ls.get(K.local)!=='1'&&!st.days.length)$('welcome').hidden=false;
setSync(everSigned()?(tokenOk()?'busy':'warn'):'local',everSigned()?(tokenOk()?'Saving…':'Tap to reconnect'):'');
if(everSigned())sync();
window.__syncReady=true;

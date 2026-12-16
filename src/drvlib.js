
// ---------- Library: a "Tsumiage library" folder in the student's own Google Drive, adding from Drive or this device, and videos ----------
// Tsumiage only has drive.file access: Google lets it see files it made and files picked in Google's picker, never the rest of a folder.
// So the app keeps a folder of its own, "Tsumiage library", with a folder for each series inside. Files saved from this device are
// uploaded there, and files picked in Drive get a shortcut there. Every device lists that folder, so the whole library loads anywhere.
// Nothing is uploaded unless the student turns on "Save to my Google Drive" when adding, and then only to their own Drive.
const LBF='application/vnd.google-apps.folder',LBS='application/vnd.google-apps.shortcut',LBDRV='https://www.googleapis.com/drive/v3/files';
const LBVID=/\.(mp4|m4v|mkv|webm|mov)$/i,LBSUB=/\.(srt|vtt|ass|ssa)$/i;
const lbKind=n=>/\.epub$/i.test(n)?'b':/\.(cbz|zip)$/i.test(n)?'m':LBVID.test(n)?'v':LBSUB.test(n)?'s':/\.mokuro$/i.test(n)?'k':MIMG.test(n)?'i':'';
const lbBase=n=>String(n||'').replace(/\.[^.\/]+$/,'').replace(/\.(ja|jp|jpn|japanese)$/i,'');
// Series and episode numbers from a video's file name: "[Group] Frieren - 03 (1080p).mkv" is Frieren, episode 3.
const vClean=t=>String(t||'').replace(/\.[a-z0-9]{2,4}$/i,'').replace(/[_]+/g,' ').replace(/\.(?=\S)/g,' ').replace(/\s*[\[【(（][^\]】)）]*[\]】)）]\s*/g,' ')
  .replace(/\b(?:2160p|1080p|720p|480p|4k|x26[45]|hevc|h ?26[45]|10 ?bit|aac|flac|web(?:-?dl|rip)?|bd(?:rip)?|blu-?ray|dual audio)\b/ig,' ').replace(/\s+/g,' ').trim();
const vYear=n=>n>=1900&&n<=2099;
function vSeries(t){let s=vClean(t),m=s.match(/^(.*?)\s*(?:[-–]\s*)?(?:s\d+\s*)?(?:ep?|episode|第)?\s*(\d+)(?:v\d)?\s*(?:話)?\s*$/i);
  if(m&&m[1]&&!(vYear(+m[2])&&!/(?:ep?|episode|第|[-–])\s*\d+\D*$/i.test(s)))s=m[1];s=s.replace(/[\s\-–:：]+$/,'').trim();return s||String(t||'').replace(/\.[^.]+$/,'')}
function vEp(t){const s=vClean(t),m=s.match(/s\d+\s*e(\d+)/i)||s.match(/(?:\bep?|episode|第)\s*(\d+)/i)||s.match(/[-–]\s*(\d+)(?:v\d)?\D*$/)||s.match(/(\d+)(?:v\d)?\D*$/);
  const n=m?+m[1]:0;return vYear(n)&&!/s\d+\s*e|ep|episode|第|[-–]/i.test(m[0])?0:n}

// The library as last listed, kept on this device so it shows at once. items: {i: file id (a shortcut's target), c: the entry in
// the library folder (the shortcut, or the file itself), n: name, s: series, k: kind (m manga, b book, v video, s subtitles, k .mokuro), z: size, p: folder}.
const LBK=STORE+'-lib';
let lb={t:0,root:'',items:[],dirs:{}};try{lb=Object.assign(lb,JSON.parse(localStorage.getItem(LBK)||'{}'))}catch(e){}
const lbSave=()=>{try{localStorage.setItem(LBK,JSON.stringify(lb))}catch(e){}};
const lbFind=id=>lb.items.find(x=>x.i===id);
async function lbRoot(make){if(lb.root)return lb.root;
  const q=encodeURIComponent(`mimeType='${LBF}' and trashed=false and appProperties has { key='tsumiageLib' and value='1' }`);
  const j=await api(`${LBDRV}?q=${q}&fields=files(id)&pageSize=5`);let id=j&&j.files&&j.files[0]&&j.files[0].id;
  if(!id&&make)id=(await api(LBDRV+'?fields=id',{method:'POST',body:JSON.stringify({name:'Tsumiage library',mimeType:LBF,appProperties:{tsumiageLib:'1'},
    description:'Books, manga and videos for Tsumiage. Each folder is a series. Shortcuts point to files elsewhere in your Drive.'})})).id;
  if(id){lb.root=id;lbSave()}return id||''}
async function lbList(id){let out=[],pt='';do{const j=await api(`${LBDRV}?q=${encodeURIComponent(`'${id}' in parents and trashed=false`)}&fields=nextPageToken,files(id,name,mimeType,size,shortcutDetails)&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true${pt?'&pageToken='+encodeURIComponent(pt):''}`);
  out=out.concat(j.files||[]);pt=j.nextPageToken}while(pt);return out}
// Files in the top folder are grouped by name. Each folder below it is a series; folders inside a series are walked too.
async function lbWalk(root){const items=[],dirs={};
  const take=(f,s,par)=>{let id=f.id;if(f.mimeType===LBS){if(!f.shortcutDetails||f.shortcutDetails.targetMimeType===LBF)return;id=f.shortcutDetails.targetId}
    const k=lbKind(f.name);if(!k||k==='i')return;items.push({i:id,c:f.id,n:String(f.name).slice(0,160),s:s||(k==='v'||k==='s'?vSeries(f.name):rdSeries(f.name)),k,z:+f.size||0,p:par})};
  const sub=async(d,s,depth)=>{for(const f of await lbList(d.id)){if(f.mimeType===LBF){if(depth<3)await sub(f,s,depth+1)}else take(f,s,d.id)}};
  const top=await lbList(root),fs=top.filter(f=>f.mimeType===LBF);top.filter(f=>f.mimeType!==LBF).forEach(f=>take(f,'',root));
  for(let i=0;i<fs.length;i+=4)await Promise.all(fs.slice(i,i+4).map(f=>{dirs[f.name]=f.id;return sub(f,f.name,1)}));
  return{items,dirs}}
let lbScanP=null;
// Lists the library again (at most every few minutes unless forced). Never opens Google's sign-in on its own.
function lbScan(force){if(lbScanP)return lbScanP;if(!everSigned()||!tokenOk()||(!force&&Date.now()-(lb.t||0)<3*60e3))return Promise.resolve(false);
  lbScanP=(async()=>{try{let root=await lbRoot(false);if(!root){lb.items=[];lb.dirs={};lb.t=Date.now();lbSave();return true}
      let w;try{w=await lbWalk(root)}catch(e){if(e&&e.auth)throw e;lb.root='';root=await lbRoot(false);w=root?await lbWalk(root):{items:[],dirs:{}}}
      const was=JSON.stringify(lb.items);lb.items=w.items;lb.dirs=w.dirs;lb.t=Date.now();lbSave();return was!==JSON.stringify(lb.items)}
    catch(e){return false}finally{lbScanP=null}})();return lbScanP}
// One folder per series. Made one at a time, so two files of a new series don't make two folders.
let lbDirQ=Promise.resolve();
function lbDir(s){const run=lbDirQ.then(async()=>{if(lb.dirs[s])return lb.dirs[s];const root=await lbRoot(true);
    const q=encodeURIComponent(`'${root}' in parents and mimeType='${LBF}' and name='${s.replace(/\\/g,'\\\\').replace(/'/g,"\\'")}' and trashed=false`);
    const j=await api(`${LBDRV}?q=${q}&fields=files(id)`);let id=j.files&&j.files[0]&&j.files[0].id;
    if(!id)id=(await api(LBDRV+'?fields=id',{method:'POST',body:JSON.stringify({name:s,mimeType:LBF,parents:[root]})})).id;
    lb.dirs[s]=id;lbSave();return id});lbDirQ=run.catch(()=>{});return run}
async function lbShortcut(f,s){const par=await lbDir(s),j=await api(LBDRV+'?fields=id&supportsAllDrives=true',{method:'POST',body:JSON.stringify({name:f.n,mimeType:LBS,parents:[par],shortcutDetails:{targetId:f.i}})});
  lb.items.push({i:f.i,c:j.id,n:f.n,s,k:f.k,z:f.z||0,p:par});lbSave()}
// Upload one file to the library with progress. A resumable upload session, sent in one go.
let lbXhr=null;
async function lbPut(file,name,par,onp){
  const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size',{method:'POST',headers:{Authorization:'Bearer '+tok.t,'Content-Type':'application/json; charset=UTF-8',
    'X-Upload-Content-Type':file.type||'application/octet-stream','X-Upload-Content-Length':String(file.size)},body:JSON.stringify({name,parents:[par]})});
  if(r.status===401){tok=null;throw{auth:true}}
  if(!r.ok){let m='';try{m=JSON.stringify(await r.json())}catch(e){}throw new Error(/storageQuota|quotaExceeded/i.test(m)?'Your Google Drive is full. Make room in Drive, or add without saving to Drive.':'Google Drive said '+r.status+'. Try again in a moment.')}
  const loc=r.headers.get('Location');if(!loc)throw new Error("Google Drive didn't start the upload. Try again.");
  return new Promise((ok,no)=>{const x=new XMLHttpRequest();lbXhr=x;x.open('PUT',loc);x.upload.onprogress=e=>onp&&onp(e.loaded);
    x.onload=()=>{lbXhr=null;if(x.status>=200&&x.status<300){let j={};try{j=JSON.parse(x.responseText)}catch(e){}ok(j)}else no(new Error('Google Drive said '+x.status+' during the upload. Try again.'))};
    x.onerror=()=>{lbXhr=null;no(new Error('The upload stopped. Check your connection and try again.'))};x.onabort=()=>{lbXhr=null;no({stop:true})};x.send(file)})}

// ---- Progress bar for long adds (uploads, shortcuts) ----
let lbJob=null;
function lbBar(t,pct){let b=$('lbBar');if(t==null){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='lbBar';b.className='card lbbar';b.setAttribute('role','status');b.innerHTML='<div><span id="lbBarT"></span><div class="lbar"><i id="lbBarI"></i></div></div><button type="button" id="lbBarX">Stop</button>';document.body.append(b);
    b.querySelector('#lbBarX').onclick=()=>{if(lbJob)lbJob.stop=true;if(lbXhr)lbXhr.abort()}}
  b.querySelector('#lbBarT').textContent=t;b.querySelector('#lbBarI').style.width=Math.max(0,Math.min(100,pct||0))+'%'}
window.addEventListener('beforeunload',e=>{if(lbJob){e.preventDefault();e.returnValue=''}});

// ---- Videos added on this device only. They play until the app is closed; nothing is stored. ----
const lbSess=new Map();// 'w' + name|size -> {file, n, s, sub}. The id stays the same if the file is added again, so its place is kept.

// ---- Add sheet: from Google Drive, from this device, or a shared class folder ----
function lbAdd(){const sh=lsheet(`<h3>Add to your library<button class="x" data-close aria-label="Close">×</button></h3>
    <div class="lbch">
      <button type="button" class="lbopt" data-lb="drive"><b>From Google Drive</b><span class="mute small">Pick books, manga and videos already in your Drive.</span></button>
      <div class="lbopt"><b>From this device</b><span class="mute small">Files, or a whole folder.</span>
        <span class="lbbtns"><label class="btnl">Files<input type="file" id="lbF" multiple hidden accept=".epub,.cbz,.zip,.mokuro,.srt,.vtt,.ass,.ssa,video/*,.mkv,.mp4,.m4v,.webm,.mov,application/epub+zip,application/zip,application/x-cbz,application/vnd.comicbook+zip,application/octet-stream,image/*"></label>
        <label class="btnl">Folder<input type="file" id="lbD" webkitdirectory multiple hidden></label></span></div>
    </div>
    <details class="how mute small"><summary>What can I add?</summary><p>Books as EPUB, manga as CBZ or ZIP, or a folder of page images, and videos as MP4, MKV or WebM. Put a subtitle file (.srt or .ass) with the same name next to an episode, and its lines show in the player. A folder for each series keeps things tidy, and the app uses the folder's name as the series.</p></details>
    <p class="mute small">Using Jiten Reader? <button type="button" class="linkb" data-lb="jr">Set it up</button></p>
    <p id="lbErr" class="small err" role="status"></p>`,
    (e,close)=>{const b=e.target.closest('[data-lb]');if(!b)return;close();if(b.dataset.lb==='drive')lbPickDrive();else rHome()});
  const pick=e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)lbLocal(fs,sh)};
  sh.el.querySelector('#lbF').onchange=pick;sh.el.querySelector('#lbD').onchange=pick}

// Files from this device, grouped: EPUB and CBZ/ZIP files, folders of page images (one volume each), videos with their subtitle files.
function lbGroup(fs){const out=[],path=f=>(f.webkitRelativePath||f.name).split('/'),dirs=new Map(),subs=[],mks=[];
  // A folder inside the one picked is the series. Otherwise the series comes from the file's name, or the picked folder when the name is only a number.
  const gen=x=>!/[^\d\s._\-–#]/.test(String(x).replace(/^(?:vol(?:ume)?|ep(?:isode)?|第|v|tome|book|disc)\.?/i,''));
  const ser=(parts,name,k)=>{if(parts.length>=3)return parts[1];const s=k==='v'?vSeries(name):rdSeries(name);return parts.length===2&&gen(lbBase(s))?parts[0]:s};
  for(const f of fs){const k=lbKind(f.name),p=path(f);if(p.some(x=>/^(__MACOSX|\..+)$/.test(x)))continue;
    if(k==='i'){const d=p.slice(0,-1).join('/');if(!dirs.has(d))dirs.set(d,{p,files:[]});dirs.get(d).files.push(f)}
    else if(k==='s')subs.push(f);else if(k==='k')mks.push(f);
    else if(k)out.push({k,file:f,n:f.name,s:ser(p,f.name,k),z:f.size})}
  for(const [d,g] of dirs){const nm=g.p.length>1?g.p[g.p.length-2]:lbBase(g.files[0].name).replace(/[\s_\-.(（0-9０-９]*$/,'')||'Pages';
    const files=g.files.sort((a,b)=>mNat(a.webkitRelativePath||a.name,b.webkitRelativePath||b.name));
    const vs=rdSeries(nm);out.push({k:'m',pages:files,n:nm+'.cbz',s:g.p.length>=4?g.p[1]:g.p.length===3&&(vs===nm||gen(vs))?g.p[0]:vs,z:files.reduce((a,f)=>a+f.size,0),dir:d})}
  // A subtitle or .mokuro file goes with the file of the same name, or with the only video or volume added.
  const vids=out.filter(x=>x.k==='v'),vols=out.filter(x=>x.k==='m');
  for(const s of subs){const b=lbBase(s.name).toLowerCase();const v=vids.find(x=>lbBase(x.n).toLowerCase()===b)||vids.find(x=>b.startsWith(lbBase(x.n).toLowerCase()))||(vids.length===1?vids[0]:null);if(v&&!v.sub)v.sub=s}
  for(const m of mks){const b=lbBase(m.name).toLowerCase(),d=(m.webkitRelativePath||'').split('/').slice(0,-1).join('/');const v=vols.find(x=>lbBase(x.n).toLowerCase()===b||(x.dir&&x.dir===d))||(vols.length===1?vols[0]:null);if(v)v.mk=m}
  return out.sort((a,b)=>mColl.compare(a.s,b.s)||(a.k==='v'?vEp(a.n)-vEp(b.n):rdNum(a.n)-rdNum(b.n))||mColl.compare(a.n,b.n))}

function lbLocal(fs,sh){const list=lbGroup(fs),err=sh.el.querySelector('#lbErr');
  if(!list.length){err.textContent="There's nothing here the app can open. Add EPUB, CBZ or ZIP files, page images, or videos (MP4, MKV, WebM).";return}
  const by=new Map();list.forEach(x=>{const g=by.get(x.s)||{b:0,m:0,v:0};g[x.k]++;by.set(x.s,g)});
  const cnt=g=>[g.v?`${g.v} ${g.v===1?'video':'videos'}`:'',g.m?`${g.m} ${g.m===1?'volume':'volumes'}`:'',g.b?`${g.b} ${g.b===1?'book':'books'}`:''].filter(Boolean).join(', ');
  const rows=[...by].slice(0,8).map(([s,g])=>`<li><b>${esc(tagless(s))}</b> <span class="mute">${cnt(g)}</span></li>`).join('')+(by.size>8?`<li class="mute">and ${by.size-8} more</li>`:'');
  const total=list.reduce((a,x)=>a+x.z,0),signed=everSigned(),hasV=list.some(x=>x.k==='v'),onlyV=list.every(x=>x.k==='v');
  sh.el.querySelector('.lsheet').innerHTML=`<h3>Add ${list.length===1?'1 file':list.length+' files'}<button class="x" data-close aria-label="Close">×</button></h3>
    <ul class="lbfound">${rows}</ul>
    <label class="chkrow"><input type="checkbox" id="lbToD"${signed?'':' disabled'}><span>Save to my Google Drive <span class="mute small">(${total>=1e9?(total/1073741824).toFixed(1)+' GB':mb(total)||'0 MB'})</span></span></label>
    <p class="mute small" id="lbToDn">${signed?'Saves a copy in the Tsumiage library folder in your Drive, so it opens on all your devices.':'Sign in with Google (Settings) to save to your Drive and open it on all your devices.'}</p>
    ${hasV?`<p class="mute small" id="lbVn">Videos kept only on this device play until you close Tsumiage.</p>`:''}
    <p id="lbErr" class="small err" role="status"></p>
    <div class="acctbtns"><button type="button" class="prim" id="lbGo">Add</button></div>`;
  const cb=sh.el.querySelector('#lbToD');if(signed&&onlyV)cb.checked=true;
  const vn=sh.el.querySelector('#lbVn'),upd=()=>{if(vn)vn.hidden=cb.checked};cb.onchange=upd;upd();
  sh.el.querySelector('#lbGo').onclick=async()=>{const toD=cb.checked;if(toD&&!tokenOk()){try{await requestToken(false)}catch(e){sh.el.querySelector('#lbErr').textContent="Couldn't connect to Google. Try again.";return}}
    sh.close();lbAddRun(list,toD)}}

// Adds each file: books and manga are kept on this device as before, and with Drive on, each file is also uploaded to the library.
async function lbAddRun(list,toD){if(lbJob){banner('Wait for the files being added now to finish.',true);return}
  lbJob={stop:false};const job=lbJob,all=list.reduce((a,x)=>a+x.z,0);let doneZ=0,n=0,added=0,have=0,failed=0,lastErr='',firstLocal=null;
  const say=(x,cur)=>lbBar(`${toD?'Saving to Google Drive':'Adding'} · ${n} of ${list.length} · ${tagless(x.n)}`,all?(doneZ+cur)/all*100:n/list.length*100);
  try{for(const x of list){if(job.stop)break;n++;say(x,0);
      try{let file=x.file;if(x.pages){file=new File([await mZip(x.pages)],x.n,{type:'application/zip'});x.z=file.size}
        let did='';
        if(toD){const par=await lbDir(x.s);if(lb.items.some(y=>y.p===par&&y.n===x.n&&(!y.z||y.z===file.size))){doneZ+=x.z;have++;continue}
          const j=await lbPut(file,x.n,par,l=>say(x,l));did=j.id;lb.items.push({i:did,c:did,n:x.n,s:x.s,k:x.k,z:file.size,p:par});
          for(const extra of [x.sub,x.mk].filter(Boolean)){try{const e2=await lbPut(extra,x.k==='m'?lbBase(x.n)+'.mokuro':lbBase(x.n)+extra.name.slice(extra.name.lastIndexOf('.')),par);lb.items.push({i:e2.id,c:e2.id,n:extra.name,s:x.s,k:lbKind(extra.name),z:extra.size,p:par})}catch(e){if(e&&e.stop)throw e}}
          lbSave()}
        if(x.k==='v'){if(!did)lbSess.set('w'+(x.n+'|'+file.size).slice(-120),{file,n:x.n,s:x.s,sub:x.sub})}
        else{const id=await lbKeep(x,file,did);firstLocal=firstLocal||{k:x.k,id}}
        added++}
      catch(e){if(e&&e.stop)break;if(e&&e.auth){lastErr='Your Google sign-in expired. Tap Sync to reconnect, then add the rest again.';failed+=list.length-n+1;break}failed++;lastErr=(e&&e.message)||'A file could not be added.'}
      doneZ+=x.z}}
  finally{lbJob=null;lbBar(null)}
  lb.t=Date.now();lbSave();readDraw();vdDraw();
  const already=have?(added?` ${have} ${have===1?'was':'were'} already there.`:` ${have===1?'It was':'They were'} already in your library.`):'';
  banner(job.stop?`Stopped. Added ${added} of ${list.length}.`:failed?`Added ${added} of ${list.length}. ${lastErr}`:(added?`Added ${added===1?'1 file':added+' files'}${toD?' to your library in Google Drive':''}.`:'Nothing new to add.')+already,!!failed);
  if(list.length===1&&added===1&&firstLocal&&!job.stop)firstLocal.k==='b'?rOpen(firstLocal.id):mOpen(firstLocal.id)}

// Keeps a book or manga volume on this device, linked to its Drive copy when there is one, and returns its id.
async function lbKeep(x,file,did){const buf=await file.arrayBuffer();
  if(x.k==='b'){const bk=await rEpub(buf),id=did?'drv:'+did:file.name+'|'+file.size,m={id,name:x.n,title:bk.title||lbBase(x.n),pos:0,total:0,sec:0,ch:0,opened:Date.now()};if(did)m.drv=did;
    const old=(await rMetaAll().catch(()=>[])).find(y=>y.id===id);if(old)return id;await rCovFill(m,bk);await rFilePut({id,buf});await rMetaPut(m);return id}
  const z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error(`No page images were found in ${x.n}.`);
  let mk=null;if(x.mk){try{mk=JSON.parse(await x.mk.text())}catch(e){}}
  const id=did?'drv:'+did:file.name+'|'+file.size,old=(await mMetaAll().catch(()=>[])).find(y=>y.id===id);if(old)return id;
  const m={id,name:x.n,title:(mk&&(mk.volume||mk.title))||lbBase(x.n),page:0,pages:names.length,sec:0,ch:0,ocr:{},opened:Date.now(),cov:await rdCover(z,names[0])||''};if(mk)m.mk=mk;if(did)m.drv=did;
  await mFilePut({id,buf});await mMetaPut(m);return id}

// ---- From Google Drive: Google's picker. Books, manga and videos get a shortcut in the library; page images work as before. ----
async function lbPickDrive(){if(!everSigned()){banner('Sign in with Google first (Settings), then add from your Drive.',true);return}
  try{if(!tokenOk())await requestToken(false);await loadPicker();const P=window.google.picker;
    const MT='application/epub+zip,application/zip,application/x-zip-compressed,application/x-cbz,application/vnd.comicbook+zip,application/x-cbr,application/octet-stream,video/mp4,video/x-matroska,video/webm,video/quicktime,video/x-m4v,application/x-subrip,text/vtt,text/plain';
    const flat=new P.DocsView(P.ViewId.DOCS).setIncludeFolders(false).setMimeTypes(MT).setMode(P.DocsViewMode.LIST).setLabel('Books, manga and videos');
    const tree=new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(true).setParent('root').setMode(P.DocsViewMode.LIST).setLabel('Folders');
    new P.PickerBuilder().addView(tree).addView(flat).enableFeature(P.Feature.MULTISELECT_ENABLED).setMaxItems(1000).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP)
      .setTitle('Select everything to add. Shift-click selects a whole run.').setCallback(d=>{if(d[P.Response.ACTION]===P.Action.PICKED)lbPicked(d[P.Response.DOCUMENTS]||[],P)}).build().setVisible(true)}
  catch(e){banner(e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.",true)}}
async function lbPicked(docs,P){const files=[],legacy=[];let skip=0,have=0;
  for(const doc of docs){const id=doc[P.Document.ID],name=String(doc[P.Document.NAME]||''),mt=String(doc[P.Document.MIME_TYPE]||'');
    if(mt===LBF||MIMG.test(name)||/^image\//.test(mt)){legacy.push(doc);continue}
    const k=lbKind(name);if(!k||k==='i'){skip++;continue}
    if(lbFind(id)||drvList().some(x=>x.i===id)){have++;continue}
    files.push({i:id,n:name.slice(0,160),k,z:+doc.sizeBytes||0,s:k==='v'||k==='s'?vSeries(name):rdSeries(name)})}
  // A subtitle or .mokuro file joins the series of the file with the same name.
  for(const f of files)if(f.k==='s'||f.k==='k'){const b=lbBase(f.n).toLowerCase(),m=files.find(x=>x!==f&&(x.k==='v'||x.k==='m')&&(lbBase(x.n).toLowerCase()===b||b.startsWith(lbBase(x.n).toLowerCase())));if(m)f.s=m.s}
  if(legacy.length)drvPickedLegacy(legacy,P);
  if(!files.length){if(!legacy.length)banner([have?`${have} ${have===1?'was':'were'} already in your library.`:'',skip?`Skipped ${skip} that the app can't open.`:''].filter(Boolean).join(' ')||'Nothing was added.',!have);return}
  lbJob={stop:false};const job=lbJob;let n=0,ok=0,lastErr='';
  try{for(let i=0;i<files.length&&!job.stop;i+=4){await Promise.all(files.slice(i,i+4).map(async f=>{try{await lbShortcut(f,f.s);ok++}catch(e){lastErr=e&&e.auth?'Your Google sign-in expired. Tap Sync to reconnect.':(e&&e.message)||''}n++;lbBar(`Adding to your library · ${n} of ${files.length}`,n/files.length*100)}))}}
  finally{lbJob=null;lbBar(null)}
  lb.t=Date.now();lbSave();readDraw();vdDraw();
  banner([`Added ${ok} of ${files.length} to your library.`,have?`${have} ${have===1?'was':'were'} already there.`:'',skip?`Skipped ${skip} that the app can't open.`:'',ok<files.length?lastErr:''].filter(Boolean).join(' '),ok<files.length)}

// Removing from the library: a shortcut goes away (the file stays where it was); a file the app uploaded goes to the Drive trash.
async function lbRemove(id){const x=lbFind(id);if(!x)return false;const up=x.c===x.i;
  if(!confirm(up?`Remove ${tagless(x.n)} from your library? The copy in your Tsumiage library folder goes to your Google Drive trash.`:`Remove ${tagless(x.n)} from your library? The file stays where it is in your Google Drive.`))return false;
  try{if(!tokenOk())await requestToken(false);if(up)await api(`${LBDRV}/${x.c}`,{method:'PATCH',body:JSON.stringify({trashed:true})});else await api(`${LBDRV}/${x.c}`,{method:'DELETE'})}
  catch(e){if(!(e&&/^404/.test(e.message||''))){banner(e&&e.auth?'Your Google sign-in expired. Try again.':"Google Drive didn't answer. Try again.",true);return false}}
  lb.items=lb.items.filter(y=>y!==x);lbSave();return true}

// ---------- Videos: the "My videos" card in Watch, and playing a video file in the subtitle player ----------
// Places in videos sync with reading places (st.pos), under 'v:' and the Drive file id: {p: seconds, t: when, d: 1 once watched}.
const vdPos=id=>(st.pos||{})['v:'+id]||null;
function vdPosSet(id,o){st.pos=st.pos||{};st.pos['v:'+id]=Object.assign({},st.pos['v:'+id],o,{t:Date.now()});save()}
function vdAll(){const out=[];for(const x of lb.items)if(x.k==='v')out.push({id:x.i,n:x.n,s:x.s,z:x.z,p:x.p,src:'d'});
  for(const [id,x] of lbSess)out.push({id,n:x.n,s:x.s,z:x.file.size,src:'w'});
  if(clOn())for(const x of cl.items)if(x.k==='v')out.push({id:x.i,n:x.n,s:x.s,z:x.z,p:x.p,src:'c'});return out}
function vdDraw(){const box=$('vdBox');if(!box||$('im-watch').hidden)return;const every=vdAll(),all=every.filter(v=>v.src!=='c'),cls=every.filter(v=>v.src==='c');
  const open=new Set([].concat(imPref().vdOpen||[]));
  // Series cards. Class library series are kept apart (their open state too) under "From your teacher".
  const cards=(list,pre)=>{const by=new Map();list.forEach(v=>{const g=by.get(v.s)||[];g.push(v);by.set(v.s,g)});return [...by].sort((a,b)=>mColl.compare(a[0],b[0])).map(([s,g])=>{g.sort((a,b)=>vEp(a.n)-vEp(b.n)||mColl.compare(a.n,b.n));const seen=g.filter(v=>(vdPos(v.id)||{}).d).length,next=g.find(v=>!(vdPos(v.id)||{}).d)||g[0];
      return `<details class="card rdser vdser"${open.has(pre+s)?' open':''} data-vds="${esc(pre+s)}"><summary><b>${esc(tagless(s))}</b> <span class="mute small">${g.length===1?'1 video':g.length+' videos'}${seen?` · ${seen} watched`:''}</span></summary>
        ${g.map(v=>{const P=vdPos(v.id)||{},ep=vEp(v.n);return `<div class="rdrow vdrow${P.d?' isdone':''}" data-vdi="${esc(v.id)}"><div class="rdb"><b>${esc(g.length>1&&ep?`Episode ${ep}`:tagless(lbBase(v.n)))}</b><div class="mute small">${P.d?'Watched':P.p?`Stopped at ${lgClock(Math.floor(P.p))}`:''}${v.src==='w'?(P.d||P.p?' · ':'')+'On this device until you close the app':''}</div></div>
          <span class="rdbtn"><button type="button" class="${v===next?'prim':'out'}" data-vdp="${esc(v.id)}">${P.p&&!P.d?'Resume':'Play'}</button>${v.src==='d'?`<button type="button" class="x" data-vdx="${esc(v.id)}" aria-label="Remove ${esc(v.n)} from your library">×</button>`:''}</span></div>`}).join('')}</details>`}).join('')};
  box.innerHTML=`<div class="ltop"><h3>My videos</h3><span class="ltopb"><button type="button" class="prim" data-vdadd>Add</button></span></div>`+
    (all.length?cards(all,''):`<p class="mute small">Add anime, dramas or movies from Google Drive or this device. Each plays here with its subtitle line, and time counts toward Listening.</p>`)+
    (cls.length?`<h3 class="clh">From your teacher</h3>`+cards(cls,'c:'):'')}
$('vdBox')&&($('vdBox').onclick=async e=>{const a=e.target.closest('[data-vdadd]'),p=e.target.closest('[data-vdp]'),x=e.target.closest('[data-vdx]');
  if(a)return lbAdd();if(p)return vdPlay(p.dataset.vdp,p);if(x){if(await lbRemove(x.dataset.vdx))vdDraw()}});
$('vdBox')&&$('vdBox').addEventListener('toggle',e=>{const d=e.target.closest('details[data-vds]');if(!d)return;const o=new Set([].concat(imPref().vdOpen||[]));d.open?o.add(d.dataset.vds):o.delete(d.dataset.vds);imPrefSet({vdOpen:[...o].slice(-20)})},true);

// A subtitle file next to the video: same name, or the same episode number in the same folder.
function vdSubFor(v){const b=lbBase(v.n).toLowerCase(),ss=(v.src==='c'?cl:lb).items.filter(x=>x.k==='s'&&x.p===v.p);
  return ss.find(x=>lbBase(x.n).toLowerCase()===b)||ss.find(x=>lbBase(x.n).toLowerCase().startsWith(b))||ss.find(x=>vEp(x.n)&&vEp(x.n)===vEp(v.n)&&vSeries(x.n)===vSeries(v.n))||null}
async function vdText(id,c){if(c)return(await clFetch(id)).text();const r=await fetch(`${LBDRV}/${encodeURIComponent(id)}?alt=media`,{headers:{Authorization:'Bearer '+tok.t}});if(!r.ok)throw new Error(r.status);return r.text()}
// Drive videos stream through the app's service worker, which adds the Google sign-in to each request, so a long episode starts at once and can be skipped through.
// Files from the class library go the same way, to the class server (clsBase).
async function vdSwTok(){const c=navigator.serviceWorker&&navigator.serviceWorker.controller;if(!c||!tokenOk())return false;c.postMessage({drvTok:tok.t,clsBase:gvBase()});return true}
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.want==='drvTok'&&e.ports[0])e.ports[0].postMessage(tokenOk()?{t:tok.t,b:gvBase()}:null)});
async function vdPlay(id,btn,as){const all=vdAll(),v=all.find(x=>x.id===id);if(!v)return;let src='',cues=null,subName='';
  if(v.src==='w'){const x=lbSess.get(id);src=URL.createObjectURL(x.file);if(x.sub){try{cues=subParse(await x.sub.text());subName=x.sub.name}catch(e){}}}
  else{const c=v.src==='c';if(!tokenOk()){try{await requestToken(false)}catch(e){banner(c?'Sign in with Google to play this from the class library.':'Sign in with Google to play this from your Drive.',true);return}}
    if(!await vdSwTok()){banner('Close and reopen Tsumiage once, then play this again. The app needs a moment to set up video from Drive.',true);return}
    src=(c?'__class/':'__drive/')+encodeURIComponent(id);const s=vdSubFor(v);if(s){btn&&(btn.disabled=true);try{cues=subParse(await vdText(s.i,c));subName=s.n}catch(e){}btn&&(btn.disabled=false)}}
  const P=vdPos(id)||{},ser=tagless(v.s),t=as&&st.bc.find(b=>b.t===as&&!b.st);
  ytOpen({src,vid:'f:'+id,fid:id,cues:cues&&cues.length?cues:null,subName,at:P.d?0:(P.p||0),y:t?t.y:'Anime',kind:v.src},`${ser}${vEp(v.n)?' · Episode '+vEp(v.n):''}`,t?t.t:ser)}
// The YouTube player's controls, keys and subtitle line drive a plain video element through this.
function vdAdapt(o,lg){const holder=$('ytP'),v=document.createElement('video');v.id='ytP';v.playsInline=true;v.controls=true;v.preload='auto';holder.replaceWith(v);
  let saved=0;const keep=()=>{if(!o.fid||!v.duration)return;const t=v.currentTime,d=v.ended||(v.duration>600?t>v.duration-90:t>v.duration*.97);if(d||Math.abs(t-saved)>=10){saved=t;vdPosSet(o.fid,d?{p:0,d:1}:{p:Math.floor(t)})}};
  const fire=()=>{const s=v.ended?0:v.paused?2:1;lg.on=s===1;if(s!==1){lgCommit(lg,false);keep()}ytSay()};
  ['play','playing','pause','ended'].forEach(ev=>v.addEventListener(ev,fire));v.addEventListener('timeupdate',()=>{if(!v.paused)keep()});
  v.addEventListener('loadedmetadata',()=>{if(o.at&&o.at<v.duration-5)v.currentTime=o.at;ytSay()},{once:true});
  v.addEventListener('error',async()=>{const el=$('ytSt');if(!el)return;
    if((o.kind==='d'||o.kind==='c')&&!o.retry&&tokenOk()){o.retry=1;await vdSwTok();const t=v.currentTime;v.src=o.src;v.currentTime=t;return}
    el.textContent=/\.mkv$/i.test(o.subName||'')||/\.mkv/i.test(o.vid)?"This video didn't play. Some browsers can't play MKV files; Chrome and Edge on a computer play most of them.":"This video didn't play here. The browser may not play its format. MP4 plays almost everywhere."});
  v.src=o.src;
  return{v,getCurrentTime:()=>v.currentTime,seekTo:t=>{v.currentTime=Math.max(0,t)},playVideo:()=>{v.play().catch(()=>{})},pauseVideo:()=>v.pause(),getPlayerState:()=>v.ended?0:v.paused?2:1,
    getVideoData:()=>({video_id:o.vid}),getPlaybackRate:()=>v.playbackRate,setPlaybackRate:r=>{v.playbackRate=r},getAvailablePlaybackRates:()=>[.5,.75,.8,.9,1,1.1,1.25,1.5,1.75,2],
    isMuted:()=>v.muted,mute:()=>{v.muted=true},unMute:()=>{v.muted=false},loadModule(){},unloadModule(){},
    destroy:()=>{keep();v.pause();if(/^blob:/.test(v.src))URL.revokeObjectURL(v.src);v.removeAttribute('src');v.load();if(document.getElementById('vdBox'))vdDraw()}}}

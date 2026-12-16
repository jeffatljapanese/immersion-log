// ---------- Immersion tab, Read section: uploaded books and manga, plus volumes picked from Google Drive ----------
// Drive volumes are listed in st.drv ({i: Drive file id, n: name, z: size, k: 'm' or 'b', f: fingerprint, p: pages, g: 1 when i is a folder of page images}),
// which syncs through the sheet, so every device sees the list. The files stay in Drive; a device downloads a volume
// the first time it's opened there and keeps it. Reading places sync by fingerprint (st.pos), so a Drive copy and a
// copy added by hand on another device share one place.
const RD_EXT=/\.(cbz|zip|epub)$/i;
function rdSeries(t){let s=String(t||'').replace(/\.(cbz|zip|epub)$/i,'').replace(/[_]+/g,' ').replace(/\s*[\[【(（][^\]】)）]*[\]】)）]\s*/g,' ').trim();
  s=s.replace(/[\s\-–:：]*(?:vol(?:ume)?\.?|v\.?|第|#)?\s*\d+(?:\.\d+)?\s*(?:巻|話)?\s*$/i,'').trim();return s||String(t||'')}
const rdNum=t=>{const m=String(t||'').replace(/\.(cbz|zip|epub)$/i,'').match(/(\d+(?:\.\d+)?)\D*$/);return m?+m[1]:0};
function drvList(){return Array.isArray(st.drv)?st.drv:(st.drv=[])}
// Called by the readers once a file's fingerprint is known, so the Drive entry carries it to other devices.
function drvNote(m,pages){if(!m||!m.drv)return;const e=drvList().find(x=>x.i===m.drv);if(!e)return;let ch=false;
  if(m.fp&&e.f!==m.fp){e.f=m.fp;ch=true}if(pages&&e.p!==pages){e.p=pages;ch=true}if(ch)save()}
async function rdCover(z,name){try{const d=await z.get(name);if(!d)return null;const bm=await createImageBitmap(new Blob([d]));const w=150,h=Math.round(bm.height*w/bm.width),c=document.createElement('canvas');
  c.width=w;c.height=Math.min(h,240);c.getContext('2d').drawImage(bm,0,0,w,h);bm.close&&bm.close();return c.toDataURL('image/jpeg',.7)}catch(e){return null}}
const mb=n=>n?(n/1048576>=100?Math.round(n/1048576):(n/1048576).toFixed(1))+' MB':'';

async function readDraw(){const box=$('rdList');if(!box||$('p-read').hidden)return;
  const [ml,bl]=await Promise.all([mMetaAll().catch(()=>[]),rMetaAll().catch(()=>[]),cvReady()]),pos=st.pos||{},drv=drvList();
  const items=[];const used=new Set(),inLib=new Set();
  // Books and manga in the student's Tsumiage library folder in Drive (see drvlib.js). Their place carries over like other Drive files.
  for(const x of lb.items){if(x.k!=='m'&&x.k!=='b')continue;inLib.add(x.i);const L_=x.k==='b'?bl:ml,loc=L_.find(m=>m.drv===x.i);if(loc)used.add(loc.id);
    items.push({e:x,lib:1,m:loc,k:x.k,s:x.s,title:loc?tagless(loc.title||loc.name):tagless(x.n.replace(RD_EXT,''))})}
  for(const e of drv){if(inLib.has(e.i))continue;const L_=e.k==='b'?bl:ml,loc=L_.find(m=>m.drv===e.i)||(e.f&&L_.find(m=>!m.drv&&m.fp===e.f));if(loc)used.add(loc.id);items.push({e,m:loc,k:e.k,title:loc?tagless(loc.title||loc.name):tagless(e.n.replace(RD_EXT,''))})}
  // The class library (clslib.js), for students the teacher approved. Shown under its own heading.
  const cls=[];if(clOn())for(const x of cl.items){if(x.k!=='m'&&x.k!=='b')continue;const L_=x.k==='b'?bl:ml,loc=L_.find(m=>m.drv===x.i);if(loc)used.add(loc.id);
    cls.push({e:Object.assign({},x,{cls:1}),cls:1,m:loc,k:x.k,s:x.s,title:loc?tagless(loc.title||loc.name):tagless(x.n.replace(RD_EXT,''))})}
  for(const m of ml)if(!used.has(m.id))items.push({m,k:'m',title:tagless(m.title||m.name)});
  for(const m of bl)if(!used.has(m.id))items.push({m,k:'b',title:tagless(m.title||m.name)});
  $('rdEmpty').hidden=!!items.length;
  const draw=list=>{const groups=new Map();for(const it of list){const s=it.s||rdSeries(it.title),g=groups.get(s)||[];g.push(it);groups.set(s,g)}
    const order=[...groups.entries()].map(([s,g])=>[s,g.sort((a,b)=>rdNum(a.title)-rdNum(b.title)||mColl.compare(a.title,b.title)),Math.max(...g.map(it=>Math.max((it.m&&it.m.opened)||0,(it.m&&it.m.pt)||0,((pos[(it.m&&it.m.fp)||(it.e&&it.e.f)]||{}).t)||0)))]).sort((a,b)=>b[2]-a[2]||mColl.compare(a[0],b[0]));
    // A series with one volume shows its title once, on the row.
    return order.map(([s,g])=>`<section class="card rdser">${g.length>1?`<h3>${esc(tagless(s))} <span class="mute small">${g.length} volumes</span></h3>`:''}${g.map(rdRow).join('')}</section>`).join('')};
  box.innerHTML=draw(items)+(cls.length?`<h3 class="clh">From your teacher</h3>`+draw(cls):'');
  rdCovs(bl)}
// Books saved before covers were kept get theirs here, one at a time, then the list redraws.
let rdCovRun=false;
async function rdCovs(bl){if(rdCovRun)return;const todo=bl.filter(m=>m.cov==null);if(!todo.length)return;rdCovRun=true;let any=false;
  try{for(const m0 of todo){try{const f=await rFileGet(m0.id);if(!f)continue;const bk=await rEpub(f.buf),c=await rEpubCover(bk).catch(()=>null);
      const m=(await rMetaAll()).find(x=>x.id===m0.id);if(!m||m.cov!=null)continue;m.cov=c||'';await rMetaPut(m);if(c)any=true}catch(e){}}}
  finally{rdCovRun=false}if(any)readDraw()}
function rdRow(it){const {e,m,k}=it,fp=(m&&m.fp)||(e&&e.f),P=fp&&(st.pos||{})[fp];
  let pct=0,where='';
  if(k==='m'){const pages=(m&&m.pages)||(e&&e.p)||0;let pg=m?(m.page||0):0;if(P&&(!m||(+P.t||0)>(m.pt||0)))pg=P.p;if(pages){pct=Math.min(100,Math.round((pg+1)/pages*100));where=`Page ${pg+1} of ${pages}`}}
  else{const tot=(m&&m.total)||0;let p=m?(m.pos||0):0;if(P&&(!m||(+P.t||0)>(m.pt||0)))p=P.p;if(tot){pct=Math.min(100,Math.floor(p/tot*100));where=pct+'% read'}}
  const here=!!m,src=e&&it.cls?(here?'Class library, on this device':`Class library, downloads when you open it${e.z?' ('+mb(e.z)+')':''}`):e?(here?(it.lib?'In your library, on this device':'In Drive, on this device'):it.lib?`In your library, downloads when you open it${e.z?' ('+mb(e.z)+')':''}`:`In Drive, downloads when you open it${e.z?' ('+mb(e.z)+')':''}`):(m&&m.src?m.src+', on this device':'Added on this device');
  const id=e?(it.cls?'c:':it.lib?'l:':'d:')+e.i:(k+':'+m.id),cov=m&&m.cov?`<img src="${m.cov}" alt="">`:`<span>${esc((it.title||'?').trim().slice(0,1))}</span>`;
  const started=!!(P||(m&&(m.page||m.pos)));
  return `<div class="rdrow" data-rdi="${esc(id)}"><div class="rdcov">${cov}</div><div class="rdb"><b>${esc(it.title)}</b>${m?cvFor(k,m):''}<div class="mute small" data-rdst>${[started?where:'',src].filter(Boolean).join(' · ')}</div>${started&&pct?`<div class="lbar"><i style="width:${pct}%"></i></div>`:''}</div>
    <span class="rdbtn"><button type="button" class="out" data-rdo="${esc(id)}">Read</button>${it.cls&&!here?'':`<button type="button" class="x" data-rdx="${esc(id)}" aria-label="${e&&here?'Remove the copy on this device':it.lib?'Remove from your library':e?'Remove from this list':'Remove from this device'}">×</button>`}</span></div>`}

// Drive API helpers. The app only has drive.file access, so a folder lists the pages picked in it (or all of them, when Google grants the folder).
async function drvApi(u){const r=await fetch(u,{headers:{Authorization:'Bearer '+tok.t}});if(r.status===401){tok=null;throw{auth:true}}
  if(r.status===404||r.status===403)throw new Error("Google Drive won't share that with the app anymore. Pick it again with Add from Google Drive.");if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');return r}
async function drvKids(id){let out=[],pt='';do{const j=await(await drvApi('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent(`'${id}' in parents and trashed=false`)+'&fields=nextPageToken,files(id,name,mimeType,size)&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true'+(pt?'&pageToken='+encodeURIComponent(pt):''))).json();out=out.concat(j.files||[]);pt=j.nextPageToken}while(pt);return out}
const drvBlob=async id=>(await drvApi('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true')).blob();
// A folder of page images: download every page (four at a time), pack them into a CBZ like pages added by hand, and use a .mokuro file in the folder if there is one.
// A folder volume in the class library (pages from mokuro, say) lists its pages through the class server instead.
async function drvFolder(e,say){let kids;if(e.cls){const {s,j}=await gvCall('/dir/'+encodeURIComponent(e.i));if(s===401){tok=null;throw{auth:true}}if(s===403){cl.ok=false;cl.t=0;clSave();throw new Error("Your teacher hasn't approved this Google account for the class library.")}if(s!==200||!Array.isArray(j.pages))throw new Error("The class library didn't answer. Try again in a moment.");kids=j.pages.map(x=>({id:String(x.i),name:String(x.n)}))}else kids=await drvKids(e.i);
  const blob=e.cls?clBlob:drvBlob,ims=kids.filter(f=>MIMG.test(f.name)).sort((a,b)=>mNat(a.name,b.name)),mkf=kids.find(f=>/\.mokuro$/i.test(f.name));
  if(!ims.length)throw new Error("The app can't see the pages in that folder. Tap Add from Google Drive, open the folder, select all the pages and add them.");
  const files=new Array(ims.length);let next=0,done=0;
  const work=async()=>{while(next<ims.length){const i=next++;files[i]=new File([await blob(ims[i].id)],ims[i].name);done++;say(`Downloading page ${done} of ${ims.length}`)}};
  say(`Downloading page 1 of ${ims.length}`);await Promise.all([work(),work(),work(),work()]);
  let mk=null;const mkid=mkf?mkf.id:e.mk;if(mkid){try{mk=JSON.parse(await(await blob(mkid)).text())}catch(x){}}
  say('Packing pages…');return{buf:await(await mZip(files)).arrayBuffer(),mk}}
// Download a Drive file with progress shown on its row, then save it like a file added by hand.
async function drvFetch(e,row){const st_=row&&row.querySelector('[data-rdst]');const say=t=>{if(st_)st_.textContent=t};
  if(e.g){const {buf,mk}=await drvFolder(e,say);say('Opening…');const id='drv:'+e.i,z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that folder.');
    const m={id,name:e.n,title:(mk&&(mk.volume||mk.title))||e.n,page:0,pages:names.length,sec:0,ch:0,ocr:{},drv:e.i,opened:Date.now(),cov:await rdCover(z,names[0])||''};if(mk)m.mk=mk;await mFilePut({id,buf});await mMetaPut(m);return}
  say('Downloading…');const r=e.cls?await clFetch(e.i):await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(e.i)+'?alt=media',{headers:{Authorization:'Bearer '+tok.t}});
  if(r.status===401){tok=null;throw{auth:true}}if(r.status===404||r.status===403)throw new Error("Google Drive won't share that file with the app anymore. Pick it again with Add from Google Drive.");
  if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');
  const tot=+r.headers.get('content-length')||e.z||0;let buf;
  if(r.body&&r.body.getReader){const rd_=r.body.getReader(),parts=[];let n=0,lastT=0;for(;;){const {done,value}=await rd_.read();if(done)break;parts.push(value);n+=value.length;
      if(Date.now()-lastT>300){lastT=Date.now();say(tot?`Downloading ${Math.min(99,Math.floor(n/tot*100))}% of ${mb(tot)}`:`Downloading ${mb(n)}`)}}
    const u=new Uint8Array(n);let o=0;for(const p of parts){u.set(p,o);o+=p.length}buf=u.buffer}
  else buf=await r.arrayBuffer();
  say('Opening…');const id='drv:'+e.i;
  if(e.k==='b'){const bk=await rEpub(buf);const m={id,name:e.n,title:bk.title||e.n.replace(RD_EXT,''),pos:0,total:0,sec:0,ch:0,drv:e.i,opened:Date.now()};await rCovFill(m,bk);await rFilePut({id,buf});await rMetaPut(m)}
  else{const z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that file.');
    const m={id,name:e.n,title:e.n.replace(RD_EXT,''),page:0,pages:names.length,sec:0,ch:0,ocr:{},drv:e.i,opened:Date.now(),cov:await rdCover(z,names[0])||''};
    if(e.mk){try{const mk=JSON.parse(await(await(e.cls?clBlob:drvBlob)(e.mk)).text());m.mk=mk;if(mk.volume||mk.title)m.title=mk.volume||mk.title}catch(x){}}
    await mFilePut({id,buf});await mMetaPut(m)}
  return id}

async function rdOpen(id,btn){const row=btn&&btn.closest('.rdrow'),k=id.slice(0,1),key=id.slice(2);
  if(k==='d'||k==='l'||k==='c'){let e=k==='l'?lbFind(key):k==='c'?(clFind(key)&&Object.assign({},clFind(key),{cls:1})):drvList().find(x=>x.i===key);if(!e)return;
    if((k==='l'||k==='c')&&e.k==='m'){const b=(e.g?e.n:lbBase(e.n)).toLowerCase(),mk=(k==='c'?cl:lb).items.find(y=>y.k==='k'&&y.p===e.p&&lbBase(y.n).toLowerCase()===b);if(mk)e=Object.assign({},e,{mk:mk.i})}
    const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    if(loc){loc.opened=Date.now();await(e.k==='b'?rMetaPut(loc):mMetaPut(loc)).catch(()=>{});e.k==='b'?rOpen(loc.id):mOpen(loc.id);return}
    if(!tokenOk()){try{await requestToken(false)}catch(x){banner(k==='c'?'Sign in with Google to download this from the class library.':'Sign in with Google to download this from your Drive.',true);return}}
    btn&&(btn.disabled=true);try{const lid=await drvFetch(e,row);e.k==='b'?rOpen(lid):mOpen(lid)}
    catch(x){const s=row&&row.querySelector('[data-rdst]');const msg=x&&x.auth?'Your Google sign-in expired. Tap Read again to reconnect.':x&&x.name==='QuotaExceededError'?'This device is out of room. Remove a volume you finished and try again.':(x&&x.message)||'That file could not be downloaded.';if(s)s.textContent=msg;else banner(msg,true)}
    finally{btn&&(btn.disabled=false)}return}
  const list=await(k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),m=list.find(x=>x.id===key);if(m){m.opened=Date.now();await(k==='b'?rMetaPut(m):mMetaPut(m)).catch(()=>{})}k==='b'?rOpen(key):mOpen(key)}

async function rdRemove(id){const k=id.slice(0,1),key=id.slice(2);
  if(k==='c'){const e=clFind(key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i);if(!loc)return;
    if(!confirm('Remove the copy on this device? It stays in the class library, and your place is kept.'))return;await(e.k==='b'?rDel(loc.id):mDel(loc.id))}
  else if(k==='l'){const e=lbFind(key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i);
    if(loc){if(!confirm('Remove the copy on this device? It stays in your library in Google Drive, and your place is kept.'))return;await(e.k==='b'?rDel(loc.id):mDel(loc.id))}
    else if(!await lbRemove(key))return}
  else if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    if(loc){if(!confirm('Remove the copy on this device? It stays in your Google Drive and on your list, and your place is kept.'))return;await(e.k==='b'?rDel(loc.id):mDel(loc.id))}
    else{if(!confirm('Remove this from your Read list on all your devices? The file stays in your Google Drive.'))return;st.drv=drvList().filter(x=>x.i!==key);save()}}
  else{if(!confirm('Remove this from this device? Your logged time stays.'))return;await(k==='b'?rDel(key):mDel(key))}
  readDraw()}

// Google's file picker: open your manga or books folder and select the volumes. The app can only see files picked here.
async function drvPick(){if(!everSigned()){banner('Sign in with Google first (Settings), then add from your Drive.',true);return}
  try{if(!tokenOk())await requestToken(false);await loadPicker();const P=window.google.picker;
    const v=new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST);
    new P.PickerBuilder().addView(v).enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Select volumes, or a folder of page images (Shift-click to select many)')
      .setCallback(d=>{if(d[P.Response.ACTION]===P.Action.PICKED)drvPickedLegacy(d[P.Response.DOCUMENTS]||[],P)}).build().setVisible(true)}
  catch(e){banner(e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.",true)}}
// Folders and page images picked in Google's picker go on the Read list as before (st.drv). Books, manga and videos go to the library (drvlib.js).
function drvPickedLegacy(docs,P){const list=drvList();let add=0,skip=0,have=0;
        const grp=new Map(),named=[];
        for(const doc of docs){const id=doc[P.Document.ID],name=String(doc[P.Document.NAME]||''),size=+doc.sizeBytes||0,mt=String(doc[P.Document.MIME_TYPE]||''),par=String(doc[P.Document.PARENT_ID]||'');
          if(mt==='application/vnd.google-apps.folder'){if(list.some(x=>x.i===id)){have++;continue}list.unshift({i:id,n:name.slice(0,120),z:0,k:'m',g:1});add++;continue}
          if(MIMG.test(name)||/^image\//.test(mt)){if(!par){skip++;continue}const g=grp.get(par)||{z:0,ns:[]};g.z+=size;g.ns.push(name);grp.set(par,g);continue}
          if(!RD_EXT.test(name)){skip++;continue}if(list.some(x=>x.i===id)){have++;continue}
          list.unshift({i:id,n:name.slice(0,120),z:size,k:/\.epub$/i.test(name)?'b':'m'});add++}
        // Page images picked together become one volume: the folder they're in.
        for(const [par,g] of grp){const old=list.find(x=>x.i===par);if(old){old.z=Math.max(old.z||0,g.z);have++;continue}
          const pre=g.ns.sort(mColl.compare).reduce((a,b)=>{let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(0,i)}).replace(/[\s_\-.0-9]*$/,'');
          const e={i:par,n:pre.length>1?pre:'Pages from Google Drive',z:g.z,k:'m',g:1};list.unshift(e);named.push(e);add++}
        st.drv=list;save();readDraw();
        // The folder's own name, when Google lets the app see it.
        named.forEach(async e=>{try{const j=await(await drvApi('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(e.i)+'?fields=name&supportsAllDrives=true')).json();if(j.name){e.n=String(j.name).slice(0,120);save();readDraw()}}catch(x){}});
        banner([add?`Added ${add} ${add===1?'volume':'volumes'}.`:'',have?`${have} ${have===1?'was':'were'} already on your list.`:'',skip?`Skipped ${skip} that ${skip===1?"isn't":"aren't"} CBZ, ZIP, EPUB or page images.`:''].filter(Boolean).join(' ')||'Nothing was added.',!add&&!have)}

if($('rdDrive'))$('rdDrive').onclick=()=>lbAdd();
$('rdList')&&($('rdList').onclick=e=>{const o=e.target.closest('[data-rdo]'),x=e.target.closest('[data-rdx]');if(o)rdOpen(o.dataset.rdo,o);if(x)rdRemove(x.dataset.rdx)});

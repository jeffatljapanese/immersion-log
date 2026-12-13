// ---------- Read tab: uploaded books and manga, plus volumes picked from Google Drive ----------
// Drive volumes are listed in st.drv ({i: Drive file id, n: name, z: size, k: 'm' or 'b', f: fingerprint, p: pages}),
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
  const [ml,bl]=await Promise.all([mMetaAll().catch(()=>[]),rMetaAll().catch(()=>[])]),pos=st.pos||{},drv=drvList();
  const items=[];const used=new Set();
  for(const e of drv){const L_=e.k==='b'?bl:ml,loc=L_.find(m=>m.drv===e.i)||(e.f&&L_.find(m=>!m.drv&&m.fp===e.f));if(loc)used.add(loc.id);items.push({e,m:loc,k:e.k,title:loc?(loc.title||loc.name):e.n.replace(RD_EXT,'')})}
  for(const m of ml)if(!used.has(m.id))items.push({m,k:'m',title:m.title||m.name});
  for(const m of bl)if(!used.has(m.id))items.push({m,k:'b',title:m.title||m.name});
  $('rdEmpty').hidden=!!items.length;
  const groups=new Map();for(const it of items){const s=rdSeries(it.title),g=groups.get(s)||[];g.push(it);groups.set(s,g)}
  const order=[...groups.entries()].map(([s,g])=>[s,g.sort((a,b)=>rdNum(a.title)-rdNum(b.title)||mColl.compare(a.title,b.title)),Math.max(...g.map(it=>Math.max((it.m&&it.m.opened)||0,(it.m&&it.m.pt)||0,((pos[(it.m&&it.m.fp)||(it.e&&it.e.f)]||{}).t)||0)))]).sort((a,b)=>b[2]-a[2]||mColl.compare(a[0],b[0]));
  box.innerHTML=order.map(([s,g])=>`<section class="card rdser"><h3>${esc(s)} <span class="mute small">${g.length>1?g.length+' volumes':''}</span></h3>${g.map(rdRow).join('')}</section>`).join('')}
function rdRow(it){const {e,m,k}=it,fp=(m&&m.fp)||(e&&e.f),P=fp&&(st.pos||{})[fp];
  let pct=0,where='';
  if(k==='m'){const pages=(m&&m.pages)||(e&&e.p)||0;let pg=m?(m.page||0):0;if(P&&(!m||(+P.t||0)>(m.pt||0)))pg=P.p;if(pages){pct=Math.min(100,Math.round((pg+1)/pages*100));where=`Page ${pg+1} of ${pages}`}}
  else{const tot=(m&&m.total)||0;let p=m?(m.pos||0):0;if(P&&(!m||(+P.t||0)>(m.pt||0)))p=P.p;if(tot){pct=Math.min(100,Math.floor(p/tot*100));where=pct+'% read'}}
  const here=!!m,src=e?(here?'In Drive, on this device':`In Drive, downloads when you open it${e.z?' ('+mb(e.z)+')':''}`):'Added on this device';
  const id=e?'d:'+e.i:(k+':'+m.id),cov=m&&m.cov?`<img src="${m.cov}" alt="">`:`<span>${esc((it.title||'?').trim().slice(0,1))}</span>`;
  const started=!!(P||(m&&(m.page||m.pos)));
  return `<div class="rdrow" data-rdi="${esc(id)}"><div class="rdcov">${cov}</div><div class="rdb"><b>${esc(it.title)}</b><div class="mute small" data-rdst>${[started?where:'',src].filter(Boolean).join(' · ')}</div>${started&&pct?`<div class="lbar"><i style="width:${pct}%"></i></div>`:''}</div>
    <span class="rdbtn"><button type="button" class="prim" data-rdo="${esc(id)}">Read</button><button type="button" class="x" data-rdx="${esc(id)}" aria-label="${e&&here?'Remove the copy on this device':e?'Remove from this list':'Remove from this device'}">×</button></span></div>`}

// Download a Drive file with progress shown on its row, then save it like a file added by hand.
async function drvFetch(e,row){const st_=row&&row.querySelector('[data-rdst]');const say=t=>{if(st_)st_.textContent=t};
  say('Downloading…');const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(e.i)+'?alt=media',{headers:{Authorization:'Bearer '+tok.t}});
  if(r.status===401){tok=null;throw{auth:true}}if(r.status===404||r.status===403)throw new Error("Google Drive won't share that file with the app anymore. Pick it again with Add from Google Drive.");
  if(!r.ok)throw new Error('Google Drive said '+r.status+'. Try again in a moment.');
  const tot=+r.headers.get('content-length')||e.z||0;let buf;
  if(r.body&&r.body.getReader){const rd_=r.body.getReader(),parts=[];let n=0,lastT=0;for(;;){const {done,value}=await rd_.read();if(done)break;parts.push(value);n+=value.length;
      if(Date.now()-lastT>300){lastT=Date.now();say(tot?`Downloading ${Math.min(99,Math.floor(n/tot*100))}% of ${mb(tot)}`:`Downloading ${mb(n)}`)}}
    const u=new Uint8Array(n);let o=0;for(const p of parts){u.set(p,o);o+=p.length}buf=u.buffer}
  else buf=await r.arrayBuffer();
  say('Opening…');const id='drv:'+e.i;
  if(e.k==='b'){const bk=await rEpub(buf);const m={id,name:e.n,title:bk.title||e.n.replace(RD_EXT,''),pos:0,total:0,sec:0,ch:0,drv:e.i,opened:Date.now()};await rFilePut({id,buf});await rMetaPut(m)}
  else{const z=await rUnzip(buf),names=mNames(z);if(!names.length)throw new Error('No page images were found in that file.');
    const m={id,name:e.n,title:e.n.replace(RD_EXT,''),page:0,pages:names.length,sec:0,ch:0,ocr:{},drv:e.i,opened:Date.now()};await mFilePut({id,buf});await mMetaPut(m)}
  return id}

async function rdOpen(id,btn){const row=btn&&btn.closest('.rdrow'),k=id.slice(0,1),key=id.slice(2);
  if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    if(loc){loc.opened=Date.now();await(e.k==='b'?rMetaPut(loc):mMetaPut(loc)).catch(()=>{});e.k==='b'?rOpen(loc.id):mOpen(loc.id);return}
    if(!tokenOk()){try{await requestToken(false)}catch(x){banner('Sign in with Google to download this from your Drive.',true);return}}
    btn&&(btn.disabled=true);try{const lid=await drvFetch(e,row);e.k==='b'?rOpen(lid):mOpen(lid)}
    catch(x){const s=row&&row.querySelector('[data-rdst]');const msg=x&&x.auth?'Your Google sign-in expired. Tap Read again to reconnect.':x&&x.name==='QuotaExceededError'?'This device is out of room. Remove a volume you finished and try again.':(x&&x.message)||'That file could not be downloaded.';if(s)s.textContent=msg;else banner(msg,true)}
    finally{btn&&(btn.disabled=false)}return}
  const list=await(k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),m=list.find(x=>x.id===key);if(m){m.opened=Date.now();await(k==='b'?rMetaPut(m):mMetaPut(m)).catch(()=>{})}k==='b'?rOpen(key):mOpen(key)}

async function rdRemove(id){const k=id.slice(0,1),key=id.slice(2);
  if(k==='d'){const e=drvList().find(x=>x.i===key);if(!e)return;const list=await(e.k==='b'?rMetaAll():mMetaAll()).catch(()=>[]),loc=list.find(m=>m.drv===e.i)||(e.f&&list.find(m=>!m.drv&&m.fp===e.f));
    if(loc){if(!confirm('Remove the copy on this device? It stays in your Google Drive and on your list, and your place is kept.'))return;await(e.k==='b'?rDel(loc.id):mDel(loc.id))}
    else{if(!confirm('Remove this from your Read list on all your devices? The file stays in your Google Drive.'))return;st.drv=drvList().filter(x=>x.i!==key);save()}}
  else{if(!confirm('Remove this from this device? Your logged time stays.'))return;await(k==='b'?rDel(key):mDel(key))}
  readDraw()}

// Google's file picker: open your manga or books folder and select the volumes. The app can only see files picked here.
async function drvPick(){if(!everSigned()){banner('Sign in with Google first (Settings), then add from your Drive.',true);return}
  try{if(!tokenOk())await requestToken(false);await loadPicker();const P=window.google.picker;
    const v=new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(false).setMode(P.DocsViewMode.LIST);
    new P.PickerBuilder().addView(v).enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Open your folder and select the volumes (Shift-click to select many)')
      .setCallback(d=>{if(d[P.Response.ACTION]!==P.Action.PICKED)return;const docs=d[P.Response.DOCUMENTS]||[],list=drvList();let add=0,skip=0,have=0;
        for(const doc of docs){const id=doc[P.Document.ID],name=String(doc[P.Document.NAME]||''),size=+doc.sizeBytes||0;
          if(!RD_EXT.test(name)){skip++;continue}if(list.some(x=>x.i===id)){have++;continue}
          list.unshift({i:id,n:name.slice(0,120),z:size,k:/\.epub$/i.test(name)?'b':'m'});add++}
        st.drv=list;save();readDraw();
        banner([add?`Added ${add} ${add===1?'volume':'volumes'}.`:'',have?`${have} ${have===1?'was':'were'} already on your list.`:'',skip?`Skipped ${skip} that ${skip===1?"isn't":"aren't"} CBZ, ZIP or EPUB.`:''].filter(Boolean).join(' ')||'Nothing was added.',!add&&!have)})
      .build().setVisible(true)}
  catch(e){banner(e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.",true)}}

if($('rdDrive'))$('rdDrive').onclick=drvPick;
if($('rdUp'))$('rdUp').onclick=rHome;
$('rdList')&&($('rdList').onclick=e=>{const o=e.target.closest('[data-rdo]'),x=e.target.closest('[data-rdx]');if(o)rdOpen(o.dataset.rdo,o);if(x)rdRemove(x.dataset.rdx)});

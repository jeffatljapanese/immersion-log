// Tsumiage's class server, for students the teacher approves: Google page reading (Cloud Vision), the class library,
// and the Genki graded readers. Runs as a Cloudflare Worker. Keys live only here, as secrets, so they never reach a browser.
//
// Settings (Worker > Settings > Variables and secrets):
//   VISION_KEY  (secret)  Google Cloud API key, limited to the Cloud Vision API
//   CLIENT_ID             the app's Google sign-in client id (default: Tsumiage's, same as in src/sync.js)
//   ADMINS                comma-separated Google accounts that can approve students, always allowed (default: the teacher in src/sync.js)
//   PAGE_CAP              pages per student per month (default 100)
//   DAY_CAP               pages for everyone together per day, the hard stop on spending (default 300)
//   ORIGINS               comma-separated sites allowed to call this (default https://tsumiage.atljapanese.com)
//   SA_KEY      (secret)  a Google service account's JSON key. The teacher shares the folders below with its email as Viewer.
//   LIB_FOLDER            Drive folder id of the class library (books, manga, videos; a subfolder per series)
//   GENKI_FOLDERS         comma-separated Drive folder ids of the Genki I and Genki II Graded Readers folders
// Binding: a D1 database named DB. The tables are made on the first request.
//
// The app sends the student's Google sign-in token. This checks it was made for Tsumiage, reads the account's
// email from Google, and only then sends the page to Vision. Past any limit it answers 429 and the app reads on the device.
// Files from the class library and the Genki folders stream from /file/<id> to approved students only, Range passed through,
// so the folders themselves can stay Restricted in Drive. Only files inside those folders are served.

const MONTH=()=>new Date().toISOString().slice(0,7),DAY=()=>new Date().toISOString().slice(0,10);
const list=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const CID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com',TEACHER='jeffatljapanese@gmail.com';
const seen=new Map(); // token -> {email,until}, so a page doesn't cost two Google lookups

let ready=false;
async function setup(env){if(ready)return;ready=true;await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS students (email TEXT PRIMARY KEY, added TEXT)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS usage (email TEXT, month TEXT, n INTEGER, PRIMARY KEY (email, month))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, n INTEGER)')])}

async function who(req,env,fx){const m=(req.headers.get('Authorization')||'').match(/^Bearer (.+)$/);if(!m)return null;const tok=m[1],c=seen.get(tok);
  if(c&&c.until>Date.now())return c.email;
  const ti=await fx('https://oauth2.googleapis.com/tokeninfo?access_token='+encodeURIComponent(tok));if(!ti.ok)return null;const t=await ti.json();
  const cid=env.CLIENT_ID||CID;if(t.aud!==cid&&t.azp!==cid)return null;
  const ab=await fx('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{headers:{Authorization:'Bearer '+tok}});if(!ab.ok)return null;
  const email=String(((await ab.json()).user||{}).emailAddress||'').toLowerCase();if(!email)return null;
  seen.set(tok,{email,until:Date.now()+Math.min(600,+t.expires_in||0)*1000});if(seen.size>500)seen.delete(seen.keys().next().value);return email}

async function state(env,email){const admin=list(env.ADMINS||TEACHER).includes(email);
  const ok=admin||!!(await env.DB.prepare('SELECT 1 FROM students WHERE email=?').bind(email).first());
  const u=await env.DB.prepare('SELECT n FROM usage WHERE email=? AND month=?').bind(email,MONTH()).first(),d=await env.DB.prepare('SELECT n FROM daily WHERE day=?').bind(DAY()).first();
  return{admin,approved:ok,used:u?u.n:0,cap:+env.PAGE_CAP||100,dayUsed:d?d.n:0,dayCap:+env.DAY_CAP||300,lib:!!(env.SA_KEY&&env.LIB_FOLDER),genki:!!(env.SA_KEY&&env.GENKI_FOLDERS)}}
// A short memory of who is approved, so the many requests a video makes don't each ask the database.
const okSeen=new Map();
async function approvedNow(env,email){const c=okSeen.get(email);if(c&&c.until>Date.now())return c.ok;
  const ok=list(env.ADMINS||TEACHER).includes(email)||!!(await env.DB.prepare('SELECT 1 FROM students WHERE email=?').bind(email).first());
  okSeen.set(email,{ok,until:Date.now()+60e3});if(okSeen.size>500)okSeen.delete(okSeen.keys().next().value);return ok}

// ---------- The teacher's Drive folders, read with the service account ----------
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),b64s=s=>b64u(new TextEncoder().encode(s));
const ids=s=>String(s||'').split(',').map(x=>x.trim()).filter(Boolean);
let sa={t:'',until:0};
async function saToken(env,fx){if(sa.until>Date.now())return sa.t;const k=JSON.parse(env.SA_KEY);
  const der=Uint8Array.from(atob(String(k.private_key).replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']),now=Math.floor(Date.now()/1000);
  const un=b64s(JSON.stringify({alg:'RS256',typ:'JWT'}))+'.'+b64s(JSON.stringify({iss:k.client_email,scope:'https://www.googleapis.com/auth/drive.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600}));
  const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(un));
  const r=await fx('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:'grant_type='+encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')+'&assertion='+un+'.'+b64u(sig)});
  if(!r.ok)throw new Error('service account '+r.status);const j=await r.json();sa={t:j.access_token,until:Date.now()+((+j.expires_in||3600)-120)*1000};return sa.t}
// Every file under the library and Genki folders (three folders deep, shortcuts followed), kept for ten minutes.
// Library files come back as {i id, n name, s series (the first folder under the library), p parent, z size}.
// A folder of page images (as mokuro leaves a volume, next to its .mokuro file) comes back as one volume: {i folder id, n folder name, g pages}.
let tree={until:0,lib:[],ok:new Set(),pages:new Map()};
const IMG=/\.(jpe?g|png|webp|gif|avif)$/i;
async function walk(env,fx){if(tree.until>Date.now())return tree;const t=await saToken(env,fx),lib=[],ok=new Set(),seenDir=new Set(),pages=new Map();
  const kids=async id=>{let out=[],pt='';do{const r=await fx('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent(`'${id}' in parents and trashed=false`)+
      '&fields=nextPageToken,files(id,name,mimeType,size,shortcutDetails)&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true'+(pt?'&pageToken='+encodeURIComponent(pt):''),{headers:{Authorization:'Bearer '+t}});
    if(!r.ok)throw new Error('list '+r.status);const j=await r.json();out=out.concat(j.files||[]);pt=j.nextPageToken||''}while(pt);return out};
  const go=async(id,s,d,isLib,name,par)=>{if(seenDir.has(id))return;seenDir.add(id);const ims=[];
    for(const f of await kids(id)){let fid=f.id,mt=f.mimeType,z=+f.size||0;
      if(mt==='application/vnd.google-apps.shortcut'&&f.shortcutDetails){fid=f.shortcutDetails.targetId;mt=f.shortcutDetails.targetMimeType;z=0}
      if(mt==='application/vnd.google-apps.folder'){if(d<3)await go(fid,s||f.name,d+1,isLib,f.name,id);continue}
      if(/^application\/vnd\.google-apps\./.test(mt))continue;
      ok.add(fid);if(!isLib)continue;if(/^image\//.test(mt)||IMG.test(f.name))ims.push({i:fid,n:f.name,z});else lib.push({i:fid,n:f.name,s:s||'',p:id,z})}
    if(ims.length&&d>0){ims.sort((a,b)=>a.n.localeCompare(b.n,undefined,{numeric:true}));pages.set(id,ims.map(x=>({i:x.i,n:x.n})));
      lib.push({i:id,n:name,s:d>1?s:'',p:par,z:ims.reduce((a,x)=>a+x.z,0),g:ims.length})}};
  for(const id of ids(env.LIB_FOLDER))await go(id,'',0,true);
  for(const id of ids(env.GENKI_FOLDERS))await go(id,'',0,false);
  tree={until:Date.now()+600e3,lib,ok,pages};return tree}
// One file, streamed. The app's player asks for pieces of a video (Range), and this passes them on.
async function file(req,env,fx,id,h){const t=await saToken(env,fx),H={Authorization:'Bearer '+t},rg=req.headers.get('Range');if(rg)H.Range=rg;
  const r=await fx('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?alt=media&supportsAllDrives=true',{headers:H});
  if(!r.ok&&r.status!==206)return new Response(JSON.stringify({err:'drive',status:r.status}),{status:r.status===404?404:502,headers:{...h,'Content-Type':'application/json'}});
  const out={...h,'Cache-Control':'private, no-store','Content-Disposition':'inline','Accept-Ranges':'bytes',
    'Access-Control-Expose-Headers':'Content-Range, Content-Length, Accept-Ranges, Content-Type'};
  for(const k of ['Content-Type','Content-Length','Content-Range'])if(r.headers.get(k))out[k]=r.headers.get(k);
  return new Response(r.body,{status:r.status,headers:out})}

// Vision's answer -> one box per text block, as fractions of the page, the way the app keeps bubbles.
function boxes(ann){const pg=((ann.fullTextAnnotation||{}).pages||[])[0];if(!pg)return[];const W=pg.width||1,H=pg.height||1,out=[];
  for(const b of pg.blocks||[]){const vs=((b.boundingBox||{}).vertices||[]).map(v=>({x:v.x||0,y:v.y||0}));if(vs.length<4)continue;
    const xs=vs.map(v=>v.x),ys=vs.map(v=>v.y),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);let t='',sy=[];
    for(const p of b.paragraphs||[])for(const w of p.words||[])for(const s of w.symbols||[]){t+=s.text||'';const sv=((s.boundingBox||{}).vertices||[]);if(sv.length)sy.push(sv[0])}
    t=t.trim();if(!t)continue;
    // Vertical when the letters move down more than across from one to the next.
    let dx=0,dy=0;for(let i=1;i<sy.length;i++){dx+=Math.abs((sy[i].x||0)-(sy[i-1].x||0));dy+=Math.abs((sy[i].y||0)-(sy[i-1].y||0))}
    out.push({x:x0/W,y:y0/H,w:(x1-x0)/W,h:(y1-y0)/H,v:sy.length>1?dy>dx:(y1-y0)>(x1-x0),t})}
  return out}

function cors(req,env){const o=req.headers.get('Origin')||'',ok=(list(env.ORIGINS).length?list(env.ORIGINS):['https://tsumiage.atljapanese.com']).includes(o.toLowerCase());
  return ok?{'Access-Control-Allow-Origin':o,'Access-Control-Allow-Headers':'Authorization, Content-Type, Range','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Vary':'Origin'}:{}}

export async function handle(req,env,fx=fetch){const h=cors(req,env),J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...h,'Content-Type':'application/json'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  if(!h['Access-Control-Allow-Origin'])return J({err:'origin'},403);
  const url=new URL(req.url);await setup(env);
  const email=await who(req,env,fx);if(!email)return J({err:'signin'},401);
  const fm=url.pathname.match(/^\/file\/([A-Za-z0-9_-]+)$/);
  if(fm&&req.method==='GET'){if(!env.SA_KEY)return J({err:'off'},404);if(!await approvedNow(env,email))return J({err:'not approved'},403);
    try{if(!(await walk(env,fx)).ok.has(fm[1]))return J({err:'not found'},404);return await file(req,env,fx,fm[1],h)}catch(e){return J({err:'drive'},502)}}
  const st=await state(env,email);
  // The pages of one folder volume, in order, for the app to download.
  const dm=url.pathname.match(/^\/dir\/([A-Za-z0-9_-]+)$/);
  if(dm){if(!st.approved)return J({err:'not approved'},403);try{const p=(await walk(env,fx)).pages.get(dm[1]);return p?J({pages:p}):J({err:'not found'},404)}catch(e){return J({err:'drive'},502)}}
  if(url.pathname==='/lib'){if(!st.approved)return J({err:'not approved'},403);if(!st.lib)return J({items:[]});
    try{return J({items:(await walk(env,fx)).lib})}catch(e){return J({err:'drive'},502)}}
  if(url.pathname==='/status')return J({email,...st});
  if(url.pathname==='/students'){if(!st.admin)return J({err:'admin'},403);
    if(req.method==='POST'){const b=await req.json().catch(()=>({})),ok=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
      for(const e of list((b.add||[]).join(',')).filter(ok))await env.DB.prepare('INSERT OR IGNORE INTO students (email, added) VALUES (?, ?)').bind(e,DAY()).run();
      for(const e of list((b.remove||[]).join(',')))await env.DB.prepare('DELETE FROM students WHERE email=?').bind(e).run()}
    const r=await env.DB.prepare('SELECT s.email, s.added, COALESCE(u.n,0) AS used FROM students s LEFT JOIN usage u ON u.email=s.email AND u.month=? ORDER BY s.email').bind(MONTH()).all();
    return J({students:r.results||[],cap:st.cap,dayUsed:st.dayUsed,dayCap:st.dayCap})}
  if(url.pathname==='/ocr'&&req.method==='POST'){
    if(!st.approved)return J({err:'not approved'},403);
    if(st.used>=st.cap)return J({err:'cap',used:st.used,cap:st.cap},429);
    if(st.dayUsed>=st.dayCap)return J({err:'day'},429);
    const b=await req.json().catch(()=>null);if(!b||typeof b.img!=='string'||b.img.length>7e6)return J({err:'image'},400);
    const v=await fx('https://vision.googleapis.com/v1/images:annotate?key='+encodeURIComponent(env.VISION_KEY),{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({requests:[{image:{content:b.img},features:[{type:'DOCUMENT_TEXT_DETECTION'}],imageContext:{languageHints:['ja']}}]})});
    if(!v.ok)return J({err:'vision',status:v.status},502);const a=((await v.json()).responses||[])[0]||{};if(a.error)return J({err:'vision',msg:String(a.error.message||'').slice(0,200)},502);
    await env.DB.batch([env.DB.prepare('INSERT INTO usage (email, month, n) VALUES (?, ?, 1) ON CONFLICT(email, month) DO UPDATE SET n=n+1').bind(email,MONTH()),
      env.DB.prepare('INSERT INTO daily (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n=n+1').bind(DAY())]);
    return J({boxes:boxes(a),used:st.used+1,cap:st.cap})}
  return J({err:'not found'},404)}

export default{fetch:(req,env)=>handle(req,env)};

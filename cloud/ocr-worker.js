// Tsumiage page reading with Google Cloud Vision, for approved students only.
// Runs as a Cloudflare Worker. The Vision key lives only here, as a secret, so it never reaches a browser.
//
// Settings (Worker > Settings > Variables and secrets):
//   VISION_KEY  (secret)  Google Cloud API key, limited to the Cloud Vision API
//   CLIENT_ID             the app's Google sign-in client id (default: Tsumiage's, same as in src/sync.js)
//   ADMINS                comma-separated Google accounts that can approve students, always allowed (default: the teacher in src/sync.js)
//   PAGE_CAP              pages per student per month (default 100)
//   DAY_CAP               pages for everyone together per day, the hard stop on spending (default 300)
//   ORIGINS               comma-separated sites allowed to call this (default https://tsumiage.atljapanese.com)
// Binding: a D1 database named DB. The tables are made on the first request.
//
// The app sends the student's Google sign-in token. This checks it was made for Tsumiage, reads the account's
// email from Google, and only then sends the page to Vision. Past any limit it answers 429 and the app reads on the device.

const MONTH=()=>new Date().toISOString().slice(0,7),DAY=()=>new Date().toISOString().slice(0,10);
const list=s=>String(s||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const CID='913414363085-ae9r9j5vkg98ajqen56l8uiifr7gufe8.apps.googleusercontent.com',TEACHER='jeffatljapanese@gmail.com';
const seen=new Map(); // token -> {email,until}, so a page doesn't cost two Google lookups

async function setup(env){await env.DB.batch([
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
  return{admin,approved:ok,used:u?u.n:0,cap:+env.PAGE_CAP||100,dayUsed:d?d.n:0,dayCap:+env.DAY_CAP||300}}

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
  return ok?{'Access-Control-Allow-Origin':o,'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Vary':'Origin'}:{}}

export async function handle(req,env,fx=fetch){const h=cors(req,env),J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...h,'Content-Type':'application/json'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  if(!h['Access-Control-Allow-Origin'])return J({err:'origin'},403);
  const url=new URL(req.url);await setup(env);
  const email=await who(req,env,fx);if(!email)return J({err:'signin'},401);const st=await state(env,email);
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

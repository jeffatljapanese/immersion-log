
// ---------- Class access: the class library and the Genki graded readers, for students the teacher approves ----------
// A folder of page images (how mokuro leaves a volume) with its .mokuro file beside it opens as one manga volume, its text already read.
// Both come from the teacher's Drive through the class server (cloud/ocr-worker.js, the same one as Google page reading),
// which checks the student's Google sign-in against the list the teacher approves in Settings. Files stream from
// /__class/<file id>: the service worker adds the sign-in and sends the request to the class server.
const CLK=STORE+'-cls';
let cl=(()=>{try{return JSON.parse(localStorage.getItem(CLK))||{}}catch(e){return{}}})();if(!Array.isArray(cl.items))cl.items=[];
const clSave=()=>{try{localStorage.setItem(CLK,JSON.stringify(cl))}catch(e){}};
const clOn=()=>!!gvBase()&&!!cl.ok;
const clFind=id=>cl.items.find(x=>x.i===id);
let clP=null;
// Asks who this is and whether the teacher approved them, then lists the class library. At most every ten minutes unless forced.
function clCheck(force){if(clP)return clP;if(!gvBase()||!everSigned()||!tokenOk()||(!force&&Date.now()-(cl.t||0)<(cl.ok?10:2)*60e3))return Promise.resolve(false);
  clP=(async()=>{try{const was=JSON.stringify([cl.ok,cl.items]),{s,j}=await gvCall('/status');if(s!==200)return false;
      if(cl.email&&cl.email!==j.email)cl.items=[];Object.assign(cl,{t:Date.now(),email:String(j.email||''),ok:!!j.approved,lib:!!j.lib,genki:!!j.genki});
      if(!cl.ok||!cl.lib)cl.items=[];
      else{const r=await gvCall('/lib');if(r.s===200&&Array.isArray(r.j.items))cl.items=r.j.items.filter(x=>x&&x.i&&x.n).map(x=>{const n=String(x.n).slice(0,160),k=x.g?'m':lbKind(n);
        return Object.assign({i:String(x.i),n,k,s:String(x.s||'')||(k==='v'||k==='s'?vSeries(n):rdSeries(n)),z:+x.z||0,p:String(x.p||'')},x.g?{g:+x.g||1}:{})}).filter(x=>x.k&&x.k!=='i')}
      clSave();return was!==JSON.stringify([cl.ok,cl.items])}
    catch(e){return false}finally{clP=null}})();return clP}
const clUrl=id=>gvBase()+'/file/'+encodeURIComponent(id);
async function clFetch(id){const r=await fetch(clUrl(id),{headers:{Authorization:'Bearer '+tok.t}});
  if(r.status===401){tok=null;throw{auth:true}}if(r.status===403){cl.ok=false;cl.t=0;clSave();throw new Error("Your teacher hasn't approved this Google account for the class library.")}
  if(!r.ok)throw new Error("The class library didn't answer. Try again in a moment.");return r}
const clBlob=async id=>(await clFetch(id)).blob();
// Genki graded readers: approved students open them here. Before the class server is set up, they open in Google Drive,
// where the teacher's sharing decides who can read them.
function clGenkiLink(id,drive){if(!gvBase())return{href:drive};return{href:cl.ok&&cl.genki?'__class/'+encodeURIComponent(id):'#',gkr:id}}
document.addEventListener('click',async e=>{const a=e.target.closest('[data-gkr]');if(!a)return;const id=a.dataset.gkr;
  if(!everSigned()){e.preventDefault();banner('Sign in with Google (Settings) to read the Genki readers. They are for ATLJapanese students your teacher approves.',true);return}
  if(cl.ok&&cl.genki&&tokenOk()){await vdSwTok();return}
  e.preventDefault();const w=window.open('about:blank','_blank');
  try{if(!tokenOk())await requestToken(false);await clCheck(true)}catch(x){}
  if(cl.ok&&cl.genki&&await vdSwTok()){if(w)w.location.href='__class/'+encodeURIComponent(id);else location.href='__class/'+encodeURIComponent(id);
    if(gV.v==='gk')grDraw();return}
  if(w)w.close();
  banner(!cl.t?"Couldn't check with your teacher's class server. Try again in a moment.":cl.ok?"Your teacher hasn't added the Genki readers yet.":`The Genki readers are for ATLJapanese students your teacher approves. Ask your teacher to approve ${cl.email||'your Google account'}.`,true)});

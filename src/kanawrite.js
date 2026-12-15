// ---------- Writing pad ----------
// Stroke order and stroke checks use KanjiVG paths (109 x 109 box). Each stroke the student draws is compared with the stroke of the same number.
function kvgPts(d){const n=(d.match(/-?\d*\.?\d+/g)||[]).map(Number);let x=n[0],y=n[1];const o=[[x,y]];
  for(let i=2;i+5<n.length;i+=6){const a=[x+n[i],y+n[i+1]],b=[x+n[i+2],y+n[i+3]],e=[x+n[i+4],y+n[i+5]];
    for(let s=1;s<=12;s++){const t=s/12,u=1-t;o.push([u*u*u*x+3*u*u*t*a[0]+3*u*t*t*b[0]+t*t*t*e[0],u*u*u*y+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*e[1]])}x=e[0];y=e[1]}
  return o}
function kRes(p,n){if(p.length<2)return Array(n).fill(p[0]||[0,0]);const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const T=L[L.length-1]||1,o=[];let j=0;for(let k=0;k<n;k++){const s=T*k/(n-1);while(j<p.length-2&&L[j+1]<s)j++;const f=(s-L[j])/((L[j+1]-L[j])||1);o.push([p[j][0]+(p[j+1][0]-p[j][0])*f,p[j][1]+(p[j+1][1]-p[j][1])*f])}return o}
function kMatch(user,ref,loose){const a=kRes(user,24),b=kRes(kvgPts(ref),24),m=(x,y)=>x.reduce((s,p,i)=>s+Math.hypot(p[0]-y[i][0],p[1]-y[i][1]),0)/x.length;
  const f=m(a,b),r=m(a,b.slice().reverse());return{ok:f<=(loose?19:14)&&f<r,back:r<f&&r<=(loose?19:14),d:f}}
const KWNEED=3;
let kWp={id:null,i:0,n:{},s:0,ink:[],guide:true,msg:''};
function kWReset(id){if(kWp.id!==id)kWp={id,i:0,n:Object.assign({},kCol(id).wn||{}),s:0,ink:[],guide:true,msg:''}}
function kWKana(){return KNC[kWp.id].wk[kWp.i]}
function knWritePad(c){kWReset(c.id);const k=kWKana(),S=KVG[k]||[],cnt=kWp.n[k]||0,guide=kWp.guide&&cnt<KWNEED-1||kWp.show;
  const tabs=c.wk.map((x,j)=>`<button type="button" data-wk="${j}" class="${j===kWp.i?'on':''}" lang="ja">${x}<small>${(kWp.n[x]||0)>=KWNEED?'✓':`${kWp.n[x]||0}/${KWNEED}`}</small></button>`).join('');
  const nxt=S[kWp.s];let start='';if(nxt&&guide){const p=kvgPts(nxt)[0];start=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" class="kwstart"/>`}
  const nums=guide?S.map((d,j)=>{const p=kvgPts(d)[0];return `<text x="${(p[0]-5).toFixed(1)}" y="${(p[1]-3).toFixed(1)}" class="kwnum">${j+1}</text>`}).join(''):'';
  return `<div class="kwtabs" role="tablist" aria-label="Kana to write">${tabs}</div>
   <div class="kwwrap"><svg class="kwpad" id="kwPad" viewBox="0 0 109 109" role="img" aria-label="Writing pad for ${k}">
    <line x1="54.5" y1="2" x2="54.5" y2="107" class="kwgrid"/><line x1="2" y1="54.5" x2="107" y2="54.5" class="kwgrid"/>
    <g class="kwref${guide?'':' off'}">${S.map((d,j)=>`<path d="${d}" class="${j<kWp.s?'done':''}"/>`).join('')}</g>
    <g class="kwanim" id="kwAnim"></g>${nums}${start}
    <g class="kwink">${kWp.ink.map(p=>`<polyline points="${p.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}"/>`).join('')}</g><g class="kwink kwnow" id="kwNow"></g></svg></div>
   <p class="kwmsg" aria-live="polite">${kWp.msg||(cnt>=KWNEED?`✓ You've written <span lang="ja">${k}</span> ${KWNEED} times.`:`Write <span lang="ja">${k}</span>: stroke ${Math.min(kWp.s+1,S.length)} of ${S.length}.${guide?'':' No guide this time.'}`)}</p>
   <div class="knbtns kwbtns"><button type="button" data-wa="anim">▶ Stroke order</button><button type="button" data-wa="clear">Clear</button><button type="button" data-wa="guide" aria-pressed="${!!kWp.show}">${kWp.show?'Hide guide':'Show guide'}</button></div>`}
function kWDraw(){const box=$('knBody').querySelector('.kwbox');if(box)box.innerHTML=knWritePad(KNC[kWp.id])}
function kWAnim(){const S=KVG[kWKana()]||[],g=$('kwAnim');if(!g)return;g.innerHTML=S.map((d,j)=>`<path d="${d}" pathLength="1" style="animation-delay:${j*0.75}s"/>`).join('')}
function kWStroke(pts){const k=kWKana(),S=KVG[k]||[],cnt=kWp.n[k]||0,loose=!(kWp.guide&&cnt<KWNEED-1||kWp.show);
  if(pts.length<2){const p=pts[0]||[0,0];pts=[p,[p[0]+.5,p[1]+.5]]}
  const r=kMatch(pts,S[kWp.s],loose);
  if(r.ok){kWp.ink.push(pts);kWp.s++;kWp.msg='';
    if(kWp.s>=S.length){kWp.n[k]=cnt+1;try{const L=KL(),cc=L.c[kWp.id]||(L.c[kWp.id]={});cc.wn=Object.assign({},kWp.n);save()}catch(e){}const done=kWp.n[k]>=KWNEED;kWp.msg=done?`✓ <span lang="ja">${k}</span> done.`:`✓ Good. ${kWp.n[k]} of ${KWNEED}.`;kWDraw();
      setTimeout(()=>{if(kWKana()!==k)return;kWp.ink=[];kWp.s=0;kWp.msg='';if(done){const c=KNC[kWp.id],j=c.wk.findIndex(x=>(kWp.n[x]||0)<KWNEED);if(j>=0)kWp.i=j}kWDraw();kWDone()},800);return}}
  else{kWp.msg=r.back?`Stroke ${kWp.s+1} goes the other way. Watch the stroke order and try again.`:`That doesn't match stroke ${kWp.s+1}. Watch the stroke order and try again.`;kWDraw();
    const g=$('kwAnim');if(g)g.innerHTML=`<path d="${S[kWp.s]}" pathLength="1" class="hint"/>`;return}
  kWDraw()}
function kWDone(){const c=KNC[kWp.id];if(c.wk.every(x=>(kWp.n[x]||0)>=KWNEED)){const b=$('knBody').querySelector('[data-mark="wr"]');if(b)b.classList.add('prim')}}
(()=>{const body=$('knBody');if(!body)return;let cur=null,pad=null;
  const pt=e=>{const r=pad.getBoundingClientRect();return[(e.clientX-r.left)/r.width*109,(e.clientY-r.top)/r.height*109]};
  const show=()=>{const g=$('kwNow');if(g&&cur)g.innerHTML=`<polyline points="${cur.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}"/>`};
  body.addEventListener('pointerdown',e=>{const p=e.target.closest('#kwPad');if(!p)return;e.preventDefault();pad=p;try{p.setPointerCapture(e.pointerId)}catch(x){}cur=[pt(e)];show()});
  body.addEventListener('pointermove',e=>{if(!cur||!pad)return;const q=pt(e),l=cur[cur.length-1];if(Math.hypot(q[0]-l[0],q[1]-l[1])>.8){cur.push(q);show()}});
  const up=()=>{if(!cur)return;const s=cur;cur=null;kWStroke(s)};body.addEventListener('pointerup',up);body.addEventListener('pointercancel',()=>{cur=null;const g=$('kwNow');if(g)g.innerHTML=''});
  body.addEventListener('click',e=>{const t=e.target;const wk=t.closest('[data-wk]');if(wk){kWp.i=+wk.dataset.wk;kWp.ink=[];kWp.s=0;kWp.msg='';kWDraw();return}
    const wa=t.closest('[data-wa]');if(!wa)return;const a=wa.dataset.wa;
    if(a==='anim'){kWAnim();return}if(a==='clear'){kWp.ink=[];kWp.s=0;kWp.msg='';kWDraw();return}if(a==='guide'){kWp.show=!kWp.show;kWDraw()}})})();

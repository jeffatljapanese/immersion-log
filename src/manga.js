// Manga reader: CBZ or ZIP page images, kept in this browser. Text comes from a .mokuro file if you have one,
// or from reading a speech bubble you drag a box around (manga-ocr running in the browser, downloaded once).
const mMetaAll=()=>rStore('mmeta','readonly',o=>o.getAll()),mMetaPut=m=>rStore('mmeta','readwrite',o=>o.put(m)),mFileGet=id=>rStore('mfile','readonly',o=>o.get(id)),
  mFilePut=f=>rStore('mfile','readwrite',o=>o.put(f)),mDel=async id=>{await rStore('mmeta','readwrite',o=>o.delete(id));await rStore('mfile','readwrite',o=>o.delete(id))};
const MIMG=/\.(jpe?g|png|webp|gif|avif)$/i,mColl=new Intl.Collator('en',{numeric:true});
// Page order: numbers by value (2 before 10), full-width digits (１２) the same as plain ones.
const mNat=(a,b)=>mColl.compare(String(a).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)),String(b).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)));
function mNames(z){return z.names.filter(n=>MIMG.test(n)&&!/(^|\/)(__MACOSX|\.)/.test(n)).sort(mNat)}
function mRow(m){const pct=m.pages?Math.min(100,Math.round(((m.page||0)+1)/m.pages*100)):0;
  return `<div class="rbk"><div><b>${esc(tagless(m.title||m.name))}</b><br><span class="mute small">Page ${(m.page||0)+1} of ${m.pages} · ${pct}%${m.sec?' · '+hm(m.sec/60)+' in the reader':''}${m.mk?' · has text':''}</span></div><span><button type="button" data-mo="${esc(m.id)}">Read</button><button type="button" class="x" data-mdel2="${esc(m.id)}" aria-label="Remove from this browser">×</button></span></div>`}
let mg=null,mOcrP=null;
const mPref=()=>{let p={};try{p=JSON.parse(localStorage.getItem(STORE+'-mgr')||'{}')}catch(e){}return{two:p.two!==false,rtl:p.rtl!==false,auto:!!p.auto,scroll:!!p.scroll}},mPrefSet=p=>{try{localStorage.setItem(STORE+'-mgr',JSON.stringify(p))}catch(e){}};
// mokuro blocks for page i, matched by file name; plus any bubbles read in the app.
function mBlocks(i){const m=mg.meta,out=[],nm=mg.names[i],base=nm.split('/').pop();
  if(m.mk&&m.mk.pages){const pg=m.mk.pages.find(p=>p.img_path&&p.img_path.split('/').pop()===base)||(m.mk.pages.length===mg.names.length?m.mk.pages[i]:null);
    if(pg)for(const b of pg.blocks||[]){const W=pg.img_width,H=pg.img_height,L=(b.lines_coords||[]).map((q,k)=>{const xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys);return{x:x0/W,y:y0/H,w:(Math.max(...xs)-x0)/W,h:(Math.max(...ys)-y0)/H,t:(b.lines||[])[k]||''}}).filter(l=>l.t);
      out.push({x:b.box[0]/W,y:b.box[1]/H,w:(b.box[2]-b.box[0])/W,h:(b.box[3]-b.box[1])/H,v:!!b.vertical,t:(b.lines||[]).join('\n'),fs:b.font_size/H,L:L.length?L:null})}}
  for(const b of (m.ocr&&m.ocr[nm])||[])out.push(b);return out}
async function mUrl(i){if(mg.urls[i])return mg.urls[i];const n=mg.names[i],d=await mg.z.get(n);const u=URL.createObjectURL(new Blob([d],{type:'image/'+((n.split('.').pop()||'jpeg').toLowerCase().replace('jpg','jpeg'))}));mg.urls[i]=u;return u}
// Largest font size at which the text fits its box, columns for vertical text and lines for horizontal.
function mFit(b,W,H){const n=Math.max(1,[...b.t.replace(/\n/g,'')].length),bw=b.w*W,bh=b.h*H,long=b.v?bh:bw,short=b.v?bw:bh;
  for(let f=Math.min(long,short*1.2);f>=8;f-=0.5){const per=Math.max(1,Math.floor(long/(f*1.02))),rows=Math.ceil(n/per);if(rows*f*1.12<=short)return f}return 8}
// Each line goes where the printed line is: from mokuro's line boxes, or from the ink columns found inside a bubble.
function mDrawBlock(w,b,im){const W=im.clientWidth,H=im.clientHeight,d=document.createElement('div');d.className='mblk'+(b.v?' v':'');
  Object.assign(d.style,{left:b.x*100+'%',top:b.y*100+'%',width:b.w*100+'%',height:b.h*100+'%'});
  const L=b.L&&b.L.length?b.L:null;
  if(L){d.classList.add('lined');for(const l of L){const s=document.createElement('span');s.className='mln';const lw=l.w*W,lh=l.h*H,cs=mCells(l.t),n=Math.max(1,cs.reduce((x,c)=>x+c.d,0)),len=b.v?lh:lw;
      // One size for the whole bubble where the layout measured it; shrink a line only if its text would run past the printed line.
      let f=l.f?l.f*(b.v?W:H):(b.v?Math.min(lw*1.1,lh/n*1.04):Math.min(lh*1.1,lw/n*1.04));if(n*f>len*1.08)f=len/n*1.04;f=Math.max(6,f);const gap=Math.max(0,Math.min(f*.6,(len-n*f)/n));
      Object.assign(s.style,{left:(l.x-b.x)/b.w*100+'%',top:(l.y-b.y)/b.h*100+'%',fontSize:f+'px',letterSpacing:gap+'px'});mFill(s,cs);d.append(s)}w.append(d);return}
  d.style.fontSize=Math.max(8,b.fs?b.fs*H:mFit(b,W,H)*1.15)+'px';mFill(d,mCells(b.t));w.append(d);
  if(!b.fs){let f=parseFloat(d.style.fontSize);while(f>8&&(d.scrollWidth>d.clientWidth+1||d.scrollHeight>d.clientHeight+1)){f-=1;d.style.fontSize=f+'px'}}}
// Put text in an overlay: dots read as ．．． show as …, and !! or !? sit side by side in one character space as in print.
function mFill(el,cs){el.textContent='';for(const c of cs){if(c.tcy){const t=document.createElement('span');t.className='tcy';t.textContent=c.s.replace(/[！？]/g,x=>x==='！'?'!':'?');el.append(t)}else el.append(c.s)}}
// Find the text columns (or rows) inside a box from the pieces of ink that make up the lettering, skip furigana, art and the bubble's outline,
// and share the read text across the columns so each holds about as many characters as fit its length.
// The box's shape doesn't say which way the text runs (a square bubble can hold three vertical columns), so both ways are tried
// and the one whose columns would hold about as many characters as were read wins. Ties go to vertical, as in most manga.
// Split read text into the cells it takes in print: a run of dots read as ．．． is one … per three dots, and !! or !? sit side by side in one cell.
function mCells(t){const out=[];const a=[...t.replace(/\n/g,'')];for(let i=0;i<a.length;){const c=a[i];
    if(/[．・.]/.test(c)){let j=i;while(j<a.length&&/[．・.]/.test(a[j]))j++;const n=j-i;if(n>=2){for(let k=0;k<Math.max(1,Math.round(n/3));k++)out.push({s:'…',d:1});i=j;continue}}
    if(/[！？!?]/.test(c)&&/[！？!?]/.test(a[i+1]||'')){let j=i;while(j<a.length&&j<i+3&&/[！？!?]/.test(a[j]))j++;out.push({s:a.slice(i,j).join(''),d:1.3,tcy:1});i=j;continue}
    out.push({s:c,d:1});i++}return out}
// Characters that don't start a printed line.
const mNoStart=/^[、。，．！？!?)）」』】〕ー～ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ…]/;
function mLines(img,b){try{const NW=img.naturalWidth,NH=img.naturalHeight,bx=b.x*NW,by=b.y*NH,bw=b.w*NW,bh=b.h*NH,s=Math.min(1,320/Math.max(bw,bh)),cw=Math.max(1,Math.round(bw*s)),ch=Math.max(1,Math.round(bh*s));
  const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,bx,by,bw,bh,0,0,cw,ch);const px=g.getImageData(0,0,cw,ch).data;
  const dark=new Uint8Array(cw*ch);for(let k=0;k<cw*ch;k++)dark[k]=px[k*4]*.299+px[k*4+1]*.587+px[k*4+2]*.114<110?1:0;
  // Long straight strokes are panel borders, not lettering, even where they touch the art.
  {const rm=[];for(let y=0;y<ch;y++){let st=-1;for(let x=0;x<=cw;x++){const on=x<cw&&dark[y*cw+x];if(on&&st<0)st=x;if(!on&&st>=0){if(x-st>cw*.45)for(let k=st;k<x;k++)rm.push(y*cw+k);st=-1}}}
   for(let x=0;x<cw;x++){let st=-1;for(let y=0;y<=ch;y++){const on=y<ch&&dark[y*cw+x];if(on&&st<0)st=y;if(!on&&st>=0){if(y-st>ch*.45)for(let k=st;k<y;k++)rm.push(k*cw+x);st=-1}}}for(const k of rm)dark[k]=0}
  // Split the ink into connected pieces. Lettering is made of many small pieces of about one size. The bubble's outline, panel borders and drawn art are
  // pieces that are much bigger, stretch across the box, or are solid black, so they are dropped. So is anything touching the box's edge: the box sits a little
  // outside the lettering, so ink at its edge is the bubble's outline or a panel border.
  let gl=0;const T=[],dd=new Uint8Array(cw*ch);{const lab=new Int32Array(cw*ch),stk=[],P=[];let id=0;for(let k0=0;k0<cw*ch;k0++){if(!dark[k0]||lab[k0])continue;id++;lab[k0]=id;stk.push(k0);const pts=[];let x0=cw,x1=0,y0=ch,y1=0;
      while(stk.length){const k=stk.pop(),x=k%cw,y=(k-x)/cw;pts.push(k);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=cw||yy>=ch)continue;const q=yy*cw+xx;if(dark[q]&&!lab[q]){lab[q]=id;stk.push(q)}}}
      const w2=x1-x0+1,h2=y1-y0+1;P.push({pts,x0,x1:x1+1,y0,y1:y1+1,w:w2,h:h2,m:Math.max(w2,h2),d:pts.length/(w2*h2),big:Math.max(w2/cw,h2/ch)>.5})}
    const sz=P.filter(p=>p.m>=4&&!p.big).map(p=>p.m).sort((x,y)=>x-y);gl=sz.length?sz[Math.floor((sz.length-1)*.75)]:Math.min(cw,ch);
    for(const p of P){const thin=p.m>5*Math.min(p.w,p.h),edge=p.x0<=0||p.y0<=0||p.x1>=cw||p.y1>=ch,solid=p.d>.75&&p.m>gl*1.2&&p.m>6;if(edge||(p.big&&(thin||p.d<.25))||p.m>gl*2.2||solid){for(const k of p.pts)dark[k]=0;if(!solid&&!p.big)for(const k of p.pts)dd[k]=1}else if(p.pts.length>=2)T.push(p)}}
  const cells=mCells(b.t),N=cells.length,cum=[0];for(const c2 of cells)cum.push(cum[cum.length-1]+c2.d);const ND=cum[N];
  // Group the pieces into columns (or rows): pieces that overlap side to side belong to the same column.
  const scan=V=>{if(!T.length)return null;const it=T.map(p=>({a0:V?p.x0:p.y0,a1:V?p.x1:p.y1,q0:V?p.y0:p.x0,q1:V?p.y1:p.x1,n:p.pts.length})).sort((x,y)=>x.a0-y.a0);let gr=[];
    for(const p of it){const g2=gr[gr.length-1];if(g2&&p.a0<g2.a1&&Math.max(g2.a1,p.a1)-g2.a0<=gl*1.4){g2.a1=Math.max(g2.a1,p.a1);g2.p.push(p);g2.m+=p.n}else gr.push({a0:p.a0,a1:p.a1,p:[p],m:p.n})}
    const mm=Math.max(...gr.map(g2=>g2.m)),strong=gr.filter(g2=>g2.m>=mm*.25),ws=strong.map(g2=>[g2.a1-g2.a0,g2.m]).sort((x,y)=>x[0]-y[0]),wt=ws.reduce((x,w)=>x+w[1],0);let acc=0,pw=ws[Math.floor((ws.length-1)*.5)][0];if(V)for(const w of ws){acc+=w[1];if(acc>=wt/2){pw=w[0];break}}const pitch=Math.max(2,pw)*1.05;
    // Along each column, keep the longest stretch with no gap bigger than a character, so stray marks above or below don't stretch it.
    for(const g2 of gr){const ps=g2.p.slice().sort((x,y)=>x.q0-y.q0);let seg=null,best=null;for(const p of ps){if(seg&&p.q0<=seg.q1+pitch*.75){seg.q1=Math.max(seg.q1,p.q1);seg.m+=p.n}else{seg={q0:p.q0,q1:p.q1,m:p.n};if(!best||seg.m>best.m)best=seg}if(seg.m>best.m)best=seg}
      g2.q0=best.q0;g2.q1=best.q1;g2.m=best.m;g2.sp=ps.filter(p=>p.q0>=best.q0&&p.q1<=best.q1)}
    // Columns that share the same strip across (a mark drawn above or below a column) keep only the one with more ink.
    // A column drawn a little slanted can come out as two stacked pieces; join them back into one.
    for(let i=0;i<gr.length;i++)for(let j=0;j<gr.length;j++){const x=gr[i],y=gr[j];if(i===j||!x||!y)continue;const ov=Math.min(x.a1,y.a1)-Math.max(x.a0,y.a0),gap=Math.max(x.q0,y.q0)-Math.min(x.q1,y.q1);
      if(ov>Math.min(x.a1-x.a0,y.a1-y.a0)*.5&&gap>=0&&gap<=pitch*.5&&Math.max(x.a1,y.a1)-Math.min(x.a0,y.a0)<=pitch*1.4){x.a0=Math.min(x.a0,y.a0);x.a1=Math.max(x.a1,y.a1);x.q0=Math.min(x.q0,y.q0);x.q1=Math.max(x.q1,y.q1);x.m+=y.m;x.p=x.p.concat(y.p);x.sp=x.sp.concat(y.sp);gr[j]=null}}
    gr=gr.filter(Boolean);
    let gs=gr.filter(g2=>g2.a1-g2.a0<=pitch*1.6&&!gr.some(o=>o!==g2&&o.m>g2.m&&Math.min(o.a1,g2.a1)-Math.max(o.a0,g2.a0)>(g2.a1-g2.a0)*.5));
    // Lettering starts every column at the same line, so a faint mark above that line is art, not text. A faint mark at the far left of a column's
    // end (a page number, a bit of border) is too; punctuation sits on the right or in the middle.
    {const tops=gs.filter(g2=>g2.m>=Math.max(...gs.map(o=>o.m))*.5).map(g2=>g2.q0).sort((x,y)=>x-y),top=tops[Math.floor((tops.length-1)/2)];
      for(const g2 of gs){const cm=g2.m/Math.max(1,(g2.q1-g2.q0)/pitch),c=p=>(p.q0+p.q1)/2;let sp=g2.sp;
        const hi=sp.filter(p=>c(p)<top-pitch*.4);if(hi.length&&hi.reduce((x,p)=>x+p.n,0)<cm*.35)sp=sp.filter(p=>!hi.includes(p));
        if(V){const L=sp.filter(p=>c(p)>g2.q1-pitch*.6&&(p.a0+p.a1)/2<g2.a0+(g2.a1-g2.a0)*.3);if(L.length&&L.reduce((x,p)=>x+p.n,0)<cm*.35)sp=sp.filter(p=>!L.includes(p))}
        if(sp.length&&sp!==g2.sp){g2.q0=Math.min(...sp.map(p=>p.q0));g2.q1=Math.max(...sp.map(p=>p.q1));g2.m=sp.reduce((x,p)=>x+p.n,0)}}}
    if(!gs.length)return null;const m2=Math.max(...gs.map(g2=>g2.m)),core=gs.filter(g2=>g2.m>=m2*.5),med=a=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)/2)],Q0=med(core.map(g2=>g2.q0)),Q1=med(core.map(g2=>g2.q1));
    // A column with less ink (dots, a short line) counts if it sits next to the others and lines up with them at the start, middle or end. Other bits are stray marks.
    // A narrow column tucked close beside a full one is furigana. A column with almost no ink, a thin line, or a short faint mark that starts above the
    // others is a scrap of outline or art.
    let A0=Math.min(...core.map(g2=>g2.a0)),A1=Math.max(...core.map(g2=>g2.a1));const dist=g2=>Math.max(0,A0-g2.a1,g2.a0-A1);
    const cols=gs.slice().sort((x,y)=>dist(x)-dist(y)).filter(g2=>{const w=g2.a1-g2.a0;if(g2.m<m2*.08)return false;if(w<pitch*.3&&g2.sp.every(p=>p.q1-p.q0>2.5*(p.a1-p.a0)))return false;if(g2.m<m2*.5&&g2.q0<Q0-pitch*.25&&g2.q1-g2.q0<pitch*2)return false;if(V&&g2.m<m2*.5&&core.some(o=>Math.min(o.a1,g2.a1)-Math.max(o.a0,g2.a0)>w*.3))return false;if(g2.m<m2*.5){const al=Math.min(...core.map(o=>Math.min(Math.abs(g2.q0-o.q0),Math.abs(g2.q1-o.q1),Math.abs((g2.q0+g2.q1-o.q0-o.q1)/2))));
        if(g2.q1-g2.q0<pitch*.6||g2.p.length<2||g2.a1<A0-pitch*1.3||g2.a0>A1+pitch*1.3||al>pitch*.8||w>pitch*1.3)return false;
        const big=g2.sp.reduce((x,p)=>p.n>x.n?p:x);if(big.n>g2.m*.7&&big.q1-big.q0>pitch*1.2&&big.n<(big.q1-big.q0)*(big.a1-big.a0)*.3)return false}
      if(w<pitch*.6&&core.some(o=>o!==g2&&(V?g2.a0-o.a1:o.a0-g2.a1)>=0&&(V?g2.a0-o.a1:o.a0-g2.a1)<pitch*.3&&g2.q1-g2.q0<(o.q1-o.q0)*.9))return false;if(!(g2.q1>g2.q0))return false;A0=Math.min(A0,g2.a0);A1=Math.max(A1,g2.a1);return true});
    // Lettering that touches a line or the box's edge was dropped with it. Grow each column back over dropped ink that sits inside its strip and reads as a letter,
    // as far as the other columns reach.
    if(cols.length>1){const ink=q=>{let n=0;for(const o of [0]);return n};const T0=Math.min(...core.map(g2=>g2.q0)),T1=Math.max(...core.map(g2=>g2.q1));
      for(const g2 of cols){const a0=Math.max(0,g2.a0),a1=g2.a1,need=Math.max(2,(a1-a0)*.15),row=q=>{let n=0;for(let a=a0;a<a1;a++)n+=V?dd[q*cw+a]:dd[a*cw+q];return n>=need},L=V?ch:cw;
        for(const dir of [-1,1]){let q=dir<0?g2.q0-1:g2.q1,gap=0,last=null,rows=0;const lim=dir<0?Math.max(0,T0-pitch*.3):Math.min(L-1,T1+pitch*1.2);
          while(dir<0?q>=lim:q<=lim){if(row(q)){last=q;rows++;gap=0}else if(++gap>pitch*.5)break;q+=dir}
          if(last!==null&&rows>=pitch*.4){if(dir<0)g2.q0=last;else g2.q1=last+1}}}}
    if(!cols.length)return null;const est=cols.map(o=>Math.max(1,(o.q1-o.q0)/pitch)),tot=est.reduce((x,y)=>x+y,0);
    return{V,cols,est,pitch,score:Math.abs(Math.log(tot/Math.max(1,ND)))}};
  const sv=scan(true),sh=scan(false),wide=b.w*NW>b.h*NH*1.6;
  // Manga bubbles are nearly always written top to bottom, so a tall box reads as columns unless that clearly fails; a wide box reads as rows the same way.
  const tall=b.h*NH>b.w*NW*1.2;let pick=tall&&sv&&sv.score<=1.2?sv:wide?(sh&&sh.score<=.75?sh:sv&&(!sh||sv.score+.15<sh.score)?sv:sh):(sv&&sv.score<=.75?sv:sh&&(!sv||sh.score+.15<sv.score)?sh:sv);
  if(!pick)return{v:!wide,L:null};
  // When neither reading fits the text well, show it the way the box's shape suggests rather than trusting a bad guess.
  if(pick.score>.75||N<2)return{v:pick.score>.75?!wide:pick.V,L:null};
  // Vertical columns are read right to left, horizontal lines top to bottom.
  const V=pick.V,ord=pick.cols.map((o,j)=>({o,e:pick.est[j]})).sort((p,q)=>V?q.o.a0-p.o.a0:p.o.a0-q.o.a0),K=Math.min(ord.length,N);
  const use=ord.length>K?ord.slice().sort((p,q)=>q.e-p.e).slice(0,K).sort((p,q)=>V?q.o.a0-p.o.a0:p.o.a0-q.o.a0):ord;
  // Share the text across the columns so each holds about as many characters as fit its length, and no column starts with punctuation or a small kana.
  const eS=use.reduce((x,u)=>x+u.e,0),cost=(i,j,k)=>{const d=(cum[j]-cum[i])-use[k].e*ND/eS;return d*d+(mNoStart.test(cells[i].s)?1.5:0)},INF=1e9,D=[...Array(K+1)].map(()=>new Float64Array(N+1).fill(INF)),P=[...Array(K+1)].map(()=>new Int32Array(N+1));D[0][0]=0;
  for(let k=1;k<=K;k++)for(let j=k;j<=N-(K-k);j++)for(let i=k-1;i<j;i++){const v=D[k-1][i]+cost(i,j,k-1);if(v<D[k][j]){D[k][j]=v;P[k][j]=i}}
  const cut=[N];for(let k=K;k>0;k--)cut.unshift(P[k][cut[0]]);
  const f=pick.pitch/1.05/s/(V?NW:NH);
  const L=use.map((u,k)=>{const {a0,a1,q0,q1}=u.o,part=cells.slice(cut[k],cut[k+1]),X=V?a0:q0,Y=V?q0:a0,WW=V?a1-a0:q1-q0,HH=V?q1-q0:a1-a0;
    return{x:(bx+X/s)/NW,y:(by+Y/s)/NH,w:(WW/s)/NW,h:(HH/s)/NH,t:part.map(c=>c.s).join(''),f}}).filter(l=>l.t);
  return{v:V,L:L.length?L:null}}catch(e){return null}}
function mSpread(){const p=mg.pref,i=mg.meta.page||0;if(p.scroll)return[i];if(!p.two||i===0)return[i];return i+1<mg.names.length?[i,i+1]:[i]}
function mPage(i,u){const w=document.createElement('div');w.className='mpg';w.dataset.i=i;const im=document.createElement('img');im.alt='';im.draggable=false;w.append(im);
  w._draw=()=>{if(!im.complete||!im.naturalWidth)return;w.querySelectorAll('.mblk').forEach(e=>e.remove());let fresh=false;for(const b of mBlocks(i)){if(!b.fs&&b.lv!==6){const r=mLines(im,b);if(r){b.v=r.v;b.L=r.L||0}else b.L=0;b.lv=6;fresh=true}mDrawBlock(w,b,im)}
    if(fresh)mMetaPut(mg.meta).catch(()=>{});mnManga(i,false)};
  im.onload=()=>{if(mg&&!mg.ar){mg.ar=im.naturalHeight/im.naturalWidth;$('mView').style.setProperty('--ar',mg.ar)}w.classList.add('in');w._draw()};if(u)im.src=u;w._img=im;return w}
function mRedraw(i){const w=document.querySelector(`#mView .mpg[data-i="${i}"]`);if(w&&w._draw)w._draw()}
// Pages you have had on screen for 4 seconds count as read.
function mSee(i){if(mg.seen.has(i))return;mg.seen.add(i);setTimeout(()=>{if(mg&&!mg.held&&!mg.idle&&(mg.pref.scroll?mg.vis.has(i):mSpread().includes(i))){mg.viewed.add(i);mCount(i)}else if(mg)mg.seen.delete(i)},4000)}
// Scroll mode: every page in one row, read sideways like a printed volume (right to left unless the reader is set left to right). Images load as they come near the screen.
function mScrollBuild(){const v=$('mView');v.innerHTML='';v.classList.add('scroll');v.classList.toggle('rtl',mg.pref.rtl);mg.vis=new Set();
  const load=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const w=e.target;load.unobserve(w);mUrl(+w.dataset.i).then(u=>{if(mg&&u)w._img.src=u})}},{root:v,rootMargin:'0px 150%'});
  const ratio=new Map(),watch=new IntersectionObserver(es=>{if(!mg)return;for(const e of es){const i=+e.target.dataset.i;ratio.set(i,e.intersectionRatio);if(e.intersectionRatio>=.5){mg.vis.add(i);mSee(i)}else mg.vis.delete(i)}
    let best=-1,br=0;ratio.forEach((r2,i)=>{if(r2>br){br=r2;best=i}});if(best>=0&&best!==mg.meta.page){mg.meta.page=best;mScrollAt(best)}},{root:v,threshold:[0,.25,.5,.75,1]});
  mg.obs=[load,watch];for(let i=0;i<mg.names.length;i++){const w=mPage(i,null);v.append(w);load.observe(w);watch.observe(w)}
  const start=mg.meta.page||0;requestAnimationFrame(()=>mScrollTo(start,false));mScrollAt(start)}
function mScrollAt(i){if(mg.pref.auto&&!mHasMk(i))mQueue([i].concat(mNextIdx([i])));clearTimeout(mg.ps);mg.ps=setTimeout(()=>mMetaPut(mg&&mg.meta).catch(()=>{}),1000);mPosNote();mStatus()}
function mPosNote(){clearTimeout(mg.pn);mg.pn=setTimeout(()=>mPosWrite(),6000)}
function mPosWrite(now){if(!mg)return;clearTimeout(mg.pn);if(posPut(mg.meta,mg.meta.page||0,'m')){mMetaPut(mg.meta).catch(()=>{});const j=$('mJump');if(j&&!j._t)j.hidden=true;if(now)posPush()}}
function mPosCheck(){if(!mg)return;const P=posNewer(mg.meta,mg.meta.page||0);if(!P||P.p>=mg.names.length)return;
  posTip('mJump','Your other device is on page '+(P.p+1)+'. Go there',()=>{mg.meta.page=P.p;mg.meta.pt=P.t;mMetaPut(mg.meta).catch(()=>{});if(mg.pref.scroll){mScrollTo(P.p,false);mScrollAt(P.p)}else mShow()})}
function mScrollOff(){if(mg.obs)mg.obs.forEach(o=>o.disconnect());mg.obs=null;$('mView').classList.remove('scroll','rtl')}
// Bring page i to the reading edge: the right edge when reading right to left, the left edge otherwise.
function mScrollTo(i,smooth){const v=$('mView'),w=v.querySelector(`.mpg[data-i="${i}"]`);if(!w)return;const R=v.getBoundingClientRect(),P=w.getBoundingClientRect(),dx=mg.pref.rtl?P.right-R.right:P.left-R.left;v.scrollBy({left:dx,behavior:smooth?'smooth':'auto'})}
async function mShow(){if(mg.pref.scroll){mScrollBuild();return}mScrollOff();const v=$('mView'),idx=mSpread(),my=++mg.seq;const pages=await Promise.all(idx.map(async i=>({i,u:await mUrl(i)})));if(my!==mg.seq)return;
  const order=mg.pref.rtl?pages.slice().reverse():pages;v.innerHTML='';
  for(const {i,u} of order)v.append(mPage(i,u));
  for(const i of idx)mSee(i);
  if(mg.pref.auto&&!mHasMk(idx[0]))mQueue(idx.concat(mNextIdx(idx)));
  mg.meta.page=idx[0];clearTimeout(mg.ps);mg.ps=setTimeout(()=>mMetaPut(mg&&mg.meta).catch(()=>{}),1000);mPosNote();mStatus();
  [idx[idx.length-1]+1,idx[idx.length-1]+2].forEach(j=>{if(j<mg.names.length)mUrl(j)})}
function mCount(i){if(!mg||!mg.viewed.has(i))return;const n=mBlocks(i).reduce((a,b)=>a+(b.t.match(CJ)||[]).length,0),prev=mg.counted.get(i)||0;if(n>prev){if(!prev)mg.tp=(mg.tp||0)+1;mg.ch+=n-prev;mg.counted.set(i,n);mStatus()}mnManga(i,true)}
function mHasMk(i){const m=mg.meta;if(!m.mk||!m.mk.pages)return false;const base=mg.names[i].split('/').pop();return m.mk.pages.some(p=>p.img_path&&p.img_path.split('/').pop()===base)||m.mk.pages.length===mg.names.length}
function mNextIdx(idx){const a=[],l=idx[idx.length-1];for(let j=l+1;j<=l+2&&j<mg.names.length;j++)a.push(j);return a}
function mGo(d){if(mg.pref.scroll){const v=$('mView');v.scrollBy({left:(mg.pref.rtl?-d:d)*v.clientWidth*.9,behavior:'smooth'});return}const p=mg.pref,i=mg.meta.page||0,step=p.two&&i!==0?2:1;let n=d>0?i+(p.two&&i===0?1:step):i-(p.two?2:1);if(p.two&&d<0&&n===0-1)n=0;
  n=Math.max(0,Math.min(mg.names.length-1,n));if(n!==i){mg.meta.page=n;mShow()}}
// Focus: fill the screen, hide the bars until the mouse moves.
// In focus mode the bars come back only when the pointer or a finger reaches the top or bottom edge of the screen.
function mEdge(e){const p=e.touches?e.touches[0]:e;if(!p)return false;return p.clientY<80||p.clientY>innerHeight-48}
function mFocus(on){const w=$('mgr');if(!w)return;on=on===undefined?!w.classList.contains('focus'):on;w.classList.toggle('focus',on);w.classList.remove('peek');$('mFull').setAttribute('aria-pressed',on);
  if(on){mg.fsOn=false;if(w.requestFullscreen&&!document.fullscreenElement)w.requestFullscreen().then(()=>{if(mg)mg.fsOn=true}).catch(()=>{})}else{mg.fsOn=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
  setTimeout(()=>{if(!mg)return;if(mg.pref.scroll){const p=mg.meta.page||0;document.querySelectorAll('#mView .mpg').forEach(x=>x._draw&&x._draw());mScrollTo(p,false)}else mShow()},150);$('mView').focus()}
function mStatus(){if(!mg)return;const sp=mg.sec>=60&&mg.ch?Math.round(mg.ch/(mg.sec/60)):0,last=mSpread().slice(-1)[0],pv=mg.viewed.size;
  rRecPill(mg,$('mRec'));$('mSt').textContent=(mg.idle?'Logging paused after 5 minutes with no activity, and those last 3 minutes were taken off. Press Resume to go on. · ':'')+(mg.ocrMsg?mg.ocrMsg+' · ':(!mg.pref.auto&&!mg.meta.mk&&!mg.hinted?(mg.hinted=1,'No .mokuro file, so turn on Scan all pages or drag boxes with Scan a box. · '):''))+
    `Page ${last+1} of ${mg.names.length}`+(pv?` · ${pv} page${pv===1?'':'s'} and ${mg.ch.toLocaleString()} characters this session`:'')+(sp?` · ${sp.toLocaleString()} per minute`:'')}
function mCommit(final){if(!mg)return;rsNote(mg);const left=mg.sec-mg.done-(final?0:RHOLD),m=Math.floor(left/60)+(final&&left%60>=30?1:0);if(m<1)return;mg.done+=m*60;
  const d=key(today());let r=st.days.find(x=>x[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}r[3]=(r[3]||0)+m;
  const x=mg.meta.link&&st.bc.find(b=>b.t===mg.meta.link&&!b.st);if(x){x.min=(x.min||0)+m;tlAdd(d,x.t,m)}refresh()}
async function mClose(){if(!mg)return;clearInterval(mg.tick);mCommit(true);mPosWrite(true);const m=mg.meta,added=Math.round(mg.done/60),lk=m.link&&st.bc.some(b=>b.t===m.link&&!b.st)?m.link:'';m.sec=(m.sec||0)+mg.sec;m.ch=(m.ch||0)+mg.ch;rsNote(mg);await mMetaPut(m).catch(()=>{});
  if(m.tdk&&(m.page||0)>=(m.pages||1)-1&&typeof imDoneSet==='function')imDoneSet(m.tdk,true);
  mg.urls.forEach(u=>u&&URL.revokeObjectURL(u));if(mg.obs)mg.obs.forEach(o=>o.disconnect());if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.removeEventListener(ev,mg.act));$('mgr').remove();mg=null;mnClear();rSavedNote(added,lk);mnAfter()}
// Reading a bubble: crop the box from the full-size page and run manga-ocr (the model mokuro uses) in the browser.
// All model work runs in a background worker, so the page never freezes (Chrome closes tabs that stop responding).
const MWORK=`importScripts('ORTBASEort.webgpu.min.js');ort.env.wasm.wasmPaths='ORTBASE';ort.env.wasm.numThreads=1;let det,enc,dec,runs=0;const o={executionProviders:['wasm']};
onmessage=async e=>{const d=e.data;try{let res=true,tr=[];
  if(d.cmd==='loadDet')det=await ort.InferenceSession.create(d.buf,o);
  else if(d.cmd==='loadEnc'||d.cmd==='loadDec'){let s,gpu=false;if(!d.cpu&&self.navigator&&navigator.gpu){try{s=await ort.InferenceSession.create(d.buf.slice(0),{executionProviders:['webgpu']});gpu=true}catch(e){}}
    if(!s)s=await ort.InferenceSession.create(d.buf,o);const prev=d.cmd==='loadEnc'?enc:dec;if(d.cmd==='loadEnc')enc=s;else dec=s;if(prev&&prev!==s&&!runs)try{await prev.release()}catch(e){}res=gpu}
  else if(d.cmd==='det'){const out=(await det.run({[det.inputNames[0]]:new ort.Tensor('float32',d.a,[1,3,448,448])}))[det.outputNames[0]];res={data:out.data,dims:out.dims};}
  else if(d.cmd==='ocr'){const E=enc,Dc=dec;runs++;try{const eo=(await E.run({[E.inputNames[0]]:new ort.Tensor('float32',d.px,[1,3,224,224])}))[E.outputNames[0]],L=eo.dims[1],ids=[2],pk=Dc.inputNames.filter(n=>/^past_key_values/.test(n)),one=n=>new ort.Tensor('int64',new BigInt64Array(n).fill(1n),[1,n]);
    // A decoder with past keys keeps what it worked out for earlier characters, so each new character costs one step instead of rereading the whole line.
    let past=null;if(pk.length){past={};const D=eo.dims[2]/12;for(const n of pk)past[n]=new ort.Tensor('float32',new Float32Array(0),[1,12,0,D])}
    const lg=Dc.outputNames.find(n=>/logits/.test(n))||Dc.outputNames[0];
    for(let s=0;s<150;s++){const f={},cur=past&&s>0?[ids[ids.length-1]]:ids;for(const nm of Dc.inputNames){if(/input_ids/.test(nm))f[nm]=new ort.Tensor('int64',BigInt64Array.from(cur.map(BigInt)),[1,cur.length]);
        else if(/encoder_hidden_states/.test(nm))f[nm]=eo;else if(/encoder_attention_mask/.test(nm))f[nm]=one(L);
        else if(/attention_mask/.test(nm))f[nm]=one(ids.length);else if(/use_cache_branch/.test(nm))f[nm]=new ort.Tensor('bool',[!!(past&&s>0)],[1]);else if(past&&past[nm])f[nm]=past[nm]}
      const out=await Dc.run(f),lo=out[lg],V=lo.dims[2],base=(lo.dims[1]-1)*V;let best=0,bv=-Infinity;for(let v=0;v<V;v++){const x=lo.data[base+v];if(x>bv){bv=x;best=v}}
      if(past)for(const n of Dc.outputNames){if(!/^present/.test(n))continue;const pn=n.replace(/^present/,'past_key_values'),t=out[n];if(/encoder/.test(n)&&s>0&&t.dims[2]===0)continue;past[pn]=t}
      if(best===3)break;ids.push(best)}res=ids}finally{runs--}}
  postMessage({id:d.id,res},tr)}catch(err){postMessage({id:d.id,err:String((err&&err.message)||err)})}};`;
let mW=null,mWid=0,mOcrGpu=false;const mWcb=new Map(),mPool=[],mPN=mPoolSize();
// Bubbles are read by several workers at once on a computer, one per two processor cores, up to 3. Each worker holds its own copy of the model
// (about 150 MB), so phones and computers with 4 GB or less keep one. #pool=N in the address sets the number for testing.
function mPoolSize(){const h=(location.hash.match(/pool=(\d)/)||[])[1];if(h)return Math.max(1,+h);const c=navigator.hardwareConcurrency||2,m=navigator.deviceMemory||8;
  return matchMedia('(pointer:coarse)').matches||m<=4?1:Math.max(1,Math.min(3,Math.floor(c/2)))}
function mWork(cmd,data={},tr=[]){if(!mW){mW=new Worker(URL.createObjectURL(new Blob([MWORK.replaceAll('ORTBASE',MORT)],{type:'text/javascript'})));
    mW.onmessage=e=>{const c=mWcb.get(e.data.id);if(!c)return;mWcb.delete(e.data.id);e.data.err?c[1](new Error(e.data.err)):c[0](e.data.res)};
    mW.onerror=e=>{const m=new Error('The model worker stopped: '+(e.message||'unknown error'));mWcb.forEach(c=>c[1](m));mWcb.clear();mW=null;mDetP=null;mOcrP=null}}
  return new Promise((ok,no)=>{const id=++mWid;mWcb.set(id,[ok,no]);mW.postMessage({id,cmd,...data},tr)})}
function mNewW(){const w=new Worker(URL.createObjectURL(new Blob([MWORK.replaceAll('ORTBASE',MORT)],{type:'text/javascript'}))),cb=new Map();let id=0;
  const o={busy:0,end:()=>{o.dead=true;w.terminate()},call:(cmd,data={},tr=[])=>new Promise((ok,no)=>{const k=++id;o.busy++;cb.set(k,[x=>{o.busy--;ok(x)},x=>{o.busy--;no(x)}]);w.postMessage({id:k,cmd,...data},tr)})};
  w.onmessage=e=>{const c=cb.get(e.data.id);if(!c)return;cb.delete(e.data.id);e.data.err?c[1](new Error(e.data.err)):c[0](e.data.res)};
  w.onerror=e=>{const m=new Error('A helper worker stopped: '+(e.message||'unknown error'));cb.forEach(c=>c[1](m));cb.clear();o.dead=true;w.terminate()};return o}
// manga-ocr (kha-white/manga-ocr-base, the model mokuro uses) as ONNX. Standard: the 4-bit files from onnx-community, on the graphics card where
// the browser allows it. 8-bit (used first, no switch since v180): kimchireader's export, both halves 8-bit, on the processor. In testing on a processor it read a
// bubble in about half the time (1.2 s against 2.6 s) with the same text. onnx-community's own 8-bit picture half can't load in the browser
// (it uses a step onnxruntime-web doesn't have), and no export has a decoder that keeps past keys, so each character rereads the line so far.
// If the 8-bit files won't download, load or run, the standard files are used. Model config: decoder starts at token 2 and stops at 3;
// images grayscale, 224x224, scaled to -1..1.
const MOCR='https://huggingface.co/onnx-community/manga-ocr-base-ONNX/resolve/main/onnx/',MOCR8='https://huggingface.co/kimchireader/manga-ocr-onnx-q8/resolve/main/onnx/',MVOC='https://huggingface.co/kha-white/manga-ocr-base/resolve/main/vocab.txt';
const MSETS={q8:{e:MOCR8+'encoder_model_quantized.onnx',d:MOCR8+'decoder_model_merged_quantized.onnx',cpu:true,nm:'8-bit'},std:{e:MOCR+'encoder_model_q4.onnx',d:MOCR+'decoder_model_q4.onnx',nm:'standard'}};
let mOcrSet='';
async function mOcrTry(k){const S=MSETS[k];mg&&(mg.step='downloading manga-ocr ('+S.nm+', about 100 MB the first time)');
  const [eb,db,vt]=await Promise.all([mCached(S.e),mCached(S.d),mCached(MVOC)]);const voc=new TextDecoder().decode(vt).split(/\r?\n/);
  mg&&(mg.step='starting manga-ocr');mPool.forEach(w=>w.end&&w.end());mPool.length=0;const ex=mPN>1?[eb.slice(),db.slice()]:null;
  const g1=await mWork('loadEnc',{buf:eb,cpu:!!S.cpu},[eb.buffer]),g2=await mWork('loadDec',{buf:db,cpu:!!S.cpu},[db.buffer]);mOcrGpu=g1&&g2;
  const main={busy:0,call:(c2,d2,t2)=>{main.busy++;return mWork(c2,d2,t2).finally(()=>main.busy--)}};mPool.push(main);
  const run=async c=>{const N=224,t=document.createElement('canvas');t.width=t.height=N;const g=t.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,N,N);
    const d=g.getImageData(0,0,N,N).data,n=N*N,px=new Float32Array(3*n);for(let k2=0;k2<n;k2++){const y=(0.299*d[k2*4]+0.587*d[k2*4+1]+0.114*d[k2*4+2])/255*2-1;px[k2]=px[n+k2]=px[2*n+k2]=y}
    const live=mPool.filter(w=>!w.dead),wk=live.reduce((a,b)=>b.busy<a.busy?b:a,main);let ids;
    try{ids=await wk.call('ocr',{px})}catch(e){if(wk===main)throw e;ids=await main.call('ocr',{px})}return[{generated_text:ids.slice(1).filter(i=>i>4).map(i=>voc[i]||'').join('')}]};
  // One test read on a blank square, so a file that loads but can't run is found now and not halfway through a page.
  const z=document.createElement('canvas');z.width=z.height=32;const zg=z.getContext('2d');zg.fillStyle='#fff';zg.fillRect(0,0,32,32);await run(z);
  console.log('Tsumiage manga-ocr',S.nm,'on',g1?'graphics card':'processor');mOcrSet=k;
  // The helper workers load after the first page has started, so it doesn't wait for them. On the graphics card they'd only queue for it.
  if(ex&&!mOcrGpu)(async()=>{for(let k2=1;k2<mPN;k2++){const w=mNewW();try{await w.call('loadEnc',{buf:ex[0],cpu:true});await w.call('loadDec',{buf:ex[1],cpu:true});if(w.dead||mOcrSet!==k)break;mPool.push(w)}
    catch(e){console.warn('Tsumiage manga-ocr helper worker',k2,'failed:',e);break}}})();
  return run}
async function mOcrLoad(){if(!mOcrP)mOcrP=(async()=>{const want=(location.hash.match(/model=(q8|std)/)||[])[1]||'q8',order=want==='q8'?['q8','std']:['std','q8'];let err;
    for(const k of order){try{const r=await mOcrTry(k);return r}catch(e){err=e;console.warn('Tsumiage manga-ocr',MSETS[k].nm,MSETS[k].d,'failed:',e)}}throw err})();
  try{return await mOcrP}catch(e){mOcrP=null;throw e}}
async function mOcr(w,r){const i=+w.dataset.i,im=w.querySelector('img'),nm=mg.names[i],W=im.naturalWidth,H=im.naturalHeight,sx=W/im.clientWidth,sy=H/im.clientHeight;
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(r.w*sx));c.height=Math.max(1,Math.round(r.h*sy));c.getContext('2d').drawImage(im,r.x*sx,r.y*sy,c.width,c.height,0,0,c.width,c.height);
  mg.ocrMsg=mOcrP?'Reading the bubble…':'Getting the text reader ready. The first time it downloads about 120 MB, then it is saved in this browser.';mStatus();
  try{const pipe=await mOcrLoad();mg&&(mg.ocrMsg='Reading the bubble…');mStatus();const out=await pipe(c);
    let t=mClean((out&&out[0]&&out[0].generated_text)||'');
    if(!mg)return;mg.ocrMsg=t?'':'No text found in that box.';if(t){const b={x:r.x/im.clientWidth,y:r.y/im.clientHeight,w:r.w/im.clientWidth,h:r.h/im.clientHeight,v:r.w<=r.h*1.6,t};
      (mg.meta.ocr=mg.meta.ocr||{})[nm]=((mg.meta.ocr[nm])||[]).concat(b);mMetaPut(mg.meta).catch(()=>{});mRedraw(i);mCount(i)}}
  catch(e){if(mg)mg.ocrMsg="Couldn't load the text reader. It needs an internet connection the first time.";}mStatus()}
async function mOpen(id){await posFresh();const m=(await mMetaAll()).find(x=>x.id===id),f=await mFileGet(id);if(!m||!f){banner('That manga is no longer saved in this browser. Open the file again.');return}
  const pref=mPref(),wrap=document.createElement('div');wrap.id='mgr';wrap.className='rdrlike';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Manga reader');
  wrap.innerHTML=`<div class="rbar"><button type="button" class="rrec" id="mRec"></button><b class="rttl">${esc(tagless(m.title||m.name))}</b>
    <select id="mLink" aria-label="Count reading time toward">${rLinkOpts(m)}</select>
    <span class="rtools"><button type="button" id="mAuto" aria-pressed="${pref.auto?'true':'false'}" title="Find and read every speech bubble on each page">Scan all pages</button><button type="button" id="mOcrB" aria-pressed="false" title="Drag a box around a speech bubble to read its text">Scan a box</button><button type="button" id="mScr" title="Switch between turning pages and scrolling sideways through them">${pref.scroll?'Page flip':'Scroll'}</button><button type="button" id="mTwo"${pref.scroll?' hidden':''}>${pref.two?'One page':'Two pages'}</button><button type="button" id="mDir">${pref.rtl?'Left to right':'Right to left'}</button><button type="button" id="mFull" aria-pressed="false" title="Fill the screen and hide the bars. Move the mouse to the top or bottom edge to see them again (F)">Full screen</button><button type="button" id="mTh"></button></span><button type="button" class="prim rsave" id="mX" aria-label="Save your reading time and close the manga">Save</button></div>
    <div class="mview" id="mView" tabindex="0"></div><div class="rst" id="mSt" role="status"></div><button type="button" class="posjump" id="mJump" hidden></button>`;
  document.body.append(wrap);const z=await rUnzip(f.buf);mg={meta:m,pref,z,names:mNames(z),urls:[],seen:new Set(),sec:0,done:0,ch:0,idle:false,held:false,last:Date.now(),seq:0,ocrMode:false,viewed:new Set(),counted:new Map(),q:[],qRun:false,sid:'m'+Date.now(),d0:key(today()),tp:0};
  if(!m.link){const hit=st.bc.find(b=>!b.st&&m.title&&(b.t===m.title||b.t.includes(m.title)||m.title.includes(b.t)));if(hit){m.link=hit.t;$('mLink').innerHTML=rLinkOpts(m)}}
  if(!m.fp){try{const n=mg.names,a=await z.get(n[0]),b=await z.get(n[n.length-1]),L=x=>x?(x.byteLength||x.length||0):0;m.fp='m'+fpHash(n.length+'|'+n.map(x=>x.split('/').pop()).join('/')+'|'+L(a)+'|'+L(b));mMetaPut(m).catch(()=>{})}catch(e){}}
  drvNote(m,mg.names.length);if(!m.cov)rdCover(z,mg.names[0]).then(c=>{if(c){m.cov=c;mMetaPut(m).catch(()=>{})}});
  {const P=posNewer(m,m.page||0);if(P&&P.p<mg.names.length){m.page=P.p;m.pt=P.t;posTip('mJump','Picked up on page '+(P.p+1)+', where you stopped on your other device.')}}
  if((m.page||0)>=mg.names.length)m.page=0;mShow();const v=$('mView');v.focus();
  let drag=null,box=null;
  v.addEventListener('pointerdown',e=>{const w=e.target.closest('.mpg');if(!w)return;if(mg.ocrMode){e.preventDefault();const R=w.getBoundingClientRect();drag={w,R,x:e.clientX-R.left,y:e.clientY-R.top};box=document.createElement('div');box.className='mbox';w.append(box);v.setPointerCapture(e.pointerId);return}});
  v.addEventListener('pointermove',e=>{if(!drag)return;const x=Math.max(0,Math.min(drag.R.width,e.clientX-drag.R.left)),y=Math.max(0,Math.min(drag.R.height,e.clientY-drag.R.top));
    Object.assign(box.style,{left:Math.min(x,drag.x)+'px',top:Math.min(y,drag.y)+'px',width:Math.abs(x-drag.x)+'px',height:Math.abs(y-drag.y)+'px'});drag.r={x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(x-drag.x),h:Math.abs(y-drag.y)}});
  v.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;box.remove();if(d.r&&d.r.w>8&&d.r.h>8)mOcr(d.w,d.r)});
  v.addEventListener('click',e=>{if(mg.pref.scroll||mg.ocrMode||e.target.closest('.mblk')||getSelection().toString())return;const R=v.getBoundingClientRect(),left=e.clientX<R.left+R.width/2;mGo((left===mg.pref.rtl)?1:-1)});
  v.addEventListener('wheel',e=>{if(mg.pref.scroll){if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;e.preventDefault();const k=e.deltaMode===1?40:e.deltaMode===2?v.clientWidth:1;v.scrollBy({left:(mg.pref.rtl?-1:1)*e.deltaY*k});return}if(e.target.closest('.mblk'))return;e.preventDefault();if(Math.abs(e.deltaY)<20)return;clearTimeout(mg.wh);mg.wh=setTimeout(()=>mGo(e.deltaY>0?1:-1),60)},{passive:false});
  mg.act=e=>{if(!mg)return;if(e.type==='keydown'&&$('mgr').contains(e.target)&&e.target.tagName!=='SELECT'){const fw=mg.pref.rtl?'ArrowLeft':'ArrowRight',bk=mg.pref.rtl?'ArrowRight':'ArrowLeft';
      if(e.key===fw||e.key==='PageDown'||e.key===' '){e.preventDefault();mGo(1)}else if(e.key===bk||e.key==='PageUp'){e.preventDefault();mGo(-1)}else if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey)mFocus();else if(e.key==='Escape'){if(wrap.classList.contains('focus'))mFocus(false);else mClose()}}
    if(wrap.classList.contains('focus')&&(e.type==='mousemove'||e.type==='touchstart')&&mEdge(e)){wrap.classList.add('peek');clearTimeout(mg.pk);mg.pk=setTimeout(()=>wrap.classList.remove('peek'),2200)}
    mg.last=Date.now();if(mg.idle){mg.idle=false;mStatus()}};
  ['mousemove','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,mg.act,{passive:ev!=='keydown'}));
  mg.tick=setInterval(()=>{if(!mg)return;const live=document.visibilityState==='visible'&&!mg.held;if(live&&Date.now()-mg.last>RIDLE*1000){if(!mg.idle){mg.idle=true;mg.sec=Math.max(mg.done,mg.sec-RHOLD);mStatus()}return}
    if(live){mg.sec++;if(mg.sec-mg.done>=60+RHOLD)mCommit(false);rRecPill(mg,$('mRec'))}},1000);
  $('mX').onclick=mClose;rTheme(wrap,$('mTh'));$('mTh').onclick=()=>rTheme(wrap,$('mTh'),true);$('mRec').onclick=()=>{if(mg.idle){mg.idle=false;mg.last=Date.now()}else mg.held=!mg.held;mStatus()};
  $('mOcrB').onclick=()=>{mg.ocrMode=!mg.ocrMode;$('mOcrB').setAttribute('aria-pressed',mg.ocrMode);wrap.classList.toggle('ocr',mg.ocrMode);mg.ocrMsg=mg.ocrMode?'Drag a box around a speech bubble.':'';mStatus()};
  $('mAuto').onclick=()=>{mg.pref.auto=!mg.pref.auto;mPrefSet(mg.pref);$('mAuto').setAttribute('aria-pressed',mg.pref.auto);if(mg.pref.auto){mg.ocrMsg=mDetP?'':'Getting ready to read pages. The first time this downloads about 130 MB, then it is saved in this browser.';mShow()}else{mg.q=[];mg.ocrMsg='';mStatus()}};
  $('mScr').onclick=()=>{mg.pref.scroll=!mg.pref.scroll;mPrefSet(mg.pref);$('mScr').textContent=mg.pref.scroll?'Page flip':'Scroll';$('mTwo').hidden=mg.pref.scroll;mShow();v.focus()};
  $('mFull').onclick=()=>mFocus();
  $('mTwo').onclick=()=>{mg.pref.two=!mg.pref.two;mPrefSet(mg.pref);$('mTwo').textContent=mg.pref.two?'One page':'Two pages';mShow()};
  $('mDir').onclick=()=>{mg.pref.rtl=!mg.pref.rtl;mPrefSet(mg.pref);$('mDir').textContent=mg.pref.rtl?'Left to right':'Right to left';mShow()};
  $('mLink').onchange=e=>{let val=e.target.value;if(val==='+add'){const t=tagless(m.title);st.bc.unshift({t,y:'Manga',v:0,r:0});val=t;refresh();banner(`Added ${t} to Reading now.`)}m.link=val||null;mMetaPut(m).catch(()=>{});$('mLink').innerHTML=rLinkOpts(m)};
  window.addEventListener('resize',()=>{if(!mg)return;if(mg.pref.scroll){const p=mg.meta.page||0;document.querySelectorAll('#mView .mpg').forEach(w=>w._draw&&w._draw());mScrollTo(p,false)}else mShow()});
  document.addEventListener('fullscreenchange',()=>{if(mg&&!document.fullscreenElement&&wrap.classList.contains('focus')&&mg.fsOn)mFocus(false)});mStatus()}
window.addEventListener('pagehide',()=>{if(mg){mCommit(true);mPosWrite(true);mMetaPut(mg.meta).catch(()=>{})}});

// Scan all pages: a small bubble and lettering finder (ascon-bubble, YOLOX-tiny, Apache-2.0, about 6 MB) finds the text,
// then manga-ocr reads each piece. Pages are cut into overlapping 448-pixel tiles at twice the size so small lettering is found.
const MORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/',MDET='https://huggingface.co/drmzero/ascon-bubble/resolve/main/ascon-bubble-tiny-int8.onnx';let mDetP=null;
function mScript(u){return new Promise((ok,no)=>{if(window.ort)return ok();const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('script'));document.head.append(s)})}
async function mCached(u){let c=null;try{c=await caches.open('tsumiage-models');const hit=await c.match(u);if(hit)return new Uint8Array(await hit.arrayBuffer())}catch(e){}
  const r=await fetch(u);if(!r.ok)throw new Error('model '+r.status);if(c)try{await c.put(u,r.clone())}catch(e){}return new Uint8Array(await r.arrayBuffer())}
async function mDetLoad(){if(!mDetP)mDetP=(async()=>{mg&&(mg.step='downloading the bubble finder');const buf=await mCached(MDET);mg&&(mg.step='starting the bubble finder');await mWork('loadDet',{buf},[buf.buffer]);return{run:a=>mWork('det',{a},[a.buffer])}})();
  try{return await mDetP}catch(e){mDetP=null;throw e}}
const mSig=x=>x>=0&&x<=1?x:1/(1+Math.exp(-x)),mIoU=(a,b)=>{const ix=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)),iy=Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)),I=ix*iy;return{iou:I/(a.w*a.h+b.w*b.h-I),inB:I/(a.w*a.h)}};
async function mDetect(img){return mDetMerge(await mDetRaw(img),img.naturalWidth,img.naturalHeight)}
// Every bubble the finder sees in each 448-pixel tile, before boxes are merged. c notes which sides the tile cut off (L, R, T, B).
async function mDetRaw(img){const ses=await mDetLoad();mg&&(mg.step='finding text');const W=img.naturalWidth,H=img.naturalHeight,S=896/W,sw=896,sh=Math.max(1,Math.round(H*S)),T=448,step=336;
  const full=document.createElement('canvas');full.width=sw;full.height=sh;full.getContext('2d').drawImage(img,0,0,sw,sh);
  const at=len=>{const a=[];if(len<=T)return[0];for(let p=0;;p+=step){if(p+T>=len){a.push(len-T);break}a.push(p)}return[...new Set(a)]};
  const tc=document.createElement('canvas');tc.width=tc.height=T;const g=tc.getContext('2d',{willReadFrequently:true}),found=[];
  for(const y of at(sh))for(const x of at(sw)){g.fillStyle='rgb(114,114,114)';g.fillRect(0,0,T,T);const cw=Math.min(T,sw-x),ch=Math.min(T,sh-y);g.drawImage(full,x,y,cw,ch,0,0,cw,ch);
    const d=g.getImageData(0,0,T,T).data,n=T*T,a=new Float32Array(3*n);for(let k=0;k<n;k++){a[k]=d[k*4+2];a[n+k]=d[k*4+1];a[2*n+k]=d[k*4]}
    const o=await ses.run(a),v=o.data,R=o.dims[1],C=o.dims[2];
    for(let r=0;r<R;r++){const b=r*C,ob=mSig(v[b+4]),c1=mSig(v[b+6]),c2=mSig(v[b+7]),sc=ob*Math.max(c1,c2);if(sc<0.35||ob*mSig(v[b+5])>sc)continue;
      const w=v[b+2],h=v[b+3],x0=v[b]-w/2,y0=v[b+1]-h/2;if(w<4||h<4||x0>cw||y0>ch)continue;const c=(x0<3&&x>0?'L':'')+(x0+w>cw-3&&x+cw<sw?'R':'')+(y0<3&&y>0?'T':'')+(y0+h>ch-3&&y+ch<sh?'B':'');found.push({x:(x+x0)/S,y:(y+y0)/S,w:w/S,h:h/S,s:sc,c,t:x+','+y})}}
  return found}
// The page is read in overlapping tiles, so a bubble that crosses a tile's edge comes back cut short from that tile. A cut box counts for a little less
// than a whole one, so a tile that holds the whole bubble wins. Where no tile does, the kept box grows across the cut using the best matching piece from the
// tile next to it. Then overlapping boxes are thinned, best first, and each is padded a little so the lettering sits inside.
function mDetMerge(found,W,H){
  const nms=(bs,key)=>{bs=[...bs].sort((p,q)=>q[key]-p[key]);const keep=[];for(const b of bs){if(keep.some(k=>{const o=mIoU(b,k);return o.iou>0.45||o.inB>0.7}))continue;keep.push(b)}return keep};
  found.forEach(b=>b.s2=b.s*(b.c?.85:1));const keep=nms(found,'s2');
  for(const k of keep)for(const side of k.c||''){const hz=side==='L'||side==='R';let best=null;
    for(const b of found){if(b.t===k.t)continue;
      const po=hz?Math.min(k.y+k.h,b.y+b.h)-Math.max(k.y,b.y):Math.min(k.x+k.w,b.x+b.w)-Math.max(k.x,b.x);if(po<.6*Math.min(hz?k.h:k.w,hz?b.h:b.w))continue;
      const ok=side==='R'?b.x<k.x+k.w-2&&b.x+b.w>k.x+k.w+2&&b.x>=k.x-4:side==='L'?b.x+b.w>k.x+2&&b.x<k.x-2&&b.x+b.w<=k.x+k.w+4:
        side==='B'?b.y<k.y+k.h-2&&b.y+b.h>k.y+k.h+2&&b.y>=k.y-4:b.y+b.h>k.y+2&&b.y<k.y-2&&b.y+b.h<=k.y+k.h+4;
      if(!ok)continue;const sc=b.s-(b.c.includes(side)?.2:0);if(!best||sc>best.sc)best={b,sc}}
    if(!best)continue;const b=best.b;
    if(side==='R')k.w=b.x+b.w-k.x;else if(side==='L'){const r=k.x+k.w;k.x=b.x;k.w=r-k.x}else if(side==='B')k.h=b.y+b.h-k.y;else{const e=k.y+k.h;k.y=b.y;k.h=e-k.y}
    if(hz){const y0=Math.min(k.y,b.y),y1=Math.max(k.y+k.h,b.y+b.h);k.y=y0;k.h=y1-y0}else{const x0=Math.min(k.x,b.x),x1=Math.max(k.x+k.w,b.x+b.w);k.x=x0;k.w=x1-x0}}
  return nms(keep.map(k=>({...k,ar:k.w*k.h})),'ar').map(b=>{const px=b.w*.08,py=b.h*.08;return{x:Math.max(0,b.x-px),y:Math.max(0,b.y-py),w:Math.min(W,b.x+b.w+px)-Math.max(0,b.x-px),h:Math.min(H,b.y+b.h+py)-Math.max(0,b.y-py)}})
    .sort((p,q)=>(q.x+q.w)-(p.x+p.w)||p.y-q.y)}
// Pages read before the December 2026 box fix are read again when they come up, so their text lines up; the old text shows until the new is ready.
const MAUTO=2;
// The pages on screen go to the front of the line. Once they are read, the rest of the volume is read ahead from the current page while the
// reader is open (on a phone only the next 5 pages, to save battery), so later pages already have text when they come up.
function mQueue(list){const add=list.filter(i=>!(mg.meta.auto&&mg.meta.auto[mg.names[i]]>=MAUTO));mg.q=add.concat(mg.q.filter(i=>!add.includes(i)));if(!mg.qRun)mRunQ()}
function mAhead(){const from=mg.meta.page||0,end=matchMedia('(pointer:coarse)').matches?Math.min(mg.names.length,from+6):mg.names.length;
  for(let j=from;j<end;j++){if(mHasMk(j))continue;if(!(mg.meta.auto&&mg.meta.auto[mg.names[j]]>=MAUTO))return j}return -1}
async function mRunQ(){if(!mg)return;mg.qRun=true;const me=mg;
  try{while(me===mg&&mg.pref.auto){if(!mg.q.length){const j=mAhead();if(j<0)break;mg.q.push(j)}const i=mg.q.shift(),nm=mg.names[i];if(mg.meta.auto&&mg.meta.auto[nm]>=MAUTO)continue;
      const t0=performance.now(),img=new Image();img.src=await mUrl(i);await img.decode();
      // Google reading (opt-in): only for the page on screen and the next two, so read-ahead doesn't use up the month's pages.
      if(gvOn()&&i>=(mg.meta.page||0)-1&&i<=(mg.meta.page||0)+2){mg.ocrMsg=`Reading page ${i+1} with Google…`;mStatus();const gv=await gvPage(img);if(me!==mg||!mg.pref.auto)return;
        if(gv){mg.meta.ocr=mg.meta.ocr||{};mg.meta.ocr[nm]=((mg.meta.ocr[nm])||[]).filter(x=>!x.a).concat(gv);(mg.meta.auto=mg.meta.auto||{})[nm]=MAUTO;mMetaPut(mg.meta).catch(()=>{});mRedraw(i);mCount(i);
          mg.ocrMsg=`Read page ${i+1} with Google in ${Math.round((performance.now()-t0)/1000)} s`+(gvLeft!==null?` (${gvLeft} pages left this month)`:'');mStatus();continue}}
      mg.ocrMsg=`Finding text on page ${i+1}…`+(gvWhy?` ${gvWhy}`:'');mStatus();const boxes=await mDetect(img);if(me!==mg)return;
      mg.step='loading manga-ocr';const pipe=await mOcrLoad(),res=[];let k=0;mg.step='reading bubbles';const outs=new Array(boxes.length);let nx=0;
      const one=async()=>{while(nx<boxes.length){const j=nx++,b=boxes[j];if(me!==mg||!mg.pref.auto)return;mg.ocrMsg=`Reading page ${i+1}: ${++k} of ${boxes.length} bubbles`;mStatus();
        const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.w));c.height=Math.max(1,Math.round(b.h));c.getContext('2d').drawImage(img,b.x,b.y,b.w,b.h,0,0,c.width,c.height);
        outs[j]=await pipe(c)}};await Promise.all(Array.from({length:Math.max(1,mPool.filter(w=>!w.dead).length)},one));if(me!==mg||!mg.pref.auto)return;
      boxes.forEach((b,j)=>{const out=outs[j];const t=mClean((out&&out[0]&&out[0].generated_text)||'');
        if(t)res.push({x:b.x/img.naturalWidth,y:b.y/img.naturalHeight,w:b.w/img.naturalWidth,h:b.h/img.naturalHeight,v:b.w<=b.h*1.6,t,a:1})});
      if(me!==mg)return;mg.meta.ocr=mg.meta.ocr||{};mg.meta.ocr[nm]=((mg.meta.ocr[nm])||[]).filter(x=>!x.a).concat(res);(mg.meta.auto=mg.meta.auto||{})[nm]=MAUTO;
      mMetaPut(mg.meta).catch(()=>{});mRedraw(i);mCount(i);
      mg.ocrMsg=`Read page ${i+1} (${boxes.length} bubbles) in ${Math.round((performance.now()-t0)/1000)} s`;mStatus()}
    if(me===mg)mStatus()}
  catch(e){console.error('Tsumiage page reading failed while '+(me.step||'starting'),e);if(me===mg){mg.ocrMsg=`Couldn't read the pages. It failed while ${mg.step||'starting'}: ${String((e&&e.message)||e).slice(0,160)}`;mStatus()}}
  finally{if(me===mg)mg.qRun=false}}
const mClean=t=>t.replace(/\s+/g,'').replace(/…/g,'...').replace(/[・.]{2,}/g,m=>'.'.repeat(m.length)).replace(/[!-~]/g,ch=>String.fromCharCode(ch.charCodeAt(0)+0xFEE0));

// Pages picked as separate images are packed into an uncompressed zip, so they are stored and read the same way as a CBZ.
const mCrcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function mCrc(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=mCrcT[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
async function mZip(files){const te=new TextEncoder(),parts=[],cen=[],used=new Set();let off=0;
  // Each page goes in a numbered folder (0001/, 0002/…) so the pages keep the order they were given, even when names repeat
  // across folders or don't sort well. The file's own name stays, since .mokuro files find pages by it.
  for(const [i,f] of files.entries()){const d=new Uint8Array(await f.arrayBuffer()),nm=te.encode(String(i+1).padStart(5,'0')+'/'+f.name),crc=mCrc(d);
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
    parts.push(h.buffer,nm,d);const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);
    c.setUint16(28,nm.length,true);c.setUint32(42,off,true);cen.push(c.buffer,nm);off+=30+nm.length+d.length}
  const cs=cen.reduce((a,b)=>a+(b.byteLength||b.length),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer])}

// ---------- Google page reading (opt-in, approved students only) ----------
// GV_URL is the Cloudflare Worker from cloud/ocr-worker.js. It holds the Vision key, checks the student's Google sign-in
// against the list the teacher approves, and keeps the monthly and daily limits. Empty hides the setting.
const GV_URL='',GV_K=STORE+'-gv';
let gvStop=0,gvWhy='',gvLeft=null;
const gvBase=()=>{const h=(location.hash.match(/gvurl=([^&]+)/)||[])[1];return h?decodeURIComponent(h):GV_URL};
const gvOn=()=>!!gvBase()&&ls.get(GV_K)==='1'&&tokenOk()&&Date.now()>=gvStop;
async function gvCall(path,opt={}){const r=await fetch(gvBase()+path,Object.assign({},opt,{headers:{Authorization:'Bearer '+tok.t,'Content-Type':'application/json'}}));let j={};try{j=await r.json()}catch(e){}return{s:r.status,j}}
// Sends one page and returns its bubbles, or null to read it on the device instead.
async function gvPage(img){const W=img.naturalWidth,H=img.naturalHeight,k=Math.min(1,2400/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);const b64=c.toDataURL('image/jpeg',0.85).split(',')[1];
  try{const {s,j}=await gvCall('/ocr',{method:'POST',body:JSON.stringify({img:b64})});
    if(s===200&&Array.isArray(j.boxes)){gvWhy='';gvLeft=j.cap!=null?Math.max(0,j.cap-j.used):null;
      return j.boxes.map(b=>({x:+b.x||0,y:+b.y||0,w:+b.w||0,h:+b.h||0,v:!!b.v,t:mClean(String(b.t||'')),a:1})).filter(b=>b.t)}
    gvWhy=j.err==='cap'?"You've used this month's Google pages, so pages are read on this device.":j.err==='day'?'Google reading is full for today, so pages are read on this device.':
      j.err==='not approved'?"Google reading isn't turned on for this account yet, so pages are read on this device.":"Google reading didn't answer, so pages are read on this device.";
    gvStop=Date.now()+(s===429?36e5:s===401||s===403?6e5:6e4)}
  catch(e){gvWhy="Google reading didn't answer, so pages are read on this device.";gvStop=Date.now()+6e4}return null}
async function gvDraw(){const box=$('gvSet');box.hidden=!gvBase();if(box.hidden)return;const cb=$('gvOn'),stx=$('gvSt');cb.checked=ls.get(GV_K)==='1';
  if(!everSigned()||!tokenOk()){cb.disabled=true;stx.textContent=everSigned()?'Reconnect to Google under Sync to use this.':'Sign in with Google under Sync to use this.';$('gvAdm').hidden=true;return}
  cb.disabled=false;stx.textContent='Checking…';try{const {s,j}=await gvCall('/status');if(s!==200)throw new Error(s);$('gvCapTx').textContent=j.cap;
    stx.textContent=j.approved?`${j.used} of ${j.cap} pages used this month.`:`Your teacher hasn't approved ${j.email} yet.`;if(!j.approved){cb.checked=false;cb.disabled=true}
    $('gvAdm').hidden=!j.admin;if(j.admin)gvList()}catch(e){stx.textContent="Couldn't reach Google reading. Try again later."}}
async function gvList(body){const {s,j}=await gvCall('/students',body?{method:'POST',body:JSON.stringify(body)}:{});const ul=$('gvList');if(s!==200){ul.textContent="Couldn't load the list.";return}
  ul.innerHTML=j.students.length?j.students.map(x=>`<li>${esc(x.email)}, ${x.used} of ${j.cap} pages this month <button type="button" data-gvrm="${esc(x.email)}">Remove</button></li>`).join('')+`<li class="mute">Everyone together today: ${j.dayUsed} of ${j.dayCap} pages</li>`:'<li class="mute">No students approved yet.</li>'}
$('gvOn').onchange=()=>{ls.set(GV_K,$('gvOn').checked?'1':'0');gvStop=0;gvWhy=''};
$('gvAddB').onclick=async()=>{const add=$('gvAdd').value.split(/[\s,;]+/).filter(Boolean);if(!add.length)return;$('gvAddB').disabled=true;try{await gvList({add});$('gvAdd').value=''}finally{$('gvAddB').disabled=false}};
$('gvList').onclick=e=>{const b=e.target.closest('[data-gvrm]');if(b)gvList({remove:[b.dataset.gvrm]})};
// TEST ONLY: #gvmock fakes the server and a sign-in so the setting can be tried without Google.
if(/gvmock/.test(location.hash))setTimeout(()=>{tok={t:'mock',exp:Date.now()+36e5};ls.set(K.acct,'1');const S={students:['amy@example.com'],used:{'jeff@example.com':2,'amy@example.com':99},day:7},me=/student/.test(location.hash)?'amy@example.com':'jeff@example.com',of=window.fetch;
  window.fetch=async(u,o={})=>{u=String(u);if(!u.startsWith('https://mock.gv'))return of(u,o);await new Promise(r=>setTimeout(r,200));const p=u.slice(15),R=(j,s=200)=>new Response(JSON.stringify(j),{status:s});
    const adm=me==='jeff@example.com',ok=adm||S.students.includes(me);
    if(p==='/status')return R({email:me,admin:adm,approved:ok,used:S.used[me]||0,cap:100,dayUsed:S.day,dayCap:300});
    if(p==='/students'){if(!adm)return R({err:'admin'},403);if(o.method==='POST'){const b=JSON.parse(o.body);(b.add||[]).forEach(e=>{e=e.toLowerCase();if(!S.students.includes(e))S.students.push(e)});S.students=S.students.filter(e=>!(b.remove||[]).includes(e))}
      return R({students:S.students.map(e=>({email:e,added:'2026-12-15',used:S.used[e]||0})),cap:100,dayUsed:S.day,dayCap:300})}
    return R({err:'not found'},404)}},0);

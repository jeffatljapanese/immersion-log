// ---------- Recap picture ----------
// A card for a week, month, year or all time, drawn on this device in the app's current colors. The student picks
// the big number and what else shows, then saves it, copies it or shares it (Discord, messages). Nothing is uploaded.
const RP_P=[['w','This week'],['lw','Last week'],['m','This month'],['lm','Last month'],['y','This year'],['a','All time']],RP_N=[['h','Hours'],['d','Days'],['s','Streak']],
  RP_S=[['ch','Chart'],['sp','Listening, reading, SRS'],['tt','Top titles'],['bd','Best day']];
function rpPref(){return Object.assign({p:'w',n:'h',ch:1,sp:1,tt:1,bd:0},st.rcp||{})}
function rpRange(p){const t=today();let a,b=t,name;
  if(p==='w'){a=parse(monday(t));name='This week'}
  else if(p==='lw'){b=new Date(parse(monday(t)).getTime()-864e5);a=parse(monday(b));name='Last week'}
  else if(p==='m'){a=new Date(t.getFullYear(),t.getMonth(),1);name=t.toLocaleDateString('en-US',{month:'long',year:'numeric'})}
  else if(p==='lm'){a=new Date(t.getFullYear(),t.getMonth()-1,1);b=new Date(t.getFullYear(),t.getMonth(),0);name=a.toLocaleDateString('en-US',{month:'long',year:'numeric'})}
  else if(p==='y'){a=new Date(t.getFullYear(),0,1);name=String(t.getFullYear())}
  else{const k=[...map.keys()].sort()[0];a=k?parse(k):t;name='All time'}
  const f=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});const sub=p==='w'||p==='lw'?`${f(a)} to ${f(b)}`:p==='a'?`Since ${a.toLocaleDateString('en-US',{month:'long',year:'numeric'})}`:'';
  return{a,b,ak:key(a),bk:key(b),name,sub}}
function rpData(p){const R=rpRange(p),s=series().filter(x=>{const k=key(x.d);return k>=R.ak&&k<=R.bk}),sum=f=>s.reduce((q,x)=>q+f(x),0);
  const lis=sum(x=>x.lis),read=sum(x=>x.read),srs=sum(x=>x.srs),mins=lis+read+srs,days=s.filter(x=>tot(x)>0).length,span=Math.round((R.b-R.a)/864e5)+1;
  const best=s.reduce((q,x)=>tot(x)>(q?tot(q):0)?x:q,null);
  const tm=new Map();(st.ss||[]).forEach(x=>{if(x[1]>=R.ak&&x[1]<=R.bk&&(x[9]||x[5]))tm.set(x[9]||x[5],(tm.get(x[9]||x[5])||0)+x[4])});
  if(!tm.size)(st.tl||[]).forEach(e=>{if(e[0]>=R.ak&&e[0]<=R.bk)tm.set(e[1],(tm.get(e[1])||0)+e[2])});
  const top=[...tm.entries()].sort((x,y)=>y[1]-x[1]).slice(0,3);
  // Bars: one a day for a week or month, one a month for a year, one a month (or a year, past three years) for all time.
  let bars=[];if(p==='w'||p==='lw'||p==='m'||p==='lm'){const L=[];for(let d=new Date(R.a);d<=R.b;d.setDate(d.getDate()+1)){const v=map.get(key(d))||[0,0,0];L.push({imm:(v[1]||0)+(v[2]||0),srs:v[0]||0,lab:p==='m'||p==='lm'?String(d.getDate()):'MTWTFSS'[(d.getDay()+6)%7]})}
    if(p==='m'||p==='lm'){const end=new Date(R.a.getFullYear(),R.a.getMonth()+1,0).getDate();for(let i=L.length+1;i<=end;i++)L.push({imm:0,srs:0,lab:String(i)})}bars=L}
  else{const months=p==='a'&&(R.b.getFullYear()-R.a.getFullYear())>=3;const g=new Map();s.forEach(x=>{const k=months?String(x.d.getFullYear()):x.d.getFullYear()+'-'+x.d.getMonth();const o=g.get(k)||{imm:0,srs:0,lab:months?"'"+String(x.d.getFullYear()).slice(2):x.d.toLocaleDateString('en-US',{month:'narrow'})};o.imm+=x.lis+x.read;o.srs+=x.srs;g.set(k,o)});
    bars=[...g.values()];if(p==='y')for(let i=bars.length;i<12;i++)bars.push({imm:0,srs:0,lab:new Date(2000,i,1).toLocaleDateString('en-US',{month:'narrow'})})}
  return{R,lis,read,srs,mins,days,span,best,top,bars}}
function rpColors(){const cs=getComputedStyle(document.documentElement),v=(n,d)=>(cs.getPropertyValue(n)||'').trim()||d;
  return{bg:v('--bg','#000'),card:v('--card','#161616'),ink:v('--ink','#f7f5f0'),mute:v('--mute','#a3a3a3'),line:v('--line','#2a2a2a'),imm:v('--pur','#9db2ff'),srs:v('--srs','#fbbf24'),serif:v('--serif','Georgia,serif')}}
function rpDraw(cv,o){const W=1080,H=1350,x=cv.getContext('2d'),C=rpColors(),D=rpData(o.p),sans='"Noto Sans JP","Hiragino Kaku Gothic ProN",system-ui,sans-serif';cv.width=W;cv.height=H;
  x.fillStyle=C.bg;x.fillRect(0,0,W,H);const P=64;x.fillStyle=C.card;rr(x,P/2,P/2,W-P,H-P,44);x.fill();x.strokeStyle=C.line;x.lineWidth=3;x.stroke();
  const L=P+40,Rr=W-P-40;let y=P+90;
  x.fillStyle=C.imm;x.font=`700 30px ${sans}`;x.fillText('積み上げ  TSUMIAGE',L,y);
  x.fillStyle=C.mute;x.font=`500 34px ${sans}`;x.textAlign='right';x.fillText(D.R.sub||'',Rr,y);x.textAlign='left';
  y+=90;x.fillStyle=C.ink;x.font=`800 64px ${C.serif}`;x.fillText(D.R.name,L,y);
  // the big number
  const big=o.n==='d'?String(D.days):o.n==='s'?String(st._streak||0):(()=>{const m=Math.round(D.mins),h=Math.floor(m/60);return h?h+'h'+(m%60?' '+m%60+'m':''):m+'m'})();
  const under=o.n==='d'?(o.p==='a'?'days studied':`of ${D.span} days studied`):o.n==='s'?((st._streak||0)===1?'day in a row':'days in a row'):'of Japanese'+(D.days?` on ${D.days} ${D.days===1?'day':'days'}`:'');
  y+=200;x.fillStyle=C.ink;x.font=`800 ${big.length>7?150:190}px ${C.serif}`;x.fillText(big,L-6,y);y+=64;x.fillStyle=C.mute;x.font=`500 40px ${sans}`;x.fillText(under,L,y);y+=40;
  if(o.ch&&D.bars.length){const top=y+40,hgt=250,n=D.bars.length,gap=n>20?6:14,bw=(Rr-L-gap*(n-1))/n,max=Math.max(1,...D.bars.map(b=>b.imm+b.srs));
    D.bars.forEach((b,i)=>{const bx=L+i*(bw+gap),hi=(b.imm/max)*hgt,hs=(b.srs/max)*hgt;x.fillStyle=C.line;rr(x,bx,top,bw,hgt,Math.min(10,bw/2));x.fill();
      if(hs>0){x.fillStyle=C.srs;rr(x,bx,top+hgt-hs,bw,hs,Math.min(10,bw/2));x.fill()}if(hi>0){x.fillStyle=C.imm;rr(x,bx,top+hgt-hs-hi,bw,hi,Math.min(10,bw/2));x.fill()}
      if(n<=12||(i%5===0)){x.fillStyle=C.mute;x.font=`500 ${n>20?22:28}px ${sans}`;x.textAlign='center';x.fillText(b.lab,bx+bw/2,top+hgt+40);x.textAlign='left'}});
    y=top+hgt+60}
  const rows=[];if(o.sp)rows.push(['Listening',D.lis],['Reading',D.read],['SRS and Grammar',D.srs]);
  if(o.bd&&D.best&&tot(D.best))rows.push(['Best day, '+D.best.d.toLocaleDateString('en-US',{month:'short',day:'numeric'}),tot(D.best)]);
  if(o.tt)D.top.forEach(([t,m],i)=>rows.push([(i?'':'Top: ')+t,m,1]));
  const fmt=m=>{m=Math.round(m);const h=Math.floor(m/60);return h?h+'h '+pad(m%60)+'m':m+'m'};
  y+=30;const room=H-P-120-y,lh=Math.min(64,room/Math.max(1,rows.length));
  rows.slice(0,Math.max(0,Math.floor(room/44))).forEach(([lab,m,isT])=>{y+=lh;x.font=`500 ${Math.min(38,lh-14)}px ${sans}`;x.fillStyle=isT?C.ink:C.mute;let t=lab;while(x.measureText(t).width>Rr-L-220&&t.length>4)t=t.slice(0,-2);if(t!==lab)t=t.trimEnd()+'…';x.fillText(t,L,y);
    x.fillStyle=C.ink;x.font=`700 ${Math.min(38,lh-14)}px ${sans}`;x.textAlign='right';x.fillText(fmt(m),Rr,y);x.textAlign='left'});
  x.fillStyle=C.mute;x.font=`500 28px ${sans}`;x.fillText('tsumiage.atljapanese.com',L,H-P-60);
  if(st._streak&&o.n!=='s'){x.textAlign='right';x.fillText(`${st._streak}-day streak`,Rr,H-P-60);x.textAlign='left'}}
function rr(x,a,b,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function rpOpen(p0){const o=rpPref();if(p0)o.p=p0;const chips=(list,k)=>list.map(([v,l])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${o[k]===v}">${l}</button>`).join('');
  const canShare=!!(navigator.canShare&&navigator.share);
  const sh=lsheet(`<h3>Recap picture<button type="button" data-close aria-label="Close">✕</button></h3>
    <div class="tabs rpchips" role="group" aria-label="Which time">${chips(RP_P,'p')}</div>
    <div class="tabs rpchips" role="group" aria-label="Big number">${chips(RP_N,'n')}</div>
    <div class="rpshow">${RP_S.map(([k,l])=>`<label class="chkrow"><input type="checkbox" data-s="${k}"${o[k]?' checked':''}><span>${l}</span></label>`).join('')}</div>
    <canvas class="rpcv" aria-label="Recap picture preview"></canvas>
    <div class="obnav"><button type="button" class="prim" data-act="save">Save</button><button type="button" data-act="copy">Copy</button>${canShare?'<button type="button" data-act="share">Share</button>':''}</div>
    <p class="mute small rpmsg" role="status" style="margin:8px 0 0">Made on this device in your current colors. Only what you see goes in the picture.</p>`,async(e)=>{
      const c=e.target.closest('[data-k]');if(c){o[c.dataset.k]=c.dataset.v;keep();return}
      const b=e.target.closest('[data-act]');if(!b)return;const cv=sh.el.querySelector('canvas'),msg=sh.el.querySelector('.rpmsg'),name=`tsumiage-${o.p==='a'?'all-time':rpRange(o.p).name.toLowerCase().replace(/\s+/g,'-')}.png`;
      const blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob){msg.textContent="Couldn't make the picture.";return}
      if(b.dataset.act==='save'){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);msg.textContent='Saved to your downloads.'}
      else if(b.dataset.act==='copy'){try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);msg.textContent='Copied. Paste it in Discord.'}catch(err){msg.textContent="This browser can't copy pictures. Use Save instead."}}
      else{const f=new File([blob],name,{type:'image/png'});try{if(navigator.canShare({files:[f]}))await navigator.share({files:[f]});else msg.textContent="This device can't share pictures. Use Save instead."}catch(err){}}});
  sh.el.addEventListener('change',e=>{const s=e.target.closest('[data-s]');if(s){o[s.dataset.s]=s.checked?1:0;keep()}});
  function keep(){sh.el.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',o[b.dataset.k]===b.dataset.v));st.rcp=o;save();rpDraw(sh.el.querySelector('canvas'),o)}
  const go=()=>rpDraw(sh.el.querySelector('canvas'),o);(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go);go()}
$('rpOpen').onclick=()=>rpOpen('lm');$('rpOpen2').onclick=()=>rpOpen('w');

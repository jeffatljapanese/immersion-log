const CC=()=>{const s=getComputedStyle(document.documentElement),g=(k,d)=>s.getPropertyValue(k).trim()||d;return{grid:g('--chgrid','#404040'),lab:g('--chlab','#a3a3a3'),avg:g('--chavg','#fff'),val:g('--chval','#f5f5f5'),imm:g('--chimm','#7c9cff'),read:g('--chread','#c3cfff'),srs:g('--chsrs','#fbbf24'),h:['--h0','--h1','--h2','--h3','--h4'].map((k,i)=>g(k,['#1f1f1f','#2e3a75','#4d5fb3','#7c9cff','#c3cfff'][i])),now:g('--hnow','#f5f5f5'),light:['day','paper','cday'].includes(document.documentElement.dataset.theme)}};
function draw(){const cc=CC(),sv=$('svg'),W=sv.clientWidth,H=sv.clientHeight;if(!W)return;if(chart==='mix'||chart==='words'||chart==='weekday')return drawExtra(sv,W,H);if(chart==='speed'||chart==='chars')return drawSpeed(sv,W,H);const narrow=W<520,L=narrow?30:40,R=8,T=10,B=26,iw=W-L-R,ih=H-T-B;let g='',k=[],cap='';
  const axis=(max,fmt)=>{let o='';const st=niceStep(max);for(let v=0;v<=max+1e-9;v+=st){const y=T+ih-v/max*ih;o+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="${cc.grid}"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="11" fill="${cc.lab}">${fmt(v)}</text>`}return o};
  const lab=(x,t)=>`<text x="${x}" y="${H-8}" text-anchor="middle" font-size="11" fill="${cc.lab}">${t}</text>`;
  if(chart==='year'){const all=series(),s0=all[0].d,y=+$('yr').value||1;const isAll=$('yr').value==='all';const ys=isAll?new Date(s0):new Date(s0.getFullYear()+y-1,s0.getMonth(),s0.getDate()),ye=isAll?today():new Date(s0.getFullYear()+y,s0.getMonth(),s0.getDate()-1);
    const idx=all.map((x,i)=>i).filter(i=>all[i].d>=ys&&all[i].d<=ye);const total=Math.round((ye-ys)/864e5)+1;
    const roll=(n,f)=>idx.map(i=>{const a=all.slice(Math.max(0,i-n+1),i+1);return a.reduce((p,z)=>p+f(z),0)/a.length/60});
    const a7=roll(isAll?30:7,z=>z.lis+z.read),a30=roll(30,z=>z.lis+z.read+z.srs),s30=roll(30,z=>z.srs);const max=Math.max(.5,...a7,...a30)*1.1;
    g+=axis(max,v=>v<1?Math.round(v*60)+'m':v.toFixed(1)+'h');
    const line=(arr,col,wd)=>arr.length?`<polyline fill="none" stroke="${col}" stroke-width="${wd}" points="${arr.map((v,i)=>(L+i/Math.max(1,total-1)*iw).toFixed(1)+','+(T+ih-v/max*ih).toFixed(1)).join(' ')}"/>`:'';
    g+=line(a7,cc.imm,1.5)+line(a30,cc.avg,2.5)+line(s30,cc.srs,2);
    const nm=Math.ceil(total/30.4),stp=isAll?Math.max(3,Math.ceil(nm/(narrow?4:8)/3)*3):(narrow?3:2);for(let m=isAll?1:0;m<(isAll?nm:12);m+=stp){const d=new Date(ys.getFullYear(),ys.getMonth()+m,1);const x=L+Math.max(0,(d-ys)/864e5)/Math.max(1,total-1)*iw;g+=lab(x,d.toLocaleDateString('en-US',isAll?{month:'short',year:'2-digit'}:{month:'short'}))}
    k=[[cc.imm,'Immersion, '+(isAll?'30':'7')+'-day average'],[cc.avg,'Daily total, 30-day average'],[cc.srs,'SRS and Grammar, 30-day average']];
    cap=isAll?`All time: ${ys.toLocaleDateString()} to ${ye.toLocaleDateString()}.`:`Year ${y}: ${ys.toLocaleDateString()} to ${ye.toLocaleDateString()}. A new year starts on the anniversary of your first logged day.`}
  else if(chart==='recent'){const s=series().slice(-90),n=s.length,bw=iw/Math.max(n,1);const tot=s.map(x=>(x.lis+x.read+x.srs)/60);
    const a7=tot.map((v,i)=>{const a=tot.slice(Math.max(0,i-6),i+1);return a.reduce((p,q)=>p+q,0)/a.length});
    const max=Math.max(.5,...tot)*1.1;g+=axis(max,v=>v<1?Math.round(v*60)+'m':v.toFixed(1)+'h');
    s.forEach((x,i)=>{const h=tot[i]/max*ih;g+=`<rect x="${L+i*bw+bw*.15}" y="${T+ih-h}" width="${Math.max(1,bw*.7)}" height="${h}" fill="${cc.srs}" opacity=".55"/><rect x="${L+i*bw+bw*.15}" y="${T+ih-(x.lis+x.read)/60/max*ih}" width="${Math.max(1,bw*.7)}" height="${(x.lis+x.read)/60/max*ih}" fill="${cc.imm}" opacity=".7"/>`;
      if(x.d.getDate()===1||i===0)g+=lab(L+i*bw+bw/2,x.d.toLocaleDateString('en-US',{month:'short',day:'numeric'}))});
    g+=`<polyline fill="none" stroke="${cc.avg}" stroke-width="2.5" points="${a7.map((v,i)=>(L+i*bw+bw/2).toFixed(1)+','+(T+ih-v/max*ih).toFixed(1)).join(' ')}"/>`;
    k=[[cc.imm,'Immersion'],[cc.srs,'SRS and Grammar'],[cc.avg,'7-day average, total']];cap=n<90?`Showing ${n} day${n===1?'':'s'} since you started.`:''}
  else{const ms=months(),n=ms.length,bw=iw/n;const max=chart==='hours'?Math.max(1,...ms.map(m=>m.imm+m.srs))*1.08:31;
    g+=axis(max,v=>chart==='hours'?Math.round(v)+'h':Math.round(v));const every=Math.ceil(n/(narrow?6:12));
    ms.forEach((m,i)=>{const x=L+i*bw+bw*.15,w=Math.max(1,Math.min(60,bw*.7));const nm=m.d.toLocaleDateString('en-US',{month:'short'})+(m.d.getMonth()===0||i===0?" '"+String(m.d.getFullYear()).slice(2):'');
      if(chart==='hours'){const h1=m.imm/max*ih,h2=m.srs/max*ih;g+=`<rect x="${x}" y="${T+ih-h1}" width="${w}" height="${h1}" fill="${cc.imm}"/><rect x="${x}" y="${T+ih-h1-h2}" width="${w}" height="${h2}" fill="${cc.srs}"/>`}
      else{const h=m.days/max*ih;g+=`<rect x="${x}" y="${T+ih-h}" width="${w}" height="${h}" rx="2" fill="${cc.imm}"/>`}
      if(i%every===0)g+=lab(x+w/2,nm)});
    const last=ms[n-1];
    if(chart==='hours'){k=[[cc.imm,'Immersion (listening + reading)'],[cc.srs,'SRS and Grammar']];cap=`This month so far: ${last.imm.toFixed(1)}h immersion, ${last.srs.toFixed(1)}h SRS and Grammar.`}
    else{k=[[cc.imm,'Days with any listening or reading']];cap=`This month so far: ${last.days} days.`}}
  sv.innerHTML=g;$('key').innerHTML=k.map(x=>`<span><i style="background:${x[0]}"></i>${x[1]}</span>`).join('');$('cap').textContent=cap}

function drawAll(){const sv=$('svg2');if(!sv)return;const W=sv.clientWidth,H=sv.clientHeight;if(!W)return;const keys=[...map.keys()].sort(),lastK=keys[keys.length-1];const s=lastK?series().filter(x=>key(x.d)<=lastK):series().slice(-1),n=s.length;const narrow=W<520,L=narrow?34:44,R=8,T=10,B=26,iw=W-L-R,ih=H-T-B;
  let ci=0,cs=0;const I=[],S=[],A=[];s.forEach(x=>{ci+=(x.lis+x.read)/60;cs+=x.srs/60;I.push(ci);S.push(cs);A.push(ci+cs)});
  const max=Math.max(1,A[n-1]||0)*1.08,st=niceStep(max);let g='';
  for(let v=0;v<=max+1e-9;v+=st){const y=T+ih-v/max*ih;g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="#404040"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="11" fill="#a3a3a3">${Math.round(v)}h</text>`}
  const X=i=>L+(n<2?iw/2:i/(n-1)*iw);const pts=a=>a.map((v,i)=>X(i).toFixed(1)+','+(T+ih-v/max*ih).toFixed(1)).join(' ');
  g+=`<polygon points="${X(0)},${T+ih} ${pts(A)} ${X(n-1)},${T+ih}" fill="#7c9cff" opacity=".12"/>`;
  g+=`<polyline fill="none" stroke="#fbbf24" stroke-width="2" points="${pts(S)}"/><polyline fill="none" stroke="#7c9cff" stroke-width="2" points="${pts(I)}"/><polyline fill="none" stroke="#fff" stroke-width="2.5" points="${pts(A)}"/>`;
  const step=Math.max(1,Math.ceil(n/(narrow?4:8)));for(let i=0;i<n;i+=step)g+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle" font-size="11" fill="#a3a3a3">${s[i].d.toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</text>`;
  sv.innerHTML=g;$('cap2').textContent=n?`${(A[n-1]||0).toFixed(1)} hours from ${s[0].d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})} to ${s[n-1].d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}: ${(I[n-1]||0).toFixed(1)}h immersion and ${(S[n-1]||0).toFixed(1)}h SRS and Grammar.`:''}

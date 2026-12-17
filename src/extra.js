// ---------- extra charts: time mix, words by month, weekday pattern ----------
function drawExtra(sv,W,H){const cc=CC(),narrow=W<520,L=narrow?34:44,R=8,T=10,B=26,iw=W-L-R,ih=H-T-B;let g='',k=[],cap='';
  const axis=(max,fmt)=>{let o='';const st=niceStep(max);for(let v=0;v<=max+1e-9;v+=st){const y=T+ih-v/max*ih;o+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="${cc.grid}"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="11" fill="${cc.lab}">${fmt(v)}</text>`}return o};
  const lab=(x,t)=>`<text x="${x}" y="${H-8}" text-anchor="middle" font-size="11" fill="${cc.lab}">${t}</text>`;
  const C={lis:cc.imm,read:cc.read,srs:cc.srs};
  if(chart==='mix'){const by=new Map();series().forEach(x=>{const kk=x.d.getFullYear()+'-'+x.d.getMonth();if(!by.has(kk))by.set(kk,{d:new Date(x.d.getFullYear(),x.d.getMonth(),1),lis:0,read:0,srs:0});const m=by.get(kk);m.lis+=x.lis;m.read+=x.read;m.srs+=x.srs});
    const ms=[...by.values()],n=ms.length,bw=iw/n,every=Math.ceil(n/(narrow?6:12));g+=axis(100,v=>Math.round(v)+'%');
    ms.forEach((m,i)=>{const t=m.lis+m.read+m.srs,x=L+i*bw+bw*.12,w=Math.max(1,Math.min(60,bw*.76));let y=T+ih;
      if(t)[['srs',m.srs],['read',m.read],['lis',m.lis]].forEach(([c,v])=>{const h=v/t*ih;y-=h;g+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${C[c]}"><title>${m.d.toLocaleDateString('en-US',{month:'short',year:'numeric'})}: ${Math.round(v/t*100)}% ${c==='lis'?'listening':c==='read'?'reading':'SRS and Grammar'}</title></rect>`});
      if(i%every===0)g+=lab(x+w/2,m.d.toLocaleDateString('en-US',{month:'short'})+(m.d.getMonth()===0||i===0?" '"+String(m.d.getFullYear()).slice(2):''))});
    const last=ms[n-1],lt=last.lis+last.read+last.srs,pc=v=>lt?Math.round(v/lt*100):0;
    k=[[C.lis,'Listening'],[C.read,'Reading'],[C.srs,'SRS and Grammar']];cap=lt?`This month so far: ${pc(last.lis)}% listening, ${pc(last.read)}% reading, ${pc(last.srs)}% SRS and Grammar.`:'Each bar shows how your time split that month.'}
  else if(chart==='words'){const h=[...(st.wH||[])].sort((a,b)=>a[0]<b[0]?-1:1);
    if(h.length<2){sv.innerHTML='';$('key').innerHTML='';$('cap').textContent='Import from Jiten in Settings, or update your known words on Progress now and then, and your monthly word gains show up here.';return}
    const end=new Map();h.forEach(([d,v])=>end.set(d.slice(0,7),v));const keys=[...end.keys()];const s=parse(keys[0]+'-01'),e=today();const ms=[];let prev=null;
    for(let d=new Date(s.getFullYear(),s.getMonth(),1);d<=e;d.setMonth(d.getMonth()+1)){const kk=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');const v=end.has(kk)?end.get(kk):prev;ms.push({d:new Date(d),gain:prev==null||v==null?0:Math.max(0,v-prev)});if(v!=null)prev=v}
    const view=ms.slice(-24),n=view.length,bw=iw/n,max=Math.max(10,...view.map(m=>m.gain))*1.1,every=Math.ceil(n/(narrow?6:12));g+=axis(max,v=>Math.round(v).toLocaleString());
    view.forEach((m,i)=>{const x=L+i*bw+bw*.15,w=Math.max(1,Math.min(60,bw*.7)),hh=m.gain/max*ih;g+=`<rect x="${x}" y="${T+ih-hh}" width="${w}" height="${hh}" rx="2" fill="${cc.read}"><title>${m.d.toLocaleDateString('en-US',{month:'short',year:'numeric'})}: +${m.gain.toLocaleString()} words</title></rect>`;
      if(i%every===0)g+=lab(x+w/2,m.d.toLocaleDateString('en-US',{month:'short'})+(m.d.getMonth()===0||i===0?" '"+String(m.d.getFullYear()).slice(2):''))});
    const tot=view.reduce((p,m)=>p+m.gain,0);k=[[cc.read,'New known words']];cap=`${tot.toLocaleString()} new words over the last ${n} month${n===1?'':'s'}. Months without an update are counted in the next one you log.`}
  else if(chart==='weekday'){const s=series().slice(-365),sums=[0,1,2,3,4,5,6].map(()=>({lis:0,read:0,srs:0,n:0}));
    s.forEach(x=>{const i=(x.d.getDay()+6)%7,o=sums[i];o.lis+=x.lis;o.read+=x.read;o.srs+=x.srs;o.n++});
    const av=sums.map(o=>({lis:o.n?o.lis/o.n/60:0,read:o.n?o.read/o.n/60:0,srs:o.n?o.srs/o.n/60:0}));const max=Math.max(.25,...av.map(a=>a.lis+a.read+a.srs))*1.12,bw=iw/7;
    g+=axis(max,v=>v<1?Math.round(v*60)+'m':v.toFixed(1)+'h');
    av.forEach((a,i)=>{const x=L+i*bw+bw*.2,w=bw*.6;let y=T+ih;[['srs',a.srs],['read',a.read],['lis',a.lis]].forEach(([c,v])=>{const hh=v/max*ih;y-=hh;g+=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${C[c]}"/>`});
      g+=`<text x="${x+w/2}" y="${y-6}" text-anchor="middle" font-size="11" fill="${cc.val}">${hm((a.lis+a.read+a.srs)*60)}</text>`+lab(x+w/2,'月火水木金土日'[i])});
    const tots=av.map(a=>a.lis+a.read+a.srs),bi=tots.indexOf(Math.max(...tots)),wi=tots.indexOf(Math.min(...tots)),names=['Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays','Sundays'];
    k=[[C.lis,'Listening'],[C.read,'Reading'],[C.srs,'SRS and Grammar']];cap=s.length<14?'Log a couple of weeks to see your weekly pattern.':`Average per day over the ${s.length>=365?'past year':'last '+s.length+' days'}. Most on ${names[bi]}, least on ${names[wi]}.`}
  sv.innerHTML=g;$('key').innerHTML=k.map(x=>`<span><i style="background:${x[0]}"></i>${x[1]}</span>`).join('');$('cap').textContent=cap}

// ---------- calendar heatmap ----------
function heatmap(){const box=$('heat');if(!box)return;const t=today(),g0=dGoal()||30;const end=new Date(t);end.setDate(end.getDate()+(6-((t.getDay()+6)%7)));
  const start=new Date(end);start.setDate(start.getDate()-53*7+1);const cs=13,gap=3,top=18,left=22,cols=53;
  const cc=CC(),col=m=>cc.h[m<=0?0:m<g0*.5?1:m<g0?2:m<g0*2?3:4];
  let s=`<svg width="${left+cols*(cs+gap)}" height="${top+7*(cs+gap)}" role="img" aria-label="Calendar of the past year">`;let lastM=-1,days=0,total=0;
  for(let c=0;c<cols;c++)for(let r=0;r<7;r++){const d=new Date(start);d.setDate(d.getDate()+c*7+r);const kk=key(d);if(d>t)continue;const v=map.get(kk)||[0,0,0],m=(v[0]||0)+(v[1]||0)+(v[2]||0);if(m>0){days++;total+=m}
    if(r===0&&d.getMonth()!==lastM&&d.getDate()<=7){lastM=d.getMonth();s+=`<text x="${left+c*(cs+gap)}" y="11" font-size="10" fill="${cc.lab}">${d.toLocaleDateString('en-US',{month:'short'})}</text>`}
    s+=`<rect x="${left+c*(cs+gap)}" y="${top+r*(cs+gap)}" width="${cs}" height="${cs}" rx="3" fill="${col(m)}"${kk===key(t)?' stroke="${cc.now}" stroke-width="1.5"':''}><title>${d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})}: ${m?hm(m):'nothing logged'}</title></rect>`}
  ['月','水','金'].forEach((j,i)=>s+=`<text x="0" y="${top+(i*2)*(cs+gap)+11}" font-size="10" fill="${cc.lab}">${j}</text>`);s+='</svg>';
  box.innerHTML=s;box.scrollLeft=box.scrollWidth;
  $('heatCap').textContent=`${days} day${days===1?'':'s'} logged in the past year, ${Math.round(total/60)} hours. ${!dGoal()?'The shade of each square shows how much time you logged.':cc.light?'Paler squares are under your daily goal, deeper ones are over it.':'Darker squares are under your daily goal, lighter ones are over it.'}`;
  $('heatKey').innerHTML=['Less',...[0,g0*.25,g0*.75,g0*1.5,g0*3].map(v=>`<i style="background:${col(v)}"></i>`),'More'].join('')}

// ---------- personal records ----------
function records(){const s=series();if(!s.length||!st.days.length){$('recs').innerHTML='<p class="mute small" style="margin:0">Your records show up once you log a few days.</p>';return}
  let bd=null;s.forEach(x=>{if(!bd||tot(x)>tot(bd))bd=x});
  const wk=new Map(),mo=new Map();s.forEach(x=>{const w=monday(x.d),m=x.d.getFullYear()+'-'+x.d.getMonth();wk.set(w,(wk.get(w)||0)+tot(x));if(!mo.has(m))mo.set(m,{d:new Date(x.d.getFullYear(),x.d.getMonth(),1),v:0});mo.get(m).v+=tot(x)});
  const bw=[...wk.entries()].sort((a,b)=>b[1]-a[1])[0],bm=[...mo.values()].sort((a,b)=>b.v-a.v)[0];
  let run=0,best=0,bEnd=null;s.forEach(x=>{run=imm(x)>0?run+1:0;if(run>best){best=run;bEnd=x.d}});
  const bs=bEnd?new Date(bEnd.getTime()-(best-1)*864e5):null,f=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const items=[['Best day',hm(tot(bd)),f(bd.d)],['Best week',hm(bw[1]),'Week of '+f(parse(bw[0]))],['Best month',Math.round(bm.v/60)+'h',bm.d.toLocaleDateString('en-US',{month:'long',year:'numeric'})],['Longest streak',best+(best===1?' day':' days'),bs?f(bs)+' to '+f(bEnd):'']];
  $('recs').innerHTML=items.map(([a,b,c])=>`<div class="fig1"><b>${b}</b><span>${a}</span><em>${esc(c)}</em></div>`).join('')}

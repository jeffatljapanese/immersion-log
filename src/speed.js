// ---------- reading speed: characters and pages from the book and manga readers ----------
// Each time you read in the app's reader is one row in st.rs: [id, date, title, 'b' book or 'm' manga, seconds logging, characters, pages, pages with text].
// Rows sync to the Reading tab of the sheet. Speed is characters per minute of logged time, so breaks the reader paused for don't count.
const RS_MIN=60,RSKIP=3000,RS_COL={get b(){return CC().imm},get m(){return CC().read}};
// Speed only uses sessions of 5 minutes or more, and leaves out speeds no one reads at (skimming, or a volume marked read in one jump).
// Those sessions still count toward characters and time. Titles you leave out by hand are in st.rsHide.
const RS_SPD=300,RS_CAP={b:1000,m:600},rsHid=t=>(st.rsHide||[]).includes(t||'Untitled');
// Save the reader's running totals into this session's row. Rows start once a session has a minute of reading and some characters or pages.
function rsNote(o){if(!o||!o.sid||!o.meta)return;const rows=st.rs=st.rs||[],sec=Math.round(o.sec||0),ch=Math.round(o.chs!=null?o.chs:(o.ch||0)),pg=o.viewed?o.viewed.size:Math.round(o.pgA||0),tp=o.viewed?(o.tp||0):0;
  let r=rows.find(x=>x[0]===o.sid);if(!r){if(sec<RS_MIN||!(ch||pg))return;r=[o.sid,o.d0||key(today()),'',o.sid[0],0,0,0,0];rows.push(r)}
  const nv=[o.sid,r[1],String(o.meta.link||o.meta.title||o.meta.name||'').slice(0,120),r[3],sec,ch,pg,tp];if(JSON.stringify(nv)===JSON.stringify(r))return;r.splice(0,8,...nv);save()}
// A session counts toward speed if it ran a minute and has characters. Manga needs text on most pages, or pages that weren't scanned would drag it down.
const rsFast=r=>(+r[4]||0)>0&&(+r[5]||0)/((+r[4])/60)>(RS_CAP[r[3]]||RS_CAP.b);
const rsOk=r=>(+r[4]||0)>=RS_SPD&&(+r[5]||0)>0&&!rsFast(r)&&(r[3]!=='m'||!r[6]||r[7]/r[6]>=.6)&&!rsHid(r[2]);
const rsCpm=a=>{const s=a.reduce((p,r)=>p+(+r[4]||0),0);return s>=RS_MIN?Math.round(a.reduce((p,r)=>p+(+r[5]||0),0)/(s/60)):0};
const rsSum=(a,i)=>a.reduce((p,r)=>p+(+r[i]||0),0);
const rsSince=n=>{const d=today();d.setDate(d.getDate()-n+1);return key(d)};
// Progress tab card. Hidden until you've read in the app's reader.
function speedCard(){const c=$('rsCard');if(!c)return;const all=st.rs||[];c.hidden=!all.length;if(!all.length)return;
  const r30=all.filter(r=>r[1]>=rsSince(30)),sp=rsCpm(r30.filter(rsOk)),spAll=rsCpm(all.filter(rsOk)),n=v=>v?Math.round(v).toLocaleString():'–';
  $('rsFigs').innerHTML=[[n(sp),'Characters per minute, last 30 days'],[n(rsSum(r30,5)),'Characters read, last 30 days'],[n(rsSum(r30,6)),'Pages read, last 30 days'],[n(spAll),'Characters per minute, all time']]
    .map(([b,s])=>`<div class="fig1"><b>${b}</b><span>${s}</span></div>`).join('');
  const by=new Map();all.forEach(r=>{const t=r[2]||'Untitled';if(!by.has(t))by.set(t,[]);by.get(t).push(r)});
  const srt=[...by.entries()].sort((a,b)=>{const la=a[1].reduce((p,r)=>r[1]>p?r[1]:p,''),lb=b[1].reduce((p,r)=>r[1]>p?r[1]:p,'');return la<lb?1:la>lb?-1:0}),ts=srt.slice(0,8).concat(srt.slice(8).filter(([t])=>rsHid(t)));
  rsSetDraw(srt);$('rsTSum').textContent=`By title (${ts.length})`;$('rsTitles').innerHTML=ts.map(([t,a])=>{const s=rsCpm(a.filter(rsOk)),pg=rsSum(a,6);
    const h=rsHid(t);return `<div class="rsrow"><b>${esc(t)}</b><span class="mute small">${h?'Left out of speed · ':s?s.toLocaleString()+' per minute · ':''}${rsSum(a,5).toLocaleString()} characters${pg?' · '+pg.toLocaleString()+' pages':''} · ${hm(rsSum(a,4)/60)}</span></div>`}).join('')}
// Leave a title out of reading speed, or count it again, from Settings > Reading speed or the title's ⋯ menu on the Titles tab. Synced with the sheet's Profile tab.
function rsSetDraw(srt){const box=$('rsSetList'),sec=$('rsSet');if(!box)return;sec.hidden=!srt.length;
  const ts=srt.slice(0,12).concat(srt.slice(12).filter(([t])=>rsHid(t)));
  box.innerHTML=ts.map(([t])=>`<label class="chkrow"><input type="checkbox" data-rsc="${esc(t)}"${rsHid(t)?'':' checked'}><span>${esc(t)}</span></label>`).join('')}
document.addEventListener('change',e=>{const c=e.target.closest('[data-rsc]');if(c&&c.checked===rsHid(c.dataset.rsc))rsToggle(c.dataset.rsc)});
const rsHas=t=>(st.rs||[]).some(r=>(r[2]||'Untitled')===t);
function rsToggle(t){const h=new Set(st.rsHide||[]);h.has(t)?h.delete(t):h.add(t);st.rsHide=[...h];save();refresh();banner(h.has(t)?`${t} is left out of your reading speed.`:`${t} counts in your reading speed again.`)}
const rsOpt=t=>rsHid(t)?'<button data-o="rs">Count in reading speed<small>Its sessions count toward characters per minute again</small></button>':'<button data-o="rs">Leave out of reading speed<small>For a title with little text, or one you skimmed. Characters and time still count.</small></button>';
// Filter for the two reading charts: everything, books, manga, or one title.
function rsSelFill(){const s=$('rsSel');if(!s)return;const keep=s.value,by=new Map();(st.rs||[]).forEach(r=>{const t=r[2]||'Untitled';if(!by.has(t)||by.get(t)<r[1])by.set(t,r[1])});
  const opts=[['','All reading'],['b','Books'],['m','Manga'],...[...by.entries()].sort((a,b)=>a[1]<b[1]?1:-1).map(([t])=>['t:'+t,t])];
  s.textContent='';for(const [v,t] of opts){const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o)}s.value=opts.some(o=>o[0]===keep)?keep:''}
function drawSpeed(sv,W,H){const cc=CC(),narrow=W<520,L=narrow?34:44,R=8,T=10,B=26,iw=W-L-R,ih=H-T-B;let g='',k=[],cap='';
  const axis=(max,fmt)=>{let o='';const s2=niceStep(max);for(let v=0;v<=max+1e-9;v+=s2){const y=T+ih-v/max*ih;o+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="${cc.grid}"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="11" fill="${cc.lab}">${fmt(v)}</text>`}return o};
  const lab=(x,t)=>`<text x="${x}" y="${H-8}" text-anchor="middle" font-size="11" fill="${cc.lab}">${t}</text>`,short=v=>v>=1e6?(v/1e6).toFixed(1)+'M':v>=1e4?Math.round(v/1e3)+'k':Math.round(v).toLocaleString();
  rsSelFill();const f=$('rsSel')?$('rsSel').value:'',pick=r=>!f||(f.startsWith('t:')?(r[2]||'Untitled')===f.slice(2):r[3]===f);
  const rows=(st.rs||[]).filter(pick).sort((a,b)=>a[1]<b[1]?-1:a[1]>b[1]?1:0),done=()=>{sv.innerHTML=g;$('key').innerHTML=k.map(x=>`<span><i style="background:${x[0]}"></i>${x[1]}</span>`).join('');$('cap').textContent=cap};
  const fd=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  if(chart==='speed'){const ok=rows.filter(rsOk);
    if(!ok.length){cap='Read a book or manga in the app’s reader for a minute or more, and your characters per minute show up here.';return done()}
    const d0=parse(ok[0][1]),t=today(),span=Math.max(7,Math.round((t-d0)/864e5)),X=d=>L+Math.min(1,Math.max(0,(d-d0)/864e5/span))*iw;
    const cs=ok.map(r=>(+r[5])/((+r[4])/60)),max=Math.max(50,...cs)*1.12;g+=axis(max,v=>Math.round(v).toLocaleString());
    // Months along the bottom, or weeks when there's under two months.
    if(span<60){for(let i=0;i<=span;i+=Math.max(7,Math.ceil(span/(narrow?4:7)/7)*7)){const d=new Date(d0);d.setDate(d.getDate()+i);g+=lab(X(d),fd(d))}}
    else{const nm=Math.ceil(span/30.4),stp=Math.max(1,Math.ceil(nm/(narrow?4:8)));for(let m=1;m<=nm;m+=stp){const d=new Date(d0.getFullYear(),d0.getMonth()+m,1);if(d<=t)g+=lab(X(d),d.toLocaleDateString('en-US',{month:'short',year:'2-digit'}))}}
    // The line is the 30-day average up to each day you read: all characters over all logged minutes, so long sessions count more than short ones.
    const days=[...new Set(ok.map(r=>r[1]))],line=days.map(dk=>{const d=parse(dk),from=new Date(d);from.setDate(from.getDate()-29);const a=ok.filter(r=>r[1]<=dk&&r[1]>=key(from));return[X(d),rsCpm(a)]});
    if(line.length>1)g+=`<polyline fill="none" stroke="${cc.avg}" stroke-width="2.5" points="${line.map(([x,v])=>x.toFixed(1)+','+(T+ih-v/max*ih).toFixed(1)).join(' ')}"/>`;
    ok.forEach((r,i)=>{const d=parse(r[1]);g+=`<circle cx="${X(d).toFixed(1)}" cy="${(T+ih-cs[i]/max*ih).toFixed(1)}" r="${narrow?3:4}" fill="${RS_COL[r[3]]||RS_COL.b}" opacity=".85"><title>${fd(d)} · ${esc(r[2]||'Untitled')}: ${Math.round(cs[i]).toLocaleString()} per minute, ${(+r[5]).toLocaleString()} characters in ${hm(r[4]/60)}</title></circle>`});
    k=[[RS_COL.b,'Book session'],[RS_COL.m,'Manga session'],[cc.avg,'30-day average']];
    const a=rsCpm(ok.filter(r=>r[1]>=rsSince(30))),b=rsCpm(ok.filter(r=>r[1]<rsSince(30)&&r[1]>=rsSince(60))),all=rsCpm(ok);
    cap=(a?`Last 30 days: ${a.toLocaleString()} characters per minute`+(b?(a>b?`, up from ${b.toLocaleString()}`:a<b?`, down from ${b.toLocaleString()}`:', same as')+' the 30 days before':'')+'. ':'')+`All time: ${all.toLocaleString()} per minute over ${ok.length} session${ok.length===1?'':'s'}.`;
    const out=rows.length-ok.length;if(out)cap+=` ${out.toLocaleString()} session${out===1?' is':'s are'} left out of speed: under 5 minutes, no text, faster than ${RS_CAP.m} per minute for manga or ${RS_CAP.b} for books, or a title you left out. Their characters still count.`;return done()}
  // Characters by month, books and manga stacked. Every session counts here, even short ones.
  if(!rows.length){cap='Read a book or manga in the app’s reader, and the characters you read each month show up here.';return done()}
  const by=new Map(),s0=parse(rows[0][1]),t=today();for(let d=new Date(s0.getFullYear(),s0.getMonth(),1);d<=t;d.setMonth(d.getMonth()+1))by.set(d.getFullYear()+'-'+d.getMonth(),{d:new Date(d),b:0,m:0,pg:0});
  rows.forEach(r=>{const d=parse(r[1]),x=by.get(d.getFullYear()+'-'+d.getMonth());if(x){x[r[3]==='m'?'m':'b']+=+r[5]||0;x.pg+=+r[6]||0}});
  const ms=[...by.values()].slice(-24),n=ms.length,bw=iw/n,max=Math.max(1000,...ms.map(m=>m.b+m.m))*1.1,every=Math.ceil(n/(narrow?6:12));g+=axis(max,short);
  ms.forEach((m,i)=>{const x=L+i*bw+bw*.15,w=Math.max(1,Math.min(60,bw*.7)),nm=m.d.toLocaleDateString('en-US',{month:'short',year:'numeric'});let y=T+ih;
    [['b',m.b],['m',m.m]].forEach(([c,v])=>{const hh=v/max*ih;y-=hh;if(hh>0)g+=`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${RS_COL[c]}"><title>${nm}: ${v.toLocaleString()} characters in ${c==='m'?'manga':'books'}${m.pg?', '+m.pg.toLocaleString()+' pages in all':''}</title></rect>`});
    if(i%every===0)g+=lab(x+w/2,m.d.toLocaleDateString('en-US',{month:'short'})+(m.d.getMonth()===0||i===0?" '"+String(m.d.getFullYear()).slice(2):''))});
  const last=ms[n-1];k=[[RS_COL.b,'Books'],[RS_COL.m,'Manga']];
  cap=`This month so far: ${(last.b+last.m).toLocaleString()} characters and ${last.pg.toLocaleString()} pages. Manga pages are pages you had on screen. Book pages are screens of text, so they change with text size.`;done()}
// Book sessions saved in this browser before reading speed synced, added once.
async function rsBackfill(){try{const ms=await rMetaAll();let n=0;for(const m of ms){if(m.rsMig)continue;(m.ses||[]).forEach((s,i)=>{const id='o'+fpHash(m.id)+'-'+i;
      if(s&&s[1]>=RS_MIN&&!(st.rs||[]).some(r=>r[0]===id)){(st.rs=st.rs||[]).push([id,s[0],String(m.link||m.title||m.name||'').slice(0,120),'b',Math.round(s[1]),Math.max(0,s[2]||0),0,0]);n++}});
    m.rsMig=1;await rMetaPut(m).catch(()=>{})}if(n)refresh()}catch(e){}}
if($('rsSel'))$('rsSel').onchange=()=>draw();
setTimeout(rsBackfill,2000);

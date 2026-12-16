// ---------- sessions (Stats > History) ----------
// Each sitting is kept as a session: [id, date, start ms, cat, minutes, title, source, background, end ms, linked title].
// cat is 0 SRS and Grammar, 1 Listening, 2 Reading (the order of a Days row). A session's minutes are also in its day's
// totals, so changing or deleting a session here changes the day too. Start is 0 when the time of day isn't known
// (time typed in for an earlier day). Imported time, and time from before sessions were kept, has no session.
// Linked title: the Titles tab item the minutes counted toward (its x.min), so moving or deleting the time moves it there too.
const SS_GAP=5*60000,SS_CAT=['SRS and Grammar','Listening','Reading'];
function ssId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function dayRow(d){let r=st.days.find(z=>z[0]===d);if(!r){r=[d,0,0,0,0,0];st.days.push(r)}return r}
// The session part only: adds m minutes to a matching session that ended in the last 5 minutes, or starts a new one.
// o: {d, t title, src source, bg, link, id (a session id from the extension), start, end}
function ssNote(cat,m,o){o=o||{};m=Math.round(m);if(!(m>0))return null;const a=st.ss=st.ss||[],now=Date.now(),d=o.d||key(today()),t=String(o.t||'').slice(0,160),src=String(o.src||'').slice(0,60);
  let s=o.id?a.find(x=>x[0]===o.id):null;
  if(!s&&!o.id&&!o.past)for(let i=a.length-1;i>=0&&i>=a.length-40;i--){const x=a[i];if(x[1]===d&&x[3]===cat&&x[5]===t&&x[6]===src&&!!x[7]===!!o.bg&&(x[9]||'')===(o.link||'')&&x[8]&&now-x[8]<=SS_GAP){s=x;break}}
  if(s){s[4]+=m;if(o.end||!o.past)s[8]=Math.max(s[8]||0,o.end||now);if(o.start&&(!s[2]||o.start<s[2]))s[2]=o.start;return s}
  const end=o.past?0:(o.end||now),start=o.past?0:(o.start||end-m*60000);
  s=[o.id||ssId(),d,start,cat,m,t,src,o.bg?1:0,end,o.link||''];a.push(s);return s}
// Adds time to a day and to a session, and to a linked title. This is how players, readers, reviews and the extension log time.
function ssLog(cat,m,o){o=o||{};m=Math.round(m);if(!(m>0))return null;const d=o.d||key(today()),r=dayRow(d);r[cat+1]=(+r[cat+1]||0)+m;
  let link=o.link||'';if(link){const x=st.bc.find(b=>b.t===link&&!b.st);if(x){x.min=(x.min||0)+m;tlAdd(d,x.t,m)}else link=''}
  const s=ssNote(cat,m,Object.assign({},o,{d,link}));try{if($('date').value===d)fill()}catch(e){}return s}
// The day's totals went down by hand: take the time off that day's latest sessions of that kind.
function ssTrim(d,cat,amt){const a=st.ss||[];for(let i=a.length-1;i>=0&&amt>0;i--){const x=a[i];if(x[1]!==d||x[3]!==cat)continue;const t=Math.min(amt,x[4]);x[4]-=t;amt-=t}
  st.ss=a.filter(x=>x[4]>0)}
// The next save of the Log time form came from the Today timer, so its session gets the timer's start time.
let ssNext=null;
function ssForm(d,was,now,title){const o=ssNext&&ssNext.d===d?ssNext:null;ssNext=null;
  for(let c=0;c<3;c++){const dl=(now[c]||0)-(was[c]||0);if(dl>0)ssNote(c,dl,{d,t:title||'',link:title||'',src:o?'Timer':'By hand',past:!o&&d!==key(today()),start:o&&o.start});else if(dl<0)ssTrim(d,c,-dl)}}

// Changes one session and keeps its day and linked title in step.
function ssEdit(id,ch){const a=st.ss||[],i=a.findIndex(x=>x[0]===id);if(i<0)return;const s=a[i],d=s[1],r=dayRow(d);
  r[s[3]+1]=Math.max(0,(+r[s[3]+1]||0)-s[4]);ssUnlink(s);
  if(ch.del){a.splice(i,1);return}
  if(ch.cat!=null)s[3]=ch.cat;if(ch.m!=null)s[4]=Math.max(1,Math.round(ch.m));if(ch.t!=null){s[5]=String(ch.t).slice(0,160);const x=st.bc.find(b=>b.t===s[5]&&!b.st);s[9]=x?x.t:s[9]===s[5]?'':s[9]}
  if(ch.bg!=null)s[7]=ch.bg&&s[3]===1?1:0;
  if(ch.m!=null&&s[2]&&s[8])s[8]=s[2]+s[4]*60000;
  r[s[3]+1]=(+r[s[3]+1]||0)+s[4];ssRelink(s)}
function ssUnlink(s){if(!s[9])return;const x=st.bc.find(b=>b.t===s[9]);if(x)x.min=Math.max(0,(x.min||0)-s[4]);
  const tl=st.tl||[];let left=s[4];for(let i=tl.length-1;i>=0&&left>0;i--){const e=tl[i];if(e[0]!==s[1]||e[1]!==s[9])continue;const t=Math.min(left,e[2]);e[2]-=t;left-=t}st.tl=tl.filter(e=>e[2]>0)}
function ssRelink(s){if(!s[9])return;const x=st.bc.find(b=>b.t===s[9]&&!b.st);if(!x){s[9]='';return}x.min=(x.min||0)+s[4];tlAdd(s[1],x.t,s[4])}
// Joins a session into the one before it (same day, same kind): pieces of one episode or one book.
function ssJoin(id){const a=st.ss||[],i=a.findIndex(x=>x[0]===id),p=ssPrev(id);if(i<0||!p)return;const s=a[i];
  ssUnlink(s);const r=dayRow(s[1]);r[s[3]+1]=Math.max(0,(+r[s[3]+1]||0)-s[4]);
  p[4]+=s[4];if(s[2]&&(!p[2]||s[2]<p[2]))p[2]=s[2];p[8]=Math.max(p[8]||0,s[8]||0);r[p[3]+1]=(+r[p[3]+1]||0)+s[4];
  if(p[9]){const x=st.bc.find(b=>b.t===p[9]&&!b.st);if(x){x.min=(x.min||0)+s[4];tlAdd(p[1],x.t,s[4])}}
  a.splice(i,1)}
function ssPrev(id){const a=(st.ss||[]).slice().sort(ssOrder),i=a.findIndex(x=>x[0]===id);if(i<1)return null;const s=a[i];
  for(let j=i-1;j>=0;j--){const p=a[j];if(p[1]!==s[1])return null;if(p[3]===s[3])return p}return null}
const ssOrder=(x,y)=>x[1]<y[1]?-1:x[1]>y[1]?1:(x[2]||0)-(y[2]||0)||(x[0]<y[0]?-1:1);
// For the sheet: one row a session, sorted, with plain numbers.
const ssNorm=a=>(a||[]).filter(x=>x&&x[0]&&+x[4]>0).map(x=>[String(x[0]),String(x[1]||''),+x[2]||0,+x[3]||0,+x[4]||0,String(x[5]||''),String(x[6]||''),x[7]?1:0,+x[8]||0,String(x[9]||'')]).sort(ssOrder);

// ----- History -----
let hiFind='',hiDays=21;
function ssLabel(s){return s[5]||SS_CAT[s[3]]}
function ssClock(ms){return ms?new Date(ms).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):''}
function dur(m){m=Math.round(m||0);const h=Math.floor(m/60),r=m%60;return h?(r?`${h}h ${r}m`:`${h}h`):`${r}m`}
function histDraw(){const box=$('hiList');if(!box)return;const f=hiFind.trim().toLowerCase(),a=(st.ss||[]).filter(s=>!f||(s[5]+' '+s[6]+' '+SS_CAT[s[3]]).toLowerCase().includes(f)).sort(ssOrder).reverse();
  if(!(st.ss||[]).length){box.innerHTML='<div class="pempty"><b>Your sessions show up here</b><span>Each time you use the timer, a player, a reader, your reviews or the Netflix and YouTube extension, the session is kept here with its time and title. You can fix or delete any of them.</span></div>';$('hiMore').hidden=true;return}
  if(!a.length){box.innerHTML='<p class="mute">No sessions match.</p>';$('hiMore').hidden=true;return}
  const byDay=new Map();a.forEach(s=>{if(!byDay.has(s[1]))byDay.set(s[1],[]);byDay.get(s[1]).push(s)});
  const days=[...byDay.keys()],shown=days.slice(0,hiDays),tk=key(today()),yk=key(new Date(today().getTime()-864e5));
  box.innerHTML=shown.map(d=>{const L=byDay.get(d),sum=L.reduce((p,s)=>p+s[4],0),dn=d===tk?'Today':d===yk?'Yesterday':parse(d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
    return `<div class="hiday"><div class="hidh"><b>${dn}</b><span class="mute">${dur(sum)}</span></div>${L.map(s=>`<button type="button" class="hirow" data-ss="${esc(s[0])}"><span class="hit">${esc(ssClock(s[2]))}</span><span class="hin"><b>${esc(ssLabel(s))}</b><small>${esc([s[6],s[5]?SS_CAT[s[3]]:'',s[7]?'background':''].filter(Boolean).join(' · '))}</small></span><span class="hid">${dur(s[4])}</span></button>`).join('')}</div>`}).join('');
  $('hiMore').hidden=days.length<=hiDays}
function histOpen(id){const s=(st.ss||[]).find(x=>x[0]===id);if(!s)return;const p=ssPrev(id);let cat=s[3];
  const when=parse(s[1]).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+(s[2]?', '+ssClock(s[2])+(s[8]?' to '+ssClock(s[8]):''):'');
  const sh=lsheet(`<h3>${esc(ssLabel(s))}<button type="button" data-close aria-label="Close">✕</button></h3>
    <p class="mute small" style="margin:-6px 0 12px">${esc(when)}${s[6]?' · '+esc(s[6]):''}</p>
    <div class="lseg hiseg" role="group" aria-label="What it was">${[1,2,0].map(c=>`<button type="button" data-cat="${c}" aria-selected="${c===cat}">${c===0?'SRS':SS_CAT[c]}</button>`).join('')}</div>
    <label class="hif">Minutes<input id="hiM" inputmode="numeric" value="${s[4]}"></label>
    <label class="hif">Title<input id="hiT" value="${esc(s[5])}" placeholder="${esc(SS_CAT[s[3]])}" list="hiTl" autocomplete="off"></label>
    <datalist id="hiTl">${st.bc.filter(b=>!b.st).map(b=>`<option value="${esc(b.t)}">`).join('')}</datalist>
    <label class="chkrow" id="hiBgRow"${cat===1?'':' hidden'}><input type="checkbox" id="hiBg"${s[7]?' checked':''}><span>Background listening (another tab was in front)</span></label>
    <p class="mute small" id="hiNote" style="margin:6px 0 0">${s[9]?'This time also counts toward '+esc(s[9])+' on the Titles tab.':''}</p>
    <div class="obnav"><button type="button" class="prim" data-act="save">Save</button>${p?'<button type="button" data-act="join">Join with the one before</button>':''}</div>
    <button type="button" class="textbtn" data-act="del">Delete this session</button>`,(e,close)=>{
      const c=e.target.closest('[data-cat]');if(c){cat=+c.dataset.cat;sh.el.querySelectorAll('.hiseg button').forEach(b=>b.setAttribute('aria-selected',b===c));sh.el.querySelector('#hiBgRow').hidden=cat!==1;return}
      const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act;
      if(act==='save'){const m=toMin(sh.el.querySelector('#hiM').value);if(!(m>0)||m>1440){sh.el.querySelector('#hiM').classList.add('bad');return}
        ssEdit(id,{cat,m,t:sh.el.querySelector('#hiT').value.trim(),bg:sh.el.querySelector('#hiBg').checked});close();refresh();histDraw();banner('Session saved.')}
      else if(act==='join'){ssJoin(id);close();refresh();histDraw();banner('Joined with the session before it.')}
      else if(act==='del'){if(b.dataset.sure){ssEdit(id,{del:1});close();refresh();histDraw();banner(`Deleted. ${dur(s[4])} came off ${parse(s[1]).toLocaleDateString('en-US',{month:'short',day:'numeric'})}.`)}else{b.dataset.sure='1';b.textContent=`Delete, and take ${dur(s[4])} off that day`}}})}
$('hiList').onclick=e=>{const b=e.target.closest('[data-ss]');if(b)histOpen(b.dataset.ss)};
$('hiFind').oninput=()=>{hiFind=$('hiFind').value;hiDays=21;histDraw()};
$('hiMore').onclick=()=>{hiDays+=30;histDraw()};
// Opens History searched for one title (from the Sources list).
function histFor(t){hiFind=t;$('hiFind').value=t;hiDays=21;show('hist')}

// ---------- more imports: spreadsheet, AniList, MyAnimeList, WaniKani, JPDB, Anki ----------
document.querySelectorAll('.srcs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.srcs button').forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('.ipan').forEach(p=>p.hidden=p.dataset.src!==b.dataset.src)});
const ymd=(y,m,d)=>{if(!(m>=1&&m<=12&&d>=1&&d<=31&&y>=1980&&y<=2100))return null;const x=new Date(y,m-1,d);return x.getMonth()===m-1?key(x):null};
const fmtD=d=>parse(d).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const nf=n=>Math.round(n).toLocaleString();
const say=(id,t,bad)=>{const e=$(id);if(!e)return;e.textContent=t;e.classList.toggle('err',!!bad)};
// rows: [[date,[srs,lis,read]]] in minutes; null means that column wasn't in the source
function mergeDays(rows,rep){const m=new Map(st.days.map(r=>[r[0],r]));let added=0,changed=0;
  rows.forEach(([d,v])=>{v=v.map(x=>x==null?null:Math.round(x));if(!v.some(x=>x>0))return;let r=m.get(d);
    if(!r){r=[d,0,0,0,0,0];v.forEach((x,i)=>{if(x>0)r[i+1]=x});st.days.push(r);m.set(d,r);added++;return}
    let hit=false;v.forEach((x,i)=>{if(!(x>0))return;if((rep||!r[i+1])&&r[i+1]!==x){r[i+1]=x;hit=true}});if(hit)changed++});
  return{added,changed}}
// What mergeDays would do, without changing anything, so previews show what will change
function mergeDry(rows,rep){const m=new Map(st.days.map(r=>[r[0],r]));let days=0,mins=0,kept=0;
  rows.forEach(([d,v])=>{v=v.map(x=>x==null?null:Math.round(x));if(!v.some(x=>x>0))return;const r=m.get(d);let hit=false,held=false;
    v.forEach((x,i)=>{if(!(x>0))return;const old=r?r[i+1]:0;if((rep||!old)&&old!==x){mins+=x-old;hit=true}else if(old&&old!==x)held=true});if(hit)days++;else if(held)kept++});
  return{days,mins,kept}}
function netMsg(rows,rep){const r=mergeDry(rows,rep),h=Math.abs(r.mins)/60,dd=n=>n+(n===1?' day':' days');
  if(!r.days)return rep?'Nothing would change.':`Nothing new to add. All of those days already have time logged${r.kept?'':' that matches'}.`;
  if(rep)return`This will update ${dd(r.days)}, ${r.mins>=0?'adding':'removing'} ${h.toFixed(1)} hours overall.`;
  return`This will add ${h.toFixed(1)} hours on ${dd(r.days)}.`+(r.kept?` ${dd(r.kept)} already ${r.kept===1?'has':'have'} time logged and ${r.kept===1?'stays':'stay'} as ${r.kept===1?'it is':'they are'}.`:'')}
// cumulative weekly points from the dates each item became known, for the pace estimate
function cumHist(dates,final){dates=dates.filter(Boolean).sort();if(!dates.length)return null;const per={};dates.forEach(d=>per[d]=(per[d]||0)+1);
  const pts=[],end=today();let cum=0;for(let d=parse(dates[0]),n=0;d<=end;d.setDate(d.getDate()+1),n++){cum+=per[key(d)]||0;if(n%7===0)pts.push([key(d),cum])}
  if(pts.length&&pts[pts.length-1][0]===key(end))pts.pop();pts.push([key(end),final]);return pts}
function setCounts(w,k,wh,kh){if(w!=null){st.words=w;st.wH=wh||snap(st.wH,w)}if(k!=null){st.kanji=k;st.kH=kh||snap(st.kH,k)}}
function doneMsg(r){return`${r.added} new ${r.added===1?'day':'days'} added, ${r.changed} ${r.changed===1?'day':'days'} updated`}

// ----- spreadsheet / CSV -----
function parseCSV(t){t=t.replace(/^﻿/,'');const f0=t.split(/\r?\n/,1)[0],cnt=c=>f0.split(c).length;const sep=cnt('\t')>cnt(',')?'\t':cnt(';')>cnt(',')?';':',';
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===sep){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=c}
  if(f||row.length){row.push(f);rows.push(row)}return rows.filter(r=>r.some(x=>x.trim()))}
function csvDate(s,dm){s=String(s||'').trim().replace(/^'/,'');let m;
  if(m=s.match(/^(\d{4})[-\/.年](\d{1,2})[-\/.月](\d{1,2})/))return ymd(+m[1],+m[2],+m[3]);
  if(m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})\b/)){let a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;return dm?ymd(y,b,a):ymd(y,a,b)}
  if(/^\d{5}(\.\d+)?$/.test(s)){const d=new Date(Date.UTC(1899,11,30)+Math.floor(+s)*864e5);return ymd(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate())}
  if(/[a-z]{3}/i.test(s)){const d=new Date(s);if(!isNaN(d))return ymd(d.getFullYear(),d.getMonth()+1,d.getDate())}return null}
function csvMin(s,hrs){s=String(s??'').trim().toLowerCase().replace(/^'/,'');if(!s||s==='-')return 0;let m;
  if(m=s.match(/^(\d+):(\d{1,2}):(\d{1,2})$/))return +m[1]*60+ +m[2]+ +m[3]/60;
  if(m=s.match(/^(\d+):(\d{1,2})$/))return +m[1]*60+ +m[2];
  if(/^\d+([.,]\d+)?$/.test(s)){const n=+s.replace(',','.');return hrs?n*60:n}
  if(m=s.match(/^(?:(\d+(?:[.,]\d+)?)\s*h(?:ours?|rs?)?)?\s*(?:(\d+(?:[.,]\d+)?)\s*m(?:in(?:utes?|s)?)?)?$/))if(m[1]||m[2])return(m[1]?+m[1].replace(',','.')*60:0)+(m[2]?+m[2].replace(',','.'):0);
  return NaN}
let csv=null;
$('csvFile').onchange=async()=>{const f=$('csvFile').files[0];$('csvTabs').hidden=true;if(!f)return;csvReset('Reading file…');
  try{csvLoad(parseCSV(await f.text()))}catch(e){csv=null;$('csvOpts').hidden=true;say('csvPrev',"Couldn't read that file. Save it as a .csv (comma-separated) file and try again.",true)}};
function csvReset(t){csv=null;$('csvOpts').hidden=true;say('csvStatus','');say('csvPrev',t||'')}
function csvLoad(rows){rows=rows.map(r=>r.map(c=>c==null?'':String(c))).filter(r=>r.some(x=>x.trim()));
  {if(rows.length<1)throw 0;const w=Math.max(...rows.map(r=>r.length));
    const head=!rows[0].some(c=>csvDate(c,false));const names=head?rows[0].map((c,i)=>c.trim()||'Column '+(i+1)):Array.from({length:w},(_,i)=>'Column '+String.fromCharCode(65+i%26));
    while(names.length<w)names.push('Column '+(names.length+1));const body=head?rows.slice(1):rows;if(!body.length)throw 0;
    const share=i=>body.filter(r=>csvDate(r[i],false)||csvDate(r[i],true)).length/body.length;
    const find=re=>names.findIndex(n=>re.test(n));
    let di=find(/date|day|日付|日/i);if(di<0||share(di)<.5){di=-1;let b=0;names.forEach((_,i)=>{const s=share(i);if(s>b){b=s;di=i}});if(b<.5)di=-1}
    const pick=(re)=>{const i=find(re);return i===di?-1:i};
    const g=[di,pick(/srs|anki|jiten|jpdb|review|grammar|flash|wanikani|genki|textbook|study|勉強/i),pick(/listen|watch|anime|audio|podcast|movie|film|drama|tv|聞|聴/i),pick(/read|manga|novel|book|game|\bvn\b|読/i)];
    const opt=(sel,allowNone)=>(allowNone?'<option value="-1">Not in this file</option>':'')+names.map((n,i)=>`<option value="${i}"${i===sel?' selected':''}>${esc(n)}</option>`).join('');
    $('csvD').innerHTML=opt(di<0?0:di,false);['csvS','csvL','csvR'].forEach((id,k)=>$(id).innerHTML=opt(g[k+1],true));
    const nums=[];g.slice(1).forEach(i=>{if(i>=0)body.forEach(r=>{const v=String(r[i]||'').trim();if(/^\d+([.,]\d+)?$/.test(v))nums.push(+v.replace(',','.'))})});
    $('csvU').value=nums.length&&nums.every(n=>n<=16)&&nums.some(n=>n%1)?'h':'m';
    const slash=body.map(r=>String(r[di<0?0:di]||'').match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.]/)).filter(Boolean);
    $('csvO').value=slash.some(m=>+m[1]>12)&&!slash.some(m=>+m[2]>12)?'dm':'md';
    csv={body};$('csvMap').open=di<0||g.slice(1).every(i=>i<0);say('csvPrev','');$('csvOpts').hidden=false;csvSum()}}
// ----- pick a Google Sheet (Google Picker; the drive.file permission covers only the sheet picked) -----
const PICK_KEY='AIzaSyCCXt6Xjm0HlYOPYdyxxlqJsWhN9GiFn2Y',PICK_APP='913414363085';let pickerP=null,pickId=null;
function loadPicker(){if(pickerP)return pickerP;pickerP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://apis.google.com/js/api.js';
  s.onload=()=>window.gapi.load('picker',{callback:res,onerror:()=>{pickerP=null;rej(new Error('load'))}});s.onerror=()=>{pickerP=null;rej(new Error('load'))};document.head.append(s)});return pickerP}
const SH='https://sheets.googleapis.com/v4/spreadsheets/';
async function csvReadTab(title){csvReset('Reading '+title+'…');
  try{const r=await api(SH+pickId+'/values/'+encodeURIComponent("'"+title.replace(/'/g,"''")+"'")+'?valueRenderOption=FORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING');csvLoad(r.values||[])}
  catch(e){say('csvPrev',e&&e.auth?'Your Google sign-in expired. Choose the sheet again.':"Couldn't read that tab. It needs a date column and at least one time column.",true)}}
$('csvTab').onchange=()=>csvReadTab($('csvTab').value);
$('csvPick').onclick=async()=>{$('csvFile').value='';
  if(!everSigned()){say('csvPrev','Sign in with Google at the top of this panel first, then choose your sheet.',true);return}
  try{if(!tokenOk())await requestToken(false);await loadPicker();const P=window.google.picker;
    new P.PickerBuilder().addView(new P.DocsView(P.ViewId.SPREADSHEETS).setMode(P.DocsViewMode.LIST)).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Choose your tracker')
      .setCallback(async d=>{if(d[P.Response.ACTION]!==P.Action.PICKED)return;const doc=d[P.Response.DOCUMENTS][0];pickId=doc[P.Document.ID];csvReset('Opening '+doc[P.Document.NAME]+'…');
        try{const m=await api(SH+pickId+'?fields=sheets.properties(title,index)');const tabs=(m.sheets||[]).map(x=>x.properties.title);
          $('csvTab').innerHTML=tabs.map(t=>`<option>${esc(t)}</option>`).join('');$('csvTabs').hidden=tabs.length<2;
          const guess=tabs.find(t=>/log|track|daily|day|記録/i.test(t))||tabs[0];$('csvTab').value=guess;await csvReadTab(guess)}
        catch(e){say('csvPrev',"Couldn't open that sheet. Try choosing it again.",true)}}).build().setVisible(true)}
  catch(e){say('csvPrev',e&&e.message==='load'?"Google's file picker didn't load. Check your connection and try again.":"Couldn't connect to Google. Try again.",true)}};
function csvRows(){if(!csv)return null;const di=+$('csvD').value,cols=['csvS','csvL','csvR'].map(id=>+$(id).value),hrs=$('csvU').value==='h',dm=$('csvO').value==='dm';
  const agg=new Map();let bad=0,badT=0;
  csv.body.forEach(r=>{const d=csvDate(r[di],dm);if(!d){if(String(r[di]||'').trim())bad++;return}if(d>key(today()))return;
    const v=cols.map(i=>{if(i<0)return null;const m=csvMin(r[i],hrs);if(isNaN(m)){badT++;return 0}return m});
    const a=agg.get(d)||[null,null,null];v.forEach((x,k)=>{if(x!=null)a[k]=(a[k]||0)+x});agg.set(d,a)});
  return{rows:[...agg.entries()].sort((a,b)=>a[0]<b[0]?-1:1),bad,badT,cols}}
function csvSum(){const r=csvRows();if(!r)return;const{rows,bad,badT,cols}=r;
  const live0=rows.filter(([,v])=>v.some(x=>x>0)),cell=(x)=>x==null?'<td class="na">·</td>':`<td>${hm(x)}</td>`;
  $('csvTbl').innerHTML=live0.length?`<table><thead><tr><th>Date</th><th>SRS</th><th>Listening</th><th>Reading</th></tr></thead><tbody>${live0.slice(-4).map(([d,v])=>`<tr><td>${fmtD(d)}</td>${v.map(cell).join('')}</tr>`).join('')}</tbody></table><p class="mute small" style="margin:-4px 0 0">Your ${Math.min(4,live0.length)} most recent days, as they'll be imported. A dot means that column isn't in the file.</p>`:'';
  if(cols.every(i=>i<0)){say('csvSum','Choose at least one time column under "Change which columns are used".',true);$('csvMap').open=true;$('csvGo').disabled=true;return}
  const live=rows.filter(([,v])=>v.some(x=>x>0));if(!live.length){say('csvSum','No time found in those columns. Check the column choices and whether numbers are minutes or hours.',true);$('csvGo').disabled=true;return}
  const t=k=>rows.reduce((p,[,v])=>p+(v[k]||0),0)/60;const parts=[['SRS and Grammar',0],['Listening',1],['Reading',2]].filter(([,k])=>cols[k]>=0).map(([n,k])=>`${n} ${t(k).toFixed(1)} h`);
  say('csvSum',`${live.length} days from ${fmtD(live[0][0])} to ${fmtD(live[live.length-1][0])}. ${parts.join(', ')}.`+(bad?` ${bad} rows had a date it couldn't read and will be skipped.`:'')+(badT?` ${badT} time cells couldn't be read and count as 0.`:'')+' '+netMsg(rows,$('csvRep').checked));$('csvGo').disabled=false}
['csvD','csvS','csvL','csvR','csvU','csvO','csvRep'].forEach(id=>$(id).onchange=csvSum);
$('csvGo').onclick=()=>{const r=csvRows();if(!r)return;const res=mergeDays(r.rows,$('csvRep').checked);refresh();say('csvStatus','Done: '+doneMsg(res)+'.');confetti($('csvGo').getBoundingClientRect(),40,1)};

// ----- titles from AniList / MyAnimeList -----
const norm=s=>String(s||'').toLowerCase().normalize('NFKC').replace(/[\s\-_:・!?.,'"“”「」『』（）()〜~]/g,'');
function titleList(box,src,items,note){const have=new Set([...st.finished.map(f=>norm(f[2])),...st.bc.map(b=>norm(b.t))]);
  items.forEach(x=>{if(x.vols){x.vols.forEach(v=>v.dup=v.names.some(n=>n&&have.has(norm(n))));x.dup=x.vols.every(v=>v.dup)}else x.dup=x.names.some(n=>n&&have.has(norm(n)))});
  const done=items.filter(x=>x.st==='done').sort((a,b)=>(b.d||'')<(a.d||'')?-1:1),cur=items.filter(x=>x.st==='cur'&&x.v>0),skip=items.filter(x=>x.st==='cur'&&!(x.v>0));
  if(!done.length&&!cur.length){box.innerHTML=`<p class="mute">No finished or in-progress titles found${note?'. '+note:''}.</p>`;return}
  const flat=items.flatMap(x=>x.vols?x.vols:[x]),idx=new Map();st.finished.forEach(f=>idx.set(norm(f[2]),f));
  const upd=flat.filter(x=>x.dup&&x.m&&x.st==='done'&&Object.keys(x.m).length).map(x=>[x,idx.get(norm(x.t))]).filter(([x,f])=>f&&Object.keys(x.m).some(k=>!(f[3]||{})[k]));
  const from=st.days.length?st.days[0][0]:'';
  const row=(x,i)=>`<label class="chk"><input type="checkbox" data-i="${i}"${x.dup?' disabled':''}><span>${esc(x.t)} <em>${esc(x.y)}${x.st==='done'?(x.d?' · '+fmtD(x.d):' · no finish date'):' · '+x.r+' / '+x.v+' '+unit(x)}${x.dup?' · already in your log':''}</em></span></label>`;
  const all=[...done,...cur];
  box.innerHTML=`<p class="mute small" style="margin-top:12px">Found ${done.length} finished and ${cur.length+skip.length} in progress${note?'. '+note:''}.${skip.length?` ${skip.length} in progress ${skip.length===1?"doesn't":"don't"} have a known length yet, so add ${skip.length===1?'it':'those'} by hand in 作品.`:''}</p>
    ${src==='al'?'<div class="maps"><label>Show titles in<select data-k="lang"><option value="ja">Japanese</option><option value="ro">Romaji</option><option value="en">English</option></select></label></div>':''}
    ${done.length?`<div class="row"><label class="mute small" for="${src}From">Check finished titles from</label><input type="date" id="${src}From" value="${from}"></div><p class="mute small" style="margin:6px 0 0">Older titles are often ones you watched or read in English. Uncheck anything you didn't do in Japanese.</p>`:''}
    <div class="ilist">${done.length?'<h4>Finished</h4>':''}${done.map(x=>row(x,all.indexOf(x))).join('')}${cur.length?'<h4>In progress</h4>':''}${cur.map(x=>row(x,all.indexOf(x))).join('')}</div>
    <p class="mute small" data-k="updmsg" style="margin:10px 0 4px"></p><div class="row"><button type="button" data-k="go">Add checked titles</button><span class="mute small" data-k="st"></span></div>`;
  const boxes=[...box.querySelectorAll('input[data-i]')];
  const check=()=>{const f=box.querySelector('input[type=date]');const v=f?f.value:'';boxes.forEach(c=>{const x=all[+c.dataset.i];if(x.dup)return;c.checked=x.st==='cur'||(!v?true:!!x.d&&x.d>=v)})};
  const label=()=>{const lang=(box.querySelector('[data-k=lang]')||{}).value;boxes.forEach(c=>{const x=all[+c.dataset.i];if(lang)x.t=x.pick(lang);c.nextElementSibling.firstChild.textContent=x.t+' '})};
  const ls=box.querySelector('[data-k=lang]');if(ls){try{ls.value=localStorage.getItem(STORE+'-allang')||'ja'}catch(e){}ls.onchange=()=>{try{localStorage.setItem(STORE+'-allang',ls.value)}catch(e){}label()};label()}
  const df=box.querySelector('input[type=date]');if(df)df.onchange=check;check();
  // Titles already in the log get any missing level, pages, series or cover from the import right away (nothing is overwritten).
  {let n=0;upd.forEach(([x,f])=>{const m=f[3]||{};let ch=false;Object.entries(x.m).forEach(([k,v])=>{if(v&&!m[k]){m[k]=v;ch=true}});if(m.c)delete m.nc;if(ch){f[3]=m;n++}});if(n){refresh();box.querySelector('[data-k=updmsg]').textContent=`Added levels, pages and covers to ${n} ${n===1?'title':'titles'} already in your log.`}}
  box.querySelector('[data-k=go]').onclick=e=>{const pick=boxes.filter(c=>c.checked&&!c.disabled).map(c=>all[+c.dataset.i]);if(!pick.length){box.querySelector('[data-k=st]').textContent='Nothing checked.';return}
    let nf_=0,nc=0;pick.flatMap(x=>x.vols?x.vols.filter(v=>!v.dup):[x]).forEach(x=>{if(x.st==='done'){const m=x.m||{};st.finished.push([x.d||'',x.y,x.t,...(Object.keys(m).length?[m]:[])]);nf_++}else{const m=x.m||{},b={t:x.t,y:x.y,v:x.v,r:Math.min(x.r,x.v)};if(x.u&&x.u!==defU(x.y))b.u=x.u;if(m.c)b.c=m.c;if(m.lv)b.lv=m.lv;if(m.s)b.s=m.s;st.bc.push(b);nc++}x.dup=true});
    pick.forEach(x=>x.dup=true);st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);refresh();
    boxes.forEach(c=>{const x=all[+c.dataset.i];if(x.dup){c.checked=false;c.disabled=true}});
    box.querySelector('[data-k=st]').textContent=`Added ${nf_} finished${nc?` and ${nc} in progress`:''}. They're in 作品.`;confetti(e.target.getBoundingClientRect(),50,1.2)}}
const AQ='query($u:String,$t:MediaType){MediaListCollection(userName:$u,type:$t){lists{entries{status progress progressVolumes completedAt{year month day} media{format episodes volumes countryOfOrigin title{native romaji english} coverImage{large}}}}}}';
async function alFetch(u,t){let r;try{r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query:AQ,variables:{u,t}})})}catch(e){throw new Error('net')}
  const j=await r.json().catch(()=>null);if(r.status===429)throw new Error('rate');
  if(!r.ok||!j||j.errors){const m=(j&&j.errors&&j.errors[0]&&j.errors[0].message)||'';throw new Error(/private/i.test(m)?'private':r.status===404||/not found|invalid/i.test(m)?'nouser':'fail')}
  return(j.data.MediaListCollection&&j.data.MediaListCollection.lists||[]).flatMap(l=>l.entries||[])}
try{$('alUser').value=localStorage.getItem(STORE+'-al')||''}catch(e){}
$('alUser').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('alGet').click()}};
$('alGet').onclick=async()=>{const u=$('alUser').value.trim().replace(/^.*anilist\.co\/user\//i,'').replace(/\/.*$/,'');const box=$('alBox');if(!u){$('alUser').focus();return}
  box.innerHTML='<p class="mute">Getting your lists…</p>';$('alGet').disabled=true;
  try{const [an,ma]=await Promise.all([alFetch(u,'ANIME'),alFetch(u,'MANGA')]);try{localStorage.setItem(STORE+'-al',u)}catch(e){}
    let other=0;const items=[];[[an,'ANIME'],[ma,'MANGA']].forEach(([list,t])=>list.forEach(e=>{const m=e.media||{};const s=e.status==='COMPLETED'||e.status==='REPEATING'?'done':e.status==='CURRENT'?'cur':null;if(!s)return;
      if(m.countryOfOrigin&&m.countryOfOrigin!=='JP'){other++;return}
      const y=t==='ANIME'?'Anime':m.format==='NOVEL'?'Novel':'Manga',c=e.completedAt||{},ti=m.title||{};
      const names=[ti.native,ti.romaji,ti.english].filter(Boolean);
      items.push({names,pick:l=>(l==='en'?ti.english||ti.romaji:l==='ro'?ti.romaji:ti.native||ti.romaji)||names[0],t:ti.native||ti.romaji||names[0],y,st:s,d:c.year?ymd(c.year,c.month||1,c.day||1):null,
        v:y==='Anime'?(m.episodes||0):(m.volumes||0),r:y==='Anime'?(e.progress||0):(e.progressVolumes||0),u:y==='Novel'?'vols':undefined,m:m.coverImage&&m.coverImage.large?{c:m.coverImage.large}:undefined})}));
    titleList(box,'al',items,other?`Left out ${other} that aren't Japanese, like Korean manhwa`:'')}
  catch(e){const m={nouser:"Couldn't find that AniList user. Check the spelling.",private:'That profile is private. On AniList, open Settings → Lists and make your lists public, then try again.',rate:'AniList is busy. Wait a minute and try again.',net:"Couldn't reach AniList. Check your connection."}[e.message]||'Something went wrong getting your lists. Try again in a minute.';
    box.innerHTML=`<p class="err">${m}</p>`}
  $('alGet').disabled=false};
async function readText(f){const b=new Uint8Array(await f.slice(0,2).arrayBuffer());
  if(b[0]===0x1f&&b[1]===0x8b){if(typeof DecompressionStream==='undefined')throw new Error('gz');return await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text()}
  return f.text()}
$('malFile').onchange=async()=>{const fs=[...$('malFile').files],box=$('malBox');if(!fs.length){box.innerHTML='';return}box.innerHTML='<p class="mute">Reading…</p>';
  try{const items=[];let any=false;
    for(const f of fs){const x=new DOMParser().parseFromString(await readText(f),'text/xml');if(x.querySelector('parsererror'))throw new Error('bad');
      x.querySelectorAll('anime,manga').forEach(a=>{any=true;const g=n=>((a.querySelector(n)||{}).textContent||'').trim(),isA=a.tagName==='anime';
        const ms=g('my_status').toLowerCase(),s=ms==='completed'?'done':ms==='watching'||ms==='reading'?'cur':null;if(!s)return;
        const t=g(isA?'series_title':'manga_title');if(!t)return;const fd=g('my_finish_date').match(/^(\d{4})-(\d{2})-(\d{2})/);
        const y=isA?'Anime':/novel/i.test(g('series_type')||g('manga_type'))?'Novel':'Manga';
        items.push({names:[t],t,y,st:s,d:fd&&+fd[1]?ymd(+fd[1],+fd[2]||1,+fd[3]||1):null,u:y==='Novel'?'vols':undefined,v:isA?+g('series_episodes')||0:+g('manga_volumes')||0,r:isA?+g('my_watched_episodes')||0:+g('my_read_volumes')||0})})}
    if(!any)throw new Error('bad');titleList(box,'mal',items,'')}
  catch(e){box.innerHTML=`<p class="err">${e.message==='gz'?'This browser can\'t open .gz files. Unzip it first, then choose the .xml file.':"That doesn't look like a MyAnimeList export. Use the .gz file from the export page."}</p>`}};

// ----- WaniKani -----
const WK='https://api.wanikani.com/v2/';
async function wkGet(u,tok){let r;try{r=await fetch(u.startsWith('http')?u:WK+u,{headers:{Authorization:'Bearer '+tok,'Wanikani-Revision':'20170710'}})}catch(e){throw new Error('net')}
  if(r.status===401)throw new Error('tok');if(r.status===429)throw new Error('rate');if(!r.ok)throw new Error('fail');return r.json()}
async function wkAll(path,tok){const out=[];let u=path;while(u){const j=await wkGet(u,tok);out.push(...(j.data||[]));u=j.pages&&j.pages.next_url}return out}
try{$('wkTok').value=localStorage.getItem(STORE+'-wk')||''}catch(e){}
// After the first update, WaniKani counts refresh by themselves on open (at most every 6 hours). Only the counts the student chose are updated.
const WKC=STORE+'-wkc',wkcGet=()=>{try{return JSON.parse(localStorage.getItem(WKC))}catch(e){return null}},wkcSet=v=>{try{v?localStorage.setItem(WKC,JSON.stringify(v)):localStorage.removeItem(WKC)}catch(e){}};
function wkShow(){const c=wkcGet(),e=$('wkAuto');if(!c||!(c.k||c.w)){e.hidden=true;return}e.hidden=false;
  e.innerHTML=`Your WaniKani ${[c.k&&'kanji',c.w&&'words'].filter(Boolean).join(' and ')} update by themselves when you open the app${c.at?`, last on ${new Date(c.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`:''}. <button type="button" class="textbtn" id="wkStop" style="color:var(--pur)">Stop</button>`;
  $('wkStop').onclick=()=>{wkcSet(null);wkShow()}}
async function wkAuto(){const c=wkcGet();let tok='';try{tok=localStorage.getItem(STORE+'-wk')||''}catch(e){}if(!c||!tok||!(c.k||c.w)||(c.at&&Date.now()-c.at<6*3600e3))return;
  try{const q='&srs_stages=5,6,7,8,9&hidden=false',n=async t=>(await wkGet('assignments?subject_types='+t+q,tok)).total_count;
    const kc=c.k?await n('kanji'):null,vc=c.w?await n('vocabulary,kana_vocabulary'):null;
    const ch=(kc!=null&&kc!==st.kanji)||(vc!=null&&vc!==st.words);if(ch){setCounts(vc,kc);refresh()}c.at=Date.now();wkcSet(c);wkShow()}
  catch(e){if(e.message==='tok'){wkcSet(null);wkShow()}}}
wkShow();setTimeout(wkAuto,2500);addEventListener('focus',()=>wkAuto());
$('wkGet').onclick=async()=>{const tok=$('wkTok').value.trim(),box=$('wkBox');if(!tok){$('wkTok').focus();return}box.innerHTML='<p class="mute">Getting your numbers…</p>';$('wkGet').disabled=true;
  try{const q='&srs_stages=5,6,7,8,9&hidden=false';const [u,ka,vo]=await Promise.all([wkGet('user',tok),wkAll('assignments?subject_types=kanji'+q,tok),wkAll('assignments?subject_types=vocabulary,kana_vocabulary'+q,tok)]);
    try{localStorage.setItem(STORE+'-wk',tok)}catch(e){}
    const day=a=>{const t=a.data.passed_at||a.data.started_at;return t?key(new Date(t)):null};const kc=ka.length,vc=vo.length;
    box.innerHTML=`<p class="mute small" style="margin-top:12px">Level ${u.data.level}. ${nf(kc)} kanji and ${nf(vc)} words at Guru or higher.</p>
      <label class="chk"><input type="checkbox" id="wkK"${kc>(st.kanji||0)?' checked':''}><span>Set my kanji to ${nf(kc)}${st.kanji?` (now ${nf(st.kanji)})`:''}</span></label>
      <label class="chk"><input type="checkbox" id="wkW"${vc>(st.words||0)?' checked':''}><span>Set my known words to ${nf(vc)}${st.words?` (now ${nf(st.words)}). If you also use Jiten, your Jiten count is usually the better one.`:''}</span></label>
      <div class="row"><button type="button" id="wkGo">Update my numbers</button><span id="wkSt" class="mute small"></span></div>`;
    $('wkGo').onclick=()=>{const k=$('wkK').checked,w=$('wkW').checked;if(!k&&!w){say('wkSt','Nothing checked.');return}
      setCounts(w?vc:null,k?kc:null,w?cumHist(vo.map(day),vc):null,k?cumHist(ka.map(day),kc):null);wkcSet({k,w,at:Date.now()});wkShow();refresh();say('wkSt','Updated.');confetti($('wkGo').getBoundingClientRect(),40,1)}}
  catch(e){box.innerHTML=`<p class="err">${{tok:"WaniKani didn't accept that token. Copy it again from Settings → API Tokens.",rate:'WaniKani is busy. Wait a minute and try again.',net:"Couldn't reach WaniKani. Check your connection."}[e.message]||'Something went wrong. Try again in a minute.'}</p>`}
  $('wkGet').disabled=false};

// ----- JPDB -----
const JFAIL=new Set(['nothing','something','fail','forgot','unknown','again']);
const KANJI=/[㐀-䶿一-鿿豈-﫿]/g;
let jp=null;
$('jpFile').onchange=async()=>{const f=$('jpFile').files[0],box=$('jpBox');jp=null;if(!f){box.innerHTML='';return}box.innerHTML='<p class="mute">Reading file…</p>';
  try{const j=JSON.parse(await f.text());const keys=Object.keys(j).filter(k=>/^cards_/.test(k)&&Array.isArray(j[k]));if(!keys.length)throw 0;
    const per={},words=new Map();let n=0;const ts=v=>{v=+v;return v<1e12?v*1000:v};
    keys.forEach(k=>j[k].forEach(c=>{const rv=(c.reviews||[]).filter(r=>r&&r.timestamp).sort((a,b)=>ts(a.timestamp)-ts(b.timestamp));
      rv.forEach(r=>{const d=key(new Date(ts(r.timestamp)));per[d]=(per[d]||0)+1;n++});
      if(/vocabulary/.test(k)&&rv.length){const id=c.vid!=null?c.vid+'|'+(c.spelling||''):(c.spelling||'')+'|'+(c.reading||'');const w=words.get(id)||{sp:c.spelling||'',last:0,grade:'',first:null};
        rv.forEach(r=>{const t=ts(r.timestamp),g=String(r.grade||'').toLowerCase();if(t>=w.last){w.last=t;w.grade=g}if(!JFAIL.has(g)){const d=key(new Date(t));if(!w.first||d<w.first)w.first=d}});words.set(id,w)}}));
    if(!n)throw 0;const known=[...words.values()].filter(w=>w.first&&!JFAIL.has(w.grade));
    const kf=new Map();known.forEach(w=>(w.sp.match(KANJI)||[]).forEach(ch=>{if(!kf.has(ch)||w.first<kf.get(ch))kf.set(ch,w.first)}));
    jp={per,n,words:known.length,wh:cumHist(known.map(w=>w.first),known.length),kanji:kf.size,kh:cumHist([...kf.values()],kf.size)};
    const days=Object.keys(per).sort();
    box.innerHTML=`<p class="mute small" style="margin-top:12px">Found ${nf(n)} reviews on ${nf(days.length)} days, from ${fmtD(days[0])} to ${fmtD(days[days.length-1])}. Known words: ${nf(jp.words)}. Kanji in those words: ${nf(jp.kanji)}.</p>
      <div class="maps"><label>Seconds per review<input id="jpSec" type="number" min="2" max="60" step="1" value="10" inputmode="numeric"></label></div>
      <label class="chk"><input type="checkbox" id="jpT" checked><span id="jpTl"></span></label>
      <label class="chk"><input type="checkbox" id="jpRep"><span>Replace SRS time I already logged on those days. Leave this off if your logged time also includes grammar study.</span></label>
      <label class="chk"><input type="checkbox" id="jpW"${jp.words>(st.words||0)?' checked':''}><span>Set my known words to ${nf(jp.words)}${st.words?` (now ${nf(st.words)})`:''}</span></label>
      <label class="chk"><input type="checkbox" id="jpK"${jp.kanji>(st.kanji||0)?' checked':''}><span>Set my kanji to ${nf(jp.kanji)}${st.kanji?` (now ${nf(st.kanji)})`:''}</span></label>
      <div class="row"><button type="button" id="jpGo">Import into my log</button><span id="jpSt" class="mute small"></span></div>`;
    const lbl=()=>{const s=Math.min(60,Math.max(2,+$('jpSec').value||10));$('jpTl').textContent=`Add review time to SRS and Grammar: about ${(n*s/3600).toFixed(1)} hours at ${s} seconds per review. Most people take 6 to 15 seconds. `+netMsg(Object.entries(jp.per).map(([d,c])=>[d,[c*s/60,null,null]]).filter(([,v])=>v[0]>=.5),$('jpRep').checked)};$('jpSec').oninput=lbl;$('jpRep').onchange=lbl;lbl();
    $('jpGo').onclick=()=>{const s=Math.min(60,Math.max(2,+$('jpSec').value||10)),t=$('jpT').checked,w=$('jpW').checked,k=$('jpK').checked;if(!t&&!w&&!k){say('jpSt','Nothing checked.');return}
      let res=null;if(t)res=mergeDays(Object.entries(jp.per).map(([d,c])=>[d,[c*s/60,null,null]]).filter(([,v])=>v[0]>=.5),$('jpRep').checked);
      setCounts(w?jp.words:null,k?jp.kanji:null,w?jp.wh:null,k?jp.kh:null);refresh();
      say('jpSt','Done'+(res?': '+doneMsg(res):'')+(w||k?(res?', ':': ')+[w&&'known words',k&&'kanji'].filter(Boolean).join(' and ')+' updated':'')+'.');confetti($('jpGo').getBoundingClientRect(),40,1)}}
  catch(e){box.innerHTML='<p class="err">That doesn\'t look like a JPDB review export. On jpdb.io, export your reviews as JSON from Settings and choose that file.</p>'}};

// ----- Anki via AnkiConnect -----
async function ak(action,params){let r;try{r=await fetch('http://127.0.0.1:8765',{method:'POST',body:JSON.stringify({action,version:6,params:params||{}})})}catch(e){throw new Error('net')}
  const j=await r.json().catch(()=>null);if(!j)throw new Error('fail');if(j.error)throw new Error(String(j.error));return j.result}
const akErr=e=>e.message==='net'?"Couldn't reach Anki. Make sure Anki is open and AnkiConnect is installed, then try again. If it still fails, open Tools → Add-ons → AnkiConnect → Config in Anki, add \""+location.origin+"\" to webCorsOriginList, and restart Anki.":e.message==='denied'?'Anki said no. Press Connect again and choose Yes in Anki.':e.message==='key'?'Your AnkiConnect is set to require an API key. Remove the key in Tools → Add-ons → AnkiConnect → Config, restart Anki, and try again.':'Anki returned an error: '+e.message;
$('akGo').onclick=async()=>{const box=$('akBox');box.innerHTML='<p class="mute">Connecting… check Anki for a popup.</p>';$('akGo').disabled=true;
  try{const p=await ak('requestPermission');if(!p||p.permission!=='granted')throw new Error('denied');if(p.requireApikey)throw new Error('key');
    const decks=(await ak('deckNames')).filter(d=>!d.includes('::')).sort();if(!decks.length){box.innerHTML='<p class="mute">No decks found in Anki.</p>';return}
    box.innerHTML=`<p class="mute small" style="margin-top:12px">Connected. Choose which decks to count. Subdecks are included.</p><div class="ilist">${decks.map((d,i)=>`<label class="chk"><input type="checkbox" data-d="${i}"${d==='Default'?'':' checked'}><span>${esc(d)}</span></label>`).join('')}</div>
      <div class="row"><button type="button" id="akRead">Get review time</button></div><div id="akRes"></div>`;
    $('akRead').onclick=async()=>{const pick=[...box.querySelectorAll('input[data-d]')].filter(c=>c.checked).map(c=>decks[+c.dataset.d]),res=$('akRes');if(!pick.length){res.innerHTML='<p class="mute small">Choose at least one deck.</p>';return}
      res.innerHTML='<p class="mute small">Reading reviews…</p>';$('akRead').disabled=true;
      try{const ms={},cnt={};let n=0;for(const d of pick){const rv=await ak('cardReviews',{deck:d,startID:0});(rv||[]).forEach(r=>{const dur=+r[7]||0;if(dur<=0)return;const k=key(new Date(+r[0]));ms[k]=(ms[k]||0)+Math.min(dur,120000);cnt[k]=(cnt[k]||0)+1;n++})}
        const days=Object.keys(ms).sort();if(!days.length){res.innerHTML='<p class="mute small">No timed reviews found in those decks.</p>';return}const tot=days.reduce((p,d)=>p+ms[d],0);
        res.innerHTML=`<p class="mute small">Found ${nf(n)} reviews on ${nf(days.length)} days, from ${fmtD(days[0])} to ${fmtD(days[days.length-1])}: ${(tot/3.6e6).toFixed(1)} hours of review time.</p>
          <label class="chk"><input type="checkbox" id="akRep"><span>Replace SRS time I already logged on those days. Leave this off if your logged time also includes grammar study.</span></label>
          <div class="row"><button type="button" id="akImp">Import into my log</button><span id="akSt" class="mute small"></span></div><p id="akNet" class="mute small"></p>`;
        const akRows=()=>days.map(d=>[d,[ms[d]/60000,null,null]]).filter(([,v])=>v[0]>=.5);$('akRep').onchange=()=>say('akNet',netMsg(akRows(),$('akRep').checked));$('akRep').onchange();
        $('akImp').onclick=()=>{const r=mergeDays(akRows(),$('akRep').checked);refresh();say('akSt','Done: '+doneMsg(r)+'.');confetti($('akImp').getBoundingClientRect(),40,1)}}
      catch(e){res.innerHTML=`<p class="err">${esc(akErr(e))}</p>`}$('akRead').disabled=false}}
  catch(e){box.innerHTML=`<p class="err">${esc(akErr(e))}</p>`}finally{$('akGo').disabled=false}};

// ----- Jiten account through the API. Shows itself only once Jiten's server allows this site. -----
const JX='https://api.jiten.moe/api/',JK=STORE+'-jx';
const jxGet=()=>{try{return JSON.parse(localStorage.getItem(JK))}catch(e){return null}};
const jxSet=v=>{try{v?localStorage.setItem(JK,JSON.stringify(v)):localStorage.removeItem(JK)}catch(e){}};
async function jx(path,k){let r;try{r=await fetch(JX+path,{headers:k?{'X-Api-Key':k}:{}})}catch(e){throw new Error('net')}
  if(r.status===401||r.status===403)throw new Error('key');if(r.status===429)throw new Error('rate');if(!r.ok)throw new Error('fail');return r.status===204?null:r.json().catch(()=>null)}
const jxErr=e=>({key:"Jiten didn't accept that key. Create a new one in Settings → API Key and paste it again.",rate:'Jiten is busy. Try again in a minute.',net:"Couldn't reach Jiten. Check your connection."}[e.message]||'Something went wrong talking to Jiten. Try again later.');
function jxShow(msg,bad){const c=jxGet();$('jxOff').hidden=!!c;$('jxOn').hidden=!c;
  if(c){$('jxTxt').textContent=`Connected as ${c.u}.`+(c.at?` Last updated ${new Date(c.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}.`:'')}
  say('jxSt',msg||'',bad)}
let jxBusy=false;
async function jxPull(manual){const c=jxGet();if(!c||jxBusy)return;jxBusy=true;if(manual)say('jxSt','Updating…');
  try{const u=encodeURIComponent(c.u),ov=await jx(`user/profile/${u}/overview`,c.k),sn=(ov&&ov.snapshot)||{};let ch=false,parts=[];
    if(sn.wordsKnown!=null&&sn.wordsKnown!==st.words){st.words=sn.wordsKnown;st.wH=snap(st.wH,st.words);ch=true;parts.push('known words')}
    if(sn.kanjiKnown!=null&&sn.kanjiKnown!==st.kanji){st.kanji=sn.kanjiKnown;st.kH=snap(st.kH,st.kanji);ch=true;parts.push('kanji')}
    c.at=Date.now();jxSet(c);if(ch)refresh();jxShow(manual?(parts.length?'Updated '+parts.join(', ')+'.':'Already up to date.'):'')}
  catch(e){if(e.message==='key'){jxSet(null);jxShow(jxErr(e),true)}else if(manual)jxShow(jxErr(e),true)}
  jxBusy=false}
$('jxGo').onclick=async()=>{const k=$('jxKey').value.trim();if(!k){$('jxKey').focus();return}$('jxGo').disabled=true;say('jxSt','Connecting…');
  try{const me=await jx('auth/me',k);const u=me&&(me.userName||me.username);if(!u)throw new Error('fail');jxSet({k,u});$('jxKey').value='';await jxPull(true)}
  catch(e){jxShow(jxErr(e),true)}$('jxGo').disabled=false};
$('jxNow').onclick=()=>jxPull(true);
$('jxOut').onclick=()=>{jxSet(null);jxShow('Disconnected. To fully remove access, delete the key on jiten.moe too.')};
(async()=>{let on=!!jxGet();if(!on)try{await jx('stats/site');on=true}catch(e){on=e.message!=='net'}
  if(!on)return;$('jx').hidden=false;jxShow();
  const due=()=>{const c=jxGet();return c&&(!c.at||Date.now()-c.at>6*3600e3)};if(due())jxPull(false);
  addEventListener('focus',()=>{if(due())jxPull(false)})})();

// ----- Toggl Track (Reports > Detailed > export CSV) -----
// Entries are grouped by project (or description when there's no project). The student says what each group is, then time is added by day.
let tg=null;
const tgDur=v=>{v=String(v||'').trim();const m=v.match(/^(\d+):(\d{1,2}):(\d{1,2})$/);if(m)return +m[1]*60+ +m[2]+ +m[3]/60;const n=parseFloat(v);return isNaN(n)?0:n*60};
const tgGuess=n=>/srs|anki|jiten|jpdb|review|grammar|flash|wanikani|genki|quartet|textbook|study|勉強/i.test(n)?'0':/listen|watch|anime|audio|podcast|movie|film|drama|tv|youtube|聞|聴/i.test(n)?'1':/read|manga|novel|book|game|\bvn\b|読/i.test(n)?'2':'';
$('tgFile').onchange=async()=>{const f=$('tgFile').files[0];tg=null;$('tgBox').innerHTML='';say('tgPrev','');if(!f)return;
  try{const r=parseCSV(await f.text()),h=(r[0]||[]).map(x=>x.trim().toLowerCase()),col=re=>h.findIndex(x=>re.test(x));
    const di=col(/^start date$/),du=col(/^duration$/),pi=col(/^project$/),de=col(/^description$/);if(di<0||du<0)throw 0;
    const groups=new Map();r.slice(1).forEach(row=>{const d=String(row[di]||'').trim().slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return;const m=tgDur(row[du]);if(!(m>0))return;
      const g=(pi>=0&&String(row[pi]||'').trim())||(de>=0&&String(row[de]||'').trim())||'(no project)';const e=groups.get(g)||{n:g,mins:0,days:{}};e.mins+=m;e.days[d]=(e.days[d]||0)+m;groups.set(g,e)});
    tg=[...groups.values()].sort((a,b)=>b.mins-a.mins);if(!tg.length)throw 0;
    say('tgPrev',`Found ${tg.length} ${tg.length===1?'project':'projects'} with ${(tg.reduce((p,g)=>p+g.mins,0)/60).toFixed(1)} hours.`);
    $('tgBox').innerHTML=`<div class="ilist">${tg.map((g,i)=>`<div class="row" style="justify-content:space-between;gap:10px;margin:6px 0"><span>${esc(g.n)} <em class="mute small">${(g.mins/60).toFixed(1)} h</em></span><select data-tg="${i}" aria-label="What ${esc(g.n)} is"><option value="">Skip</option><option value="1">Listening</option><option value="2">Reading</option><option value="0">SRS and Grammar</option></select></div>`).join('')}</div>
      <label class="chk"><input type="checkbox" id="tgRep"><span>Replace time I already logged on those days</span></label><p id="tgNet" class="mute small"></p><div class="row"><button type="button" id="tgGo">Add this time</button><span id="tgSt" class="mute small"></span></div>`;
    $('tgBox').querySelectorAll('[data-tg]').forEach(s=>{s.value=tgGuess(tg[+s.dataset.tg].n);s.onchange=tgSum});$('tgRep').onchange=tgSum;$('tgGo').onclick=tgGo;tgSum()}
  catch(e){tg=null;say('tgPrev',"That doesn't look like a Toggl Detailed report. Export it from Reports, Detailed, as CSV.",true)}};
function tgRows(){const per={};$('tgBox').querySelectorAll('[data-tg]').forEach(s=>{if(s.value==='')return;const c=+s.value,g=tg[+s.dataset.tg];Object.entries(g.days).forEach(([d,m])=>{(per[d]=per[d]||[0,0,0])[c]+=m})});
  const t0=key(today());return Object.keys(per).filter(d=>d<=t0).sort().map(d=>[d,per[d].map(m=>m>=.5?m:null)])}
function tgSum(){const rows=tgRows();say('tgNet',rows.length?netMsg(rows,$('tgRep').checked):'Pick at least one project to add.')}
function tgGo(){const rows=tgRows();if(!rows.length){say('tgSt','Nothing picked.');return}const res=mergeDays(rows,$('tgRep').checked);refresh();say('tgSt','Done: '+doneMsg(res)+'.');tgSum();confetti($('tgGo').getBoundingClientRect(),40,1)}
// ----- Your data: backup and CSV downloads, restore from a backup -----
function dl(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
const csvQ=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const csvOut=rows=>'﻿'+rows.map(r=>r.map(csvQ).join(',')).join('\r\n');
const stamp=()=>key(today());
$('exJson').onclick=()=>{const o=JSON.parse(JSON.stringify(st));delete o.timer;Object.keys(o).filter(k=>k[0]==='_').forEach(k=>delete o[k]);
  dl(`tsumiage-backup-${stamp()}.json`,JSON.stringify({app:'Tsumiage',version:1,saved:new Date().toISOString(),data:o},null,1),'application/json');say('exSt','Backup downloaded.')};
$('exDays').onclick=()=>{const rows=st.days.filter(r=>r[1]||r[2]||r[3]).sort((a,b)=>a[0]<b[0]?-1:1).map(r=>[r[0],r[2]||0,r[3]||0,r[1]||0,(r[1]||0)+(r[2]||0)+(r[3]||0)]);
  dl(`tsumiage-days-${stamp()}.csv`,csvOut([['Date','Listening (min)','Reading (min)','SRS and Grammar (min)','Total (min)'],...rows]),'text/csv');say('exSt','Days downloaded.')};
$('exLib').onclick=()=>{const rows=[...st.bc.map(b=>[b.t,b.y,b.st==='hold'?'On hold':b.st==='drop'?'Dropped':'In progress','',b.r,b.v||'',uOf(b)==='none'?'':W[uOf(b)],b.min||'',b.c||'']),...st.finished.map(f=>{const m=f[3]||{};return[f[2],f[1],'Finished',f[0]||'Date unknown','','',m.p?'pages':'',m.min||'',m.c||'']})];
  dl(`tsumiage-titles-${stamp()}.csv`,csvOut([['Title','Type','Status','Finished on','Progress','Total','Tracked by','Minutes logged','Cover'],...rows]),'text/csv');say('exSt','Titles downloaded.')};
$('imJson').onchange=async()=>{const f=$('imJson').files[0];$('imJson').value='';if(!f)return;
  try{const j=JSON.parse(await f.text()),d=j&&j.data;if(!d||!Array.isArray(d.days))throw 0;
    const n=d.days.filter(r=>r[1]||r[2]||r[3]).length,t=(d.finished||[]).length+(d.bc||[]).length;
    if(!confirm(`Replace the log on this device with this backup? It has ${n} days and ${t} titles, saved ${j.saved?new Date(j.saved).toLocaleDateString():'earlier'}. If you're signed in, your sheet will be updated to match.`))return;
    const keep=st.timer;st=Object.assign(blank(),d);if(keep)st.timer=keep;refresh();say('exSt',`Restored ${n} days and ${t} titles.`)}
  catch(e){say('exSt',"That doesn't look like a Tsumiage backup file.",true)}};
// ----- Natively (learnnatively.com data download) -----
function csvObjs(t){const r=parseCSV(t);if(r.length<1)return{h:[],rows:[]};const h=r[0].map(x=>x.trim());return{h,rows:r.slice(1).map(a=>{const o={};h.forEach((k,i)=>o[k]=(a[i]||'').trim());return o})}}
const natKind=h=>{const has=k=>h.includes(k);
  if(has('Is Auto Adjustment Reading Session'))return'rs';if(has('Book Title')&&has('My Total Page Count'))return'books';
  if(has('Is Auto Adjustment Partial Episode Session'))return'eps';if(has('TV Episode Title')&&has('Episode Date Finished'))return'ep';
  if(has('Number Of Episodes')&&has('TV Season Title'))return'tv';if(has('Movie Title')&&has('Session Date'))return'ms';if(has('Movie Title')&&has('Movie Runtime'))return'mov';return null};
const NAMES={rs:'reading sessions',books:'books',eps:'TV episode sessions',ep:'TV episodes',tv:'TV seasons',ms:'movie sessions',mov:'movies'};
let nat=null;
const isAnim=tags=>/animation|anime/i.test(tags||'');
const nDate=s=>/^\d{4}-\d{2}-\d{2}/.test(s||'')?s.slice(0,10):null;
$('natFile').onchange=async()=>{const fs=[...$('natFile').files];nat=null;['natTime','natLib'].forEach(id=>$(id).hidden=true);say('natSt','');if(!fs.length){say('natPrev','');return}
  const got={},skipped=[];for(const f of fs){try{const o=csvObjs(await f.text()),k=natKind(o.h);if(k)got[k]=o.rows;else skipped.push(f.name)}catch(e){skipped.push(f.name)}}
  const ks=Object.keys(got);if(!ks.length){say('natPrev',"These don't look like Natively data files. Use the files from Settings → Data Download (not the Key Files).",true);return}
  nat=got;say('natPrev','Read '+ks.map(k=>`${got[k].length} ${NAMES[k]}`).join(', ')+'.'+(skipped.length?` Skipped ${skipped.length} ${skipped.length===1?'file':'files'} that aren't data files, like the Key Files.`:''));natTime();natTitles()};
function natTimeRows(){if(!nat)return null;const L={},R={};let lN=0,rM=0,rP=0,auto=0;const add=(o,d,m)=>{if(d&&m>0)o[d]=(o[d]||0)+m};
  const mp=Math.max(.05,+$('natMp').value||.4),bp=Math.max(.1,+$('natBp').value||2);
  if(nat.eps)nat.eps.forEach(x=>add(L,nDate(x['Session Date']),+x['Minutes Watched']||0));
  else if(nat.ep)nat.ep.forEach(x=>add(L,nDate(x['Episode Date Finished'])||nDate(x['Episode Date Started']),+x['Current Minute']||0));
  if(nat.ms)nat.ms.forEach(x=>add(L,nDate(x['Session Date']),+x['Minutes Watched']||+x['Minutes Spent']||0));
  else if(nat.mov)nat.mov.forEach(x=>{if(x.Status==='wish_list')return;add(L,nDate(x['Date Finished'])||nDate(x['Date Started']),+x['Current Minute']||0)});
  if(nat.rs)nat.rs.forEach(x=>{const d=nDate(x['Session Date']),m=+x['Minutes Spent'],p=+x['Pages Read']||0;if(x['Is Auto Adjustment Reading Session']==='TRUE')auto++;
    if(m>0){add(R,d,m);rM++}else if(p>0){add(R,d,p*(x['Book Type']==='manga'?mp:bp));rP++}});
  const t0=key(today()),keys=[...new Set([...Object.keys(L),...Object.keys(R)])].filter(d=>d<=t0).sort();
  return{rows:keys.map(d=>[d,[null,L[d]||null,R[d]||null]]),L,R,rM,rP,auto}}
function natTime(){const r=natTimeRows();if(!r)return;const h=o=>Object.values(o).reduce((a,b)=>a+b,0)/60,dn=o=>Object.keys(o).length;
  const hasL=dn(r.L)>0,hasR=dn(r.R)>0;$('natTime').hidden=!hasL&&!hasR;
  $('natL').parentElement.hidden=!hasL;$('natR').parentElement.hidden=!hasR;$('natRates').hidden=!hasR||!r.rP;
  $('natLl').textContent=`Listening from movies and TV: ${h(r.L).toFixed(1)} hours over ${dn(r.L)} days`;
  $('natRl').textContent=`Reading: ${h(r.R).toFixed(1)} hours over ${dn(r.R)} days`+(r.rP?`, estimated from pages for ${r.rP} of ${r.rP+r.rM} sessions since Natively has no minutes for them`:'');
  const l=$('natL').checked&&hasL,rd=$('natR').checked&&hasR;say('natNet',l||rd?netMsg(r.rows.map(([d,v])=>[d,[null,l?v[1]:null,rd?v[2]:null]]).filter(([,v])=>(v[1]||0)>=.5||(v[2]||0)>=.5),$('natRep').checked):'')}
['natMp','natBp'].forEach(id=>$(id).oninput=natTime);['natL','natR','natRep'].forEach(id=>$(id).onchange=natTime);
$('natGo').onclick=()=>{const r=natTimeRows();if(!r)return;const l=$('natL').checked&&!$('natL').parentElement.hidden,rd=$('natR').checked&&!$('natR').parentElement.hidden;if(!l&&!rd){say('natSt','Nothing checked.');return}
  const rows=r.rows.map(([d,v])=>[d,[null,l?v[1]:null,rd?v[2]:null]]).filter(([,v])=>(v[1]||0)>=.5||(v[2]||0)>=.5);
  const res=mergeDays(rows,$('natRep').checked);refresh();say('natSt','Done: '+doneMsg(res)+'.');confetti($('natGo').getBoundingClientRect(),40,1)};
function natTitles(){if(!nat)return;const items=[],bySer=true,ser={};
  const bookType=t=>t==='manga'?'Manga':t==='graded_reader'?'Graded reader':'Novel',gbc=i=>i?amz(i):null;
  (nat.books||[]).forEach(x=>{const st_=x.Status==='finished'?'done':x.Status==='in_progress'?'cur':null;if(!st_)return;const y=bookType(x['Book Type']),title=x['Book Title'].replace(/\s+$/,''),pages=+x['My Total Page Count']||+x['Book Page Count']||0;
    const m={};if(+x['Difficulty Level'])m.lv=+x['Difficulty Level'];if(st_==='done'&&pages)m.p=pages;if(x['Series Title']&&y==='Manga')m.s=x['Series Title'].trim();const c=gbc(x['Book ISBN']);if(c)m.c=c;
    const it={names:[title,x['Series Title']].filter(Boolean),t:title,y,st:st_,d:nDate(x['Date Finished']),v:st_==='cur'?pages:0,r:st_==='cur'?(+x['Current Page']||0):0,u:'pages',m};
    // in the checklist, finished manga volumes can be grouped one row per series; each volume is still added on its own so the shelf has its date, pages and level
    if(bySer&&y==='Manga'&&m.s&&st_==='done'){const g=ser[m.s]||(ser[m.s]={t:m.s,d:null,vols:[],ord:[]});g.vols.push(it);if(+x['Series Order'])g.ord.push(+x['Series Order']);if(it.d&&(!g.d||it.d>g.d))g.d=it.d;return}
    items.push(it)});
  const range=g=>{const o=[...new Set(g.ord)].sort((a,b)=>a-b);return o.length===g.vols.length&&o.length>1&&o[o.length-1]-o[0]===o.length-1?`${g.t} ${o[0]}–${o[o.length-1]}`:`${g.t} (${g.vols.length} volumes)`};
  Object.values(ser).forEach(g=>{if(g.vols.length===1)return items.push(g.vols[0]);items.push({names:[g.t,...g.vols.map(v=>v.t)],t:range(g),y:'Manga',st:'done',d:g.d,v:0,r:0,vols:g.vols,dupAll:true})});
  (nat.mov||[]).forEach(x=>{if(x.Status!=='finished')return;const t=x['Movie Title'],m={};if(+x['Difficulty Level'])m.lv=+x['Difficulty Level'];items.push({names:[t],t,y:isAnim(x['Movie Tags (No Spoilers)'])?'Anime':'Movie',st:'done',d:nDate(x['Date Finished']),v:0,r:0,m})});
  (nat.tv||[]).forEach(x=>{const s_=x.Status==='finished'?'done':x.Status==='in_progress'||x.Status==='watching'?'cur':null;if(!s_)return;const t=x['TV Season Title'].replace(/\s+$/,''),m={};if(+x['Difficulty Level'])m.lv=+x['Difficulty Level'];
    items.push({names:[t,x['Series Title']].filter(Boolean),t,y:isAnim(x['TV Season Tags (No Spoilers)'])?'Anime':'Drama',st:s_,d:nDate(x['Date Finished']),v:+x['Number Of Episodes']||0,r:+x['Episodes Watched']||0,u:'eps',m})});
  $('natLib').hidden=!items.length;if(!items.length)return;
  titleList($('natBox'),'nat',items,'');
  const vb=items.filter(x=>x.vols);if(vb.length){const labels=[...$('natBox').querySelectorAll('label.chk span')];labels.forEach(sp=>{const it=vb.find(x=>sp.firstChild&&sp.firstChild.textContent.trim()===x.t);if(it){const em=sp.querySelector('em');if(em)em.textContent=em.textContent.replace('Manga','Manga · '+it.vols.length+' volumes')}})}}


// ----- Goodreads (library export .csv) -----
const JA=/[぀-ヿ㐀-鿿ｦ-ﾟ]/;
$('grFile').onchange=async()=>{const f=$('grFile').files[0],box=$('grBox');if(!f){box.innerHTML='';return}box.innerHTML='<p class="mute">Reading…</p>';
  try{const o=csvObjs(await f.text());if(!o.h.includes('Exclusive Shelf')||!o.h.includes('Title'))throw 0;
    const clean=v=>String(v||'').replace(/^=?"?|"$/g,'').trim(),gd=v=>{const m=String(v||'').match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);return m?ymd(+m[1],+m[2],+m[3]):null};
    let other=0;const items=[];
    o.rows.forEach(x=>{const sh=x['Exclusive Shelf'],stt=sh==='read'?'done':sh==='currently-reading'?'cur':null;if(!stt)return;const t=String(x.Title||'').trim();if(!t)return;
      if(!JA.test(t)){other++;return}
      const isbn=clean(x.ISBN13)||clean(x.ISBN),pages=+x['Number of Pages']||0,manga=/comic|graphic|manga/i.test((x.Binding||'')+' '+(x.Bookshelves||'')),y=manga?'Manga':'Novel',m={};
      const c=isbn?amz(isbn):null;if(c)m.c=c;if(stt==='done'&&pages)m.p=pages;if(manga)m.s=serOf(t);
      items.push({names:[t],t,y,st:stt,d:stt==='done'?gd(x['Date Read'])||gd(x['Date Added']):null,v:stt==='cur'?(pages||0):0,r:0,u:'pages',m})});
    if(!items.length&&!other)throw 0;
    titleList(box,'gr',items,other?`Left out ${other} ${other===1?'book':'books'} with no Japanese in the title, since those are usually ones read in English`:'')}
  catch(e){box.innerHTML="<p class=\"err\">That doesn't look like a Goodreads library export. Use the .csv from My Books, then Import and export.</p>"}};


// ----- ttsu reader (ッツ Ebook Reader) statistics -----
// ttsu keeps one record per book per day in each browser: {title, dateKey, charactersRead, readingTime in seconds, lastStatisticModified}.
// Statistics > settings > Export All downloads a zip with <title>/statistics_*.json for each book. A full backup zip from the book manager holds the same files.
// Each file comes from one device. Its days become reading-speed rows in st.rs, id 'tt:<device>|<date>|<hash of ttsu title>' when the time is also in the log,
// 'tx:...' when it isn't. The log's reading minutes for a day change by the difference in 'tt' time, so importing the same file again changes nothing.
const ttId=(on,dev,d,t)=>(on?'tt:':'tx:')+dev+'|'+d+'|'+fpHash(t);
const ttParse=id=>{const m=String(id).match(/^t([tx]):(.*)\|(\d{4}-\d{2}-\d{2})\|([0-9a-z]+)$/);return m?{on:m[1]==='t',dev:m[2],d:m[3],h:m[4]}:null};
const ttKey=t=>lnowKey(String(t||'').normalize('NFKC'));
function ttDevs(){const m=new Map();(st.rs||[]).forEach(r=>{const p=ttParse(r[0]);if(!p)return;const x=m.get(p.dev)||{days:new Set(),last:''};x.days.add(p.d);if(p.d>x.last)x.last=p.d;m.set(p.dev,x)});return m}
// Match a ttsu title to one you already have, so the per-title lists line up: same name, or your title inside ttsu's longer one with the same volume number.
function ttMatch(t){const k=ttKey(t),vol=s=>(s.match(/v\d+/g)||[]).join(','),names=[...new Set([...st.bc.map(b=>b.t),...st.finished.map(f=>f[2]),...(st.rs||[]).filter(r=>!ttParse(r[0])).map(r=>r[2])].filter(Boolean))];
  let best=null,bl=0;for(const n of names){const nk=ttKey(n);if(!nk)continue;if(nk===k)return n;if(nk.length>=4&&k.includes(nk)&&vol(nk)===vol(k)&&nk.length>bl){best=n;bl=nk.length}}return best||t}
async function ttRead(f){const buf=await f.arrayBuffer(),u8=new Uint8Array(buf),out=[];let texts=[];out.seen=new Set();
  if(u8[0]===0x50&&u8[1]===0x4b){const z=await rUnzip(buf);for(const n of z.names.filter(n=>/(^|\/)statistics_[^/]*\.json$/.test(n))){const d=await z.get(n);if(d)texts.push(new TextDecoder().decode(d))}}
  else texts.push(new TextDecoder().decode(u8));
  texts.forEach(s=>{let j;try{j=JSON.parse(s)}catch(e){return}(Array.isArray(j)?j:[j]).forEach(x=>{if(!x||typeof x!=='object')return;const d=String(x.dateKey||'');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||typeof x.title!=='string')return;out.seen.add(x.title);if(!(+x.readingTime>0||+x.charactersRead>0))return;
    out.push({t:x.title.trim(),d,ch:Math.max(0,Math.round(+x.charactersRead||0)),sec:Math.max(0,Math.round(+x.readingTime||0)),mod:+x.lastStatisticModified||0})})});
  return out}
let tt=null;
// What an import would do: the new st.rs and how each day's logged reading minutes change.
function ttPlan(add){const keep=(st.rs||[]).filter(r=>!ttParse(r[0])),old=new Map();(st.rs||[]).forEach(r=>{const p=ttParse(r[0]);if(p)old.set(p.dev+'|'+p.d+'|'+p.h,r)});
  const next=new Map(old),devs=new Map();let dup=0;
  tt.files.forEach(f=>{const dev=f.dev;if(!devs.has(dev))devs.set(dev,new Map());const m=devs.get(dev);f.recs.forEach(x=>{const k=x.d+'|'+fpHash(x.t),o=m.get(k);if(!o||x.mod>o.mod)m.set(k,x)})});
  devs.forEach((m,dev)=>m.forEach((x,k)=>{const t=tt.map.get(x.t)||x.t,h=k.split('|')[1];
    // The same day of the same book with the same characters and seconds on another device is one reading copied between devices, so it counts once.
    const twin=[...next.entries()].some(([nk,r])=>{const p=ttParse(r[0]);return p&&p.dev!==dev&&p.d===x.d&&p.h===h&&+r[5]===x.ch&&+r[4]===x.sec});
    if(twin){dup++;next.delete(dev+'|'+k);return}
    next.set(dev+'|'+k,[ttId(add,dev,x.d,x.t),x.d,t,'b',x.sec,x.ch,0,0])}));
  const secs=rows=>{const s=new Map();rows.forEach(r=>{const p=ttParse(r[0]);if(p&&p.on)s.set(p.d,(s.get(p.d)||0)+(+r[4]||0))});return s};
  const a=secs([...old.values()]),b=secs([...next.values()]),delta=new Map();new Set([...a.keys(),...b.keys()]).forEach(d=>{const v=Math.round((b.get(d)||0)/60)-Math.round((a.get(d)||0)/60);if(v)delta.set(d,v)});
  const dm=new Map(st.days.map(r=>[r[0],r]));let other=0;if(add)new Set(tt.files.flatMap(f=>f.recs.map(x=>x.d))).forEach(d=>{const r=dm.get(d);if(r&&(+r[3]||0)-Math.round((a.get(d)||0)/60)>0)other++});
  return{rs:keep.concat([...next.values()]),delta,dup,other,mins:[...delta.values()].reduce((p,v)=>p+v,0)}}
function ttShow(){const box=$('ttBox');if(!tt){box.innerHTML='';return}const known=ttDevs(),n=v=>Math.round(v).toLocaleString();
  const fl=tt.files.map((f,i)=>{const books=new Set(f.recs.map(x=>x.t)).size,days=new Set(f.recs.map(x=>x.d)).size,ds=f.recs.map(x=>x.d).sort();
    return`<div style="margin:10px 0"><b class="small">${esc(f.name)}</b><p class="mute small" style="margin:2px 0 6px">${books} ${books===1?'book':'books'}, ${days} ${days===1?'day':'days'} from ${fmtD(ds[0])} to ${fmtD(ds[ds.length-1])}, ${(f.recs.reduce((p,x)=>p+x.sec,0)/3600).toFixed(1)} hours, ${n(f.recs.reduce((p,x)=>p+x.ch,0))} characters</p>
      <div class="maps" style="margin:0"><label>Which device is this from?<input data-ttdev="${i}" list="ttDevL" value="${esc(f.dev)}" maxlength="30" autocomplete="off"></label></div></div>`}).join('');
  const moved=[...tt.map.entries()].filter(([a,b])=>a!==b);
  box.innerHTML=`<datalist id="ttDevL">${[...known.keys()].map(d=>`<option value="${esc(d)}">`).join('')}</datalist>${fl}
    ${known.size?`<p class="mute small">Already imported: ${[...known.entries()].map(([d,x])=>`${esc(d)} (${x.days.size} ${x.days.size===1?'day':'days'}, up to ${fmtD(x.last)})`).join(', ')}. Use the same name to update a device. A new name adds another device.</p>`:`<p class="mute small">Give each device its own name. Next time, use the same name and the new file updates that device instead of adding to it.</p>`}
    ${moved.length?`<p class="mute small">Matched to titles you already have: ${moved.slice(0,6).map(([a,b])=>`${esc(a)} → ${esc(b)}`).join(', ')}${moved.length>6?`, and ${moved.length-6} more`:''}.</p>`:''}
    <label class="chk"><input type="checkbox" id="ttTime" ${tt.add?'checked':''}><span>Add this reading time to my log. Characters and reading speed come in either way.</span></label>
    <p id="ttNet" class="mute small"></p>
    <div class="row"><button type="button" id="ttGo">Import</button><span id="ttSt" class="mute small"></span></div>`;
  box.querySelectorAll('[data-ttdev]').forEach(el=>el.oninput=()=>{tt.files[+el.dataset.ttdev].dev=el.value.replace(/\|/g,' ').trim();ttNet()});
  $('ttTime').onchange=()=>{tt.add=$('ttTime').checked;ttNet()};$('ttGo').onclick=ttGo;ttNet()}
function ttNet(){const bad=tt.files.some(f=>!f.dev);$('ttGo').disabled=bad;if(bad){say('ttNet','Name each device first.');return}
  const p=ttPlan(tt.add),h=Math.abs(p.mins)/60,dd=k=>k+(k===1?' day':' days');let s='';
  if(!p.delta.size)s=tt.add?'Your logged hours stay as they are. This time is already in your log.':'Your logged hours stay as they are.';
  else if(!tt.add)s=`This takes ${h.toFixed(1)} hours of ttsu reading back off ${dd(p.delta.size)} in your log.`;
  else s=`This ${p.mins>=0?'adds':'removes'} ${h.toFixed(1)} hours of reading on ${dd(p.delta.size)}.`+(p.other?` ${dd(p.other)} already ${p.other===1?'has':'have'} other reading time logged. If that was this ttsu reading, turn this off so it isn't counted twice.`:'');
  if(p.dup)s+=` ${dd(p.dup)} matched another device exactly and ${p.dup===1?'counts':'count'} once.`;say('ttNet',s)}
async function ttGo(){if(!tt||tt.files.some(f=>!f.dev))return;const p=ttPlan(tt.add),dm=new Map(st.days.map(r=>[r[0],r]));
  p.delta.forEach((v,d)=>{let r=dm.get(d);if(!r){if(v<=0)return;r=[d,0,0,0,0,0];st.days.push(r);dm.set(d,r)}r[3]=Math.max(0,(+r[3]||0)+v)});
  st.rs=p.rs;refresh();const rows=p.rs.filter(r=>ttParse(r[0])).length;say('ttSt',`Done. ${rows} book ${rows===1?'day':'days'} from ttsu are in Reading speed in Stats > Progress`+(p.delta.size?`, and ${(Math.abs(p.mins)/60).toFixed(1)} hours were ${p.mins>=0?'added to':'taken off'} your log.`:'.'));$('ttGo').disabled=true}
$('ttFile').onchange=async()=>{const fs=[...$('ttFile').files],box=$('ttBox');tt=null;if(!fs.length){box.innerHTML='';return}box.innerHTML='<p class="mute">Reading…</p>';
  try{if(typeof posFresh==='function')await posFresh()}catch(e){}
  const known=[...ttDevs().keys()],used=new Set(known),files=[],skip=[];
  for(const f of fs){let recs=[];try{recs=await ttRead(f)}catch(e){}
    // ttsu writes a blank day for each book you open even when its tracker never ran, so a file can be from ttsu and still hold no reading.
    if(!recs.length){const n=recs.seen?recs.seen.size:0,msg=n?`<p class="err">${esc(f.name)} is from ttsu, but its ${n} ${n===1?'book has':'books have'} no reading time or characters. ttsu only counts reading while its tracker runs. In ttsu's settings, turn on Enable Statistics, then start the tracker with the button at the bottom left of the reader, or set Autostart tracker so it starts by itself. Reading from before that wasn't recorded.</p>`
      :`<p class="err">${esc(f.name)} doesn't have ttsu statistics in it. In ttsu, open Statistics, then the settings button, and choose Export All. Use the .zip it downloads.</p>`;skip.push(msg);continue}
    let dev='';if(!known.length){let i=files.length+1;while(used.has('Device '+i))i++;dev='Device '+i;used.add(dev)}files.push({name:f.name,recs,dev})}
  const map=new Map();files.forEach(f=>f.recs.forEach(x=>{if(!map.has(x.t))map.set(x.t,ttMatch(x.t))}));
  if(!files.length){box.innerHTML=skip.join('');return}
  tt={files,map,add:true};ttShow();if(skip.length)box.insertAdjacentHTML('afterbegin',skip.join(''))};

// ----- mokuro reader statistics -----
// mokuro reader (reader.mokuro.app) keeps no stats file to download. With Google Drive turned on in its Cloud page, each sync writes a mokuro-reader folder:
// volume-data.json (one record per volume, all devices merged, with titles and the old pre-history counter) and history/<device>/<YYYY-MM>.events
// (each device's page views, deflate-compressed JSON). Time per day comes from those page views, worked out the way mokuro's own stats do:
// a page counts its time up to a cap from your reading pace, and each page's characters count once per read-through.
// Reading from before mokuro kept page views is one lump per volume, put on the day the volume was finished or last read.
// Rows in st.rs: 'mk:<volume id>|<date>' when the time is also in the log, 'mx:...' when it isn't; a trailing '|o' marks the older lump.
const MK_K=3,MK_FLOOR=6e4,MK_CEIL=18e5,MK_NOCAP=3e5,MK_SKIP=1500;
const mkParse=id=>{const m=String(id).match(/^m([kx]):([^|]+)\|(\d{4}-\d{2}-\d{2})(\|o)?$/);return m?{on:m[1]==='k',v:m[2],d:m[3],o:!!m[4]}:null};
async function mkInflate(u8){const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return JSON.parse(await new Response(s).text())}
function mkSeg(j){if(!j||j.format!==1||!Array.isArray(j.rows)||!Array.isArray(j.volumes)||typeof j.device!=='string')return null;
  const leg=j.legacy===true,out=[];let seq=0,t=0,rd='';
  for(const r of j.rows){if(!Array.isArray(r))continue;const v=j.volumes[r[3]];if(typeof v!=='string')continue;const dev=leg?'legacy:'+v:j.device;if(dev!==rd){rd=dev;seq=0}seq+=+r[1]||0;t+=+r[2]||0;
    const e={dev,seq,t,v,k:+r[0]};
    if(e.k===0){e.fp=+r[4]||0;e.pc=Array.isArray(r[6])?r[6].map(x=>+x||0):[];e.cb=+r[7]||0;e.dw=r[8]===-1||r[8]==null?null:+r[8]}
    else if(e.k===1){e.ms=+r[4]||0;e.ch=+r[5]||0}
    else if(e.k===3)e.before=+r[4];
    else if(e.k===5){e.tg=(j.targets||[])[r[4]]+'|'+r[5];e.ans=['full','typical','none'][r[6]]||null}
    out.push(e)}
  return out}
// Page turns kept in volume-data.json before mokuro had history files.
function mkLegacy(v,rec){const m=new Map();(rec.recentPageTurns||[]).forEach(x=>{if(Array.isArray(x)&&Number.isSafeInteger(x[0])&&isFinite(x[1]))m.set(x[0],x)});
  const ts=[...m.values()].sort((a,b)=>a[0]-b[0]),dev='legacy:'+v;
  const out=ts.map((x,i)=>{const n=ts[i+1],hc=x.length>=3&&isFinite(x[2]);return{dev,seq:x[0],t:x[0],v,k:0,fp:+x[1],pc:hc?[0]:[],cb:hc?+x[2]:0,dw:n?n[0]-x[0]:null}});
  (rec.archivedReads||[]).forEach(a=>{if(a&&Number.isSafeInteger(a.at))out.push({dev,seq:a.at,t:a.at,v,k:2})});return out}
function mkPrep(ev){let hz=-Infinity;ev.forEach(e=>{if(e.k===3&&e.before>hz)hz=e.before});
  const isL=e=>e.dev.startsWith('legacy:'),live=ev.filter(e=>e.t>=hz).sort((a,b)=>a.t-b.t||(a.dev<b.dev?-1:a.dev>b.dev?1:0)||a.seq-b.seq);
  const ans=new Map();live.forEach(e=>{if(e.k===5)ans.set(e.tg,e.ans)});
  // Old page turns that the new page views also cover are left out, so nothing counts twice.
  const mg=[];live.filter(e=>e.k===0&&!isL(e)).map(n=>[n.t-2000,n.t+Math.min(n.dw||0,MK_CEIL)+2000]).sort((a,b)=>a[0]-b[0]).forEach(([s,x])=>{const l=mg[mg.length-1];if(l&&s<=l[1])l[1]=Math.max(l[1],x);else mg.push([s,x])});
  const cov=t=>{let lo=0,hi=mg.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(t<mg[m][0])hi=m-1;else if(t>mg[m][1])lo=m+1;else return true}return false};
  const la=live.filter(e=>e.k===0&&isL(e)),lc=new Map();la.forEach((h,i)=>{const n=la[i+1],d=h.pc.length&&n&&n.pc.length?n.cb-h.cb:0;lc.set(h,{c:Math.max(0,d),seam:d<0})});
  const views=[],adj=[];let pass=0;
  for(const e of live){if(e.k===2){pass++;continue}if(e.k===1){adj.push(e);continue}if(e.k!==0)continue;const L=isL(e);if(L&&cov(e.t))continue;
    const pages=L?[[e.fp,lc.get(e).c]]:e.pc.map((c,i)=>[e.fp+i,c]),ch=pages.reduce((p,x)=>p+x[1],0),dw=e.dw,fast=ch>0&&dw!==null&&(dw<=0||ch/dw*6e4>MK_SKIP);
    views.push({t:e.t,dw,ch,skip:fast&&!L,unread:(L&&lc.get(e).seam)||(fast&&L),L,pass,pages,ans:L?null:(ans.get(e.dev+'|'+e.seq)||null)})}
  const tail=[];for(let i=views.length-1;i>=0&&tail.length<500;i--){const v=views[i];if(v.skip||v.unread||v.dw===null||v.ch<20||v.dw<=0||v.dw>MK_CEIL)continue;tail.push([v.t,v.dw/v.ch])}
  return{views,adj,tail}}
// Your usual milliseconds per character, from your newest 500 pages with text.
function mkPace(preps){const s=preps.flatMap(p=>p.tail).sort((a,b)=>b[0]-a[0]).slice(0,500).map(x=>x[1]).sort((a,b)=>a-b);if(s.length<30)return null;const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2}
function mkCount(p,pace){const cap=c=>pace===null?MK_NOCAP:Math.min(MK_CEIL,Math.max(MK_FLOOR,MK_K*c*pace));
  const cnt=p.views.map(v=>{const cp=cap(v.ch);let ms,reads=!v.skip&&!v.unread;
    if(v.dw===null)ms=0;else if(v.dw<=cp&&v.ans===null)ms=v.dw;else if(v.L){ms=0;reads=false}
    else{const ty=Math.min(cp,Math.max(Math.min(MK_FLOOR,cp),pace===null?cp:v.ch*pace));ms=v.ans==='full'?v.dw:v.ans==='none'?0:v.ans==='typical'?Math.min(v.dw,ty):Math.min(v.dw,cp)}
    return{v,ms,reads}});
  const cred=new Set(),ent=[],readP=new Set(),skS=new Set();cnt.forEach(({v,reads})=>{if(reads)v.pages.forEach(([pn])=>readP.add(v.pass+'|'+pn))});
  cnt.forEach(({v,ms,reads})=>{let fr=0,pg=0,tp=0,sk=0;for(const [pn,c] of v.pages){const k=v.pass+'|'+pn;if(reads){if(cred.has(k))continue;cred.add(k);fr+=c;pg++;if(c>0)tp++}else if(v.skip&&!readP.has(k)&&!skS.has(k)){skS.add(k);sk+=c}}ent.push({t:v.t,ms,ch:fr,pg,tp,sk})});
  p.adj.forEach(a=>ent.push({t:a.t,ms:a.ms,ch:a.ch,pg:0,tp:0,sk:0}));return ent}
const mkTitle=r=>{const s=String(r&&r.series_title||'').trim(),v=String(r&&r.volume_title||'').trim();return(v&&s&&!ttKey(v).includes(ttKey(s))?s+' '+v:v||s).slice(0,120)};
// A volume you already track by its own name or by its series name (the app's manga reader logs under the series you linked it to), else the usual match.
function mkName(r,t){const vt=String(r.volume_title||'').trim(),sr=String(r.series_title||'').trim(),names=[...st.bc.map(b=>b.t),...st.finished.map(f=>f[2]),...(st.rs||[]).filter(x=>!mkParse(x[0])).map(x=>x[2])].filter(Boolean);
  for(const c of [vt,sr])if(c){const k=ttKey(c),hit=names.find(n=>ttKey(n)===k);if(hit)return hit}return mkMatch(t)}
function mkMatch(t){const k=ttKey(t),vol=s=>(s.match(/v\d+/g)||[]).join(','),names=[...new Set([...st.bc.map(b=>b.t),...st.finished.map(f=>f[2]),...(st.rs||[]).filter(r=>!mkParse(r[0])).map(r=>r[2])].filter(Boolean))];
  let best=null,bl=0;for(const n of names){const nk=ttKey(n);if(!nk)continue;if(nk===k)return n;if(nk.length>=4&&k.includes(nk)&&vol(nk)===vol(k)&&nk.length>bl){best=n;bl=nk.length}}return best||t}
// Gather what a set of files holds: volume records and page-view events, the same event from two copies counted once.
async function mkTake(acc,name,u8){
  const isZip=u8[0]===0x50&&u8[1]===0x4b;
  if(isZip){const z=await rUnzip(u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.byteLength));for(const n of z.names){if(/(^|\/)volume-data\.json$/i.test(n)||/(^|\/)(\d{4}-\d{2}|legacy)\.events$/.test(n)){const d=await z.get(n);if(d)await mkTake(acc,n,d)}}return}
  if(/\.events$/i.test(name)||(u8[0]!==0x7b&&u8[0]!==0x5b&&u8[0]!==0xef)){let j;try{j=await mkInflate(u8)}catch(e){return}const ev=mkSeg(j);if(!ev)return;acc.devs.add(j.legacy?'legacy':j.device);acc.segs++;ev.forEach(e=>acc.ev.set(e.dev+'|'+e.seq+'|'+e.k,e));return}
  let j;try{j=JSON.parse(new TextDecoder().decode(u8).replace(/^﻿/,''))}catch(e){return}if(j&&j.volumes&&typeof j.volumes==='object'&&!Array.isArray(j.volumes))j=j.volumes;
  if(!j||typeof j!=='object'||Array.isArray(j))return;let n=0;
  for(const [id,r] of Object.entries(j)){if(!r||typeof r!=='object'||!('progress' in r||'chars' in r||'timeReadInMinutes' in r||'recentPageTurns' in r||'legacyStats' in r))continue;n++;
    const o=acc.vols.get(id);if(!o||String(r.lastProgressUpdate||'')>String(o.lastProgressUpdate||''))acc.vols.set(id,r)}
  if(n)acc.vd++}
// Days of reading per volume, by local date.
function mkDays(acc){const evBy=new Map();acc.ev.forEach(e=>{if(!evBy.has(e.v))evBy.set(e.v,[]);evBy.get(e.v).push(e)});
  acc.vols.forEach((r,v)=>{if(!evBy.has(v))evBy.set(v,[]);const have=new Set(evBy.get(v).map(e=>e.dev+'|'+e.seq+'|'+e.k));mkLegacy(v,r).forEach(e=>{const k=e.dev+'|'+e.seq+'|'+e.k;if(!have.has(k))evBy.get(v).push(e)})});
  const preps=new Map();evBy.forEach((ev,v)=>preps.set(v,mkPrep(ev)));const pace=mkPace([...preps.values()]),out=[];
  preps.forEach((p,v)=>{const ent=mkCount(p,pace),by=new Map();
    ent.forEach(x=>{if(!(x.ms>0||x.ch>0))return;const d=key(new Date(x.t)),o=by.get(d)||{ms:0,ch:0,pg:0,tp:0};o.ms+=x.ms;o.ch+=x.ch;o.pg+=x.pg;o.tp+=x.tp;by.set(d,o)});
    by.forEach((o,d)=>out.push({v,d,o:false,sec:Math.round(o.ms/1000),ch:Math.max(0,Math.round(o.ch)),pg:o.pg,tp:o.tp}));
    // The old counter from before history, less what the page views from before it already explain.
    const r=acc.vols.get(v);if(!r||r.deletedOn)return;const ls=r.legacyStats,arch=(r.archivedReads||[]).reduce((s,a)=>s+(+a.chars||0),0);
    const snap=ls&&typeof ls==='object'?{ms:+ls.time_ms||0,ch:+ls.chars||0,before:+ls.before||0}:{ms:(+r.timeReadInMinutes||0)*6e4,ch:(+r.chars||0)+arch,before:Infinity};
    if(!(snap.ms>0||snap.ch>0))return;let ems=0,ech=0;ent.forEach(x=>{if(x.t<snap.before){ems+=x.ms;ech+=x.ch+x.sk}});
    const ms=Math.max(0,snap.ms-ems),ch=Math.max(0,snap.ch-ech);if(!(ms>=6e4||ch>0))return;
    const ok=s=>{const t=Date.parse(s||'');return isFinite(t)&&t<snap.before?t:null},at=ok(r.completedAt)??ok(r.lastProgressUpdate)??(isFinite(snap.before)?snap.before-1:null)??ok(r.addedOn)??Date.now();
    out.push({v,d:key(new Date(at)),o:true,sec:Math.round(ms/1000),ch:Math.round(ch),pg:0,tp:0})});
  return out}
let mk=null;
function mkPlan(){const add=mk.add,addO=mk.add&&mk.addO,vs=new Set(mk.rows.map(x=>x.v)),hasVD=mk.vd>0;
  // Volumes in this import are replaced. Older lumps stay as they were when the import has no volume-data.json to work them out from.
  // Days in this import replace the same volume's same days. Other days stay, so a file missing a device doesn't wipe that device's days.
  // The older lump is worked out from volume-data.json, so an import with that file replaces it.
  const days=new Set(mk.rows.filter(x=>!x.o).map(x=>x.v+'|'+x.d)),old=(st.rs||[]).filter(r=>mkParse(r[0])),drop=r=>{const p=mkParse(r[0]);return p&&(p.o?hasVD&&vs.has(p.v):days.has(p.v+'|'+p.d))};
  const keep=(st.rs||[]).filter(r=>!drop(r)),titles=new Map();old.forEach(r=>{const p=mkParse(r[0]);if(p&&!titles.has(p.v))titles.set(p.v,r[2])});
  const nu=mk.rows.map(x=>{const on=x.o?addO:add,t=mk.map.get(x.v)||titles.get(x.v)||'mokuro volume';return['m'+(on?'k':'x')+':'+x.v+'|'+x.d+(x.o?'|o':''),x.d,t,'m',x.sec,x.ch,x.pg,x.tp]});
  const next=keep.filter(r=>mkParse(r[0])).concat(nu);
  const secs=rows=>{const s=new Map();rows.forEach(r=>{const p=mkParse(r[0]);if(p&&p.on)s.set(p.d,(s.get(p.d)||0)+(+r[4]||0))});return s};
  const a=secs(old),b=secs(next),delta=new Map();new Set([...a.keys(),...b.keys()]).forEach(d=>{const v=Math.round((b.get(d)||0)/60)-Math.round((a.get(d)||0)/60);if(v)delta.set(d,v)});
  const dm=new Map(st.days.map(r=>[r[0],r]));let other=0;if(add)new Set(mk.rows.filter(x=>!x.o||addO).map(x=>x.d)).forEach(d=>{const r=dm.get(d);if(r&&(+r[3]||0)-Math.round((a.get(d)||0)/60)>0)other++});
  return{rs:keep.concat(nu),delta,other,mins:[...delta.values()].reduce((p,v)=>p+v,0)}}
function mkShow(){const box=$('mkBox');if(!mk){box.innerHTML='';return}const n=v=>Math.round(v).toLocaleString(),R=mk.rows,daily=R.filter(x=>!x.o),lump=R.filter(x=>x.o),ds=daily.map(x=>x.d).sort();
  const vols=new Set(R.map(x=>x.v)).size,hrs=a=>(a.reduce((p,x)=>p+x.sec,0)/3600).toFixed(1),moved=[...new Set(R.map(x=>x.v))].map(v=>[mk.raw.get(v),mk.map.get(v)]).filter(([a,b])=>a&&b&&a!==b);
  const all=daily.concat(lump);
  box.innerHTML=`<p class="small" style="margin:10px 0 4px"><b>${vols} ${vols===1?'volume':'volumes'}, ${hrs(all)} hours and ${n(all.reduce((p,x)=>p+x.ch,0))} characters in all.</b></p>
    ${daily.length?`<p class="mute small" style="margin:0 0 4px">Daily history: ${hrs(daily)} hours and ${n(daily.reduce((p,x)=>p+x.ch,0))} characters on ${new Set(ds).size} ${new Set(ds).size===1?'day':'days'}, ${fmtD(ds[0])} to ${fmtD(ds[ds.length-1])}.</p>`:''}
    ${lump.length?`<p class="mute small" style="margin:0 0 6px">From before mokuro kept a daily history: ${hrs(lump)} hours and ${n(lump.reduce((p,x)=>p+x.ch,0))} characters on ${lump.length} ${lump.length===1?'volume':'volumes'}. Each goes on the day that volume was finished or last read.</p>`:''}
    ${!mk.vd?`<p class="mute small">volume-data.json isn't here yet, so titles and reading from before mokuro's daily history are missing. Pick it too. It's in the mokuro-reader folder.</p>`:''}${!mk.segs?`<p class="mute small">No history files yet, so this only has what volume-data.json holds. Pick the files that end in .events too. They are in the history folder inside mokuro-reader.</p>`:''}
    ${moved.length?`<p class="mute small">Matched to titles you already have: ${moved.slice(0,6).map(([a,b])=>`${esc(a)} → ${esc(b)}`).join(', ')}${moved.length>6?`, and ${moved.length-6} more`:''}.</p>`:''}
    <label class="chk"><input type="checkbox" id="mkTime" ${mk.add?'checked':''}><span>Add this reading time to my log. Characters and reading speed come in either way.</span></label>
    ${lump.length?`<label class="chk" id="mkOL"><input type="checkbox" id="mkOld" ${mk.addO?'checked':''}><span>Also add the time from before mokuro's daily history to my log</span></label>`:''}
    <p id="mkNet" class="mute small"></p>
    <div class="row"><button type="button" id="mkGo">Import</button><span id="mkSt" class="mute small"></span></div>`;
  $('mkTime').onchange=()=>{mk.add=$('mkTime').checked;mkNet()};if($('mkOld'))$('mkOld').onchange=()=>{mk.addO=$('mkOld').checked;mkNet()};$('mkGo').onclick=mkGo;mkNet()}
function mkNet(){if($('mkOL'))$('mkOL').hidden=!mk.add;const p=mkPlan(),h=Math.abs(p.mins)/60,dd=k=>k+(k===1?' day':' days');let s='';
  if(!p.delta.size)s=mk.add?'Your logged hours stay as they are. This time is already in your log.':'Your logged hours stay as they are.';
  else if(p.mins<0&&!mk.add)s=`This takes ${h.toFixed(1)} hours of mokuro reading back off ${dd(p.delta.size)} in your log.`;
  else s=`This ${p.mins>=0?'adds':'removes'} ${h.toFixed(1)} hours of reading on ${dd(p.delta.size)}.`+(p.other?` ${dd(p.other)} already ${p.other===1?'has':'have'} other reading time logged. If that was this mokuro reading, turn this off so it isn't counted twice.`:'');
  say('mkNet',s)}
function mkGo(){if(!mk)return;const p=mkPlan(),dm=new Map(st.days.map(r=>[r[0],r]));
  p.delta.forEach((v,d)=>{let r=dm.get(d);if(!r){if(v<=0)return;r=[d,0,0,0,0,0];st.days.push(r);dm.set(d,r)}r[3]=Math.max(0,(+r[3]||0)+v)});
  st.rs=p.rs;refresh();const vols=new Set(mk.rows.map(x=>x.v)).size;
  say('mkSt',`Done. ${vols} mokuro ${vols===1?'volume':'volumes'} with ${mk.rows.reduce((q,x)=>q+x.ch,0).toLocaleString()} characters ${vols===1?'is':'are'} in Reading speed in Stats > Progress`+(p.delta.size?`, and ${(Math.abs(p.mins)/60).toFixed(1)} hours were ${p.mins>=0?'added to':'taken off'} your log.`:'.'));$('mkGo').disabled=true;mkHeld.clear();mkHeldSave();mkHeldNote()}
// Files picked so far, so volume-data.json and the history files can be picked one folder at a time and read together.
const mkHeld=new Map();
const MK_HK='tsumiage-mkheld',b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function mkHeldSave(){try{const a=[...mkHeld.values()].filter(x=>x.u8&&x.u8.length<2e6).map(x=>[x.key,x.name,b64(x.u8)]);if(a.length)sessionStorage.setItem(MK_HK,JSON.stringify(a));else sessionStorage.removeItem(MK_HK)}catch(e){}}
function mkHeldNote(){const n=[...mkHeld.values()].map(x=>x.name),el=$('mkHeld');if(!el)return;el.hidden=!n.length;
  el.innerHTML=n.length?`Files so far: ${n.map(esc).join(', ')}. Pick more to add them. <button type="button" class="textbtn" id="mkClr">Start over</button>`:'';const c=$('mkClr');if(c)c.onclick=()=>{mkHeld.clear();mkHeldSave();mk=null;$('mkBox').innerHTML='';mkHeldNote()}}
async function mkLoad(add){add.forEach(it=>{if(!mkHeld.has(it.key))mkHeld.set(it.key,it)});mkHeldNote();const items=[...mkHeld.values()];
  const box=$('mkBox');mk=null;box.innerHTML='<p class="mute">Reading…</p>';
  try{if(typeof posFresh==='function')await posFresh()}catch(e){}
  const acc={vols:new Map(),ev:new Map(),devs:new Set(),segs:0,vd:0};
  for(const it of items){try{if(!it.u8)it.u8=new Uint8Array(await it.buf());await mkTake(acc,it.name,it.u8)}catch(e){}}
  mkHeldSave();
  if(!acc.vd&&!acc.segs){box.innerHTML=`<p class="err">${items.length===1?esc(items[0].name)+" doesn't have mokuro stats in it":"These files don't have mokuro stats in them"}. Use volume-data.json and the files in the history folder, from the mokuro-reader folder in your Google Drive.</p>`;return}
  const rows=mkDays(acc);if(!rows.length){box.innerHTML='<p class="err">These mokuro files have no reading time or characters in them yet.</p>';return}
  const raw=new Map(),map=new Map();rows.forEach(x=>{if(raw.has(x.v))return;const r=acc.vols.get(x.v);if(!r)return;const t=mkTitle(r)||'mokuro volume';raw.set(x.v,t);map.set(x.v,mkName(r,t))});
  mk={rows,raw,map,vd:acc.vd,segs:acc.segs,add:true,addO:true};mkShow()}
$('mkFile').onchange=()=>{const fs=[...$('mkFile').files];if(!fs.length)return;mkLoad(fs.map(f=>({key:'f:'+f.name+'|'+f.size+'|'+f.lastModified,name:f.name,buf:()=>f.arrayBuffer()})));$('mkFile').value=''};
// Google's picker: pick the mokuro-reader folder (the app then looks inside it), or the files themselves.
$('mkPick').onclick=async()=>{if(!everSigned()){say('mkPickSt','Sign in with Google first (Settings), then choose from your Drive.');return}
  try{if(!tokenOk())await requestToken(false);await loadPicker();const P=window.google.picker;
    const v=new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(true).setMode(P.DocsViewMode.LIST),
      q=(t,l)=>{const x=new P.DocsView(P.ViewId.DOCS).setMode(P.DocsViewMode.LIST).setQuery(t);try{x.setLabel(l)}catch(e){}return x};
    const flat=new P.DocsView(P.ViewId.DOCS).setIncludeFolders(false).setMimeTypes('application/json,application/octet-stream').setMode(P.DocsViewMode.LIST);try{flat.setLabel('mokuro files')}catch(e){}
    new P.PickerBuilder().addView(flat).addView(v).addView(q('volume-data.json','volume-data.json')).addView(q('events','.events files')).enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(tok.t).setDeveloperKey(PICK_KEY).setAppId(PICK_APP).setTitle('Tick volume-data.json and the .events files')
      .setCallback(async d=>{if(d[P.Response.ACTION]!==P.Action.PICKED)return;const docs=d[P.Response.DOCUMENTS]||[],items=[];say('mkPickSt','Looking in your Drive…');
        const want=n=>/^volume-data\.json$/i.test(n)||/^(\d{4}-\d{2}|legacy)\.events$/.test(n),walk=async(id,h)=>{for(const f of await drvKids(id)){if(f.mimeType==='application/vnd.google-apps.folder'){if(h<2&&(h||/^history$/i.test(f.name)))await walk(f.id,h+1)}else if(want(f.name))items.push({name:f.name,id:f.id})}};
        try{for(const doc of docs){const id=doc[P.Document.ID],name=String(doc[P.Document.NAME]||''),mt=String(doc[P.Document.MIME_TYPE]||'');
            if(mt==='application/vnd.google-apps.folder')await walk(id,/^history$/i.test(name)?1:0);else items.push({name,id})}}
        catch(e){say('mkPickSt',e&&e.auth?'Your Google sign-in expired. Try again.':(e&&e.message)||"Google Drive didn't answer. Try again.");return}
        if(!items.length){say('mkPickSt',"The app couldn't see inside that folder. Open it in the picker instead and select the files: volume-data.json first, then pick again for the files in history and the folder inside it.");return}
        say('mkPickSt','');mkLoad(items.map(x=>({key:'d:'+x.id,name:x.name,buf:async()=>(await drvBlob(x.id)).arrayBuffer()})))})
      .build().setVisible(true)}
  catch(e){say('mkPickSt',e&&e.auth?'Your Google sign-in expired. Try again.':"Google's file picker didn't open. Check your connection and try again.")}};
// Files picked before the app reloaded (an update reloads it) are still here.
try{const a=JSON.parse(sessionStorage.getItem(MK_HK)||'[]');if(a.length)mkLoad(a.map(([key,name,d])=>({key,name,u8:ub64(d),buf:null})))}catch(e){}

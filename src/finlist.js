// ---------- Finished list: add many finished titles at once ----------
// Used as step 2 of first-run setup and from Titles > Finished > Add a list.
// One title per line, with a year after it if known ("君の名は。 2019"); no year means "Date unknown".
// Each title is looked up for its length (AniList, Google Books, Apple TV), and the student picks which ones count toward totals.
// Pages go on the shelf entry (m.p), so they count in "pages in finished books". Time goes into st.pre (hours from before Tsumiage),
// so it counts toward all-time hours and Hours badges without adding days, streaks or averages. It's also kept on the entry as m.min.
const FLTY=[['Manga','Manga'],['Novel','Books'],['Anime','Anime series'],['Movie','Movies'],['Drama','Dorama'],['Game','Games']];
const FLMV=190;// pages in a typical manga volume, for a series where only the volume count is known
const flPages=y=>y==='Manga'||y==='Novel'||y==='Graded reader';
const flHrs=m=>{m=Math.round(m||0);const h=Math.floor(m/60),r=m%60;return h?(r?`${h} h ${r} min`:`${h} h`):`${r} min`};
function flParse(txt,y){return String(txt||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{
    let t=l,d='';const m=l.match(/^(.*?)[\s,、，\t(（\-–]*((?:19|20)\d{2})\s*[)）]?\s*$/);if(m&&m[1].trim()&&+m[2]<=today().getFullYear()){t=m[1].trim();d=m[2]}
    else{const u=l.match(/^(.*?)[\s,、，\t(（\-–]*(?:unknown|\?|不明)\s*[)）]?\s*$/i);if(u&&u[1].trim())t=u[1].trim()}
    return{t:t.replace(/[\s,、，\t]+$/,''),y,d,on:false,st:'look'}}).filter(r=>r.t)}
async function flAL(q,type){const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({query:'query($q:String,$t:MediaType){Page(perPage:5){media(search:$q,type:$t,sort:SEARCH_MATCH){format episodes volumes duration countryOfOrigin coverImage{large}}}}',variables:{q,t:type}})});
  if(!r.ok)throw new Error('anilist '+r.status);const j=await r.json();const ms=((j.data&&j.data.Page&&j.data.Page.media)||[]);return ms.find(m=>m.countryOfOrigin==='JP')||ms[0]||null}
async function flIT(q,ent){const j=await(await fetch('https://itunes.apple.com/search?media='+(ent==='tvSeason'?'tvShow':'movie')+'&entity='+ent+'&limit=3&country=jp&lang=ja_jp&term='+encodeURIComponent(q))).json();return(j.results||[])[0]||null}
// Fills r.n (pages, or minutes for time) and r.how (where the number came from). Titles with nothing found are left for the student to type.
async function flLook(r){r.n=0;r.how='';r.c='';const y=r.y;
  try{if(y==='Manga'){const v=volOf(r.t);if(v!=null&&v<300){const b=(await gbSearch(r.t).catch(()=>[]))[0];if(b&&b.pages){r.n=b.pages;r.how=`${b.pages} pages, from Google Books`;r.c=b.c||''}else{r.n=FLMV;r.how='About one volume'}r.one=true}
      else{const m=await flAL(r.t,'MANGA');if(m){r.c=(m.coverImage||{}).large||'';if(m.volumes>1){r.n=m.volumes*FLMV;r.how=`About ${m.volumes} volumes, from AniList`}else if(m.volumes===1){r.n=FLMV;r.how='About one volume, from AniList'}}}}
    else if(y==='Novel'||y==='Graded reader'){const b=(await gbSearch(r.t).catch(()=>[]))[0];if(b){r.c=b.c||'';if(b.pages){r.n=b.pages;r.how=`${b.pages} pages, from Google Books`}}}
    else if(y==='Anime'){const m=await flAL(r.t,'ANIME');if(m){if(m.format==='MOVIE')r.y='Movie';r.c=(m.coverImage||{}).large||'';const e=m.episodes||(m.format==='MOVIE'?1:0),du=m.duration||(m.format==='MOVIE'?0:24);if(e&&du){r.n=e*du;r.how=e>1?`${e} episodes × ${du} min, from AniList`:`${du} min, from AniList`}}}
    else if(y==='Movie'){const x=await flIT(r.t,'movie').catch(()=>null);if(x&&x.trackTimeMillis){r.n=Math.round(x.trackTimeMillis/6e4);r.how=`${r.n} min, from Apple TV`;r.c=(x.artworkUrl100||'').replace(/\/\d+x\d+bb\./,'/600x600bb.')}
      else{const m=await flAL(r.t,'ANIME').catch(()=>null);if(m&&m.format==='MOVIE'&&m.duration){r.n=m.duration;r.how=`${m.duration} min, from AniList`;r.c=(m.coverImage||{}).large||''}}}
    else if(y==='Drama'){const x=await flIT(r.t,'tvSeason').catch(()=>null);if(x){r.c=(x.artworkUrl100||'').replace(/\/\d+x\d+bb\./,'/600x600bb.');if(x.trackCount){r.n=x.trackCount*45;r.how=`${x.trackCount} episodes × about 45 min, from Apple TV`}}}}
  catch(e){}r.st=r.n?'ok':'none';r.on=false}
// Draws the list into box. o.done(n) runs after the titles are saved (standalone sheet); in setup, flSave is called by the Next button.
function flBox(box,o){o=o||{};const L=o.rows||(o.rows=[]);let ty=o.ty||'Manga',q=[],busy=0;
  const run=()=>{while(busy<3&&q.length){const r=q.shift();busy++;flLook(r).then(()=>{busy--;rowUpd(r);run()})}};
  const add=()=>{const ta=box.querySelector('#flTa'),rs=flParse(ta.value,ty);if(!rs.length){ta.focus();return}const have=new Set([...st.finished.map(f=>f[2]),...L.map(r=>r.t)]);
    const nw=rs.filter(r=>!have.has(r.t)),sk=rs.length-nw.length;L.push(...nw);q.push(...nw);ta.value='';draw();run();if(sk)banner(sk===1?'One title was already there, so it was left out.':`${sk} titles were already there, so they were left out.`)};
  function lenHTML(r,i){const pg=flPages(r.y),lk=r.st==='look',val=r.n?(pg?r.n:Math.round(r.n/6)/10):'';
    return `<label class="flc"><input type="checkbox" data-fc="${i}"${r.on?' checked':''}${lk?' disabled':''}>Count</label><input class="fln" data-fn="${i}" inputmode="decimal" value="${val}" placeholder="${lk?'…':'0'}" aria-label="${pg?'Pages':'Hours'} for ${esc(r.t)}"${lk?' disabled':''}><span class="mute small">${pg?'pages':'hours'}</span>`}
  const howTxt=r=>r.st==='look'?'Looking it up…':r.typed?'':r.how?esc(r.how)+'. Change it if it looks off.':`Not found. Type the ${flPages(r.y)?'pages':'hours'} if you know them.`;
  // A finished lookup redraws only that row's count line, so typing elsewhere in the list isn't interrupted.
  function rowUpd(r){const i=L.indexOf(r),li=box.querySelector(`[data-fi="${i}"]`);if(!li)return;const se=li.querySelector('select');if(se&&se.value!==r.y)se.value=r.y;li.querySelector('.fll').innerHTML=lenHTML(r,i);li.querySelector('.flhow').innerHTML=howTxt(r);const sm=box.querySelector('.flsum');if(sm)sm.textContent=sumTxt()}
  function sumTxt(){const s=sum();return `${L.length} ${L.length===1?'title':'titles'}`+(s.p||s.m?`. Counting ${[s.p?s.p.toLocaleString()+' pages':'',s.m?flHrs(s.m):''].filter(Boolean).join(' and ')}.`:'. Nothing counted yet.')}
  function sum(){let p=0,m=0;L.forEach(r=>{if(!r.on||!r.n)return;flPages(r.y)?p+=r.n:m+=r.n});return{p,m}}
  function draw(){const s=sum();
    box.innerHTML=`<div class="lchips fltys" role="group" aria-label="Type for the titles you paste">${FLTY.map(([k,l])=>`<button type="button" data-fty="${k}" aria-pressed="${k===ty}">${l}</button>`).join('')}</div>
      <textarea id="flTa" rows="4" placeholder="${ty==='Manga'?'よつばと! 1, 2023\nハイキュー!!, 2021':ty==='Anime'?'葬送のフリーレン, 2024\nけいおん!':ty==='Movie'?'君の名は。, 2019\n千と千尋の神隠し':ty==='Drama'?'逃げるは恥だが役に立つ, 2022\nアンナチュラル':ty==='Game'?'ペルソナ5, 2020\nドラゴンクエストXI':'コンビニ人間, 2023\n魔女の宅急便'}" aria-label="Finished titles, one per line"></textarea>
      <div class="flrow0"><span class="mute small">One title per line. Add the year if you know it.</span><button type="button" id="flGo">Add to list</button></div>
      ${L.length?`<div class="flhead"><b>Count their pages and time?</b><span><button type="button" class="textbtn fla" data-fall="1">All</button><button type="button" class="textbtn fla" data-fall="0">None</button></span></div>
      <p class="mute small" style="margin:0 0 8px">Counted pages and hours go into your all-time totals and badges. Your streak and daily log stay as they are.${st.pre?` Your rough total of ${Math.round(st.pre).toLocaleString()} hours may already include some of these.`:''}</p>
      <ul class="fllist">${L.map((r,i)=>`<li class="flit" data-fi="${i}">
        <div class="flt"><input data-ft="${i}" value="${esc(r.t)}" aria-label="Title"><button type="button" class="x" data-fx="${i}" aria-label="Remove ${esc(r.t)}">×</button></div>
        <div class="flm"><select data-fy="${i}" aria-label="Type">${tyOpts(r.y)}</select><input data-fd="${i}" value="${esc(r.d)}" inputmode="numeric" maxlength="4" placeholder="Year" aria-label="Year finished, blank if unknown"></div>
        <div class="fll">${lenHTML(r,i)}</div><div class="mute small flhow">${howTxt(r)}</div></li>`).join('')}</ul>
      <p class="small flsum">${sumTxt()}</p>`:''}
      ${o.solo&&L.length?`<button type="button" class="prim" id="flSave" style="width:100%;margin-top:6px">Add ${L.length} to my shelf</button>`:''}`;
    if(o.onDraw)o.onDraw(L.length)}
  box.onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.fty){ty=b.dataset.fty;o.ty=ty;const v=box.querySelector('#flTa').value;draw();box.querySelector('#flTa').value=v;return}
    if(b.id==='flGo')return add();
    if(b.dataset.fx){L.splice(+b.dataset.fx,1);return draw()}
    if(b.dataset.fall){const on=b.dataset.fall==='1';L.forEach(r=>{if(r.st!=='look')r.on=on&&!!r.n});return draw()}
    if(b.id==='flSave'){const n=flSave(L);if(o.done)o.done(n)}};
  box.onchange=e=>{const t=e.target,i=+(t.dataset.ft||t.dataset.fy||t.dataset.fd||t.dataset.fc||t.dataset.fn),r=L[i];if(!r)return;
    // Text boxes and the checkbox update in place, so tabbing through the list keeps its place.
    if(t.dataset.ft!=null){r.t=t.value.trim()||r.t;t.value=r.t}
    else if(t.dataset.fy!=null){r.y=t.value;r.st='look';r.on=false;r.typed=false;rowUpd(r);flLook(r).then(()=>rowUpd(r));return}
    else if(t.dataset.fd!=null){const v=t.value.trim();r.d=/^(19|20)\d{2}$/.test(v)?v:'';t.value=r.d}
    else if(t.dataset.fc!=null){r.on=t.checked;if(r.on&&!r.n){const n=box.querySelector(`[data-fn="${i}"]`);if(n)n.focus()}}
    else if(t.dataset.fn!=null){const v=Math.max(0,parseFloat(t.value.replace(/,/g,''))||0);r.n=flPages(r.y)?Math.round(v):Math.round(v*60);r.on=r.n>0;r.typed=true;const c=box.querySelector(`[data-fc="${i}"]`);if(c)c.checked=r.on;const hw=t.closest('li').querySelector('.flhow');if(hw)hw.innerHTML=howTxt(r)}
    const sm=box.querySelector('.flsum');if(sm)sm.textContent=sumTxt()};
  box.addEventListener('keydown',e=>{if(e.target.id==='flTa'&&e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();add()}});
  draw();q.push(...L.filter(r=>r.st==='look'));run();return{rows:L,draw}}
// Saves the listed titles to the shelf and adds counted time to hours from before. Returns how many were added.
function flSave(L){let n=0,mins=0,pages=0;const today_=key(today());L.forEach(r=>{if(!r.t)return;const m={};if(r.c)m.c=r.c;
    if(r.on&&r.n){if(flPages(r.y)){m.p=r.n;pages+=r.n}else{m.min=r.n;mins+=r.n}}
    if(r.y==='Manga'&&!r.one&&volOf(r.t)==null)m.s=r.t;const d=r.d&&r.d<=today_.slice(0,4)?r.d:'';
    st.finished.push([d,r.y,r.t,...(Object.keys(m).length?[m]:[])]);n++});
  if(!n)return 0;st.finished.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);if(mins)st.pre=Math.round(((st.pre||0)+mins/60)*10)/10;L.length=0;refresh();
  banner(`Added ${n} ${n===1?'title':'titles'} to your shelf`+(pages||mins?`, counting ${[pages?pages.toLocaleString()+' pages':'',mins?flHrs(mins):''].filter(Boolean).join(' and ')}.`:'.'));return n}
function flOpen(){const sh=lsheet(`<h3>Add finished titles<button class="x" data-close aria-label="Close">×</button></h3><div id="flBox"></div>`,()=>{});
  flBox(sh.el.querySelector('#flBox'),{solo:true,done:n=>{if(n){sh.close();try{confetti(center(),60,1.2)}catch(e){}}}});setTimeout(()=>{const t=sh.el.querySelector('#flTa');if(t)t.focus()},40)}
if($('flAdd'))$('flAdd').onclick=flOpen;

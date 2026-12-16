// ---------- Genki chapters: what to do at the end of each lesson, from the ATLJapanese learning path ----------
// After each chapter: grammar drills, the dialogue video, two graded readers, My Kikitori listening (Genki I), the workbook's listening and reading, and the chapter review.
// Mock JLPT N5 after lesson 12 (Genki I) and N4 after lesson 23 (Genki II). Ticks live in st.genkiL and sync with the profile.
// Dialogue videos are the official ones on genki3.japantimes.co.jp (The Japan Times).
const GKT=[['新[あたら]しい友達[ともだち]','New Friends'],['買[か]い物[もの]','Shopping'],['デートの約束[やくそく]','Making a Date'],['初[はじ]めてのデート','The First Date'],
 ['沖縄[おきなわ]旅行[りょこう]','A Trip to Okinawa'],['ロバートさんの一日[いちにち]',"A Day in Robert's Life"],['家族[かぞく]の写真[しゃしん]','Family Picture'],['バーベキュー','Barbecue'],
 ['かぶき','Kabuki'],['冬休[ふゆやす]みの予定[よてい]','Winter Vacation Plans'],['休[やす]みの後[あと]で','After the Vacation'],['病気[びょうき]','Feeling Ill'],
 ['アルバイト探[さが]し','Looking for a Part-time Job'],['バレンタインデー',"Valentine's Day"],['長野[ながの]旅行[りょこう]','A Trip to Nagano'],['忘[わす]れ物[もの]','Lost and Found'],
 ['ぐちとうわさ話[ばなし]','Grumble and Gossip'],['ジョンさんのアルバイト',"John's Part-time Job"],['出迎[でむか]え','Meeting the Boss'],['メアリーさんの買[か]い物[もの]','Mary Goes Shopping'],
 ['どろぼう','Burglar'],['日本[にほん]の教育[きょういく]','Education in Japan'],['別[わか]れ','Good-bye']];
// The Vimeo videos only play inside Genki's own page, so the button opens that page (no per-lesson links there).
const GK_VID='https://genki3.japantimes.co.jp/en/student/dialoguevideo.html';
// Graded readers: Jeff's Drive folders "Genki I Graded Readers" and "Genki II Graded Readers", two PDFs per lesson ([file id, title]).
// Only students the teacher approves can read them (clslib.js).
const GKR=[[['1YSV2ZS_Ij-e3mfdUBKxcHfVI3ZAtxjjI','メアリーさんのともだち'],['1M3zpVyn6LU_sT-UMMb7W5DlHpVjyDySR','はじめまして']],
 [['1QcQPUcgR6c_ZmuCapeG5d_IFYNUHV9C5','さくらだいがく'],['1UfyTxTvr6O6WJNplugG4-COb75LlceKT','100えんショップ']],
 [['1iEkY6zuGXO2Vm_oZF_0xbM5_7Zf5xpo3','今日は日曜日'],['1rgtEx7eOCpD2QZJZhgm8g_T-KxFR8tjU','おかえりなさい']],
 [['1tmAXJWuEu42watvhn14pLxGguWsxJWfD','たけしさんの週末'],['109A3vtE-lvn9Wy-krx0R2fZ8xJ0HFODP','ロバートさんのゴールデンウィーク']],
 [['1juG5hwyfpYaEoGqU6-9JZ92qpDKAvOVY','沖縄旅行'],['1ZRyswTk-579cWcgQ2NEgefPJYc_8wEBS','動物の島']],
 [['1uoFMiiiNHSZTS1C-K2LnpTqGkFM_GeCS','クラス旅行 ー奈良ー'],['1kkYZI4YPULjay7PUi1utGST_yHlhqu6u','バザー']],
 [['1UF6Ad3wb_fKilbrbZXkmZK2fE13GaLFQ','ソラさんの猫'],['1YFeRjwd_GbEmqK5gZCgKMW3zSN62EZvA','塾がきらい']],
 [['1NdN7oCD9ps5YXpkOS1m28ZsJRBzDvlqH','つりに行きましょう'],['1ef4z5ikxLUTNKJTajmqGCMqOkwOzrM1z','大阪・道頓堀']],
 [['1scwPM3VU2m7s_zVbxiA8HFa08xdbliiS','花見'],['1IRMb4YECObSR9fWYXOlZJFcgwO1nacN7','学校のトイレ']],
 [['1jjAzuSaJlJqugpZvmCqrbTMjqB-27oD6','メアリーさん、相撲を見る'],['19o0s6mJdGtJfyHyy4g6vRhz8HBiG0sFO','ウデイさんの冬休み']],
 [['1ekk7N6FOCsJGvAIMYjLftbQ1gU_TuWT1','ロバートさんのお兄さん'],['1xU0DnscYzfwTVVH1ffwpuUKNTeLGB9tQ','ゆいさんの夢']],
 [['1Yzp4hHwZ_KOkqwVdqFUyLUo2XFovz1Vn','ジョンさんのアパート'],['1h4gs6N-es4fK_grO0ijLer2KtC2nBi7Y','ホームシックのメアリーさん']],
 [['1Oq-Y3zi0PTrl14lPJWBq5cZQDn_IIyAe','大分の温泉'],['1ImfFaTLrFdnTZi33uFnlBF2YGqs8ZQaa','ロバートさんのサークル']],
 [['13cL4CvR1wjuT7rDOdT9N_ngjJ-AaGJU_','りんごと兄弟'],['1a7OmRAhhMzyIFxwhDzHSo7A2bbbyYjeX','京都でお願いをしましょう']],
 [['1U6V5TqvTcPJzycPX3tUOhHIOG8L8eOt6','マスクの女の子'],['13AykXsqRXk09DEKrqZ1Hezm2e1lmmMi-','金沢の文化と歴史']],
 [['18ugj7zt0nOkOuLV_iwiClxnv5Ae911Se','スノーモンキー'],['1bw07mCNMaj98eL1z0Rt-F5BB0t9yMf71','彦一の話']],
 [['1UptpJPIjP7fmdIMMt1DX6LW-VpXR70Sw','先生の時計'],['1-WH1KA6Vsb6iuTcKuvdF9fvEmclcyavG','歌舞伎の歴史']],
 [['1i9r_7G1PBQqWol6fZt_i9COuofCuFdTY','メリーさんの電話'],['1VZMElrbeZsw6iJVicrCTDrHPbLMBnMiq','将来さん']],
 [['1Gua_bxWZLRGg0VRvCi9VIMJ9Yx8szp1d','鉢かぶり姫'],['1xpCKUJw-iN7FjtVqscQ5UO6lUPEu-gww','日本のおもしろい妖怪']],
 [['1dgKUj-H7D08Bd-ajWqb4s3fnyogf-CtA','湯布院 ー小さい町の大きい夢ー'],['1IELM4DHfE_T0I7Wl7j2tImR2odCT2CE1','かっぱの話']],
 [['1epE8aEP2P1FmQXgSzfzMNV7oej5HefUu','犬寺'],['1weXK4Rn4iYnRTEgUq-djTnFXz0w2kulh','落語「死神」']],
 [['11K774gNgVbnvr4QZwuJ_aViXQYvGwoJh','猿の手'],['1FQfYkvnUXcqJIuYY7c-w96xG0sqVWPiZ','吉備真備の伝説']],
 [['1vDARzZ5OTQbyI2958sdXzoQZFkK0uT03','うば捨て山'],['12sY-hFq7DyxgBDwBmy80u2zI4-ygdtyO','やなせたかしとアンパンマン']]];
const GK_TESTS='https://www.jlpt.jp/e/samples/sampleindex.html';
// Items a student ticks, per lesson. Grammar drills tick themselves from the drills. My Kikitori (mykikitori.com) is free listening practice for Genki I, lessons 1-12.
const GKI=l=>[{id:'v',n:'Dialogue video',s:'Lesson '+l+' on the Genki site',a:'Watch',u:GK_VID},
 ...GKR[l-1].map((r,i)=>({id:'r'+(i+1),n:'Reader '+(i+1),s:r[1],a:'Read',u:'https://drive.google.com/file/d/'+r[0]+'/view',g:r[0]})),
 ...(l<=12?[{id:'k',n:'Listening',s:'My Kikitori',a:'Listen',u:'https://www.mykikitori.com/lesson-'+l}]:[]),
 {id:'wl',n:'Workbook listening',s:'聞く練習'},{id:'wr',n:'Workbook reading',s:'読み書き'},{id:'cr',n:'Chapter review',s:'#genki-chapter-review'}];
const GKM={12:{lv:'N5',book:'Genki I',k:500,w:1100},23:{lv:'N4',book:'Genki II',k:800,w:1900}};
const gkN=l=>GKI(l).length+1;
function GKL(){if(!st.genkiL||typeof st.genkiL!=='object')st.genkiL={};const g=st.genkiL;if(!g.c||typeof g.c!=='object')g.c={};return g}
const gkDr=l=>GDRILLS.map((d,i)=>d.l===l?i:-1).filter(i=>i>=0);
function gkDrills(l){const L=GL(),ix=gkDr(l);return{ix,done:ix.filter(i=>L.g[gPid(i)]).length}}
function gkCount(l){const c=GKL().c[l]||{},d=gkDrills(l);return GKI(l).filter(x=>c[x.id]).length+(d.done>=d.ix.length?1:0)}
const gkMock=lv=>(st.mock||[]).filter(x=>x.lv===lv).sort((a,b)=>a.d<b.d?1:-1)[0]||null;
// The lesson to show first: the one the student last worked on, or the next one once it's all done.
function gkCur(){const g=GKL();let l=+g.cur||0;if(!l){const t=Object.keys(g.c).map(Number).filter(n=>n>=1&&n<=23);l=t.length?Math.max(...t):1}
  if(gkCount(l)>=gkN(l)){if(GKM[l]&&!gkMock(GKM[l].lv))return{m:l};if(l<23)return{l:l+1,next:true}}return{l}}
const gkBook=l=>l<=12?'Genki I':'Genki II';
function gkHero(){const c=gkCur();
  if(c.m){const M=GKM[c.m];return`<section class="card gkhero"><h2>Genki chapters <span class="jp">元気</span></h2>
   <div class="knnext"><div><p class="mute small">${M.book} done</p><h3>Mock JLPT ${M.lv}</h3></div><button type="button" class="prim" data-gk="m${c.m}">Open</button></div>
   <button type="button" class="knlink" data-gg="genki">All lessons</button></section>`}
  const l=c.l,n=gkCount(l),T=GKT[l-1];
  return`<section class="card gkhero"><h2>Genki chapters <span class="jp">元気</span></h2>
   <p class="mute small">What to do at the end of each lesson.</p>
   <div class="knnext"><div><p class="mute small">${c.next?'Next · ':''}Lesson ${l} · ${n} of ${gkN(l)} done</p><h3 lang="ja">${gRuby(T[0])}</h3></div><button type="button" class="prim" data-gk="l${l}">Open</button></div>
   <button type="button" class="knlink" data-gg="genki">All lessons</button></section>`}
function gkListView(){const row=l=>{const n=gkCount(l),N=gkN(l);return`<button type="button" class="grpt gkrow" data-gk="l${l}"><span><b>${l}</b> <span lang="ja">${gRuby(GKT[l-1][0])}</span></span><em class="${n>=N?'':'mute'}">${n>=N?'✓':n?n+'/'+N:''}</em></button>`};
  const ms=l=>{const M=GKM[l],r=gkMock(M.lv);return`<button type="button" class="grpt gkrow gkms" data-gk="m${l}"><span>Mock JLPT ${M.lv}</span><em>${r?'✓':''}</em></button>`};
  const book=(a,b,t)=>`<section class="card grles"><h3 class="grh">${t}</h3>${Array.from({length:b-a+1},(_,i)=>row(a+i)).join('')}${ms(b)}</section>`;
  return`<div class="grtop"><b>Genki chapters</b><button type="button" data-gg="home">Back</button></div>${book(1,12,'Genki I')}${book(13,23,'Genki II')}`}
function gkLessonView(l){const T=GKT[l-1],c=GKL().c[l]||{},d=gkDrills(l),dOK=d.done>=d.ix.length;
  if(gvBase())clCheck(false).then(ch=>{if(ch&&gV.v==='gk')grDraw()});
  const row=x=>{const on=!!c[x.id],L=x.g?clGenkiLink(x.g,x.u):{href:x.u||''},link=L.href;
    return`<div class="gkitem${on?' on':''}"><label class="chkrow"><input type="checkbox" data-gkc="${x.id}" ${on?'checked':''}><span>${esc(x.n)}${x.s?`<small class="mute" lang="ja">${esc(x.s)}</small>`:''}</span></label>${link?`<a class="gkgo" href="${link}" target="_blank" rel="noopener"${L.gkr?` data-gkr="${esc(L.gkr)}"`:''}>${x.a}</a>`:''}</div>`};
  return`<div class="grtop"><span class="mute small">Lesson ${l} · ${gkBook(l)}</span><button type="button" data-gg="genki">Back</button></div>
  <section class="card"><h2 class="grpth" lang="ja">${gRuby(T[0])}</h2><p class="mute small">${esc(T[1])}</p>
   <div class="gkitem${dOK?' on':''}"><div class="chkrow"><span class="gkauto" aria-hidden="true">${dOK?'✓':d.done+'/'+d.ix.length}</span><span>Grammar drills<small class="mute">In this tab</small></span></div><button type="button" class="gkgo" data-gk="d${l}">${dOK?'Again':'Start'}</button></div>
   ${GKI(l).map(row).join('')}
   <p class="mute small gkfoot">Your teacher gives you the workbook. The chapter review is in the ATLJapanese Discord.</p></section>
  ${GKM[l]?`<button type="button" class="prim knwide" data-gk="m${l}">Next: mock JLPT ${GKM[l].lv}</button>`:l<23?`<button type="button" class="knlink" data-gk="l${l+1}">Lesson ${l+1}</button>`:''}`}
function gkMockView(l){const M=GKM[l],r=gkMock(M.lv),e=r&&typeof mockEst==='function'?mockEst(r):null,w=+st.words||0,k=+st.kanji||0;
  const when=r?parse(r.d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
  return`<div class="grtop"><span class="mute small">After ${M.book}</span><button type="button" data-gg="genki">Back</button></div>
  <section class="card"><h2>Mock JLPT ${M.lv} <span class="jp">模試</span></h2>
   <p class="small">Review for a class or two, then take a full ${M.lv} practice test, timed, start to finish. There's no grade. It shows what you've got down and what needs review.</p>
   ${r?`<p class="small gkdone">✓ Logged ${when}${e?`, about ${e.tot}/180`:''}</p>`:''}
   <div class="knbtns"><a class="gkgo prim" href="${GK_TESTS}" target="_blank" rel="noopener">Find a test</a><button type="button" data-gk="s${l}">${r?'Log another':'Log my score'}</button></div></section>
  <section class="card"><h3>${M.book} goal</h3><p class="small">About ${M.k.toLocaleString()} kanji and ${M.w.toLocaleString()} words.${w||k?` You know ${k.toLocaleString()} kanji and ${w.toLocaleString()} words.`:''}</p>
   ${l===23?'<p class="small">Next is Stage II. Ask Jeff-sensei about the 3rd year class.</p>':''}</section>`}
// The next drill in the same lesson that isn't done yet, or -1.
function gkNextIn(D){const L=GL();return gkDr(D.back.l).find(j=>j!==D.i&&!L.g[gPid(j)])??-1}
function gkAfterMock(){if(gV&&gV.v==='gkm')grDraw()}
// ---------- Events ----------
(()=>{const p=$('p-grammar');if(!p)return;const go=v=>{gV=v;grDraw();scrollTo(0,0)};
  p.addEventListener('click',e=>{const b=e.target.closest('[data-gk]');if(!b)return;const a=b.dataset.gk,t=a[0],l=+a.slice(1);
    if(t==='l'){GKL().cur=l;save();go({v:'gk',l})}
    else if(t==='m')go({v:'gkm',l});
    else if(t==='s')mockOpen(GKM[l].lv);
    else if(t==='d'){const d=gkDrills(l),L=GL(),i=d.ix.find(j=>!L.g[gPid(j)]);gStartPoint(i!=null?i:d.ix[0]);gD.back={v:'gk',l}}});
  p.addEventListener('change',e=>{const x=e.target;if(!x.dataset||!x.dataset.gkc||!gV||gV.v!=='gk')return;const g=GKL(),l=gV.l,c=g.c[l]||(g.c[l]={});
    if(x.checked)c[x.dataset.gkc]=key(today());else delete c[x.dataset.gkc];if(!Object.keys(c).length)delete g.c[l];g.cur=l;save();grDraw()})})();

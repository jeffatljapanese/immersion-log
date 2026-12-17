// ---------- Japanese labels (optional, per device) ----------
// Swaps exact English labels for Japanese. Settings and import instructions stay in English so setup steps stay clear.
// To change a word, edit JAL below. Keys are the English text exactly as shown.
const JAL={'Your year':'1年のまとめ','Google Drive':'Googleドライブ','This device':'この端末',"★ marks Jeff-sensei's picks. Time counts toward Reading.":'★はJeff先生のおすすめ。時間は読書に記録されます。',"★ marks Jeff-sensei's picks. Time counts toward Listening.":'★はJeff先生のおすすめ。時間は聴解に記録されます。','day streak':'日連続','Not signed in':'未ログイン','Reconnect':'再接続','Saved':'保存済み','Saving…':'保存中…','Tap to reconnect':'タップして再接続','Offline':'オフライン',
 'Today':'今日','Progress':'成長','Library':'作品','Charts':'グラフ',
 'Daily goal':'1日の目標','This week':'今週','Daily goal met':'今日の目標達成','No daily goal':'1日の目標なし','Nothing logged yet today':'今日はまだ記録なし','Clear':'クリア','min':'分','Weekly goal':'週の目標','hours':'時間',
 'Timer':'タイマー','Listening':'リスニング','Reading':'リーディング','SRS & Grammar':'SRS・文法','SRS and Grammar':'SRS・文法',
 'Start it when your episode, chapter or reviews begin.':'エピソードや章、復習を始めたらスタート。','Start':'スタート','Pause':'一時停止','Resume':'再開','Stop and save':'止めて保存','Paused.':'一時停止中。','Running. It keeps counting if your screen locks.':'計測中。画面がロックされても止まりません。',
 'Log time manually':'手入力','Log time':'手入力','today':'今日','Daily goal, in minutes':'1日の目標（分）','Anime, dramas, movies, podcasts, YouTube':'アニメ、ドラマ、映画、ポッドキャスト、YouTube','Graded readers, manga, novels, games':'多読本、漫画、小説、ゲーム','Jiten reviews, Genki or Quartet study':'Jitenの復習、げんきやQuartetの勉強',
 "Which title was this time for?":'この時間はどの作品？','Optional. Only new minutes count. Change 1:00 to 1:30 and the title gets 30 minutes.':'任意。増えた分だけが入ります。1:00を1:30にすると、作品には30分。','No specific title':'特になし','Type minutes or hours: 45, 1:30 or 1.5h.':'分か時間で入力：45、1:30、1.5h','Now at':'今','Save day':'保存','Type 45, 1:30 or 1.5h':'45、1:30、1.5h のように入力',
 'Share your week':'今週を共有','Copies a short summary you can paste in Discord.':'Discordに貼れる短いまとめをコピーします。','Copy my week':'今週をコピー','Preview':'プレビュー',
 'Averages':'平均','7-day average':'7日間の平均','30-day average':'30日間の平均','Past year average':'過去1年の平均','All-time hours':'累計時間','Personal records':'自己ベスト',
 'Stage':'段階','Focus at this stage':'この段階でやること','Known words':'知っている単語','Known kanji':'知っている漢字','I can read hiragana and katakana':'ひらがなとカタカナが読める','Show my pace to the next stage':'次の段階までのペースを表示',
 'Fundamentals':'基礎','Beginner':'初級','Intermediate':'中級','Advanced':'上級','Fluent':'流暢','Native':'ネイティブ','Academic':'アカデミック',
 'Last month':'先月','Copy my year':'今年をコピー','Preview my week':'今週のプレビュー','Badges':'バッジ','Day':'日付','Month':'月','Year only':'年だけ','Date unknown':'日付不明','Change date':'日付を変更','Finished on':'完了日',
 '+ Add a title':'＋作品を追加','Reading and watching now':'途中の作品','Finished':'完了','Mark finished':'完了にする','Shelf':'本棚','Stats':'統計','Year':'年間','Group manga by series':'漫画をシリーズでまとめる',
 'All':'すべて','Manga':'漫画','Books':'本','Anime':'アニメ','Live action':'実写','Movies':'映画','Anime series':'アニメ','Dorama':'ドラマ','Games':'ゲーム','YouTube and podcasts':'YouTubeとポッドキャスト',
 'Time':'時間','Titles':'作品','Copy for Discord':'Discord用にコピー','Titles finished by month':'月別の完了作品','Pages finished by month':'月別のページ数',
 'Past year':'過去1年','Last 90 days':'過去90日','Hours by month':'月別の時間','Days by month':'月別の日数','By weekday':'曜日別','Mix by month':'月別の内訳','Words by month':'月別の単語','Reading speed':'読書速度','Characters by month':'月別の文字数','By year':'年別','All time':'全期間','Total hours':'合計時間','Immersion':'イマージョン','SRS and Grammar ':'SRS・文法',
 'Acquired':'習得','Change goal':'目標を変更','Done':'完了','Update my known words and kanji':'知っている単語と漢字を更新','Go to Today':'今日へ','Your averages start with your first log':'最初の記録から平均が出ます','Time a session or add minutes on Today, and this fills in.':'今日のページで時間を記録すると、ここに表示されます。'};
const JA_RE=[[/^of (\S+) today$/,'目標 $1'],[/^(\S+) to go today$/,'今日あと $1'],[/^longest: (\d+) days?$/,'最長 $1日'],[/^This week · (\d+) of 7 days$/,'今週 · 7日中$1日'],[/^(\d+:\d\d) of (\d+:\d\d)$/,'$1 / $2']];
const jaOrig=new WeakMap();let jaObs=null;
const jaOn=()=>{try{return localStorage.getItem(STORE+'-ja')==='1'}catch(e){return false}};
function jaText(n){const raw=jaOrig.has(n)?jaOrig.get(n):n.nodeValue,t=raw.trim();if(!t)return;let out=JAL[t];
  if(out==null)for(const [re,rep] of JA_RE)if(re.test(t)){out=t.replace(re,rep);break}
  if(out==null)return;if(!jaOrig.has(n))jaOrig.set(n,raw);const v=raw.replace(t,out);if(n.nodeValue!==v)n.nodeValue=v}
function jaWalk(root){if(!root)return;if(root.nodeType===3){if(!(root.parentElement&&root.parentElement.closest('#settings,#rTxt,#mView,script,style,textarea,pre,option,select')))jaText(root);return}
  if(root.nodeType!==1||root.closest('#settings,#rTxt,#mView,script,style,textarea,pre,option,select'))return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))if(!(n.parentElement&&n.parentElement.closest('#settings,#rTxt,#mView,pre,option,select')))jaText(n)}
function jaRestore(){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))if(jaOrig.has(n)){n.nodeValue=jaOrig.get(n);jaOrig.delete(n)}}
function jaApply(){const on=jaOn();document.body.classList.toggle('ja',on);document.documentElement.lang=on?'ja':'en';if(jaObs){jaObs.disconnect();jaObs=null}
  if(!on){jaRestore();return}jaWalk(document.body);
  jaObs=new MutationObserver(ms=>{jaObs.disconnect();ms.forEach(m=>{if(m.type==='characterData'){jaOrig.delete(m.target);jaWalk(m.target)}else m.addedNodes.forEach(jaWalk)});jaObs.observe(document.body,{subtree:true,childList:true,characterData:true})});
  jaObs.observe(document.body,{subtree:true,childList:true,characterData:true})}
function jaInit(){const b=$('jaSet');if(b){b.checked=jaOn();b.onchange=()=>{try{localStorage.setItem(STORE+'-ja',b.checked?'1':'0')}catch(e){}jaApply()}}jaApply()}

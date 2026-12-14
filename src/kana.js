// ---------- Kana: learn hiragana and katakana one column at a time ----------
// Follows the ATLJapanese kana routine: hiragana column, then the same column in katakana, then everything so far in one pile.
// Phase 1: play each sound, say it back, write it 5-10 times. Phase 2: flashcards by recognition until each kana takes 1-2 seconds.
// Progress lives in st.kanaL and syncs with the profile. Each card's id is the kana itself, and kanaL.k keeps its history,
// so a spaced-repetition scheduler (like the FSRS one in srs.js) could take over reviews later.
const KROWS=[
 {id:'a',h:'あいうえお',k:'アイウエオ',r:['a','i','u','e','o'],snd:['"a" in father','"i" in machine','"oo" in good','"e" in egg','"o" in old'],note:'Japanese has only these five vowel sounds. Every other kana is a consonant plus one of them.'},
 {id:'k',h:'かきくけこ',k:'カキクケコ',r:['ka','ki','ku','ke','ko'],snd:['"ka" in karma','"key"','"coo"','"ke" in kelp','"co" in coat']},
 {id:'s',h:'さしすせそ',k:'サシスセソ',r:['sa','shi','su','se','so'],snd:['"sa" in salsa','"shee" in sheep','"sue"','"se" in sell','"so" in soda'],note:'し is spelled shi, not si.'},
 {id:'t',h:'たちつてと',k:'タチツテト',r:['ta','chi','tsu','te','to'],snd:['"ta" in taco','"chee" in cheese','"tsu" in tsunami','"te" in telescope','"to" in toe'],note:'つ is new for English speakers. Say it as one beat. ち is spelled chi and つ is spelled tsu.'},
 {id:'n',h:'なにぬねの',k:'ナニヌネノ',r:['na','ni','nu','ne','no'],snd:['"na" in nachos','"nee" in needle','"noo" in noodle','"ne" in Nelly','"no" in nose']},
 {id:'h',h:'はひふへほ',k:'ハヒフヘホ',r:['ha','hi','fu','he','ho'],snd:['"ha" in haha','"he"','soft, between f and h','"he" in help','"ho ho ho"'],note:'ふ is a soft breath, like blowing gently. The lips don\'t touch the teeth.'},
 {id:'m',h:'まみむめも',k:'マミムメモ',r:['ma','mi','mu','me','mo'],snd:['"ma"','"me"','"moo"','"me" in mess','"mo" in more']},
 {id:'y',h:'やゆよ',k:'ヤユヨ',r:['ya','yu','yo'],snd:['"ya" in yacht','"you"','"yo" in yo-yo'],note:'Only three. The old yi and ye are gone.'},
 {id:'r',h:'らりるれろ',k:'ラリルレロ',r:['ra','ri','ru','re','ro'],snd:['a tongue tap, between r and l','','','',''],note:'Not an English r. It\'s a quick tap of the tongue, between r and l.'},
 {id:'w',h:'わをん',k:'ワヲン',r:['wa','o','n'],snd:['"wa" in wasabi','like お','n'],note:'を sounds like お and is used almost only as a particle. Type it as wo. ん is the only kana that\'s just a consonant. Type it as nn before a vowel or y.'}];
// The 20 columns in teaching order: あ, ア, か, カ ...
const KCOLS=KROWS.flatMap(R=>[{id:R.id,R,s:'h',ks:[...R.h]},{id:R.id.toUpperCase(),R,s:'k',ks:[...R.k]}]);
const KCOL=Object.fromEntries(KCOLS.map(c=>[c.id,c]));
const KROM={};KROWS.forEach(R=>{[...R.h].forEach((c,i)=>KROM[c]=R.r[i]);[...R.k].forEach((c,i)=>KROM[c]=R.r[i])});
// Diacritics, small kana and the sounds built from them, for romaji and the spelling drills.
(()=>{const add=(h,k,r)=>{[...h].forEach((c,i)=>KROM[c]=r[i]);[...k].forEach((c,i)=>KROM[c]=r[i])};
  add('がぎぐげご','ガギグゲゴ',['ga','gi','gu','ge','go']);add('ざじずぜぞ','ザジズゼゾ',['za','ji','zu','ze','zo']);add('だぢづでど','ダヂヅデド',['da','ji','zu','de','do']);
  add('ばびぶべぼ','バビブベボ',['ba','bi','bu','be','bo']);add('ぱぴぷぺぽ','パピプペポ',['pa','pi','pu','pe','po']);add('ゔ','ヴ',['vu']);
  add('ぁぃぅぇぉゃゅょゎ','ァィゥェォャュョヮ',['a','i','u','e','o','ya','yu','yo','wa'])})();
const KSMALL=new Set([...'ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ']);
// Kana to romaji, the way Jeff's handouts write it: shi, chi, tsu, fu, gakkou, okaasan, koohii.
function kRoma(s){let o='',dbl=false;const a=[...s];
  for(let i=0;i<a.length;i++){const c=a[i];
    if(c==='っ'||c==='ッ'){dbl=true;continue}
    if(c==='ー'){const v=(o.match(/[aiueo](?=[^aiueo]*$)/)||[''])[0];o+=v;continue}
    let r=KROM[c];if(r===undefined){o+=c;continue}
    if(c==='を'||c==='ヲ')r='o';
    const nx=a[i+1];
    if(nx&&KSMALL.has(nx)&&!KSMALL.has(c)){const sr=KROM[nx];
      if(/[ゃゅょャュョ]/.test(nx)){r=/^(shi|chi|ji)$/.test(r)?r.slice(0,-1)+sr.slice(1):r.slice(0,-1)+sr}
      else r=(r==='u'?'w':r.replace(/[aiueo]$/,''))+sr;i++}
    if(c==='ん'||c==='ン'){const n2=a[i+1],nr=n2&&KROM[n2];r=nr&&/^[aiueoy]/.test(nr)?"n'":'n'}
    if(dbl){r=(r.startsWith('ch')?'t':r[0])+r;dbl=false}
    o+=r}
  return o}
// Word lists. Each entry: kana|kanji|meaning|romaji (romaji only where kRoma would get it wrong).
const kW=s=>s.split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const[k,j,m,r]=x.split('|');return{k,j:j||'',m:m||'',r:r||kRoma(k)}});
const KWROW={
 a:kW('あい|愛|love;いえ|家|house;え|絵|picture;うえ|上|up, above;あお|青|blue (noun);あおい|青い|blue;あう|会う|to meet;おい|甥|nephew'),
 A:kW('エア||air;ウエア||sportswear'),
 k:kW('ここ||here;いく|行く|to go;かく|書く|to write;きく|聞く|to listen;かう|買う|to buy;かお|顔|face;こえ|声|voice;えき|駅|station;あか|赤|red (noun);あかい|赤い|red;いけ|池|pond;あき|秋|fall (autumn);かき|柿|persimmon;こい|鯉|carp'),
 K:kW('ココア||cocoa;キウイ||kiwi;イカ||squid;カカオ||cacao;エコ||eco-friendly;ケア||care'),
 s:kW('すし|寿司|sushi;すき|好き|liked, favorite;そこ||there;あさ|朝|morning;あし|足|foot, leg;いす|椅子|chair;かさ|傘|umbrella;せかい|世界|world;おかし|お菓子|sweets, snacks;しお|塩|salt;さけ|酒|alcohol, sake;うそ|嘘|lie;うし|牛|cow;いし|石|stone;あせ|汗|sweat'),
 S:kW('アイス||ice cream;スイカ||watermelon;キス||kiss;アクセス||access;サクセス||success;スイス||Switzerland;オアシス||oasis;サイ||rhinoceros'),
 t:kW('て|手|hand;いち|一|one;くち|口|mouth;くつ|靴|shoes;つき|月|moon;とし|年|year;そと|外|outside;した|下|down, below;うた|歌|song;つくえ|机|desk;ちち|父|(my) father;たかい|高い|tall, expensive;ちかい|近い|near;あつい|暑い|hot (weather);たか|鷹|hawk;たけ|竹|bamboo'),
 T:kW('テスト||test;テキスト||textbook;コスト||cost;タイツ||tights;タコ||octopus;タコス||tacos;タイ||Thailand;ツイスト||twist'),
 n:kW('なに|何|what;なか|中|inside;なな|七|seven;いぬ|犬|dog;ねこ|猫|cat;にく|肉|meat;なつ|夏|summer;くに|国|country;おかね|お金|money;おなか||stomach;あに|兄|(my) older brother;あね|姉|(my) older sister;ねつ|熱|fever;ぬの|布|cloth'),
 N:kW('テニス||tennis;サウナ||sauna;ツナ||tuna;ネクタイ||necktie;カニ||crab;テクノ||techno;ナイス||nice'),
 h:kW('はい||yes;ひと|人|person;はな|花|flower;はなす|話す|to speak;ひとつ|一つ|one (thing);ふたつ|二つ|two (things);はち|八|eight;ふく|服|clothes;はこ|箱|box;はし|橋|bridge;ふね|船|boat;ほし|星|star;ほそい|細い|thin;ひくい|低い|low;へた|下手|unskilled'),
 H:kW('ハウス||house;ホスト||host;ソフト||software;シフト||shift (at work);ヘア||hair;ハイテク||high tech;ハイチ||Haiti'),
 m:kW('いま|今|now;まえ|前|front, before;なまえ|名前|name;め|目|eye;みみ|耳|ear;あたま|頭|head;みせ|店|shop;みち|道|road;まち|町|town;もの|物|thing;かみ|紙|paper;うみ|海|sea;さむい|寒い|cold (weather);むし|虫|insect;くま|熊|bear;まめ|豆|bean;もも|桃|peach'),
 M:kW('スマホ||smartphone;メモ||memo, note;マイク||microphone;マスク||mask;アニメ||anime;トマト||tomato;ハム||ham;ミス||mistake;タイム||time (in a race);メキシコ||Mexico'),
 y:kW('やま|山|mountain;やすみ|休み|break, day off;やすい|安い|cheap;やさい|野菜|vegetable;へや|部屋|room;よむ|読む|to read;ゆき|雪|snow;ふゆ|冬|winter;ゆめ|夢|dream;よこ|横|side'),
 Y:kW('タイヤ||tire;ヤシ||palm tree;ユタ||Utah'),
 r:kW('これ||this;それ||that;あれ||that over there;ある||to be (things);いる||to be (people, animals);くるま|車|car;いろ|色|color;よる|夜|night;はる|春|spring;そら|空|sky;とり|鳥|bird;しろい|白い|white;くろい|黒い|black;ろく|六|six;らく|楽|easy, comfortable;りか|理科|science;るす|留守|being away from home;おふろ|お風呂|bath'),
 R:kW('ホテル||hotel;トイレ||toilet;カメラ||camera;クラス||class;ミルク||milk;クリスマス||Christmas;カラオケ||karaoke;イラスト||illustration;リスト||list;ラスト||last;アメリカ||America;イタリア||Italy;ロシア||Russia;アリ||ant'),
 w:kW('わたし|私|I, me;を||object particle;わかる|分かる|to understand;わるい|悪い|bad;ほん|本|book;みんな||everyone;おんな|女|woman;てんき|天気|weather;かわ|川|river;にわ|庭|garden;みかん||mandarin orange;ふとん|布団|futon'),
 W:kW('レストラン||restaurant;ワイン||wine;フランス||France;レモン||lemon;メロン||melon;ライオン||lion;キリン||giraffe;ワニ||crocodile;コイン||coin;マラソン||marathon;アイロン||clothes iron;ハワイ||Hawaii')};
// Spelling rules, in the order of Genki I, page 20.
const KRULES=[
 {id:'dk',t:'Dakuten ゛ and handakuten ゜',p:['Two small marks change the consonant: か becomes が, さ becomes ざ, た becomes だ, は becomes ば. A small circle turns は into ぱ.','じ and ぢ both read ji, and ず and づ both read zu. ぢ and づ are rare: you\'ll see them in words like はなぢ (nosebleed) and つづく (to continue).'],
  drill:[['がぎぐげご','ガギグゲゴ'],['ざじずぜぞ','ザジズゼゾ'],['だぢづでど','ダヂヅデド'],['ばびぶべぼ','バビブベボ'],['ぱぴぷぺぽ','パピプペポ']],
  w:[['Hiragana',kW('ごはん|ご飯|rice, meal;ともだち|友達|friend;げんき|元気|healthy, energetic;だいがく|大学|university;じかん|時間|time;ぜんぶ|全部|all;たまご|卵|egg;からだ|体|body;みぎ|右|right;ひだり|左|left;ごぜん|午前|a.m.;ごご|午後|p.m.;かばん||bag;かぎ|鍵|key;まど|窓|window;でんき|電気|electricity, light;ぶんか|文化|culture;かぜ|風|wind;ぶた|豚|pig;えんぴつ|鉛筆|pencil;さんぽ|散歩|walk, stroll;てんぷら|天ぷら|tempura;かんぱい|乾杯|cheers;しんぱい|心配|worry')],
   ['Katakana',kW('テレビ||TV;コンビニ||convenience store;パン||bread;パソコン||computer;バイト||part-time job;バス||bus;ドア||door;ドラマ||TV drama;サラダ||salad;バナナ||banana;ガム||gum;ペン||pen;ピアノ||piano;ゴルフ||golf;ラジオ||radio;ビデオ||video;ダンス||dance;デザイン||design;ズボン||pants;ボタン||button;ゼロ||zero;ゾウ||elephant;ガラス||glass (material);グラス||glass (for drinks);グラム||gram;ポスト||mailbox;プリン||pudding;ベルト||belt;ブログ||blog;ザリガニ||crayfish')]]},
 {id:'tsu',t:'Small っ: doubled consonants',p:['A small っ doubles the next consonant with a one-beat pause: きって is kit-te, not ki-te. Hold the pause for a full beat.','In katakana it\'s a small ッ. Compare its size with つ and ツ.'],vid:true,
  w:[['Hiragana',kW('きって|切手|stamp;きっぷ|切符|ticket;もっと||more;きっと||surely;ずっと||the whole time;まっすぐ||straight ahead;みっつ|三つ|three (things);いっぱい||full, a lot;ざっし|雑誌|magazine;けっこん|結婚|marriage;にっき|日記|diary;さっか|作家|writer;こっち||this way;しっぱい|失敗|failure')],
   ['Katakana',kW('カップ||cup;ネット||internet;ホット||hot (drink);セット||set;ペット||pet;バッグ||bag;ベッド||bed;チケット||ticket;ポケット||pocket;ストップ||stop;カット||cut;スリッパ||slippers;ロボット||robot;ネックレス||necklace;ハット||hat;マッチ||match')]]},
 {id:'yo',t:'Small ゃ ゅ ょ: combined sounds',p:['A small ゃ, ゅ or ょ after an i-column kana makes one combined sound in one beat: き + ょ is きょ (kyo), not ki-yo.','Compare the size: きや is ki-ya, two beats. きゃ is kya, one beat.'],
  drill:'yo',
  w:[['Hiragana',kW('きょう|今日|today;きょねん|去年|last year;おちゃ|お茶|tea;しゃしん|写真|photo;しゅくだい|宿題|homework;じしょ|辞書|dictionary;いしゃ|医者|doctor;かいしゃ|会社|company;びょういん|病院|hospital;りょこう|旅行|trip;りょうり|料理|cooking;ちょっと||a little;ひゃく|百|hundred;きゅう|九|nine;きゃく|客|guest, customer;ぎゅうにゅう|牛乳|milk;しょうゆ|醤油|soy sauce;としょかん|図書館|library;しょくどう|食堂|cafeteria;にゅうがく|入学|starting school;しゃちょう|社長|company president;ちゃいろ|茶色|brown')],
   ['Katakana',kW('シャツ||shirt;シャワー||shower;ジュース||juice;ニュース||news;メニュー||menu;チャンス||chance;ジャケット||jacket;キャンプ||camping;シャンプー||shampoo;コンピューター||computer;チョコレート||chocolate;チャーハン||fried rice;キャベツ||cabbage;キャップ||cap;シューズ||shoes;ジャム||jam;ジャズ||jazz;ジャンプ||jump;ジョギング||jogging;チャット||chat;ショッピング||shopping;ミュージック||music')]]},
 {id:'long',t:'Long vowels',p:['A long vowel is held for two beats. In hiragana you write the extra vowel: おかあさん is o-ka-a-sa-n. Long e is usually written with い (せんせい) and long o with う (がっこう).','In katakana a dash holds the vowel: コーヒー. Short and long can change the word: おばさん is aunt, おばあさん is grandmother.'],vid:true,
  w:[['Hiragana',kW('おかあさん|お母さん|mother;おとうさん|お父さん|father;おにいさん|お兄さん|older brother;ねえさん|姉さん|older sister;おじいさん||grandfather;おばあさん||grandmother;せんせい|先生|teacher;せいと|生徒|student;がっこう|学校|school;こうこう|高校|high school;えいご|英語|English;えいが|映画|movie;どうぞ||please, go ahead;こうえん|公園|park;ひこうき|飛行機|airplane;くうこう|空港|airport;くうき|空気|air;すうじ|数字|number;とおい|遠い|far;おおい|多い|many;おおきい|大きい|big;きのう|昨日|yesterday;とけい|時計|clock, watch;きれい||pretty, clean;ぼうし|帽子|hat;とうふ|豆腐|tofu;そうじ|掃除|cleaning;けいさつ|警察|police;れいぞうこ|冷蔵庫|refrigerator;もうすぐ||soon;ゆうべ|夕べ|last night;ふうせん|風船|balloon')],
   ['Katakana',kW('コーヒー||coffee;ケーキ||cake;ゲーム||game;スーパー||supermarket;メール||email;ビール||beer;カード||card;テーブル||table;ボールペン||ballpoint pen;デパート||department store;コーラ||cola;アイスクリーム||ice cream;ハンバーガー||hamburger;サッカー||soccer;ボール||ball;ギター||guitar;スキー||skiing;プール||pool;ルール||rule;セーター||sweater;コート||coat;トースト||toast;フルーツ||fruit;エレベーター||elevator')]]},
 {id:'fx',t:'Katakana for foreign sounds',p:['Katakana uses small vowels for sounds Japanese didn\'t have: テ + ィ is ティ (ti), フ + ァ is ファ (fa), ウ + ェ is ウェ (we). Like ゃゅょ, the pair is one beat.'],
  drill:'fx',
  w:[['Katakana',kW('カフェ||café;フォーク||fork;ファン||fan;ファイル||file;パーティー||party;ミルクティー||milk tea;ティッシュ||tissue;ウェブ||web;ソファ||sofa;シェフ||chef;チェック||check;フェリー||ferry')]]}];
const KYO=(()=>{const o=[];['きしちにひみりぎじびぴ','キシチニヒミリギジビピ'].forEach(base=>[...base].forEach(c=>{const small=base[0]==='き'?'ゃゅょ':'ャュョ';o.push([...small].map(s=>c+s))}));return o})();
const KFX=['ティ','ディ','ファ','フィ','フェ','フォ','ウィ','ウェ','ウォ','シェ','ジェ','チェ','トゥ','ヴァ'];
// Everyday words and a challenge list, for reading practice once the spelling rules are done.
const KWMORE=[
 ['Nouns',kW('かぞく|家族|family;こども|子供|child;おとこ|男|man;おとうと|弟|younger brother;いもうと|妹|younger sister;がくせい|学生|student;しごと|仕事|work, job;しゅみ|趣味|hobby;ことば|言葉|word, language;にほんご|日本語|Japanese;あした|明日|tomorrow;まいにち|毎日|every day;ひる|昼|noon, daytime;うち|家|home;でんわ|電話|phone;しんぶん|新聞|newspaper;めがね|眼鏡|glasses;くつした|靴下|socks;ちず|地図|map;くすり|薬|medicine;ほんや|本屋|bookstore;でぐち|出口|exit;いりぐち|入口|entrance;みず|水|water;さかな|魚|fish;くだもの|果物|fruit;あめ|雨|rain;き|木|tree;くさ|草|grass;もり|森|forest;さる|猿|monkey;うま|馬|horse')],
 ['Verbs',kW('する||to do;たべる|食べる|to eat;のむ|飲む|to drink;みる|見る|to see, watch;くる|来る|to come;かえる|帰る|to go home;おきる|起きる|to wake up;ねる|寝る|to sleep;はいる|入る|to enter;でる|出る|to leave, go out;あるく|歩く|to walk;はしる|走る|to run;まつ|待つ|to wait;もつ|持つ|to hold;つくる|作る|to make;つかう|使う|to use;あける|開ける|to open;はじまる|始まる|to begin;しる|知る|to know;すむ|住む|to live (somewhere);はたらく|働く|to work;あそぶ|遊ぶ|to play, hang out;およぐ|泳ぐ|to swim;うたう|歌う|to sing;おしえる|教える|to teach;ならう|習う|to learn')],
 ['Adjectives',kW('あたらしい|新しい|new;ふるい|古い|old (things);おいしい||tasty;まずい||tastes bad;たのしい|楽しい|fun;うれしい||glad;かなしい|悲しい|sad;いそがしい|忙しい|busy;むずかしい|難しい|difficult;やさしい|優しい|kind;かわいい||cute;ながい|長い|long;みじかい|短い|short;ちいさい|小さい|small;ひろい|広い|spacious;せまい|狭い|cramped;はやい|早い|early;おそい|遅い|slow, late;おもい|重い|heavy;かるい|軽い|light;つよい|強い|strong;よわい|弱い|weak;あまい|甘い|sweet;からい|辛い|spicy;つめたい|冷たい|cold (to the touch);すずしい|涼しい|cool (weather);しずか|静か|quiet;にぎやか||lively;べんり|便利|convenient;じょうず|上手|skilled;ひま|暇|free (not busy);きらい|嫌い|disliked;しんせつ|親切|kind;たいせつ|大切|important;あんぜん|安全|safe')],
 ['Question words',kW('どこ||where;だれ|誰|who;いつ||when;どれ||which one;どの||which (+ noun);どう||how;どうして||why;なんで||why (casual);なんじ|何時|what time;いくら||how much (price);いくつ||how many, how old')],
 ['Expressions',kW('おはよう||good morning;こんにちは||hello||konnichiwa;こんばんは||good evening||konbanwa;おやすみ||good night;さようなら||goodbye;じゃあね||see you;またね||see you later;ありがとう||thank you;ごめん||sorry;すみません||excuse me, sorry;はじめまして||nice to meet you;よろしく||please treat me well;おねがいします||please;だいじょうぶ||okay, all right;いただきます||said before eating;ごちそうさま||said after eating;おめでとう||congratulations;いってきます||said when you leave home;いってらっしゃい||said to someone leaving;ただいま||I\'m home;おかえり||welcome home')],
 ['Katakana: food',kW('カレー||curry;ラーメン||ramen;パスタ||pasta;ピザ||pizza;スープ||soup;チーズ||cheese;ステーキ||steak;ドーナツ||donut;サンドイッチ||sandwich;ケチャップ||ketchup')],
 ['Katakana: things',kW('スプーン||spoon;ナイフ||knife;コップ||cup, glass;ノート||notebook;タオル||towel;ハンカチ||handkerchief;エアコン||air conditioner;ストーブ||heater;カレンダー||calendar;タクシー||taxi')],
 ['Katakana: countries',kW('イギリス||UK;ドイツ||Germany;スペイン||Spain;カナダ||Canada;ブラジル||Brazil;インド||India;ベトナム||Vietnam;エジプト||Egypt;ペルー||Peru;オーストラリア||Australia')],
 ['Katakana: colors',kW('ピンク||pink;オレンジ||orange;グレー||gray;ブルー||blue;レッド||red;グリーン||green;ブラック||black;ホワイト||white;ゴールド||gold;シルバー||silver')],
 ['Challenge: hiragana',kW('きょうしつ|教室|classroom;けいたいでんわ|携帯電話|cell phone;しゅっぱつ|出発|departure;でんしゃ|電車|train;じてんしゃ|自転車|bicycle;ちゅうい|注意|caution;ぎんこう|銀行|bank;じっけん|実験|experiment;しょうがっこう|小学校|elementary school;ちゅうがっこう|中学校|middle school;りゅうがく|留学|studying abroad;ちょうせん|挑戦|challenge;すうがく|数学|math;ひゃくえん|百円|100 yen;じゅうどう|柔道|judo;こうつう|交通|traffic;ほっかいどう|北海道|Hokkaido;しょくじ|食事|meal;のうか|農家|farmer;びじゅつかん|美術館|art museum;もうしこみ|申し込み|application;きょうかしょ|教科書|textbook;じゅぎょう|授業|class, lesson;りょうしん|両親|parents;そつぎょう|卒業|graduation;しゅっせき|出席|attendance;けっせき|欠席|absence;しょうせつ|小説|novel;ちゅうしゃじょう|駐車場|parking lot;きゅうきゅうしゃ|救急車|ambulance')],
 ['Challenge: katakana',kW('アンケート||survey;アルコール||alcohol;インタビュー||interview;エネルギー||energy;オーケストラ||orchestra;カタログ||catalog;カルシウム||calcium;キャンセル||cancel;クレジットカード||credit card;コンディション||condition;コンクール||competition;サイエンス||science;サンプル||sample;シミュレーション||simulation;ジャーナリズム||journalism;スケジュール||schedule;ストラテジー||strategy;センチメートル||centimeter;タイトル||title;ダイヤモンド||diamond;ディスカッション||discussion;デモンストレーション||demonstration;トラブル||trouble;ネットワーク||network;ハードウェア||hardware;バイオテクノロジー||biotechnology;ビタミン||vitamin;フィナーレ||finale;ブラウザ||browser;プロフェッショナル||professional;ベースボール||baseball;ボリューム||volume;マーケティング||marketing;ミーティング||meeting;メリット||advantage;モニター||monitor;ラグジュアリー||luxury;リクエスト||request;ルーティン||routine;レクリエーション||recreation')]];
// Look-alikes, each shown on the column where the last of its kana is learned.
const KLOOK=[
 ['あ / お','お has a little dot at the top right. あ doesn\'t.'],
 ['ぬ / め','ぬ ends in a loop, like a noodle (nu) curled on a fork. め means "eye" and has no loop.'],
 ['き / さ','き has two lines across, like a key (ki) with two teeth. さ has one.'],
 ['さ / ち','Same shape, mirrored. ち bulges to the right, like the bottom of a 5.'],
 ['ち / ら','ち has a line crossing through. ら starts with a tick that crosses nothing.'],
 ['た / な','た looks like a "t" next to an "a" (ta). な ends in a little knot.'],
 ['こ / に','に is こ with a line on the left.'],
 ['け / は / ほ','け has no loop. は has a loop. ほ is は with a lid on top, like a hot pot (ho).'],
 ['ほ / ま','ま is ほ without the line on the left.'],
 ['す / む','す is a swing (su) hanging from a bar. む has an extra flick on the right, like a cow\'s tail (moo).'],
 ['る / ろ','る ends in a loop. ろ is open, like a road (ro).'],
 ['ね / れ / わ','Same left side. ね ends in a curled tail, like a ねこ. れ kicks out. わ curves back in.'],
 ['い / り','In い both strokes are short. り\'s right stroke is much longer.'],
 ['シ / ツ','In シ the long stroke sweeps up from the bottom left. In ツ it comes down from the top.'],
 ['ソ / ン','In ン the long stroke sweeps up from the bottom left. In ソ it comes down from the top. Same rule as シ and ツ.'],
 ['ク / ケ / タ','ク has a hooked top. タ is ク with a line inside. ケ has no hook and looks like a K (ke).'],
 ['チ / テ','テ has two flat lines on top, like a table (te). チ\'s line crosses through.'],
 ['ス / ヌ','ヌ is ス with a chopstick stuck through it, like a bowl of noodles (nu).'],
 ['ナ / メ','ナ is a cross, like a plus sign. メ is an X.'],
 ['ア / マ','ア\'s tail drops to the left. マ has a short tick inside.'],
 ['ウ / ワ / フ','ウ has a dot on top. ワ has no dot. フ has no left side at all.'],
 ['フ / ラ / ヲ','ラ is フ with a line on top. ヲ is フ with a line through the middle.'],
 ['コ / ユ / ロ','コ opens to the left. ユ has a long bottom line that sticks out. ロ is a closed box.']];
const KCOLOF={};KCOLS.forEach((c,i)=>c.ks.forEach(k=>KCOLOF[k]=i));
const kLookAt=i=>KLOOK.filter(([g])=>Math.max(...g.split(' / ').map(k=>KCOLOF[k]??99))===i);
const KPART=['Particles are small grammar words that come right after a word. Three hiragana are read differently when they\'re used as particles:',
 ['は is read <b>wa</b> → わたしは (watashi wa)','へ is read <b>e</b> → がっこうへ (gakkou e)','を is read <b>o</b> → ほんを (hon o)'],
 'Inside a regular word they keep their normal sound: はな is hana, へや is heya.',
 'こんにちは and こんばんは also end in は read as wa, because that は started out as a particle.',
 'We\'ll go over particles properly when we get to grammar. For now, be on the lookout for them as you read.'];
const KSENT=[
 {id:'h3',t:'Hiragana practice #3',s:'となりのおばあさんは、まいあさごじにおきて、ねこといっしょにらじおたいそうをしています。|れいぞうこにかくしておいたぷりんを、おとうとがぜんぶたべてしまった。ぜったいにゆるさない。|うちゅうじんにみちをきかれたので、ちかくのこうばんまでつれていってあげました。|しゃちょうがかいぎのとちゅうでねむってしまい、ねごとで「からあげ!」とさけんだ。|ぼくのゆめは、せかいでいちばんおおきいおにぎりをつくって、ぎねすきろくにのることです。|きょうはあめなので、かさのかわりにふらいぱんをもってがっこうへいきました。|たぬきがえきまえのこんびにでばいとをしているといううわさは、ほんとうですか。|ちょっとまって!そのじゃがいも、さっきしゃべってなかった?|いもうとはぴあののれんしゅうがきらいなので、はむすたーにかわりにひかせようとしている。|でんしゃのなかで、しらないおじさんがわたしのおべんとうをじっとみつめていた。|ひゃくえんみせでかったしゃぼんだまをふくと、なぜかきゅうきゅうしゃのおとがする。|あしたのしけんにでるかんじをぜんぶおぼえるまで、ぜったいにねないぞ。...と、きのうもいった。'},
 {id:'h4',t:'Hiragana practice #4',s:'うちのいぬは、ゆうびんやさんがくるたびに、うれしすぎてうたをうたいはじめる。|しゅくだいをわすれたりゆうを、「うちゅうじんにとられました」とせんせいにせつめいした。|おとうさんのいびきがうるさすぎて、となりのいえのにわとりがあさだとかんちがいした。|どうしてもねむれないよるは、ひつじのかわりにぎょうざをかぞえることにしている。|こんびにで「あたためますか」ときかれて、なぜか「はい、こころを」とこたえてしまった。|ゆきだるまをつくったら、つぎのひのあさ、ちゃんとげんかんのまえにたっていた。|ちきゅうがまるいことはしっているけど、じぶんのめでたしかめたことはまだない。|たんじょうびぷれぜんとに、おばあちゃんからなまのたこがいっぴきとどいた。|きっさてんでこーひーをたのんだら、なぜかちゃわんにはいったみそしるがでてきた。|まいばんねるまえに、ぬいぐるみたちとあしたのよていについてかいぎをしています。|ちゅうしゃじょうにとめたじてんしゃが、かえってきたらさんりんしゃになっていた。|しょうらいのゆめは、ねこのことばをほんやくするしごとです。きゅうりょうはにぼしでいいです。'},
 {id:'k1',t:'Katakana practice #1',kt:1,s:'あさごはんに、トーストとベーコンとオレンジジュースをたのんだら、ぜんぶカレーあじだった。|スーパーでアイスクリームをかったら「スプーンはなんぼんいりますか」ときかれたので、「じゅっぽん」とこたえた。|ぼくのペットのハムスターは、ダンスのどうがをみるのがだいすきです。|あしたのミーティングは、ゾンビのコスプレでさんかしてもいいですか。|ホテルのベッドがふかふかすぎて、チェックアウトのじかんまでおきられなかった。|うちのロボットそうじきは、なぜかまいばんソファのうしろでカラオケをしている。|パーティーのケーキに、チョコレートでおおきく「キャンセル」とかいてあった。|タクシーのうんてんしゅさんが、ずっとクラシックをハミングしていて、ちょっとこわかった。|デパートのエレベーターで、サンタクロースとふたりきりになった。しかも、まだじゅうがつだった。|ギターのレッスンにいったら、せんせいがウクレレしかもっていなかった。|ダイエットちゅうなのに、ドーナツのにおいにまけて、メロンパンをみっつたべてしまった。|コンビニのレジで、ペンギンがポイントカードをだしていた。'},
 {id:'k2',t:'Katakana practice #2',kt:1,s:'まいあさジョギングをするつもりでランニングシューズをかってから、もうさんねんたった。|わたしのパソコンは、パスワードをいれるたびに「ほんとうに?」ときいてくる。|メニューに「シェフのきまぐれサラダ」とかいてあったのでたのんだら、レタスがいちまいだけでてきた。|となりのいえのネコは、まいにちうちのベランダでヨガをしている。|カフェでノートパソコンをひらいたら、キーボードのうえでハムスターがねていた。|テレビのリモコンがみつからないとおもったら、れいぞうこのなかでひえていた。|バスケットボールのしあいで、ボールのかわりにパンケーキをなげてしまった。|あたらしいスマホにかえたら、アラームのおとがにわとりのこえになっていた。|クリスマスパーティーで、サンタのぼうしをかぶったゴリラがプレゼントをくばっていた。|エレベーターのボタンをぜんぶおしたのは、たぶんうちのむすこです。ごめんなさい。|ホテルのフロントで「モーニングコールはなんじにしますか」ときかれて、「ごご」とこたえた。|スポーツジムにかよいはじめてから、プロテインのあじにだけくわしくなった。'},
 {id:'k3',t:'Katakana practice #3',kt:1,s:'パーティーのドレスコードが「パジャマ」だったので、ネクタイをしめたペンギンのパジャマでいった。|ファミレスのドリンクバーでぜんぶのジュースをまぜたら、ふしぎなメロンソーダあじになった。|インターネットでフィギュアスケートのどうがをみていたら、いつのまにかあさのごじだった。|うちのおじいちゃんは、スマートフォンのことを「ポケットテレビ」とよんでいる。|コンサートのチケットをかったのに、ひにちをまちがえて、からっぽのホールでひとりでおどった。|ウェイターにフォークをたのんだら、なぜかおたまがでてきた。|スーツケースをあけたら、パスポートのかわりにトースターがはいっていた。|フェリーのなかで、シェフがとつぜんマグロのかいたいショーをはじめた。|カメラマンに「チーズ」といわれたので、ポケットからカマンベールをだした。|コンビニでアルバイトをしているイギリスじんのともだちは、けいごがぼくよりじょうずだ。|マラソンたいかいのスタートでくつひもをむすんでいたら、もうゴールしたひとがもどってきた。|ティッシュがなくなったので、トイレットペーパーではなをかんだ。'}];
const KL_={ubc:'https://enunciate.arts.ubc.ca/japanese/introduction/46-sounds-of-japanese/',hso:'https://files.tofugu.com/articles/japanese/2016-04-05-hiragana-chart/wikipedia-hiragana-chart.png',kso:'https://files.tofugu.com/articles/japanese/2017-07-13-katakana-chart/wikipedia.svg',
 hmn:'https://www.tofugu.com/japanese/hiragana-chart/#mnemonic-based-hiragana-charts',kmn:'https://www.tofugu.com/japanese/katakana-chart/#mnemonic-based-katakana-charts',
 hps:'http://japanese-lesson.com/resources/pdf/characters/hiragana_writing_practice_sheets.pdf',kps:'http://japanese-lesson.com/resources/pdf/characters/katakana_writing_practice_sheets.pdf',
 vid:'https://www.youtube.com/watch?v=6hD3Ow3uGh4',pro:'https://kana.pro/',rk:'https://realkana.com/',quiz:'https://kana-quiz.tofugu.com/'};

// ---------- State ----------
const KFAST=2000;
const kLr=()=>st.kanaL&&typeof st.kanaL==='object'?st.kanaL:{};
function KL(){if(!st.kanaL||typeof st.kanaL!=='object')st.kanaL={};const l=st.kanaL;['c','k','mn','best','sp'].forEach(x=>{if(!l[x]||typeof l[x]!=='object')l[x]={}});return l}
const kCol=id=>(kLr().c||{})[id]||{};
const kDone=id=>!!kCol(id).d,kLearned=id=>!!(kCol(id).a||kCol(id).d);
const kIsH=s=>/[ぁ-ゟ]/.test(s);
const kAns=id=>({'を':'o (typed wo)','ヲ':'o (typed wo)','ぢ':'ji (rare, sounds like じ)','ヂ':'ji (rare, sounds like ジ)','づ':'zu (rare, sounds like ず)','ヅ':'zu (rare, sounds like ズ)'})[id]||kRoma(id);
const kTyped=id=>({'を':'wo','ヲ':'wo','ぢ':'di','ヂ':'di','づ':'du','ヅ':'du'})[id]||kRoma(id);
const kSnd=id=>{const i=KCOLOF[id];if(i===undefined)return'';const c=KCOLS[i];return c.R.snd[c.ks.indexOf(id)]||''};
const kMn=id=>((kLr().mn||{})[id]||'');
const kShuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const kPileIds=()=>KCOLS.filter(c=>kLearned(c.id)).flatMap(c=>c.ks);
let kVoice=null;function kSay(t){if(!('speechSynthesis' in window)){banner('This browser can\'t play sounds. Use the pronunciation guide instead.');return}
  const vs=speechSynthesis.getVoices();kVoice=vs.find(v=>/^ja/i.test(v.lang))||null;
  if(!kVoice&&vs.length){banner('This device has no Japanese voice. Use the pronunciation guide instead.');return}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';if(kVoice)u.voice=kVoice;u.rate=.8;speechSynthesis.speak(u)}
try{speechSynthesis.getVoices()}catch(e){}
const kPlay=t=>'speechSynthesis' in window?`<button type="button" class="knplay" data-say="${esc(t)}" aria-label="Play ${esc(t)}">▶</button>`:'';
const kA=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;

// ---------- Tab and drawing ----------
// One thing at a time: the tab opens on the current column and its current step. Everything else waits behind "More".
let kV={v:'home'},kKeep='';
const KSTEPS=[['listen','Listen'],['write','Write'],['drill','Drill'],['words','Read']];
const kFirst=id=>KCOLS[0].id===id;
function kStep(id){const c=kCol(id);if(c.w)return'done';if(c.d)return'words';if(c.a)return KCOL[id].s==='h'?'words':'drill';if(c.wr)return'drill';if(c.l)return'write';return'listen'}
const kCur=()=>KCOLS.find(c=>kStep(c.id)!=='done');
const kAll=()=>KCOLS.every(c=>kDone(c.id));
const kOpenAll=()=>!!st.kana||!!kLr().open||kAll();
const kStarted=()=>KCOLS.some(c=>{const x=kCol(c.id);return x.l||x.a||x.d||x.w});
const kToday=()=>KCOLS.filter(c=>kCol(c.id).w===key(today())).length;
function kanaNav(){const b=document.querySelector('#subnav [data-sub=kana]');if(!b)return;const on=!st.kana||!!kLr().tab;b.dataset.off=on?'':'1';
  const cb=$('kanaTabSet');if(cb)cb.checked=!!kLr().tab;if(!on&&!$('p-kana').hidden)show('words');else{const v=document.querySelector('.panel:not([hidden])');if(v)subSync(v.id.slice(2))}}
function knDraw(){const p=$('p-kana');if(!p||p.hidden)return;const v=kV.v;
  $('knBody').innerHTML=v==='cols'?knCols():v==='col'?knColView(kV.id,kV.step,true):v==='spell'?knSpell():v==='read'?knRead():v==='intro'?kBack()+knIntro(kV.p||0,false):knHome()}
const kBack=t=>`<button type="button" class="knback" data-go="home">← ${t||'Back'}</button>`;
function knWords(list){return `<div class="knws">${list.map(w=>`<div class="knw" lang="ja"><button type="button" class="knwt"><b>${esc(w.k)}</b><span class="knwr">${esc(w.r)}${w.j?` · <span lang="ja">${esc(w.j)}</span>`:''}<br>${esc(w.m)}</span></button>${kPlay(w.k)}</div>`).join('')}</div>`}
// ---------- Intro (from the kana intro slides) ----------
const KIRR=['し','ち','つ','ふ','を','ん'];
const KINTRO=[
 ()=>`<h3 class="knh">Kana</h3><p class="kitop" lang="ja">ひらがな　カタカナ</p>
  <p>Hiragana and katakana, together called kana, are the two sound-based scripts of Japanese.</p>
  <p>This intro takes a few minutes: what kana are, where they came from, and how their sounds work. Then you learn them five at a time.</p>`,
 ()=>`<h3 class="knh">Three scripts in one sentence</h3>
  <p class="kisent" lang="ja">テレビを見ます。${kPlay('テレビを見ます')}</p><p class="mute">I watch television.</p>
  <div class="knparts">
   <div><b lang="ja">テレビ</b><span><i>katakana</i>: a borrowed word, "television"</span></div>
   <div><b lang="ja">を</b><span><i>hiragana</i>: a particle, a small grammar word that marks what is watched</span></div>
   <div><b lang="ja">見</b><span><i>kanji</i>: the meaning "see, watch". This part doesn't change.</span></div>
   <div><b lang="ja">ます</b><span><i>hiragana</i>: the ending, which changes. <span lang="ja">見ます</span> is "watch", <span lang="ja">見ました</span> is "watched".</span></div>
  </div>`,
 ()=>`<h3 class="knh">What each script does</h3>
  <div class="knparts">
   <div><b lang="ja">漢字</b><span><i>Kanji</i> carry meaning and sound. Nouns like <span lang="ja">山</span> (mountain), and the part of a verb that doesn't change.</span></div>
   <div><b lang="ja">ひらがな</b><span><i>Hiragana</i> carry sound only. Particles, word endings, and words usually not written in kanji, like <span lang="ja">いいえ</span> (no). Any word can be written in hiragana, so beginners read a lot of it.</span></div>
   <div><b lang="ja">カタカナ</b><span><i>Katakana</i> carry sound only. Borrowed words like <span lang="ja">カメラ</span>, foreign names like <span lang="ja">アメリカ</span>, sound effects and emphasis.</span></div>
  </div>
  <p>Hiragana looks round. Katakana has straight lines and sharp corners.</p>`,
 ()=>`<h3 class="knh">Where kana came from</h3>
  <p>Kanji came to Japan from China, by way of Korea, around the 5th century. At first Japanese was written with kanji used only for their sound: <span lang="ja">やま</span> (mountain) could be written <span lang="ja">也末</span>, ya + ma.</p>
  <p>Over time those kanji were simplified. <b>Hiragana</b> came from cursive kanji, which is why it's round. Heian court women wrote in it, and The Tale of Genji is written in it.</p>
  <p><b>Katakana</b> came from pieces of kanji, which is why it's angular. Buddhist monks used it as shorthand beside Chinese texts. <span lang="ja">エ</span> comes from <span lang="ja">江</span>.</p>`,
 ()=>`<h3 class="knh">Each kana is one beat</h3>
  <p>Each kana stands for a whole syllable. <span lang="ja">か</span> is "ka" in one character, where English needs two letters.</p>
  <p>Each kana takes one beat, and every beat is about the same length. That gives Japanese its even rhythm.</p>
  <div class="knbeats" lang="ja"><div><b>さ・け</b><span>sake, 2 beats</span>${kPlay('さけ')}</div><div><b>ほ・ん</b><span>hon (book), 2 beats</span>${kPlay('ほん')}</div></div>
  <p>There are 46 basic hiragana and 46 basic katakana, and they cover the same sounds. Think of them like lowercase and uppercase: same sounds, two shapes. That's why you learn them in pairs.</p>`,
 ()=>{const slot={y:[0,2,4],w:[0,4]};
  const cell=(k,r)=>k?`<td${KIRR.includes(k)?' class="irr"':''}><b lang="ja">${k}</b><span>${esc(r)}</span></td>`:'<td></td>';
  const tr=R=>{const ks=[...R.h],rs=R.r,c=['','','','',''],cr=['','','','',''],sl=slot[R.id]||[0,1,2,3,4];
   sl.forEach((j,i)=>{c[j]=ks[i];cr[j]=rs[i]});return `<tr>${c.map((k,j)=>cell(k,cr[j])).join('')}</tr>`};
  const rows=KROWS.map(tr).join('')+`<tr>${cell('ん','n')}<td></td><td></td><td></td><td></td></tr>`;
  return `<h3 class="knh">The chart</h3>
  <p>The kana chart is called the <span lang="ja">五十音</span> (gojūon), "fifty sounds". Vowels go across, consonants go down. Every row after the first is a consonant plus the same five vowels.</p>
  <table class="kngrid">${rows}</table>
  <p class="small mute">Highlighted: spellings that break the pattern. More on those in two screens.</p>`},
 ()=>`<h3 class="knh">Five vowels</h3>
  <p>Japanese has only five vowel sounds. English has around 20. In romaji (Japanese in Roman letters) each vowel always sounds the same.</p>
  <div class="knrows">${[['あ','a','"a" in father'],['い','i','"i" in machine'],['う','u','"oo" in good'],['え','e','"e" in egg'],['お','o','"o" in old']].map(([k,r,s])=>`<div class="knrow"><b lang="ja">${k}</b><div><span class="knr">${r}</span><br><span class="mute small">${s}</span></div>${kPlay(k)}</div>`).join('')}</div>
  <p>Every vowel is said, and no letter is silent. Sake is sa-ke.</p>`,
 ()=>`<h3 class="knh">Six spellings to know</h3>
  <p>Most kana are spelled the way the chart predicts. These six aren't.</p>
  <div class="knirr">${[['し','shi','not si'],['ち','chi','not ti'],['つ','tsu','not tu'],['ふ','fu','between f and h'],['を','o','typed wo'],['ん','n','typed nn']].map(([k,r,s])=>`<div><b lang="ja">${k}</b><span class="knr">${r}</span><span class="mute small">${s}</span></div>`).join('')}</div>
  <p>Romaji is for checking yourself and for typing. Once a kana is instant, you won't need it.</p>`,
 ()=>`<h3 class="knh">How you'll learn them</h3>
  <p>One column of five at a time, each in four steps:</p>
  <ol class="knol"><li><b>Listen</b> to each sound and say it back.</li><li><b>Write</b> each kana in stroke order.</li><li><b>Drill</b> until each one comes to you within 2 seconds.</li><li><b>Read</b> words that use only kana you know.</li></ol>
  <p>First the hiragana column, then the same column in katakana, then both mixed. Two columns a day is a good pace. <span lang="ja">あ</span> and <span lang="ja">ア</span> count as two.</p>
  <p class="small">Set up a Japanese keyboard on your phone and computer. You type in romaji: ka gives <span lang="ja">か</span>.</p>`
];
function knIntro(p,fromHome){const n=KINTRO.length;p=Math.max(0,Math.min(n-1,p|0));const last=p===n-1;
  const dots=`<div class="kidots" aria-hidden="true">${KINTRO.map((_,j)=>`<i class="${j===p?'on':j<p?'ok':''}"></i>`).join('')}</div>`;
  const end=fromHome?`<button type="button" class="prim knwide" data-go="start">Start with <span lang="ja">あ</span></button>
    <button type="button" class="knlink" data-go="open">I already know some kana</button>`:`<button type="button" class="prim knwide" data-go="home">Done</button>`;
  return `<section class="card knhero kintro"><p class="mute small knpos">${p+1} of ${n}</p>${dots}${KINTRO[p]()}
   ${last?end:`<div class="kinav">${p?`<button type="button" data-ip="${p-1}">Back</button>`:'<span></span>'}<button type="button" class="prim" data-ip="${p+1}">Next</button></div>
   ${fromHome?`<button type="button" class="knlink" data-ip="${n-1}">Skip the intro</button>`:''}`}</section>`}
function knHome(){const L=kLr();
  if(!kStarted()&&!L.open&&!L.go&&!st.kana)return knIntro(kV.p||0,true);
  const c=kCur();let top;
  if(!c)top=`<section class="card knhero"><h2>All 20 columns done</h2><p>You can read every basic hiragana and katakana. Next come the spelling rules: dakuten, small っ, combined sounds, long vowels and katakana for foreign sounds.</p>
   <button type="button" class="prim knwide" data-go="spell">Spelling rules</button></section>`;
  else if(kStep(c.id)==='listen'&&kToday()>=2&&kKeep!==key(today()))top=`<section class="card knhero"><h2>That's 2 columns today</h2><p>Come back tomorrow for the <span lang="ja">${c.ks[0]}</span> column. </p>
   <div class="knbtns"><button type="button" data-go="keep">Keep going</button></div></section>`;
  else top=knColView(c.id,kV.step||kStep(c.id),false);
  return top+knMore()}
function knMore(){const any=KCOLS.some(c=>kLearned(c.id)),all=kOpenAll();if(!any&&!all)return'<nav class="knmore" aria-label="More kana"><button type="button" data-go="intro">About kana</button></nav>';
  return `<nav class="knmore" aria-label="More kana"><button type="button" data-go="cols">All columns</button><button type="button" data-go="intro">About kana</button>${all?'<button type="button" data-go="spell">Spelling rules</button><button type="button" data-go="read">Reading</button>':''}</nav>
  ${all?'':'<p class="mute small kncenter">Spelling rules and reading practice open after all 20 columns.</p>'}`}
function knCols(){const cur=kCur();
  const tile=c=>`<button type="button" class="kntile${kDone(c.id)?' done':kLearned(c.id)?' half':''}${cur&&cur.id===c.id?' nx':''}" data-col="${c.id}" lang="ja"><b>${c.ks.join('')}</b><span>${kDone(c.id)?'✓ ':''}${c.s==='h'?'hiragana':'katakana'}</span></button>`;
  return kBack()+`<section class="card"><h3>All columns</h3><p class="mute small">${KCOLS.filter(c=>kDone(c.id)).length} of 20 done. Tap a column to go back over it.</p><div class="kntiles">${KCOLS.map(tile).join('')}</div></section>`}
function knColView(id,step,review){const c=KCOL[id],R=c.R,i=KCOLS.indexOf(c),h=c.s==='h',first=kFirst(id),look=kLookAt(i),mn=kLr().mn||{},cc=kCol(id);
  if(!step||step==='done')step='listen';
  const cur=kStep(id),ci=cur==='done'?99:KSTEPS.findIndex(([s])=>s===cur);
  const dots=`<ol class="knsteps">${KSTEPS.map(([s,t],j)=>{const on=s===step,ok=j<ci;return `<li><button type="button" data-step="${s}"${j>ci?' disabled':''} class="${on?'on':ok?'ok':''}"${on?' aria-current="step"':''}>${ok?'✓ ':''}${j+1}. ${t}</button></li>`}).join('')}</ol>`;
  let body='';
  if(step==='listen'){
    const rows=c.ks.map((k,j)=>`<div class="knrow"><b lang="ja">${k}</b><div><span class="knr">${esc(R.r[j])}</span><br><span class="mute small">${esc(R.snd[j]||'')}</span></div>${kPlay(k)}</div>`).join('');
    body=`${h?(R.note?`<p class="small">${esc(R.note)}</p>`:''):`<p class="small">Same sounds as the <span lang="ja">${R.h[0]}</span> column in hiragana.</p>`}
     <p>Play each sound and say it right back, copying it as closely as you can. Go through all five a few times.</p>
     ${'speechSynthesis' in window?`<button type="button" class="knplayall" data-sayall="${c.ks.join('')}">▶ Play all five</button>`:''}
     <div class="knrows">${rows}</div>
     <p class="small mute">The ${kA(KL_.ubc,'pronunciation guide')} has recordings of every sound.</p>
     <button type="button" class="prim knwide" data-step="write" data-mark="l">Next: write them</button>
     ${kDone(id)?'':'<button type="button" class="knlink" data-know>I already know this column</button>'}`}
  else if(step==='write')body=`<p>Watch the stroke order, then trace each kana on the pad. Write each one ${KWNEED} times. The last time has no guide.</p>
     <div class="kwbox">${knWritePad(c)}</div>
     <p class="small">Then write each one 5 to 10 times on paper, saying it out loud. ${kA(h?KL_.hps:KL_.kps,'Practice sheet')}</p>
     <details class="knhelp"><summary>Help with the shapes</summary>
      <p class="small">If a shape won't stick, look at the ${kA(h?KL_.hmn:KL_.kmn,'mnemonic chart (Tofugu)')} or write your own reminder. Yours shows on the back of the card when you drill.</p>
      ${c.ks.map(k=>`<label class="knmnr"><b lang="ja">${k}</b><input class="knmn" data-k="${k}" value="${esc(mn[k]||'')}" placeholder="Your reminder" aria-label="Your reminder for ${k}"></label>`).join('')}</details>
     <button type="button" class="${c.ks.every(x=>(kWp.id===id&&kWp.n[x]||0)>=KWNEED)?'prim ':''}knwide" data-step="drill" data-mark="wr">Next: drill them</button>
     <p class="mute small kvgcr">Stroke order from ${kA('https://kanjivg.tagaini.net','KanjiVG')}, CC BY-SA 3.0.</p>`;
  else if(step==='drill'){const kat=c.s==='k',pair=kat?[...R.h,...R.k]:[];
    body=(cc.a&&!review&&kat?`<p class="knok">✓ You drilled these ${c.ks.length}.</p>`:`<p>Each card shows one kana. Say it out loud, then tap the card to check. You'll go through them ${KROUNDS} times.</p><p class="small mute">After that, any you didn't read within 2 seconds come back until none are left.</p>
     <button type="button" class="prim knwide" data-drill="col">Drill these ${c.ks.length}</button>`)+
     (kat&&(cc.a||review)?`<p${review?' class="knh"':''}>Now mix them with the hiragana: <span lang="ja">${R.h} ${R.k}</span>.</p><button type="button" class="${cc.a&&!review?'prim ':''}knwide" data-drill="pair">Drill all ${pair.length}</button>`:'')}
  else body=`<p>Every word here uses only kana you've learned. Read each one out loud, then tap it to check.</p>${knWords(KWROW[id]||[])}
     ${look.length?`<div class="knwatch"><b>Watch out for</b><ul class="knlook">${look.map(([g,t])=>`<li><b lang="ja">${esc(g)}</b>: ${esc(t)}</li>`).join('')}</ul></div>`:''}
     ${review?'':`<button type="button" class="prim knwide" data-fin>${KCOLS[i+1]?`Done. Next: <span lang="ja">${KCOLS[i+1].ks[0]}</span> column`:'Done'}</button>`}`;
  return (review?`<button type="button" class="knback" data-go="cols">← All columns</button>`:'')+`<section class="card knhero"><p class="mute small knpos">Column ${i+1} of 20 · ${h?'hiragana':'katakana'}</p>
   <h2 class="kncolh" lang="ja">${c.ks.join(' ')}</h2>${dots}${body}</section>`}
let kPick=new Set();
const kPrefs=()=>Object.assign({mode:'r',snd:false},kLr().pr||{});
function kSlow(n){const k=kLr().k||{};return Object.entries(k).filter(([,s])=>s.n>=3&&s.t).sort((a,b)=>b[1].t-a[1].t).slice(0,n)}
function kPile(p){const ids=kPileIds();
  if(p==='all')return ids;if(p==='h')return ids.filter(kIsH);if(p==='k')return ids.filter(k=>!kIsH(k));
  if(p==='look')return[...new Set(KLOOK.flatMap(([g])=>g.split(' / ')).filter(k=>ids.includes(k)))];
  if(p==='slow')return kSlow(10).map(x=>x[0]);if(p==='pick')return KCOLS.filter(c=>kPick.has(c.id)).flatMap(c=>c.ks);
  if(p==='dk')return KRULES[0].drill.flatMap(x=>[...x[0],...x[1]]);if(p==='dkh')return KRULES[0].drill.flatMap(x=>[...x[0]]);if(p==='dkk')return KRULES[0].drill.flatMap(x=>[...x[1]]);
  if(p==='yo')return KYO.flat();if(p==='yoh')return KYO.slice(0,11).flat();if(p==='yok')return KYO.slice(11).flat();if(p==='fx')return KFX.slice();return[]}
const kPileName={all:'Everything you\'ve learned',h:'Hiragana',k:'Katakana',look:'Look-alikes',slow:'Your slowest',pick:'Your columns',dk:'Dakuten and handakuten',dkh:'Dakuten and handakuten',dkk:'Dakuten and handakuten',yoh:'Combined sounds',yok:'Combined sounds',yo:'Combined sounds',fx:'Foreign sounds'};
function knSpell(){const sp=kLr().sp||{};let vid=false;
  return kBack()+`<section class="card"><p class="small" style="margin:0">After the basic kana, read Genki I starting on page 20. It covers these in this order. None of them are new characters: each one builds on the 46 you know.</p></section>`+
  KRULES.map((r,i)=>{const v=r.vid&&!vid;if(r.vid)vid=true;
    const dr=r.id==='dk'?`<div class="knbtns"><button type="button" data-pile="dkh">Drill hiragana (25)</button><button type="button" data-pile="dkk">Drill katakana (25)</button></div>`:r.id==='yo'?`<div class="knbtns"><button type="button" data-pile="yoh">Drill hiragana (33)</button><button type="button" data-pile="yok">Drill katakana (33)</button></div>`:r.id==='fx'?`<div class="knbtns"><button type="button" data-pile="fx">Drill these (${KFX.length})</button></div>`:'';
    return `<section class="card"><h3>${i+1}. ${esc(r.t)}${sp[r.id]?' <span class="knok">✓</span>':''}</h3>${r.p.map(x=>`<p class="small">${esc(x)}</p>`).join('')}
     ${v?`<p class="small">Watch ${kA(KL_.vid,'this video on small っ and long vowels')}, then practice with the words.</p>`:''}${dr}
     ${r.w.map(([t,l])=>`<h4 class="knh4">${t}</h4>${knWords(l)}`).join('')}</section>`}).join('')}
function knSents(s){const b=(kLr().best||{})[s.id],run=kTm&&kTm.id===s.id;
  return `<details class="knset"><summary><b>${esc(s.t)}</b>${b?`<span class="mute small"> · best ${Math.floor(b/60)}:${pad(b%60)}</span>`:''}</summary>
   ${s.kt?'<p class="small">Spot the katakana words first, then read the whole sentence.</p>':''}
   <ol class="knsent" lang="ja">${s.s.split('|').map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
   <button type="button" data-tm="${s.id}" class="${run?'prim':''}">${run?'Stop the timer':'Time me'}</button></details>`}
let kTm=null;
function knRead(){const ok=!!st.kana;
  return kBack()+`<section class="card"><h3>Reading practice</h3><p class="small">Read each word or sentence out loud. Open one section at a time.</p>
   <details class="knset"><summary><b>Three tricky particles</b></summary><p class="small">${esc(KPART[0])}</p><ul class="small">${KPART[1].map(x=>`<li lang="ja">${x}</li>`).join('')}</ul>${KPART.slice(2).map(x=>`<p class="small">${esc(x)}</p>`).join('')}</details>
   <details class="knset"><summary><b>Look-alike kana</b></summary>
    <h4 class="knh4">Hiragana</h4><ul class="knlook">${KLOOK.filter(([g])=>kIsH(g)).map(([g,t])=>`<li><b lang="ja">${esc(g)}</b>: ${esc(t)}</li>`).join('')}</ul>
    <h4 class="knh4">Katakana</h4><ul class="knlook">${KLOOK.filter(([g])=>!kIsH(g)).map(([g,t])=>`<li><b lang="ja">${esc(g)}</b>: ${esc(t)}</li>`).join('')}</ul></details></section>
  <section class="card"><h3>Words</h3><p class="small">Tap a word to check it.</p>
   ${KWMORE.map(([t,l])=>`<details class="knset"><summary><b>${esc(t)}</b><span class="mute small"> · ${l.length}</span></summary>${knWords(l)}</details>`).join('')}
   <details class="knset"><summary><b>Words by column</b></summary>${KCOLS.map(c=>`<h4 class="knh4"><span lang="ja">${c.ks[0]}</span> column · ${c.s==='h'?'hiragana':'katakana'}</h4>${knWords(KWROW[c.id]||[])}`).join('')}</details></section>
  <section class="card"><h3>Sentences</h3><p class="small">Everything here is in kana with no kanji, so you read every character. Don't worry about the meaning; some are silly on purpose. Read a set again until it's smooth, and time yourself to see it get faster.</p>
   ${KSENT.map(knSents).join('')}</section>
  <section class="card"><h3>Ready for Stage I?</h3><p class="small">Try to ace the ${kA(KL_.quiz,'Tofugu Kana Test')}. Once you can read the words and sentences here, you're ready for Genki, kanji and grammar.</p>
   ${ok?'<p class="small knok">✓ You marked that you can read hiragana and katakana.</p>':'<button type="button" class="prim" data-canread>I can read hiragana and katakana</button>'}</section>`}

// ---------- Flashcard drill ----------
// One pile: show a card, the student reads it out loud and flips. Right within 2 seconds: set aside. Otherwise it comes back next round.
let kD=null;
const kKeys=()=>{try{return matchMedia('(hover:hover)').matches}catch(e){return false}};
const KROUNDS=15;
function kDrill(ids,label,onDone,min){ids=[...new Set(ids)];if(!ids.length)return;const pr=kPrefs();
  kD={ids,label,onDone,min:min||1,mode:pr.mode,snd:pr.snd,pile:kShuf(ids),next:[],round:1,tries:{},slow:{},act:0,tick:Date.now(),cur:null,t0:0,flip:0,msg:'',fin:false};
  $('knDrill').hidden=false;document.body.classList.add('kndr');kShow()}
function kActive(){const n=Date.now();kD.act+=Math.min(n-kD.tick,30000);kD.tick=n}
function kShow(){const d=kD,el=$('knDrill');
  if(!d.pile.length){if(d.round<d.min){d.round++;let p=kShuf(d.ids);if(p.length>1&&p[0]===d.cur)p.push(p.shift());d.pile=p;d.next=[]}else{if(!d.next.length){kEnd(true);return}d.round++;let p=kShuf(d.next);if(p.length>1&&p[0]===d.cur){p.push(p.shift())}d.pile=p;d.next=[];d.msg=(d.msg?d.msg+' ':'')+`Extra round: ${p.length} left.`}}
  d.cur=d.pile.shift();d.flip=0;d.t0=performance.now();const id=d.cur,w=d.mode==='w',left=d.pile.length+d.next.length+1;
  el.innerHTML=`<div class="kdtop"><span><b>${esc(d.label)}</b><br><span class="mute small">${d.min>1&&d.round<=d.min?`Round ${d.round} of ${d.min} · ${d.pile.length+1} left this round`:`${left} left`}</span></span><button type="button" data-kd="stop">Stop</button></div>
   <p class="kdmsg mute small" aria-live="polite">${esc(d.msg)}</p>
   <button type="button" class="kdcard" data-kd="flip" aria-label="Flip the card"><span class="kdf${w?' kdw':''}" lang="ja">${w?`${esc(kTyped(id))}<small>${kIsH(id)?'hiragana':'katakana'}</small>`:esc(id)}</span><span class="kdb" hidden></span></button>
   <p class="kdhint mute small">${w?'Write it on paper, then tap the card.':'Say it out loud, then tap the card.'}${kKeys()?' Space flips.':''}</p>
   <div class="kdans" hidden><button type="button" class="kdno" data-kd="no">Missed <small>1</small></button><button type="button" class="prim kdyes" data-kd="yes">Got it <small>2</small></button></div>`;
  d.msg=''}
function kFlip(){const d=kD;if(!d||d.flip||d.fin)return;d.flip=performance.now();const id=d.cur,ms=d.flip-d.t0,el=$('knDrill'),mn=kMn(id),sd=kSnd(id);
  const b=el.querySelector('.kdb');b.hidden=false;
  b.innerHTML=(d.mode==='w'?`<span class="kdbig" lang="ja">${esc(id)}</span><span class="kdr">${esc(kAns(id))}</span>`:`<span class="kdr">${esc(kAns(id))}</span>`)+(sd?`<span class="mute small">${esc(sd)}</span>`:'')+(mn?`<span class="kdmn">${esc(mn)}</span>`:'')+(d.mode==='r'?`<span class="mute small">${(ms/1000).toFixed(1)} s</span>`:'');
  el.querySelector('.kdans').hidden=false;el.querySelector('.kdhint').hidden=true;if(d.snd)kSay(id)}
function kAnswer(got){const d=kD;if(!d||!d.flip||d.fin)return;kActive();const id=d.cur,ms=d.flip-d.t0,fast=got&&(d.mode==='w'||ms<=KFAST);
  d.tries[id]=(d.tries[id]||0)+1;if(!fast)d.slow[id]=(d.slow[id]||0)+1;
  if(d.mode==='r'){const L=KL(),s=L.k[id]||(L.k[id]={n:0,f:0,m:0,t:0,l:0});s.n++;if(fast)s.f++;else s.m++;if(got)s.t=Math.round(s.t?s.t*.7+ms*.3:ms);s.l=Date.now()}
  if(!fast&&d.round>=d.min){d.next.push(id);if(got)d.msg=`${(ms/1000).toFixed(1)} s on ${id}, so it comes back.`}
  kShow()}
function kEnd(full){const d=kD;if(!d)return;kActive();d.fin=true;const L=KL(),m=d.act+(L.rem||0),mins=Math.floor(m/60000);L.rem=m-mins*60000;
  if(full&&d.onDone)d.onDone();
  if(mins>0){const dk=key(today());let r=st.days.find(x=>x[0]===dk);if(!r){r=[dk,0,0,0,0,0];st.days.push(r)}r[1]=(r[1]||0)+mins;refresh()}else save();
  if(!full){kClose();return}
  const hard=Object.entries(d.slow).sort((a,b)=>b[1]-a[1]).slice(0,6),sec=Math.round(d.act/1000);
  $('knDrill').innerHTML=`<div class="kdtop"><span><b>${esc(d.label)}</b></span></div>
   <div class="kddone"><h2>Done</h2><p>${d.ids.length} kana in ${d.round} round${d.round>1?'s':''}, ${Math.floor(sec/60)}:${pad(sec%60)}.</p>
   ${hard.length?`<p class="small">Missed or slow most often: <span lang="ja">${hard.map(([k,n])=>`${esc(k)} (${n})`).join(', ')}</span></p>`:'<p class="small">Every card read within 2 seconds.</p>'}
      <div class="knbtns"><button type="button" class="prim" data-kd="close">${d.onDone?'Continue':'Done'}</button><button type="button" data-kd="again">Drill again</button></div></div>`}
function kClose(){$('knDrill').hidden=true;$('knDrill').innerHTML='';document.body.classList.remove('kndr');kD=null;knDraw()}

// ---------- Events ----------
(()=>{const p=$('p-kana');if(!p)return;
  const go=v=>{kV=v;knDraw();scrollTo(0,0)};
  const mark=(ids,fs)=>{const L=KL(),d=key(today());ids.forEach(id=>{const c=L.c[id]||(L.c[id]={});fs.forEach(f=>{if(!c[f])c[f]=d})})};
  const after=(id,s)=>{if(kV.v==='col')kV.step=s;else kV.step=null};
  $('knBody').addEventListener('click',e=>{const t=e.target;
    const say=t.closest('[data-say]');if(say){kSay(say.dataset.say);return}
    const sa=t.closest('[data-sayall]');if(sa){[...sa.dataset.sayall].forEach((k,j)=>setTimeout(()=>kSay(k),j*1600));return}
    const w=t.closest('.knwt');if(w){w.parentNode.classList.toggle('on');return}
    const ip=t.closest('[data-ip]');if(ip){kV.p=+ip.dataset.ip;knDraw();scrollTo(0,0);return}
    const g=t.closest('[data-go]');if(g){const v=g.dataset.go;
      if(v==='start'){const L=KL();L.go=key(today());save();go({v:'home'});return}
      if(v==='open'){const L=KL();L.open=true;save();go({v:'cols'});return}
      if(v==='keep'){kKeep=key(today());go({v:'home'});return}
      if(v==='intro'){go({v:'intro',p:0});return}
      go({v});return}
    const col=t.closest('[data-col]');if(col){const id=col.dataset.col,cur=kCur();
      if(cur&&cur.id===id)go({v:'home'});else go({v:'col',id,step:kStep(id)==='done'?'listen':kStep(id)});return}
    const id=kV.v==='col'?kV.id:(kCur()||{}).id;
    const sp=t.closest('[data-step]');if(sp&&id){if(sp.dataset.mark){mark([id],[sp.dataset.mark]);save()}
      if(kV.v==='col')kV.step=sp.dataset.step;else kV.step=sp.dataset.mark?null:sp.dataset.step;knDraw();scrollTo(0,0);return}
    const dr=t.closest('[data-drill]');if(dr&&id){const c=KCOL[id],kat=c.s==='k';
      if(dr.dataset.drill==='col')kDrill(c.ks,`${c.ks[0]} column`,()=>{mark([id],kat?['l','wr','a']:['l','wr','a','d']);after(id,kat?'drill':'words')},KROUNDS);
      else{const hid=c.R.id;kDrill([...c.R.h,...c.R.k],`${c.R.h[0]} and ${c.R.k[0]} mixed`,()=>{mark([hid],['l','wr','a','d']);mark([id],['l','wr','a','d']);after(id,'words')},KROUNDS)}return}
    if(t.closest('[data-fin]')&&id){mark([id],['l','wr','a','d','w']);save();go({v:'home'});return}
    if(t.closest('[data-know]')&&id){mark([id],['l','wr','a','d','w']);save();banner(`Marked the ${KCOL[id].ks[0]} column as done.`);if(kV.v!=='col')kKeep=key(today());go(kV.v==='col'?{v:'cols'}:{v:'home'});return}
    const pk=t.closest('[data-pk]');if(pk){const k=pk.dataset.pk;kPick.has(k)?kPick.delete(k):kPick.add(k);knDraw();const d=$('knBody').querySelector('.knmoreopts');if(d)d.open=true;const q=$('knBody').querySelector('.knpick');if(q)q.open=true;return}
    const md=t.closest('[data-mode]');if(md){const L=KL();L.pr=Object.assign(kPrefs(),{mode:md.dataset.mode});save();knDraw();const d=$('knBody').querySelector('.knmoreopts');if(d)d.open=true;return}
    const pl=t.closest('[data-pile]');if(pl){const k=pl.dataset.pile,rule=/^dk/.test(k)?'dk':/^yo/.test(k)?'yo':k==='fx'?'fx':null;
      kDrill(kPile(k),kPileName[k]||'Drill',rule?()=>{KL().sp[rule]=key(today())}:null);return}
    const tm=t.closest('[data-tm]');if(tm){const tid=tm.dataset.tm;
      if(kTm&&kTm.id===tid){const s=Math.round((Date.now()-kTm.t)/1000),L=KL(),b=L.best[tid];kTm=null;if(s>=5&&(!b||s<b))L.best[tid]=s;save();banner(`${Math.floor(s/60)}:${pad(s%60)}${b&&s>=b?`. Your best is ${Math.floor(b/60)}:${pad(b%60)}.`:s>=5?'. New best.':''}`)}
      else kTm={id:tid,t:Date.now()};
      const det=tm.closest('details');knDraw();const nd=[...$('knBody').querySelectorAll('[data-tm]')].find(x=>x.dataset.tm===tid);if(nd&&det)nd.closest('details').open=true;return}
    if(t.closest('[data-canread]')){st.kana=true;refresh();banner('Marked. You\'re on Stage I now. To keep Kana under Study, turn it on in Settings under Learning path.');show('progress')}});
  $('knBody').addEventListener('change',e=>{const t=e.target;
    if(t.classList.contains('knmn')){const L=KL(),v=t.value.trim().slice(0,200);if(v)L.mn[t.dataset.k]=v;else delete L.mn[t.dataset.k];save()}
    if(t.id==='knSnd'){const L=KL();L.pr=Object.assign(kPrefs(),{snd:t.checked});save()}});
  $('knDrill').addEventListener('click',e=>{const b=e.target.closest('[data-kd]');if(!b||!kD)return;const a=b.dataset.kd;
    if(a==='flip')kFlip();else if(a==='yes')kAnswer(true);else if(a==='no')kAnswer(false);else if(a==='stop')kEnd(false);else if(a==='close')kClose();
    else if(a==='again'){const d=kD;kDrill(d.ids,d.label,d.onDone,d.min)}});
  document.addEventListener('keydown',e=>{if(!kD||$('knDrill').hidden||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;
    if(kD.fin){if(k==='Escape'){e.preventDefault();kClose()}return}
    if(k==='Escape'){e.preventDefault();kEnd(false);return}
    if(!kD.flip){if(k===' '||k==='Enter'){e.preventDefault();kFlip()}return}
    if(k==='1'||k==='ArrowLeft'){e.preventDefault();kAnswer(false)}else if(k==='2'||k==='ArrowRight'||k==='Enter'){e.preventDefault();kAnswer(true)}});
  const cb=$('kanaTabSet');if(cb)cb.onchange=()=>{const L=KL();L.tab=cb.checked;save();kanaNav()};
  try{kanaNav()}catch(e){}})();

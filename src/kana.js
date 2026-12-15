// ---------- Kana: learn hiragana and katakana one column at a time ----------
// Follows the ATLJapanese kana routine: hiragana column, then the same column in katakana, then everything so far in one pile.
// Phase 1: play each sound, say it back, write it 5-10 times. Phase 2: flashcards by recognition until each kana takes 1-2 seconds.
// Progress lives in st.kanaL and syncs with the profile. Each card's id is the kana itself, and kanaL.k keeps its history,
// so a spaced-repetition scheduler (like the FSRS one in srs.js) could take over reviews later.
const KROWS=[
 {id:'a',h:'あいうえお',k:'アイウエオ',r:['a','i','u','e','o'],snd:['"a" in father','"i" in machine','"oo" in food','"e" in egg','"o" in go'],note:'Japanese has only these five vowel sounds. Every other kana except ん is a consonant plus one of them.'},
 {id:'k',h:'かきくけこ',k:'カキクケコ',r:['ka','ki','ku','ke','ko'],snd:['"ka" in karma','"key"','"coo"','"ke" in kelp','"co" in coat']},
 {id:'s',h:'さしすせそ',k:'サシスセソ',r:['sa','shi','su','se','so'],snd:['"sa" in salsa','"shee" in sheep','"sue"','"se" in sell','"so" in soda'],note:'し is spelled shi, not si.'},
 {id:'t',h:'たちつてと',k:'タチツテト',r:['ta','chi','tsu','te','to'],snd:['"ta" in taco','"chee" in cheese','"tsu" in tsunami','"te" in telescope','"to" in toe'],note:'つ is new for English speakers. Say t and s together as one quick sound, like the end of "cats", then u. ち is spelled chi and つ is spelled tsu.'},
 {id:'n',h:'なにぬねの',k:'ナニヌネノ',r:['na','ni','nu','ne','no'],snd:['"na" in nachos','"nee" in needle','"noo" in noodle','"ne" in Nelly','"no" in nose']},
 {id:'h',h:'はひふへほ',k:'ハヒフヘホ',r:['ha','hi','fu','he','ho'],snd:['"ha" in haha','"he"','soft, between f and h','"he" in help','"ho ho ho"'],note:'ふ is a soft breath, like blowing gently. The lips don\'t touch the teeth.'},
 {id:'m',h:'まみむめも',k:'マミムメモ',r:['ma','mi','mu','me','mo'],snd:['"ma"','"me"','"moo"','"me" in mess','"mo" in more']},
 {id:'y',h:'やゆよ',k:'ヤユヨ',r:['ya','yu','yo'],snd:['"ya" in yacht','"you"','"yo" in yo-yo'],note:'Only three. The old yi and ye are gone.'},
 {id:'r',h:'らりるれろ',k:'ラリルレロ',r:['ra','ri','ru','re','ro'],snd:['a tongue tap, between r and l','','','',''],note:'Not an English r. It\'s a quick tap of the tongue, between r and l.'},
 {id:'w',h:'わをん',k:'ワヲン',r:['wa','o','n'],snd:['"wa" in wasabi','like お','n'],note:'を sounds like お and is used almost only as a particle. In romaji it\'s sometimes written wo. ん is the only kana that\'s just a consonant. Hold it as long as any other kana.'}];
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
 {id:'tsu',t:'Small っ: doubled consonants',p:['A small っ doubles the next consonant with a short pause, about as long as one kana: きって is kit-te, not ki-te.','In katakana it\'s a small ッ. Compare its size with つ and ツ.'],vid:true,
  w:[['Hiragana',kW('きって|切手|stamp;きっぷ|切符|ticket;もっと||more;きっと||surely;ずっと||the whole time;まっすぐ||straight ahead;みっつ|三つ|three (things);いっぱい||full, a lot;ざっし|雑誌|magazine;けっこん|結婚|marriage;にっき|日記|diary;さっか|作家|writer;こっち||this way;しっぱい|失敗|failure')],
   ['Katakana',kW('カップ||cup;ネット||internet;ホット||hot (drink);セット||set;ペット||pet;バッグ||bag;ベッド||bed;チケット||ticket;ポケット||pocket;ストップ||stop;カット||cut;スリッパ||slippers;ロボット||robot;ネックレス||necklace;ハット||hat;マッチ||match')]]},
 {id:'yo',t:'Small ゃ ゅ ょ: combined sounds',p:['A small ゃ, ゅ or ょ after an i-column kana makes one combined sound: き + ょ is きょ (kyo), not ki-yo.','Compare the size: きや is ki-ya, two sounds. きゃ is kya, one sound.'],
  drill:'yo',
  w:[['Hiragana',kW('きょう|今日|today;きょねん|去年|last year;おちゃ|お茶|tea;しゃしん|写真|photo;しゅくだい|宿題|homework;じしょ|辞書|dictionary;いしゃ|医者|doctor;かいしゃ|会社|company;びょういん|病院|hospital;りょこう|旅行|trip;りょうり|料理|cooking;ちょっと||a little;ひゃく|百|hundred;きゅう|九|nine;きゃく|客|guest, customer;ぎゅうにゅう|牛乳|milk;しょうゆ|醤油|soy sauce;としょかん|図書館|library;しょくどう|食堂|cafeteria;にゅうがく|入学|starting school;しゃちょう|社長|company president;ちゃいろ|茶色|brown')],
   ['Katakana',kW('シャツ||shirt;シャワー||shower;ジュース||juice;ニュース||news;メニュー||menu;チャンス||chance;ジャケット||jacket;キャンプ||camping;シャンプー||shampoo;コンピューター||computer;チョコレート||chocolate;チャーハン||fried rice;キャベツ||cabbage;キャップ||cap;シューズ||shoes;ジャム||jam;ジャズ||jazz;ジャンプ||jump;ジョギング||jogging;チャット||chat;ショッピング||shopping;ミュージック||music')]]},
 {id:'long',t:'Long vowels',p:['A long vowel is held twice as long. In hiragana you write the extra vowel: おかあさん is o-ka-a-sa-n. Long e is usually written with い (せんせい) and long o with う (がっこう).','In katakana a dash holds the vowel: コーヒー. Short and long can change the word: おばさん is aunt, おばあさん is grandmother.'],vid:true,
  w:[['Hiragana',kW('おかあさん|お母さん|mother;おとうさん|お父さん|father;おにいさん|お兄さん|older brother;ねえさん|姉さん|older sister;おじいさん||grandfather;おばあさん||grandmother;せんせい|先生|teacher;せいと|生徒|student;がっこう|学校|school;こうこう|高校|high school;えいご|英語|English;えいが|映画|movie;どうぞ||please, go ahead;こうえん|公園|park;ひこうき|飛行機|airplane;くうこう|空港|airport;くうき|空気|air;すうじ|数字|number;とおい|遠い|far;おおい|多い|many;おおきい|大きい|big;きのう|昨日|yesterday;とけい|時計|clock, watch;きれい||pretty, clean;ぼうし|帽子|hat;とうふ|豆腐|tofu;そうじ|掃除|cleaning;けいさつ|警察|police;れいぞうこ|冷蔵庫|refrigerator;もうすぐ||soon;ゆうべ|夕べ|last night;ふうせん|風船|balloon')],
   ['Katakana',kW('コーヒー||coffee;ケーキ||cake;ゲーム||game;スーパー||supermarket;メール||email;ビール||beer;カード||card;テーブル||table;ボールペン||ballpoint pen;デパート||department store;コーラ||cola;アイスクリーム||ice cream;ハンバーガー||hamburger;サッカー||soccer;ボール||ball;ギター||guitar;スキー||skiing;プール||pool;ルール||rule;セーター||sweater;コート||coat;トースト||toast;フルーツ||fruit;エレベーター||elevator')]]},
 {id:'fx',t:'Katakana for foreign sounds',p:['Katakana uses small vowels for sounds Japanese didn\'t have: テ + ィ is ティ (ti), フ + ァ is ファ (fa), ウ + ェ is ウェ (we). Like ゃゅょ, the pair is one sound.'],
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
// ---------- State ----------
const KFAST=2000;
const kLr=()=>st&&st.kanaL&&typeof st.kanaL==='object'?st.kanaL:{};
function KL(){if(!st.kanaL||typeof st.kanaL!=='object')st.kanaL={};const l=st.kanaL;['c','k','best'].forEach(x=>{if(!l[x]||typeof l[x]!=='object')l[x]={}});return l}
const kCol=id=>(kLr().c||{})[id]||{};
const kDone=id=>!!kCol(id).w;
const kIsH=s=>/[ぁ-ゟ]/.test(s);
const kAns=id=>({'を':'o (also written wo)','ヲ':'o (also written wo)','ぢ':'ji (rare, sounds like じ)','ヂ':'ji (rare, sounds like ジ)','づ':'zu (rare, sounds like ず)','ヅ':'zu (rare, sounds like ズ)'})[id]||kRoma(id);
const kSnd=id=>{const i=KCOLOF[id];if(i===undefined)return'';const c=KCOLS[i];return c.R.snd[c.ks.indexOf(id)]||''};
const kShuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const kPrefs=()=>Object.assign({snd:true,voice:''},kLr().pr||{});
// ---------- Voice ----------
// Uses the best Japanese voice the device has. Edge's online "Natural" voices and Chrome's Google voice sound far better than the old system voices.
function kVoices(){try{return speechSynthesis.getVoices().filter(v=>/^ja/i.test(v.lang))}catch(e){return[]}}
function kVRank(v){const n=v.name+' '+v.voiceURI;return /Online \(Natural\)/i.test(n)?0:/\(Natural\)|Hattori|Google|premium/i.test(n)?1:/enhanced/i.test(n)?2:/Kyoko|O-?Ren|Otoya/i.test(n)?3:/Microsoft/i.test(n)?4:5}
function kBestVoice(){const vs=kVoices(),p=kPrefs().voice;return vs.find(v=>v.voiceURI===p)||vs.slice().sort((a,b)=>kVRank(a)-kVRank(b))[0]||null}
// Kana and words play the VOICEVOX recording (vvPlay in lookup.js) when there is one, else the device voice below.
function kSay(t,rate){const go=()=>vvPlay(t,()=>kDevSay(t,rate));if(vvSet)go();else{const p=vvLoad();p?p.then(go):kDevSay(t,rate)}}
function kDevSay(t,rate){if(!('speechSynthesis' in window)){banner('This browser can\'t play sounds.');return}
  const v=kBestVoice();if(!v&&speechSynthesis.getVoices().length){banner('This device has no Japanese voice.');return}
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';if(v)u.voice=v;u.rate=rate||(/Natural|Google/.test(v&&v.name||'')?.9:.8);speechSynthesis.speak(u)}
try{speechSynthesis.getVoices()}catch(e){}
const kPlay=(t,r)=>'speechSynthesis' in window?`<button type="button" class="knplay" data-say="${esc(t)}"${r?` data-rate="${r}"`:''} aria-label="Play ${esc(t)}">▶</button>`:'';
const kA=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
// Sentence sets. Each line: kana sentence, then an English translation (written for this app).
const KSENT=[
 {id:'h3',t:'Hiragana set 1',s:[
  ['となりのおばあさんは、まいあさごじにおきて、ねこといっしょにらじおたいそうをしています。','The old woman next door gets up at five every morning and does radio exercises with her cat.'],
  ['れいぞうこにかくしておいたぷりんを、おとうとがぜんぶたべてしまった。ぜったいにゆるさない。','My little brother ate all the pudding I hid in the fridge. I will never forgive him.'],
  ['うちゅうじんにみちをきかれたので、ちかくのこうばんまでつれていってあげました。','An alien asked me for directions, so I walked them to the nearby police box.'],
  ['しゃちょうがかいぎのとちゅうでねむってしまい、ねごとで「からあげ!」とさけんだ。','The company president fell asleep in the middle of a meeting and shouted "Fried chicken!" in their sleep.'],
  ['ぼくのゆめは、せかいでいちばんおおきいおにぎりをつくって、ぎねすきろくにのることです。','My dream is to make the world\'s biggest rice ball and get into the Guinness World Records.'],
  ['きょうはあめなので、かさのかわりにふらいぱんをもってがっこうへいきました。','It\'s raining today, so I took a frying pan to school instead of an umbrella.'],
  ['たぬきがえきまえのこんびにでばいとをしているといううわさは、ほんとうですか。','Is it true that a tanuki works part-time at the convenience store by the station?'],
  ['ちょっとまって!そのじゃがいも、さっきしゃべってなかった?','Wait! Didn\'t that potato just talk?'],
  ['いもうとはぴあののれんしゅうがきらいなので、はむすたーにかわりにひかせようとしている。','My little sister hates piano practice, so she\'s trying to get her hamster to play for her.'],
  ['でんしゃのなかで、しらないおじさんがわたしのおべんとうをじっとみつめていた。','On the train, a man I didn\'t know kept staring at my lunch box.'],
  ['ひゃくえんみせでかったしゃぼんだまをふくと、なぜかきゅうきゅうしゃのおとがする。','When I blow the soap bubbles I bought at the 100-yen shop, they make an ambulance sound.'],
  ['あしたのしけんにでるかんじをぜんぶおぼえるまで、ぜったいにねないぞ。...と、きのうもいった。','I won\'t sleep until I\'ve learned every kanji on tomorrow\'s test... is what I said yesterday too.']]},
 {id:'h4',t:'Hiragana set 2',s:[
  ['うちのいぬは、ゆうびんやさんがくるたびに、うれしすぎてうたをうたいはじめる。','Every time the mail carrier comes, our dog gets so happy it starts singing.'],
  ['しゅくだいをわすれたりゆうを、「うちゅうじんにとられました」とせんせいにせつめいした。','I told the teacher I didn\'t have my homework because "aliens took it."'],
  ['おとうさんのいびきがうるさすぎて、となりのいえのにわとりがあさだとかんちがいした。','Dad snored so loudly that the rooster next door thought it was morning.'],
  ['どうしてもねむれないよるは、ひつじのかわりにぎょうざをかぞえることにしている。','On nights when I can\'t sleep, I count gyoza instead of sheep.'],
  ['こんびにで「あたためますか」ときかれて、なぜか「はい、こころを」とこたえてしまった。','At the convenience store they asked "Should I heat it up?" and I answered "Yes, my heart."'],
  ['ゆきだるまをつくったら、つぎのひのあさ、ちゃんとげんかんのまえにたっていた。','I built a snowman, and the next morning it was standing right at the front door.'],
  ['ちきゅうがまるいことはしっているけど、じぶんのめでたしかめたことはまだない。','I know the Earth is round, but I haven\'t checked with my own eyes yet.'],
  ['たんじょうびぷれぜんとに、おばあちゃんからなまのたこがいっぴきとどいた。','For my birthday, Grandma sent me a whole raw octopus.'],
  ['きっさてんでこーひーをたのんだら、なぜかちゃわんにはいったみそしるがでてきた。','I ordered coffee at a café, and they brought miso soup in a rice bowl.'],
  ['まいばんねるまえに、ぬいぐるみたちとあしたのよていについてかいぎをしています。','Every night before bed, I hold a meeting with my stuffed animals about tomorrow\'s plans.'],
  ['ちゅうしゃじょうにとめたじてんしゃが、かえってきたらさんりんしゃになっていた。','The bike I left in the parking lot was a tricycle when I came back.'],
  ['しょうらいのゆめは、ねこのことばをほんやくするしごとです。きゅうりょうはにぼしでいいです。','My dream job is translating cat language. I\'m fine being paid in dried sardines.']]},
 {id:'k1',t:'Katakana set 1',kt:1,s:[
  ['あさごはんに、トーストとベーコンとオレンジジュースをたのんだら、ぜんぶカレーあじだった。','I ordered toast, bacon and orange juice for breakfast, and it all tasted like curry.'],
  ['スーパーでアイスクリームをかったら「スプーンはなんぼんいりますか」ときかれたので、「じゅっぽん」とこたえた。','I bought ice cream at the supermarket. They asked how many spoons I wanted, so I said "ten."'],
  ['ぼくのペットのハムスターは、ダンスのどうがをみるのがだいすきです。','My pet hamster loves watching dance videos.'],
  ['あしたのミーティングは、ゾンビのコスプレでさんかしてもいいですか。','Can I come to tomorrow\'s meeting dressed as a zombie?'],
  ['ホテルのベッドがふかふかすぎて、チェックアウトのじかんまでおきられなかった。','The hotel bed was so soft I couldn\'t get up before checkout.'],
  ['うちのロボットそうじきは、なぜかまいばんソファのうしろでカラオケをしている。','For some reason our robot vacuum does karaoke behind the sofa every night.'],
  ['パーティーのケーキに、チョコレートでおおきく「キャンセル」とかいてあった。','The party cake said "CANCELED" in big chocolate letters.'],
  ['タクシーのうんてんしゅさんが、ずっとクラシックをハミングしていて、ちょっとこわかった。','The taxi driver hummed classical music the whole ride, and it was a little scary.'],
  ['デパートのエレベーターで、サンタクロースとふたりきりになった。しかも、まだじゅうがつだった。','I was alone with Santa Claus in a department store elevator. And it was still October.'],
  ['ギターのレッスンにいったら、せんせいがウクレレしかもっていなかった。','I went to my guitar lesson, and the teacher only had a ukulele.'],
  ['ダイエットちゅうなのに、ドーナツのにおいにまけて、メロンパンをみっつたべてしまった。','I\'m on a diet, but the smell of donuts won, and I ate three melon buns.'],
  ['コンビニのレジで、ペンギンがポイントカードをだしていた。','At the convenience store register, a penguin was showing its point card.']]},
 {id:'k2',t:'Katakana set 2',kt:1,s:[
  ['まいあさジョギングをするつもりでランニングシューズをかってから、もうさんねんたった。','It\'s been three years since I bought running shoes to jog every morning.'],
  ['わたしのパソコンは、パスワードをいれるたびに「ほんとうに?」ときいてくる。','Every time I enter my password, my computer asks "Are you sure?"'],
  ['メニューに「シェフのきまぐれサラダ」とかいてあったのでたのんだら、レタスがいちまいだけでてきた。','The menu said "Chef\'s whim salad," so I ordered it. It was one leaf of lettuce.'],
  ['となりのいえのネコは、まいにちうちのベランダでヨガをしている。','The cat next door does yoga on our balcony every day.'],
  ['カフェでノートパソコンをひらいたら、キーボードのうえでハムスターがねていた。','I opened my laptop at a café, and a hamster was asleep on the keyboard.'],
  ['テレビのリモコンがみつからないとおもったら、れいぞうこのなかでひえていた。','I couldn\'t find the TV remote. It was chilling in the fridge.'],
  ['バスケットボールのしあいで、ボールのかわりにパンケーキをなげてしまった。','At the basketball game, I threw a pancake instead of the ball.'],
  ['あたらしいスマホにかえたら、アラームのおとがにわとりのこえになっていた。','When I switched to a new phone, my alarm turned into a rooster.'],
  ['クリスマスパーティーで、サンタのぼうしをかぶったゴリラがプレゼントをくばっていた。','At the Christmas party, a gorilla in a Santa hat was handing out presents.'],
  ['エレベーターのボタンをぜんぶおしたのは、たぶんうちのむすこです。ごめんなさい。','The one who pressed every button in the elevator was probably my son. I\'m sorry.'],
  ['ホテルのフロントで「モーニングコールはなんじにしますか」ときかれて、「ごご」とこたえた。','The front desk asked what time I wanted my wake-up call, and I said "p.m."'],
  ['スポーツジムにかよいはじめてから、プロテインのあじにだけくわしくなった。','Since I joined the gym, the only thing I\'ve become an expert in is protein flavors.']]},
 {id:'k3',t:'Katakana set 3',kt:1,s:[
  ['パーティーのドレスコードが「パジャマ」だったので、ネクタイをしめたペンギンのパジャマでいった。','The party dress code was "pajamas," so I went in penguin pajamas with a necktie.'],
  ['ファミレスのドリンクバーでぜんぶのジュースをまぜたら、ふしぎなメロンソーダあじになった。','I mixed every juice at the family restaurant\'s drink bar, and it tasted like melon soda.'],
  ['インターネットでフィギュアスケートのどうがをみていたら、いつのまにかあさのごじだった。','I was watching figure skating videos online, and suddenly it was 5 a.m.'],
  ['うちのおじいちゃんは、スマートフォンのことを「ポケットテレビ」とよんでいる。','My grandpa calls smartphones "pocket TVs."'],
  ['コンサートのチケットをかったのに、ひにちをまちがえて、からっぽのホールでひとりでおどった。','I bought concert tickets but got the date wrong, and danced alone in an empty hall.'],
  ['ウェイターにフォークをたのんだら、なぜかおたまがでてきた。','I asked the waiter for a fork, and got a ladle.'],
  ['スーツケースをあけたら、パスポートのかわりにトースターがはいっていた。','I opened my suitcase, and found a toaster where my passport should be.'],
  ['フェリーのなかで、シェフがとつぜんマグロのかいたいショーをはじめた。','On the ferry, the chef suddenly started a tuna-carving show.'],
  ['カメラマンに「チーズ」といわれたので、ポケットからカマンベールをだした。','The photographer said "Cheese," so I took a Camembert out of my pocket.'],
  ['コンビニでアルバイトをしているイギリスじんのともだちは、けいごがぼくよりじょうずだ。','My British friend who works at a convenience store uses polite Japanese better than I do.'],
  ['マラソンたいかいのスタートでくつひもをむすんでいたら、もうゴールしたひとがもどってきた。','I was still tying my shoes at the marathon start when the finishers came back.'],
  ['ティッシュがなくなったので、トイレットペーパーではなをかんだ。','I ran out of tissues, so I blew my nose with toilet paper.']]}];
const KL_={hps:'http://japanese-lesson.com/resources/pdf/characters/hiragana_writing_practice_sheets.pdf',kps:'http://japanese-lesson.com/resources/pdf/characters/katakana_writing_practice_sheets.pdf',
 vid:'https://www.youtube.com/watch?v=6hD3Ow3uGh4'};
// Picture hints by Dr. Kazumi Hatasa, in gojūon order. **word** is the sound key.
const KMNO={h:'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん',k:'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン'};
const KMN={h:['Ann is good at **ice skating**.','I have big **ears**.','**Ooo!** This is heavy.','I need to **exercise**.','The ball gets **on** the green.','**Karate** kick.','A **key**.','A **cuckoo** bird is singing.','A man with a **cane**.','It\'s a **coin**.',
  'Don\'t drink too much **sake**.','This is how **she** wears her hair.','**Swimming** is fun.','This is **señor** Garcia.','Zig-zag **sewing**.','**t & a** makes ta.','Being a **cheerleader** isn\'t easy.','A **cat\'s** tail.','This is a **table**.','A thong on my **toe**.',
  'He\'s taking a **nap**.','Look at my **knees**.','**Noodles** and chopsticks.','Only one fish in the **net**.','It\'s a **no** sign.','I bought a **house**.','**He** is strong.','Mt. **Fuji** is beautiful.','I have a **headache**.','A house becomes a **home** with an antenna.',
  'My **mother** can\'t sit like this.','Who\'s 21? **Me**!','Cows **moo**.','I got a gold **medal**.','You can catch **more** fish with this.','A **yacht** in the ocean.','I can play the **ukulele**.','I\'m playing with the **yo-yo**.','A **rabbit** with long ears.','This **ribbon** has long tails.',
  'A **loop** at the end of a rope.','**Let\'s** dance!','I have a **rope**.','**Wa!**','**Wow!** A unicycle is fun.','The **end**.'],
 k:['An **ice cream** cone.','I need an **easel**.','A **wick** on a candle.','An egg in an **egg** stand.','**O!** What an odd way to walk.','**Karate** kick.','A **key**.','A baby in a **cradle**.','It\'s a crooked **K**.','It has two **corners**.',
  'A **saddle** on a horse.','Shhh! The **she** cat is sleeping.','A **swing** in a park.','This is **señor** Garcia.','**Sewing** with a needle.','A **tie** blowing in the wind.','A **chick** is trying to fly.','The cat **gets up**.','A **tail** wagging to the left.','A **tomahawk**.',
  'A sharp **knife**.','A **neat** tennis court.','**Noodles** and chopsticks.','A **neckerchief** around my neck.','A **nose**.','A **hat**.','A **heel**.','Little Red Riding **Hood**.','I have a bad **headache**.','I\'m holding a **holy** cross.',
  'A giant **mushroom**.','Who is 3? **Me** me!','The **moon** is sleeping.','The knife is **melting**.','A **monster** appears in Tokyo.','A **yacht** in the ocean.','It\'s a **U**-boat.','**Yoga** is tough.','A **rabbit** with long ears.','This **ribbon** has long tails.',
  'The tree has long **roots**.','**Let\'s** write a capital L.','A **loaf** of bread.','A **wine** glass.','**Wo** (said o).','A needle bent at the **end**.']};
function kMnOf(id){for(const s of['h','k']){const i=KMNO[s].indexOf(id);if(i>=0)return{s,i,t:KMN[s][i]}}return null}
function kMnHtml(id){const m=kMnOf(id);if(!m)return'';
  return `<div class="kdmn"><div class="kdmimg" role="img" aria-label="Picture hint for ${esc(id)}" style="background-image:url(icons/kana/${m.s==='h'?'hira':'kata'}-mn.png);background-position:${-(m.i%10)*150}px ${-Math.floor(m.i/10)*135}px"></div><p>${esc(m.t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}</p><p class="kdcr">Picture hints by Dr. Kazumi Hatasa</p></div>`}

// ---------- Spelling-rule columns ----------
// After the 20 basic columns, each spelling rule is taught the same way, one small column at a time.
KCOLS.forEach(c=>{c.sec='b';c.wk=c.ks;c.pair=c.s==='k'?c.R.id:null});
const KSECS={b:'Basic kana',dk:'Dakuten',hk:'Handakuten',tsu:'Small っ',yo:'Combined sounds',lv:'Long vowels',fx:'Katakana for foreign sounds'};
const KRP={dk:['Two small marks, called dakuten, change the consonant: か becomes が (ga), さ becomes ざ (za), た becomes だ (da), は becomes ば (ba).','じ and ぢ both read ji, and ず and づ both read zu. ぢ and づ are rare: you\'ll see them in words like はなぢ (nosebleed) and つづく (to continue).'],
 hk:['A small circle, called handakuten, turns the は column into p sounds: は becomes ぱ (pa).'],
 tsu:KRULES[1].p,yo:KRULES[2].p,lv:KRULES[3].p,fx:KRULES[4].p};
const kRC=(id,sec,s,ks,o)=>Object.assign({id,sec,s,ks,wk:ks,pair:null,R:{r:ks.map(k=>kAns(k)),snd:[],note:''}},o||{});
const KRC=[];
[['ga','がぎぐげご','ガギグゲゴ','dk'],['za','ざじずぜぞ','ザジズゼゾ','dk','じ is spelled ji, not zi.'],['da','だぢづでど','ダヂヅデド','dk','ぢ and づ sound the same as じ and ず. They are rare.'],['ba','ばびぶべぼ','バビブベボ','dk'],['pa','ぱぴぷぺぽ','パピプペポ','hk']]
 .forEach(([id,h,k,sec,note])=>{KRC.push(kRC(id,sec,'h',[...h])),KRC.push(kRC(id.toUpperCase(),sec,'k',[...k],{pair:id}));if(note)KRC[KRC.length-2].R.note=note});
KRC.push(kRC('q','tsu','h',['きって','きっぷ','もっと','ずっと','ざっし','みっつ'],{wk:['っ'],lis:[['きて','come','きって','stamp'],['さか','slope','さっか','writer'],['おと','sound','おっと','husband'],['かこ','the past','かっこ','parentheses']],t:'Small っ'}));
KRC.push(kRC('Q','tsu','k',['カップ','ネット','セット','ベッド','ポケット','ロボット'],{wk:['ッ'],lis:[['バグ','bug','バッグ','bag'],['ハト','pigeon','ハット','hat']],t:'Small ッ'}));
[...'きしちにひみりぎじびぴ'].forEach((b,i)=>{const B=String.fromCharCode(b.charCodeAt(0)+96),ks=[b+'ゃ',b+'ゅ',b+'ょ',B+'ャ',B+'ュ',B+'ョ'];
  KRC.push(kRC('y'+kRoma(b+'ゃ'),'yo','m',ks,{wk:i?null:['ゃ','ゅ','ょ','ャ','ュ','ョ']}))});
KRC.push(kRC('lv','lv','h',['おかあさん','おとうさん','せんせい','がっこう','とけい','ひこうき'],{wk:null,lis:[['おばさん','aunt','おばあさん','grandmother'],['おじさん','uncle','おじいさん','grandfather'],['ゆき','snow','ゆうき','courage'],['ここ','here','こうこう','high school']],t:'Long vowels'}));
KRC.push(kRC('LV','lv','k',['コーヒー','ケーキ','ゲーム','スーパー','ビール','カード'],{wk:['ー'],lis:[['ビル','building','ビール','beer'],['メモ','memo','メーデー','May Day']],t:'Long vowels in katakana'}));
KRC.push(kRC('fa','fx','k',['ファ','フィ','フェ','フォ'],{wk:['ァ','ィ','ゥ','ェ','ォ']}));
KRC.push(kRC('ti','fx','k',['ティ','ディ','トゥ','ウィ','ウェ','ウォ'],{wk:null}));
KRC.push(kRC('she','fx','k',['シェ','ジェ','チェ','ヴァ'],{wk:null}));
const KALL=[...KCOLS,...KRC];
const KNC=Object.fromEntries(KALL.map(c=>[c.id,c]));
KALL.forEach((c,i)=>{c.i=i;const sec=KALL.filter(x=>x.sec===c.sec);c.n=sec.indexOf(c)+1;c.N=sec.length;c.first=c.n===1});
// Word lists for the rule columns: words that use the new kana and only what's been learned by then.
(()=>{const pool=[],seen=new Set();const add=l=>l.forEach(w=>{if(!seen.has(w.k)){seen.add(w.k);pool.push(w)}});
  KRULES.forEach(r=>r.w.forEach(([,l])=>add(l)));KWMORE.forEach(([,l])=>add(l));Object.values(KWROW).forEach(add);
  const chars=new Set(),combo=new Set();
  const ok=w=>{const a=[...w.k];return a.every((ch,j)=>KSMALL.has(ch)?combo.has(a[j-1]+ch):chars.has(ch))};
  const byRule=id=>{const r=KRULES.find(x=>x.id===id);return r?r.w:[]};
  KALL.forEach(c=>{c.ks.forEach(x=>{const a=[...x];if(a.length===1)chars.add(x);else if(a.length===2&&KSMALL.has(a[1]))combo.add(x)});(c.wk||[]).forEach(x=>{if(!KSMALL.has(x)||x==='っ'||x==='ッ')chars.add(x)});
    if(c.sec==='b'){c.words=KWROW[c.id]||[];return}
    const script=w=>c.s==='m'||(c.s==='h'?kIsH(w.k[0]):!kIsH(w.k[0]));
    let l;
    if(c.sec==='tsu')l=byRule('tsu').filter(([t])=>t===(c.s==='h'?'Hiragana':'Katakana')).flatMap(([,x])=>x);
    else if(c.sec==='lv')l=byRule('long').filter(([t])=>t===(c.s==='h'?'Hiragana':'Katakana')).flatMap(([,x])=>x);
    else l=pool.filter(w=>c.ks.some(k=>w.k.includes(k))&&script(w));
    c.words=l.filter(ok).slice(0,12)})})();
const kName=c=>c.sec==='b'||c.sec==='dk'||c.sec==='hk'||c.sec==='yo'||c.sec==='fx'?`${c.ks[0]} column`:c.t;


// ---------- Intro (from the kana intro slides, fact-checked Dec 2026) ----------
const KIRR=['し','ち','つ','ふ','を','ん'];
function kChart(){const slot={y:[0,2,4],w:[0,4]};
  // Vertical layout: columns run right to left, あいうえお top to bottom in the rightmost column, ん far left.
  const cols=KROWS.map(R=>{const ks=[...R.h],c=['','','','',''],cr=['','','','',''],sl=slot[R.id]||[0,1,2,3,4];sl.forEach((j,i)=>{c[j]=ks[i];cr[j]=R.r[i]});return[c,cr]});
  cols.push([['ん','','','',''],['n','','','','']]);const rev=cols.slice().reverse();
  const cell=(k,r)=>k?`<td${KIRR.includes(k)?' class="irr"':''}><b lang="ja">${k}</b><span>${esc(r)}</span></td>`:'<td></td>';
  return `<div class="knvwrap"><table class="kngrid knvert">${[0,1,2,3,4].map(j=>`<tr>${rev.map(([c,cr])=>cell(c[j],cr[j])).join('')}</tr>`).join('')}</table></div>`}
const KINTRO=[
 ()=>`<h3 class="knh">Kana</h3><p class="kitop" lang="ja">ひらがな　カタカナ</p>
  <p>Hiragana and katakana, together called kana, are the two sound-based scripts of Japanese.</p>
  <p>This intro takes a few minutes: what kana are, where they came from, and how their sounds work. Then you learn them five at a time.</p>`,
 ()=>`<h3 class="knh">Three scripts in one sentence</h3>
   <p>Japanese is unique among languages in that it uses three different scripts: kanji, hiragana and katakana. Many sentences mix all three.</p>
   <p>Here is a short example.</p>
   <p class="kisent" lang="ja">テレビを見ます。${kPlay('テレビを見ます')}</p><p class="mute">I watch television.</p>
   <p>Each part of the sentence is written in the script that fits its job.</p>
   <div class="knparts">
    <div><b lang="ja">テレビ</b><span><i>katakana</i>: a loan word, a word taken from another language. <span lang="ja">テレビ</span> comes from "television".</span></div>
    <div><b lang="ja">を</b><span><i>hiragana</i>: a particle, a small grammar word. It marks <span lang="ja">テレビ</span> as the thing being watched.</span></div>
    <div><b lang="ja">見</b><span><i>kanji</i>: the stem of the verb, which carries the meaning "see, watch".</span></div>
    <div><b lang="ja">ます</b><span><i>hiragana</i>: the ending, which conjugates the verb.</span></div>
   </div>`,
 ()=>`<h3 class="knh">What each script does</h3>
  <div class="knparts">
   <div><b lang="ja">漢字</b><span><i>Kanji</i> carry meaning and sound. Nouns like <span lang="ja">山</span> (mountain), and the stems of verbs, like <span lang="ja">見</span> in <span lang="ja">見ます</span>.</span></div>
   <div><b lang="ja">ひらがな</b><span><i>Hiragana</i> carry sound only. Particles, word endings, and words usually not written in kanji, like <span lang="ja">いいえ</span> (no). Any word can be written in hiragana, so beginners read a lot of it.</span></div>
   <div><b lang="ja">カタカナ</b><span><i>Katakana</i> carry sound only. Loan words like <span lang="ja">カメラ</span> (camera), foreign names like <span lang="ja">アメリカ</span> (America), sound effects and emphasis.</span></div>
  </div>
  <p>Hiragana looks round. Katakana has straight lines and sharp corners.</p>`,
 ()=>`<h3 class="knh">Where kana came from</h3>
  <p>Japan first borrowed kanji from China and used some of them just for their sounds. Over time, those kanji were simplified into kana.</p>
  <p><b>Hiragana</b> came from flowing, handwritten forms of whole kanji. Women at the imperial court wrote poetry and stories in it, like The Tale of Genji, and it was once called "women's hand." <span lang="ja">あ</span> comes from <span lang="ja">安</span>.</p>
  <p><b>Katakana</b> came from parts of kanji. Buddhist monks used it as shorthand, writing notes on how to read Chinese texts in Japanese. <span lang="ja">ア</span> comes from the left side of <span lang="ja">阿</span>.</p>`,
 ()=>`<h3 class="knh">Romaji</h3>
  <p><b>Romaji</b> is Japanese written in the Roman alphabet, the one English uses. It's how you'll check your answers here. Once you can read the kana, you won't need it.</p>
  <p>Japanese has only five vowel sounds. English has well over a dozen. In romaji, each vowel always sounds the same.</p>
  <div class="knrows">${[['あ','a','"a" in father'],['い','i','"i" in machine'],['う','u','"oo" in food'],['え','e','"e" in egg'],['お','o','"o" in go']].map(([k,r,s])=>`<div class="knrow"><b lang="ja">${k}</b><div><span class="knr">${r}</span><br><span class="mute small">${s}</span></div>${kPlay(k)}</div>`).join('')}</div>
  <p>Keep each vowel short and steady. English vowels often slide into another sound at the end, like the "w" at the end of "go". Japanese vowels don't. There are no silent letters: sake is sa-ke. In everyday speech, i and u can go quiet between some consonants, like the u in <span lang="ja">です</span>. You'll hear it in the audio.</p>`,
 ()=>`<h3 class="knh">The chart</h3>
  <p>Hiragana and katakana each have 46 basic kana, and they cover the same sounds. The chart is read like a Japanese book: top to bottom, starting from the right.</p>
  ${kChart()}
  <p>The first column on the right is the five vowels <span lang="ja">あいうえお</span>. Each column after it adds one consonant to the same five vowels: <span lang="ja">かきくけこ</span> is ka ki ku ke ko. You may also see the chart turned on its side, with the vowels across the top.</p>
  <p>The highlighted kana break the pattern: <span lang="ja">し</span> is shi, <span lang="ja">ち</span> is chi, <span lang="ja">つ</span> is tsu, <span lang="ja">ふ</span> is fu, <span lang="ja">を</span> is read o, and <span lang="ja">ん</span> (n) stands on its own.</p>`,
 ()=>`<h3 class="knh">How you'll learn them</h3>
  <p>One column of five at a time, each in four steps:</p>
  <ol class="knol"><li><b>Listen</b> to each sound and repeat it out loud.</li><li><b>Write</b> each kana in stroke order.</li><li><b>Drill</b> until each one comes to you within 2 seconds.</li><li><b>Read</b> words that use only kana you know.</li></ol>
  <p>First the hiragana column, then the same column in katakana, then both mixed. Two columns a day is a good pace.</p>
  <p>After the 46 kana come additional sounds, like <span lang="ja">が</span> and <span lang="ja">きゃ</span>, in the same four steps. Then sentences and a final test.</p>`
];
function knIntro(p,fromHome){const n=KINTRO.length;p=Math.max(0,Math.min(n-1,p|0));const last=p===n-1;
  const dots=`<div class="kidots" aria-hidden="true">${KINTRO.map((_,j)=>`<i class="${j===p?'on':j<p?'ok':''}"></i>`).join('')}</div>`;
  const end=fromHome?`<button type="button" class="prim knwide" data-go="start">Start with <span lang="ja">あ</span></button>
    <button type="button" class="knlink" data-go="known">I already know some kana</button>`:`<button type="button" class="prim knwide" data-go="home">Start learning</button>`;
  return `<section class="card knhero kintro"><p class="mute small knpos">${p+1} of ${n}</p>${dots}${KINTRO[p]()}
   ${last?end:`<div class="kinav">${p?`<button type="button" data-ip="${p-1}">Back</button>`:'<span></span>'}<button type="button" class="prim" data-ip="${p+1}">Next</button></div>
   ${fromHome?`<button type="button" class="knlink" data-go="start">Skip the intro</button>`:''}`}</section>`}

// ---------- Path ----------
// Intro, the 20 basic columns, the spelling-rule columns in Genki order, particles, sentences, the final test, then graduation.
let kV={v:'home'},kKeep='';
const KSTEPS=[['listen','Listen'],['write','Write'],['drill','Drill'],['words','Read']];
const kStepsOf=c=>KSTEPS.filter(([s])=>s!=='write'||c.wk);
function kStep(id){const c=kCol(id),C=KNC[id];if(c.w)return'done';if(c.d)return'words';if(c.a)return C.pair?'drill':'words';if(c.wr)return'drill';if(c.l)return C.wk?'write':'drill';return'listen'}
const kCurCol=()=>KALL.find(c=>kStep(c.id)!=='done');
function kNext(){const L=kLr();if(!L.intro)return{t:'intro'};const c=kCurCol();if(c)return{t:'col',c};
  if(!L.part)return{t:'part'};if(!L.sent)return{t:'sent'};if(!L.grad)return{t:'test'};return{t:'grad'}}
const kGrad=()=>!!kLr().grad;
const kStarted=()=>!!kLr().intro||KALL.some(c=>{const x=kCol(c.id);return x.l||x.a||x.d||x.w});
const kToday=()=>KALL.filter(c=>{const x=kCol(c.id);return x.w===key(today())&&!x.kn}).length;
// Every kana the student has drilled, for the daily review.
const kKnownIds=()=>[...new Set(KALL.filter(c=>{const x=kCol(c.id);return x.a||x.d||x.w}).flatMap(c=>c.sec==='b'||c.sec==='dk'||c.sec==='hk'||c.sec==='yo'||c.sec==='fx'?c.ks:[]))];
// For the Today quick-start buttons.
function kQuick(){const n=kNext(),L=kLr();
  if(n.t==='intro')return{t:kStarted()?'Kana: intro':'Start kana',s:'A short intro, then あいうえお'};
  if(n.t==='col'){if(kStep(n.c.id)==='listen'&&kToday()>=2&&kKeep!==key(today()))return null;const s=(KSTEPS.find(x=>x[0]===kStep(n.c.id))||[,''])[1];return{t:`Kana: ${kName(n.c)}`,s:'Next step: '+s}}
  if(n.t==='part')return{t:'Kana: particles',s:'は, へ and を'};if(n.t==='sent')return{t:'Kana: sentences',s:'Read with audio'};if(n.t==='test')return{t:'Kana: final test',s:L.test&&L.test.best!=null?`Best so far ${L.test.best}%`:'60 kana and words'};return null}
function kanaNav(){const b=document.querySelector('#subnav [data-sub=kana]');if(!b)return;const on=!st.kana||!!kLr().tab;b.dataset.off=on?'':'1';
  const cb=$('kanaTabSet');if(cb)cb.checked=!!kLr().tab;if(!on&&!$('p-kana').hidden)show('words');else{const v=document.querySelector('.panel:not([hidden])');if(v)subSync(v.id.slice(2))}}
function knDraw(){const p=$('p-kana');if(!p||p.hidden)return;const v=kV.v;
  $('knBody').innerHTML=v==='col'?knColView(kV.id,kV.step,true):v==='known'?knKnown():v==='intro'?kBack()+knIntro(kV.p||0,false):v==='part'?kBack()+knPart(true):v==='sent'?kBack()+knSent(true):v==='test'?knTest():v==='chart'?knChartView():knHome()}
const kBack=t=>`<button type="button" class="knback" data-go="home">← ${t||'Back'}</button>`;
const knWords=list=>`<div class="knws">${list.map(w=>`<div class="knw" lang="ja"><button type="button" class="knwt"><b>${esc(w.k)}</b><span class="knwr">${esc(w.r)}${w.j?` · <span lang="ja">${esc(w.j)}</span>`:''}<br>${esc(w.m)}</span></button>${kPlay(w.k)}</div>`).join('')}</div>`;
function knHome(){const L=kLr();
  if(kGrad())return knGrad();
  const n=kNext();if(n.t==='intro')return knIntro(L.ip||0,true);
  const known=kKnownIds(),td=key(today());let top='';
  const old=KALL.some(c=>{const x=kCol(c.id),d=x.a||x.w;return d&&d<td});
  if(known.length>=5&&old&&L.dq!==td&&(n.t==='part'||n.t==='col'&&kStep(n.c.id)==='listen'))top=`<section class="card knhero"><h2>Review first?</h2><p>Drill all ${known.length} kana you know, once each, before anything new.</p>
   <div class="knbtns"><button type="button" class="prim" data-go="review">Review all ${known.length}</button><button type="button" data-go="noreview">Skip today</button></div></section>`;
  else if(n.t==='col'&&kStep(n.c.id)==='listen'&&kToday()>=2&&kKeep!==td)top=`<section class="card knhero"><h2>That's 2 columns today</h2><p>Come back tomorrow for ${kNameH(n.c)}.</p>
   <div class="knbtns"><button type="button" data-go="keep">Keep going</button></div></section>`;
  else if(n.t==='col')top=knColView(n.c.id,kV.step||kStep(n.c.id),false);
  else if(n.t==='part')top=knPart(false);else if(n.t==='sent')top=knSent(false);
  else top=`<section class="card knhero"><h2>Final test</h2><p>60 kana and words from everything you've learned. Type the romaji for each one. Get every one right on the first try to finish kana.</p>
   ${L.test&&L.test.last!=null?`<p class="small">Last time: ${L.test.last}%. Best: ${L.test.best}%.</p>`:''}<button type="button" class="prim knwide" data-go="test">Start the test</button></section>`;
  return top+`<nav class="knmore" aria-label="More kana"><button type="button" data-go="intro">About kana</button><button type="button" data-go="known">Mark columns you know</button></nav>`}
const kNameH=c=>c.sec==='b'||c.sec==='dk'||c.sec==='hk'?`the <span lang="ja">${c.ks[0]}</span> column`:c.sec==='yo'?`<span lang="ja">${c.ks[0]}</span>`:esc(c.t||c.ks[0]);
function knKnown(){const sec=Object.keys(KSECS);
  const tile=c=>`<button type="button" class="kntile${kDone(c.id)?' done':''}" data-kn="${c.id}" aria-pressed="${kDone(c.id)}" lang="ja"><b>${esc(c.t&&c.sec!=='b'?c.t:c.ks.slice(0,c.sec==='yo'?3:5).join(''))}</b><span>${kDone(c.id)?'✓ known':c.s==='h'?'hiragana':c.s==='k'?'katakana':'both'}</span></button>`;
  return kBack('Done')+`<section class="card"><h3>Columns you already know</h3><p class="small">Tap each column you can already read and write. The lessons skip them. Tap again to undo.</p></section>`+
   sec.map(s=>`<section class="card"><h4 class="knh4">${KSECS[s]}</h4><div class="kntiles kn2col">${KALL.filter(c=>c.sec===s).map(tile).join('')}</div></section>`).join('')}

// ---------- One column: listen, write, drill, read ----------
function knColView(id,step,review){const c=KNC[id],R=c.R,b=c.sec==='b',h=c.s==='h',cc=kCol(id),steps=kStepsOf(c);
  if(!step||step==='done'||!steps.some(([s])=>s===step))step='listen';
  const cur=kStep(id),ci=cur==='done'?99:steps.findIndex(([s])=>s===cur);
  const dots=`<ol class="knsteps">${steps.map(([s,t],j)=>{const on=s===step,ok=j<ci;return `<li><button type="button" data-step="${s}"${j>ci&&!review?' disabled':''} class="${on?'on':ok?'ok':''}"${on?' aria-current="step"':''}>${ok?'✓ ':''}${j+1}. ${t}</button></li>`}).join('')}</ol>`;
  const nx=steps[steps.findIndex(([s])=>s===step)+1];
  let body='';
  if(step==='listen'){
    const intro=c.first&&!b&&!review||(review&&c.first&&!b)?`<div class="knnew"><h3>${KSECS[c.sec]}</h3>${(KRP[c.sec]||[]).map(x=>`<p>${esc(x)}</p>`).join('')}${c.sec==='tsu'||c.sec==='lv'?`<p class="small">${kA(KL_.vid,'This video')} covers small っ and long vowels.</p>`:''}</div>`:'';
    const pairs=c.lis?`<p>Listen to each pair and say both. The only difference is length.</p><div class="knpairs">${c.lis.map(([a,am,z,zm])=>`<div class="knpair" lang="ja"><span><b>${a}</b> <span class="mute small">${esc(am)}</span>${kPlay(a)}</span><span><b>${z}</b> <span class="mute small">${esc(zm)}</span>${kPlay(z)}</span></div>`).join('')}</div>`:'';
    const rows=c.ks.map((k,j)=>`<div class="knrow"><b lang="ja">${k}</b><div><span class="knr">${esc(R.r[j]||kRoma(k))}</span>${R.snd[j]?`<br><span class="mute small">${esc(R.snd[j])}</span>`:''}</div>${kPlay(k)}</div>`).join('');
    const say=b?`Play each sound and repeat it out loud, copying it as closely as you can. Go through all ${c.ks.length} a few times.`:c.lis?'Now read these words out loud, then play each one to check.':'Play each one and repeat it out loud. Go through them a few times.';
    body=`${intro}${b?(h?(R.note?`<p>${esc(R.note)}</p>`:''):`<p>Same sounds as the <span lang="ja">${R.h[0]}</span> column in hiragana.</p>`):(R.note?`<p>${esc(R.note)}</p>`:'')}
     ${pairs}<p>${say}</p>
     ${'speechSynthesis' in window?`<button type="button" class="knplayall" data-sayall="${esc(c.ks.join('|'))}">▶ Play all</button>`:''}
     <div class="knrows">${rows}</div>
     <button type="button" class="prim knwide" data-step="${nx[0]}" data-mark="l">Next: ${nx[0]==='write'?'write them':'drill them'}</button>
     ${kDone(id)?'':'<button type="button" class="knlink" data-know>I already know this column</button>'}`}
  else if(step==='write')body=`<p>Watch the stroke order, then trace each kana on the pad. Write each one ${KWNEED} times. The last time has no guide.</p>
     <div class="kwbox">${knWritePad(c)}</div>
     ${b?`<p class="small">Then write each one 5 to 10 times on paper, saying it out loud. ${kA(h?KL_.hps:KL_.kps,'Practice sheet')}</p>`:'<p class="small">Then write each one a few times on paper, saying it out loud.</p>'}
     <button type="button" class="${c.wk.every(x=>(kWp.id===id&&kWp.n[x]||0)>=KWNEED)?'prim ':''}knwide" data-step="drill" data-mark="wr">Next: drill them</button>
     <p class="mute small kvgcr">Stroke order from ${kA('https://kanjivg.tagaini.net','KanjiVG')}, CC BY-SA 3.0.</p>`;
  else if(step==='drill'){const P=c.pair&&KNC[c.pair],mix=P?[...P.ks,...c.ks]:[],what=c.lis||c.sec==='lv'?'word':'kana';
    body=(cc.a&&!review&&P?`<p class="knok">✓ You drilled these ${c.ks.length}.</p>`:`<p>Each card shows one ${what}. Say it out loud, then flip the card. ${KCARDS} cards.</p>
     <button type="button" class="prim knwide" data-drill="col">Drill these ${c.ks.length}</button>`)+
     (P&&(cc.a||review)?`<p${review?' class="knh"':''}>Now mix them with the hiragana: <span lang="ja">${P.ks.join('')} ${c.ks.join('')}</span>.</p><button type="button" class="${cc.a&&!review?'prim ':''}knwide" data-drill="pair">Drill all ${mix.length}</button>`:'')}
  else{const look=b?kLookAt(KCOLS.indexOf(c)):[],nc=KALL[c.i+1];
    body=`<p>Every word here uses only kana you've learned. Read each one out loud, then tap it to check.</p>${knWords(c.words||[])}
     ${look.length?`<div class="knwatch"><b>Watch out for</b><ul class="knlook">${look.map(([g,t])=>`<li><b lang="ja">${esc(g)}</b>: ${esc(t)}</li>`).join('')}</ul></div>`:''}
     ${review?'':`<button type="button" class="prim knwide" data-fin>${nc?`Done. Next: ${kNameH(nc)}`:'Done'}</button>`}`}
  return (review?`<button type="button" class="knback" data-go="${kGrad()?'chart':'home'}">← Back</button>`:'')+`<section class="card knhero"><p class="mute small knpos">${KSECS[c.sec]} · column ${c.n} of ${c.N}${c.s==='h'?' · hiragana':c.s==='k'?' · katakana':''}</p>
   <h2 class="kncolh" lang="ja">${esc(c.sec==='b'||c.sec==='dk'||c.sec==='hk'?c.ks.join(' '):c.t||c.ks.join(' '))}</h2>${dots}${body}</section>`}

// ---------- Particles, sentences ----------
function knPart(rev){return `<section class="card knhero"><h2>Three tricky particles</h2><p>${esc(KPART[0])}</p><ul>${KPART[1].map(x=>`<li lang="ja">${x}</li>`).join('')}</ul>${KPART.slice(2).map(x=>`<p class="small">${esc(x)}</p>`).join('')}
  ${rev?'':'<button type="button" class="prim knwide" data-go="partdone">Next: sentences</button>'}</section>`}
let kTm=null;
function knSet(s){const b=(kLr().best||{})[s.id],run=kTm&&kTm.id===s.id;
  return `<details class="knset" data-set="${s.id}"><summary><b>${esc(s.t)}</b>${b?`<span class="mute small"> · best ${Math.floor(b/60)}:${pad(b%60)}</span>`:''}</summary>
   ${s.kt?'<p class="small">Spot the katakana words first, then read the whole sentence.</p>':''}
   <button type="button" data-tm="${s.id}" class="${run?'prim':''}">${run?'Stop the timer':'Time me'}</button>
   <ol class="knsent">${s.s.map(([ja,en])=>`<li><p lang="ja">${esc(ja)} ${kPlay(ja,.9)}</p><details class="kntr"><summary>Translation</summary><p class="small">${esc(en)}</p></details></li>`).join('')}</ol></details>`}
function knSent(rev){return `<section class="card knhero"><h2>Sentence reading</h2><p>Everything here is kana with no kanji, so you read every character. Some are silly on purpose. Read each one out loud first, then play it to check. Read a set again until it's smooth, and time yourself to see it get faster.</p>
  ${KSENT.map(knSet).join('')}
  ${rev?'':'<button type="button" class="prim knwide" data-go="sentdone">Next: final test</button>'}</section>`}

// ---------- Final test ----------
// Like the Tofugu kana quiz: one at a time, type the romaji. Graded on first tries.
let kT=null;
function kCanon(s){s=String(s||'').toLowerCase().normalize('NFKC').replace(/[āâ]/g,'aa').replace(/[īî]/g,'ii').replace(/[ūû]/g,'uu').replace(/[ēê]/g,'ee').replace(/[ōô]/g,'oo').replace(/[\s'’\-.]/g,'');
  return s.replace(/tch|cch/g,'tt').replace(/shi/g,'si').replace(/chi/g,'ti').replace(/tsu/g,'tu').replace(/fu/g,'hu').replace(/ji|di/g,'zi').replace(/du/g,'zu')
   .replace(/jy/g,'zy').replace(/sh/g,'sy').replace(/ch/g,'ty').replace(/j/g,'zy').replace(/ou/g,'oo').replace(/ei/g,'ee').replace(/wo/g,'o').replace(/nn/g,'n')}
function kTestItems(){const pick=(a,n)=>kShuf(a).slice(0,n),bh=KCOLS.filter(c=>c.s==='h').flatMap(c=>c.ks),bk=KCOLS.filter(c=>c.s==='k').flatMap(c=>c.ks);
  const dk=KRC.filter(c=>c.sec==='dk'||c.sec==='hk').flatMap(c=>c.ks),yo=KRC.filter(c=>c.sec==='yo').flatMap(c=>c.ks),fx=KRC.filter(c=>c.sec==='fx').flatMap(c=>c.ks);
  const w=id=>KNC[id].ks;
  return kShuf([...pick(bh,20),...pick(bk,16),...pick(dk,8),...pick(yo,8),...pick(fx,3),...pick([...w('q'),...w('Q')],2),...pick([...w('lv'),...w('LV')],3)])}
function knTest(){const t=kT;
  if(!t)return kBack()+`<section class="card knhero"><h2>Final test</h2><p>60 kana and words. Type the romaji for each one and press Enter.</p><button type="button" class="prim knwide" data-go="test">Start the test</button></section>`;
  const N=t.items.length;
  if(t.i>=N){const sc=N-t.miss.length,pc=Math.round(sc/N*100),L=kLr(),full=sc===N;
    return `<section class="card knhero"><h2>${sc} of ${N} (${pc}%)</h2>
     ${full?`<p>Every one right on the first try.</p><button type="button" class="kngradbtn" data-go="graduate">All kana and additional sounds mastered</button>`:`<p>Get every one right on the first try to finish kana.</p>
      <p class="small">Missed: <span lang="ja">${t.miss.map(x=>`${esc(x)} (${esc(kRoma(x))})`).join(', ')}</span></p>
      <div class="knbtns"><button type="button" class="prim" data-go="test">Take it again</button><button type="button" data-go="${kGrad()?'home':'testout'}">${kGrad()?'Back':'Not now'}</button></div>`}
     ${L.test&&L.test.best!=null?`<p class="small mute">Best: ${L.test.best}%</p>`:''}</section>`}
  const id=t.items[t.i],wrong=t.wrong;
  return `<button type="button" class="knback" data-go="testout">← Stop</button><section class="card knhero kntest"><p class="mute small knpos">${t.i+1} of ${N} · ${t.r} right so far</p>
   <div class="kntbar"><i style="width:${(t.i/N*100).toFixed(1)}%"></i></div>
   <p class="kntq" lang="ja">${esc(id)}</p>
   ${wrong?`<p class="kntno">It's <b>${esc(kRoma(id))}</b>.</p><button type="button" class="prim knwide" data-tnext>Next</button>`:
   `<form class="kntf" autocomplete="off"><input id="kntIn" aria-label="Romaji for ${esc(id)}" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="latin" enterkeyhint="go"><button type="submit" class="prim">Check</button></form>`}</section>`}
function kTestStart(){kT={items:kTestItems(),i:0,r:0,miss:[],wrong:false};kV={v:'test'};knDraw();scrollTo(0,0);setTimeout(()=>{const i=$('kntIn');if(i)i.focus()},50)}
function kTestAns(v){const t=kT;if(!t||t.wrong)return;const id=t.items[t.i];if(!v.trim())return;
  if(kCanon(v)===kCanon(kRoma(id))){t.i++;t.r++;kTestFin()}else{t.miss.push(id);t.wrong=true}knDraw();const i=$('kntIn');if(i)i.focus();else{const b=$('knBody').querySelector('[data-tnext]');if(b)b.focus()}}
function kTestFin(){const t=kT;if(t.i<t.items.length)return;const L=KL(),pc=Math.round((t.items.length-t.miss.length)/t.items.length*100);L.test=Object.assign({},L.test||{});L.test.last=pc;L.test.best=Math.max(pc,L.test.best||0);L.test.d=key(today());save()}

// ---------- Graduation ----------
function kCheer(){try{const A=window.AudioContext||window.webkitAudioContext;if(A){const a=new A(),t0=a.currentTime+.05;
  [[523.25,0],[659.25,.14],[783.99,.28],[1046.5,.42],[783.99,.62],[1046.5,.76]].forEach(([f,d],i)=>{const o=a.createOscillator(),g=a.createGain();o.type=i<4?'triangle':'square';o.frequency.value=f;
    g.gain.setValueAtTime(0,t0+d);g.gain.linearRampToValueAtTime(.18,t0+d+.02);g.gain.exponentialRampToValueAtTime(.001,t0+d+(i>3?.9:.3));o.connect(g).connect(a.destination);o.start(t0+d);o.stop(t0+d+1)});
  [523.25,659.25,783.99,1046.5].forEach(f=>{const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t0+.95);g.gain.linearRampToValueAtTime(.08,t0+1);g.gain.exponentialRampToValueAtTime(.001,t0+2.6);o.connect(g).connect(a.destination);o.start(t0+.95);o.stop(t0+2.7)})}}catch(e){}
  const ov=document.createElement('div');ov.className='kncheer';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Kana mastered');
  const cols=['#f6c945','#ef6f8f','#5aa9e6','#7bc67b','#b98be8','#f39c5a'];
  ov.innerHTML=`<div class="kncf" aria-hidden="true">${Array.from({length:90},(_,i)=>`<i style="left:${(Math.random()*100).toFixed(1)}%;background:${cols[i%6]};animation-delay:${(Math.random()*.9).toFixed(2)}s;animation-duration:${(2.2+Math.random()*1.6).toFixed(2)}s;transform:rotate(${Math.round(Math.random()*360)}deg)"></i>`).join('')}</div>
   <div class="kncbox"><p class="kncbig" lang="ja">かな ✓</p><h2>All kana and additional sounds mastered</h2><p>Your account now shows kana as known. Next is Stage I: words, kanji and grammar.</p><button type="button" class="prim knwide" data-cheer>Continue</button></div>`;
  document.body.appendChild(ov);const b=ov.querySelector('[data-cheer]');b.focus();b.onclick=()=>{ov.remove();kV={v:'home'};knDraw();scrollTo(0,0)}}
function kGraduate(){const L=KL();L.grad=key(today());L.tab=true;st.kana=true;refresh();try{kanaNav()}catch(e){}kCheer()}
let kRW=null;
function kWordPool(){const s=new Set(),o=[];KALL.forEach(c=>(c.words||[]).forEach(w=>{if(!s.has(w.k)){s.add(w.k);o.push(w)}}));KWMORE.forEach(([,l])=>l.forEach(w=>{if(!s.has(w.k)){s.add(w.k);o.push(w)}}));return o}
function knGrad(){const L=kLr(),pool=kWordPool();if(!kRW||!kRW.w)kRW={w:pool[Math.floor(Math.random()*pool.length)],open:false};const w=kRW.w;
  return `<section class="card knhero"><h2>Kana</h2><p class="small">You've finished kana. Come back any time to review.</p>
   <div class="knrw"><p class="mute small">Random word</p><p class="knrwk" lang="ja">${esc(w.k)} ${kPlay(w.k)}</p>
    ${kRW.open?`<p class="knrwa"><b>${esc(w.r)}</b>${w.j?` · <span lang="ja">${esc(w.j)}</span>`:''}<br>${esc(w.m)}</p><button type="button" class="prim" data-rw="next">Next word</button>`:`<button type="button" data-rw="ans">Answer</button>`}</div></section>
  <section class="card"><div class="knbtns kngb"><button type="button" data-go="chart">Review columns</button><button type="button" data-go="sent">Sentence reading</button><button type="button" data-go="test">Final test${L.test&&L.test.best!=null?` · best ${L.test.best}%`:''}</button></div></section>
  <nav class="knmore" aria-label="More kana"><button type="button" data-go="intro">About kana</button><button type="button" data-go="part">Particles</button></nav>`}
function knChartView(){const tile=c=>`<button type="button" class="kntile" data-col="${c.id}" lang="ja"><b>${esc(c.sec!=='b'&&c.t?c.t:c.ks.slice(0,c.sec==='yo'?3:5).join(''))}</b><span>${c.s==='h'?'hiragana':c.s==='k'?'katakana':'both'}</span></button>`;
  return kBack()+`<section class="card"><h3>Review a column</h3><p class="small">Pick a column to go through listen, write, drill and read again.</p></section>`+
   Object.keys(KSECS).map(s=>`<section class="card"><h4 class="knh4">${KSECS[s]}</h4><div class="kntiles kn2col">${KALL.filter(c=>c.sec===s).map(tile).join('')}</div></section>`).join('')}

// ---------- Flashcard drill ----------
// One pass of 15 cards, shuffled, never the same card twice in a row. Cards spread evenly over the set; any extra cards go to the kana
// you miss or read slowly most. A set bigger than 15 (the full-pile mix) draws 15 of them, weighted the same way. Review shows each known kana once.
let kD=null,kPicOpen=false;
const kKeys=()=>{try{return matchMedia('(hover:hover)').matches}catch(e){return false}};
const KCARDS=15;
// How much a kana needs practice: unseen 2, then 1 plus up to 3 for missed or slow reads, plus 1 if its usual time is over 2 seconds.
function kWt(id){const s=KL().k[id];if(!s||!s.n)return 2;return 1+3*s.m/s.n+(s.t>KFAST?1:0)}
function kPickW(ids,k){const pool=[...ids],out=[];
  while(out.length<k&&pool.length){let r=Math.random()*pool.reduce((t,x)=>t+kWt(x),0);let i=pool.findIndex(x=>(r-=kWt(x))<0);if(i<0)i=pool.length-1;out.push(pool.splice(i,1)[0])}
  return out}
function kCounts(ids,n){const b=Math.floor(n/ids.length),c={};ids.forEach(x=>c[x]=b);kPickW(ids,n-b*ids.length).forEach(x=>c[x]++);return c}
// Every kana learned so far, plus the set just drilled.
const kPile=ids=>[...new Set([...kKnownIds(),...ids])];
// Single kana (and combos like きゃ), not words, so a word drill doesn't offer the kana mix.
const kIsKana=id=>KALL.some(c=>['b','dk','hk','yo','fx'].includes(c.sec)&&c.ks.includes(id));
function kDeck(ids,cnt,prev){const n={};ids=ids.filter(x=>cnt[x]>0);ids.forEach(x=>n[x]=cnt[x]);let rem=ids.reduce((t,x)=>t+n[x],0);const out=[];
  while(rem>0){const c=ids.filter(x=>n[x]>0&&x!==prev);let pick;
    if(!c.length)pick=ids.find(x=>n[x]>0);else{pick=c.find(x=>n[x]*2>rem);if(!pick){let r=Math.random()*c.reduce((s,x)=>s+n[x],0);pick=c.find(x=>(r-=n[x])<0)||c[c.length-1]}}
    out.push(pick);n[pick]--;rem--;prev=pick}
  return out}
// o.all: each kana once (Review). o.mix: the full-pile mix. o.cont: the drill this mix came from had a next step.
function kDrill(ids,label,onDone,o){ids=[...new Set(ids)];if(!ids.length)return;const pr=kPrefs();o=o||{};
  const cnt=o.all?Object.fromEntries(ids.map(x=>[x,1])):kCounts(ids,KCARDS);
  kD={ids,label,onDone,o,snd:pr.snd,deck:kDeck(ids,cnt),pos:0,miss:{},slow:{},act:0,tick:Date.now(),cur:null,t0:0,flip:0,fin:false,sw:false};
  $('knDrill').hidden=false;document.body.classList.add('kndr');kShow()}
function kActive(){const n=Date.now();kD.act+=Math.min(n-kD.tick,30000);kD.tick=n}
function kShow(){const d=kD,el=$('knDrill');
  if(d.pos>=d.deck.length){kEnd(true);return}
  d.cur=d.deck[d.pos++];d.flip=0;d.t0=performance.now();const id=d.cur,N=d.deck.length,big=[...id].length>2;
  el.innerHTML=`<div class="kdtop"><span><b>${esc(d.label)}</b><br><span class="mute small">card ${d.pos} of ${N}</span></span>
    <span class="kdtb"><button type="button" data-kd="snd" aria-pressed="${d.snd}" title="Play the sound when the card flips">${d.snd?'Sound on':'Sound off'}</button><button type="button" data-kd="stop">Stop</button></span></div>
   <div class="kdbar"><i style="width:${((d.pos-1)/N*100).toFixed(1)}%"></i></div>
   <div class="kdcard" role="button" tabindex="0" data-kd="flip" aria-label="Flip the card"><span class="kdf${big?' kdword':''}" lang="ja">${esc(id)}</span><span class="kdb" hidden></span></div>
   <p class="kdhint mute small">Say it out loud, then tap the card${kKeys()?' or press Space':''}.</p>
   <div class="kdans" hidden><button type="button" class="kdno" data-kd="no">Missed${kKeys()?' <small>←</small>':''}</button><button type="button" class="prim kdyes" data-kd="yes">Got it${kKeys()?' <small>→</small>':''}</button></div>
   <p class="kdsw mute small" hidden>${kKeys()?'Space or → if you got it, ← if you missed it. Or swipe the card.':'Or swipe the card: right if you got it, left if you missed it.'}</p>
   <div class="kdpic"></div>`}
function kFlip(){const d=kD;if(!d||d.flip||d.fin)return;d.flip=performance.now();const id=d.cur,ms=d.flip-d.t0,el=$('knDrill'),sd=kSnd(id);
  const b=el.querySelector('.kdb');b.hidden=false;
  b.innerHTML=`<span class="kdr">${esc(kAns(id))}</span>${sd?`<span class="mute small">${esc(sd)}</span>`:''}<span class="mute small">${(ms/1000).toFixed(1)} s</span>`;
  el.querySelector('.kdcard').classList.add('on');
  const pl='speechSynthesis' in window?`<button type="button" class="knplay kdplay" data-kd="say" aria-label="Play ${esc(id)}">▶</button>`:'';
  el.querySelector('.kdans').insertAdjacentHTML('afterbegin',pl);
  el.querySelector('.kdans').hidden=false;el.querySelector('.kdhint').hidden=true;el.querySelector('.kdsw').hidden=false;
  if(kMnOf(id))el.querySelector('.kdpic').innerHTML=`<details class="kdhelp"${kPicOpen?' open':''}><summary>Picture hint</summary>${kMnHtml(id)}</details>`;
  if(d.snd)kSay(id)}
function kAnswer(got){const d=kD;if(!d||!d.flip||d.fin)return;kActive();const id=d.cur,ms=d.flip-d.t0,fast=got&&ms<=KFAST;
  if(!got)d.miss[id]=(d.miss[id]||0)+1;else if(!fast)d.slow[id]=(d.slow[id]||0)+1;
  const L=KL(),s=L.k[id]||(L.k[id]={n:0,f:0,m:0,t:0,l:0});s.n++;if(fast)s.f++;else s.m++;if(got)s.t=Math.round(s.t?s.t*.7+ms*.3:ms);s.l=Date.now();
  kShow()}
function kEnd(full){const d=kD;if(!d)return;kActive();d.fin=true;const L=KL(),m=d.act+(L.rem||0),mins=Math.floor(m/60000);L.rem=m-mins*60000;
  if(full&&d.onDone)d.onDone();
  if(mins>0){const dk=key(today());let r=st.days.find(x=>x[0]===dk);if(!r){r=[dk,0,0,0,0,0];st.days.push(r)}r[1]=(r[1]||0)+mins;refresh()}else save();
  if(!full){kClose();return}
  const miss=Object.entries(d.miss).sort((a,b)=>b[1]-a[1]),slow=Object.entries(d.slow).filter(([k])=>!d.miss[k]).sort((a,b)=>b[1]-a[1]),sec=Math.round(d.act/1000),pile=d.ids.every(kIsKana)?kPile(d.ids).length:0;
  $('knDrill').innerHTML=`<div class="kdtop"><span><b>${esc(d.label)}</b></span></div>
   <div class="kddone"><h2>Done</h2><p>${d.deck.length} cards in ${Math.floor(sec/60)}:${pad(sec%60)}.</p>
   ${miss.length?`<p class="small">Missed: <span lang="ja">${miss.map(([k,n])=>`${esc(k)} (${n})`).join(', ')}</span></p>`:''}
   ${slow.length?`<p class="small">Slower than 2 seconds: <span lang="ja">${slow.map(([k])=>esc(k)).join(', ')}</span></p>`:''}
   ${!miss.length&&!slow.length?'<p class="small">Every card read within 2 seconds.</p>':''}
   <div class="knbtns"><button type="button" class="prim" data-kd="close">${d.onDone||d.o.cont?'Continue':'Done'}</button><button type="button" data-kd="again">Drill again</button>${!d.o.mix&&pile>d.ids.length?`<button type="button" data-kd="mix" title="${KCARDS} cards from all ${pile} kana you've learned, more of the ones you miss">Mix all ${pile}</button>`:''}</div></div>`}
function kClose(){$('knDrill').hidden=true;$('knDrill').innerHTML='';document.body.classList.remove('kndr');kD=null;knDraw()}
// Swipe the card: before it flips, any swipe flips it. After, right is "Got it" and left is "Missed".
(()=>{const el=$('knDrill');if(!el)return;let x0=null,y0=0,card=null;
  el.addEventListener('pointerdown',e=>{const c=e.target.closest('.kdcard');if(!c||!kD||kD.fin)return;x0=e.clientX;y0=e.clientY;card=c;kD.sw=false});
  el.addEventListener('pointermove',e=>{if(x0===null||!card)return;const dx=e.clientX-x0;if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(e.clientY-y0)){card.style.transition='none';card.style.transform=`translateX(${dx}px) rotate(${dx/25}deg)`;card.classList.toggle('kdgo',kD&&kD.flip&&dx>60);card.classList.toggle('kdstop',kD&&kD.flip&&dx<-60)}});
  const up=e=>{if(x0===null||!card)return;const dx=e.clientX-x0,c=card;x0=null;card=null;c.style.transition='';
    if(Math.abs(dx)<70||!kD){c.style.transform='';c.classList.remove('kdgo','kdstop');return}
    kD.sw=true;if(!kD.flip){c.style.transform='';kFlip();return}
    c.style.transform=`translateX(${dx>0?120:-120}vw) rotate(${dx>0?20:-20}deg)`;setTimeout(()=>kAnswer(dx>0),180)};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',e=>{x0=null;if(card){card.style.transform='';card=null}})})();

// ---------- Events ----------
(()=>{const p=$('p-kana');if(!p)return;
  const go=v=>{kV=v;knDraw();scrollTo(0,0)};
  const mark=(ids,fs)=>{const L=KL(),d=key(today());ids.forEach(id=>{const c=L.c[id]||(L.c[id]={});fs.forEach(f=>{if(!c[f])c[f]=d})})};
  const after=s=>{kV.step=s};
  $('knBody').addEventListener('click',e=>{const t=e.target;
    const say=t.closest('[data-say]');if(say){kSay(say.dataset.say,+say.dataset.rate||0);return}
    const sa=t.closest('[data-sayall]');if(sa){sa.dataset.sayall.split('|').forEach((k,j)=>setTimeout(()=>kSay(k),j*1700));return}
    const w=t.closest('.knwt');if(w){w.parentNode.classList.toggle('on');return}
    const ip=t.closest('[data-ip]');if(ip){const n=+ip.dataset.ip;if(kV.v==='intro')kV.p=n;else{KL().ip=n;save()}knDraw();scrollTo(0,0);return}
    const rw=t.closest('[data-rw]');if(rw){if(rw.dataset.rw==='ans')kRW.open=true;else kRW=null;knDraw();return}
    const kn=t.closest('[data-kn]');if(kn){const id=kn.dataset.kn,L=KL();if(kDone(id))delete L.c[id];else{mark([id],['l','wr','a','d','w']);L.c[id].kn=1;if(!L.intro)L.intro=key(today())}save();knDraw();return}
    const g=t.closest('[data-go]');if(g){const v=g.dataset.go,L=KL();
      if(v==='start'){L.intro=L.intro||key(today());save();go({v:'home'});return}
      if(v==='keep'){kKeep=key(today());go({v:'home'});return}
      if(v==='intro'){go({v:'intro',p:0});return}
      if(v==='review'){kDrill(kKnownIds(),'Review',()=>{KL().dq=key(today())},{all:1});return}
      if(v==='noreview'){L.dq=key(today());save();go({v:'home'});return}
      if(v==='partdone'){L.part=key(today());save();go({v:'home'});return}
      if(v==='sentdone'){L.sent=key(today());save();go({v:'home'});return}
      if(v==='test'){kTestStart();return}
      if(v==='testout'){kT=null;go({v:'home'});return}
      if(v==='graduate'){kT=null;kGraduate();return}
      go({v});return}
    const col=t.closest('[data-col]');if(col){go({v:'col',id:col.dataset.col,step:'listen'});return}
    const n=kNext(),id=kV.v==='col'?kV.id:n.t==='col'?n.c.id:null;
    const sp=t.closest('[data-step]');if(sp&&id){if(sp.dataset.mark){mark([id],[sp.dataset.mark]);save()}kV.step=sp.dataset.step;knDraw();scrollTo(0,0);return}
    const dr=t.closest('[data-drill]');if(dr&&id){const c=KNC[id],P=c.pair&&KNC[c.pair],lab=c.sec==='b'||c.sec==='dk'||c.sec==='hk'?`${c.ks[0]} column`:c.t||kName(c);
      if(dr.dataset.drill==='col')kDrill(c.ks,lab,()=>{mark([id],P?['l','wr','a']:['l','wr','a','d']);after(P?'drill':'words')});
      else kDrill([...P.ks,...c.ks],`${P.ks[0]} and ${c.ks[0]} mixed`,()=>{mark([P.id],['l','wr','a','d']);mark([id],['l','wr','a','d']);after('words')});return}
    if(t.closest('[data-fin]')&&id){mark([id],['l','wr','a','d','w']);kV.step=null;save();go({v:'home'});return}
    if(t.closest('[data-know]')&&id){mark([id],['l','wr','a','d','w']);KL().c[id].kn=1;kV.step=null;save();banner(`Marked ${KNC[id].ks[0]} as known.`);go(kV.v==='col'?{v:kGrad()?'chart':'home'}:{v:'home'});return}
    if(t.closest('[data-tnext]')&&kT){kT.wrong=false;kT.i++;kTestFin();knDraw();const i=$('kntIn');if(i)i.focus();return}
    const tm=t.closest('[data-tm]');if(tm){const tid=tm.dataset.tm;
      if(kTm&&kTm.id===tid){const s=Math.round((Date.now()-kTm.t)/1000),L=KL(),b=L.best[tid];kTm=null;if(s>=5&&(!b||s<b))L.best[tid]=s;save();banner(`${Math.floor(s/60)}:${pad(s%60)}${b&&s>=b?`. Your best is ${Math.floor(b/60)}:${pad(b%60)}.`:s>=5?'. New best.':''}`)}
      else kTm={id:tid,t:Date.now()};
      knDraw();const d=$('knBody').querySelector(`details[data-set="${tid}"]`);if(d)d.open=true;return}});
  $('knBody').addEventListener('submit',e=>{if(!e.target.classList.contains('kntf'))return;e.preventDefault();const i=$('kntIn');if(i)kTestAns(i.value)});
  $('knBody').addEventListener('keydown',e=>{if(e.key==='Enter'&&kT&&kT.wrong&&!e.target.closest('input')){e.preventDefault();const b=$('knBody').querySelector('[data-tnext]');if(b)b.click()}});
  $('knDrill').addEventListener('click',e=>{const b=e.target.closest('[data-kd]');if(!b||!kD)return;const a=b.dataset.kd;
    if(a==='flip'){if(kD.sw){kD.sw=false;return}kFlip()}else if(a==='yes')kAnswer(true);else if(a==='no')kAnswer(false);else if(a==='stop')kEnd(false);else if(a==='close')kClose();
    else if(a==='say')kSay(kD.cur);
    else if(a==='snd'){kD.snd=!kD.snd;const L=KL();L.pr=Object.assign(kPrefs(),{snd:kD.snd});save();b.setAttribute('aria-pressed',kD.snd);b.textContent=kD.snd?'Sound on':'Sound off'}
    else if(a==='again'){const d=kD;kDrill(d.ids,d.label,d.onDone,d.o)}
    else if(a==='mix'){const d=kD;kDrill(kPile(d.ids),'All kana mixed',null,{mix:1,cont:!!(d.onDone||d.o.cont)})}});
  $('knDrill').addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('kdhelp'))kPicOpen=e.target.open},true);
  document.addEventListener('keydown',e=>{if(!kD||$('knDrill').hidden||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;
    if(kD.fin){if(k==='Escape'){e.preventDefault();kClose()}return}
    if(k==='Escape'){e.preventDefault();kEnd(false);return}
    if(!kD.flip){if(k===' '||k==='Enter'){e.preventDefault();kFlip()}return}
    if(k==='1'||k==='ArrowLeft'){e.preventDefault();kAnswer(false)}else if(k==='2'||k==='ArrowRight'||k==='Enter'||k===' '){e.preventDefault();kAnswer(true)}});
  const cb=$('kanaTabSet');if(cb)cb.onchange=()=>{const L=KL();L.tab=cb.checked;save();kanaNav()};
  // Japanese voice picker in Settings.
  const vs=$('kanaVoiceSet');if(vs){const fill=()=>{const v=kVoices().sort((a,b)=>kVRank(a)-kVRank(b)),p=kPrefs().voice;
      vs.innerHTML=`<option value="">Best on this device${v[0]?` (${esc(v[0].name)})`:''}</option>`+v.map(x=>`<option value="${esc(x.voiceURI)}"${x.voiceURI===p?' selected':''}>${esc(x.name)}</option>`).join('');vs.disabled=!v.length};
    fill();try{speechSynthesis.addEventListener('voiceschanged',fill)}catch(e){}
    vs.onchange=()=>{const L=KL();L.pr=Object.assign(kPrefs(),{voice:vs.value});save();kDevSay('こんにちは')};
    const tb=$('kanaVoiceTry');if(tb)tb.onclick=()=>kDevSay('こんにちは。ひらがなをよみましょう。')}
  try{kanaNav()}catch(e){}})();

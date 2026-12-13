// ---------- Grammar drills: fill-in-the-blank sets, one grammar point at a time, in Genki's order ----------
// Written for Tsumiage. Each point: l = Genki lesson, t = title, n = a short note, q = items, one per line:
//   sentence with ＿ | answer | wrong / wrong | English
// Kanji carry their reading in brackets, 食[た]べる, so the app can show furigana. Lessons 1-7 are in polite form,
// because short forms come in lesson 8. From lesson 8 on the sentences are casual, the way friends talk.
const GDRILLS=[
{l:1,t:'XはYです',n:`XはYです means "X is Y." は marks the topic and is said "wa." です goes at the end.`,q:`
わたし＿がくせいです。|は|を / に|I'm a student.
たけしさん＿日本人[にほんじん]です。|は|を / で|Takeshi is Japanese.
メアリーさんはアメリカ人[じん]＿。|です|ます / か|Mary is American.
わたしは二年生[にねんせい]＿。|です|ます / を|I'm a second-year student.
せんこうは日本語[にほんご]＿。|です|ます / は|My major is Japanese.`},
{l:1,t:'の (my, your, of)',n:`の links two nouns. The first one describes the second: わたしの本 is "my book," 日本語の先生 is "a Japanese teacher."`,q:`
わたし＿せんこうは日本語[にほんご]です。|の|は / を|My major is Japanese.
たけしさんはさくら大学[だいがく]＿学生[がくせい]です。|の|は / を|Takeshi is a student at Sakura University.
やました先生[せんせい]は日本語[にほんご]＿先生[せんせい]です。|の|は / を|Professor Yamashita is a Japanese teacher.
メアリーさん＿おかあさんは先生[せんせい]です。|の|は / を|Mary's mother is a teacher.
これはわたし＿でんわです。|の|は / が|This is my phone.`},
{l:1,t:'か (questions)',n:`Put か at the end to make a question. Question words like なん (what) go where the answer would go.`,q:`
せんこうはなんです＿。|か|は / の|What's your major?
ロバートさんはイギリス人[じん]です＿。|か|は / を|Is Robert British?
いま＿じですか。|なん|なに / どこ|What time is it now?
「りゅうがくせいですか。」「はい、そう＿。」|です|ます / か|"Are you an international student?" "Yes, I am."
「なんさいですか。」「十九[じゅうきゅう]さい＿。」|です|ます / か|"How old are you?" "I'm 19."`},
{l:2,t:'これ, それ, あれ, どれ',n:`これ is near me, それ is near you, あれ is over there, away from both of us. どれ asks "which one."`,q:`
＿はわたしの本[ほん]です。|これ|この / ここ|This is my book.
＿はじしょです。|それ|その / そこ|That (near you) is a dictionary.
＿はなんですか。|あれ|あの / あそこ|What's that over there?
あなたのかさは＿ですか。|どれ|どの / どこ|Which one is your umbrella?`},
{l:2,t:'この, その, あの, どの + noun',n:`この, その, あの and どの always come right before a noun: この本 (this book), あの人 (that person over there).`,q:`
＿とけいはいくらですか。|この|これ / ここ|How much is this watch?
＿人[ひと]はだれですか。|あの|あれ / あそこ|Who is that person over there?
＿ぼうしはいくらですか。|その|それ / そこ|How much is that hat (near you)?
たけしさんは＿人[ひと]ですか。|どの|どれ / どこ|Which person is Takeshi?`},
{l:2,t:'ここ, そこ, あそこ, どこ',n:`Places follow the same pattern: ここ (here), そこ (there, near you), あそこ (over there), どこ (where).`,q:`
トイレは＿ですか。|どこ|どれ / どの|Where is the restroom?
「ぎんこうはどこですか。」「＿です。」|あそこ|あの / あれ|"Where's the bank?" "It's over there."
ゆうびんきょくは＿です。|ここ|これ / この|The post office is here.`},
{l:2,t:'だれの, も, じゃないです',n:`だれの asks "whose." も means "too" and takes the place of は. じゃないです makes です negative.`,q:`
これは＿のかさですか。|だれ|どれ / なに|Whose umbrella is this?
メアリーさんはアメリカ人[じん]です。ジョンさん＿アメリカ人[じん]です。|も|は / の|Mary is American. John is American too.
たけしさんは学生[がくせい]＿。|じゃないです|です / ないです|Takeshi is not a student.
これはわたしの本[ほん]＿。|じゃないです|ないです / くないです|This is not my book.`},
{l:3,t:'Verbs with ます and ません',n:`ru-verbs drop る: 食べる → 食べます. u-verbs change the last sound to the い row: 飲む → 飲みます. する → します, くる → きます.`,q:`
毎日[まいにち]コーヒーを＿。|飲[の]みます|飲[の]むます / 飲[の]まます|I drink coffee every day.
日本語[にほんご]を＿。|勉強[べんきょう]します|勉強[べんきょう]するます / 勉強[べんきょう]ます|I study Japanese.
テレビを＿。|見[み]ません|見[み]ます / 見[み]るません|I don't watch TV.
うちに＿。|帰[かえ]ります|帰[かえ]ます / 帰[かえ]るます|I'll go home.
六時[ろくじ]に＿。|起[お]きます|起[お]きります / 起[お]くます|I get up at six.
今日[きょう]、大学[だいがく]に＿。|行[い]きます|行[い]くます / 行[い]かます|I'll go to the university today.`},
{l:3,t:'で, に, を',n:`で marks where an action happens. に marks a goal (where you go) or a time. を marks the thing you act on.`,q:`
としょかん＿本[ほん]を読[よ]みます。|で|に / を|I read books at the library.
日本[にほん]＿行[い]きます。|に|で / を|I'll go to Japan.
音楽[おんがく]＿聞[き]きます。|を|に / で|I listen to music.
学校[がっこう]＿テニスをします。|で|に / を|I play tennis at school.
十一時[じゅういちじ]＿寝[ね]ます。|に|で / を|I go to bed at eleven.`},
{l:3,t:'ませんか, and how often',n:`～ませんか invites: "Would you like to...?" ぜんぜん (not at all) and あまり (not much) go with a negative verb.`,q:`
いっしょにえいがを見[み]＿。|ませんか|ましたか / ませんでした|Would you like to see a movie together?
「コーヒーを飲[の]みませんか。」「ええ、＿。」|いいですね|いいです / いいですか|"Want to get coffee?" "Sure, sounds good."
わたしは＿テレビを見[み]ません。|ぜんぜん|よく / ときどき|I don't watch TV at all.
たけしさんは＿としょかんに行[い]きます。|よく|ぜんぜん / あまり|Takeshi often goes to the library.
メアリーさんは＿コーヒーを飲[の]みません。|あまり|よく / ときどき|Mary doesn't drink coffee much.
＿うちで勉強[べんきょう]します。|ときどき|ぜんぜん / あまり|I sometimes study at home.`},
{l:4,t:'あります, います',n:`います is for people and animals. あります is for things, and for events like a test or a party.`,q:`
あそこにねこが＿。|います|あります / です|There's a cat over there.
大学[だいがく]に図書館[としょかん]が＿。|あります|います / です|There's a library at the university.
わたしは妹[いもうと]が＿。|います|あります / いります|I have a younger sister.
あしたテストが＿。|あります|います / です|There's a test tomorrow.
「ジョンさんはどこですか。」「図書館[としょかん]に＿。」|います|あります / です|"Where's John?" "He's at the library."`},
{l:4,t:'Past: ました, でした',n:`ます → ました, ません → ませんでした. です → でした, じゃないです → じゃなかったです.`,q:`
きのう、テレビを＿。|見[み]ました|見[み]ます / 見[み]ませんでした|I watched TV yesterday.
きのうは日曜日[にちようび]＿。|でした|です / ました|Yesterday was Sunday.
先週[せんしゅう]、友[とも]だちに＿。|会[あ]いました|会[あ]います / 会[あ]いでした|I met a friend last week.
きのうは学校[がっこう]に＿。|行[い]きませんでした|行[い]きません / 行[い]きましたじゃない|I didn't go to school yesterday.
その本[ほん]は三百円[さんびゃくえん]＿。|でした|ました / です|That book was 300 yen.`},
{l:4,t:'上, 中, となり, と, も',n:`Xの上 is "on top of X," Xの中 "inside X," Xのとなり "next to X." と means "and" or "with." も means "too."`,q:`
つくえの＿にねこがいます。|下[した]|上[うえ] / 中[なか]|There's a cat under the desk.
かばんの＿に本[ほん]があります。|中[なか]|上[うえ] / となり|There's a book in the bag.
銀行[ぎんこう]は図書館[としょかん]の＿です。|となり|中[なか] / 下[した]|The bank is next to the library.
メアリーさん＿たけしさんは学生[がくせい]です。|と|も / の|Mary and Takeshi are students.
友[とも]だち＿えいがを見[み]ました。|と|を / も|I saw a movie with a friend.`},
{l:5,t:'い-adjectives',n:`高いです → 高くないです → 高かったです → 高くなかったです. いい changes to よ: よくないです, よかったです.`,q:`
この本[ほん]はおもしろい＿。|です|ます / だです|This book is interesting.
今日[きょう]は＿。|暑[あつ]くないです|暑[あつ]いじゃないです / 暑[あつ]いないです|It isn't hot today.
きのうのテストは＿。|難[むずか]しかったです|難[むずか]しいでした / 難[むずか]しくでした|Yesterday's test was difficult.
旅行[りょこう]は＿。|楽[たの]しくなかったです|楽[たの]しいじゃなかったです / 楽[たの]しくないでした|The trip wasn't fun.
天気[てんき]が＿。|よかったです|いかったです / いいでした|The weather was nice.
これは＿本[ほん]です。|おもしろい|おもしろいな / おもしろな|This is an interesting book.`},
{l:5,t:'な-adjectives',n:`静かです → 静かじゃないです → 静かでした → 静かじゃなかったです. Before a noun, add な: 静かな町. きれい and 有名 are な-adjectives.`,q:`
この町[まち]は＿。|静[しず]かです|静[しず]かいです / 静[しず]かだです|This town is quiet.
あの人[ひと]は＿。|有名[ゆうめい]じゃないです|有名[ゆうめい]くないです / 有名[ゆうめい]ないです|That person isn't famous.
きのうは＿。|ひまでした|ひまかったです / ひまいでした|I was free yesterday.
へやは＿。|きれいじゃなかったです|きれくなかったです / きれいくなかったです|The room wasn't clean.
＿町[まち]ですね。|にぎやかな|にぎやか / にぎやかの|It's a lively town, isn't it.`},
{l:5,t:'好き, きらい, ましょう',n:`The thing you like takes が: ねこが好きです. ～ましょう is "let's," and ～ましょうか is "shall we" or "shall I."`,q:`
わたしはねこ＿好[す]きです。|が|を / で|I like cats.
魚[さかな]＿きらいです。|が|を / に|I don't like fish.
いっしょに帰[かえ]り＿。|ましょう|ません / ました|Let's go home together.
ちょっと休[やす]み＿。|ましょうか|ましょう / ませんでした|Shall we take a short break?`},
{l:6,t:'て-form and てください',n:`う, つ, る → って. む, ぶ, ぬ → んで. く → いて, ぐ → いで, す → して. ru-verbs: て. 行く → 行って. ～てください asks someone to do something.`,q:`
ちょっと＿ください。|待[ま]って|待[ま]ちて / 待[ま]て|Please wait a moment.
教科書[きょうかしょ]を＿ください。|開[あ]けて|開[あ]いて / 開[あ]けって|Please open the textbook.
窓[まど]を＿ください。|閉[し]めて|閉[し]まって / 閉[し]めって|Please close the window.
もう一度[いちど]＿ください。|言[い]って|言[い]いて / 言[い]んで|Please say it one more time.
ここに名前[なまえ]を＿ください。|書[か]いて|書[か]って / 書[か]きて|Please write your name here.
ゆっくり＿ください。|話[はな]して|話[はな]って / 話[はな]いて|Please speak slowly.`},
{l:6,t:'てもいいですか, てはいけません',n:`～てもいいですか asks permission: "May I...?" ～てはいけません says something isn't allowed.`,q:`
写真[しゃしん]を＿もいいですか。|撮[と]って|撮[と]りて / 撮[と]て|May I take a picture?
トイレに＿もいいですか。|行[い]って|行[い]いて / 行[い]きて|May I go to the restroom?
ここでたばこを＿はいけません。|吸[す]って|吸[す]いて / 吸[す]んで|You must not smoke here.
教科書[きょうかしょ]を見[み]て＿。|もいいです|はいけません / ください|You may look at the textbook.
授業[じゅぎょう]で寝[ね]て＿。|はいけません|もいいです / ください|You must not sleep in class.`},
{l:6,t:'Joining with て, and から',n:`A て-form joins actions in order: 起きて、シャワーを浴びます. ～から after a reason means "so."`,q:`
朝[あさ]＿、シャワーを浴[あ]びます。|起[お]きて|起[お]きます / 起[お]って|In the morning I get up and take a shower.
図書館[としょかん]に＿、本[ほん]を借[か]りました。|行[い]って|行[い]きて / 行[い]った|I went to the library and borrowed a book.
友[とも]だちに＿、昼[ひる]ご飯[はん]を食[た]べました。|会[あ]って|会[あ]いて / 会[あ]んで|I met a friend and ate lunch.
今日[きょう]はひまです＿、えいがを見[み]ます。|から|て / と|I'm free today, so I'll watch a movie.
あした試験[しけん]があります＿、勉強[べんきょう]します。|から|が / で|There's an exam tomorrow, so I'll study.
暑[あつ]いですから、窓[まど]を開[あ]け＿。|ましょうか|ましょう / てください|It's hot, so shall I open the window?`},
{l:7,t:'ている',n:`～ている is something going on now (読んでいます, is reading) or a state that lasts (結婚しています, is married; 住んでいます, lives).`,q:`
メアリーさんは今[いま]、本[ほん]を＿。|読[よ]んでいます|読[よ]みています / 読[よ]んでいました|Mary is reading a book now.
姉[あね]は結婚[けっこん]＿。|しています|します / しました|My older sister is married.
父[ちち]は銀行[ぎんこう]で＿。|働[はたら]いています|働[はたら]きています / 働[はたら]っています|My father works at a bank.
兄[あに]は東京[とうきょう]に＿。|住[す]んでいます|住[す]みます / 住[す]っています|My older brother lives in Tokyo.
「たけしさんの電話番号[でんわばんごう]を知[し]っていますか。」「いいえ、＿。」|知[し]りません|知[し]っていません / 知[し]いません|"Do you know Takeshi's number?" "No, I don't."`},
{l:7,t:'Describing people, and adjective て',n:`Body parts take が: 髪が長いです (has long hair). To join adjectives: 高い → 高くて, 静か → 静かで.`,q:`
メアリーさんは髪[かみ]＿長[なが]いです。|が|を / で|Mary has long hair.
たけしさんは背[せ]＿高[たか]いです。|が|を / に|Takeshi is tall.
この部屋[へや]は＿、きれいです。|広[ひろ]くて|広[ひろ]いて / 広[ひろ]いで|This room is big and clean.
山下先生[やましたせんせい]は＿、おもしろいです。|親切[しんせつ]で|親切[しんせつ]て / 親切[しんせつ]くて|Professor Yamashita is kind and funny.
日本語[にほんご]のクラスは＿、楽[たの]しいです。|やさしくて|やさしいて / やさしで|Japanese class is easy and fun.`},
{l:7,t:'Verb stem + に行く',n:`To say why you go or come somewhere, use the verb stem (the ます form without ます) + に: 見に行きます, "go to see."`,q:`
京都[きょうと]にお寺[てら]を＿に行[い]きます。|見[み]|見[み]る / 見[み]て|I'll go to Kyoto to see temples.
デパートにかばんを＿に行[い]きました。|買[か]い|買[か]う / 買[か]って|I went to the department store to buy a bag.
友[とも]だちがうちに＿に来[き]ます。|遊[あそ]び|遊[あそ]ぶ / 遊[あそ]んで|A friend is coming over to hang out.
図書館[としょかん]に勉強[べんきょう]＿に行[い]きます。|し|する / して|I'll go to the library to study.
食堂[しょくどう]に昼[ひる]ご飯[はん]を＿に行[い]きましょう。|食[た]べ|食[た]べる / 食[た]べて|Let's go to the cafeteria to eat lunch.`},
{l:8,t:'Short forms (present)',n:`Casual speech uses short forms. ru-verbs: 食べない. u-verbs: い row → あ row, 飲まない; う → わ, 買わない. ある → ない. な-adjectives and nouns use だ.`,q:`
「あした、学校[がっこう]に行[い]く？」「ううん、＿。」|行[い]かない|行[い]きない / 行[い]くない|"Going to school tomorrow?" "No, I'm not."
毎日[まいにち]日本語[にほんご]を＿。|勉強[べんきょう]する|勉強[べんきょう]だ / 勉強[べんきょう]して|I study Japanese every day.
「お酒[さけ]、飲[の]む？」「ううん、＿。」|飲[の]まない|飲[の]みない / 飲[の]むない|"Do you drink?" "No, I don't."
今日[きょう]は＿。|寒[さむ]くない|寒[さむ]いじゃない / 寒[さむ]じゃない|It's not cold today.
この部屋[へや]、＿ね。|静[しず]かだ|静[しず]かい / 静[しず]かな|This room is quiet, huh.
「お金[かね]、ある？」「ううん、＿。」|ない|あらない / ありない|"Got any money?" "No, I don't."`},
{l:8,t:'と思う, と言っていた',n:`Short form + と思う is "I think." Short form + と言っていた is "said that." Nouns and な-adjectives take だ: 日本人だと思う.`,q:`
あしたは雨[あめ]が降[ふ]る＿思[おも]う。|と|を / が|I think it'll rain tomorrow.
メアリーさんは今日[きょう]＿と思[おも]う。|来[こ]ない|来[き]ない / 来[く]らない|I think Mary isn't coming today.
あの人[ひと]は日本人[にほんじん]＿と思[おも]う。|だ|です / な|I think that person is Japanese.
このテストは＿と思[おも]う。|やさしい|やさしいだ / やさしな|I think this test is easy.
たけしさんはあした忙[いそが]しいと言[い]って＿。|いた|いる / した|Takeshi said he's busy tomorrow.`},
{l:8,t:'ないでください, のが好き, だれが',n:`Short negative + でください: "please don't." Verb + のが好き: "like doing." Question words like だれ and 何 take が, not は.`,q:`
授業[じゅぎょう]で＿ください。|寝[ね]ないで|寝[ね]なくて / 寝[ね]てない|Please don't sleep in class.
ここで写真[しゃしん]を＿ください。|撮[と]らないで|撮[と]りないで / 撮[と]るないで|Please don't take pictures here.
わたしは料理[りょうり]を＿のが好[す]き。|する|して / します|I like cooking.
本[ほん]を読[よ]む＿が好[す]き。|の|を / と|I like reading books.
だれ＿日本人[にほんじん]？|が|は / を|Who's Japanese?`},
{l:9,t:'Short forms (past)',n:`Short past is the て-form with た: 見て → 見た, 読んで → 読んだ. Negative: ない → なかった. 楽しい → 楽しかった. 静か → 静かだった.`,q:`
「週末[しゅうまつ]、何[なに]した？」「友[とも]だちと映画[えいが]を＿。」|見[み]た|見[み]だ / 見[み]った|"What'd you do this weekend?" "Saw a movie with a friend."
きのう、どこにも＿。|行[い]かなかった|行[い]かないだった / 行[い]きなかった|I didn't go anywhere yesterday.
子[こ]どものとき、ピアノを＿。|弾[ひ]いた|弾[ひ]った / 弾[ひ]きた|I played piano as a kid.
旅行[りょこう]、＿？|楽[たの]しかった|楽[たの]しいだった / 楽[たの]しだった|Was the trip fun?
週末[しゅうまつ]は＿。|静[しず]かだった|静[しず]かかった / 静[しず]かった|The weekend was quiet.
先週[せんしゅう]の試験[しけん]、＿。|簡単[かんたん]じゃなかった|簡単[かんたん]くなかった / 簡単[かんたん]なかった|Last week's exam wasn't easy.`},
{l:9,t:'Describing nouns with verbs',n:`A short-form verb right before a noun describes it: きのう買った本, "the book I bought yesterday."`,q:`
あそこでコーヒーを＿人[ひと]はだれ？|飲[の]んでいる|飲[の]みている / 飲[の]んで|Who's the person drinking coffee over there?
めがねを＿人[ひと]がたけしさん。|かけている|かけて / かけるの|The person wearing glasses is Takeshi.
これはきのう＿本[ほん]。|買[か]った|買[か]いた / 買[か]ったの|This is the book I bought yesterday.
日本[にほん]で＿写真[しゃしん]を見[み]せて。|撮[と]った|撮[と]りた / 撮[と]るた|Show me the photos you took in Japan.`},
{l:9,t:'まだ～ていない, もう, から',n:`"Not yet" is まだ + ～ていない, not the past negative. もう is "already." から after a short form means "so."`,q:`
「宿題[しゅくだい]、もうやった？」「ううん、まだ＿。」|やっていない|やらなかった / やらない|"Did you do your homework yet?" "No, not yet."
「昼[ひる]ご飯[はん]、食[た]べた？」「ううん、まだ＿。」|食[た]べていない|食[た]べなかった / 食[た]べない|"Did you eat lunch?" "No, not yet."
「その映画[えいが]、見[み]た？」「うん、＿見[み]た。」|もう|まだ / よく|"Did you see that movie?" "Yeah, already saw it."
雨[あめ]が降[ふ]っている＿、うちにいる。|から|けど / と|It's raining, so I'm staying home.
疲[つか]れた＿、早[はや]く寝[ね]る。|から|と / が|I'm tired, so I'm going to bed early.`},
{l:10,t:'Comparing: より, ほう, 一番',n:`AはBより～: "A is more ~ than B." AとBとどっちが～？ asks which of two; answer with ～のほうが. ～の中で～が一番: "the most of all."`,q:`
東京[とうきょう]は大阪[おおさか]＿大[おお]きい。|より|ほう / から|Tokyo is bigger than Osaka.
「電車[でんしゃ]とバスとどっちが速[はや]い？」「電車[でんしゃ]の＿が速[はや]い。」|ほう|より / だけ|"Train or bus, which is faster?" "The train."
季節[きせつ]の中[なか]で、秋[あき]が＿好[す]き。|一番[いちばん]|もっと / ほう|Of all the seasons, I like fall best.
「猫[ねこ]と犬[いぬ]と、＿が好[す]き？」|どっち|どれ / なに|"Cats or dogs, which do you like more?"
クラスの中[なか]で、＿が一番[いちばん]背[せ]が高[たか]い？|だれ|どっち / どこ|Who's the tallest in the class?`},
{l:10,t:'つもり, なる, で (by means of)',n:`Verb + つもり: "plan to." Adjective + なる: 暖かくなる, 上手になる. で marks the tool or way: バスで, はしで.`,q:`
夏休[なつやす]みに日本[にほん]に＿つもり。|行[い]く|行[い]き / 行[い]って|I plan to go to Japan over summer break.
今日[きょう]は勉強[べんきょう]＿つもりだ。|しない|しなかった / しなくて|I don't plan to study today.
暖[あたた]かく＿ね。|なった|した / だった|It's gotten warmer, hasn't it.
日本語[にほんご]が上手[じょうず]＿なりたい。|に|く / が|I want to get good at Japanese.
学校[がっこう]まで自転車[じてんしゃ]＿行[い]く。|で|に / を|I go to school by bike.
はし＿食[た]べる。|で|を / と|I eat with chopsticks.`},
{l:10,t:'どこかに, 何も, adjective + の',n:`どこか and 何か are "somewhere" and "something." With a negative, どこにも and 何も mean "nowhere" and "nothing." 赤いの is "the red one."`,q:`
週末[しゅうまつ]、＿行[い]った？|どこかに|どこにも / どこが|Did you go anywhere this weekend?
「何[なに]か食[た]べた？」「ううん、＿食[た]べていない。」|何[なに]も|何[なに]か / 何[なに]が|"Did you eat anything?" "No, nothing."
「どのかさ？」「その赤[あか]い＿。」|の|な / だ|"Which umbrella?" "That red one."`},
{l:11,t:'たい (want to)',n:`Verb stem + たい: 行きたい. It works like an い-adjective: 行きたくない, 行きたかった.`,q:`
日本[にほん]に＿。|行[い]きたい|行[い]くたい / 行[い]ったい|I want to go to Japan.
今日[きょう]は何[なに]も＿。|したくない|したない / しないたい|I don't want to do anything today.
子[こ]どものとき、先生[せんせい]に＿。|なりたかった|なりたいだった / なるたかった|As a kid, I wanted to become a teacher.
何[なに]が＿？|食[た]べたい|食[た]べりたい / 食[た]べるたい|What do you want to eat?
映画[えいが]を＿。|見[み]たい|見[み]りたい / 見[み]るたい|I want to see a movie.`},
{l:11,t:'たり～たりする',n:`～たり～たりする lists a few things you do, as examples: "things like A and B." Make it from the short past: 読んだ → 読んだり.`,q:`
週末[しゅうまつ]は掃除[そうじ]を＿、洗濯[せんたく]をしたりした。|したり|して / しり|This weekend I did things like cleaning and laundry.
休[やす]みの日[ひ]は本[ほん]を＿、音楽[おんがく]を聞[き]いたりする。|読[よ]んだり|読[よ]みたり / 読[よ]ったり|On days off I read, listen to music, things like that.
京都[きょうと]でお寺[てら]を見[み]たり、買[か]い物[もの]を＿。|したりした|したり / して|In Kyoto we saw temples, went shopping and so on.
友[とも]だちと＿、話[はな]したりする。|食[た]べたり|食[た]べり / 食[た]べだり|With friends I eat, chat, things like that.`},
{l:11,t:'ことがある, や',n:`Short past + ことがある: "have done before." ことがない: "have never." や lists examples: 本やペン, "books, pens and so on."`,q:`
日本[にほん]に行[い]った＿がある？|こと|の / もの|Have you ever been to Japan?
すしを＿ことがない。|食[た]べた|食[た]べる / 食[た]べて|I've never eaten sushi.
富士山[ふじさん]に＿ことがある。|登[のぼ]った|登[のぼ]る / 登[のぼ]りた|I've climbed Mt. Fuji.
かばんの中[なか]に本[ほん]＿ペンがある。|や|と / も|In my bag there are books, pens and so on.`},
{l:12,t:'んだ (explaining)',n:`～んだ (polite ～んです) gives a reason or explains a situation. な-adjectives and nouns take な: 好きなんだ.`,q:`
「どうしたの？」「頭[あたま]が痛[いた]い＿。」|んだ|だ / のに|"What's wrong?" "I have a headache."
「どうして食[た]べないの？」「おなかがいっぱいな＿。」|んだ|だ / から|"Why aren't you eating?" "I'm full."
「元気[げんき]がないね。」「きのう、寝[ね]なかった＿。」|んだ|だ / な|"You seem tired." "I didn't sleep last night."
「日本語[にほんご]、上手[じょうず]だね。」「日本[にほん]に住[す]んでいた＿。」|んだ|だ / な|"Your Japanese is good." "I used to live in Japan."`},
{l:12,t:'すぎる, ほうがいい',n:`Stem + すぎる: "too much." 食べすぎる, 高すぎる, 静かすぎる. Short past + ほうがいい: "you should." Short negative + ほうがいい: "you'd better not."`,q:`
きのう、＿すぎた。|飲[の]み|飲[の]む / 飲[の]んで|I drank too much yesterday.
このかばんは＿すぎる。|高[たか]|高[たか]い / 高[たか]く|This bag is too expensive.
この部屋[へや]は＿すぎる。|静[しず]か|静[しず]かな / 静[しず]かに|This room is too quiet.
薬[くすり]を飲[の]んだ＿がいいよ。|ほう|こと / もの|You should take some medicine.
今日[きょう]は出[で]かけない＿いい。|ほうが|ことが / のが|You'd better not go out today.
早[はや]く＿ほうがいいよ。|寝[ね]た|寝[ね]て / 寝[ね]り|You should go to bed early.`},
{l:12,t:'ので, なきゃいけない, でしょう',n:`～ので: "because," a little softer than から. ～なければいけない (casual ～なきゃ): "have to." ～でしょう: "probably."`,q:`
風邪[かぜ]をひいた＿、学校[がっこう]を休[やす]んだ。|ので|のに / けど|I caught a cold, so I stayed home from school.
明日[あした]は試験[しけん]なので、勉強[べんきょう]＿。|しなきゃいけない|しなくてもいい / しないでいい|I have an exam tomorrow, so I have to study.
毎朝[まいあさ]六時[ろくじ]に起[お]き＿いけない。|なければ|なくて / ないで|I have to get up at six every morning.
明日[あした]は雨[あめ]が降[ふ]る＿。|でしょう|ましょう / です|It'll probably rain tomorrow.
あの人[ひと]は学生[がくせい]＿。|でしょう|だでしょう / ですでしょう|That person is probably a student.`},
{l:13,t:'Potential (can do)',n:`ru-verbs: 食べる → 食べられる. u-verbs: last sound to the え row + る: 読む → 読める. する → できる, くる → こられる.`,q:`
漢字[かんじ]が百[ひゃく]＿。|読[よ]める|読[よ]まれる / 読[よ]みれる|I can read 100 kanji.
私[わたし]は＿。|泳[およ]げない|泳[およ]がない / 泳[およ]ぎれない|I can't swim.
辛[から]い物[もの]が＿。|食[た]べられる|食[た]べける / 食[た]べさせる|I can eat spicy food.
あしたは＿。|来[こ]られない|来[く]れない / 来[き]られない|I can't come tomorrow.
日本語[にほんご]が少[すこ]し＿。|話[はな]せる|話[はな]される / 話[はな]しえる|I can speak a little Japanese.
運転[うんてん]が＿？|できる|できれる / しられる|Can you drive?`},
{l:13,t:'そう (looks like), てみる, し',n:`Stem + そう: "looks ~." おいしそう, 降りそう, 簡単そう (drop い, keep な-adjectives as they are). ～てみる: "try doing." ～し lists reasons.`,q:`
このケーキ、＿そう。|おいし|おいしい / おいしく|This cake looks delicious.
雨[あめ]が＿そうだ。|降[ふ]り|降[ふ]る / 降[ふ]って|It looks like it's about to rain.
この問題[もんだい]は＿そうだね。|簡単[かんたん]|簡単[かんたん]な / 簡単[かんたん]だ|This problem looks easy.
このラーメン、おいしいよ。食[た]べて＿。|みて|みる / いて|This ramen is good. Try it.
安[やす]い＿、近[ちか]いし、このアパートがいい。|し|て / から|It's cheap, it's close, so I like this apartment.`},
{l:14,t:'ほしい, かもしれない',n:`Xがほしい: "want X" (a thing). It works like an い-adjective. Short form + かもしれない: "might."`,q:`
新[あたら]しいパソコンが＿。|ほしい|たい / ほしがる|I want a new computer.
子[こ]どものとき、犬[いぬ]が＿。|ほしかった|ほしいだった / ほしくた|I wanted a dog when I was a kid.
明日[あした]は雪[ゆき]が降[ふ]る＿。|かもしれない|でしょうない / ほうがいい|It might snow tomorrow.
たけしさんは今日[きょう]、＿かもしれない。|忙[いそが]しい|忙[いそが]しいだ / 忙[いそが]しく|Takeshi might be busy today.
来週[らいしゅう]、テストがある＿。|かもしれない|ほしい / たい|There might be a test next week.`},
{l:14,t:'あげる, くれる, もらう',n:`あげる: give to someone else. くれる: someone gives to me or my family. もらう: receive, with the giver marked by に.`,q:`
私[わたし]は友[とも]だちに本[ほん]を＿。|あげた|くれた / もらった|I gave my friend a book.
母[はは]が私[わたし]にセーターを＿。|くれた|あげた / もらった|My mom gave me a sweater.
私[わたし]は姉[あね]＿時計[とけい]をもらった。|に|を / で|I got a watch from my older sister.
友[とも]だちが私[わたし]の妹[いもうと]に花[はな]を＿。|くれた|あげた / もらった|My friend gave my younger sister flowers.
疲[つか]れているなら、少[すこ]し＿どう？|休[やす]んだら|休[やす]んで / 休[やす]むら|If you're tired, why not rest a bit?`},
{l:15,t:'Volitional (let\'s)',n:`ru-verbs: 食べよう. u-verbs: last sound to the お row + う: 行こう, 休もう. する → しよう, くる → こよう. ～ようと思っている: "I'm thinking of doing."`,q:`
一緒[いっしょ]に＿。|食[た]べよう|食[た]べろう / 食[た]べおう|Let's eat together.
週末[しゅうまつ]、映画[えいが]を＿か。|見[み]よう|見[み]ろう / 見[み]おう|Want to see a movie this weekend?
ちょっと＿。|休[やす]もう|休[やす]みよう / 休[やす]まう|Let's take a short break.
一緒[いっしょ]に＿。|行[い]こう|行[い]きよう / 行[い]くう|Let's go together.
来年[らいねん]、日本[にほん]に留学[りゅうがく]しよう＿思[おも]っている。|と|を / が|I'm thinking of studying abroad in Japan next year.
毎日[まいにち]運動[うんどう]＿と思[おも]っている。|しよう|すろう / しろう|I'm thinking of working out every day.`},
{l:15,t:'ておく (do ahead of time)',n:`～ておく: do something now so it's ready for later. In casual speech it often shortens to ～とく.`,q:`
パーティーの前[まえ]に飲[の]み物[もの]を＿おく。|買[か]って|買[か]い / 買[か]う|I'll buy drinks before the party.
部屋[へや]を＿おく。|掃除[そうじ]して|掃除[そうじ]し / 掃除[そうじ]する|I'll clean the room ahead of time.
電車[でんしゃ]の時間[じかん]を＿おいて。|調[しら]べて|調[しら]べ / 調[しら]べる|Look up the train times ahead of time, please.
旅行[りょこう]の前[まえ]に、ホテルを予約[よやく]して＿。|おく|おいた / いる|I'll book the hotel before the trip.`},
{l:16,t:'てあげる, てくれる, てもらう',n:`Add あげる, くれる or もらう to a て-form to say who does a favor for whom. ～ていただけませんか is a polite request.`,q:`
友[とも]だちが宿題[しゅくだい]を手伝[てつだ]って＿。|くれた|あげた / もらった|My friend helped me with my homework.
私[わたし]は弟[おとうと]に本[ほん]を読[よ]んで＿。|あげた|くれた / もらった|I read a book to my little brother.
私[わたし]は先輩[せんぱい]に駅[えき]まで送[おく]って＿。|もらった|あげた / くれた|I had my senpai drive me to the station.
写真[しゃしん]を撮[と]って＿？|くれない|あげない / もらわない|Could you take a picture for me?
日本語[にほんご]を教[おし]えて＿ませんか。|いただけ|あげ / さしあげ|Would you be so kind as to teach me Japanese?`},
{l:16,t:'といい, 時, てすみません',n:`～といい: "I hope." ～時: "when." Before 時, 行く means you hadn't arrived yet, and 行った means you were already there.`,q:`
明日[あした]、晴[は]れる＿いいね。|と|が / に|I hope it's sunny tomorrow.
日本[にほん]に＿時[とき]、カメラを買[か]った。|行[い]く|行[い]った / 行[い]って|Before I left for Japan, I bought a camera.
日本[にほん]に＿時[とき]、友[とも]だちに会[あ]った。|行[い]った|行[い]く / 行[い]って|When I was over in Japan, I met up with a friend.
寂[さび]しい＿、友[とも]だちに電話[でんわ]する。|時[とき]|前[まえ] / まで|When I'm lonely, I call a friend.
遅[おそ]くなって＿。|すみません|ください / いいです|Sorry I'm late.`},
{l:17,t:'そうだ (I hear), って, みたい',n:`Short form + そうだ: "I hear that." In casual speech, ～って does the same. ～みたい: "seems like."`,q:`
天気予報[てんきよほう]によると、明日[あした]は雨[あめ]が＿そうだ。|降[ふ]る|降[ふ]り / 降[ふ]って|The forecast says it'll rain tomorrow.
その映画[えいが]は＿そうだ。|つまらない|つまらな / つまらなく|I hear that movie is boring.
たけしさん、今日[きょう]来[こ]ない＿。|って|ので / から|Takeshi says he's not coming today.
あの人[ひと]は学生[がくせい]＿。|みたい|そう / ほう|That person seems to be a student.
雨[あめ]が降[ふ]った＿。|みたい|ほう / こと|Looks like it rained.`},
{l:17,t:'たら, なくてもいい, てから',n:`Short past + ら: "if" or "when." ～なくてもいい: "don't have to." ～てから: "after doing."`,q:`
日本[にほん]に＿、すしを食[た]べたい。|行[い]ったら|行[い]くたら / 行[い]きたら|When I go to Japan, I want to eat sushi.
雨[あめ]が＿、出[で]かけない。|降[ふ]ったら|降[ふ]るたら / 降[ふ]りたら|If it rains, I won't go out.
明日[あした]は学校[がっこう]に＿もいい。|来[こ]なくて|来[こ]ないで / 来[き]なくて|You don't have to come to school tomorrow.
全部[ぜんぶ]＿もいいよ。|食[た]べなくて|食[た]べないで / 食[た]べなく|You don't have to eat all of it.
宿題[しゅくだい]を＿から、遊[あそ]びに行[い]く。|して|する / した|I'll go out after I do my homework.`},
{l:18,t:'Pairs of verbs, てしまう',n:`Some verbs come in pairs: 開ける (open something) and 開く (something opens). ～てしまう (casual ～ちゃう): "do completely" or "oops, did it."`,q:`
ドアが＿。|開[あ]いた|開[あ]けた / 開[あ]かした|The door opened.
電気[でんき]を＿。|消[け]した|消[き]えた / 消[け]えた|I turned off the light.
授業[じゅぎょう]が＿。|始[はじ]まった|始[はじ]めた / 始[はじ]まえた|Class has started.
宿題[しゅくだい]を家[いえ]に忘[わす]れて＿。|しまった|おいた / みた|I left my homework at home by mistake.
ケーキを全部[ぜんぶ]＿しまった。|食[た]べて|食[た]べ / 食[た]べた|I ate the whole cake. Oops.`},
{l:18,t:'と, ながら, ばよかった',n:`～と: "whenever, as a rule." Stem + ながら: "while." ～ばよかった: "I wish I had."`,q:`
このボタンを押[お]す＿、ドアが開[あ]く。|と|が / を|When you press this button, the door opens.
音楽[おんがく]を＿ながら勉強[べんきょう]する。|聞[き]き|聞[き]く / 聞[き]いて|I study while listening to music.
テレビを見[み]＿ご飯[はん]を食[た]べる。|ながら|ても / たり|I eat while watching TV.
もっと勉強[べんきょう]＿よかった。|すれば|しれば / するば|I wish I had studied more.
あの時[とき]、＿よかった。|言[い]えば|言[い]うば / 言[い]れば|I wish I'd said it then.`},
{l:19,t:'Honorific verbs',n:`Honorific verbs raise the person you talk about: いらっしゃる (be, go, come), 召し上がる (eat), おっしゃる (say). お + stem + になる works for most verbs.`,q:`
先生[せんせい]は今[いま]、研究室[けんきゅうしつ]に＿。|いらっしゃいます|おります / まいります|The professor is in their office now.
社長[しゃちょう]は何[なに]を＿か。|召[め]し上[あ]がります|いただきます / 申[もう]します|What will the company president eat?
先生[せんせい]がそう＿。|おっしゃいました|申[もう]しました / 参[まい]りました|The professor said so.
この本[ほん]を＿か。|お読[よ]みになりました|お読[よ]みしました / 読[よ]まれさせました|Have you read this book?
「お名前[なまえ]は何[なん]と＿か。」|おっしゃいます|申[もう]します / 参[まい]ります|"What is your name?"`},
{l:19,t:'てくれてありがとう, てよかった, はず',n:`～てくれてありがとう: "thanks for doing." ～てよかった: "glad that." ～はず: "should be, is supposed to."`,q:`
手伝[てつだ]って＿ありがとう。|くれて|あげて / もらって|Thanks for helping me.
日本語[にほんご]を勉強[べんきょう]して＿。|よかった|いい / ほしい|I'm glad I studied Japanese.
たけしさんは今日[きょう]来[く]る＿だ。|はず|ほう / ため|Takeshi is supposed to come today.
メアリーさんはもう寝[ね]ている＿だ。|はず|ほう / ため|Mary should be asleep by now.`},
{l:20,t:'Humble verbs',n:`Humble verbs lower yourself: 申す (say, be called), 参る (go, come), おる (be), うかがう (visit). お + stem + する is humble for most verbs.`,q:`
私[わたし]はジョンと＿。|申[もう]します|おっしゃいます / いらっしゃいます|My name is John.
明日[あした]、そちらに＿。|参[まい]ります|いらっしゃいます / 召[め]し上[あ]がります|I will come to your office tomorrow.
私[わたし]は東京[とうきょう]に住[す]んで＿。|おります|いらっしゃいます / ございます|I live in Tokyo.
荷物[にもつ]を＿しましょうか。|お持[も]ち|お持[も]って / 持[も]ち|Shall I carry your bags?
先生[せんせい]のお宅[たく]に＿。|うかがいました|いらっしゃいました / おっしゃいました|I visited my professor's home.`},
{l:20,t:'ないで, questions inside sentences',n:`～ないで: "without doing." A question can sit inside a sentence with か: 何時に始まるか知っている？ For yes or no questions, use かどうか.`,q:`
朝[あさ]ご飯[はん]を＿学校[がっこう]に来[き]た。|食[た]べないで|食[た]べなくて / 食[た]べないと|I came to school without eating breakfast.
傘[かさ]を＿出[で]かけた。|持[も]たないで|持[も]ちないで / 持[も]たなくて|I went out without an umbrella.
何時[なんじ]に始[はじ]まる＿知[し]っている？|か|と / が|Do you know what time it starts?
先生[せんせい]が来[く]る＿どうか分[わ]からない。|か|と / の|I don't know whether the teacher is coming.
どこに行[い]った＿覚[おぼ]えていない。|か|と / を|I don't remember where I went.`},
{l:21,t:'Passive',n:`ru-verbs: 食べられる. u-verbs: あ row + れる: 踏む → 踏まれる. する → される, くる → こられる. Often used when something bad happens to you.`,q:`
電車[でんしゃ]で足[あし]を＿。|踏[ふ]まれた|踏[ふ]んだ / 踏[ふ]まされた|Someone stepped on my foot on the train.
先生[せんせい]に＿。|しかられた|しかった / しかれた|I got scolded by the teacher.
弟[おとうと]にケーキを＿。|食[た]べられた|食[た]べた / 食[た]べさせた|My little brother ate my cake.
雨[あめ]に＿。|降[ふ]られた|降[ふ]った / 降[ふ]りれた|I got caught in the rain.
友[とも]だちに＿。|笑[わら]われた|笑[わら]れた / 笑[わら]った|My friend laughed at me.`},
{l:21,t:'てある, 間に, てほしい',n:`～てある: someone did it on purpose and it stays that way. ～間に: "while." ～てほしい: "want someone to do."`,q:`
窓[まど]が開[あ]けて＿。|ある|いる / おく|The window has been left open.
壁[かべ]に絵[え]がかけて＿。|ある|いる / いく|A picture has been hung on the wall.
母[はは]が寝[ね]ている＿、掃除[そうじ]をした。|間[あいだ]に|ながら / 前[まえ]に|I cleaned while my mom was asleep.
友[とも]だちにもっと話[はな]して＿。|ほしい|たい / みたい|I want my friend to talk more.
弟[おとうと]にゲームをやめて＿。|ほしい|たい / おく|I want my little brother to stop gaming.`},
{l:22,t:'Causative, なさい',n:`ru-verbs: 食べさせる. u-verbs: あ row + せる: 書かせる. する → させる, くる → こさせる. "Make" or "let" someone do it. Stem + なさい is a parent's or teacher's command.`,q:`
母[はは]は私[わたし]に野菜[やさい]を＿。|食[た]べさせた|食[た]べられた / 食[た]べさせられた|My mom made me eat vegetables.
先生[せんせい]は学生[がくせい]に作文[さくぶん]を＿。|書[か]かせた|書[か]かれた / 書[か]きさせた|The teacher made the students write essays.
父[ちち]は私[わたし]に車[くるま]を＿くれた。|運転[うんてん]させて|運転[うんてん]されて / 運転[うんてん]して|My dad let me drive his car.
早[はや]く＿なさい。|寝[ね]|寝[ね]る / 寝[ね]て|Go to bed early.
野菜[やさい]を食[た]べ＿。|なさい|ください / なさる|Eat your vegetables.`},
{l:22,t:'ば, のに, のように',n:`ば: "if." ru-verbs: 食べれば. u-verbs: え row + ば: 行けば. い-adjectives: 安ければ. のに: "even though." Xのような, Xのように: "like X."`,q:`
毎日[まいにち]練習[れんしゅう]＿、上手[じょうず]になるよ。|すれば|するば / しれば|If you practice every day, you'll get better.
安[やす]＿、買[か]う。|ければ|いれば / くば|If it's cheap, I'll buy it.
薬[くすり]を飲[の]めば、＿なる。|よく|いい / いく|If you take medicine, you'll get better.
たくさん勉強[べんきょう]した＿、試験[しけん]に落[お]ちた。|のに|ので / から|Even though I studied a lot, I failed the exam.
先生[せんせい]＿ような人[ひと]になりたい。|の|な / が|I want to be someone like my teacher.
日本人[にほんじん]の＿日本語[にほんご]を話[はな]したい。|ように|ような / よう|I want to speak Japanese like a native speaker.`},
{l:23,t:'Causative-passive',n:`"Be made to do." ru-verbs: 食べさせられる. u-verbs: あ row + せられる, or the short あ row + される: 飲まされる. する → させられる.`,q:`
子[こ]どものとき、母[はは]に野菜[やさい]を＿。|食[た]べさせられた|食[た]べさせた / 食[た]べられた|As a kid, my mom made me eat vegetables.
先輩[せんぱい]にお酒[さけ]を＿。|飲[の]まされた|飲[の]ませた / 飲[の]まれた|My senpai made me drink.
毎日[まいにち]部屋[へや]を＿。|掃除[そうじ]させられる|掃除[そうじ]させる / 掃除[そうじ]される|I get made to clean my room every day.
一時間[いちじかん]も＿。|待[ま]たされた|待[ま]たせた / 待[ま]たれた|I was made to wait a whole hour.`},
{l:23,t:'ても, ことにする, まで, 方',n:`～ても: "even if." ～ことにする: "decide to." ～ことにしている: "make a point of." ～まで: "until." Stem + 方: "how to."`,q:`
雨[あめ]が＿、行[い]く。|降[ふ]っても|降[ふ]ったら / 降[ふ]っては|I'll go even if it rains.
高[たか]＿、買[か]う。|くても|いても / かっても|I'll buy it even if it's expensive.
来年[らいねん]、日本[にほん]に留学[りゅうがく]する＿にした。|こと|もの / の|I've decided to study abroad in Japan next year.
毎日[まいにち]日記[にっき]を書[か]くことに＿。|している|いる / する|I make a point of writing in my journal every day.
先生[せんせい]が来[く]る＿、ここで待[ま]とう。|まで|までに / から|Let's wait here until the teacher comes.
この漢字[かんじ]の読[よ]み＿を教[おし]えて。|方[かた]|こと / もの|Tell me how to read this kanji.`}
];

// ---------- Grammar: a conjugation practice tool and fill-in-the-blank grammar drills ----------
// The conjugation tool follows the idea of Bailey Snyder's Japanese conjugation practice site (type the form, see the rule,
// missed forms come back sooner). That site is GPL-3.0, so nothing is copied from it: the word list, rules and code here
// were written for Tsumiage. Forms are ordered by the Genki lesson that teaches them.
// Progress lives in st.gramL and syncs with the profile. Practice time counts toward SRS and Grammar.

// Words: reading in brackets after kanji | meaning | type. Types: ru, u, iku (行く), aru, suru, kuru, i, ii (いい), na.
// A trailing * marks a verb that describes a state, so forms like let's, can and command are left out for it.
const GWORDS=`高[たか]い|expensive, tall|i|2;おいしい|delicious|i|2;食[た]べる|eat|ru|3;見[み]る|see, watch|ru|3;起[お]きる|get up|ru|3;寝[ね]る|sleep|ru|3;
行[い]く|go|iku|3;帰[かえ]る|go home|u|3;聞[き]く|listen, ask|u|3;飲[の]む|drink|u|3;話[はな]す|speak|u|3;読[よ]む|read|u|3;
する|do|suru|3;来[く]る|come|kuru|3;勉強[べんきょう]する|study|suru|3;早[はや]い|early|i|3;いい|good|ii|3;いる|be (people, animals)|ru|4;
会[あ]う|meet|u|4;買[か]う|buy|u|4;書[か]く|write|u|4;撮[と]る|take (a photo)|u|4;待[ま]つ|wait|u|4;分[わ]かる|understand|u*|4;
ある|be (things)|aru*|4;出[で]かける|go out|ru|5;泳[およ]ぐ|swim|u|5;乗[の]る|ride|u|5;安[やす]い|cheap|i|5;大[おお]きい|big|i|5;
小[ちい]さい|small|i|5;新[あたら]しい|new|i|5;古[ふる]い|old (things)|i|5;暑[あつ]い|hot (weather)|i|5;寒[さむ]い|cold (weather)|i|5;面白[おもしろ]い|interesting|i|5;
つまらない|boring|i|5;難[むずか]しい|difficult|i|5;忙[いそが]しい|busy|i|5;楽[たの]しい|fun|i|5;怖[こわ]い|scary|i|5;優[やさ]しい|kind|i|5;
かっこいい|cool, good-looking|ii|5;静[しず]か|quiet|na|5;元気[げんき]|healthy, energetic|na|5;暇[ひま]|free (time)|na|5;好[す]き|liked|na|5;嫌[きら]い|disliked|na|5;
きれい|pretty, clean|na|5;賑[にぎ]やか|lively|na|5;開[あ]ける|open|ru|6;閉[し]める|close|ru|6;教[おし]える|teach|ru|6;忘[わす]れる|forget|ru|6;
降[お]りる|get off|ru|6;借[か]りる|borrow|ru|6;遊[あそ]ぶ|play, hang out|u|6;急[いそ]ぐ|hurry|u|6;返[かえ]す|give back|u|6;消[け]す|turn off|u|6;
死[し]ぬ|die|u|6;座[すわ]る|sit|u|6;立[た]つ|stand|u|6;使[つか]う|use|u|6;手伝[てつだ]う|help|u|6;入[はい]る|enter|u|6;
持[も]つ|hold, carry|u|6;休[やす]む|rest|u|6;電話[でんわ]する|call (on the phone)|suru|6;大変[たいへん]|tough|na|6;着[き]る|put on (clothes)|ru|7;歌[うた]う|sing|u|7;
住[す]む|live|u|7;働[はたら]く|work|u|7;知[し]る|get to know|u|7;長[なが]い|long|i|7;短[みじか]い|short|i|7;便利[べんり]|convenient|na|7;
親切[しんせつ]|kind|na|7;太[ふと]る|gain weight|u|7;結婚[けっこん]する|get married|suru|7;始[はじ]める|start|ru|8;洗[あら]う|wash|u|8;言[い]う|say|u|8;
作[つく]る|make|u|8;切[き]る|cut|u|8;要[い]る|need|u*|8;料理[りょうり]する|cook|suru|8;掃除[そうじ]する|clean|suru|8;有名[ゆうめい]|famous|na|8;
上手[じょうず]|good at|na|8;下手[へた]|bad at|na|8;思[おも]う|think|u|8;捨[す]てる|throw away|ru|8;運転[うんてん]する|drive|suru|8;洗濯[せんたく]する|do laundry|suru|8;
覚[おぼ]える|memorize|ru|9;出[で]る|leave, attend|ru|9;終[お]わる|end|u|9;弾[ひ]く|play (an instrument)|u|9;若[わか]い|young|i|9;踊[おど]る|dance|u|9;
始[はじ]まる|begin|u*|9;決[き]める|decide|ru|10;眠[ねむ]い|sleepy|i|10;簡単[かんたん]|easy|na|10;泊[と]まる|stay (at a hotel)|u|10;練習[れんしゅう]する|practice|suru|10;
旅行[りょこう]する|travel|suru|10;遅[おそ]い|slow, late|i|10;冷[つめ]たい|cold (things)|i|10;暖[あたた]かい|warm|i|10;涼[すず]しい|cool (weather)|i|10;疲[つか]れる|get tired|ru*|11;
習[なら]う|learn|u|11;走[はし]る|run|u|11;登[のぼ]る|climb|u|11;留学[りゅうがく]する|study abroad|suru|11;飼[か]う|own (a pet)|u|11;歩[ある]く|walk|u|12;
払[はら]う|pay|u|12;悪[わる]い|bad|i|12;甘[あま]い|sweet|i|12;痛[いた]い|painful|i|12;心配[しんぱい]する|worry|suru|12;別[わか]れる|break up|ru|12;
広[ひろ]い|wide, spacious|i|12;狭[せま]い|narrow, cramped|i|12;頑張[がんば]る|do your best|u|13;泣[な]く|cry|u|13;辛[から]い|spicy|i|13;悲[かな]しい|sad|i|13;
厳[きび]しい|strict|i|13;近[ちか]い|close, near|i|13;送[おく]る|send|u|14;あげる|give|ru|14;似合[にあ]う|look good on|u*|14`;
const GRB=/([々㐀-鿿豈-﫿]+)\[([^\]]+)\]/g;
const gPlain=s=>s.replace(GRB,'$1'),gKana=s=>s.replace(GRB,'$2');
const gRuby=s=>esc(s).replace(GRB,(m,k,r)=>`<ruby>${k}<rt>${r}</rt></ruby>`);
const GW=GWORDS.split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const[f,m,t0,l0]=x.split('|'),st8=t0.endsWith('*'),t=t0.replace('*','');
  const k=gPlain(f),r=gKana(f);let kp='',rp='';const re=new RegExp(GRB.source,'g');let mm,last=0;
  while(mm=re.exec(f)){kp+=f.slice(last,mm.index)+mm[1];rp+=gKana(f.slice(last,mm.index))+mm[2];last=re.lastIndex}
  return{f,k,r,m,t,l:+l0||99,st:st8,kp,rp,v:!/^(i|ii|na)$/.test(t)}});

// Forms in the order Genki teaches them. p: v verbs, a adjectives. l: Genki lesson (99 = not a Genki form).
// ば first comes in lesson 18 (～ばよかったです); lesson 22 uses it again for "if".
const GFORMS=[
 {id:'masu',p:'v',l:3,n:'Polite'},{id:'masen',p:'v',l:3,n:'Polite negative'},
 {id:'mashita',p:'v',l:4,n:'Polite past'},{id:'masendeshita',p:'v',l:4,n:'Polite past negative'},
 {id:'mashou',p:'v',l:5,n:'Let\'s (polite)',x:1},
 {id:'ap',p:'a',l:5,n:'Polite'},{id:'an',p:'a',l:5,n:'Polite negative'},{id:'apa',p:'a',l:5,n:'Polite past'},{id:'apn',p:'a',l:5,n:'Polite past negative'},
 {id:'te',p:'v',l:6,n:'て-form'},{id:'ate',p:'a',l:7,n:'て-form'},
 {id:'nai',p:'v',l:8,n:'Short negative'},{id:'sd',p:'a',l:8,n:'Short (with だ)',na:1},{id:'sn',p:'a',l:8,n:'Short negative'},
 {id:'ta',p:'v',l:9,n:'Short past'},{id:'nakatta',p:'v',l:9,n:'Short past negative'},{id:'sp',p:'a',l:9,n:'Short past'},{id:'spn',p:'a',l:9,n:'Short past negative'},
 {id:'adv',p:'a',l:10,n:'Adverb (く, に)'},{id:'tai',p:'v',l:11,n:'Want to (たい)',x:1},
 {id:'pot',p:'v',l:13,n:'Potential (can)',x:1},{id:'vol',p:'v',l:15,n:'Volitional (let\'s)',x:1},{id:'tara',p:'v',l:17,n:'たら (if, when)'},
 {id:'ba',p:'v',l:18,n:'ば (if)'},{id:'pass',p:'v',l:21,n:'Passive',x:1},{id:'caus',p:'v',l:22,n:'Causative (make, let)',x:1},
 {id:'cpass',p:'v',l:23,n:'Causative-passive',x:1},{id:'imp',p:'v',l:99,n:'Command',x:1}];
const GFORM=Object.fromEntries(GFORMS.map(f=>[f.id,f]));
const GLESSONS=[3,4,5,6,7,8,9,10,11,12,13,15,17,18,21,22,23];

// The conjugation engine. Returns every accepted kana answer, the usual one first.
const GROW={'う':'わいうえお','く':'かきくけこ','ぐ':'がぎぐげご','す':'さしすせそ','つ':'たちつてと','ぬ':'なにぬねの','ぶ':'ばびぶべぼ','む':'まみむめも','る':'らりるれろ'};
const gSh=(r,i)=>r.slice(0,-1)+GROW[r.slice(-1)][i];
function gTe(w){const r=w.r,t=w.t,b=r.slice(0,-1),e=r.slice(-1);
  if(t==='ru')return b+'て';if(t==='suru')return r.slice(0,-2)+'して';if(t==='kuru')return r.slice(0,-2)+'きて';if(t==='iku')return b+'って';
  if('うつる'.includes(e))return b+'って';if('むぶぬ'.includes(e))return b+'んで';if(e==='く')return b+'いて';if(e==='ぐ')return b+'いで';return b+'して'}
function gStem(w){const r=w.r;if(w.t==='ru')return r.slice(0,-1);if(w.t==='suru')return r.slice(0,-2)+'し';if(w.t==='kuru')return r.slice(0,-2)+'き';return gSh(r,1)}
function gNai(w){const r=w.r,t=w.t;if(t==='ru')return r.slice(0,-1)+'ない';if(t==='suru')return r.slice(0,-2)+'しない';if(t==='kuru')return r.slice(0,-2)+'こない';if(t==='aru')return r.slice(0,-2)+'ない';return gSh(r,0)+'ない'}
function gConj(w,f){const r=w.r,t=w.t,b2=r.slice(0,-2);
  if(w.v){const s=gStem(w),ru=t==='ru',su=t==='suru',ku=t==='kuru',a=()=>gSh(r,0),te=gTe(w),ta=te.slice(0,-1)+(te.endsWith('で')?'だ':'た');
    switch(f){
     case'masu':return[s+'ます'];case'masen':return[s+'ません'];case'mashita':return[s+'ました'];case'masendeshita':return[s+'ませんでした'];case'mashou':return[s+'ましょう'];
     case'te':return[te];case'ta':return[ta];case'tara':return[ta+'ら'];case'nai':return[gNai(w)];case'nakatta':return[gNai(w).slice(0,-1)+'かった'];case'tai':return[s+'たい'];
     case'pot':return ru?[r.slice(0,-1)+'られる',r.slice(0,-1)+'れる']:su?[b2+'できる']:ku?[b2+'こられる',b2+'これる']:[gSh(r,3)+'る'];
     case'vol':return ru?[r.slice(0,-1)+'よう']:su?[b2+'しよう']:ku?[b2+'こよう']:[gSh(r,4)+'う'];
     case'ba':return ru?[r.slice(0,-1)+'れば']:su?[b2+'すれば']:ku?[b2+'くれば']:[gSh(r,3)+'ば'];
     case'pass':return ru?[r.slice(0,-1)+'られる']:su?[b2+'される']:ku?[b2+'こられる']:[a()+'れる'];
     case'caus':return ru?[r.slice(0,-1)+'させる']:su?[b2+'させる']:ku?[b2+'こさせる']:[a()+'せる'];
     case'cpass':return ru?[r.slice(0,-1)+'させられる']:su?[b2+'させられる']:ku?[b2+'こさせられる']:r.endsWith('す')?[a()+'せられる']:[a()+'せられる',a()+'される'];
     case'imp':return ru?[r.slice(0,-1)+'ろ']:su?[b2+'しろ',b2+'せよ']:ku?[b2+'こい']:[gSh(r,3)]}
    return null}
  const na=t==='na',s=t==='ii'?r.slice(0,-2)+'よ':r.slice(0,-1);
  if(na){const j=['じゃ','では'];switch(f){
    case'ap':return[r+'です'];case'an':return[r+'じゃないです',r+'じゃありません',r+'ではありません',r+'ではないです'];case'apa':return[r+'でした'];
    case'apn':return[r+'じゃなかったです',r+'じゃありませんでした',r+'ではありませんでした',r+'ではなかったです'];case'ate':return[r+'で'];case'sd':return[r+'だ'];
    case'sn':return j.map(x=>r+x+'ない');case'sp':return[r+'だった'];case'spn':return j.map(x=>r+x+'なかった');case'adv':return[r+'に']}return null}
  switch(f){case'ap':return[r+'です'];case'an':return[s+'くないです',s+'くありません'];case'apa':return[s+'かったです'];case'apn':return[s+'くなかったです',s+'くありませんでした'];
    case'ate':return[s+'くて'];case'sn':return[s+'くない'];case'sp':return[s+'かった'];case'spn':return[s+'くなかった'];case'adv':return[s+'く']}return null}
// Does this form apply to this word?
function gFits(w,f){const F=GFORM[f];if(!F)return false;if(F.p==='v'?!w.v:w.v)return false;if(F.na&&w.t!=='na')return false;
  if(F.x&&w.st)return false;if(w.t==='kuru'&&f==='imp')return false;if(w.k==='死ぬ'&&f==='imp')return false;return true}
// Kana answers, plus the same answers with the word's kanji.
function gKanjiOf(w,a){if(!w.kp)return a;if(w.t==='kuru'){const b=w.r.length-2;return w.k.slice(0,-1)+a.slice(b+1)}return a.startsWith(w.rp)?w.kp+a.slice(w.rp.length):a}
function gAnswers(w,f){const ks=gConj(w,f)||[];const out=new Set(ks);ks.forEach(a=>out.add(gKanjiOf(w,a)));return{main:ks[0],kanji:gKanjiOf(w,ks[0]),all:out}}

// The rule, in one line, for a word and form. This shows after every answer.
function gRule(w,f){const r=w.r,e=r.slice(-1),t=w.t,row=i=>GROW[e]?GROW[e][i]:'',A=row(0),I=row(1),E=row(3),O=row(4);
  const irr=t==='suru'?'する':t==='kuru'?'くる':'';
  const teU=()=>'うつる'.includes(e)?`${e} → って`:'むぶぬ'.includes(e)?`${e} → んで`:e==='く'?'く → いて':e==='ぐ'?'ぐ → いで':'す → して';
  const V={
   masu:{ru:'ru-verb: drop る, add ます.',u:`u-verb: ${e} → ${I}, then ます.`,suru:'Irregular: する → します.',kuru:'Irregular: くる → きます.'},
   te:{ru:'ru-verb: drop る, add て.',u:`u-verb: ${teU()}.`,iku:'行く is the one exception: 行って, not 行いて.',suru:'Irregular: する → して.',kuru:'Irregular: くる → きて.'},
   nai:{ru:'ru-verb: drop る, add ない.',u:e==='う'?'u-verb ending in う: う → わ, then ない.':`u-verb: ${e} → ${A}, then ない.`,aru:'ある is irregular: its negative is just ない.',suru:'Irregular: する → しない.',kuru:'Irregular: くる → こない.'},
   pot:{ru:'ru-verb: drop る, add られる.',u:`u-verb: ${e} → ${E}, then る.`,suru:'Irregular: する → できる.',kuru:'Irregular: くる → こられる.'},
   vol:{ru:'ru-verb: drop る, add よう.',u:`u-verb: ${e} → ${O}, then う.`,suru:'Irregular: する → しよう.',kuru:'Irregular: くる → こよう.'},
   ba:{ru:'ru-verb: drop る, add れば.',u:`u-verb: ${e} → ${E}, then ば.`,suru:'Irregular: する → すれば.',kuru:'Irregular: くる → くれば.',aru:'ある → あれば.'},
   pass:{ru:'ru-verb: drop る, add られる. Same as the potential.',u:`u-verb: ${e} → ${A}, then れる.`,suru:'Irregular: する → される.',kuru:'Irregular: くる → こられる.'},
   caus:{ru:'ru-verb: drop る, add させる.',u:`u-verb: ${e} → ${A}, then せる.`,suru:'Irregular: する → させる.',kuru:'Irregular: くる → こさせる.'},
   cpass:{ru:'ru-verb: drop る, add させられる.',u:e==='す'?`u-verb: す → さ, then せられる.`:`u-verb: ${e} → ${A}, then せられる. The short way, ${A}される, is right too.`,suru:'Irregular: する → させられる.',kuru:'Irregular: くる → こさせられる.'},
   imp:{ru:'ru-verb: drop る, add ろ.',u:`u-verb: ${e} → ${E}.`,suru:'Irregular: する → しろ.',kuru:'Irregular: くる → こい.'}};
  const pick=(o)=>o[t]||o[t==='iku'||t==='aru'?'u':t]||'';
  if(w.v){
    if(/^(masu|masen|mashita|masendeshita|mashou)$/.test(f)){const end={masu:'ます',masen:'ません',mashita:'ました',masendeshita:'ませんでした',mashou:'ましょう'}[f];return pick(V.masu).replace('ます',end)}
    if(f==='te')return pick(V.te);
    if(f==='ta'||f==='tara'){const x=f==='ta'?'Like the て-form, with た: ':'Short past + ら. Like the て-form, with たら: ';return t==='iku'?x+'行った'+(f==='tara'?'ら':'')+'.':x+gTe(w).replace(/て$/,'た').replace(/で$/,'だ')+(f==='tara'?'ら':'')+'.'}
    if(f==='nai')return pick(V.nai);
    if(f==='nakatta')return pick(V.nai).replace(/ない\.$/,'なかった.').replace('negative','past negative');
    if(f==='tai')return'Verb stem (the ます form without ます) + たい.';
    return pick(V[f])||''}
  const na=t==='na',ii=t==='ii';
  const endA={ap:'です',an:'くないです',apa:'かったです',apn:'くなかったです',ate:'くて',sn:'くない',sp:'かった',spn:'くなかった',adv:'く'}[f];
  const endN={ap:'です',an:'じゃないです',apa:'でした',apn:'じゃなかったです',ate:'で',sd:'だ',sn:'じゃない',sp:'だった',spn:'じゃなかった',adv:'に'}[f];
  if(na)return`な-adjective: add ${endN}.`+(r.endsWith('い')?` ${w.k} ends in い, but it's a な-adjective.`:'');
  if(ii)return f==='ap'?'いい stays いい here: いいです.':`いい changes to よ before this ending: よ${endA}.`;
  return f==='ap'?'い-adjective: add です.':`い-adjective: drop い, add ${endA}.`}

// Romaji to hiragana, for students without a Japanese keyboard yet.
const GRK=(()=>{const m={a:'あ',i:'い',u:'う',e:'え',o:'お'},v='aiueo';
  const rows={k:'かきくけこ',g:'がぎぐげご',s:'さしすせそ',z:'ざじずぜぞ',t:'たちつてと',d:'だぢづでど',n:'なにぬねの',h:'はひふへほ',b:'ばびぶべぼ',p:'ぱぴぷぺぽ',m:'まみむめも',r:'らりるれろ'};
  for(const c in rows)[...v].forEach((x,i)=>m[c+x]=rows[c][i]);
  Object.assign(m,{ya:'や',yu:'ゆ',yo:'よ',wa:'わ',wo:'を',shi:'し',chi:'ち',tsu:'つ',fu:'ふ',ji:'じ',si:'し',ti:'ち',tu:'つ',hu:'ふ',zi:'じ',di:'ぢ',du:'づ',
    nn:'ん',"n'":'ん',xtu:'っ',ltu:'っ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ','-':'ー',fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',
    je:'じぇ',she:'しぇ',che:'ちぇ'});
  const y={ky:'き',gy:'ぎ',sy:'し',zy:'じ',ty:'ち',dy:'ぢ',ny:'に',hy:'ひ',by:'び',py:'ぴ',my:'み',ry:'り',sh:'し',ch:'ち',j:'じ',jy:'じ',cy:'ち'};
  for(const c in y)[['a','ゃ'],['u','ゅ'],['o','ょ']].forEach(([x,s])=>{if(!m[c+x])m[c+x]=y[c]+s});
  return m})();
// Converts the romaji in s. Letters that could still become kana stay as they are, unless end is set.
function gToKana(s,end){s=s.normalize('NFKC').replace(/[‘’ʼ`]/g,"'").toLowerCase();let o='',i=0;
  while(i<s.length){const c=s[i];
    if(!/[a-z'\-]/.test(c)){o+=c;i++;continue}
    if(c==='n'&&s[i+1]==='n'){if(i+2>=s.length&&!end){o+=s.slice(i);break}o+='ん';i+=/[aiueoy]/.test(s[i+2]||'')?1:2;continue}
    if(c==='n'&&i+1<s.length&&!/[aiueoy']/.test(s[i+1])){o+='ん';i++;continue}
    if(c===s[i+1]&&/[bcdfghjkmpqrstvwxyz]/.test(c)){o+='っ';i++;continue}
    if(c==='t'&&s[i+1]==='c'){o+='っ';i++;continue}
    let hit=0;for(const L of[3,2,1]){const p=s.slice(i,i+L);if(p.length===L&&GRK[p]!==undefined){o+=GRK[p];i+=L;hit=1;break}}
    if(hit)continue;
    if(end){if(c==='n'){o+='ん';i++;continue}o+=s.slice(i);break}
    o+=s.slice(i);break}
  return o}

// ---------- State ----------
const GL=()=>{const L=st.gramL||(st.gramL={});L.c=L.c||{};L.g=L.g||{};L.cf=L.cf||{};return L};
const gCf=()=>Object.assign({up:3,forms:null,types:['ru','u','irr','i','na'],furi:true},GL().cf);
const gTypeOf=w=>/^(suru|kuru|iku|aru)$/.test(w.t)?'irr':w.t==='ii'?'i':w.t;
function gForms(){const c=gCf();return c.forms?c.forms.filter(f=>GFORM[f]):GFORMS.filter(f=>f.l<=c.up&&f.l<99).map(f=>f.id)}
function gPool(){const fs=gForms(),ty=new Set(gCf().types),out=[];
  const up=gCf().up;GW.forEach((w,wi)=>{if(w.l>up||!ty.has(gTypeOf(w)))return;fs.forEach(f=>{if(gFits(w,f))out.push([wi,f])})});return out}
const gDay=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
// Picks the next item. Each chosen form gets the same share, and within it, forms you missed and forms you haven't seen come up more.
let gS=null,gV={v:'home'};
function gNext(){const S=gS,pool=gPool();if(!pool.length)return null;
  const due=S.back.findIndex(b=>b.at<=S.n);if(due>=0){const b=S.back.splice(due,1)[0];if(GW[b.wi]&&b.wi!==S.lastW)return[b.wi,b.f];S.back.push(b)}
  const per={};pool.forEach(([,f])=>per[f]=(per[f]||0)+1);const L=GL(),today=gDay();
  const wt=pool.map(([wi,f])=>{if(wi===S.lastW)return 0;const c=L.c[GW[wi].k+'.'+f];let x=3;
    if(c){const[n,m,s,d]=c;x=s===0&&m?8:s===1?2:s===2?1:.4;if(s>=3&&today-d>=7)x=1}return x/per[f]});
  let sum=wt.reduce((a,b)=>a+b,0);if(!sum)return pool[0];let r=Math.random()*sum;
  for(let i=0;i<pool.length;i++){r-=wt[i];if(r<=0)return pool[i]}return pool[pool.length-1]}
function gRecord(w,f,ok){const L=GL(),k=w.k+'.'+f,c=L.c[k]||[0,0,0,0];c[0]++;if(!ok){c[1]++;c[2]=0}else c[2]++;c[3]=gDay();L.c[k]=c;
  const ks=Object.keys(L.c);if(ks.length>600){ks.sort((a,b)=>(L.c[b][2]-L.c[a][2])||(L.c[a][3]-L.c[b][3]));ks.slice(0,ks.length-600).forEach(x=>delete L.c[x])}}
// Practice time: up to a minute per answer counts, added to today's SRS and Grammar a whole minute at a time.
function gTime(ms){const L=GL(),m=Math.min(ms,60000)+(L.rem||0),mins=Math.floor(m/60000);L.rem=m-mins*60000;
  if(mins>0){ssLog(0,mins,{src:'Grammar'});refresh()}else save()}

// ---------- Drawing ----------
const gBody=()=>$('grBody');
function grDraw(){const p=$('p-grammar');if(!p||p.hidden)return;const v=gV.v;let h='';
  if(v==='home')h=gHome();else if(v==='conj')h=gConjView();else if(v==='forms')h=gFormsView();else if(v==='lessons')h=gLessonsView();else if(v==='drill')h=gDrillView();else if(v==='genki')h=gkListView();else if(v==='gk')h=gkLessonView(gV.l);else if(v==='gkm')h=gkMockView(gV.l);
  gBody().innerHTML=h;gBody().classList.toggle('grnofuri',!gCf().furi);
  if(v==='conj'){const i=$('grIn');if(i&&!gS.done)i.focus({preventScroll:true});else{const b=gBody().querySelector('[data-gc=next]');if(b)b.focus({preventScroll:true})}}}
const gPid=i=>'g'+i;
function gNextPoint(){const L=GL();return GDRILLS.findIndex((d,i)=>!L.g[gPid(i)])}
function gHome(){const c=gCf(),fs=gForms(),np=gNextPoint(),L=GL(),done=GDRILLS.filter((d,i)=>L.g[gPid(i)]).length;
  const P=np>=0?GDRILLS[np]:null;
  return gkHero()+`<section class="card grhero"><h2>Conjugation <span class="jp">活用</span></h2>
   <div class="knnext"><div><p class="mute small">Words and forms</p><h3>${c.forms?esc(fs.length+' forms you picked'):'Up to lesson '+c.up}</h3></div><button type="button" class="out" data-gg="conj">Start</button></div>
   <button type="button" class="knmore" data-gg="forms">Change lesson</button></section>
  <section class="card"><h2>Grammar drills <span class="jp">文型</span></h2>
   ${P?`<div class="knnext"><div><p class="mute small">Next · Lesson ${P.l}</p><h3>${gRuby(P.t)}</h3></div><button type="button" class="out" data-gp="${np}">Start</button></div>`
      :`<p class="small">You've done all ${GDRILLS.length}. Pick any to review.</p>`}
   <p class="mute small">${done} of ${GDRILLS.length} done</p>
   <button type="button" class="knmore" data-gg="lessons">All lessons</button></section>
  <p class="mute small grcredit">Practice time here counts toward SRS and Grammar.</p>`}
function gConjView(){const S=gS,w=GW[S.wi],F=GFORM[S.f],ans=S.ans,ty={ru:'ru-verb',u:'u-verb',iku:'u-verb',aru:'u-verb',suru:'irregular verb',kuru:'irregular verb',i:'い-adjective',ii:'い-adjective',na:'な-adjective'}[w.t];
  const res=S.done?`<div class="grres ${S.ok?'ok':'bad'}" aria-live="polite"><b>${S.ok?'Correct':'Not quite'}</b>
    ${S.ok&&S.typed!==ans.kanji&&S.typed!==ans.main?`<span class="mute small">Also written ${esc(ans.kanji)}</span>`:''}
    ${!S.ok?`<span class="grans" lang="ja">${esc(ans.kanji)}${ans.kanji!==ans.main?` <span class="mute">(${esc(ans.main)})</span>`:''}</span>`:''}
    ${S.ok&&S.ranuki?`<span class="mute small">Textbooks write ${esc(ans.kanji)}. Dropping ら is common in speech.</span>`:''}
    <span class="small">${esc(gRule(w,S.f))}</span></div>`:'';
  return`<div class="grtop"><span class="mute small">${S.right} right${S.row>1?` · ${S.row} in a row`:''}</span><button type="button" data-gc="stop">Stop</button></div>
   <section class="card grcard"><span class="grtype">${esc(ty)} · L${w.l}</span>
    <div class="grword" lang="ja">${gRuby(w.f)}</div><p class="mute small grmean">${esc(w.m)}</p>
    <p class="grform">${esc(F.n)}</p>
    <form id="grForm" autocomplete="off"><input id="grIn" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your answer" placeholder="Kana or romaji" ${S.done?'readonly':''} value="${esc(S.typed||'')}">
    <p id="grPrev" class="grprev" lang="ja" aria-hidden="true"></p>
    ${S.done?`<button type="button" class="prim knwide" data-gc="next">Next</button>`:`<button type="submit" class="prim knwide">Check</button>`}</form>
    ${res}</section>
   ${S.n<2&&!S.done?'<p class="mute small kncenter">Romaji turns into kana as you type, and ō or ā work too. Press Enter with nothing typed to see the answer.</p>':''}`}
function gFormsView(){const c=gCf(),on=new Set(gForms());
  const grp=(p,title)=>`<h3 class="grh">${title}</h3><div class="grforms">${GFORMS.filter(f=>f.p===p).map(f=>`<label class="chkrow"><input type="checkbox" data-gf="${f.id}" ${on.has(f.id)?'checked':''}><span>${esc(f.n)}${f.na?' <span class="mute">(な only)</span>':''}</span><em class="mute">${f.l<99?'L'+f.l:'Extra'}</em></label>`).join('')}</div>`;
  const tys=[['ru','ru-verbs'],['u','u-verbs'],['irr','する, くる, 行く, ある'],['i','い-adjectives'],['na','な-adjectives']];
  return`<div class="grtop"><b>Forms</b><button type="button" class="prim" data-gg="home">Done</button></div>
  <section class="card"><label class="grup">Up to Genki lesson <select id="grUp">${GLESSONS.map(n=>`<option value="${n}" ${!c.forms&&c.up===n?'selected':''}>${n}</option>`).join('')}${c.forms?'<option selected>Your own pick</option>':''}</select></label>
   <p class="mute small">This picks every word and form Genki has taught by that lesson. You can also tick forms one by one.</p>
   ${grp('v','Verbs')}${grp('a','Adjectives')}</section>
  <section class="card"><h3 class="grh">Words</h3>${tys.map(([k,n])=>`<label class="chkrow"><input type="checkbox" data-gt="${k}" ${c.types.includes(k)?'checked':''}><span>${esc(n)}</span></label>`).join('')}
   <label class="chkrow"><input type="checkbox" id="grFuri" ${c.furi?'checked':''}><span>Show furigana</span></label>
   <p class="mute small">${gPool().length} word and form pairs to practice.</p></section>`}
function gLessonsView(){const L=GL();const by={};GDRILLS.forEach((d,i)=>{(by[d.l]=by[d.l]||[]).push(i)});
  return`<div class="grtop"><b>Grammar drills</b><button type="button" data-gg="home">Back</button></div>
  ${Object.keys(by).map(l=>`<section class="card grles"><h3 class="grh">Lesson ${l}${+l>=13?' <span class="mute small">Genki II</span>':''}</h3>
   ${by[l].map(i=>{const g=L.g[gPid(i)];return`<button type="button" class="grpt" data-gp="${i}"><span>${gRuby(GDRILLS[i].t)}</span><em>${g?'✓':''}</em></button>`}).join('')}</section>`).join('')}`}
// One drill set: the note, then each item, then a short summary. Missed items come back at the end.
let gD=null;
function gStartPoint(i){const P=GDRILLS[i];const items=P.q.trim().split('\n').map(x=>{const[s,a,w,e]=x.split('|');return{s,a,w:w.split('/').map(y=>y.trim()),e}});
  gD={i,P,items,order:items.map((x,j)=>j).sort(()=>Math.random()-.5),k:-1,first:0,miss:new Set(),pick:null,ch:null,t:Date.now()};gV={v:'drill'};grDraw();scrollTo(0,0)}
function gDrillView(){const D=gD,P=D.P;
  if(D.k<0)return`<div class="grtop"><span class="mute small">Lesson ${P.l}</span><button type="button" data-gd="quit">Back</button></div>
   <section class="card"><h2 class="grpth">${gRuby(P.t)}</h2><p>${gRuby(P.n)}</p><button type="button" class="prim knwide" data-gd="go">Start</button>
   <p class="mute small kncenter">${D.items.length} sentences</p></section>`;
  if(D.k>=D.order.length){const n=D.items.length;return`<div class="grtop"><span class="mute small">Lesson ${P.l}</span></div>
   <section class="card kncenter"><h2>Done</h2><p>${D.first} of ${n} right the first time.</p>
   <div class="knbtns"><button type="button" class="prim" data-gd="next">${(D.back?gkNextIn(D):gNextPoint())>=0?'Next point':D.back?'Back to lesson':'Done'}</button><button type="button" data-gd="again">Again</button></div></section>`}
  const it=D.items[D.order[D.k]];if(!D.ch)D.ch=[it.a,...it.w].sort(()=>Math.random()-.5);
  const shown=D.pick!==null,sent=gRuby(it.s).replace('＿',shown?`<span class="grfill">${gRuby(it.a)}</span>`:'<span class="grblank">＿＿</span>');
  return`<div class="grtop"><span class="mute small">${Math.min(D.k+1,D.order.length)} of ${D.order.length}</span><button type="button" data-gd="quit">Stop</button></div>
   <section class="card grcard"><p class="grsent" lang="ja">${sent}</p><p class="mute small">${esc(it.e)}</p>
   <div class="grch">${D.ch.map((c,j)=>`<button type="button" data-gch="${j}" class="${shown?(c===it.a?'ok':j===D.pick?'bad':''):''}" ${shown?'disabled':''} lang="ja"><small>${j+1}</small><span>${gRuby(c)}</span></button>`).join('')}</div>
   ${shown?`<p class="small grnote">${gRuby(P.n)}</p><button type="button" class="prim knwide" data-gd="on">Next</button>`:''}</section>`}
function gChoose(j){const D=gD;if(!D||D.pick!==null||D.k<0||D.k>=D.order.length)return;const idx=D.order[D.k],it=D.items[idx];D.pick=j;
  const ok=D.ch[j]===it.a;if(ok&&!D.miss.has(idx))D.first++;if(!ok&&!D.miss.has(idx)){D.miss.add(idx);D.order.push(idx)}
  const n=Date.now();gTime(n-D.t);D.t=n;grDraw()}
function gOn(){const D=gD;D.k++;D.pick=null;D.ch=null;if(D.k>=D.order.length){const L=GL(),id=gPid(D.i),b=L.g[id];L.g[id]={d:key(today()),b:Math.max(b?b.b:0,D.first)};save()}grDraw();scrollTo(0,0)}

function gNewItem(){const S=gS,it=gNext();if(!it){gV={v:'forms'};banner('Pick at least one form and one kind of word.');grDraw();return}
  S.wi=it[0];S.f=it[1];S.lastW=it[0];S.ans=gAnswers(GW[S.wi],S.f);S.done=false;S.typed='';S.ok=false;S.ranuki=false;S.t=Date.now();grDraw()}
// Long-vowel marks in romaji (ō, ā, and ô and the like): ō can be おう or おお, ē can be えい or ええ, so each way is tried.
const GMAC={'ā':['aa'],'â':['aa'],'ī':['ii'],'î':['ii'],'ū':['uu'],'û':['uu'],'ē':['ei','ee'],'ê':['ei','ee'],'ō':['ou','oo'],'ô':['ou','oo']};
function gMacrons(s){let out=[''];for(const ch of s.toLowerCase()){const alt=GMAC[ch]||[ch];out=out.flatMap(a=>alt.map(b=>a+b)).slice(0,32)}return out}
function gCheck(){const S=gS;if(!S||S.done)return;const i=$('grIn'),raw=(i?i.value:'').normalize('NFC').replace(/[\s。．.、,]/g,'');
  const tries=gMacrons(raw).map(x=>gToKana(x,true));let v=tries.find(x=>S.ans.all.has(x))||tries[0]||'';
  const ok=!!v&&S.ans.all.has(v);const w=GW[S.wi];S.typed=v;S.ok=ok;S.done=true;
  S.ranuki=ok&&S.f==='pot'&&w.t==='ru'&&v.endsWith('れる')&&!v.endsWith('られる');
  S.n++;if(ok){S.right++;S.row++;const L=GL();if(S.row>(L.best||0))L.best=S.row}else{S.row=0;S.back.push({wi:S.wi,f:S.f,at:S.n+3+Math.floor(Math.random()*3)})}
  gRecord(w,S.f,ok);const n=Date.now();gTime(n-S.t);S.t=n;grDraw()}

// ---------- Events ----------
(()=>{const p=$('p-grammar');if(!p)return;
  const go=v=>{gV=v;grDraw();scrollTo(0,0)};
  p.addEventListener('click',e=>{const t=e.target;
    const g=t.closest('[data-gg]');if(g){const v=g.dataset.gg;if(v==='conj'){gS={n:0,right:0,row:0,back:[],lastW:-1};gV={v:'conj'};gNewItem();scrollTo(0,0);return}go({v});return}
    const gc=t.closest('[data-gc]');if(gc){const a=gc.dataset.gc;if(a==='stop'){if(gS&&!gS.done)gTime(Date.now()-gS.t);gS=null;go({v:'home'})}else if(a==='next')gNewItem();return}
    const gp=t.closest('[data-gp]');if(gp){gStartPoint(+gp.dataset.gp);return}
    const ch=t.closest('[data-gch]');if(ch){gChoose(+ch.dataset.gch);return}
    const gd=t.closest('[data-gd]');if(gd){const a=gd.dataset.gd;
      if(a==='go'){gD.k=0;gD.t=Date.now();grDraw()}else if(a==='on')gOn();else if(a==='quit'){const bk=gD.back;gD=null;go(bk||{v:'home'})}
      else if(a==='again')gStartPoint(gD.i);else if(a==='next'){const bk=gD.back,np=bk?gkNextIn(gD):gNextPoint();if(np>=0){gStartPoint(np);gD.back=bk}else{gD=null;go(bk||{v:'home'})}}}});
  p.addEventListener('submit',e=>{if(e.target.id==='grForm'){e.preventDefault();gCheck()}});
  // Phone keyboards build each word before they hand it over, so changing the box while they type can garble it.
  // Once a keyboard does that, the box keeps your letters and the kana show just under it. Check reads them as kana.
  let ime=false;const prev=i=>{const o=$('grPrev');if(o)o.textContent=ime&&/[a-zA-Z\uFF21-\uFF3A\uFF41-\uFF5A]/.test(i.value)?gToKana(i.value,true):''};
  p.addEventListener('compositionstart',e=>{if(e.target.id==='grIn')ime=true});
  p.addEventListener('compositionend',e=>{if(e.target.id==='grIn')prev(e.target)});
  p.addEventListener('input',e=>{const i=e.target;if(i.id!=='grIn')return;
    if(!ime&&!e.isComposing&&/[a-zA-Z'\uFF01-\uFF5E]/.test(i.value)){const v=gToKana(i.value,false);if(v!==i.value){i.value=v;i.setSelectionRange(v.length,v.length)}}
    prev(i)});
  p.addEventListener('change',e=>{const t=e.target,L=GL(),c=gCf();
    if(t.id==='grUp'){if(/^\d+$/.test(t.value)){L.cf=Object.assign(c,{up:+t.value,forms:null});save();grDraw()}return}
    if(t.dataset.gf){const s=new Set(gForms());t.checked?s.add(t.dataset.gf):s.delete(t.dataset.gf);L.cf=Object.assign(c,{forms:GFORMS.map(f=>f.id).filter(f=>s.has(f))});save();grDraw();return}
    if(t.dataset.gt){const s=new Set(c.types);t.checked?s.add(t.dataset.gt):s.delete(t.dataset.gt);L.cf=Object.assign(c,{types:[...s]});save();grDraw();return}
    if(t.id==='grFuri'){L.cf=Object.assign(c,{furi:t.checked});save();grDraw()}});
  document.addEventListener('keydown',e=>{if(p.hidden||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;
    if(gV.v==='conj'&&gS&&gS.done&&k==='Enter'){e.preventDefault();gNewItem();return}
    if(gV.v==='drill'&&gD&&gD.k>=0&&gD.k<gD.order.length){if(gD.pick===null&&/^[1-4]$/.test(k)&&gD.ch&&+k<=gD.ch.length){e.preventDefault();gChoose(+k-1)}
      else if(gD.pick!==null&&(k==='Enter'||k===' ')&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();gOn()}}})})();

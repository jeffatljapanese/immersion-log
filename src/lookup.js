// ---------- word lookup ----------
// Tap (or Shift + point, on a computer) at a word in the book reader, manga text, subtitle lines or anywhere marked .tslook,
// and a popup shows the dictionary entry, with a button to add the word as a review card.
// Dictionary: JMdict (EDRDG, Creative Commons Attribution-ShareAlike 4.0), built into dict/b/NNN.json by tools/jmdict.py.
// The app downloads only the pieces it needs and keeps them in this browser.
const DN=1024,DDB='tsumiage-dict',DVER='j1',DZONE='#rTxt,#mView .mblk,#ytSub,#srv .srvs,.tslook';
const dHira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const dKey=s=>{s=dHira(s);return s.length>=2?s.slice(0,2):s};
// FNV-1a over UTF-16 code units, the same rule as bucket() in tools/jmdict.py.
function dBucket(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h%DN}
let dDbP=null;const dMem=new Map(),dWait=new Map();
function dDb(){return dDbP||(dDbP=new Promise((ok,no)=>{const r=indexedDB.open(DDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))}
async function dIdb(mode,fn){const db=await dDb();return new Promise((ok,no)=>{const t=db.transaction('b',mode),q=fn(t.objectStore('b'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
function dIndex(list){const m=new Map();for(const e of list){const fs=new Set([...e[1].map(k=>k[0]),...e[2].map(r=>r[0])]);for(const f of fs){const k=dHira(f);let a=m.get(k);if(!a)m.set(k,a=[]);if(!a.includes(e))a.push(e)}}return m}
// One shard: from memory, then this browser's saved copy, then the site.
function dShard(i){if(dMem.has(i))return Promise.resolve(dMem.get(i));if(dWait.has(i))return dWait.get(i);
  const p=(async()=>{let list=null;try{const v=await dIdb('readonly',o=>o.get(i));if(v&&v.v===DVER)list=v.d}catch(e){}
    if(!list){const r=await fetch('dict/b/'+String(i).padStart(3,'0')+'.json');if(!r.ok)throw new Error('dict '+r.status);list=await r.json();dIdb('readwrite',o=>o.put({v:DVER,d:list},i)).catch(()=>{})}
    const m=dIndex(list);dMem.set(i,m);if(dMem.size>160)dMem.delete(dMem.keys().next().value);dWait.delete(i);return m})();
  p.catch(()=>dWait.delete(i));dWait.set(i,p);return p}
async function dGet(form){const m=await dShard(dBucket(dKey(form)));return m.get(dHira(form))||[]}
// Entries by JMdict id (a Jiten backup names its words this way): dict/seq.txt says which shard holds each id.
let dSeqP=null;
function dSeqIdx(){return dSeqP||(dSeqP=(async()=>{const r=await fetch('dict/seq.txt');if(!r.ok)throw new Error('seq '+r.status);const m=new Map();let p=0;
  for(const x of (await r.text()).split(',')){if(x.length<3)continue;p+=parseInt(x.slice(0,-2),36);m.set(p,parseInt(x.slice(-2),36))}return m})().catch(e=>{dSeqP=null;throw e}))}
async function dBySeq(ids){const ix=await dSeqIdx(),by=new Map(),out=new Map();for(const id of new Set(ids)){const b=ix.get(id);if(b==null)continue;let a=by.get(b);if(!a)by.set(b,a=new Set());a.add(id)}
  const bs=[...by.keys()];for(let i=0;i<bs.length;i+=8)await Promise.all(bs.slice(i,i+8).map(async b=>{const want=by.get(b),m=await dShard(b);
    for(const es of m.values())for(const e of es)if(want.has(e[0])&&!out.has(e[0]))out.set(e[0],e)}));return out}
// A Jiten word: its JMdict id and the index of the form (kanji forms first, then kana), as Jiten numbers them.
function dJitenForm(e,ri){const K=e[1].map(k=>k[0]),fs=[...K,...e[2].map(r=>r[0])],t=fs[ri]||fs[0];if(!t)return null;
  return{w:t,r:ri<K.length||!fs[ri]?dView({e,form:t}).r:t}}

// Romaji typed into the dictionary, as hiragana (Hepburn or the kunrei/wāpuro spellings). Null when it isn't romaji.
const DRO=(()=>{const m={},V='aiueo',K={'':'あいうえお',k:'かきくけこ',s:'さしすせそ',t:'たちつてと',n:'なにぬねの',h:'はひふへほ',m:'まみむめも',r:'らりるれろ',g:'がぎぐげご',z:'ざじずぜぞ',d:'だぢづでど',b:'ばびぶべぼ',p:'ぱぴぷぺぽ'};
  for(const c in K)for(let i=0;i<5;i++)m[c+V[i]]=K[c][i];for(let i=0;i<5;i++)m['l'+V[i]]=K.r[i];
  Object.assign(m,{ya:'や',yu:'ゆ',yo:'よ',wa:'わ',wo:'を',wi:'うぃ',we:'うぇ',shi:'し',chi:'ち',tsu:'つ',fu:'ふ',ji:'じ',si:'し',ti:'ち',tu:'つ',hu:'ふ',zi:'じ',di:'ぢ',du:'づ',dzu:'づ',
    fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',vu:'ゔ',va:'ゔぁ',vi:'ゔぃ',ve:'ゔぇ',vo:'ゔぉ',she:'しぇ',je:'じぇ',che:'ちぇ',tsa:'つぁ',thi:'てぃ',dhi:'でぃ',
    xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',xtsu:'っ',xtu:'っ',ltsu:'っ',ltu:'っ'});
  const Y={k:'き',s:'し',t:'ち',n:'に',h:'ひ',m:'み',r:'り',g:'ぎ',z:'じ',d:'ぢ',b:'び',p:'ぴ',sh:'し',ch:'ち',j:'じ',c:'ち'},S={a:'ゃ',u:'ゅ',o:'ょ'};
  for(const c in Y)for(const v in S)m[c+(c.length>1||c==='j'?'':'y')+v]=Y[c]+S[v];for(const v in S)m['jy'+v]=m['zy'+v]='じ'+S[v],m['cy'+v]='ち'+S[v],m['ly'+v]='り'+S[v];return m})();
function dRomaji(t){let s=String(t||'').trim().toLowerCase().normalize('NFC');if(!s||!/^[a-zāīūēôâîûêō' -]+$/.test(s)||!/[aiueoāīūēôâîûêō]/.test(s))return null;
  s=s.replace(/[āâ]/g,'aa').replace(/[īî]/g,'ii').replace(/[ūû]/g,'uu').replace(/[ēê]/g,'ee').replace(/[ōô]/g,'ou').replace(/\s+/g,'');let o='',i=0;
  while(i<s.length){const c=s[i],n=s[i+1];
    if(c==='-'){o+='ー';i++;continue}if(c==="'"){i++;continue}
    if(c==='n'&&n==="'"){o+='ん';i+=2;continue}
    if(c==='n'&&n==='n'){o+='ん';i+=/[aiueoy]/.test(s[i+2]||'')?1:2;continue}
    if(c==='n'&&(!n||!/[aiueoy]/.test(n))){o+='ん';i++;continue}
    if(c===n&&/[bcdfghjklmpqrstvwxyz]/.test(c)){o+='っ';i++;continue}
    if(c==='t'&&n==='c'){o+='っ';i++;continue}
    let hit='';for(const L of [4,3,2,1]){const k=s.slice(i,i+L);if(DRO[k]){hit=k;break}}
    if(!hit)return null;o+=DRO[hit];i+=hit.length}
  return o}

// Deinflection: turns a conjugated form back into dictionary forms, each with the word class it must have.
// Written for Tsumiage from the rules of Japanese conjugation. T = what the form is, so rules can chain (食べなかった → 食べない → 食べる).
const T={V1:1,V5:2,VK:4,VS:8,ADJ:16,TE:32,MASU:64,TERM:128,ALL:255};
const DR=(()=>{const R=[],add=(i,o,a,b,why)=>R.push([i,o,a,b,why]);
  // Godan endings: a-row (negative), i-row (stem), e-row, o-row, te, ta.
  const G={'う':['わ','い','え','お','って','った'],'く':['か','き','け','こ','いて','いた'],'ぐ':['が','ぎ','げ','ご','いで','いだ'],'す':['さ','し','せ','そ','して','した'],
    'つ':['た','ち','て','と','って','った'],'ぬ':['な','に','ね','の','んで','んだ'],'ぶ':['ば','び','べ','ぼ','んで','んだ'],'む':['ま','み','め','も','んで','んだ'],'る':['ら','り','れ','ろ','って','った']};
  const NEG=[['ない',T.ADJ,'negative'],['ず',T.TERM,'negative'],['ずに',T.TERM,'without'],['ぬ',T.TERM,'negative'],['ん',T.TERM,'negative'],['なきゃ',T.TERM,'must'],['なくちゃ',T.TERM,'must']],
    STEM=[['ます',T.MASU,'polite'],['たい',T.ADJ,'want to'],['ながら',T.TERM,'while'],['そう',T.TERM,'looks like'],['すぎる',T.V1,'too much'],['なさい',T.TERM,'command'],['かた',T.TERM,'way of']];
  for(const [end,[a,i,e,o,te,ta]] of Object.entries(G)){
    NEG.forEach(([x,t,w])=>add(a+x,end,t,T.V5,w));add(a+'れる',end,T.V1,T.V5,'passive');add(a+'せる',end,T.V1,T.V5,'causative');add(a+'せられる',end,T.V1,T.V5,'causative passive');
    if(end!=='す')add(a+'される',end,T.V1,T.V5,'causative passive');
    STEM.forEach(([x,t,w])=>add(i+x,end,t,T.V5,w));
    add(e+'る',end,T.V1,T.V5,'potential');add(e+'ば',end,T.TERM,T.V5,'if');add(e,end,T.TERM,T.V5,'command');add(o+'う',end,T.TERM,T.V5,"let's");
    add(te,end,T.TE,T.V5,'te');add(ta,end,T.TERM,T.V5,'past');add(i,end,T.TERM,T.V5,'stem')}
  // 行く is the one godan verb with って/った for く.
  for(const s of ['い','行','逝','往']){add(s+'って',s+'く',T.TE,T.V5,'te');add(s+'った',s+'く',T.TERM,T.V5,'past')}
  // Ichidan: drop る.
  NEG.forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  [['られる',T.V1,'passive / can'],['れる',T.V1,'can'],['させる',T.V1,'causative'],['させられる',T.V1,'causative passive']].forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  STEM.forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  // The bare stem (食べに行く, 読み始める). Tried only on the text itself, not on forms already undone.
  add('','る',T.TERM,T.V1,'stem');
  [['れば',T.TERM,'if'],['ろ',T.TERM,'command'],['よ',T.TERM,'command'],['よう',T.TERM,"let's"],['て',T.TE,'te'],['た',T.TERM,'past']].forEach(([x,t,w])=>add(x,'る',t,T.V1,w));
  // する and 来る.
  const irr=(base,t,forms)=>forms.forEach(([x,ty,w])=>add(x,base,ty,t,w));
  const suru=[['しない',T.ADJ,'negative'],['せず',T.TERM,'negative'],['せずに',T.TERM,'without'],['しなきゃ',T.TERM,'must'],['される',T.V1,'passive'],['させる',T.V1,'causative'],['させられる',T.V1,'causative passive'],
    ['して',T.TE,'te'],['した',T.TERM,'past'],['しよう',T.TERM,"let's"],['すれば',T.TERM,'if'],['しろ',T.TERM,'command'],['せよ',T.TERM,'command'],['せん',T.TERM,'negative'],...STEM.map(([x,t,w])=>['し'+x,t,w])];
  irr('する',T.VS,[...suru,['し',T.TERM,'stem']]);
  for(const [k,c,i] of [['く','こ','き'],['来','来','来']])irr(k+'る',T.VK,[[c+'ない',T.ADJ,'negative'],[c+'ず',T.TERM,'negative'],[c+'なきゃ',T.TERM,'must'],[c+'られる',T.V1,'passive / can'],[c+'れる',T.V1,'can'],[c+'させる',T.V1,'causative'],
    [i+'て',T.TE,'te'],[i+'た',T.TERM,'past'],[c+'よう',T.TERM,"let's"],[k+'れば',T.TERM,'if'],[c+'い',T.TERM,'command'],...STEM.map(([x,t,w])=>[i+x,t,w])]);
  // Honorific verbs whose stem ends in い.
  for(const s of ['くださ','なさ','いらっしゃ','おっしゃ','ござ','下さ','仰'])
    {add(s+'います',s+'る',T.MASU,T.V5,'polite');add(s+'い',s+'る',T.TERM,T.V5,'command')}
  // Polite ます forms.
  [['ました','past'],['ません','negative'],['ませんでした','past negative'],['ましょう',"let's"],['ませ','command']].forEach(([x,w])=>add(x,'ます',T.TERM,T.MASU,w));add('まして','ます',T.TE,T.MASU,'te');
  // After the past and te forms.
  add('たら','た',T.TERM,T.TERM,'if');add('だら','だ',T.TERM,T.TERM,'if');add('たり','た',T.TERM,T.TERM,'-tari');add('だり','だ',T.TERM,T.TERM,'-tari');
  add('ても','て',T.TERM,T.TE,'even if');add('でも','で',T.TERM,T.TE,'even if');add('ては','て',T.TERM,T.TE,'te wa');add('では','で',T.TERM,T.TE,'te wa');
  [['いる',T.V1,'-ing'],['る',T.V1,'-ing'],['おく',T.V5,'in advance'],['しまう',T.V5,'completely'],['ある',T.V5,'done'],['みる',T.V1,'try'],['いく',T.V5,'going'],['くる',T.VK,'coming'],
   ['くれる',T.V1,'for me'],['あげる',T.V1,'for someone'],['もらう',T.V5,'have done'],['ください',T.TERM,'please'],['ほしい',T.ADJ,'want done']].forEach(([x,t,w])=>{add('て'+x,'て',t,T.TE,w);add('で'+x,'で',t,T.TE,w)});
  [['ちゃう','て'],['じゃう','で'],['ちまう','て'],['じまう','で']].forEach(([x,y])=>add(x,y,T.V5,T.TE,'completely'));add('とく','て',T.V5,T.TE,'in advance');add('どく','で',T.V5,T.TE,'in advance');
  // い-adjectives.
  [['くない',T.ADJ,'negative'],['かった',T.TERM,'past'],['くて',T.TE,'te'],['ければ',T.TERM,'if'],['く',T.TERM,'adverb'],['さ',T.TERM,'-ness'],['そう',T.TERM,'looks'],
   ['すぎる',T.V1,'too'],['くありません',T.TERM,'negative'],['かろう',T.TERM,'probably'],['きゃ',T.TERM,'if']].forEach(([x,t,w])=>add(x,'い',t,T.ADJ,w));
  return R})();
// Rules grouped by the last character they match, in their original order, so each form checks only the rules that can apply.
const DRG=(()=>{const g=new Map(),e=DR.filter(r=>!r[0]);for(const r of DR){if(!r[0])continue;const k=r[0].slice(-1);if(!g.has(k))g.set(k,DR.filter(x=>!x[0]||x[0].slice(-1)===k))}return{g,e}})();
function dDeinflect(s){const out=[{w:s,t:T.ALL,r:[]}],seen=new Set([s+'|'+T.ALL]);
  for(let i=0;i<out.length&&out.length<400;i++){const c=out[i];if(c.r.length>=6)continue;
    for(const [inS,outS,a,b,why] of DRG.g.get(c.w.slice(-1))||DRG.e){if(!(c.t&a)||!c.w.endsWith(inS)||!inS&&i)continue;const w=c.w.slice(0,c.w.length-inS.length)+outS;
      if(!w||w===outS&&inS.length<2&&outS.length<2)continue;const k=w+'|'+b;if(seen.has(k))continue;seen.add(k);out.push({w,t:b,r:[why,...c.r]})}}
  return out}
const dPos=e=>new Set(e[3].flatMap(s=>s[0].split(',')));
function dFits(e,t){const p=dPos(e),has=f=>[...p].some(f);
  if(t&T.V1&&has(x=>x==='v1'||x==='v1-s'))return true;if(t&T.V5&&has(x=>/^v5/.test(x)))return true;if(t&T.VK&&p.has('vk'))return true;
  if(t&T.VS&&has(x=>x==='vs-i'||x==='vs-s'))return true;if(t&T.ADJ&&has(x=>x==='adj-i'||x==='adj-ix'))return true;return false}
const dJa=/[々-〇぀-ヿ㐀-鿿豈-﫿ｦ-ﾟー]/;
// All entries for text starting at its first character, longest match first.
// The forms to look up for text starting at its first character: for each length, longest first, the text and what its
// conjugations undo to. dLookup fetches them; the comprehension score (cover.js) fetches many at once and uses dJoin itself.
function dPrep(text,max){text=text.slice(0,max||14);const cut=text.search(/[^々-〇぀-ヿ㐀-鿿豈-﫿０-ｚー々〆ヶ0-9A-Za-z]/);if(cut>=0)text=text.slice(0,cut);
  if(!text||!dJa.test(text[0]))return null;const P=[];
  for(let L=text.length;L>=1;L--){const s=text.slice(0,L),cs=dDeinflect(s);
    // Noun + する: 勉強した → 勉強する → 勉強 (a noun that takes suru).
    cs.filter(c=>c.t===T.VS&&c.w.endsWith('する')&&c.w.length>2).forEach(c=>cs.push({w:c.w.slice(0,-2),t:-1,r:c.r,sv:1}));P.push([L,cs])}
  return P}
// got(form) gives the entries for one form. All matching entries, longest first.
function dJoin(P,got){const out=[],have=new Set();
  for(const [L,cs] of P)for(const c of cs){for(const e of got(c.w)||[]){if(c.t===-1?!dPos(e).has('vs'):c.r.length&&!dFits(e,c.t))continue;if(have.has(e[0]))continue;have.add(e[0]);out.push({e,form:c.w,len:L,why:c.r,sv:c.sv})}}
  if(!out.length)return null;
  const com=e=>e[1].some(k=>k[1])||e[2].some(r=>r[1]);
  out.sort((a,b)=>b.len-a.len||(com(b.e)-com(a.e))||a.why.length-b.why.length);return{len:out[0].len,items:out.slice(0,8),all:out}}
async function dLookup(text){const P=dPrep(text);if(!P)return null;const m=new Map();
  for(const [,cs] of P){const got=await Promise.all(cs.map(c=>dGet(c.w).catch(()=>[])));cs.forEach((c,i)=>m.set(c.w,got[i]))}
  return dJoin(P,w=>m.get(w))}
// What to show and save for one entry, given the spelling that matched.
function dView(it){const e=it.e,f=dHira(it.form),byK=e[1].find(k=>dHira(k[0])===f),uk=e[3].length&&e[3][0][1].split(',').includes('uk');
  let w=byK?byK[0]:null,reads=e[2].filter(r=>!r[3]&&(!w||!r[2]||r[2].includes(w))).map(r=>r[0]);
  if(!w){const r=e[2].find(x=>dHira(x[0])===f)||e[2][0];reads=[r[0]];w=uk||!e[1].length?it.form:(e[1].find(k=>!r[2]||r[2].includes(k[0]))||e[1][0])[0]}
  const ok=s=>(!s[3]||s[3].includes(w)||!byK&&!e[1].length)&&(!s[4]||s[4].includes(reads[0]));
  const senses=e[3].filter(ok);return{w,r:reads[0]||w,reads,senses:senses.length?senses:e[3],alt:[...e[1].map(k=>k[0]),...e[2].map(r=>r[0])].filter(x=>x!==w&&x!==reads[0]).slice(0,4),com:e[1].some(k=>k[1])||e[2].some(r=>r[1]),seq:e[0]}}
const DPOS={n:'noun',v1:'ru-verb',vk:'kuru verb','vs':'suru noun','vs-i':'suru verb','vs-s':'suru verb','adj-i':'i-adjective','adj-ix':'i-adjective','adj-na':'na-adjective','adj-no':'no-adjective',
  'adj-pn':'pre-noun','adj-t':'taru adjective','adj-f':'prenominal',adv:'adverb','adv-to':'adverb (to)',exp:'expression',int:'interjection',prt:'particle',conj:'conjunction',pn:'pronoun',ctr:'counter',
  pref:'prefix',suf:'suffix','n-suf':'suffix','n-pref':'prefix',num:'number',cop:'copula','aux-v':'auxiliary verb','aux-adj':'auxiliary adjective',aux:'auxiliary',vt:'transitive',vi:'intransitive'};
const DMISC={uk:'usually kana',col:'colloquial',sl:'slang','net-sl':'internet slang','m-sl':'manga slang',hon:'honorific',hum:'humble',pol:'polite',arch:'archaic',obs:'obsolete',obsc:'obscure',
  abbr:'abbreviation',id:'idiom',yoji:'four-kanji idiom',proverb:'proverb','on-mim':'onomatopoeia',vulg:'vulgar',derog:'derogatory',fem:'feminine',male:'masculine',chn:'children',joc:'joking',form:'formal',dated:'dated',rare:'rare',poet:'poetic',fam:'familiar'};
const dPosTxt=p=>[...new Set(p.split(',').map(x=>/^v5/.test(x)?'u-verb':DPOS[x]).filter(Boolean))].join(', ');
const dMeaning=v=>v.senses.slice(0,3).map((s,i)=>(v.senses.length>1?(i+1)+'. ':'')+s[2]).join(' ');

// Text from the tapped character onward, skipping furigana, as a list of [node, offset] so the word can be marked.
function dPoint(x,y){let n,o;if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(!p)return null;n=p.offsetNode;o=p.offset}
  else if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);if(!r)return null;n=r.startContainer;o=r.startOffset}else return null;
  if(!n||n.nodeType!==3||n.parentElement.closest('rt,rp'))return null;
  // The caret lands between characters; use the character under the pointer.
  if(o>=n.nodeValue.length)o=n.nodeValue.length-1;if(o<0)return null;
  try{const r=document.createRange();r.setStart(n,o);r.setEnd(n,o+1);const b=r.getBoundingClientRect();if(b.width&&!(x>=b.left-2&&x<=b.right+2&&y>=b.top-2&&y<=b.bottom+2)){if(o>0){r.setStart(n,o-1);r.setEnd(n,o);const c=r.getBoundingClientRect();if(x>=c.left-2&&x<=c.right+2&&y>=c.top-2&&y<=c.bottom+2)o--;else return null}else return null}}catch(e){}
  const zone=n.parentElement.closest(DZONE);if(!zone)return null;const blk=n.parentElement.closest(zone.id==='rTxt'?'p,div,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,figcaption':'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,.mblk,.ytsub,.srvs,.tslook')||zone;
  const map=[];let full='',i0=-1;const w=document.createTreeWalker(blk,NodeFilter.SHOW_TEXT,{acceptNode:t=>t.parentElement.closest('rt,rp')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  while(w.nextNode()){const t=w.currentNode;if(t===n)i0=full.length+o;for(let i=0;i<t.nodeValue.length;i++){map.push([t,i]);full+=t.nodeValue[i]}}
  return i0<0?null:dCut({full,all:map,blk},i0)}
// The same spot, starting from character i of its block instead.
const dCut=(P,i)=>Object.assign({},P,{i,txt:P.full.slice(i,i+80),map:P.all.slice(i,i+80),before:P.full.slice(0,i)});
// The word around the tapped character, from the same split the word colors use, so a tap anywhere in a word finds the whole word.
async function dWord(p){try{for(const [at,s] of mnSentences(p.full)){if(p.i<at||p.i>=at+s.length)continue;
  for(const [q,len,it] of await mnTok(s))if(p.i>=at+q&&p.i<at+q+len)return{i:at+q,len,it};return null}}catch(e){}return null}
// Put the word that the split found first, with its own length.
function dPrefer(res,w){if(!res||!w)return res;const all=res.all||res.items,top=all.find(it=>it.e[0]===w.it.e[0]&&it.len===w.len)||w.it;
  return Object.assign({},res,{len:w.len,items:[top,...res.items.filter(it=>it.e[0]!==top.e[0])].slice(0,8)})}
// The sentence the word sits in, for its card.
function dSentence(p,len){const b=p.before,a=p.txt,s=b.search(/[^。！？!?\n」』]*$/),head=b.slice(s<0?0:s).replace(/^[\s「『（(]+/,'');
  const m=a.slice(len).match(/^[^。！？!?\n]*[。！？!?]?[」』]?/),tail=m?m[0]:'';return(head+a.slice(0,len)+tail).replace(/\s+/g,' ').trim().slice(0,200)}
let dPop=null,dLast=null;
function dMark(p,len){try{if(window.CSS&&CSS.highlights&&window.Highlight){const r=document.createRange(),e=p.map[Math.min(len,p.map.length)-1];r.setStart(p.map[0][0],p.map[0][1]);r.setEnd(e[0],e[1]+1);CSS.highlights.set('tslook',new Highlight(r))}}catch(e){}}
function dClose(){if(dPop){dPop.remove();dPop=null}try{CSS.highlights&&CSS.highlights.delete('tslook')}catch(e){}}
// Device voices read a word's hiragana reading like a sentence, so a は, へ or を in it can come out as the particle (はくい as "wakui").
// A kana-only word with one of those is spoken in katakana, which voices read sound by sound. Set phrases ending in particle は (こんにちは, では) keep "wa".
function dSpeak(t){t=String(t||'').trim();if(!/^[ぁ-ゖァ-ヺー]+$/.test(t)||!/[はへを]/.test(t))return t;
  const wa=/(にち|ばん|で|と|に|て)は$/.test(t),k=t.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));return wa?k.slice(0,-1)+'ワ':k}
// VOICEVOX recordings (VOICEVOX:四国めたん): one mp3 per kana reading in audio/v, made by tools/voicevox_make.py.
// audio/v.txt lists the readings that have one. A word with no recording uses the device's Japanese voice.
let vvSet=null,vvP=null,vvA=null;
function vvLoad(){return vvP||(vvP=fetch('audio/v.txt').then(r=>r.ok?r.text():'').then(t=>vvSet=new Set(t.split('\n').filter(Boolean))).catch(()=>{vvP=null;return null}))}
const vvKey=t=>dHira(String(t||'').trim()),vvUrl=k=>'audio/v/'+encodeURIComponent(k)+'.mp3';
// Is there a recording for this reading? (Kana only, hiragana or katakana.)
const vvHas=t=>{const k=vvKey(t);return !!(vvSet&&/^[ぁ-ゖゔー]+$/.test(k)&&vvSet.has(k))};
// Plays the recording, or calls fall() when there is none or it can't play. Returns the Audio element when it plays.
function vvPlay(t,fall){if(!vvHas(t)){fall&&fall();return null}try{if(vvA)vvA.pause();try{speechSynthesis.cancel()}catch(e){}
  const a=vvA=new Audio(vvUrl(vvKey(t)));const p=a.play();if(p&&p.then)p.then(()=>{if(/dbg/.test(location.hash))banner('VOICEVOX playing '+vvKey(t))});if(p&&p.catch)p.catch(e=>{if(/dbg/.test(location.hash))banner('mp3 failed '+e);if(vvA===a)fall&&fall()});return a}catch(e){fall&&fall();return null}}
function dDevSay(t){if(/dbg/.test(location.hash))setTimeout(()=>banner('DEVICE voice '+t),50);try{if(!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(dSpeak(t));u.lang='ja-JP';u.rate=.9;const v=typeof kBestVoice==='function'&&kBestVoice();if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
// Waits for the list of recordings when it hasn't loaded yet, so an early tap still gets the VOICEVOX recording.
const dSay=t=>{if(/dbg/.test(location.hash))banner('say '+t+' list='+(vvSet?vvSet.size:'none'));const go=()=>vvPlay(t,()=>dDevSay(t));if(vvSet)go();else{const p=vvLoad();p?p.then(go):dDevSay(t)}};
setTimeout(vvLoad,1500);
function dSrc(){try{if(rd)return rd.meta.title||rd.meta.name;if(mg)return mg.meta.title||mg.meta.name;if(yt)return yt.title||'YouTube';if(sc)return sc.title}catch(e){}return ''}
// The popup itself, dShow, is in words.js.
function dOn(){try{return localStorage.getItem(STORE+'-look')!=='0'}catch(e){return true}}
async function dAt(x,y,ev){let p=dPoint(x,y);if(!p||!dJa.test(p.txt[0]||''))return false;const w=await dWord(p);if(w&&w.i!==p.i)p=dCut(p,w.i);const key0=p.map[0];if(dLast&&dLast.n===key0[0]&&dLast.o===key0[1]&&dPop)return true;
  dLast={n:key0[0],o:key0[1]};let res=null;try{res=await dLookup(p.txt)}catch(e){banner("The dictionary couldn't load. Check your connection and try again.",true);return true}
  if(!res){dClose();return true}res=dPrefer(res,w);dMark(p,res.len);
  // A lookup on the YouTube line pauses the video. yt.lp remembers that the lookup (or pointing at the line) paused it, so
  // moving the mouse off the line and popup plays it again (immersion.js, ytOut).
  const ys=yt&&yt.p&&p.blk.closest('#ytSub');if(ys){try{yt.lp=yt.lp||yt.hp||!ytPaused();yt.p.pauseVideo();yt.hp=false}catch(e){}}
  if(sc&&p.blk.closest('#scSub'))scPause();
  dShow(res,{x,y,sentence:dSentence(p,res.len),src:dSrc(),f:p.txt.slice(0,res.len)});if(ys)ytPopWatch();return true}
// Taps: capture first, so the manga reader's page turn doesn't also happen. A tap off a word closes the popup.
document.addEventListener('click',e=>{if(dPop&&!dPop.contains(e.target)&&!(e.detail&&downAt&&dPop.contains(downAt))){const z=e.target.closest&&e.target.closest(DZONE);dClose();dLast=null;if((!z||!dOn())&&!(e.target.closest&&e.target.closest('#srv .srvbar,#srv .srvf,.lscrim'))){e.stopPropagation();e.preventDefault();return}}
  if(!dOn()||e.button!==0||!e.target.closest||!e.target.closest(DZONE)||(getSelection()+'').length)return;
  const p=dPoint(e.clientX,e.clientY);if(!p||!dJa.test(p.txt[0]||''))return;e.stopPropagation();e.preventDefault();dAt(e.clientX,e.clientY,e)},true);
// On a computer, holding Shift while pointing looks words up without clicking.
let dHov=0;document.addEventListener('mousemove',e=>{if(!e.shiftKey||!dOn()||!e.target.closest||!e.target.closest(DZONE))return;const now=Date.now();if(now-dHov<120)return;dHov=now;dAt(e.clientX,e.clientY,e)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dPop){dClose();e.stopPropagation()}},true);

// Built by extension/build.py from src/lookup.js. Do not edit by hand.
// Dictionary: JMdict (EDRDG), Creative Commons Attribution-ShareAlike 4.0.
const dHira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const dKey=s=>{s=dHira(s);return s.length>=2?s.slice(0,2):s};
// FNV-1a over UTF-16 code units, the same rule as bucket() in tools/jmdict.py.
function dBucket(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h%DN}
function dIndex(list){const m=new Map();for(const e of list){const fs=new Set([...e[1].map(k=>k[0]),...e[2].map(r=>r[0])]);for(const f of fs){const k=dHira(f);let a=m.get(k);if(!a)m.set(k,a=[]);if(!a.includes(e))a.push(e)}}return m}

// Dictionary pieces come from the Tsumiage site through the extension's background worker, which keeps a copy.
const DN=1024;const dMem=new Map(),dWait=new Map();
function dShard(i){if(dMem.has(i))return Promise.resolve(dMem.get(i));if(dWait.has(i))return dWait.get(i);
  const p=chrome.runtime.sendMessage({k:'shard',i}).then(r=>{if(!r||!r.list)throw new Error(r&&r.error||'dict');const m=dIndex(r.list);dMem.set(i,m);if(dMem.size>160)dMem.delete(dMem.keys().next().value);dWait.delete(i);return m});
  p.catch(()=>dWait.delete(i));dWait.set(i,p);return p}
async function dGet(form){const m=await dShard(dBucket(dKey(form)));return m.get(dHira(form))||[]}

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


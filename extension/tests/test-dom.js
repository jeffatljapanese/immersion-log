// Fallback: Netflix's player can't be read, so the extension mirrors the subtitles Netflix draws on screen.
// Also: an English track leaves Netflix alone, and picture subtitles give a note.
const fs=require('fs'),{JSDOM}=require('jsdom');require('fake-indexeddb/auto');
const path0=require('path'),EXT=path0.resolve(__dirname,'..'),REPO=path0.resolve(__dirname,'../..');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const store={};const storage={local:{get:async k=>({[k]:store[k]}),set:async o=>Object.assign(store,o)},onChanged:{addListener(){}}};
let bgHandler=null;require('vm').runInNewContext(fs.readFileSync(EXT+'/background.js','utf8'),{chrome:{runtime:{id:'ext',onMessage:{addListener:f=>bgHandler=f}},storage},indexedDB,
  fetch:async u=>{const m=String(u).match(/dict\/b\/(\d+)\.json$/);return m?{ok:true,json:async()=>JSON.parse(fs.readFileSync(REPO+'/dict/b/'+m[1]+'.json','utf8'))}:{ok:false}},URL,JSON,Promise,console,setTimeout,Date,Math,Object,Array,String,Number,Error,Map,Set,WeakSet});
const send=m=>new Promise(res=>{const r=bgHandler(m,{id:'ext'},res);if(r!==true)res(undefined)});
function page(netflix){
  const dom=new JSDOM(`<!doctype html><html><head></head><body><video></video><div class="player-timedtext"><div class="player-timedtext-text-container"><span style="font-size:12px">きょう</span></div><div class="player-timedtext-text-container"><span style="font-size:30px">今日は</span><br><span style="font-size:30px">寒いね</span></div></div></body></html>`,{url:'https://www.netflix.com/watch/1',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window;w.chrome={runtime:{id:'ext',sendMessage:send},storage};w.SpeechSynthesisUtterance=function(){};w.speechSynthesis={cancel(){},speak(){}};
  if(netflix)w.netflix=netflix;let SR=null;const as=w.Element.prototype.attachShadow;w.Element.prototype.attachShadow=function(o){return SR=as.call(this,o)};
  w.eval(fs.readFileSync(EXT+'/page.js','utf8'));w.eval(fs.readFileSync(EXT+'/dict.js','utf8')+'\n'+fs.readFileSync(EXT+'/netflix.js','utf8'));return{w,sr:()=>SR};
}
const nf=sub=>({appContext:{state:{playerApp:{getAPI:()=>({videoPlayer:{getAllPlayerSessionIds:()=>['s'],getVideoPlayerBySessionId:()=>({getMovieId:()=>1,getCurrentTime:()=>0,getAudioTrack:()=>({bcp47:'en'}),getTimedTextTrack:()=>sub})}}),getState:()=>({})}}}});
(async()=>{
  // 1. No Netflix player to read.
  let P=page(null);await sleep(10500);
  let lines=[...P.sr().querySelectorAll('.box .ln')].map(l=>l.textContent);console.log('  mirrored:',JSON.stringify(lines));
  ok(JSON.stringify(lines)==='["今日は","寒いね"]','screen subtitles are mirrored, furigana left out');
  ok(P.w.document.head.textContent.includes('player-timedtext'),"Netflix's own copy is hidden");
  const sp=[...P.sr().querySelectorAll('.box .c')].find(x=>x.textContent==='寒');sp.dispatchEvent(new P.w.MouseEvent('click',{bubbles:true,composed:true,button:0}));await sleep(1500);
  console.log('  lookup:',P.sr().querySelector('.pop .w').textContent);ok(P.sr().querySelector('.pop .w').textContent==='寒い','tapping 寒 looks up 寒い');
  P.w.close();
  // 2. English subtitles: nothing changes.
  P=page(nf({trackId:'E',bcp47:'en',displayName:'English'}));await sleep(2500);
  ok(P.sr().querySelector('.box').hidden&&!P.w.document.head.textContent.includes('player-timedtext'),'English subtitles are left alone');P.w.close();
  // 3. Picture subtitles.
  P=page(nf({trackId:'J',bcp47:'ja',displayName:'日本語',isImageBased:true}));await sleep(2500);
  console.log('  note:',P.sr().querySelector('.pill').textContent);ok(/pictures/.test(P.sr().querySelector('.pill').textContent),'picture subtitles get a note');
  process.exit();
})().catch(e=>{console.error(e);process.exit(1)});

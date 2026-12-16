// Watch time on YouTube, Twitch and Crunchyroll (watch.js and ytpage.js in mock pages), the background worker's
// sessions, and the hand-over to the app: Japanese video counts, other languages don't, an unknown channel is asked
// about once, muted video and ads don't count, and a tab behind others counts as background listening.
const fs=require('fs'),{JSDOM,VirtualConsole}=require('jsdom');require('fake-indexeddb/auto');
const path0=require('path'),EXT=path0.resolve(__dirname,'..'),REPO=path0.resolve(__dirname,'../..');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const store={};const listeners=[];
const storage={local:{get:async k=>{const o={};for(const x of[].concat(k))o[x]=store[x]&&JSON.parse(JSON.stringify(store[x]));return o},set:async o=>{for(const[k,v]of Object.entries(o)){store[k]=JSON.parse(JSON.stringify(v));listeners.forEach(f=>f({[k]:{newValue:v}},'local'))}}},onChanged:{addListener:f=>listeners.push(f)}};
let pageMsg=[];let bgHandler=null;
const bgCtx={chrome:{runtime:{id:'ext',onMessage:{addListener:f=>bgHandler=f}},storage,tabs:{sendMessage:async(id,m)=>{pageMsg.forEach(f=>f(m))},onRemoved:{addListener(){}}}},indexedDB,fetch:async()=>({ok:false}),URL,JSON,Promise,console,setTimeout,Date,Math,Object,Array,String,Number,Error,Map,Set,WeakSet};
require('vm').runInNewContext(fs.readFileSync(EXT+'/background.js','utf8'),bgCtx);
const send=(m,sender)=>new Promise(res=>{const r=bgHandler(m,Object.assign({id:'ext',tab:{id:1},frameId:0},sender||{}),res);if(r!==true)res(undefined)});
function page(url,html,setup){
  pageMsg=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('  page error:',e.message.slice(0,200)));
  const dom=new JSDOM(`<!doctype html><html><head><title>Test</title></head><body>${html}</body></html>`,{url,runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc});
  const w=dom.window;w.postMessage=(data)=>setTimeout(()=>w.dispatchEvent(new w.MessageEvent('message',{data,origin:w.location.origin,source:w})),0);w.chrome={runtime:{id:'ext',sendMessage:m=>send(m),onMessage:{addListener:f=>pageMsg.push(f)}},storage};
  const v=w.document.querySelector('video');const S={paused:false,muted:false,volume:1,readyState:4,ended:false};
  if(v)for(const k of Object.keys(S))Object.defineProperty(v,k,{get:()=>S[k],set:x=>S[k]=x,configurable:true});
  let hidden=false;Object.defineProperty(w.document,'hidden',{get:()=>hidden,configurable:true});
  if(setup)setup(w);
  return{w,v,S,hide:h=>{hidden=h;w.document.dispatchEvent(new w.Event('visibilitychange'))},flush:()=>w.document.dispatchEvent(new w.Event('visibilitychange'))};
}
const ytPlayer=(w,o)=>{const p=w.document.getElementById('movie_player');p.getPlayerResponse=()=>({videoDetails:{videoId:'v1',channelId:o.ch,author:o.name,title:'動画'},captions:o.asr?{playerCaptionsTracklistRenderer:{captionTracks:[{kind:'asr',languageCode:o.asr}]}}:undefined})};
const run=(P,files)=>files.forEach(f=>P.w.eval(fs.readFileSync(EXT+'/'+f,'utf8')));
const secs=()=>Object.values(store.q&&store.q.s||{}).reduce((a,b)=>a+b.sec,0);
(async()=>{
  // 1. YouTube with Japanese automatic captions: counts, as focused listening, under the channel's name.
  let P=page('https://www.youtube.com/watch?v=v1','<div id="movie_player" class="html5-video-player"><video></video></div>',w=>ytPlayer(w,{ch:'UC1',name:'ゆる言語学ラジオ',asr:'ja'}));
  run(P,['ytpage.js','watch.js']);await sleep(4300);P.flush();await sleep(300);
  let ps=Object.values(store.q.s);console.log('  sessions:',JSON.stringify(ps.map(p=>[p.src,p.t,p.sec,p.bg])));
  ok(ps.length===1&&ps[0].src==='YouTube'&&ps[0].t==='ゆる言語学ラジオ'&&ps[0].sec>=3&&ps[0].bg===0&&ps[0].start>0,'a Japanese YouTube video counts under its channel, in front');
  // 2. Muted, then an ad: nothing counts.
  let before=secs();P.S.muted=true;await sleep(2200);P.S.muted=false;P.w.document.getElementById('movie_player').classList.add('ad-showing');await sleep(2200);P.flush();await sleep(300);
  ok(secs()===before,'muted video and ads are not counted');P.w.document.getElementById('movie_player').classList.remove('ad-showing');
  // 3. Paused: nothing counts.
  P.S.paused=true;await sleep(2200);P.flush();await sleep(300);ok(secs()===before,'paused video is not counted');P.S.paused=false;
  // 4. The tab goes behind others: a new session, marked background.
  P.hide(true);await sleep(3300);P.flush();await sleep(300);ps=Object.values(store.q.s);
  ok(ps.length===2&&ps.some(p=>p.bg===1&&p.sec>=2),'a tab behind others is a separate background session');P.w.close();
  // 5. YouTube with English automatic captions: not counted, and nobody is asked.
  before=secs();P=page('https://www.youtube.com/watch?v=v2','<div id="movie_player" class="html5-video-player"><video></video></div>',w=>ytPlayer(w,{ch:'UC2',name:'English Channel',asr:'en'}));
  run(P,['ytpage.js','watch.js']);await sleep(3300);P.flush();await sleep(300);
  ok(secs()===before&&!Object.keys(store.q.p).length,'an English video is not counted');P.w.close();
  // 6. Twitch with no language tag: held, and the page asks once.
  P=page('https://www.twitch.tv/somestreamer','<h1>SomeStreamer</h1><video></video>');run(P,['watch.js']);await sleep(3300);P.flush();await sleep(400);
  const held=store.q.p['Twitch|somestreamer'];console.log('  held:',JSON.stringify(held&&held.map(p=>p.sec)));
  const box=[...P.w.document.body.children].find(e=>e.shadowRoot);const q=box&&box.shadowRoot.querySelector('b');console.log('  asks:',q&&q.textContent);
  ok(held&&held[0].sec>=2&&secs()===before,'time on an unknown channel waits');ok(q&&q.textContent==='Is somestreamer in Japanese?','the page asks whether the channel is in Japanese');
  box.shadowRoot.querySelector('[data-a="1"]').dispatchEvent(new P.w.MouseEvent('click',{bubbles:true,composed:true}));await sleep(400);
  ok(!store.q.p['Twitch|somestreamer']&&secs()>before&&store.ans['Twitch|somestreamer'].ja===1,'Yes moves the held time in and remembers the channel');
  before=secs();await sleep(2300);P.flush();await sleep(300);ok(secs()>before,'after Yes, that channel counts right away');P.w.close();
  // 7. Twitch tagged 日本語: counts with no question.
  P=page('https://www.twitch.tv/jpstreamer','<a href="/directory/all/tags/日本語">日本語</a><video></video>');run(P,['watch.js']);before=secs();await sleep(2300);P.flush();await sleep(300);
  ok(secs()>before&&!store.q.p['Twitch|jpstreamer'],'a Twitch stream tagged 日本語 counts');P.w.close();
  // 8. Crunchyroll: the player is in a frame; the page around it names the series.
  P=page('https://www.crunchyroll.com/watch/E1/ep','<a class="show-title-link" href="/series/G1/frieren"><h4>Frieren</h4></a>');P.w.eval(fs.readFileSync(EXT+'/watch.js','utf8'));await sleep(1300);
  const F=page('https://static.crunchyroll.com/vilos-v2/web/vilos/player.html','<video></video>');F.w.chrome.runtime.sendMessage=m=>send(m,{frameId:5});
  // The frame's question goes to the page around it.
  const pageListeners=[];P.w.chrome.runtime.onMessage.addListener=f=>pageListeners.push(f);
  F.w.eval(fs.readFileSync(EXT+'/watch.js','utf8'));await sleep(2300);F.flush();await sleep(300);
  console.log('  held:',JSON.stringify(Object.keys(store.q.p)));ok(!!store.q.p['Crunchyroll|G1'],'Crunchyroll time is held under the series from the page around the player');
  await send({k:'answer',key:'Crunchyroll|G1',ja:true});ok(Object.values(store.q.s).some(p=>p.t==='Frieren'&&p.src==='Crunchyroll'),'after Yes it counts under Frieren');P.w.close();F.w.close();
  // 9. Setting from the app: no background time.
  await send({k:'prefs',bgOff:true});ok(!Object.values(store.q.s).some(p=>p.bg),'turning off background time drops what was waiting');await send({k:'prefs',bgOff:false});
  // 10. Into the app: sessions land in History with their source, start time and background mark.
  const now=Date.now();for(const p of Object.values(store.q.s)){p.sec=Math.max(p.sec,125);p.start=now-20*60e3;p.end=now-7*60e3}
  await send({k:'watch',p:{sid:'bgone',d:Object.values(store.q.s)[0].d,start:now-30*60e3,end:now-8*60e3,sec:600,src:'YouTube',ch:'UC1',name:'ゆる言語学ラジオ',t:'ゆる言語学ラジオ',lang:'ja',bg:1}});
  const want=Object.values(store.q.s).length;
  const html=fs.readFileSync(REPO+'/index.html','utf8');const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('  app error:',e.message.slice(0,200)));
  const seed={days:[],bc:[{t:'Frieren',y:'TV',v:0,r:0}],finished:[]};
  const dom=new JSDOM(html,{url:'https://tsumiage.atljapanese.com/',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){w.indexedDB=indexedDB;w.IDBKeyRange=IDBKeyRange;w.localStorage.setItem('tsumiage-v1',JSON.stringify(seed));w.matchMedia=w.matchMedia||(()=>({matches:false,addEventListener(){},addListener(){}}));
      w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:0}):()=>{}});w.scrollTo=()=>{};w.ResizeObserver=w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};w.requestIdleCallback=f=>setTimeout(f,1);}});
  const w=dom.window;await sleep(1500);
  w.postMessage=(data,origin)=>setTimeout(()=>w.dispatchEvent(new w.MessageEvent('message',{data,origin:'https://tsumiage.atljapanese.com',source:w})),0);
  w.chrome={runtime:{id:'ext',sendMessage:m=>send(m)},storage};w.eval(fs.readFileSync(EXT+'/bridge.js','utf8'));await sleep(2000);
  const S=JSON.parse(w.localStorage.getItem('tsumiage-v1'));console.log('  app sessions:',JSON.stringify((S.ss||[]).map(s=>[s[6],s[5],s[4],s[7],s[2]>0])));
  ok((S.ss||[]).length===want,'every session from the extension is in History ('+(S.ss||[]).length+' of '+want+')');
  ok(S.ss.some(s=>s[6]==='YouTube'&&s[7]===1&&s[2]===now-30*60e3)&&S.ss.every(s=>s[2]>0),'sessions keep their start times, and the background one its mark');
  ok(S.bc[0].min>0&&S.ss.some(s=>s[9]==='Frieren'),'Crunchyroll time counts toward Frieren on the Titles tab');
  const lis=S.days.reduce((a,r)=>a+(r[2]||0),0),sm=S.ss.reduce((a,s)=>a+s[4],0);ok(lis===sm,'day totals match the sessions ('+lis+' min)');
  process.exit();
})().catch(e=>{console.error(e);process.exit(1)});

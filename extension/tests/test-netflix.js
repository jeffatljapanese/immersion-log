// Runs the extension's Netflix scripts in a mock Netflix page (jsdom) with a mock chrome API.
const fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom');
require('fake-indexeddb/auto');
const path0=require('path'),EXT=path0.resolve(__dirname,'..'),REPO=path0.resolve(__dirname,'../..');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};

// --- background worker in its own context ---
const store={};const listeners=[];
const storage={local:{get:async k=>({[k]:store[k]&&JSON.parse(JSON.stringify(store[k]))}),set:async o=>{for(const[k,v]of Object.entries(o)){const old=store[k];store[k]=JSON.parse(JSON.stringify(v));listeners.forEach(f=>f({[k]:{newValue:v,oldValue:old}},'local'))}}},onChanged:{addListener:f=>listeners.push(f)}};
let bgHandler=null;let fetches=0;
const bgCtx={chrome:{runtime:{id:'ext',onMessage:{addListener:f=>bgHandler=f}},storage},indexedDB,
  fetch:async u=>{fetches++;const m=String(u).match(/dict\/b\/(\d+)\.json$/);if(m)return{ok:true,json:async()=>JSON.parse(fs.readFileSync(REPO+'/dict/b/'+m[1]+'.json','utf8'))};
    if(/nflxvideo\.net/.test(u))return{ok:true,text:async()=>fs.readFileSync(__dirname+'/sample.ttml','utf8')};return{ok:false,status:404}},URL,JSON,Promise,console,setTimeout,Date,Math,Object,Array,String,Number,Error,Map,Set,WeakSet};
require('vm').runInNewContext(fs.readFileSync(EXT+'/background.js','utf8'),bgCtx);
const send=m=>new Promise(res=>{const r=bgHandler(m,{id:'ext'},res);if(r!==true)res(undefined)});
const chromeCS={runtime:{id:'ext',sendMessage:send},storage};

(async()=>{
  const {VirtualConsole}=require('jsdom');const vc=new VirtualConsole();vc.on('jsdomError',e=>console.log('  page error:',e.message));vc.on('error',e=>console.log('  console.error',e));const dom=new JSDOM(`<!doctype html><html><head></head><body><div class="watch-video"><video></video><div class="player-timedtext"></div></div></body></html>`,{url:'https://www.netflix.com/watch/81234567',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc});
  const w=dom.window;w.chrome=chromeCS;
  const v=w.document.querySelector('video');let t=0,paused=false;Object.defineProperty(v,'currentTime',{get:()=>t,set:x=>t=x});Object.defineProperty(v,'paused',{get:()=>paused});Object.defineProperty(v,'readyState',{get:()=>4});Object.defineProperty(v,'ended',{get:()=>false});
  const calls=[];
  const player={getMovieId:()=>81234567,getCurrentTime:()=>t*1000,getAudioTrack:()=>({bcp47:'ja'}),getTimedTextTrack:()=>({trackId:'T1',bcp47:'ja',displayName:'日本語',rawTrackType:'SUBTITLES'}),
    pause:()=>{paused=true;calls.push('pause')},play:()=>{paused=false;calls.push('play')}};
  w.netflix={appContext:{state:{playerApp:{getAPI:()=>({videoPlayer:{getAllPlayerSessionIds:()=>['s1'],getVideoPlayerBySessionId:()=>player},
    getVideoMetadataByVideoId:()=>({getCurrentVideo:()=>({getTitle:()=>'Midnight Diner',isEpisodic:()=>true,getSeason:()=>({_season:{seq:1}}),getEpisodeNumber:()=>3,getEpisodeTitle:()=>'Ochazuke'})})}),
    getState:()=>({videoPlayer:{cadmiumPlayerRepository:{playersById:{s1:{a:{b:[{type:'timedtext',trackId:'T1',urls:[{url:'https://ipv4-c001.1.oca.nflxvideo.net/?o=1'}]}]}}}}}})}}}};
  // The page's own fetch of the subtitle file fails (as if blocked), so the background fallback is used.
  w.fetch=async()=>{throw new Error('cors')};
  w.SpeechSynthesisUtterance=function(){};w.speechSynthesis={cancel(){},speak(){}};
  let SR=null;const as=w.Element.prototype.attachShadow;w.Element.prototype.attachShadow=function(o){const r=as.call(this,o);SR=r;return r};
  w.eval(fs.readFileSync(EXT+'/page.js','utf8'));w.eval(fs.readFileSync(EXT+'/dict.js','utf8')+'\n'+fs.readFileSync(EXT+'/netflix.js','utf8').replace('const V = {','const V = window.__V = {'));
  await sleep(2600);
  const host=w.document.getElementById('tsumiage-nf');ok(!!host,'overlay is added to the page');
  t=2;await sleep(300);const q=sel=>SR.querySelector(sel);
  ok(q('.box') && !q('.box').hidden,'a subtitle shows at 2.0 s');
  const txt=[...SR.querySelectorAll('.box .ln')].map(l=>l.textContent);console.log('  lines:',JSON.stringify(txt));
  ok(txt[0]==='（健太）今日きょうは'&&txt[1]==='本を読よみたくなかった','two lines, with furigana in ruby');
  ok(SR.querySelectorAll('.box rt').length===2,'ruby from style refs and inline attributes');
  ok(!!w.document.querySelector('style') && w.document.head.textContent.includes('player-timedtext'),"Netflix's own subtitles are hidden");
  // Tap 読 (in みたくなかった) and expect 読む with its conjugation.
  const sp=[...SR.querySelectorAll('.box .c')].find(x=>x.textContent==='読');
  sp.dispatchEvent(new w.MouseEvent('click',{bubbles:true,composed:true,button:0}));
  await sleep(1500);
  const pop=q('.pop');ok(pop&&!pop.hidden,'the dictionary popup opens');
  const w0=pop.querySelector('.w');console.log('  first entry:',w0&&w0.textContent,'|',pop.querySelector('.r')&&pop.querySelector('.r').textContent,'|',pop.querySelector('.why')&&pop.querySelector('.why').textContent);
  ok(w0&&w0.textContent==='読む','読みたくなかった looks up 読む');
  const hl=[...SR.querySelectorAll('.c.hl')].map(x=>x.textContent).join('');console.log('  marked:',hl);ok(hl==='読みたくなかった','the whole conjugated word is marked');
  ok(calls.includes('pause'),'the video pauses on a tap');
  const add=pop.querySelector('[data-add="0"]');ok(add&&add.textContent==='+ Add','+ Add button');
  add.click();await sleep(300);ok(add.textContent==='Saved','button reads Saved');
  const qd=store.q;ok(qd&&qd.w.length===1&&qd.w[0].w==='読む','word is in the queue');console.log('  saved:',JSON.stringify(qd.w[0]));
  ok(qd.w[0].s==='（健太）今日は本を読みたくなかった','sentence is the whole subtitle without furigana');
  ok(qd.w[0].src==='Midnight Diner S1E3 Ochazuke','source is the show and episode');
  // Close with a click on the video: the click is swallowed and the video plays again.
  let netflixSaw=0;v.addEventListener('click',()=>netflixSaw++);
  v.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true}));
  v.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await sleep(100);
  ok(pop.hidden,'a tap outside closes the popup');ok(netflixSaw===0,"Netflix doesn't see that tap");ok(calls[calls.length-1]==='play','the video plays again');
  // Second cue at 5 s, by clock time (00:00:05.000).
  t=5.5;await sleep(300);const l2=[...SR.querySelectorAll('.box .ln')].map(l=>l.textContent);console.log('  at 5.5 s:',JSON.stringify(l2));ok(l2[0]==='もう勉強べんきょうした？','second cue shows');
  t=8;await sleep(300);ok(q('.box').hidden,'nothing shows between cues');
  // Watch time: playing with Japanese audio counts.
  t=2;await sleep(3200);
  w.document.dispatchEvent(new w.Event('visibilitychange'));Object.defineProperty(w.document,'hidden',{get:()=>true,configurable:true});w.dispatchEvent(new w.Event('pagehide'));await sleep(200);
  console.log('  sessions:',JSON.stringify(store.q.s));const ps=Object.values(store.q.s||{}),secs=ps.reduce((a,b)=>a+b.sec,0);
  ok(secs>=3&&ps.length===1&&ps[0].t==='Midnight Diner'&&ps[0].src==='Netflix'&&ps[0].start>0,'watch seconds are kept as a session for the show, with its start time');
  // Shift + point looks up without pausing.
  Object.defineProperty(w.document,'hidden',{get:()=>false,configurable:true});
  const n0=calls.length;const sp2=[...SR.querySelectorAll('.box .c')].find(x=>x.textContent==='今');
  sp2.dispatchEvent(new w.MouseEvent('mousemove',{bubbles:true,composed:true,shiftKey:true}));await sleep(1200);
  console.log('  hover entry:',pop.querySelector('.w')&&pop.querySelector('.w').textContent);ok(!pop.hidden&&pop.querySelector('.w').textContent==='今日は','Shift + point looks up 今日は (the longest match, as in the app)');ok(!calls.slice(n0).includes('pause'),'Shift + point does not pause');
  // Furigana off.
  await storage.local.set({set:{look:true,log:true,furi:false,pause:true}});await sleep(300);ok(SR.querySelectorAll('.box rt').length===0,'Furigana switch hides furigana');
  await storage.local.set({set:{look:false,log:true,furi:false,pause:true}});await sleep(300);ok(q('.box').hidden&&!w.document.head.textContent.includes('player-timedtext'),"Lookups off gives Netflix's own subtitles back");
  process.exit();
})().catch(e=>{console.error(e);process.exit(1)});

'use strict';
// Real browser activation and actual nonzero PCM on the music bus, not just
// an AudioContext state or a source.start() counter. No account or real save.
const {chromium}=require('playwright'),a=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const root=path.resolve('dist');
async function localServer(){
 const s=http.createServer((req,res)=>{
  const n=new URL(req.url,'http://127.0.0.1').pathname;
  if(n==='/index.html'){res.writeHead(308,{Location:'/'});return res.end();}
  const f=path.resolve(root,'.'+decodeURIComponent(n==='/'?'/index.html':n));
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.webp')?'image/webp':f.endsWith('.png')?'image/png':'text/plain');
  fs.createReadStream(f).pipe(res);
 });await new Promise(r=>s.listen(0,'127.0.0.1',r));return s;
}
async function setup(browser,base,touch,stall=false,high=false){
 const c=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,serviceWorkers:'allow'});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({stall,high})=>{
  const Real=window.AudioContext||window.webkitAudioContext;
  if(!Real)return;
  const state=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state').get;
  window.__audioProbe={resumes:0,blocked:0,music:null,master:null};
  // Only the injected regression fixture stalls the first resume. Every
  // succeeding resume and all decoded audio use real Chromium WebAudio.
  const Wrapped=class extends Real{
   constructor(...args){
    super(...(high&&!args[0]?.sampleRate?[{sampleRate:96000}]:args));
    let blocked=stall,n=0;const resume=this.resume.bind(this),gain=this.createGain.bind(this);
    if(stall)Object.defineProperty(this,'state',{configurable:true,get:()=>blocked?'suspended':state.call(this)});
    this.resume=()=>{window.__audioProbe.resumes++;if(blocked&&window.__audioProbe.blocked===0){window.__audioProbe.blocked++;return new Promise(()=>{});}blocked=false;return resume();};
    this.createGain=()=>{
     const g=gain();n++;
     if(n===1||n===2){const analyser=this.createAnalyser();analyser.fftSize=1024;g.connect(analyser);window.__audioProbe[n===1?'master':'music']=analyser;}
     return g;
    };
   }
  };
  window.AudioContext=Wrapped;if(window.webkitAudioContext)window.webkitAudioContext=Wrapped;
 },{stall,high});
 await p.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
 await p.waitForFunction(()=>document.body?.dataset.ready==='true'&&!!window.BBTKAudioPilot,null,{timeout:90000});
 a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started');
 a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().musicCount),17);
 await p.evaluate(()=>document.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',bubbles:true})));
 a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started','Synthetic events cannot unlock');
 const character=p.locator('#characterDialog[open] .characterCard[data-active="true"]');
 const target=await character.count()?character.first():p.locator('#menuButton');
 await target.waitFor({state:'visible'});
 return {c,p,errors,target};
}
async function signal(p){
 await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='running'&&!!BBTKAudioPilot.stats().music,null,{timeout:20000});
 // Measure at the actual master-to-destination analyser after the fade.
 await p.waitForTimeout(2800);
 const result=await p.evaluate(async()=>{
  let peak=0,rms=0,available=false;
  for(let i=0;i<25;i++){
   const s=BBTKAudioPilot.stats().output;available||=s.available;peak=Math.max(peak,s.peak);rms=Math.max(rms,s.rms);
   await new Promise(r=>setTimeout(r,80));
  }
  const s=BBTKAudioPilot.stats();return {music:s.music,context:s.context,attempts:s.activationAttempts,resumes:window.__audioProbe.resumes,blocked:window.__audioProbe.blocked,peak,rms,available,sampleRate:s.output.sampleRate,decoded:s.decoded,decodedBytes:s.decodedBytes};
 });
 a(result.available&&result.peak>.002&&result.rms>.0003,'Master output after fade: '+JSON.stringify(result));
 a.equal(result.sampleRate,48000);a(result.decodedBytes<=24*1024*1024);
 return result;
}
(async()=>{
 const server=process.env.BBTK_AUDIO_TEST_URL?null:await localServer();
 const url=new URL(process.env.BBTK_AUDIO_TEST_URL||'http://127.0.0.1:'+server.address().port+'/');url.searchParams.set('utm_source','chatgpt.com');const base=url.href;
 let b;try{
  b=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required'],...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
  const results=[];
  for(const [name,touch,stall,high] of [['desktop-click',false,false,false],['touch-release',true,false,false],['stalled-first-resume',false,true,false],['high-device-rate',false,false,true]]){
   const {c,p,errors,target}=await setup(b,base,touch,stall,high);
   if(touch){
    const r=await target.boundingBox(),session=await c.newCDPSession(p),point={x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)};
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started','Touch press is not the unlock event');
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
   }else await target.click();
   const r=await signal(p);if(stall){a.equal(r.blocked,1);a(r.resumes>=2,'A second trusted event must retry a stuck resume');}
   a.deepEqual(errors,[]);results.push({name,...r});await c.close();
  }
  // User mute and per-device settings are respected even with a genuine click.
  const {c,p,target,errors}=await setup(b,base,false);
  await target.click();await signal(p);
  await p.evaluate(()=>{openMenu('settings');document.getElementById('settingsAudio').open=true;});
  a.equal(await p.locator('#audioQaControls').evaluate(el=>el.hidden),true);
  a.equal(await p.locator('#audioSample').isVisible(),false);
  a.equal(await p.locator('#audioPlayMusic').isVisible(),false);
  const before=await p.evaluate(()=>({prefs:BBTKAudioPilot.preferences(),save:world.save().version,coins:world.coins}));
  await p.locator('#audioUnlock').click();const recovered=await signal(p);
  a.deepEqual(await p.evaluate(()=>({prefs:BBTKAudioPilot.preferences(),save:world.save().version,coins:world.coins})),before);
  results.push({name:'explicit-recovery',...recovered});
  await p.locator('#audioToggle').click();await p.waitForFunction(()=>!BBTKAudioPilot.stats().enabled&&BBTKAudioPilot.stats().loops===0);
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.body?.dataset.ready==='true'&&!!window.BBTKAudioPilot,null,{timeout:90000});
  const card=p.locator('#characterDialog[open] .characterCard[data-active="true"]');if(await card.count())await card.first().click();else await p.locator('#menuButton').click();
  a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().enabled),false);a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started');
  a.deepEqual(errors,[]);await c.close();
  const qa=new URL(base);qa.searchParams.set('bbtk-audio-qa','1');
  const q=await setup(b,qa.href,false);await q.target.click();await signal(q.p);
  await q.p.evaluate(()=>{openMenu('settings');document.getElementById('settingsAudio').open=true;});
  a.equal(await q.p.locator('#audioQaControls').evaluate(el=>el.hidden),false);
  await q.p.locator('#audioVolume-music').selectOption('0');await q.p.locator('#audioVolume-ambience').selectOption('0');
  await q.p.waitForTimeout(3200);
  await q.p.locator('#audioSample').selectOption('travel.fly');
  await q.p.evaluate(()=>{window.__sfxPeak=0;window.__sfxMeter=setInterval(()=>{window.__sfxPeak=Math.max(window.__sfxPeak,BBTKAudioPilot.stats().output.peak);},20);});
  await q.p.locator('#audioPlaySample').click();await q.p.waitForFunction(()=>window.__sfxPeak>.002,null,{timeout:12000});
  const sfx=await q.p.evaluate(()=>{clearInterval(window.__sfxMeter);return {peak:window.__sfxPeak,last:BBTKAudioPilot.stats().lastPlayed};});
  a(sfx.last?.id&&sfx.peak>.002);results.push({name:'master-sfx',...sfx});a.deepEqual(q.errors,[]);await q.c.close();
  fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/web-audio-unlock-'+(server?'local':'live')+'.json',JSON.stringify({base,results,mutePreserved:true,physicalDevice:false},null,2));
  console.log('PASS real HTTP/HTTPS audio master output after fade, high device rate, real SFX, recovery, compact settings and retained mute '+JSON.stringify(results));
 }finally{if(b)await b.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

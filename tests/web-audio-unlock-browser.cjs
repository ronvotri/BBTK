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
async function setup(browser,base,touch,stall=false){
 const c=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch,serviceWorkers:'allow'});
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(({stall})=>{
  const Real=window.AudioContext||window.webkitAudioContext;
  if(!Real)return;
  const state=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state').get;
  window.__audioProbe={resumes:0,blocked:0,music:null,master:null};
  // Only the injected regression fixture stalls the first resume. Every
  // succeeding resume and all decoded audio use real Chromium WebAudio.
  const Wrapped=class extends Real{
   constructor(...args){
    super(...args);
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
 },{stall});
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
 await p.waitForFunction(()=>{
  const a=window.__audioProbe.music;if(!a)return false;
  const x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x);
  return x.some(v=>Math.abs(v)>.0001);
 },null,{timeout:20000});
 return p.evaluate(()=>{const a=window.__audioProbe.music,x=new Float32Array(a.fftSize);a.getFloatTimeDomainData(x);const s=BBTKAudioPilot.stats();return {music:s.music,context:s.context,attempts:s.activationAttempts,resumes:window.__audioProbe.resumes,blocked:window.__audioProbe.blocked,peak:Math.max(...x.map(Math.abs)),decoded:s.decoded};});
}
(async()=>{
 const server=process.env.BBTK_AUDIO_TEST_URL?null:await localServer();
 const base=process.env.BBTK_AUDIO_TEST_URL||'http://127.0.0.1:'+server.address().port+'/';
 let b;try{
  b=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required'],...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
  const results=[];
  for(const [name,touch,stall] of [['desktop-click',false,false],['touch-release',true,false],['stalled-first-resume',false,true]]){
   const {c,p,errors,target}=await setup(b,base,touch,stall);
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
  await p.locator('#audioToggle').click();await p.waitForFunction(()=>!BBTKAudioPilot.stats().enabled&&BBTKAudioPilot.stats().loops===0);
  await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.body?.dataset.ready==='true'&&!!window.BBTKAudioPilot,null,{timeout:90000});
  const card=p.locator('#characterDialog[open] .characterCard[data-active="true"]');if(await card.count())await card.first().click();else await p.locator('#menuButton').click();
  a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().enabled),false);a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started');
  a.deepEqual(errors,[]);await c.close();fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/web-audio-unlock-'+(server?'local':'live')+'.json',JSON.stringify({base,results,mutePreserved:true,physicalDevice:false},null,2));
  console.log('PASS real HTTP/HTTPS browser audio activation, nonzero music PCM, stuck resume retry, no autoplay or unmute '+JSON.stringify(results));
 }finally{if(b)await b.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});

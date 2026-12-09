'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required']});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[],remote=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url());});
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const decode=await p.evaluate(async()=>{const pack=BBTK_AUDIO_PACK;if(Object.keys(pack.cryByDex).length!==251)throw Error('Missing local cry pack');const c=new AudioContext();let n=0,max=0;try{for(let id=1;id<=251;id++){const key=pack.cryByDex[id],entry=pack.assets[key];if(key!=='cry-'+id||entry.bus!=='creature')throw Error('Wrong species mapping '+id);const buffer=await c.decodeAudioData(BBTKAudio.packedBytes(entry.base64,100000));if(!buffer.length||buffer.duration<=0||buffer.duration>5||buffer.length*buffer.numberOfChannels*4>2*1024*1024)throw Error('Invalid decoded cry '+id);n++;max=Math.max(max,buffer.duration);}return{decoded:n,maxDuration:max};}finally{await c.close();}});
 a.equal(decode.decoded,251);await p.evaluate(()=>{openMenu('settings');$('settingsAudio').open=true;});await p.locator('#audioUnlock').click();await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='running');await p.evaluate(()=>{closeMobileMenu();paused=true;});
 for(const [key,id]of [['pikachu',25],['oddish',43],['shiny oddish',43],['charizard',6],['mewtwo',150],['tyrogue',236]]){
  const result=await p.evaluate(({key,id})=>{world.clock+=3000;const s=world.catalog[key];if(!s||s.id!==id)throw Error('No species '+key);return world.playBallVisual({key,hp:100},world.player,'release');},{key,id});a.equal(result,true);
  await p.waitForFunction(id=>BBTKAudioPilot.stats().recentPlayed.some(x=>x.id==='cry-'+id),id);const last=await p.evaluate(id=>BBTKAudioPilot.stats().recentPlayed.filter(x=>x.id==='cry-'+id).at(-1),id);a.equal(last.gain,.75);a.equal(last.rate,1);
 }
 a.deepEqual(errors,[]);a.deepEqual(remote,[]);console.log('PASS local evaluation: all 251 source cries decode, real release routes Normal/Shiny by dex, no remote requests, original pitch '+JSON.stringify(decode));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const browser=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required'],...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
 a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started');
 // No new context from a native wake before a genuine gesture.
 await p.evaluate(()=>window.dispatchEvent(new CustomEvent('bbtk-native-audio-lifecycle',{detail:{foreground:true}})));
 a.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started');
 await p.evaluate(()=>{openMenu('settings');$('settingsAudio').open=true;});await p.locator('#audioUnlock').click();await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='running');
 await p.evaluate(()=>{closeMobileMenu();closeOwnedWindows();});
 const hasMusic=await p.evaluate(()=>typeof BBTK_AUDIO_PACK!=='undefined'&&Object.keys(BBTK_AUDIO_PACK.music||{}).length>0||BBTKAudioPilot.stats().musicCount>0);if(process.env.BBTK_REQUIRE_MUSIC==='1')a(hasMusic,'Required release music pack absent');if(hasMusic)await p.waitForFunction(()=>!!BBTKAudioPilot.stats().music);
 const before=await p.evaluate(()=>BBTKAudioPilot.stats());
 await p.evaluate(()=>{window.__qaHidden=true;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__qaHidden});document.dispatchEvent(new Event('visibilitychange'));});
 await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='suspended');
 const asleep=await p.evaluate(()=>BBTKAudioPilot.stats());a.equal(asleep.music,before.music);a.equal(asleep.voices,0);a.equal(asleep.loopStarts,before.loopStarts);
 const wakeAt=Date.now();
 await p.evaluate(()=>{window.__qaHidden=false;document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new CustomEvent('bbtk-native-audio-lifecycle',{detail:{foreground:true}}));});
 await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='running',null,{timeout:1800});
 const wakeMs=Date.now()-wakeAt,awake=await p.evaluate(()=>BBTKAudioPilot.stats());a.equal(awake.music,before.music);a.equal(awake.loopStarts,before.loopStarts);
 await p.evaluate(()=>{delete document.hidden;delete window.__qaHidden;});
 // Capture real KO targets using the existing RNG and ball path. Freeze only
 // simulation time for deterministic before/after frame assertions.
 await p.evaluate(async()=>{await D.world.around(1011,995,7);Object.assign(world.player,{x:1011,y:995,z:7});world.npcs=[];world.wild=[];world._sourceMonsters=true;world.tick=()=>{};world.balls=5;world.storyState().travel=null;world.summoned=true;Object.assign(world.team[world.active],{key:'pikachu',hp:100,sizeScale:1});world.placePet();motion.clear();world.captureEffects=[];draw();});
 const outcomes=[];
 for(const success of [true,false]){
  const thrown=await p.evaluate(success=>{
   world.captureEffects=[];world.wild=[];world.clock=96.311;const spots=[];
   for(let y=993;y<=997;y++)for(let x=1009;x<=1013;x++)if(world.canWalk(x,y,7)&&!world.safe({x,y,z:7})&&(x!==1011||y!==995)&&!(x===world.pet.x&&y===world.pet.y))spots.push({x,y,z:7});
   const t=world.spawnLocal(success?'pidgey':'caterpie',5,spots[0]);world.damage(t,999);world.selectTarget(t.id);
   const balls=world.itemCount(2147),result=world.catchTarget(()=>success?0:1,2147),e=world.captureEffects.at(-1),stats=BBTKAudioPilot.stats();
   return{result,spent:balls-world.itemCount(2147),effect:!!e,last:stats.lastEvent,received:stats.received};
  },success);
  a.equal(thrown.result,success);a.equal(thrown.spent,1);a.equal(thrown.effect,true);a.equal(thrown.last,'capture.throw');
  const event=success?'capture.success':'capture.fail';
  await p.waitForFunction(()=>BBTKAudioPilot.stats().pending===0);
  const result=await p.evaluate(()=>{
   const e=world.captureEffects.at(-1),t=BBTKCaptureFeedback;
   const marks=[],old=ctx.drawImage;ctx.drawImage=function(im,...args){const key=im===spriteImages['capture:successTrainer']?'successTrainer':im===spriteImages['capture:failureTrainer']?'failureTrainer':null;if(key&&args.length===8)marks.push({text:key==='successTrainer'?'!':'...',x:args[4]+args[6]/2,y:args[5]+20,frame:args[0]/args[2]});return old.call(this,im,...args);};
   try{
    world.clock=e.born+t.result-1;motion.clear();draw();marks.length=0;drawCaptureReactions();const before=marks.length,early=BBTKAudioPilot.stats().received;
    world.clock=e.born+t.result;drawCaptureReactions();const first=marks[0],stats=BBTKAudioPilot.stats();
    drawCaptureReactions();const twice=BBTKAudioPilot.stats().received;
    const pet=motion.sample('pet',world.pet,world.clock),[x,y]=screen(pet.x,pet.y,world.pet.z),expected={x:x+16,y:creatureNameY(world.pet,world.form(),'pet',y)-15};
    world.clock=e.born+t.result+t.reaction;const n=marks.length;drawCaptureReactions();
    return{before,early,first,expected,at:stats.received,last:stats.lastEvent,twice,expired:marks.length===n,actorIsPet:t.actor(world)===world.pet,diagnostic:{player:{...world.player},pet:{...world.pet},effectFloor:e.z,hidden:document.hidden,viewport:[width/zoom,height/zoom],summoned:world.summoned,head:expected,born:e.born,meta:D.catchEffects[e.success?'successTrainer':'failureTrainer']?.frames,image:spriteImages['capture:'+(e.success?'successTrainer':'failureTrainer')]?.naturalWidth}};
   }finally{ctx.drawImage=old;}
  });
  a.equal(result.before,0);a.equal(result.early,thrown.received);a(result.first,'Expected actual visible capture marker '+JSON.stringify(result.diagnostic));a.equal(result.first.text,success?'!':'...');a.equal(result.first.frame,2,'First visible frame must contain the original symbol');a(result.actorIsPet);a(Math.abs(result.first.x-result.expected.x)<.1&&Math.abs(result.first.y-result.expected.y)<.1,'Marker follows actual pet head');a.equal(result.at,thrown.received+1);a.equal(result.last,event);a.equal(result.twice,result.at);a(result.expired);
  await p.waitForFunction(event=>BBTK_AUDIO_PACK.routes[event].includes(BBTKAudioPilot.stats().lastPlayed?.id),event,{timeout:1500});
  outcomes.push({success,marker:result.first.text,event,oneShot:true});
 }
 a.equal(await p.evaluate(()=>{world.summoned=false;return BBTKCaptureFeedback.actor(world)===world.player;}),true);
 a.deepEqual(errors,[]);
 fs.writeFileSync('test-results/touch-audio-capture-browser.json',JSON.stringify({wakeMs,retainedMusic:hasMusic,actualBrowserAudio:true,outcomes,physicalAndroid:false},null,2));
 console.log('PASS native/browser wake without a new gesture, music checked when packaged, real KO capture success/failure, marker on pet, one-shot audio at reveal '+JSON.stringify({wakeMs,outcomes}));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

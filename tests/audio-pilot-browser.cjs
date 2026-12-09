'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required'],...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{const key='bbtk-audio-settings-v1';if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({enabled:true,master:1,ambience:.7,combat:.8,creature:.8,ui:.4,music:.5}));});
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href+'?bbtk-audio-qa=1');await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const optional=process.env.BBTK_ENABLE_POKEMON_CRIES==='1';assert.equal(await p.evaluate(()=>BBTKAudioPilot.stats().designCount),33);assert.equal(await p.evaluate(()=>BBTKAudioPilot.stats().assetCount),optional?300:49);assert.equal(await p.evaluate(()=>BBTKAudioPilot.stats().cryCount),optional?251:0);
 assert.equal(await p.evaluate(()=>BBTKAudioPilot.stats().context),'not-started');
 assert.equal(await p.evaluate(()=>BBTKAudioPilot.preferences().ambience),.9);
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('bbtk-audio-settings-v1')).revision),2);
 await p.evaluate(()=>{openMenu('settings');$('settingsAudio').open=true;});await p.locator('#audioUnlock').click();
 await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='running');
 assert.equal(await p.locator('#audioVolume-ambience').inputValue(),'90');
 await p.locator('#audioVolume-ambience').selectOption('70');assert.equal(await p.evaluate(()=>BBTKAudioPilot.preferences().ambience),.7);
 await p.locator('#audioVolume-master').selectOption('60');assert.equal(await p.evaluate(()=>BBTKAudioPilot.preferences().master),.6);
 await p.locator('#audioSample').selectOption('cast.fire');await p.locator('#audioPlaySample').click();
 await p.waitForFunction(()=>BBTKAudioPilot.stats().played>0&&BBTKAudioPilot.stats().decoded>0);
 for(const id of ['rain','birds','river','wind']){
  await p.locator('#audioAmbientPreview').selectOption(id);await p.locator('#audioPlayAmbience').click();
  await p.waitForFunction(id=>BBTKAudioPilot.stats().ambient===id,id);
 }
 const afterPreview=await p.evaluate(()=>BBTKAudioPilot.stats());assert(afterPreview.loopStarts>=4&&afterPreview.decoded>=1&&afterPreview.decodedBytes<=24*1024*1024);if(!await p.evaluate(()=>BBTKAudioPilot.stats().musicCount))assert(afterPreview.decoded>=5);
 await p.locator('#audioStopAmbience').click();
 await p.evaluate(()=>closeMobileMenu());
 const before=await p.evaluate(()=>BBTKAudioPilot.stats().played);
 const moved=await p.evaluate(()=>{paused=true;const a={...world.player};const step=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>world.canPlayerStep(dx,dy)&&!world.manualSpecial(a.x+dx,a.y+dy,a.z));return !!step&&world.move(...step)&&world.player.z===a.z&&(world.player.x!==a.x||world.player.y!==a.y);});
 assert(moved,'real map movement fixture');await p.waitForFunction(n=>BBTKAudioPilot.stats().played>n&&BBTKAudioPilot.stats().lastEvent==='step',before);
 const step=await p.evaluate(()=>BBTKAudioPilot.stats().lastPlayed);assert.match(step.id,/^step-[1-6]$/);assert.equal(step.gain,.4);assert.equal(step.rate,1);
 await p.evaluate(()=>{openMenu('settings');$('settingsAudio').open=true;});await p.locator('#audioToggle').click();
 await p.waitForFunction(()=>!BBTKAudioPilot.stats().enabled&&BBTKAudioPilot.stats().voices===0&&BBTKAudioPilot.stats().loops===0);
 await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true');assert.deepEqual(await p.evaluate(()=>({enabled:BBTKAudioPilot.stats().enabled,master:BBTKAudioPilot.preferences().master,ambience:BBTKAudioPilot.preferences().ambience,save:world.save().version})),{enabled:false,master:.6,ambience:.7,save:1});
 assert.deepEqual(errors,[]);
 console.log('PASS real WebAudio decode/start, actual world step, 4 actual ambience loops, saved device volume/mute, no autoplay, save1 and no runtime errors '+JSON.stringify(afterPreview));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

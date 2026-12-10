'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required']});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[],remote=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/i.test(r.url()))remote.push(r.url());});
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href+'?bbtk-audio-qa=1');await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const checked=await p.evaluate(async()=>{const pack=BBTK_AUDIO_PACK,E=BBTKAudioEvents,assets=Object.entries(pack.assets).filter(([id])=>id.startsWith('design-')),c=new AudioContext(),coverage=new Map();try{
  for(const [id,asset]of assets){const a=await c.decodeAudioData(BBTKAudio.packedBytes(asset.base64,100000));if(a.numberOfChannels!==1||a.duration<=.1||a.duration>=.7)throw Error('Bad SFX '+id);}
  for(const s of [...D.species,...D.extraSpecies])for(const m of s.moves||[]){const event=E.castEvent(m);if(!pack.routes[event]?.every(id=>id.startsWith('design-')&&pack.assets[id]))throw Error('Missing skill audio '+m.move+'/'+event);coverage.set(m.move,event);}
  if(pack.routes.hit[0]!=='design-impact'||pack.assets['hurt-1']||pack.assets['summon-1']||pack.assets['ko-1'])throw Error('Legacy voices still active');
  return{decoded:assets.length,uniqueSkills:coverage.size,examples:Object.fromEntries([...coverage].slice(0,20))};
 }finally{await c.close();}});
 assert.equal(checked.decoded,33);assert(checked.uniqueSkills>100);
 await p.evaluate(()=>{openMenu('settings');$('settingsAudio').open=true;});await p.locator('#audioUnlock').click();await p.waitForFunction(()=>BBTKAudioPilot.stats().context==='running');
 for(const event of ['cast.electric','cast.water','cast.ice','cast.slash','cast.heal','hit','shiny.appear','travel.fly','travel.surf','travel.dive']){
  await p.locator('#audioSample').selectOption(event);await p.locator('#audioPlaySample').click();
  const id=await p.evaluate(event=>BBTK_AUDIO_PACK.routes[event][0],event);await p.waitForFunction(id=>BBTKAudioPilot.stats().recentPlayed.some(x=>x.id===id),id);
 }
 await p.evaluate(()=>{closeMobileMenu();paused=true;});
 const route=await p.evaluate(()=>{const E=BBTKAudioEvents,results=[];world.clock+=3000;
  for(const [name,type]of [['Flamethrower','fire'],['Thunder Bolt','electric'],['Water Gun','water'],['Scratch','normal']]){
   const s=D.species.find(s=>s.moves.some(m=>m.move===name)),m=s?.moves.find(m=>m.move===name)||{move:name,type,kind:'damage'};
   world.beginActorAction(world.pet,m,650);results.push({name,expected:E.castEvent(m),actual:BBTKAudioPilot.stats().lastEvent});world.clock+=3000;
  }return results;});
 for(const x of route)assert.equal(x.actual,x.expected);
 const seen=await p.evaluate(()=>{const old=world.clock;world.clock+=3000;const a={x:world.player.x,y:world.player.y,z:world.player.z,alive:true,name:'oddish',shinyKey:'shiny oddish'},n={...a,shinyKey:null};paused=false;const first=BBTKAudioPilot.observeShiny(world,[n,a]),second=BBTKAudioPilot.observeShiny(world,[a]);paused=true;return{first,second,event:BBTKAudioPilot.stats().lastEvent};});
 assert.deepEqual(seen,{first:true,second:false,event:'shiny.appear'});await p.waitForFunction(()=>BBTKAudioPilot.stats().recentPlayed.some(x=>x.id==='design-shiny'));
 const travel=await p.evaluate(()=>{const E=BBTKAudioEvents,original=world.story.travel,underwater=world.story.underwater,checks=[];try{for(const mode of [null,'fly','surf','ride','bike']){world.story.travel=mode?{mode}:null;world.story.underwater=false;checks.push(E.movementEvent(world));}world.story.travel=null;world.story.underwater=true;checks.push(E.movementEvent(world));}finally{world.story.travel=original;world.story.underwater=underwater;}return checks;});
 assert.deepEqual(travel,['step','travel.fly','travel.surf','travel.ride','travel.bike','travel.dive']);assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
 console.log('PASS actual 33 WebAudio decodes, every packed skill mapped, real action hooks, Shiny entrance de-duplication, travel routes and preview playback '+JSON.stringify(checked));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

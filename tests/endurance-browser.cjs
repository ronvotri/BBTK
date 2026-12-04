'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks'),{pathToFileURL}=require('node:url'),{chromium}=require('./gameplay-browser.cjs');
const minutes=Number(process.env.BBTK_ENDURANCE_MINUTES||30);
assert(Number.isFinite(minutes)&&minutes>=1&&minutes<=60,'duration must be 1..60 real minutes');
const duration=minutes*60000,phaseMs=Math.min(60000,Math.floor(duration/6)),out=path.resolve(__dirname,'../test-results');
fs.mkdirSync(out,{recursive:true});
const report={schema:1,requestedRealMinutes:minutes,mode:'real wall time, live game RAF, isolated combat fixtures and QA relocation onto original map; not continuous end-to-end walking',samples:[],phases:[],errors:[],result:'running'};
const write=()=>fs.writeFileSync(path.join(out,'endurance-browser.json'),JSON.stringify(report,null,2)+'\n');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push('pageerror: '+e.message));page.on('crash',()=>report.errors.push('page crashed'));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>document.body.dataset.ready==='true',{},{timeout:120000});
  const setup=await page.evaluate(()=>{
   const state=window.__bbtkEndurance={wild:world.wild,random:world.random,regions:[],visited:new Set(),moves:0,casts:0,damage:0,frames:0,slowFrames:0,maxFrameMs:0,target:null,slot:-1,phase:-1};
   // Prefer distinct floors and chunks from actual source NPC/spawn placements.
   const pool=[...D.npcs,...D.spawns],keys=new Set();
   const add=p=>{if(!Number.isInteger(p.x)||!Number.isInteger(p.y)||!Number.isInteger(p.z))return;const k=[p.x>>5,p.y>>5,p.z].join(',');if(keys.has(k))return;keys.add(k);state.regions.push({x:p.x,y:p.y,z:p.z});};
   for(const z of [7,6,8,5,9,4,10]){const p=pool.find(p=>p.z===z);if(p)add(p);}
   for(const p of pool)add(p);
   state.nextRegion=0;
   let previous=performance.now();
   const frameProbe=now=>{const dt=now-previous;previous=now;state.frames++;if(dt>50)state.slowFrames++;state.maxFrameMs=Math.max(state.maxFrameMs,dt);requestAnimationFrame(frameProbe);};
   requestAnimationFrame(frameProbe);
   return {sourceSpawns:state.wild.length,availableRegions:state.regions.length,initialClock:world.clock,initialSave:world.save().version};
  });
  assert(setup.availableRegions>=6);assert.equal(setup.initialSave,1);report.setup=setup;
  const start=performance.now();let lastPhase=-1,lastClock=setup.initialClock,lastFrames=0;
  while(performance.now()-start<duration){
   const elapsed=performance.now()-start,phase=Math.floor(elapsed/phaseMs);
   if(phase!==lastPhase){
    const combat=phase%2===1;
    await page.setViewportSize(phase%4<2?{width:390,height:844}:{width:844,height:390});
    const info=await page.evaluate(async({phase,combat})=>{
     const s=window.__bbtkEndurance;paused=true;keys.clear();resetTouch();
     try{
      if(s.target)s.damage+=Math.max(0,s.target.maxHp-s.target.hp);
      s.target=null;s.slot=-1;s.phase=phase;
      world.cancelTarget();world.path=[];world.setAutoAttack(false);
      world.wild=combat?[]:s.wild;world.random=combat?()=>.3:s.random;
      world.player.hp=100;world.team[0].hp=100;world.team[0].statuses={};world.summoned=true;world.transform=null;
      world.nextBasic=world.nextPetStep=combat?Infinity:world.clock+1000;
      if(combat){
       const name=['Seed Bomb','Water Sport','Rain Dance'][Math.floor(phase/2)%3];
       const owner=D.species.find(p=>BBTKBalance.profile(p).active.some(m=>m.move===name));
       if(!owner)throw Error('Missing real active '+name);
       world.team[0].key=owner.key;world.team[0].level=100;
       await D.world.around(1011,995,7);Object.assign(world.player,{x:1011,y:995,z:7});world.placePet();
       const spot=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:world.pet.x+dx,y:world.pet.y+dy,z:7})).find(p=>world.canWalk(p.x,p.y,p.z)&&!world.safe(p)&&world.lineOfSight(world.pet,p)&&!world.occupiedNpc(p.x,p.y,p.z));
       if(!spot)throw Error('No real combat fixture tile');
       const target=world.spawnLocal('pidgey',25,spot,{peaceful:true});if(!target)throw Error('No combat fixture target');
       Object.assign(target,{hp:10000,maxHp:10000,attackAt:Infinity,nextSkillAt:Infinity,stepAt:Infinity,wanderAt:Infinity});
       world.selectTarget(target.id);s.target=target;s.slot=world.activeMoves().findIndex(m=>m.move===name);
       world.healCooldowns();world.castReadyAt=world.swapUntil=0;
       if(!world.cast(s.slot))throw Error('Initial real cast failed '+name);s.casts++;
      }else{
       let chosen=null;
       for(let tries=0;tries<Math.min(20,s.regions.length)&&!chosen;tries++){
        const p=s.regions[s.nextRegion++%s.regions.length];await D.world.around(p.x,p.y,p.z);
        for(let r=0;r<=5&&!chosen;r++)for(let dy=-r;dy<=r&&!chosen;dy++)for(let dx=-r;dx<=r;dx++){
         const x=p.x+dx,y=p.y+dy,z=p.z,k=BBTKCore.key(x,y,z);
         if(world.playerTileClear(x,y,z)&&!D.world.pack.transitions[k]&&!world.manualSpecial(x,y,z)){chosen={x,y,z};break;}
        }
       }
       if(!chosen)throw Error('No walkable original travel fixture');
       Object.assign(world.player,chosen);world.placePet();s.visited.add([chosen.x>>5,chosen.y>>5,chosen.z].join(','));
      }
      motion.clear();skillSignature='';teamSignature='';resize();renderUI();draw();
      if(phase%4===1&&!lightingEnabled)$('lightPreviewToggle').click();
      if(phase%4===3&&lightingEnabled)$('lightPreviewToggle').click();
      if(lightingEnabled){$('lightPreviewAmbient').value='reference';$('lightPreviewAmbient').dispatchEvent(new Event('change'));}
      return {phase,combat,position:{x:world.player.x,y:world.player.y,z:world.player.z},species:world.form().key,lighting:lightingEnabled};
     }finally{paused=false;}
    },{phase,combat});
    report.phases.push({...info,elapsedMs:Math.round(performance.now()-start)});lastPhase=phase;
    console.log('ENDURANCE PHASE '+JSON.stringify(report.phases.at(-1)));
   }
   const sample=await page.evaluate(async()=>{
    const s=window.__bbtkEndurance;
    if(s.phase%2===1){
     if(s.target?.alive&&world.target===s.target&&world.cooldownLeft(s.slot)<=0&&world.cast(s.slot))s.casts++;
    }else if(!world.travelling){
     const p=world.player,dirs=[[1,0],[0,1],[-1,0],[0,-1]],offset=s.moves%4;
     for(let i=0;i<4;i++){
      const [dx,dy]=dirs[(i+offset)%4],k=BBTKCore.key(p.x+dx,p.y+dy,p.z);
      if(D.world.pack.transitions[k]||world.manualSpecial(p.x+dx,p.y+dy,p.z)||!world.canPlayerStep(dx,dy))continue;
      const before=world.steps;motion.sample('player',p,world.clock);
      if(world.move(dx,dy)&&world.steps>before){s.moves++;motion.beginStep('player',p,world.clock);await D.world.around(p.x,p.y,p.z);break;}
     }
    }
    const cached=[artCrops,nativeWorldSheets,nativeWorldCells].map(c=>({entries:c.entries.size,bytes:c.bytes,maxEntries:c.maxEntries,maxBytes:c.maxBytes}));
    return {clock:world.clock,frames:s.frames,slowFrames:s.slowFrames,maxFrameMs:s.maxFrameMs,position:{x:world.player.x,y:world.player.y,z:world.player.z},visited:s.visited.size,moves:s.moves,casts:s.casts,damage:s.damage+(s.target?Math.max(0,s.target.maxHp-s.target.hp):0),chunks:D.world.loaded.size,loading:D.world.loading.size,chunkErrors:D.world.stats.chunkErrors,cached,movement:world.sourceMovementStats(),nativeImages:nativeImages.size,pmdImages:pmdUsage.size,pmdReleased:pmdStats.released,lightSources:lightingPreviousFrame?.sources.length||0,lightBubbles:lightingBubbles.size,lightBuffer:lightingBuffer?[lightingBuffer.width,lightingBuffer.height]:[],projectiles:world._sourceProjectiles?.length||0,magic:world.nativeEffects?.length||0,saveVersion:world.save().version,heap:performance.memory?.usedJSHeapSize??null};
   });
   assert.equal(report.errors.length,0,report.errors.join('\n'));
   assert(sample.clock>=lastClock,'world clock regressed');assert(sample.frames>lastFrames,'RAF stopped');
   assert.equal(sample.saveVersion,1);assert.equal(sample.chunkErrors,0);if(!sample.loading)assert(sample.chunks<=96,'settled chunks overflow');
   assert(sample.cached.every(c=>c.entries<=c.maxEntries&&c.bytes<=c.maxBytes),'image cache overflow');
   assert(sample.nativeImages<=96&&sample.lightSources<=128&&sample.lightBubbles<=24&&sample.lightBuffer.every(n=>n<=512),'render cache overflow');
   assert(sample.projectiles<=96&&sample.magic<=40,'effect queue overflow');
   assert(sample.movement.tiles<=sample.movement.maxTiles&&sample.movement.actors<=sample.movement.maxActors,'movement state overflow');
   lastClock=sample.clock;lastFrames=sample.frames;
   report.samples.push({...sample,elapsedMs:Math.round(performance.now()-start)});
   write();
   if(report.samples.length%6===1)console.log('ENDURANCE SAMPLE '+JSON.stringify(report.samples.at(-1)));
   await page.waitForTimeout(Math.min(5000,Math.max(0,duration-(performance.now()-start))));
  }
  report.actualRealMs=Math.round(performance.now()-start);
  assert(report.actualRealMs>=duration-1,'wall duration not reached');
  const final=report.samples.at(-1);
  assert(final.clock>setup.initialClock,'game clock never advanced');assert(final.moves>=1,'no real movement');assert(final.casts>=2&&final.damage>0,'no real combat damage');assert(final.visited>=2,'too few original regions');
  const saved=await page.evaluate(async()=>{
   const s=window.__bbtkEndurance;paused=true;world.cancelTarget();world.path=[];world.setAutoAttack(false);world.wild=s.wild;world.random=s.random;
   const [x,y,z]=D.start;await D.world.around(x,y,z);Object.assign(world.player,{x,y,z,hp:100});world.team[0].hp=100;world.placePet();motion.clear();save();
   const v=JSON.parse(localStorage.getItem(STORAGE)||'null');if(!v||v.version!==1)throw Error('Local save missing');
   return {position:[v.player.x,v.player.y,v.player.z],team:v.team.map(t=>t.key),active:v.active,coins:v.coins,captures:v.captures,version:v.version};
  });
  await page.reload();await page.waitForFunction(()=>document.body.dataset.ready==='true',{},{timeout:120000});
  const restored=await page.evaluate(()=>({position:[world.player.x,world.player.y,world.player.z],team:world.team.map(t=>t.key),active:world.active,coins:world.coins,captures:world.captures,version:world.save().version}));
  assert.deepEqual(restored,saved,'save/reload changed stable progress');assert.deepEqual(report.errors,[]);
  report.reload={saved,restored};report.result='pass';write();
  console.log('PASS real wall-time endurance '+JSON.stringify({actualRealMs:report.actualRealMs,gameClockMs:final.clock-setup.initialClock,frames:final.frames,moves:final.moves,casts:final.casts,damage:final.damage,visited:final.visited,samples:report.samples.length,reload:true}));
 }finally{await browser.close();}
})().catch(error=>{report.result='fail';report.errors.push(String(error?.stack||error));write();console.error(error);process.exitCode=1;});

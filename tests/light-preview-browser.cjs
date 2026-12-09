const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{chromium}=require('./gameplay-browser.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const result=await page.evaluate(()=>{
   const check=(v,m)=>{if(!v)throw Error(m);};
   check(lightingEnabled&&$('lightPreviewAmbient').value==='50','official lighting defaults on with 50% influence and shared reference clock');$('lightPreviewToggle').click();check(!lightingEnabled&&lightingBuffer===null,'off releases buffer');
   $('lightPreviewToggle').click();check(lightingEnabled,'settings enable');$('lightPreviewAmbient').value='25';
   const fixtureClock=world.clock,clockPhase=world.gameClockMs(),period=BBTKLighting.referenceConfig.periodMs,atMinute=m=>((m-BBTKLighting.referenceConfig.initialMinute+1440)%1440)*period/1440;
   const setMinute=m=>{world.clock=fixtureClock+((atMinute(m)-clockPhase+period)%period)*BBTKLighting.referenceConfig.realDayMs/period;};setMinute(0);
   const ambient25=BBTKLighting.previewAmbient('25',world.player.z,world.gameClockMs(),true);
   const key=Object.keys(D.world.pack.images).find(k=>BBTKLighting.profile(BBTKLighting.item(D,k)));
   check(key,'original mapped DAT light art');
   const raw=BBTKLighting.item(D,key),profile=BBTKLighting.profile(raw);
   // Fixture only: real source image and metadata inserted into a rendered tile
   // to guarantee deterministic coverage without altering the map or save.
   const player=world.player,oldTile=world.tileAt,oldFinish=lightingFinish;
   const tile=oldTile.call(world,player.x,player.y,player.z);check(tile,'loaded player tile');
   let observed=[];
   try{
    world.tileAt=function(x,y,z){const t=oldTile.call(this,x,y,z);return x===player.x&&y===player.y&&z===player.z&&t?{...t,art:[...t.art,key]}:t;};
    lightingFinish=function(){observed=lightingFrame?.sources.slice()||[];return oldFinish();};
    draw();
    const [sx,sy]=tileScreen(player.x,player.y,player.z);
    check(observed.some(s=>Math.abs(s.cx-(sx+16)*zoom)<1&&Math.abs(s.cy-(sy+16)*zoom)<1&&s.profile.rgb.join(',')===profile.rgb.join(',')),'actual map draw hook');
    check(lightingEnabled,'preview compositor did not fall back');
   }finally{world.tileAt=oldTile;lightingFinish=oldFinish;}
   // Deterministic pixel sample uses an original nonzero light, placed at center.
   ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.restore();
   lightingBegin();
   const x=width/(2*zoom)-16,y=height/(2*zoom)-16;
   check(lightingAt('item',key,x,y,player.z),'source inserted');
   check(!lightingAt('item',key,x,y,player.z+1),'floor isolation');
   check(lightingFinish()===1,'one light composed');
   const pixel=Array.from(ctx.getImageData(Math.floor(width/2),Math.floor(height/2),1,1).data);
   check(Math.max(...pixel.slice(0,3))>ambient25,'original colored light increases preview ambient');
   // Repaint the white test background each frame; reuse must still composite
   // onto the freshly drawn scene and must not accumulate darkness.
   const paint=()=>{ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.restore();};
   const centerPixel=()=>Array.from(ctx.getImageData(Math.floor(width/2),Math.floor(height/2),1,1).data);
   const counts={...lightingStats};
   for(let i=0;i<12;i++){
    paint();lightingBegin();check(lightingAt('item',key,x,y,player.z),'repeated source');lightingFinish();
    check(JSON.stringify(centerPixel())===JSON.stringify(pixel),'cached frame preserves pixel');
   }
   check(lightingStats.rebuilds===counts.rebuilds&&lightingStats.bubbleDraws===counts.bubbleDraws&&lightingStats.reuses-counts.reuses===12,'12 repeated frames skip lightbuffer rebuild and bubble draws');
   const cached={repeatedFrames:12,reused:lightingStats.reuses-counts.reuses,avoidedBubbleDraws:12};
   paint();lightingBegin();check(lightingAt('item',key,x+.01,y,player.z),'fractional movement');lightingFinish();
   check(lightingStats.rebuilds===counts.rebuilds+1,'fractional movement rebuilds');
   $('lightPreviewAmbient').value='50';paint();lightingBegin();lightingAt('item',key,x+.01,y,player.z);lightingFinish();
   check(lightingStats.rebuilds===counts.rebuilds+2,'ambient change rebuilds');
   $('lightPreviewAmbient').value='25';paint();
   lightingBegin();check(lightingFrame.sources.length===0,'no stale source');
   lightingFinish();check(lightingBubbles.size<=24,'bubble cache bound');
   check(centerPixel().slice(0,3).every(v=>Math.abs(v-ambient25)<=1),'removed light does not linger');
   check(lightingStats.rebuilds===counts.rebuilds+3,'removed source rebuilds');
   const dimensions=[lightingBuffer.width,lightingBuffer.height];
   check(dimensions.every(n=>n<=512),'buffer bound');
   $('lightPreviewToggle').click();check(!lightingEnabled&&lightingBuffer===null&&!lightingBubbles.size&&!lightingPreviousFrame,'off releases buffers and cached frame');
   draw();check(world.save().version===1,'save schema unchanged');
   // Reference clock is opt-in and does not persist or gate gameplay.
   const beforeClock=world.clock,beforeFloor=player.z,beforeMode=$('lightPreviewAmbient').value;
   try{
    check($('lightClockStatus').hidden,'clock hidden by default');
    $('lightPreviewToggle').click();$('lightPreviewAmbient').value='reference';$('lightPreviewAmbient').dispatchEvent(new Event('change'));
    check(!$('lightClockStatus').hidden,'reference label visible');
    player.z=7;setMinute(0);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.restore();
    lightingBegin();lightingFinish();
    const nightPixel=Array.from(ctx.getImageData(Math.floor(width/2),Math.floor(height/2),1,1).data);
    check(nightPixel.slice(0,3).every(v=>Math.abs(v-40)<=1),'reference night actual pixel');
    check($('lightClockStatus').textContent.includes('Ban đêm')&&$('lightClockStatus').textContent.includes('100%'),'night status');
    $('lightPreviewAmbient').value='50';paint();lightingBegin();lightingFinish();check(centerPixel().slice(0,3).every(v=>Math.abs(v-148)<=1),'half influence at night');
    setMinute(450);paint();lightingBegin();lightingFinish();check(centerPixel().slice(0,3).every(v=>Math.abs(v-253)<=1),'07:30 bright even at 50%');check($('lightClockStatus').textContent.includes('Ban ngày')&&$('lightClockStatus').textContent.includes('50%'),'clock displayed at half influence');
    $('lightPreviewAmbient').value='reference';
    player.z=8;lightingBegin();check(BBTKLighting.previewAmbient('reference',8,world.clock,true)===163,'cave local ambient');lightingFinish();
    check($('lightClockStatus').textContent.includes('Hang động'),'cave disclaimer');
    $('lightPreviewToggle').click();check($('lightClockStatus').hidden&&lightingBuffer===null,'reference off releases');
    check(world.save().version===1,'reference save1');
   }finally{if(lightingEnabled)$('lightPreviewToggle').click();world.clock=fixtureClock;player.z=beforeFloor;$('lightPreviewAmbient').value=beforeMode;lightingClockStatus();}
   // Render-only crowd fixture: actual exported effect/projectile/wall IDs,
   // no mutations to active combat queues or context validity after restoration.
   const oldBallVisuals=world.ballVisuals,oldEffects=world.nativeEffects,oldProjectiles=world._sourceProjectiles,oldWalls=world._sourceWalls,oldClones=world._sourceClones,oldValid=world.timedMoveValid,oldImage=nativeImage,oldCell=worldNativeCell,oldView=viewPlayer;
   let crowd;
   try{
    const id=Number(Object.keys(D.content.effects).find(k=>!world.isCaptureEffect(Number(k))));
    const shotId=Number(Object.keys(D.nativeWorld.projectiles)[0]),wallId=[2128,2129,6237,6238].find(k=>D.nativeWorld.items[k]);
    check(Number.isInteger(id)&&Number.isInteger(shotId)&&wallId,'actual original combat art fixture IDs');
    viewPlayer={...player};const near={x:player.x,y:player.y,z:player.z},far={x:player.x+100,y:player.y+100,z:player.z};
    const effect=p=>({...p,id,born:world.clock,until:world.clock+1000});
    const shot=p=>({id:shotId,from:p,to:{...p,x:p.x+1},born:world.clock,until:world.clock+1000,context:{}});
    const wall=p=>({...p,cid:wallId,until:world.clock+1000,context:{}});
    world.ballVisuals=[];magicFrames.delete(String(id)+':0');world.nativeEffects=[effect(near),...Array.from({length:39},()=>effect(far))];
    world._sourceProjectiles=[shot(near),...Array.from({length:95},()=>shot(far))];
    world._sourceWalls=[wall(near),...Array.from({length:15},()=>wall(far))];world._sourceClones=null;
    world.timedMoveValid=()=>true; // isolate render-only fixture from real gameplay
    let magicLookups=0,shotLookups=0,wallLookups=0;
    nativeImage=function(kind,id){if(kind==='effects')magicLookups++;return null;};
    worldNativeCell=function(kind,...args){if(kind==='projectiles')shotLookups++;if(kind==='items')wallLookups++;return null;};
    const prev={...effectRenderStats},lengths=[world.nativeEffects.length,world._sourceProjectiles.length,world._sourceWalls.length];
    lightingBegin();drawCaptureEffects();lightingFinish();
    crowd={checked:effectRenderStats.checked-prev.checked,culled:effectRenderStats.culled-prev.culled,magicLookups,shotLookups,wallLookups};
    check(crowd.checked===152&&crowd.culled===149,'dense viewport fixture culling '+JSON.stringify(crowd));
    check(magicLookups===1&&shotLookups===1&&wallLookups===1,'culled effects skip image/crop requests');
    check(JSON.stringify(lengths)===JSON.stringify([world.nativeEffects.length,world._sourceProjectiles.length,world._sourceWalls.length]),'renderer must not remove queues');
    $('lightPreviewToggle').click();lightingBegin();
    const lit=Object.entries(D.nativeLighting.categories.magicEffects).find(([k,v])=>BBTKLighting.profile(v)&&D.content.effects[Number(k)-1]&&!world.isCaptureEffect(Number(k)-1)&&v[0]>=2);
    check(lit,'actual light-emitting magic');
    const raw=lit[1],litId=Number(lit[0])-1;
    const lx=width/zoom+1,ly=height/(2*zoom)-16;
    check(!BBTKLighting.effectVisible(width,height,zoom,lx,ly,32,32),'offscreen sprite rectangle');
    check(renderEffectVisible('magic',litId,lx,ly,player.z,32,32),'light overlap preserves offscreen effect');
    lightingFinish();$('lightPreviewToggle').click();
   }finally{if(lightingEnabled)$('lightPreviewToggle').click();world.ballVisuals=oldBallVisuals;world.nativeEffects=oldEffects;world._sourceProjectiles=oldProjectiles;world._sourceWalls=oldWalls;world._sourceClones=oldClones;world.timedMoveValid=oldValid;nativeImage=oldImage;worldNativeCell=oldCell;viewPlayer=oldView;}
   const member=world.team[world.active],oldKey=member.key,oldHP=member.hp,oldZ=player.z,oldPetZ=world.pet.z,oldSummoned=world.summoned;
   const flashSpecies=Object.values(world.catalog).find(s=>String(s.dex?.hm||'').split(/\r?\n/).some(h=>h.trim()==='Flash'));
   check(flashSpecies,'actual source HM catalog');
   let flashPriority;
   try{
    member.key=flashSpecies.key;member.hp=100;world.summoned=true;world.pet.z=player.z;
    openFieldCommands();const use=[...$('fieldCommands').querySelectorAll('button')].find(b=>b.textContent==='Dùng Flash');
    check(use&&!use.disabled,'Other menu exposes Flash');use.click();
    check(JSON.stringify(world.flashLight())==='[8,215]','actual Other menu activates source Flash');
    $('lightPreviewToggle').click();let flashSources=[];
    try{
     lightingFinish=function(){flashSources=lightingFrame?.sources.filter(s=>s.kind==='flash')||[];return oldFinish();};
     draw();const pos=motion.sample('pet',world.pet,world.clock),[sx,sy]=screen(pos.x,pos.y,world.pet.z);
     check(flashSources.length===1,'one actual Flash source in draw');
     check(Math.abs(flashSources[0].cx-(sx+16)*zoom)<1&&Math.abs(flashSources[0].cy-(sy+16)*zoom)<1,'light follows companion');
     check(flashSources[0].profile.rgb.join(',')==='255,255,255'&&flashSources[0].profile.radiusTiles===8,'source light profile');
     // Render-only saturation fixture; the Flash value comes from the actual
     // Other action above. Fill all 128 slots close to the center, then add
     // Flash at an edge whose radius still overlaps the screen.
     lightingBegin();const cx=width/(2*zoom)-16,cy=height/(2*zoom)-16;
     for(let i=0;i<128;i++)check(lightingFrame.add([1,30],cx+i%16-8,cy+Math.floor(i/16)-4,player.z,'magic'),'unique ordinary fixture');
     check(lightingFrame.sources.length===128,'ordinary saturation');
     const edge=width/zoom+16;
     check(lightingFrame.add(world.flashLight(),edge,cy,player.z,'flash'),'visible edge Flash replaces ordinary source');
     lightingFrame.add([1,5],cx,cy,player.z,'magic');
     check(lightingFrame.sources.length===128&&lightingFrame.keys.size===128,'unchanged budget');
     check(lightingFinish()===128&&lightingFlashComposed&&flashSources.length===1,'Flash reaches actual compositor under saturation');
     lightingBegin();
     check(lightingFrame.add(world.flashLight(),cx,cy,player.z,'item'),'coincident ordinary light');
     check(lightingFrame.add(world.flashLight(),cx+.01,cy,player.z,'flash'),'coincident Flash promotion');
     check(!lightingFrame.add(world.flashLight(),cx,cy,player.z,'item'),'no duplicate light');
     check(lightingFinish()===1&&lightingFlashComposed&&flashSources.length===1,'one promoted source composed');
     flashPriority={saturatedSources:128,retainedFlash:1,coincidentSources:1,composed:true};
    }finally{lightingFinish=oldFinish;$('lightPreviewToggle').click();}
    // Explicit cave-floor fixture, not a real cave-map visit.
    player.z=world.pet.z=8;motion.clear();
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.restore();
    lightingBegin();check(!!lightingFrame&&!lightingEnabled,'cave Flash independent of Settings');
    check(lightingFrame.add(world.flashLight(),width/(2*zoom)-16,height/(2*zoom)-16,8,'flash'),'Flash pixel fixture');
    check(lightingFinish()===1&&lightingFlashComposed,'cave light composed');
    const center=Array.from(ctx.getImageData(Math.floor(width/2),Math.floor(height/2),1,1).data);
    check(center.slice(0,3).every(v=>v>=250),'white Flash pixel');
    check(world.toggleFlash(),'toggle off');lightingBegin();check(!lightingFrame&&!lightingBuffer,'Flash off releases compositor');
    check(world.save().version===1&&!world.save().story?.flash,'no new Flash save flag');
   }finally{closeFieldCommands();world._fieldFlash=null;member.key=oldKey;member.hp=oldHP;player.z=oldZ;world.pet.z=oldPetZ;world.summoned=oldSummoned;motion.clear();}
   return {source:key,raw,profile,dimensions,pixel,mapSources:observed.length,cached,crowd,flashPriority};
  });
  for(const [width,height] of [[844,390],[1280,900]]){
   await page.setViewportSize({width,height});
   const sizes=await page.evaluate(()=>{resize();$('lightPreviewToggle').click();draw();const sizes=lightingBuffer?[lightingBuffer.width,lightingBuffer.height]:[];$('lightPreviewToggle').click();return sizes;});
   assert.equal(sizes.length,2);assert(sizes.every(n=>n>0&&n<=512));
  }
  assert.deepEqual(errors,[]);
  fs.mkdirSync(path.resolve(__dirname,'../test-results'),{recursive:true});
  fs.writeFileSync(path.resolve(__dirname,'../test-results/native-light-preview.json'),JSON.stringify(result,null,2));
  console.log('PASS official native light compositor, real map hook, source pixel, floor isolation, release, portrait/landscape/desktop bounds',JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

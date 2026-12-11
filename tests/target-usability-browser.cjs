/* Built game: real pointer input and rendered-position hit regions. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 await p.evaluate(async()=>{
  await D.world.around(1011,995,7);world=new BBTKCore.World(D);Object.assign(world.player,{x:1011,y:995,z:7});world.placePet();world.wild=[];world._sourceMonsters=true;world.team[0].level=30;
  // Isolate pointer and selection behavior; real renderer and real actor
  // motion interpolation, but no wild AI or player movement during input.
  world.tick=()=>{};world.move=()=>false;motion.clear();paused=false;
  const points=[];
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
   const q={x:world.player.x+dx,y:world.player.y+dy,z:7};
   if(Math.max(Math.abs(dx),Math.abs(dy))>=2&&world.canWalk(q.x,q.y,q.z)&&!world.safe(q)&&!world.occupiedNpc(q.x,q.y,q.z)&&world.lineOfSight(world.player,q))points.push(q);
  }
  const pair=points.map(a=>[a,points.find(b=>b.y===a.y&&b.x===a.x+1)]).find(p=>p[1]&&p[0].y<=world.player.y);
  if(!pair)throw Error('No legal adjacent target fixture');
  window.__targetPair=pair;draw();window.__targetActor=world.spawnLocal('rattata',10,pair[0],{peaceful:true});world.cancelTarget();renderUI();
  // No intervening draw: HUD must use the current visible tile rather than stale sprite cache.
  if(renderedWildActors.has(__targetActor)||$('cycleTarget').hidden||!world.manualTargets().includes(__targetActor))throw Error('Newly spawned visible actor unavailable before next frame');
  draw();
 });
 assert(await p.locator('#cycleTarget').isVisible(),'one visible enemy must expose selector');
 await p.locator('#cycleTarget').tap();assert(await p.evaluate(()=>world.target===__targetActor));
 assert.equal(await p.locator('#cycleTarget span').textContent(),'Đổi đích');
 await p.evaluate(()=>{world.cancelTarget();draw();renderUI();});
 const point=await p.evaluate(()=>{
  Object.assign(__targetActor,__targetPair[1]);draw();
  const h=renderedWildHits.find(h=>h.actor===__targetActor);if(!h)throw Error('Missing last-drawn hit');
  const px=h.cx,py=(h.body.top+h.body.bottom)/2,r=canvas.getBoundingClientRect();
  if(Math.floor((px-centerX)/32+viewPlayer.x)===__targetActor.x)throw Error('Fixture did not separate rendered and logical X');
  const q={x:r.left+px*zoom*r.width/canvas.width,y:r.top+py*zoom*r.height/canvas.height};
  if(document.elementFromPoint(q.x,q.y)!==canvas)throw Error('Fixture obscured by UI');
  return q;
 });
 await p.touchscreen.tap(point.x,point.y);assert(await p.evaluate(()=>world.target===__targetActor),'Tap interpolated old sprite position');
 await p.evaluate(()=>{world.cancelTarget();draw();renderUI();});
 const cdp=await p.context().newCDPSession(p),pad=await p.locator('#movePad').boundingBox(),joystick={id:1,x:pad.x+pad.width/2+20,y:pad.y+pad.height/2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joystick]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joystick,{id:2,...point}]});
 // CDP touchEnd identifies the released contact. Keep joystick held.
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{id:2,...point}]});
 assert(await p.evaluate(()=>touchState.pointerId!==null),'Target tap preserves held joystick');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert(await p.evaluate(()=>world.target===__targetActor),'Second-finger canvas tap while joystick held');
 // A short tap on a moving creature locks the actor seen at finger-down,
 // not the ground left behind. No world tick runs in this fixture.
 await p.evaluate(()=>{world.cancelTarget();Object.assign(__targetActor,__targetPair[0]);motion.clear();draw();renderUI();});
 const press=await p.evaluate(()=>{const h=renderedWildHits.find(h=>h.actor===__targetActor),r=canvas.getBoundingClientRect();return{x:r.left+h.cx*zoom*r.width/canvas.width,y:r.top+(h.body.top+h.body.bottom)/2*zoom*r.height/canvas.height};});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,...press}]});
 await p.evaluate(()=>{Object.assign(__targetActor,__targetPair[1]);motion.entries.delete('wild:'+__targetActor.id);draw();});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert(await p.evaluate(()=>world.target===__targetActor),'Actor moved between pointerdown and pointerup');
 // A finger that drags away and back is not a tap, even if it ends at
 // the original point. Neither the pointerup nor its ghost may select.
 await p.evaluate(()=>{world.cancelTarget();Object.assign(__targetActor,__targetPair[0]);motion.clear();draw();renderUI();});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:4,...press}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:4,x:press.x+24,y:press.y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:4,...press}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert(await p.evaluate(()=>world.target===null),'Drag-return must not trigger selection');
 await p.touchscreen.tap(press.x,press.y);
 assert(await p.evaluate(()=>world.target===__targetActor),'A fresh touch after drag remains responsive');
 const retention=await p.evaluate(()=>{
  const a=__targetActor,old={...a},oldSight=world.lineOfSight,oldView=world.farmViewportContains;
  world.nextBasic=world.nextPetStep=Infinity;world.pendingCast=null;
  a.x=world.player.x+6;a.y=world.player.y;
  world.farmViewportContains=()=>false;world.lineOfSight=()=>false;world.tickPet();
  const kept=world.target===a;world.lineOfSight=oldSight;world.farmViewportContains=oldView;
  Object.assign(a,old);world.tickPet();const recovered=world.target===a;
  a.z=world.player.z+1;world.tickPet();const released=world.target===null;Object.assign(a,old);draw();renderUI();return{kept,recovered,released};
 });
 assert.deepEqual(retention,{kept:true,recovered:true,released:true});
 await p.setViewportSize({width:844,height:390});await p.evaluate(()=>{draw();renderUI();});assert(await p.locator('#cycleTarget').isVisible());
 await p.keyboard.press('Tab');assert(await p.evaluate(()=>world.target===__targetActor),'Keyboard still selects singleton');
 // Use the actual installed Shiny skin and renderer, not just a flag.
 const shinyPoint=await p.evaluate(()=>{
  world.cancelTarget();const a=__targetActor,key=D.shinyRules.byBase[a.name];
  if(!key||!world.catalog[key]?.shiny)throw Error('Missing installed Shiny target skin');
  a.shiny=true;a.shinyKey=key;a.shinyPower=20;Object.assign(a,__targetPair[0]);motion.clear();draw();renderUI();
  if(!world.manualTargets().includes(a)||world.farmTargets().includes(a))throw Error('Shiny manual/auto target classification');
  const h=renderedWildHits.find(h=>h.actor===a),r=canvas.getBoundingClientRect();if(!h)throw Error('Missing rendered Shiny');
  return {x:r.left+h.cx*zoom*r.width/canvas.width,y:r.top+(h.body.top+h.body.bottom)/2*zoom*r.height/canvas.height};
 });
 await p.touchscreen.tap(shinyPoint.x,shinyPoint.y);assert(await p.evaluate(()=>world.target===__targetActor&&world.manualTargetHeld()&&!world.autoAttack),'Actual Shiny touch lock');
 await p.evaluate(()=>{world.cancelTarget();renderUI();});await p.keyboard.press('Tab');assert(await p.evaluate(()=>world.target===__targetActor&&world.manualTargetHeld()),'Actual Shiny Tab lock');
 await p.evaluate(()=>{world.cancelTarget();renderUI();});await p.locator('#cycleTarget').tap();assert(await p.evaluate(()=>world.target===__targetActor&&world.manualTargetHeld()),'Actual Shiny HUD lock');
 await p.screenshot({path:'test-results/target-usability-landscape.png'});assert.deepEqual(errors,[]);
 console.log(JSON.stringify({singleTargetButton:true,spawnBeforeNextDraw:true,interpolatedSpriteTap:true,joystickSecondaryTouch:true,actorMovedDuringTap:true,dragReturnRejected:true,temporaryOcclusionRetention:true,floorRelease:true,keyboard:true,physicalPhone:false,fixture:'Source map approach; isolated actor motion/input'}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

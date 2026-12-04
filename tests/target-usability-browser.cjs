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
  window.__targetPair=pair;window.__targetActor=world.spawnLocal('rattata',10,pair[0],{peaceful:true});world.cancelTarget();draw();renderUI();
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
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[joystick]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert(await p.evaluate(()=>world.target===__targetActor),'Second-finger canvas tap while joystick held');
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
 await p.screenshot({path:'test-results/target-usability-landscape.png'});assert.deepEqual(errors,[]);
 console.log(JSON.stringify({singleTargetButton:true,interpolatedSpriteTap:true,joystickSecondaryTouch:true,temporaryOcclusionRetention:true,floorRelease:true,keyboard:true,physicalPhone:false,fixture:'Source map approach; isolated actor motion/input'}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

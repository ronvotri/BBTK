/* Actual source terrain and movement scheduler, headless touch + mouse. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const setup=await p.evaluate(async()=>{
  await D.world.around(1011,995,7);
  world=new BBTKCore.World(D);world.wild=[];world._sourceMonsters=true;world.nextBasic=Infinity;
  let route=null;
  for(let y=989;y<=1001&&!route;y++)for(let x=1005;x<=1017&&!route;x++)for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
   const cells=Array.from({length:6},(_,i)=>({x:x+(i-1)*dx,y:y+(i-1)*dy,z:7}));
   if(cells.every(q=>world.playerTileClear(q.x,q.y,q.z)&&!world.manualSpecial(q.x,q.y,q.z)&&!world.safe(q))){route={x,y,z:7,dx,dy};break;}
  }
  if(!route)throw Error('No actual clear source corridor');
  Object.assign(world.player,{x:route.x,y:route.y,z:7});world.placePet();world.path=[];motion.clear();paused=false;resetTouch();
  walkWorld=world;walkFloor=7;walkAt=world.clock;walkRetry=false;walkIntent='';world._manualAssist=null;draw();renderUI();
  window.__joyRoute=route;return{...route,steps:world.steps};
 });
 const point=async(dx,dy)=>{const r=await p.locator('#movePad').boundingBox();return{x:r.x+r.width/2+dx*24,y:r.y+r.height/2+dy*24};};
 const start=await point(setup.dx,setup.dy);
 // Same JS turn is deliberate: guarantee neither input can be sampled by RAF.
 // The next real frame must consume exactly one step through moveWithIntent.
 await p.evaluate(pt=>{
  walkAt=world.clock;walkRetry=false;const pad=$('movePad');
  for(const type of ['pointerdown','pointerup'])pad.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:777,pointerType:'touch',clientX:pt.x,clientY:pt.y,button:0}));
  if(!shortJoystickTap||touchState.pointerId!==null)throw Error('Short pulse not captured');
 },start);
 await p.waitForFunction(n=>world.steps===n+1,setup.steps);
 await p.waitForTimeout(550);
 assert.deepEqual(await p.evaluate(()=>[world.player.x,world.player.y,world.steps,touchState.pointerId]),[setup.x+setup.dx,setup.y+setup.dy,setup.steps+1,null]);
 // Releasing an unpolled touch during an active step is NOT an input buffer.
 const busy=await p.evaluate(pt=>{
  walkAt=world.clock+375;const pad=$('movePad'),before=world.steps;
  for(const type of ['pointerdown','pointerup'])pad.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:778,pointerType:'touch',clientX:pt.x,clientY:pt.y,button:0}));
  if(shortJoystickTap)throw Error('Busy pulse incorrectly queued');return before;
 },start);
 await p.waitForTimeout(480);assert.equal(await p.evaluate(()=>world.steps),busy);
 const cdp=await p.context().newCDPSession(p),joy={id:1,...start},skill=p.locator('#skills .skill').first();
 await p.evaluate(()=>{walkAt=world.clock;window.__joyCasts=0;const cast=world.cast.bind(world);world.cast=slot=>{window.__joyCasts++;return cast(slot);};});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joy]});
 await p.waitForFunction(n=>world.steps>n,busy);
 const held=await p.evaluate(()=>world.steps),owner=await p.evaluate(()=>touchState.pointerId);
 const sb=await skill.boundingBox(),second={id:2,x:sb.x+sb.width/2,y:sb.y+sb.height/2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joy,second]});
 // CDP touchEnd lists the contacts to release, not the contacts to retain.
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[second]});
 assert.equal(await p.evaluate(()=>touchState.pointerId),owner,'Releasing the skill finger retains the exact joystick pointer');
 assert(await p.evaluate(()=>__joyCasts===1&&touchState.pointerId!==null),'Skill tap must not release joystick');
 await p.waitForFunction(n=>world.steps>n,held);
 // Return to neutral while still holding, then reverse. Actual terrain stays
 // legal, no walk speed or diagonal timing modification.
 const neutral=await point(0,0);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,...neutral}]});
 await p.waitForFunction(()=>touchState.dx===0&&touchState.dy===0&&touchState.pointerId!==null);
 const atNeutral=await p.evaluate(()=>world.steps);await p.waitForTimeout(450);assert.equal(await p.evaluate(()=>world.steps),atNeutral);
 const reverse=await point(-setup.dx,-setup.dy),before=await p.evaluate(()=>({x:world.player.x,y:world.player.y,steps:world.steps}));
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,...reverse}]});
 await p.waitForFunction(n=>world.steps>n,before.steps);
 assert(await p.evaluate(({before,dx,dy})=>(world.player.x-before.x)*dx+(world.player.y-before.y)*dy<0,{before,dx:setup.dx,dy:setup.dy}));
 // Rotate inside the same mobile breakpoint while pointer is still held.
 await p.setViewportSize({width:844,height:390});await p.waitForFunction(()=>touchState.pointerId===null&&touchState.index===-1);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const stopped=await p.evaluate(()=>world.steps);await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>world.steps),stopped);
 // Drag away and back over a skill is not a tap. Fresh touch, then real mouse
 // at the same button within the old 700ms ghost interval both must work.
 const box=await skill.boundingBox(),q={x:box.x+box.width/2,y:box.y+box.height/2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,...q}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:3,x:q.x-28,y:q.y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:3,...q}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await p.evaluate(()=>__joyCasts),1,'Drag-return must not cast');
 await skill.tap();assert.equal(await p.evaluate(()=>__joyCasts),2);
 await p.mouse.click(q.x,q.y);assert.equal(await p.evaluate(()=>__joyCasts),3,'Genuine mouse click after touch cannot be swallowed');
 // Pointer release away from the pad (capture failure synthetic fixture).
 await p.evaluate(()=>{
  const pad=$('movePad'),g=joystickGeometry();
  pad.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:779,pointerType:'touch',clientX:g.x+20,clientY:g.y}));
  joystickPress.polled=true;
  document.body.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,cancelable:true,pointerId:779,pointerType:'touch',clientX:g.x+200,clientY:g.y}));
  if(touchState.pointerId!==null||touchState.dx||touchState.dy||shortJoystickTap)throw Error('Outside release left joystick stuck');
 });
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({shortTapOneStep:true,busyTapNotBuffered:true,actualHoldAndSkill:true,neutralStops:true,reverse:true,rotateReleases:true,dragReturnRejected:true,mouseAfterTouch:true,outsideRelease:true,sourceCorridor:setup,physicalPhone:false}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

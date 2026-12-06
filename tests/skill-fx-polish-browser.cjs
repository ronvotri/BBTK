const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const cast=await p.evaluate(async()=>{
  paused=true;closeOwnedWindows();paused=true;await D.world.around(1011,995,7);
  const owner=D.species.find(s=>BBTKBalance.profile(s).active.some(m=>m.move.toLowerCase()==='thunder wave'));if(!owner)throw Error('No actual active Thunder Wave');
  world.team[0].key=owner.key;world.team[0].level=100;world.team[0].hp=100;world.team[0].statuses={};Object.assign(world.player,{x:1011,y:995,z:7});world.summoned=true;world.placePet();world.healCooldowns();world.castReadyAt=world.swapUntil=0;world.wild=[];world._sourceMonsters=true;world._timedMoves=[];world._sourceBuffs=null;world.effects=[];world.nativeEffects=[];world.ballVisuals=[];world.clock=0;world.nextBasic=world.nextPetStep=Infinity;world.setAutoAttack(false);world.random=()=>.19;
  const spot=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:world.pet.x+dx,y:world.pet.y+dy,z:7})).find(q=>world.canWalk(q.x,q.y,q.z)&&!world.safe(q)&&world.lineOfSight(world.pet,q)&&!world.occupiedNpc(q.x,q.y,q.z));if(!spot)throw Error('No Thunder Wave target tile');
  const target=world.spawnLocal('rattata',30,spot,{peaceful:true});Object.assign(target,{hp:1000,maxHp:1000,attackAt:Infinity,nextSkillAt:Infinity,wanderAt:Infinity,stepAt:Infinity});world.selectTarget(target.id);const slot=world.activeMoves().findIndex(m=>m.move.toLowerCase()==='thunder wave');
  if(!world.cast(slot)||world.target!==target)throw Error('Thunder Wave cast/target');for(let i=0;i<4&&!world.nativeEffects.length;i++)world.tick(100);
  const ids=[...new Set(world.nativeEffects.map(e=>e.id))];if(!ids.length)throw Error('Missing Thunder Wave source FX');
  const id=ids[0],m=D.content.effects[id],im=nativeImage('effects',id);await im.decode();
  // Pick a visible actual frame, not an empty first animation cell.
  const c=document.createElement('canvas');c.width=m.w;c.height=m.h;const g=c.getContext('2d',{willReadFrequently:true});let frame=-1;
  for(let n=0;n<m.frames;n++){g.clearRect(0,0,m.w,m.h);g.drawImage(im,n*m.w,0,m.w,m.h,0,0,m.w,m.h);const bytes=g.getImageData(0,0,m.w,m.h).data;if(bytes.some((v,i)=>i%4===3&&v)){frame=n;break;}}
  if(frame<0)throw Error('Empty original Thunder Wave sheet');
  queueMagicFrame(id,frame,true);return {id,frame,ids,owner:owner.key,hp:target.hp,statuses:Object.keys(target.statuses||{}),dimensions:[m.w,m.h,m.frames]};
 });
 await p.waitForFunction(({id,frame})=>magicFrames.entries.has(id+':'+frame),cast,{timeout:30000});
 const perf=await p.evaluate(({id,frame})=>{
  const check=(v,m)=>{if(!v)throw Error(m);},m=D.content.effects[id],im=nativeImage('effects',id),before={...magicStats};
  ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
   ctx.clearRect(0,0,m.w,m.h);ctx.drawImage(im,frame*m.w,0,m.w,m.h,0,0,m.w,m.h);const old=ctx.getImageData(0,0,m.w,m.h).data.slice();
   ctx.clearRect(0,0,m.w,m.h);check(drawMagicFrame(id,frame,m.w-32,m.h-32),'Cached render');const after=ctx.getImageData(0,0,m.w,m.h).data;
   check(old.every((v,i)=>v===after[i]),'Cached FX changed pixels');
   for(let i=0;i<40;i++)drawMagicFrame(id,frame,m.w-32,m.h-32);
   check(magicStats.frameHits-before.frameHits===41&&magicStats.sheetDraws===before.sheetDraws&&magicStats.sheetLoads===before.sheetLoads&&magicStats.frameCrops===before.frameCrops,'Hot effect frame did redundant work');
  }finally{ctx.restore();}
  check(magicQueue.size<=128&&magicPriority.size<=magicQueue.size&&magicFrames.bytes<=magicFrames.maxBytes&&magicSheets.bytes<=magicSheets.maxBytes,'FX cache bounds');
  return {frameHits:magicStats.frameHits-before.frameHits,repeatedSheetDraws:magicStats.sheetDraws-before.sheetDraws,pixelsIdentical:true,sheetBytes:magicSheets.bytes,frameBytes:magicFrames.bytes};
 },cast);
 const ball=await p.evaluate(async()=>{
  const check=(v,m)=>{if(!v)throw Error(m);},member=world.team[0],mapping={2147:5,2644:8,2642:17,2645:11,2146:14,12645:2,12646:2},styles={2222:5,2655:8,2651:17,2653:11,2220:14,11624:21,11621:19,11618:18,11627:20,12647:2,12650:2};
  for(const [ball,id]of Object.entries(mapping)){member.ballStyle=0;member.caughtBall=Number(ball);check(world.ballVisualId(member)===id,'Capture ball effect '+ball);}
  for(const [style,id]of Object.entries(styles)){member.ballStyle=Number(style);check(world.ballVisualId(member)===id&&D.content.effects[id],'Style effect '+style);}
  member.ballStyle=0;member.caughtBall=2147;world.ballVisuals=[];world.nativeEffects=[];world.captureEffects=[];world.summoned=true;world.toggleSummon();
  check(!world.summoned&&world.ballVisuals.at(-1)?.id===5&&world.ballVisuals.at(-1).mode==='recall','Original recall');
  world.toggleSummon();const e=world.ballVisuals.at(-1);check(world.summoned&&e.id===5&&e.mode==='release'&&e.x===world.pet.x&&e.y===world.pet.y&&e.z===world.pet.z,'Original release anchor');
  const im=nativeImage('effects',5);await im.decode();check(im.naturalWidth>0,'Decoded source release asset');const copy=world.save();
  check(!Object.hasOwn(copy,'ballVisuals')&&!world.nativeEffects.length&&!world.captureEffects.length,'Release must be separate from catch/combat/save');
  world.team.push({...member,key:'rattata',caughtBall:2642,ballStyle:0});world.swapUntil=0;check(world.choose(1),'Actual party swap');check(world.ballVisuals.at(-1).id===17&&world.ballVisuals.at(-1).mode==='release','Great Ball swap FX');
  const duration=e.until-e.born;world.wild=[];world.nativeEffects=[];world.nextPetStep=Infinity;for(let i=0;i<20;i++)world.tick(250);check(!world.ballVisuals.length,'Transient FX expire');
  return {mapping,styles,duration,saveVersion:copy.version,actualSourceSprite:true};
 });
 assert.deepEqual(errors,[]);console.log('PASS Thunder Wave real cast and exact cached pixels, no repeated sheet draws, original goback.lua ball variants/recall/release/swap and transient save1',JSON.stringify({cast,perf,ball,physicalHardware:false}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

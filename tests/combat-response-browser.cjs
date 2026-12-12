/* Source-map fixture, real built game and real touch/keyboard. No physical device. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const setup=await p.evaluate(async()=>{
  await D.world.around(1011,995,7);world=new BBTKCore.World(D);Object.assign(world.player,{x:1011,y:995,z:7});world.wild=[];world._sourceMonsters=true;
  const owner=D.species.find(s=>BBTKCombat.profile(s).active.some(m=>m.move==='Lick'));if(!owner)throw Error('Source Lick owner missing');
  Object.assign(world.team[0],{key:owner.key,level:100,hp:100,sizeScale:1});world.placePet();world.nextBasic=world.nextPetStep=Infinity;world.tick=()=>{};world.move=()=>false;motion.clear();paused=false;
  const slot=world.activeMoves().findIndex(m=>m.move==='Lick'),move=world.activeMoves()[slot],far=[];
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
   const q={x:world.pet.x+dx,y:world.pet.y+dy,z:7};
   if(world.distance(world.pet,q)===2&&world.distance(world.player,q)<=5&&world.canWalk(q.x,q.y,q.z)&&!world.safe(q)&&!world.occupiedNpc(q.x,q.y,q.z)&&world.distance(world.player,q)>0&&world.lineOfSight(world.player,q))far.push(q);
  }
  const q=far.find(q=>[[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dy])=>{const c={x:q.x+dx,y:q.y+dy,z:7};return world.canWalk(c.x,c.y,c.z)&&!world.safe(c)&&!world.occupiedNpc(c.x,c.y,c.z)&&world.distance(world.player,c)>0&&world.lineOfSight(c,q)&&world.sourceCastPosition(move,c,q)&&world.findPathFrom(world.pet,c.x,c.y,c.z,1500).length>0;}));
  if(!q)throw Error('No source contact fixture');
  const enemy=world.spawnLocal('rattata',30,q,{peaceful:true,sizeScale:1});enemy.hp=enemy.maxHp=1000;enemy.wanderAt=Infinity;world.selectTarget(enemy.id);window.__approachEnemy=enemy;window.__approachSlot=slot;
  draw();renderUI();return{slot,owner:owner.name};
 });
 const skill=p.locator('#skills .skill').nth(setup.slot);
 await skill.tap();assert(await p.evaluate(()=>world.pendingCast?.index===world.activeMoves()[__approachSlot].index&&world.cooldownLeft(__approachSlot)===0));
 assert(await skill.locator('.skillQueued').isVisible());assert((await p.locator('.targetCastStatus').textContent()).includes('Lick'));
 await p.screenshot({path:'test-results/skill-pending-landscape.png'});
 await p.evaluate(()=>{window.__firstOrder=world.pendingCast;});await skill.tap();assert(await p.evaluate(()=>world.pendingCast===__firstOrder&&world.target===__approachEnemy));
 // Deterministic real pursuit steps against the genuine map and source skill.
 const result=await p.evaluate(()=>{
  world.nextPetStep=0;const a=__approachEnemy,start=[world.pet.x,world.pet.y];let steps=0;
  for(let i=0;i<100&&world.pendingCast;i++){const old={...world.pet};world.clock+=100;world.tickPet();if(world.distance(old,world.pet)>1)throw Error('Pet teleported');if(world.distance(old,world.pet))steps++;}
  renderUI();return{steps,range:world.distance(world.pet,a),cooldown:world.cooldownLeft(__approachSlot),same:world.target===a,pending:!!world.pendingCast,start};
 });
 assert(result.steps>0&&result.range===1&&result.cooldown>0&&result.same&&!result.pending);assert(!(await skill.locator('.skillQueued').isVisible()));
 await p.evaluate(()=>{world.setAutoAttack(false);world.holdManualCombat();window.__cooldownBefore=world.combatBank()[world.activeMoves()[__approachSlot].index];});
 await p.keyboard.press('F'+(setup.slot+1));assert(await p.evaluate(()=>{const m=world.activeMoves()[__approachSlot];return world.target===__approachEnemy&&!world.manualTargetHeld()&&!world.autoAttack&&!world.pendingCast&&world.combatBank()[m.index]===__cooldownBefore;}),'Cooling skill resumes basic attack, target and cooldown preserved');
 // Second finger on skill while joystick is held must still reach the same
 // input pipeline once. Reset only QA cooldown/clock; no change to live rules.
 await p.evaluate(()=>{const m=world.activeMoves()[__approachSlot];world.combatBank()[m.index]=0;world.castReadyAt=0;world.nextBasic=Infinity;window.__pressCount=0;const cast=world.cast.bind(world);world.cast=slot=>{window.__pressCount++;return cast(slot);};renderUI();});
 const cdp=await p.context().newCDPSession(p),pad=await p.locator('#movePad').boundingBox(),sb=await skill.boundingBox(),joystick={id:1,x:pad.x+pad.width/2+18,y:pad.y+pad.height/2};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joystick]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joystick,{id:2,x:sb.x+sb.width/2,y:sb.y+sb.height/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{id:2,x:sb.x+sb.width/2,y:sb.y+sb.height/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert(await p.evaluate(()=>__pressCount===1&&world.target===__approachEnemy),'One secondary skill touch, one cast request');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({owner:setup.owner,move:'Lick',queuedLabel:true,repeatedOrder:true,pursuit:result,cooldownFeedback:true,joystickSkillOnce:true,physicalPhone:false,fixture:'Real map/skill with controlled actor and clock'}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

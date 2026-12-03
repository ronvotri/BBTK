const {chromium}=require('./gameplay-browser.cjs'),path=require('path'),assert=require('assert'),{pathToFileURL}=require('url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
 const results=await page.evaluate(async()=>{paused=true;await D.world.around(1011,995,7);const records=[];
 for(const name of ['Seed Bomb','Water Sport','Rain Dance']){
  const owner=D.species.find(s=>BBTKBalance.profile(s).active.some(m=>m.move===name));if(!owner)throw Error('No actual owner '+name);world.team[0].key=owner.key;world.team[0].level=100;world.team[0].hp=10;Object.assign(world.player,{x:1011,y:995,z:7});world.summoned=true;world.placePet();world.healCooldowns();world.castReadyAt=world.swapUntil=0;world.wild=[];world._sourceMonsters=true;world._timedMoves=[];world._sourceProjectiles=[];world.effects=[];world.nativeEffects=[];world.popups=[];world.captureEffects=[];world.fieldEffects=[];world.clock=0;world.nextBasic=world.nextPetStep=Infinity;world.setAutoAttack(false);world.random=()=>.3;
  let spot=null;for(const [dx,dy]of [[1,0],[0,1],[-1,0],[0,-1]]){const p={x:world.pet.x+dx,y:world.pet.y+dy,z:7};if(world.canWalk(p.x,p.y,p.z)&&!world.safe(p)&&world.lineOfSight(world.pet,p)&&!world.occupiedNpc(p.x,p.y,p.z)){spot=p;break;}}if(!spot)throw Error('No actual test tile');const t=world.spawnLocal('pidgey',25,spot,{peaceful:true});Object.assign(t,{hp:1000,maxHp:1000,attackAt:Infinity,nextSkillAt:Infinity,stepAt:Infinity,wanderAt:Infinity});world.selectTarget(t.id);const slot=world.activeMoves().findIndex(m=>m.move===name);if(!world.cast(slot))throw Error(name+' did not cast');
  const shot=world._sourceProjectiles[0];if(!shot)throw Error(name+' no native projectile');const entry=D.nativeWorld.projectiles[shot.id];await worldNativeSheet('projectiles',String(shot.id),entry,0).decode();const [px,py]=BBTKProjectiles.pattern(shot.from,shot.to),cell=worldNativeCell('projectiles',String(shot.id),entry,BBTKNativeWorld.rect(entry.meta,0,px,py));if(!cell)throw Error('Missing projectile pixels');
  // Direct renderer calls bypass draw()'s camera refresh. Pin the camera to
  // the actual projectile at the sampled flight time, not a stale startup
  // camera or a different shot position from an animation frame.
  const shots=world._sourceProjectiles,oldView=viewPlayer,oldClock=world.clock;world._sourceProjectiles=[shot];
  const sampleAt=shot.born+Math.min(10,(shot.until-shot.born)/2),tFlight=(sampleAt-shot.born)/(shot.until-shot.born);
  const flightView={...world.player,x:shot.from.x+(shot.to.x-shot.from.x)*tFlight,y:shot.from.y+(shot.to.y-shot.from.y)*tFlight,z:shot.from.z};
  const old=ctx.drawImage;let draws=0;ctx.drawImage=function(...a){if(a[0]===cell)draws++;return old.apply(this,a);};
  let before,after,offscreen,reentered;
  try{
   viewPlayer=flightView;world.clock=shot.born-1;drawSourceProjectiles();before=draws;
   world.clock=sampleAt;drawSourceProjectiles();after=draws-before;
   viewPlayer={...flightView,x:flightView.x+100,y:flightView.y+100};
   drawSourceProjectiles();offscreen=draws-before-after;
   viewPlayer=flightView;const prior=draws;drawSourceProjectiles();reentered=draws-prior;
   if(world._sourceProjectiles.length!==1||world._sourceProjectiles[0]!==shot)throw Error('Renderer mutated projectile queue');
  }finally{ctx.drawImage=old;world._sourceProjectiles=shots;world.clock=oldClock;viewPlayer=oldView;}
  for(let i=0;i<18;i++)world.tick(25);if(t.hp>=1000||world.target!==t)throw Error(name+' damage/lock failed');records.push({name,owner:owner.key,projectile:shot.id,before,after,offscreen,reentered,damage:1000-t.hp,hp:world.team[0].hp});if(name==='Water Sport'){motion.clear();draw();}
 }
 return records;});for(const r of results){assert.equal(r.before,0,JSON.stringify(r));assert(r.after>0,JSON.stringify(r));assert.equal(r.offscreen,0,JSON.stringify(r));assert(r.reentered>0,JSON.stringify(r));assert(r.damage>0,JSON.stringify(r));}assert.equal(results[0].projectile,0);assert.equal(results[1].projectile,1);await page.screenshot({path:path.resolve(__dirname,'../test-results/seed-rain-native-projectiles.png')});assert.deepEqual(errors,[]);console.log('PASS actual active Seed Bomb/Water Sport/Rain Dance casts, original projectile0/1 PNG draw, delayed birth, offscreen/reentry and target lock',JSON.stringify(results));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});

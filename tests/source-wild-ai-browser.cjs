/* Actual source terrain and built AI. Controlled clock/level fixtures, no device claim. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const result=await p.evaluate(async()=>{
  await D.world.around(1011,995,7);world=new BBTKCore.World(D);world.wild=[];world._sourceMonsters=true;world.team[0].level=100;world.nextBasic=world.nextPetStep=Infinity;world.random=()=>0;
  const tick=world.tick.bind(world);world.tick=()=>{};paused=true;
  let lane;
  for(let y=988;y<1003&&!lane;y++)for(let x=1004;x<1019&&!lane;x++)for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){
   const cells=Array.from({length:5},(_,i)=>({x:x+dx*i,y:y+dy*i,z:7}));
   if(cells.every(q=>world.playerTileClear(q.x,q.y,q.z)&&!world.manualSpecial(q.x,q.y,q.z)&&!world.safe(q))&&world.lineOfSight(cells[1],cells[4])){lane={x,y,dx,dy};break;}
  }
  if(!lane)throw Error('No actual source ranged test lane');
  Object.assign(world.player,{x:lane.x,y:lane.y,z:7});Object.assign(world.pet,{x:lane.x+lane.dx,y:lane.y+lane.dy,z:7});
  const a=world.spawnLocal('abra',100,{x:lane.x+4*lane.dx,y:lane.y+4*lane.dy,z:7},{sourceName:'Abra 40-50'});Object.assign(a,{attackAt:1,stepAt:Infinity,nextSkillAt:Infinity});world.clock=1;
  if(world.sourceWildRange(a).join(',')!=='40,50'||world.sourceWildProfile(a).source!=='pokemon/psychic/abra.xml')throw Error('Level template was not recreated as source base species');
  tick(0);if(world.team[0].hp>=100||a.attackAt!==1941)throw Error('Original ranged interval/hit missing');
  const shots=(world._sourceProjectiles||[]).filter(s=>s.id===31);if(shots.length!==1)throw Error('Original range projectile31 missing');
  a.x=world.pet.x+lane.dx;a.y=world.pet.y+lane.dy;a.attackAt=Infinity;a.stepAt=0;
  let walked=0;for(let i=0;i<30;i++){const before={...a};tick(100);if(world.distance(before,a))walked++;if(world.distance(a,world.pet)===0||!world.canWalk(a.x,a.y,a.z))throw Error('Ranged collision broken');}
  if(world.distance(a,world.pet)!==3||!walked)throw Error('Ranged retreat did not settle at XML distance');
  const dragon=world.catalog.dragonite,pool=world.naturalWildMoves({name:'dragonite'});if(pool.length<=6||!pool.some(m=>m.move==='Sky Storm')||BBTKCombat.profile(dragon).active.length>6)throw Error('Wild and owned pools conflated');
  const transient=JSON.stringify(world.save());if(transient.includes('wildMoveReady'))throw Error('Transient AI leaked into save');
  // Real source-map helper actors; clock is held explicitly for deterministic gates.
  const q={x:world.pet.x+lane.dx,y:world.pet.y+lane.dy,z:7};world.wild=[];
  const ghost=world.spawnLocal('gastly',100,q),hide=world.naturalWildMoves(ghost).find(m=>m.move==='Invisible');world.random=()=>0;
  if(!world.castWildSupport(ghost,hide)||!world.sourceActorInvisible(ghost))throw Error('Source Hide missing');const ghp=ghost.hp;world.damage(ghost,10);if(ghost.hp!==ghp)throw Error('Hidden wild takes normal damage');world.clock+=2900;if(world.sourceActorInvisible(ghost))throw Error('Hide did not expire');
  world.wild=[];const sn=world.spawnLocal('snorlax',100,q);sn.attackAt=sn.stepAt=Infinity;sn.nextSkillAt=Infinity;world.actorStatuses(sn).sleep={remaining:10000};world.tickWildDefenses(sn);world.clock+=6000;const beforeSnore=world.team[0].hp;world.tickWildDefenses(sn);if(world.team[0].hp>=beforeSnore)throw Error('Sleeping Snore defense missing');
  const talk=world.naturalWildMoves(sn).find(m=>m.move==='Sleep Talk');sn.nextSkillAt=0;const select=world.chooseSourceWildSkill;world.chooseSourceWildSkill=()=>({move:talk,attempted:true});const beforeTalk=world.team[0].hp;tick(0);world.chooseSourceWildSkill=select;if(world.team[0].hp>=beforeTalk)throw Error('Sleeping Sleep Talk blocked');
  if(JSON.stringify(world.save()).includes('defenseAt'))throw Error('Wild defense timer saved');
  world.wild=[];world.team[0].hp=100;
  // Dense simulation uses actual map cells/actors, but refills companion HP
  // between samples to isolate costs rather than certify combat balance.
  world.wild=[];const species=['rattata','gastly','abra','pidgey'];let count=0;
  for(let y=world.player.y-6;y<=world.player.y+6&&count<40;y++)for(let x=world.player.x-6;x<=world.player.x+6&&count<40;x++){
   const q={x,y,z:7};if(!world.playerTileClear(x,y,7)||world.manualSpecial(x,y,7)||world.safe(q)||world.distance(q,world.player)<2||world.distance(q,world.pet)<1)continue;
   const w=world.spawnLocal(species[count%species.length],60,q);if(w){w.attackAt=world.clock+1;count++;}
  }
  const times=[],start=performance.now();for(let i=0;i<60;i++){world.team[0].hp=100;world.summoned=true;const at=performance.now();tick(100);times.push(performance.now()-at);if(world._wildPathsThisClock>8)throw Error('Unbounded AI path burst');draw();}
  if(count<20)throw Error('Dense source-map fixture too sparse');
  if((world._sourceProjectiles||[]).length>96||(world.nativeEffects||[]).length>40)throw Error('Effect queues exceeded original runtime bounds');
  return {lane,rangedSteps:walked,rangeInterval:1940,projectile:31,wildDragoniteMoves:pool.length,ownedActive:BBTKCombat.profile(dragon).active.length,crowd:{actors:count,ticks:60,elapsedMs:performance.now()-start,maxTickMs:Math.max(...times)},fixture:'Source terrain; controlled clock and level; crowd HP refills; not real phone or natural balance certification'};
 });
 assert.deepEqual(errors,[]);fs.writeFileSync('test-results/source-wild-ai-browser.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

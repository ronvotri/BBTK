const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
 const order=await p.evaluate(async()=>{
  await D.world.around(1011,995,7);world=new BBTKCore.World(D);world.wild=[];world._sourceMonsters=true;Object.assign(world.player,{x:1011,y:995,z:7});world.team[0].key='snorlax';world.team[0].level=100;world.team[0].hp=20;world.placePet();world.nextBasic=world.nextPetStep=Infinity;paused=false;motion.clear();keys.clear();renderUI();
  let rest=0,area=0;for(const s of Object.values(world.catalog)){const q=BBTKCombat.profile(s),r=s.moves.some(m=>m.move==='Rest');if(r){rest++;if(q.active[5]?.move!=='Rest')throw Error('Rest slot6 '+s.key);}const tail=r?q.active.slice(0,-1):q.active;let seen=false;for(const m of tail){if(BBTKCombat.isAreaMove(m))seen=true;else if(seen)throw Error('AOE ordering '+s.key);}if(seen)area++;}
  const expectedRest=new Set([...D.species,...D.extraSpecies].filter(s=>s.moves.some(m=>m.move==='Rest')).map(s=>s.key)),actualRest=new Set(Object.values(world.catalog).filter(s=>s.moves.some(m=>m.move==='Rest')).map(s=>s.key));if(expectedRest.size!==actualRest.size||[...expectedRest].some(k=>!actualRest.has(k)))throw Error('Lost original Rest species/form');const baseRest=D.species.filter(s=>s.moves.some(m=>m.move==='Rest'));if(!baseRest.length||baseRest.some(s=>!actualRest.has(D.shinyRules.byBase[s.key])))throw Error('Missing Shiny Rest form');return{rest,expectedRest:expectedRest.size,baseRest:baseRest.length,area,profiles:Object.keys(world.catalog).length};
 });
 await p.keyboard.press('F6');await p.waitForFunction(()=>world.team[0].hp===100&&world.actorStatuses(world.pet).sleep?.remaining>0);
 await p.evaluate(()=>{world.team[0].hp=20;world.team[0].statuses={};world._sourceRests=new Map();world.healCooldowns();world.castReadyAt=0;renderUI();});
 await p.locator('#skillRow button').nth(5).tap();await p.waitForFunction(()=>world.team[0].hp===100);
 const relay=await p.evaluate(()=>{
  paused=true;world=new BBTKCore.World(D);world.wild=[];world._sourceMonsters=true;Object.assign(world.player,{x:1011,y:995,z:7});world.placePet();world.team[0].level=100;world.nextBasic=world.nextPetStep=Infinity;world.random=()=>0;
  const q=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:world.pet.x+x,y:world.pet.y+y,z:7})).find(p=>world.playerTileClear(p.x,p.y,p.z)&&world.distance(p,world.player)>0&&!world.safe(p)&&world.lineOfSight(world.pet,p));if(!q)throw Error('No actual source terrain relay tile');
  const a=world.spawnLocal('pidgey',100,q);Object.assign(a,{hp:1000,maxHp:1000,attackAt:Infinity,nextSkillAt:Infinity,stepAt:Infinity,wanderAt:Infinity});world.selectTarget(a.id);
  const find=name=>{for(const s of D.species){const r=BBTKCombat.profile(s),m=[...r.active,...r.passive,...r.reserve].find(m=>m.move===name);if(m)return m;}throw Error(name);};
  world.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);const hp=world.team[0].hp;world.beginActorAction(world.pet,find('Harden'),650,world.pet);world.tick(0);if(!world.wildBuffValue(a,'defense')||world.team[0].hp!==hp)throw Error('Helper relay became damage');
  world.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);world.beginActorAction(world.pet,find('Bite'),650,a);world.tick(0);if(world.team[0].hp>=hp||world._sourceMirrors.has(a))throw Error('One-shot target reflection missing');const after=world.team[0].hp;world.tick(0);if(world.team[0].hp!==after)throw Error('Reflected recursively');
  world.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);world.beginActorAction(world.pet,find('Hypnosis'),650,a);world.tick(0);if(world.team[0].hp!==after||!world.actorStatuses(world.pet).sleep?.remaining)throw Error('Control relay created damage or lost status');
  world.team[0].statuses={};world.sourceFollowMe(BBTKBalance.reviewedFX.followme);world.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);const ownerHp=world.team[0].hp;
  world.beginActorAction(world.pet,find('Bite'),650,a);world.tick(0);if(world.team[0].hp!==ownerHp||world._sourceMirrors.has(a))throw Error('Linked reflection attacked owner or retained marker');
  world.replaySourceRelay(find('Protection'),a,world.pet,'area');if(!world.sourceBuffValue('defense'))throw Error('Linked area support lost owner faction');
  world.replaySourceRelay({...find('Earthquake'),_sourceRelayBudget:{remaining:20}},a,world.pet,'area');for(let i=0;i<15;i++)world.tick(100);if(world.team[0].hp!==ownerHp)throw Error('Linked timed AOE attacked owner');
  const save=JSON.stringify(world.save());if(save.includes('_sourceJobs')||save.includes('_sourceMirrors'))throw Error('Runtime relay leaked into save');
  return{rules:Object.keys(D.sourceRelays.rules).length,helperCopied:true,targetCopiedOnce:true,manualTargetKept:world.target===a,physicalPhone:false};
 });
 const creation=await p.evaluate(async()=>{
  paused=true;world=new BBTKCore.World(D);world.wild=[];world._sourceMonsters=true;Object.assign(world.player,{x:1011,y:995,z:7});world.team[0].key='scyther';world.team[0].level=100;world.placePet();world.nextBasic=world.nextPetStep=Infinity;world.random=()=>0;
  const q=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:world.pet.x+x,y:world.pet.y+y,z:7})).find(p=>world.playerTileClear(p.x,p.y,p.z)&&world.distance(p,world.player)>0&&!world.safe(p)&&world.lineOfSight(world.pet,p));if(!q)throw Error('No source map group tile');
  const a=world.spawnLocal('pidgey',100,q);Object.assign(a,{hp:1000,maxHp:1000,attackAt:Infinity,nextSkillAt:Infinity,stepAt:Infinity,wanderAt:Infinity});world.selectTarget(a.id);
  const m={move:'Shredder Team',kind:'support',originalRule:D.content.moves['shredder team']};world.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);if(!world.sourceClones(m,world.pet,a))throw Error('Root clone group failed');
  const groups=world.sourceCloneGroups(),primary=world._sourceClones,enemy=world.sourceCloneGroup(a);if(groups.length!==2||!primary||!enemy||primary===enemy||world._sourceMirrors.has(a))throw Error('Independent reflected groups missing');
  const clones=groups.flatMap(g=>g.clones);if(clones.length!==4||new Set(clones.map(c=>c.x+','+c.y+','+c.z)).size!==4||clones.some(c=>world.canWalk(c.x,c.y,c.z)))throw Error('Group occupancy mismatch');
  await Promise.all(clones.map(async c=>{const entry=D.nativeWorld.outfits[c.sourceLook];if(entry)await worldNativeSheet('outfits',String(c.sourceLook),entry,0).decode();else{if(!D.content.outfits[c.sourceLook])throw Error('Missing original clone look '+c.sourceLook);await nativeImage('outfits',c.sourceLook).decode();}}));
  const native=drawNativeCreature,drawn=new Set();drawNativeCreature=function(look,x,y,actor,...args){const ok=native(look,x,y,actor,...args);if(clones.includes(actor)&&ok!==false)drawn.add(actor.visualId);return ok;};try{drawCaptureEffects();}finally{drawNativeCreature=native;}
  if(drawn.size!==4)throw Error('Not all independent clone groups rendered');a.alive=false;world.tick(0);if(world.sourceCloneGroups().length!==1||world._sourceClones!==primary)throw Error('Owner death removed wrong clone group');
  a.alive=true;world.setWildBuffs(a,BBTKBalance.reviewedFX.reflect);world.sourceFollowMe(BBTKBalance.reviewedFX.followme);if(world.sourceFollowOwner(world.pet)!==a||!world._sourceFollowGroups.has(a)||world._sourceFollow.chosen.length)throw Error('Before-self Follow Me ownership/order failed');
  world.pet={...world.pet};world.tick(0);if(world.sourceCloneGroups().length||world.sourceFollowOwner(world.pet))throw Error('Recall leaked independent group');
  const save=JSON.stringify(world.save());if(save.includes('_sourceFollowGroups')||save.includes('_sourceRelayCloneGroups'))throw Error('Independent group saved');return{groups:2,clonesDrawn:drawn.size,beforeSelf:true,recallCleanup:true,sourceMap:true,physicalPhone:false};
 });
 console.log('PASS source-map independent clone groups/native rendering and before-self Follow Me ownership',JSON.stringify(creation));
 assert.equal(order.rest,order.expectedRest);assert(order.rest>=2*order.baseRest);assert(order.area>150);assert.equal(relay.rules,265);assert(relay.manualTargetKept);assert.deepEqual(errors,[]);console.log('PASS real keyboard F6 and touch Rest, all owned AOE/Rest slots, source-map helper/target relay and save guards',JSON.stringify({order,relay}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

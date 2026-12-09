const {chromium}=require('./gameplay-browser.cjs'),path=require('path'),assert=require('assert'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{timeout:30000});
  const result=await page.evaluate(async()=>{
   const check=(condition,message)=>{if(!condition)throw Error(message);};
   paused=true;const eltie=world.npcs.find(n=>n.name==='Eltie');check(eltie&&eltie.z===6&&eltie.ownerFixedPlacement&&world.npcs.filter(n=>n.name==='Eltie').length===1,'Eltie upstairs placement');
   await D.world.around(eltie.x,eltie.y,eltie.z);
   const wild=world.wild;world.wild=[];const route=await world.planNearestService('heal',{npcId:eltie.id,limit:12000});world.wild=wild;
   check(route?.steps.some(s=>s.destination?.[2]===6),'Real stair route to upstairs Eltie');
   const end=route.steps.at(-1),pos=end.destination||[end.x,end.y,end.z];Object.assign(world.player,{x:pos[0],y:pos[1],z:pos[2]});world.placePet();check(world.canTalk(eltie.id),'Reachable Eltie interaction');
   check(!world.canTalkFrom(eltie.id,{...world.player,z:7}),'No lower-floor interaction');
   let session=new BBTKStory.Session(world,eltie);let reply=await session.say('hi');check(reply.ok,reply.error);const greeting=reply.messages.join(' ');check((await session.say('help')).ok,'help');check((await session.say('yes')).ok,'accept');check(world.storageValue(50005)===1,'accepted storage');
   await session.say('help');await session.say('yes');check(world.storageValue(50005)===1,'blocked missing dex');
   for(const s of D.species){world.seen.add(s.key);world.storyState().defeated=world.story.defeated||{};world.story.defeated[s.key]=true;}
   for(let stage=2;stage<=5;stage++){await session.say('help');reply=await session.say('yes');check(reply.ok,reply.error);check(world.storageValue(50005)===stage,'Eltie stage '+stage);}
   const saved=JSON.parse(JSON.stringify(world.save()));world=new BBTKCore.World(D,saved);check(world.storageValue(50005)===5,'Lua progress save migration');
   D.originalScripts['rollback-fixture.lua']='function onCreatureSay(cid, type, msg) doPlayerRemoveMoney(cid,500); doPlayerSetStorageValue(cid,12345,99); missingLegacyAPI(); end';world.coins=25;session=new BBTKStory.Session(world,{...eltie,script:'rollback-fixture.lua'});reply=await session.say('yes');check(!reply.ok,'unsupported call must fail');check(world.coins===25&&world.storageValue(12345)===-1,'money/storage rollback');
   const brock=world.npcs.find(n=>n.name==='Brock');check(brock,'Brock placement');await D.world.around(brock.x,brock.y,brock.z);world.player={x:brock.x+1,y:brock.y,z:brock.z,hp:100,dir:2};world.placePet();world.coins=300;session=new BBTKStory.Session(world,brock);check((await session.say('hi')).ok,'Brock greeting');await session.say('battle');reply=await session.say('yes');check(reply.ok,reply.error);check(world.gymBattle&&world.coins===100,'Brock original fee and lineup');check(!world.catchTarget(()=>0),'no capturing trainer Pokémon');
   for(let i=0;i<3;i++){check(world.target?.gym,'gym target '+i);world.damage(world.target,1000);world.tick(1);}
   check(!world.gymBattle&&world.itemCount(13504)===1,'badge once after three wins');check(world.storageValue(60001)>=2,'rank unlock');
   const shiko=world.npcs.find(n=>n.name==='Shiko Erye');await D.world.around(shiko.x,shiko.y,shiko.z);world.player={x:shiko.x+1,y:shiko.y,z:shiko.z,hp:100,dir:2};world.placePet();session=new BBTKStory.Session(world,shiko);await session.say('hi');await session.say('help');reply=await session.say('yes');check(reply.ok&&world.storageValue(50010)===1,'Shiko accept');
   await session.say('help');await session.say('yes');check(world.storageValue(50010)===1,'Shiko item gate');world.addItem(8867,20);world.addItem(8866,500);const beforeCoins=world.coins;await session.say('help');reply=await session.say('yes');check(reply.ok&&world.storageValue(50010)===2,'Shiko delivery');check(world.itemCount(8867)===0&&world.itemCount(8866)===0&&world.coins===beforeCoins+800,'Shiko consume/reward');
   const previousRandom=Math.random;Math.random=()=>.5;
   try{for(const [stage,goals]of [[3,{charizard:60,venusaur:45,blastoise:30}],[6,{gyarados:100,magmar:85,electabuzz:70,lapras:55,scyther:40,kangaskhan:40}]]){
    await session.say('help');reply=await session.say('yes');check(reply.ok&&world.storageValue(50010)===stage,'Shiko hunt '+stage);
    for(const [name,count]of Object.entries(goals))for(let i=0;i<count;i++)world.damage({name,hp:100,alive:true,x:world.player.x+1,y:world.player.y,z:world.player.z},1000);
    check(world.storageValue(50010)===stage+1,'Shiko hunt complete');await session.say('help');reply=await session.say('yes');check(reply.ok,reply.error);check(world.storageValue(50010)===stage+2,'Shiko claim');
   }}finally{Math.random=previousRandom;}
   check(world.storageValue(50010)===8&&world.storageValue(60001)===19,'Elite Trainer completion');check(world.storageValue(102)===1&&world.ownsOutfit(world.wardrobeEntries().find(v=>v.id===102)),'Shiko original Rapper outfit reward');check(world.itemCount(8866)>0,'custom Lua loot imported');const afterReward=world.coins;await session.say('help');await session.say('yes');check(world.coins===afterReward,'no duplicate story reward');
   return {greeting,eltieUpstairs:{x:eltie.x,y:eltie.y,z:eltie.z,routeSteps:route.steps.length},eltieStages:5,shikoStages:8,customLoot:true,rollback:true,brockBadge:world.itemCount(13504),memory:performance.memory?.usedJSHeapSize};
  });assert.equal(errors.length,0,errors.join('\n'));console.log('PASS original Lua Eltie/Shiko chains, real loot/gates/rewards, save/rollback and Brock lineup/badge:',JSON.stringify(result));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

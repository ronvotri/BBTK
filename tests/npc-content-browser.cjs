const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('assert'),{pathToFileURL}=require('url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
 const results=await page.evaluate(async()=>{
  const results=[],scripts=[...new Set(D.npcs.map(n=>n.script).filter(s=>s&&!['direction.lua','default.lua'].includes(s)))];
  for(const script of scripts){const npc=D.npcs.find(n=>n.script===script);await D.world.around(npc.x,npc.y,npc.z);const fresh=new BBTKCore.World(D);fresh.team[0].level=80;fresh.team[0].boost=25;fresh.coins=999999;Object.assign(fresh.player,{x:npc.x+1,y:npc.y,z:npc.z});fresh.placePet();for(const id of Object.keys(D.itemCatalog))fresh.addItem(id,500);for(const s of D.species){fresh.seen.add(s.key);fresh.storyState().defeated=fresh.story.defeated||{};fresh.story.defeated[s.key]=true;}
   const record={script,ok:true,turns:[]};try{const session=new BBTKStory.Session(fresh,npc);for(const word of ['hi','help','offer','tell more','yes','no','bye']){const result=await session.say(word);record.turns.push({word,ok:result.ok,error:result.error||null});if(!result.ok){record.ok=false;break;}}}catch(e){record.ok=false;record.error=e.message;}results.push(record);
  }
  const check=(condition,msg)=>{if(!condition)throw Error(msg);};
  const setup=async script=>{const npc=D.npcs.find(n=>n.script===script);check(npc,'NPC '+script);await D.world.around(npc.x,npc.y,npc.z);const fresh=new BBTKCore.World(D);fresh.team[0].level=80;fresh.team[0].boost=25;fresh.coins=800000;const spot=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z})).find(p=>fresh.canWalk(p.x,p.y,p.z)&&!fresh.occupiedNpc(p.x,p.y,p.z));check(spot,'approach '+script);Object.assign(fresh.player,spot);fresh.placePet();return {w:fresh,npc,s:new BBTKStory.Session(fresh,npc)};};
  const words=async(s,...list)=>{for(const word of list){const reply=await s.say(word);check(reply.ok,word+': '+reply.error);} };
  let {w,s}=await setup('bill.lua');w.storyState().storage[60001]=19;for(const key of ['vaporeon','jolteon','flareon'])(w.storyState().defeated||(w.storyState().defeated={}))[key]=true;await words(s,'hi','help','yes','fire');check(w.storyState().vocation===10&&w.storageValue(60001)===19,'Bill class must preserve Elite rank');check(w.itemCount(2331)===1&&w.storyState().proBoxes[0]==='fire','typed box reward');check(w.useBagItem(2331),'open box');check([...w.team,...w.storyState().box].some(m=>w.catalog[m.key].type1==='fire'||w.catalog[m.key].type2==='fire'),'fire box pool');
  ({w,s}=await setup('helix.lua'));w.team[0].key='charizard';await words(s,'hi','tell more','yes');check(w.team[0].key==='elder charizard'&&w.team[0].boost===25&&w.coins===300000,'Helix conversion preserves member and charges 500000');
  ({w,s}=await setup('suny.lua'));await words(s,'hi','change','Valley');check(w.team[0].nickname==='Valley','Suny rename');
  ({w,s}=await setup('videl.lua'));await words(s,'hi','move 1','Sparkle');check(w.team[0].moveNames?.[1]==='Sparkle','Videl move rename');
  ({w,s}=await setup('flint.lua'));w.coins=100;w.addItem(2279,1);await words(s,'hi','thunder stone','yes');check(w.coins===10100&&w.itemCount(2279)===0,'Flint sell transaction');
  ({w,s}=await setup('casino.lua'));w.coins=5;await words(s,'hi','buy coin');const bad=await s.say('99');check(!bad.ok&&w.coins===5&&w.itemCount(2157)===0,'Casino underfunded source branch must roll back');
  ({w,s}=await setup('casino.lua'));w.coins=100;await words(s,'hi','buy coin','3');check(w.coins===97&&w.itemCount(2157)===3,'Casino buy');await words(s,'sell coin','2');check(w.coins===99&&w.itemCount(2157)===1,'Casino sell');
  ({w,s}=await setup('bike.lua'));w.coins=3000;await words(s,'hi','offer','yes');check(w.coins===1000&&w.itemCount(805)===1,'Rye original numeric price');check(w.useBagItem(805)&&w.travelState().mode==='bike','ride bike');check(w.endTravel(),'dismount bike');
  ({w,s}=await setup('mite.lua'));w.coins=3000;await words(s,'hi','computers','computer','1');check(w.coins===2000&&w.itemCount(3925)===1&&w.storyState().packages[3925][0].itemId===2631,'Mite computer package');
  ({w,s}=await setup('saffari.lua'));w.coins=1000;const origin={x:w.player.x,y:w.player.y,z:w.player.z};await words(s,'hi','saffari','yes');check(w.coins===500&&w.itemCount(2644)===30&&w.storageValue(60003)===1&&w.player.x===975&&w.player.y===756,'Safari entry fee/balls/teleport');check(await w.leaveSafari(),'Safari exit');check(w.player.x===origin.x&&w.player.y===origin.y,'Safari return origin');
  // Actual packed Time Maker Lua. An absent NPC placement is reported explicitly;
  // a test-only nearby fixture then exercises logic, never adds a runtime NPC.
  const timeNpc=D.npcs.find(n=>n.script==='time maker.lua');
  check(typeof D.originalScripts['time maker.lua']==='string','Time Maker packed Lua missing');
  let tm;
  if(timeNpc)tm=await setup('time maker.lua');
  else{tm=await setup('bill.lua');tm.npc={...tm.npc,id:'qa-time-maker',name:'Time Maker',script:'time maker.lua'};tm.s=new BBTKStory.Session(tm.w,tm.npc);}
  ({w,s}=tm);const titleSet=new Set(),milestones=[[20,2157,2],[50,2157,5],[70,12645,50],[100,2145,30],[135,2361,2],[170,6569,5],[210,13106,1],[250,12646,1]];
  await words(s,'hi');
  for(const [i,[level,id,count]] of milestones.entries()){
   w.storyState().coliseumLevel=level-1;const before=w.itemCount(id);
   await words(s,'help','yes');check(Math.max(0,Number(w.storageValue(50014)))===i&&w.itemCount(id)===before,'Time Maker locked milestone '+level);
   w.storyState().coliseumLevel=level;await words(s,'help','yes');
   const title=w.storageValue(60011);check(w.storageValue(50014)===i+1&&w.itemCount(id)===before+count,'Time Maker reward '+level);
   check(typeof title==='string'&&title.length>0&&!titleSet.has(title),'Time Maker unique title '+level);titleSet.add(title);
   await words(s,'hide','yes');check(w.storageValue(60011)===-1,'Time Maker hide '+level);
   await words(s,'show','yes');check(w.storageValue(60011)===title,'Time Maker restore earned title '+level);
  }
  const finalTitle=w.storageValue(60011),finalBall=w.itemCount(12646);
  const saved=JSON.parse(JSON.stringify(w.save()));w=new BBTKCore.World(D,saved);s=new BBTKStory.Session(w,tm.npc);
  check(w.storageValue(50014)===8&&w.storageValue(60011)===finalTitle&&w.itemCount(12646)===finalBall,'Time Maker save1 reload');
  await words(s,'hi','help','yes');check(w.itemCount(12646)===finalBall&&w.storageValue(50014)===8,'Time Maker final reward is one-time');
  await words(s,'hide','yes','show','yes');check(w.storageValue(60011)===finalTitle,'Time Maker final title after reload');
  w.storyState().storage[60010]=4999;const gems=w.itemCount(2145);
  await words(s,'change','1');check(w.itemCount(2145)===gems&&w.storageValue(60010)===4999,'Time Maker insufficient points');
  w.storyState().storage[60010]=10000;await words(s,'change','2');check(w.itemCount(2145)===gems+2&&w.storageValue(60010)===0,'Time Maker exact exchange');
  await words(s,'change');const invalid=await s.say('-1');check(!invalid.ok&&w.itemCount(2145)===gems+2&&w.storageValue(60010)===0,'Time Maker negative exchange rollback');
  // Character summary uses actual saved storage rather than a separate entitlement.
  const uiState=world.storyState(),oldArena=uiState.coliseumLevel,oldStorage={...uiState.storage};
  try{uiState.coliseumLevel=250;uiState.storage[50014]=8;uiState.storage[60010]=5000;uiState.storage[60011]=finalTitle;openTrainer();
   check(document.getElementById('trainerSummary').textContent.includes(finalTitle),'Character summary earned title');closeTrainer();
   uiState.storage[60011]=-1;openTrainer();check(!document.getElementById('trainerSummary').textContent.includes(finalTitle),'Character summary hidden title');closeTrainer();
  }finally{uiState.storage=oldStorage;if(oldArena===undefined)delete uiState.coliseumLevel;else uiState.coliseumLevel=oldArena;}
  results.push({script:'time-maker-milestones',ok:true,turns:[],milestones:8,placement:timeNpc?'PLACED_NPC_LOGIC':'BLOCKED_MISSING_NPC_PLACEMENT_TEST_FIXTURE_ONLY'});
  results.push({script:'deep-service-branches',ok:true,turns:[]});return results;
 });fs.writeFileSync(path.resolve(__dirname,'../test-results/npc-content-audit.json'),JSON.stringify(results,null,2));const failed=results.filter(r=>!r.ok);assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);console.log('PASS original NPC greeting/help/offer/yes/no/bye turns through local APIs for '+(results.length-1)+' scripts plus deep service transactions');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});

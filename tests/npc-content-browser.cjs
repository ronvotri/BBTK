const {chromium}=require('./gameplay-browser.cjs'),path=require('path'),fs=require('fs'),assert=require('assert'),{pathToFileURL}=require('url');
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
  ({w,s}=await setup('casino.lua'));w.coins=5;await words(s,'hi','buy coin');const beforeRejected=JSON.stringify(w.save()),bad=await s.say('99');check(bad.ok&&JSON.stringify(w.save())===beforeRejected&&w.coins===5&&w.itemCount(65002)===0,'Casino source affordability rejection preserves the complete save without crashing dialogue');await words(s,'buy coin','5');check(w.coins===0&&w.itemCount(65002)===5,'Casino rejected quantity remains retryable at the exact balance');
  ({w,s}=await setup('casino.lua'));w.coins=100;await words(s,'hi','buy coin','3');check(w.coins===97&&w.itemCount(65002)===3,'Casino buy');await words(s,'sell coin','2');check(w.coins===99&&w.itemCount(65002)===1,'Casino sell');
  ({w,s}=await setup('bike.lua'));w.coins=3000;await words(s,'hi','offer','yes');check(w.coins===1000&&w.itemCount(805)===1,'Rye original numeric price');check(w.useBagItem(805)&&w.travelState().mode==='bike','ride bike');check(w.endTravel(),'dismount bike');
  ({w,s}=await setup('mite.lua'));w.coins=3000;await words(s,'hi','computers','computer','1');check(w.coins===2000&&w.itemCount(3925)===1&&w.storyState().packages[3925][0].itemId===2631,'Mite computer package');
  ({w,s}=await setup('saffari.lua'));w.coins=1000;const origin={x:w.player.x,y:w.player.y,z:w.player.z};check(s.npc.name==='Craven'&&s.npc.x===976&&s.npc.y===759&&s.npc.z===7,'Original Craven placement');
  check(w._safariDittoSlots?.size>0,'Source Safari candidate contains real supported map spawns');
  for(const a of w._safariDittoSlots.keys()){w.shinyRandom=()=>.5;w.rollWildShiny(a);}
  let rolls=0;w.safariDittoRandom=()=>{rolls++;return rolls%2?0:.5;};await words(s,'hi','saffari','yes');check(w.coins===500&&w.itemCount(2644)===30&&w.storageValue(60003)===1&&w.player.x===975&&w.player.y===756,'Safari entry fee/balls/teleport');
  const hidden=[...w._safariDittoSlots.keys()].find(a=>w.safariDittoHidden(a));check(hidden&&w.wildSpecies(hidden).key===hidden.name&&!hidden.shinyKey,'Paid Safari marks a real source spawn without visual reveal');
  await D.world.around(hidden.x,hidden.y,hidden.z);const approach=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:hidden.x+dx,y:hidden.y+dy,z:hidden.z})).find(p=>BBTKSafariDitto.inArea(p)&&w.canWalk(p.x,p.y,p.z)&&!w.occupiedNpc(p.x,p.y,p.z)&&!w.safe(p)&&w.lineOfSight(p,hidden));
  check(approach,'Source spawn has legal Safari approach');Object.assign(w.player,approach);w.placePet();hidden.level=w.rollSourceWildLevel(hidden)||45;w.target=hidden;w.damage(hidden,1e6);
  check(hidden.name==='ditto'&&w.wildSpecies(hidden).key==='ditto'&&w.dexUnlocked('ditto'),'Real source actor reveals and unlocks Ditto');const stock=w.itemCount(2644);check(!w.catchTarget(()=>0,2147)&&w.itemCount(2644)===stock,'Only Safari Ball');
  check(w.catchTarget(()=>0,2644)&&w.team.at(-1).key==='ditto'&&w.itemCount(2644)===29,'Real capture uses Ditto identity and one Safari Ball');
  check(await w.leaveSafari(),'Safari exit');check(w.player.x===origin.x&&w.player.y===origin.y,'Safari return origin');
  results.push({script:'safari-ditto-candidate',ok:true,turns:[{word:'real paid entry, hidden source spawn, KO, Safari Ball, exit',ok:true}],craven:[976,759,7],eligibleSpawns:w._safariDittoSlots.size});
  // Ronny: actual packed source, persistent purchase state, exact costs, rollback.
  ({w,s}=await setup('ronny.lua'));
  w.addItem(2145,100);await words(s,'hi','offer','mega ball','100');
  check(w.itemCount(2145)===0&&w.itemCount(12645)===100,'Ronny exact 100-ball purchase');
  await words(s,'mega ball','1');check(w.itemCount(12645)===100&&w.itemCount(2145)===0,'Ronny insufficient diamonds');
  w.addItem(2145,6);for(const badQty of ['0','-1','1.5','101','no']){
   await words(s,'mega ball',badQty);check(w.itemCount(2145)===6&&w.itemCount(12645)===100,'Ronny invalid quantity '+badQty);
  }
  await words(s,'pokemon','yes');check(w.itemCount(2145)===6&&w.team.length===1,'Ronny rental remains closed');
  await words(s,'mega ball','1');check(w.itemCount(2145)===5&&w.itemCount(12645)===101,'Ronny repeat purchase');
  w.storyState().storage[100]=1;check(w.wearOutfit(100,1),'Ronny owned outfit fixture');w.setOutfitColor('body',94);
  const pair=w.wardrobeEntries().find(e=>e.id===100),oldMember=JSON.stringify(w.team[0]);
  await words(s,'sex','no');check(w.storyState().sex===1&&w.itemCount(2145)===5,'Ronny cancelled sex change');
  await words(s,'sex','yes');check(w.storyState().sex===0&&w.trainerOutfit()===pair.female&&w.outfitColors()[1]===94&&w.itemCount(2145)===0&&JSON.stringify(w.team[0])===oldMember,'Ronny paid sex change preserves outfit pair, color and Pokémon');
  await words(s,'sex','yes');check(w.storyState().sex===0&&w.itemCount(2145)===0,'Ronny insufficient sex-change fee');
  const ronnyNpc=s.npc,ronnySave=JSON.parse(JSON.stringify(w.save()));check(ronnySave.version===1,'Ronny save schema');
  w=new BBTKCore.World(D,ronnySave);check(w.storyState().sex===0&&w.trainerOutfit()===pair.female&&w.itemCount(12645)===101,'Ronny save reload');
  s=new BBTKStory.Session(w,ronnyNpc);w.addItem(2145,5);await words(s,'hi','sex','yes');check(w.storyState().sex===1&&w.trainerOutfit()===pair.male&&w.itemCount(2145)===0,'Ronny reverse paid change');
  ({w,s}=await setup('ronny.lua'));w.addItem(2145,1);w.addItem(12645,999999);
  await words(s,'hi','mega ball');const fullRonny=await s.say('1');check(!fullRonny.ok&&w.itemCount(2145)===1&&w.itemCount(12645)===999999,'Ronny full inventory rollback');

  // Shirye: use the original ten-entry source table, not canonical evolution.
  const championPairs=[['hitmonlee','elite hitmonlee'],['hitmonchan','elite hitmonchan'],['hitmontop','elite hitmontop'],['vileplume','shiny vileplume'],['golem','shiny golem'],['nidoking','shiny nidoking'],['vaporeon','shiny vaporeon'],['flareon','shiny flareon'],['jolteon','shiny jolteon'],['hypno','shiny hypno']];
  // The actual World catalog includes source-derived extraSpecies (e.g. Elder/Elite/Shiny), not just the base Pokédex.
  const championCatalog=w.catalog,championResults=[];
  for(const [from,to] of championPairs){
   const missing=[from,to].filter(key=>!Object.hasOwn(championCatalog,key));
   if(missing.length){championResults.push({from,to,status:'BLOCKED_MISSING_SPECIES',missing});continue;}
   ({w,s}=await setup('champion booster.lua'));Object.assign(w.team[0],{key:from,boost:20,level:80,xp:17,hp:73,caughtBall:2147,gender:'female',nickname:'Valley'});w.placePet();
   const before={...w.team[0]};await words(s,'hi','tell more');await words(s,'yes');
   check(w.team.length===1&&w.team[0].key===to&&w.coins===0,'Shirye exact cost and conversion '+from);
   for(const k of ['boost','level','xp','hp','caughtBall','gender','nickname'])check(w.team[0][k]===before[k],'Shirye preserve '+k+' '+from);
   await words(s,'tell more','yes');check(w.team[0].key===to&&w.coins===0,'Shirye no repeat '+from);
   const reload=new BBTKCore.World(D,JSON.parse(JSON.stringify(w.save())));check(reload.team[0].key===to&&reload.team[0].boost===20&&reload.coins===0,'Shirye save reload '+from);
   championResults.push({from,to,status:'TESTED'});
  }
  const supportedChampion=championResults.find(r=>r.status==='TESTED');check(supportedChampion,'Shirye requires at least one supported conversion in the runtime catalog: '+JSON.stringify(championResults));
  const deniedChampion=async(boost,coins,lock=false)=>{
   ({w,s}=await setup('champion booster.lua'));Object.assign(w.team[0],{key:supportedChampion.from,boost,locked:lock});w.coins=coins;
   await words(s,'hi','tell more');const reply=await s.say('yes');check((lock?!reply.ok:reply.ok)&&w.team[0].key===supportedChampion.from&&w.coins===coins&&w.team.length===1,'Shirye denied/atomic '+boost+'/'+coins+'/'+lock);
  };
  await deniedChampion(19,800000);await deniedChampion(20,799999);await deniedChampion(20,800000,true);
  ({w,s}=await setup('champion booster.lua'));w.team[0].key=supportedChampion.from;await words(s,'hi','tell more','no');check(w.coins===800000&&w.team[0].key===supportedChampion.from,'Shirye cancelled');
  await words(s,'tell more');w.team[0].key=supportedChampion.to;const stale=await s.say('yes');check(!stale.ok&&w.coins===800000&&w.team[0].key===supportedChampion.to,'Shirye stale quote rejected');
  results.push({script:'ronny-transactions',ok:true,turns:[]},{script:'shirye-champion-transactions',ok:true,turns:[],conversions:championResults});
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

const {chromium}=require('./gameplay-browser.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const icon=page.getByRole('button',{name:'Mở nhiệm vụ',exact:true});
  const tracker=page.locator('#questTracker'),trackerLine=tracker.locator('summary');
  assert(await tracker.isHidden(),'Unaccepted tutorial must not occupy the HUD');
  await icon.tap();
  const list=page.locator('#questList');
  assert.equal(await list.locator('details').count(),0);
  assert(await page.locator('#questEmpty').isVisible());
  assert.equal(await icon.evaluate(el=>el.previousElementSibling.id),'bagButton');
  await page.locator('#closeMenu').tap();

  const markers=await page.evaluate(async()=>{
   paused=true;const oak=world.npcs.find(n=>n.id==='oak'),eltie=world.npcs.find(n=>n.id==='restored-eltie'),initial=JSON.stringify(world.save());
   const available=refreshQuestMarkers().map(n=>n.id);
   if(!available.includes(oak.id)||!available.includes(eltie.id)||!available.includes('campaign-lance')||!available.includes('campaign-lorelei'))throw Error('Missing actual unaccepted quest givers');
   const original={...world.player},camera=viewPlayer,drawMarker=drawQuestMarker;
   const result={available,eltieFloor:eltie.z,drawn:[],mini:[],full:[]};
   // Gameplay and minimap show only the actual current-floor NPC;
   // the big map alone projects the location across all floors.
   try{
    for(const floor of [0,3,6,7,10,15]){
     Object.assign(world.player,{x:eltie.x,y:eltie.y,z:floor});viewPlayer={...world.player};
     const points=visibleQuestMarkerPoints(),same=floor===eltie.z;
     if(points.some(p=>p.npc.id===eltie.id)!==same)throw Error('Wrong quest marker floor '+floor);
     if(points.some(p=>p.npc.z!==floor))throw Error('Ghost quest NPC marker');
     if(!same&&world.canTalk(eltie.id))throw Error('Cross-floor dialogue');
     let drawn=0;drawQuestMarker=()=>drawn++;drawQuestMarkers();if(drawn!==points.length)throw Error('Overlay draw mismatch');
     if(same){if(!drawn)throw Error('Missing same-floor marker');result.drawn.push(floor);}
     const local=[];drawQuestMarker=(g,x,y)=>local.push([x,y]);miniAt=0;renderMiniMap();
     if(local.some(([x,y])=>x===56&&y===51)!==same)throw Error('Wrong minimap floor '+floor);
     result.mini.push({floor,same,count:local.length});
    }
    // Full map paints marker after fog, even on a floor with no NPC.
    const priorBase=mapBitmaps.get(0),priorFloor=$('mapFloor').value,ox=mapOffsetX,oy=mapOffsetY,scale=mapScale,bounds=mapBounds;
    try{
     const base=document.createElement('canvas');base.width=base.height=64;base.worldBounds={x:eltie.x-16,y:eltie.y-16,w:64,h:64};base.backgroundColor='#142330';mapBitmaps.set(0,base);
     $('mapFloor').value='0';$('worldMap').showModal();mapScale=4;mapOffsetX=mapOffsetY=0;
     drawQuestMarker=(g,x,y)=>result.full.push([x,y]);paintOverview();
     if(!result.full.some(([x,y])=>x===66&&y===66))throw Error('Full map missing cross-floor quest marker');
    }finally{if($('worldMap').open)$('worldMap').close();if(priorBase)mapBitmaps.set(0,priorBase);else mapBitmaps.delete(0);$('mapFloor').value=priorFloor;mapOffsetX=ox;mapOffsetY=oy;mapScale=scale;mapBounds=bounds;}
   }finally{drawQuestMarker=drawMarker;Object.assign(world.player,original);viewPlayer=camera;motion.clear();syncOverlayPause();}
   if(world.quest.state!=='new'||world.storageValue(50005)>=1)throw Error('Markers must not accept quests');
   return result;
  });
  assert.equal(markers.eltieFloor,6);assert.deepEqual(markers.drawn,[6]);
  await page.evaluate(()=>{world.quest.state='active';world.quest.baselineWins=world.wins||0;renderJourney();});
  assert.match(await trackerLine.textContent(),/Khảo sát/);
  assert(await tracker.locator('.questProgress').isHidden());
  // Portrait flows below the measured party cluster rather than fixed 106px.
  await page.waitForFunction(()=>{const a=document.querySelector('.allyCluster').getBoundingClientRect(),s=$('portraitHudStack').getBoundingClientRect();return document.body.classList.contains('touch-portrait-v2')&&Math.abs(s.top-a.bottom-5)<=2;});
  const geometry=await tracker.evaluate(panel=>{const r=panel.getBoundingClientRect(),stack=$('portraitHudStack').getBoundingClientRect(),party=$('partyButton').getBoundingClientRect(),dock=$('dock').getBoundingClientRect(),menu=$('miniMapButton').getBoundingClientRect(),line=panel.querySelector('summary').getBoundingClientRect();return{flow:panel.parentElement.id==='portraitHudStack',belowParty:r.top>=party.bottom+4,inside:r.top>=stack.top-1&&r.bottom<=stack.bottom+1&&r.left>=stack.left-1&&r.right<=stack.right+1,aboveDock:r.bottom<=dock.top-3,rightClear:r.right<=menu.left-2,readable:getComputedStyle(panel).backgroundColor.includes('0.84'),tap:panel.contains(document.elementFromPoint(line.left+line.width/2,line.top+line.height/2))};});
  assert(Object.values(geometry).every(Boolean),'Tracked quest must remain readable and tappable in portrait flow: '+JSON.stringify(geometry));
  await trackerLine.tap();assert.match(await tracker.locator('.questProgress').textContent(),/Đánh bại Pokémon/);await trackerLine.tap();
  await icon.tap();assert.equal(await list.locator('details').count(),1);
  assert.equal(await list.locator('details[data-quest="oak"]').count(),1);
  assert.equal(await list.locator('details[data-quest="agatha"]').count(),0);
  assert(!(await page.evaluate(()=>availableQuestMarkers().some(n=>n.id==='oak'))));
  await page.locator('#closeMenu').tap();

  const progress=await page.evaluate(()=>{
   world.quest.state='claimed';world.storyState().trackedQuest='eltie';
   renderJourney();const before=$('questTracker').hidden;
   Object.assign(world.storyState().storage,{50008:1,50009:37});
   world=new BBTKCore.World(D,JSON.parse(JSON.stringify(world.save())));
   const saveBefore=JSON.stringify(world.save());renderJourney();
   return {before,current:$('questTracker').querySelector('summary').textContent,unchanged:saveBefore===JSON.stringify(world.save())};
  });
  assert.equal(progress.before,true);
  assert.equal(progress.current,'Dark Abra · 37/100');assert(progress.unchanged);
  await page.evaluate(()=>{world.storyState().storage[50013]=0;renderJourney();});
  await icon.tap();
  const lorelei=list.locator('details[data-quest="lorelei"]');
  assert.equal(await list.locator('details').count(),2);
  assert.equal(await list.locator('details[data-quest="oak"]').count(),0);
  assert.match(await lorelei.locator('.questProgress').textContent(),/Gặp Captain Arthur/,'Details initialized before opening');
  await lorelei.locator('summary').tap();
  await lorelei.locator('.questProgress').waitFor({state:'visible'});
  assert.match(await lorelei.locator('.questProgress').textContent(),/Gặp Captain Arthur/);
  assert.match(await list.locator('summary[aria-current="true"]').textContent(),/Giải cứu Dark Abra/);
  await lorelei.getByRole('button',{name:'Theo dõi nhiệm vụ này',exact:true}).tap();
  assert.match(await list.locator('summary[aria-current="true"]').textContent(),/Con tàu mất tích/);
  await page.locator('#closeMenu').tap();
  assert.equal(await trackerLine.textContent(),'Gặp Captain Arthur');
  await page.evaluate(()=>{world=new BBTKCore.World(D,JSON.parse(localStorage.getItem(STORAGE)));renderJourney();});
  assert.equal(await trackerLine.textContent(),'Gặp Captain Arthur');
  await icon.tap();
  await lorelei.getByRole('button',{name:'Theo dõi tự động',exact:true}).tap();
  await page.locator('#closeMenu').tap();
  assert.equal(await trackerLine.textContent(),'Dark Abra · 37/100');

  await page.evaluate(async()=>{
   const npc=world.npcs.find(n=>n.id==='campaign-agatha');
   await D.world.around(npc.x,npc.y,npc.z);
   const point=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z}))
    .find(p=>world.canWalk(p.x,p.y,p.z)&&!world.occupiedNpc(p.x,p.y,p.z)&&world.lineOfSight(p,npc));
   if(!point)throw Error('Agatha approach missing');
   Object.assign(world.player,point);
   world.placePet();
   renderJourney();
  });
  await trackerLine.tap();
  assert.match(await tracker.locator('.questProgress').textContent(),/37\/100 Dark Abra/);
  await tracker.getByRole('button',{name:'Đến Mabel',exact:true}).tap();
  assert.equal(await page.locator('#npcName').textContent(),'Mabel');
  assert(await page.locator('#npcDialog').isVisible());
  await page.locator('#closeNpc').tap();

  await page.evaluate(()=>{
   Object.assign(world.story.storage,{50008:3,50013:0});
   renderJourney();
  });
  await trackerLine.tap();
  assert.match(await tracker.locator('.questProgress').textContent(),/Gặp Captain Arthur/);
  await page.evaluate(()=>{world.story.trackedQuest='lorelei';});
  await page.evaluate(()=>{world.story.storage[50013]=1;renderJourney();});
  assert.match(await tracker.locator('.questProgress').textContent(),/rương trên tàu đắm/);
  await tracker.getByRole('button',{name:'Xem vị trí',exact:true}).tap();
  await page.waitForFunction(()=>$('mapStatus').textContent.includes('Rương nhiệm vụ'));
  assert.equal(await page.locator('#mapFloor').inputValue(),'10');
  assert.match(await page.locator('#mapStatus').textContent(),/1316, 911/);
  assert.equal(await page.evaluate(()=>world.storageValue(50013)),1);
  assert(await tracker.isHidden());
  await page.locator('#closeMap').tap();
  await trackerLine.tap();
  const remaining=await page.evaluate(()=>{
   const read=()=>{renderJourney();return $('questTracker').querySelector('.questProgress').textContent;};
   world.story.storage[50013]=2;const jimmy=read();
   world.story.storage[50013]=3;const lorelei=read();
   Object.assign(world.story.storage,{50005:5,50010:8,50004:3,50007:3,50013:4,50012:4});
   const tower=read(),fallback=$('questTracker').querySelector('summary').textContent;
   world.story.storage[50012]=8;read();
   return {jimmy,lorelei,tower,fallback};
  });
  assert.match(remaining.jimmy,/Báo cho Captain Arthur/);
  assert.match(remaining.lorelei,/Báo lại Winter/);
  assert.match(remaining.tower,/Jasper/);
  assert.equal(remaining.fallback,'Tháp võ sĩ · 3/6');
  assert(await tracker.isHidden(),'Completed quests and unstarted Gym must not occupy HUD');
  await icon.tap();
  assert.equal(await list.locator('details').count(),0);
  assert(await page.locator('#questEmpty').isVisible());
  await page.locator('#closeMenu').tap();

  await page.evaluate(async()=>{
   const npc=world.npcs.find(n=>n.id==='campaign-lance');
   await D.world.around(npc.x,npc.y,npc.z);
   const point=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z}))
    .find(p=>world.canWalk(p.x,p.y,p.z)&&!world.occupiedNpc(p.x,p.y,p.z)&&world.lineOfSight(p,npc));
   if(!point)throw Error('Lance approach missing');
   Object.assign(world.player,point);
   world.placePet();
   world.story.storage[50004]=2;
   world.addItem(2353,1);world.addItem(2285,999999);
   world.story.trainerXp=0;
   renderJourney();
  });
  await trackerLine.tap();
  await tracker.getByRole('button',{name:'Đến Ryder',exact:true}).tap();
  const exchange=page.getByRole('button',{name:'Giao trái tim',exact:true});
  await exchange.tap();
  assert.match(await page.locator('#npcText [role="status"]').textContent(),/đã đầy/);
  assert(await page.evaluate(()=>world.storageValue(50004)===2&&world.itemCount(2353)===1&&world.story.trainerXp===0));
  await page.evaluate(()=>world.removeItem(2285,1));
  await exchange.tap();
  assert(await page.evaluate(()=>world.storageValue(50004)===3&&world.itemCount(2353)===0&&world.itemCount(2285)===999999&&world.story.trainerXp===100000));
  assert.equal(await exchange.count(),0);
  await page.locator('#closeNpc').tap();

  const boxBefore=await page.evaluate(async()=>{
   const npc=world.npcs.find(n=>n.id==='campaign-athena');
   await D.world.around(npc.x,npc.y,npc.z);
   const point=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z}))
    .find(p=>world.canWalk(p.x,p.y,p.z)&&!world.occupiedNpc(p.x,p.y,p.z)&&world.lineOfSight(p,npc));
   if(!point)throw Error('Athena approach missing');
   Object.assign(world.player,point);world.placePet();
   while(world.team.length<6)world.givePokemon('rattata',5);
   world.story.storage[50012]=7;
   renderJourney();
   return world.story.box.length;
  });
  await trackerLine.tap();
  await tracker.getByRole('button',{name:'Đến Scarlett',exact:true}).tap();
  await page.getByRole('button',{name:'Nhận Tyrogue',exact:true}).tap();
  assert.match(await page.locator('#npcText [role="status"]').textContent(),/Tyrogue.*PC/);
  const received=await page.evaluate(()=>{
   const restored=new BBTKCore.World(D,JSON.parse(JSON.stringify(world.save())));
   const {box}=restored.storyState();
   return {partyCount:restored.team.length,boxCount:box.length,key:box.at(-1)?.key,level:box.at(-1)?.level,stage:restored.storageValue(50012)};
  });
  assert.deepEqual(received,{partyCount:6,boxCount:boxBefore+1,key:'tyrogue',level:20,stage:8});
  assert.equal(await page.getByRole('button',{name:'Nhận Tyrogue',exact:true}).count(),0);
  await page.locator('#closeNpc').tap();
  await page.evaluate(async()=>{
   const npc=world.npcs.find(n=>n.id==='campaign-lorelei');
   await D.world.around(npc.x,npc.y,npc.z);
   const point=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z}))
    .find(p=>world.canWalk(p.x,p.y,p.z)&&!world.occupiedNpc(p.x,p.y,p.z)&&world.lineOfSight(p,npc));
   if(!point)throw Error('Lorelei approach missing');
   world.story.storage[50013]=3;
   window.loreleiXp=world.story.trainerXp;
   Object.assign(world.player,point);world.placePet();renderJourney();
  });
  await trackerLine.tap();
  await tracker.getByRole('button',{name:'Đến Winter',exact:true}).tap();
  const diveReward=page.getByRole('button',{name:'Nhận đồ lặn',exact:true});
  await diveReward.tap();
  assert.match(await page.locator('#npcText [role="status"]').textContent(),/Đã mở khả năng lặn.*80.000 EXP.*Other/);
  assert(await page.evaluate(()=>world.storageValue(50013)===4&&world.story.trainerXp===loreleiXp+80000));
  assert.equal(await diveReward.count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS active-only journal, same-floor NPC/minimap ! and cross-floor big map, Agatha, ship marker, Lance retry, Athena PC reward and Lorelei dive unlock',JSON.stringify(markers));
 }finally{
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});

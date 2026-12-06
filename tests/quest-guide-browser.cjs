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
  assert.equal(await trackerLine.textContent(),'Chuyến khảo sát đầu tiên');
  assert(await tracker.locator('.questProgress').isHidden());
  assert(await tracker.evaluate(panel=>panel.getBoundingClientRect().top===106&&getComputedStyle(panel).backgroundColor.includes('0.84')));
  await trackerLine.tap();
  assert.match(await tracker.locator('.questProgress').textContent(),/Gặp Giáo sư Oak/);
  assert(await page.locator('#sidePanel').isHidden());
  await trackerLine.tap();

  await icon.tap();
  const list=page.locator('#questList');
  assert.equal(await list.locator('details').count(),9);
  assert(await list.locator('details[data-quest="gym"]').count()===1);
  assert.equal(await icon.evaluate(el=>el.previousElementSibling.id),'bagButton');
  assert(await tracker.isHidden());
  assert.match(await list.locator('details[data-quest="agatha"] summary').textContent(),/Chưa nhận/);
  await page.locator('#closeMenu').tap();

  const progress=await page.evaluate(()=>{
   world.quest.state='claimed';
   renderJourney();
   const title=()=>$('questTracker').querySelector('summary').textContent;
   const before=title();
   Object.assign(world.storyState().storage,{50008:1,50009:37});
   world=new BBTKCore.World(D,JSON.parse(JSON.stringify(world.save())));
   const saveBefore=JSON.stringify(world.save());
   renderJourney();
   return {before,current:title(),unchanged:saveBefore===JSON.stringify(world.save())};
  });
  assert.equal(progress.before,'Nghiên cứu của Eltie');
  assert.equal(progress.current,'Dark Abra · 37/100');
  assert(progress.unchanged);

  await icon.tap();
  const lorelei=list.locator('details[data-quest="lorelei"]');
  await lorelei.locator('summary').tap();
  await page.waitForFunction(()=>$('questList').querySelector('[data-quest="lorelei"] .questProgress').textContent.includes('Gặp Lorelei'));
  assert.match(await lorelei.locator('.questProgress').textContent(),/Gặp Lorelei/);
  assert.match(await list.locator('details[data-quest="oak"] summary').textContent(),/Hoàn thành/);
  assert.match(await list.locator('summary[aria-current="true"]').textContent(),/Giải cứu Dark Abra/);
  await lorelei.getByRole('button',{name:'Theo dõi nhiệm vụ này',exact:true}).tap();
  assert.match(await list.locator('summary[aria-current="true"]').textContent(),/Con tàu mất tích/);
  await page.locator('#closeMenu').tap();
  assert.equal(await trackerLine.textContent(),'Gặp Lorelei');
  await page.evaluate(()=>{
   world=new BBTKCore.World(D,JSON.parse(localStorage.getItem(STORAGE)));
   renderJourney();
  });
  assert.equal(await trackerLine.textContent(),'Gặp Lorelei');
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
  await tracker.getByRole('button',{name:'Đến Agatha',exact:true}).tap();
  assert.equal(await page.locator('#npcName').textContent(),'Agatha');
  assert(await page.locator('#npcDialog').isVisible());
  await page.locator('#closeNpc').tap();

  await page.evaluate(()=>{
   Object.assign(world.story.storage,{50008:3,50013:0});
   renderJourney();
  });
  await trackerLine.tap();
  assert.match(await tracker.locator('.questProgress').textContent(),/Gặp Captain Jimmy/);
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
  assert.match(remaining.jimmy,/Báo cho Captain Jimmy/);
  assert.match(remaining.lorelei,/Báo lại Lorelei/);
  assert.match(remaining.tower,/Anthony/);
  assert.equal(remaining.fallback,'Tháp võ sĩ · 3/6');
  assert(!(await tracker.isHidden()));
  assert.match(await trackerLine.textContent(),/Gym/);
  await icon.tap();
  assert.equal(await list.getByText('Hoàn thành',{exact:true}).count(),8);
  assert.match(await list.locator('details[data-quest="gym"] summary').textContent(),/Đang theo dõi/);
  assert(await lorelei.locator('.questTrack').isHidden());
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
  await tracker.getByRole('button',{name:'Đến Lance',exact:true}).tap();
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
  await tracker.getByRole('button',{name:'Đến Athena',exact:true}).tap();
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
  await tracker.getByRole('button',{name:'Đến Lorelei',exact:true}).tap();
  const diveReward=page.getByRole('button',{name:'Nhận đồ lặn',exact:true});
  await diveReward.tap();
  assert.match(await page.locator('#npcText [role="status"]').textContent(),/Đã mở khả năng lặn.*80.000 EXP.*Other/);
  assert(await page.evaluate(()=>world.storageValue(50013)===4&&world.story.trainerXp===loreleiXp+80000));
  assert.equal(await diveReward.count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS quest list, tracker, Agatha, ship marker, Lance retry, Athena PC reward and Lorelei dive unlock');
 }finally{
  await browser.close();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});

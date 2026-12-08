'use strict';
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const report=await p.evaluate(async()=>{
  const check=(v,n)=>{if(!v)throw Error(n);};paused=true;
  const cfg=BBTKLighting.referenceConfig,at=m=>((m-cfg.initialMinute+1440)%1440)*cfg.periodMs/1440;
  const original=world.save();original.story.gameClockPhaseMs=at(1199);original.story.gameClockDay=1;
  world=new BBTKCore.World(D,original);world.wild=[];
  const oak=world.npcs.find(n=>n.id==='oak'),mark=world.npcs.find(n=>n.id==='mark'),delia=world.npcs.find(n=>n.id==='delia');
  check(oak&&mark&&delia,'actual services');check(world.npcAvailable(oak),'19:59 open');world.clock=5000;
  check(!world.npcAvailable(oak)&&world.npcAvailable(mark)&&world.npcAvailable(delia),'20:00 exact closure');
  check(!world.canTalkFrom(oak.id,oak)&&!world.resolveNpcInteraction(oak.id),'closed interaction');
  const closedDepth=[];Object.assign(world.player,{x:oak.x,y:oak.y,z:oak.z});drawTownNpcs(closedDepth,oak.z);check(!world.npcAvailable(oak),'hidden schedule');
  check(world.npcs.includes(oak),'roster intact');
  const mask=D.serviceRooms;check(mask.rooms.some(r=>r.kind==='shop'&&r.always)&&mask.rooms.some(r=>r.kind==='heal'&&r.always),'actual service masks');
  const room=mask.rooms.find(r=>r.pos[2]===7&&r.kind==='shop'&&r.always);
  Object.assign(world.player,{x:room.pos[0],y:room.pos[1],z:room.pos[2]});await D.world.around(world.player.x,world.player.y,world.player.z);motion.clear();draw();
  check(BBTKLivingWorld.roomRects(world,world.player,1)?.runs.some(([x,y,n])=>y===room.pos[1]&&x<=room.pos[0]&&x+n>room.pos[0]),'actual lit room seed');
  const outside={x:room.pos[0]+70,y:room.pos[1]+70,z:7};check(!BBTKLivingWorld.roomRects(world,outside,1)?.runs.some(([x,y,n])=>y===outside.y&&x<=outside.x&&x+n>outside.x),'no mask on unrelated outside tile');
  // Controlled camp guard fixture retains real World calendar/save and combat
  // fields; only substitute geometry to test pure advancement deterministically.
  const w=world,actual={tileAt:w.tileAt,terrainAt:w.terrainAt,occupiedNpc:w.occupiedNpc,canWalk:w.canWalk,manualSpecial:w.manualSpecial,data:w.data};
  const live=w.clock;w.player={...w.player,x:20,y:20,z:7};w.data={...D,world:{pack:{chunks:{}},loaded:new Map(),tileAt:()=>null}};w.tileAt=()=>({walk:true});w.terrainAt=()=>[];w.occupiedNpc=()=>false;w.canWalk=()=>true;w.manualSpecial=()=>false;w.path=[];w.target=null;w.autoAttack=false;w.pendingCast=null;
  const hp=w.team[w.active].hp,coins=w.coins,cd=JSON.stringify(w.cooldowns),before=w.gameCalendar();w.random=()=>{throw Error('rest consumed RNG');};
  check(w.restAtCamp('morning'),'rest allowed');const now=w.gameCalendar();check(now.day===before.day+1&&now.minute===480&&w.clock===live,'08:00 calendar-only advance');check(w.npcAvailable(oak)&&w.coins===coins&&w.team[w.active].hp===hp&&JSON.stringify(w.cooldowns)===cd,'NPC open; rewards and combat unchanged');
  w.target={};check(!w.restAtCamp(2)&&w.gameCalendar().minute===480,'combat guard');w.target=null;
  Object.assign(w,actual);const s=w.save();const restored=new BBTKCore.World(D,s);check(restored.gameCalendar().day===now.day&&restored.gameCalendar().minute===480,'save reload clock');
  world=new BBTKCore.World(D,original);world.tick=()=>{};paused=false;return {masks:mask.rooms.length,unresolved:mask.missing,day:now.day,minute:now.minute};
 }); 
 await p.evaluate(()=>openFieldCommands());assert(await p.locator('#fieldCampButton').isVisible());await p.locator('#fieldCampButton').click();await p.waitForFunction(()=>$('campDialog').open&&!$('campStatus').textContent.includes('Đang kiểm tra'));assert(await p.locator('#campDialog').isVisible());await p.screenshot({path:'test-results/camp-dialog.png'});await p.locator('#closeCamp').click();assert(!await p.evaluate(()=>paused));
 assert.deepEqual(errors,[]);fs.writeFileSync('test-results/living-world-hours.json',JSON.stringify(report,null,2));console.log('PASS actual NPC schedule and source room mask; calendar-only camp fixture/save reload and camp dialog '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BBTK_BROWSER});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(require('node:url').pathToFileURL(process.env.BBTK_NPC_ENTRY||'test-results/npc-studio/index.html').href);
 await p.waitForFunction(()=>typeof StudioServices!=='undefined'&&typeof world==='object');
 await p.waitForTimeout(900);
 assert.deepEqual(await p.evaluate(()=>{
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  window.iris=world.npcs.find(n=>n.name==='Iris').studio;
  window.mira=world.npcs.find(n=>n.name==='Mira').studio;
  window.gotoNpc=r=>{Object.assign(world.player,{x:r.x-1,y:r.y,z:r.z});world.placePet();return world.canTalk(r.id)};
  window.when=new Date(2026,11,31,23,59,58).getTime();Date.now=()=>window.when;
  world.coins=100;world.balls=30;
  const ok=gotoNpc(mira);
  return [ok,StudioServices.exchange(world,mira),world.canWalk(1022,1024,7),world.canWalk(1022,1024,7,world.pet),world.ownsOutfit(world.wardrobeEntries().find(o=>o.id===106))];
 }),[true,'Trả nhiệm vụ trước tại Iris.',false,true,false]);
 await p.evaluate(()=>{gotoNpc(iris);openNpc(iris.id)});
 const tap=label=>p.getByRole('button',{name:label,exact:true}).tap({timeout:4000});
 await tap('Việc cần làm');await tap('Nhận nhiệm vụ');await tap('Trả nhiệm vụ và nhận thưởng');
 assert.match(await p.locator('#npcText').innerText(),/Tiếp theo: Mira/);
 assert.equal(await p.getByRole('button',{name:'Đến Mira'}).count(),1);
 assert.deepEqual(await p.evaluate(()=>{
  closeNpc();
  const w=world,s=w.storyState();
  const result=[w.canWalk(1022,1024,7),w.canWalk(1023,1024,7),w.wearOutfit(106),w.coins,StudioServices.exchange(w,iris)];
  gotoNpc(mira);result.push(StudioServices.exchange(w,mira),StudioServices.exchange(w,mira),w.coins);
  const saved=JSON.parse(JSON.stringify(w.save()));
  const other=new BBTKCore.World(D);
  const loaded=new BBTKCore.World(D,saved);
  window.when+=4000;
  const outfit=loaded.wardrobeEntries().find(o=>o.id===106);
  result.push(loaded.ownsOutfit(outfit),other.ownsOutfit(outfit),loaded.canWalk(1022,1024,7),other.canWalk(1022,1024,7),StudioServices.exchange(w,mira));
  gotoNpc(iris);result.push(StudioServices.exchange(w,iris),StudioServices.exchange(w,iris),w.coins);
  return result;
 }),[true,false,true,115,'Đã nhận thưởng.','Đã nhận nhiệm vụ.','Đã nhận thưởng.',130,true,false,true,false,'Trả nhiệm vụ trước tại Iris.','Đã nhận nhiệm vụ.','Đã nhận thưởng.',145]);
 assert.deepEqual(await p.evaluate(()=>{
  const w=world;
  gotoNpc(mira);
  const result=[StudioServices.exchange(w,mira)];
  window.when+=86400000;
  result.push(StudioServices.exchange(w,mira),w.coins);
  const fresh=new BBTKCore.World(D);
  const clone=structuredClone(iris);
  clone.services.daily=false;
  fresh.npcs=fresh.npcs.map(n=>n.id===iris.id?{...n,studio:clone}:n);
  Object.assign(fresh.player,{x:iris.x-1,y:iris.y,z:iris.z});
  fresh.balls=20;
  result.push(StudioServices.exchange(fresh,clone),StudioServices.exchange(fresh,clone));
  window.when+=86400000;
  result.push(StudioServices.exchange(fresh,clone));
  return result;
 }),['Đã nhận nhiệm vụ.','Trả nhiệm vụ trước tại Iris.',145,'Đã nhận nhiệm vụ.','Đã nhận thưởng.','Đã nhận thưởng.']);
 assert.deepEqual(errors,[]);
 console.log('PASS chained daily missions, year rollover, wardrobe, access and save isolation');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,540));process.exitCode=1});

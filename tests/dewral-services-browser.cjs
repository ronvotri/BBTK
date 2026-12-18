const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BBTK_BROWSER});
 try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,150))});
 await p.goto(require('node:url').pathToFileURL(process.env.BBTK_NPC_ENTRY||'test-results/npc-studio/index.html').href);
 await p.waitForFunction(()=>typeof StudioServices!=='undefined'&&typeof world!=='undefined',null,{timeout:10000});
 await p.waitForTimeout(850);
 assert.equal(await p.evaluate(()=>{
  document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  const n=world.npcs.find(n=>n.studio);
  window.iris=n.studio;
  world.coins=100;world.balls=10;
  return openNpc(n.id);
 }),true);
 await p.locator('#npcActions button').first().tap({timeout:3000});
 assert.match(await p.locator('#npcText').innerText(),/Tiếp tế cho Iris/);
 const tap=async name=>p.getByRole('button',{name,exact:true}).tap({timeout:3500});
 await tap('Nhận nhiệm vụ');
 assert.equal(await p.evaluate(()=>BBTKCampaign.objectives(world).some(q=>q.key===iris.id)),true);
 await p.evaluate(()=>{closeNpc();openNpc(iris.id)});
 await tap('Mua bán');
 assert.equal(await p.locator('#shopGrid button').count(),1);
 await tap('Mua vật phẩm');
 assert.deepEqual(await p.evaluate(()=>[world.balls,world.coins,world.shopTrade('buy',2274,1,iris.id)]),[11,96,false]);
 await tap('Bán đồ');await tap('Bán vật phẩm');
 assert.deepEqual(await p.evaluate(()=>[world.balls,world.coins]),[10,98]);
 await p.setViewportSize({width:390,height:844});
 await p.evaluate(()=>{closeShop();openNpc(iris.id);world.storyState().inventory[2274]=999999});
 await tap('Việc cần làm');
 await tap('Trả nhiệm vụ và nhận thưởng');
 assert.deepEqual(await p.evaluate(()=>[world.balls,world.coins,world.storyState().studioTasks[iris.id].done]),[10,98,false]);
 await p.evaluate(()=>{world.storyState().inventory[2274]=0;window.baseXP=world.storyState().trainerXp});
 await tap('Trả nhiệm vụ và nhận thưởng');
 assert.deepEqual(await p.evaluate(()=>[StudioServices.exchange(world,iris),world.balls,world.coins,world.itemCount(2274),world.team.at(-1).key,world.team.at(-1).level,world.storyState().trainerXp-baseXP,world.shopPrice('buy',2274,iris.id)]),['Đã nhận thưởng.',8,113,3,'eevee',12,50,15]);
 assert.equal(await p.evaluate(()=>{const w=new BBTKCore.World(D,JSON.parse(JSON.stringify(world.save())));return w.storyState().studioTasks?.[iris.id]?.done}),true);
 console.log('PASS mobile shop, lock, stack overflow, claim once, save reload');
 await p.evaluate(()=>{closeNpc();delete world.storyState().studioTasks[iris.id];iris.services.kind='battle';StudioServices.exchange(world,iris);openNpc(iris.id)});
 await tap('So tài');
 assert.deepEqual(await p.evaluate(()=>{
  const w=world,s=w.storyState(),prior=JSON.stringify(s.storage),seen=[];
  while(w.gymBattle&&seen.length<2){
   const m=w.wild.find(a=>a.gym&&a.alive);
   if(!m)break;
   seen.push([m.name,m.level]);w.damage(m,999999,'normal');w.tick(16);
  }
  return [seen,s.studioTasks[iris.id].won,prior===JSON.stringify(s.storage),!w.gymBattle];
 }),[[['pikachu',9],['onix',20]],true,true,true]);
 console.log('PASS custom combat, two opponents and no Gym reward leakage');
 assert.deepEqual(await p.evaluate(()=>{
  const w=world,s=w.storyState(),c=iris.services;
  const reset=kind=>{delete s.studioTasks[iris.id];c.kind=kind;c.count=1;return StudioServices.exchange(w,iris)};
  const count=()=>StudioServices.progress(w,iris)[1];
  s.counts.pikachu=9;
  reset('defeat');const before=count();
  const foe=w.spawnLocal('pikachu',5,{x:w.player.x+2,y:w.player.y,z:w.player.z},{level:5});
  w.damage(foe,999999,'normal');
  const defeated=count();
  reset('catch');w.target=foe;
  const home={...w.player};
  let spot;
  for(let y=home.y-45;y<=home.y+45&&!spot;y++)for(let x=home.x-45;x<home.x+45;x++){
   const a={x,y,z:home.z},t={...a,x:x+1};
   if(w.canWalk(x,y,a.z)&&w.canWalk(x+1,y,a.z)&&!w.safe(a)&&!w.safe(t)&&w.lineOfSight(a,t)){spot=a;break}
  }
  if(!spot)throw Error('Missing outdoor capture fixture');
  Object.assign(w.player,spot);Object.assign(foe,spot,{x:spot.x+1});
  const caught=w.catchTarget(()=>0,2147),credit=count();
  Object.assign(w.player,home);reset('dex');const dex=count();
  while(w.team.length<6)w.givePokemon('pidgey',2);
  const box=s.box.length;
  StudioServices.exchange(w,iris);
  return [before,defeated,caught,credit,dex>=1,s.box.length-box,s.box.at(-1)?.key];
 }),[0,1,true,1,true,1,'eevee']);
 console.log('PASS defeat baseline, KO capture, dex and full party reward');
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1});

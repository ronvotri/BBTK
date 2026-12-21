const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.BBTK_BROWSER||undefined});
 try{
  const p=await b.newPage({viewport:{width:360,height:360}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('dist/index.html')).href);
  await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
  const go=async name=>p.evaluate(async name=>{
   closeOwnedWindows();
   const n=world.npcs.find(n=>n.name===name);
   await D.world.around(n.x,n.y,n.z);
   for(let y=n.y-2;y<=n.y+2;y++)for(let x=n.x-2;x<=n.x+2;x++){
    if(!world.playerTileClear(x,y,n.z)||!world.canTalkFrom(n.id,{x,y,z:n.z}))continue;
    Object.assign(world.player,{x,y,z:n.z});world.placePet();motion.clear();draw();navigateNpc(n.id);
    return activeNpc===n.id;
   }
  },name);
  const route=p.locator('[data-ferry="soul town"]');
  assert(await go('Roa'));
  assert.equal(await p.locator('[data-ferry]').count(),5);
  await route.click();
  assert.match(await p.locator('#npcText').innerText(),/Violet/);
  assert(await go('Ly Ly'));
  assert.equal(await p.evaluate(()=>world.storageValue(99998)),1);
  await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
  assert.equal(await p.evaluate(()=>world.storageValue(99998)),1);
  assert(await go('Roa'));
  await p.evaluate(()=>world.coins=199);await route.click();
  assert.equal(await p.evaluate(()=>world.coins),199);
  await p.evaluate(()=>world.coins=401);await route.click();
  await p.waitForFunction(()=>!$('npcDialog').open,null,{timeout:5000});
  assert.deepEqual(await p.evaluate(()=>[world.player.x,world.player.y,world.player.z,world.coins,world.save().version]),[1141,744,7,201,1]);
  for(const [i,destination] of [[1,[1072,946,5]],[2,[1142,824,7]],[3,[965,827,7]],[4,[1195,637,7]]]){
   assert(await go('Roa'));
   const button=p.locator('[data-ferry="city '+i+'"]');
   await button.click();
   assert.equal(await p.evaluate(()=>world.coins),201);
   await p.evaluate(i=>world.addItem(13503+i,1),i);
   await button.click();
   await p.waitForFunction(()=>!$('npcDialog').open,null,{timeout:5000});
   assert.deepEqual(await p.evaluate(()=>[world.player.x,world.player.y,world.player.z,world.coins]),[...destination,1]);
   await p.evaluate(()=>world.coins=201);
  }
  assert.deepEqual(errors,[]);console.log('PASS ferry gates, Violet unlock, reload, fee, destination and save v1');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

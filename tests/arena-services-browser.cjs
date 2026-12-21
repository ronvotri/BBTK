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
   const n=world.npcs.find(n=>n.script===name);
   await D.world.around(n.x,n.y,n.z);
   for(let y=n.y-2;y<=n.y+2;y++)for(let x=n.x-2;x<=n.x+2;x++){
    if(!world.playerTileClear(x,y,n.z)||!world.canTalkFrom(n.id,{x,y,z:n.z}))continue;
    Object.assign(world.player,{x,y,z:n.z});world.placePet();motion.clear();draw();navigateNpc(n.id);
    return activeNpc===n.id;
   }
  },name);
  await p.evaluate(()=>{world.summoned=true;world.placePet();});
  for(let i=0;i<4;i++){
   await p.evaluate(()=>openFieldCommands());
   await p.locator('#fieldCommands button').filter({hasText:'Quay Pokémon về'}).nth(i).click();
   await p.waitForFunction(i=>world.pet.dir===i&&world.pet.facing8===[4,2,0,6][i],i,{timeout:2500});
  }
  await p.evaluate(()=>{world.storyState().coliseumLevel=20;world.storyState().storage[60010]=10000;});
  assert(await go('time maker.lua'));
  const action=k=>p.locator('[data-arena-service='+k+']');
  await action('reward').click({timeout:4000});
  assert.equal(await p.evaluate(()=>world.storageValue(50014)),1);
  assert(await action('reward').isDisabled());
  await action('title').click();
  assert.equal(await p.evaluate(()=>world.storageValue(60011)),-1);
  await action('title').click();
  assert.match(await p.evaluate(()=>world.storageValue(60011)),/Lính Mới/);
  await action('exchange').click();
  const n=p.getByLabel('Số kim cương');
  await n.click();
  const key=k=>p.locator('[data-quantity-key="'+k+'"]').click();
  await key('3');await key('ok');
  assert(await p.locator('#quantityKeypad').isVisible());
  assert.equal(await p.evaluate(()=>world.storageValue(60010)),10000);
  await key('max');await key('ok');
  assert.equal(await n.inputValue(),'2');
  assert.equal(await p.evaluate(()=>world.storageValue(60010)),10000);
  await action('confirm').click();
  assert.deepEqual(await p.evaluate(()=>[world.itemCount(2145),world.storageValue(60010)]),[2,0]);
  await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true');
  assert.deepEqual(await p.evaluate(()=>[world.save().version,world.itemCount(2145),world.storageValue(50014)]),[1,2,1]);
  assert.deepEqual(errors,[]);console.log('PASS turning, rank reward, title, points, save v1');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

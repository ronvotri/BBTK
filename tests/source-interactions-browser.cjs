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
  assert(await go('color ball.lua'));
  await p.waitForSelector('[data-ball-style=love]',{timeout:5000});
  assert.equal(await p.locator('[data-ball-style]').count(),10);
  await p.evaluate(()=>world.coins=2000);
  await p.click('[data-ball-style=love]');
  await p.getByText('Quay lại',{exact:true}).first().click({timeout:3000});
  assert.equal(await p.evaluate(()=>world.coins),2000);
  await p.click('[data-ball-style=love]');
  await p.locator('#npcActions button').last().click();
  assert.deepEqual(await p.evaluate(()=>[world.coins,world.team[world.active].ballStyle]),[0,11621]);
  assert(await p.locator('[data-ball-style=love]').isDisabled());
  await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
  assert.deepEqual(await p.evaluate(()=>[world.coins,world.team[world.active].ballStyle]),[0,11621]);
  assert(await go('saffari.lua'));
  await p.evaluate(()=>{world.coins=500;world.summoned=false});
  const enter=p.locator('#npcActions button').first();
  await enter.click();assert.equal(await p.evaluate(()=>world.coins),500);
  await p.evaluate(()=>{world.summoned=true;world.placePet()});
  await enter.click();await p.waitForFunction(()=>!$('npcDialog').open,null,{timeout:5000});
  assert.deepEqual(await p.evaluate(()=>[world.coins,world.itemCount(2644),world.player.x,world.player.y,world.player.z,world.save().version]),[0,30,975,756,7,1]);
  const ladder=await p.evaluate(async()=>{
   for(const k of Object.keys(D.content.mapItems)){
    const [x,y,z]=k.split(',').map(Number),ref=world.mapActionAt(x,y,z);
    if(ref?.binding.value!=='ladder stair.lua')continue;
    await D.world.around(x,y,z);
    if(!world.playerTileClear(x-1,y,z))continue;
    Object.assign(world.player,{x:x-1,y,z,dir:3,facing8:6});world.placePet();world.nativeEffects=[];
    if(await world.useMapAction(ref))return [world.player.dir,world.player.facing8,world.nativeEffects.some(e=>e.id===177&&e.z===world.player.z)];
   }
  });
  assert.deepEqual(ladder,[1,2,true]);assert.deepEqual(errors,[]);
  console.log('PASS ten ball styles, cancel, exact price, Safari and native ladder facing/effect');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

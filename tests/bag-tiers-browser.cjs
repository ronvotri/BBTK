/* Built UI, Mark and reload. Synthetic legal NPC approach, not a route test. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 assert.deepEqual(await p.evaluate(()=>[world.bagEquipment()?.id,world.itemCount(1994),world.bagCapacityState().capacity,world.storyState().starterBagGranted]),[1994,0,10,true]);
 await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 assert.deepEqual(await p.evaluate(()=>[world.bagEquipment()?.id,world.itemCount(1994),world.itemCount(2274)]),[1994,0,3]);
 await p.evaluate(async()=>{
  const npc=world.npcs.find(n=>n.name==='Mark'||n.id==='mark');if(!npc)throw Error('Source Mark missing');
  await D.world.around(npc.x,npc.y,npc.z);
  const pos=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z})).find(q=>world.canWalk(q.x,q.y,q.z)&&!world.occupiedNpc(q.x,q.y,q.z));
  if(!pos)throw Error('No legal approach fixture');
  world=new BBTKCore.World(D,{version:1,player:pos,team:[{key:'pikachu',level:10,hp:100}],coins:10000,balls:25,story:{inventory:{2274:3},storage:{},box:[],bagInitialized:true,bagEquipmentVersion:1}});
  motion.clear();renderUI();if(!openShop(npc.id))throw Error('Mark interaction failed');
 });
 await p.locator('#shopCategories [data-category=bag]').tap();await p.locator('#shopGrid [data-item="1994"]').tap();
 assert.equal(await p.locator('#shopQuantity').getAttribute('max'),'1');
 await p.locator('#shopConfirm').tap();assert.equal(await p.locator('#shopGrid [data-item="1994"]').count(),0);
 assert.equal(await p.evaluate(()=>world.itemCount(1994)),1);
 await p.locator('#closeShop').tap();await p.evaluate(()=>openBag());assert((await p.locator('#bagInfo').textContent()).includes('/10'));
 await p.locator('#bagGrid [data-item="1994"]').tap();await p.locator('#bagDetail .itemTargetRow button').tap();
 await p.evaluate(()=>openBag());assert((await p.locator('#bagInfo').textContent()).includes('/10'));assert.equal(await p.locator('#bagGrid [data-item="1994"]').count(),0);
 await p.screenshot({path:'test-results/cloud-bag-tiers-portrait.png'});
 await p.evaluate(()=>{closeBag();save();});await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 assert.deepEqual(await p.evaluate(()=>[world.bagEquipment()?.id,world.bagCapacityState().capacity,world.shopPrice('buy',1994),world.save().version]),[1994,10,null,1]);assert.deepEqual(errors,[]);
 console.log('PASS actual Mark one-time stock/quantity UI,bag display,equip and reload on headless portrait. Synthetic approach; no physical phone.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

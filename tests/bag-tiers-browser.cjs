/* Built UI, Mark and reload. Synthetic legal NPC approach, not a route test. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 assert.deepEqual(await p.evaluate(()=>[world.bagEquipment()?.id,world.itemCount(1994),world.bagCapacityState().capacity,world.storyState().starterBagGranted]),[1994,0,10,true]);
 await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 assert.deepEqual(await p.evaluate(()=>[world.bagEquipment()?.id,world.itemCount(1994),world.itemCount(2274)]),[1994,0,3]);
 await p.evaluate(async()=>{
  const npc=world.npcs.find(n=>n.role==='shop'&&world.marketAt(n.id)?.rank===0);if(!npc)throw Error('Source Mark missing');
  await D.world.around(npc.x,npc.y,npc.z);
  const pos=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]].map(([dx,dy])=>({x:npc.x+dx,y:npc.y+dy,z:npc.z})).find(q=>world.canWalk(q.x,q.y,q.z)&&!world.occupiedNpc(q.x,q.y,q.z));
  if(!pos)throw Error('No legal approach fixture');
  world=new BBTKCore.World(D,{version:1,player:pos,team:[{key:'pikachu',level:10,hp:100}],coins:10000,balls:25,story:{inventory:{2274:3},storage:{},box:[],bagInitialized:true,bagEquipmentVersion:1}});
  if(world.marketAt(npc.id)?.bag!==1994||world.shopPrice('buy',1994,npc.id)===null)throw Error('First Town Mark stock or one-time purchase fixture invalid');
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
 assert.deepEqual(await p.evaluate(()=>[world.bagEquipment()?.id,world.bagCapacityState().capacity,world.shopPrice('buy',1994,world.npcs.find(n=>n.role==='shop'&&world.marketAt(n.id)?.rank===0).id),world.save().version]),[1994,10,null,1]);// Use genuine Mark UI on the restored character. Fill the last eight slots
 // with synthetic material grants, then verify both money and capacity gates.
 await p.evaluate(()=>{
  for(const i of Object.values(D.itemCatalog))if(i.kind==='material'&&world.isInventoryGridItem(i.id)&&world.itemCount(i.id)===0&&world.bagCapacityState().free>0)world.addItem(i.id,1);
  if(world.bagCapacityState().free!==0)throw Error('Full fixture incomplete');
  const npc=world.npcs.find(n=>n.role==='shop'&&world.marketAt(n.id)?.rank===0);if(!openShop(npc.id))throw Error('Mark reload approach failed');
 });
 await p.locator('#shopGrid [data-item="2275"]').tap();
 assert(await p.locator('#shopConfirm').isDisabled());assert((await p.locator('#shopTotal').textContent()).includes('Túi đã đầy'));
 const cash=await p.evaluate(()=>world.coins);
 assert.equal(await p.evaluate(()=>world.shopTrade('buy',2275,1,shopNpcId)),false);
 assert.equal(await p.evaluate(()=>world.coins),cash);
 await p.locator('#shopGrid [data-item="2274"]').tap();assert(await p.locator('#shopConfirm').isEnabled());
 await p.locator('#shopConfirm').tap();assert.equal(await p.evaluate(()=>world.itemCount(2274)),4);
 await p.locator('#closeShop').tap();
 // A legal source depot approach, independent synthetic character. Real bound
 // ball metadata must stay in storage if withdrawal is blocked.
 await p.evaluate(async()=>{
  await BBTKWorld.prepare(D,WORLD_PACK_GZIP,{x:1023,y:1022,z:6});
  world=new BBTKCore.World(D,{version:1,player:{x:1023,y:1022,z:6},team:[{key:'pikachu',level:10,hp:100}],balls:20,story:{inventory:{2274:3},storage:{},box:[],bagInitialized:true,equippedBag:1994,bagEquipmentVersion:1,itemDepot:{inventory:{2274:2,2642:4},boundBalls:{2642:{count:3,owner:'QA source owner'}}}}});
  const fill=[];for(const i of Object.values(D.itemCatalog))if(i.kind==='material'&&world.isInventoryGridItem(i.id)&&world.itemCount(i.id)===0&&world.bagCapacityState().free>0){world.addItem(i.id,1);fill.push(i.id);}
  window.__bagCapacityFill=fill;
  if(fill.length!==8||!world.canUseDepot())throw Error('Depot fixture incomplete');
  motion.clear();renderUI();if(!openDepot())throw Error('Depot UI unavailable');
 });
 await p.locator('#depotVaultGrid [data-item="2642"]').tap();await p.locator('#depotConfirm').tap();
 assert((await p.locator('#depotReceipt').textContent()).includes('Túi đã đầy'));
 assert.deepEqual(await p.evaluate(()=>[world.itemCount(2642),world.depotItemCount(2642),world.itemDepotState().boundBalls[2642].count]),[0,4,3]);
 await p.locator('#depotVaultGrid [data-item="2274"]').tap();await p.locator('#depotConfirm').tap();
 assert.equal(await p.evaluate(()=>world.itemCount(2274)),4);
 const freeId=await p.evaluate(()=>__bagCapacityFill[0]);
 await p.locator('#depotGrid [data-item="'+freeId+'"]').tap();await p.locator('#depotConfirm').tap();
 await p.locator('#depotVaultGrid [data-item="2642"]').tap();await p.locator('#depotQuantity').tap();await p.locator('#quantityKeypad [data-quantity-key="4"]').tap();await p.locator('#quantityKeypad [data-quantity-key="ok"]').tap();await p.locator('#depotConfirm').tap();
 assert.deepEqual(await p.evaluate(()=>[world.itemCount(2642),world.depotItemCount(2642),world.boundBall(2642).count,world.bagCapacityState().used]),[4,0,3,10]);
 await p.evaluate(()=>{closeDepot();save();});await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 assert.deepEqual(await p.evaluate(()=>[world.itemCount(2642),world.boundBall(2642).count,world.bagCapacityState().used]),[4,3,10]);assert.deepEqual(errors,[]);
 console.log('PASS actual First Town Mark geographic and one-time stock/quantity UI,bag display,equip,full-slot Mark/depot rejection,stacking,bound-ball conservation and reload on headless portrait. Synthetic approach; no physical phone.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

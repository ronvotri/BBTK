/* Public source item fixtures only. Never load private owner saves in CI. */
const {chromium}=require('./gameplay-browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true');
 const fixture=await p.evaluate(async()=>{
  const row=BBTKDepotPlaces.depots.find(r=>r.pos[2]===6&&Math.abs(r.pos[0]-1020)<15&&Math.abs(r.pos[1]-1023)<15);if(!row)throw Error('No actual Oak item depot');await D.world.around(...row.pos);world=new BBTKCore.World(D);world.wild=[];world._sourceMonsters=true;
  const [x,y,z]=row.pos,approach=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({x:x+dx,y:y+dy,z})).find(q=>world.playerTileClear(q.x,q.y,q.z)&&world.lineOfSight(q,{x,y,z},true));if(!approach)throw Error('No legal source depot approach');Object.assign(world.player,approach);world.placePet();world.tick=()=>{};
  const ids=[1987,1988,2376,2525,2529,2550,13093,13094,13095,13097,13099,13508,13509,13510,13511];
  for(const id of ids){const item=D.itemCatalog[id];if(!item?.src)throw Error('Missing original sprite '+id);const image=new Image();image.src=item.src;await image.decode();if(!image.naturalWidth)throw Error('Bad source PNG '+id);}
  Object.assign(world.storyState(),{equippedBag:2003,bagEquipmentVersion:1,bagCapacity:40});for(const id of ids)world.addItem(id,id===2529?12:1);renderUI();return {ids,position:approach};
 });
 await p.locator('#trainerButton').tap();assert.match(await p.locator('#trainerBagSlot').getAttribute('aria-label'),/Ultra/);await p.locator('#closeTrainer').tap();
 await p.evaluate(()=>openDepot());const original=await p.evaluate(()=>world.itemCount(2529));await p.locator('#depotGrid [data-item="2529"]').dblclick();assert.equal(await p.evaluate(()=>world.depotItemCount(2529)),original);assert.equal(await p.locator('#depotVaultGrid [data-item="2529"] img').count(),1);assert.match(await p.locator('#depotVaultGrid [data-item="2529"]').textContent(),/client cũ/);
 await p.locator('#depotVaultGrid [data-item="2529"]').dblclick();assert.equal(await p.evaluate(()=>world.itemCount(2529)),original);assert.equal(await p.evaluate(()=>world.depotItemCount(2529)),0);
 await p.evaluate(()=>{save();closeDepot();openBag();});await p.locator('[data-bag-filter="all"]').tap();await p.locator('#bagGrid [data-item="2529"]').tap();assert.match(await p.locator('#bagDetail').textContent(),/client gốc/);assert.equal(await p.locator('#bagGrid [data-item="13097"]').count(),0,'Evolution book remains hidden');
 await p.reload();await p.waitForFunction(()=>document.body.dataset.ready==='true');assert.equal(await p.evaluate(()=>world.itemCount(2529)),original);assert.equal(await p.evaluate(()=>world.bagEquipment().id),2003);assert.deepEqual(errors,[]);console.log(JSON.stringify({sourceIconsDecoded:fixture.ids.length,depotTransferConserved:true,ultraSlots:40,legacyPlaceholderExplained:true,save1:true,privateData:false,physicalPhone:false}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

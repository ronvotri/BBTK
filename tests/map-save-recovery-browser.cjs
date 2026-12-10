const {chromium}=require('./gameplay-browser.cjs');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try {
  const page=await browser.newPage({viewport:{width:720,height:720},hasTouch:true,isMobile:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
  await page.waitForFunction(()=>document.body.dataset.ready==='true');
  const result=await page.evaluate(()=>{
   paused=true;
   // Inspect the final prepared game, including campaign/tower mentors and
   // upstairs buyers that are not raw NPC rows in the world export.
   const spawnPositions=new Set(D.spawns.map(a=>[a.x,a.y,a.z].join(',')));
   const spawnNpcOverlaps=world.npcs.filter(n=>spawnPositions.has([n.x,n.y,n.z].join(',')))
    .map(n=>({id:n.id,name:n.name,position:[n.x,n.y,n.z]}));
   const runtimeNpcCount=world.npcs.length;
   const persisted=JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]));
   const saved=JSON.parse(JSON.stringify(world.save())),original=JSON.stringify(saved);
   saved.player={x:12,y:12,z:7,dir:1,facing8:2,hp:77};
   const d={...D,start:[1,1,7],tiles:{'1,1,7':{walk:true,art:['0:106:0:0']},'12,12,7':{walk:true,art:['0:106:0:0']},'11,11,7':{walk:true,art:['0:106:0:0']},'12,11,7':{walk:true,art:['0:106:0:0']}},
    mapImport:{schema:1},spawns:[],npcs:[{id:'blocked-landing',x:11,y:11,z:7}],sourceRules:{...D.sourceRules,tiles:{}},fieldActions:{...D.fieldActions,stairs:{},targets:{}},world:{...D.world,pack:{...D.world.pack,transitions:{},specials:{}}}};
   d.world.tileAt=(x,y,z)=>d.tiles[[x,y,z].join(',')];
   const old=JSON.stringify(saved),destinationSave=JSON.parse(old);destinationSave.player.y=11;
   // The production exploration adapter reveals the normal local view on load.
   // Compare with an ordinary load at that same destination, not a different
   // position whose visible tiles naturally differ. All old exploration stays.
   const reference=new BBTKCore.World(d,destinationSave).save();
   d.tiles['12,12,7']={walk:false,solid:true,art:[]};
   const recovered=new BBTKCore.World(d,saved),after=recovered.save();
   const position=[after.player.x,after.player.y,after.player.z],hp=after.player.hp;
   delete after.player;delete reference.player;
   const diffs=(a,b,p='')=>JSON.stringify(a)===JSON.stringify(b)?[]:a&&b&&typeof a==='object'&&typeof b==='object'?[...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(k=>diffs(a[k],b[k],p+'.'+k)):[p];
   if(JSON.stringify(after)!==JSON.stringify(reference))throw Error('Imported map recovery changed save keys: '+diffs(after,reference).join(','));
   if(JSON.stringify(saved)!==old)throw Error('Original imported save object was mutated');
   if(JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))!==persisted)throw Error('Recovery wrote to the active browser profile');
   return {position,hp,fullSavePreserved:true,activeStorageUntouched:true,sourceSaveAvailable:original.length>0,
    runtimeNpcCount,spawnNpcOverlaps};
  });
  assert.deepEqual(result.position,[12,11,7]);assert.equal(result.hp,77);assert.deepEqual(errors,[]);
  assert(result.runtimeNpcCount>0);assert.deepEqual(result.spawnNpcOverlaps,[],'Map spawns must not occupy final restored/campaign/shop NPC positions');
  console.log('PASS browser imported-map recovery with complete production adapters',JSON.stringify(result));
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

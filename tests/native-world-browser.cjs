const {chromium}=require('./gameplay-browser.cjs'),path=require('path'),fs=require('fs'),assert=require('assert'),{pathToFileURL}=require('url');
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);await page.waitForFunction(()=>document.body.dataset.ready==='true');
 const setup=await page.evaluate(async()=>{paused=true;await D.world.around(1020,1020,7);const tanks=[];for(let y=995;y<1048;y++)for(let x=995;x<1048;x++){const t=world.tileAt(x,y,7);if(t?.art.some(k=>k.startsWith('0:10129:')))tanks.push({x,y,z:7});}if(!tanks.length)throw Error('Real source aquarium not found');const tank=tanks[0];Object.assign(world.player,{x:tank.x-2,y:tank.y+2,z:7});world.placePet();world.clock=0;world.wild=[];motion.clear();const entry=D.nativeWorld.items[10129],im=worldNativeSheet('items','10129',entry,0);await im.decode();return {tank,frames:entry.meta.frames,npc:world.npcs.find(n=>n.look===256)};});
 assert.equal(setup.frames,13);const pixels=await page.evaluate(()=>{const key='0:10129:0:0',samples=[];for(const clock of [0,500,1000,1500,6500]){world.clock=clock;const d=BBTKNativeWorld.art(D,key,clock),c=worldNativeCell('items',d.id,d.entry,d.cell);samples.push({frame:d.cell.frame,pixels:c.toDataURL()});}return samples;});assert.notEqual(pixels[0].pixels,pixels[1].pixels,'Aquarium pixels remained static');assert.equal(pixels[0].pixels,pixels[4].pixels,'Aquarium loop did not wrap');
 const scene=[];for(const clock of [0,500]){await page.evaluate(t=>{world.clock=t;draw();},clock);scene.push(await page.screenshot({path:path.resolve(__dirname,'../test-results/aquarium-frame-'+clock+'.png')}));}assert(!scene[0].equals(scene[1]),'Actual map did not animate aquarium');
 const npcs=await page.evaluate(async()=>{const mime=world.npcs.find(n=>n.look===256),oak=world.npcs.find(n=>n.id==='oak');if(!mime||!oak)throw Error('Missing original NPCs');const entry=D.nativeWorld.outfits[mime.look],im=worldNativeSheet('outfits',String(mime.look),entry,0);await im.decode();const results=[];for(const t of [0,500]){const f=BBTKNativeWorld.creatureFrame(D,mime.look,entry.meta.frames,{},false,t);const c=worldNativeCell('outfits',String(mime.look),entry,BBTKNativeWorld.rect(entry.meta,f,2));results.push(c.toDataURL());}return {different:results[0]!==results[1],oakFrames:D.nativeWorld.outfits[oak.look].meta.frames};});assert(npcs.different,'Real idle NPC pixels unchanged');assert.equal(npcs.oakFrames,1);
 // A native item placed by an actual content action must use the same animated rendering path.
 assert(await page.evaluate(()=>{const d=BBTKNativeWorld.art(D,'native:13092',500);return D.content.images[13092].clientId===10129&&d.id==='10129'&&d.serverId===13092&&d.cell.frame===1&&drawAnimatedWorldArt('native:13092',10,10,0,0,7)&&BBTKNativeWorld.art(D,'native:10129',500)===null;}));
 // Exercise every imported item through the actual runtime sheet/layer/frame crop path.
 const inventory=await page.evaluate(async()=>{let decoded=0,changed=0;const unchanged=[];for(const [id,entry]of Object.entries(D.nativeWorld.items)){for(let layer=0;layer<entry.sheets.length;layer++)await worldNativeSheet('items',id,entry,layer).decode();const frames=[];for(let f=0;f<entry.meta.frames;f++){const cell=worldNativeCell('items',id,entry,BBTKNativeWorld.rect(entry.meta,f));if(!cell)throw Error('Missing rendered item '+id);frames.push(cell.toDataURL());}decoded++;if(new Set(frames).size>1)changed++;else {let any=false;for(let y=0;y<entry.meta.patterns[1];y++)for(let x=0;x<entry.meta.patterns[0];x++){const variants=[];for(let f=0;f<entry.meta.frames;f++)variants.push(worldNativeCell('items',id,entry,BBTKNativeWorld.rect(entry.meta,f,x,y)).toDataURL());if(new Set(variants).size>1)any=true;}if(any)changed++;else unchanged.push(id);}if(nativeWorldSheets.bytes>16*1024*1024||nativeWorldCells.bytes>8*1024*1024)throw Error('Native cache overflow');}return{decoded,changed,unchanged};});assert.equal(inventory.decoded,278);assert(inventory.changed>220,'Most imported objects remained static');
 const walking=await page.evaluate(async()=>{const npc=world.npcs.find(n=>n.name==='Eltie'),oak=world.npcs.find(n=>n.id==='oak');await D.world.around(npc.x,npc.y,npc.z);Object.assign(world.player,{x:npc.x+6,y:npc.y,z:npc.z});world.placePet();world.wild=[];world._sourceMonsters=true;world._nativeNpcMotion?.clear();world.clock=0;BBTKNativeWorld.tickNpcs(world);motion.clear();motion.sample('npc:'+npc.id,npc,0);const before={x:npc.x,y:npc.y,z:npc.z},oakBefore={x:oak.x,y:oak.y,z:oak.z};for(let i=0;i<14;i++)world.tick(250);const after={x:npc.x,y:npc.y,z:npc.z},smooth=motion.sample('npc:'+npc.id,npc,world.clock);return{before,after,oakBefore,oakAfter:{x:oak.x,y:oak.y,z:oak.z},moving:smooth.moving,savedMotion:JSON.stringify(world.save()).includes('_nativeNpcMotion')};});assert.equal(walking.before.z,6,'Eltie belongs upstairs');assert.deepEqual(walking.before,walking.after,'Eltie must not block the upstairs corridor by wandering');assert.deepEqual(walking.oakBefore,walking.oakAfter);assert(!walking.moving);assert(!walking.savedMotion);
 // Actual map atlas crops keep hot images, isolate pixels and obey entry/byte caps.
 const mapCrops=await page.evaluate(()=>{
  const keys=Object.keys(D.images).filter(k=>{const m=D.images[k];return !m.src&&m.w===32&&m.h===32&&atlases[m.atlas]?.naturalWidth;});
  if(keys.length<385)throw Error('Not enough original 32px atlas crop fixtures');
  const hotKey=keys[0],hot=artSprite(hotKey),pixel=hot.toDataURL();
  for(const key of keys.slice(1,385)){artSprite(key);if(artSprite(hotKey)!==hot)throw Error('Hot map crop evicted');}
  if(hot.toDataURL()!==pixel)throw Error('Map crop pixel drift');
  const size=artCrops.entries.size,bytes=artCrops.bytes;
  if(size>384||bytes>8*1024*1024)throw Error('Map crop cache overflow');
  artCrops.delete(hotKey);if(hot.width||hot.height)throw Error('Evicted canvas backing store not released');
  const restored=artSprite(hotKey);if(restored===hot||restored.toDataURL()!==pixel)throw Error('Recrop did not preserve original pixels');
  return {size,bytes,hotRetained:true,evictedReleased:true,recropMatches:true};
 });
 // PMD cache lifecycle: deterministic fixtures only, not a physical memory benchmark.
 const pmdLifecycle=await page.evaluate(()=>{
  const now=performance.now(),oldPruneAt=spritePruneAt,activeId=world.catalog[world.team[0].key].id;
  const keys=['999999:fixture-old','999998:fixture-recent',activeId+':fixture-team','999997:fixture-missing','999996:fixture-replacement'];
  const [oldKey,recentKey,teamKey,missingKey,replacementKey]=keys;
  const make=()=>{const im=new Image();im.src='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';return im;};
  const stale=make(),recent=make(),team=make(),replacement=make(),obsolete=make();
  const before=pmdStats.released;
  try{
   const initialPreloads=Object.keys(spriteImages).filter(k=>/^\d+:/.test(k));
   if(!initialPreloads.every(k=>pmdUsage.has(k)))throw Error('Untracked PMD preload');
   spriteImages[oldKey]=stale;spriteImages[recentKey]=recent;spriteImages[teamKey]=team;spriteImages[replacementKey]=replacement;
   for(const k of [oldKey,teamKey,missingKey])pmdUsage.set(k,now-61000);
   pmdUsage.set(recentKey,now);pmdUsage.set(replacementKey,now);
   if(releasePmdImage(replacementKey,obsolete)||spriteImages[replacementKey]!==replacement)throw Error('Stale image removed replacement');
   spritePruneAt=0;pruneSprites(now);
   if(spriteImages[oldKey]||pmdUsage.has(oldKey)||stale.hasAttribute('src')||stale.onload||stale.onerror)throw Error('Expired animation not released');
   if(spriteImages[teamKey]!==team||spriteImages[recentKey]!==recent||spriteImages[replacementKey]!==replacement)throw Error('Hot or team animation evicted');
   if(pmdUsage.has(missingKey))throw Error('Orphan usage entry retained');
   if(pmdStats.released-before!==1)throw Error('Unexpected prune count');
   return {trackedRealPreloads:initialPreloads.length,expiredReleased:1,hotAndTeamRetained:true,orphanRemoved:true,replacementProtected:true};
  }finally{for(const k of keys)releasePmdImage(k);obsolete.removeAttribute('src');spritePruneAt=oldPruneAt;}
 });
 const bounds=await page.evaluate(()=>({sheets:nativeWorldSheets.entries.size,sheetBytes:nativeWorldSheets.bytes,cells:nativeWorldCells.entries.size,cellBytes:nativeWorldCells.bytes,schema:world.save().version}));assert(bounds.sheets<=64&&bounds.sheetBytes<=16*1024*1024&&bounds.cells<=192&&bounds.cellBytes<=8*1024*1024);assert.equal(bounds.schema,1);
 assert.deepEqual(errors,[]);fs.writeFileSync(path.resolve(__dirname,'../test-results/native-world-browser.json'),JSON.stringify({setup,npcs,bounds,inventory,walking,mapCrops,pmdLifecycle},null,2));console.log('PASS real-map 13-frame aquarium pixel motion, native furniture rendering, actual Mr Mime idle/Oak static, bounded caches and save v1',JSON.stringify({tank:setup.tank,bounds,inventory,walking,mapCrops,pmdLifecycle}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});

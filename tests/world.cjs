const fs=require('fs'),path=require('path'),zlib=require('zlib'),assert=require('assert'),vm=require('vm');
const {World,key}=require('../src/core.js');require('../src/combat.js');const {prepare}=require('../src/world.js');require('../src/story.js');
const out=path.resolve(__dirname,'../dist'),dataFile=fs.readdirSync(out).find(n=>/^data\./.test(n)),worldFile=fs.readdirSync(out).find(n=>/^world\./.test(n));
globalThis.RESTORED_NPCS=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../assets/restored-npcs.json'),'utf8'));
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(out,dataFile),'utf8')+';this.data=GAME_DATA',ctx);const D=ctx.data;
const encoded=JSON.parse(fs.readFileSync(path.join(out,worldFile),'utf8').replace(/^const WORLD_PACK_GZIP=/,'').replace(/;$/,''));
(async()=>{
 await prepare(D,encoded);const p=D.world.pack;if(['ground-extension-v1','ground-and-monsters-v1','source-monsters-v1','studio-actors-v2','studio-world-v3'].includes(D.mapImport?.policy)){assert.equal(p.report.tiles,D.mapImport.checkedTiles);assert.equal(p.report.tiles,D.mapImport.baselineTiles+D.mapImport.addedTiles-(D.mapImport.removedTiles||0));}else assert.equal(p.report.tiles,1153894);if(['studio-actors-v2','studio-world-v3'].includes(D.mapImport?.policy)){assert.equal(p.npcs.length,D.mapImport.checkedNpcPlacements);assert.equal(D.npcs.length,p.npcs.length+RESTORED_NPCS.filter(n=>!p.npcs.some(a=>a.name===n.name)&&!p.npcAuthority.includes(n.name)).length);for(const n of p.npcs)assert(D.npcs.some(a=>a.name===n.name&&a.x===n.x&&a.y===n.y&&a.z===n.z),'Manual NPC moved or removed: '+n.name);}else assert.equal(D.npcs.length,84);await D.world.around(D.start[0],D.start[1],6);assert(D.world.loaded.has(key(D.start[0]>>5,D.start[1]>>5,7)));assert.deepEqual(BBTKWorld.visibleFloors(6),[7,6]);if(['source-monsters-v1','studio-actors-v2','studio-world-v3'].includes(D.mapImport?.policy))assert.equal(D.spawns.length,D.mapImport.checkedMonsterPlacements);else assert.equal(D.spawns.length,3093);assert.equal(Object.keys(p.report.floors).length,16);assert(Object.keys(p.transitions).length>100);
 let total=0;const floors={},chunks={};for(const [ck,b64]of Object.entries(p.chunks)){const rows=JSON.parse(zlib.gunzipSync(Buffer.from(b64,'base64')));chunks[ck]=new Map();for(let i=0;i<rows.length;i+=2){assert(rows[i]>=0&&rows[i]<1024);assert(p.palette[rows[i+1]]);chunks[ck].set(rows[i],rows[i+1]);total++;}const z=ck.split(',')[2];floors[z]=(floors[z]||0)+rows.length/2;}
 assert.equal(total,p.report.tiles);assert.deepEqual(floors,p.report.floors);

 // Regression: underground voids must use real deeper chunks, not the
 // background fill. Keep surface separation and the bounded two-floor view.
 assert.deepEqual(BBTKWorld.visibleFloors(0),[7,6,5,4,3,2,1,0]);
 assert.deepEqual(BBTKWorld.visibleFloors(7),[7]);
 assert.deepEqual(BBTKWorld.visibleFloors(8),[10,9,8]);
 assert.deepEqual(BBTKWorld.visibleFloors(9),[11,10,9]);
 assert.deepEqual(BBTKWorld.visibleFloors(13),[15,14,13]);
 assert.deepEqual(BBTKWorld.visibleFloors(14),[15,14]);
 assert.deepEqual(BBTKWorld.visibleFloors(15),[15]);
 const underground=Object.keys(p.chunks).find(k=>{
  const [cx,cy,z]=k.split(',').map(Number);
  return z>=9&&z<=15&&chunks[k].size&&p.chunks[key(cx,cy,z-1)];
 });
 assert(underground,'Real adjacent underground floors required');
 const [ucx,ucy,uz]=underground.split(',').map(Number);
 await D.world.around(ucx*32+16,ucy*32+16,uz-1);
 assert(D.world.loaded.has(underground),'Deeper cave floor must be loaded without entering it');
 const [ui,up]=chunks[underground].entries().next().value;
 assert.deepEqual(D.world.tileAt(ucx*32+ui%32,ucy*32+Math.floor(ui/32),uz).art,p.palette[up][0]);
 const undergroundDecodes=D.world.stats.chunkDecodes;
 await D.world.around(ucx*32+16,ucy*32+16,uz-1);
 assert.equal(D.world.stats.chunkDecodes,undergroundDecodes,'Stable cave view must reuse decoded chunks');

 for(const [arts]of p.palette)for(const art of arts)assert(D.images[art]);
 for(const [source,[x,y,z]]of Object.entries(p.transitions)){assert.equal(Math.abs(Number(source.split(',')[2])-z),1);const index=chunks[key(x>>5,y>>5,z)]?.get((y%32)*32+x%32);assert(index!==undefined&&(p.palette[index][1]&1));}
 const w=new World(D);assert(w.canWalk(...D.start));const stair=Object.entries(p.transitions).find(([k])=>k.endsWith(',7'));assert(stair);const [sx,sy,sz]=stair[0].split(',').map(Number);await D.world.around(sx,sy,sz);Object.assign(w.player,{x:sx-1,y:sy,z:sz});assert(w.move(1,0));await new Promise(resolve=>setTimeout(resolve,50));assert.equal(w.player.z,stair[1][2]);
 // An already loaded neighborhood does not start new decompression jobs.
 const [ax,ay,az]=D.start;await D.world.around(ax,ay,az);
 const ready={...D.world.stats};
 // Numerical lookup and the old compatibility proxy must see identical source cells.
 for(let y=ay-8;y<=ay+8;y++)for(let x=ax-8;x<=ax+8;x++)assert.strictEqual(D.world.tileAt(x,y,az),D.tiles[key(x,y,az)]);
 for(let i=0;i<12;i++)await D.world.around(ax,ay,az);
 assert.equal(D.world.stats.chunkDecodes,ready.chunkDecodes);
 assert.equal(D.world.stats.readyRegions-ready.readyRegions,12);
 // A failed decode must not poison the in-flight cache forever.
 const missing=Object.keys(p.chunks).find(k=>!D.world.loaded.has(k)&&!D.world.loading.has(k));
 assert(missing);const original=p.chunks[missing],failedBefore=D.world.stats.chunkErrors;
 try{p.chunks[missing]='!';await assert.rejects(D.world.load(missing));}
 finally{p.chunks[missing]=original;}
 assert.equal(D.world.stats.chunkErrors,failedBefore+1);
 assert(!D.world.loading.has(missing)&&!D.world.loaded.has(missing));
 const sharedBefore={...D.world.stats};
 const [first,second]=await Promise.all([D.world.load(missing),D.world.load(missing)]);
 assert.strictEqual(first,second);assert.equal(D.world.stats.chunkDecodes-sharedBefore.chunkDecodes,1);
 assert.equal(D.world.stats.sharedDecodes-sharedBefore.sharedDecodes,1);
 assert(!D.world.loading.has(missing));assert.equal(first.size,chunks[missing].size);
 console.log('PASS map cache: 12 ready-region requests, zero new decodes; failed decode retry and concurrent dedup',JSON.stringify(D.world.stats));
 const saved=JSON.parse(JSON.stringify(w.save()));await prepare(D,encoded,saved.player);const restored=new World(D,saved);assert.equal(restored.player.z,w.player.z);assert.equal(restored.player.x,w.player.x);
 console.log('PASS all '+p.report.tiles+' verified tiles, 16 floors, art references, NPCs, spawns, stairs and save outside starting region; chunk cache '+D.world.loaded.size);
})().catch(e=>{console.error(e);process.exitCode=1});

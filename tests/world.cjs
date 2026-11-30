const fs=require('fs'),path=require('path'),zlib=require('zlib'),assert=require('assert'),vm=require('vm');
const {World,key}=require('../src/core.js');require('../src/combat.js');const {prepare}=require('../src/world.js');require('../src/story.js');
const out=path.resolve(__dirname,'../dist'),dataFile=fs.readdirSync(out).find(n=>/^data\./.test(n)),worldFile=fs.readdirSync(out).find(n=>/^world\./.test(n));
globalThis.RESTORED_NPCS=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../assets/restored-npcs.json'),'utf8'));
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(out,dataFile),'utf8')+';this.data=GAME_DATA',ctx);const D=ctx.data;
const encoded=JSON.parse(fs.readFileSync(path.join(out,worldFile),'utf8').replace(/^const WORLD_PACK_GZIP=/,'').replace(/;$/,''));
(async()=>{
 await prepare(D,encoded);const p=D.world.pack;assert.equal(p.report.tiles,1153893);assert.equal(D.npcs.length,84);await D.world.around(D.start[0],D.start[1],6);assert(D.world.loaded.has(key(D.start[0]>>5,D.start[1]>>5,7)));assert.deepEqual(BBTKWorld.visibleFloors(6),[7,6]);assert.equal(D.spawns.length,3097);assert.equal(Object.keys(p.report.floors).length,16);assert(Object.keys(p.transitions).length>100);
 let total=0;const floors={},chunks={};for(const [ck,b64]of Object.entries(p.chunks)){const rows=JSON.parse(zlib.gunzipSync(Buffer.from(b64,'base64')));chunks[ck]=new Map();for(let i=0;i<rows.length;i+=2){assert(rows[i]>=0&&rows[i]<1024);assert(p.palette[rows[i+1]]);chunks[ck].set(rows[i],rows[i+1]);total++;}const z=ck.split(',')[2];floors[z]=(floors[z]||0)+rows.length/2;}
 assert.equal(total,p.report.tiles);assert.deepEqual(floors,p.report.floors);
 for(const [arts]of p.palette)for(const art of arts)assert(D.images[art]);
 for(const [source,[x,y,z]]of Object.entries(p.transitions)){assert.equal(Math.abs(Number(source.split(',')[2])-z),1);const index=chunks[key(x>>5,y>>5,z)]?.get((y%32)*32+x%32);assert(index!==undefined&&(p.palette[index][1]&1));}
 const w=new World(D);assert(w.canWalk(...D.start));const stair=Object.entries(p.transitions).find(([k])=>k.endsWith(',7'));assert(stair);const [sx,sy,sz]=stair[0].split(',').map(Number);await D.world.around(sx,sy,sz);Object.assign(w.player,{x:sx-1,y:sy,z:sz});assert(w.move(1,0));await new Promise(resolve=>setTimeout(resolve,50));assert.equal(w.player.z,stair[1][2]);
 const saved=JSON.parse(JSON.stringify(w.save()));await prepare(D,encoded,saved.player);const restored=new World(D,saved);assert.equal(restored.player.z,w.player.z);assert.equal(restored.player.x,w.player.x);
 console.log('PASS all 1,153,893 original tiles, 16 floors, art references, 83 NPCs, 3,097 spawns, stairs and save outside starting region; chunk cache '+D.world.loaded.size);
})().catch(e=>{console.error(e);process.exitCode=1});

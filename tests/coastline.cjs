const fs=require('fs'),path=require('path'),zlib=require('zlib'),vm=require('vm'),assert=require('assert');
const {World,key}=require('../src/core.js');for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing'])require('../src/'+f+'.js');
const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.data=GAME_DATA',scope);const species=scope.data.species;
function fixture(keyName='pikachu',saved){const tiles={};for(let x=0;x<24;x++)for(let y=0;y<24;y++)tiles[key(x,y,7)]={walk:true,art:['0:106:0:0']};const D={tiles,species:JSON.parse(JSON.stringify(species)),start:[10,10,7],spawns:[{x:13,y:10,z:7,name:'pidgey',sourceName:'Pidgey 5-10'}],itemCatalog:JSON.parse(JSON.stringify(require('../assets/items.json'))),services:JSON.parse(JSON.stringify(require('../assets/services.json'))),fieldActions:require('../assets/field-actions.json'),images:{},world:{pack:{loot:{},transitions:{},gymTeams:{}},around:async()=>{}},npcs:[]};BBTKContent.install(D,content);const w=new World(D,saved);w.team[0].key=keyName;return w;}

// Client IDs are not server IDs: inspect every legacy/source fishing ground.
for(const cid of content.terrain.fishingWater){
 const w=fixture('oddish'),traits=content.itemTraits[cid];w.data.tiles['11,10,7']={walk:traits.walk,solid:traits.solid,art:['0:'+cid+':0:0']};
 assert(!w.canWalk(11,10,7),'Foot water '+cid);assert(!w.canWalk(11,10,7,w.pet));
 const before={...w.player};assert(!w.move(1,0));assert(!w.moveWithIntent(1,0));assert.deepEqual(w.player,before);assert(!w.travelState());
 assert(!w.findPathFrom(w.player,11,10,7).length);
 if(traits.walk){const surf=fixture('squirtle');surf.data.tiles['11,10,7']=w.data.tiles['11,10,7'];assert(surf.move(1,0));assert.equal(surf.travelState().mode,'surf');assert(!surf.summoned);assert(!surf.canWalk(11,10,7,surf.pet));assert(surf.move(-1,0));assert(!surf.travelState());}
}
let w=fixture('oddish');w.data.tiles['11,10,7']={walk:true,solid:false,art:['0:106:0:0','field:4809']};assert(w.canWalk(11,10,7),'Field server-ID namespace must not become a water client ID');
// A decorative layer before the ground, or a native ground edit, cannot hide water.
w=fixture('oddish');w.data.tiles['11,10,7']={walk:true,solid:false,art:['0:1755:0:0','0:4809:0:0']};
// 1755 really is an explicit bridge: preserve that exception.
assert(w.canWalk(11,10,7));
w.data.tiles['11,10,7'].art=['0:1182:0:0','0:4809:0:0'];assert(!w.canWalk(11,10,7));
const waterSid=4820;w.data.content.images[waterSid]={clientId:4809};w.data.tiles['11,10,7'].art=['native:'+waterSid];assert(!w.canWalk(11,10,7));
for(const cid of content.bridgeClients){w.data.tiles['11,10,7']={walk:true,solid:false,art:['0:4809:0:0','0:'+cid+':0:0']};assert(w.canWalk(11,10,7),'Bridge '+cid);}
// Do not admit diagonal corner cutting, manual sidesteps or NPCs onto water.
w=fixture('oddish');w.data.tiles['11,10,7']={walk:true,solid:false,art:['0:629:0:0']};assert(!w.move(1,1));assert(!w.stepActor(w.pet,[[11,10]]));
// Save v1 stranded at sea recovers nearby on the same floor and preserves data.
w=fixture('oddish');w.player={x:12,y:12,z:7,dir:1,hp:64};w.team[0].hp=64;w.coins=234;w.addItem(2147,7);const save=JSON.parse(JSON.stringify(w.save())),D=w.data;
for(let y=11;y<=13;y++)for(let x=11;x<=13;x++)D.tiles[key(x,y,7)]={walk:true,solid:false,art:['0:629:0:0']};
const restored=new World(D,save);assert(!restored.terrainAt(restored.player.x,restored.player.y,7).includes('water'));assert.equal(restored.player.z,7);assert.equal(restored.player.hp,64);assert.equal(restored.coins,234);assert.equal(restored.team[0].key,'oddish');assert.equal(restored.team[0].hp,64);assert.equal(restored.itemCount(2147),w.itemCount(2147));assert(restored.events.some(e=>e.includes('bờ gần nhất')));assert(!JSON.stringify(restored.save()).includes('savedShore'));
// Legitimate Surf saves stay on the water; no forced shore recovery.
w=fixture('squirtle');w.data.tiles['11,10,7']={walk:true,solid:false,art:['0:4809:0:0']};assert(w.move(1,0));const surfSave=JSON.parse(JSON.stringify(w.save())),surfRestore=new World(w.data,surfSave);assert.equal(surfRestore.player.x,11);assert.equal(surfRestore.travelState().mode,'surf');

// Inspect every water-bearing palette and every occurrence in the original world,
// not only the hand-picked shore. Source water art, not rendered color, is evidence.
const manifest=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../assets/world-parts.json'),'utf8'));
const pack=JSON.parse(zlib.gunzipSync(Buffer.from(manifest.parts.map(p=>fs.readFileSync(path.resolve(__dirname,'../assets/world-parts',p),'utf8')).join(''),'base64'))),waterClients=new Set(content.terrain.fishingWater),waterPalettes=new Set();
w=fixture('oddish');let bridges=0;
for(let i=0;i<pack.palette.length;i++){const [art,flags]=pack.palette[i];if(!art.some(a=>waterClients.has(Number(a.split(':')[1]))))continue;waterPalettes.add(i);w.data.tiles['11,10,7']={art,walk:!!(flags&1),solid:!!(flags&4)};const bridge=art.some(a=>content.bridgeClients.includes(Number(a.split(':')[1])));if(bridge){bridges++;assert.equal(w.canWalk(11,10,7),!!(flags&1));}else{assert(w.terrainAt(11,10,7).includes('water'),'Unclassified source water palette '+i);assert(!w.canWalk(11,10,7),'World water palette '+i);}}
let waterTiles=0;for(const encoded of Object.values(pack.chunks)){const rows=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64')));for(let i=1;i<rows.length;i+=2)if(waterPalettes.has(rows[i]))waterTiles++;}assert(waterTiles>10000);
(async()=>{w=fixture('oddish');w.data.world.travel=async()=>true;w.data.tiles['11,10,7']={walk:true,solid:false,art:['0:629:0:0']};const p={...w.player};assert(w.travelThrough([11,10,7]));await new Promise(r=>setImmediate(r));assert.deepEqual(w.player,p,'Raw stair walk bit bypassed water');assert(!w.travelling);
console.log('PASS source water/Surf/bridge/diagonal/manual/path/NPC/save rules; '+waterPalettes.size+' original water palettes / '+waterTiles+' map tiles / '+bridges+' bridge palettes; staircase destination guard');})().catch(e=>{console.error(e);process.exitCode=1});


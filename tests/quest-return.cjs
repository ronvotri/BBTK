/* Source-backed town chest completion: real offline World, schema 1 and verified Lua. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const {World,key}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing','playability'])require('../src/'+f+'.js');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(read('assets/original-library/manifest.json')),encoded=read('assets/original-library/'+manifest.sources.file);
assert.equal(sha(encoded),manifest.sources.sha256);
const raw=zlib.gunzipSync(Buffer.from(encoded.toString(),'base64'));assert.equal(sha(raw),manifest.sources.decodedSha256);
const archive=JSON.parse(raw).files;
const content=JSON.parse(zlib.gunzipSync(Buffer.from(read('assets/content.json.gz.b64').toString(),'base64'))),scope={};
vm.createContext(scope);vm.runInContext(read('assets/data.js').toString()+';this.data=GAME_DATA',scope);
const cases=[
 {uid:55000,name:'pewter',level:36,xp:30000,items:[[2146,10],[2160,50]]},
 {uid:55001,name:'desert',level:41,xp:40000,items:[[2645,30],[2160,50]]},
 {uid:55003,name:'venom',level:31,xp:20000,items:[[2160,30]]}
];
function source(name){const e=archive['data/actions/scripts/quest/'+name+'.lua'];assert(e,name);const bytes=Buffer.from(e.rawBase64,'base64');assert.equal(sha(bytes),e.sha256);return bytes.toString('latin1');}
function fixture(){
 const tiles={};for(let x=0;x<24;x++)for(let y=0;y<24;y++)tiles[key(x,y,7)]={walk:true,art:['0:106:0:0']};
 const D={tiles,species:JSON.parse(JSON.stringify(scope.data.species)),start:[10,10,7],spawns:[],itemCatalog:JSON.parse(JSON.stringify(require('../assets/items.json'))),services:JSON.parse(JSON.stringify(require('../assets/services.json'))),fieldActions:require('../assets/field-actions.json'),images:{},world:{pack:{loot:{},transitions:{},gymTeams:{}},around:async()=>{}},npcs:[]};BBTKContent.install(D,content);return new World(D);
}
const pos=p=>[p.x,p.y,p.z],ref=uid=>({item:{uid},token:'test:'+uid});
(async()=>{
 for(const q of cases){
  const lua=source(q.name);
  assert(lua.includes('getPlayerLevel(cid) > '+(q.level-1)));assert(lua.includes('doPlayerSetStorageValue(cid, '+q.uid+', 1)'));assert(lua.includes('doTeleportThing(cid, town)'));assert(lua.includes('doTeleportThing(getCreatureSummons(cid)[1], town, true)'));assert(lua.includes('doPlayerAddExp(cid, '+q.xp+')'));
  for(const [id,n]of q.items)assert(lua.includes('doPlayerAddItem(cid, '+id+', '+n+')'));
  const w=fixture(),s=w.storyState(),beforeXp=s.trainerXp,counts=q.items.map(([id])=>w.itemCount(id)),origin=pos(w.player);
  s.home={x:12,y:12,z:7};w.team[0].level=q.level-1;
  assert.strictEqual(await w.questChest(ref(q.uid)),false,'level gate');assert.deepEqual(pos(w.player),origin);assert(w.storageValue(q.uid)<=0);
  w.team[0].level=q.level;w.gymBattle={};assert.strictEqual(await w.questChest(ref(q.uid)),false,'gym gate');w.gymBattle=null;
  s.home={x:12,y:12,z:-1};assert.strictEqual(await w.questChest(ref(q.uid)),false,'invalid home');assert(w.storageValue(q.uid)<=0);assert.equal(s.trainerXp,beforeXp);assert.deepEqual(q.items.map(([id])=>w.itemCount(id)),counts);assert.deepEqual(pos(w.player),origin);
  s.home={x:12,y:12,z:7};s.inventory[2160]=999999;assert.strictEqual(await w.questChest(ref(q.uid)),false,'inventory capacity');s.inventory[2160]=counts[q.items.findIndex(([id])=>id===2160)];
  const results=await Promise.all([w.questChest(ref(q.uid)),w.questChest(ref(q.uid))]);assert.deepEqual(results,[true,false],'concurrent claims');
  assert.deepEqual(pos(w.player),[12,12,7]);assert.equal(w.pet.z,7);assert(w.distance(w.player,w.pet)<=1);assert.equal(w.storageValue(q.uid),1);assert.equal(s.trainerXp,beforeXp+q.xp);
  q.items.forEach(([id,n],i)=>assert.equal(w.itemCount(id),counts[i]+n));
  const saved=JSON.parse(JSON.stringify(w.save()));assert.equal(saved.version,1);const again=new World(w.data,saved);assert.equal(again.storageValue(q.uid),1);assert.strictEqual(await again.questChest(ref(q.uid)),false);assert.equal(again.storyState().trainerXp,beforeXp+q.xp);q.items.forEach(([id,n],i)=>assert.equal(again.itemCount(id),counts[i]+n));
 }
 const w=fixture();w.team[0].level=36;Object.assign(w.player,{x:15,y:15,z:7});w.placePet();delete w.storyState().home;assert(await w.questChest(ref(55000)));assert.deepEqual(pos(w.player),w.data.start,'legacy save fallback');
 const ice=source('ice');assert(ice.includes('doPlayerSetStorageValue(cid, 55002, 1)'));const skier=fixture();assert(skier.storageValue(55002)<=0);assert(skier.questChest(ref(55002)));assert.equal(skier.storageValue(55002),1);assert(!skier.questChest(ref(55002)));assert.equal(new World(skier.data,JSON.parse(JSON.stringify(skier.save()))).storageValue(55002),1);
 console.log('PASS source-backed Pewter/Desert/Venom: level, home, inventory, concurrent/duplicate claim, schema1 reload; Ice ski storage regression');
})().catch(e=>{console.error(e);process.exitCode=1;});

const assert=require('assert'),{World,key}=require('../src/core.js');require('../src/combat.js');require('../src/story.js');require('../src/items.js');
const tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true};
const data={tiles,start:[7,7,7],itemCatalog:require('../assets/items.json'),species:[{key:'pikachu',name:'Pikachu',atk:55,def:40,hp:35,moves:[]},{key:'pidgey',name:'Pidgey',atk:45,def:40,hp:40,moves:[]}],spawns:[{x:9,y:7,z:7,name:'pidgey'}],npcs:[{id:'mark',name:'Mark',role:'shop',x:8,y:7,z:7}]};
let w=new World(data);assert(w.initializeBag());assert(!w.initializeBag());assert.equal(w.itemCount(2274),3);assert(!w.useBagItem(2274));assert.equal(w.itemCount(2274),3);
assert(w.assignQuickItem(0,2274));assert(w.assignQuickItem(1,2147));assert(!w.assignQuickItem(6,2147));assert(!w.assignQuickItem(2,999));
w.team[0].hp=40;assert(w.useQuickItem(0));assert.equal(w.team[0].hp,60);assert.equal(w.itemCount(2274),2);assert(!w.useQuickItem(0));assert.equal(w.itemCount(2274),2);
let save=JSON.parse(JSON.stringify(w.save()));w=new World(data,save);assert(!w.initializeBag());assert.equal(w.itemCount(2274),2);assert.equal(w.itemsState().quickSlots[0],2274);assert(!w.useQuickItem(0),'Reload reset potion cooldown');w.clock+=8000;
w.gymBattle={};assert(!w.useQuickItem(0));w.gymBattle=null;w.summoned=false;assert(!w.useQuickItem(0));w.summoned=true;assert(w.useQuickItem(0));assert.equal(w.team[0].hp,80);
const coins=w.coins;assert(w.buySupply(2274,1));assert.equal(w.coins,coins-5);assert.equal(w.itemCount(2274),2);assert(!w.buySupply(2274,99));assert(!w.buySupply(2274,.5));w.player.x=0;assert(!w.buySupply(2274,1));
w.player.x=7;w.selectTarget(w.wild[0].id);let balls=w.balls;assert(!w.useQuickItem(1));assert.equal(w.balls,balls);w.damage(w.wild[0],999);w.useQuickItem(1);assert.equal(w.balls,balls-1);assert(!w.useQuickItem(1));assert.equal(w.balls,balls-1);
assert(w.assignQuickItem(0,null));assert.equal(w.itemsState().quickSlots[0],null);assert.equal(w.save().version,1);
console.log('PASS Pokébag starter once, owned-item assignment, healing/counts/cooldown across save, gym/summon guards, shop proximity/no overdraft and KO-only shared Pokéballs');

const old={...w.save(),story:{...w.save().story,quickSlots:[2274,2147,null,null,null]}};const migrated=new World(data,old);assert.equal(migrated.itemsState().quickSlots.length,6);assert.equal(migrated.itemsState().quickSlots[0],2274);assert.equal(migrated.itemsState().quickSlots[5],null);assert(migrated.assignQuickItem(5,2147));

 // New tools share the existing save-v1 quickSlots array, not a shadow bag.
 data.itemCatalog[2120]={id:2120,kind:'rope',name:'Rope'};
 for(const id of [13088,13089,13090,13091])data.itemCatalog[id]={id,kind:'rod',name:'Rod '+id};
 const tools=new World(data);tools.initializeBag();
 assert(!tools.assignQuickItem(0,2120),'Cannot assign an unowned tool');
 for(const id of [2120,13088,13089,13090,13091])tools.addItem(id,1);
 const originalCapacity=tools.bagCapacityState();
 for(const id of [2120,13088,13089,13090,13091]){
  assert(tools.isInventoryGridItem(id));assert(tools.assignQuickItem(2,id));assert(!tools.isInventoryGridItem(id));
  assert(tools.assignQuickItem(3,id));assert.equal(tools.itemsState().quickSlots[2],null);assert.equal(tools.itemsState().quickSlots[3],id);
  const restored=new World(data,JSON.parse(JSON.stringify(tools.save())));assert.equal(restored.save().version,1);assert.equal(restored.itemCount(id),1);
  assert(!restored.isInventoryGridItem(id));assert(restored.assignQuickItem(3,null));assert(restored.isInventoryGridItem(id));
  assert(tools.assignQuickItem(3,null));assert(tools.isInventoryGridItem(id));assert.equal(tools.itemCount(id),1);
 }
 assert.deepEqual(tools.bagCapacityState(),originalCapacity);assert(!tools.isDepotGridItem(2120));
 assert(tools.assignQuickItem(2,13088));assert(tools.assignQuickItem(2,13089));assert(tools.isInventoryGridItem(13088));assert(!tools.isInventoryGridItem(13089));
 assert(tools.assignQuickItem(2,2274));assert(tools.isInventoryGridItem(13089));assert.equal(tools.itemCount(13089),1);
 console.log('PASS field tools quick-slot visibility, move/replacement, unchanged counts/capacity and save1 reload');

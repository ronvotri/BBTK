/* Synthetic save, source catalog and Mark transaction regression. */
const assert=require('node:assert/strict'),{World,key}=require('../src/core.js');
for(const f of ['combat','story','items','services'])require('../src/'+f+'.js');
const raw=require('../assets/npc-rewards-036/rewards.json');
const tiers={1994:10,1997:20,1999:30,2003:40,13103:60,12898:80,13106:100};
const sourceCommon={1994:40,1997:60,1999:90,2003:120};
function fixture(saved){
 const tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true};
 const itemCatalog={2147:{id:2147,kind:'ball',name:'Pokeball'},2120:{id:2120,kind:'rope'},13156:{id:13156,kind:'evolution'},2274:{id:2274,kind:'potion'},2275:{id:2275,kind:'medicine',name:'Medicine'}};
 for(const [id,capacity] of Object.entries(sourceCommon))itemCatalog[id]={id:+id,kind:'bag',name:'Bag '+id,capacity};
 for(const [id,b] of Object.entries(raw.bags))itemCatalog[id]={id:+id,kind:'bag',name:'Bag '+id,capacity:b.capacity};
 return new World({tiles,start:[7,7,7],content:{peace:[]},sourceNpcRewards:raw,itemCatalog,services:{shop:{buy:{1994:40,1997:200,1999:1000,2003:5000,2147:5,2274:5,2275:10},sell:{}}},species:[{key:'pikachu',id:25,name:'Pikachu',atk:55,def:40,hp:35,moves:[]}],spawns:[],npcs:[{id:'mark',name:'Mark',role:'shop',x:8,y:7,z:7}]},saved);
}
let w=fixture();assert.equal(w.bagCapacityState().capacity,10);assert.equal(w.bagEquipment(),null);assert.equal(w.itemCount(1994),0);
assert.equal(Object.values(w.data.itemCatalog).filter(i=>i.kind==='bag').length,27);
for(const [id,capacity] of Object.entries(tiers)){assert.equal(w.data.itemCatalog[id].capacity,capacity);w.addItem(+id);assert(w.equipBag(+id));assert.equal(w.bagCapacityState().capacity,capacity);assert.equal(w.itemCount(id),0);}
for(const [id,b] of Object.entries(raw.bags)){assert.equal(b.capacity,64);assert.equal(w.data.itemCatalog[id].capacity,tiers[id]??64);}
assert.equal(raw.timeMakerReward.item,13106);assert.equal(raw.timeMakerReward.stage,7);
w=fixture();w.balls=200;for(let id=8800;id<8815;id++)w.addItem(id,100+id);
w.addItem(2120,1);w.addItem(13156,3);w.addItem(1994,2);
const old=w.save();old.story.equippedBag=1994;old.story.bagEquipmentVersion=0;old.story.inventory[1994]=2;old.story.bagCapacity=40;old.story.itemDepot={inventory:{1997:2,12897:1},boundBalls:{}};
const expectedInventory={...old.story.inventory,1994:1};w=fixture(old);const report=w.bagCapacityState();
assert.deepEqual(report,{capacity:10,used:17,free:0,overflow:7});
assert.deepEqual(w.storyState().inventory,expectedInventory);assert.deepEqual(w.storyState().itemDepot,old.story.itemDepot);assert.equal(w.balls,200);
for(let i=0;i<3;i++){w=fixture(JSON.parse(JSON.stringify(w.save())));assert.deepEqual(w.bagCapacityState(),report);assert.deepEqual(w.storyState().inventory,expectedInventory);assert.equal(w.save().version,1);}
w.addItem(1997);assert(w.equipBag(1997));assert.equal(w.bagCapacityState().capacity,20);assert.equal(w.itemCount(8800),expectedInventory[8800]);assert.equal(w.itemCount(1994),1);
w.addItem(12897);assert(w.equipBag(12897));assert.equal(w.bagCapacityState().capacity,64);
w=fixture();w.coins=10000;w.addItem(1994,1);
assert.equal(w.shopPrice('buy',1994),40);assert(!w.shopTrade('buy',1994,2));assert.equal(w.coins,10000);assert.equal(w.itemCount(1994),1);
assert(w.shopTrade('buy',1994,1));assert.equal(w.coins,9960);assert.equal(w.itemCount(1994),2);assert.equal(w.shopPrice('buy',1994),null);assert(!w.shopTrade('buy',1994,1));assert(w.equipBag(1994));
w=fixture(w.save());assert.equal(w.shopPrice('buy',1994),null);assert.equal(w.itemCount(1994),1);
w.addItem(13504);w.coins=0;assert(!w.shopTrade('buy',1997,1));assert(!w.markBagPurchased(1997));w.coins=1000;assert(w.shopTrade('buy',1997,1));assert.equal(w.shopPrice('buy',1997),null);
const other=fixture();other.coins=100;assert.equal(other.shopPrice('buy',1994),40);assert(other.shopTrade('buy',1994,1));assert(other.shopTrade('buy',2147,2));
const fresh=fixture();assert(fresh.grantStarterBag());assert.equal(fresh.bagEquipment().id,1994);assert.equal(fresh.itemCount(1994),0);assert(!fresh.grantStarterBag());assert(fresh.initializeBag());assert.equal(fresh.itemCount(2274),3);assert.equal(fixture(fresh.save()).bagEquipment().id,1994);
const imported=fixture({version:1,story:{bagInitialized:true,inventory:{},storage:{}}});assert(!imported.grantStarterBag());assert.equal(imported.bagEquipment(),null);
const ledger=fixture();assert(ledger.isRikandoBag(13103));assert(ledger.isRikandoBag(12898));assert(!ledger.isRikandoBag(13106));ledger.recordRikandoBagPurchase(13103);assert(ledger.rikandoBagPurchased(13103));assert.throws(()=>ledger.recordRikandoBagPurchase(13103));assert(!fixture().rikandoBagPurchased(13103));assert(fixture(ledger.save()).rikandoBagPurchased(13103));
// Exact full, existing stack, hidden tools, protected loot and upgrade escape.
const full=fixture();full.grantStarterBag();full.initializeBag();full.coins=10000;
for(let id=8800;id<8808;id++)full.addItem(id,1);
assert.deepEqual(full.bagCapacityState(),{capacity:10,used:10,free:0,overflow:0});
const cash=full.coins;assert(!full.shopTrade('buy',2275,1));assert.equal(full.coins,cash);assert.equal(full.itemCount(2275),0);
assert(full.shopTrade('buy',2274,2));assert.equal(full.itemCount(2274),5);
assert(full.canReceiveBagStack(2120));assert(full.canReceiveBagStack(13156));
full.addItem(8810,3,'Nhặt được');assert.equal(full.itemCount(8810),3);assert.equal(full.storyState().lootLog.at(-1).protectedOverflow,true);
assert.equal(full.bagCapacityState().overflow,1);assert(!full.shopTrade('buy',2275,1));
full.addItem(13504);assert(full.shopTrade('buy',1997,1));assert(full.equipBag(1997));assert.equal(full.bagCapacityState().overflow,0);
assert(full.shopTrade('buy',2275,1));assert.equal(full.itemCount(8810),3);
assert.equal(fixture(full.save()).itemCount(8810),3);
console.log('PASS seven display tiers,27 source designs retained,legacy overflow/reload,one-time Mark purchases and character isolation, full-bag Mark guards, protected loot and upgrade escape.');

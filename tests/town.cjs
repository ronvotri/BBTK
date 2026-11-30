const path=require('path');
const fs=require('fs'),vm=require('vm'),assert=require('assert'),{World,key}=require('../src/core.js');
const s={};vm.createContext(s);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';globalThis.data=GAME_DATA',s);const D=s.data;
let w=new World(D);assert.equal(w.npcs.length,3);assert.equal(w.nearestNpc().id,'oak');
assert(w.acceptQuest());assert(!w.acceptQuest());assert(!w.questProgress().ready);assert(!w.claimQuest());
const baseline=w.coins,targets=w.wild.filter(t=>!w.safe(t)).slice(0,2);
for(const target of targets)w.damage(target,100);
assert.equal(w.coins,baseline+10);w.damage(targets[0],100);assert.equal(w.coins,baseline+10);assert.equal(w.questProgress().wins,2);assert(!w.questProgress().ready);
w.team.push({key:'caterpie',level:5,xp:0,hp:23});assert(w.questProgress().ready);
const activeSave=JSON.parse(JSON.stringify(w.save()));w=new World(D,activeSave);assert(w.questProgress().ready);
const coins=w.coins,balls=w.balls,xp=w.team[w.active].xp;assert(w.claimQuest());assert.equal(w.coins,coins+100);assert.equal(w.balls,balls+10);assert.equal(w.team[w.active].xp,xp+50);assert(!w.claimQuest());
w=new World(D,JSON.parse(JSON.stringify(w.save())));assert.equal(w.quest.state,'claimed');const claimedCoins=w.coins;assert(!w.claimQuest());assert.equal(w.coins,claimedCoins);
console.log('PASS quest accept/progress, active-save continuation, reward once across reloads and duplicate defeat protection');
function approach(world,id){
 const npc=world.npcs.find(n=>n.id===id);
 const path=world.findPathFrom(world.player,npc.x,npc.y,npc.z,16000,(x,y)=>world.distance({x,y,z:npc.z},npc)<=1&&world.lineOfSight({x,y,z:npc.z},npc));
 assert(path.length||world.canTalk(id),'NPC unreachable: '+id);
 for(const [x,y]of path){assert(world.move(x-world.player.x,y-world.player.y));world.tick(145);}
 assert(world.canTalk(id));
}
assert(!w.buyBalls(1));approach(w,'mark');
const cash=w.coins,stock=w.balls;assert(w.buyBalls(5));assert.equal(w.coins,cash-25);assert.equal(w.balls,stock+5);
for(const invalid of [-1,0,.5,Infinity,100])assert(!w.buyBalls(invalid));w.coins=0;assert(!w.buyBalls(1));assert(!w.healAt());
approach(w,'delia');w.player.hp=12;w.team.forEach(t=>t.hp=9);w.cooldowns={0:w.clock+10000};w.target=w.wild.find(t=>t.alive);w.pendingCast={index:0,targetId:w.target.id};
assert(w.healAt());assert.equal(w.player.hp,100);assert(w.team.every(t=>t.hp===100));assert(!Object.keys(w.cooldowns).length&&!w.target&&!w.pendingCast);
console.log('PASS real-map routes to shop/healer, proximity enforcement, prices, no overdraft and full-team recovery');
const old={version:1,player:{x:1019,y:1024,z:7,dir:2,hp:50},team:[{key:'pikachu',level:17,xp:7,hp:40},{key:'caterpie',level:8,xp:3,hp:50}],wins:100,balls:13};
w=new World(D,old);assert.equal(w.coins,20);assert.equal(w.quest.state,'new');assert.equal(w.team[0].level,17);assert.equal(w.balls,13);assert(w.acceptQuest());assert.equal(w.questProgress().wins,0);
const oak=w.npcs.find(n=>n.id==='oak');assert(!w.findPath(oak.x,oak.y).length);
const migrated=new World(D,{...old,player:{...old.player,x:oak.x,y:oak.y}});assert(!migrated.occupiedNpc(migrated.player.x,migrated.player.y,7));assert(!migrated.occupiedNpc(migrated.pet.x,migrated.pet.y,7));
console.log('PASS v001-v003 save migration, previous wins excluded from new quest and NPC tile collision');
const returnTrip=new World(D);returnTrip.player.x=1032;returnTrip.player.y=1044;const delia=returnTrip.npcs.find(n=>n.id==='delia');
assert(returnTrip.findPathFrom(returnTrip.player,delia.x,delia.y,7,50000,(x,y)=>returnTrip.distance({x,y,z:7},delia)<=1&&returnTrip.lineOfSight({x,y,z:7},delia)).length>0);
console.log('PASS long return route from the wilderness to Delia');

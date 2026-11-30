const assert=require('assert'),{World,key,STEP_MS}=require('../src/core.js'),{Motion}=require('../src/motion.js');
function fixture(){
  const tiles={};for(let x=0;x<14;x++)for(let y=0;y<12;y++)tiles[key(x,y,7)]={walk:true,solid:false,safe:false};
  for(let y=2;y<=7;y++)tiles[key(5,y,7)]={walk:false,solid:true,safe:false};
  const species=[{key:'pikachu',id:25,name:'Pikachu',atk:10,def:30,moves:[{move:'Test Shock',lvl:1,cd:2,distance:1,type:'electric',target:true}]},{key:'bulbasaur',id:1,name:'Bulbasaur',atk:10,def:30,moves:[]}];
  const world=new World({tiles,species,start:[2,5,7],spawns:[{x:8,y:5,z:7,name:'bulbasaur'}]});world.wild[0].wanderAt=Infinity;return world;
}
let w=fixture();assert(!w.lineOfSight(w.pet,w.wild[0]));w.selectTarget(0);
assert(!w.cast(0));assert(w.pendingCast);assert.equal(w.cooldowns[0],undefined);
let previous={...w.pet},stepped=0;
for(let i=0;i<100&&!w.cooldowns[0];i++){
  w.tick(50);const distance=Math.max(Math.abs(w.pet.x-previous.x),Math.abs(w.pet.y-previous.y));
  assert(distance<=1,'Pet teleported');assert(w.canWalk(w.pet.x,w.pet.y,w.pet.z));assert(!(w.pet.x===w.player.x&&w.pet.y===w.player.y));
  if(distance)stepped++;previous={...w.pet};
}
assert(w.cooldowns[0]>w.clock&&w.pendingCast===null);assert(stepped>=7);assert(w.lineOfSight(w.pet,w.wild[0]));assert(w.popups.length&&w.effects.length);
const retaliationAt=w.wild[0].attackAt;w.damage(w.wild[0],1);assert.equal(w.wild[0].attackAt,retaliationAt,'Damage postponed enemy retaliation');
const hp=w.team[0].hp;for(let i=0;i<60;i++)w.tick(50);assert(w.team[0].hp<hp,'Enemy never retaliated');
console.log('PASS queued skill navigates around a wall, preserves cooldown until cast, respects pet range, emits effects and allows retaliation');
w=fixture();w.player.x=9;const history=[];
for(let i=0;i<100;i++){const before={...w.pet};w.tick(50);assert(Math.max(Math.abs(w.pet.x-before.x),Math.abs(w.pet.y-before.y))<=1);assert(w.canWalk(w.pet.x,w.pet.y,7));history.push([w.pet.x,w.pet.y]);}
assert(w.distance(w.pet,w.player)<=1);assert(history.some(([x,y])=>y>=8||y<=1));
console.log('PASS follower takes a walkable route around corners instead of teleporting or cutting walls');
w=fixture();w.selectTarget(0);w.cast(0);w.toggleSummon();assert(!w.pendingCast&&!w.target&&!w.summoned);const before={...w.pet};w.tick(200);assert.deepEqual(w.pet,before);
w=fixture();w.selectTarget(0);w.data.tiles[key(w.player.x,w.player.y,7)].safe=true;assert(!w.cast(0));assert.equal(w.cooldowns[0],undefined);w.tick(50);assert(!w.target);
w=fixture();w.selectTarget(0);w.cast(0);w.player.x=100;w.tick(50);assert(!w.target&&!w.pendingCast);
w=fixture();assert(!w.move(1,1)||w.canWalk(w.player.x,w.player.y,7));w.player.x=4;w.player.y=3;assert(!w.move(1,1));
console.log('PASS recall, safe-zone cancellation, trainer leash, diagonal corner collision and pending-command cleanup');
const m=new Motion();m.sample('p',{x:0,y:0,z:7},0);m.sample('p',{x:1,y:1,z:7},100);const sample=m.sample('p',{x:1,y:1,z:7},100+STEP_MS*Math.SQRT2/2);assert(Math.abs(sample.x-.5)<.0001&&Math.abs(sample.y-.5)<.0001);
console.log('PASS diagonal movement interpolates at the same world speed as cardinal steps');

'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const dir=path.resolve(__dirname,'../assets');
const sandbox={};vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(dir,'data.js'),'utf8')+';globalThis.data=GAME_DATA;',sandbox);
const data=sandbox.data,{World,key,STEP_MS}=require('../src/core.js');
assert.equal(data.species.length,151);assert.equal(Object.keys(data.tiles).length,75503);
assert(data.tiles[data.start.join(',')].walk);
for(const tile of Object.values(data.tiles))for(const art of tile.art)assert(data.images[art]);
console.log('PASS original map cells, sprite references and 151-species catalog');
let world=new World(data);assert.equal(world.team[0].key,'pikachu');
const moves=[[1,0],[-1,0],[0,1],[0,-1]],before={...world.player};
const direction=moves.find(([x,y])=>world.canWalk(before.x+x,before.y+y,before.z));assert(direction);assert(world.move(...direction));
const route=world.findPath(before.x,before.y);assert(route.length);assert(!world.move(100000,0));
const saved=JSON.parse(JSON.stringify(world.save())),restored=new World(data,saved);assert.deepEqual(restored.player,world.player);assert.equal(restored.balls,20);
const fresh=new World(data,{player:{x:NaN,y:0,z:7},team:[{key:'not-a-species'}],balls:-1});assert.equal(fresh.team[0].key,'pikachu');assert.equal(fresh.player.x,data.start[0]);assert.equal(fresh.balls,0);
console.log('PASS movement, collision, pathfinding, save/restore and invalid-save recovery');
const target=world.wild.find(w=>world.canWalk(w.x,w.y,w.z)&&!data.tiles[key(w.x,w.y,w.z)].safe);assert(target);
world.player={x:target.x,y:target.y,z:target.z,dir:2,hp:100};world.pet={...world.player};world.team[0].level=50;world.selectTarget(target.id);
const beforeHp=target.hp;assert(world.cast(0));assert(target.hp<beforeHp);assert(!world.cast(0));world.tick(100);assert(world.cooldowns[0]>world.clock);
if(target.alive){const balls=world.balls;assert(!world.catchTarget(()=>0));assert.equal(world.balls,balls);world.damage(target,1000);}assert(world.isCatchable(target));assert(world.catchTarget(()=>0));assert.equal(world.team.length,2);assert(!target.alive);
world.team[0].key='ditto';world.cooldowns={};const next=world.wild.find(w=>w.alive&&w.z===target.z);assert(next);world.player.x=next.x;world.player.y=next.y;world.pet={...world.player};world.selectTarget(next.id);assert(world.cast(0));assert.equal(world.form().key,next.name);
world.toggleSummon();assert(!world.summoned);assert(!world.cast(0));assert.equal(world.transform,null);
console.log('PASS local combat, cooldown gate, capture, Ditto Transform and summon controls');
const html=fs.readFileSync(path.resolve(__dirname,'../dist/index.html'),'utf8');
assert(!/\b(fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|Run\.exe|127\.0\.0\.1)\b/.test(html));assert(!/<(?:script|link)\b[^>]*(?:src|href)=["']https?:/i.test(html));
const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);assert(scripts.length>=3);
for(const name of scripts){assert(!name.includes('://'));const file=path.resolve(__dirname,'../dist',name);assert(fs.existsSync(file));assert(fs.statSync(file).size<25*1024*1024);}
assert(fs.readFileSync(path.resolve(__dirname,'../dist',scripts.find(n=>n.startsWith('data.'))),'utf8').includes('data:image/png;base64,'));
console.log('PASS offline bundle: local embedded image data, Cloudflare file limits, no game network API or server executable');
const {Motion,frameAt}=require('../src/motion.js');
const motion=new Motion();motion.sample('p',{x:0,y:0,z:7},0);motion.sample('p',{x:1,y:0,z:7},100);
const mid=motion.sample('p',{x:1,y:0,z:7},100+STEP_MS/2);assert.equal(mid.x,.5);assert(mid.moving);
assert.equal(motion.sample('p',{x:1,y:0,z:7},100+STEP_MS).x,1);
assert.equal(motion.sample('p',{x:100,y:100,z:7},300).x,100);
for(const species of data.species){
 const animations=data.pkmsvvSprites[species.id];assert(animations.Idle&&animations.Walk);
 for(const meta of Object.values(animations)){assert.equal(meta.d.length,meta.n);assert(meta.d.every(x=>x>0));assert(meta.ax>=0&&meta.ay>=0);for(const time of [0,100,500,10000])assert(frameAt(meta,time)<meta.n);}
}
console.log('PASS 151 PKMSVV species, animation timing/anchors, smooth half-step interpolation and teleport reset');
const browserData=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist',scripts.find(n=>n.startsWith('data.'))),'utf8').replace(/^const GAME_DATA=/,'').replace(/;$/,''));assert(browserData.trainerSheet.lookType===159&&browserData.trainerSheet.n===3&&browserData.trainerSheet.w===32);
console.log('PASS original unmounted default trainer 159 with three frames in four directions');


/* Isolate the real World.tick basic-attack path; model the already-reviewed
 * damage recipient API (Protect/size, invisibility or a clone intercept). */
{
 const fixture=(loss,summoned=true,hp=100,playerHp=100)=>{
  const w=Object.create(World.prototype),a={x:2,y:1,z:7,alive:true,level:10,attackAt:1,stepAt:Infinity};
  Object.assign(w,{data:{content:{},start:[0,0,7]},clock:1,team:[{key:'pikachu',level:10,hp}],active:0,summoned,player:{x:1,y:0,z:7,hp:playerHp},pet:{x:1,y:1,z:7},wild:[a],events:[],popups:[],effects:[],target:a,blackouts:0});
  w.safe=()=>false;w.lineOfSight=()=>true;w.tickPet=()=>{};w.beginActorAction=()=>{};w.incomingDamage=()=>12;w.form=()=>({name:'Pikachu'});w.cancelTarget=()=>{w.target=null;};w.blackout=()=>{w.blackouts++;};
  w.receiveSourceHit=()=>{const member=w.team[0],before=member.hp;member.hp=Math.max(0,before-loss);return before-member.hp;};
  return {w,a};
 };
 const red=w=>w.popups.filter(p=>p.color==='#ff8e8e').map(p=>p.text);
 const reduced=fixture(3.25).w;reduced.tick(0);assert.equal(reduced.team[0].hp,96.75);assert.deepEqual(red(reduced),['-3.25'],'Reduced hit must show actual HP loss');
 const blocked=fixture(0).w;blocked.tick(0);assert.equal(blocked.team[0].hp,100);assert.deepEqual(red(blocked),[],'Blocked/redirected hit must not show damage on companion');
 const ko=fixture(12,true,2);ko.w.tick(0);assert.deepEqual(red(ko.w),['-2'],'Fatal hit shows remaining HP only');assert.equal(ko.w.summoned,false);assert.equal(ko.w.team[0].hp,0);assert.equal(ko.w.events.length,1);
 ko.a.attackAt=ko.w.clock;ko.w.tick(0);assert.equal(ko.w.player.hp,94);assert.equal(ko.w.team[0].hp,0);assert.equal(ko.w.events.length,1,'Already fainted companion must not announce another KO');assert.deepEqual(red(ko.w),['-2','-6']);
 const trainer=fixture(0,false,0,4).w;trainer.tick(0);assert.equal(trainer.player.hp,0);assert.deepEqual(red(trainer),['-4']);assert.equal(trainer.blackouts,1,'Trainer KO still invokes blackout');
 console.log('PASS basic attack actual HP feedback, blocked hits, one KO notification and trainer blackout');
}

const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const {World,key}=require('../src/core.js');for(const f of ['combat','world','story','items','collection','automation','services','field'])require('../src/'+f+'.js');
const field=require('../assets/field-actions.json');
function fixture(saved){const tiles={};for(let x=0;x<15;x++)for(let y=0;y<15;y++)tiles[key(x,y,7)]={walk:true,art:[]};tiles['7,5,7']={walk:false,solid:true,art:['tree']};return new World({start:[5,5,7],tiles,spawns:[],species:[{key:'pikachu',name:'Pikachu',atk:55,def:40,moves:[],dex:{hm:'Flash\nHeadbutt'}},{key:'bellsprout',name:'Bellsprout',atk:55,def:40,moves:[],dex:{hm:'Cut'}},{key:'machop',name:'Machop',atk:55,def:40,moves:[],dex:{hm:'Rock Smash'}}],fieldActions:{...field,targets:{'7,5,7':{clientId:Object.keys(field.actions).find(k=>field.actions[k].ability==='Cut'),walk:true,solid:false,art:['stump']}}}},saved);}
let w=fixture();assert(!w.orderPet(7,5));assert(!w.canWalk(7,5,7));w.team[0].key='bellsprout';assert(w.orderPet(7,5));for(let i=0;i<16;i++)w.tick(250);assert(w.canWalk(7,5,7));assert.equal(w.tileAt(7,5,7).art[0],'stump');assert(w.fieldEffects?.length===0||w.fieldEffects[0].ability==='Cut');
let saved=JSON.parse(JSON.stringify(w.save()));w=fixture(saved);assert(w.canWalk(7,5,7));for(let i=0;i<64;i++)w.tick(250);assert(!w.canWalk(7,5,7),'Field object never regrows');
w=fixture();assert(w.orderPet(9,7));for(let i=0;i<30;i++)w.tick(250);assert.equal(w.pet.x,9);assert.equal(w.pet.y,7);const at={...w.pet};w.tick(250);assert.equal(w.pet.x,at.x);assert.equal(w.pet.y,at.y);w.wild.push({x:10,y:7,z:7,alive:true,attackAt:0,homeX:10,homeY:7,hp:50,maxHp:50,wanderAt:Infinity,stepAt:Infinity,name:'pikachu'});w.tick(16);assert(w.wild[0].attackAt>0,'Order does not lure');w.cancelTarget();assert(!w.petOrder);
w=fixture();w.team[0].key='machop';const rockId=Object.keys(field.actions).find(k=>field.actions[k].ability==='Rock Smash');w.data.fieldActions.targets['7,5,7'].clientId=rockId;assert(w.orderPet(7,5));for(let i=0;i<16;i++)w.tick(250);assert(w.canWalk(7,5,7));
// A field order holds the companion without erasing the selected enemy.
// Verify manual and auto combat transitions, pending cast cancellation,
// explicit retarget/cancel, fainted target retention, and field action.
function lockedTarget(w){const t={id:17,x:10,y:7,z:7,name:'pikachu',alive:true,attackAt:0,homeX:10,homeY:7,hp:100,maxHp:100,wanderAt:Infinity,stepAt:Infinity};w.wild.push(t);assert(w.selectTarget(t.id));return t;}
for(const automatic of [false,true]){
 const w=fixture(),target=lockedTarget(w);w.autoAttack=automatic;w.pendingCast={index:0,targetId:target.id};
 w._timedMoves=[{companion:true},{companion:false}];w.prepareOtherOrder();
 assert.strictEqual(w.target,target);assert.equal(w.autoAttack,false);assert.equal(w.pendingCast,null);assert.equal(w._timedMoves.length,2);
 assert(w.orderPet(9,7));assert.strictEqual(w.target,target);assert.equal(w._timedMoves.length,1);
 for(let i=0;i<20;i++)w.tick(250);
 assert.strictEqual(w.target,target);assert.equal(w.pet.x,9);assert.equal(w.pet.y,7);assert.equal(target.hp,100);
 assert(w.petOrder);w.setAutoAttack(true);assert.equal(w.petOrder,null);assert.strictEqual(w.target,target);
 w.setAutoAttack(false);assert.equal(w.target,null); // existing explicit stop behavior
}
{const w=fixture(),target=lockedTarget(w);w.team[0].key='bellsprout';w.nextBasic=Infinity;assert(w.orderPet(7,5));for(let i=0;i<16;i++)w.tick(250);assert(w.canWalk(7,5,7));assert.strictEqual(w.target,target);assert.equal(w.petOrder,null);}
{const w=fixture(),target=lockedTarget(w);target.alive=false;target.fainted=true;target.faintUntil=w.clock+45000;target.respawn=w.clock+60000;assert(w.orderPet(8,7));w.tick(250);assert.strictEqual(w.target,target);target.faintUntil=w.clock;w.tick(250);assert.equal(w.target,null);assert(w.petOrder);}
{const w=fixture(),target=lockedTarget(w);assert(w.orderPet(8,7));w.cancelTarget();assert.equal(w.target,null);assert.equal(w.petOrder,null);}
console.log('PASS Other preserves selected enemy through point/field orders and auto stop; keeps fainted target, expires invalid lock, explicit cancel unchanged');
// Exact source light, no timer or save entitlement, bound to actual actor.
{
 const w=fixture(),target=lockedTarget(w);
 assert(w.toggleFlash());assert.deepEqual(w.flashLight(),[8,215]);assert.strictEqual(w.target,target);
 w.clock+=3600000;w.pet.x++;assert.deepEqual(w.flashLight(),[8,215]);
 assert(w.toggleFlash());assert.equal(w.flashLight(),null);assert.strictEqual(w.target,target);
 assert(w.toggleFlash());const saved=w.save();assert(!saved.story?.flash);assert(!Object.hasOwn(saved,'_fieldFlash'));
 assert.equal(fixture({...saved,story:{...saved.story,flash:true}}).flashLight(),null);
 w.toggleSummon();assert.equal(w.flashLight(),null);assert(!w.toggleFlash());w.toggleSummon();assert.equal(w.flashLight(),null);
 assert(w.toggleFlash());w.team.push({key:'bellsprout',level:10,hp:100,xp:0});assert(w.choose(1));assert.equal(w.flashLight(),null);assert(!w.toggleFlash());
}
{
 const w=fixture();assert(w.toggleFlash());w.team[0].hp=0;assert.equal(w.flashLight(),null);w.team[0].hp=100;assert.equal(w.flashLight(),null);
 assert(w.toggleFlash());w.placePet();assert.equal(w.flashLight(),null);
 assert(w.toggleFlash());w.pet.z++;assert.equal(w.flashLight(),null);w.pet.z=w.player.z;assert.equal(w.flashLight(),null);
}
// Real held-Other tick: distant actors must not cause expensive terrain tests.
{const w=fixture();assert(w.orderPet(9,7));for(let i=0;i<30;i++)w.tick(250);
 const distant=Array.from({length:3097},(_,i)=>({x:100+i,y:100,z:7,alive:true,attackAt:0})),near={x:w.pet.x+1,y:w.pet.y,z:7,alive:true,attackAt:0};
 w.wild=[...distant,near];const safe=w.safe.bind(w);let far=0;w.safe=a=>{if(a.x>=100)far++;return safe(a);};w.tickPet();assert.equal(far,0);assert(near.attackAt>w.clock);assert(distant.every(a=>a.attackAt===0));console.log('PASS held order excludes all 3097 distant terrain probes, nearby aggro unchanged');}
console.log('PASS source Flash [8,215], no expiry timer, local toggle, actor/swap/KO/floor/reload isolation, target lock');
const out=path.resolve(__dirname,'../dist'),ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(out,fs.readdirSync(out).find(f=>/^data\./.test(f))),'utf8')+';this.data=GAME_DATA',ctx);const D=ctx.data,encoded=JSON.parse(fs.readFileSync(path.join(out,fs.readdirSync(out).find(f=>/^world\./.test(f))),'utf8').replace(/^const WORLD_PACK_GZIP=/,'').replace(/;$/,''));
(async()=>{await BBTKWorld.prepare(D,encoded,{x:1008,y:1013,z:7});w=new World(D,{player:{x:1008,y:1013,z:7,hp:100}});assert(w.move(0,-1));await new Promise(r=>setTimeout(r,60));assert.deepEqual([w.player.x,w.player.y,w.player.z],[1008,1013,6]);assert(w.move(0,-1));await new Promise(r=>setTimeout(r,60));assert.equal(w.player.z,7);await D.world.around(1002,1015,6);Object.assign(w.player,{x:1002,y:1016,z:6});assert(w.canUsePc(),'Actual home terminal inaccessible');console.log('PASS Other species abilities, approach/clear/regrow/save, go-point/hold/lure, original home stairs both ways and home PC');})().catch(e=>{console.error(e);process.exitCode=1});

// Build28 runtime leash: visible commands and safe recall preserve actor and stats.
{
 const w=fixture();w.companionViewportContains=p=>Math.abs(p.x-w.player.x)<=3&&Math.abs(p.y-w.player.y)<=4;
 assert(!w.orderPet(9,5),'offscreen Other order rejected');assert(w.orderPet(8,5));
 w.petOrder=null;w.pet.x=9;w.pet.y=5;w.team[0].hp=37;w.cooldowns={0:1234};const actor=w.pet;
 assert(w.enforceCompanionPresence());assert.strictEqual(w.pet,actor);assert(w.distance(w.player,w.pet)<=1);assert.equal(w.team[0].hp,37);assert.equal(w.cooldowns[0],1234);
 assert(!w.enforceCompanionPresence());w.companionViewportContains=()=>true;assert(!w.companionWithinPresence({x:w.player.x+9,y:w.player.y,z:w.player.z}));
 console.log('PASS companion presence: visible bounds, ceiling, safe pull, actor/HP/CD preserved');
}

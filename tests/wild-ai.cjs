/* Source-backed catalog, deterministic natural wildlife fixtures. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {World,key}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing','playability','source-parity'])require('../src/'+f+'.js');
const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/content.json.gz.b64'),'utf8'),'base64'))),scope={};
vm.createContext(scope);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.D=GAME_DATA',scope);
function fixture(){
 const tiles={};for(let x=0;x<32;x++)for(let y=0;y<32;y++)tiles[key(x,y,7)]={walk:true,solid:false,safe:false,art:['0:106:0:0']};
 const D={tiles,species:JSON.parse(JSON.stringify(scope.D.species)),start:[12,12,7],spawns:[],npcs:[],images:{},itemCatalog:require('../assets/items.json'),services:require('../assets/services.json'),world:{pack:{transitions:{},loot:{},gymTeams:{}},around:async()=>{}}};
 BBTKContent.install(D,content);
 const w=new World(D);w.team[0].level=100;w.pet={x:13,y:12,z:7,dir:1};w.nextBasic=w.nextPetStep=Infinity;w.random=()=>.99;return w;
}
{
 const w=fixture();let choice=null;
 // Find a real catalog species with a legal and illegal unlocked attack at
 // the same distance. Do not invent moves or claim these are XML attack lists.
 for(const s of w.data.species){
  const profile=BBTKCombat.profile(s).active,damage=profile.filter(m=>m.kind==='damage'&&m.lvl<=100);
  if(damage.length<2)continue;
  for(let d=2;d<=6&&!choice;d++){
   const a={id:0,name:s.key,level:100,x:13+d,y:12,z:7},valid=w.wildSkillCandidates(a,w.pet,damage),illegal=damage.findIndex(m=>!valid.includes(m));
   if(illegal>=0&&valid.length&&valid.every(m=>{const q=BBTKBalance.sourceSpec(m);return !q?.timed&&!q?.sequence&&!q?.special&&!q?.sleepStrike;}))choice={s,d,illegal,valid};
  }
  if(choice)break;
 }
 assert(choice,'Expected mixed legal source skill distances');
 const a=w.spawnLocal(choice.s.key,100,{x:13+choice.d,y:12,z:7},{peaceful:true});assert(a);
 a.id=choice.illegal;a.attackAt=10000;a.stepAt=a.wanderAt=Infinity;a.nextSkillAt=0;
 const selected=w.chooseNaturalWildSkill(a,w.pet,BBTKCombat.profile(choice.s).active);assert(choice.valid.some(m=>m.move===selected.move),'Skip illegal rotation candidate');
 // Isolate offensive geometry: newly restored self-buffs do not need target geometry.
 a.wildMoveReady=Object.fromEntries(w.naturalWildMoves(a).filter(m=>m.kind==='support').map(m=>[m.move.toLowerCase().replace(/[^a-z0-9]/g,''),Infinity]));
 const sight=w.sourceCastPosition;w.sourceCastPosition=()=>false;w.tick(0);assert.equal(a.nextSkillAt,350,'Invalid position should not waste a six-second turn');assert.equal(w.team[0].hp,100);
 w.sourceCastPosition=sight;w.random=()=>0;w.clock=350;w.tick(0);
 assert(a.nextSkillAt>=w.clock+6000,'Successful skill retains existing global cadence');
 assert(w.naturalWildMoves(a).some(m=>m.move===a.actionMove?.move&&w.distance(a,w.pet)<=w.combatMoveRange(m)),'Successful runtime cast comes from the actual XML pool and legal range');console.log('PASS natural legal source move selection:',choice.s.name,selected.move,'distance',choice.d);
}
{
 const w=fixture(),a=w.spawnLocal('pidgey',10,{x:7,y:12,z:7},{peaceful:true});
 Object.assign(a,{x:14,y:12,attackAt:1000,wanderAt:0,nextSkillAt:Infinity,hp:20});
 w.data.tiles[key(w.player.x,w.player.y,7)].safe=true;w.tick(0);assert.equal(a.attackAt,0);
 let moved=0;
 for(let i=0;i<80&&Math.abs(a.x-a.homeX)>3;i++){
  const old={...a};w.tick(100);assert(w.distance(old,a)<=1,'Wild teleported home');
  assert(w.canWalk(a.x,a.y,a.z)&&!w.safe(a));assert(w.distance(a,w.player)>0&&w.distance(a,w.pet)>0);if(w.distance(old,a))moved++;
 }
 assert(moved>0&&Math.max(Math.abs(a.x-a.homeX),Math.abs(a.y-a.homeY))<=3,'Idle wild returns to original roaming area');
 assert.equal(a.hp,20,'Disengagement must not heal or reroll stats');
 console.log('PASS disengagement/return via legal steps without free heal');
}
{
 const w=fixture(),p=w.spawnLocal('pidgey',10,{x:14,y:12,z:7}),r=w.spawnLocal('rattata',10,{x:14,y:13,z:7});
 assert(p.peaceful&&!r.peaceful);w.tick(0);assert.equal(p.attackAt,0);assert(r.attackAt>0);
 w.damage(p,1);assert(p.attackAt>0);w.player.z=6;w.pet.z=6;w.tick(0);assert.equal(p.attackAt,0);assert.equal(r.attackAt,0);
 w.player.z=w.pet.z=7;w.damage(p,9999);p.respawn=w.clock;p.nextSkillAt=99999;p.nextHealAt=99999;w.tick(0);
 assert(p.alive&&p.nextSkillAt===0&&p.nextHealAt===0,'Actual respawn clears old attack schedule');
 assert(!w.isNaturalWild({gym:true})&&!w.isNaturalWild({campaign:true})&&!w.isNaturalWild({arena:true}));
}
console.log('PASS source peace list, retaliation, floor release, respawn and scripted scope');

 // Full world tick with the original spawn count represented by synthetic
 // distant actors. Count map safety reads rather than machine-specific FPS.
 {
  const w=fixture(),near=w.spawnLocal('rattata',10,{x:14,y:12,z:7}),far=w.spawnLocal('pidgey',10,{x:7,y:12,z:7});
  near.nextSkillAt=Infinity;far.attackAt=2000;far.wanderAt=5000;
  w._sourceMonsters=true;w.clock=1000;
  const distant=Array.from({length:3097},(_,i)=>({...far,id:i+10,x:100+i,y:100,z:i%2?7:6,homeX:100+i,homeY:100,attackAt:i%5===0?2000:0,wanderAt:5000,statuses:{}}));
  // Keep real near aggression and scripted/infinite threat semantics.
  far.x=30;far.homeX=30;
  const scripted={...distant[0],id:9000,gym:true,attackAt:2000},infinite={...distant[1],id:9001,attackAt:Infinity};
  w.wild=[near,far,...distant,scripted,infinite];
  const safe=w.safe.bind(w);let probes=0;w.safe=a=>{probes++;return safe(a);};w.tick(0);
  assert(probes<100,'Distant actors cause redundant map safety reads: '+probes);
  assert.equal(far.attackAt,0);assert.equal(far.wanderAt,w.clock);
  assert(distant.every(a=>a.attackAt===0),'Far/floor threat still clears');
  assert.equal(scripted.attackAt,2000);assert.equal(infinite.attackAt,Infinity);
  assert(near.attackAt>0,'Nearby hostile still acquires the companion');
  console.log('PASS world-sized idle AI: 3097 distant actors, bounded terrain probes='+probes+', nearby aggro and finite/infinite/scripted threat rules preserved');
 }

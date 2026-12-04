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
 const w=fixture(),a=w.spawnLocal('abra',100,{x:16,y:12,z:7}),g=w.spawnLocal('gastly',100,{x:17,y:13,z:7}),d=w.spawnLocal('dragonite',100,{x:17,y:14,z:7});
 assert.deepEqual(w.sourceWildProfile(a).basic,{kind:'range',interval:1940,range:6,type:'psychic'});
 assert.equal(w.sourceWildProfile(g).preferredDistance,3);
 assert.equal(w.sourceWildProfile(d).basic.interval,2160);
 const moves=w.naturalWildMoves(d);assert(moves.length>6);assert(moves.some(m=>m.move==='Sky Storm'));assert(moves.some(m=>m.move==='Dragon Claw'));assert(w.activeMoves().length<=6);
 const raw=w.sourceWildProfile(d).attacks.map(a=>a.name);assert(moves.every(m=>raw.includes(m.sourceAttack)));
 assert.strictEqual(w.sourceWildProfile(a),w.sourceWildProfile(a),'Cached XML profile identity');
 const no=w.spawnLocal('rattata',10,{x:19,y:13,z:7},{sourceName:'no such registered form'});assert.equal(w.sourceWildProfile(no),null,'No invented variant inheritance');
}
{
 const w=fixture(),a=w.spawnLocal('abra',100,{x:14,y:12,z:7});a.attackAt=Infinity;a.nextSkillAt=Infinity;w.data.tiles[key(15,12,7)].walk=false;
 const seen=[];for(let i=0;i<30;i++){const old={...a};w.tick(100);assert(w.distance(old,a)<=1);assert(w.canWalk(a.x,a.y,a.z));assert(w.distance(a,w.pet)>0);assert(w.distance(a,w.player)>0);seen.push([a.x,a.y]);}
 assert.equal(w.distance(a,w.pet),3,'Source ranged species retreats to targetdistance3 through legal obstacle route');
 const calls=w.findPathFrom.bind(w);let paths=0;w.findPathFrom=(...args)=>{paths++;return calls(...args);};for(let i=0;i<30;i++)w.tick(100);assert.equal(paths,0,'Settled ranged actor does not recompute paths each frame');
 assert(seen.some(([x,y])=>y!==12),'Blocked straight retreat was routed around');
}
{
 const w=fixture(),a=w.spawnLocal('abra',100,{x:16,y:12,z:7});a.stepAt=Infinity;a.attackAt=1;a.nextSkillAt=Infinity;w.clock=1;
 const before=w.team[0].hp;w.tick(0);assert(w.team[0].hp<before,'Ranged basic lands without melee contact');assert.equal(a.attackAt,1941);
 const after=w.team[0].hp;w.clock=1940;w.tick(0);assert.equal(w.team[0].hp,after);w.clock=1941;w.tick(0);assert(w.team[0].hp<after,'Original interval gates next hit');
 w.applyStatus(a,'sleep',1000);const asleep=w.team[0].hp;w.clock=a.attackAt;w.tick(0);assert.equal(w.team[0].hp,asleep,'Sleep blocks both ranged and melee basic');
}
{
 const w=fixture(),g=w.spawnLocal('gastly',100,{x:16,y:12,z:7});g.attackAt=g.stepAt=Infinity;g.nextSkillAt=0;
 const move=w.naturalWildMoves(g).find(m=>m.move==='Confuse Ray');assert(move);w.chooseSourceWildSkill=()=>({move,attempted:true});
 const before=w.team[0].hp;w.tick(0);assert.equal(w.team[0].hp,before,'Control-only cast never creates damage');assert(w.actorStatuses(w.pet).confusion.remaining>0);
 assert(g.wildMoveReady.confuseray>w.clock);assert(!JSON.stringify(w.save()).includes('wildMoveReady'),'Transient AI decisions are not saved');
}
{
 const w=fixture(),a=w.spawnLocal('abra',100,{x:16,y:12,z:7});a.attackAt=a.stepAt=Infinity;a.nextSkillAt=0;a.hp=10;w.random=()=>0;w.tick(0);assert(a.hp>10,'Actual XML Recover heals its wild caster');assert.equal(w.team[0].hp,100);assert(a.nextHealAt>=15000);
 const p=fixture(),peace=p.spawnLocal('abra',100,{x:15,y:12,z:7});p.tick(0);assert.equal(peace.attackAt,0);assert.equal(p.team[0].hp,100,'Peace list overrides hostile XML until provoked');
}
{
 const w=fixture(),a=w.spawnLocal('rattata',100,{x:14,y:12,z:7});a.attackAt=a.stepAt=Infinity;a.nextSkillAt=0;w.random=()=>.99;w.tick(0);assert(a.nextSkillAt>=6000,'Failed chance roll cannot retry every350ms');assert.equal(w.team[0].hp,100);
}
console.log('PASS original XML pools beyond six, cadence, ranged obstacle retreat/settling, control zero damage, healing, peaceful gate, chance schedule and transient save isolation');

{const w=fixture();for(let i=0;i<8;i++)assert(w.takeWildPathBudget());assert.equal(w.takeWildPathBudget(),false);w.clock++;assert(w.takeWildPathBudget());}

{
 const w=fixture();w.clock=100;for(let i=0;i<8;i++)assert(w.takeWildPathBudget());const a=w.spawnLocal('pidgey',10,{x:20,y:10,z:7});a.homeX=10;a.homeY=10;a.wanderAt=0;assert(w.returnWildHome(a));assert.equal(a.wanderAt,w.clock,'Budget-deferred home actor remains due next frame');w.clock+=100;assert(w.returnWildHome(a));assert(a.x<20,'Deferred actor gets a legal step before700ms');
}

{
 const w=fixture(),a=w.spawnLocal('abra',45,{x:16,y:12,z:7},{sourceName:'Abra 40-50'});assert.equal(w.sourceDefinition(a).source,'level/abra 40-50.xml');assert.equal(w.sourceWildProfile(a).source,'pokemon/psychic/abra.xml');assert.equal(w.naturalWildBasic(a).interval,1940);assert(w.naturalWildMoves(a).some(m=>m.move==='Recover'));
 const script=content.scripts['lib/bbtk function.lua'];assert(script.includes('local rlname = getPokeName(cid)'));assert(script.includes('doCreatePokemon(rlname, math.random(min, max), pos)'));assert(script.includes('doCreateMonster(poke, respawn_place)'));
 const names=content.scripts['lib/poke name.lua'];assert(names.includes('pokemon[getCreatureOutfit(cid).lookType]'));
}

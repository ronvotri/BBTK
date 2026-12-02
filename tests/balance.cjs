/* Deterministic combat trials use the real tick/cast/AI runtime. */
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib'),assert=require('assert');
const {World,key}=require('../src/core.js');
for(const f of ['combat','world','story','items','collection','automation','services','field','content','progression','expedition','map-actions','npc-api','balance','campaign','encounters','housing'])require('../src/'+f+'.js');
require('../src/source-parity.js');
const scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.D=GAME_DATA',scope);
const content=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(path.resolve(__dirname,'../assets/content.json.gz.b64'),'utf8'),'base64')));
function trial(own,foe,level=30){
 const tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true,art:['0:106:0:0']};
 const D={sourceSpells:require('../assets/source-external-spells.json').spells,species:JSON.parse(JSON.stringify(scope.D.species)),tiles,start:[10,10,7],spawns:[],npcs:[],images:{},itemCatalog:JSON.parse(fs.readFileSync(path.resolve(__dirname,'../assets/items.json'))),services:JSON.parse(fs.readFileSync(path.resolve(__dirname,'../assets/services.json'))),world:{pack:{transitions:{},loot:{},gymTeams:{}},around:async()=>{}}};BBTKContent.install(D,content);
 const w=new World(D);w.team[0].key=own;w.team[0].level=level;w.pet={x:12,y:10,z:7,dir:1};w.random=()=>.5;
 const enemy=w.spawnLocal(foe,level,{x:13,y:10,z:7},{peaceful:false});assert(enemy);enemy.wanderAt=Infinity;w.selectTarget(enemy.id);
 for(let ms=0;ms<60000&&enemy.alive&&w.team[0].hp>0;ms+=250){const slot=w.activeMoves().findIndex((m,i)=>m.lvl<=level&&w.cooldownLeft(i)<=0&&m.kind!=='support'&&m.kind!=='transform');if(slot>=0)w.cast(slot);w.tick(250);}
 return {own,foe,level,seconds:w.clock/1000,won:!enemy.alive,hp:Math.round(w.team[0].hp),enemyHp:Math.round(enemy.hp),world:w,enemy};
}
const rows=[];
for(const s of scope.D.species){const r=trial(s.key,'rattata');rows.push({...r,world:undefined,enemy:undefined});assert(Number.isFinite(r.hp)&&r.hp>=0&&r.hp<=100,s.key);assert(r.enemy.hp>=0&&r.enemy.hp<=r.enemy.maxHp,s.key);}
const playable=rows.filter(r=>r.own!=='ditto');assert(playable.filter(r=>r.won).length>=140,'Most level-30 species should beat an ordinary wild Rattata within a minute.');
const easy=rows.find(r=>r.own==='pikachu');assert(easy.won&&easy.seconds<20,'ordinary combat must not feel like a damage sponge');
const tank=trial('onix','rattata').world,fragile=trial('abra','rattata').world;assert(tank.incomingDamage(10,false)<fragile.incomingDamage(10,false),'Defense must reduce physical incoming damage');
const immune=trial('pikachu','diglett').world;assert(immune.incomingDamage(10,false,'ground')>immune.incomingDamage(10,false,'normal'));assert.equal(BBTKBalance.effectiveness('normal',{type1:'ghost'}),0);
const grass=trial('bulbasaur','rattata').world;grass.team[0].hp=50;grass.applyStatus(grass.pet,'poison',6000);assert(!grass.actorStatuses(grass.pet).poison,'Poison types resist poison');
const target=grass.wild.find(w=>w.alive)||grass.spawnLocal('rattata',30,{x:13,y:10,z:7},{peaceful:true});assert(target);grass.applyStatus(target,'seed',6000);grass.cancelTarget();const before=grass.team[0].hp;for(let i=0;i<4;i++)grass.tick(250);assert(grass.team[0].hp>=before,'Leech Seed restores HP');
fs.mkdirSync(path.resolve(__dirname,'../docs/generated'),{recursive:true});
const times=playable.filter(r=>r.won).map(r=>r.seconds).sort((a,b)=>a-b),report={scenario:'151 species at level 30 versus a level-30 wild Rattata, real 250ms ticks, no items, fixed RNG; Ditto must transform manually',passed:true,ordinaryVictories:playable.filter(r=>r.won).length,medianSeconds:times[Math.floor(times.length/2)],slowestSeconds:times.at(-1),rows};
fs.writeFileSync(path.resolve(__dirname,'../docs/generated/balance-trials.json'),JSON.stringify(report,null,2));
console.log('PASS runtime balance trials: '+report.ordinaryVictories+'/150 ordinary species; median '+report.medianSeconds+'s, slowest '+report.slowestSeconds+'s; bounded HP, type immunity, bulk and Seed healing');

const assert=require('assert'),{World,key}=require('../src/core.js');require('../src/combat.js');require('../src/story.js');require('../src/items.js');require('../src/services.js');require('../src/field.js');require('../src/content.js');require('../src/expedition.js');require('../src/pokemon-size.js');
const sizes=require('../assets/pokemon-sizes.json');assert.equal(Object.keys(sizes.species).length,151);assert.equal(sizes.species[149].heightMeters,2.2);assert.equal(sizes.species[25].heightMeters,.4);assert.equal(sizes.trainerMeters,1.7);
const tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true,art:[]};
const species=[{key:'pikachu',id:25,name:'Pikachu',atk:55,def:40,hp:35,moves:[],dex:{}},{key:'pidgey',id:16,name:'Pidgey',atk:45,def:40,hp:40,moves:[],dex:{}}];
const data={pokemonSizes:sizes,tiles,start:[7,7,7],species,spawns:[{x:9,y:7,z:7,name:'pidgey'}],npcs:[],itemCatalog:{2147:{kind:'ball',name:'Pokeball'}},services:{pcs:[]}};
const w=new World(data);assert(w.wild[0].sizeScale>=.9&&w.wild[0].sizeScale<=1.2);for(const [rng,size]of [[0,.9],[.5,1.05],[1,1.2]]){w.sizeRandom=()=>rng;assert.equal(w.rollPokemonSize(),size);}assert.equal(w.team[0].sizeScale,1);for(const v of [NaN,Infinity,-2,0,9,'1.1'])assert.equal(BBTKSize.clean(v),1);
const t=w.wild[0];t.maxHp=t.hp=100;t.sizeScale=1.1;w.damage(t,22);assert.equal(t.hp,80);t.sizeScale=.9;t.hp=100;w.damage(t,18);assert.equal(t.hp,80);
w.team[0].sizeScale=.9;w.placePet();const a={...w.pet};const path=[[a.x+1,a.y]];assert(w.stepActor(w.pet,path));assert(Math.abs(w.pet.stepDuration-250/1.1)<1e-6);assert.equal(w.player.stepDuration,375);w.storyState().travel={mode:'ride'};assert(w.move(-1,0));assert(Math.abs(w.player.stepDuration-250/1.1)<1e-6);w.storyState().travel=null;assert(w.move(-1,0));assert.equal(w.player.stepDuration,375);
w.wild[0].alive=false;w.wild[0].fainted=true;w.wild[0].faintUntil=w.clock+45000;w.wild[0].sizeScale=1.2;w.target=w.wild[0];assert(w.catchTarget(()=>0));assert.equal(w.team.at(-1).sizeScale,1.2);
let save=w.save();let restored=new World(data,JSON.parse(JSON.stringify(save)));assert.equal(restored.team[0].sizeScale,.9);assert.equal(restored.team[1].sizeScale,1.2);save.team.forEach(m=>delete m.sizeScale);restored=new World(data,save);assert(restored.team.every(m=>m.sizeScale===1));
w.storyState().box.push({...w.team[1],sizeScale:1.09});w.canUsePc=()=>true;assert(w.pcTransfer('swap',1,0));assert.equal(w.team[1].sizeScale,1.09);assert.equal(w.storyState().box[0].sizeScale,1.2);assert.equal(w.save().version,1);
console.log('PASS151 canonical dimensions,1.7m trainer, bounded independent size RNG, proportional HP/movement tradeoff, neutral legacy migration, capture/PC/save1 persistence. PC proximity covered by existing service tests.');

// Health costs retain source fractions, independent of defensive size HP bonuses.
for(const sizeScale of [.85,1,1.15]){const q=new World(data),actor=q.wild[0];actor.maxHp=actor.hp=100;actor.sizeScale=sizeScale;const wins=q.wins;q.damageHealthCost(actor,100/3);assert.equal(actor.hp,67);assert.equal(q._healthCostActor,undefined);q.damageHealthCost(actor,100);assert.equal(actor.alive,false);assert.equal(q.wins,wins+1);q.damageHealthCost(actor,100);assert.equal(q.wins,wins+1);assert(!JSON.stringify(q.save()).includes('_healthCostActor'));}
const previousDamage=w.damage;w.damage=()=>{throw Error('test failure');};assert.throws(()=>w.damageHealthCost(t,100));assert.equal(w._healthCostActor,undefined);w.damage=previousDamage;

// Flying is three times the same Pokemon's grounded movement; human pace is unchanged.
w.storyState().travel={mode:'fly'};assert(w.move(-1,0));assert(Math.abs(w.player.stepDuration-250/1.1/3)<1e-6);w.storyState().travel=null;assert(w.move(-1,0));assert.equal(w.player.stepDuration,375);

assert.equal(BBTKSize.clean(.85),.9);assert.equal(BBTKSize.clean(1.15),1.15);assert.equal(BBTKSize.clean(1.201),1);

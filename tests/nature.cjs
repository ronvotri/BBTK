'use strict';
const a=require('node:assert/strict'),{World,key}=require('../src/core.js');
require('../src/combat.js');require('../src/story.js');require('../src/content.js');require('../src/pokemon-size.js');
const N=BBTKNature,stats=['atk','def','spatk','spdef','speed'];
a.equal(N.ids.length,25);a.equal(new Set(N.ids).size,25);
for(const [i,id] of N.ids.entries()){
 const n=N.info({nature:id});a.equal(N.roll(()=> (i+.5)/25),id);
 const v=stats.map(s=>N.multiplier({nature:id},s));
 a.equal(v.filter(x=>x===1.1).length,n.up?1:0);a.equal(v.filter(x=>x===.9).length,n.down?1:0);a.equal(N.multiplier({nature:id},'hp'),1);
}
for(const bad of [undefined,null,'__proto__','Adamant',25])a.equal(N.clean(bad),'hardy');
a.equal(N.multiplier({nature:'adamant'},'atk'),1.1);a.equal(N.multiplier({nature:'adamant'},'spatk'),.9);
const tiles={};for(let x=0;x<20;x++)for(let y=0;y<20;y++)tiles[key(x,y,7)]={walk:true,art:[]};
const p={key:'pikachu',id:25,name:'Pikachu',atk:55,def:40,hp:35,moves:[],dex:{}},r={...p,key:'pidgey',id:16,name:'Pidgey'};
const data={natureRules:1,pokemonSizes:{species:{25:{baseSpeed:90},16:{baseSpeed:56}},extraSpecies:{},humanSpeedReference:60},tiles,start:[7,7,7],species:[p,r],spawns:[{x:9,y:7,z:7,name:'pidgey'}],npcs:[],itemCatalog:{2147:{kind:'ball',name:'Pokeball'}},services:{pcs:[]}};
const w=new World(data);a.equal(w.team[0].nature,'hardy');a(N.valid(w.wild[0].nature));
w.natureRandom=()=>.1;const foe=w.wild[0];w.initializeWildNature(foe,true);a.equal(foe.nature,'adamant');w.natureRandom=()=>.8;w.initializeWildNature(foe);a.equal(foe.nature,'adamant');
foe.alive=false;foe.fainted=true;foe.faintUntil=w.clock+45000;w.target=foe;a(w.catchTarget(()=>0));a.equal(w.team.at(-1).nature,'adamant');
const m=w.team[0];m.nature='timid';a.equal(w.pokemonStepMs(m,p),250/1.1);
m.nature='brave';a.equal(w.pokemonStepMs(m,p),250/.9);
w.givePokemon('pikachu',10);a.equal(w.team.at(-1).nature,'timid');
const save=w.save();a.equal(save.version,1);const loaded=new World(data,JSON.parse(JSON.stringify(save)));a.deepEqual(loaded.team.map(m=>m.nature),save.team.map(m=>m.nature));
delete save.team[0].nature;save.team[1].nature='__proto__';const legacy=new World(data,save);a.equal(legacy.team[0].nature,'hardy');a.equal(legacy.team[1].nature,'hardy');
console.log('PASS NATURE 25 profiles, neutral old save, independent roll, catch identity, gifts, speed, save1 persistence');

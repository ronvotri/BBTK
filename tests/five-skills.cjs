const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const {World,key}=require('../src/core.js');require('../src/combat.js');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../assets/data.js'),'utf8')+';this.data=GAME_DATA',ctx);const species=ctx.data.species;
for(const s of species){const p=BBTKCombat.profile(s);assert(p.active.length<=5);if(s.key!=='ditto'){assert.equal(new Set(p.active.map(m=>m.index)).size,p.active.length);assert.equal(p.active.length+p.passive.length,s.moves.length);}}
assert.deepEqual(BBTKCombat.profile(species.find(s=>s.key==='pikachu')).active.map(m=>m.move),['Thunder Shock','Quick Attack','Thunder Wave','Iron Tail','Thunder']);
const tiles={};for(let x=0;x<12;x++)for(let y=0;y<12;y++)tiles[key(x,y,7)]={walk:true};
const D={tiles,species,start:[4,4,7],spawns:[{x:5,y:4,z:7,name:'bulbasaur'}]},w=new World(D);w.team[0].level=50;w.pet={x:4,y:4,z:7};w.selectTarget(0);
assert(!w.cast(5));assert(w.cast(0));assert(w.cooldownLeft(0)>0);const cd=w.cooldownLeft(0);w.team.push({key:'ditto',hp:100,level:50,xp:0});assert(w.choose(1));assert(!w.choose(0));for(let i=0;i<4;i++)w.tick(250);assert(w.choose(0));assert(w.cooldownLeft(0)>=cd-1000);const restored=new World(D,JSON.parse(JSON.stringify(w.save())));assert(restored.cooldownLeft(0)>0);
const healer={key:'pikachu',name:'Healer fixture',atk:10,def:10,moves:[{move:'Recover',lvl:1,cd:10}]},h=new World({...D,species:[healer,species[0]]});h.team[0].hp=20;const untouched=h.wild[0].hp;assert(h.cast(0));assert.equal(h.team[0].hp,40);assert.equal(h.wild[0].hp,untouched);assert(!h.cast(0));
const excess={...healer,moves:Array.from({length:50},(_,i)=>({move:'Damage '+i,lvl:1,cd:1}))},e=new World({...D,species:[excess,species[0]]});assert(e.passiveStats().damage<=.12);assert(e.passiveStats().guard<=.15);
console.log('PASS all 151 profiles: at most five active, every remaining move passive; bounded bonuses; support does not damage; swap/save cannot reset cooldowns');

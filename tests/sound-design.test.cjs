'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{load,types}=require('../tools/pack-sound-design.cjs'),E=require('../src/audio-events.js');
test('all original effects bounded deterministic unique mono PCM and no voices',()=>{
 const p=load(),q=load();assert.equal(p.records.length,33);assert.equal(Object.keys(p.assets).length,33);assert.deepEqual(p.records,q.records);assert(p.total<1000000);assert.equal(new Set(p.records.map(r=>r.sha256)).size,33);
 for(const row of p.records){const a=p.assets[row.id],b=Buffer.from(a.base64,'base64');assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');assert.equal(b.readUInt16LE(22),1);assert.equal(b.readUInt32LE(24),22050);assert.equal(b.readUInt32LE(40),b.length-44);assert(row.duration>.1&&row.duration<.7&&a.gain>0&&a.gain<=1);let peak=0;for(let i=44;i<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i)));assert(peak>8000&&peak<24000);assert.equal(b.readInt16LE(44),0);}
 for(const type of types)assert(p.routes[E.castEvent({move:'Test Move',type,kind:'damage'})]);
 for(const [move,type,kind,want]of [['Scratch','normal','damage','slash'],['Flamethrower','fire','damage','fire'],['Water Gun','water','damage','water'],['Thunder Punch','electric','damage','electric'],['Ice Beam','ice','damage','ice'],['Bite','dark','damage','bite'],['Sleep Powder','grass','control','powder'],['Recover','normal','support','heal'],['Agility','psychic','support','buff'],['Rain Dance','water','support','water'],['Earthquake','ground','damage','ground'],['Unknown','unknown','damage','generic']])assert.equal(E.castEvent({move,type,kind}),'cast.'+want,move);
 assert.equal(E.castEvent({target:true}),'cast.basic');
});
test('travel and true health-loss observer preserves original result, no land footstep in water/air',async()=>{
 const emitted=[];let active;
 class World{
  constructor(){this.player={x:10,y:10,z:7};this.pet={x:11,y:10,z:7};this.story={};this.clock=1000;this.catalog={};}
  travelState(){return this.story.travel;}
  move(dx,dy){if(dx===0)return false;this.player.x+=dx;return true;}
  changeAltitude(d){if(d!==-1)return Promise.resolve(false);this.player.z+=d;return Promise.resolve(true);}
  dive(d){this.player.z+=d;this.story.underwater=d===1;this.story.travel=d===-1?{mode:'surf'}:null;return Promise.resolve(true);}
 }
 active=new World();E.install(World.prototype,{activeWorld:()=>active,emit:n=>emitted.push(n)});
 assert.equal(active.move(0,1),false);assert.deepEqual(emitted,[]);
 for(const mode of [null,'fly','surf','ride','bike']){active.story.travel=mode?{mode}:null;assert(active.move(1,0));}
 active.story.travel=null;active.story.underwater=true;assert(active.move(1,0));active.story.underwater=false;active.story.skiing=true;assert(active.move(1,0));active.story.skiing=false;
 assert.equal(await active.changeAltitude(0),false);assert(await active.changeAltitude(-1));assert(await active.dive(1));assert(await active.dive(-1));
 assert.deepEqual(emitted,['step','travel.fly','travel.surf','travel.ride','travel.bike','travel.dive','travel.ski','travel.fly','travel.dive','travel.surf']);
});
test('visible Shiny sparkle once per spawn, no hidden Ditto, faint, remote, offscreen or duplicate',()=>{
 const t=new E.ShinyEntrance(),w={player:{x:10,y:10,z:7},catalog:{oddish:{id:43},'shiny oddish':{id:43,shiny:true}},safariDittoHidden:a=>a.hidden},a={alive:true,x:12,y:10,z:7,name:'oddish',shinyKey:'shiny oddish'},normal={...a,shinyKey:null},hidden={...a,hidden:true},other={...a,z:8},fainted={...a,fainted:true},far={...a,x:100};let n=0;
 const emit=()=>{n++;return true;};
 assert(!t.observe(w,[normal,hidden,other,fainted,far],emit));assert.equal(n,0);
 assert(!t.observe(w,[a],()=>false));assert(t.observe(w,[a],emit));assert(!t.observe(w,[a],emit));assert(!t.observe(w,[],emit));assert(!t.observe(w,[a],emit));assert.equal(n,1);
 t.forget(w,a);assert(t.observe(w,[a],emit));assert.equal(n,2);
 hidden.hidden=false;assert(t.observe(w,[hidden],emit));assert.equal(n,3);
 a.alive=false;assert(!t.observe(w,[a],emit));a.alive=true;assert(t.observe(w,[a],emit));assert.equal(n,4);
 assert(t.observe({...w},[a],emit));assert.equal(n,5);
});
test('actual Shiny reroll and release observers, no wrong hit cry',()=>{
 const events=[],rolls=[];let active;
 class World{constructor(){this.player={x:1,y:1,z:7};this.pet={x:2,y:1,z:7};this.clock=1000;this.catalog={'shiny oddish':{id:43,shiny:true}};}
 rollWildShiny(a){a.shinyKey='shiny oddish';return true;}playBallVisual(m,a,mode){return mode==='release';}}
 active=new World();E.install(World.prototype,{activeWorld:()=>active,emit:(n,e)=>events.push([n,e.dexId]),onShinyRoll:(w,a)=>rolls.push(a)});
 const a={alive:true,x:2,y:1,z:7};assert(active.rollWildShiny(a));assert.deepEqual(rolls,[a]);assert(active.playBallVisual({key:'shiny oddish'},active.pet,'release'));assert.deepEqual(events,[['summon',43],['shiny.appear',null]]);
 const played=[],d=new E.Director({play:(id,o)=>played.push({id,...o}),stopAll(){}},load().routes,{43:'cry-43'});assert(d.event('hit',{world:active,clock:1000,dexId:43}));assert(d.event('knockout',{world:active,clock:1001,dexId:43}));assert.deepEqual(played.map(x=>x.id),['design-impact','cry-43']);
});

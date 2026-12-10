'use strict';
const assert=require('node:assert/strict'),W=require('../src/weather.js'),C=require('../src/game-clock.js'),L=require('../src/native-lighting.js'),A=require('../src/audio-scenes.js');
const cfg=L.referenceConfig;
for(const [profile,rows]of Object.entries(W.profiles)){const counts={};for(let t=0;t<100;t++){const type=W.choose(t,profile);counts[type]=(counts[type]||0)+1;}assert.deepEqual(counts,Object.fromEntries(rows));}
assert.equal(W.choose(44),'clear');assert.equal(W.choose(45),'cloudy');assert.equal(W.choose(70),'rain');assert.equal(W.choose(90),'storm');assert.equal(W.choose(95),'fog');assert.throws(()=>W.choose(100));
const cal=(day,minute)=>({day,minute:Math.floor(minute),dayMs:minute*cfg.periodMs/1440});
for(let day=1;day<=120;day++)for(let m of [0,1,19,20,359.9,360,379,380,719,720,1080,1439.99]){
 const s=W.at(cal(day,m));assert.equal(s.slot,(day-1)*4+Math.floor(m/360));assert(Math.abs(Object.values(s.amounts).reduce((a,b)=>a+b,0)-1)<1e-9);
 assert.deepEqual(s,W.at(cal(day,m)));assert(Object.values(s.amounts).every(n=>n>=0&&n<=1));
 if(m%360>=20)assert.equal(s.amounts[s.type],1);
}
let boundary=1;while(W.forecast(boundary)===W.forecast(boundary-1))boundary++;
const day=Math.floor(boundary/4)+1,min=(boundary%4)*360;
assert.equal(W.at(cal(day,min)).amounts[W.forecast(boundary-1)],1);
assert.equal(W.at(cal(day,min+10)).mix,.5);assert.equal(W.at(cal(day,min+20)).mix,1);
const counts={};for(let slot=0;slot<40000;slot++){const t=W.forecast(slot);counts[t]=(counts[t]||0)+1;}for(const [k,p]of W.profiles.temperate)assert(Math.abs(counts[k]/400-p)<1.3,'Distribution '+k);
const start=C.normalize({},cfg);for(const ms of [0,60000,7200000,1432500,9000000,12000000]){const s=C.calendarAt(start,C.phaseElapsed(ms,cfg),cfg);const reload=C.calendarAt(C.normalize({gameClockPhaseMs:s.phaseMs,gameClockDay:s.day},cfg),0,cfg);assert.deepEqual(W.at(s),W.at(reload));}
const chunks={},loaded=new Map(),roof=new Set(),ground=new Set(['10,10','11,10']);
const w={player:{x:10,y:10,z:7},story:{},data:{world:{pack:{chunks},loaded,tileAt:(x,y,z)=>z===7?ground.has(x+','+y)?{}:null:roof.has(x+','+y+','+z)?{}:null}},gameCalendar:()=>cal(day,min+20),terrainAt:()=>[],tileAt:()=>({walk:true}),safe:()=>false,random:()=>{throw Error('Gameplay RNG used');}};
const state=W.resolve(w);assert(state.exposed);assert.equal(W.exposedTile(w,12,10),false);chunks['0,0,6']='x';assert(!W.resolve(w).exposed);loaded.set('0,0,6',new Map());assert(W.resolve(w).exposed);roof.add('10,10,6');assert(!W.resolve(w).exposed&&W.exposedTile(w,11,10));roof.clear();
w.player.z=8;assert(!W.resolve(w).exposed);w.player.z=7;w._practice={};assert(!W.resolve(w).exposed);w._practice=null;w.story.arena={active:true};assert(!W.resolve(w).exposed);w.story={};w.story.safariOrigin={};assert(!W.resolve(w).exposed);w.story={};
w.terrainAt=()=>['snow'];assert.equal(W.resolve(w).profile,'snow');w.terrainAt=()=>['sand'];assert.equal(W.resolve(w).profile,'temperate');w.terrainAt=()=>['desert'];assert.equal(W.resolve(w).profile,'desert');w.terrainAt=()=>[];
const storm={exposed:true,amounts:{clear:0,cloudy:0,rain:0,storm:1,fog:0,snow:0}};
assert.equal(W.ambient(220,storm,.5),195);assert.equal(W.ambient(128,storm,.5),128);assert.equal(W.ambient(220,{...storm,exposed:false},.5),220);assert.equal(W.ambient(220,storm,.5,false),220);assert.equal(W.ambience(storm),'rain');assert.equal(W.ambience({...storm,exposed:false}),null);
let rainSlot=0;while(W.forecast(rainSlot)!=='rain')rainSlot++;w.gameCalendar=()=>cal(Math.floor(rainSlot/4)+1,rainSlot%4*360+60);assert.equal(A.resolve(w,'day'),'rain');assert.deepEqual(A.mix(w,'day'),{scene:'rain',gain:1});
roof.add('10,10,6');assert.equal(W.resolve(w).covered,true);assert(!W.resolve(w).exposed);assert(W.exposedTile(w,11,10));assert.deepEqual(A.mix(w,'day'),{scene:'rain',gain:.3});
roof.clear();assert.deepEqual(A.mix(w,'day'),{scene:'rain',gain:1});loaded.delete('0,0,6');assert.deepEqual(A.mix(w,'day'),{scene:null,gain:1});loaded.set('0,0,6',new Map());
w.safe=()=>true;assert.equal(A.resolve(w,'day'),'rain');w.player.z=8;assert.equal(A.resolve(w,'day'),null);
assert.deepEqual(w.story,{});console.log('PASS weather exact weights, deterministic calendar/reload, transitions, loaded roof/instance/biome guards, ambience, light cap, no save or RNG changes',counts);

 // Candidate factors are not applied by combat. Exact forecast, roof and
 // isolated-encounter rules are independently reviewable before activation.
 const actorA={x:10,y:10,z:7},actorB={x:11,y:10,z:7};
 w.player.z=7;w.safe=()=>false;w.story={};w.terrainAt=()=>[];
 function forceWeather(type,profile='temperate'){let slot=0;while(W.forecast(slot,profile)!==type)slot++;w.gameCalendar=()=>cal(Math.floor(slot/4)+1,slot%4*360+60);w.terrainAt=()=>profile==='snow'?['snow']:[];}
 const near=(a,b)=>assert(Math.abs(a-b)<1e-9,String(a)+' != '+b);
 for(const kind of ['rain','storm']){forceWeather(kind);near(W.draftBattleFactor(w,'water',actorA,actorB),1.1);near(W.draftBattleFactor(w,'fire',actorA,actorB),.9);near(W.draftBattleFactor(w,'electric',actorA,actorB),kind==='storm'?1.1:1);near(W.draftBattleFactor(w,'basic',actorA,actorB),1);}
 forceWeather('snow','snow');near(W.draftBattleFactor(w,'ice',actorA,actorB),1.1);
 for(const kind of ['clear','cloudy','fog']){forceWeather(kind);for(const type of ['water','fire','electric','ice'])near(W.draftBattleFactor(w,type,actorA,actorB),1);}
 forceWeather('rain');roof.add('11,10,6');near(W.draftBattleFactor(w,'water',actorA,actorB),1);roof.clear();
 loaded.delete('0,0,6');near(W.draftBattleFactor(w,'water',actorA,actorB),1);loaded.set('0,0,6',new Map());
 w.gymBattle={};near(W.draftBattleFactor(w,'water',actorA,actorB),1);w.gymBattle=null;
 near(W.draftBattleFactor(w,'water',actorA,{...actorB,z:8}),1);near(W.draftBattleFactor(w,'water',actorA,{...actorB,campaign:true}),1);
 let transition=1;while(W.forecast(transition)!=='rain'||['rain','storm'].includes(W.forecast(transition-1)))transition++;
 w.gameCalendar=()=>cal(Math.floor(transition/4)+1,transition%4*360+10);
 near(W.draftBattleFactor(w,'water',actorA,actorB),1.05);near(W.draftBattleFactor(w,'fire',actorA,actorB),.95);
 assert.deepEqual(w.story,{});console.log('PASS unactivated weather battle draft, exact blends, exposure, encounter isolation, no RNG/save writes');

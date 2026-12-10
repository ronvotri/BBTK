'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('./gameplay-browser.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:1100,height:720}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open,null,{timeout:90000});
 const result=await p.evaluate(async()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg);};const W=BBTKWeather,cfg=BBTKLighting.referenceConfig;
  await D.world.around(1011,995,7);
  // Explicitly load known roof chunks in the shore fixture, not just floors rendered by the camera.
  const loads=[];for(let cy=30;cy<=32;cy++)for(let cx=30;cx<=33;cx++)for(let z=0;z<=7;z++){const key=[cx,cy,z].join(',');if(D.world.pack.chunks[key]&&!D.world.loaded.has(key))loads.push(D.world.load(key));}await Promise.all(loads);
  const w=new BBTKCore.World(D);w.wild=[];w.team[0].key='pikachu';w.team[0].level=50;w.team[0].hp=100;w.team[0].sizeScale=1;w.active=0;w.summoned=true;w.storyState().underwater=false;Object.assign(w.player,{x:1011,y:995,z:7});
  let from=null,to=null;const open=(x,y,z)=>w.canWalk(x,y,z)&&!w.occupiedNpc(x,y,z)&&!w.safe({x,y,z})&&W.exposedTile(w,x,y,z);
  for(let dy=-24;dy<=24&&!from;dy++)for(let dx=-24;dx<=24;dx++){const x=1011+dx,y=995+dy,z=7;if(open(x,y,z)&&open(x+1,y,z)){from={x,y,z};to={x:x+1,y,z};break;}}
  check(from,'Need real exposed non-safe outdoor tile pair');Object.assign(w.player,from);Object.assign(w.pet,from);
  const target=w.spawnLocal('pidgey',50,to);check(target,'Real wild target');target.sizeScale=1;target.maxHp=500;target.hp=500;target.shinyKey=null;
  const weather=kind=>{let slot=0;while(W.forecast(slot)!==kind||slot%4!==2)slot++;const minute=slot%4*360+120;w.gameCalendar=()=>({day:Math.floor(slot/4)+1,minute,dayMs:minute*cfg.periodMs/1440});};
  const move={move:'Thunder Bolt',type:'electric',kind:'range',distance:4,balance:{power:12,chance:0}};
  weather('cloudy');const base=w.balancedMoveAmount(move,target),incoming=w.incomingDamage(16,true,'electric',target);
  weather('storm');const storm=w.balancedMoveAmount(move,target),stormIncoming=w.incomingDamage(16,true,'electric',target);
  check(W.battleFactor(w,'electric',w.pet,target)===1.15,'actual outdoor storm factor');check(storm===Math.round(base*1.15),'outgoing budget once');check(stormIncoming===Math.round(incoming*1.15),'incoming budget once');
  weather('rain');const rain=w.balancedMoveAmount(move,target);check(rain===Math.round(base*1.1),'rain electric +10%');
  weather('storm');const before=target.hp;const landed=w.hitBalancedMove(move,target,true,null,false);check(landed>0&&Math.abs(before-target.hp-landed)<1e-8,'actual HP damage');check(Math.abs(landed-storm)<1e-8,'no duplicate weather multiplier at hit');
  w.gymBattle={};check(w.balancedMoveAmount(move,target)===base,'Gym neutral');w.gymBattle=null;
  w.storyState().arena={active:true};check(w.incomingDamage(16,true,'electric',target)===incoming,'Arena neutral');
  return {from,to,base,storm,rain,incoming,stormIncoming,landed};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/weather-combat-browser.json',JSON.stringify(result,null,2));console.log('PASS actual packaged outdoor damage budgets and hit, rain/storm, isolated encounters '+JSON.stringify(result));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 const report=await p.evaluate(()=>{
  paused=true;const check=(ok,n)=>{if(!ok)throw Error(n);},N=BBTKNature,W=BBTKCore.World.prototype;
  check(D.natureIdleVersion===1,'Installed Nature gesture flag');
  const m=world.team[world.active],prior=m.nature;m.nature='jolly';
  openPokemonInfo(world.active);check(document.querySelector('#infoNatureHabit')?.textContent.includes('Nhún nhảy vui vẻ'),'Individual habit UI');document.querySelector('#pokemonInfo').close();m.nature=prior;
  const w=Object.create(W),pet={x:6,y:5,z:7,dir:2},member={key:'pikachu',nature:'jolly',hp:100},player={x:5,y:5,z:7,hp:100};
  Object.assign(w,{data:D,team:[member],active:0,pet,player,summoned:true,clock:0,steps:0,form:()=>world.catalog.pikachu,travelState:()=>null});
  w.updateNatureIdle();w.clock=3775;const pose=w.natureIdlePose();check(pose?.kind==='double-hop'&&pose.dy===-3,'Installed render pose');
  check(w.natureIdlePose(true)===null,'Moving actor');
  w.pendingCast={index:0};check(w.natureIdlePose()===null,'Pending cast cancels cosmetic pose');w.pendingCast=null;
  w._timedMoves=[{caster:pet}];check(w.natureIdlePose()===null,'Ongoing skill cancels cosmetic pose');w._timedMoves=[];
  // Actual renderer invokes the guarded pose only for the companion; observe
  // a read-only spy, restore it immediately. No animation or save injection.
  let reads=0,priorPose=world.natureIdlePose;
  world.natureIdlePose=function(moving){reads++;return priorPose.call(this,moving);};
  try{drawCreature(world.pet,world.form(),world.form().name,world.team[world.active].hp,'#84c3a0',false,'pet',false);}finally{delete world.natureIdlePose;}
  check(reads===1,'Actual companion renderer consumes the pose');
  const kinds=[...new Set(N.ids.map(nature=>N.habit({nature}).kind))];
  return {profiles:N.ids.length,kinds,ui:true,renderHook:true,maximumOffset:3,manualGuard:true,timedGuard:true};
 });a.deepEqual(errors,[]);console.log('PASS NATURE_IDLE_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

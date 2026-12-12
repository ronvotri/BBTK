/* Actual installed profiles, no invented moves/indices or saved cooldown migration. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
  const report=await p.evaluate(()=>{
   paused=true;world.tick=()=>{};const norm=BBTKCombat.norm,check=(ok,n)=>{if(!ok)throw Error(n);},beforeSave=JSON.stringify(world.save()),rows=[];
   const all=Object.values(world.catalog).filter(s=>s.moves.some(m=>norm(m.move)==='selfdestruction'));
   for(const s of all){
    const src=JSON.stringify(s.moves),before=BBTKCombat.profileBeforeManualActive(s),after=BBTKCombat.profile(s),move=after.active.find(m=>norm(m.move)==='selfdestruction');
    check(move&&move.manualOnly&&BBTKCombat.manualOnly(move),'Manual active '+s.key);
    check(!after.passive.some(m=>norm(m.move)==='selfdestruction')&&!world.ownedSourcePassiveRule(s,move),'No passive self KO '+s.key);
    check(after.active.length<=6&&after.active.length+after.passive.length===before.active.length+before.passive.length,'Six slots, no lost learnset '+s.key);
    check(new Set([...after.active,...after.passive].map(m=>m.index)).size===after.active.length+after.passive.length,'Original index unique '+s.key);
    check(s.moves[move.index].move===move.move&&src===JSON.stringify(s.moves),'Original cooldown index and source '+s.key);
    const displaced=after.manualMigration?.demoted,old=before.active.find(m=>m.index===displaced),replacement=after.passive.find(m=>m.index===displaced);
    if(displaced!==null&&displaced!==undefined)check(old&&replacement&&replacement.migratedManualActive,'Demoted slot retained '+s.key);
    rows.push({species:s.key,slot:after.active.indexOf(move)+1,skill:move.move,index:move.index,demoted:old?.move??null,demotedHasSourceTrigger:replacement?!!world.ownedSourcePassiveRule(s,replacement):null});
   }
   for(const key of ['graveler','golem','electrode','weezing'])check(rows.some(r=>r.species===key&&r.demoted),'Required base migration '+key);
   const D2={...D,tiles:{},spawns:[],npcs:[],start:[10,10,7],world:{pack:{loot:{},transitions:{},gymTeams:{}},around:async()=>{}}};
   for(let y=1;y<24;y++)for(let x=1;x<24;x++)D2.tiles[BBTKCore.key(x,y,7)]={walk:true,art:['0:106:0:0']};
   // Source-free map fixture uses actual installed catalog, production cast,
   // source special handler and auto tick, without editing the live save.
   const q=new BBTKCore.World(D2,{team:[{key:'graveler',level:100,hp:100}],active:0,player:{x:10,y:10,z:7}});
   const foe=q.spawnLocal('rattata',100,{x:12,y:10,z:7});Object.assign(foe,{hp:10000,maxHp:10000,attackAt:Infinity,nextSkillAt:Infinity,wanderAt:Infinity,stepAt:Infinity});Object.assign(q.player,{x:10,y:10,z:7});Object.assign(q.pet,{x:11,y:10,z:7});q.summoned=true;q.target=foe;q.random=()=>0;q.clock=1000;
   const slot=q.activeMoves().findIndex(m=>norm(m.move)==='selfdestruction'),bomb=q.activeMoves()[slot];
   for(const m of [...q.activeMoves(),...q.combatProfile().passive])if(m.index!==bomb.index)q.combatBank()[m.index]=1000000;
   q.autoAttack=true;q.canRetainAutoTarget=()=>true;q.detectShiny=()=>null;q.nextBasic=q.nextPetStep=Infinity;
   const realCast=q.cast.bind(q),calls=[];q.cast=i=>{calls.push(i);return realCast(i);};q.tick(50);
   check(!calls.includes(slot)&&q.team[0].hp===100&&!q.combatBank()[bomb.index],'Auto never triggers self KO');
   q.autoAttack=false;q.pendingCast=null;q.castReadyAt=q.swapUntil=0;q.target=foe;
   check(q.cast(slot),'Explicit active command');check(q.team[0].hp===0&&!q.summoned&&foe.hp<10000,'Original damage and self KO');check(q.nativeEffects.some(e=>e.id===165),'Original explosion sprite165');
   check(q.combatBank()[bomb.index]>q.clock,'Original recharge index used');
   check(JSON.stringify(world.save())===beforeSave,'Live save unchanged');
   return {rows,manualCast:true,autoExcluded:true,originalExplosion:true,saveIsolation:true};
  });a.deepEqual(errors,[]);console.log('PASS SELFDESTRUCTION_ACTIVE '+JSON.stringify(report));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

/* Actual installed game: every input uses requestCombatSkill; test partial
 * cooldown, pending cancellation, basic damage and no global farm toggle. */
'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
  const result=await p.evaluate(async()=>{
   paused=true;await D.world.around(1011,995,7);
   const check=(v,n)=>{if(!v)throw Error(n);};
   let lane;for(let y=988;y<1003&&!lane;y++)for(let x=1004;x<1019&&!lane;x++)for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const cells=Array.from({length:3},(_,i)=>({x:x+i*dx,y:y+i*dy,z:7}));if(cells.every(q=>world.canWalk(q.x,q.y,q.z)&&!world.safe(q)&&!world.occupiedNpc(q.x,q.y,q.z))&&world.lineOfSight(cells[1],cells[2])){lane=cells;break;}}
   check(lane,'Actual walkable lane');
   Object.assign(world.player,lane[0]);world.team[0].key='pikachu';world.team[0].level=100;world.team[0].hp=100;world.summoned=true;world.active=0;world.wild=[];world._sourceMonsters=true;Object.assign(world.pet,lane[1]);
   const foe=world.spawnLocal('rattata',30,lane[2]);check(foe,'Actual target');Object.assign(foe,{hp:10000,maxHp:10000,attackAt:Infinity,stepAt:Infinity,wanderAt:Infinity,nextSkillAt:Infinity});
   world.setAutoAttack(false);world.selectTarget(foe.id);world.holdManualCombat();world.clock=1000;world.healCooldowns();world.swapUntil=world.castReadyAt=0;
   const moves=world.activeMoves(),m=moves[0],second=moves[1];world.combatBank()[m.index]=world.clock+5000;check(world.cooldownLeft(0)>0&&world.cooldownLeft(1)===0,'Partial cooldown fixture');
   world.pendingCast={index:second.index,targetId:foe.id};world._blockedCast=world.pendingCast;
   world.nextBasic=world.clock;world.nextPetStep=Infinity;const hp=foe.hp,before=world.combatBank()[m.index];
   check(requestCombatSkill(0),'Cooldown request accepted');check(!world.manualTargetHeld()&&!world.autoAttack&&!world.pendingCast&&!world._blockedCast,'Basic mode, no farm/queued cast');
   world.tickPet();check(foe.hp<hp,'Actual basic damage');check(world.combatBank()[m.index]===before&&world.cooldownLeft(1)===0,'No skill recharge changed');
   // Preserve a catchable KO when no replacement is available.
   const ko=foe;ko.alive=false;ko.fainted=true;ko.faintUntil=world.clock+45000;world.target=ko;
   check(!world.requestCooldownBasic(0)&&world.target===ko,'Keep selected capture target');
   const next=world.spawnLocal('rattata',30,lane[2]);check(next,'Spawn replacement');
   check(requestCombatSkill(0)&&world.target===next&&!world.manualTargetHeld(),'Retarget KO to live enemy');
   check(!world.autoAttack&&world.combatBank()[m.index]===before,'Retarget without recast');
   openPokemonInfo(0);
   check($('infoMoves').textContent.includes('Còn 5s')&&$('infoMoves').textContent.includes('Sẵn sàng'),'Cooldown detail');
   $('pokemonInfo').close();
   const locked=Object.keys(world.catalog).find(k=>!world.dexUnlocked(k));
   dexDetail(locked);check(!$('dexDetail').querySelector('.dexDefense'),'Locked chart hidden');
   world.storyState().counts.charizard=1;dexDetail('charizard');
   const tags=$('dexDetail').querySelectorAll('.dexDefense .speciesType');
   check(tags.length===17&&[...tags].some(t=>t.dataset.type==='rock'&&t.parentNode.firstChild.textContent==='×4'),'Defense chart');
   check(sourceLookItem(12990).cost===100&&sourceLookItems.size===73,'Original look prices');
   const t=world.clock;
   world.lootToasts=[12990,13153,12979].map(id=>({id,count:12,reason:'Nhặt được',protectedOverflow:true,startAt:t,until:t+4500}));
   renderUI();
   const feed=$('lootFeed'),line=feed.firstElementChild;
   check(feed.childElementCount===1&&line.textContent.includes('Đầy túi')&&line.offsetHeight<=feed.clientHeight,'Compact loot');
   return {partialCooldown:true,actualBasicDamage:true,noAutoFarm:true,queuedCastCancelled:true,cooldownUnchanged:true,catchTargetPreserved:true};
  });
  a.deepEqual(errors,[]);console.log('PASS COOLDOWN_BASIC_ATTACK '+JSON.stringify(result));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

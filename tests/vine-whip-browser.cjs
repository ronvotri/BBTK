'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
 try{
  const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
  const report=await p.evaluate(async()=>{
   paused=true;closeOwnedWindows();paused=true;world.tick=()=>{};await D.world.around(1011,995,7);
   const check=(ok,n)=>{if(!ok)throw Error(n);},norm=BBTKCombat.norm,dirs=[[0,-1,79,1,-1],[1,0,80,2,1],[0,1,81,1,2],[-1,0,82,-1,1]];
   const species=D.species.find(s=>BBTKCombat.profile(s).active.some(m=>norm(m.move)==='vinewhip'));check(species,'Actual installed Vine Whip');
   world.active=0;Object.assign(world.team[0],{key:species.key,level:100,hp:100,statuses:{}});world.summoned=true;world.wild=[];world.setAutoAttack(false);
   Object.assign(world.player,{x:1011,y:995,z:7});
   let base=null;for(let y=988;y<=1002&&!base;y++)for(let x=1004;x<=1018&&!base;x++){const q={x,y,z:7};if(!world.canWalk(x,y,7)||world.safe(q)||world.occupiedNpc(x,y,7))continue;if(dirs.every(([dx,dy])=>{const t={x:x+dx,y:y+dy,z:7};return world.canWalk(t.x,t.y,7)&&!world.safe(t)&&!world.occupiedNpc(t.x,t.y,7)&&world.lineOfSight(q,t);}))base=q;}
   check(base,'Open source-map cross for four casts');Object.assign(world.player,base);world.placePet();Object.assign(world.pet,base);
   world._sourceMonsters=true;world._timedMoves=[];world._sourceBuffs=null;world.random=()=>.19;world.nextBasic=world.nextPetStep=Infinity;
   const move=world.activeMoves().find(m=>norm(m.move)==='vinewhip'),report=[];
   for(const [dx,dy,id,ox,oy] of dirs){
    const meta=D.content.effects[id],im=magicSheet(id);await im.decode();
    const c=document.createElement('canvas');c.width=meta.w;c.height=meta.h;const g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(im,4*meta.w,0,meta.w,meta.h,0,0,meta.w,meta.h);check(g.getImageData(0,0,meta.w,meta.h).data.some((n,i)=>i%4===3&&n>0),'Original sprite midpoint nonempty '+id);
    world.clock+=1500;world.wild=[];world.effects=[];world.nativeEffects=[];world.healCooldowns();world.castReadyAt=world.swapUntil=0;Object.assign(world.pet,base);
    const target=world.spawnLocal('rattata',30,{x:base.x+dx,y:base.y+dy,z:7},{peaceful:true});Object.assign(target,{hp:1000,maxHp:1000,attackAt:Infinity,nextSkillAt:Infinity,wanderAt:Infinity,stepAt:Infinity});world.selectTarget(target.id);
    check(world.performCast(move.index,target),'Real Vine Whip cast '+id);const e=world.nativeEffects.find(e=>e.id===id);
    check(e&&e.x===base.x+ox&&e.y===base.y+oy&&e.until-e.born===675,'Source anchor and 9-frame duration '+id);check(!world.nativeEffects.some(e=>e.id===175),'No fake hit effect');
    check(target.hp<1000,'Damage remains active');world.clock+=300;drawVineEffects();check(vineVisuals.get(e)?.visual===e,'Warm source animation '+id);
    report.push({id,x:e.x-base.x,y:e.y-base.y,frames:meta.frames,hp:target.hp});
   }
   // Model slow lazy decode without changing damage time or the original event.
   const original=magicSheet;world.clock+=2000;world.nativeEffects=[];world.nativeEffect(79,{x:base.x+1,y:base.y-1,z:7},675);const e=world.nativeEffects.at(-1);
   try{magicSheet=()=>({complete:false,naturalWidth:0});drawVineEffects();check(vineVisuals.get(e)?.start===null,'Cold animation queued');}finally{magicSheet=original;}
   world.clock+=800;world.nativeEffects=[];await magicSheet(79).decode();drawVineEffects();check(vineVisuals.get(e)?.start===world.clock&&vineVisuals.get(e).visual.until===world.clock+675,'Full animation after cold decode');check(e.until===e.born+675,'Simulation event unmodified');
   world.clock+=700;drawVineEffects();check(!vineVisuals.has(e),'Visual expires');
   return {species:species.key,casts:report,coldDecode:true,originalEventUnchanged:true};
  });
  a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/vine-whip.json',JSON.stringify(report,null,2)+'\n');console.log('PASS VINE_WHIP_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

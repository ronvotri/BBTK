'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),check=(ok,n)=>{if(!ok)throw Error(n);},B=BBTKBalance,C=BBTKLANDirectCombat,catalog=world.catalog,profile=BBTKCombat.profile,pokemonSizes=D.pokemonSizes;
  const owners=Object.values(catalog).filter(s=>profile(s).active.some(m=>BBTKCombat.norm(m.move)==='blizzard'&&C.stormSpec(m))&&!s.shiny&&!/^shiny[ _-]/i.test(s.key));
  const owner=owners.sort((a,b)=>b.spatk-a.spatk)[0];check(owner,'Installed Blizzard owner');
  const slot=profile(owner).active.findIndex(m=>BBTKCombat.norm(m.move)==='blizzard'&&C.stormSpec(m)),move=profile(owner).active[slot],room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  const roster=Array.from({length:6},()=>({key:owner.key,level:100,boost:50,nature:'modest'})),h=contract.project('Host',roster),g=contract.project('Guest',roster),p=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:p.digest,guest:p.digest});
  const arena={rows:Array(15).fill('.'.repeat(15)),host:{x:5,y:5},guest:{x:6,y:5}},make=()=>C.createSkillDuel({match,arena,catalog,profile,pokemonSizes});
  const x=make(),y=make(),art=BBTKArenaSourceFX.createStormFX(arena.rows),art2=BBTKArenaSourceFX.createStormFX(arena.rows),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
  const command=(e,role,type,args)=>{const f=e.snapshot(),v={digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type,...args};check(e.submit(role,v)==='queued','Storm command');return v;};
  const commands={host:command(x,'host','cast',{slot}),guest:command(x,'guest','cast',{slot})};for(const role of ['host','guest'])command(y,role,'cast',{slot});
  let maxPacket=0,flakes=0,shots=0,firstHit=Infinity,total={host:0,guest:0},mask=null;
  for(let i=0;i<40;i++){
   const r=x.advance(),r2=y.advance(),f=x.snapshot();check(JSON.stringify(r)===JSON.stringify(r2)&&JSON.stringify(f)===JSON.stringify(y.snapshot()),'Storm replay exact');
   const packet={v:5,room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:i===0?commands:{host:null,guest:null},frame:f,results:r}};
   maxPacket=Math.max(maxPacket,new TextEncoder().encode(JSON.stringify(packet)).length);check(maxPacket<=BBTKLAN.MAX_PACKET,'Storm packet overflow');
   if(i===0){const launch=r.find(r=>r.role==='host'&&r.type==='cast');check(launch?.accepted&&launch.storm,'Actual accepted cast');mask=C.stormCells(move,launch.storm.origin,null,launch.storm.tier).length;}
   const q=art.update(f,r,moveFor),q2=art2.update(f,r2,moveFor);check(JSON.stringify(q)===JSON.stringify(q2),'Decorative schedule replay');check(!art.update(f,r,moveFor).magic.length,'No duplicate frame decoration');flakes+=q.magic.length;shots+=q.projectiles.length;
   for(const hit of r.filter(v=>v.type==='area-phase')){total[hit.role]+=hit.damage;if(hit.damage>0)firstHit=Math.min(firstHit,f.clockMs);}
   if(f.clockMs<=450)check(f.host.hp===100&&f.guest.hp===100,'No early storm damage');
  }
  const expected=C.directAmount(match.host.team[0],match.guest.team[0],catalog,move);
  check(Math.round(total.host*1000)===Math.round(expected*1000)&&Math.round(total.guest*1000)===Math.round(expected*1000),'One storm damage budget each');
  check(firstHit>=500&&flakes>0&&shots===flakes,'Source magic and missiles');
  const trainer=BBTKOfflineTrainer.create({catalog,profile,arena,kit:match.guest.team.map(m=>C.describeCombatKit(catalog[m.key],{profile})),pokemonSizes,team:match.guest.team});
  const decision=trainer.choose(make().snapshot());check(decision?.type==='cast','AI can attack with reviewed storm kit');
  const cancel=make();command(cancel,'host','cast',{slot});cancel.advance();command(cancel,'guest','switch',{slot:1});cancel.advance();check(!cancel.snapshot().host.timeline&&cancel.snapshot().guest.hp===100,'Switch cancels storm');
  check(JSON.stringify(world.save())===before,'No save writes');
  return {owner:owner.key,owners:owners.length,mask,teams:'6v6',maxPacket,limit:BBTKLAN.MAX_PACKET,flakes,shots,firstHit,damage:expected,ai:true,replay:true,swap:true};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/lan-blizzard.json',JSON.stringify(report,null,2)+'\n');console.log('PASS LAN_BLIZZARD_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

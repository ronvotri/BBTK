'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);
 await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),check=(ok,n)=>{if(!ok)throw Error(n);},B=BBTKBalance,C=BBTKLANDirectCombat,catalog=world.catalog,profile=BBTKCombat.profile,sizes=D.pokemonSizes;
  const rows=[];
  for(const s of Object.values(catalog))for(const m of profile(s).active)if(BBTKCombat.norm(m.move)==='rocktomb'){
   const member={key:s.key,level:100,hp:100,sizeScale:1,nature:'hardy',boost:0,shinyPower:s.shiny?20:0};
   const q=B.rockTombGeometry(m,s,member,sizes),r=C.stormSpec(m);
   if(!q||!r){rows.push({owner:s.key,index:m.index,reviewed:false});continue;}
   check(B.moveDamageClass(m).effective==='physical'&&r.impact===172&&r.projectile===7&&!r.helper,'Exact installed Rock Tomb');
   const count=B.reviewedStormCells(m,{x:0,y:0,z:0},q.tier).length;check([48,68,80].includes(count),'Bounded mask');
   rows.push({owner:s.key,index:m.index,reviewed:true,tier:q.tier,cells:count,scale:q.scale});
  }
  const candidates=rows.filter(x=>x.reviewed&&!catalog[x.owner].shiny&&!/^shiny[ _-]/i.test(x.owner));
  check(candidates.length>0,'Installed reviewed Rock Tomb owner');
  const row=candidates.sort((a,b)=>b.scale-a.scale)[0],s=catalog[row.owner],slot=profile(s).active.findIndex(m=>m.index===row.index),move=profile(s).active[slot],room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  const roster=Array.from({length:6},()=>({key:s.key,level:100,boost:50,nature:'adamant'})),h=contract.project('Host',roster),g=contract.project('Guest',roster),p=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:p.digest,guest:p.digest});
  const arena={rows:Array(15).fill('.'.repeat(15)),host:{x:5,y:5},guest:{x:6,y:5}},make=()=>C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:sizes}),e=make(),peer=make(),fx=BBTKArenaSourceFX.createStormFX(arena.rows),fx2=BBTKArenaSourceFX.createStormFX(arena.rows),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
  const command=(engine,role)=>{const f=engine.snapshot(),v={digest:f.digest,seq:f[role].lastSeq+1,member:f[role].member,type:'cast',slot};check(engine.submit(role,v)==='queued','Cast command');return v;};
  const commands={host:command(e,'host'),guest:command(e,'guest')};command(peer,'host');command(peer,'guest');let max=0,rocks=0,shots=0,total={host:0,guest:0};
  for(let i=0;i<40;i++){
   const r=e.advance(),r2=peer.advance(),f=e.snapshot();
   check(JSON.stringify(r)===JSON.stringify(r2)&&JSON.stringify(f)===JSON.stringify(peer.snapshot()),'Replay exact');
   if(i===0)check(r.filter(x=>x.type==='cast'&&x.accepted&&x.storm).length===2,'Both casts accepted');
   const packet={v:5,room,seq:i+1,type:'movement-frame',payload:{setup:'c'.repeat(64),commands:i===0?commands:{host:null,guest:null},frame:f,results:r}};max=Math.max(max,new TextEncoder().encode(JSON.stringify(packet)).length);check(max<=BBTKLAN.MAX_PACKET,'Packet bound');
   const q=fx.update(f,r,moveFor),q2=fx2.update(f,r2,moveFor);check(JSON.stringify(q)===JSON.stringify(q2),'Replay art exact');check(q.magic.every(x=>x.id===172)&&q.projectiles.every(x=>x.id===7),'Correct rock art');
   rocks+=q.magic.length;shots+=q.projectiles.length;
   for(const hit of r.filter(x=>x.type==='area-phase')){check(hit.magic.every(x=>x.id===172),'No copied freeze effect');total[hit.role]+=hit.damage;}
   check(!Object.keys(f.host.team[0].statuses).length&&!Object.keys(f.guest.team[0].statuses).length,'No invented status');
  }
  const budget=C.directAmount(match.host.team[0],match.guest.team[0],catalog,move);
  check(Math.round(total.host*1000)===Math.round(budget*1000)&&Math.round(total.guest*1000)===Math.round(budget*1000)&&rocks>0&&rocks===shots,'One total budget and source visuals');
  check(JSON.stringify(world.save())===before,'Save isolation');
  return {owner:s.key,owners:rows,teams:'6v6',maxPacket:max,rocks,shots,budget,replay:true,physical:true};
 });a.deepEqual(errors,[]);fs.mkdirSync('test-results',{recursive:true});fs.writeFileSync('test-results/rock-tomb.json',JSON.stringify(report,null,2)+'\n');console.log('PASS ROCK_TOMB_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

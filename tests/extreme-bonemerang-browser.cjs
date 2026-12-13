'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},report=[];
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  for(const [name,extreme,magicId,shotId]of [['extremespeed',true,153,20],['bonemerang',false,155,5]]){
   check(D.nativeWorld.projectiles[shotId]&&D.content.effects[magicId]&&!world.isCaptureEffect(magicId),'Installed source assets '+name);
   const spec=extreme?C.extremeSpeedSpec:C.bonemerangSpec,rows=[];
   for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)===name){const supported=!!spec(m);rows.push({key:s.key,slot,supported});if(supported)check(B.moveDamageClass(m).effective==='physical','Installed physical '+name);}
   const row=rows.find(r=>r.supported);if(!row){report.push({name,rows,installedActive:false});continue;}
   const m=profile(catalog[row.key]).active[row.slot],h=contract.project('Host',[{key:row.key,level:100}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),distance=Math.min(3,world.combatMoveRange(m)),arena={rows:Array(12).fill('.'.repeat(12)),host:{x:4,y:5},guest:{x:4+distance,y:5}},e=C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes}),v=BBTKLANVisual.create(),fx=BBTKArenaSourceFX.createSequenceFX(),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
   const f=e.snapshot();check(e.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot:row.slot})==='queued','Actual cast '+name);
   let damage=0,landings=0,magic=0,shots=0,hitAt=[];
   for(let i=0;i<18;i++){const r=e.advance(),f=e.snapshot(),pose=v.update(f,r,moveFor).host,plan=fx.update(f,r,moveFor);for(const q of r.filter(x=>x.role==='host')){if(q.type==='impact'){check(q.accepted,'Actual impact');hitAt.push(f.clockMs);damage+=q.damage;}if(q.type==='dash'){check(extreme&&f.clockMs===350&&q.accepted&&q.damage===0,'Actual delayed landing');landings++;}}
    magic+=plan.magic.filter(q=>q.id===magicId).length;shots+=plan.projectiles.filter(q=>q.id===shotId).length;
    check(!!pose.invisible===(extreme&&f.clockMs===50&&f.guest.hp>0),'One tick invisibility');
    if(f.clockMs<350||!extreme)check(f.host.x===4,'No early displacement');else check(f.host.x===arena.guest.x-1,'Nearest safe landing');
   }
   check(JSON.stringify(hitAt)===JSON.stringify(extreme?[50]:[150,650])&&landings===(extreme?1:0)&&magic===hitAt.length&&shots===hitAt.length&&Math.round(damage*1000)===Math.round(C.directAmount(match.host.team[0],match.guest.team[0],catalog,m,extreme?{distance}:{})*1000),'Exact source budget '+name);report.push({name,rows,installedActive:true,owner:row.key,hitAt,damage,magic,shots,landings});e.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');return report;
 });a.deepEqual(errors,[]);console.log('PASS EXTREME_BONEMERANG_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

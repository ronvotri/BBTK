'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},report=[];
  check(D.content.effects[168]&&!world.isCaptureEffect(168),'Native grapple art');
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  for(const [name,min,max]of [['wrap',4,8],['bind',3,6]]){
   const rows=[];for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)===name){const supported=!!C.grappleSpec(m);rows.push({key:s.key,slot,supported});if(supported)check(B.moveDamageClass(m).effective==='physical','Installed physical '+name);}
   const row=rows.find(r=>r.supported);if(!row){report.push({name,rows,installedActive:false});continue;}
   const m=profile(catalog[row.key]).active[row.slot],h=contract.project('Host',[{key:row.key,level:100}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),distance=Math.min(2,world.combatMoveRange(m)),arena={rows:Array(12).fill('.'.repeat(12)),host:{x:4,y:5},guest:{x:4+distance,y:5}},e=C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes}),fx=BBTKArenaSourceFX.createSequenceFX(),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index);
   const f=e.snapshot();check(e.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot:row.slot})==='queued','Actual cast '+name);
   let count=C.grappleCount(m,match.digest,'host:0',m.index,50),damage=0,magic=0,hitAt=[],last=0;check(count>=min&&count<=max,'Source count');
   for(let i=0;i<(count*800+1100)/50;i++){if(i===17){const f=e.snapshot();check(e.submit('guest',{digest:f.digest,seq:1,member:f.guest.member,type:'move',dx:1,dy:0})==='queued','Movement input');}
    const r=e.advance(),f=e.snapshot(),plan=fx.update(f,r,moveFor);if(i===0)check(r.find(q=>q.type==='cast')?.grappleCount===count,'Authoritative count');if(i===17)check(r.find(q=>q.type==='move')?.reason==='status-blocked','Root blocks movement');for(const q of r.filter(x=>x.role==='host'&&x.type==='impact')){check(q.accepted&&q.damage>0,'Actual impact');hitAt.push(f.clockMs);damage+=q.damage;last=f.clockMs;}
    magic+=plan.magic.filter(q=>q.id===168).length;check(plan.projectiles.length===0,'No invented shot');check(f.guest.team[0].statuses.root?.until===(last&&f.clockMs<last+1000?last+1000:undefined),'Source per-hit root and expiry');check(f.guest.x===arena.guest.x,'No illegal displacement');
   }
   check(JSON.stringify(hitAt)===JSON.stringify(Array.from({length:count},(_,i)=>850+i*800))&&magic===count&&Math.round(damage*1000)===Math.round(C.directAmount(match.host.team[0],match.guest.team[0],catalog,m)*1000),'Exact source damage '+name);
   report.push({name,rows,installedActive:true,owner:row.key,count,damage,magic,hitAt});e.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');return report;
 });a.deepEqual(errors,[]);console.log('PASS GRAPPLE_SEQUENCES_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

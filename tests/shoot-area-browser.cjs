'use strict';
const {chromium}=require('./gameplay-browser.cjs'),a=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{pack}=require('../tools/pack-lan-preview.cjs');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});try{
 const p=await b.newPage({viewport:{width:844,height:390}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve('dist/index.html')).href);await p.waitForFunction(()=>document.body.dataset.ready==='true'&&!document.querySelector('#characterDialog')?.open);await p.addScriptTag({content:pack().bundle});
 const report=await p.evaluate(async()=>{
  paused=true;world.tick=()=>{};const before=JSON.stringify(world.save()),C=BBTKLANDirectCombat,B=BBTKBalance,profile=BBTKCombat.profile,catalog=world.catalog,check=(ok,n)=>{if(!ok)throw Error(n);},report=[];
  const room='b'.repeat(32),contract=BBTKLANBattle.createContract({catalog,profile,rules:'a'.repeat(64)});
  for(const [name,cls,shot,impact]of [['pinmissile','physical',10,22],['spikecannon','physical',10,22],['rollingkick','physical',21,153],['petaldance','special',23,175],['nightdaze','special',31,null],['discharge','special',33,null],['brine','special',1,null]]){
   check(D.nativeWorld.projectiles[shot]&&(impact===null||D.content.effects[impact]&&!world.isCaptureEffect(impact)),'Native source '+name);
   const rows=[];for(const s of Object.values(catalog))for(const [slot,m]of profile(s).active.entries())if(BBTKCombat.norm(m.move)===name){const supported=!!C.shootSpec(m);rows.push({key:s.key,slot,type:m.type,supported});if(supported)check(B.moveDamageClass(m).effective===cls,'Installed category '+name);}
   if(name==='brine')check(rows.length>=10&&rows.every(r=>r.supported),'All installed Brine active slots '+JSON.stringify(rows));
   const row=rows.find(r=>r.supported);if(!row){report.push({name,rows,installedActive:false});continue;}
   const m=profile(catalog[row.key]).active[row.slot],rule=C.shootSpec(m);for(const id of [rule.art,rule.caster].filter(Number.isInteger))check(D.content.effects[id]&&!world.isCaptureEffect(id),'Native art '+id);const h=contract.project('Host',[{key:row.key,level:100}]),g=contract.project('Guest',[{key:'rattata',level:100}]),pr=await contract.propose(room,h,g),match=await contract.lock(room,h,g,{host:pr.digest,guest:pr.digest}),arena={rows:Array(18).fill('.'.repeat(18)),host:{x:8,y:8},guest:{x:9,y:8}},e=C.createSkillDuel({match,arena,catalog,profile,pokemonSizes:D.pokemonSizes}),fx=BBTKArenaSourceFX.createStormFX(arena.rows),moveFor=(key,index)=>profile(catalog[key]).active.find(m=>m.index===index),origin={...arena.host,z:0},target={...arena.guest,z:0},plan=C.shootSchedule(m,origin,1,match.digest,'host:0',m.index,50),cell=plan.find(p=>p.x===target.x&&p.y===target.y),delays=cell.second===null?[cell.first]:[cell.first,cell.second];
   const f=e.snapshot();check(e.submit('host',{digest:f.digest,seq:1,member:f.host.member,type:'cast',slot:row.slot})==='queued','Actual cast '+name);
   let damage=0,magic=0,shots=0,hitAt=[],art=0;
   for(let i=0;i<30;i++){const r=e.advance(),f=e.snapshot(),v=fx.update(f,r,moveFor);if(i===0)check(r.find(q=>q.type==='cast')?.shoot?.dir===1,'Authoritative launch');for(const q of r.filter(x=>x.role==='host'&&x.type==='area-phase')){check(q.accepted,'Actual impact');hitAt.push(f.clockMs);damage+=q.damage;magic+=q.magic.filter(x=>x.id===impact).length;}
    shots+=v.projectiles.filter(x=>x.id===shot).length;art+=v.magic.length;check(v.projectiles.every(x=>x.id===shot),'Only original projectile');check(f.host.x===8&&f.guest.x===9,'No movement');
   }
   check(JSON.stringify(hitAt)===JSON.stringify(delays.map(d=>50+Math.ceil(d/50)*50))&&magic===(impact===null?0:delays.length)&&shots===plan.reduce((n,p)=>n+Number(p.shot1)+Number(p.shot2),0)&&art===plan.reduce((n,p)=>n+Number(p.art1)+Number(p.art2),0)+Number(rule.caster!==undefined)&&Math.round(damage*1000)===Math.round(C.directAmount(match.host.team[0],match.guest.team[0],catalog,m)*1000),'Exact source budget and art '+name);
   report.push({name,rows,installedActive:true,owner:row.key,cells:plan.length,hitAt,damage,magic,shots,art});e.close();
  }
  check(JSON.stringify(world.save())===before,'Save isolation');return report;
 });a.deepEqual(errors,[]);console.log('PASS SHOOT_AREA_BROWSER '+JSON.stringify(report));
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
